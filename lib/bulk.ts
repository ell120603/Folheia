import { Page } from './types';
import { uid } from './store';

/* ---------- preços: reconhecer, ajustar, formatar ---------- */

/**
 * Reconhece preço em texto livre: "R$ 1.234,56", "230", "230,00",
 * "1.234,56", "79.90". Devolve null se não houver número confiável.
 */
export function parsePrice(text?: string): number | null {
  if (!text) return null;
  const m = text.replace(/\s/g, '').match(/\d[\d.,]*/);
  if (!m) return null;
  let raw = m[0].replace(/[.,]+$/, '');
  if (raw.includes(',')) {
    // vírgula é o decimal; pontos são milhar
    raw = raw.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(raw)) {
    raw = raw.replace(/\./g, ''); // 1.234 = milhar, sem centavos
  }
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function formatPrice(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency', currency: 'BRL',
  });
}

export interface PriceBulkResult {
  pages: Page[];
  affected: number; // itens alterados
  skipped: number; // itens com preço não reconhecível (intactos)
}

export type PriceBulkMode = 'percentual' | 'black-friday' | 'remover';

/**
 * Ajuste de preço em massa.
 * - percentual: aplica % no "de" e no "por" (os dois acompanham).
 * - black-friday: preço atual ("por", ou "de" se só houver ele) vira o
 *   "de" riscado e o "por" nasce com o desconto aplicado.
 * - remover: limpa "de" e "por" de todos os itens.
 * Variantes com preço também acompanham percentual/black-friday.
 */
export function applyPriceBulk(
  pages: Page[], mode: PriceBulkMode, percent: number,
): PriceBulkResult {
  let affected = 0;
  let skipped = 0;
  const factor = 1 + percent / 100;
  const next = pages.map((page) => {
    if (page.type !== 'produto') return page;
    const from = parsePrice(page.priceFrom);
    const price = parsePrice(page.price);
    const hasPriceText = Boolean(page.priceFrom?.trim() || page.price?.trim());
    if (mode === 'remover') {
      if (!hasPriceText && !(page.variants ?? []).some((v) => v.price)) return page;
      affected += 1;
      return {
        ...page, priceFrom: '', price: '',
        variants: page.variants?.map((v) => ({ ...v, price: '' })),
      };
    }
    if (from === null && price === null) {
      if (hasPriceText) skipped += 1;
      return page;
    }
    affected += 1;
    const adjustVariant = (vPrice?: string) => {
      const v = parsePrice(vPrice);
      return v === null ? vPrice : formatPrice(Math.max(0.01, v * factor));
    };
    if (mode === 'black-friday') {
      const base = price ?? from!;
      return {
        ...page,
        priceFrom: formatPrice(base),
        price: formatPrice(Math.max(0.01, base * factor)),
        variants: page.variants?.map((v) => ({ ...v, price: adjustVariant(v.price) })),
      };
    }
    return {
      ...page,
      priceFrom: from === null ? page.priceFrom : formatPrice(Math.max(0.01, from * factor)),
      price: price === null ? page.price : formatPrice(Math.max(0.01, price * factor)),
      variants: page.variants?.map((v) => ({ ...v, price: adjustVariant(v.price) })),
    };
  });
  return { pages: next, affected, skipped };
}

/** Conta quantos itens um ajuste afetaria, sem aplicar. */
export function countPriceBulk(pages: Page[], mode: PriceBulkMode): { affected: number; skipped: number } {
  return applyPriceBulk(pages, mode, 0);
}

/* ---------- importar itens em massa ---------- */

export interface ImportResult {
  items: { title: string; priceFrom: string; price: string; description: string }[];
  ignored: number; // linhas sem nome / cabeçalho / vazias com conteúdo inválido
}

const HEADER_WORDS = [
  'nome', 'produto', 'item', 'titulo', 'título', 'preco', 'preço', 'valor',
  'descricao', 'descrição', 'de', 'por',
];

function splitLine(line: string): string[] {
  const sep = line.includes('\t') ? '\t' : line.includes(';') ? ';' : ',';
  if (sep === ',') {
    // vírgula também é decimal em preço: só separa se houver 2+ vírgulas
    // ou se o trecho depois não parecer centavos.
    const parts = line.split(',').map((x) => x.trim());
    if (parts.length === 2 && /^\d{2}$/.test(parts[1])) return [line.trim()];
    // "Item, 55,00" / "Kit, 310,00, 230,00, Promo": junta decimal à parte inteira
    const merged: string[] = [];
    for (let i = 0; i < parts.length; i += 1) {
      if (/^\d+$/.test(parts[i]) && /^\d{2}$/.test(parts[i + 1] ?? '') && merged.length > 0) {
        merged.push(`${parts[i]},${parts[i + 1]}`);
        i += 1;
      } else {
        merged.push(parts[i]);
      }
    }
    return merged;
  }
  return line.split(sep).map((x) => x.trim());
}

/**
 * Uma linha por item: nome; preço de; preço por; descrição.
 * Só o nome é obrigatório. Aceita separador ; , ou tab e cabeçalho
 * opcional (nome/preço/descrição). Linha ruim é ignorada e contada.
 */
export function parseImportText(text: string): ImportResult {
  const items: ImportResult['items'] = [];
  let ignored = 0;
  const lines = text.split(/\r?\n/);
  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) return;
    const parts = splitLine(line);
    const first = (parts[0] ?? '').toLowerCase();
    const isHeader = idx === 0 && HEADER_WORDS.some((w) => first === w || first.startsWith(`${w} `))
      && parts.some((p) => HEADER_WORDS.includes(p.toLowerCase()));
    if (isHeader) return; // cabeçalho não conta como ignorada
    const [title = '', a = '', b = '', ...rest] = parts;
    if (!title) { ignored += 1; return; }
    // Com 2 colunas e a segunda parecendo preço, é o preço "por".
    let priceFrom = '';
    let price = '';
    let description = '';
    if (parts.length === 2) {
      if (parsePrice(a) !== null) price = a;
      else description = a;
    } else {
      priceFrom = a;
      price = b;
      description = rest.join('; ');
    }
    items.push({ title, priceFrom, price, description });
  });
  return { items, ignored };
}

export function importedPages(
  result: ImportResult, defaultLayout: Page['pageLayout'],
): Page[] {
  return result.items.map((item) => ({
    id: uid(),
    type: 'produto' as const,
    title: item.title,
    description: item.description,
    imageMode: 'contain' as const,
    pageLayout: defaultLayout ?? 'padrao',
    priceFrom: item.priceFrom,
    price: item.price,
    badge: '',
  }));
}
