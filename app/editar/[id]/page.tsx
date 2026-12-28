'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import Book from '@/components/Book';
import { Catalog, COVER_LAYOUTS, CoverLayout, Page, SIZE_PRESETS, THEME_PRESETS, TitleSize } from '@/lib/types';
import { loadCatalogs, newPage, slugify, upsertCatalog } from '@/lib/store';
import { fitImageToSize, measureImage, processUpload } from '@/lib/image';

const TYPE_LABEL: Record<Page['type'], string> = {
  capa: 'Capa', produto: 'Item', texto: 'Texto',
};

export default function Editor() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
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
  const saveTimer = useRef<number | null>(null);
  const firstLoad = useRef(true);

  useEffect(() => {
    const found = loadCatalogs().find((c) => c.id === params.id);
    if (!found) { setNotFound(true); return; }
    setCatalog(found);
    setSelectedId(found.pages[0]?.id ?? '');
  }, [params.id]);

  // Salvamento automático com debounce curto
  useEffect(() => {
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

  if (notFound) {
    return (
      <main className="shell">
        <div className="empty">
          <h2>Catálogo não encontrado</h2>
          <p>Ele pode ter sido excluído.</p>
          <Link href="/" className="btn btn-primary">Voltar ao painel</Link>
        </div>
      </main>
    );
  }
  if (!catalog) return <main className="shell"><p className="hint">Carregando editor…</p></main>;

  const page = catalog.pages.find((p) => p.id === selectedId) ?? catalog.pages[0];

  const update = (patch: Partial<Catalog>) => setCatalog({ ...catalog, ...patch });
  const updateTheme = (patch: Partial<Catalog['theme']>) =>
    setCatalog({ ...catalog, theme: { ...catalog.theme, ...patch } });
  const updateEffects = (patch: Partial<Catalog['effects']>) =>
    setCatalog({ ...catalog, effects: { ...catalog.effects, ...patch } });
  const updatePage = (patch: Partial<Page>) => {
    if (!page) return;
    setCatalog({
      ...catalog,
      pages: catalog.pages.map((p) => (p.id === page.id ? { ...p, ...patch } : p)),
    });
  };

  function addPage(type: Page['type']) {
    if (!catalog) return;
    const p = newPage(type);
    const idx = catalog.pages.findIndex((x) => x.id === selectedId);
    const pages = [...catalog.pages];
    pages.splice(idx >= 0 ? idx + 1 : pages.length, 0, p);
    setCatalog({ ...catalog, pages });
    setSelectedId(p.id);
  }

  function removePage(id: string) {
    if (!catalog || catalog.pages.length <= 1) return;
    if (!window.confirm('Remover esta página?')) return;
    const pages = catalog.pages.filter((p) => p.id !== id);
    setCatalog({ ...catalog, pages });
    if (selectedId === id) setSelectedId(pages[0].id);
  }

  function movePage(id: string, dir: -1 | 1) {
    if (!catalog) return;
    const idx = catalog.pages.findIndex((p) => p.id === id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= catalog.pages.length) return;
    const pages = [...catalog.pages];
    [pages[idx], pages[target]] = [pages[target], pages[idx]];
    setCatalog({ ...catalog, pages });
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

  const sizeValue = SIZE_PRESETS.findIndex((s) => s.w === catalog.size.w && s.h === catalog.size.h);

  return (
    <main className="shell" style={{ maxWidth: 1400 }}>
      <header className="topbar">
        <Link href="/" className="logo">Folhe<b>ia</b></Link>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="saved-indicator">{saved ? '✓ Salvo' : 'Salvando…'}</span>
          <Link href="/" className="btn">← Painel</Link>
          {catalog.status === 'publicado' && (
            <Link href={`/c/${catalog.slug}`} className="btn">Ver publicado</Link>
          )}
          <button type="button" className="btn btn-primary"
            onClick={() => update({ status: catalog.status === 'publicado' ? 'rascunho' : 'publicado' })}>
            {catalog.status === 'publicado' ? 'Despublicar' : 'Publicar catálogo'}
          </button>
        </div>
      </header>
      <p className="tagline">
        Editando <b style={{ color: 'var(--gold2)' }}>{catalog.title}</b> — tudo salva sozinho.
        Link público: <code>/c/{catalog.slug}</code>
        {catalog.status === 'rascunho' && ' (publique para o link funcionar)'}
      </p>

      <div className="editor-layout">
        {/* ------- lista de páginas ------- */}
        <section className="pages-col panel">
          <h3>Páginas ({catalog.pages.length})</h3>
          {catalog.pages.map((p, i) => (
            <div key={p.id} className={`page-item${page?.id === p.id ? ' selected' : ''}`}
              onClick={() => setSelectedId(p.id)} role="button" tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter') setSelectedId(p.id); }}>
              <span className="tipo">{i + 1}. {TYPE_LABEL[p.type]}</span>
              <span className="nome">{p.title || '(sem título)'}</span>
              <button type="button" className="mini-btn" title="Subir"
                onClick={(e) => { e.stopPropagation(); movePage(p.id, -1); }}>↑</button>
              <button type="button" className="mini-btn" title="Descer"
                onClick={(e) => { e.stopPropagation(); movePage(p.id, 1); }}>↓</button>
              <button type="button" className="mini-btn" title="Remover"
                onClick={(e) => { e.stopPropagation(); removePage(p.id); }}>✕</button>
            </div>
          ))}
          <div className="add-row">
            <button type="button" className="btn btn-small" onClick={() => addPage('capa')}>+ Capa</button>
            <button type="button" className="btn btn-small" onClick={() => addPage('produto')}>+ Item</button>
            <button type="button" className="btn btn-small" onClick={() => addPage('texto')}>+ Texto</button>
          </div>
          <p className="hint" style={{ marginTop: 12 }}>
            “Item” serve para produto, prato ou serviço — preço é opcional.
          </p>
        </section>

        {/* ------- formulários ------- */}
        <section className="edit-col">
          {page && (
            <div className="panel">
              <h3>{TYPE_LABEL[page.type]} selecionada</h3>
              <div className="form-grid">
                <div className="field">
                  <label>Título</label>
                  <input type="text" value={page.title}
                    onChange={(e) => updatePage({ title: e.target.value })} />
                </div>
                <div className="field">
                  <label>Descrição</label>
                  <textarea value={page.description}
                    onChange={(e) => updatePage({ description: e.target.value })} />
                </div>
                {page.type === 'capa' && (
                  <>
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
                  </>
                )}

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
                  </>
                )}
                {(page.type === 'texto' || page.type === 'produto') && (
                  <div className="field">
                    <label>Texto do botão de WhatsApp (opcional)</label>
                    <input type="text" value={page.ctaLabel ?? ''}
                      placeholder="Ex.: Pedir pelo WhatsApp / Pedir orçamento"
                      onChange={(e) => updatePage({ ctaLabel: e.target.value })} />
                  </div>
                )}
              </div>
            </div>
          )}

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
              <div className="row-2">
                <div className="field">
                  <label>Link público (slug)</label>
                  <input type="text" defaultValue={catalog.slug} key={catalog.id}
                    onBlur={(e) => changeSlug(e.target.value)} />
                  {slugError
                    ? <span className="hint" style={{ color: 'var(--danger)' }}>{slugError}</span>
                    : <span className="hint">folheia…/c/{catalog.slug}</span>}
                </div>
                <div className="field">
                  <label>WhatsApp (com DDD)</label>
                  <input type="text" value={catalog.whatsapp} placeholder="5511999999999"
                    onChange={(e) => update({ whatsapp: e.target.value })} />
                  <span className="hint">Usado nos botões de pedido/orçamento.</span>
                </div>
              </div>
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
                    <option value="serif">Serifada clássica</option>
                    <option value="sans">Moderna sem serifa</option>
                    <option value="display">Display elegante</option>
                  </select></div>
              </div>
            </div>
          </div>

          <div className="panel">
            <h3>Efeitos</h3>
            {([
              ['sound', 'Som ao virar a página', 'Som de papel gerado no navegador'],
              ['shine', 'Brilho na capa', 'Faixa de luz varrendo a capa e a contracapa'],
              ['shadow', 'Sombra na dobra', 'Sombra perto da lombada e durante a virada'],
              ['zoom', 'Zoom na foto', 'A foto aproxima devagar ao passar o mouse'],
            ] as const).map(([key, name, hint]) => (
              <label className="switch-row" key={key}>
                <span>{name}<small>{hint}</small></span>
                <input type="checkbox" checked={catalog.effects[key]}
                  onChange={(e) => updateEffects({ [key]: e.target.checked })} />
              </label>
            ))}
          </div>

          <button type="button" className="btn" style={{ marginTop: 14 }} onClick={() => router.push('/')}>
            ← Voltar ao painel
          </button>
        </section>

        {/* ------- prévia ------- */}
        <section className="preview-col panel">
          <h3>Prévia ao vivo</h3>
          <Book catalog={catalog} compact />
          <p className="hint" style={{ marginTop: 10, textAlign: 'center' }}>
            Clique nas páginas para folhear. É assim que o cliente vê.
          </p>
        </section>
      </div>
    </main>
  );
}
