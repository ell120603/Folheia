import type { SoundStyle } from './types';

/**
 * Sons de virar página, todos sintetizados com WebAudio (sem arquivo externo).
 * `volume` é 0–100 (padrão 70, o nível histórico do som de papel) e
 * `durationScale` acompanha a velocidade da virada (1 = normal).
 */
let ctx: AudioContext | null = null;

function audioCtx(): AudioContext {
  const AC = window.AudioContext
    || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  ctx = ctx || new AC();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

interface NoiseOpts {
  dur: number;
  type: BiquadFilterType;
  freqFrom: number;
  freqTo: number;
  q: number;
  gain: number;
  envelope?: number;
}

function noise(ac: AudioContext, o: NoiseOpts, volume: number) {
  const n = Math.max(1, Math.floor(ac.sampleRate * o.dur));
  const buf = ac.createBuffer(1, n, ac.sampleRate);
  const x = buf.getChannelData(0);
  const env = o.envelope ?? 1.6;
  for (let i = 0; i < n; i += 1) {
    const t = i / n;
    x[i] = (Math.random() * 2 - 1) * Math.pow(Math.sin(Math.PI * t), env) * (0.5 + 0.5 * Math.random());
  }
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = o.type;
  filter.Q.value = o.q;
  filter.frequency.setValueAtTime(o.freqFrom, ac.currentTime);
  filter.frequency.linearRampToValueAtTime(o.freqTo, ac.currentTime + o.dur);
  const gain = ac.createGain();
  gain.gain.value = o.gain * (volume / 70);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

/** Baque grave curto (corpo da folha grossa). */
function thump(ac: AudioContext, volume: number, scale: number) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(120, ac.currentTime);
  osc.frequency.exponentialRampToValueAtTime(55, ac.currentTime + 0.22 * scale);
  gain.gain.setValueAtTime(0.35 * (volume / 70), ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.25 * scale);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + 0.3 * scale);
}

/** Toque cristalino: senoides harmônicas com decaimento longo. */
function bell(ac: AudioContext, volume: number, scale: number) {
  [1568, 2093, 2637].forEach((freq, i) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const dur = (0.9 - i * 0.18) * Math.max(scale, 0.7);
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime((0.16 / (i + 1)) * (volume / 70), ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0005, ac.currentTime + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur + 0.05);
  });
}

export function playPageSound(
  style: SoundStyle = 'papel',
  volume = 70,
  durationScale = 1,
): void {
  if (style === 'nenhum' || volume <= 0) return;
  try {
    const ac = audioCtx();
    const s = Math.min(2, Math.max(0.4, durationScale));
    switch (style) {
      case 'papel-suave':
        noise(ac, { dur: 0.38 * s, type: 'lowpass', freqFrom: 1600, freqTo: 700, q: 0.4, gain: 0.4, envelope: 2 }, volume);
        break;
      case 'cartolina':
        noise(ac, { dur: 0.8 * s, type: 'bandpass', freqFrom: 320, freqTo: 950, q: 1, gain: 0.65, envelope: 1.3 }, volume);
        thump(ac, volume, s);
        break;
      case 'vento':
        noise(ac, { dur: 1.1 * s, type: 'bandpass', freqFrom: 380, freqTo: 1700, q: 2.2, gain: 0.34, envelope: 2.4 }, volume);
        break;
      case 'clique':
        noise(ac, { dur: 0.07 * Math.max(s, 0.7), type: 'highpass', freqFrom: 1800, freqTo: 3200, q: 0.7, gain: 0.5, envelope: 0.6 }, volume);
        break;
      case 'sino':
        bell(ac, volume, s);
        break;
      case 'papel':
      default:
        // Receita original do catalogo_black.
        noise(ac, { dur: 0.6 * s, type: 'bandpass', freqFrom: 900, freqTo: 4500, q: 0.6, gain: 0.55 }, volume);
        break;
    }
  } catch {
    // Sem áudio disponível: virar a página em silêncio.
  }
}
