import { NextRequest, NextResponse } from 'next/server';
import { databaseConfigured, listEvents, recordEvent } from '@/lib/server/db';
import { ViewEvent } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const TYPES: ViewEvent['type'][] = ['view', 'whatsapp', 'popup'];

/** Leitura de estatísticas (sem login nesta versão). */
export async function GET(req: NextRequest) {
  if (!databaseConfigured()) {
    return NextResponse.json({
      error: 'Banco não configurado neste servidor (DATABASE_URL ausente).',
      code: 'database-not-configured',
    }, { status: 503 });
  }
  const catalogId = req.nextUrl.searchParams.get('catalogId') ?? undefined;
  try {
    return NextResponse.json({ events: await listEvents(catalogId) });
  } catch {
    return NextResponse.json({
      error: 'Não consegui falar com o banco de dados.',
    }, { status: 502 });
  }
}

/** Registro de visualização/clique do link público: aberto, validado. */
export async function POST(req: NextRequest) {
  if (!databaseConfigured()) {
    return NextResponse.json({ ok: false, code: 'database-not-configured' }, { status: 503 });
  }
  let body: { catalogId?: unknown; type?: unknown; pageId?: unknown; pageTitle?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Corpo da requisição inválido.' }, { status: 400 });
  }
  if (typeof body.catalogId !== 'string' || !body.catalogId || body.catalogId.length > 80
    || !TYPES.includes(body.type as ViewEvent['type'])) {
    return NextResponse.json({ error: 'Evento inválido.' }, { status: 400 });
  }
  try {
    const ok = await recordEvent({
      catalogId: body.catalogId,
      type: body.type as ViewEvent['type'],
      pageId: typeof body.pageId === 'string' ? body.pageId.slice(0, 120) : undefined,
      pageTitle: typeof body.pageTitle === 'string' ? body.pageTitle.slice(0, 200) : undefined,
    });
    // Catálogo inexistente/rascunho: 404 discreto, sem detalhe.
    return ok
      ? NextResponse.json({ ok: true }, { status: 201 })
      : NextResponse.json({ error: 'Catálogo não encontrado.' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'Não consegui registrar o evento.' }, { status: 502 });
  }
}
