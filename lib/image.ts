/**
 * Upload de imagens.
 *
 * - `fileToDataUrl`: comportamento original — reduz para máx. 1200px no
 *   maior lado mantendo a proporção (PNG continua PNG, preservando
 *   transparência de logo). Usado quando o ajuste ao tamanho está desligado.
 * - `fitImageToSize`: gera a imagem exatamente no tamanho da página
 *   (ex.: 800×1000), cortando o excesso ou completando as bordas com uma
 *   cor. Se o alvo passar de 2000px num lado, o canvas é reduzido
 *   proporcionalmente (limite para não estourar o localStorage) e as
 *   dimensões reais devolvidas refletem isso.
 * - `measureImage`: mede uma imagem já existente (ex.: foto antiga sem
 *   dimensões gravadas) carregando-a no cliente.
 */

export interface ProcessedImage {
  dataUrl: string; w: number; h: number;
  /** Foto antes da remoção de fundo (JPEG), para desfazer depois. */
  originalDataUrl?: string;
  /** Fração removida quando removeWhite rodou (0 = nada mudou). */
  removedFraction?: number;
}

function loadFileImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('imagem inválida')); };
    img.src = url;
  });
}

/**
 * Remove fundo branco por flood fill a partir das bordas: só sai o branco
 * conectado ao fundo da foto, então branco dentro do produto (rótulo claro,
 * brilho) fica. Tolerância generosa para off-white/sombra suave de JPEG
 * (fundo real costuma ser 200–250, não 255) com caminhada por gradiente
 * (aceita vizinho claro se o tom não salta), e descontaminação da franja:
 * pixel de borda semitransparente tem o branco "desmisturado" da cor para
 * não deixar halo claro sobre tema escuro. Sombra projetada suave ligada
 * ao fundo sai junto — aceitável para catálogo.
 * Devolve a fração de pixels removidos (0–1).
 */
function removeWhiteBackground(ctx: CanvasRenderingContext2D, w: number, h: number): number {
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  const total = w * h;
  const minCh = new Uint8Array(total);
  const sat = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const r = px[i * 4]; const g = px[i * 4 + 1]; const b = px[i * 4 + 2];
    const mn = Math.min(r, g, b);
    minCh[i] = mn;
    sat[i] = Math.max(r, g, b) - mn;
  }
  // Fundo candidato: claro e pouco saturado (ou já transparente).
  const claro = (i: number) => px[i * 4 + 3] < 12 || (minCh[i] >= 192 && sat[i] <= 42);
  const visitado = new Uint8Array(total);
  const fila = new Int32Array(total);
  let ini = 0; let fim = 0;
  const semear = (i: number) => {
    if (!visitado[i] && claro(i)) { visitado[i] = 1; fila[fim++] = i; }
  };
  for (let x = 0; x < w; x++) { semear(x); semear((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { semear(y * w); semear(y * w + w - 1); }
  while (ini < fim) {
    const i = fila[ini++];
    const x = i % w;
    const vizinhos = [
      x > 0 ? i - 1 : -1,
      x < w - 1 ? i + 1 : -1,
      i >= w ? i - w : -1,
      i < total - w ? i + w : -1,
    ];
    for (const j of vizinhos) {
      if (j < 0 || visitado[j] || !claro(j)) continue;
      // Caminhada por gradiente: sombra suave desce aos poucos; salto
      // grande de tom é borda do produto, não fundo.
      if (px[j * 4 + 3] >= 12 && px[i * 4 + 3] >= 12
        && Math.abs(minCh[j] - minCh[i]) > 26) continue;
      visitado[j] = 1;
      fila[fim++] = j;
    }
  }
  let removidos = 0;
  for (let i = 0; i < total; i++) {
    if (!visitado[i]) continue;
    removidos++;
    const a = px[i * 4 + 3];
    if (a < 12) continue;
    // Fundo claro some; sombra mais escura ligada ao fundo fica bem
    // transparente, sem retângulo visível.
    const manter = minCh[i] >= 214 ? 0 : Math.max(0, (214 - minCh[i]) / 90);
    px[i * 4 + 3] = Math.round(a * manter);
  }
  // Franja: pixel não visitado encostado no fundo removido e ainda claro
  // é mistura produto+branco (antialiasing/JPEG). Reduz o alfa e
  // desmistura o branco da cor para não sobrar halo.
  for (let i = 0; i < total; i++) {
    if (visitado[i] || px[i * 4 + 3] < 12) continue;
    const x = i % w;
    const encosta = (x > 0 && visitado[i - 1]) || (x < w - 1 && visitado[i + 1])
      || (i >= w && visitado[i - w]) || (i < total - w && visitado[i + w]);
    if (!encosta || minCh[i] < 150 || sat[i] > 60) continue;
    const cobertura = Math.min(1, Math.max(0.12, (255 - minCh[i]) / 105));
    if (cobertura >= 0.98) continue;
    px[i * 4 + 3] = Math.round(px[i * 4 + 3] * cobertura);
    for (let c = 0; c < 3; c++) {
      const v = (px[i * 4 + c] - (1 - cobertura) * 255) / cobertura;
      px[i * 4 + c] = Math.max(0, Math.min(255, Math.round(v)));
    }
  }
  ctx.putImageData(data, 0, 0);
  return total ? removidos / total : 0;
}

/** PNG transparente pode pesar: reduz até caber num teto sensato. */
const MAX_PNG_CHARS = 950_000; // ~700 KB de arquivo; catálogo tem teto de 4 MB
function canvasToPng(canvas: HTMLCanvasElement): { dataUrl: string; w: number; h: number } {
  let atual = canvas;
  let dataUrl = atual.toDataURL('image/png');
  while (dataUrl.length > MAX_PNG_CHARS && Math.max(atual.width, atual.height) > 560) {
    const menor = document.createElement('canvas');
    menor.width = Math.max(1, Math.round(atual.width * 0.8));
    menor.height = Math.max(1, Math.round(atual.height * 0.8));
    const c = menor.getContext('2d');
    if (!c) break;
    c.drawImage(atual, 0, 0, menor.width, menor.height);
    atual = menor;
    dataUrl = atual.toDataURL('image/png');
  }
  return { dataUrl, w: atual.width, h: atual.height };
}

/** Original achatado em JPEG (para poder desfazer a remoção depois). */
function originalJpeg(canvas: HTMLCanvasElement): string | undefined {
  const copia = document.createElement('canvas');
  copia.width = canvas.width;
  copia.height = canvas.height;
  const c = copia.getContext('2d');
  if (!c) return undefined;
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, copia.width, copia.height);
  c.drawImage(canvas, 0, 0);
  const url = copia.toDataURL('image/jpeg', 0.85);
  // Original gigante não vale guardar: desfazer exigiria reenviar a foto.
  return url.length <= 700_000 ? url : undefined;
}

export async function processUpload(
  file: File, maxSide = 1200, opts?: { removeWhite?: boolean },
): Promise<ProcessedImage> {
  const img = await loadFileImage(file);
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas indisponível');
  ctx.drawImage(img, 0, 0, w, h);
  if (opts?.removeWhite) {
    const originalDataUrl = originalJpeg(canvas);
    const removedFraction = removeWhiteBackground(ctx, w, h);
    const out = canvasToPng(canvas);
    return { ...out, originalDataUrl, removedFraction };
  }
  const isPng = file.type === 'image/png';
  return { dataUrl: isPng ? canvasToPng(canvas).dataUrl : canvas.toDataURL('image/jpeg', 0.85), w, h };
}

export async function fileToDataUrl(file: File, maxSide = 1200): Promise<string> {
  return (await processUpload(file, maxSide)).dataUrl;
}

export interface FitOptions {
  w: number; // largura alvo (tamanho da página)
  h: number; // altura alvo
  mode: 'cortar' | 'completar';
  bg: string; // cor das bordas no modo completar
  zoom?: number; // >= 1
  posX?: number; // 0–100
  posY?: number; // 0–100
  removeWhite?: boolean; // fundo branco vira transparente (saída PNG)
}

const MAX_FIT_SIDE = 2000;

export async function fitImageToSize(file: File, opts: FitOptions): Promise<ProcessedImage> {
  const img = await loadFileImage(file);
  // Alvo acima de 2000px num lado: reduz proporcionalmente.
  const cap = Math.min(1, MAX_FIT_SIDE / Math.max(opts.w, opts.h));
  const W = Math.max(1, Math.round(opts.w * cap));
  const H = Math.max(1, Math.round(opts.h * cap));
  const zoom = Math.max(1, opts.zoom ?? 1);
  const posX = Math.min(100, Math.max(0, opts.posX ?? 50)) / 100;
  const posY = Math.min(100, Math.max(0, opts.posY ?? 50)) / 100;

  const base = opts.mode === 'cortar'
    ? Math.max(W / img.naturalWidth, H / img.naturalHeight)
    : Math.min(W / img.naturalWidth, H / img.naturalHeight);
  const scale = base * zoom;
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  const x = (W - drawW) * posX;
  const y = (H - drawH) * posY;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas indisponível');
  if (!opts.removeWhite) {
    ctx.fillStyle = opts.bg || '#ffffff';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.drawImage(img, x, y, drawW, drawH);
  if (opts.removeWhite) {
    // Sem preencher o fundo: as bordas do modo completar ficam
    // transparentes e o fundo do tema aparece atrás. Saída PNG.
    const originalDataUrl = originalJpeg(canvas);
    const removedFraction = removeWhiteBackground(ctx, W, H);
    const out = canvasToPng(canvas);
    return { ...out, originalDataUrl, removedFraction };
  }
  // Saída JPEG: a foto ajustada é foto de página (fundo já aplicado).
  return { dataUrl: canvas.toDataURL('image/jpeg', 0.85), w: W, h: H };
}

export function measureImage(src: string): Promise<{ w: number; h: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Aplica a remoção de fundo branco numa imagem já enviada (data URL).
 * `removedFraction` perto de 0 = já era transparente ou não havia fundo
 * branco ligado às bordas; nesse caso o chamador mantém a imagem atual.
 */
export async function removeWhiteFromDataUrl(src: string): Promise<ProcessedImage> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('imagem inválida'));
    el.src = src;
  });
  const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas indisponível');
  ctx.drawImage(img, 0, 0, w, h);
  const removedFraction = removeWhiteBackground(ctx, w, h);
  const out = canvasToPng(canvas);
  return { ...out, removedFraction };
}
