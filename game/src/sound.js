// Suara synth WebAudio — tanpa file audio, semua nada dibuat di tempat.
let ctx = null;

function ac() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0) {
  const c = ac();
  if (!c) return;
  try {
    if (c.state === 'suspended') void c.resume();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur);
  } catch {
    // Headless / tanpa audio: diam saja.
  }
}

export const sfx = {
  chop() { tone(180, 0.09, 'square', 0.07, -60); },
  pickup() { tone(660, 0.1, 'sine', 0.1, 220); },
  hit() { tone(140, 0.12, 'sawtooth', 0.1, -50); },
  craft() { tone(520, 0.12, 'triangle', 0.1, 260); tone(780, 0.14, 'triangle', 0.08, 0); },
  build() { tone(300, 0.15, 'triangle', 0.1, 180); },
  hurt() { tone(110, 0.2, 'sawtooth', 0.12, -40); },
  night() { tone(220, 0.5, 'sine', 0.07, -90); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.1), i * 130)); },
  lose() { [330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.09), i * 170)); },
};
