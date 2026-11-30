// SENJA TERAKHIR — titik masuk game: state, loop, dan semua wiring input.
// Satu-satunya berkas yang tahu tentang DOM/canvas; logika hidup di modul lain.
import { VIEW, WORLD, CAMP, ITEMS, HOTBAR, RECIPES, DAYS_TO_WIN, PLAYER } from './config.js';
import { createWorld, seedCampStructures, nearestNode, structuresNear, updateWorld } from './world.js';
import { createPlayer, movePlayer, drainStats, hurtPlayer, useConsumable, gatherTick, stopGather, addItem, damageOf, inventoryCount } from './player.js';
import { createDayNight, updateDayNight, phaseAt, isNight } from './daynight.js';
import { createEnemies, updateEnemies, updateSpawns, spawnEnemy, damageEnemy, visibleEnemies } from './enemies.js';
import { craft, recipeById } from './crafting.js';
import { createInput, endFrame } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';
import { clamp, dist } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);

function computeScore(g) {
  const p = g.player;
  return (
    p.gathered * 2 +
    p.crafted * 15 +
    p.built * 25 +
    p.kills * 20 +
    (Math.min(g.dn.day, DAYS_TO_WIN) - 1) * 100 +
    (g.screen === 'win' ? 300 + Math.round(p.health) : 0)
  );
}

function createGame(seed) {
  const world = createWorld(seed);
  seedCampStructures(world);
  const g = {
    seed,
    screen: 'title',
    world,
    player: createPlayer(),
    enemies: createEnemies(seed),
    dn: createDayNight(seed),
    camera: { x: 0, y: 0 },
    toasts: [],
    floats: [],
    score: 0,
    selectedSlot: 2,
    selectedRecipe: 0,
    nearFire: false,
    prompt: null,
    deathCause: '',
    seenThreat: false,
    seenThreatName: '',
    nightToasted: { tiger: 0, spirit: 0 }, // hari terakhir toast per kemunculan pertama
    frozen: false,
    lastThreat: '',
    time: 0,
  };
  g.toast = (text) => {
    g.toasts.push({ text, life: 3.2 });
    if (g.toasts.length > 3) g.toasts.shift();
  };
  g.float = (x, y, text, color) => {
    g.floats.push({ x, y, text, color: color || '#ffe08a', life: 1.2 });
  };
  g.updateCamera = () => {
    g.camera.x = clamp(g.player.x - VIEW.width / 2, 0, WORLD.width - VIEW.width);
    g.camera.y = clamp(g.player.y - VIEW.height / 2, 0, WORLD.height - VIEW.height);
  };
  g.finishWin = () => {
    g.screen = 'win';
    g.score = computeScore(g);
    sfx.win();
  };
  g.refreshScore = () => {
    g.score = computeScore(g);
  };
  g.finishLose = (cause) => {
    g.screen = 'lose';
    g.deathCause = cause;
    g.score = computeScore(g);
    sfx.lose();
  };
  g.reset = (newSeed) => {
    const fresh = createGame(newSeed ?? g.seed);
    for (const k of Object.keys(g)) {
      if (k === 'toast' || k === 'float' || k === 'updateCamera' || k === 'finishWin' || k === 'finishLose' || k === 'reset' || k === 'refreshScore') continue;
      g[k] = fresh[k];
    }
    g.screen = 'title';
  };
  return g;
}

const game = createGame(20261201);
window.__game = game;

function nearLitFire(g) {
  return g.world.structures.some((s) => s.kind === 'fire' && s.lit && dist(s.x, s.y, g.player.x, g.player.y) < 210);
}

function nearestInteractable(g) {
  const p = g.player;
  const river = g.world.river;
  if (Math.abs(p.x - river.x) < river.width / 2 + 70) return { kind: 'river', label: 'E — Minum dari sungai' };
  for (const s of g.world.structures) {
    const d = dist(s.x, s.y, p.x, p.y);
    if (s.kind === 'snare' && s.caught && d < 80) return { kind: 'snare', target: s, label: 'E — Panen jerat: +2 daging' };
    if (s.kind === 'fire' && s.lit && d < 90 && inventoryCount(p, 'daging') > 0) return { kind: 'cook', label: 'E — Masak daging di api unggun' };
    if (s.kind === 'bed' && d < 80) return { kind: 'bed', label: 'E — Istirahat di tempat tidur daun' };
    if (s.kind === 'firering' && d < 90) return { kind: 'firering', label: 'Craft Api Unggun (C) untuk menyalakan api' };
  }
  return null;
}

function doInteract(g) {
  const it = nearestInteractable(g);
  if (!it) return;
  const p = g.player;
  if (it.kind === 'river') {
    p.thirst = Math.min(100, p.thirst + 40);
    sfx.drink();
    g.toast('💧 Minum air sungai segar (+40 haus)');
  } else if (it.kind === 'snare') {
    it.target.caught = false;
    it.target.timer = 0;
    addItem(p, 'daging', 2);
    p.gathered += 2;
    sfx.pickup();
    g.float(it.target.x, it.target.y - 20, '+2 Daging', '#ff9a8a');
    g.toast('🪤 Jerat menangkap babi! +2 daging mentah');
  } else if (it.kind === 'cook') {
    const r = craft(p, recipeById('dagingPanggang'), g.world, true);
    if (r.ok) {
      p.cooked += 1;
      sfx.craft();
      g.toast('🍖 Daging panggang siap! (+38 lapar saat dimakan)');
    }
  } else if (it.kind === 'bed') {
    p.stamina = 100;
    p.health = Math.min(100, p.health + 12);
    sfx.eat();
    g.toast('🛏️ Istirahat sejenak — stamina pulih, +12 health');
  }
}

function tryAttack(g, wx, wy) {
  const p = g.player;
  if (p.attackCooldown > 0) return;
  for (const e of g.enemies.list) {
    if (e.dead) continue;
    if (dist(e.x, e.y, wx, wy) < 55 && dist(e.x, e.y, p.x, p.y) < PLAYER.attackRange + 55) {
      p.attackCooldown = 0.45;
      const killed = damageEnemy(g.enemies, e, damageOf(p));
      sfx.chop();
      g.float(e.x, e.y - 30, `-${damageOf(p)}`, '#ff8a7a');
      if (killed) {
        p.kills += 1;
        const def = e.kind;
        const drops = { boar: { daging: 2 } }[def] || {};
        for (const [id, n] of Object.entries(drops)) {
          addItem(p, id, n);
          g.float(p.x, p.y - 30, `+${n} ${ITEMS[id].name}`, '#ffe08a');
        }
        g.toast(`🏆 ${def === 'boar' ? 'Babi hutan' : def === 'tiger' ? 'Harimau' : def === 'snake' ? 'Ular' : 'Penunggu'} dikalahkan!`);
      }
      return;
    }
  }
}

function tryGatherStart(g, wx, wy) {
  const p = g.player;
  const node = nearestNode(g.world, wx, wy, 60);
  if (node && dist(node.x, node.y, p.x, p.y) < PLAYER.gatherRange + 30) {
    p.gatherTarget = node;
    p.gatherProgress = 0;
    return true;
  }
  return false;
}

function update(g, dt) {
  const p = g.player;
  g.time += dt;
  // --- input menu ---
  if (input.pressed.has('KeyM')) {
    const muted = toggleMute();
    g.toast(muted ? '🔇 Suara dimatikan' : '🔊 Suara dinyalakan');
  }
  if (g.screen === 'title') {
    if (input.pressed.has('Enter') || input.pressed.has('Space') || input.clicked) {
      ensureAudio();
      g.screen = 'playing';
      g.toast('🌿 Selamat datang di Hutan Kalimantan — kumpulkan kayu & batu!');
    }
    return;
  }
  if (g.screen === 'win' || g.screen === 'lose') {
    if (input.pressed.has('KeyR') || input.clicked) {
      g.reset();
      g.screen = 'playing';
    }
    return;
  }
  if (input.pressed.has('KeyP')) {
    g.screen = g.screen === 'paused' ? 'playing' : 'paused';
    return;
  }
  if (g.screen === 'paused') {
    if (input.pressed.has('KeyR')) { g.reset(); g.screen = 'playing'; }
    return;
  }
  // --- craft menu ---
  if (input.pressed.has('KeyC') || input.pressed.has('Escape')) {
    g.screen = g.screen === 'craft' ? 'playing' : 'craft';
    if (g.screen === 'craft') ensureAudio();
  }
  if (g.screen === 'craft') {
    for (let i = 0; i < 10; i++) {
      if (input.pressed.has(`Digit${i === 9 ? 0 : i + 1}`)) {
        const idx = i === 9 ? 9 : i;
        craftRecipe(g, idx);
      }
    }
    if (input.pressed.has('ArrowUp')) g.selectedRecipe = (g.selectedRecipe + RECIPES.length - 1) % RECIPES.length;
    if (input.pressed.has('ArrowDown')) g.selectedRecipe = (g.selectedRecipe + 1) % RECIPES.length;
    if (input.pressed.has('Enter')) craftRecipe(g, g.selectedRecipe);
    if (input.clicked) {
      const mx = input.mouseX, my = input.mouseY;
      const x = (VIEW.width - 700) / 2, y = (VIEW.height - 560) / 2;
      for (let i = 0; i < RECIPES.length; i++) {
        const ry = y + 58 + i * 38;
        if (mx >= x + 12 && mx <= x + 700 - 12 && my >= ry - 16 && my <= ry + 18) {
          g.selectedRecipe = i;
          craftRecipe(g, i);
          break;
        }
      }
    }
    return;
  }
  // --- hotbar ---
  for (let i = 0; i < 8; i++) {
    if (input.pressed.has(`Digit${i + 1}`)) {
      g.selectedSlot = i;
      const id = HOTBAR[i];
      const def = ITEMS[id];
      if (def.tool) {
        p.equipped = p.equipped === id ? null : id;
        g.toast(p.equipped ? `${def.glyph} ${def.name} dilengkapi` : `${def.name} dilepas`);
      } else if (def.food || def.water || def.heal) {
        if (useConsumable(p, id)) {
          sfx.eat();
          g.float(p.x, p.y - 34, def.name, '#8fe388');
        } else {
          g.toast(`Tidak ada ${def.name} / belum dibutuhkan`);
        }
      }
    }
  }
  if (input.pressed.has('KeyE')) doInteract(g);
  // --- gerak + aksi ---
  movePlayer(p, input, dt, g.world);
  const wx = g.camera.x + input.mouseX;
  const wy = g.camera.y + input.mouseY;
  // Satu klik: serang musuh di titik klik, atau mulai menebang node di sana.
  // Menebang berlanjut sendiri sampai node habis / pemain bergerak menjauh.
  if (input.clicked) {
    const enemyNear = g.enemies.list.find(
      (e) => !e.dead && dist(e.x, e.y, wx, wy) < 55 && dist(e.x, e.y, p.x, p.y) < PLAYER.attackRange + 55,
    );
    if (enemyNear) {
      stopGather(p);
      tryAttack(g, wx, wy);
    } else if (!tryGatherStart(g, wx, wy)) {
      stopGather(p);
    }
  }
  if (p.gatherTarget) {
    const n = p.gatherTarget;
    if (p.moving || n.respawn > 0 || dist(n.x, n.y, p.x, p.y) > PLAYER.gatherRange + 40) {
      stopGather(p);
    } else {
      const yields = gatherTick(p, n, dt);
      if (Math.random() < dt * 6) sfx.chop();
      if (yields) {
        sfx.pickup();
        for (const [id, count] of Object.entries(yields)) {
          g.float(n.x, n.y - 30, `+${count} ${ITEMS[id].name}`, '#ffe08a');
        }
      }
    }
  }
  // --- dunia berjalan ---
  const night = isNight(g.dn.t);
  g.nearFire = nearLitFire(g);
  updateDayNight(g.dn, dt);
  updateWorld(g.world, dt);
  // Toast sekali per malam saat harimau / penunggu pertama muncul.
  const nightCountBefore = { tiger: 0, spirit: 0 };
  for (const e of g.enemies.list) {
    if (!e.dead && (e.kind === 'tiger' || e.kind === 'spirit')) nightCountBefore[e.kind]++;
  }
  updateSpawns(g.enemies, dt, g.dn.t, g.dn.day, p, WORLD.width, WORLD.height);
  for (const kind of ['tiger', 'spirit']) {
    const now = g.enemies.list.filter((e) => !e.dead && e.kind === kind).length;
    if (now > nightCountBefore[kind] && g.nightToasted[kind] !== g.dn.day) {
      g.nightToasted[kind] = g.dn.day;
      g.toast(kind === 'tiger' ? '🐅 Harimau mengintai di kegelapan!' : '👻 Penunggu hutan mendekat!');
    }
  }
  updateEnemies(g.enemies, dt, p, g.world, g.dn.t);
  drainStats(p, dt, night, g.nearFire, g.dn.rain > 0.3);
  // Serangan musuh yang menempel.
  for (const e of g.enemies.list) {
    if (e.lastHit) {
      const hit = e.lastHit;
      e.lastHit = null;
      const dealt = hurtPlayer(p, hit.dmg, hit.kind);
      g.lastThreat = hit.kind;
      if (dealt > 0) {
        sfx.hurt();
        g.float(p.x, p.y - 34, `-${dealt} HP`, '#ff8a7a');
        if (hit.kind === 'snake') { p.venom = 10; g.toast('🐍 Bisa ular! Cari obat herbal!'); }
        if (hit.kind === 'tiger') sfx.roar();
      } else {
        g.toast('🛡️ Perisai menahan serangan!');
      }
    }
  }
  // Ancaman terlihat?
  const seen = visibleEnemies(g.enemies, g.camera, VIEW.width, VIEW.height);
  if (seen.length > 0) {
    g.seenThreat = true;
    const names = { boar: 'Babi hutan', snake: 'Ular belang', tiger: 'Harimau', spirit: 'Penunggu hutan' };
    g.seenThreatName = names[seen[0].kind];
  }
  // Prompt interaksi.
  const it = nearestInteractable(g);
  g.prompt = it ? it.label : null;
  // Kamera + skor.
  g.updateCamera();
  g.score = computeScore(g);
  // Toast & float.
  for (const t of g.toasts) t.life -= dt;
  g.toasts = g.toasts.filter((t) => t.life > 0);
  for (const f of g.floats) { f.life -= dt; f.y -= 24 * dt; }
  g.floats = g.floats.filter((f) => f.life > 0);
  // Menang / kalah.
  if (g.dn.day > DAYS_TO_WIN) {
    g.finishWin();
    return;
  }
  if (p.health <= 0) {
    let cause = 'Hutan menelanmu sebelum fajar.';
    if (g.lastThreat === 'tiger') cause = 'Harimau menerkammu di kegelapan malam.';
    else if (g.lastThreat === 'spirit') cause = 'Penunggu hutan merenggut kehangatanmu.';
    else if (g.lastThreat === 'boar') cause = 'Babi hutan menyerudukmu hingga tumbang.';
    else if (g.lastThreat === 'snake') cause = 'Bisa ular menjalar — obat herbal tak sempat diminum.';
    else if (p.hunger <= 0) cause = 'Kau tumbang kelaparan di tengah hutan.';
    else if (p.thirst <= 0) cause = 'Dehidrasi — sungai tinggal selangkah lagi.';
    else if (p.warmth <= 0) cause = 'Dingin malam merenggutmu jauh dari api.';
    g.finishLose(cause);
  }
}

function craftRecipe(g, idx) {
  const recipe = RECIPES[idx];
  if (!recipe) return;
  const r = craft(g.player, recipe, g.world, g.nearFire);
  if (r.ok) {
    sfx.build();
    if (r.built) g.toast(`🏕️ ${recipe.name} dibangun!`);
    else g.toast(`🔨 ${recipe.name} berhasil dibuat!`);
  } else {
    g.toast(`❌ ${recipe.name}: ${r.why}`);
  }
}

// ---------- loop ----------
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(shot, game);
  game.screen = shot === 'win' ? 'win' : shot === 'craft' ? 'craft' : 'playing';
  game.refreshScore();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.frozen) update(game, dt);
  render(ctx, game, now);
  endFrame(input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
