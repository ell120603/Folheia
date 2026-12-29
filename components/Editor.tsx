'use client';

import { memo, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Book, { PageView } from '@/components/Book';
import ShareQr from '@/components/ShareQr';
import AppNav from '@/components/AppNav';
import {
  IconBack, IconBook, IconChart, IconCheck, IconEye, IconPages,
  IconPalette, IconPublish, IconRedo, IconShare, IconUndo,
} from '@/components/icons';
import {
  Catalog, COVER_LAYOUTS, CoverLayout, EXTRA_POSITIONS, EXTRA_STYLES,
  ExtraPosition, ExtraStyle, FONT_OPTIONS, FONT_STACKS, FlipSpeed, FlipStyle,
  PAGE_LAYOUTS, Page, PageLayout, SIZE_PRESETS, SOUND_STYLES, SoundStyle,
  TEXT_LAYOUTS, TEXT_POSITIONS, TextFont, TextLayout, TextPosition,
  THEME_PRESETS, TitleSize, resolveEffects, whatsappLigado,
} from '@/lib/types';
import { playPageSound } from '@/lib/sound';
import { newPage, slugify } from '@/lib/store';
import { getCatalog, listCatalogs, saveCatalog } from '@/lib/client';
import {
  fitImageToSize, measureImage, processUpload, removeWhiteFromDataUrl,
} from '@/lib/image';
import {
  PriceBulkMode, applyPriceBulk, countPriceBulk, importedPages, parseImportText,
} from '@/lib/bulk';

const TYPE_LABEL: Record<Page['type'], string> = {
  capa: 'Capa', produto: 'Item', texto: 'Texto', secao: 'Seção',
};


/** Seletor de fonte (nome na própria fonte + amostra) e tamanho (presets + slider). */
function FontSizeControl({ label, font, scale, themeFont, onFont, onScale }: {
  label: string;
  font?: TextFont;
  scale?: number;
  themeFont: Catalog['theme']['font'];
  onFont: (f: TextFont | undefined) => void;
  onScale: (v: number) => void;
}) {
  const atual = scale ?? 100;
  const stack = font && font !== 'tema' ? FONT_STACKS[font] : FONT_STACKS[themeFont];
  return (
    <div className="field">
      <label>{label}</label>
      <div className="font-row">
        <select value={font ?? 'tema'} style={{ fontFamily: stack }}
          aria-label={`Fonte: ${label}`}
          onChange={(e) => onFont(e.target.value === 'tema' ? undefined : e.target.value as TextFont)}>
          <option value="tema">Padrão do tema</option>
          {FONT_OPTIONS.map((f) => (
            <option key={f.id} value={f.id} style={{ fontFamily: FONT_STACKS[f.id] }}>
              {f.name}
            </option>
          ))}
        </select>
        <span className="font-amostra" style={{ fontFamily: stack }} aria-hidden>Aa</span>
      </div>
      <div className="size-presets" role="group" aria-label={`Tamanho: ${label}`}>
        {([[85, 'P'], [100, 'M'], [120, 'G'], [145, 'GG']] as const).map(([v, name]) => (
          <button key={v} type="button"
            className={`choice${atual === v ? ' selected' : ''}`}
            onClick={() => onScale(v)}><b>{name}</b></button>
        ))}
      </div>
      <div className="slider-row">
        <label>Tamanho fino <b>{atual}%</b></label>
        <input type="range" min={70} max={170} step={5} value={atual}
          aria-label={`Tamanho fino: ${label}`}
          onChange={(e) => onScale(Number(e.target.value))} />
      </div>
    </div>
  );
}

/** Upload com botão/label associado: 1º clique abre o seletor, sempre. */
function UploadButton({ id, label, accept, busy, onFile }: {
  id: string; label: string; accept: string; busy?: boolean;
  onFile: (file: File | undefined) => void;
}) {
  return (
    <span className="upload-linha">
      <label className="btn btn-small upload-btn" htmlFor={id} aria-disabled={busy || undefined}>
        {busy ? 'Enviando…' : label}
      </label>
      <input id={id} className="upload-input-oculto" type="file" accept={accept}
        disabled={busy}
        onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
    </span>
  );
}

interface ThumbProps {
  catalog: Catalog; page: Page; index: number; selected: boolean; dragging: boolean;
  onSelect: (id: string) => void;
  onMove: (id: string, dir: -1 | 1) => void;
  onDuplicate: (id: string) => void;
  onRemove: (id: string) => void;
  dropMark: '' | 'before' | 'after';
  onThumbPointerDown: (e: React.PointerEvent, id: string, index: number) => void;
  onThumbPointerMove: (e: React.PointerEvent) => void;
  onThumbPointerUp: (e: React.PointerEvent) => void;
}

/** Miniatura leve e memoizada: digitar numa página não re-renderiza as outras. */
const ThumbItem = memo(function ThumbItem({
  catalog, page: p, index: i, selected, dragging,
  onSelect, onMove, onDuplicate, onRemove, dropMark,
  onThumbPointerDown, onThumbPointerMove, onThumbPointerUp,
}: ThumbProps) {
  return (
    <div
      data-thumb-id={p.id}
      className={`thumb-item${selected ? ' selected' : ''}${dragging ? ' dragging' : ''}${dropMark ? ` drop-${dropMark}` : ''}`}
      onClick={() => onSelect(p.id)} role="button" tabIndex={0}
      aria-current={selected ? 'true' : undefined}
      aria-label={`Página ${i + 1}: ${p.title || TYPE_LABEL[p.type]}`}
      title="Clique para editar · arraste a miniatura para reordenar (no celular, segure e arraste)"
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(p.id); } }}>
      <div className="thumb-pagina"
        style={{ aspectRatio: `${catalog.size.w} / ${catalog.size.h}` }}
        onPointerDown={(e) => onThumbPointerDown(e, p.id, i)}
        onPointerMove={onThumbPointerMove}
        onPointerUp={onThumbPointerUp}
        onPointerCancel={onThumbPointerUp}
        onContextMenu={(e) => e.preventDefault()}>
        <div className="thumb-inner" aria-hidden>
          <PageView catalog={catalog} page={p} pageNumber={i + 1} thumbnail />
        </div>
        <span className="thumb-num">{i + 1}</span>
      </div>
      <div className="thumb-meta">
        <span className="thumb-nome">{p.title || '(sem título)'}</span>
        <span className="thumb-tipo">{TYPE_LABEL[p.type]}</span>
      </div>
      <div className="thumb-acoes">
        <button type="button" className="mini-btn" title="Mover para cima" onPointerDown={(e) => e.stopPropagation()}
          aria-label={`Mover página ${i + 1} para cima`}
          onClick={(e) => { e.stopPropagation(); onMove(p.id, -1); }}>↑</button>
        <button type="button" className="mini-btn" title="Mover para baixo" onPointerDown={(e) => e.stopPropagation()}
          aria-label={`Mover página ${i + 1} para baixo`}
          onClick={(e) => { e.stopPropagation(); onMove(p.id, 1); }}>↓</button>
        <button type="button" className="mini-btn" title="Duplicar página" onPointerDown={(e) => e.stopPropagation()}
          aria-label={`Duplicar página ${i + 1}`}
          onClick={(e) => { e.stopPropagation(); onDuplicate(p.id); }}>⧉</button>
        <button type="button" className="mini-btn" title="Excluir página" onPointerDown={(e) => e.stopPropagation()}
          aria-label={`Excluir página ${i + 1}`}
          onClick={(e) => { e.stopPropagation(); onRemove(p.id); }}>✕</button>
      </div>
    </div>
  );
}, (a, b) =>
  a.page === b.page && a.index === b.index && a.selected === b.selected
  && a.dragging === b.dragging && a.dropMark === b.dropMark
  && a.catalog.theme === b.catalog.theme
  && a.catalog.size === b.catalog.size
  && a.catalog.subtitle === b.catalog.subtitle
  && a.catalog.promoNote === b.catalog.promoNote);

export type EditorSecao = 'paginas' | 'catalogo' | 'aparencia' | 'compartilhar' | 'previa';

const SECOES: {
  id: EditorSecao; label: string; soCelular?: boolean;
  Icon: (props: { size?: number }) => React.ReactElement;
}[] = [
  { id: 'paginas', label: 'Páginas', Icon: IconPages },
  { id: 'catalogo', label: 'Catálogo', Icon: IconBook },
  { id: 'aparencia', label: 'Aparência', Icon: IconPalette },
  { id: 'compartilhar', label: 'Compartilhar', Icon: IconShare },
  // Prévia é subtela só no celular; no desktop ela fica fixa ao lado.
  { id: 'previa', label: 'Prévia', soCelular: true, Icon: IconEye },
];

/**
 * Sessão do editor fora do componente: trocar de subtela (rota) remonta o
 * editor, mas página selecionada e desfazer/refazer
 * continuam de onde estavam, sem recarregar a página.
 */
const sessao: {
  id: string; selectedId: string;
  past: Catalog[]; future: Catalog[];
} = { id: '', selectedId: '', past: [], future: [] };

export default function Editor({ id, secao }: { id: string; secao: EditorSecao }) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [selectedId, setSelectedId] = useState<string>('');
  const [saved, setSaved] = useState(true);
  const [saveError, setSaveError] = useState('');
  const [slugError, setSlugError] = useState('');
  const [adjustToPage, setAdjustToPage] = useState(true);
  const [fitMode, setFitMode] = useState<'cortar' | 'completar'>('cortar');
  const [fitBg, setFitBg] = useState<string | null>(null); // null = cor do tema
  const [removeWhite, setRemoveWhite] = useState(false);
  const [measured, setMeasured] = useState<Record<string, { w: number; h: number } | null>>({});
  const [dragVisual, setDragVisual] = useState<{
    id: string; insert: number; x: number; y: number; label: string;
  } | null>(null);
  const dragRef = useRef<{
    id: string; index: number; pointerId: number;
    startX: number; startY: number; active: boolean;
    insert: number; timer: number | null; touch: boolean;
  } | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const suppressClickUntil = useRef(0);
  const [zoom, setZoom] = useState(100); // zoom do canvas (%)
  const [uploadBusy, setUploadBusy] = useState('');
  const [logoRemoveWhite, setLogoRemoveWhite] = useState(false);
  const [importText, setImportText] = useState('');
  const [importMsg, setImportMsg] = useState('');
  const [pricePercent, setPricePercent] = useState('-20');
  const [priceMode, setPriceMode] = useState<PriceBulkMode>('black-friday');
  const [canUndo, setCanUndo] = useState(sessao.id === id && sessao.past.length > 0);
  const [canRedo, setCanRedo] = useState(sessao.id === id && sessao.future.length > 0);
  const historyRef = useRef<{ past: Catalog[]; future: Catalog[] }>(
    sessao.id === id ? { past: sessao.past, future: sessao.future } : { past: [], future: [] });
  const lastHistoryAt = useRef(0);
  const undoRef = useRef(() => {});
  const redoRef = useRef(() => {});
  const saveTimer = useRef<number | null>(null);
  const firstLoad = useRef(true);
  const catalogRef = useRef<Catalog | null>(null);
  const selectedIdRef = useRef('');
  const idleRef = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    getCatalog(id).then((found) => {
      if (!alive) return;
      if (!found) { setNotFound(true); return; }
    if (sessao.id !== id) {
      sessao.id = id; sessao.selectedId = ''; sessao.past = []; sessao.future = [];
      historyRef.current = { past: [], future: [] };
      setCanUndo(false); setCanRedo(false);
    }
    catalogRef.current = found;
    setCatalog(found);
      setSelectedId(
        found.pages.some((x) => x.id === sessao.selectedId)
          ? sessao.selectedId : found.pages[0]?.id ?? '');
    }).catch(() => { if (alive) setNotFound(true); });
    return () => { alive = false; };
  }, [id]);

  // Lembra a página selecionada entre as subtelas.
  useEffect(() => {
    selectedIdRef.current = selectedId;
    if (sessao.id === id) sessao.selectedId = selectedId;
  }, [id, selectedId]);

  // Enquanto arrasta uma miniatura no toque, a página não rola junto.
  useEffect(() => {
    if (!dragVisual) return;
    const prevent = (e: TouchEvent) => e.preventDefault();
    document.addEventListener('touchmove', prevent, { passive: false });
    return () => document.removeEventListener('touchmove', prevent);
  }, [dragVisual]);

  // Salvamento automático com debounce + tempo ocioso: escrever no
  // localStorage (JSON com imagens) não pode travar a digitação.
  useEffect(() => {
    catalogRef.current = catalog;
    if (!catalog) return;
    if (firstLoad.current) { firstLoad.current = false; return; }
    setSaved(false);
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    if (idleRef.current !== null && 'cancelIdleCallback' in window) {
      window.cancelIdleCallback(idleRef.current);
    }
    saveTimer.current = window.setTimeout(() => {
      const gravar = () => {
        saveCatalog(catalog)
          .then(() => { setSaved(true); setSaveError(''); })
          .catch((err) => {
            setSaved(false);
            setSaveError(err instanceof Error ? err.message : 'Não consegui salvar.');
          });
      };
      if ('requestIdleCallback' in window) {
        idleRef.current = window.requestIdleCallback(gravar, { timeout: 1200 });
      } else gravar();
    }, 650);
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
      if (idleRef.current !== null && 'cancelIdleCallback' in window) {
        window.cancelIdleCallback(idleRef.current);
        idleRef.current = null;
      }
    };
  }, [catalog]);

  // Ao trocar de subtela (ou sair do editor), salva na hora o que estiver
  // pendente no debounce — navegar nunca perde edição.
  useEffect(() => {
    const flush = () => {
      if (catalogRef.current && !firstLoad.current) {
        void saveCatalog(catalogRef.current).catch(() => undefined);
      }
    };
    const onVis = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  const selectedPage = catalog?.pages.find((p) => p.id === selectedId) ?? catalog?.pages[0];
  useEffect(() => {
    const srcs = [selectedPage?.image, catalog?.theme.bgImage].filter(Boolean) as string[];
    srcs.forEach((src) => {
      if (src in measured) return;
      measureImage(src).then((dims) =>
        setMeasured((m) => (src in m ? m : { ...m, [src]: dims })));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPage?.image, catalog?.theme.bgImage]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod || e.key.toLowerCase() !== 'z' && e.key.toLowerCase() !== 'y') return;
      e.preventDefault();
      if (e.key.toLowerCase() === 'y' || e.shiftKey) redoRef.current();
      else undoRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (notFound) {
    return (
      <>
        <AppNav ativo="editor" />
        <main className="shell">
          <div className="empty">
            <h2>Catálogo não encontrado</h2>
            <p>Ele pode ter sido excluído.</p>
            <Link href="/" className="btn btn-primary">Voltar ao início</Link>
          </div>
        </main>
      </>
    );
  }
  if (!catalog) {
    return (
      <>
        <AppNav ativo="editor" />
        <main className="shell"><p className="hint">Carregando editor…</p></main>
      </>
    );
  }

  const page = catalog.pages.find((p) => p.id === selectedId) ?? catalog.pages[0];
  const atual: Catalog = catalog;

  function applyCatalog(next: Catalog) {
    // Histórico em memória da sessão; digitação seguida vira um passo só.
    // Base sempre a mais recente (ref): handler antigo/miniatura memoizada
    // nunca desfaz uma edição nova sem querer.
    const base = catalogRef.current ?? atual;
    const now = Date.now();
    if (now - lastHistoryAt.current > 800 && base !== next) {
      historyRef.current.past = [...historyRef.current.past.slice(-59), base];
    }
    lastHistoryAt.current = now;
    historyRef.current.future = [];
    sessao.past = historyRef.current.past;
    sessao.future = historyRef.current.future;
    setCanUndo(true);
    setCanRedo(false);
    catalogRef.current = next;
    setCatalog(next);
  }
  const baseAtual = () => catalogRef.current ?? atual;
  function undo() {
    const { past, future } = historyRef.current;
    if (!past.length) return;
    const prev = past[past.length - 1];
    historyRef.current = { past: past.slice(0, -1), future: [baseAtual(), ...future] };
    sessao.past = historyRef.current.past;
    sessao.future = historyRef.current.future;
    setCanUndo(historyRef.current.past.length > 0);
    setCanRedo(true);
    catalogRef.current = prev;
    setCatalog(prev);
    if (!prev.pages.some((x) => x.id === selectedId)) setSelectedId(prev.pages[0]?.id ?? '');
  }
  function redo() {
    const { past, future } = historyRef.current;
    if (!future.length) return;
    const next = future[0];
    historyRef.current = { past: [...past, baseAtual()], future: future.slice(1) };
    sessao.past = historyRef.current.past;
    sessao.future = historyRef.current.future;
    setCanUndo(true);
    setCanRedo(historyRef.current.future.length > 0);
    catalogRef.current = next;
    setCatalog(next);
    if (!next.pages.some((x) => x.id === selectedId)) setSelectedId(next.pages[0]?.id ?? '');
  }

  undoRef.current = undo;
  redoRef.current = redo;
  const update = (patch: Partial<Catalog>) => applyCatalog({ ...baseAtual(), ...patch });
  const updateTheme = (patch: Partial<Catalog['theme']>) => {
    const base = baseAtual();
    applyCatalog({ ...base, theme: { ...base.theme, ...patch } });
  };
  const updateEffects = (patch: Partial<Catalog['effects']>) => {
    const base = baseAtual();
    applyCatalog({ ...base, effects: { ...base.effects, ...patch } });
  };
  const updatePageById = (pageId: string, patch: Partial<Page>) => {
    const base = baseAtual();
    applyCatalog({
      ...base,
      pages: base.pages.map((p) => (p.id === pageId ? { ...p, ...patch } : p)),
    });
  };
  const updatePage = (patch: Partial<Page>) => {
    const alvo = selectedIdRef.current || page?.id;
    if (alvo) updatePageById(alvo, patch);
  };

  function addPage(type: Page['type']) {
    const base = baseAtual();
    const p = newPage(type);
    if (type === 'produto' && base.theme.defaultPageLayout) {
      p.pageLayout = base.theme.defaultPageLayout;
    }
    const idx = base.pages.findIndex((x) => x.id === (selectedIdRef.current || selectedId));
    const pages = [...base.pages];
    pages.splice(idx >= 0 ? idx + 1 : pages.length, 0, p);
    applyCatalog({ ...base, pages });
    selectedIdRef.current = p.id;
    setSelectedId(p.id);
  }

  function duplicatePage(id: string) {
    const base = baseAtual();
    const idx = base.pages.findIndex((x) => x.id === id);
    if (idx < 0) return;
    const copy: Page = {
      ...base.pages[idx],
      id: `${base.pages[idx].id}-copia-${Date.now().toString(36)}`,
      title: base.pages[idx].title ? `${base.pages[idx].title} (cópia)` : base.pages[idx].title,
    };
    const pages = [...base.pages];
    pages.splice(idx + 1, 0, copy);
    applyCatalog({ ...base, pages });
    selectedIdRef.current = copy.id;
    setSelectedId(copy.id);
  }

  function removePage(id: string) {
    const base = baseAtual();
    if (base.pages.length <= 1) return;
    if (!window.confirm('Remover esta página?')) return;
    const pages = base.pages.filter((p) => p.id !== id);
    applyCatalog({ ...base, pages });
    if ((selectedIdRef.current || selectedId) === id) {
      selectedIdRef.current = pages[0].id;
      setSelectedId(pages[0].id);
    }
  }

  function movePage(id: string, dir: -1 | 1) {
    const base = baseAtual();
    const idx = base.pages.findIndex((p) => p.id === id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= base.pages.length) return;
    const pages = [...base.pages];
    [pages[idx], pages[target]] = [pages[target], pages[idx]];
    applyCatalog({ ...base, pages });
  }

  const importPreview = parseImportText(importText);
  function confirmImport() {
    if (!catalog || !importPreview.items.length) return;
    const novos = importedPages(importPreview, catalog.theme.defaultPageLayout);
    const pages = [...catalog.pages];
    // Itens entram no fim, antes da contracapa (última página de texto).
    const last = pages[pages.length - 1];
    const insertAt = last && last.type === 'texto' && pages.length > 1
      ? pages.length - 1 : pages.length;
    pages.splice(insertAt, 0, ...novos);
    applyCatalog({ ...catalog, pages });
    setSelectedId(novos[0].id);
    setImportMsg(`${novos.length} item(ns) importado(s)${importPreview.ignored ? ` · ${importPreview.ignored} linha(s) ignorada(s)` : ''}.`);
    setImportText('');
  }
  async function onImportFile(file: File | undefined) {
    if (!file) return;
    setImportText(await file.text());
    setImportMsg('');
  }
  function confirmPriceBulk() {
    if (!catalog) return;
    const percent = Number(pricePercent.replace(',', '.'));
    if (priceMode !== 'remover' && (!Number.isFinite(percent) || percent === 0 || percent <= -100)) {
      window.alert('Informe um percentual válido, ex.: -20 para 20% de desconto ou 10 para aumento.');
      return;
    }
    const count = countPriceBulk(catalog.pages, priceMode);
    if (!count.affected) {
      window.alert('Nenhum item com preço reconhecível para ajustar.');
      return;
    }
    const label = priceMode === 'remover'
      ? `Remover os preços de ${count.affected} item(ns)?`
      : priceMode === 'black-friday'
        ? `Aplicar ${percent}% em ${count.affected} item(ns)? O preço atual vira o "de" riscado e o novo preço entra no "por".`
        : `Aplicar ${percent}% nos preços "de" e "por" de ${count.affected} item(ns)?`;
    if (!window.confirm(`${label}${count.skipped ? ` ${count.skipped} item(ns) com preço não reconhecível fica(m) intacto(s).` : ''} Dá para desfazer com Ctrl+Z.`)) return;
    const result = applyPriceBulk(catalog.pages, priceMode, percent);
    applyCatalog({ ...catalog, pages: result.pages });
  }
  // Arrastar para reordenar com Pointer Events (mouse e toque iguais em
  // Chrome/Firefox). Os handlers leem tudo de refs: a miniatura memoizada
  // pode guardar um handler antigo sem fechar sobre estado velho — era
  // exatamente esse o bug do HTML5 drag-and-drop anterior (onDrop com
  // dragId vazio, soltar não fazia nada).
  function computeInsert(clientX: number, clientY: number): number {
    const rail = railRef.current;
    const base = baseAtual();
    if (!rail) return base.pages.length;
    const items = Array.from(rail.querySelectorAll<HTMLElement>('[data-thumb-id]'));
    if (items.length < 2) return items.length;
    const r0 = items[0].getBoundingClientRect();
    const r1 = items[1].getBoundingClientRect();
    const horizontal = r1.left > r0.left + 10;
    for (let i = 0; i < items.length; i++) {
      const r = items[i].getBoundingClientRect();
      const mid = horizontal ? r.left + r.width / 2 : r.top + r.height / 2;
      if ((horizontal ? clientX : clientY) < mid) return i;
    }
    return items.length;
  }
  function activateDrag(clientX: number, clientY: number) {
    const d = dragRef.current;
    if (!d || d.active) return;
    d.active = true;
    if (d.timer) { window.clearTimeout(d.timer); d.timer = null; }
    d.insert = computeInsert(clientX, clientY);
    const pg = baseAtual().pages[d.index];
    selectedIdRef.current = d.id;
    setSelectedId(d.id);
    setDragVisual({
      id: d.id, insert: d.insert, x: clientX, y: clientY,
      label: `${d.index + 1} · ${pg?.title || 'Página'}`,
    });
    if (d.touch && 'vibrate' in navigator) navigator.vibrate(15);
  }
  function onThumbPointerDown(e: React.PointerEvent, id: string, index: number) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const touch = e.pointerType !== 'mouse';
    dragRef.current = {
      id, index, pointerId: e.pointerId,
      startX: e.clientX, startY: e.clientY,
      active: false, insert: index, timer: null, touch,
    };
    try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* sem captura, segue */ }
    if (touch) {
      // No toque, segurar ~350ms pega a página; mover antes disso rola a faixa.
      const { clientX, clientY } = e;
      dragRef.current.timer = window.setTimeout(() => activateDrag(clientX, clientY), 350);
    }
  }
  function onThumbPointerMove(e: React.PointerEvent) {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.pointerId) return;
    const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
    if (!d.active) {
      if (d.touch) {
        if (dist > 10 && d.timer) { window.clearTimeout(d.timer); d.timer = null; dragRef.current = null; }
        return;
      }
      if (dist < 6) return; // clique simples continua clique
      activateDrag(e.clientX, e.clientY);
    }
    e.preventDefault();
    d.insert = computeInsert(e.clientX, e.clientY);
    setDragVisual((v) => (v ? { ...v, insert: d.insert, x: e.clientX, y: e.clientY } : v));
    // Rolagem automática do trilho perto das bordas.
    const rail = railRef.current;
    if (rail) {
      const r = rail.getBoundingClientRect();
      const horizontal = rail.scrollWidth > rail.clientWidth + 4;
      if (horizontal) {
        if (e.clientX < r.left + 36) rail.scrollLeft -= 14;
        else if (e.clientX > r.right - 36) rail.scrollLeft += 14;
      } else {
        if (e.clientY < r.top + 36) rail.scrollTop -= 14;
        else if (e.clientY > r.bottom - 36) rail.scrollTop += 14;
      }
    }
  }
  function onThumbPointerUp(e: React.PointerEvent) {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.pointerId) return;
    if (d.timer) window.clearTimeout(d.timer);
    dragRef.current = null;
    if (!d.active) return; // foi clique: onClick seleciona
    suppressClickUntil.current = Date.now() + 300;
    setDragVisual(null);
    const base = baseAtual();
    const from = base.pages.findIndex((x) => x.id === d.id);
    if (from < 0) return;
    let to = d.insert;
    if (to > from) to -= 1;
    if (to === from) return;
    const pages = [...base.pages];
    const [moved] = pages.splice(from, 1);
    pages.splice(to, 0, moved);
    applyCatalog({ ...base, pages });
    selectedIdRef.current = d.id;
    setSelectedId(d.id);
  }

  async function changeSlug(value: string) {
    if (!catalog) return;
    const slug = slugify(value);
    if (slug === catalog.slug) { setSlugError(''); return; }
    const all = await listCatalogs().catch(() => []);
    const clash = all.some((c) => c.id !== catalog.id && c.slug === slug);
    setSlugError(clash ? 'Esse link já está em uso por outro catálogo.' : '');
    if (!clash) update({ slug });
  }

  // Upload: mostra "Enviando…" e cede um quadro ao navegador antes do
  // processamento pesado no canvas, para o clique responder na hora.
  async function comUpload(tipo: string, fn: () => Promise<void>) {
    setUploadBusy(tipo);
    try {
      await new Promise((r) => window.setTimeout(r, 30));
      await fn();
    } catch {
      window.alert('Não consegui ler essa imagem. Tente outra foto (JPG ou PNG).');
    } finally {
      setUploadBusy('');
    }
  }

  async function onPhoto(file: File | undefined) {
    if (!file || !page) return;
    const pageId = page.id;
    const base = baseAtual();
    const pagina = base.pages.find((x) => x.id === pageId) ?? page;
    await comUpload('foto', async () => {
      if (adjustToPage) {
        const out = await fitImageToSize(file, {
          w: base.size.w, h: base.size.h, mode: fitMode,
          bg: fitBg ?? base.theme.bg, removeWhite,
          zoom: pagina.imageZoom ?? 1, posX: pagina.imagePosX ?? 50, posY: pagina.imagePosY ?? 50,
        });
        // Zoom/posição foram aplicados no arquivo: zera o reenquadramento
        // ao vivo para não aplicar duas vezes.
        updatePageById(pageId, {
          image: out.dataUrl, imageW: out.w, imageH: out.h,
          imageOriginal: removeWhite ? out.originalDataUrl : undefined,
          imageZoom: 1, imagePosX: 50, imagePosY: 50,
        });
      } else {
        const out = await processUpload(file, 1200, { removeWhite });
        updatePageById(pageId, {
          image: out.dataUrl, imageW: out.w, imageH: out.h,
          imageOriginal: removeWhite ? out.originalDataUrl : undefined,
        });
      }
    });
  }
  async function onBgImage(file: File | undefined) {
    if (!file) return;
    const base = baseAtual();
    await comUpload('fundo', async () => {
      if (adjustToPage) {
        const out = await fitImageToSize(file, {
          w: base.size.w, h: base.size.h, mode: 'cortar', bg: base.theme.bg,
        });
        updateTheme({ bgImage: out.dataUrl, bgImageW: out.w, bgImageH: out.h, bgMode: 'imagem' });
      } else {
        const out = await processUpload(file);
        updateTheme({ bgImage: out.dataUrl, bgImageW: out.w, bgImageH: out.h, bgMode: 'imagem' });
      }
    });
  }

  async function onPopupPhoto(file: File | undefined) {
    if (!file || !page) return;
    const pageId = page.id;
    await comUpload('popup', async () => {
      const out = await processUpload(file, 1000);
      updatePageById(pageId, { popupImage: out.dataUrl });
    });
  }

  async function onLogo(file: File | undefined) {
    if (!file || !page) return;
    const pageId = page.id;
    await comUpload('logo', async () => {
      // PNG continua PNG (transparência preservada); reduz p/ não pesar.
      const out = await processUpload(file, 900, { removeWhite: logoRemoveWhite });
      updatePageById(pageId, {
        coverLogo: out.dataUrl,
        coverLogoOriginal: logoRemoveWhite ? out.originalDataUrl : undefined,
      });
    });
  }


  // Marcar "Remover fundo branco" aplica na foto que já está na página
  // (antes só valia no upload, e parecia quebrado). O original fica
  // guardado na página: desmarcar restaura. Desfazer/refazer cobre.
  async function toggleRemoveWhite(marcar: boolean) {
    setRemoveWhite(marcar);
    if (!page?.image) return; // sem foto: vale para o próximo envio
    const pageId = page.id;
    const atual = baseAtual().pages.find((x) => x.id === pageId) ?? page;
    if (!atual.image) return;
    lastHistoryAt.current = 0; // passo próprio no histórico
    if (!marcar) {
      if (atual.imageOriginal) {
        updatePageById(pageId, {
          image: atual.imageOriginal, imageOriginal: undefined,
          imageW: undefined, imageH: undefined,
        });
      }
      return;
    }
    if (atual.imageOriginal) return; // já removido
    const origem = atual.image;
    await comUpload('fundo-branco', async () => {
      const out = await removeWhiteFromDataUrl(origem);
      if ((out.removedFraction ?? 0) < 0.005) {
        window.alert('Não achei fundo branco ligado às bordas dessa foto — ela já pode estar sem fundo. Nada foi alterado.');
        setRemoveWhite(false);
        return;
      }
      lastHistoryAt.current = 0;
      updatePageById(pageId, {
        image: out.dataUrl, imageW: out.w, imageH: out.h,
        imageOriginal: origem.startsWith('data:') && origem.length <= 700_000
          ? origem : undefined,
      });
    });
  }

  async function toggleLogoRemoveWhite(marcar: boolean) {
    setLogoRemoveWhite(marcar);
    if (!page?.coverLogo) return;
    const pageId = page.id;
    const atual = baseAtual().pages.find((x) => x.id === pageId) ?? page;
    if (!atual.coverLogo) return;
    lastHistoryAt.current = 0;
    if (!marcar) {
      if (atual.coverLogoOriginal) {
        updatePageById(pageId, {
          coverLogo: atual.coverLogoOriginal, coverLogoOriginal: undefined,
        });
      }
      return;
    }
    if (atual.coverLogoOriginal) return;
    const origem = atual.coverLogo;
    await comUpload('fundo-branco-logo', async () => {
      const out = await removeWhiteFromDataUrl(origem);
      if ((out.removedFraction ?? 0) < 0.005) {
        window.alert('Não achei fundo branco ligado às bordas desse logo — ele já pode estar sem fundo. Nada foi alterado.');
        setLogoRemoveWhite(false);
        return;
      }
      lastHistoryAt.current = 0;
      updatePageById(pageId, {
        coverLogo: out.dataUrl,
        coverLogoOriginal: origem.startsWith('data:') && origem.length <= 700_000
          ? origem : undefined,
      });
    });
  }

  const pageDims = `${catalog.size.w}×${catalog.size.h}`;
  const photoDims = page?.image
    ? (page.imageW && page.imageH
      ? `${page.imageW}×${page.imageH}`
      : measured[page.image]
        ? `${measured[page.image]!.w}×${measured[page.image]!.h}`
        : 'medindo…')
    : null;
  const bgDims = catalog.theme.bgImage
    ? (catalog.theme.bgImageW && catalog.theme.bgImageH
      ? `${catalog.theme.bgImageW}×${catalog.theme.bgImageH}`
      : measured[catalog.theme.bgImage]
        ? `${measured[catalog.theme.bgImage]!.w}×${measured[catalog.theme.bgImage]!.h}`
        : 'medindo…')
    : null;

  const fx = resolveEffects(catalog.effects);
  const sizeValue = SIZE_PRESETS.findIndex((s) => s.w === catalog.size.w && s.h === catalog.size.h);

  const waLigado = whatsappLigado(catalog);
  const emPaginas = secao === 'paginas' || secao === 'previa';

  return (
    <>
      <AppNav ativo="editor" wide mostrarNovo={false} fixa={false} />
      <main className="shell shell-wide shell-editor">
      {/* Camada 2: barra do documento — este catálogo e suas ações.
          Camada 3: seções do editor em abas segmentadas logo abaixo
          (no celular viram a barra inferior fixa). */}
      <div className="editor-chrome">
        <div className="doc-bar">
          <Link href="/" className="icon-btn" aria-label="Voltar ao início"
            title="Voltar ao início">
            <IconBack />
          </Link>
          <div className="doc-identidade">
            <input type="text" className="doc-titulo" value={catalog.title}
              aria-label="Título do catálogo"
              onChange={(e) => update({ title: e.target.value })} />
            <span className="doc-sub">
              <span className={`badge-status ${catalog.status === 'publicado' ? 'pub' : 'ras'}`}>
                {catalog.status === 'publicado' ? 'Publicado' : 'Rascunho'}
              </span>
              <code>/c/{catalog.slug}</code>
              {catalog.status === 'rascunho' && (
                <span className="doc-sub-nota">publique para o link funcionar</span>
              )}
            </span>
          </div>
          <span className="saved-indicator" role="status"
            title={saveError || undefined}
            style={saveError ? { color: 'var(--danger)' } : undefined}>
            {saveError ? 'Erro ao salvar' : saved ? <><IconCheck /> Salvo</> : 'Salvando…'}
          </span>
          <span className="doc-sep" aria-hidden />
          <div className="doc-grupo" role="group" aria-label="Desfazer e refazer">
            <button type="button" className="icon-btn" disabled={!canUndo} onClick={undo}
              aria-label="Desfazer" title="Desfazer (Ctrl+Z)">
              <IconUndo />
            </button>
            <button type="button" className="icon-btn" disabled={!canRedo} onClick={redo}
              aria-label="Refazer" title="Refazer (Ctrl+Shift+Z)">
              <IconRedo />
            </button>
          </div>
          <span className="doc-sep" aria-hidden />
          <div className="doc-acoes">
            <Link href={`/stats/${catalog.id}`} className="btn btn-small doc-acao"
              title="Estatísticas deste catálogo">
              <IconChart /><span className="doc-acao-rotulo">Estatísticas</span>
            </Link>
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
            <Link href={`/editar/${catalog.id}/compartilhar`}
              className={`btn btn-small doc-acao${secao === 'compartilhar' ? ' active' : ''}`}
              aria-current={secao === 'compartilhar' ? 'page' : undefined}>
              <IconShare /><span>Compartilhar</span>
            </Link>
            <button type="button" className="btn btn-small btn-primary doc-publicar"
              onClick={() => update({ status: catalog.status === 'publicado' ? 'rascunho' : 'publicado' })}>
              <IconPublish />
              <span>{catalog.status === 'publicado' ? 'Despublicar' : 'Publicar'}</span>
            </button>
          </div>
        </div>

        <nav className="editor-tabs" aria-label="Seções do editor">
          {SECOES.map((sec) => (
            <Link key={sec.id} href={`/editar/${catalog.id}/${sec.id}`}
              className={`editor-tab${secao === sec.id ? ' active' : ''}${sec.soCelular ? ' tab-so-celular' : ''}`}
              aria-current={secao === sec.id ? 'page' : undefined}>
              <sec.Icon />
              <span>{sec.label}</span>
            </Link>
          ))}
        </nav>
      </div>

      {saveError && (
        <p className="erro-banner" role="alert" style={{ marginBottom: 14 }}>
          Não consegui salvar: {saveError} Suas edições continuam na tela —
          corrija e edite qualquer campo para tentar salvar de novo.
        </p>
      )}

      <div className={`editor-layout tab-${secao}${emPaginas ? '' : ' sem-paginas'}`}>
        {/* ------- trilho de miniaturas (como slides/páginas) ------- */}
        {emPaginas && (
        <section className="pages-col" aria-label="Páginas do catálogo">
          <h3 className="rail-title">Páginas ({catalog.pages.length})</h3>
          <div className={`thumb-rail${dragVisual ? ' dragging-active' : ''}`} ref={railRef}>
            {catalog.pages.map((p, i) => (
              <ThumbItem key={p.id} catalog={catalog} page={p} index={i}
                selected={page?.id === p.id} dragging={dragVisual?.id === p.id}
                dropMark={dragVisual && dragVisual.id !== p.id
                  ? (dragVisual.insert === i ? 'before'
                    : dragVisual.insert === i + 1 && i === catalog.pages.length - 1 ? 'after' : '')
                  : ''}
                onSelect={(pid) => {
                  if (Date.now() < suppressClickUntil.current) return;
                  selectedIdRef.current = pid; setSelectedId(pid);
                }}
                onMove={movePage} onDuplicate={duplicatePage} onRemove={removePage}
                onThumbPointerDown={onThumbPointerDown}
                onThumbPointerMove={onThumbPointerMove}
                onThumbPointerUp={onThumbPointerUp} />
            ))}
          </div>
          {dragVisual && (
            <div className="thumb-ghost" aria-hidden
              style={{ left: dragVisual.x + 14, top: dragVisual.y + 14 }}>
              {dragVisual.label}
            </div>
          )}
          <div className="add-row">
            <button type="button" className="btn btn-small" onClick={() => addPage('capa')}>+ Capa</button>
            <button type="button" className="btn btn-small" onClick={() => addPage('produto')}>+ Item</button>
            <button type="button" className="btn btn-small" onClick={() => addPage('texto')}>+ Texto</button>
            <button type="button" className="btn btn-small" onClick={() => addPage('secao')}>+ Seção</button>
          </div>
          <p className="hint" style={{ marginTop: 10 }}>
            Clique numa miniatura para editar; arraste a miniatura para
            reordenar — a linha dourada mostra onde ela vai cair (no
            celular, segure a miniatura um instante e arraste; ou use
            ↑ ↓). “Item” é produto, prato ou
            serviço — preço opcional. “Seção” é a divisória de categoria.
          </p>
        </section>
        )}

        {/* ------- canvas central: prévia como protagonista ------- */}
        <section className="preview-col" aria-label="Prévia do catálogo">
          <div className="canvas-toolbar">
            <span className="canvas-rotulo">Prévia do catálogo</span>
            <div className="zoom-controls" role="group" aria-label="Zoom da prévia">
              <button type="button" className="mini-btn" title="Diminuir zoom"
                disabled={zoom <= 55}
                onClick={() => setZoom((z) => Math.max(55, z - 15))}>−</button>
              <span className="zoom-label">{zoom}%</span>
              <button type="button" className="mini-btn" title="Aumentar zoom"
                disabled={zoom >= 100}
                onClick={() => setZoom((z) => Math.min(100, z + 15))}>+</button>
              <button type="button" className="btn btn-small"
                onClick={() => setZoom(100)}>Ajustar</button>
            </div>
          </div>
          <div className="canvas-mesa">
            <div className="preview-unica" style={{ width: `${zoom}%` }}>
              <Book catalog={catalog} compact focusPageId={page?.id} editableLogo
                onLogoMove={(pid, x, y) => updatePageById(pid, { coverLogoX: x, coverLogoY: y })} />
            </div>
          </div>
          <p className="hint canvas-hint">
            Prévia única: livro aberto quando cabe, página única em largura
            menor — como o cliente vê. Clique nas páginas para folhear;
            a prévia não muda o catálogo salvo.
          </p>
        </section>

        {/* ------- propriedades (painel à direita) ------- */}
        <section className="edit-col">
          {emPaginas && page && (
            <div className="panel">
              <h3>{TYPE_LABEL[page.type]} selecionada</h3>
              <div className="form-grid">
                <div className="field">
                  <label>Título</label>
                  <input type="text" value={page.title}
                    onChange={(e) => updatePage({ title: e.target.value })} />
                </div>
                <div className="field">
                  <label>{page.type === 'capa' ? 'Descrição' : 'Descrição / texto da página'}</label>
                  <textarea value={page.description} rows={page.type === 'capa' ? 3 : 7}
                    placeholder={page.type === 'capa' ? undefined
                      : 'Pode escrever bastante: cada quebra de linha vira um parágrafo.'}
                    onChange={(e) => updatePage({ description: e.target.value })} />
                  {page.type !== 'capa' && (
                    <span className="hint">
                      {page.description.length} caracteres
                      {page.description.length > 900
                        ? ' — texto longo: considere tamanho P, duas colunas ou dividir em duas páginas. Se passar do espaço, a página rola por dentro, sem cortar nada.'
                        : ' · quebra de linha vira parágrafo novo.'}
                    </span>
                  )}
                </div>
                {page.type === 'produto' && (
                  <div className="field">
                    <label>Layout da página de item</label>
                    <div className="choice-grid">
                      {PAGE_LAYOUTS.map((l) => (
                        <button key={l.id} type="button"
                          className={`choice${(page.pageLayout ?? catalog.theme.defaultPageLayout ?? 'padrao') === l.id ? ' selected' : ''}`}
                          onClick={() => updatePage({ pageLayout: l.id as PageLayout })}>
                          <b>{l.name}</b><span>{l.hint}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {(page.type === 'produto' || page.type === 'texto') && (
                  <div className="field">
                    <label>Alinhamento do texto</label>
                    <div className="choice-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                      {([['esquerda', 'À esquerda'], ['centro', 'Centralizado']] as const).map(([v, name]) => (
                        <button key={v} type="button"
                          className={`choice${(page.align ?? (page.type === 'texto' || (page.pageLayout ?? catalog.theme.defaultPageLayout) === 'centralizado' ? 'centro' : 'esquerda')) === v ? ' selected' : ''}`}
                          onClick={() => updatePage({ align: v })}>
                          <b>{name}</b>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="field">
                  <label>Posição do bloco de texto</label>
                  <div className="choice-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                    {TEXT_POSITIONS.map((tp) => (
                      <button key={tp.id} type="button"
                        className={`choice${page.textPosition === tp.id ? ' selected' : ''}`}
                        onClick={() => updatePage({
                          textPosition: page.textPosition === tp.id ? undefined : tp.id as TextPosition,
                        })}>
                        <b>{tp.name}</b>
                      </button>
                    ))}
                  </div>
                  <span className="hint">Sem escolher, vale a posição natural do layout. Toque de novo para voltar ao padrão.</span>
                </div>
                <div className="font-size-box">
                  <h4>Texto: fonte e tamanho</h4>
                  <FontSizeControl label="Título" font={page.titleFont} scale={page.titleScale}
                      themeFont={catalog.theme.font}
                      onFont={(f) => updatePage({ titleFont: f })}
                      onScale={(v) => updatePage({ titleScale: v })} />
                  <FontSizeControl label="Texto / descrição" font={page.bodyFont} scale={page.bodyScale}
                      themeFont={catalog.theme.font}
                      onFont={(f) => updatePage({ bodyFont: f })}
                      onScale={(v) => updatePage({ bodyScale: v })} />
                  <span className="hint">
                    Vale nesta página: título, descrição e textos que herdam
                    deles (subtítulo da capa, validade, número da página).
                    Sem escolher, vale a fonte do tema (subtela Aparência).
                  </span>
                </div>
                {page.type === 'texto' && (
                  <div className="field">
                    <label>Layout da página de texto</label>
                    <div className="choice-grid">
                      {TEXT_LAYOUTS.map((l) => (
                        <button key={l.id} type="button"
                          className={`choice${(page.textLayout ?? 'centralizado') === l.id ? ' selected' : ''}`}
                          onClick={() => updatePage({ textLayout: l.id as TextLayout })}>
                          <b>{l.name}</b><span>{l.hint}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {(page.type === 'texto'
                  || (page.type === 'produto'
                    && (page.pageLayout ?? catalog.theme.defaultPageLayout) === 'informativo')) && (
                  <div className="row-2">
                    <div className="field">
                      <label>Tamanho do texto</label>
                      <div className="choice-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                        {([['p', 'Pequeno'], ['m', 'Médio'], ['g', 'Grande']] as [TitleSize, string][]).map(([v, name]) => (
                          <button key={v} type="button"
                            className={`choice${(page.textSize ?? 'm') === v ? ' selected' : ''}`}
                            onClick={() => updatePage({ textSize: v })}>
                            <b>{name}</b>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="field">
                      <label>Colunas do texto</label>
                      <div className="choice-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                        {([[1, 'Uma coluna'], [2, 'Duas colunas']] as [1 | 2, string][]).map(([v, name]) => (
                          <button key={v} type="button"
                            className={`choice${(page.textColumns ?? 1) === v ? ' selected' : ''}`}
                            onClick={() => updatePage({ textColumns: v })}>
                            <b>{name}</b>
                          </button>
                        ))}
                      </div>
                      <span className="hint">Duas colunas só em página larga; no celular vira uma, sem quebrar.</span>
                    </div>
                  </div>
                )}
                <div className="field">
                  <label>Texto extra livre (opcional)</label>
                  <input type="text" value={page.extraText ?? ''}
                    placeholder="Ex.: NOVO, Entrega grátis, Consulte condições"
                    onChange={(e) => updatePage({ extraText: e.target.value })} />
                  {page.extraText?.trim() && (
                    <>
                      <div className="choice-grid" style={{ marginTop: 8 }}>
                        {EXTRA_STYLES.map((st) => (
                          <button key={st.id} type="button"
                            className={`choice${(page.extraStyle ?? 'selo') === st.id ? ' selected' : ''}`}
                            onClick={() => updatePage({ extraStyle: st.id as ExtraStyle })}>
                            <b>{st.name}</b><span>{st.hint}</span>
                          </button>
                        ))}
                      </div>
                      <div className="row-2" style={{ marginTop: 8 }}>
                        <div className="field">
                          <label>Onde fica</label>
                          <select value={page.extraPosition ?? 'topo-direita'}
                            onChange={(e) => updatePage({ extraPosition: e.target.value as ExtraPosition })}>
                            {EXTRA_POSITIONS.map((ep) => (
                              <option key={ep.id} value={ep.id}>{ep.name}</option>
                            ))}
                          </select>
                        </div>
                        <div className="field">
                          <label>{(page.extraStyle ?? 'selo') === 'simples' ? 'Cor do texto' : 'Cor do fundo'}</label>
                          <div className="color-row">
                            <input type="color" value={page.extraColor ?? catalog.theme.accent}
                              onChange={(e) => updatePage({ extraColor: e.target.value })} />
                            <span>{page.extraColor ?? 'cor de destaque do tema'}</span>
                            {page.extraColor && (
                              <button type="button" className="btn btn-small"
                                onClick={() => updatePage({ extraColor: undefined })}>
                                Voltar ao padrão
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                      <FontSizeControl label="Fonte e tamanho do texto extra" font={page.extraFont} scale={page.extraScale}
                      themeFont={catalog.theme.font}
                      onFont={(f) => updatePage({ extraFont: f })}
                      onScale={(v) => updatePage({ extraScale: v })} />
                    </>
                  )}
                  <span className="hint">Bloco solto sobre a página — selo, faixa ou texto simples, num canto ou no centro.</span>
                </div>
                {page.type === 'produto' && (
                  <>
                    <div className="row-2">
                      <div className="field">
                        <label>Preço “de” (opcional)</label>
                        <input type="text" value={page.priceFrom ?? ''} placeholder="R$ 100,00"
                          onChange={(e) => updatePage({ priceFrom: e.target.value })} />
                      </div>
                      <div className="field">
                        <label>Preço “por” (opcional)</label>
                        <input type="text" value={page.price ?? ''} placeholder="R$ 79,90"
                          onChange={(e) => updatePage({ price: e.target.value })} />
                      </div>
                    </div>
                    <div className="field">
                      <label>Etiqueta / badge (opcional)</label>
                      <input type="text" value={page.badge ?? ''}
                        placeholder="Ex.: Oferta, P · M · G, Serve 2 pessoas, Com agendamento"
                        onChange={(e) => updatePage({ badge: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Categoria (opcional)</label>
                      <input type="text" value={page.category ?? ''}
                        placeholder="Ex.: Kits, Bebidas, Tamanhos grandes"
                        onChange={(e) => updatePage({ category: e.target.value })} />
                      <span className="hint">Aparece na página, no índice e na busca do catálogo público. Combine com uma página de Seção.</span>
                    </div>
                    <label className="switch-row">
                      <span>Esgotado<small>Selo sobre a foto, preço riscado e botão vira “Avise-me quando voltar”</small></span>
                      <input type="checkbox" checked={page.soldOut ?? false}
                        onChange={(e) => updatePage({ soldOut: e.target.checked })} />
                    </label>
                    <div className="field">
                      <label>Variantes (tamanho, cor, sabor…)</label>
                      {(page.variants ?? []).map((v, vi) => (
                        <div className="variant-row" key={v.id}>
                          <input type="text" value={v.name} placeholder="Ex.: 30ml, P, Vermelho"
                            aria-label="Nome da variante"
                            onChange={(e) => updatePage({
                              variants: (page.variants ?? []).map((x, xi) => xi === vi ? { ...x, name: e.target.value } : x),
                            })} />
                          <input type="text" value={v.price ?? ''} placeholder="Preço (opcional)"
                            aria-label="Preço da variante"
                            onChange={(e) => updatePage({
                              variants: (page.variants ?? []).map((x, xi) => xi === vi ? { ...x, price: e.target.value } : x),
                            })} />
                          <button type="button" className="mini-btn" title="Remover variante"
                            onClick={() => updatePage({
                              variants: (page.variants ?? []).filter((_, xi) => xi !== vi),
                            })}>✕</button>
                        </div>
                      ))}
                      <button type="button" className="btn btn-small" style={{ justifySelf: 'start' }}
                        onClick={() => updatePage({
                          variants: [...(page.variants ?? []),
                            { id: `var-${Date.now().toString(36)}-${(page.variants ?? []).length}`, name: '', price: '' }],
                        })}>
                        + Adicionar variante
                      </button>
                      <span className="hint">O cliente escolhe a variante na página; o preço exibido e a mensagem do WhatsApp acompanham.</span>
                    </div>
                    <details className="outros-textos">
                      <summary>Fonte e tamanho dos outros textos</summary>
                      <div className="form-grid">
                        <FontSizeControl label="Preço (de / por)" font={page.priceFont} scale={page.priceScale}
                      themeFont={catalog.theme.font}
                      onFont={(f) => updatePage({ priceFont: f })}
                      onScale={(v) => updatePage({ priceScale: v })} />
                        <FontSizeControl label="Etiqueta / badge" font={page.badgeFont} scale={page.badgeScale}
                      themeFont={catalog.theme.font}
                      onFont={(f) => updatePage({ badgeFont: f })}
                      onScale={(v) => updatePage({ badgeScale: v })} />
                        <FontSizeControl label="Botão de WhatsApp" font={page.ctaFont} scale={page.ctaScale}
                      themeFont={catalog.theme.font}
                      onFont={(f) => updatePage({ ctaFont: f })}
                      onScale={(v) => updatePage({ ctaScale: v })} />
                        <FontSizeControl label="Categoria" font={page.categoryFont} scale={page.categoryScale}
                      themeFont={catalog.theme.font}
                      onFont={(f) => updatePage({ categoryFont: f })}
                      onScale={(v) => updatePage({ categoryScale: v })} />
                        <FontSizeControl label="Variantes" font={page.variantFont} scale={page.variantScale}
                      themeFont={catalog.theme.font}
                      onFont={(f) => updatePage({ variantFont: f })}
                      onScale={(v) => updatePage({ variantScale: v })} />
                        <span className="hint">Sem escolher, cada um herda a fonte e o tamanho do texto/descrição desta página.</span>
                      </div>
                    </details>
                  </>
                )}
                {(page.type === 'texto' || page.type === 'produto') && (
                  <div className="field">
                    <label>Texto do botão de WhatsApp (opcional)</label>
                    <input type="text" value={page.ctaLabel ?? ''}
                      placeholder="Ex.: Pedir pelo WhatsApp / Pedir orçamento"
                      onChange={(e) => updatePage({ ctaLabel: e.target.value })} />
                    {!waLigado && (
                      <span className="hint">
                        WhatsApp desligado neste catálogo (subtela Catálogo):
                        este botão não aparece para o cliente.
                      </span>
                    )}
                    {page.type === 'texto' && (
                      <FontSizeControl label="Fonte e tamanho do botão" font={page.ctaFont} scale={page.ctaScale}
                      themeFont={catalog.theme.font}
                      onFont={(f) => updatePage({ ctaFont: f })}
                      onScale={(v) => updatePage({ ctaScale: v })} />
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {emPaginas && page && page.type === 'capa' && (
            <div className="panel">
              <h3>Capa</h3>
              <div className="form-grid">
                <div className="upload-box">
                  <div className="field">
                    <label>Logo da capa (opcional)</label>
                    <UploadButton id="upload-logo" accept="image/*"
                      label={page.coverLogo ? 'Trocar logo' : 'Enviar logo'}
                      busy={uploadBusy === 'logo'} onFile={onLogo} />
                    <span className="hint">
                      PNG com transparência fica melhor. Depois de enviar,
                      <b> arraste o logo direto na prévia</b> para onde quiser
                      na capa — a posição vale igual no catálogo público.
                    </span>
                    {page.coverLogo && (
                      <>
                        <div className="slider-row">
                          <label>Tamanho do logo <b>{Math.round(page.coverLogoSize ?? 32)}%</b></label>
                          <input type="range" min={8} max={80} step={1}
                            value={page.coverLogoSize ?? 32}
                            onChange={(e) => updatePage({ coverLogoSize: Number(e.target.value) })} />
                        </div>
                        <div className="slider-row">
                          <label>Posição horizontal <b>{Math.round(page.coverLogoX ?? 50)}%</b></label>
                          <input type="range" min={0} max={100} step={1}
                            value={page.coverLogoX ?? 50}
                            onChange={(e) => updatePage({ coverLogoX: Number(e.target.value) })} />
                        </div>
                        <div className="slider-row">
                          <label>Posição vertical <b>{Math.round(page.coverLogoY ?? 18)}%</b></label>
                          <input type="range" min={0} max={100} step={1}
                            value={page.coverLogoY ?? 18}
                            onChange={(e) => updatePage({ coverLogoY: Number(e.target.value) })} />
                        </div>
                        <button type="button" className="btn btn-small" style={{ justifySelf: 'start' }}
                          onClick={() => updatePage({ coverLogo: undefined, coverLogoOriginal: undefined })}>
                          Remover logo
                        </button>
                      </>
                    )}
                  </div>
                  <label className="switch-row">
                    <span>Remover fundo branco do logo
                      <small>{uploadBusy === 'fundo-branco-logo'
                        ? 'Removendo o fundo do logo atual…'
                        : page.coverLogo
                          ? 'Aplica no logo atual ao marcar; desmarcar restaura o original'
                          : 'Vale para o próximo logo enviado'}</small></span>
                    <input type="checkbox"
                      checked={page.coverLogo ? !!page.coverLogoOriginal || logoRemoveWhite && uploadBusy === 'fundo-branco-logo' : logoRemoveWhite}
                      disabled={uploadBusy === 'fundo-branco-logo'}
                      onChange={(e) => void toggleLogoRemoveWhite(e.target.checked)} />
                  </label>
                </div>
                                    <div className="field">
                      <label>Layout da capa</label>
                      <div className="choice-grid">
                        {COVER_LAYOUTS.map((l) => (
                          <button key={l.id} type="button"
                            className={`choice${(page.coverLayout ?? 'classica') === l.id ? ' selected' : ''}`}
                            onClick={() => updatePage({ coverLayout: l.id as CoverLayout })}>
                            <b>{l.name}</b><span>{l.hint}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    {(page.coverLayout ?? 'classica') === 'oferta' && (
                      <div className="field">
                        <label>Texto de oferta (topo da capa)</label>
                        <input type="text" value={page.offerText ?? ''}
                          placeholder="Ex.: BLACK FRIDAY, OFERTA ESPECIAL, NOVA COLEÇÃO"
                          onChange={(e) => updatePage({ offerText: e.target.value })} />
                        <FontSizeControl label="Fonte e tamanho da oferta" font={page.offerFont} scale={page.offerScale}
                      themeFont={catalog.theme.font}
                      onFont={(f) => updatePage({ offerFont: f })}
                      onScale={(v) => updatePage({ offerScale: v })} />
                      </div>
                    )}
                    <div className="row-2">
                      <div className="field">
                        <label>Cor do título da capa</label>
                        <div className="color-row">
                          <input type="color" value={page.titleColor ?? '#ffffff'}
                            onChange={(e) => updatePage({ titleColor: e.target.value })} />
                          <span>{page.titleColor ?? 'padrão do tema'}</span>
                          {page.titleColor && (
                            <button type="button" className="btn btn-small"
                              onClick={() => updatePage({ titleColor: undefined })}>
                              Voltar ao padrão
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="field">
                        <label>Tamanho do título</label>
                        <div className="choice-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                          {([['p', 'Pequeno'], ['m', 'Médio'], ['g', 'Grande']] as [TitleSize, string][]).map(([v, name]) => (
                            <button key={v} type="button"
                              className={`choice${(page.titleSize ?? 'm') === v ? ' selected' : ''}`}
                              onClick={() => updatePage({ titleSize: v })}>
                              <b>{name}</b>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
              </div>
            </div>
          )}

          {emPaginas && page && (
            <div className="panel">
              <h3>Pop-up “Saiba mais”</h3>
              <label className="switch-row">
                <span>Mostrar botão nesta página
                  <small>Abre uma janela com texto informativo: ingredientes, modo de uso, condições, garantia…</small></span>
                <input type="checkbox" checked={page.popupEnabled ?? false}
                  onChange={(e) => updatePage({ popupEnabled: e.target.checked })} />
              </label>
              {page.popupEnabled && (
                <div className="form-grid" style={{ marginTop: 12 }}>
                  <h4 className="panel-subtitle">Botão</h4>
                  <div className="field">
                    <label>Texto do botão</label>
                    <input type="text" value={page.popupButtonText ?? ''}
                      placeholder="Saiba mais"
                      onChange={(e) => updatePage({ popupButtonText: e.target.value })} />
                  </div>
                  <div className="row-2">
                    <div className="field">
                      <label>Posição na página</label>
                      <select value={page.popupButtonPosition ?? 'baixo-centro'}
                        onChange={(e) => updatePage({ popupButtonPosition: e.target.value as Page['popupButtonPosition'] })}>
                        <option value="baixo-centro">Embaixo, no centro</option>
                        <option value="baixo-direita">Embaixo, à direita</option>
                        <option value="baixo-esquerda">Embaixo, à esquerda</option>
                        <option value="topo-direita">No topo, à direita</option>
                      </select>
                    </div>
                    <div className="field">
                      <label>Estilo do botão</label>
                      <select value={page.popupButtonStyle ?? 'pilula'}
                        onChange={(e) => updatePage({ popupButtonStyle: e.target.value as Page['popupButtonStyle'] })}>
                        <option value="pilula">Pílula</option>
                        <option value="selo">Selo</option>
                        <option value="texto">Só texto</option>
                      </select>
                    </div>
                    <div className="field">
                      <label>Tamanho do botão</label>
                      <div className="choice-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                        {([['p', 'P'], ['m', 'M'], ['g', 'G']] as [TitleSize, string][]).map(([v, name]) => (
                          <button key={v} type="button"
                            className={`choice${(page.popupButtonSize ?? 'm') === v ? ' selected' : ''}`}
                            onClick={() => updatePage({ popupButtonSize: v })}><b>{name}</b></button>
                        ))}
                      </div>
                    </div>
                    <div className="field">
                      <label>Ícone antes do texto</label>
                      <select value={page.popupButtonIcon ?? 'info'}
                        onChange={(e) => updatePage({ popupButtonIcon: e.target.value as Page['popupButtonIcon'] })}>
                        <option value="info">ⓘ informação</option>
                        <option value="mais">+ mais</option>
                        <option value="duvida">? dúvida</option>
                        <option value="nenhum">Nenhum</option>
                      </select>
                    </div>
                    <div className="field">
                      <label>Cor de fundo do botão</label>
                      <div className="color-row">
                        <input type="color" value={page.popupButtonColor ?? catalog.theme.accent}
                          onChange={(e) => updatePage({ popupButtonColor: e.target.value })} />
                        <span>{page.popupButtonColor ?? 'destaque do tema'}</span>
                        {page.popupButtonColor && (
                          <button type="button" className="btn btn-small"
                            onClick={() => updatePage({ popupButtonColor: undefined })}>Padrão</button>
                        )}
                      </div>
                    </div>
                    <div className="field">
                      <label>Cor do texto do botão</label>
                      <div className="color-row">
                        <input type="color" value={page.popupButtonTextColor ?? '#14100a'}
                          onChange={(e) => updatePage({ popupButtonTextColor: e.target.value })} />
                        <span>{page.popupButtonTextColor ?? 'contraste automático'}</span>
                        {page.popupButtonTextColor && (
                          <button type="button" className="btn btn-small"
                            onClick={() => updatePage({ popupButtonTextColor: undefined })}>Padrão</button>
                        )}
                      </div>
                    </div>
                  </div>
                  <label className="switch-row">
                    <span>Pulso suave para chamar atenção<small>Animação discreta no botão; desligado por padrão</small></span>
                    <input type="checkbox" checked={page.popupButtonPulse ?? false}
                      onChange={(e) => updatePage({ popupButtonPulse: e.target.checked })} />
                  </label>
<FontSizeControl label="Fonte e tamanho do botão" font={page.popupButtonFont} scale={page.popupButtonScale}
                      themeFont={catalog.theme.font}
                      onFont={(f) => updatePage({ popupButtonFont: f })}
                      onScale={(v) => updatePage({ popupButtonScale: v })} />
                                    <h4 className="panel-subtitle">Janela do pop-up</h4>
                  <div className="field">
                    <label>Título da janela</label>
                    <input type="text" value={page.popupTitle ?? ''}
                      placeholder={page.title || 'Título do pop-up'}
                      onChange={(e) => updatePage({ popupTitle: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>Texto da janela</label>
                    <textarea rows={6} value={page.popupText ?? ''}
                      placeholder={'Ingredientes, modo de uso, condições, garantia…\nCada quebra de linha vira um parágrafo.'}
                      onChange={(e) => updatePage({ popupText: e.target.value })} />
                    <span className="hint">Texto longo rola por dentro da janela. Fecha no X, clicando fora ou com Esc.</span>
                  </div>
                  <FontSizeControl label="Fonte e tamanho do título da janela" font={page.popupTitleFont} scale={page.popupTitleScale}
                      themeFont={catalog.theme.font}
                      onFont={(f) => updatePage({ popupTitleFont: f })}
                      onScale={(v) => updatePage({ popupTitleScale: v })} />
                  <FontSizeControl label="Fonte e tamanho do texto da janela" font={page.popupBodyFont} scale={page.popupBodyScale}
                      themeFont={catalog.theme.font}
                      onFont={(f) => updatePage({ popupBodyFont: f })}
                      onScale={(v) => updatePage({ popupBodyScale: v })} />
                  <div className="field">
                    <label>Imagem da janela (opcional)</label>
                    <UploadButton id="upload-popup" accept="image/*"
                      label={page.popupImage ? 'Trocar imagem' : 'Enviar imagem'}
                      busy={uploadBusy === 'popup'} onFile={onPopupPhoto} />
                    <span className="hint">Foto do passo a passo, do produto de perto, tabela de medidas…</span>
                    {page.popupImage && (
                      <button type="button" className="btn btn-small" style={{ justifySelf: 'start' }}
                        onClick={() => updatePage({ popupImage: undefined })}>Remover imagem</button>
                    )}
                  </div>
                  {page.popupImage && (
                    <div className="field">
                      <label>Onde a imagem entra</label>
                      <div className="choice-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                        {([['topo', 'Faixa no topo', 'Imagem acima do título'], ['fundo', 'Fundo da janela', 'Atrás do texto, com véu para leitura']] as const).map(([v, name, hint]) => (
                          <button key={v} type="button"
                            className={`choice${(page.popupImagePosition ?? 'topo') === v ? ' selected' : ''}`}
                            onClick={() => updatePage({ popupImagePosition: v })}><b>{name}</b><span>{hint}</span></button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="row-2">
                    <div className="field">
                      <label>Estilo da janela</label>
                      <div className="choice-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                        {([['cartao', 'Cartão', 'Centralizado na tela'], ['folha', 'Folha', 'Sobe de baixo']] as const).map(([v, name, hint]) => (
                          <button key={v} type="button"
                            className={`choice${(page.popupStyle ?? 'cartao') === v ? ' selected' : ''}`}
                            onClick={() => updatePage({ popupStyle: v })}><b>{name}</b><span>{hint}</span></button>
                        ))}
                      </div>
                    </div>
                    <div className="field">
                      <label>Tamanho da janela</label>
                      <div className="choice-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                        {([['p', 'P'], ['m', 'M'], ['g', 'G']] as [TitleSize, string][]).map(([v, name]) => (
                          <button key={v} type="button"
                            className={`choice${(page.popupSize ?? 'm') === v ? ' selected' : ''}`}
                            onClick={() => updatePage({ popupSize: v })}><b>{name}</b></button>
                        ))}
                      </div>
                    </div>
                    <div className="field">
                      <label>Cor de fundo da janela</label>
                      <div className="color-row">
                        <input type="color" value={page.popupColor ?? catalog.theme.pageBg}
                          onChange={(e) => updatePage({ popupColor: e.target.value })} />
                        <span>{page.popupColor ?? 'página do tema'}</span>
                        {page.popupColor && (
                          <button type="button" className="btn btn-small"
                            onClick={() => updatePage({ popupColor: undefined })}>Padrão</button>
                        )}
                      </div>
                    </div>
                    <div className="field">
                      <label>Cor do texto da janela</label>
                      <div className="color-row">
                        <input type="color" value={page.popupTextColor ?? catalog.theme.text}
                          onChange={(e) => updatePage({ popupTextColor: e.target.value })} />
                        <span>{page.popupTextColor ?? 'texto do tema'}</span>
                        {page.popupTextColor && (
                          <button type="button" className="btn btn-small"
                            onClick={() => updatePage({ popupTextColor: undefined })}>Padrão</button>
                        )}
                      </div>
                    </div>
                    <div className="field">
                      <label>Animação de abertura</label>
                      <select value={page.popupAnimation ?? ''}
                        onChange={(e) => updatePage({
                          popupAnimation: (e.target.value || undefined) as Page['popupAnimation'],
                        })}>
                        <option value="">Padrão do estilo da janela</option>
                        <option value="subir">Subir</option>
                        <option value="fade">Fade (aparecer suave)</option>
                        <option value="zoom">Zoom (crescer)</option>
                      </select>
                    </div>
                    <div className="field">
                      <label>Fundo atrás da janela</label>
                      <select value={page.popupBackdrop ?? 'escuro'}
                        onChange={(e) => updatePage({ popupBackdrop: e.target.value as Page['popupBackdrop'] })}>
                        <option value="escuro">Escuro</option>
                        <option value="desfoque">Desfoque</option>
                        <option value="claro">Claro</option>
                        <option value="nenhum">Nenhum (catálogo visível atrás)</option>
                      </select>
                      <span className="hint">Mesmo sem fundo, clicar fora da janela continua fechando.</span>
                    </div>
                  </div>
                  <h4 className="panel-subtitle">Botão de ação dentro do pop-up</h4>
                  <div className="field">
                    <label>Texto do botão (opcional)</label>
                    <input type="text" value={page.popupCtaText ?? ''}
                      placeholder="Ex.: Pedir pelo WhatsApp / Ver no site"
                      onChange={(e) => updatePage({ popupCtaText: e.target.value })} />
                    <span className="hint">Vazio = sem botão. A cor acompanha a do botão “Saiba mais”.</span>
                  </div>
                  {page.popupCtaText?.trim() && (
                    <FontSizeControl label="Fonte e tamanho do botão de ação" font={page.popupCtaFont} scale={page.popupCtaScale}
                      themeFont={catalog.theme.font}
                      onFont={(f) => updatePage({ popupCtaFont: f })}
                      onScale={(v) => updatePage({ popupCtaScale: v })} />
                  )}
                  {page.popupCtaText?.trim() && (
                    <div className="row-2">
                      <div className="field">
                        <label>Para onde o botão leva</label>
                        <select value={page.popupCtaKind ?? 'whatsapp'}
                          onChange={(e) => updatePage({ popupCtaKind: e.target.value as Page['popupCtaKind'] })}>
                          <option value="whatsapp">WhatsApp da loja</option>
                          <option value="link">Link externo</option>
                        </select>
                        {(page.popupCtaKind ?? 'whatsapp') === 'whatsapp' && !waLigado && (
                          <span className="hint" style={{ color: 'var(--danger)' }}>
                            WhatsApp desligado neste catálogo (subtela Catálogo):
                            este botão não aparece. Ligue lá ou troque o destino
                            para link externo.
                          </span>
                        )}
                        {(page.popupCtaKind ?? 'whatsapp') === 'whatsapp' && waLigado
                          && !catalog.whatsapp.replace(/\D/g, '') && (
                          <span className="hint" style={{ color: 'var(--danger)' }}>
                            Preencha o número na subtela Catálogo para o botão
                            abrir a conversa; sem número ele não aparece.
                          </span>
                        )}
                      </div>
                      {page.popupCtaKind === 'link' && (
                        <div className="field">
                          <label>Endereço do link</label>
                          <input type="url" value={page.popupCtaUrl ?? ''}
                            placeholder="https://…"
                            onChange={(e) => updatePage({ popupCtaUrl: e.target.value })} />
                          {page.popupCtaUrl?.trim() && !/^https?:\/\//i.test(page.popupCtaUrl.trim()) && (
                            <span className="hint" style={{ color: 'var(--danger)' }}>
                              Endereço inválido: precisa começar com http:// ou https:// — sem isso o botão não aparece.
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {emPaginas && page && (
            <div className="panel">
              <h3>Envio de foto</h3>
              <div className="form-grid">
                <div className="upload-box">
                  <div className="field">
                    <label>Foto {page.type === 'capa' ? '(logo ou imagem da capa)' : page.type === 'texto' ? '(imagem da contracapa, opcional)' : ''}</label>
                    <UploadButton id="upload-foto" accept="image/*"
                      label={page.image ? 'Trocar foto' : 'Enviar foto'}
                      busy={uploadBusy === 'foto'} onFile={onPhoto} />
                    <span className="dims-line">
                      {photoDims
                        ? <>Foto: <b>{photoDims}</b> · Página: <b>{pageDims}</b></>
                        : <>Sem foto · Página: <b>{pageDims}</b></>}
                    </span>
                    {page.image && (
                      <button type="button" className="btn btn-small" style={{ justifySelf: 'start' }}
                        onClick={() => updatePage({
                          image: undefined, imageW: undefined, imageH: undefined,
                          imageOriginal: undefined,
                          imageZoom: 1, imagePosX: 50, imagePosY: 50,
                        })}>Remover foto</button>
                    )}
                  </div>

                  <label className="switch-row">
                    <span>Ajustar ao tamanho da página ({pageDims})
                      <small>A foto nova já nasce exatamente no tamanho da página</small></span>
                    <input type="checkbox" checked={adjustToPage}
                      onChange={(e) => setAdjustToPage(e.target.checked)} />
                  </label>
                  {adjustToPage && (
                    <>
                      <div className="choice-grid">
                        <button type="button"
                          className={`choice${fitMode === 'cortar' ? ' selected' : ''}`}
                          onClick={() => setFitMode('cortar')}>
                          <b>Cortar</b>
                          <span>Preenche a página cortando o excesso</span>
                        </button>
                        <button type="button"
                          className={`choice${fitMode === 'completar' ? ' selected' : ''}`}
                          onClick={() => setFitMode('completar')}>
                          <b>Completar</b>
                          <span>Foto inteira, bordas completadas com cor</span>
                        </button>
                      </div>
                      {fitMode === 'completar' && !removeWhite && (
                        <div className="field">
                          <label>Cor das bordas</label>
                          <div className="color-row">
                            <input type="color" value={fitBg ?? catalog.theme.bg}
                              onChange={(e) => setFitBg(e.target.value)} />
                            <span>{fitBg ?? `${catalog.theme.bg} (tema)`}</span>
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  <label className="switch-row">
                    <span>Remover fundo branco
                      <small>{uploadBusy === 'fundo-branco'
                        ? 'Removendo o fundo da foto atual…'
                        : page.image
                          ? 'Aplica na foto atual ao marcar; desmarcar restaura o original'
                          : 'Vale para a próxima foto enviada (PNG transparente)'}</small></span>
                    <input type="checkbox"
                      checked={page.image ? !!page.imageOriginal || removeWhite && uploadBusy === 'fundo-branco' : removeWhite}
                      disabled={uploadBusy === 'fundo-branco'}
                      onChange={(e) => void toggleRemoveWhite(e.target.checked)} />
                  </label>
                  <span className="hint">
                    Regra do modelo pronto: se o fundo do tema aparece atrás do produto,
                    a imagem precisa ser <b>sem fundo</b> (PNG transparente ou fundo branco
                    removido aqui). Foto que já vem com fundo próprio vai no modo
                    “foto na página toda”, abaixo.
                  </span>

                  <div className="slider-row">
                    <label>Zoom da foto <b>{(page.imageZoom ?? 1).toFixed(2)}×</b></label>
                    <input type="range" min={1} max={2.5} step={0.01} value={page.imageZoom ?? 1}
                      onChange={(e) => updatePage({ imageZoom: Number(e.target.value) })} />
                  </div>
                  <div className="slider-row">
                    <label>Posição horizontal <b>{Math.round(page.imagePosX ?? 50)}%</b></label>
                    <input type="range" min={0} max={100} step={1} value={page.imagePosX ?? 50}
                      onChange={(e) => updatePage({ imagePosX: Number(e.target.value) })} />
                  </div>
                  <div className="slider-row">
                    <label>Posição vertical <b>{Math.round(page.imagePosY ?? 50)}%</b></label>
                    <input type="range" min={0} max={100} step={1} value={page.imagePosY ?? 50}
                      onChange={(e) => updatePage({ imagePosY: Number(e.target.value) })} />
                  </div>
                  <span className="hint">
                    Zoom e posição reenquadram a foto já enviada ao vivo, sem reenviar —
                    e também valem no enquadramento da próxima foto enviada.
                  </span>
                </div>

                <div className="field">
                  <label>Como a foto entra na página</label>
                  <div className="choice-grid">
                    <button type="button"
                      className={`choice${page.imageMode === 'contain' ? ' selected' : ''}`}
                      onClick={() => updatePage({ imageMode: 'contain' })}>
                      <b>Foto encaixada</b>
                      <span>Imagem sem fundo sobre a cor/gradiente/imagem do tema (modelo pronto)</span>
                    </button>
                    <button type="button"
                      className={`choice${page.imageMode === 'cover' ? ' selected' : ''}`}
                      onClick={() => updatePage({ imageMode: 'cover' })}>
                      <b>Foto na página toda</b>
                      <span>A foto já vem com o fundo dela e cobre a página inteira</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {secao === 'catalogo' && (
          <>
          <div className="panel">
            <h3>Catálogo</h3>
            <div className="form-grid">
              <div className="row-2">
                <div className="field">
                  <label>Título</label>
                  <input type="text" value={catalog.title}
                    onChange={(e) => update({ title: e.target.value })} />
                </div>
                <div className="field">
                  <label>Subtítulo</label>
                  <input type="text" value={catalog.subtitle}
                    onChange={(e) => update({ subtitle: e.target.value })} />
                </div>
              </div>
              <div className="field">
                <label>Validade / observação da promoção (opcional)</label>
                <input type="text" value={catalog.promoNote ?? ''}
                  placeholder="Ex.: Promoção válida até 30/11 · pix, dinheiro ou cartão"
                  onChange={(e) => update({ promoNote: e.target.value })} />
                <span className="hint">Aparece no rodapé de cada página de item.</span>
              </div>
              <div className="field">
                <label>Link público (slug)</label>
                <input type="text" defaultValue={catalog.slug} key={catalog.id}
                  onBlur={(e) => void changeSlug(e.target.value)} />
                {slugError
                  ? <span className="hint" style={{ color: 'var(--danger)' }}>{slugError}</span>
                  : <span className="hint">folheia…/c/{catalog.slug}</span>}
              </div>
              <label className="switch-row">
                <span>Usar WhatsApp neste catálogo
                  <small>Botões de pedido, “Avise-me” do esgotado, botão flutuante e botão do pop-up</small>
                </span>
                <input type="checkbox" checked={waLigado}
                  onChange={(e) => update({ whatsappEnabled: e.target.checked })} />
              </label>
              {waLigado ? (
                <div className="field">
                  <label>WhatsApp da loja (com DDD)</label>
                  <input type="text" value={catalog.whatsapp} placeholder="5511999999999"
                    onChange={(e) => update({ whatsapp: e.target.value })} />
                  <span className="hint">
                    Formato: 55 + DDD + número. É para onde os botões abrem a
                    conversa. Sem número, os botões não aparecem — preencher
                    nunca é obrigatório para publicar.
                  </span>
                </div>
              ) : (
                <p className="hint">
                  WhatsApp desligado: nenhum botão de WhatsApp aparece no
                  catálogo. O número salvo fica guardado e volta se você
                  ligar de novo.
                </p>
              )}
              <div className="field">
                <label>Tamanho da página</label>
                <select value={sizeValue}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (v >= 0) update({ size: SIZE_PRESETS[v] });
                  }}>
                  {sizeValue === -1 && (
                    <option value={-1}>{catalog.size.w} × {catalog.size.h} · personalizado</option>
                  )}
                  {SIZE_PRESETS.map((s, i) => <option key={s.label} value={i}>{s.label}</option>)}
                </select>
                <div className="row-2" style={{ marginTop: 8 }}>
                  <div className="field">
                    <label>Largura (px)</label>
                    <input type="number" min={200} max={4000} value={catalog.size.w}
                      onChange={(e) => update({ size: { ...catalog.size, w: Number(e.target.value) || 800, label: 'personalizado' } })} />
                  </div>
                  <div className="field">
                    <label>Altura (px)</label>
                    <input type="number" min={200} max={4000} value={catalog.size.h}
                      onChange={(e) => update({ size: { ...catalog.size, h: Number(e.target.value) || 1000, label: 'personalizado' } })} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="panel">
            <h3>Importar itens em massa</h3>
            <div className="form-grid">
              <div className="field">
                <label>Cole a lista (uma linha por item)</label>
                <textarea rows={5} value={importText}
                  placeholder={'Nome; preço de; preço por; descrição\nKit Escova; 310,00; 230,00; Promoção pix\nShampoo detox;; 55,00'}
                  onChange={(e) => { setImportText(e.target.value); setImportMsg(''); }} />
                <span className="hint">
                  Separadores: ; , ou tab. Só o nome é obrigatório. Cabeçalho
                  opcional (nome; preço; descrição). Itens entram no fim do
                  catálogo, antes da contracapa.
                </span>
              </div>
              <div className="field">
                <label>Ou suba um arquivo .csv</label>
                <UploadButton id="upload-csv" accept=".csv,text/csv,text/plain"
                  label="Escolher arquivo .csv" onFile={onImportFile} />
              </div>
              {importText.trim() && (
                <p className="hint">
                  Prévia: <b>{importPreview.items.length} item(ns)</b> serão criados
                  {importPreview.ignored > 0 && <> · {importPreview.ignored} linha(s) ignorada(s)</>}.
                </p>
              )}
              {importMsg && <p className="hint" style={{ color: 'var(--ok)' }}>{importMsg}</p>}
              <button type="button" className="btn btn-primary" style={{ justifySelf: 'start' }}
                disabled={!importPreview.items.length} onClick={confirmImport}>
                Importar {importPreview.items.length || ''} item(ns)
              </button>
            </div>
          </div>

          <div className="panel">
            <h3>Preço em massa</h3>
            <div className="form-grid">
              <div className="field">
                <label>Modo</label>
                <div className="choice-grid">
                  <button type="button"
                    className={`choice${priceMode === 'black-friday' ? ' selected' : ''}`}
                    onClick={() => setPriceMode('black-friday')}>
                    <b>Desconto (Black Friday)</b>
                    <span>Preço atual vira o “de” riscado; novo preço no “por”</span>
                  </button>
                  <button type="button"
                    className={`choice${priceMode === 'percentual' ? ' selected' : ''}`}
                    onClick={() => setPriceMode('percentual')}>
                    <b>Percentual nos dois</b>
                    <span>Aplica % no “de” e no “por” (reajuste geral)</span>
                  </button>
                  <button type="button"
                    className={`choice${priceMode === 'remover' ? ' selected' : ''}`}
                    onClick={() => setPriceMode('remover')}>
                    <b>Remover preços</b>
                    <span>Limpa “de” e “por” de todos os itens</span>
                  </button>
                </div>
              </div>
              {priceMode !== 'remover' && (
                <div className="field">
                  <label>Percentual (ex.: -20 = 20% de desconto, 10 = aumento)</label>
                  <input type="text" inputMode="decimal" value={pricePercent}
                    onChange={(e) => setPricePercent(e.target.value)} />
                </div>
              )}
              <p className="hint">
                {countPriceBulk(catalog.pages, priceMode).affected} item(ns) com preço
                serão afetados
                {countPriceBulk(catalog.pages, priceMode).skipped > 0
                  && <> · {countPriceBulk(catalog.pages, priceMode).skipped} com preço não reconhecível fica(m) intacto(s)</>}.
                Variantes com preço acompanham. Dá para desfazer com Ctrl+Z.
              </p>
              <button type="button" className="btn btn-primary" style={{ justifySelf: 'start' }}
                onClick={confirmPriceBulk}>
                Aplicar em massa
              </button>
            </div>
          </div>

          </>
          )}

          {secao === 'aparencia' && (
          <>
          <div className="panel">
            <h3>Tema e fundo</h3>
            <div className="form-grid">
              <div className="field">
                <label>Aplicar um tema pronto</label>
                <div className="choice-grid">
                  {THEME_PRESETS.map((p) => (
                    <button key={p.name} type="button" className="choice"
                      onClick={() => updateTheme({ ...p.theme, bgImage: catalog.theme.bgImage })}>
                      <span className="theme-swatch"
                        style={{ background: `linear-gradient(135deg, ${p.theme.gradientFrom}, ${p.theme.gradientTo})` }} />
                      <b>{p.name}</b>
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <label>Fundo das páginas</label>
                <div className="choice-grid">
                  {([
                    ['cor', 'Cor sólida', 'Uma cor só atrás das fotos'],
                    ['gradiente', 'Gradiente', 'Duas cores se misturando'],
                    ['imagem', 'Minha imagem', 'Foto/textura sua como fundo'],
                  ] as const).map(([mode, name, hint]) => (
                    <button key={mode} type="button"
                      className={`choice${catalog.theme.bgMode === mode ? ' selected' : ''}`}
                      onClick={() => updateTheme({ bgMode: mode })}>
                      <b>{name}</b><span>{hint}</span>
                    </button>
                  ))}
                </div>
              </div>
              {catalog.theme.bgMode === 'imagem' && (
                <div className="field">
                  <label>Imagem de fundo</label>
                  <UploadButton id="upload-fundo" accept="image/*"
                    label={catalog.theme.bgImage ? 'Trocar imagem de fundo' : 'Enviar imagem de fundo'}
                    busy={uploadBusy === 'fundo'} onFile={onBgImage} />
                  <span className="dims-line">
                    {bgDims
                      ? <>Fundo: <b>{bgDims}</b> · Página: <b>{pageDims}</b> — imagem aplicada ✓</>
                      : <>Sem imagem de fundo · Página: <b>{pageDims}</b></>}
                  </span>
                  <span className="hint">
                    {adjustToPage
                      ? `Ao enviar, o fundo é ajustado ao tamanho da página (${pageDims}), cortando o excesso.`
                      : 'Ajuste ao tamanho desligado: o fundo é enviado na proporção original.'}
                  </span>
                </div>
              )}
              <div className="row-2">
                {catalog.theme.bgMode === 'cor' && (
                  <div className="field"><label>Cor do fundo</label>
                    <div className="color-row">
                      <input type="color" value={catalog.theme.bg}
                        onChange={(e) => updateTheme({ bg: e.target.value })} />
                      <span>{catalog.theme.bg}</span>
                    </div></div>
                )}
                {catalog.theme.bgMode === 'gradiente' && (
                  <>
                    <div className="field"><label>Gradiente — início</label>
                      <div className="color-row">
                        <input type="color" value={catalog.theme.gradientFrom}
                          onChange={(e) => updateTheme({ gradientFrom: e.target.value })} />
                        <span>{catalog.theme.gradientFrom}</span>
                      </div></div>
                    <div className="field"><label>Gradiente — fim</label>
                      <div className="color-row">
                        <input type="color" value={catalog.theme.gradientTo}
                          onChange={(e) => updateTheme({ gradientTo: e.target.value })} />
                        <span>{catalog.theme.gradientTo}</span>
                      </div></div>
                  </>
                )}
                <div className="field"><label>Cor da página (área do texto)</label>
                  <div className="color-row">
                    <input type="color" value={catalog.theme.pageBg}
                      onChange={(e) => updateTheme({ pageBg: e.target.value })} />
                    <span>{catalog.theme.pageBg}</span>
                  </div></div>
                <div className="field"><label>Cor de destaque</label>
                  <div className="color-row">
                    <input type="color" value={catalog.theme.accent}
                      onChange={(e) => updateTheme({ accent: e.target.value })} />
                    <span>{catalog.theme.accent}</span>
                  </div></div>
                <div className="field"><label>Cor do texto</label>
                  <div className="color-row">
                    <input type="color" value={catalog.theme.text}
                      onChange={(e) => updateTheme({ text: e.target.value })} />
                    <span>{catalog.theme.text}</span>
                  </div></div>
                <div className="field"><label>Fonte do tema (padrão dos textos)</label>
                  <div className="font-row">
                    <select value={catalog.theme.font}
                      style={{ fontFamily: FONT_STACKS[catalog.theme.font] }}
                      aria-label="Fonte do tema"
                      onChange={(e) => updateTheme({ font: e.target.value as Catalog['theme']['font'] })}>
                      {FONT_OPTIONS.map((f) => (
                        <option key={f.id} value={f.id} style={{ fontFamily: FONT_STACKS[f.id] }}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                    <span className="font-amostra"
                      style={{ fontFamily: FONT_STACKS[catalog.theme.font] }} aria-hidden>Aa</span>
                  </div>
                  <span className="hint">Cada página pode trocar fonte e tamanho dos próprios textos em Páginas → “Texto: fonte e tamanho”.</span>
                </div>
                <div className="field"><label>Cor do preço</label>
                  <div className="color-row">
                    <input type="color" value={catalog.theme.priceColor ?? '#b3261e'}
                      onChange={(e) => updateTheme({ priceColor: e.target.value })} />
                    <span>{catalog.theme.priceColor ?? 'vermelho padrão'}</span>
                    {catalog.theme.priceColor && (
                      <button type="button" className="btn btn-small"
                        onClick={() => updateTheme({ priceColor: undefined })}>Padrão</button>
                    )}
                  </div></div>
                <div className="field"><label>Cor da etiqueta</label>
                  <div className="color-row">
                    <input type="color" value={catalog.theme.badgeColor ?? catalog.theme.accent}
                      onChange={(e) => updateTheme({ badgeColor: e.target.value })} />
                    <span>{catalog.theme.badgeColor ?? 'cor de destaque'}</span>
                    {catalog.theme.badgeColor && (
                      <button type="button" className="btn btn-small"
                        onClick={() => updateTheme({ badgeColor: undefined })}>Padrão</button>
                    )}
                  </div></div>
                <div className="field"><label>Layout padrão das páginas de item</label>
                  <select value={catalog.theme.defaultPageLayout ?? 'padrao'}
                    onChange={(e) => updateTheme({ defaultPageLayout: e.target.value as PageLayout })}>
                    {PAGE_LAYOUTS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                  <span className="hint">Vale para itens novos e para itens sem layout próprio.</span></div>
              </div>
              <label className="switch-row">
                <span>Número da página<small>Mostra o número no canto de cada página</small></span>
                <input type="checkbox" checked={catalog.theme.showPageNumbers ?? true}
                  onChange={(e) => updateTheme({ showPageNumbers: e.target.checked })} />
              </label>
              <label className="switch-row">
                <span>Índice no catálogo público<small>Lista de páginas clicável para pular direto ao item</small></span>
                <input type="checkbox" checked={catalog.theme.showIndex ?? true}
                  onChange={(e) => updateTheme({ showIndex: e.target.checked })} />
              </label>
              <label className="switch-row">
                <span>Botão flutuante de WhatsApp
                  <small>{waLigado
                    ? 'Botão fixo no canto do catálogo público (além dos botões das páginas)'
                    : 'WhatsApp desligado na subtela Catálogo: o botão flutuante não aparece'}</small>
                </span>
                <input type="checkbox" disabled={!waLigado}
                  checked={waLigado && (catalog.theme.floatingWhatsapp ?? false)}
                  onChange={(e) => updateTheme({ floatingWhatsapp: e.target.checked })} />
              </label>
            </div>
          </div>

          <div className="panel">
            <h3>Sons</h3>
            <label className="switch-row">
              <span>Som ao virar a página<small>Sintetizado no navegador, sem arquivo</small></span>
              <input type="checkbox" checked={fx.sound}
                onChange={(e) => updateEffects({ sound: e.target.checked })} />
            </label>
            <div className="field" style={{ marginTop: 12 }}>
              <label>Estilo do som — toque em Ouvir para testar</label>
              <div className="sound-grid">
                {SOUND_STYLES.map((st) => (
                  <div className="sound-row" key={st.id}>
                    <button type="button"
                      className={`choice${fx.soundStyle === st.id ? ' selected' : ''}`}
                      onClick={() => updateEffects({ soundStyle: st.id as SoundStyle, sound: st.id !== 'nenhum' ? true : fx.sound })}>
                      <b>{st.name}</b><span>{st.hint}</span>
                    </button>
                    {st.id !== 'nenhum' && (
                      <button type="button" className="btn btn-small"
                        onClick={() => playPageSound(st.id, fx.volume, fx.flipSpeed === 'lenta' ? 1500 / 1100 : fx.flipSpeed === 'rapida' ? 650 / 1100 : 1)}>
                        ▶ Ouvir
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="slider-row" style={{ marginTop: 14 }}>
              <label>Volume <b>{fx.volume}%</b></label>
              <input type="range" min={0} max={100} step={1} value={fx.volume}
                onChange={(e) => updateEffects({ volume: Number(e.target.value) })} />
            </div>
            <span className="hint">A duração do som acompanha a velocidade da virada, nos Efeitos abaixo.</span>
          </div>

          <div className="panel">
            <h3>Efeitos</h3>
            <label className="switch-row">
              <span>Brilho na capa<small>Faixa de luz varrendo a capa e a contracapa</small></span>
              <input type="checkbox" checked={fx.shine}
                onChange={(e) => updateEffects({ shine: e.target.checked })} />
            </label>
            {fx.shine && (
              <div className="field" style={{ margin: '10px 0' }}>
                <label>Velocidade do brilho</label>
                <div className="choice-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  {([['lento', 'Lento'], ['normal', 'Normal'], ['rapido', 'Rápido']] as const).map(([v, name]) => (
                    <button key={v} type="button"
                      className={`choice${fx.shineSpeed === v ? ' selected' : ''}`}
                      onClick={() => updateEffects({ shineSpeed: v })}><b>{name}</b></button>
                  ))}
                </div>
              </div>
            )}
            {([
              ['sparkles', 'Partículas douradas', 'Pontinhos de luz subindo na capa e na contracapa'],
              ['vignette', 'Vinheta', 'Cantos das páginas levemente escurecidos'],
              ['paperTexture', 'Textura de papel', 'Grão sutil de papel sobre as páginas'],
              ['pageFrame', 'Moldura nas páginas', 'Moldura fina na cor de destaque em itens e texto'],
              ['shadow', 'Sombra na dobra', 'Sombra perto da lombada e durante a virada'],
              ['zoom', 'Zoom na foto', 'A foto aproxima devagar ao passar o mouse'],
              ['confettiOnOpen', 'Confete ao abrir', 'Confete discreto na primeira abertura do link público'],
            ] as const).map(([key, name, hint]) => (
              <label className="switch-row" key={key}>
                <span>{name}<small>{hint}</small></span>
                <input type="checkbox" checked={fx[key]}
                  onChange={(e) => updateEffects({ [key]: e.target.checked })} />
              </label>
            ))}
            <div className="form-grid" style={{ marginTop: 14 }}>
              <div className="field">
                <label>Animação do título da capa</label>
                <div className="choice-grid">
                  {([['nenhum', 'Nenhuma'], ['subir', 'Subir'], ['fade', 'Aparecer'], ['zoom', 'Zoom']] as const).map(([v, name]) => (
                    <button key={v} type="button"
                      className={`choice${fx.titleAnimation === v ? ' selected' : ''}`}
                      onClick={() => updateEffects({ titleAnimation: v })}><b>{name}</b></button>
                  ))}
                </div>
              </div>
              <div className="field">
                <label>Velocidade da virada</label>
                <div className="choice-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  {([['lenta', 'Lenta'], ['normal', 'Normal'], ['rapida', 'Rápida']] as [FlipSpeed, string][]).map(([v, name]) => (
                    <button key={v} type="button"
                      className={`choice${fx.flipSpeed === v ? ' selected' : ''}`}
                      onClick={() => updateEffects({ flipSpeed: v })}><b>{name}</b></button>
                  ))}
                </div>
              </div>
              <div className="field">
                <label>Estilo da virada</label>
                <div className="choice-grid">
                  {([['3d', 'Livro 3D', 'Folha virando, duas páginas no desktop'],
                     ['deslizar', 'Deslizar', 'Uma página por vez, deslizando'],
                     ['fade', 'Fade', 'Uma página por vez, aparecendo']] as [FlipStyle, string, string][]).map(([v, name, hint]) => (
                    <button key={v} type="button"
                      className={`choice${fx.flipStyle === v ? ' selected' : ''}`}
                      onClick={() => updateEffects({ flipStyle: v })}><b>{name}</b><span>{hint}</span></button>
                  ))}
                </div>
                <span className="hint">Deslizar e fade mostram uma página por vez, também no desktop.</span>
              </div>
              <div className="field">
                <label>Brilho atrás do livro (link público)</label>
                <div className="choice-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  {([['nenhum', 'Nenhum'], ['dourado', 'Dourado'], ['tema', 'Cor do tema']] as const).map(([v, name]) => (
                    <button key={v} type="button"
                      className={`choice${fx.ambientGlow === v ? ' selected' : ''}`}
                      onClick={() => updateEffects({ ambientGlow: v })}><b>{name}</b></button>
                  ))}
                </div>
              </div>
              <div className="field">
                <label>Sombra do livro</label>
                <div className="choice-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  {([['suave', 'Suave'], ['normal', 'Normal'], ['forte', 'Forte']] as const).map(([v, name]) => (
                    <button key={v} type="button"
                      className={`choice${fx.bookShadow === v ? ' selected' : ''}`}
                      onClick={() => updateEffects({ bookShadow: v })}><b>{name}</b></button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          </>
          )}

          {secao === 'compartilhar' && (
            <div className="panel">
              <h3>Compartilhar</h3>
              <div className="form-grid">
                <p className="hint">
                  Link público deste catálogo:{' '}
                  <code className="share-url-inline">/c/{catalog.slug}</code>
                  {catalog.status === 'rascunho'
                    ? ' — ainda em rascunho: publique para o link funcionar para o cliente.'
                    : ' — publicado e funcionando.'}
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <ShareQr catalog={catalog} />
                  {catalog.status === 'publicado' && (
                    <Link href={`/c/${catalog.slug}`} className="btn btn-small">Ver catálogo</Link>
                  )}
                  <Link href={`/stats/${catalog.id}`} className="btn btn-small">Estatísticas</Link>
                  <button type="button" className="btn btn-small btn-primary"
                    onClick={() => update({ status: catalog.status === 'publicado' ? 'rascunho' : 'publicado' })}>
                    {catalog.status === 'publicado' ? 'Despublicar' : 'Publicar catálogo'}
                  </button>
                </div>
                <p className="hint">
                  O QR Code e o compartilhamento pelo WhatsApp levam o cliente
                  direto ao link do catálogo — é diferente dos botões de pedido
                  dentro do catálogo, que você liga e desliga na subtela Catálogo.
                </p>
              </div>
            </div>
          )}
        </section>

      </div>
      </main>
    </>
  );
}
