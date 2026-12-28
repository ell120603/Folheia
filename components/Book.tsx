'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Catalog, FONT_STACKS, Page, resolveEffects } from '@/lib/types';
import { playPageSound } from '@/lib/sound';

interface BookProps {
  catalog: Catalog;
  compact?: boolean;
  onWhatsapp?: () => void;
}

const FLIP_MS = { lenta: 1500, normal: 1100, rapida: 650 } as const;

/**
 * Reenquadramento ao vivo da foto (zoom/posição gravados na página):
 * object-position desloca o enquadramento e transform scale aproxima.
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

/** Cor de texto legível sobre o fundo do tema (tema claro pede texto escuro). */
function textOnTheme(catalog: Catalog): string {
  const t = catalog.theme;
  if (t.bgMode === 'imagem') return '#fff';
  const ref = t.bgMode === 'gradiente' ? t.gradientFrom : t.bg;
  const m = ref.replace('#', '');
  if (m.length < 6) return '#fff';
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m.slice(i, i + 2), 16));
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum > 0.62 ? t.text : '#fff';
}

/** Descrição com parágrafos: cada quebra de linha vira um parágrafo. */
function Paragraphs({ text }: { text: string }) {
  const parts = text.split(/\n+/).map((x) => x.trim()).filter(Boolean);
  return <>{parts.map((part, i) => <p key={i}>{part}</p>)}</>;
}

/** Corpo de texto longo: parágrafos, tamanho, colunas e rolagem interna. */
function CorpoTexto({ page }: { page: Page }) {
  const parts = page.description.split(/\n+/).map((x) => x.trim()).filter(Boolean);
  const cls = `texto-corpo corpo-${page.textSize ?? 'm'}${page.textColumns === 2 ? ' colunas-2' : ''}`;
  if (page.textColumns === 2 && parts.length > 1) {
    // Duas metades em grade: rola na vertical sem transbordar para o lado
    // (column-count com altura fixa criaria colunas extras horizontais).
    const meio = Math.ceil(parts.length / 2);
    return (
      <div className={cls}>
        <div>{parts.slice(0, meio).map((part, i) => <p key={i}>{part}</p>)}</div>
        <div>{parts.slice(meio).map((part, i) => <p key={i}>{part}</p>)}</div>
      </div>
    );
  }
  return <div className={cls}><Paragraphs text={page.description} /></div>;
}

/** Bloco de texto extra livre sobre a página (não bloqueia o clique de virar). */
function ExtraText({ catalog, page }: { catalog: Catalog; page: Page }) {
  const text = page.extraText?.trim();
  if (!text) return null;
  const estilo = page.extraStyle ?? 'selo';
  const pos = page.extraPosition ?? 'topo-direita';
  const cor = page.extraColor ?? catalog.theme.accent;
  const m = cor.replace('#', '');
  const lum = m.length >= 6
    ? (0.2126 * parseInt(m.slice(0, 2), 16)
      + 0.7152 * parseInt(m.slice(2, 4), 16)
      + 0.0722 * parseInt(m.slice(4, 6), 16)) / 255
    : 1;
  const style: React.CSSProperties = estilo === 'simples'
    ? { color: cor }
    : { background: cor, color: lum > 0.55 ? '#14100a' : '#fff' };
  return (
    <span className={`pg-extra extra-${estilo} extra-pos-${pos}`} style={style} aria-hidden>
      {text}
    </span>
  );
}

/** Partículas douradas subindo (CSS puro, posições determinísticas). */
function Sparkles() {
  const parts = useMemo(
    () => Array.from({ length: 18 }, (_, i) => ({
      left: (i * 53 + 7) % 96,
      size: 3 + ((i * 7) % 4),
      delay: (i % 9) * 0.7,
      dur: 4.5 + ((i * 13) % 30) / 10,
    })),
    [],
  );
  return (
    <div className="sparkles" aria-hidden>
      {parts.map((p, i) => (
        <span key={i} style={{
          left: `${p.left}%`, width: p.size, height: p.size,
          animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`,
        }} />
      ))}
    </div>
  );
}

export function PageView({ catalog, page, pageNumber, onWhatsapp }: {
  catalog: Catalog; page: Page | null; pageNumber: number; onWhatsapp?: () => void;
}) {
  const t = catalog.theme;
  const fx = resolveEffects(catalog.effects);
  const style = {
    background: t.pageBg,
    color: t.text,
    fontFamily: FONT_STACKS[t.font] ?? FONT_STACKS.serif,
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

  const shine = fx.shine && (
    <div className={`capa-brilho brilho-${fx.shineSpeed}`} aria-hidden />
  );
  const overlays = (
    <>
      {fx.vignette && <div className="pg-vinheta" aria-hidden />}
      {fx.paperTexture && <div className="pg-textura" aria-hidden />}
    </>
  );
  const pageNum = (t.showPageNumbers ?? true)
    ? <span className="pg-num">{pageNumber}</span> : null;
  const extra = <ExtraText catalog={catalog} page={page} />;
  const posClass = page.textPosition ? ` texto-${page.textPosition}` : '';

  if (page.type === 'capa') {
    const layout = page.coverLayout ?? 'classica';
    const titleStyle: React.CSSProperties = page.titleColor ? { color: page.titleColor } : {};
    const titleClass = `capa-titulo capa-titulo-${page.titleSize ?? 'm'} titulo-anim-${fx.titleAnimation}`;
    const rodape = catalog.subtitle && <p className="capa-rodape">{catalog.subtitle}</p>;
    const sparkles = fx.sparkles && <Sparkles />;

    if (layout === 'minimalista') {
      return (
        <div className={`pg pg-capa capa-minimalista${posClass}`} style={{ ...style, background: themeBackground(catalog), color: textOnTheme(catalog) }}>
          {shine}{sparkles}{overlays}
          <h2 className={titleClass} style={titleStyle}>{page.title}</h2>
          {page.description && <p className="capa-sub">{page.description}</p>}
          {rodape}
          {extra}
        </div>
      );
    }

    if (layout === 'foto-total') {
      return (
        <div className={`pg pg-capa capa-foto-total${posClass}`} style={{ ...style, background: themeBackground(catalog), color: textOnTheme(catalog) }}>
          {page.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="capa-foto-fundo" src={page.image} alt="" style={frameStyle(page)} />
          )}
          <div className="capa-veu" aria-hidden />
          {shine}{sparkles}{overlays}
          <div className="capa-conteudo-baixo">
            <h2 className={titleClass} style={titleStyle}>{page.title}</h2>
            {page.description && <p className="capa-sub">{page.description}</p>}
          </div>
          {rodape}
          {extra}
        </div>
      );
    }

    const fotoToda = page.imageMode === 'cover' && page.image;
    return (
      <div className={`pg pg-capa${layout === 'oferta' ? ' capa-oferta-layout' : ''}${posClass}`}
        style={{ ...style, background: themeBackground(catalog), color: textOnTheme(catalog) }}>
        {fotoToda && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="capa-foto-fundo" src={page.image} alt="" style={frameStyle(page)} />
            <div className="capa-veu capa-veu-suave" aria-hidden />
          </>
        )}
        {shine}{sparkles}{overlays}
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
        {extra}
      </div>
    );
  }

  if (page.type === 'texto') {
    const layout = page.textLayout ?? 'centralizado';
    const fotoToda = layout !== 'foto-topo' && page.imageMode === 'cover' && page.image;
    const align = page.align ?? (layout === 'centralizado' ? 'centro' : 'esquerda');
    return (
      <div className={`pg pg-texto texto-layout-${layout} align-${align}${posClass}`}
        style={{ ...style, background: themeBackground(catalog), color: textOnTheme(catalog) }}>
        {fotoToda && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="capa-foto-fundo" src={page.image} alt="" style={frameStyle(page)} />
            <div className="capa-veu capa-veu-suave" aria-hidden />
          </>
        )}
        {shine}
        {fx.sparkles && <Sparkles />}
        {overlays}
        {fx.pageFrame && <div className="pg-moldura" aria-hidden />}
        {layout === 'foto-topo' && page.image && (
          <div className="texto-foto-topo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={page.image} alt="" style={{
              objectFit: page.imageMode === 'cover' ? 'cover' : 'contain',
              ...frameStyle(page),
            }} />
          </div>
        )}
        <div className="texto-conteudo">
          {page.image && !fotoToda && layout !== 'foto-topo' && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="capa-img" src={page.image} alt="" style={frameStyle(page)} />
          )}
          <h2>{page.title}</h2>
          {page.description && <CorpoTexto page={page} />}
          {cta}
        </div>
        {extra}
        {pageNum}
      </div>
    );
  }

  // produto / serviço / prato — preço é opcional
  const layout = page.pageLayout ?? t.defaultPageLayout ?? 'padrao';
  const align = page.align ?? (layout === 'centralizado' ? 'centro' : 'esquerda');
  const fotoTotal = layout === 'foto-total' || (layout === 'padrao' && page.imageMode === 'cover' && !!page.image);
  const informativo = layout === 'informativo';
  const info = (
    <div className={`pg-info align-${align}`}>
      <h3>{page.title}</h3>
      {page.description && (informativo ? (
        <CorpoTexto page={page} />
      ) : (
        <div className="pg-desc"><Paragraphs text={page.description} /></div>
      ))}
      {(page.priceFrom || page.price) && (
        <div className="pg-preco">
          {page.priceFrom && <del>{page.priceFrom}</del>}
          {page.price && (
            <b style={t.priceColor ? { color: t.priceColor } : undefined}>{page.price}</b>
          )}
        </div>
      )}
      {cta}
      {catalog.promoNote && <p className="pg-promo">{catalog.promoNote}</p>}
    </div>
  );
  const foto = (
    <div className="pg-foto" style={{ background: fotoTotal ? undefined : themeBackground(catalog) }}>
      {page.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={page.image} alt={page.title}
          className={fx.zoom && !(page.imageZoom && page.imageZoom > 1) ? 'com-zoom' : ''}
          style={{
            objectFit: fotoTotal || page.imageMode === 'cover' ? 'cover' : 'contain',
            ...frameStyle(page),
          }} />
      ) : informativo ? null : (
        <div className="pg-sem-foto">Sem foto — adicione no editor</div>
      )}
      {page.badge && (
        <span className="pg-badge"
          style={t.badgeColor ? { background: t.badgeColor } : undefined}>
          {page.badge}
        </span>
      )}
    </div>
  );

  return (
    <div className={`pg pg-produto layout-${layout}${fotoTotal ? ' pg-cover' : ''}${posClass}`} style={style}>
      {!(informativo && !page.image) && foto}
      {info}
      {overlays}
      {fx.pageFrame && <div className="pg-moldura" aria-hidden />}
      {extra}
      {pageNum}
    </div>
  );
}

export default function Book({ catalog, compact = false, onWhatsapp }: BookProps) {
  const pages = catalog.pages;
  const fx = resolveEffects(catalog.effects);
  const flipMs = FLIP_MS[fx.flipSpeed];
  const leaves = useMemo(() => {
    const out: { front: Page | null; back: Page | null }[] = [];
    for (let i = 0; i < pages.length; i += 2) {
      out.push({ front: pages[i] ?? null, back: pages[i + 1] ?? null });
    }
    return out.length ? out : [{ front: null, back: null }];
  }, [pages]);

  const [flipped, setFlipped] = useState(0); // folhas viradas (livro 3D)
  const [single, setSingle] = useState(0); // página atual (celular / deslizar / fade)
  const [dir, setDir] = useState<1 | -1>(1);
  const [muted, setMuted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [indexOpen, setIndexOpen] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const touchX = useRef<number | null>(null);

  // Deslizar/fade mostram uma página por vez (também no desktop):
  // no livro aberto de duas páginas esses estilos não têm folha para animar.
  const singleMode = isMobile || fx.flipStyle !== '3d';

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 700px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => { setFlipped(0); setSingle(0); }, [catalog.id]);

  // Confete discreto só na primeira abertura da sessão (público).
  useEffect(() => {
    if (compact || !fx.confettiOnOpen) return;
    const key = `folheia:confetti:${catalog.id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    setConfetti(true);
    const t = window.setTimeout(() => setConfetti(false), 2800);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalog.id, compact]);

  const sound = useCallback(() => {
    if (fx.sound && !muted) playPageSound(fx.soundStyle, fx.volume, flipMs / 1100);
  }, [fx.sound, fx.soundStyle, fx.volume, flipMs, muted]);

  const next = useCallback(() => {
    if (busy) return;
    if (singleMode) {
      if (single < pages.length - 1) { sound(); setDir(1); setSingle(single + 1); }
      return;
    }
    if (flipped < leaves.length) {
      sound(); setBusy(true); setFlipped(flipped + 1);
      window.setTimeout(() => setBusy(false), flipMs);
    }
  }, [busy, singleMode, single, pages.length, flipped, leaves.length, sound, flipMs]);

  const prev = useCallback(() => {
    if (busy) return;
    if (singleMode) {
      if (single > 0) { sound(); setDir(-1); setSingle(single - 1); }
      return;
    }
    if (flipped > 0) {
      sound(); setBusy(true); setFlipped(flipped - 1);
      window.setTimeout(() => setBusy(false), flipMs);
    }
  }, [busy, singleMode, single, flipped, sound, flipMs]);

  const goTo = useCallback((idx: number) => {
    setIndexOpen(false);
    if (singleMode) { setDir(idx >= single ? 1 : -1); setSingle(idx); return; }
    setFlipped(Math.ceil(idx / 2));
  }, [singleMode, single]);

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
  const posLabel = singleMode
    ? (single === 0 ? 'Capa' : single === pages.length - 1 ? 'Contracapa' : `Página ${single + 1} de ${pages.length}`)
    : (flipped === 0 ? 'Capa' : flipped === leaves.length ? 'Contracapa' : `Páginas ${flipped * 2}–${flipped * 2 + 1}`);

  const wa = catalog.whatsapp.replace(/\D/g, '');
  const showIndex = !compact && (catalog.theme.showIndex ?? true) && pages.length > 2;
  const glowColor = fx.ambientGlow === 'dourado'
    ? 'rgba(212,175,55,.35)'
    : fx.ambientGlow === 'tema' ? catalog.theme.accent : null;

  return (
    <div className={`book-stage${compact ? ' compact' : ''}`}
      style={{
        ['--ar' as string]: ar,
        ['--flip-ms' as string]: `${flipMs}ms`,
      } as React.CSSProperties}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (dx < -40) next();
        if (dx > 40) prev();
      }}>
      {!compact && glowColor && (
        <div className="ambient-glow" aria-hidden
          style={{ background: `radial-gradient(ellipse at 50% 45%, ${glowColor}, transparent 65%)` }} />
      )}
      {confetti && (
        <div className="confetti" aria-hidden>
          {Array.from({ length: 36 }, (_, i) => (
            <span key={i} style={{
              left: `${(i * 29 + 3) % 100}%`,
              background: [catalog.theme.accent, '#f3e3b3', '#ffffff'][i % 3],
              animationDelay: `${(i % 12) * 0.09}s`,
              transform: `rotate(${(i * 47) % 360}deg)`,
            }} />
          ))}
        </div>
      )}
      {singleMode ? (
        <div
          className={`book-single flip-${fx.flipStyle} dir-${dir > 0 ? 'next' : 'prev'} sombra-${fx.bookShadow}`}
          key={single} onClick={next}>
          <PageView catalog={catalog} page={pages[single] ?? null} pageNumber={single + 1} onWhatsapp={onWhatsapp} />
        </div>
      ) : (
        <div className={`book sombra-${fx.bookShadow}${flipped === 0 ? ' fechado' : flipped === leaves.length ? ' fim' : ' aberto'}`}>
          {leaves.map((leaf, i) => (
            <div key={i}
              className={`leaf${i < flipped ? ' flipped' : ''}${busy && (i === flipped - 1 || i === flipped) ? ' flipping' : ''}`}
              style={{ zIndex: i < flipped ? i : leaves.length - i }}
              onClick={() => (i < flipped ? prev() : next())}>
              <div className={`face front${fx.shadow ? ' com-sombra' : ''}`}>
                <PageView catalog={catalog} page={leaf.front} pageNumber={i * 2 + 1} onWhatsapp={onWhatsapp} />
              </div>
              <div className={`face back${fx.shadow ? ' com-sombra' : ''}`}>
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
        {showIndex && (
          <button type="button" className="book-index-btn" onClick={() => setIndexOpen(!indexOpen)}
            aria-label="Índice do catálogo" title="Índice">☰</button>
        )}
        {fx.sound && fx.soundStyle !== 'nenhum' && (
          <button type="button" className="book-mute" onClick={() => setMuted(!muted)}
            aria-label={muted ? 'Ligar som' : 'Desligar som'} title="Som ao virar a página">
            {muted ? '🔇' : '🔊'}
          </button>
        )}
      </div>
      {indexOpen && showIndex && (
        <nav className="book-index" aria-label="Índice">
          {pages.map((p, i) => (
            <button key={p.id} type="button" onClick={() => goTo(i)}>
              <span>{i + 1}</span>
              <b>{p.title || (p.type === 'capa' ? 'Capa' : p.type === 'texto' ? 'Texto' : 'Item')}</b>
              <small>{p.type === 'capa' ? 'Capa' : p.type === 'texto' ? 'Texto' : 'Item'}</small>
            </button>
          ))}
        </nav>
      )}
      {!compact && catalog.theme.floatingWhatsapp && wa && (
        <a className="wa-float" href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer"
          onClick={() => onWhatsapp?.()} aria-label="Pedir pelo WhatsApp" title="Pedir pelo WhatsApp">
          💬
        </a>
      )}
    </div>
  );
}
