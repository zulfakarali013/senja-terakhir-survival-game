// Ancaman hutan: 4 makhluk dengan AI sederhana — berkeliaran, memburu,
// melarikan diri — plus spawn yang mengikuti ritme siang-malam.
import { ENEMIES, CAMP } from './config.js';
import { mulberry32, range, dist, clamp } from './random.js';

export function createEnemies(seed) {
  return { list: [], rng: mulberry32(seed ^ 0x51ed), spawnTimer: 6, nightSpawned: false };
}

export function spawnEnemy(mgr, kind, x, y) {
  const def = ENEMIES[kind];
  const e = {
    kind, x, y,
    hp: def.hp, maxHp: def.hp,
    state: 'wander', // wander | hunt | flee | attack
    tx: x, ty: y, retarget: 0,
    attackCd: 0, flash: 0, dead: false,
  };
  mgr.list.push(e);
  return e;
}

function randomPointNear(rng, cx, cy, minR, maxR, w, h) {
  const a = rng() * Math.PI * 2;
  const r = minR + rng() * (maxR - minR);
  return {
    x: clamp(cx + Math.cos(a) * r, 40, w - 40),
    y: clamp(cy + Math.sin(a) * r, 40, h - 40),
  };
}

// Spawn berkala: siang babi/ular, malam harimau/penunggu. Makin malam hari,
// makin sering — hari ke-3 paling berbahaya.
export function updateSpawns(mgr, dt, t, day, player, worldW, worldH, litFires) {
  mgr.spawnTimer -= dt;
  const night = t >= 0.55 && t < 0.92;
  const cap = night ? 3 + day : 3;
  if (mgr.spawnTimer <= 0 && mgr.list.filter((e) => !e.dead).length < cap) {
    mgr.spawnTimer = night ? Math.max(6, 14 - day * 2) : 16;
    const roll = mgr.rng();
    let kind;
    if (night) kind = roll < 0.45 ? 'tiger' : roll < 0.8 ? 'spirit' : 'snake';
    else kind = roll < 0.55 ? 'boar' : 'snake';
    const pt = randomPointNear(mgr.rng, player.x, player.y, 520, 780, worldW, worldH);
    spawnEnemy(mgr, kind, pt.x, pt.y);
  }
}

function fireAt(world, x, y) {
  return world.structures.some((s) => s.kind === 'fire' && s.lit && dist(s.x, s.y, x, y) < 230);
}

export function updateEnemies(mgr, dt, player, world, t) {
  const night = t >= 0.55 && t < 0.92;
  for (const e of mgr.list) {
    if (e.dead) continue;
    const def = ENEMIES[e.kind];
    e.attackCd = Math.max(0, e.attackCd - dt);
    e.flash = Math.max(0, e.flash - dt);
    const d = dist(e.x, e.y, player.x, player.y);
    const nearFire = fireAt(world, e.x, e.y);
    const hasTorch = player.equipped === 'obor';
    // Harimau & penunggu takut api: menjauh dari cahaya api/obor.
    const afraid = (e.kind === 'tiger' || e.kind === 'spirit') && (nearFire || (hasTorch && d < 170));
    if (e.hp < def.hp * 0.25 && e.kind === 'boar') e.state = 'flee';
    else if (afraid) e.state = 'flee';
    else if (d < 420 && (e.kind === 'tiger' || e.kind === 'spirit' || d < 200)) e.state = 'hunt';
    else if (e.state === 'hunt' && d > 520) e.state = 'wander';
    else if (e.state === 'flee' && d > 480 && !afraid) e.state = 'wander';

    let mx = 0, my = 0;
    if (e.state === 'hunt') {
      mx = player.x - e.x; my = player.y - e.y;
    } else if (e.state === 'flee') {
      mx = e.x - player.x; my = e.y - player.y;
      if (nearFire) { mx = e.x - 1200; my = e.y - 900; }
    } else {
      e.retarget -= dt;
      if (e.retarget <= 0) {
        e.retarget = 2 + mgr.rng() * 3;
        const pt = randomPointNear(mgr.rng, e.x, e.y, 40, 200, 2400, 1800);
        e.tx = pt.x; e.ty = pt.y;
      }
      mx = e.tx - e.x; my = e.ty - e.y;
      if (Math.hypot(mx, my) < 12) { mx = 0; my = 0; }
    }
    const len = Math.hypot(mx, my) || 1;
    const sp = def.speed * (e.state === 'hunt' ? 1 : 0.55);
    e.x = clamp(e.x + (mx / len) * sp * dt, 24, 2376);
    e.y = clamp(e.y + (my / len) * sp * dt, 24, 1776);
    // Serang bila menempel pemain.
    if (d < def.radius + 20 && e.attackCd <= 0) {
      e.attackCd = 1.1;
      e.lastHit = { dmg: def.damage, kind: e.kind };
    }
  }
  mgr.list = mgr.list.filter((e) => !e.dead);
}

export function damageEnemy(mgr, e, dmg) {
  e.hp -= dmg;
  e.flash = 0.18;
  if (e.hp <= 0) {
    e.dead = true;
    return true;
  }
  return false;
}

export function visibleEnemies(mgr, cam, viewW, viewH) {
  return mgr.list.filter(
    (e) => !e.dead && e.x > cam.x - 40 && e.x < cam.x + viewW + 40 && e.y > cam.y - 40 && e.y < cam.y + viewH + 40,
  );
}
