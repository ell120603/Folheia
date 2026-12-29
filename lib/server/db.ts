import { Pool } from 'pg';
import { Catalog, ViewEvent } from '@/lib/types';
import { seedCatalog, seedEvents } from '@/lib/store';

/**
 * Banco de produção: Postgres via DATABASE_URL (Neon, Vercel Postgres,
 * Supabase ou qualquer Postgres). Sem ORM: SQL direto com o driver `pg`.
 * O catálogo inteiro (incluindo imagens data URL, por enquanto) vai numa
 * coluna jsonb; slug tem índice único. Tabelas nascem sozinhas.
 */

export function databaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

declare global {
  // eslint-disable-next-line no-var
  var __folheiaPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __folheiaSchema: Promise<void> | undefined;
}

function pool(): Pool {
  if (!globalThis.__folheiaPool) {
    const url = process.env.DATABASE_URL as string;
    const local = /@(localhost|127\.0\.0\.1|\[::1\])(:|\/)/.test(url);
    globalThis.__folheiaPool = new Pool({
      connectionString: url,
      max: 5,
      // Neon/Supabase/Vercel exigem SSL; Postgres local dispensa.
      ssl: local ? undefined : { rejectUnauthorized: false },
    });
  }
  return globalThis.__folheiaPool;
}

async function ensureSchema(): Promise<void> {
  if (!globalThis.__folheiaSchema) {
    globalThis.__folheiaSchema = (async () => {
      await pool().query(`
        CREATE TABLE IF NOT EXISTS catalogs (
          id text PRIMARY KEY,
          slug text NOT NULL UNIQUE,
          data jsonb NOT NULL,
          updated_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS events (
          id bigserial PRIMARY KEY,
          catalog_id text NOT NULL,
          type text NOT NULL,
          page_id text,
          page_title text,
          created_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS events_catalog_idx
          ON events (catalog_id, created_at DESC);
      `);
    })().catch((err) => {
      // Falha de conexão não fica cacheada: a próxima chamada tenta de novo.
      globalThis.__folheiaSchema = undefined;
      throw err;
    });
  }
  return globalThis.__folheiaSchema;
}

export async function dbHealthy(): Promise<boolean> {
  if (!databaseConfigured()) return false;
  try {
    await pool().query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}

/** Banco vazio semeia o demo 7bios publicado, para o link já funcionar. */
export async function seedIfEmpty(): Promise<void> {
  await ensureSchema();
  const { rows } = await pool().query<{ n: string }>(
    'SELECT count(*)::text AS n FROM catalogs',
  );
  if (Number(rows[0]?.n ?? 0) > 0) return;
  const demo = seedCatalog();
  const inserted = await pool().query(
    `INSERT INTO catalogs (id, slug, data, updated_at)
     VALUES ($1, $2, $3::jsonb, now())
     ON CONFLICT (slug) DO NOTHING
     RETURNING id`,
    [demo.id, demo.slug, JSON.stringify(demo)],
  );
  if (!inserted.rowCount) return;
  for (const e of seedEvents(demo.id)) {
    await pool().query(
      `INSERT INTO events (catalog_id, type, page_id, page_title, created_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [e.catalogId, e.type, e.pageId ?? null, e.pageTitle ?? null, e.at],
    );
  }
}

export async function listCatalogs(): Promise<Catalog[]> {
  await seedIfEmpty();
  const { rows } = await pool().query<{ data: Catalog }>(
    'SELECT data FROM catalogs ORDER BY updated_at DESC',
  );
  return rows.map((r) => r.data);
}

export async function getCatalog(id: string): Promise<Catalog | null> {
  await ensureSchema();
  const { rows } = await pool().query<{ data: Catalog }>(
    'SELECT data FROM catalogs WHERE id = $1', [id],
  );
  return rows[0]?.data ?? null;
}

export async function getPublicCatalog(slug: string): Promise<Catalog | null> {
  await seedIfEmpty();
  const { rows } = await pool().query<{ data: Catalog }>(
    'SELECT data FROM catalogs WHERE slug = $1', [slug],
  );
  const catalog = rows[0]?.data;
  // Rascunho não existe para o público.
  return catalog && catalog.status === 'publicado' ? catalog : null;
}

export class SlugTakenError extends Error {
  constructor(slug: string) {
    super(`Esse link já está em uso por outro catálogo: /c/${slug}. Escolha outro na subtela Catálogo.`);
    this.name = 'SlugTakenError';
  }
}

function isSlugConflict(err: unknown): boolean {
  return typeof err === 'object' && err !== null
    && (err as { code?: string }).code === '23505';
}

/** Cria; se o slug já existir, gera slug-2, slug-3… e devolve o final. */
export async function createCatalog(catalog: Catalog): Promise<Catalog> {
  await ensureSchema();
  let candidate = catalog;
  for (let n = 1; n <= 50; n += 1) {
    try {
      await pool().query(
        `INSERT INTO catalogs (id, slug, data, updated_at)
         VALUES ($1, $2, $3::jsonb, now())`,
        [candidate.id, candidate.slug, JSON.stringify(candidate)],
      );
      return candidate;
    } catch (err) {
      if (!isSlugConflict(err)) throw err;
      candidate = { ...catalog, slug: `${catalog.slug}-${n + 1}` };
    }
  }
  throw new SlugTakenError(catalog.slug);
}

export async function updateCatalog(catalog: Catalog): Promise<Catalog | null> {
  await ensureSchema();
  const next = { ...catalog, updatedAt: new Date().toISOString() };
  try {
    const { rowCount } = await pool().query(
      `UPDATE catalogs SET slug = $2, data = $3::jsonb, updated_at = now()
       WHERE id = $1`,
      [next.id, next.slug, JSON.stringify(next)],
    );
    return rowCount ? next : null;
  } catch (err) {
    if (isSlugConflict(err)) throw new SlugTakenError(next.slug);
    throw err;
  }
}

export async function deleteCatalog(id: string): Promise<boolean> {
  await ensureSchema();
  await pool().query('DELETE FROM events WHERE catalog_id = $1', [id]);
  const { rowCount } = await pool().query(
    'DELETE FROM catalogs WHERE id = $1', [id],
  );
  return Boolean(rowCount);
}

export async function listEvents(catalogId?: string): Promise<ViewEvent[]> {
  await ensureSchema();
  const { rows } = catalogId
    ? await pool().query(
      `SELECT catalog_id, type, page_id, page_title, created_at
       FROM events WHERE catalog_id = $1 ORDER BY created_at ASC LIMIT 20000`,
      [catalogId],
    )
    : await pool().query(
      `SELECT catalog_id, type, page_id, page_title, created_at
       FROM events ORDER BY created_at ASC LIMIT 20000`,
    );
  return rows.map((r) => ({
    catalogId: r.catalog_id as string,
    type: r.type as ViewEvent['type'],
    at: new Date(r.created_at as string).toISOString(),
    ...(r.page_id ? { pageId: r.page_id as string } : {}),
    ...(r.page_title ? { pageTitle: r.page_title as string } : {}),
  }));
}

/** Registra evento só de catálogo publicado (link público). */
export async function recordEvent(event: {
  catalogId: string; type: ViewEvent['type'];
  pageId?: string; pageTitle?: string;
}): Promise<boolean> {
  await ensureSchema();
  const catalog = await getCatalog(event.catalogId);
  if (!catalog || catalog.status !== 'publicado') return false;
  await pool().query(
    `INSERT INTO events (catalog_id, type, page_id, page_title)
     VALUES ($1, $2, $3, $4)`,
    [event.catalogId, event.type, event.pageId ?? null, event.pageTitle ?? null],
  );
  return true;
}
