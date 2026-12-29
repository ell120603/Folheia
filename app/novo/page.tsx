'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Catalog, COVER_LAYOUTS, CoverLayout, Effects, FONT_OPTIONS, FONT_STACKS, FlipSpeed, FlipStyle, FontKind,
  PAGE_LAYOUTS, PageLayout, SIZE_PRESETS, SOUND_STYLES, SoundStyle, THEME_PRESETS,
} from '@/lib/types';
import { playPageSound } from '@/lib/sound';
import { uid, uniqueSlug } from '@/lib/store';
import { createCatalog, listCatalogs } from '@/lib/client';
import { SEGMENTS, templateTheme } from '@/lib/templates';
import AppNav from '@/components/AppNav';

export default function NovoCatalogo() {
  const router = useRouter();
  const [segmentId, setSegmentId] = useState('generico');
  const segment = SEGMENTS.find((s) => s.id === segmentId) ?? SEGMENTS[0];
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [whatsappEnabled, setWhatsappEnabled] = useState(false);
  const [sizeIdx, setSizeIdx] = useState(0);
  const [custom, setCustom] = useState(false);
  const [customW, setCustomW] = useState(800);
  const [customH, setCustomH] = useState(1000);
  const [themeName, setThemeName] = useState<string | null>(null); // null = tema do modelo
  const [coverLayout, setCoverLayout] = useState<CoverLayout>('classica');
  const [offerText, setOfferText] = useState('');
  const [soundStyle, setSoundStyle] = useState<SoundStyle>('papel');
  const [volume, setVolume] = useState(70);
  const [shine, setShine] = useState(true);
  const [sparkles, setSparkles] = useState(false);
  const [vignette, setVignette] = useState(false);
  const [paperTexture, setPaperTexture] = useState(false);
  const [flipSpeed, setFlipSpeed] = useState<FlipSpeed>('normal');
  const [flipStyle, setFlipStyle] = useState<FlipStyle>('3d');
  const [itemLayout, setItemLayout] = useState<PageLayout>('padrao');
  const [font, setFont] = useState<FontKind | null>(null); // null = fonte do tema

  const effectiveThemeName = themeName ?? segment.themeName;

  function chooseSegment(id: string) {
    setSegmentId(id);
    setThemeName(null);
  }

  const [creating, setCreating] = useState(false);

  async function create() {
    if (creating) return;
    setCreating(true);
    const finalTitle = title.trim() || segment.exampleTitle;
    const size = custom
      ? { label: `${customW} × ${customH} · personalizado`, w: Math.max(200, customW || 800), h: Math.max(200, customH || 1000) }
      : SIZE_PRESETS[sizeIdx];
    const themePreset = THEME_PRESETS.find((p) => p.name === effectiveThemeName);
    const now = new Date().toISOString();
    const catalog: Catalog = {
      id: uid(),
      slug: uniqueSlug(finalTitle, await listCatalogs().catch(() => [])),
      title: finalTitle,
      subtitle: subtitle.trim() || segment.exampleSubtitle,
      status: 'rascunho',
      size,
      theme: {
        ...(themePreset ? { ...themePreset.theme } : templateTheme(segment)),
        ...(font ? { font } : {}),
        defaultPageLayout: itemLayout,
      },
      effects: {
        sound: soundStyle !== 'nenhum', shine, shadow: true, zoom: true,
        soundStyle, volume, sparkles, vignette, paperTexture, flipSpeed, flipStyle,
      } satisfies Effects,
      whatsapp: whatsapp.trim(),
      whatsappEnabled,
      pages: segment.pages().map((p, i) => {
        if (i === 0 && p.type === 'capa') {
          return {
            ...p, coverLayout,
            offerText: coverLayout === 'oferta' ? (offerText.trim() || 'OFERTA ESPECIAL') : p.offerText,
          };
        }
        // Layout escolhido vale para itens sem layout próprio do modelo
        // (ex.: o item informativo do modelo institucional fica informativo).
        return p.type === 'produto' && !p.pageLayout ? { ...p, pageLayout: itemLayout } : p;
      }),
      createdAt: now,
      updatedAt: now,
    };
    try {
      const created = await createCatalog(catalog);
      router.push(`/editar/${created.id}/paginas`);
    } catch (err) {
      setCreating(false);
      window.alert(err instanceof Error ? err.message : 'Não consegui criar o catálogo.');
    }
  }

  return (
    <>
      <AppNav ativo="novo" />
      <main className="shell">
      <h1 className="section-title" style={{ marginTop: 6 }}>Novo catálogo</h1>
      <p className="tagline">
        Escolha um modelo do seu segmento para começar — tema e páginas de exemplo
        já vêm prontos, e você troca tudo depois no editor.
      </p>

      <div className="form-grid">
        <section className="panel form-grid" aria-label="Modelo">
          <h3>1 · Modelo</h3>
        <div className="field">
          <label>Qual é o seu negócio?</label>
          <div className="choice-grid">
            {SEGMENTS.map((s) => (
              <button key={s.id} type="button"
                className={`choice${segmentId === s.id ? ' selected' : ''}`}
                onClick={() => chooseSegment(s.id)}>
                <b>{s.name}</b>
                <span>{s.hint}</span>
              </button>
            ))}
          </div>
        </div>

        </section>

        <section className="panel form-grid" aria-label="Dados do catálogo">
          <h3>2 · Dados</h3>
        <div className="row-2">
          <div className="field">
            <label htmlFor="titulo">Título do catálogo</label>
            <input id="titulo" type="text" value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder={segment.exampleTitle} />
          </div>
          <div className="field">
            <label htmlFor="subtitulo">Subtítulo</label>
            <input id="subtitulo" type="text" value={subtitle} onChange={(e) => setSubtitle(e.target.value)}
              placeholder={segment.exampleSubtitle} />
          </div>
        </div>

        <label className="switch-row">
          <span>Usar WhatsApp neste catálogo
            <small>Botões de pedido dentro do catálogo, abrindo conversa com a loja</small>
          </span>
          <input type="checkbox" checked={whatsappEnabled}
            onChange={(e) => setWhatsappEnabled(e.target.checked)} />
        </label>
        {whatsappEnabled ? (
          <div className="field">
            <label htmlFor="whatsapp">WhatsApp da loja (com DDD)</label>
            <input id="whatsapp" type="tel" value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="5511999999999" />
            <span className="hint">
              Formato: 55 + DDD + número. É para onde os botões de pedido e o
              botão dentro do pop-up abrem a conversa. Sem número os botões
              não aparecem — e dá para preencher depois no editor.
            </span>
          </div>
        ) : (
          <p className="hint">
            Sem WhatsApp: o catálogo nasce só informativo, sem botões de
            pedido. Dá para ligar depois, na subtela Catálogo do editor.
          </p>
        )}
        </section>

        <section className="panel form-grid" aria-label="Aparência">
          <h3>3 · Tamanho e aparência</h3>

        <div className="field">
          <label>Tamanho da página</label>
          <div className="choice-grid">
            {SIZE_PRESETS.map((s, i) => (
              <button key={s.label} type="button"
                className={`choice${!custom && sizeIdx === i ? ' selected' : ''}`}
                onClick={() => { setCustom(false); setSizeIdx(i); }}>
                <b>{s.w} × {s.h}</b>
                <span>{s.label.split('·')[1]?.trim()}</span>
              </button>
            ))}
            <button type="button" className={`choice${custom ? ' selected' : ''}`}
              onClick={() => setCustom(true)}>
              <b>Personalizado</b>
              <span>Largura × altura livres</span>
            </button>
          </div>
          {custom && (
            <div className="row-2" style={{ marginTop: 10 }}>
              <div className="field">
                <label htmlFor="largura">Largura (px)</label>
                <input id="largura" type="number" min={200} max={4000} value={customW}
                  onChange={(e) => setCustomW(Number(e.target.value))} />
              </div>
              <div className="field">
                <label htmlFor="altura">Altura (px)</label>
                <input id="altura" type="number" min={200} max={4000} value={customH}
                  onChange={(e) => setCustomH(Number(e.target.value))} />
              </div>
            </div>
          )}
          <span className="hint">800 × 1000 (4:5) é o formato clássico de catálogo vertical e fica ótimo no celular.</span>
        </div>

        <div className="field">
          <label>Tema de cores inicial</label>
          <div className="choice-grid">
            {THEME_PRESETS.map((p) => (
              <button key={p.name} type="button"
                className={`choice${effectiveThemeName === p.name ? ' selected' : ''}`}
                onClick={() => setThemeName(p.name)}>
                <span className="theme-swatch"
                  style={{ background: `linear-gradient(135deg, ${p.theme.gradientFrom}, ${p.theme.gradientTo})` }} />
                <b>{p.name}</b>
                {segment.themeName === p.name && <span>Sugerido para {segment.name}</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label htmlFor="fonte">Fonte dos textos</label>
          <div className="font-row">
            <select id="fonte" value={font ?? ''}
              style={{ fontFamily: font ? FONT_STACKS[font] : undefined }}
              onChange={(e) => setFont((e.target.value || null) as FontKind | null)}>
              <option value="">Padrão do tema escolhido</option>
              {FONT_OPTIONS.map((f) => (
                <option key={f.id} value={f.id} style={{ fontFamily: FONT_STACKS[f.id] }}>
                  {f.name}
                </option>
              ))}
            </select>
            <span className="font-amostra"
              style={{ fontFamily: font ? FONT_STACKS[font] : undefined }} aria-hidden>Aa</span>
          </div>
          <span className="hint">Depois, no editor, cada página pode ter fonte e tamanho próprios por texto.</span>
        </div>

        <div className="field">
          <label>Layout da capa</label>
          <div className="choice-grid">
            {COVER_LAYOUTS.map((l) => (
              <button key={l.id} type="button"
                className={`choice${coverLayout === l.id ? ' selected' : ''}`}
                onClick={() => setCoverLayout(l.id)}>
                <b>{l.name}</b>
                <span>{l.hint}</span>
              </button>
            ))}
          </div>
          {coverLayout === 'oferta' && (
            <div className="field" style={{ marginTop: 10 }}>
              <label htmlFor="oferta">Texto de oferta da capa</label>
              <input id="oferta" type="text" value={offerText}
                onChange={(e) => setOfferText(e.target.value)}
                placeholder="Ex.: BLACK FRIDAY, OFERTA ESPECIAL, NOVA COLEÇÃO" />
            </div>
          )}
          <span className="hint">
            Dá para trocar o layout, a cor e o tamanho do título depois, no editor.
            E atenção às fotos: no modelo pronto, com o fundo do tema atrás do produto,
            só vale <b>imagem sem fundo</b> (PNG transparente ou fundo branco removido no
            editor) — foto que já vem com fundo próprio é para o modo “foto na página toda”.
          </span>
        </div>

        <details className="personalizar">
          <summary>Personalizar sons, efeitos e páginas</summary>
          <div className="form-grid">
            <div className="field">
              <label>Som ao virar a página — toque em Ouvir para testar</label>
              <div className="sound-grid">
                {SOUND_STYLES.map((st) => (
                  <div className="sound-row" key={st.id}>
                    <button type="button"
                      className={`choice${soundStyle === st.id ? ' selected' : ''}`}
                      onClick={() => setSoundStyle(st.id)}>
                      <b>{st.name}</b><span>{st.hint}</span>
                    </button>
                    {st.id !== 'nenhum' && (
                      <button type="button" className="btn btn-small"
                        onClick={() => playPageSound(st.id, volume)}>
                        ▶ Ouvir
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="slider-row">
              <label>Volume do som <b>{volume}%</b></label>
              <input type="range" min={0} max={100} step={1} value={volume}
                onChange={(e) => setVolume(Number(e.target.value))} />
            </div>
            {([
              [shine, setShine, 'Brilho na capa', 'Faixa de luz varrendo a capa'],
              [sparkles, setSparkles, 'Partículas douradas', 'Pontinhos de luz subindo na capa'],
              [vignette, setVignette, 'Vinheta', 'Cantos das páginas levemente escurecidos'],
              [paperTexture, setPaperTexture, 'Textura de papel', 'Grão sutil de papel nas páginas'],
            ] as const).map(([value, setter, name, hint]) => (
              <label className="switch-row" key={name}>
                <span>{name}<small>{hint}</small></span>
                <input type="checkbox" checked={value}
                  onChange={(e) => setter(e.target.checked)} />
              </label>
            ))}
            <div className="row-2">
              <div className="field">
                <label>Velocidade da virada</label>
                <div className="choice-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  {([['lenta', 'Lenta'], ['normal', 'Normal'], ['rapida', 'Rápida']] as [FlipSpeed, string][]).map(([v, name]) => (
                    <button key={v} type="button"
                      className={`choice${flipSpeed === v ? ' selected' : ''}`}
                      onClick={() => setFlipSpeed(v)}><b>{name}</b></button>
                  ))}
                </div>
              </div>
              <div className="field">
                <label>Estilo da virada</label>
                <div className="choice-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  {([['3d', 'Livro 3D'], ['deslizar', 'Deslizar'], ['fade', 'Fade']] as [FlipStyle, string][]).map(([v, name]) => (
                    <button key={v} type="button"
                      className={`choice${flipStyle === v ? ' selected' : ''}`}
                      onClick={() => setFlipStyle(v)}><b>{name}</b></button>
                  ))}
                </div>
                <span className="hint">Deslizar e fade mostram uma página por vez.</span>
              </div>
            </div>
            <div className="field">
              <label>Layout padrão das páginas de item</label>
              <div className="choice-grid">
                {PAGE_LAYOUTS.map((l) => (
                  <button key={l.id} type="button"
                    className={`choice${itemLayout === l.id ? ' selected' : ''}`}
                    onClick={() => setItemLayout(l.id)}>
                    <b>{l.name}</b><span>{l.hint}</span>
                  </button>
                ))}
              </div>
            </div>
            <span className="hint">Tudo isso continua editável depois, no editor.</span>
          </div>
        </details>

        </section>

        <div>
          <button type="button" className="btn btn-primary" disabled={creating}
            onClick={() => void create()} style={{ padding: '13px 26px', fontSize: 15 }}>
            {creating ? 'Criando…' : 'Criar e abrir o editor →'}
          </button>
          <p className="hint" style={{ marginTop: 10 }}>
            O catálogo nasce como rascunho, com capa, páginas de exemplo do segmento e contracapa de contato.
          </p>
        </div>
      </div>
      </main>
    </>
  );
}
