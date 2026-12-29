import { Catalog, Page, ViewEvent } from './types';
import {
  deleteCatalog as deleteLocal, loadCatalogs, loadEvents,
  recordEvent as recordLocal, upsertCatalog,
} from './store';

/**
 * Camada de dados da UI.
 * - Com banco no servidor (DATABASE_URL): tudo vai para a API/Postgres e o
 *   link público abre para qualquer pessoa.
 * - Sem banco (dev local/Docker): continua no localStorage, como sempre.
 * A decisão vem de GET /api/health, uma vez por sessão da aba.
 */

export interface Health {
  ok: boolean;
  mode: 'banco' | 'local';
  databaseConfigured: boolean;
  databaseConnected: boolean;
}

let healthPromise: Promise<Health> | null = null;

export function getHealth(force = false): Promise<Health> {
  if (force) healthPromise = null;
  if (!healthPromise) {
    healthPromise = fetch('/api/health', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) throw new Error('health');
        return res.json() as Promise<Health>;
      })
      .catch((): Health => ({
        // Sem resposta do servidor: trata como modo local (dev antigo).
        ok: false, mode: 'local', databaseConfigured: false,
        databaseConnected: false,
      }));
  }
  return healthPromise;
}

export async function usesDatabase(): Promise<boolean> {
  return (await getHealth()).databaseConfigured;
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({})) as { error?: string; code?: string };
  if (!res.ok) {
    throw new Error(data.error ?? 'Algo deu errado ao falar com o servidor.');
  }
  return data as T;
}

export async function listCatalogs(): Promise<Catalog[]> {
  if (!(await usesDatabase())) return loadCatalogs();
  const { catalogs } = await api<{ catalogs: Catalog[] }>('/api/catalogs');
  return catalogs;
}

export async function getCatalog(id: string): Promise<Catalog | null> {
  if (!(await usesDatabase())) {
    return loadCatalogs().find((c) => c.id === id) ?? null;
  }
  try {
    const { catalog } = await api<{ catalog: Catalog }>(`/api/catalogs/${encodeURIComponent(id)}`);
    return catalog;
  } catch (err) {
    if (err instanceof Error && err.message.includes('não encontrado')) return null;
    throw err;
  }
}

/** Cria no banco (slug pode ganhar sufixo se já existir) ou local. */
export async function createCatalog(catalog: Catalog): Promise<Catalog> {
  if (!(await usesDatabase())) {
    upsertCatalog(catalog);
    return catalog;
  }
  const { catalog: created } = await api<{ catalog: Catalog }>('/api/catalogs', {
    method: 'POST', body: JSON.stringify(catalog),
  });
  return created;
}

/** Salva edição (autosave do editor, publicar, duplicar…). */
export async function saveCatalog(catalog: Catalog): Promise<Catalog> {
  if (!(await usesDatabase())) {
    upsertCatalog(catalog);
    return catalog;
  }
  const { catalog: saved } = await api<{ catalog: Catalog }>(
    `/api/catalogs/${encodeURIComponent(catalog.id)}`,
    { method: 'PUT', body: JSON.stringify(catalog) },
  );
  return saved;
}

export async function removeCatalog(id: string): Promise<void> {
  if (!(await usesDatabase())) {
    deleteLocal(id);
    return;
  }
  await api(`/api/catalogs/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function listEvents(catalogId?: string): Promise<ViewEvent[]> {
  if (!(await usesDatabase())) {
    const events = loadEvents();
    return catalogId ? events.filter((e) => e.catalogId === catalogId) : events;
  }
  const query = catalogId ? `?catalogId=${encodeURIComponent(catalogId)}` : '';
  const { events } = await api<{ events: ViewEvent[] }>(`/api/events${query}`);
  return events;
}

/** Link público: banco devolve só publicado; local, idem. */
export async function getPublicCatalog(slug: string): Promise<Catalog | null> {
  if (!(await usesDatabase())) {
    return loadCatalogs().find(
      (c) => c.slug === slug && c.status === 'publicado',
    ) ?? null;
  }
  const res = await fetch(`/api/public/${encodeURIComponent(slug)}`, { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Não consegui abrir este catálogo agora. Tente de novo em instantes.');
  const { catalog } = await res.json() as { catalog: Catalog };
  return catalog;
}

export function recordViewEvent(
  catalogId: string, type: ViewEvent['type'], page?: Page,
): void {
  void (async () => {
    if (!(await usesDatabase())) {
      recordLocal(catalogId, type, page);
      return;
    }
    try {
      await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          catalogId, type,
          ...(page ? { pageId: page.id, pageTitle: page.title } : {}),
        }),
      });
    } catch {
      // Estatística nunca pode quebrar a leitura do catálogo.
    }
  })();
}

