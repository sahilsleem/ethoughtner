export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(column?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<unknown[]>;
}

export interface Env {
  DB?: D1Database;
}

export interface PagesContext {
  request: Request;
  env: Env;
}

export interface ThoughtRow {
  id: string;
  content: string;
  author: string | null;
}

export interface StatsRow {
  total_thoughts: number;
  total_people: number;
}

/** Returns a JSON HTTP response with cache-bypass headers for dynamic thought endpoints. */
export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

/** Reads total thoughts & unique contributor counts from the single-row stats table. */
export async function readStats(db: D1Database): Promise<{
  totalThoughts: number;
  totalPeople: number;
}> {
  const row = await db
    .prepare('SELECT total_thoughts, total_people FROM stats WHERE id = 1')
    .first<StatsRow>();

  if (row) {
    return {
      totalThoughts: Number(row.total_thoughts) || 0,
      totalPeople: Number(row.total_people) || 0,
    };
  }

  return { totalThoughts: 0, totalPeople: 0 };
}
