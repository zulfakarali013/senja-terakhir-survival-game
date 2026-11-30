// Pemain: posisi, statistik hidup (health/hunger/thirst/stamina/warmth),
// inventaris, dan semua aksi (bergerak, mengumpulkan, menyerang, makan,
// minum, istirahat). Satu-satunya tempat statistik berubah.
import { PLAYER, WORLD, CAMP, ITEMS, NODES } from './config.js';
import { clamp, dist } from './random.js';

export function createPlayer() {
  return {
    x: CAMP.x, y: CAMP.y + 70,
    vx: 0, vy: 0,
    face: 1, // 1 kanan, -1 kiri
    health: 100, hunger: 100, thirst: 100, stamina: 100, warmth: 100,
    inv: { kayu: 0, batu: 0, buah: 2, jamur: 0, daun: 0, rotan: 0, bambu: 0, daging: 0 },
    tools: {}, // kapak/tombak/obor/perisai/flask/obatHerbal/perban/dagingPanggang
    equipped: null,
    gatherTarget: null, gatherProgress: 0,
    attackCooldown: 0, hurtCooldown: 0, venom: 0,
    moving: false, sprinting: false,
    gathered: 0, crafted: 0, built: 0, kills: 0, cooked: 0,
  };
}

export function inventoryCount(p, id) {
  return (p.inv[id] ?? 0) + (p.tools[id] ?? 0);
}

export function addItem(p, id, n) {
  if (ITEMS[id].tool) p.tools[id] = (p.tools[id] ?? 0) + n;
  else p.inv[id] = (p.inv[id] ?? 0) + n;
}

export function takeItem(p, id, n) {
  if (ITEMS[id].tool) {
    p.tools[id] = Math.max(0, (p.tools[id] ?? 0) - n);
    if (p.tools[id] === 0) delete p.tools[id];
  } else {
    p.inv[id] = Math.max(0, (p.inv[id] ?? 0) - n);
    if (p.inv[id] === 0) delete p.inv[id];
  }
}

export function hasItems(p, cost) {
  return Object.entries(cost).every(([id, n]) => inventoryCount(p, id) >= n);
}

export function damageOf(p) {
  if (p.equipped === 'tombak') return 20;
  if (p.equipped === 'kapak') return 12;
  return PLAYER.handDamage;
}

export function movePlayer(p, input, dt, world) {
  const sprint = input.sprint && p.stamina > 1 && (input.x !== 0 || input.y !== 0);
  const speed = sprint ? PLAYER.sprint : PLAYER.walk;
  const len = Math.hypot(input.x, input.y) || 1;
  p.vx = (input.x / len) * speed;
  p.vy = (input.y / len) * speed;
  p.moving = input.x !== 0 || input.y !== 0;
  p.sprinting = sprint;
  if (input.x !== 0) p.face = input.x > 0 ? 1 : -1;
  let nx = clamp(p.x + p.vx * dt, 24, WORLD.width - 24);
  let ny = clamp(p.y + p.vy * dt, 24, WORLD.height - 24);
  // Pagar menghalangi jalan (kecuali pemiliknya lewat celah: pagar hanya
  // menghalangi musuh; pemain bisa melangkahinya pelan).
  p.x = nx; p.y = ny;
  if (sprint) p.stamina = Math.max(0, p.stamina - 14 * dt);
  else p.stamina = Math.min(100, p.stamina + 6 * dt);
}

// Statistik menurun seiring waktu; kembali lewat makan/minum/api/istirahat.
export function drainStats(p, dt, night, nearFire, inRain) {
  p.hunger = Math.max(0, p.hunger - 0.55 * dt);
  p.thirst = Math.max(0, p.thirst - 0.7 * dt);
  if (night) {
    p.warmth = Math.max(0, p.warmth - (nearFire ? -6 : 2.2) * dt);
    if (inRain) p.warmth = Math.max(0, p.warmth - 1.2 * dt);
  } else {
    p.warmth = Math.min(100, p.warmth + (nearFire ? 8 : 2) * dt);
  }
  if (p.hunger <= 0) p.health = Math.max(0, p.health - 2.5 * dt);
  if (p.thirst <= 0) p.health = Math.max(0, p.health - 3.5 * dt);
  if (p.warmth <= 0) p.health = Math.max(0, p.health - 3 * dt);
  if (p.venom > 0) {
    p.venom -= dt;
    p.health = Math.max(0, p.health - 1.5 * dt);
  }
  p.attackCooldown = Math.max(0, p.attackCooldown - dt);
  p.hurtCooldown = Math.max(0, p.hurtCooldown - dt);
}

export function hurtPlayer(p, dmg, cause) {
  if (p.hurtCooldown > 0) return 0;
  if (p.tools.perisai) {
    delete p.tools.perisai;
    if (p.equipped === 'perisai') p.equipped = null;
    p.hurtCooldown = 0.9;
    return 0; // perisai menahan satu serangan penuh
  }
  p.health = Math.max(0, p.health - dmg);
  p.hurtCooldown = 0.9;
  return dmg;
}

export function useConsumable(p, id) {
  const def = ITEMS[id];
  if (!def || inventoryCount(p, id) <= 0) return false;
  if (def.food && p.hunger >= 100 && id !== 'dagingPanggang') return false;
  takeItem(p, id, 1);
  if (def.food) p.hunger = Math.min(100, p.hunger + def.food);
  if (def.water) p.thirst = Math.min(100, p.thirst + def.water);
  if (def.heal) p.health = Math.min(100, p.health + def.heal);
  return true;
}

// Menebang/mengumpulkan node terdekat; butuh beberapa pukulan.
export function gatherTick(p, node, dt) {
  const rate = p.equipped === 'kapak' ? 2 : 1;
  p.gatherTarget = node;
  p.gatherProgress += dt * rate;
  if (p.gatherProgress >= PLAYER.chopSeconds) {
    p.gatherProgress = 0;
    node.hitsLeft -= 1;
    if (node.hitsLeft <= 0) {
      node.respawn = 45;
      const yields = NODES[node.kind].yields;
      for (const [id, n] of Object.entries(yields)) {
        addItem(p, id, n);
        p.gathered += n;
      }
      p.gatherTarget = null;
      return yields;
    }
  }
  return null;
}

export function stopGather(p) {
  p.gatherTarget = null;
  p.gatherProgress = 0;
}
