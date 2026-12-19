import { createServer, IncomingMessage, ServerResponse } from 'node:http';
import { SearchProviderError, searchTavily } from './tavily';
import { GeminiProviderError } from './gemini';

const maxBodyBytes = 8_192;
const allowedOrigins = new Set(
  (process.env.ALLOWED_ORIGINS ?? 'http://localhost:8081,http://127.0.0.1:8081')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
);

class RequestError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
  }
}

function sendJson(response: ServerResponse, statusCode: number, body: unknown) {
  response.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

async function readJsonBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > maxBodyBytes) throw new RequestError('Request body is too large.', 413);
    chunks.push(buffer);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
  } catch {
    throw new RequestError('Request body must be valid JSON.', 400);
  }
}

function applyCors(request: IncomingMessage, response: ServerResponse): boolean {
  const origin = request.headers.origin;
  if (!origin) return true;
  let originUrl: URL;
  try {
    originUrl = new URL(origin);
  } catch {
    return false;
  }
  const isVercelOrigin = originUrl.protocol === 'https:' && originUrl.hostname.endsWith('.vercel.app');
  if (!allowedOrigins.has(origin) && !isVercelOrigin) return false;

  response.setHeader('Access-Control-Allow-Origin', origin);
  response.setHeader('Vary', 'Origin');
  response.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  return true;
}

async function handleRequest(request: IncomingMessage, response: ServerResponse) {
  if (!applyCors(request, response)) {
    sendJson(response, 403, { error: 'Origin is not allowed.' });
    return;
  }

  if (request.method === 'OPTIONS') {
    response.writeHead(204);
    response.end();
    return;
  }

  const path = new URL(request.url ?? '/', 'http://localhost').pathname;
  if (request.method === 'GET' && path === '/health') {
    sendJson(response, 200, {
      status: 'ok',
      searchConfigured: Boolean(process.env.TAVILY_API_KEY),
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
    return;
  }

  if (request.method !== 'POST' || path !== '/api/search') {
    sendJson(response, 404, { error: 'Route not found.' });
    return;
  }

  try {
    const body = await readJsonBody(request);
    if (!isSearchRequest(body)) {
      throw new RequestError('Provide a search query between 3 and 500 characters.', 400);
    }

    const query = body.query.trim();
    const context = body.context?.trim();
    if (query.length < 3 || query.length > 500 || (context && context.length > 1_500)) {
      throw new RequestError('Provide a search query between 3 and 500 characters and conversation context under 1,500 characters.', 400);
    }

    if (!process.env.TAVILY_API_KEY) {
      sendJson(response, 503, { error: 'Search is not configured. Set TAVILY_API_KEY on the server.' });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      sendJson(response, 503, { error: 'Expert evaluation is not configured. Set GEMINI_API_KEY on the server.' });
      return;
    }

    const action = 'action' in body && (
      body.action === 'more_info'
      || body.action === 'perspectives'
      || body.action === 'additional_sources'
    ) ? body.action : undefined;
    const result = await searchTavily(
      query,
      process.env.TAVILY_API_KEY,
      process.env.GEMINI_API_KEY,
      context,
      undefined,
      action,
    );
    sendJson(response, 200, result);
  } catch (error) {
    if (error instanceof RequestError) {
      sendJson(response, error.statusCode, { error: error.message });
      return;
    }
    if (error instanceof SearchProviderError) {
      sendJson(response, error.statusCode, { error: error.message });
      return;
    }
    if (error instanceof GeminiProviderError) {
      sendJson(response, error.statusCode, { error: error.message });
      return;
    }
    const detail = error instanceof Error
      ? `${error.name}:${error.message}`
      : 'UnknownError';
    console.error(`Unexpected search endpoint error: ${detail}`);
    sendJson(response, 500, { error: 'An unexpected search error occurred.' });
  }
}

function isSearchRequest(value: unknown): value is { query: string; context?: string; action?: string } {
  return typeof value === 'object'
    && value !== null
    && !Array.isArray(value)
    && 'query' in value
    && typeof value.query === 'string'
    && (!('context' in value) || typeof value.context === 'string');
}

const port = Number(process.env.PORT ?? 3001);
if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error('PORT must be a valid TCP port.');
}

const server = createServer((request, response) => {
  void handleRequest(request, response);
});

const host = process.env.HOST ?? (process.env.RENDER ? '0.0.0.0' : '127.0.0.1');
server.listen(port, host, () => {
  console.log(`Search API listening on http://${host}:${port}`);
  if (!process.env.TAVILY_API_KEY) {
    console.warn('TAVILY_API_KEY is not set; search requests will return 503.');
  }
});
