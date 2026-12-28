'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Catalog, COVER_LAYOUTS, CoverLayout, SIZE_PRESETS, THEME_PRESETS } from '@/lib/types';
import { loadCatalogs, uid, uniqueSlug, upsertCatalog } from '@/lib/store';
import { SEGMENTS, templateTheme } from '@/lib/templates';

export default function NovoCatalogo() {
  const router = useRouter();
  const [segmentId, setSegmentId] = useState('generico');
  const segment = SEGMENTS.find((s) => s.id === segmentId) ?? SEGMENTS[0];
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [sizeIdx, setSizeIdx] = useState(0);
  const [custom, setCustom] = useState(false);
  const [customW, setCustomW] = useState(800);
  const [customH, setCustomH] = useState(1000);
  const [themeName, setThemeName] = useState<string | null>(null); // null = tema do modelo
  const [coverLayout, setCoverLayout] = useState<CoverLayout>('classica');
  const [offerText, setOfferText] = useState('');

  const effectiveThemeName = themeName ?? segment.themeName;

  function chooseSegment(id: string) {
    setSegmentId(id);
    setThemeName(null);
  }

  function create() {
    const finalTitle = title.trim() || segment.exampleTitle;
    const size = custom
      ? { label: `${customW} × ${customH} · personalizado`, w: Math.max(200, customW || 800), h: Math.max(200, customH || 1000) }
      : SIZE_PRESETS[sizeIdx];
    const themePreset = THEME_PRESETS.find((p) => p.name === effectiveThemeName);
    const now = new Date().toISOString();
    const catalog: Catalog = {
      id: uid(),
      slug: uniqueSlug(finalTitle, loadCatalogs()),
      title: finalTitle,
      subtitle: subtitle.trim() || segment.exampleSubtitle,
      status: 'rascunho',
      size,
      theme: themePreset ? { ...themePreset.theme } : templateTheme(segment),
      effects: { sound: true, shine: true, shadow: true, zoom: true },
      whatsapp: '',
      pages: segment.pages().map((p, i) => (i === 0 && p.type === 'capa'
        ? {
          ...p, coverLayout,
          offerText: coverLayout === 'oferta' ? (offerText.trim() || 'OFERTA ESPECIAL') : p.offerText,
        }
        : p)),
      createdAt: now,
      updatedAt: now,
    };
    upsertCatalog(catalog);
    router.push(`/editar/${catalog.id}`);
  }

  return (
    <main className="shell">
      <header className="topbar">
        <Link href="/" className="logo">Folhe<b>ia</b></Link>
        <Link href="/" className="btn">← Voltar</Link>
      </header>
      <h1 className="section-title" style={{ marginTop: 10 }}>Novo catálogo</h1>
      <p className="tagline">
        Escolha um modelo do seu segmento para começar — tema e páginas de exemplo
        já vêm prontos, e você troca tudo depois no editor.
      </p>

      <div className="form-grid">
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

        <div>
          <button type="button" className="btn btn-primary" onClick={create} style={{ padding: '13px 26px', fontSize: 15 }}>
            Criar e abrir o editor →
          </button>
          <p className="hint" style={{ marginTop: 10 }}>
            O catálogo nasce como rascunho, com capa, páginas de exemplo do segmento e contracapa de contato.
          </p>
        </div>
      </div>
    </main>
  );
}
