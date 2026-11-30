// Dunia: sungai, pepohonan, simpul sumber daya, dan bangunan pemain.
import { WORLD, CAMP, NODE_DEFS } from './config.js';
import { makeRng } from './rng.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const nodes = [];
  const speckles = []; // bintik tanah/rumput untuk tekstur (posisi + warna)
  for (let i = 0; i < 520; i++) {
    speckles.push({ x: rng.range(0, WORLD.width), y: rng.range(0, WORLD.height), r: rng.range(2, 7), c: rng.pick(['#1d3a1e', '#24401f', '#2c4a22', '#3a2f1c']) });
  }
  const river = { x0: 380, x1: 520 }; // sungai vertikal di sisi barat
  const scatter = (kind, count, margin = 60) => {
    for (let i = 0; i < count; i++) {
      let x, y, tries = 0;
      do {
        x = rng.range(margin, WORLD.width - margin);
        y = rng.range(margin, WORLD.height - margin);
        tries++;
      } while (tries < 20 && (nearCamp(x, y, 170) || insideRiver(x, river)));
      const def = NODE_DEFS[kind];
      nodes.push({ kind, x, y, hits: def.hits, maxHits: def.hits, hitsDone: 0, wobble: rng.range(0, Math.PI * 2) });
    }
  };
  scatter('pohon', 92);
  scatter('batu', 34);
  scatter('semak', 26);
  scatter('jamur', 22);
  scatter('rotan', 20);
  scatter('bambu', 26);
  return { nodes, speckles, river, buildings: [], seed };
}

function nearCamp(x, y, r) {
  const dx = x - CAMP.x;
  const dy = y - CAMP.y;
  return dx * dx + dy * dy < r * r;
}

export function insideRiver(x, river) {
  return x > river.x0 && x < river.x1;
}

export function nearestNode(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist * maxDist;
  for (const n of world.nodes) {
    const dx = n.x - x;
    const dy = n.y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

export function nearestBuilding(world, x, y, maxDist, kind = null) {
  let best = null;
  let bestD = maxDist * maxDist;
  for (const b of world.buildings) {
    if (kind && b.kind !== kind) continue;
    const dx = b.x - x;
    const dy = b.y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best;
}

export function litFires(world) {
  return world.buildings.filter((b) => b.kind === 'api');
}

export function nearLitFire(world, x, y, radius) {
  for (const f of litFires(world)) {
    const dx = f.x - x;
    const dy = f.y - y;
    if (dx * dx + dy * dy < radius * radius) return true;
  }
  return false;
}

// Dorong posisi keluar dari bangunan padat (pagar/dinding/bedeng). Penunggu (ghost) lolos.
export function collideBuildings(world, x, y, radius, ghost = false) {
  if (ghost) return { x, y };
  let nx = x;
  let ny = y;
  for (const b of world.buildings) {
    if (b.kind === 'api' || b.kind === 'perangkap') continue;
    const dx = nx - b.x;
    const dy = ny - b.y;
    const d = Math.hypot(dx, dy);
    const min = b.radius + radius;
    if (d > 0 && d < min) {
      nx = b.x + (dx / d) * min;
      ny = b.y + (dy / d) * min;
    }
  }
  return { x: nx, y: ny };
}

export function removeNode(world, node) {
  const i = world.nodes.indexOf(node);
  if (i >= 0) world.nodes.splice(i, 1);
}
