'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Catalog, ViewEvent } from '@/lib/types';
import { deleteCatalog, loadCatalogs, loadEvents, saveCatalogs, uid, uniqueSlug } from '@/lib/store';
import ShareQr from '@/components/ShareQr';

export default function Dashboard() {
  const [catalogs, setCatalogs] = useState<Catalog[] | null>(null);
  const [events, setEvents] = useState<ViewEvent[]>([]);
  const [copied, setCopied] = useState<string>('');

  useEffect(() => {
    setCatalogs(loadCatalogs());
    setEvents(loadEvents());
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

  function persist(next: Catalog[]) {
    setCatalogs(next);
    saveCatalogs(next);
  }

  function duplicate(c: Catalog) {
    if (!catalogs) return;
    const copy: Catalog = JSON.parse(JSON.stringify(c));
    copy.id = uid();
    copy.title = `${c.title} (cópia)`;
    copy.slug = uniqueSlug(copy.title, catalogs);
    copy.status = 'rascunho';
    copy.pages = copy.pages.map((p) => ({ ...p, id: uid() }));
    copy.createdAt = new Date().toISOString();
    copy.updatedAt = copy.createdAt;
    persist([copy, ...catalogs]);
  }

  function remove(c: Catalog) {
    if (!catalogs) return;
    if (!window.confirm(`Excluir o catálogo "${c.title}"? Isso não tem volta.`)) return;
    deleteCatalog(c.id);
    setCatalogs(catalogs.filter((x) => x.id !== c.id));
    setEvents(loadEvents());
  }

  function toggleStatus(c: Catalog) {
    if (!catalogs) return;
    persist(catalogs.map((x) => (x.id === c.id
      ? { ...x, status: x.status === 'publicado' ? 'rascunho' as const : 'publicado' as const }
      : x)));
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
    <main className="shell">
      <header className="topbar">
        <Link href="/" className="logo">Folhe<b>ia</b></Link>
        <Link href="/novo" className="btn btn-primary">+ Novo catálogo</Link>
      </header>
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
        <h3 className="serif" style={{ color: 'var(--gold2)' }}>Visualizações — últimos 7 dias</h3>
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
                  <Link className="btn btn-small btn-primary" href={`/editar/${c.id}`}>Editar</Link>
                  <Link className="btn btn-small" href={`/stats/${c.id}`}>Estatísticas</Link>
                  <button type="button" className="btn btn-small" onClick={() => toggleStatus(c)}>
                    {c.status === 'publicado' ? 'Despublicar' : 'Publicar'}
                  </button>
                  <button type="button" className="btn btn-small" onClick={() => duplicate(c)}>Duplicar</button>
                  <button type="button" className="btn btn-small btn-danger" onClick={() => remove(c)}>Excluir</button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
