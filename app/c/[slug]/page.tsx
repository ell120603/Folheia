import type { Metadata } from 'next';
import { headers } from 'next/headers';
import CatalogoPublico from './CatalogoPublico';
import { databaseConfigured, getPublicCatalog } from '@/lib/server/db';
import type { Catalog } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Imagem que representa o catálogo na prévia do link (WhatsApp etc.). */
function imagemDaPrevia(catalog: Catalog): string | undefined {
  const capa = catalog.pages.find((p) => p.type === 'capa' && p.image);
  const primeira = catalog.pages.find((p) => p.image);
  return capa?.image ?? primeira?.image ?? catalog.theme.bgImage;
}

async function baseUrl(): Promise<URL> {
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host');
  if (host) {
    const proto = h.get('x-forwarded-proto') ?? 'https';
    return new URL(`${proto}://${host}`);
  }
  if (process.env.VERCEL_URL) return new URL(`https://${process.env.VERCEL_URL}`);
  return new URL('http://localhost:3000');
}

/**
 * Prévia do link público: quem recebe o catálogo no WhatsApp/Instagram vê
 * título, descrição e capa do catálogo — não o texto genérico do Folheia.
 * Sem banco (modo local) ou catálogo inexistente, cai no genérico.
 */
export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params;
  const generico: Metadata = {
    title: 'Catálogo · Folheia',
    description: 'Abra para folhear o catálogo.',
    openGraph: {
      title: 'Catálogo · Folheia',
      description: 'Abra para folhear o catálogo.',
      type: 'website',
      siteName: 'Folheia',
    },
  };
  if (!databaseConfigured()) return generico;
  try {
    const catalog = await getPublicCatalog(slug);
    if (!catalog) return generico;
    const title = catalog.title;
    const description = catalog.subtitle?.trim()
      || catalog.pages.find((p) => p.type === 'capa')?.description?.trim()
      || 'Abra para folhear o catálogo.';
    const temImagem = Boolean(imagemDaPrevia(catalog));
    // A capa pode ser data URL guardada no banco; a rota /capa serve os
    // bytes como imagem de verdade, que é o que os apps de mensagem leem.
    const images = temImagem ? [`/api/public/${encodeURIComponent(slug)}/capa`] : undefined;
    return {
      metadataBase: await baseUrl(),
      title: `${title} · Folheia`,
      description,
      openGraph: {
        title,
        description,
        type: 'website',
        siteName: 'Folheia',
        images,
      },
      twitter: {
        card: temImagem ? 'summary_large_image' : 'summary',
        title,
        description,
        images,
      },
    };
  } catch {
    return generico;
  }
}

export default function PaginaCatalogoPublico() {
  return <CatalogoPublico />;
}
