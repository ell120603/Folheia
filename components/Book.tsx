'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Catalog, FONT_STACKS, Page } from '@/lib/types';
import { playPageSound } from '@/lib/sound';

interface BookProps {
  catalog: Catalog;
  compact?: boolean;
  onWhatsapp?: () => void;
}

/**
 * Reenquadramento ao vivo da foto (zoom/posição gravados na página):
 * object-position desloca o enquadramento e transform scale aproxima.
 * Vale na prévia e no catálogo público, sem precisar reenviar a foto.
 */
function frameStyle(page: Page): React.CSSProperties {
  const zoom = page.imageZoom ?? 1;
  return {
    objectPosition: `${page.imagePosX ?? 50}% ${page.imagePosY ?? 50}%`,
    ...(zoom > 1 ? { transform: `scale(${zoom})` } : {}),
  };
}

function themeBackground(catalog: Catalog): string {
  const t = catalog.theme;
  if (t.bgMode === 'imagem' && t.bgImage) return `url(${t.bgImage}) center/cover no-repeat`;
  if (t.bgMode === 'gradiente') return `radial-gradient(ellipse at 50% 30%, ${t.gradientFrom}, ${t.gradientTo} 75%)`;
  return t.bg;
}

export function PageView({ catalog, page, pageNumber, onWhatsapp }: {
  catalog: Catalog; page: Page | null; pageNumber: number; onWhatsapp?: () => void;
}) {
  const t = catalog.theme;
  const style = {
    background: t.pageBg,
    color: t.text,
    fontFamily: FONT_STACKS[t.font],
    ['--accent' as string]: t.accent,
  } as React.CSSProperties;

  if (!page) return <div className="pg pg-blank" style={style} />;

  const wa = catalog.whatsapp.replace(/\D/g, '');
  const cta = page.ctaLabel ? (
    wa ? (
      <a className="pg-cta" href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer"
        onClick={(e) => { e.stopPropagation(); onWhatsapp?.(); }}>
        {page.ctaLabel}
      </a>
    ) : <span className="pg-cta">{page.ctaLabel}</span>
  ) : null;

  if (page.type === 'capa') {
    const layout = page.coverLayout ?? 'classica';
    const titleStyle: React.CSSProperties = page.titleColor ? { color: page.titleColor } : {};
    const titleClass = `capa-titulo capa-titulo-${page.titleSize ?? 'm'}`;
    const shine = catalog.effects.shine && <div className="capa-brilho" aria-hidden />;
    const rodape = catalog.subtitle && <p className="capa-rodape">{catalog.subtitle}</p>;

    if (layout === 'minimalista') {
      return (
        <div className="pg pg-capa capa-minimalista" style={{ ...style, background: themeBackground(catalog), color: '#fff' }}>
          {shine}
          <h2 className={titleClass} style={titleStyle}>{page.title}</h2>
          {page.description && <p className="capa-sub">{page.description}</p>}
          {rodape}
        </div>
      );
    }

    if (layout === 'foto-total') {
      return (
        <div className="pg pg-capa capa-foto-total" style={{ ...style, background: themeBackground(catalog), color: '#fff' }}>
          {page.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="capa-foto-fundo" src={page.image} alt="" style={frameStyle(page)} />
          )}
          <div className="capa-veu" aria-hidden />
          {shine}
          <div className="capa-conteudo-baixo">
            <h2 className={titleClass} style={titleStyle}>{page.title}</h2>
            {page.description && <p className="capa-sub">{page.description}</p>}
          </div>
          {rodape}
        </div>
      );
    }

    const fotoToda = page.imageMode === 'cover' && page.image;
    return (
      <div className={`pg pg-capa${layout === 'oferta' ? ' capa-oferta-layout' : ''}`}
        style={{ ...style, background: themeBackground(catalog), color: '#fff' }}>
        {fotoToda && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="capa-foto-fundo" src={page.image} alt="" style={frameStyle(page)} />
            <div className="capa-veu capa-veu-suave" aria-hidden />
          </>
        )}
        {shine}
        <div className="capa-moldura" aria-hidden />
        {layout === 'oferta' && page.offerText && (
          <p className="capa-oferta-texto">{page.offerText}</p>
        )}
        {page.image && !fotoToda && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="capa-img" src={page.image} alt="" style={frameStyle(page)} />
        )}
        <h2 className={titleClass} style={titleStyle}>{page.title}</h2>
        {page.description && <p className="capa-sub">{page.description}</p>}
        {rodape}
      </div>
    );
  }

  if (page.type === 'texto') {
    const fotoToda = page.imageMode === 'cover' && page.image;
    return (
      <div className="pg pg-texto" style={{ ...style, background: themeBackground(catalog), color: '#fff' }}>
        {fotoToda && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="capa-foto-fundo" src={page.image} alt="" style={frameStyle(page)} />
            <div className="capa-veu capa-veu-suave" aria-hidden />
          </>
        )}
        {catalog.effects.shine && <div className="capa-brilho" aria-hidden />}
        {page.image && !fotoToda && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="capa-img" src={page.image} alt="" style={frameStyle(page)} />
        )}
        <h2>{page.title}</h2>
        <p>{page.description}</p>
        {cta}
        <span className="pg-num">{pageNumber}</span>
      </div>
    );
  }

  // produto / serviço / prato — preço é opcional
  const cover = page.imageMode === 'cover' && page.image;
  return (
    <div className={`pg pg-produto${cover ? ' pg-cover' : ''}`} style={style}>
      <div className="pg-foto" style={{ background: cover ? undefined : themeBackground(catalog) }}>
        {page.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={page.image} alt={page.title}
            className={catalog.effects.zoom && !(page.imageZoom && page.imageZoom > 1) ? 'com-zoom' : ''}
            style={{ objectFit: cover ? 'cover' : 'contain', ...frameStyle(page) }} />
        ) : (
          <div className="pg-sem-foto">Sem foto — adicione no editor</div>
        )}
        {page.badge && <span className="pg-badge">{page.badge}</span>}
      </div>
      <div className="pg-info">
        <h3>{page.title}</h3>
        {page.description && <p>{page.description}</p>}
        {(page.priceFrom || page.price) && (
          <div className="pg-preco">
            {page.priceFrom && <del>{page.priceFrom}</del>}
            {page.price && <b>{page.price}</b>}
          </div>
        )}
        {cta}
      </div>
      <span className="pg-num">{pageNumber}</span>
    </div>
  );
}

export default function Book({ catalog, compact = false, onWhatsapp }: BookProps) {
  const pages = catalog.pages;
  const leaves = useMemo(() => {
    const out: { front: Page | null; back: Page | null }[] = [];
    for (let i = 0; i < pages.length; i += 2) {
      out.push({ front: pages[i] ?? null, back: pages[i + 1] ?? null });
    }
    return out.length ? out : [{ front: null, back: null }];
  }, [pages]);

  const [flipped, setFlipped] = useState(0); // folhas viradas (desktop)
  const [single, setSingle] = useState(0); // página atual (celular)
  const [muted, setMuted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 700px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => { setFlipped(0); setSingle(0); }, [catalog.id]);

  const sound = useCallback(() => {
    if (catalog.effects.sound && !muted) playPageSound();
  }, [catalog.effects.sound, muted]);

  const next = useCallback(() => {
    if (busy) return;
    if (isMobile) {
      if (single < pages.length - 1) { sound(); setSingle(single + 1); }
      return;
    }
    if (flipped < leaves.length) {
      sound(); setBusy(true); setFlipped(flipped + 1);
      window.setTimeout(() => setBusy(false), 1100);
    }
  }, [busy, isMobile, single, pages.length, flipped, leaves.length, sound]);

  const prev = useCallback(() => {
    if (busy) return;
    if (isMobile) {
      if (single > 0) { sound(); setSingle(single - 1); }
      return;
    }
    if (flipped > 0) {
      sound(); setBusy(true); setFlipped(flipped - 1);
      window.setTimeout(() => setBusy(false), 1100);
    }
  }, [busy, isMobile, single, flipped, sound]);

  useEffect(() => {
    if (compact) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, compact]);

  const ar = catalog.size.w / catalog.size.h;
  const posLabel = isMobile
    ? (single === 0 ? 'Capa' : single === pages.length - 1 ? 'Contracapa' : `Página ${single + 1} de ${pages.length}`)
    : (flipped === 0 ? 'Capa' : flipped === leaves.length ? 'Contracapa' : `Páginas ${flipped * 2}–${flipped * 2 + 1}`);

  return (
    <div className={`book-stage${compact ? ' compact' : ''}`}
      style={{ ['--ar' as string]: ar } as React.CSSProperties}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (dx < -40) next();
        if (dx > 40) prev();
      }}>
      {isMobile ? (
        <div className="book-single" key={single} onClick={next}>
          <PageView catalog={catalog} page={pages[single] ?? null} pageNumber={single + 1} onWhatsapp={onWhatsapp} />
        </div>
      ) : (
        <div className={`book${flipped === 0 ? ' fechado' : flipped === leaves.length ? ' fim' : ' aberto'}`}>
          {leaves.map((leaf, i) => (
            <div key={i}
              className={`leaf${i < flipped ? ' flipped' : ''}${busy && (i === flipped - 1 || i === flipped) ? ' flipping' : ''}`}
              style={{ zIndex: i < flipped ? i : leaves.length - i }}
              onClick={() => (i < flipped ? prev() : next())}>
              <div className={`face front${catalog.effects.shadow ? ' com-sombra' : ''}`}>
                <PageView catalog={catalog} page={leaf.front} pageNumber={i * 2 + 1} onWhatsapp={onWhatsapp} />
              </div>
              <div className={`face back${catalog.effects.shadow ? ' com-sombra' : ''}`}>
                <PageView catalog={catalog} page={leaf.back} pageNumber={i * 2 + 2} onWhatsapp={onWhatsapp} />
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="book-controls">
        <button type="button" onClick={prev} aria-label="Página anterior">‹</button>
        <span>{posLabel}</span>
        <button type="button" onClick={next} aria-label="Próxima página">›</button>
        {catalog.effects.sound && (
          <button type="button" className="book-mute" onClick={() => setMuted(!muted)}
            aria-label={muted ? 'Ligar som' : 'Desligar som'} title="Som ao virar a página">
            {muted ? '🔇' : '🔊'}
          </button>
        )}
      </div>
    </div>
  );
}
