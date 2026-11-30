// Crafting: 12 resep. Satu fungsi memeriksa, satu mengeksekusi; membangun
// menaruh struktur di dunia lewat world.addStructure.
import { RECIPES, ITEMS } from './config.js';
import { hasItems, takeItem, addItem } from './player.js';
import { addStructure } from './world.js';

export function recipeById(id) {
  return RECIPES.find((r) => r.id === id);
}

export function canCraft(p, recipe, nearFire) {
  if (recipe.needsFire && !nearFire) return { ok: false, why: 'Butuh api unggun menyala' };
  if (!hasItems(p, recipe.cost)) return { ok: false, why: 'Bahan kurang' };
  return { ok: true };
}

export function craft(p, recipe, world, nearFire) {
  const check = canCraft(p, recipe, nearFire);
  if (!check.ok) return check;
  for (const [id, n] of Object.entries(recipe.cost)) takeItem(p, id, n);
  if (recipe.build) {
    // Bangun di sekitar perkemahan, tiap jenis di tempatnya sendiri.
    let x = 1200, y = 900;
    if (recipe.build === 'fence') {
      const n = world.structures.filter((s) => s.kind === 'fence').length;
      const a = (45 + n * 90) * (Math.PI / 180);
      x = 1200 + Math.cos(a) * 150;
      y = 900 + Math.sin(a) * 150;
    } else if (recipe.build === 'bed') {
      x = 1090; y = 1030;
    } else if (recipe.build === 'snare') {
      x = 1310; y = 1030;
    }
    addStructure(world, recipe.build, x, y);
    p.built += 1;
    return { ok: true, built: recipe.build };
  }
  addItem(p, recipe.id, 1);
  p.crafted += 1;
  return { ok: true, made: recipe.id };
}

export function costText(recipe) {
  return Object.entries(recipe.cost)
    .map(([id, n]) => `${n} ${ITEMS[id].name}`)
    .join(' + ');
}
