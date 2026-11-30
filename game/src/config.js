// SENJA TERAKHIR — tuning, world constants, items, recipes and enemy stats.
// One file, one job: every number the game balances on lives here so the
// other files read names, not magic numbers.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2400, height: 1800 };
export const CAMP = { x: 1200, y: 900, radius: 260 };

// One full day: 75 s siang, 12 s senja, 60 s malam, 13 s fajar = 160 s.
// Bertahan 3 hari 3 malam = 480 s permainan untuk menang.
export const DAY_SECONDS = 160;
export const PHASES = [
  { name: 'Siang', from: 0.0, to: 0.47, light: 1.0 },
  { name: 'Senja', from: 0.47, to: 0.55, light: 0.55 },
  { name: 'Malam', from: 0.55, to: 0.92, light: 0.12 },
  { name: 'Fajar', from: 0.92, to: 1.0, light: 0.6 },
];
export const DAYS_TO_WIN = 3;

export const PLAYER = {
  radius: 18,
  walk: 150,
  sprint: 225,
  gatherRange: 100,
  attackRange: 78,
  chopSeconds: 0.85,
  handDamage: 5,
};

// Item catalogue: id -> { name, icon (drawn glyph), color, food, water, heal, desc }
export const ITEMS = {
  kayu: { name: 'Kayu', glyph: '🪵', color: '#8a5a2b', desc: 'Bahan bangunan & api' },
  batu: { name: 'Batu', glyph: '🪨', color: '#8d8d94', desc: 'Bahan alat & api unggun' },
  buah: { name: 'Buah Hutan', glyph: '🫐', color: '#c94f6d', food: 18, desc: 'Makan: +18 lapar' },
  jamur: { name: 'Jamur', glyph: '🍄', color: '#d8cfc0', food: 10, desc: 'Makan: +10 lapar' },
  daun: { name: 'Daun', glyph: '🍃', color: '#5da24a', desc: 'Bahan alas & obat' },
  rotan: { name: 'Rotan', glyph: '➰', color: '#b08d4f', desc: 'Tali serat untuk craft' },
  bambu: { name: 'Bambu', glyph: '🎋', color: '#7fae4c', desc: 'Bahan tombak & wadah' },
  daging: { name: 'Daging Mentah', glyph: '🥩', color: '#b0503c', desc: 'Masak di api unggun' },
  dagingPanggang: { name: 'Daging Panggang', glyph: '🍖', color: '#a0622d', food: 38, desc: 'Makan: +38 lapar' },
  obatHerbal: { name: 'Obat Herbal', glyph: '🌿', color: '#4f9d69', heal: 30, desc: 'Pakai: +30 health' },
  perban: { name: 'Perban Daun', glyph: '🩹', color: '#cfd6c2', heal: 15, desc: 'Pakai: +15 health' },
  kapak: { name: 'Kapak Kayu', glyph: '🪓', color: '#9c6b30', tool: true, damage: 12, desc: 'Tebang 2x lebih cepat' },
  tombak: { name: 'Tombak Bambu', glyph: '🔱', color: '#c8b06a', tool: true, damage: 20, desc: 'Senjata: 20 damage' },
  obor: { name: 'Obor', glyph: '🔥', color: '#e07830', tool: true, desc: 'Cahaya berjalan di malam' },
  perisai: { name: 'Perisai Kayu', glyph: '🛡️', color: '#7a5c33', tool: true, desc: 'Menahan 1 serangan' },
  flask: { name: 'Kantong Air', glyph: '🧴', color: '#4f8fb0', water: 40, desc: 'Minum: +40 haus, di mana saja' },
};

// Craft recipes: 12 of them. cost: {item: count}. build: structure id or null.
export const RECIPES = [
  { id: 'kapak', name: 'Kapak Kayu', cost: { kayu: 3, batu: 2 }, desc: 'Tebang 2x cepat · 12 dmg' },
  { id: 'tombak', name: 'Tombak Bambu', cost: { bambu: 2, batu: 1 }, desc: 'Senjata tajam · 20 dmg' },
  { id: 'obor', name: 'Obor', cost: { kayu: 1, rotan: 1 }, desc: 'Cahaya berjalan di malam' },
  { id: 'perisai', name: 'Perisai Kayu', cost: { kayu: 4 }, desc: 'Menahan 1 serangan musuh' },
  { id: 'flask', name: 'Kantong Air Bambu', cost: { bambu: 1, rotan: 1 }, desc: 'Bawa air sungai, minum di mana saja' },
  { id: 'obatHerbal', name: 'Obat Herbal', cost: { jamur: 2, daun: 1 }, desc: 'Pakai: +30 health' },
  { id: 'perban', name: 'Perban Daun', cost: { daun: 2, rotan: 1 }, desc: 'Pakai: +15 health' },
  { id: 'dagingPanggang', name: 'Daging Panggang', cost: { daging: 1 }, needsFire: true, desc: 'Masak di api unggun · +38 lapar' },
  { id: 'apiUnggun', name: 'Api Unggun', cost: { kayu: 5, batu: 3 }, build: 'fire', desc: 'Zona aman: cahaya + hangat + masak' },
  { id: 'pagarDuri', name: 'Pagar Duri', cost: { kayu: 4, rotan: 2 }, build: 'fence', desc: 'Menahan harimau & babi' },
  { id: 'tempatTidur', name: 'Tempat Tidur Daun', cost: { daun: 6, kayu: 2 }, build: 'bed', desc: 'Istirahat: pulih stamina & health' },
  { id: 'jerat', name: 'Perangkap Jerat', cost: { rotan: 2, kayu: 1 }, build: 'snare', desc: 'Menangkap babi, panen daging' },
];

// Enemy catalogue: 4 ancaman hutan.
export const ENEMIES = {
  boar: { name: 'Babi Hutan', hp: 30, damage: 8, speed: 72, radius: 20, color: '#6b4a2f', glyph: '🐗', active: 'day', drops: { daging: 2 }, score: 20 },
  snake: { name: 'Ular Belang', hp: 10, damage: 6, speed: 95, radius: 12, color: '#3f7a3a', glyph: '🐍', active: 'both', drops: {}, score: 15 },
  tiger: { name: 'Harimau', hp: 60, damage: 18, speed: 152, radius: 26, color: '#c47b28', glyph: '🐅', active: 'night', drops: {}, score: 60 },
  spirit: { name: 'Penunggu Hutan', hp: 40, damage: 12, speed: 112, radius: 22, color: '#7a6bb0', glyph: '👻', active: 'night', drops: {}, score: 50 },
};

// Resource nodes the player gathers from.
export const NODES = {
  tree: { name: 'Pohon Meranti', yields: { kayu: 3, daun: 1 }, hits: 3, color: '#2f6b2a', radius: 26 },
  rock: { name: 'Batu Sungai', yields: { batu: 3 }, hits: 3, color: '#7d7d84', radius: 22 },
  berry: { name: 'Semak Buah', yields: { buah: 3 }, hits: 2, color: '#a03a5c', radius: 20 },
  mushroom: { name: 'Jamur', yields: { jamur: 2 }, hits: 1, color: '#d8cfc0', radius: 14 },
  vine: { name: 'Rotan', yields: { rotan: 2 }, hits: 2, color: '#8a6d3b', radius: 18 },
  bamboo: { name: 'Rumpun Bambu', yields: { bambu: 3 }, hits: 3, color: '#6f9e3e', radius: 22 },
};

// Fixed hotbar order for the 8 inventory slots.
export const HOTBAR = ['kayu', 'batu', 'buah', 'jamur', 'dagingPanggang', 'obatHerbal', 'perban', 'flask'];
