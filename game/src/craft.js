// Crafting & membangun: resep, biaya, dan penempatan bangunan.
import { RECIPES, BUILDINGS, TUNE } from './config.js';
import { addItem, countItem, takeItem } from './player.js';

export function recipeCostText(recipe) {
  return Object.entries(recipe.cost)
    .map(([id, n]) => `${n} ${id}`)
    .join(' + ');
}

export function canCraft(p, recipe) {
  return Object.entries(recipe.cost).every(([id, n]) => countItem(p, id) >= n);
}

export function missingCost(p, recipe) {
  return Object.entries(recipe.cost)
    .filter(([id, n]) => countItem(p, id) < n)
    .map(([id, n]) => `${n - countItem(p, id)} ${id} lagi`);
}

// Craft satu resep. Bangunan diletakkan di dekat pemain; sisanya masuk inventaris / efek langsung.
export function craft(g, recipeId) {
  const p = g.player;
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe || !canCraft(p, recipe)) return false;
  for (const [id, n] of Object.entries(recipe.cost)) takeItem(p, id, n);
  g.score.crafted++;
  g.flags.crafted = true;
  if (recipe.kind === 'build') {
    const spot = findBuildSpot(g);
    const def = BUILDINGS[recipe.id];
    g.world.buildings.push({ kind: recipe.id, x: spot.x, y: spot.y, hp: def.hp, maxHp: def.hp, radius: def.radius, lit: recipe.id === 'api' });
    g.score.built++;
    g.flags.built = true;
    g.toast(`${recipe.glyph} ${recipe.name} selesai dibangun!`);
  } else if (recipe.kind === 'tool') {
    if (recipe.id === 'kapak') p.hasAxe = true;
    if (recipe.id === 'tombak') p.hasSpear = true;
    if (recipe.id === 'obor') p.hasTorch = true;
    if (recipe.id === 'tas') p.hasBag = true;
    g.toast(`${recipe.glyph} ${recipe.name} dibuat — ${recipe.desc}.`);
  } else {
    // 'use': masuk inventaris sebagai barang pakai.
    addItem(p, recipe.id, 1);
    g.toast(`${recipe.glyph} ${recipe.name} dibuat — tekan E untuk memakai.`);
  }
  return true;
}

// Cari titik kosong di dekat pemain untuk bangunan baru.
export function findBuildSpot(g) {
  const p = g.player;
  const angles = [0, 0.9, -0.9, 1.8, -1.8, 2.7, -2.7, 3.6];
  for (const a of angles) {
    const x = p.x + Math.cos(a) * 74;
    const y = p.y + Math.sin(a) * 74;
    if (x < 40 || x > 2360 || y < 40 || y > 1760) continue;
    let clear = true;
    for (const b of g.world.buildings) {
      const dx = b.x - x;
      const dy = b.y - y;
      if (dx * dx + dy * dy < (b.radius + 30) * (b.radius + 30)) {
        clear = false;
        break;
      }
    }
    if (clear) return { x, y };
  }
  return { x: p.x + 74, y: p.y };
}

// Perangkap: babi yang mendekat tertangkap → +2 daging, perangkap habis.
export function updateTraps(g) {
  const p = g.player;
  for (const b of [...g.world.buildings]) {
    if (b.kind !== 'perangkap') continue;
    for (const e of g.foes.list) {
      if (e.dead || e.kind !== 'boar') continue;
      const dx = e.x - b.x;
      const dy = e.y - b.y;
      if (dx * dx + dy * dy < 64 * 64) {
        e.dead = true;
        g.score.kills++;
        const i = g.world.buildings.indexOf(b);
        if (i >= 0) g.world.buildings.splice(i, 1);
        addItem(p, 'daging', 2);
        g.floats.push({ x: b.x, y: b.y - 30, text: 'Perangkap kena! +2 🍖', color: '#ffd166', life: 1.4 });
        break;
      }
    }
  }
}

export function fireCount(g) {
  return g.world.buildings.filter((b) => b.kind === 'api').length;
}

export { TUNE };
