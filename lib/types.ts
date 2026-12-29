export type PageType = 'capa' | 'produto' | 'texto' | 'secao';
export type PopupSize = 'p' | 'm' | 'g';
export type PopupStyle = 'cartao' | 'folha';
export type PopupButtonStyle = 'pilula' | 'texto' | 'selo';
export type PopupButtonPosition = 'baixo-centro' | 'baixo-direita' | 'baixo-esquerda' | 'topo-direita';
export type PopupButtonIcon = 'nenhum' | 'info' | 'mais' | 'duvida';
export type PopupImagePosition = 'topo' | 'fundo';
export type PopupCtaKind = 'whatsapp' | 'link';
export type PopupAnimation = 'subir' | 'fade' | 'zoom';
export type PopupBackdrop = 'escuro' | 'desfoque' | 'claro' | 'nenhum';

export interface Variant { id: string; name: string; price?: string; }
export type BgMode = 'cor' | 'gradiente' | 'imagem';
export type FontKind =
  | 'serif' | 'serif-moderna' | 'sans' | 'forte' | 'display' | 'manuscrita' | 'mono'
  | 'arial' | 'verdana' | 'tahoma' | 'trebuchet' | 'century-gothic' | 'franklin'
  | 'gill-sans' | 'optima' | 'times' | 'garamond' | 'baskerville' | 'didot'
  | 'cambria' | 'rockwell' | 'copperplate' | 'impact' | 'comic' | 'brush'
  | 'lucida-hand' | 'papyrus' | 'courier' | 'candara' | 'corbel';
/** Fonte de um texto específico; ausente/'tema' = fonte do tema do catálogo. */
export type TextFont = FontKind | 'tema';
export type SoundStyle = 'papel' | 'papel-suave' | 'cartolina' | 'vento' | 'clique' | 'sino' | 'nenhum';
export type PageLayout = 'padrao' | 'foto-total' | 'dividido' | 'centralizado' | 'informativo';
export type TextPosition = 'topo' | 'centro' | 'baixo';
export type ExtraPosition = 'topo-esquerda' | 'topo-direita' | 'baixo-esquerda' | 'baixo-direita' | 'centro';
export type ExtraStyle = 'selo' | 'faixa' | 'simples';
export type TextLayout = 'centralizado' | 'topo' | 'foto-topo';
export type FlipSpeed = 'lenta' | 'normal' | 'rapida';
export type FlipStyle = '3d' | 'deslizar' | 'fade';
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
  priceColor?: string;
  badgeColor?: string;
  showPageNumbers?: boolean; // padrão: ligado
  floatingWhatsapp?: boolean; // padrão: desligado (já há CTA nas páginas)
  showIndex?: boolean; // padrão: ligado
  defaultPageLayout?: PageLayout; // layout padrão das páginas de item novas
}

export interface Effects {
  sound: boolean; shine: boolean; shadow: boolean; zoom: boolean;
  soundStyle?: SoundStyle; // padrão 'papel'
  volume?: number; // 0–100, padrão 70
  shineSpeed?: 'lento' | 'normal' | 'rapido';
  sparkles?: boolean; // partículas douradas na capa/contracapa
  vignette?: boolean;
  paperTexture?: boolean;
  pageFrame?: boolean; // moldura nas páginas de item/texto
  titleAnimation?: 'nenhum' | 'subir' | 'fade' | 'zoom';
  flipSpeed?: FlipSpeed;
  flipStyle?: FlipStyle;
  ambientGlow?: 'nenhum' | 'dourado' | 'tema';
  confettiOnOpen?: boolean; // padrão desligado
  bookShadow?: 'suave' | 'normal' | 'forte';
}

export type ResolvedEffects = Required<Effects>;

/** Preenche os padrões: catálogo antigo (só os 4 booleanos) abre igual. */
export function resolveEffects(e: Effects): ResolvedEffects {
  return {
    soundStyle: 'papel', volume: 70, shineSpeed: 'normal', sparkles: false,
    vignette: false, paperTexture: false, pageFrame: false,
    titleAnimation: 'nenhum', flipSpeed: 'normal', flipStyle: '3d',
    ambientGlow: 'nenhum', confettiOnOpen: false, bookShadow: 'normal',
    ...e,
  };
}

export const SOUND_STYLES: { id: SoundStyle; name: string; hint: string }[] = [
  { id: 'papel', name: 'Papel', hint: 'Folha clássica de revista' },
  { id: 'papel-suave', name: 'Papel suave', hint: 'Mais grave e curto' },
  { id: 'cartolina', name: 'Cartolina', hint: 'Folha grossa, com corpo' },
  { id: 'vento', name: 'Vento', hint: 'Whoosh longo e suave' },
  { id: 'clique', name: 'Clique', hint: 'Clique curto e seco' },
  { id: 'sino', name: 'Sino', hint: 'Toque cristalino, premium' },
  { id: 'nenhum', name: 'Nenhum', hint: 'Virar em silêncio' },
];

export const PAGE_LAYOUTS: { id: PageLayout; name: string; hint: string }[] = [
  { id: 'padrao', name: 'Padrão', hint: 'Foto em cima, informações embaixo' },
  { id: 'foto-total', name: 'Foto total', hint: 'Foto cobre a página, texto sobreposto' },
  { id: 'dividido', name: 'Dividido', hint: 'Foto numa metade, texto na outra' },
  { id: 'centralizado', name: 'Centralizado', hint: 'Foto menor no centro, texto centralizado' },
  { id: 'informativo', name: 'Informativo', hint: 'Foto menor no topo e texto longo com rolagem' },
];

export const TEXT_POSITIONS: { id: TextPosition; name: string }[] = [
  { id: 'topo', name: 'No topo' },
  { id: 'centro', name: 'No centro' },
  { id: 'baixo', name: 'Embaixo' },
];

export const EXTRA_POSITIONS: { id: ExtraPosition; name: string }[] = [
  { id: 'topo-esquerda', name: 'Topo esquerdo' },
  { id: 'topo-direita', name: 'Topo direito' },
  { id: 'baixo-esquerda', name: 'Baixo esquerdo' },
  { id: 'baixo-direita', name: 'Baixo direito' },
  { id: 'centro', name: 'Centro' },
];

export const EXTRA_STYLES: { id: ExtraStyle; name: string; hint: string }[] = [
  { id: 'selo', name: 'Selo', hint: 'Etiqueta arredondada sobre a página' },
  { id: 'faixa', name: 'Faixa', hint: 'Barra de ponta a ponta' },
  { id: 'simples', name: 'Simples', hint: 'Só o texto, sem fundo' },
];

export const TEXT_LAYOUTS: { id: TextLayout; name: string; hint: string }[] = [
  { id: 'centralizado', name: 'Centralizado', hint: 'Título e texto no meio da página' },
  { id: 'topo', name: 'A partir do topo', hint: 'Para texto longo, como uma página de revista' },
  { id: 'foto-topo', name: 'Foto no topo', hint: 'Imagem em cima, texto embaixo' },
];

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
  // Foto antes de remover o fundo branco (JPEG): desmarcar a opção restaura.
  // Ausente = fundo não removido (ou original grande demais para guardar).
  imageOriginal?: string;
  imageZoom?: number; // 1–2.5
  imagePosX?: number; // 0–100
  imagePosY?: number; // 0–100
  pageLayout?: PageLayout; // só produto; ausente = padrão do tema/'padrao'
  align?: 'esquerda' | 'centro'; // produto/texto
  // Texto livre/informativo (ausente = comportamento atual de cada layout)
  textPosition?: TextPosition; // onde fica o bloco principal de texto
  extraText?: string; // bloco solto sobre a página, ex.: "NOVO"
  extraPosition?: ExtraPosition; // padrão 'topo-direita'
  extraStyle?: ExtraStyle; // padrão 'selo'
  extraColor?: string; // fundo do selo/faixa ou cor do texto no simples
  textSize?: TitleSize; // tamanho do corpo do texto; padrão 'm'
  textColumns?: 1 | 2; // duas colunas só em página larga; padrão 1
  textLayout?: TextLayout; // só texto; padrão 'centralizado'
  // Pop-up informativo "Saiba mais" (qualquer página; desligado por padrão)
  popupEnabled?: boolean;
  popupButtonText?: string; // padrão "Saiba mais"
  popupTitle?: string;
  popupText?: string; // parágrafos preservados
  popupColor?: string; // fundo da janela; padrão: página do tema
  popupTextColor?: string; // padrão: texto do tema
  popupSize?: PopupSize; // padrão 'm'
  popupStyle?: PopupStyle; // padrão 'cartao'
  popupButtonStyle?: PopupButtonStyle; // padrão 'pilula'
  popupButtonPosition?: PopupButtonPosition; // padrão 'baixo-centro'
  popupButtonColor?: string; // fundo do botão; padrão: destaque do tema
  popupButtonTextColor?: string; // padrão: contraste automático
  popupButtonSize?: TitleSize; // padrão 'm'
  popupButtonIcon?: PopupButtonIcon; // padrão 'info'
  popupButtonPulse?: boolean; // pulso suave; padrão desligado
  popupImage?: string; // imagem dentro da janela (upload reduzido)
  popupImagePosition?: PopupImagePosition; // padrão 'topo'; 'fundo' = fundo da janela com véu
  popupCtaText?: string; // botão de ação no rodapé da janela; vazio = sem botão
  popupCtaKind?: PopupCtaKind; // padrão 'whatsapp'
  popupCtaUrl?: string; // só kind 'link' (http/https)
  popupAnimation?: PopupAnimation; // ausente = animação atual do estilo da janela
  popupBackdrop?: PopupBackdrop; // padrão 'escuro' (véu atual)
  // Item: variantes, esgotado e categoria (seções/busca)
  variants?: Variant[];
  soldOut?: boolean;
  category?: string;
  // Logo livre da capa (posição do centro em % da página; tamanho = largura %)
  coverLogo?: string;
  coverLogoOriginal?: string; // logo antes da remoção de fundo branco
  coverLogoX?: number; // 0–100, padrão 50
  coverLogoY?: number; // 0–100, padrão 18
  coverLogoSize?: number; // 8–80 (% da largura), padrão 32
  // Fonte e tamanho por texto (escala em %; ausente = padrão do tema/layout)
  titleFont?: TextFont; titleScale?: number;
  bodyFont?: TextFont; bodyScale?: number;
  offerFont?: TextFont; offerScale?: number;
  priceFont?: TextFont; priceScale?: number;
  badgeFont?: TextFont; badgeScale?: number;
  ctaFont?: TextFont; ctaScale?: number;
  categoryFont?: TextFont; categoryScale?: number;
  variantFont?: TextFont; variantScale?: number;
  extraFont?: TextFont; extraScale?: number;
  popupButtonFont?: TextFont; popupButtonScale?: number;
  popupTitleFont?: TextFont; popupTitleScale?: number;
  popupBodyFont?: TextFont; popupBodyScale?: number;
  popupCtaFont?: TextFont; popupCtaScale?: number;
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
  whatsappEnabled?: boolean; // ausente: ligado só se já houver número salvo
  promoNote?: string; // ex.: "Promoção válida até 30/11" — rodapé das páginas de item
  pages: Page[];
  createdAt: string;
  updatedAt: string;
}

/** Toggle do WhatsApp: catálogo antigo sem o campo fica ligado se tem número. */
export function whatsappLigado(c: Catalog): boolean {
  return c.whatsappEnabled ?? c.whatsapp.replace(/\D/g, '').length > 0;
}

/** Número utilizável (só dígitos) ou '' se desligado/sem número: sem botões. */
export function whatsappNumero(c: Catalog): string {
  return whatsappLigado(c) ? c.whatsapp.replace(/\D/g, '') : '';
}

export interface ViewEvent {
  catalogId: string;
  type: 'view' | 'whatsapp' | 'popup';
  at: string; // ISO
  pageId?: string; // clique de CTA/pop-up: página de origem (eventos novos)
  pageTitle?: string;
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
  serif: 'Georgia, "Times New Roman", Times, serif',
  'serif-moderna': '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif',
  sans: '"Segoe UI", system-ui, -apple-system, Arial, sans-serif',
  forte: '"Arial Black", "Segoe UI", system-ui, Arial, sans-serif',
  display: '"Playfair Display", Georgia, "Times New Roman", serif',
  manuscrita: '"Segoe Script", "Brush Script MT", "Apple Chancery", cursive',
  mono: '"Cascadia Mono", Consolas, "Courier New", monospace',
  arial: 'Arial, Helvetica, sans-serif',
  verdana: 'Verdana, Geneva, Tahoma, sans-serif',
  tahoma: 'Tahoma, Verdana, Geneva, sans-serif',
  trebuchet: '"Trebuchet MS", "Segoe UI", Arial, sans-serif',
  'century-gothic': '"Century Gothic", Futura, "Trebuchet MS", sans-serif',
  franklin: '"Franklin Gothic Medium", "Arial Narrow", Arial, sans-serif',
  'gill-sans': '"Gill Sans MT", "Gill Sans", Calibri, sans-serif',
  optima: 'Optima, Candara, "Segoe UI", sans-serif',
  times: '"Times New Roman", Times, serif',
  garamond: 'Garamond, "EB Garamond", "Times New Roman", serif',
  baskerville: '"Baskerville Old Face", Baskerville, "Palatino Linotype", serif',
  didot: 'Didot, "Bodoni MT", "Playfair Display", Georgia, serif',
  cambria: 'Cambria, Georgia, "Times New Roman", serif',
  rockwell: 'Rockwell, "Courier Bold", Georgia, serif',
  copperplate: 'Copperplate, "Copperplate Gothic Light", Georgia, serif',
  impact: 'Impact, "Arial Black", sans-serif',
  comic: '"Comic Sans MS", "Comic Sans", cursive',
  brush: '"Brush Script MT", "Segoe Script", cursive',
  'lucida-hand': '"Lucida Handwriting", "Apple Chancery", cursive',
  papyrus: 'Papyrus, "Palatino Linotype", fantasy',
  courier: '"Courier New", Courier, monospace',
  candara: 'Candara, Optima, "Segoe UI", sans-serif',
  corbel: 'Corbel, "Segoe UI", Arial, sans-serif',
};

export const FONT_OPTIONS: { id: FontKind; name: string }[] = [
  { id: 'serif', name: 'Georgia · serifada clássica' },
  { id: 'serif-moderna', name: 'Palatino · serifada moderna' },
  { id: 'sans', name: 'Segoe UI · sem serifa limpa' },
  { id: 'forte', name: 'Arial Black · sem serifa forte' },
  { id: 'display', name: 'Display elegante' },
  { id: 'manuscrita', name: 'Segoe Script · manuscrita' },
  { id: 'mono', name: 'Cascadia Mono · máquina' },
  { id: 'arial', name: 'Arial' },
  { id: 'verdana', name: 'Verdana' },
  { id: 'tahoma', name: 'Tahoma' },
  { id: 'trebuchet', name: 'Trebuchet MS' },
  { id: 'century-gothic', name: 'Century Gothic' },
  { id: 'franklin', name: 'Franklin Gothic' },
  { id: 'gill-sans', name: 'Gill Sans' },
  { id: 'optima', name: 'Optima' },
  { id: 'times', name: 'Times New Roman' },
  { id: 'garamond', name: 'Garamond' },
  { id: 'baskerville', name: 'Baskerville' },
  { id: 'didot', name: 'Didot / Bodoni' },
  { id: 'cambria', name: 'Cambria' },
  { id: 'rockwell', name: 'Rockwell' },
  { id: 'copperplate', name: 'Copperplate' },
  { id: 'impact', name: 'Impact' },
  { id: 'comic', name: 'Comic Sans' },
  { id: 'brush', name: 'Brush Script' },
  { id: 'lucida-hand', name: 'Lucida Handwriting' },
  { id: 'papyrus', name: 'Papyrus' },
  { id: 'courier', name: 'Courier New' },
  { id: 'candara', name: 'Candara' },
  { id: 'corbel', name: 'Corbel' },
];
