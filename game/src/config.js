// SENJA TERAKHIR — konfigurasi & tuning game (ditulis dari nol untuk entry v2).
// Semua angka gameplay, resep craft, dan jenis musuh tinggal di sini.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2400, height: 1800 };
export const DAY_LENGTH = 150; // detik per hari dalam game
export const TOTAL_DAYS = 3; // menang saat fajar hari ke-4
export const CAMP = { x: 1200, y: 900 }; // pusat perkemahan awal

// ---- sumber daya (8 jenis) ----
export const RESOURCES = {
  kayu: { name: 'Kayu', glyph: '🪵', color: '#c98f4e' },
  batu: { name: 'Batu', glyph: '🪨', color: '#9aa3ad' },
  buah: { name: 'Buah', glyph: '🫐', color: '#7b8cff' },
  jamur: { name: 'Jamur', glyph: '🍄', color: '#e26d5a' },
  daun: { name: 'Daun', glyph: '🍃', color: '#7bc96f' },
  rotan: { name: 'Rotan', glyph: '🪢', color: '#d8b25c' },
  bambu: { name: 'Bambu', glyph: '🎋', color: '#8fd07a' },
  daging: { name: 'Daging', glyph: '🍖', color: '#e08a7a' },
};

// ---- simpul yang bisa dikumpulkan di dunia ----
export const NODE_DEFS = {
  pohon: { yields: 'kayu', hits: 4, glyph: '🌳', radius: 26, bonus: { id: 'daun', every: 3 } },
  batu: { yields: 'batu', hits: 4, glyph: '🪨', radius: 22, bonus: null },
  semak: { yields: 'buah', hits: 3, glyph: '🫐', radius: 20, bonus: null },
  jamur: { yields: 'jamur', hits: 2, glyph: '🍄', radius: 16, bonus: null },
  rotan: { yields: 'rotan', hits: 3, glyph: '🌿', radius: 18, bonus: null },
  bambu: { yields: 'bambu', hits: 3, glyph: '🎋', radius: 18, bonus: null },
};

// ---- resep craft (12) ----
export const RECIPES = [
  { id: 'kapak', name: 'Kapak Batu', glyph: '🪓', cost: { kayu: 3, batu: 2 }, kind: 'tool', desc: 'Tebang 2× cepat, serang +8' },
  { id: 'tombak', name: 'Tombak Rotan', glyph: '🔱', cost: { kayu: 2, batu: 1, rotan: 1 }, kind: 'tool', desc: 'Serang jarak jauh, dmg 26' },
  { id: 'obor', name: 'Obor Daun', glyph: '🔥', cost: { kayu: 1, daun: 1 }, kind: 'tool', desc: 'Cahaya malam di tangan' },
  { id: 'api', name: 'Api Unggun', glyph: '🔥', cost: { kayu: 4, batu: 3 }, kind: 'build', desc: 'Zona aman: hangat + usir harimau' },
  { id: 'pagar', name: 'Pagar Kayu', glyph: '🪵', cost: { kayu: 4 }, kind: 'build', desc: 'Halangi musuh (40 HP)' },
  { id: 'bedeng', name: 'Bedeng Bambu', glyph: '⛺', cost: { bambu: 3, daun: 2 }, kind: 'build', desc: 'Klik untuk tidur sampai fajar' },
  { id: 'perban', name: 'Perban Daun', glyph: '🩹', cost: { daun: 2, rotan: 1 }, kind: 'use', desc: 'Pulihkan 30 HP (tekan E)' },
  { id: 'sup', name: 'Sup Jamur', glyph: '🍲', cost: { jamur: 2, buah: 1 }, kind: 'use', desc: 'Pulihkan 40 lapar (tekan E)' },
  { id: 'dinding', name: 'Dinding Bambu', glyph: '🎍', cost: { bambu: 3, rotan: 1 }, kind: 'build', desc: 'Halangi musuh, kokoh (80 HP)' },
  { id: 'perangkap', name: 'Perangkap Rotan', glyph: '🪤', cost: { kayu: 2, rotan: 2 }, kind: 'build', desc: 'Menangkap babi: +2 daging' },
  { id: 'tas', name: 'Tas Rotan', glyph: '🎒', cost: { rotan: 3, daun: 2 }, kind: 'tool', desc: 'Tumpukan inventaris jadi 99' },
  { id: 'panggang', name: 'Daging Panggang', glyph: '🍖', cost: { daging: 1, kayu: 1 }, kind: 'use', desc: '+60 lapar, +10 HP (tekan E)' },
];

// ---- bangunan yang bisa didirikan ----
export const BUILDINGS = {
  api: { name: 'Api Unggun', glyph: '🔥', radius: 26, hp: 9999 },
  pagar: { name: 'Pagar Kayu', glyph: '🪵', radius: 24, hp: 40 },
  bedeng: { name: 'Bedeng Bambu', glyph: '⛺', radius: 30, hp: 60 },
  dinding: { name: 'Dinding Bambu', glyph: '🎍', radius: 24, hp: 80 },
  perangkap: { name: 'Perangkap Rotan', glyph: '🪤', radius: 20, hp: 20 },
};

// ---- musuh (4 jenis) ----
export const FOES = {
  boar: { name: 'Babi Hutan', glyph: '🐗', hp: 30, dmg: 8, speed: 72, radius: 22, when: 'day', drops: { daging: 2 }, fearsFire: false, ghost: false },
  snake: { name: 'Ular Belang', glyph: '🐍', hp: 20, dmg: 6, speed: 92, radius: 16, when: 'any', drops: {}, fearsFire: false, ghost: false },
  tiger: { name: 'Harimau', glyph: '🐅', hp: 60, dmg: 14, speed: 152, radius: 24, when: 'night', drops: {}, fearsFire: true, ghost: false },
  spirit: { name: 'Penunggu Hutan', glyph: '👻', hp: 80, dmg: 18, speed: 112, radius: 22, when: 'night', drops: {}, fearsFire: false, ghost: true },
};

// ---- skor ----
export function scoreTotal(g) {
  const s = g.score;
  const days = Math.min(g.sky.day, 4) - 1;
  return s.gathered * 5 + s.crafted * 25 + s.built * 40 + s.kills * 30 + days * 100 + (g.screen === 'win' ? 500 : 0);
}

// ---- tuning pemain & dunia ----
export const TUNE = {
  walkSpeed: 205,
  sprintSpeed: 305,
  sprintStamina: 18, // per detik
  staminaRegen: 12,
  gatherRange: 105,
  gatherTick: 0.45, // detik per pukulan kumpul
  attackRange: 120,
  spearRange: 175,
  attackCd: 0.42,
  fistDmg: 10,
  axeDmg: 18,
  spearDmg: 26,
  hungerDrain: 100 / 240, // per detik
  thirstDrain: 100 / 200,
  warmthNightDrain: 100 / 180,
  hpRegen: 1.5,
  hpStarve: 3,
  fireWarmRadius: 210,
  fireLightRadius: 270,
  fireFearRadius: 150,
  foeAggro: 430,
  foeNightAggro: 620,
  spawnEvery: 7,
};
