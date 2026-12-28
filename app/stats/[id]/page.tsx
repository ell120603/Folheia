'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Catalog, ViewEvent } from '@/lib/types';
import { loadCatalogs, loadEvents } from '@/lib/store';

export default function Estatisticas() {
  const params = useParams<{ id: string }>();
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [events, setEvents] = useState<ViewEvent[]>([]);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const found = loadCatalogs().find((c) => c.id === params.id);
    if (!found) { setMissing(true); return; }
    setCatalog(found);
    setEvents(loadEvents().filter((e) => e.catalogId === found.id));
  }, [params.id]);

  const views = events.filter((e) => e.type === 'view');
  const whats = events.filter((e) => e.type === 'whatsapp');
  const popups = events.filter((e) => e.type === 'popup');
  const clickRate = views.length
    ? Math.round(((whats.length + popups.length) / views.length) * 100)
    : 0;

  const last14 = useMemo(() => {
    const days: { label: string; count: number }[] = [];
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toDateString();
      days.push({
        label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
        count: views.filter((e) => new Date(e.at).toDateString() === key).length,
      });
    }
    return days;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events]);
  const maxDay = Math.max(1, ...last14.map((d) => d.count));

  // Cliques por página/item: só eventos novos guardam a página de origem.
  const byPage = useMemo(() => {
    const map = new Map<string, { title: string; whats: number; popups: number }>();
    [...whats, ...popups].forEach((e) => {
      if (!e.pageTitle) return;
      const cur = map.get(e.pageTitle) ?? { title: e.pageTitle, whats: 0, popups: 0 };
      if (e.type === 'whatsapp') cur.whats += 1;
      else cur.popups += 1;
      map.set(e.pageTitle, cur);
    });
    return [...map.values()]
      .sort((a, b) => (b.whats + b.popups) - (a.whats + a.popups))
      .slice(0, 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events]);

  if (missing) {
    return (
      <main className="shell">
        <div className="empty">
          <h2>Catálogo não encontrado</h2>
          <Link href="/" className="btn btn-primary">Voltar ao painel</Link>
        </div>
      </main>
    );
  }
  if (!catalog) return <main className="shell"><p className="hint">Carregando estatísticas…</p></main>;

  return (
    <main className="shell">
      <header className="topbar">
        <Link href="/" className="logo">Folhe<b>ia</b></Link>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link href={`/editar/${catalog.id}`} className="btn">Editar catálogo</Link>
          <Link href="/" className="btn">← Painel</Link>
        </div>
      </header>
      <p className="tagline">
        Estatísticas de <b style={{ color: 'var(--gold2)' }}>{catalog.title}</b>
        {' '}· <code>/c/{catalog.slug}</code>
      </p>

      <section className="stats-grid" aria-label="Resumo do catálogo">
        <div className="stat-card"><div className="num">{views.length}</div><div className="rotulo">Visualizações</div></div>
        <div className="stat-card"><div className="num">{whats.length}</div><div className="rotulo">Cliques no WhatsApp</div></div>
        <div className="stat-card"><div className="num">{popups.length}</div><div className="rotulo">Aberturas de “Saiba mais”</div></div>
        <div className="stat-card"><div className="num">{clickRate}%</div><div className="rotulo">Taxa de clique (cliques ÷ visualizações)</div></div>
      </section>

      <section className="panel" aria-label="Visualizações dos últimos 14 dias">
        <h3 className="serif" style={{ color: 'var(--gold2)' }}>Visualizações — últimos 14 dias</h3>
        <div className="chart chart-14">
          {last14.map((d, i) => (
            <div className="chart-col" key={i}>
              <b>{d.count}</b>
              <div className="chart-bar" style={{ height: `${Math.max(3, (d.count / maxDay) * 78)}%` }} />
              <span>{d.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel" aria-label="Páginas mais clicadas" style={{ marginTop: 14 }}>
        <h3 className="serif" style={{ color: 'var(--gold2)' }}>Páginas/itens mais clicados</h3>
        {byPage.length ? (
          <div className="stats-table">
            {byPage.map((row) => (
              <div className="stats-row" key={row.title}>
                <b>{row.title}</b>
                <span>{row.whats} WhatsApp · {row.popups} “Saiba mais”</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="hint">
            Ainda sem cliques registrados por página. Cliques novos no WhatsApp e no
            “Saiba mais” passam a guardar a página de origem e aparecem aqui —
            cliques antigos não tinham essa informação.
          </p>
        )}
      </section>
      <p className="hint" style={{ marginTop: 14 }}>
        Estatísticas locais desta versão: contam aberturas e cliques feitos neste
        navegador. Na fase da nuvem passam a valer para qualquer visitante.
      </p>
    </main>
  );
}
