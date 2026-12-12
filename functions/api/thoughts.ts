import {
  jsonResponse,
  readStats,
  type PagesContext,
  type ThoughtRow,
} from '../types';

const MAX_CONTENT_LENGTH = 2000;
const MAX_AUTHOR_LENGTH = 60;

/**
 * Lists paginated anonymous thoughts and current gallery counts from D1.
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
  const offsetRaw = Number.parseInt(url.searchParams.get('offset') ?? '0', 10);
  const limitRaw = Number.parseInt(url.searchParams.get('limit') ?? '30', 10);

  const offset = Number.isFinite(offsetRaw) && offsetRaw > 0 ? offsetRaw : 0;
  const limit =
    Number.isFinite(limitRaw) && limitRaw > 0
      ? Math.min(limitRaw, 50)
      : 30;

  try {
    const [stats, rowsResult] = await Promise.all([
      readStats(db),
      db
        .prepare(
          'SELECT id, content, author FROM thoughts ORDER BY created_at ASC, id ASC LIMIT ? OFFSET ?'
        )
        .bind(limit, offset)
        .all<ThoughtRow>(),
    ]);

    const pages = rowsResult.results.map((row) => ({
      id: row.id,
      content: row.content,
      author: row.author ?? null,
    }));

    return jsonResponse({
      pages,
      totalThoughts: stats.totalThoughts,
      totalPeople: stats.totalPeople,
      hasMore: offset + pages.length < stats.totalThoughts,
    });
  } catch (err) {
    return jsonResponse(
      {
        error: 'Failed to load thoughts.',
        detail: err instanceof Error ? err.message : 'Unknown error',
      },
      500
    );
  }
}

/**
 * Validates and persists a new anonymous or pen-named thought to D1.
 */
export async function onRequestPost(context: PagesContext): Promise<Response> {
  const db = context.env.DB;
  if (!db) {
    return jsonResponse(
      { error: 'D1 database binding "DB" is not configured.' },
      500
    );
  }

  let payload: unknown;
  try {
    payload = await context.request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  if (!payload || typeof payload !== 'object') {
    return jsonResponse({ error: 'Invalid request payload.' }, 400);
  }

  const record = payload as Record<string, unknown>;
  if (typeof record.content !== 'string') {
    return jsonResponse({ error: 'Thought text is required.' }, 400);
  }

  const cleanedContent = record.content.trim();
  if (!cleanedContent || cleanedContent.length > MAX_CONTENT_LENGTH) {
    return jsonResponse(
      { error: `Thought must be between 1 and ${MAX_CONTENT_LENGTH} characters.` },
      400
    );
  }

  let cleanedAuthor: string | null = null;
  if (record.author !== null && record.author !== undefined) {
    if (typeof record.author !== 'string') {
      return jsonResponse({ error: 'Author must be text or null.' }, 400);
    }
    const trimmedAuthor = record.author.trim();
    if (trimmedAuthor.length > MAX_AUTHOR_LENGTH) {
      return jsonResponse(
        { error: `Pen name must be ${MAX_AUTHOR_LENGTH} characters or fewer.` },
        400
      );
    }
    cleanedAuthor = trimmedAuthor || null;
  }

  const id = `entry-${crypto.randomUUID()}`;
  const createdAt = Date.now();

  try {
    let peopleIncrement = 1;
    if (cleanedAuthor !== null) {
      const existingAuthor = await db
        .prepare(
          'SELECT 1 AS found FROM thoughts WHERE author IS NOT NULL AND lower(author) = lower(?) LIMIT 1'
        )
        .bind(cleanedAuthor)
        .first<{ found: number }>();

      if (existingAuthor) {
        peopleIncrement = 0;
      }
    }

    await db.batch([
      db
        .prepare(
          'INSERT INTO thoughts (id, content, author, created_at) VALUES (?, ?, ?, ?)'
        )
        .bind(id, cleanedContent, cleanedAuthor, createdAt),
      db
        .prepare(
          'UPDATE stats SET total_thoughts = total_thoughts + 1, total_people = total_people + ? WHERE id = 1'
        )
        .bind(peopleIncrement),
    ]);

    const stats = await readStats(db);

    return jsonResponse(
      {
        page: {
          id,
          content: cleanedContent,
          author: cleanedAuthor,
        },
        totalThoughts: stats.totalThoughts,
        totalPeople: stats.totalPeople,
      },
      201
    );
  } catch (err) {
    return jsonResponse(
      {
        error: 'Failed to save thought.',
        detail: err instanceof Error ? err.message : 'Unknown error',
      },
      500
    );
  }
}
