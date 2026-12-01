// Staging screenshot: susun adegan deterministik untuk 4 gambar entri.
// Hanya dipakai lewat ?shot= — permainan normal tidak pernah memanggilnya.
import { WORLD, CAMP, scoreTotal } from './config.js';
import { addItem } from './player.js';
import { spawnFoe } from './foes.js';

function placeCamp(g) {
  g.world.buildings.push(
    { kind: 'api', x: CAMP.x, y: CAMP.y - 40, hp: 9999, maxHp: 9999, radius: 26, lit: true },
    { kind: 'pagar', x: CAMP.x - 70, y: CAMP.y + 40, hp: 40, maxHp: 40, radius: 24 },
    { kind: 'pagar', x: CAMP.x + 70, y: CAMP.y + 40, hp: 40, maxHp: 40, radius: 24 },
    { kind: 'bedeng', x: CAMP.x + 100, y: CAMP.y - 70, hp: 60, maxHp: 60, radius: 30 },
    { kind: 'dinding', x: CAMP.x - 100, y: CAMP.y - 50, hp: 80, maxHp: 80, radius: 24 },
  );
}

function fillPack(g) {
  const p = g.player;
  for (const [id, n] of [['kayu', 5], ['batu', 3], ['buah', 2], ['jamur', 2], ['daun', 3], ['rotan', 2], ['bambu', 4], ['daging', 2]]) {
    addItem(p, id, n);
  }
}

function aimCamera(g) {
  g.camera.x = Math.max(0, Math.min(WORLD.width - 1280, g.player.x - 640));
  g.camera.y = Math.max(0, Math.min(WORLD.height - 720, g.player.y - 360));
}

export function stageShot(name, g) {
  const p = g.player;
  g.frozen = true;
  if (name === 'title') {
    g.screen = 'title';
    return;
  }
  if (name === 'cover') {
    // KLIMAKS PROGRES AKHIR (pola top 5): hari terakhir 3/3, perkemahan lengkap,
    // pemain bertarung di tengah, dua ancaman besar mendekat dari dua sisi.
    g.sky.day = 3;
    g.sky.t = 0.25;
    g.sky.phase = 'day';
    g.sky.light = 1;
    p.x = CAMP.x;
    p.y = CAMP.y + 20;
    p.hasAxe = true;
    // HUD tertekan tapi bertahan: statistik jauh dari penuh, khas ujung permainan.
    p.hp = 52;
    p.hunger = 47;
    p.thirst = 63;
    p.stamina = 58;
    p.warmth = 77;
    p.dir = -1;
    placeCamp(g);
    fillPack(g);
    g.score.gathered = 18;
    g.score.crafted = 6;
    g.score.built = 5;
    g.score.kills = 3;
    // Babi hutan DEKAT di samping api: baru kena satu ayunan kapak (30 - 18 = 12 HP).
    const boar = spawnFoe(g.foes, 'boar', CAMP.x - 100, CAMP.y + 112);
    boar.state = 'wander';
    boar.hp = 12;
    g.floats.push({ text: '-18', x: boar.x + 6, y: boar.y - 56, life: 99, color: '#ffd166' });
    // Harimau memburu dari barat, Penunggu Hutan mendekat dari timur — dua sisi.
    const tiger = spawnFoe(g.foes, 'tiger', CAMP.x - 380, CAMP.y - 40);
    tiger.state = 'hunt';
    const spirit = spawnFoe(g.foes, 'spirit', CAMP.x + 300, CAMP.y + 30);
    spirit.state = 'hunt';
    const snake = spawnFoe(g.foes, 'snake', CAMP.x + 210, CAMP.y + 200);
    snake.state = 'wander';
    g.flags.seenThreat = true;
    g.flags.threatName = 'Babi Hutan';
    g.flags.seenNight = true;
    g.screen = 'playing';
  } else if (name === 'night') {
    g.sky.day = 3;
    g.sky.t = 0.75;
    g.sky.phase = 'night';
    g.sky.light = 0.16;
    p.x = CAMP.x;
    p.y = CAMP.y + 20;
    p.hasAxe = true;
    p.hasTorch = true;
    // Konsisten dengan cover hari 3/3: skor & statistik malam terakhir.
    p.hp = 74;
    p.hunger = 63;
    p.thirst = 70;
    p.stamina = 66;
    p.warmth = 88;
    placeCamp(g);
    fillPack(g);
    g.score.gathered = 18;
    g.score.crafted = 6;
    g.score.built = 5;
    g.score.kills = 3;
    // Ancaman digeser dekat ke tepi cahaya api (radius glow 270) agar terlihat jelas.
    const tiger = spawnFoe(g.foes, 'tiger', CAMP.x + 185, CAMP.y + 105);
    tiger.state = 'hunt';
    const spirit = spawnFoe(g.foes, 'spirit', CAMP.x - 175, CAMP.y + 155);
    spirit.state = 'hunt';
    const snake = spawnFoe(g.foes, 'snake', CAMP.x + 205, CAMP.y + 235);
    snake.state = 'wander';
    // Satu harimau memburu dari luar layar kiri — memamerkan panah ancaman.
    const lurker = spawnFoe(g.foes, 'tiger', 250, 960);
    lurker.state = 'hunt';
    g.flags.seenThreat = true;
    g.flags.threatName = 'Harimau';
    g.flags.seenNight = true;
    g.toasts.push({ text: '🌙 Malam tiba — harimau mengintai di luar cahaya api!', life: 99 });
    g.screen = 'playing';
  } else if (name === 'craft') {
    g.sky.day = 2;
    g.sky.t = 0.3;
    g.sky.phase = 'day';
    g.sky.light = 1;
    p.x = CAMP.x;
    p.y = CAMP.y + 20;
    p.hasAxe = true;
    placeCamp(g);
    fillPack(g);
    g.score.gathered = 6;
    g.score.crafted = 3;
    g.score.built = 4;
    g.score.kills = 1;
    const boar = spawnFoe(g.foes, 'boar', CAMP.x - 180, CAMP.y - 80);
    boar.state = 'wander';
    g.flags.seenThreat = true;
    g.flags.threatName = 'Babi Hutan';
    g.flags.seenNight = true;
    g.screen = 'craft';
  } else if (name === 'win') {
    g.sky.day = 4;
    g.sky.t = 0.06;
    g.sky.phase = 'dawn';
    g.sky.light = 0.62;
    p.x = CAMP.x;
    p.y = CAMP.y + 20;
    p.hp = 100;
    p.hunger = 92;
    p.thirst = 88;
    p.stamina = 96;
    p.warmth = 100;
    placeCamp(g);
    fillPack(g);
    g.score.gathered = 24;
    g.score.crafted = 8;
    g.score.built = 5;
    g.score.kills = 4;
    g.flags.seenThreat = true;
    g.flags.threatName = 'Harimau';
    g.flags.seenNight = true;
    g.screen = 'win';
  }
  g.score.total = scoreTotal(g);
  aimCamera(g);
}
