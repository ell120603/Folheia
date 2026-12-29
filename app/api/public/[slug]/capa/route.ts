import { NextRequest, NextResponse } from 'next/server';
import { databaseConfigured, getPublicCatalog } from '@/lib/server/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Capa do catálogo como imagem de verdade, para a prévia do link no
 * WhatsApp/Instagram. A imagem guardada pode ser data URL (upload) ou
 * endereço http(s) (demo); data URL vira bytes, endereço redireciona.
 */
export async function GET(
  _req: NextRequest, { params }: { params: Promise<{ slug: string }> },
) {
  if (!databaseConfigured()) {
    return new NextResponse(null, { status: 503 });
  }
  const { slug } = await params;
  try {
    const catalog = await getPublicCatalog(slug);
    if (!catalog) return new NextResponse(null, { status: 404 });
    const capa = catalog.pages.find((p) => p.type === 'capa' && p.image);
    const primeira = catalog.pages.find((p) => p.image);
    const imagem = capa?.image ?? primeira?.image ?? catalog.theme.bgImage;
    if (!imagem) return new NextResponse(null, { status: 404 });

    if (/^https?:\/\//i.test(imagem)) {
      return NextResponse.redirect(imagem, 302);
    }
    const match = imagem.match(/^data:([^;,]+)?(;base64)?,(.*)$/s);
    if (!match) return new NextResponse(null, { status: 404 });
    const mime = match[1] || 'image/jpeg';
    const bytes = match[2]
      ? Buffer.from(match[3], 'base64')
      : Buffer.from(decodeURIComponent(match[3]), 'utf8');
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        'Content-Type': mime,
        // Prévia pode ficar em cache um dia; capa trocada aparece no dia seguinte.
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch {
    return new NextResponse(null, { status: 502 });
  }
}
