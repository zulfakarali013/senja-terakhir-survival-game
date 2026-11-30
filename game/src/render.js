// Semua gambar di canvas: dunia, makhluk, cahaya malam, hujan, HUD,
// panel self-check, menu craft, dan layar judul/menang/kalah.
import { VIEW, WORLD, CAMP, ITEMS, NODES, ENEMIES, HOTBAR, RECIPES, DAYS_TO_WIN } from './config.js';
import { phaseAt, lightAt, isNight } from './daynight.js';
import { checklistItems, checklistDone, TITLE_TEXT, winLines, loseLines } from './ui.js';
import { clamp } from './random.js';

const lightCanvas = document.createElement('canvas');
lightCanvas.width = VIEW.width;
lightCanvas.height = VIEW.height;
const lctx = lightCanvas.getContext('2d');

function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = `rgba(12, 20, 14, ${alpha ?? 0.72})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(214, 186, 120, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg || 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0) {
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(4, w * clamp(frac, 0, 1)), h, 6);
    ctx.fill();
  }
}

function text(ctx, s, x, y, size, color, align, weight) {
  ctx.font = `${weight || 700} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color || '#f5efdd';
  ctx.fillText(s, x, y);
}

export function render(ctx, g, nowMs) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (g.screen === 'title') { drawTitle(ctx, g, nowMs); return; }
  drawWorld(ctx, g, nowMs);
  drawLighting(ctx, g, nowMs);
  drawHUD(ctx, g, nowMs);
  // Panah ancaman di atas HUD supaya selalu terbaca.
  drawThreatArrows(ctx, g, nowMs);
  if (g.screen === 'craft') drawCraftMenu(ctx, g);
  else if (g.screen === 'paused') drawPaused(ctx, g);
  else if (g.screen === 'win') drawWin(ctx, g);
  else if (g.screen === 'lose') drawLose(ctx, g);
}

// ---------------- dunia ----------------

function drawWorld(ctx, g, nowMs) {
  const cam = g.camera;
  const t = nowMs / 1000;
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  // Tanah: hijau hutan dengan vignette halus.
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  grad.addColorStop(0, '#3d6b2f');
  grad.addColorStop(0.5, '#356127');
  grad.addColorStop(1, '#2c5222');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  // Hiasan tanah.
  for (const d of g.world.decor) {
    if (d.x < cam.x - 30 || d.x > cam.x + VIEW.width + 30 || d.y < cam.y - 30 || d.y > cam.y + VIEW.height + 30) continue;
    ctx.fillStyle = d.kind === 'flower' ? '#e08bb0' : d.kind === 'leaf' ? '#7a5a2b' : d.kind === 'pebble' ? '#8d8d84' : '#4a7a35';
    ctx.beginPath();
    ctx.ellipse(d.x, d.y, 7 * d.s, 3.5 * d.s, d.a, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sungai di timur.
  const rv = g.world.river;
  ctx.fillStyle = '#2f6f8f';
  ctx.fillRect(rv.x - rv.width / 2, 0, rv.width, WORLD.height);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  for (let i = 0; i < 14; i++) {
    const yy = ((i * 173 + t * 22) % WORLD.height);
    ctx.fillRect(rv.x - rv.width / 2 + 12 + (i % 3) * 34, yy, 26, 4);
  }
  ctx.fillStyle = '#c9b078';
  ctx.fillRect(rv.x - rv.width / 2 - 10, 0, 10, WORLD.height);
  ctx.fillRect(rv.x + rv.width / 2, 0, 10, WORLD.height);
  // Lingkaran tanah perkemahan.
  ctx.fillStyle = '#6b5433';
  ctx.beginPath();
  ctx.ellipse(CAMP.x, CAMP.y, CAMP.radius, CAMP.radius * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.ellipse(CAMP.x, CAMP.y, CAMP.radius * 0.8, CAMP.radius * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const n of g.world.nodes) drawNode(ctx, g, n, t);
  for (const s of g.world.structures) drawStructure(ctx, g, s, t);
  for (const e of g.enemies.list) drawEnemy(ctx, g, e, t);
  drawPlayer(ctx, g, t);
  drawFloats(ctx, g);
  ctx.restore();
}

function drawNode(ctx, g, n, t) {
  if (n.respawn > 0) return; // habis dipanen, tumbuh lagi
  const def = NODES[n.kind];
  const sway = Math.sin(n.sway) * 2;
  ctx.save();
  ctx.translate(n.x, n.y);
  if (n.kind === 'tree') {
    ctx.fillStyle = '#5a3d1e';
    ctx.fillRect(-6, -6, 12, 26);
    ctx.fillStyle = '#2f6b2a';
    ctx.beginPath(); ctx.arc(sway, -34, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a7d33';
    ctx.beginPath(); ctx.arc(-12 + sway, -22, 18, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(13 + sway, -24, 17, 0, Math.PI * 2); ctx.fill();
  } else if (n.kind === 'rock') {
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(-20, 10); ctx.lineTo(-14, -14); ctx.lineTo(8, -18); ctx.lineTo(20, 2); ctx.lineTo(12, 12); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(-4, -8, 6, 0, Math.PI * 2); ctx.fill();
  } else if (n.kind === 'berry') {
    ctx.fillStyle = '#2c5222';
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c94f6d';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 12, Math.sin(a) * 10 - 2, 4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (n.kind === 'mushroom') {
    ctx.fillStyle = '#e8ddc4';
    ctx.fillRect(-3, -4, 6, 12);
    ctx.fillStyle = '#c95f4a';
    ctx.beginPath(); ctx.arc(0, -6, 11, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-4, -9, 2.5, 0, Math.PI * 2); ctx.arc(4, -11, 2, 0, Math.PI * 2); ctx.fill();
  } else if (n.kind === 'vine') {
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-14 + i * 14, 14);
      ctx.quadraticCurveTo(-10 + i * 14 + sway, -8, -14 + i * 14, -18);
      ctx.stroke();
    }
    ctx.fillStyle = '#5da24a';
    ctx.beginPath(); ctx.arc(0, -16, 7, 0, Math.PI * 2); ctx.fill();
  } else if (n.kind === 'bamboo') {
    ctx.strokeStyle = '#6f9e3e';
    ctx.lineWidth = 7;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 11, 16);
      ctx.lineTo(i * 11 + sway, -26);
      ctx.stroke();
    }
    ctx.fillStyle = '#8fbf5a';
    ctx.fillRect(-20, -28, 40, 5);
  }
  // Sisa pukulan: retakan kecil saat hampir habis.
  if (n.hitsLeft < n.maxHits) {
    bar(ctx, -18, 22, 36, 5, n.hitsLeft / n.maxHits, '#e8c33c');
  }
  ctx.restore();
}

function drawStructure(ctx, g, s, t) {
  ctx.save();
  ctx.translate(s.x, s.y);
  if (s.kind === 'firering') {
    ctx.fillStyle = '#8d8d84';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 30, Math.sin(a) * 30, 7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#2b2b22';
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill();
  } else if (s.kind === 'fire') {
    ctx.fillStyle = '#8d8d84';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 30, Math.sin(a) * 30, 7, 0, Math.PI * 2); ctx.fill();
    }
    const f = 1 + Math.sin(t * 9) * 0.12;
    ctx.fillStyle = '#e07830';
    ctx.beginPath(); ctx.arc(0, -6, 16 * f, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5b93c';
    ctx.beginPath(); ctx.arc(0, -10, 10 * f, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(0, -12, 5 * f, 0, Math.PI * 2); ctx.fill();
  } else if (s.kind === 'fence') {
    ctx.strokeStyle = '#7a5c33';
    ctx.lineWidth = 5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 12, 14);
      ctx.lineTo(i * 12 + 4, -20);
      ctx.stroke();
    }
    ctx.strokeStyle = '#4a3416';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-30, 2); ctx.lineTo(30, 2); ctx.stroke();
    if (s.hp < 40) bar(ctx, -22, -30, 44, 5, s.hp / 40, '#e07830');
  } else if (s.kind === 'bed') {
    ctx.fillStyle = '#5da24a';
    ctx.beginPath(); ctx.roundRect(-30, -14, 60, 28, 8); ctx.fill();
    ctx.fillStyle = '#7fbf5a';
    ctx.beginPath(); ctx.roundRect(-26, -10, 52, 10, 6); ctx.fill();
    ctx.fillStyle = '#e8ddc4';
    ctx.beginPath(); ctx.arc(-18, -4, 8, 0, Math.PI * 2); ctx.fill();
  } else if (s.kind === 'snare') {
    ctx.strokeStyle = '#b08d4f';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(14, -14); ctx.stroke();
    if (s.caught) {
      text(ctx, '🐗', 0, -4, 26, '#fff', 'center');
      text(ctx, 'PANEN! (E)', 0, 30, 13, '#ffe08a', 'center');
    }
  }
  ctx.restore();
}

function drawEnemy(ctx, g, e, t) {
  const def = ENEMIES[e.kind];
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, def.radius * 0.8, def.radius, def.radius * 0.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : def.color;
  ctx.beginPath(); ctx.arc(0, 0, def.radius, 0, Math.PI * 2); ctx.fill();
  // Telinga / ciri khas.
  if (e.kind === 'tiger') {
    ctx.fillStyle = '#2b2b22';
    ctx.beginPath(); ctx.moveTo(-14, -18); ctx.lineTo(-20, -30); ctx.lineTo(-8, -24); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(14, -18); ctx.lineTo(20, -30); ctx.lineTo(8, -24); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2b2b22'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(12, -8); ctx.moveTo(-12, 4); ctx.lineTo(12, 4); ctx.stroke();
  } else if (e.kind === 'boar') {
    ctx.fillStyle = '#3d2a18';
    ctx.beginPath(); ctx.moveTo(-14, -14); ctx.lineTo(-18, -26); ctx.lineTo(-6, -20); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(14, -14); ctx.lineTo(18, -26); ctx.lineTo(6, -20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath(); ctx.arc(0, 8, 7, 0, Math.PI * 2); ctx.fill();
  } else if (e.kind === 'spirit') {
    ctx.globalAlpha = 0.85 + Math.sin(t * 3 + e.x) * 0.1;
    ctx.fillStyle = '#b9aee0';
    ctx.beginPath(); ctx.arc(0, -6, 14, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.font = '26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(def.glyph, 0, -2);
  // Nama + HP selalu terlihat untuk semua musuh di layar.
  text(ctx, def.name, 0, -def.radius - 16, 12, '#ffd9a0', 'center');
  bar(ctx, -24, -def.radius - 10, 48, 5, e.hp / e.maxHp, '#d94f3d');
  ctx.restore();
}

function drawPlayer(ctx, g, t) {
  const p = g.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 16, 18, 7, 0, 0, Math.PI * 2); ctx.fill();
  const bob = p.moving ? Math.sin(t * 11) * 2 : 0;
  // Badan + kepala + topi rimba.
  ctx.fillStyle = p.hurtCooldown > 0 && Math.floor(t * 12) % 2 === 0 ? '#ff6b5e' : '#c96f2e';
  ctx.beginPath(); ctx.arc(0, 2 + bob, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(0, -14 + bob, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a6b2f';
  ctx.beginPath(); ctx.ellipse(0, -20 + bob, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a6b2f';
  ctx.fillRect(-7, -30 + bob, 14, 8);
  // Alat di tangan.
  if (p.equipped) {
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ITEMS[p.equipped].glyph, p.face * 22, 2 + bob);
  }
  // Cincin progres mengumpulkan.
  if (p.gatherTarget) {
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, -2, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffd23c';
    ctx.beginPath(); ctx.arc(0, -2, 26, -Math.PI / 2, -Math.PI / 2 + (p.gatherProgress / 0.85) * Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawFloats(ctx, g) {
  for (const f of g.floats) {
    ctx.globalAlpha = clamp(f.life / 1.2, 0, 1);
    text(ctx, f.text, f.x, f.y, 16, f.color || '#ffe08a', 'center');
  }
  ctx.globalAlpha = 1;
}

// Panah merah di tepi layar untuk musuh yang sedang memburu tapi berada
// di luar viewport — kamera menunjukkan bahaya sebelum bahaya tiba.
// Musuh yang sudah terlihat di layar tidak digambar panahnya.
function drawThreatArrows(ctx, g, nowMs) {
  if (g.screen !== 'playing') return;
  const cam = g.camera;
  const m = 46; // jarak panah dari tepi layar
  const pulse = 0.7 + 0.3 * Math.sin(nowMs / 180);
  for (const e of g.enemies.list) {
    if (e.dead || e.state !== 'hunt') continue;
    const sx = e.x - cam.x;
    const sy = e.y - cam.y;
    if (sx >= 0 && sx <= VIEW.width && sy >= 0 && sy <= VIEW.height) continue;
    const cx = clamp(sx, m, VIEW.width - m);
    const cy = clamp(sy, m, VIEW.height - m);
    const ang = Math.atan2(sy - cy, sx - cx);
    const def = ENEMIES[e.kind];
    ctx.save();
    ctx.globalAlpha = pulse;
    // Segitiga panah mengarah ke posisi musuh.
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = '#e23b2e';
    ctx.beginPath();
    ctx.moveTo(19, 0);
    ctx.lineTo(-13, -12);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    // Nama musuh digeser ke arah dalam layar dari panah.
    const lx = cx - Math.cos(ang) * 34;
    const ly = cy - Math.sin(ang) * 34;
    text(ctx, `${def.glyph} ${def.name}`, lx, ly, 14, '#ff9a8a', 'center');
  }
}

// ---------------- cahaya malam & cuaca ----------------

function drawLighting(ctx, g, nowMs) {
  const t = nowMs / 1000;
  const light = lightAt(g.dn.t);
  const night = isNight(g.dn.t);
  // Kunang-kunang di malam hari.
  if (night) {
    ctx.save();
    ctx.translate(-g.camera.x, -g.camera.y);
    for (const f of g.dn.fireflies) {
      const x = ((f.x * WORLD.width + Math.sin(f.p) * 30) % WORLD.width + WORLD.width) % WORLD.width;
      const y = ((f.y * WORLD.height + Math.cos(f.p * 0.8) * 20) % WORLD.height + WORLD.height) % WORLD.height;
      if (x < g.camera.x - 20 || x > g.camera.x + VIEW.width + 20 || y < g.camera.y - 20 || y > g.camera.y + VIEW.height + 20) continue;
      ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(f.p * 2));
      ctx.fillStyle = '#d8f79a';
      ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  const alpha = (1 - light) * 0.85;
  if (alpha <= 0.01) return;
  lctx.clearRect(0, 0, VIEW.width, VIEW.height);
  lctx.fillStyle = `rgba(5, 10, 28, ${alpha})`;
  lctx.fillRect(0, 0, VIEW.width, VIEW.height);
  lctx.globalCompositeOperation = 'destination-out';
  const holes = [];
  holes.push({ x: g.player.x - g.camera.x, y: g.player.y - g.camera.y, r: g.player.equipped === 'obor' ? 230 : 140 });
  for (const s of g.world.structures) {
    if (s.kind === 'fire' && s.lit) holes.push({ x: s.x - g.camera.x, y: s.y - g.camera.y, r: 250 });
  }
  for (const h of holes) {
    const grad = lctx.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.7, 'rgba(0,0,0,0.85)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = grad;
    lctx.beginPath(); lctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); lctx.fill();
  }
  lctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(lightCanvas, 0, 0);
  // Hujan.
  if (g.dn.rain > 0.05) {
    ctx.strokeStyle = `rgba(180, 200, 230, ${0.35 * g.dn.rain})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 60; i++) {
      const x = (i * 97 + t * 300) % (VIEW.width + 40) - 20;
      const y = (i * 61 + t * 520) % (VIEW.height + 40) - 20;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 18);
    }
    ctx.stroke();
  }
  // Vignette merah saat terluka / sekarat.
  if (g.player.health < 30 && g.screen === 'playing') {
    const pulse = 0.12 + 0.08 * Math.sin(t * 5);
    ctx.fillStyle = `rgba(180, 20, 10, ${pulse})`;
    ctx.fillRect(0, 0, VIEW.width, 10);
    ctx.fillRect(0, VIEW.height - 10, VIEW.width, 10);
    ctx.fillRect(0, 0, 10, VIEW.height);
    ctx.fillRect(VIEW.width - 10, 0, 10, VIEW.height);
  }
}

// ---------------- HUD ----------------

function drawHUD(ctx, g, nowMs) {
  const p = g.player;
  const phase = phaseAt(g.dn.t);
  // Panel statistik kiri atas.
  panel(ctx, 12, 12, 302, 148, 0.72);
  const stats = [
    ['❤️ Health', p.health, '#d94f3d'],
    ['🍖 Lapar', p.hunger, '#e07830'],
    ['💧 Haus', p.thirst, '#4f8fb0'],
    ['⚡ Stamina', p.stamina, '#5da24a'],
    ['🔥 Hangat', p.warmth, '#e8b93c'],
  ];
  stats.forEach(([label, val, color], i) => {
    const y = 30 + i * 24;
    text(ctx, label, 24, y, 13, '#f5efdd', 'left');
    bar(ctx, 118, y - 7, 150, 13, val / 100, color);
    text(ctx, `${Math.round(val)}`, 276, y, 13, '#fff', 'left');
  });
  // Jam hari di tengah atas.
  panel(ctx, VIEW.width / 2 - 190, 12, 380, 56, 0.72);
  text(ctx, `HARI ${Math.min(g.dn.day, DAYS_TO_WIN)}/${DAYS_TO_WIN} · ${phase.name.toUpperCase()}`, VIEW.width / 2, 28, 17, '#ffe08a', 'center');
  bar(ctx, VIEW.width / 2 - 170, 42, 340, 9, g.dn.t, '#e8b93c');
  text(ctx, `SKOR ${g.score}`, VIEW.width / 2, 62, 12, '#cfe8c0', 'center');
  // Panel self-check kanan atas.
  const items = checklistItems(g);
  const done = checklistDone(g);
  const ph = 34 + items.length * 24;
  const px = VIEW.width - 342;
  panel(ctx, px, 12, 330, ph, 0.72);
  text(ctx, `✓ CEK BERTAHAN ${done}/7`, px + 10, 30, 15, done === 7 ? '#8fe388' : '#ffe08a', 'left');
  items.forEach((it, i) => {
    const y = 52 + i * 24;
    text(ctx, it.done ? '✓' : '○', px + 10, y, 14, it.done ? '#8fe388' : '#9a9a8a', 'left');
    text(ctx, it.label, px + 30, y, 12.5, it.done ? '#f5efdd' : '#cfcfc0', 'left');
    text(ctx, it.detail, px + 330 - 10, y, 11, '#a8c8a0', 'right');
  });
  // Hotbar bawah tengah.
  const slot = 58, gap = 6, total = 8 * slot + 7 * gap;
  const x0 = (VIEW.width - total) / 2, y0 = VIEW.height - 76;
  panel(ctx, x0 - 10, y0 - 10, total + 20, slot + 20, 0.6);
  HOTBAR.forEach((id, i) => {
    const x = x0 + i * (slot + gap);
    const count = (p.inv[id] ?? 0) + (p.tools[id] ?? 0);
    const selected = g.selectedSlot === i;
    ctx.fillStyle = selected ? 'rgba(232, 179, 60, 0.35)' : 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.roundRect(x, y0, slot, slot, 8); ctx.fill();
    ctx.strokeStyle = selected ? '#e8b93c' : 'rgba(214,186,120,0.5)';
    ctx.lineWidth = selected ? 2.5 : 1.2;
    ctx.stroke();
    text(ctx, ITEMS[id].glyph, x + slot / 2, y0 + 24, 24, '#fff', 'center');
    if (count > 0) text(ctx, `×${count}`, x + slot - 6, y0 + slot - 10, 12, '#fff', 'right');
    text(ctx, `${i + 1}`, x + 6, y0 + 10, 10, '#cfe8c0', 'left');
  });
  text(ctx, 'C craft · E interaksi · klik tebang / serang', VIEW.width / 2, y0 - 22, 12, '#d8e8c8', 'center');
  // Toasts.
  g.toasts.forEach((toast, i) => {
    ctx.globalAlpha = clamp(toast.life / 0.6, 0, 1);
    text(ctx, toast.text, VIEW.width / 2, 92 + i * 24, 15, '#ffe08a', 'center');
  });
  ctx.globalAlpha = 1;
  // Prompt interaksi.
  if (g.prompt) {
    panel(ctx, VIEW.width / 2 - 170, VIEW.height - 132, 340, 30, 0.75);
    text(ctx, g.prompt, VIEW.width / 2, VIEW.height - 116, 14, '#ffe08a', 'center');
  }
  // Peringatan stat rendah.
  const warn = [];
  if (p.health < 30) warn.push('SEHAT KRITIS — makan / obat!');
  else if (p.hunger < 20) warn.push('LAPAR — cari buah / masak daging!');
  else if (p.thirst < 20) warn.push('HAUS — minum di sungai!');
  else if (p.warmth < 20) warn.push('KEDINGINAN — dekat api unggun!');
  if (warn.length && g.screen === 'playing') {
    const pulse = 0.6 + 0.4 * Math.sin(nowMs / 180);
    ctx.globalAlpha = pulse;
    text(ctx, `⚠ ${warn[0]}`, VIEW.width / 2, 132, 16, '#ff8a7a', 'center');
    ctx.globalAlpha = 1;
  }
}

// ---------------- layar-layar ----------------

function drawTitle(ctx, g, nowMs) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#1d3a24');
  grad.addColorStop(0.55, '#c96a2e');
  grad.addColorStop(1, '#241a12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Siluet pepohonan.
  ctx.fillStyle = 'rgba(10, 26, 14, 0.85)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 53) % VIEW.width;
    const h = 120 + ((i * 37) % 120);
    ctx.beginPath();
    ctx.moveTo(x - 34, VIEW.height);
    ctx.lineTo(x, VIEW.height - h);
    ctx.lineTo(x + 34, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(232, 120, 48, 0.9)';
  ctx.beginPath(); ctx.arc(VIEW.width - 220, 150, 62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(245, 185, 60, 0.9)';
  ctx.beginPath(); ctx.arc(VIEW.width - 220, 150, 46, 0, Math.PI * 2); ctx.fill();

  text(ctx, TITLE_TEXT.title, VIEW.width / 2, 150, 74, '#ffe9b0', 'center');
  text(ctx, TITLE_TEXT.subtitle, VIEW.width / 2, 205, 26, '#ffd9a0', 'center');
  text(ctx, TITLE_TEXT.tagline, VIEW.width / 2, 245, 17, '#f5efdd', 'center');
  panel(ctx, VIEW.width / 2 - 390, 280, 780, 54, 0.6);
  text(ctx, TITLE_TEXT.goal, VIEW.width / 2, 308, 15, '#e8f5d8', 'center');
  TITLE_TEXT.controls.forEach((line, i) => {
    text(ctx, line, VIEW.width / 2, 380 + i * 26, 15, '#d8e8c8', 'center');
  });
  const blink = 0.55 + 0.45 * Math.sin(nowMs / 300);
  ctx.globalAlpha = blink;
  text(ctx, TITLE_TEXT.start, VIEW.width / 2, 560, 22, '#ffe08a', 'center');
  ctx.globalAlpha = 1;
  text(ctx, 'Sebuah game survival orisinal · dimainkan dengan keyboard + mouse', VIEW.width / 2, 610, 13, '#b8c8a8', 'center');
}

function drawCraftMenu(ctx, g) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 700, h = 560, x = (VIEW.width - w) / 2, y = (VIEW.height - h) / 2;
  panel(ctx, x, y, w, h, 0.95);
  text(ctx, '🔨  MENU CRAFT — 12 resep', x + 24, y + 32, 20, '#ffe08a', 'left');
  text(ctx, 'Klik resep untuk craft · C / Esc menutup', x + w - 24, y + 32, 12, '#b8c8a8', 'right');
  RECIPES.forEach((r, i) => {
    const ry = y + 58 + i * 38;
    const nearFire = g.nearFire;
    const can = r.needsFire ? nearFire && hasAll(g, r) : hasAll(g, r);
    const sel = g.selectedRecipe === i;
    ctx.fillStyle = sel ? 'rgba(232,179,60,0.22)' : i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.12)';
    ctx.beginPath(); ctx.roundRect(x + 12, ry - 16, w - 24, 34, 6); ctx.fill();
    text(ctx, `${i + 1}`, x + 26, ry, 13, '#cfe8c0', 'left');
    text(ctx, r.name, x + 52, ry, 15, can ? '#fff' : '#c8c8b8', 'left');
    text(ctx, r.desc, x + 260, ry, 12, '#a8c8a0', 'left');
    const cost = costTextOf(g, r);
    text(ctx, cost, x + w - 24, ry, 12, can ? '#8fe388' : '#ff9a8a', 'right');
  });
  text(ctx, 'Api unggun, pagar, tempat tidur & jerat langsung dibangun di perkemahan.', x + 24, y + h - 18, 13, '#d8e8c8', 'left');
}

function hasAll(g, r) {
  return Object.entries(r.cost).every(([id, n]) => ((g.player.inv[id] ?? 0) + (g.player.tools[id] ?? 0)) >= n);
}

function costTextOf(g, r) {
  return Object.entries(r.cost)
    .map(([id, n]) => {
      const have = (g.player.inv[id] ?? 0) + (g.player.tools[id] ?? 0);
      return `${have}/${n} ${ITEMS[id].name}`;
    })
    .join(' · ');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, '⏸  JEDA', VIEW.width / 2, VIEW.height / 2 - 20, 44, '#ffe08a', 'center');
  text(ctx, 'P — lanjutkan    ·    R — mulai dari awal', VIEW.width / 2, VIEW.height / 2 + 30, 16, '#f5efdd', 'center');
}

function drawWin(ctx, g) {
  ctx.fillStyle = 'rgba(8, 30, 12, 0.82)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, '🌅  KAMU BERTAHAN!', VIEW.width / 2, 150, 52, '#ffe08a', 'center');
  text(ctx, 'Fajar hari ke-3 menyingsing — hutan Kalimantan berhasil kau taklukkan.', VIEW.width / 2, 205, 18, '#e8f5d8', 'center');
  panel(ctx, VIEW.width / 2 - 300, 250, 600, 240, 0.8);
  winLines(g).forEach((line, i) => {
    text(ctx, line, VIEW.width / 2, 285 + i * 34, 17, '#f5efdd', 'center');
  });
  text(ctx, `SKOR AKHIR: ${g.score}`, VIEW.width / 2, 530, 26, '#ffd23c', 'center');
  text(ctx, 'R — main lagi', VIEW.width / 2, 590, 16, '#cfe8c0', 'center');
}

function drawLose(ctx, g) {
  ctx.fillStyle = 'rgba(24, 8, 8, 0.85)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, '🌑  SENJA TERAKHIRMU TIBA', VIEW.width / 2, 150, 46, '#ff8a7a', 'center');
  text(ctx, g.deathCause || 'Hutan menelanmu sebelum fajar.', VIEW.width / 2, 205, 18, '#f5efdd', 'center');
  panel(ctx, VIEW.width / 2 - 300, 250, 600, 200, 0.8);
  loseLines(g).forEach((line, i) => {
    text(ctx, line, VIEW.width / 2, 285 + i * 34, 17, '#f5efdd', 'center');
  });
  text(ctx, `SKOR: ${g.score}`, VIEW.width / 2, 480, 24, '#ffd23c', 'center');
  text(ctx, 'R — coba lagi', VIEW.width / 2, 540, 16, '#cfe8c0', 'center');
}
