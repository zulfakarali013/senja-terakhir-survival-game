// Siklus siang–malam: waktu, fase, cahaya, dan cuaca ringan.
import { DAY_LENGTH } from './config.js';

export function createSky(day = 1, t = 0.08) {
  return { day, t, phase: 'day', light: 1, rain: 0 };
}

// t: 0.00–0.05 fajar, 0.05–0.45 siang, 0.45–0.55 senja, 0.55–0.95 malam, 0.95–1.00 fajar
export function phaseOf(t) {
  if (t < 0.05 || t >= 0.95) return 'dawn';
  if (t < 0.45) return 'day';
  if (t < 0.55) return 'dusk';
  return 'night';
}

export function lightOf(phase, t) {
  if (phase === 'day') return 1;
  if (phase === 'dawn') return 0.62;
  if (phase === 'dusk') return 0.55;
  return 0.16; // malam: nyaris gelap, hanya cahaya api & obor
}

export function phaseName(phase) {
  return { dawn: 'FAJAR', day: 'SIANG', dusk: 'SENJA', night: 'MALAM' }[phase];
}

export function updateSky(sky, dt, rng) {
  sky.t += dt / DAY_LENGTH;
  if (sky.t >= 1) {
    sky.t -= 1;
    sky.day += 1;
  }
  const next = phaseOf(sky.t);
  if (next !== sky.phase) {
    sky.phase = next;
    // Hujan gerimis sesekali di siang/senja (visual + hangat sedikit turun).
    if ((next === 'day' || next === 'dusk') && rng.chance(0.35)) sky.rain = rng.range(0.3, 0.7);
    else sky.rain = 0;
  }
  sky.light = lightOf(sky.phase, sky.t);
}

export function isNight(sky) {
  return sky.phase === 'night';
}
