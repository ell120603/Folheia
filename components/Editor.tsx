'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Book, { PageView } from '@/components/Book';
import ShareQr from '@/components/ShareQr';
import AppNav from '@/components/AppNav';
import {
  Catalog, COVER_LAYOUTS, CoverLayout, EXTRA_POSITIONS, EXTRA_STYLES,
  ExtraPosition, ExtraStyle, FONT_OPTIONS, FlipSpeed, FlipStyle,
  PAGE_LAYOUTS, Page, PageLayout, SIZE_PRESETS, SOUND_STYLES, SoundStyle,
  TEXT_LAYOUTS, TEXT_POSITIONS, TextLayout, TextPosition,
  THEME_PRESETS, TitleSize, resolveEffects, whatsappLigado,
} from '@/lib/types';
import { playPageSound } from '@/lib/sound';
import { loadCatalogs, newPage, slugify, upsertCatalog } from '@/lib/store';
import { fitImageToSize, measureImage, processUpload } from '@/lib/image';
import {
  PriceBulkMode, applyPriceBulk, countPriceBulk, importedPages, parseImportText,
} from '@/lib/bulk';

const TYPE_LABEL: Record<Page['type'], string> = {
  capa: 'Capa', produto: 'Item', texto: 'Texto', secao: 'Seção',
};

export type EditorSecao = 'paginas' | 'catalogo' | 'aparencia' | 'compartilhar' | 'previa';

const SECOES: { id: EditorSecao; label: string; soCelular?: boolean }[] = [
  { id: 'paginas', label: 'Páginas' },
  { id: 'catalogo', label: 'Catálogo' },
  { id: 'aparencia', label: 'Aparência' },
  { id: 'compartilhar', label: 'Compartilhar' },
  // Prévia é subtela só no celular; no desktop ela fica fixa ao lado.
  { id: 'previa', label: 'Prévia', soCelular: true },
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
  const [slugError, setSlugError] = useState('');
  const [adjustToPage, setAdjustToPage] = useState(true);
  const [fitMode, setFitMode] = useState<'cortar' | 'completar'>('cortar');
  const [fitBg, setFitBg] = useState<string | null>(null); // null = cor do tema
  const [removeWhite, setRemoveWhite] = useState(false);
  const [measured, setMeasured] = useState<Record<string, { w: number; h: number } | null>>({});
  const [dragId, setDragId] = useState<string>('');
  const [zoom, setZoom] = useState(100); // zoom do canvas (%)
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

  useEffect(() => {
    const found = loadCatalogs().find((c) => c.id === id);
    if (!found) { setNotFound(true); return; }
    if (sessao.id !== id) {
      sessao.id = id; sessao.selectedId = ''; sessao.past = []; sessao.future = [];
      historyRef.current = { past: [], future: [] };
      setCanUndo(false); setCanRedo(false);
    }
    setCatalog(found);
    setSelectedId(
      found.pages.some((x) => x.id === sessao.selectedId)
        ? sessao.selectedId : found.pages[0]?.id ?? '');
  }, [id]);

  // Lembra a página selecionada entre as subtelas.
  useEffect(() => { if (sessao.id === id) sessao.selectedId = selectedId; }, [id, selectedId]);

  // Salvamento automático com debounce curto
  useEffect(() => {
    catalogRef.current = catalog;
    if (!catalog) return;
    if (firstLoad.current) { firstLoad.current = false; return; }
    setSaved(false);
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      upsertCatalog(catalog);
      setSaved(true);
    }, 450);
    return () => { if (saveTimer.current) window.clearTimeout(saveTimer.current); };
  }, [catalog]);

  // Ao trocar de subtela (ou sair do editor), salva na hora o que estiver
  // pendente no debounce — navegar nunca perde edição.
  useEffect(() => () => {
    if (catalogRef.current && !firstLoad.current) upsertCatalog(catalogRef.current);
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
    const now = Date.now();
    if (now - lastHistoryAt.current > 800) {
      historyRef.current.past = [...historyRef.current.past.slice(-59), atual];
    }
    lastHistoryAt.current = now;
    historyRef.current.future = [];
    sessao.past = historyRef.current.past;
    sessao.future = historyRef.current.future;
    setCanUndo(true);
    setCanRedo(false);
    setCatalog(next);
  }
  function undo() {
    const { past, future } = historyRef.current;
    if (!past.length) return;
    const prev = past[past.length - 1];
    historyRef.current = { past: past.slice(0, -1), future: [atual, ...future] };
    sessao.past = historyRef.current.past;
    sessao.future = historyRef.current.future;
    setCanUndo(historyRef.current.past.length > 0);
    setCanRedo(true);
    setCatalog(prev);
    if (!prev.pages.some((x) => x.id === selectedId)) setSelectedId(prev.pages[0]?.id ?? '');
  }
  function redo() {
    const { past, future } = historyRef.current;
    if (!future.length) return;
    const next = future[0];
    historyRef.current = { past: [...past, atual], future: future.slice(1) };
    sessao.past = historyRef.current.past;
    sessao.future = historyRef.current.future;
    setCanUndo(true);
    setCanRedo(historyRef.current.future.length > 0);
    setCatalog(next);
    if (!next.pages.some((x) => x.id === selectedId)) setSelectedId(next.pages[0]?.id ?? '');
  }

  undoRef.current = undo;
  redoRef.current = redo;
  const update = (patch: Partial<Catalog>) => applyCatalog({ ...catalog, ...patch });
  const updateTheme = (patch: Partial<Catalog['theme']>) =>
    applyCatalog({ ...catalog, theme: { ...catalog.theme, ...patch } });
  const updateEffects = (patch: Partial<Catalog['effects']>) =>
    applyCatalog({ ...catalog, effects: { ...catalog.effects, ...patch } });
  const updatePage = (patch: Partial<Page>) => {
    if (!page) return;
    applyCatalog({
      ...catalog,
      pages: catalog.pages.map((p) => (p.id === page.id ? { ...p, ...patch } : p)),
    });
  };

  function addPage(type: Page['type']) {
    if (!catalog) return;
    const p = newPage(type);
    if (type === 'produto' && catalog.theme.defaultPageLayout) {
      p.pageLayout = catalog.theme.defaultPageLayout;
    }
    const idx = catalog.pages.findIndex((x) => x.id === selectedId);
    const pages = [...catalog.pages];
    pages.splice(idx >= 0 ? idx + 1 : pages.length, 0, p);
    applyCatalog({ ...catalog, pages });
    setSelectedId(p.id);
  }

  function duplicatePage(id: string) {
    if (!catalog) return;
    const idx = catalog.pages.findIndex((x) => x.id === id);
    if (idx < 0) return;
    const copy: Page = {
      ...catalog.pages[idx],
      id: `${catalog.pages[idx].id}-copia-${Date.now().toString(36)}`,
      title: catalog.pages[idx].title ? `${catalog.pages[idx].title} (cópia)` : catalog.pages[idx].title,
    };
    const pages = [...catalog.pages];
    pages.splice(idx + 1, 0, copy);
    applyCatalog({ ...catalog, pages });
    setSelectedId(copy.id);
  }

  function removePage(id: string) {
    if (!catalog || catalog.pages.length <= 1) return;
    if (!window.confirm('Remover esta página?')) return;
    const pages = catalog.pages.filter((p) => p.id !== id);
    applyCatalog({ ...catalog, pages });
    if (selectedId === id) setSelectedId(pages[0].id);
  }

  function movePage(id: string, dir: -1 | 1) {
    if (!catalog) return;
    const idx = catalog.pages.findIndex((p) => p.id === id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= catalog.pages.length) return;
    const pages = [...catalog.pages];
    [pages[idx], pages[target]] = [pages[target], pages[idx]];
    applyCatalog({ ...catalog, pages });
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
  function dropPage(targetId: string) {
    if (!catalog || !dragId || dragId === targetId) return;
    const from = catalog.pages.findIndex((x) => x.id === dragId);
    const to = catalog.pages.findIndex((x) => x.id === targetId);
    if (from < 0 || to < 0) return;
    const pages = [...catalog.pages];
    const [moved] = pages.splice(from, 1);
    pages.splice(to, 0, moved);
    applyCatalog({ ...catalog, pages });
    setDragId('');
  }

  function changeSlug(value: string) {
    if (!catalog) return;
    const slug = slugify(value);
    const clash = loadCatalogs().some((c) => c.id !== catalog.id && c.slug === slug);
    setSlugError(clash ? 'Esse link já está em uso por outro catálogo.' : '');
    if (!clash) update({ slug });
  }

  async function onPhoto(file: File | undefined) {
    if (!file || !catalog || !page) return;
    if (adjustToPage) {
      const out = await fitImageToSize(file, {
        w: catalog.size.w, h: catalog.size.h, mode: fitMode,
        bg: fitBg ?? catalog.theme.bg, removeWhite,
        zoom: page.imageZoom ?? 1, posX: page.imagePosX ?? 50, posY: page.imagePosY ?? 50,
      });
      // Zoom/posição foram aplicados no arquivo: zera o reenquadramento
      // ao vivo para não aplicar duas vezes. Os sliders seguem valendo
      // para ajustar a foto já enviada, sem reenviar.
      updatePage({
        image: out.dataUrl, imageW: out.w, imageH: out.h,
        imageZoom: 1, imagePosX: 50, imagePosY: 50,
      });
    } else {
      const out = await processUpload(file, 1200, { removeWhite });
      updatePage({ image: out.dataUrl, imageW: out.w, imageH: out.h });
    }
  }
  async function onBgImage(file: File | undefined) {
    if (!file || !catalog) return;
    if (adjustToPage) {
      const out = await fitImageToSize(file, {
        w: catalog.size.w, h: catalog.size.h, mode: 'cortar', bg: catalog.theme.bg,
      });
      updateTheme({ bgImage: out.dataUrl, bgImageW: out.w, bgImageH: out.h, bgMode: 'imagem' });
    } else {
      const out = await processUpload(file);
      updateTheme({ bgImage: out.dataUrl, bgImageW: out.w, bgImageH: out.h, bgMode: 'imagem' });
    }
  }

  async function onPopupPhoto(file: File | undefined) {
    if (!file || !page) return;
    const out = await processUpload(file, 1000);
    updatePage({ popupImage: out.dataUrl });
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
      <AppNav ativo="editor" wide
        catalogo={{ id: catalog.id, slug: catalog.slug, status: catalog.status }}>
        <span className="saved-indicator">{saved ? '✓ Salvo' : 'Salvando…'}</span>
        <button type="button" className="btn btn-small" disabled={!canUndo} onClick={undo}
          title="Desfazer (Ctrl+Z)">↩ Desfazer</button>
        <button type="button" className="btn btn-small" disabled={!canRedo} onClick={redo}
          title="Refazer (Ctrl+Shift+Z)">↪ Refazer</button>
        <Link href={`/editar/${catalog.id}/compartilhar`} className="btn btn-small">
          Compartilhar
        </Link>
        <button type="button" className="btn btn-small btn-primary"
          onClick={() => update({ status: catalog.status === 'publicado' ? 'rascunho' : 'publicado' })}>
          {catalog.status === 'publicado' ? 'Despublicar' : 'Publicar catálogo'}
        </button>
      </AppNav>
      <main className="shell shell-wide">
      <p className="tagline">
        Editando <b>{catalog.title}</b> — tudo salva sozinho.
        Link público: <code>/c/{catalog.slug}</code>
        {catalog.status === 'rascunho' && ' (publique para o link funcionar)'}
      </p>

      <nav className="editor-tabs" aria-label="Subtelas do editor">
        {SECOES.map((sec) => (
          <Link key={sec.id} href={`/editar/${catalog.id}/${sec.id}`}
            className={`editor-tab${secao === sec.id ? ' active' : ''}${sec.soCelular ? ' tab-so-celular' : ''}`}
            aria-current={secao === sec.id ? 'page' : undefined}>
            {sec.label}
          </Link>
        ))}
      </nav>

      <div className={`editor-layout tab-${secao}${emPaginas ? '' : ' sem-paginas'}`}>
        {/* ------- trilho de miniaturas (como slides/páginas) ------- */}
        {emPaginas && (
        <section className="pages-col" aria-label="Páginas do catálogo">
          <h3 className="rail-title">Páginas ({catalog.pages.length})</h3>
          <div className="thumb-rail">
            {catalog.pages.map((p, i) => (
              <div key={p.id}
                className={`thumb-item${page?.id === p.id ? ' selected' : ''}${dragId === p.id ? ' dragging' : ''}`}
                draggable
                onDragStart={(e) => { setDragId(p.id); e.dataTransfer.effectAllowed = 'move'; }}
                onDragEnd={() => setDragId('')}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); dropPage(p.id); }}
                onClick={() => setSelectedId(p.id)} role="button" tabIndex={0}
                aria-current={page?.id === p.id ? 'true' : undefined}
                aria-label={`Página ${i + 1}: ${p.title || TYPE_LABEL[p.type]}`}
                title="Clique para editar · arraste para reordenar"
                onKeyDown={(e) => { if (e.key === 'Enter') setSelectedId(p.id); }}>
                <div className="thumb-pagina"
                  style={{ aspectRatio: `${catalog.size.w} / ${catalog.size.h}` }}>
                  <div className="thumb-inner" aria-hidden>
                    <PageView catalog={catalog} page={p} pageNumber={i + 1} />
                  </div>
                  <span className="thumb-num">{i + 1}</span>
                </div>
                <div className="thumb-meta">
                  <span className="thumb-nome">{p.title || '(sem título)'}</span>
                  <span className="thumb-tipo">{TYPE_LABEL[p.type]}</span>
                </div>
                <div className="thumb-acoes">
                  <button type="button" className="mini-btn" title="Mover para cima"
                    aria-label={`Mover página ${i + 1} para cima`}
                    onClick={(e) => { e.stopPropagation(); movePage(p.id, -1); }}>↑</button>
                  <button type="button" className="mini-btn" title="Mover para baixo"
                    aria-label={`Mover página ${i + 1} para baixo`}
                    onClick={(e) => { e.stopPropagation(); movePage(p.id, 1); }}>↓</button>
                  <button type="button" className="mini-btn" title="Duplicar página"
                    aria-label={`Duplicar página ${i + 1}`}
                    onClick={(e) => { e.stopPropagation(); duplicatePage(p.id); }}>⧉</button>
                  <button type="button" className="mini-btn" title="Excluir página"
                    aria-label={`Excluir página ${i + 1}`}
                    onClick={(e) => { e.stopPropagation(); removePage(p.id); }}>✕</button>
                </div>
              </div>
            ))}
          </div>
          <div className="add-row">
            <button type="button" className="btn btn-small" onClick={() => addPage('capa')}>+ Capa</button>
            <button type="button" className="btn btn-small" onClick={() => addPage('produto')}>+ Item</button>
            <button type="button" className="btn btn-small" onClick={() => addPage('texto')}>+ Texto</button>
            <button type="button" className="btn btn-small" onClick={() => addPage('secao')}>+ Seção</button>
          </div>
          <p className="hint" style={{ marginTop: 10 }}>
            Clique numa miniatura para editar; arraste para reordenar
            (no celular, use ↑ ↓). “Item” é produto, prato ou serviço —
            preço opcional. “Seção” é a divisória de categoria.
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
              <Book catalog={catalog} compact focusPageId={page?.id} />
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
                  </div>
                )}
              </div>
            </div>
          )}

          {emPaginas && page && page.type === 'capa' && (
            <div className="panel">
              <h3>Capa</h3>
              <div className="form-grid">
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
                  <div className="field">
                    <label>Imagem da janela (opcional)</label>
                    <input type="file" accept="image/*"
                      onChange={(e) => onPopupPhoto(e.target.files?.[0])} />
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
                    <input type="file" accept="image/*"
                      onChange={(e) => onPhoto(e.target.files?.[0])} />
                    <span className="dims-line">
                      {photoDims
                        ? <>Foto: <b>{photoDims}</b> · Página: <b>{pageDims}</b></>
                        : <>Sem foto · Página: <b>{pageDims}</b></>}
                    </span>
                    {page.image && (
                      <button type="button" className="btn btn-small" style={{ justifySelf: 'start' }}
                        onClick={() => updatePage({
                          image: undefined, imageW: undefined, imageH: undefined,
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
                      <small>Foto com fundo branco vira imagem sem fundo (PNG transparente)</small></span>
                    <input type="checkbox" checked={removeWhite}
                      onChange={(e) => setRemoveWhite(e.target.checked)} />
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
                  onBlur={(e) => changeSlug(e.target.value)} />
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
                <input type="file" accept=".csv,text/csv,text/plain"
                  onChange={(e) => onImportFile(e.target.files?.[0])} />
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
                  <input type="file" accept="image/*"
                    onChange={(e) => onBgImage(e.target.files?.[0])} />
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
                <div className="field"><label>Fonte</label>
                  <select value={catalog.theme.font}
                    onChange={(e) => updateTheme({ font: e.target.value as Catalog['theme']['font'] })}>
                    {FONT_OPTIONS.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select></div>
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
