import { Platform } from 'react-native';
import { ExpertAnswer, ResearchAction, SearchResponse } from '../types';

const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL
  ?? (process.env.NODE_ENV === 'development' ? 'http://localhost:3001' : '');
const API_BASE_URL = configuredApiUrl.replace(/\/+$/, '');

export class SearchApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SearchApiError';
  }
}

function isExpertAnswer(value: unknown): value is ExpertAnswer {
  if (!value || typeof value !== 'object') return false;
  const answer = value as Partial<ExpertAnswer>;
  const source = answer.source;
  if (!(typeof answer.id === 'string'
    && typeof answer.person === 'string'
    && typeof answer.profession === 'string'
    && typeof answer.answer === 'string'
    && (answer.answerType === 'quotation' || answer.answerType === 'paraphrase')
    && typeof source === 'object'
    && source !== null
    && typeof source.title === 'string'
    && typeof source.publisher === 'string'
    && typeof source.url === 'string'
    && (typeof source.publishedDate === 'string' || source.publishedDate === null))) {
    return false;
  }

  if (answer.workTitle !== undefined && typeof answer.workTitle !== 'string') return false;
  if (answer.workType !== undefined && !['article','essay','book','interview','research','podcast','video','speech','publication'].includes(answer.workType)) return false;
  if (answer.creatorPortraitUrl !== undefined && typeof answer.creatorPortraitUrl !== 'string') return false;
  if (answer.relevanceContext !== undefined && typeof answer.relevanceContext !== 'string') return false;

  if (answer.completeAnswer !== undefined) {
    const complete = answer.completeAnswer;
    if (!complete || typeof complete !== 'object') return false;
    if (!['recipe', 'instructions', 'explanation', 'recommendation', 'experience', 'general'].includes(complete.format)
      || typeof complete.summary !== 'string'
      || !Array.isArray(complete.missingInformation)
      || !complete.missingInformation.every((item) => typeof item === 'string')) {
      return false;
    }
    for (const key of ['ingredients', 'instructions', 'tips', 'cautions', 'timing'] as const) {
      if (!Array.isArray(complete[key])
        || !complete[key].every((item) => typeof item.text === 'string' && typeof item.evidence === 'string')) {
        return false;
      }
    }
  }
  if (answer.sourceDocument !== undefined) {
    const document = answer.sourceDocument;
    if (!document
      || typeof document !== 'object'
      || typeof document.title !== 'string'
      || typeof document.content !== 'string'
      || typeof document.truncated !== 'boolean'
      || (document.limitation !== null && typeof document.limitation !== 'string')) {
      return false;
    }
  }
  return true;
}

function isSearchResponse(value: unknown): value is SearchResponse {
  if (!value || typeof value !== 'object') return false;
  const response = value as Partial<SearchResponse>;
  return response.provider === 'Tavily'
    && typeof response.query === 'string'
    && (response.answer === null || isExpertAnswer(response.answer));
}

export async function warmSearchService(): Promise<void> {
  if (!API_BASE_URL) return;
  try {
    await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    // Warming is opportunistic; the submitted query reports provider errors normally.
  }
}

export async function searchSources(
  query: string,
  signal?: AbortSignal,
  context?: string,
  action?: ResearchAction,
): Promise<SearchResponse> {
  const normalizedQuery = query.trim();
  if (normalizedQuery.length < 3) {
    throw new SearchApiError('Enter at least 3 characters to search.');
  }
  if (!API_BASE_URL && Platform.OS !== 'web') {
    throw new SearchApiError('Search service URL is missing. Set EXPO_PUBLIC_API_URL in your .env file.');
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: normalizedQuery, context, action }),
      signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error;
    throw new SearchApiError('Could not reach the search service. Check that the backend is running and try again.');
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new SearchApiError('The search service returned an unreadable response. Please try again.');
  }

  if (!response.ok) {
    const message = payload && typeof payload === 'object' && 'error' in payload
      && typeof payload.error === 'string'
      ? payload.error
      : `Search failed (${response.status}). Please try again.`;
    throw new SearchApiError(message);
  }

  if (!isSearchResponse(payload)) {
    throw new SearchApiError('The search service returned an invalid response. Please try again.');
  }

  return payload;
}
