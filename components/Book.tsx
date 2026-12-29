'use client';

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Catalog, FONT_STACKS, Page, TextFont, resolveEffects, whatsappNumero } from '@/lib/types';
import { playPageSound } from '@/lib/sound';

interface BookProps {
  catalog: Catalog;
  compact?: boolean;
  forceSingle?: boolean; // prévia celular no editor
  focusPageId?: string; // editor: canvas acompanha a página selecionada
  editableLogo?: boolean; // editor: logo da capa arrastável na prévia
  onLogoMove?: (pageId: string, x: number, y: number) => void;
  onWhatsapp?: (page?: Page) => void;
  onPopup?: (page: Page) => void;
}

const FLIP_MS = { lenta: 1500, normal: 1100, rapida: 650 } as const;

/** Fonte de um texto: escolha da página ou, sem escolha, a do tema. */
function fontStack(catalog: Catalog, font?: TextFont): string {
  return font && font !== 'tema'
    ? FONT_STACKS[font] ?? FONT_STACKS[catalog.theme.font]
    : FONT_STACKS[catalog.theme.font] ?? FONT_STACKS.serif;
}
/** Escala de tamanho em % (70–170) virando multiplicador CSS. */
function escala(v?: number): number {
  return Math.min(170, Math.max(70, v ?? 100)) / 100;
}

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
  const style: React.CSSProperties = {
    ...(estilo === 'simples'
      ? { color: cor }
      : { background: cor, color: lum > 0.55 ? '#14100a' : '#fff' }),
    fontFamily: fontStack(catalog, page.extraFont),
    ['--extra-scale' as string]: escala(page.extraScale),
  } as React.CSSProperties;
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

function PageViewBase({ catalog, page, pageNumber, onWhatsapp, onOpenPopup,
  thumbnail = false, editableLogo = false, onLogoMove }: {
  catalog: Catalog; page: Page | null; pageNumber: number;
  onWhatsapp?: (page?: Page) => void; onOpenPopup?: (page: Page) => void;
  /** Miniatura do editor: sem animações/partículas/botões, só o visual. */
  thumbnail?: boolean;
  editableLogo?: boolean;
  onLogoMove?: (pageId: string, x: number, y: number) => void;
}) {
  const [variantIdx, setVariantIdx] = useState(0);
  useEffect(() => { setVariantIdx(0); }, [page?.id]);
  // Logo arrastável: posição local durante o arrasto (sem re-render do
  // editor a cada movimento); só grava ao soltar.
  const [logoDrag, setLogoDrag] = useState<{ x: number; y: number } | null>(null);
  const logoOffset = useRef({ dx: 0, dy: 0 });
  useEffect(() => {
    if (logoDrag && page
      && Math.abs((page.coverLogoX ?? 50) - logoDrag.x) < 0.6
      && Math.abs((page.coverLogoY ?? 18) - logoDrag.y) < 0.6) {
      setLogoDrag(null);
    }
  }, [page, logoDrag]);
  const t = catalog.theme;
  const fx = resolveEffects(catalog.effects);
  const style = {
    background: t.pageBg,
    color: t.text,
    fontFamily: fontStack(catalog, page?.bodyFont),
    ['--accent' as string]: t.accent,
    ['--fonte-titulo' as string]: fontStack(catalog, page?.titleFont),
    ['--fonte-corpo' as string]: fontStack(catalog, page?.bodyFont),
    ['--escala-titulo' as string]: escala(page?.titleScale),
    ['--escala-corpo' as string]: escala(page?.bodyScale),
    ['--fonte-oferta' as string]: fontStack(catalog, page?.offerFont ?? page?.titleFont),
    ['--escala-oferta' as string]: escala(page?.offerScale ?? page?.titleScale),
    ['--fonte-preco' as string]: fontStack(catalog, page?.priceFont ?? page?.bodyFont),
    ['--escala-preco' as string]: escala(page?.priceScale ?? page?.bodyScale),
    ['--fonte-badge' as string]: fontStack(catalog, page?.badgeFont ?? page?.bodyFont),
    ['--escala-badge' as string]: escala(page?.badgeScale ?? page?.bodyScale),
    ['--fonte-cta' as string]: fontStack(catalog, page?.ctaFont ?? page?.bodyFont),
    ['--escala-cta' as string]: escala(page?.ctaScale ?? page?.bodyScale),
    ['--fonte-categoria' as string]: fontStack(catalog, page?.categoryFont ?? page?.bodyFont),
    ['--escala-categoria' as string]: escala(page?.categoryScale ?? page?.bodyScale),
    ['--fonte-variante' as string]: fontStack(catalog, page?.variantFont ?? page?.bodyFont),
    ['--escala-variante' as string]: escala(page?.variantScale ?? page?.bodyScale),
  } as React.CSSProperties;

  if (!page) return <div className="pg pg-blank" style={style} />;

  const wa = whatsappNumero(catalog);
  const makeCta = (label?: string, message?: string) => (label && !thumbnail ? (
    wa ? (
      <a className="pg-cta"
        href={`https://wa.me/${wa}${message ? `?text=${encodeURIComponent(message)}` : ''}`}
        target="_blank" rel="noreferrer"
        onClick={(e) => { e.stopPropagation(); onWhatsapp?.(page); }}>
        {label}
      </a>
    ) : null
  ) : null);
  const cta = makeCta(page.ctaLabel);

  // Botão "Saiba mais" personalizável (posição/cor/tamanho/ícone/pulso)
  const popupBtn = page.popupEnabled && !thumbnail ? (() => {
    const bg = page.popupButtonColor ?? t.accent;
    const m = bg.replace('#', '');
    const lum = m.length >= 6
      ? (0.2126 * parseInt(m.slice(0, 2), 16)
        + 0.7152 * parseInt(m.slice(2, 4), 16)
        + 0.0722 * parseInt(m.slice(4, 6), 16)) / 255
      : 1;
    const icon = page.popupButtonIcon ?? 'info';
    const iconChar = icon === 'info' ? 'i' : icon === 'mais' ? '+' : icon === 'duvida' ? '?' : '';
    const styleBtn = page.popupButtonStyle ?? 'pilula';
    return (
      <button type="button"
        className={`popup-btn popup-btn-${styleBtn} popup-pos-${page.popupButtonPosition ?? 'baixo-centro'} popup-btn-tam-${page.popupButtonSize ?? 'm'}${page.popupButtonPulse ? ' popup-pulso' : ''}`}
        style={{
          ...(styleBtn === 'texto'
            ? { color: page.popupButtonTextColor ?? page.popupButtonColor ?? t.accent }
            : { background: bg, color: page.popupButtonTextColor ?? (lum > 0.55 ? '#14100a' : '#fff') }),
          fontFamily: fontStack(catalog, page.popupButtonFont ?? page.bodyFont),
          ['--popup-btn-scale' as string]: escala(page.popupButtonScale ?? page.bodyScale),
        } as React.CSSProperties}
        onClick={(e) => { e.stopPropagation(); onOpenPopup?.(page); }}
        aria-haspopup="dialog">
        {iconChar && <span className="popup-btn-icone" aria-hidden>{iconChar}</span>}
        {page.popupButtonText?.trim() || 'Saiba mais'}
      </button>
    );
  })() : null;

  const shine = !thumbnail && fx.shine && (
    <div className={`capa-brilho brilho-${fx.shineSpeed}`} aria-hidden />
  );
  const overlays = thumbnail ? null : (
    <>
      {fx.vignette && <div className="pg-vinheta" aria-hidden />}
      {fx.paperTexture && <div className="pg-textura" aria-hidden />}
    </>
  );
  const pageNum = (t.showPageNumbers ?? true)
    ? <span className="pg-num">{pageNumber}</span> : null;
  const extra = <ExtraText catalog={catalog} page={page} />;
  const posClass = page.textPosition ? ` texto-${page.textPosition}` : '';

  // Logo livre da capa: posição do centro em % da página. No público e na
  // miniatura não captura clique (folhear continua); no editor arrasta.
  const logoPos = logoDrag ?? { x: page.coverLogoX ?? 50, y: page.coverLogoY ?? 18 };
  const logoEl = page.type === 'capa' && page.coverLogo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={`capa-logo${editableLogo && !thumbnail ? ' capa-logo-editavel' : ''}`}
      src={page.coverLogo} alt="" draggable={false} loading="lazy" decoding="async"
      style={{
        left: `${logoPos.x}%`, top: `${logoPos.y}%`,
        width: `${Math.min(80, Math.max(8, page.coverLogoSize ?? 32))}%`,
      }}
      onPointerDown={editableLogo && !thumbnail ? (e) => {
        e.stopPropagation();
        const pai = e.currentTarget.parentElement?.getBoundingClientRect();
        if (!pai) return;
        logoOffset.current = {
          dx: ((e.clientX - pai.left) / pai.width) * 100 - logoPos.x,
          dy: ((e.clientY - pai.top) / pai.height) * 100 - logoPos.y,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
        setLogoDrag(logoPos);
      } : undefined}
      onPointerMove={editableLogo && !thumbnail ? (e) => {
        if (!logoDrag) return;
        e.stopPropagation();
        const pai = e.currentTarget.parentElement?.getBoundingClientRect();
        if (!pai) return;
        setLogoDrag({
          x: Math.min(100, Math.max(0, ((e.clientX - pai.left) / pai.width) * 100 - logoOffset.current.dx)),
          y: Math.min(100, Math.max(0, ((e.clientY - pai.top) / pai.height) * 100 - logoOffset.current.dy)),
        });
      } : undefined}
      onPointerUp={editableLogo && !thumbnail ? (e) => {
        e.stopPropagation();
        if (logoDrag) onLogoMove?.(page.id, Math.round(logoDrag.x * 10) / 10, Math.round(logoDrag.y * 10) / 10);
      } : undefined}
      onClick={(e) => e.stopPropagation()} />
  ) : null;

  if (page.type === 'capa') {
    const layout = page.coverLayout ?? 'classica';
    const titleStyle: React.CSSProperties = page.titleColor ? { color: page.titleColor } : {};
    const titleClass = `capa-titulo capa-titulo-${page.titleSize ?? 'm'} titulo-anim-${thumbnail ? 'nenhum' : fx.titleAnimation}`;
    const rodape = catalog.subtitle && <p className="capa-rodape">{catalog.subtitle}</p>;
    const sparkles = !thumbnail && fx.sparkles && <Sparkles />;

    if (layout === 'minimalista') {
      return (
        <div className={`pg pg-capa capa-minimalista${posClass}`} style={{ ...style, background: themeBackground(catalog), color: textOnTheme(catalog) }}>
          {shine}{sparkles}{overlays}
          <h2 className={titleClass} style={titleStyle}>{page.title}</h2>
          {page.description && <p className="capa-sub">{page.description}</p>}
          {rodape}
          {logoEl}
          {popupBtn}
          {extra}
        </div>
      );
    }

    if (layout === 'foto-total') {
      return (
        <div className={`pg pg-capa capa-foto-total${posClass}`} style={{ ...style, background: themeBackground(catalog), color: textOnTheme(catalog) }}>
          {page.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="capa-foto-fundo" src={page.image} alt="" loading="lazy" decoding="async" style={frameStyle(page)} />
          )}
          <div className="capa-veu" aria-hidden />
          {shine}{sparkles}{overlays}
          <div className="capa-conteudo-baixo">
            <h2 className={titleClass} style={titleStyle}>{page.title}</h2>
            {page.description && <p className="capa-sub">{page.description}</p>}
          </div>
          {rodape}
          {logoEl}
          {popupBtn}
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
            <img className="capa-foto-fundo" src={page.image} alt="" loading="lazy" decoding="async" style={frameStyle(page)} />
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
          <img className="capa-img" src={page.image} alt="" loading="lazy" decoding="async" style={frameStyle(page)} />
        )}
        <h2 className={titleClass} style={titleStyle}>{page.title}</h2>
        {page.description && <p className="capa-sub">{page.description}</p>}
        {rodape}
        {logoEl}
        {popupBtn}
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
            <img className="capa-foto-fundo" src={page.image} alt="" loading="lazy" decoding="async" style={frameStyle(page)} />
            <div className="capa-veu capa-veu-suave" aria-hidden />
          </>
        )}
        {shine}
        {!thumbnail && fx.sparkles && <Sparkles />}
        {overlays}
        {fx.pageFrame && <div className="pg-moldura" aria-hidden />}
        {layout === 'foto-topo' && page.image && (
          <div className="texto-foto-topo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={page.image} alt="" loading="lazy" decoding="async" style={{
              objectFit: page.imageMode === 'cover' ? 'cover' : 'contain',
              ...frameStyle(page),
            }} />
          </div>
        )}
        <div className="texto-conteudo">
          {page.image && !fotoToda && layout !== 'foto-topo' && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="capa-img" src={page.image} alt="" loading="lazy" decoding="async" style={frameStyle(page)} />
          )}
          <h2>{page.title}</h2>
          {page.description && <CorpoTexto page={page} />}
          {cta}
        </div>
        {popupBtn}
        {extra}
        {pageNum}
      </div>
    );
  }

  if (page.type === 'secao') {
    return (
      <div className={`pg pg-secao${posClass}`}
        style={{ ...style, background: themeBackground(catalog), color: textOnTheme(catalog) }}>
        {page.image && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="capa-foto-fundo" src={page.image} alt="" loading="lazy" decoding="async" style={frameStyle(page)} />
            <div className="capa-veu capa-veu-suave" aria-hidden />
          </>
        )}
        {shine}
        {!thumbnail && fx.sparkles && <Sparkles />}
        {overlays}
        <div className="secao-conteudo">
          <span className="secao-rotulo">Categoria</span>
          <h2>{page.title}</h2>
          {page.description && <p>{page.description}</p>}
        </div>
        {popupBtn}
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
  const variants = page.variants ?? [];
  const variant = variants[Math.min(variantIdx, Math.max(0, variants.length - 1))];
  const displayPrice = variant?.price?.trim() ? variant.price : page.price;
  const ctaProduto = page.soldOut
    ? makeCta(page.ctaLabel || 'Avise-me quando voltar',
        `Olá! O item "${page.title}" está esgotado no catálogo. Pode me avisar quando voltar?`)
    : makeCta(
        page.ctaLabel || (variants.length ? 'Pedir pelo WhatsApp' : undefined),
        `Olá! Tenho interesse em "${page.title}"${variant ? ` (${variant.name})` : ''}${displayPrice ? ` — ${displayPrice}` : ''}.`,
      );
  const info = (
    <div className={`pg-info align-${align}`}>
      {page.category?.trim() && <span className="pg-categoria">{page.category}</span>}
      <h3>{page.title}</h3>
      {page.description && (informativo ? (
        <CorpoTexto page={page} />
      ) : (
        <div className="pg-desc"><Paragraphs text={page.description} /></div>
      ))}
      {variants.length > 0 && (
        <div className="pg-variantes" role="group" aria-label="Opções do item">
          {variants.map((v, i) => (
            <button key={v.id} type="button"
              className={`pg-variante${i === variantIdx ? ' selected' : ''}`}
              onClick={(e) => { e.stopPropagation(); setVariantIdx(i); }}>
              {v.name}
            </button>
          ))}
        </div>
      )}
      {(page.priceFrom || displayPrice) && (
        <div className={`pg-preco${page.soldOut ? ' esgotado' : ''}`}>
          {page.priceFrom && <del>{page.priceFrom}</del>}
          {displayPrice && (
            <b style={t.priceColor ? { color: t.priceColor } : undefined}>{displayPrice}</b>
          )}
        </div>
      )}
      {ctaProduto}
      {catalog.promoNote && <p className="pg-promo">{catalog.promoNote}</p>}
    </div>
  );
  const foto = (
    <div className="pg-foto" style={{ background: fotoTotal ? undefined : themeBackground(catalog) }}>
      {page.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={page.image} alt={page.title} loading="lazy" decoding="async"
          className={`${!thumbnail && fx.zoom && !(page.imageZoom && page.imageZoom > 1) ? 'com-zoom' : ''}${page.soldOut ? ' foto-esgotada' : ''}`}
          style={{
            objectFit: fotoTotal || page.imageMode === 'cover' ? 'cover' : 'contain',
            ...frameStyle(page),
          }} />
      ) : informativo ? null : (
        <div className="pg-sem-foto">Sem foto — adicione no editor</div>
      )}
      {page.soldOut && <span className="pg-esgotado">Esgotado</span>}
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
      {popupBtn}
      {extra}
      {pageNum}
    </div>
  );
}

/** Página memoizada: digitar numa página não re-renderiza as outras
 * (miniaturas e folhas vizinhas). Compara só o que a página usa. */
export const PageView = memo(PageViewBase, (a, b) =>
  a.page === b.page
  && a.pageNumber === b.pageNumber
  && a.thumbnail === b.thumbnail
  && a.editableLogo === b.editableLogo
  && a.catalog.theme === b.catalog.theme
  && a.catalog.effects === b.catalog.effects
  && a.catalog.subtitle === b.catalog.subtitle
  && a.catalog.promoNote === b.catalog.promoNote
  && a.catalog.whatsapp === b.catalog.whatsapp
  && a.catalog.whatsappEnabled === b.catalog.whatsappEnabled);

export default function Book({ catalog, compact = false, forceSingle = false, focusPageId,
  editableLogo = false, onLogoMove, onWhatsapp, onPopup }: BookProps) {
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
  const [stageW, setStageW] = useState(0); // largura do canvas (editor)
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [indexOpen, setIndexOpen] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [popupPage, setPopupPage] = useState<Page | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const popupCloseRef = useRef<HTMLButtonElement | null>(null);
  const openPopup = useCallback((page: Page) => {
    setPopupPage(page);
    onPopup?.(page);
  }, [onPopup]);
  useEffect(() => {
    if (popupPage) popupCloseRef.current?.focus();
  }, [popupPage]);
  const touchX = useRef<number | null>(null);
  const swipeAt = useRef(0); // clique logo após swipe não folheia de novo

  // Deslizar/fade mostram uma página por vez (também no desktop):
  // no livro aberto de duas páginas esses estilos não têm folha para animar.
  // Prévia única do editor: livro aberto quando cabe no canvas,
  // página única em largura menor — sem botão de trocar modo.
  const singleMode = forceSingle || isMobile || fx.flipStyle !== '3d'
    || (compact && stageW > 0 && stageW < 560);

  useEffect(() => {
    if (!compact || !stageRef.current) return;
    const ro = new ResizeObserver((entries) => {
      setStageW(entries[0]?.contentRect.width ?? 0);
    });
    ro.observe(stageRef.current);
    return () => ro.disconnect();
  }, [compact]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 700px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => { setFlipped(0); setSingle(0); }, [catalog.id]);

  // Editor: ao selecionar uma miniatura, o canvas mostra aquela página.
  useEffect(() => {
    if (!focusPageId) return;
    const idx = pages.findIndex((x) => x.id === focusPageId);
    if (idx < 0) return;
    setSingle(idx);
    setFlipped(Math.ceil(idx / 2));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusPageId]);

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
    setSearchOpen(false);
    if (singleMode) { setDir(idx >= single ? 1 : -1); setSingle(idx); return; }
    setFlipped(Math.ceil(idx / 2));
  }, [singleMode, single]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setPopupPage(null); setSearchOpen(false); return; }
      if (popupPage) return;
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, compact, popupPage]);

  const ar = catalog.size.w / catalog.size.h;
  const posLabel = singleMode
    ? (single === 0 ? 'Capa' : single === pages.length - 1 ? 'Contracapa' : `Página ${single + 1} de ${pages.length}`)
    : (flipped === 0 ? 'Capa' : flipped === leaves.length ? 'Contracapa' : `Páginas ${flipped * 2}–${flipped * 2 + 1}`);

  const norm = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const searchResults = searchText.trim()
    ? pages.map((p, i) => ({ p, i })).filter(({ p }) =>
        norm(`${p.title} ${p.description} ${p.category ?? ''}`).includes(norm(searchText.trim())))
    : [];
  const wa = whatsappNumero(catalog);
  const showIndex = !compact && (catalog.theme.showIndex ?? true) && pages.length > 2;
  const glowColor = fx.ambientGlow === 'dourado'
    ? 'rgba(212,175,55,.35)'
    : fx.ambientGlow === 'tema' ? catalog.theme.accent : null;

  // Zonas de toque/clique: metade esquerda volta, direita avança.
  // Elementos clicáveis da página (WhatsApp, Saiba mais, variantes,
  // links, logo editável, texto rolável) não folheiam.
  const cliqueFolhear = (e: React.MouseEvent<HTMLElement>) => {
    if (Date.now() - swipeAt.current < 350) return;
    if ((e.target as HTMLElement).closest(
      'a, button, input, select, textarea, [role="button"], .capa-logo-editavel, .texto-corpo',
    )) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (e.clientX - r.left < r.width / 2) prev(); else next();
  };

  return (
    <div ref={stageRef} className={`book-stage${compact ? ' compact' : ''}`}
      style={{
        ['--ar' as string]: ar,
        ['--flip-ms' as string]: `${flipMs}ms`,
      } as React.CSSProperties}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (dx < -40) { swipeAt.current = Date.now(); next(); }
        if (dx > 40) { swipeAt.current = Date.now(); prev(); }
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
          key={single} onClick={cliqueFolhear} title="Toque à esquerda para voltar · à direita para avançar">
          <PageView catalog={catalog} page={pages[single] ?? null} pageNumber={single + 1} onWhatsapp={onWhatsapp} onOpenPopup={openPopup} editableLogo={editableLogo} onLogoMove={onLogoMove} />
        </div>
      ) : (
        <div className={`book sombra-${fx.bookShadow}${flipped === 0 ? ' fechado' : flipped === leaves.length ? ' fim' : ' aberto'}`}
          onClick={cliqueFolhear} title="Clique à esquerda para voltar · à direita para avançar">
          {leaves.map((leaf, i) => (
            <div key={i}
              className={`leaf${i < flipped ? ' flipped' : ''}${busy && (i === flipped - 1 || i === flipped) ? ' flipping' : ''}`}
              style={{ zIndex: i < flipped ? i : leaves.length - i }}>
              {/* Só as folhas perto da atual renderizam o conteúdo: livro
                  grande não mantém todas as páginas (com animações) vivas. */}
              <div className={`face front${fx.shadow ? ' com-sombra' : ''}`}>
                {Math.abs(i - flipped) <= 1 && (
                  <PageView catalog={catalog} page={leaf.front} pageNumber={i * 2 + 1} onWhatsapp={onWhatsapp} onOpenPopup={openPopup} editableLogo={editableLogo} onLogoMove={onLogoMove} />
                )}
              </div>
              <div className={`face back${fx.shadow ? ' com-sombra' : ''}`}>
                {Math.abs(i - flipped) <= 1 && (
                  <PageView catalog={catalog} page={leaf.back} pageNumber={i * 2 + 2} onWhatsapp={onWhatsapp} onOpenPopup={openPopup} editableLogo={editableLogo} onLogoMove={onLogoMove} />
                )}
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
        {!compact && pages.length > 2 && (
          <button type="button" className="book-index-btn" onClick={() => setSearchOpen(!searchOpen)}
            aria-label="Buscar no catálogo" title="Buscar no catálogo">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
              <circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" strokeLinecap="round" />
            </svg>
          </button>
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
              <b>{p.title || (p.type === 'capa' ? 'Capa' : p.type === 'texto' ? 'Texto' : p.type === 'secao' ? 'Seção' : 'Item')}</b>
              <small>{p.type === 'capa' ? 'Capa' : p.type === 'texto' ? 'Texto' : p.type === 'secao' ? 'Seção' : (p.category || 'Item')}</small>
            </button>
          ))}
        </nav>
      )}
      {searchOpen && !compact && (
        <div className="book-search" role="search">
          <input type="search" autoFocus value={searchText}
            placeholder="Buscar produto, categoria…"
            aria-label="Buscar no catálogo"
            onChange={(e) => setSearchText(e.target.value)} />
          {searchText.trim() && (
            searchResults.length ? (
              <div className="book-search-results">
                {searchResults.map(({ p, i }) => (
                  <button key={p.id} type="button" onClick={() => goTo(i)}>
                    <span>{i + 1}</span>
                    <b>{p.title || 'Sem título'}</b>
                    <small>{p.category || (p.type === 'secao' ? 'Seção' : p.type === 'capa' ? 'Capa' : p.type === 'texto' ? 'Texto' : 'Item')}</small>
                  </button>
                ))}
              </div>
            ) : <p className="hint">Nada encontrado para “{searchText.trim()}”.</p>
          )}
        </div>
      )}
      {popupPage && (() => {
        const imgPos = popupPage.popupImage ? (popupPage.popupImagePosition ?? 'topo') : null;
        const fundoJanela = popupPage.popupColor ?? catalog.theme.pageBg;
        // Botão de ação interno: WhatsApp da loja ou link externo válido.
        const ctaText = popupPage.popupCtaText?.trim();
        const ctaKind = popupPage.popupCtaKind ?? 'whatsapp';
        let ctaHref: string | null = null;
        if (ctaText && ctaKind === 'whatsapp' && wa) {
          const assunto = popupPage.popupTitle?.trim() || popupPage.title;
          const msg = assunto
            ? `Olá! Vi “${assunto}” no catálogo ${catalog.title} e quero saber mais.`
            : `Olá! Vi o catálogo ${catalog.title} e quero saber mais.`;
          ctaHref = `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`;
        } else if (ctaText && ctaKind === 'link' && popupPage.popupCtaUrl?.trim()) {
          try {
            const u = new URL(popupPage.popupCtaUrl.trim());
            if (u.protocol === 'http:' || u.protocol === 'https:') ctaHref = u.href;
          } catch { ctaHref = null; } // URL inválida: botão não aparece (hint no editor)
        }
        const ctaBg = popupPage.popupButtonColor ?? catalog.theme.accent;
        const cm = ctaBg.replace('#', '');
        const ctaLum = cm.length >= 6
          ? (0.2126 * parseInt(cm.slice(0, 2), 16)
            + 0.7152 * parseInt(cm.slice(2, 4), 16)
            + 0.0722 * parseInt(cm.slice(4, 6), 16)) / 255
          : 1;
        const ctaStyle: React.CSSProperties = {
          background: ctaBg,
          color: popupPage.popupButtonTextColor ?? (ctaLum > 0.55 ? '#14100a' : '#fff'),
        };
        return (
        <div
          className={`popup-backdrop popup-fundo-${popupPage.popupBackdrop ?? 'escuro'}`}
          onClick={() => setPopupPage(null)}>
          <div
            className={`popup-janela popup-${popupPage.popupStyle ?? 'cartao'} popup-tam-${popupPage.popupSize ?? 'm'}${popupPage.popupAnimation ? ` popup-anim-${popupPage.popupAnimation}` : ''}${imgPos === 'fundo' ? ' popup-com-fundo' : ''}`}
            role="dialog" aria-modal="true"
            aria-label={popupPage.popupTitle?.trim() || popupPage.title || 'Saiba mais'}
            style={{
              background: fundoJanela,
              color: popupPage.popupTextColor ?? catalog.theme.text,
              fontFamily: fontStack(catalog, popupPage.popupBodyFont ?? popupPage.bodyFont),
              ['--fonte-popup-titulo' as string]: fontStack(catalog, popupPage.popupTitleFont ?? popupPage.titleFont),
              ['--escala-popup-titulo' as string]: escala(popupPage.popupTitleScale ?? popupPage.titleScale),
              ['--fonte-popup-corpo' as string]: fontStack(catalog, popupPage.popupBodyFont ?? popupPage.bodyFont),
              ['--escala-popup-corpo' as string]: escala(popupPage.popupBodyScale ?? popupPage.bodyScale),
              ['--fonte-popup-cta' as string]: fontStack(catalog, popupPage.popupCtaFont ?? popupPage.ctaFont ?? popupPage.bodyFont),
              ['--escala-popup-cta' as string]: escala(popupPage.popupCtaScale ?? popupPage.ctaScale ?? popupPage.bodyScale),
              ...(imgPos === 'fundo' ? {
                backgroundImage: `url(${popupPage.popupImage})`,
                backgroundSize: 'cover', backgroundPosition: 'center',
              } : {}),
            }}
            onClick={(e) => e.stopPropagation()}>
            {imgPos === 'fundo' && (
              // Véu na cor de fundo da janela (86% opaco, mais forte embaixo)
              // para o texto continuar legível sobre a imagem.
              <div className="popup-veu" aria-hidden
                style={{ background: `linear-gradient(180deg, ${fundoJanela}cc, ${fundoJanela}f2)` }} />
            )}
            <button type="button" ref={popupCloseRef} className="popup-fechar"
              aria-label="Fechar" title="Fechar"
              onClick={() => setPopupPage(null)}>×</button>
            <div className="popup-conteudo">
              {imgPos === 'topo' && (
                <img className="popup-img-topo" src={popupPage.popupImage} alt="" />
              )}
              {(popupPage.popupTitle?.trim() || popupPage.title) && (
                <h3>{popupPage.popupTitle?.trim() || popupPage.title}</h3>
              )}
              <div className="popup-corpo">
                <Paragraphs text={popupPage.popupText?.trim() || popupPage.description || ''} />
              </div>
              {ctaText && (ctaHref ? (
                <a className="popup-cta" href={ctaHref} target="_blank" rel="noreferrer"
                  style={ctaStyle}
                  onClick={() => { if (ctaKind === 'whatsapp') onWhatsapp?.(popupPage); }}>
                  {ctaText}
                </a>
              ) : null)}
            </div>
          </div>
        </div>
        );
      })()}
      {!compact && catalog.theme.floatingWhatsapp && wa && (
        <a className="wa-float" href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer"
          onClick={() => onWhatsapp?.()} aria-label="Pedir pelo WhatsApp" title="Pedir pelo WhatsApp">
          💬
        </a>
      )}
    </div>
  );
}
