import type { BookPage } from '../types';

export interface ThoughtsBatchResponse {
  pages: BookPage[];
  totalThoughts: number;
  totalPeople: number;
  hasMore: boolean;
}

export interface PublishThoughtResponse {
  page: BookPage;
  totalThoughts: number;
  totalPeople: number;
}

export interface RandomThoughtResponse {
  page: BookPage | null;
  totalThoughts?: number;
  totalPeople?: number;
}

function isJsonResponse(res: Response): boolean {
  const contentType = res.headers.get('content-type') ?? '';
  return contentType.toLowerCase().includes('application/json');
}

/**
 * Fetches a paginated batch of thoughts from the Cloudflare Pages D1 API.
 * Returns `null` if no backend API is mounted (e.g. plain static Vite dev).
 */
export async function fetchThoughtsBatch(
  offset = 0,
  limit = 30
): Promise<ThoughtsBatchResponse | null> {
  try {
    const res = await fetch(
      `./api/thoughts?offset=${encodeURIComponent(offset)}&limit=${encodeURIComponent(limit)}`
    );
    if (!res.ok || !isJsonResponse(res)) return null;
    const data = (await res.json()) as Partial<ThoughtsBatchResponse>;
    if (!Array.isArray(data.pages)) return null;
    return {
      pages: data.pages,
      totalThoughts:
        typeof data.totalThoughts === 'number'
          ? data.totalThoughts
          : data.pages.length,
      totalPeople:
        typeof data.totalPeople === 'number'
          ? data.totalPeople
          : data.pages.length,
      hasMore: Boolean(data.hasMore),
    };
  } catch {
    return null;
  }
}

/**
 * Fetches a random thought from the Cloudflare Pages D1 API.
 */
export async function fetchRandomThought(
  excludeId?: string
): Promise<RandomThoughtResponse | null> {
  try {
    const query = excludeId
      ? `?excludeId=${encodeURIComponent(excludeId)}`
      : '';
    const res = await fetch(`./api/thoughts/random${query}`);
    if (!res.ok || !isJsonResponse(res)) return null;
    return (await res.json()) as RandomThoughtResponse;
  } catch {
    return null;
  }
}

/**
 * Publishes a thought to D1. Returns `'offline'` if no API backend is running locally.
 */
export async function publishThoughtToServer(
  content: string,
  author: string | null
): Promise<
  | { status: 'saved'; data: PublishThoughtResponse }
  | { status: 'offline' }
  | { status: 'error'; message: string }
> {
  try {
    const res = await fetch('./api/thoughts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, author }),
    });

    if (res.status === 404 || res.status === 405 || !isJsonResponse(res)) {
      return { status: 'offline' };
    }

    const body = (await res.json()) as Partial<
      PublishThoughtResponse & { error?: string }
    >;

    if (!res.ok || !body.page) {
      return {
        status: 'error',
        message: body.error ?? 'Could not share right now — please try again.',
      };
    }

    return {
      status: 'saved',
      data: {
        page: body.page,
        totalThoughts:
          typeof body.totalThoughts === 'number' ? body.totalThoughts : 0,
        totalPeople:
          typeof body.totalPeople === 'number' ? body.totalPeople : 0,
      },
    };
  } catch {
    return { status: 'offline' };
  }
}
