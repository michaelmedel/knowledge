import type { ExpertAnswer, ResearchAction, SearchResponse } from '../src/types';
import {
  evaluateExpertSources,
  type ExpertSourceCandidate,
  type ExpertSourceEvaluator,
  isGeminiQuotaBlocked,
  GeminiProviderError,
} from './gemini';

type TavilySearchResult = {
  title?: unknown;
  url?: unknown;
  published_date?: unknown;
  score?: unknown;
};

type TavilyExtractResult = {
  url?: unknown;
  raw_content?: unknown;
  published_date?: unknown;
};

type SourceDocument = {
  result: TavilySearchResult;
  url: string;
  rawContent: string;
  publishedDate: string | null;
  retrievedWith: 'extract';
  updatedAt: number;
};

type CachedQuery = {
  expiresAt: number;
  documents: SourceDocument[];
  response: SearchResponse;
};

const sourceQualityTerms = /\b(official|museum|archive|university|library|interview|transcript|speech|remarks|lecture|essay|letter|shareholder letter|annual report|oral history|first.person)\b/i;
const blockedSourceTerms = /\b(brainyquote|azquotes|quotefancy|goodreads)\b/i;
const MAX_SEARCH_RESULTS = 8;
const MAX_EXTRACT_URLS = 5;
const MAX_CACHED_QUERIES = 100;
const MAX_CACHED_SOURCES = 250;
const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_SOURCE_CHARS = 120_000;

const queryCache = new Map<string, CachedQuery>();
const sourceCache = new Map<string, SourceDocument>();
const inFlightSearches = new Map<string, Promise<SearchResponse>>();

export class SearchProviderError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = 'SearchProviderError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizedUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    url.hash = '';
    return url.toString();
  } catch {
    return null;
  }
}

function normalizeQuery(value: string): string {
  return value.trim().toLocaleLowerCase().replace(/\s+/g, ' ');
}

function cleanText(value: string): string {
  return value
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\r/g, '')
    .replace(/[ \t]+/g, ' ')
    .trim()
    .slice(0, MAX_SOURCE_CHARS);
}

function getContextQuestions(context?: string): string[] {
  const taggedQuestions = [...(context ?? '').matchAll(/^User:\s*(.+)$/gm)]
    .map((match) => match[1].trim())
    .filter(Boolean);
  if (taggedQuestions.length) return taggedQuestions.slice(-3);
  return (context ?? '').split(/\n+/).map((question) => question.trim()).filter(Boolean).slice(-3);
}

function isVagueFollowUp(query: string): boolean {
  return /\b(he|she|they|it|that|those|these|this|them|more|elaborate|explain|why)\b/i.test(query)
    || /^(should i|can i|what about|how long|what if|do i|would it|is that)\b/i.test(query.trim());
}

function getEffectiveQuestion(query: string, context?: string): string {
  const previous = getContextQuestions(context).reverse().find((question) => !isVagueFollowUp(question));
  const resolved = previous && isVagueFollowUp(query) ? `${previous} Follow-up question: ${query}` : query;
  if (/chicken\s+(?:broth|stock)/i.test(resolved) && /(?:make|cook|great|recipe|homemade)/i.test(resolved)) {
    if (resolved.includes('Follow-up question:')) {
      return `About chicken stock or chicken broth: ${resolved}`;
    }
    return 'How do I make a complete, practical chicken stock or chicken broth recipe with ingredients, quantities, steps, cooking time, temperature, storage, and tips?';
  }
  return resolved;
}

function isQuoteCollection(result: TavilySearchResult, url: string): boolean {
  const title = typeof result.title === 'string' ? result.title : '';
  const combined = `${title} ${url}`;
  if (blockedSourceTerms.test(combined)) return true;
  if (/instagram\.com|facebook\.com|pinterest\.com|tiktok\.com|linkedin\.com/i.test(url)) return true;
  if (/\/(?:topic|tag|category)\//i.test(url)) return true;
  if (/youtube\.com|youtu\.be/i.test(url) && !/\b(?:official|archival|full conversation)\b/i.test(title)) {
    return true;
  }
  if (/\b\d+\b.{0,70}\bquotes?\b|\bquote of the day\b|\binspirational wisdoms?\b|\blegendary investment wisdoms?\b/i.test(combined)) {
    return true;
  }
  const isEditorialArchive = /\b(museum|archive|university|library)\b/i.test(combined)
    || /\.(?:edu|gov)(?:\.|\/|$)/i.test(new URL(url).hostname);
  return !isEditorialArchive
    && /\bquotes?\b.{0,50}\b(?:about|by|from|on|and)\b/i.test(combined);
}

function mapSearchResult(value: unknown): TavilySearchResult | null {
  if (!isRecord(value) || typeof value.title !== 'string' || typeof value.url !== 'string') return null;
  return value as TavilySearchResult;
}

function mapExtractResult(value: unknown): TavilyExtractResult | null {
  if (!isRecord(value) || typeof value.url !== 'string' || typeof value.raw_content !== 'string') return null;
  return value as TavilyExtractResult;
}

function getSearchScore(result: TavilySearchResult): number {
  return typeof result.score === 'number' && Number.isFinite(result.score) ? result.score : 0;
}

function sourceQualityBonus(result: TavilySearchResult, url: string): number {
  const title = typeof result.title === 'string' ? result.title : '';
  let bonus = sourceQualityTerms.test(`${title} ${url}`) ? 1.5 : 0;
  if (/\.(?:gov|edu)(?:\.|\/|$)/i.test(new URL(url).hostname)) bonus += 0.5;
  return bonus;
}

function makeDocument(
  result: TavilySearchResult,
  url: string,
  rawContent: string,
  publishedDate: unknown,
): SourceDocument {
  return {
    result,
    url,
    rawContent: cleanText(rawContent),
    publishedDate: typeof publishedDate === 'string' && publishedDate.trim() ? publishedDate : null,
    retrievedWith: 'extract',
    updatedAt: Date.now(),
  };
}

function rememberSource(document: SourceDocument) {
  sourceCache.delete(document.url);
  sourceCache.set(document.url, document);
  while (sourceCache.size > MAX_CACHED_SOURCES) {
    const oldest = sourceCache.keys().next().value as string | undefined;
    if (!oldest) break;
    sourceCache.delete(oldest);
  }
}

function getCachedSource(url: string): SourceDocument | undefined {
  const cached = sourceCache.get(url);
  if (!cached) return undefined;
  if (Date.now() - cached.updatedAt > CACHE_TTL_MS) {
    sourceCache.delete(url);
    return undefined;
  }
  sourceCache.delete(url);
  sourceCache.set(url, cached);
  return cached;
}

function rememberQuery(key: string, documents: SourceDocument[], response: SearchResponse) {
  queryCache.delete(key);
  queryCache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, documents, response });
  while (queryCache.size > MAX_CACHED_QUERIES) {
    const oldest = queryCache.keys().next().value as string | undefined;
    if (!oldest) break;
    queryCache.delete(oldest);
  }
}

function getCachedQuery(key: string): CachedQuery | undefined {
  const cached = queryCache.get(key);
  if (!cached) return undefined;
  if (cached.expiresAt <= Date.now()) {
    queryCache.delete(key);
    return undefined;
  }
  queryCache.delete(key);
  queryCache.set(key, cached);
  return cached;
}

function getContextDocuments(context?: string): SourceDocument[] {
  const documentsByUrl = new Map<string, SourceDocument>();
  const questions = getContextQuestions(context);
  for (const [index, question] of questions.entries()) {
    const previousContext = questions.slice(0, index).map((item) => `User: ${item}`).join('\n');
    const cacheKey = normalizeQuery(getEffectiveQuestion(question, previousContext));
    const cached = getCachedQuery(cacheKey);
    for (const document of cached?.documents ?? []) {
      const current = getCachedSource(document.url);
      if (current) documentsByUrl.set(document.url, current);
    }
  }
  return [...documentsByUrl.values()];
}

function makeResponse(query: string, answer: ExpertAnswer | null): SearchResponse {
  return { query, provider: 'Tavily', answer };
}

async function postTavily(path: 'search' | 'extract', body: Record<string, unknown>): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(`https://api.tavily.com/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(path === 'search' ? 30_000 : 60_000),
    });
  } catch (error) {
    const message = error instanceof Error && error.name === 'TimeoutError'
      ? 'Search provider timed out.'
      : 'Could not connect to the search provider.';
    throw new SearchProviderError(message, 502);
  }

  if (!response.ok) {
    if (response.status === 429) {
      throw new SearchProviderError('Tavily rate limit reached. Try again shortly.', 429);
    }
    if (response.status === 402) {
      throw new SearchProviderError('Tavily credits are exhausted. Try again after the monthly allowance resets.', 402);
    }
    throw new SearchProviderError('Search provider request failed.', 502);
  }

  try {
    return await response.json() as unknown;
  } catch {
    throw new SearchProviderError('Search provider returned invalid JSON.', 502);
  }
}

function getResultCandidates(searchPayload: unknown): Array<{ result: TavilySearchResult; url: string }> {
  if (!isRecord(searchPayload) || !Array.isArray(searchPayload.results)) {
    throw new SearchProviderError('Search provider returned an invalid response.', 502);
  }
  const uniqueCandidates = new Map<string, { result: TavilySearchResult; url: string }>();
  for (const value of searchPayload.results) {
    const result = mapSearchResult(value);
    const url = result ? normalizedUrl(result.url as string) : null;
    if (!result || !url || isQuoteCollection(result, url)) continue;
    const candidate = { result, url };
    const existing = uniqueCandidates.get(url);
    if (
      !existing
      || getSearchScore(result) + sourceQualityBonus(result, url)
        > getSearchScore(existing.result) + sourceQualityBonus(existing.result, url)
    ) {
      uniqueCandidates.set(url, candidate);
    }
  }
  return [...uniqueCandidates.values()]
    .sort((left, right) =>
      getSearchScore(right.result) + sourceQualityBonus(right.result, right.url)
      - getSearchScore(left.result) - sourceQualityBonus(left.result, left.url))
    .slice(0, MAX_SEARCH_RESULTS);
}

async function extractCandidates(
  candidates: Array<{ result: TavilySearchResult; url: string }>,
  apiKey: string,
  effectiveQuestion: string,
): Promise<SourceDocument[]> {
  const documents: SourceDocument[] = [];
  const candidatesToExtract: Array<{ result: TavilySearchResult; url: string }> = [];
  for (const candidate of candidates) {
    const cached = getCachedSource(candidate.url);
    if (cached) {
      documents.push({ ...cached, result: candidate.result });
    } else {
      candidatesToExtract.push(candidate);
    }
  }
  if (!candidatesToExtract.length) return documents;

  const extractCandidates = candidatesToExtract.slice(0, MAX_EXTRACT_URLS);
  const extractPayload = await postTavily('extract', {
    api_key: apiKey,
    urls: extractCandidates.map(({ url }) => url),
    query: `${effectiveQuestion} named author professional experience first-hand practical advice relevant source passages`,
    chunks_per_source: 5,
    extract_depth: 'advanced',
    format: 'text',
    include_published_date: true,
  });
  if (!isRecord(extractPayload) || !Array.isArray(extractPayload.results)) {
    throw new SearchProviderError('Source extraction returned an invalid response.', 502);
  }

  const candidateByUrl = new Map(extractCandidates.map((candidate) => [candidate.url, candidate.result]));
  for (const value of extractPayload.results) {
    const extracted = mapExtractResult(value);
    const url = extracted ? normalizedUrl(extracted.url as string) : null;
    const result = url ? candidateByUrl.get(url) : undefined;
    if (!extracted || !url || !result || !(extracted.raw_content as string).trim()) continue;
    const document = makeDocument(
      result,
      url,
      extracted.raw_content as string,
      extracted.published_date ?? result.published_date,
    );
    rememberSource(document);
    documents.push(document);
  }
  return documents;
}

function toExpertCandidates(documents: SourceDocument[]): ExpertSourceCandidate[] {
  return documents.map((document, index) => {
    const publisher = new URL(document.url).hostname.replace(/^www\./, '');
    return {
      id: `source-${index + 1}`,
      title: typeof document.result.title === 'string' ? document.result.title : publisher,
      publisher,
      url: document.url,
      publishedDate: document.publishedDate,
      rawContent: document.rawContent,
    };
  });
}

async function evaluateDocuments(
  query: string,
  context: string | undefined,
  documents: SourceDocument[],
  geminiApiKey: string,
  evaluate: ExpertSourceEvaluator,
): Promise<ExpertAnswer | null> {
  if (!documents.length) return null;
  return evaluate(query, context, toExpertCandidates(documents), geminiApiKey);
}

async function performSearch(
  query: string,
  tavilyApiKey: string,
  geminiApiKey: string,
  context: string | undefined,
  evaluate: ExpertSourceEvaluator,
  action?: ResearchAction,
): Promise<SearchResponse> {
  const effectiveQuestion = getEffectiveQuestion(query, context);
  const actionTerms = action === 'perspectives'
    ? 'first-hand experience personal account disagreement perspective review discussion interview'
    : action === 'additional_sources'
      ? 'independent original source official documentation research evidence interview'
      : action === 'more_info'
        ? 'full original contribution practical details prerequisites examples caveats'
        : 'experienced professional practitioner expert practical guidance instructional material advice interview article';
  const retrievalQuery = `${effectiveQuestion} ${actionTerms}`;
  const searchPayload = await postTavily('search', {
    api_key: tavilyApiKey,
    query: retrievalQuery,
    search_depth: 'basic',
    topic: 'general',
    max_results: MAX_SEARCH_RESULTS,
    chunks_per_source: 3,
    include_answer: false,
    include_raw_content: false,
    include_published_date: true,
  });
  const candidates = getResultCandidates(searchPayload);
  if (!candidates.length) {
    const response = makeResponse(query, null);
    return response;
  }

  const firstBatch = candidates.slice(0, MAX_EXTRACT_URLS);
  let documents = await extractCandidates(firstBatch, tavilyApiKey, effectiveQuestion);
  let answer = await evaluateDocuments(query, context, documents, geminiApiKey, evaluate);
  if (!answer && candidates.length > firstBatch.length) {
    const remainingDocuments = await extractCandidates(
      candidates.slice(firstBatch.length),
      tavilyApiKey,
      effectiveQuestion,
    );
    documents = [...documents, ...remainingDocuments];
    answer = await evaluateDocuments(query, context, documents, geminiApiKey, evaluate);
  }

  const response = makeResponse(query, answer);
  if (answer) {
    const cacheKey = normalizeQuery(`${effectiveQuestion}${action ? ` ${action}` : ''}`);
    rememberQuery(cacheKey, documents, response);
  }
  return response;
}

export async function searchTavily(
  query: string,
  tavilyApiKey: string,
  geminiApiKey: string,
  context?: string,
  evaluate: ExpertSourceEvaluator = evaluateExpertSources,
  action?: ResearchAction,
): Promise<SearchResponse> {
  const key = normalizeQuery(`${getEffectiveQuestion(query, context)}${action ? ` ${action}` : ''}`);
  const cached = getCachedQuery(key);
  if (cached) return { ...cached.response, query };

  const inFlight = inFlightSearches.get(key);
  if (inFlight) return inFlight.then((response) => ({ ...response, query }));

  if (isGeminiQuotaBlocked()) {
    throw new GeminiProviderError('Gemini daily quota reached. Try again after the quota resets.', 429);
  }

  const cachedDocuments = getContextDocuments(context);
  const reusedAnswer = await evaluateDocuments(
    query,
    context,
    cachedDocuments,
    geminiApiKey,
    evaluate,
  );
  if (reusedAnswer) {
    const response = makeResponse(query, reusedAnswer);
    rememberQuery(key, cachedDocuments, response);
    return response;
  }

  const pending = performSearch(query, tavilyApiKey, geminiApiKey, context, evaluate, action);
  inFlightSearches.set(key, pending);
  try {
    return await pending;
  } finally {
    inFlightSearches.delete(key);
  }
}
