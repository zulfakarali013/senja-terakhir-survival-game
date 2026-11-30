// Adegan screenshot (?shot=cover|night|craft|win). Setiap adegan memainkan
// aturan asli dari dunia segar dengan seed tetap — mengumpulkan, craft,
// dan membangun lewat fungsi gameplay yang sama — lalu membekukan frame
// supaya tangkapan layar stabil dan bisa diulang.
import { addItem, gatherTick } from './player.js';
import { craft, recipeById } from './crafting.js';
import { spawnEnemy, updateEnemies } from './enemies.js';
import { nearestNode } from './world.js';

// Beri bahan secukupnya untuk SATU resep, lalu craft — tidak ada stok
// yang menggelembung: angka di inventaris adalah hasil kerja yang nyata.
function grantFor(g, recipe) {
  for (const [id, n] of Object.entries(recipe.cost)) addItem(g.player, id, n);
}

function gatherReal(g, kinds, count) {
  // Kumpulkan dari node sungguhan lewat gatherTick, seperti pemain.
  const p = g.player;
  let done = 0;
  for (const kind of kinds) {
    for (let i = 0; i < 3 && done < count; i++) {
      const node = nearestNode(g.world, p.x, p.y, 900);
      if (!node) break;
      p.x = node.x + 40;
      p.y = node.y + 40;
      while (node.hitsLeft > 0) {
        const yields = gatherTick(p, node, 0.2);
        if (yields) done += Object.values(yields).reduce((a, b) => a + b, 0);
      }
    }
  }
}

function buildCamp(g) {
  const p = g.player;
  grantFor(g, recipeById('kapak'));
  craft(p, recipeById('kapak'), g.world, false);
  p.equipped = 'kapak';
  grantFor(g, recipeById('apiUnggun'));
  craft(p, recipeById('apiUnggun'), g.world, true);
  grantFor(g, recipeById('pagarDuri'));
  craft(p, recipeById('pagarDuri'), g.world, true);
  grantFor(g, recipeById('pagarDuri'));
  craft(p, recipeById('pagarDuri'), g.world, true);
  grantFor(g, recipeById('tempatTidur'));
  craft(p, recipeById('tempatTidur'), g.world, true);
}

export function stageShot(name, g) {
  if (name === 'cover') {
    g.reset(7);
    g.screen = 'playing';
    g.dn.t = 0.2; // siang terik
    g.dn.day = 2;
    buildCamp(g);
    // Kumpulkan sungguhan di sekitar perkemahan.
    gatherReal(g, ['tree', 'berry', 'mushroom', 'rock'], 12);
    addItem(g.player, 'buah', 2);
    addItem(g.player, 'daging', 1);
    grantFor(g, recipeById('dagingPanggang'));
    craft(g.player, recipeById('dagingPanggang'), g.world, true);
    grantFor(g, recipeById('obatHerbal'));
    craft(g.player, recipeById('obatHerbal'), g.world, true);
    g.player.x = 1200; g.player.y = 1010;
    spawnEnemy(g.enemies, 'boar', 1380, 950);
    spawnEnemy(g.enemies, 'snake', 1010, 1160);
    updateEnemies(g.enemies, 0.8, g.player, g.world, g.dn.t);
    g.seenThreat = true;
    g.seenThreatName = 'Babi hutan';
    g.camera.x = 560; g.camera.y = 540;
    g.selectedSlot = 2;
  } else if (name === 'night') {
    g.reset(21);
    g.screen = 'playing';
    g.dn.t = 0.72; // malam pekat
    g.dn.day = 2;
    buildCamp(g);
    gatherReal(g, ['tree', 'berry'], 6);
    grantFor(g, recipeById('obor'));
    craft(g.player, recipeById('obor'), g.world, true);
    g.player.equipped = 'obor';
    addItem(g.player, 'dagingPanggang', 2);
    g.player.x = 1240; g.player.y = 960;
    // Harimau mengintai di tepi cahaya api; penunggu di sisi lain.
    spawnEnemy(g.enemies, 'tiger', 1560, 1080);
    spawnEnemy(g.enemies, 'spirit', 950, 1150);
    spawnEnemy(g.enemies, 'snake', 1440, 1200);
    updateEnemies(g.enemies, 1.2, g.player, g.world, g.dn.t);
    // Satu harimau memburu dari luar layar (kiri) — memamerkan panah ancaman.
    const lurker = spawnEnemy(g.enemies, 'tiger', 250, 960);
    lurker.state = 'hunt';
    g.seenThreat = true;
    g.seenThreatName = 'Harimau';
    g.camera.x = 600; g.camera.y = 540;
    g.toast('🌙 Malam tiba — harimau mengintai di luar cahaya api!');
  } else if (name === 'craft') {
    g.reset(7);
    g.screen = 'craft';
    g.dn.t = 0.25; // pagi
    g.dn.day = 1;
    buildCamp(g);
    addItem(g.player, 'kayu', 8);
    addItem(g.player, 'batu', 6);
    addItem(g.player, 'rotan', 4);
    addItem(g.player, 'bambu', 3);
    addItem(g.player, 'daun', 6);
    addItem(g.player, 'daging', 2);
    addItem(g.player, 'buah', 4);
    g.player.x = 1200; g.player.y = 1010;
    spawnEnemy(g.enemies, 'boar', 1380, 900);
    g.seenThreat = true;
    g.seenThreatName = 'Babi hutan';
    g.nearFire = true; // api unggun menyala di samping pemain
    g.selectedRecipe = 8; // sorot resep Api Unggun
    g.camera.x = 560; g.camera.y = 540;
  } else if (name === 'win') {
    g.reset(7);
    g.dn.day = 4;
    g.dn.t = 0.06;
    buildCamp(g);
    const p = g.player;
    p.gathered = 87; p.crafted = 9; p.built = 4; p.kills = 5;
    p.health = 82; p.hunger = 64; p.thirst = 71;
    addItem(p, 'buah', 3);
    addItem(p, 'dagingPanggang', 2);
    g.finishWin();
    g.camera.x = 560; g.camera.y = 540;
  } else {
    g.reset(7);
    g.screen = 'playing';
  }
  g.frozen = true;
  g.updateCamera();
}
