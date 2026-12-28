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

export interface ProcessedImage { dataUrl: string; w: number; h: number; }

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
 * Remove fundo branco: pixels quase brancos e pouco saturados viram
 * transparentes, com transição suave na borda (sem serrilhado duro).
 * Regra do produto: modelo/tema pronto pede imagem sem fundo; foto que
 * já vem com fundo próprio vai no modo "foto na página toda".
 */
function removeWhiteBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i]; const g = px[i + 1]; const b = px[i + 2];
    const min = Math.min(r, g, b);
    const max = Math.max(r, g, b);
    if (max - min > 22) continue; // cor de verdade, não é fundo branco
    if (min >= 246) px[i + 3] = 0;
    else if (min > 222) px[i + 3] = Math.round(px[i + 3] * (246 - min) / 24);
  }
  ctx.putImageData(data, 0, 0);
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
  if (opts?.removeWhite) removeWhiteBackground(ctx, w, h);
  const isPng = file.type === 'image/png' || opts?.removeWhite;
  return { dataUrl: isPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.85), w, h };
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
    removeWhiteBackground(ctx, W, H);
    return { dataUrl: canvas.toDataURL('image/png'), w: W, h: H };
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
