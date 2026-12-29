import { NextResponse } from 'next/server';
import { databaseConfigured, dbHealthy } from '@/lib/server/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Diagnóstico de deploy, sem vazar nenhum valor de variável. */
export async function GET() {
  const database = databaseConfigured();
  return NextResponse.json({
    ok: true,
    mode: database ? 'banco' : 'local',
    databaseConfigured: database,
    databaseConnected: database ? await dbHealthy() : false,
  });
}
