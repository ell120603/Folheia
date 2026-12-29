import { NextRequest, NextResponse } from 'next/server';
import {
  SlugTakenError, databaseConfigured, deleteCatalog, getCatalog, updateCatalog,
} from '@/lib/server/db';
import { validateCatalog } from '@/lib/server/validate';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function semBanco() {
  return NextResponse.json({
    error: 'Banco não configurado neste servidor (DATABASE_URL ausente).',
    code: 'database-not-configured',
  }, { status: 503 });
}

function erroBanco() {
  return NextResponse.json({
    error: 'Não consegui falar com o banco de dados. Confira a DATABASE_URL no deploy.',
  }, { status: 502 });
}

export async function GET(
  _req: NextRequest, { params }: { params: Promise<{ id: string }> },
) {
  if (!databaseConfigured()) return semBanco();
  const { id } = await params;
  try {
    const catalog = await getCatalog(id);
    if (!catalog) {
      return NextResponse.json({ error: 'Catálogo não encontrado.' }, { status: 404 });
    }
    return NextResponse.json({ catalog });
  } catch {
    return erroBanco();
  }
}

export async function PUT(
  req: NextRequest, { params }: { params: Promise<{ id: string }> },
) {
  if (!databaseConfigured()) return semBanco();
  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Corpo da requisição inválido.' }, { status: 400 });
  }
  const { catalog, error } = validateCatalog(body);
  if (!catalog) return NextResponse.json({ error }, { status: 400 });
  if (catalog.id !== id) {
    return NextResponse.json({ error: 'Id do catálogo não confere com a URL.' }, { status: 400 });
  }
  try {
    const updated = await updateCatalog(catalog);
    if (!updated) {
      return NextResponse.json({ error: 'Catálogo não encontrado.' }, { status: 404 });
    }
    return NextResponse.json({ catalog: updated });
  } catch (err) {
    if (err instanceof SlugTakenError) {
      return NextResponse.json({ error: err.message, code: 'slug-taken' }, { status: 409 });
    }
    return erroBanco();
  }
}

export async function DELETE(
  _req: NextRequest, { params }: { params: Promise<{ id: string }> },
) {
  if (!databaseConfigured()) return semBanco();
  const { id } = await params;
  try {
    const removed = await deleteCatalog(id);
    if (!removed) {
      return NextResponse.json({ error: 'Catálogo não encontrado.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return erroBanco();
  }
}
