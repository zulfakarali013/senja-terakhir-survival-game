// Dunia hutan: generasi deterministik (seeded) — tanah, sungai, pepohonan,
// semak, batu, jamur, rotan, bambu — plus struktur yang pemain bangun
// (api unggun, pagar duri, tempat tidur, jerat).
import { WORLD, CAMP, NODES } from './config.js';
import { mulberry32, range, pick } from './random.js';

const NODE_COUNTS = { tree: 46, rock: 22, berry: 18, mushroom: 16, vine: 14, bamboo: 12 };

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    nodes: [],
    structures: [],
    decor: [],
    // Sungai vertikal di sisi timur (x ~ 2050), tempat minum.
    river: { x: 2040, width: 130 },
  };
  // Hiasan tanah: bercak rumput, bunga, daun kering — posisi dari seed.
  for (let i = 0; i < 420; i++) {
    world.decor.push({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height,
      kind: pick(rng, ['grass', 'grass', 'flower', 'leaf', 'pebble']),
      s: 0.6 + rng() * 1.4,
      a: rng() * Math.PI * 2,
    });
  }
  const farFromCamp = (x, y, pad) => {
    const d = Math.hypot(x - CAMP.x, y - CAMP.y);
    return d > CAMP.radius + pad;
  };
  const farFromRiver = (x, pad) => Math.abs(x - world.river.x) > world.river.width / 2 + pad;
  for (const [kind, count] of Object.entries(NODE_COUNTS)) {
    for (let i = 0; i < count; i++) {
      let x = 0, y = 0, ok = false;
      for (let tries = 0; tries < 20 && !ok; tries++) {
        x = 60 + rng() * (WORLD.width - 120);
        y = 60 + rng() * (WORLD.height - 120);
        ok = farFromCamp(x, y, 40) && farFromRiver(x, 30);
      }
      if (!ok) continue;
      world.nodes.push({
        id: world.nodes.length, kind,
        x, y,
        hitsLeft: NODES[kind].hits,
        maxHits: NODES[kind].hits,
        respawn: 0,
        sway: rng() * Math.PI * 2,
      });
    }
  }
  return world;
}

// Struktur yang sudah ada sejak awal: lingkaran batu perkemahan (kosmetik)
// dan satu api unggun PADAM yang menunggu dinyalakan dengan craft.
export function seedCampStructures(world) {
  world.structures.push({
    id: 0, kind: 'firering', x: CAMP.x, y: CAMP.y, radius: 34, lit: false,
  });
}

export function addStructure(world, kind, x, y) {
  const s = { id: world.structures.length, kind, x, y, radius: kind === 'fence' ? 26 : 30, lit: kind === 'fire', hp: kind === 'fence' ? 40 : 0, timer: 0, caught: false };
  world.structures.push(s);
  return s;
}

export function structuresNear(world, x, y, r) {
  return world.structures.filter((s) => Math.hypot(s.x - x, s.y - y) < r + s.radius);
}

export function nearestNode(world, x, y, maxDist) {
  let best = null, bestD = maxDist;
  for (const n of world.nodes) {
    if (n.respawn > 0) continue;
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestD) { best = n; bestD = d; }
  }
  return best;
}

export function updateWorld(world, dt) {
  for (const n of world.nodes) {
    if (n.respawn > 0) {
      n.respawn -= dt;
      if (n.respawn <= 0) n.hitsLeft = n.maxHits;
    }
    n.sway += dt * 0.6;
  }
  // Jerat: setelah 18 detik menangkap babi (daging menunggu dipanen).
  for (const s of world.structures) {
    if (s.kind === 'snare' && !s.caught) {
      s.timer += dt;
      if (s.timer > 18) s.caught = true;
    }
  }
}
