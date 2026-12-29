import { Catalog } from '@/lib/types';

/**
 * Validação básica do payload de catálogo.
 * Limite de tamanho: imagens ainda viajam dentro do catálogo (data URL),
 * e o corpo de requisição em hospedagem serverless (Vercel) tem teto de
 * ~4,5 MB — o limite fica abaixo disso, com erro claro em português.
 */
export const MAX_CATALOG_BYTES = 4_000_000;

export function catalogBytes(catalog: unknown): number {
  return Buffer.byteLength(JSON.stringify(catalog ?? null), 'utf8');
}

export function validateCatalog(value: unknown): { catalog?: Catalog; error?: string } {
  if (!value || typeof value !== 'object') {
    return { error: 'Catálogo inválido: corpo da requisição vazio ou malformado.' };
  }
  const c = value as Partial<Catalog>;
  if (typeof c.id !== 'string' || !c.id || c.id.length > 80) {
    return { error: 'Catálogo inválido: id ausente.' };
  }
  if (typeof c.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(c.slug) || c.slug.length > 80) {
    return { error: 'Link inválido: use só letras minúsculas, números e hífens (ex.: minha-loja).' };
  }
  if (typeof c.title !== 'string' || c.title.length > 300) {
    return { error: 'Catálogo inválido: título ausente ou longo demais.' };
  }
  if (c.status !== 'rascunho' && c.status !== 'publicado') {
    return { error: 'Catálogo inválido: status desconhecido.' };
  }
  if (!Array.isArray(c.pages) || c.pages.length === 0 || c.pages.length > 500) {
    return { error: 'Catálogo inválido: páginas ausentes ou em excesso (máx. 500).' };
  }
  if (!c.theme || typeof c.theme !== 'object' || !c.size || typeof c.size !== 'object') {
    return { error: 'Catálogo inválido: tema ou tamanho ausente.' };
  }
  const bytes = catalogBytes(value);
  if (bytes > MAX_CATALOG_BYTES) {
    const mb = (bytes / 1_000_000).toFixed(1).replace('.', ',');
    return {
      error: `Catálogo grande demais para salvar (${mb} MB; limite de 4 MB por enquanto). `
        + 'As fotos ainda vão dentro do catálogo: reduza o número de fotos grandes '
        + 'ou reenvie as fotos com o ajuste ao tamanho da página ligado.',
    };
  }
  return { catalog: value as Catalog };
}
