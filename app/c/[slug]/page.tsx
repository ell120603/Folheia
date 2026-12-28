'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Book from '@/components/Book';
import { Catalog } from '@/lib/types';
import { loadCatalogs, recordEvent } from '@/lib/store';

export default function CatalogoPublico() {
  const params = useParams<{ slug: string }>();
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'missing'>('loading');

  useEffect(() => {
    const found = loadCatalogs().find(
      (c) => c.slug === params.slug && c.status === 'publicado',
    );
    if (!found) { setState('missing'); return; }
    setCatalog(found);
    setState('ok');
    document.title = `${found.title} · Folheia`;
    // 1 visualização por sessão do navegador
    const key = `folheia:viewed:${found.id}`;
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, '1');
      recordEvent(found.id, 'view');
    }
  }, [params.slug]);

  if (state === 'loading') {
    return <main className="public-wrap"><p className="hint">Abrindo catálogo…</p></main>;
  }

  if (state === 'missing' || !catalog) {
    return (
      <main className="public-wrap">
        <div className="empty" style={{ maxWidth: 520 }}>
          <h2>Catálogo não encontrado</h2>
          <p>Este link não existe ou o catálogo ainda não foi publicado.<br />
            Confira o endereço com quem te enviou.</p>
          <Link href="/" className="btn btn-primary">Conhecer o Folheia</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="public-wrap">
      <header className="public-title">
        <h1>{catalog.title}</h1>
        {catalog.subtitle && <p>{catalog.subtitle}</p>}
      </header>
      <Book catalog={catalog}
        onWhatsapp={(page) => recordEvent(catalog.id, 'whatsapp', page)}
        onPopup={(page) => recordEvent(catalog.id, 'popup', page)} />
      <p className="public-foot">
        Toque ou clique para folhear · feito com <Link href="/">Folheia</Link>
      </p>
    </main>
  );
}
