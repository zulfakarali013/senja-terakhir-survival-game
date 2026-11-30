// Suara sintetis WebAudio — tanpa berkas audio, semua bunyi dibuat dari
// osilator dan noise. Diam sampai gestur pertama pemain (aturan browser).
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur);
}

function noise(dur, vol, low) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = low || 900;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  chop() { noise(0.09, 0.25, 500); tone(140, 0.08, 'triangle', 0.12, 70); },
  pickup() { tone(660, 0.09, 'sine', 0.14, 990); },
  craft() { tone(523, 0.12, 'sine', 0.14); setTimeout(() => tone(784, 0.16, 'sine', 0.14), 90); },
  hurt() { tone(160, 0.2, 'sawtooth', 0.16, 60); noise(0.15, 0.2, 400); },
  eat() { tone(420, 0.08, 'sine', 0.12, 300); setTimeout(() => tone(500, 0.08, 'sine', 0.1, 350), 80); },
  drink() { tone(300, 0.12, 'sine', 0.1, 520); },
  roar() { tone(90, 0.7, 'sawtooth', 0.2, 55); noise(0.6, 0.14, 300); },
  build() { tone(220, 0.1, 'square', 0.1); setTimeout(() => tone(330, 0.14, 'square', 0.1), 100); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'sine', 0.15), i * 130)); },
  lose() { [400, 350, 300, 200].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.13), i * 160)); },
};
