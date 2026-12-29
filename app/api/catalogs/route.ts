import { NextRequest, NextResponse } from 'next/server';
import { createCatalog, databaseConfigured, listCatalogs } from '@/lib/server/db';
import { validateCatalog } from '@/lib/server/validate';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function semBanco() {
  return NextResponse.json({
    error: 'Banco não configurado neste servidor (DATABASE_URL ausente).',
    code: 'database-not-configured',
  }, { status: 503 });
}

export async function GET() {
  if (!databaseConfigured()) return semBanco();
  try {
    return NextResponse.json({ catalogs: await listCatalogs() });
  } catch {
    return NextResponse.json({
      error: 'Não consegui falar com o banco de dados. Confira a DATABASE_URL no deploy.',
    }, { status: 502 });
  }
}

export async function POST(req: NextRequest) {
  if (!databaseConfigured()) return semBanco();
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Corpo da requisição inválido.' }, { status: 400 });
  }
  const { catalog, error } = validateCatalog(body);
  if (!catalog) return NextResponse.json({ error }, { status: 400 });
  try {
    const created = await createCatalog(catalog);
    return NextResponse.json({ catalog: created }, { status: 201 });
  } catch {
    return NextResponse.json({
      error: 'Não consegui salvar no banco de dados. Tente de novo em instantes.',
    }, { status: 502 });
  }
}
