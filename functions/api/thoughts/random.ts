import {
  jsonResponse,
  readStats,
  type PagesContext,
  type ThoughtRow,
} from '../../types';

/**
 * Returns a single random thought from D1 without reading the entire table.
 */
export async function onRequestGet(context: PagesContext): Promise<Response> {
  const db = context.env.DB;
  if (!db) {
    return jsonResponse(
      { error: 'D1 database binding "DB" is not configured.' },
      500
    );
  }

  const url = new URL(context.request.url);
  const excludeId = url.searchParams.get('excludeId') ?? '';

  try {
    const stats = await readStats(db);
    if (stats.totalThoughts <= 0) {
      return jsonResponse({ page: null });
    }

    const canExclude = Boolean(excludeId) && stats.totalThoughts > 1;
    const poolSize = canExclude
      ? stats.totalThoughts - 1
      : stats.totalThoughts;
    const randomOffset = Math.floor(Math.random() * poolSize);

    const row = canExclude
      ? await db
          .prepare(
            'SELECT id, content, author FROM thoughts WHERE id != ? LIMIT 1 OFFSET ?'
          )
          .bind(excludeId, randomOffset)
          .first<ThoughtRow>()
      : await db
          .prepare('SELECT id, content, author FROM thoughts LIMIT 1 OFFSET ?')
          .bind(randomOffset)
          .first<ThoughtRow>();

    if (!row) {
      return jsonResponse({ page: null });
    }

    return jsonResponse({
      page: {
        id: row.id,
        content: row.content,
        author: row.author ?? null,
      },
      totalThoughts: stats.totalThoughts,
      totalPeople: stats.totalPeople,
    });
  } catch (err) {
    return jsonResponse(
      {
        error: 'Failed to load random thought.',
        detail: err instanceof Error ? err.message : 'Unknown error',
      },
      500
    );
  }
}
