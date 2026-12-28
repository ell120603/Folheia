export type PageType = 'capa' | 'produto' | 'texto';
export type BgMode = 'cor' | 'gradiente' | 'imagem';
export type FontKind = 'serif' | 'sans' | 'display';
export type CoverLayout = 'classica' | 'oferta' | 'foto-total' | 'minimalista';
export type TitleSize = 'p' | 'm' | 'g';

export const COVER_LAYOUTS: { id: CoverLayout; name: string; hint: string }[] = [
  { id: 'classica', name: 'Clássica', hint: 'Logo/imagem, título e moldura' },
  { id: 'oferta', name: 'Oferta', hint: 'Texto de oferta grande no topo' },
  { id: 'foto-total', name: 'Foto total', hint: 'Foto cobre a página, título sobreposto' },
  { id: 'minimalista', name: 'Minimalista', hint: 'Só título e descrição, sem imagem' },
];

export interface CatalogSize { label: string; w: number; h: number; }

export interface Theme {
  bgMode: BgMode;
  bg: string;
  gradientFrom: string;
  gradientTo: string;
  bgImage?: string;
  bgImageW?: number;
  bgImageH?: number;
  pageBg: string;
  accent: string;
  text: string;
  font: FontKind;
}

export interface Effects { sound: boolean; shine: boolean; shadow: boolean; zoom: boolean; }

export interface Page {
  id: string;
  type: PageType;
  title: string;
  description: string;
  image?: string;
  imageMode: 'contain' | 'cover';
  priceFrom?: string;
  price?: string;
  badge?: string;
  ctaLabel?: string;
  // Capa editável (só type 'capa'; ausente = clássica, tamanho m)
  coverLayout?: CoverLayout;
  offerText?: string;
  titleColor?: string;
  titleSize?: TitleSize;
  // Foto: dimensões gravadas no upload e reenquadramento ao vivo (CSS)
  imageW?: number;
  imageH?: number;
  imageZoom?: number; // 1–2.5
  imagePosX?: number; // 0–100
  imagePosY?: number; // 0–100
}

export interface Catalog {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  status: 'rascunho' | 'publicado';
  size: CatalogSize;
  theme: Theme;
  effects: Effects;
  whatsapp: string;
  pages: Page[];
  createdAt: string;
  updatedAt: string;
}

export interface ViewEvent {
  catalogId: string;
  type: 'view' | 'whatsapp';
  at: string; // ISO
}

export const SIZE_PRESETS: CatalogSize[] = [
  { label: '800 × 1000 · 4:5 (padrão)', w: 800, h: 1000 },
  { label: '1080 × 1350 · 4:5 HD', w: 1080, h: 1350 },
  { label: '1080 × 1080 · 1:1 quadrado', w: 1080, h: 1080 },
  { label: '1080 × 1920 · 9:16 stories', w: 1080, h: 1920 },
  { label: '1240 × 1754 · A4', w: 1240, h: 1754 },
  { label: '1200 × 628 · horizontal', w: 1200, h: 628 },
];

export interface ThemePreset { name: string; theme: Theme; }

export const THEME_PRESETS: ThemePreset[] = [
  {
    name: 'Preto & Ouro',
    theme: { bgMode: 'gradiente', bg: '#0a0a0a', gradientFrom: '#1c1710', gradientTo: '#050505', pageBg: '#f6efdf', accent: '#d4af37', text: '#2a2113', font: 'serif' },
  },
  {
    name: 'Branco clean',
    theme: { bgMode: 'cor', bg: '#f4f4f2', gradientFrom: '#ffffff', gradientTo: '#e8e8e4', pageBg: '#ffffff', accent: '#111111', text: '#1c1c1c', font: 'sans' },
  },
  {
    name: 'Rosa beauty',
    theme: { bgMode: 'gradiente', bg: '#fff0f4', gradientFrom: '#ffe3ec', gradientTo: '#ffc2d4', pageBg: '#fff8fa', accent: '#d6336c', text: '#4a1525', font: 'display' },
  },
  {
    name: 'Verde natural',
    theme: { bgMode: 'gradiente', bg: '#0e2418', gradientFrom: '#173d28', gradientTo: '#08170f', pageBg: '#f2f7ee', accent: '#7fb069', text: '#1d2b1a', font: 'serif' },
  },
  {
    name: 'Azul confiança',
    theme: { bgMode: 'gradiente', bg: '#0a1628', gradientFrom: '#14294a', gradientTo: '#060d1a', pageBg: '#eef3fb', accent: '#5aa2e8', text: '#14213a', font: 'sans' },
  },
  {
    name: 'Vermelho apetite',
    theme: { bgMode: 'gradiente', bg: '#2a0d08', gradientFrom: '#4a1608', gradientTo: '#1a0603', pageBg: '#fff6ec', accent: '#e8590c', text: '#3a1a0d', font: 'display' },
  },
  {
    name: 'Grafite urbano',
    theme: { bgMode: 'gradiente', bg: '#16181d', gradientFrom: '#23262e', gradientTo: '#0e1013', pageBg: '#f4f4f5', accent: '#c8ccd4', text: '#1d1f24', font: 'sans' },
  },
];

export const FONT_STACKS: Record<FontKind, string> = {
  serif: 'Georgia, "Times New Roman", serif',
  sans: '"Segoe UI", system-ui, -apple-system, Arial, sans-serif',
  display: '"Playfair Display", Georgia, "Times New Roman", serif',
};
