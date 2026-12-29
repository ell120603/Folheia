import { Catalog, Page, THEME_PRESETS, ViewEvent } from './types';

/**
 * Persistência local (modo sem banco): localStorage.
 * Com DATABASE_URL no servidor, a UI usa a API/Postgres via lib/client.ts;
 * sem banco (dev local/Docker), continua exatamente como aqui.
 * O seed demo também é usado pelo servidor para semear o banco vazio.
 */

const CATALOGS_KEY = 'folheia:catalogs';
const EVENTS_KEY = 'folheia:events';

export function uid(): string {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
}

export function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return base || 'catalogo';
}

export function uniqueSlug(title: string, catalogs: Catalog[], ignoreId?: string): string {
  const base = slugify(title);
  const taken = new Set(catalogs.filter((c) => c.id !== ignoreId).map((c) => c.slug));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // localStorage cheio (muitas imagens grandes): a UI segue em memória.
  }
}

// Cache em memória: sem ele, cada salvamento automático relia e fazia
// JSON.parse de TODOS os catálogos (com imagens data URL) no localStorage,
// travando a digitação. A escrita continua completa (limite do localStorage),
// mas a leitura/parse acontece uma vez por sessão.
let catalogsCache: Catalog[] | null = null;

export function loadCatalogs(): Catalog[] {
  if (catalogsCache) return catalogsCache;
  const existing = read<Catalog[]>(CATALOGS_KEY);
  if (existing) { catalogsCache = existing; return existing; }
  const seed = seedCatalog();
  catalogsCache = [seed];
  write(CATALOGS_KEY, catalogsCache);
  write(EVENTS_KEY, seedEvents(seed.id));
  return catalogsCache;
}

export function saveCatalogs(catalogs: Catalog[]): void {
  catalogsCache = catalogs;
  write(CATALOGS_KEY, catalogs);
}

export function upsertCatalog(catalog: Catalog): void {
  const all = loadCatalogs();
  const idx = all.findIndex((c) => c.id === catalog.id);
  const next = { ...catalog, updatedAt: new Date().toISOString() };
  const lista = idx >= 0
    ? all.map((c, i) => (i === idx ? next : c))
    : [next, ...all];
  saveCatalogs(lista);
}

export function deleteCatalog(id: string): void {
  saveCatalogs(loadCatalogs().filter((c) => c.id !== id));
  write(EVENTS_KEY, loadEvents().filter((e) => e.catalogId !== id));
}

export function loadEvents(): ViewEvent[] {
  return read<ViewEvent[]>(EVENTS_KEY) ?? [];
}

export function recordEvent(
  catalogId: string, type: ViewEvent['type'], page?: Page,
): void {
  const events = loadEvents();
  events.push({
    catalogId, type, at: new Date().toISOString(),
    ...(page ? { pageId: page.id, pageTitle: page.title } : {}),
  });
  write(EVENTS_KEY, events.slice(-5000));
}

export function newPage(type: Page['type']): Page {
  if (type === 'capa') {
    return { id: uid(), type, title: 'Título da capa', description: 'Subtítulo da capa', imageMode: 'contain', coverLayout: 'classica', titleSize: 'm' };
  }
  if (type === 'secao') {
    return {
      id: uid(), type, title: 'Nova seção',
      description: 'Itens desta categoria nas páginas seguintes.',
      imageMode: 'cover',
    };
  }
  if (type === 'texto') {
    return {
      id: uid(), type, title: 'Fale com a gente',
      description: 'Faça seu pedido pelo WhatsApp e receba no local indicado por você.',
      imageMode: 'contain', ctaLabel: 'Pedir pelo WhatsApp',
    };
  }
  return {
    id: uid(), type, title: 'Nome do produto', pageLayout: 'padrao',
    description: 'Descrição curta do produto, condições da oferta etc.',
    imageMode: 'contain', priceFrom: 'R$ 100,00', price: 'R$ 79,90', badge: '',
  };
}

/* ---------------- Seed de demonstração (primeira abertura) ---------------- */

const IMG = 'https://catalogoblack.vercel.app/assets/produtos/';

export function seedCatalog(): Catalog {
  const now = new Date().toISOString();
  const product = (
    title: string, img: string, priceFrom: string, price: string,
  ): Page => ({
    id: uid(), type: 'produto', title,
    description: 'Promoção válida para pagamento pix, dinheiro ou cartão.',
    image: IMG + img, imageMode: 'contain', priceFrom, price,
  });
  return {
    id: uid(),
    slug: '7bios-black-friday',
    title: '7bios Beauty — Black Friday',
    subtitle: 'Catálogo especial · 2026',
    status: 'publicado',
    size: { label: '800 × 1000 · 4:5 (padrão)', w: 800, h: 1000 },
    theme: { ...THEME_PRESETS[0].theme },
    effects: {
      sound: true, shine: true, shadow: true, zoom: true,
      soundStyle: 'papel', volume: 70, sparkles: true, ambientGlow: 'dourado',
      titleAnimation: 'subir',
    },
    promoNote: 'Promoção válida para pix, dinheiro ou cartão · 24 a 30/11/2026',
    whatsapp: '',
    createdAt: now,
    updatedAt: now,
    pages: [
      {
        id: uid(), type: 'capa', title: '7bios Beauty', coverLayout: 'oferta',
        offerText: 'BLACK FRIDAY', titleSize: 'm',
        description: 'Uma empresa comprometida com sua beleza e autoestima. Beleza com paixão!',
        image: 'https://catalogoblack.vercel.app/assets/logo.png', imageMode: 'contain',
      },
      {
        id: uid(), type: 'secao', title: 'Kits em oferta',
        description: 'Kits completos com preço especial de Black Friday.',
        imageMode: 'cover', category: 'Kits',
      },
      {
        ...product('Kit Escova Orgânica Matizada', 'prod29black.jpeg', 'R$ 310,00', 'R$ 230,00'),
        category: 'Kits',
        popupEnabled: true, popupButtonText: 'Saiba mais', popupButtonIcon: 'info',
        popupTitle: 'Kit Escova Orgânica Matizada',
        popupText: 'Kit completo para alinhamento e matização em casa.\n\nPromoção válida para pagamento pix, dinheiro ou cartão, de 24 a 30/11/2026. Consulte a disponibilidade pelo WhatsApp.',
        popupImage: IMG + 'prod29black.jpeg', popupImagePosition: 'topo',
        popupCtaText: 'Ver catálogo completo', popupCtaKind: 'link',
        popupCtaUrl: 'https://catalogoblack.vercel.app/',
        popupAnimation: 'zoom', popupBackdrop: 'desfoque',
      },
      product('Kit Reconstrutor Acid', 'prod1black.jpeg', 'R$ 170,00', 'R$ 140,00'),
      product('Kit Nutrição Ouro', 'prodblackou.jpeg', 'R$ 330,00', 'R$ 219,00'),
      product('Kit Matizador 1L', 'prod11black.jpeg', 'R$ 160,00', 'R$ 119,00'),
      {
        ...product('Argan ou Sérum', 'argan30.jpeg', 'R$ 240,00', 'R$ 150,00'),
        category: 'Finalizadores',
        variants: [
          { id: uid(), name: '30ml', price: 'R$ 150,00' },
          { id: uid(), name: '60ml', price: 'R$ 198,00' },
        ],
      },
      product('Shampoo detox 1L', 'prod14black.jpeg', 'R$ 75,00', 'R$ 55,00'),
      {
        id: uid(), type: 'texto', title: 'Fale com a gente',
        description: 'Faça seu pedido pelo WhatsApp ou Instagram e receba no local indicado por você. Não cobramos taxa de entrega. Obrigada pela visita!',
        imageMode: 'contain', ctaLabel: 'Pedir pelo WhatsApp',
      },
    ],
  };
}

/** Eventos fictícios só do catálogo demo, para o gráfico nascer vivo. */
export function seedEvents(catalogId: string): ViewEvent[] {
  const perDay = [14, 22, 18, 31, 47, 39, 26]; // últimos 7 dias (hoje por último)
  const events: ViewEvent[] = [];
  perDay.forEach((count, i) => {
    const day = new Date();
    day.setDate(day.getDate() - (6 - i));
    for (let n = 0; n < count; n += 1) {
      const at = new Date(day);
      at.setHours(8 + (n % 12), (n * 7) % 60, 0, 0);
      events.push({ catalogId, type: 'view', at: at.toISOString() });
      if (n % 6 === 0) events.push({ catalogId, type: 'whatsapp', at: at.toISOString() });
    }
  });
  return events;
}
