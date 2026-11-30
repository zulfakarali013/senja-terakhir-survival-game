// Pemain: gerak, statistik hidup, inventaris, kumpul, dan serang.
import { WORLD, CAMP, TUNE, NODE_DEFS, RESOURCES } from './config.js';
import { nearestNode, nearestBuilding, removeNode, nearLitFire, collideBuildings, insideRiver } from './world.js';
import { isNight } from './sky.js';

export const STACK_LIMIT = 9;

export function createPlayer() {
  return {
    x: CAMP.x, y: CAMP.y, dir: 1, moving: false, sprinting: false,
    hp: 100, hunger: 100, thirst: 100, stamina: 100, warmth: 100,
    inv: [], // 8 slot: { id, n }
    selected: 0,
    hasAxe: false, hasSpear: false, hasTorch: false, hasBag: false,
    gatherTarget: null, gatherProg: 0, gatherTicks: 0,
    attackCd: 0, hurtCd: 0,
  };
}

export function addItem(p, id, n) {
  const limit = p.hasBag ? 99 : STACK_LIMIT;
  let left = n;
  for (const slot of p.inv) {
    if (slot.id === id && slot.n < limit) {
      const take = Math.min(limit - slot.n, left);
      slot.n += take;
      left -= take;
    }
  }
  while (left > 0 && p.inv.length < 8) {
    const take = Math.min(limit, left);
    p.inv.push({ id, n: take });
    left -= take;
  }
  return left === 0;
}

export function countItem(p, id) {
  let n = 0;
  for (const s of p.inv) if (s.id === id) n += s.n;
  return n;
}

export function takeItem(p, id, n) {
  let left = n;
  for (let i = p.inv.length - 1; i >= 0 && left > 0; i--) {
    const s = p.inv[i];
    if (s.id !== id) continue;
    const take = Math.min(s.n, left);
    s.n -= take;
    left -= take;
    if (s.n === 0) p.inv.splice(i, 1);
  }
  return left === 0;
}

export function selectedItem(p) {
  return p.inv[p.selected] ?? null;
}

// ---- gerak ----
export function updateMovement(p, keys, dt) {
  let mx = 0;
  let my = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
  const wantSprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  p.sprinting = wantSprint && p.stamina > 1 && (mx !== 0 || my !== 0);
  const speed = p.sprinting ? TUNE.sprintSpeed : TUNE.walkSpeed;
  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    p.x += (mx / len) * speed * dt;
    p.y += (my / len) * speed * dt;
    p.dir = mx !== 0 ? Math.sign(mx) : p.dir;
    p.moving = true;
    p.gatherTarget = null; // bergerak membatalkan kumpul
    if (p.sprinting) p.stamina = Math.max(0, p.stamina - TUNE.sprintStamina * dt);
  } else {
    p.moving = false;
  }
  p.x = Math.max(24, Math.min(WORLD.width - 24, p.x));
  p.y = Math.max(24, Math.min(WORLD.height - 24, p.y));
}

// ---- statistik hidup ----
export function drainStats(g, dt) {
  const p = g.player;
  const night = isNight(g.sky);
  p.hunger = Math.max(0, p.hunger - TUNE.hungerDrain * dt);
  p.thirst = Math.max(0, p.thirst - TUNE.thirstDrain * dt);
  if (!p.moving || !p.sprinting) p.stamina = Math.min(100, p.stamina + TUNE.staminaRegen * dt);
  const warm = nearLitFire(g.world, p.x, p.y, TUNE.fireWarmRadius) || p.hasTorch || !night;
  if (warm) p.warmth = Math.min(100, p.warmth + 6 * dt);
  else p.warmth = Math.max(0, p.warmth - TUNE.warmthNightDrain * dt);
  const fed = p.hunger > 30 && p.thirst > 30 && p.warmth > 25;
  if (fed && p.hp < 100) p.hp = Math.min(100, p.hp + TUNE.hpRegen * dt);
  if (p.hunger <= 0) p.hp -= TUNE.hpStarve * dt;
  if (p.thirst <= 0) p.hp -= TUNE.hpStarve * dt;
  if (p.warmth <= 0) p.hp -= 2 * dt;
  // Mati karena alam (bukan musuh): layar kalah dengan penyebabnya.
  if (p.hp <= 0) {
    p.hp = 0;
    g.deathCause = p.hunger <= 0 ? 'Kelaparan di hutan' : p.thirst <= 0 ? 'Kehausan di hutan' : p.warmth <= 0 ? 'Kedinginan di malam hari' : 'Kelelahan';
    g.screen = 'lose';
  }
  if (p.hurtCd > 0) p.hurtCd -= dt;
  if (p.attackCd > 0) p.attackCd -= dt;
}

export function hurtPlayer(g, dmg, cause) {
  const p = g.player;
  if (p.hurtCd > 0 || g.screen !== 'playing') return;
  p.hp -= dmg;
  p.hurtCd = 0.7;
  g.floats.push({ x: p.x, y: p.y - 34, text: `-${dmg} HP`, color: '#ff6b5e', life: 1 });
  if (p.hp <= 0) {
    p.hp = 0;
    g.deathCause = cause;
    g.screen = 'lose';
  }
}

// ---- kumpul ----
export function tryGather(g, wx, wy) {
  const p = g.player;
  const node = nearestNode(g.world, wx, wy, 60);
  if (!node) {
    // Klik bangunan bedeng = tidur sampai fajar.
    const bed = nearestBuilding(g.world, wx, wy, 70, 'bedeng');
    if (bed) sleepTillDawn(g);
    return;
  }
  const dx = node.x - p.x;
  const dy = node.y - p.y;
  if (dx * dx + dy * dy > TUNE.gatherRange * TUNE.gatherRange) {
    g.floats.push({ x: p.x, y: p.y - 30, text: 'Terlalu jauh!', color: '#ff9a8a', life: 0.8 });
    return;
  }
  p.gatherTarget = node;
  p.gatherProg = 0;
}

export function updateGather(g, dt) {
  const p = g.player;
  const node = p.gatherTarget;
  if (!node || !g.world.nodes.includes(node)) {
    p.gatherTarget = null;
    return;
  }
  const dx = node.x - p.x;
  const dy = node.y - p.y;
  if (dx * dx + dy * dy > TUNE.gatherRange * TUNE.gatherRange) {
    p.gatherTarget = null;
    return;
  }
  const tick = TUNE.gatherTick * (p.hasAxe ? 0.5 : 1);
  p.gatherProg += dt / tick;
  if (p.gatherProg >= 1) {
    p.gatherProg = 0;
    p.gatherTicks++;
    const def = NODE_DEFS[node.kind];
    node.hits--;
    node.hitsDone++;
    const got = addItem(p, def.yields, 1);
    g.score.gathered++;
    g.flags.gathered = true;
    g.floats.push({ x: node.x, y: node.y - 30, text: got ? `+1 ${RESOURCES[def.yields].glyph}` : 'Tas penuh!', color: got ? '#ffd166' : '#ff6b5e', life: 0.9 });
    if (def.bonus && node.hitsDone % def.bonus.every === 0) addItem(p, def.bonus.id, 1);
    if (node.hits <= 0) {
      removeNode(g.world, node);
      p.gatherTarget = null;
      g.floats.push({ x: node.x, y: node.y - 48, text: 'Habis!', color: '#c9d1d9', life: 0.8 });
    }
  }
}

// ---- serang ----
export function tryAttack(g, wx, wy) {
  const p = g.player;
  if (p.attackCd > 0) return;
  const range = p.hasSpear ? TUNE.spearRange : TUNE.attackRange;
  let best = null;
  let bestD = 42 * 42; // musuh harus dekat dengan titik klik
  for (const e of g.foes.list) {
    if (e.dead) continue;
    const dx = e.x - wx;
    const dy = e.y - wy;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  if (!best) return;
  // …dan dalam jangkauan senjata pemain.
  const pdx = best.x - p.x;
  const pdy = best.y - p.y;
  if (pdx * pdx + pdy * pdy > range * range) {
    g.floats.push({ x: p.x, y: p.y - 30, text: 'Terlalu jauh!', color: '#ff9a8a', life: 0.8 });
    return;
  }
  const dmg = p.hasSpear ? TUNE.spearDmg : p.hasAxe ? TUNE.axeDmg : TUNE.fistDmg;
  best.hp -= dmg;
  best.flash = 0.18;
  const dx = best.x - p.x;
  const dy = best.y - p.y;
  const d = Math.hypot(dx, dy) || 1;
  best.x += (dx / d) * 14;
  best.y += (dy / d) * 14;
  p.attackCd = TUNE.attackCd;
  g.floats.push({ x: best.x, y: best.y - 30, text: `-${dmg}`, color: '#ffe066', life: 0.8 });
  if (best.hp <= 0) killFoe(g, best);
}

export function killFoe(g, foe) {
  foe.dead = true;
  g.score.kills++;
  const def = foe.def;
  if (def.drops.daging) {
    addItem(g.player, 'daging', def.drops.daging);
    g.floats.push({ x: foe.x, y: foe.y - 46, text: `+${def.drops.daging} 🍖`, color: '#ffd166', life: 1.2 });
  }
  g.floats.push({ x: foe.x, y: foe.y - 26, text: `${def.name} tumbang!`, color: '#8affc1', life: 1.2 });
}

// ---- tidur & minum ----
export function sleepTillDawn(g) {
  const p = g.player;
  g.sky.t = 0.06;
  g.sky.day += 1;
  g.sky.phase = 'day';
  g.sky.light = 1;
  p.stamina = 100;
  p.hp = Math.min(100, p.hp + 15);
  p.hunger = Math.max(0, p.hunger - 15);
  p.thirst = Math.max(0, p.thirst - 15);
  g.toast('😴 Kamu tidur sampai fajar. Stamina pulih, perut lapar.');
  g.floats.push({ x: p.x, y: p.y - 40, text: 'Tidur nyenyak…', color: '#8affc1', life: 1.4 });
}

export function drinkRiver(g) {
  const p = g.player;
  if (!insideRiver(p.x, g.world.river)) return false;
  p.thirst = Math.min(100, p.thirst + 40);
  g.toast('💧 Kamu minum air sungai. Haus -40.');
  return true;
}

export function useSelected(g) {
  const p = g.player;
  const item = selectedItem(p);
  if (!item) return;
  if (item.id === 'perban') {
    if (takeItem(p, 'perban', 1)) {
      p.hp = Math.min(100, p.hp + 30);
      g.toast('🩹 Perban dipakai: +30 HP.');
    }
  } else if (item.id === 'sup') {
    if (takeItem(p, 'sup', 1)) {
      p.hunger = Math.min(100, p.hunger + 40);
      g.toast('🍲 Sup jamur: +40 lapar.');
    }
  } else if (item.id === 'panggang') {
    if (takeItem(p, 'panggang', 1)) {
      p.hunger = Math.min(100, p.hunger + 60);
      p.hp = Math.min(100, p.hp + 10);
      g.toast('🍖 Daging panggang: +60 lapar, +10 HP.');
    }
  }
}

export function collidePlayer(g) {
  const p = g.player;
  const r = collideBuildings(g.world, p.x, p.y, 18);
  p.x = r.x;
  p.y = r.y;
}
