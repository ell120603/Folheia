import { NextRequest, NextResponse } from 'next/server';
import { databaseConfigured, getPublicCatalog } from '@/lib/server/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Link público: aberto para qualquer pessoa, só catálogo publicado. */
export async function GET(
  _req: NextRequest, { params }: { params: Promise<{ slug: string }> },
) {
  if (!databaseConfigured()) {
    return NextResponse.json({
      error: 'Banco não configurado neste servidor (DATABASE_URL ausente).',
      code: 'database-not-configured',
    }, { status: 503 });
  }
  const { slug } = await params;
  try {
    const catalog = await getPublicCatalog(slug);
    if (!catalog) {
      return NextResponse.json({ error: 'Catálogo não encontrado.' }, { status: 404 });
    }
    return NextResponse.json({ catalog });
  } catch {
    return NextResponse.json({
      error: 'Não consegui falar com o banco de dados.',
    }, { status: 502 });
  }
}
