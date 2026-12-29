'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Catalog, ViewEvent } from '@/lib/types';
import { getCatalog, getHealth, listEvents } from '@/lib/client';
import AppNav from '@/components/AppNav';
import { IconBack, IconEye, IconPencil } from '@/components/icons';

export default function Estatisticas() {
  const params = useParams<{ id: string }>();
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [events, setEvents] = useState<ViewEvent[]>([]);
  const [missing, setMissing] = useState(false);
  const [localMode, setLocalMode] = useState(false);

  useEffect(() => {
    getHealth().then((h) => setLocalMode(!h.databaseConfigured));
    getCatalog(params.id)
      .then(async (found) => {
        if (!found) { setMissing(true); return; }
        setCatalog(found);
        setEvents(await listEvents(found.id));
      })
      .catch(() => setMissing(true));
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
      <>
        <AppNav ativo="stats" />
        <main className="shell">
          <div className="empty">
            <h2>Catálogo não encontrado</h2>
            <Link href="/" className="btn btn-primary">Voltar ao início</Link>
          </div>
        </main>
      </>
    );
  }
  if (!catalog) {
    return (
      <>
        <AppNav ativo="stats" />
        <main className="shell"><p className="hint">Carregando estatísticas…</p></main>
      </>
    );
  }

  return (
    <>
      <AppNav ativo="stats" />
      <main className="shell">
      {/* Barra do documento: contexto deste catálogo, fora da barra do app. */}
      <div className="doc-bar doc-bar-solta">
        <Link href="/" className="icon-btn" aria-label="Voltar ao início"
          title="Voltar ao início">
          <IconBack />
        </Link>
        <div className="doc-identidade">
          <span className="doc-titulo-texto">Estatísticas de {catalog.title}</span>
          <span className="doc-sub">
            <span className={`badge-status ${catalog.status === 'publicado' ? 'pub' : 'ras'}`}>
              {catalog.status === 'publicado' ? 'Publicado' : 'Rascunho'}
            </span>
            <code>/c/{catalog.slug}</code>
          </span>
        </div>
        <div className="doc-acoes">
          {catalog.status === 'publicado' ? (
            <Link href={`/c/${catalog.slug}`} className="btn btn-small doc-acao"
              title="Abrir o link público do catálogo">
              <IconEye /><span className="doc-acao-rotulo">Ver catálogo</span>
            </Link>
          ) : (
            <span className="btn btn-small doc-acao disabled" aria-disabled="true"
              title="Publique o catálogo para o link público funcionar">
              <IconEye /><span className="doc-acao-rotulo">Ver catálogo</span>
            </span>
          )}
          <Link href={`/editar/${catalog.id}/paginas`} className="btn btn-small btn-primary">
            <IconPencil /><span>Editar catálogo</span>
          </Link>
        </div>
      </div>

      <section className="stats-grid" aria-label="Resumo do catálogo">
        <div className="stat-card"><div className="num">{views.length}</div><div className="rotulo">Visualizações</div></div>
        <div className="stat-card"><div className="num">{whats.length}</div><div className="rotulo">Cliques no WhatsApp</div></div>
        <div className="stat-card"><div className="num">{popups.length}</div><div className="rotulo">Aberturas de “Saiba mais”</div></div>
        <div className="stat-card"><div className="num">{clickRate}%</div><div className="rotulo">Taxa de clique (cliques ÷ visualizações)</div></div>
      </section>

      <section className="panel" aria-label="Visualizações dos últimos 14 dias">
        <h3>Visualizações — últimos 14 dias</h3>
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
        <h3>Páginas/itens mais clicados</h3>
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
      {localMode && (
        <p className="hint" style={{ marginTop: 14 }}>
          Modo local: estas estatísticas contam aberturas e cliques feitos
          neste navegador. Com o banco em produção, valem para qualquer
          visitante do link público.
        </p>
      )}
      </main>
    </>
  );
}
