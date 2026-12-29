'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Catalog, ViewEvent } from '@/lib/types';
import { uid, uniqueSlug } from '@/lib/store';
import {
  createCatalog, getHealth, listCatalogs, listEvents, removeCatalog, saveCatalog,
} from '@/lib/client';
import ShareQr from '@/components/ShareQr';
import AppNav from '@/components/AppNav';

export default function Dashboard() {
  const [catalogs, setCatalogs] = useState<Catalog[] | null>(null);
  const [events, setEvents] = useState<ViewEvent[]>([]);
  const [copied, setCopied] = useState<string>('');
  const [localMode, setLocalMode] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    getHealth().then((h) => setLocalMode(!h.databaseConfigured));
    Promise.all([listCatalogs(), listEvents()])
      .then(([cats, evs]) => { setCatalogs(cats); setEvents(evs); })
      .catch((err) => setLoadError(
        err instanceof Error ? err.message : 'Não consegui carregar os catálogos.'));
  }, []);

  const stats = useMemo(() => {
    const views = events.filter((e) => e.type === 'view').length;
    const whats = events.filter((e) => e.type === 'whatsapp').length;
    const pages = (catalogs ?? []).reduce((s, c) => s + c.pages.length, 0);
    return { views, whats, pages };
  }, [events, catalogs]);

  const last7 = useMemo(() => {
    const days: { label: string; count: number }[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toDateString();
      const count = events.filter(
        (e) => e.type === 'view' && new Date(e.at).toDateString() === key,
      ).length;
      days.push({
        label: d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''),
        count,
      });
    }
    return days;
  }, [events]);
  const maxDay = Math.max(1, ...last7.map((d) => d.count));

  const viewsOf = (id: string) => events.filter((e) => e.catalogId === id && e.type === 'view').length;

  async function duplicate(c: Catalog) {
    if (!catalogs) return;
    const copy: Catalog = JSON.parse(JSON.stringify(c));
    copy.id = uid();
    copy.title = `${c.title} (cópia)`;
    copy.slug = uniqueSlug(copy.title, catalogs);
    copy.status = 'rascunho';
    copy.pages = copy.pages.map((p) => ({ ...p, id: uid() }));
    copy.createdAt = new Date().toISOString();
    copy.updatedAt = copy.createdAt;
    try {
      const created = await createCatalog(copy);
      setCatalogs([created, ...catalogs]);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Não consegui duplicar o catálogo.');
    }
  }

  async function remove(c: Catalog) {
    if (!catalogs) return;
    if (!window.confirm(`Excluir o catálogo "${c.title}"? Isso não tem volta.`)) return;
    try {
      await removeCatalog(c.id);
      setCatalogs(catalogs.filter((x) => x.id !== c.id));
      setEvents(await listEvents());
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Não consegui excluir o catálogo.');
    }
  }

  async function toggleStatus(c: Catalog) {
    if (!catalogs) return;
    const next = {
      ...c,
      status: c.status === 'publicado' ? 'rascunho' as const : 'publicado' as const,
    };
    try {
      const saved = await saveCatalog(next);
      setCatalogs(catalogs.map((x) => (x.id === c.id ? saved : x)));
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Não consegui salvar o catálogo.');
    }
  }

  async function copyLink(c: Catalog) {
    const url = `${window.location.origin}/c/${c.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(c.id);
      window.setTimeout(() => setCopied(''), 2000);
    } catch {
      window.prompt('Copie o link do catálogo:', url);
    }
  }

  return (
    <>
      <AppNav ativo="inicio" />
      <main className="shell">
      {localMode && (
        <p className="mode-banner">
          <b>Modo local:</b> sem banco configurado, os catálogos ficam neste
          navegador e o link público só abre aqui. Para publicar de verdade,
          siga <code>docs/PRODUCAO.md</code>.
        </p>
      )}
      {loadError && <p className="erro-banner" role="alert">{loadError}</p>}
      <p className="tagline">
        Catálogos digitais folheáveis para qualquer negócio — crie, personalize,
        compartilhe o link e acompanhe as visualizações.
      </p>

      <section className="stats-grid" aria-label="Resumo">
        <div className="stat-card"><div className="num">{catalogs?.length ?? '–'}</div><div className="rotulo">Catálogos</div></div>
        <div className="stat-card"><div className="num">{stats.views}</div><div className="rotulo">Visualizações</div></div>
        <div className="stat-card"><div className="num">{stats.whats}</div><div className="rotulo">Cliques no WhatsApp</div></div>
        <div className="stat-card"><div className="num">{stats.pages}</div><div className="rotulo">Páginas no total</div></div>
      </section>

      <section className="panel" aria-label="Visualizações dos últimos 7 dias">
        <h3>Visualizações — últimos 7 dias</h3>
        <div className="chart">
          {last7.map((d, i) => (
            <div className="chart-col" key={i}>
              <b>{d.count}</b>
              <div className="chart-bar" style={{ height: `${Math.max(3, (d.count / maxDay) * 78)}%` }} />
              <span>{d.label}</span>
            </div>
          ))}
        </div>
      </section>

      <h2 className="section-title">Meus catálogos</h2>
      {catalogs === null ? (
        <p className="hint">Carregando…</p>
      ) : catalogs.length === 0 ? (
        <div className="empty">
          <h2>Nenhum catálogo ainda</h2>
          <p>Crie o primeiro: escolha um modelo do seu segmento, monte as páginas<br />e compartilhe o link com seus clientes.</p>
          <Link href="/novo" className="btn btn-primary">Criar meu primeiro catálogo</Link>
        </div>
      ) : (
        <div className="catalog-list">
          {catalogs.map((c) => {
            const cover = c.pages.find((p) => p.type === 'capa');
            return (
              <article className="catalog-row" key={c.id}>
                <div className="catalog-thumb" style={{ background: c.theme.bg }}>
                  {cover?.image
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={cover.image} alt="" />
                    : <span>{c.title}</span>}
                </div>
                <div className="catalog-info">
                  <h3>{c.title}</h3>
                  <div className="catalog-meta">
                    <span className={`badge-status ${c.status === 'publicado' ? 'pub' : 'ras'}`}>
                      {c.status === 'publicado' ? 'Publicado' : 'Rascunho'}
                    </span>
                    <span>{c.pages.length} páginas</span>
                    <span>{c.size.w}×{c.size.h}</span>
                    <span>👁 {viewsOf(c.id)} visualizações</span>
                  </div>
                  <div className="catalog-link">
                    <code>/c/{c.slug}</code>
                    <button type="button" className="btn btn-small" onClick={() => copyLink(c)}>
                      {copied === c.id ? 'Copiado ✓' : 'Copiar link'}
                    </button>
                    {c.status === 'publicado' && (
                      <Link className="btn btn-small" href={`/c/${c.slug}`}>Abrir</Link>
                    )}
                    <ShareQr catalog={c} />
                  </div>
                </div>
                <div className="catalog-actions">
                  <Link className="btn btn-small btn-primary" href={`/editar/${c.id}/paginas`}>Editar</Link>
                  <Link className="btn btn-small" href={`/stats/${c.id}`}>Estatísticas</Link>
                  <button type="button" className="btn btn-small" onClick={() => void toggleStatus(c)}>
                    {c.status === 'publicado' ? 'Despublicar' : 'Publicar'}
                  </button>
                  <button type="button" className="btn btn-small" onClick={() => void duplicate(c)}>Duplicar</button>
                  <button type="button" className="btn btn-small btn-danger" onClick={() => void remove(c)}>Excluir</button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      </main>
    </>
  );
}
