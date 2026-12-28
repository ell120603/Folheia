/** Som de papel virando, gerado com WebAudio (mesma receita do catalogo_black). */
let ctx: AudioContext | null = null;

export function playPageSound(): void {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = ctx || new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    const d = 0.6;
    const n = Math.floor(ctx.sampleRate * d);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const x = buf.getChannelData(0);
    for (let i = 0; i < n; i += 1) {
      const t = i / n;
      x[i] = (Math.random() * 2 - 1) * Math.pow(Math.sin(Math.PI * t), 1.6) * (0.5 + 0.5 * Math.random());
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.6;
    filter.frequency.setValueAtTime(900, ctx.currentTime);
    filter.frequency.linearRampToValueAtTime(4500, ctx.currentTime + d);
    const gain = ctx.createGain();
    gain.gain.value = 0.55;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
  } catch {
    // Sem áudio disponível: virar a página em silêncio.
  }
}
