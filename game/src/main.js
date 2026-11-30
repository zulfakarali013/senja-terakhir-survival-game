// SENJA TERAKHIR — orkestrasi game: loop, status, input, dan skor.
import { VIEW, WORLD, TOTAL_DAYS, scoreTotal } from './config.js';
import { createWorld, nearLitFire } from './world.js';
import { createPlayer, updateMovement, drainStats, tryGather, tryAttack, updateGather, useSelected, drinkRiver, collidePlayer } from './player.js';
import { createSky, updateSky, isNight, phaseOf } from './sky.js';
import { createFoes, updateSpawns, updateFoes } from './foes.js';
import { craft, updateTraps } from './craft.js';
import { createInput, attachInput } from './keys.js';
import { render } from './draw.js';
import { craftHit } from './panels.js';
import { stageShot } from './stage.js';
import { sfx } from './sound.js';
import { makeRng } from './rng.js';

export function createGame(seed) {
  const g = {
    seed,
    rng: makeRng(seed),
    screen: 'title',
    time: 0,
    sky: createSky(1, 0.08),
    world: createWorld(seed),
    player: createPlayer(),
    foes: createFoes(),
    score: { gathered: 0, crafted: 0, built: 0, kills: 0, total: 0 },
    flags: { seenNight: false, seenThreat: false, threatName: '', gathered: false, crafted: false, built: false },
    camera: { x: 560, y: 540 },
    floats: [],
    toasts: [],
    nightToasted: { tiger: 0, spirit: 0 },
    frozen: false,
    deathCause: '',
    input: createInput(),
  };
  g.toast = (text) => {
    g.toasts.push({ text, life: 4.5 });
    if (g.toasts.length > 3) g.toasts.shift();
  };
  return g;
}

function updateCamera(g) {
  const p = g.player;
  g.camera.x = Math.max(0, Math.min(WORLD.width - VIEW.width, p.x - VIEW.width / 2));
  g.camera.y = Math.max(0, Math.min(WORLD.height - VIEW.height, p.y - VIEW.height / 2));
}

function markSeenThreat(g) {
  const cam = g.camera;
  for (const e of g.foes.list) {
    if (e.dead) continue;
    const sx = e.x - cam.x;
    const sy = e.y - cam.y;
    if (sx >= -40 && sx <= VIEW.width + 40 && sy >= -40 && sy <= VIEW.height + 40) {
      g.flags.seenThreat = true;
      g.flags.threatName = e.def.name;
      return;
    }
  }
}

function nightSpawnToasts(g, before) {
  for (const kind of ['tiger', 'spirit']) {
    const now = g.foes.list.filter((e) => !e.dead && e.kind === kind).length;
    if (now > before[kind] && g.nightToasted[kind] !== g.sky.day) {
      g.nightToasted[kind] = g.sky.day;
      g.toast(kind === 'tiger' ? '🐅 Harimau mengintai di kegelapan!' : '👻 Penunggu hutan mendekat!');
    }
  }
}

function update(g, dt) {
  g.time += dt;
  const prevPhase = g.sky.phase;
  updateSky(g.sky, dt, g.rng);
  if (g.sky.phase !== prevPhase) {
    if (g.sky.phase === 'night') {
      g.flags.seenNight = true;
      g.toast('🌙 Malam tiba — tetap dekat api unggun!');
      sfx.night();
    } else if (g.sky.phase === 'dawn' && g.sky.day >= 2) {
      g.toast('🌅 Fajar menyingsing — kamu bertahan satu malam lagi.');
    }
  }
  // Menang: fajar hari ke-4.
  if (g.sky.day > TOTAL_DAYS) {
    g.screen = 'win';
    g.score.total = scoreTotal(g);
    sfx.win();
    return;
  }
  const p = g.player;
  updateMovement(p, g.input.keys, dt);
  collidePlayer(g);
  // Toast sekali per malam saat harimau / penunggu pertama muncul.
  const before = { tiger: 0, spirit: 0 };
  for (const e of g.foes.list) {
    if (!e.dead && (e.kind === 'tiger' || e.kind === 'spirit')) before[e.kind]++;
  }
  updateSpawns(g, dt);
  nightSpawnToasts(g, before);
  updateFoes(g, dt);
  updateTraps(g);
  updateGather(g, dt);
  drainStats(g, dt);
  if (g.screen !== 'playing') {
    if (g.screen === 'lose') sfx.lose();
    return;
  }
  markSeenThreat(g);
  updateCamera(g);
  // Teks melayang & toast menua.
  for (const f of g.floats) {
    f.life -= dt;
    f.y -= 26 * dt;
  }
  g.floats = g.floats.filter((f) => f.life > 0);
  for (const t of g.toasts) t.life -= dt;
  g.toasts = g.toasts.filter((t) => t.life > 0);
  g.score.total = scoreTotal(g);
}

function startGame(g) {
  const seed = g.seed;
  const keepInput = g.input; // listener DOM terikat ke objek ini — jangan diganti
  const fresh = createGame((seed + 7919) % 2147483647);
  Object.keys(g).forEach((k) => delete g[k]);
  Object.assign(g, fresh);
  g.input = keepInput;
  g.screen = 'playing';
  g.toast('🌿 Hari 1 — kumpulkan kayu & batu sebelum senja!');
}

function handleClick(g, sx, sy) {
  const wx = sx + g.camera.x;
  const wy = sy + g.camera.y;
  if (g.screen === 'title') {
    startGame(g);
    return;
  }
  if (g.screen === 'win' || g.screen === 'lose') {
    startGame(g);
    return;
  }
  if (g.screen === 'craft') {
    const id = craftHit(g, sx, sy);
    if (id) {
      const ok = craft(g, id);
      if (ok) sfx.craft();
      else g.toast('❌ Bahan kurang — kumpulkan dulu!');
    }
    return;
  }
  if (g.screen !== 'playing') return;
  // Musuh dulu, baru simpul kumpul.
  const foeNear = g.foes.list.some((e) => !e.dead && Math.hypot(e.x - wx, e.y - wy) < 42);
  if (foeNear) tryAttack(g, wx, wy);
  else tryGather(g, wx, wy);
}

function handleKey(g, code) {
  if (code === 'Enter') {
    if (g.screen === 'title' || g.screen === 'win' || g.screen === 'lose') startGame(g);
    return;
  }
  if (code === 'KeyR') {
    if (g.screen !== 'title') startGame(g);
    return;
  }
  if (code === 'KeyC') {
    if (g.screen === 'playing') g.screen = 'craft';
    else if (g.screen === 'craft') g.screen = 'playing';
    return;
  }
  if (code === 'Escape') {
    if (g.screen === 'craft') g.screen = 'playing';
    else if (g.screen === 'playing') g.screen = 'paused';
    else if (g.screen === 'paused') g.screen = 'playing';
    return;
  }
  if (code === 'KeyP') {
    if (g.screen === 'playing') g.screen = 'paused';
    else if (g.screen === 'paused') g.screen = 'playing';
    return;
  }
  if (code === 'KeyE' && g.screen === 'playing') {
    if (!drinkRiver(g)) useSelected(g);
    return;
  }
  if (code.startsWith('Digit')) {
    const n = Number(code.slice(5));
    if (n >= 1 && n <= 8) g.player.selected = n - 1;
  }
}

// ---- boot ----
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 20261201);
const game = createGame(seed);
attachInput(game.input, canvas, (code) => handleKey(game, code));

const shot = params.get('shot');
if (shot) stageShot(shot, game);

// Sediakan hook untuk playtest otomatis (Playwright).
window.SENJA = { game, createGame, stageShot, startGame };

let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (!game.frozen && game.screen === 'playing') update(game, dt);
  else if (!game.frozen && (game.screen === 'win' || game.screen === 'lose')) {
    // Layar akhir statis; skor sudah dihitung.
  }
  // Proses klik yang antre (sekali per frame, jadi klik cepat tidak hilang).
  for (const c of game.input.clicked.splice(0)) handleClick(game, c.x, c.y);
  render(ctx, game, nowMs);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
