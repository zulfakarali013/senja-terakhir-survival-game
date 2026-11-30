// Siklus siang-malam + cuaca. Satu angka waktu (0..1 per hari) menggerakkan
// fase, tingkat cahaya, dan hujan; dunia membaca file ini, bukan jam dinding.
import { DAY_SECONDS, PHASES } from './config.js';
import { mulberry32 } from './random.js';

export function createDayNight(seed) {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  return {
    // t: 0..1 di dalam satu hari. Mulai pagi hari pertama (t = 0.06).
    t: 0.06,
    day: 1,
    rain: 0, // 0..1 intensitas hujan
    rainTimer: 40,
    fireflies: Array.from({ length: 40 }, () => ({
      x: rng(), y: rng(), s: 0.5 + rng() * 1.5, p: rng() * Math.PI * 2,
    })),
  };
}

export function phaseAt(t) {
  for (const p of PHASES) if (t >= p.from && t < p.to) return p;
  return PHASES[0];
}

export function lightAt(t) {
  const p = phaseAt(t);
  // Interpolasi halus di batas fase senja/fajar.
  if (p.name === 'Senja') {
    const f = (t - p.from) / (p.to - p.from);
    return 1.0 - f * 0.45;
  }
  if (p.name === 'Fajar') {
    const f = (t - p.from) / (p.to - p.from);
    return 0.12 + f * 0.48;
  }
  return p.light;
}

export function isNight(t) {
  return phaseAt(t).name === 'Malam' || phaseAt(t).name === 'Senja';
}

export function updateDayNight(dn, dt) {
  dn.t += dt / DAY_SECONDS;
  if (dn.t >= 1) {
    dn.t -= 1;
    dn.day += 1;
  }
  // Hujan datang dan pergi perlahan.
  dn.rainTimer -= dt;
  if (dn.rainTimer <= 0) {
    dn.rainTimer = 25 + Math.random() * 40;
    dn.rain = dn.rain > 0.3 ? 0 : 0.4 + Math.random() * 0.6;
  }
  for (const f of dn.fireflies) f.p += dt * f.s;
}
