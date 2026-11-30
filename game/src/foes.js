// Musuh: spawn mengikuti siang–malam, AI berburu, dan serangan.
import { FOES, TUNE, WORLD, VIEW } from './config.js';
import { isNight } from './sky.js';
import { nearLitFire, collideBuildings } from './world.js';
import { hurtPlayer } from './player.js';

export function createFoes() {
  return { list: [], spawnTimer: 5, spawnCount: 0 };
}

export function spawnFoe(foes, kind, x, y) {
  const def = FOES[kind];
  const foe = {
    kind, def,
    x, y, hp: def.hp, maxHp: def.hp,
    state: 'wander', dir: Math.random() * Math.PI * 2, dirTimer: 0,
    attackCd: 0, flash: 0, dead: false, wobble: Math.random() * 6,
  };
  foes.list.push(foe);
  return foe;
}

function countKind(foes, kind) {
  return foes.list.filter((e) => !e.dead && e.kind === kind).length;
}

function spawnNearPlayer(g, kind) {
  const p = g.player;
  const a = Math.random() * Math.PI * 2;
  const d = 460 + Math.random() * 160;
  const x = Math.max(40, Math.min(WORLD.width - 40, p.x + Math.cos(a) * d));
  const y = Math.max(40, Math.min(WORLD.height - 40, p.y + Math.sin(a) * d));
  return spawnFoe(g.foes, kind, x, y);
}

export function updateSpawns(g, dt) {
  const foes = g.foes;
  foes.spawnTimer -= dt;
  if (foes.spawnTimer > 0) return;
  foes.spawnTimer = TUNE.spawnEvery;
  const night = isNight(g.sky);
  const day = g.sky.day;
  if (!night) {
    if (countKind(foes, 'boar') < 3) spawnNearPlayer(g, 'boar');
    else if (countKind(foes, 'snake') < 2) spawnNearPlayer(g, 'snake');
  } else {
    if (countKind(foes, 'tiger') < 1) spawnNearPlayer(g, 'tiger');
    else if (day >= 2 && countKind(foes, 'spirit') < 1) spawnNearPlayer(g, 'spirit');
    else if (countKind(foes, 'snake') < 2) spawnNearPlayer(g, 'snake');
  }
  foes.spawnCount++;
}

export function updateFoes(g, dt) {
  const p = g.player;
  const night = isNight(g.sky);
  for (const e of g.foes.list) {
    if (e.dead) continue;
    if (e.flash > 0) e.flash -= dt;
    if (e.attackCd > 0) e.attackCd -= dt;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.hypot(dx, dy);
    const aggro = night ? TUNE.foeNightAggro : TUNE.foeAggro;
    const hunting = e.kind === 'tiger' || e.kind === 'spirit' ? dist < aggro || night : dist < aggro * 0.55;
    const fears = e.def.fearsFire && nearLitFire(g.world, e.x, e.y, TUNE.fireFearRadius + 40);
    if (hunting && !fears) {
      e.state = 'hunt';
      if (dist > 26) {
        e.x += (dx / dist) * e.def.speed * dt;
        e.y += (dy / dist) * e.def.speed * dt;
      }
      if (dist < e.def.radius + 20 && e.attackCd <= 0) {
        e.attackCd = 1.1;
        hurtPlayer(g, e.def.dmg, e.def.name);
      }
    } else if (fears) {
      // Takut api: menjauh dari api unggun terdekat.
      e.state = 'wander';
      const fire = g.world.buildings.find((b) => b.kind === 'api');
      if (fire) {
        const fx = e.x - fire.x;
        const fy = e.y - fire.y;
        const fd = Math.hypot(fx, fy) || 1;
        e.x += (fx / fd) * e.def.speed * 0.7 * dt;
        e.y += (fy / fd) * e.def.speed * 0.7 * dt;
      }
    } else {
      e.state = 'wander';
      e.dirTimer -= dt;
      if (e.dirTimer <= 0) {
        e.dir = Math.random() * Math.PI * 2;
        e.dirTimer = 1.5 + Math.random() * 2.5;
      }
      e.x += Math.cos(e.dir) * e.def.speed * 0.35 * dt;
      e.y += Math.sin(e.dir) * e.def.speed * 0.35 * dt;
    }
    e.x = Math.max(24, Math.min(WORLD.width - 24, e.x));
    e.y = Math.max(24, Math.min(WORLD.height - 24, e.y));
    const r = collideBuildings(g.world, e.x, e.y, e.def.radius, e.def.ghost);
    e.x = r.x;
    e.y = r.y;
  }
  // Singkirkan yang mati — teks melayang sudah mencatatnya.
  g.foes.list = g.foes.list.filter((e) => !e.dead);
}

export function visibleThreats(g, cam) {
  // Musuh yang sedang memburu tapi berada di luar layar — untuk panah tepi.
  const out = [];
  for (const e of g.foes.list) {
    if (e.dead || e.state !== 'hunt') continue;
    const sx = e.x - cam.x;
    const sy = e.y - cam.y;
    if (sx < 0 || sx > VIEW.width || sy < 0 || sy > VIEW.height) out.push(e);
  }
  return out;
}
