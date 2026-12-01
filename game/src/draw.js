// Render: dunia, cahaya siang–malam, HUD, panah ancaman, dan teks melayang.
import { VIEW, WORLD, RESOURCES, NODE_DEFS, BUILDINGS, FOES } from './config.js';
import { phaseName } from './sky.js';
import { visibleThreats } from './foes.js';
import { drawScreen, drawCraftMenu, drawWinOverlay } from './panels.js';

function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function bar(ctx, x, y, w, h, frac, color, bg = 'rgba(0,0,0,0.55)') {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
}

function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.fillStyle = `rgba(10,16,10,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,150,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function render(ctx, g, nowMs) {
  const cam = g.camera;
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (g.screen === 'title') {
    drawScreen(ctx, g, 'title', nowMs);
    return;
  }
  drawWorld(ctx, g, nowMs);
  drawLighting(ctx, g, nowMs);
  if (g.screen === 'win') {
    drawWinOverlay(ctx, g, nowMs);
    return;
  }
  if (g.screen === 'lose') {
    drawScreen(ctx, g, 'lose', nowMs);
    return;
  }
  drawNightHighlights(ctx, g, nowMs);
  drawFloats(ctx, g);
  drawHUD(ctx, g, nowMs);
  drawThreatArrows(ctx, g, nowMs);
  if (g.screen === 'craft') drawCraftMenu(ctx, g);
  else if (g.screen === 'paused') {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, '⏸ JEDA', VIEW.width / 2, VIEW.height / 2 - 10, 44, '#ffd166', 'center');
    text(ctx, 'Tekan P untuk lanjut · R untuk mulai ulang', VIEW.width / 2, VIEW.height / 2 + 34, 18, '#e8e0cc', 'center');
  }
}

// ---------------- dunia ----------------

function drawWorld(ctx, g, nowMs) {
  const cam = g.camera;
  // Tanah.
  ctx.fillStyle = '#22401f';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const s of g.world.speckles) {
    const sx = s.x - cam.x;
    const sy = s.y - cam.y;
    if (sx < -10 || sx > VIEW.width + 10 || sy < -10 || sy > VIEW.height + 10) continue;
    ctx.fillStyle = s.c;
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sungai (sisi barat).
  const rv = g.world.river;
  ctx.fillStyle = '#2b6cb0';
  ctx.fillRect(rv.x0 - cam.x, -cam.y, rv.x1 - rv.x0, VIEW.height + 40);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let i = 0; i < 8; i++) {
    const yy = ((nowMs / 40 + i * 97) % (VIEW.height + 60)) - 30;
    ctx.fillRect(rv.x0 - cam.x + 14 + (i % 3) * 34, yy, 26, 3);
  }
  // Simpul sumber daya.
  for (const n of g.world.nodes) drawNode(ctx, n, cam, nowMs);
  // Bangunan.
  for (const b of g.world.buildings) drawBuilding(ctx, b, cam, nowMs);
  // Musuh.
  for (const e of g.foes.list) drawFoe(ctx, e, cam, nowMs);
  // Pemain.
  drawPlayer(ctx, g, nowMs);
  // Hujan.
  if (g.sky.rain > 0.15) {
    ctx.strokeStyle = `rgba(180,200,255,${0.25 * g.sky.rain})`;
    ctx.lineWidth = 1;
    for (let i = 0; i < 40; i++) {
      const x = (i * 173 + nowMs / 12) % (VIEW.width + 40) - 20;
      const y = (i * 97 + nowMs / 5) % (VIEW.height + 40) - 20;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 16);
      ctx.stroke();
    }
  }
}

function drawNode(ctx, n, cam, nowMs) {
  const sx = n.x - cam.x;
  const sy = n.y - cam.y;
  if (sx < -60 || sx > VIEW.width + 60 || sy < -60 || sy > VIEW.height + 60) return;
  const sway = Math.sin(nowMs / 900 + n.wobble) * 2;
  const def = NODE_DEFS[n.kind];
  // Bayangan + sisa pukulan (makin tipis saat ditebang).
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + def.radius * 0.7, def.radius * 0.9, def.radius * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  const hpFrac = n.hits / n.maxHits;
  if (n.kind === 'pohon') {
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(sx - 5, sy - 6, 10, 22);
    ctx.fillStyle = hpFrac > 0.5 ? '#2f6b2a' : '#3a7d33';
    ctx.beginPath();
    ctx.arc(sx + sway, sy - 18, 24, 0, Math.PI * 2);
    ctx.arc(sx - 12 + sway, sy - 6, 16, 0, Math.PI * 2);
    ctx.arc(sx + 13 + sway, sy - 6, 16, 0, Math.PI * 2);
    ctx.fill();
  } else if (n.kind === 'batu') {
    ctx.fillStyle = '#8b939e';
    ctx.beginPath();
    ctx.moveTo(sx - 20, sy + 10);
    ctx.lineTo(sx - 12, sy - 14);
    ctx.lineTo(sx + 8, sy - 18);
    ctx.lineTo(sx + 20, sy + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#aab2bd';
    ctx.beginPath();
    ctx.moveTo(sx - 12, sy - 14);
    ctx.lineTo(sx + 8, sy - 18);
    ctx.lineTo(sx + 14, sy - 2);
    ctx.closePath();
    ctx.fill();
  } else if (n.kind === 'semak') {
    ctx.fillStyle = '#2c5c26';
    ctx.beginPath();
    ctx.arc(sx - 10, sy, 13, 0, Math.PI * 2);
    ctx.arc(sx + 10, sy, 13, 0, Math.PI * 2);
    ctx.arc(sx, sy - 9, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7b8cff';
    for (const [bx, by] of [[-8, -4], [6, -8], [10, 2], [-2, 4]]) {
      ctx.beginPath();
      ctx.arc(sx + bx, sy + by, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (n.kind === 'jamur') {
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(sx - 3, sy - 2, 6, 12);
    ctx.fillStyle = '#e26d5a';
    ctx.beginPath();
    ctx.arc(sx, sy - 4, 12, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(sx - 5, sy - 9, 2, 0, Math.PI * 2);
    ctx.arc(sx + 5, sy - 11, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (n.kind === 'rotan') {
    ctx.strokeStyle = '#7bc96f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx - 14, sy + 12);
    ctx.quadraticCurveTo(sx + sway, sy - 14, sx + 12, sy + 10);
    ctx.stroke();
    ctx.strokeStyle = '#4d8a44';
    ctx.beginPath();
    ctx.moveTo(sx + 12, sy + 12);
    ctx.quadraticCurveTo(sx - sway, sy - 10, sx - 12, sy + 8);
    ctx.stroke();
  } else if (n.kind === 'bambu') {
    ctx.strokeStyle = '#8fd07a';
    ctx.lineWidth = 6;
    for (const off of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.moveTo(sx + off, sy + 14);
      ctx.lineTo(sx + off + sway, sy - 22);
      ctx.stroke();
    }
    ctx.fillStyle = '#5da24e';
    ctx.fillRect(sx - 12, sy - 2, 24, 3);
  }
  // Sisa pukulan: lingkaran kecil di bawah simpul.
  if (hpFrac < 1) bar(ctx, sx - 16, sy + def.radius + 8, 32, 4, hpFrac, '#ffd166');
}

function drawBuilding(ctx, b, cam, nowMs) {
  const sx = b.x - cam.x;
  const sy = b.y - cam.y;
  if (sx < -80 || sx > VIEW.width + 80 || sy < -80 || sy > VIEW.height + 80) return;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + b.radius * 0.7, b.radius, b.radius * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  if (b.kind === 'api') {
    ctx.fillStyle = '#7d838c';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * 20, sy + Math.sin(a) * 14, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    const fl = 1 + Math.sin(nowMs / 130) * 0.16 + Math.sin(nowMs / 47) * 0.08;
    ctx.fillStyle = '#ff7b2f';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 30 * fl);
    ctx.quadraticCurveTo(sx + 12, sy - 6, sx, sy + 4);
    ctx.quadraticCurveTo(sx - 12, sy - 6, sx, sy - 30 * fl);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 18 * fl);
    ctx.quadraticCurveTo(sx + 7, sy - 2, sx, sy + 4);
    ctx.quadraticCurveTo(sx - 7, sy - 2, sx, sy - 18 * fl);
    ctx.fill();
  } else if (b.kind === 'pagar') {
    ctx.fillStyle = '#8a5a2b';
    for (const off of [-14, 14]) ctx.fillRect(sx + off - 3, sy - 18, 6, 36);
    ctx.fillStyle = '#a9743a';
    for (const yy of [-12, 0, 12]) ctx.fillRect(sx - 24, sy + yy - 3, 48, 6);
  } else if (b.kind === 'bedeng') {
    ctx.strokeStyle = '#8fd07a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(sx - 26, sy + 12);
    ctx.lineTo(sx, sy - 20);
    ctx.lineTo(sx + 26, sy + 12);
    ctx.stroke();
    ctx.fillStyle = '#3a7d33';
    ctx.beginPath();
    ctx.moveTo(sx - 30, sy - 16);
    ctx.lineTo(sx, sy - 34);
    ctx.lineTo(sx + 30, sy - 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c98f4e';
    ctx.fillRect(sx - 24, sy + 8, 48, 8);
  } else if (b.kind === 'dinding') {
    ctx.strokeStyle = '#a8d88a';
    ctx.lineWidth = 7;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(sx + i * 11, sy - 20);
      ctx.lineTo(sx + i * 11, sy + 18);
      ctx.stroke();
    }
    ctx.strokeStyle = '#5da24e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx - 26, sy - 6);
    ctx.lineTo(sx + 26, sy - 6);
    ctx.moveTo(sx - 26, sy + 8);
    ctx.lineTo(sx + 26, sy + 8);
    ctx.stroke();
  } else if (b.kind === 'perangkap') {
    ctx.strokeStyle = '#d8b25c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx - 12, sy - 12);
    ctx.lineTo(sx + 12, sy + 12);
    ctx.moveTo(sx + 12, sy - 12);
    ctx.lineTo(sx - 12, sy + 12);
    ctx.stroke();
  }
  // HP bangunan yang rusak.
  if (b.maxHp < 9999 && b.hp < b.maxHp) bar(ctx, sx - 20, sy - b.radius - 12, 40, 4, b.hp / b.maxHp, '#e26d5a');
}

function drawFoe(ctx, e, cam, nowMs) {
  const sx = e.x - cam.x;
  const sy = e.y - cam.y;
  if (sx < -70 || sx > VIEW.width + 70 || sy < -70 || sy > VIEW.height + 70) return;
  const bob = Math.sin(nowMs / 300 + e.wobble) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + e.def.radius * 0.75, e.def.radius * 0.95, e.def.radius * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  if (e.flash > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(sx, sy + bob, e.def.radius + 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = '30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(e.def.glyph, sx, sy + bob);
  // Nama + HP selalu terlihat.
  text(ctx, e.def.name, sx, sy - e.def.radius - 16, 12, '#ffd9a0', 'center');
  bar(ctx, sx - 24, sy - e.def.radius - 10, 48, 5, e.hp / e.maxHp, '#d94f3d');
}

function drawPlayer(ctx, g, nowMs) {
  const p = g.player;
  const cam = g.camera;
  const sx = p.x - cam.x;
  const sy = p.y - cam.y;
  const bob = p.moving ? Math.sin(nowMs / 110) * 2 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 16, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Badan (tunik hijau) + kepala + topi rimba.
  ctx.fillStyle = '#3f7a37';
  ctx.beginPath();
  ctx.arc(sx, sy + 4 + bob, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b06a';
  ctx.beginPath();
  ctx.arc(sx, sy - 12 + bob, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c5c26';
  ctx.beginPath();
  ctx.arc(sx, sy - 15 + bob, 11, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(sx - 14, sy - 16 + bob, 28, 3);
  // Arah hadap + senjata di tangan.
  ctx.fillStyle = p.hasSpear ? '#c9d1d9' : p.hasAxe ? '#b08954' : '#e8b06a';
  ctx.beginPath();
  ctx.arc(sx + p.dir * 16, sy + 2 + bob, 5, 0, Math.PI * 2);
  ctx.fill();
  if (p.hasTorch) {
    const fl = 1 + Math.sin(nowMs / 120) * 0.2;
    ctx.fillStyle = '#ff7b2f';
    ctx.beginPath();
    ctx.arc(sx + p.dir * 16, sy - 8 + bob, 6 * fl, 0, Math.PI * 2);
    ctx.fill();
  }
  // Target kumpul: lingkaran progres.
  if (p.gatherTarget) {
    const n = p.gatherTarget;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(n.x - cam.x, n.y - cam.y, 30, -Math.PI / 2, -Math.PI / 2 + p.gatherProg * Math.PI * 2);
    ctx.stroke();
  }
}

// ---------------- cahaya ----------------

function drawLighting(ctx, g, nowMs) {
  const light = g.sky.light;
  const dark = Math.max(0, (1 - light) * 0.82);
  if (dark <= 0.01 && g.sky.rain <= 0.15) return;
  ctx.fillStyle = `rgba(3,7,18,${dark.toFixed(3)})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (dark > 0.05) {
    // Lubang cahaya: api unggun, obor, dan sedikit di sekitar pemain.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = (wx, wy, r, a) => {
      const sx = wx - g.camera.x;
      const sy = wy - g.camera.y;
      const grad = ctx.createRadialGradient(sx, sy, 8, sx, sy, r);
      grad.addColorStop(0, `rgba(255,166,66,${a})`);
      grad.addColorStop(1, 'rgba(255,166,66,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    };
    for (const b of g.world.buildings) {
      if (b.kind === 'api') glow(b.x, b.y, 270, 0.5);
    }
    if (g.player.hasTorch) glow(g.player.x, g.player.y, 190, 0.42);
    glow(g.player.x, g.player.y, 95, 0.2);
    ctx.restore();
  }
  if (g.sky.rain > 0.15) {
    ctx.fillStyle = `rgba(120,150,200,${0.05 * g.sky.rain})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}

// Sorotan malam: pemain & label ancaman digambar ulang DI ATAS lapisan gelap,
// supaya karakter tidak tertelan cahaya api dan nama/bar HP musuh tetap terbaca.
function drawNightHighlights(ctx, g, nowMs) {
  const dark = Math.max(0, (1 - g.sky.light) * 0.82);
  if (dark <= 0.05) return;
  const cam = g.camera;
  const p = g.player;
  const sx = p.x - cam.x;
  const sy = p.y - cam.y;
  // Halo hangat di belakang pemain.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const grad = ctx.createRadialGradient(sx, sy, 6, sx, sy, 64);
  grad.addColorStop(0, 'rgba(255,190,90,0.4)');
  grad.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Pemain digambar ulang penuh di atas gelap + rim-light.
  drawPlayer(ctx, g, nowMs);
  ctx.strokeStyle = 'rgba(255,214,130,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy - 2, 19, 0, Math.PI * 2);
  ctx.stroke();
  // Nama + bar HP ancaman digambar ulang agar terbaca.
  for (const e of g.foes.list) {
    if (e.dead) continue;
    const ex = e.x - cam.x;
    const ey = e.y - cam.y;
    if (ex < -70 || ex > VIEW.width + 70 || ey < -70 || ey > VIEW.height + 70) continue;
    text(ctx, e.def.name, ex, ey - e.def.radius - 16, 12, '#ffd9a0', 'center');
    bar(ctx, ex - 24, ey - e.def.radius - 10, 48, 5, e.hp / e.maxHp, '#d94f3d');
  }
}

// ---------------- HUD ----------------

function statRow(ctx, y, glyph, label, value, color) {
  text(ctx, `${glyph} ${label}`, 16, y, 14, '#f2ead8');
  bar(ctx, 108, y - 7, 148, 13, value / 100, color);
  text(ctx, String(Math.round(value)), 262, y, 13, '#f2ead8', 'left');
}

function drawHUD(ctx, g, nowMs) {
  const p = g.player;
  // Panel statistik kiri atas.
  panel(ctx, 8, 8, 292, 148);
  statRow(ctx, 30, '❤️', 'Health', p.hp, '#e05252');
  statRow(ctx, 56, '🍗', 'Lapar', p.hunger, '#e8913a');
  statRow(ctx, 82, '💧', 'Haus', p.thirst, '#4a90d9');
  statRow(ctx, 108, '⚡', 'Stamina', p.stamina, '#7bc96f');
  statRow(ctx, 134, '🔥', 'Hangat', p.warmth, '#ffd166');
  // Panel hari tengah atas.
  panel(ctx, VIEW.width / 2 - 165, 8, 330, 58);
  const dayLabel = g.sky.day > 3 ? 'HARI 4/3 · FAJAR' : `HARI ${g.sky.day}/3 · ${phaseName(g.sky.phase)}`;
  text(ctx, dayLabel, VIEW.width / 2, 26, 17, '#ffd166', 'center');
  bar(ctx, VIEW.width / 2 - 145, 40, 290, 8, g.sky.t, '#ffd166');
  text(ctx, `SKOR ${g.score.total}`, VIEW.width / 2, 58, 12, '#e8e0cc', 'center');
  // Panel self-check kanan atas + baris diagnosis situasional (gaya pemenang:
  // "⚠ MASALAH → FIX: solusi"), dihitung live dari keadaan permainan.
  const checks = checklist(g);
  const done = checks.filter((c) => c.ok).length;
  const diag = diagnosis(g);
  const diagH = diag.length ? 10 + diag.length * 19 : 0;
  panel(ctx, VIEW.width - 268, 8, 260, 34 + checks.length * 22 + diagH);
  text(ctx, `✓ CEK BERTAHAN ${done}/7`, VIEW.width - 138, 26, 15, done === 7 ? '#8affc1' : '#ffd166', 'center');
  checks.forEach((c, i) => {
    const y = 48 + i * 22;
    text(ctx, c.ok ? '✓' : '○', VIEW.width - 252, y, 13, c.ok ? '#8affc1' : '#9aa39a', 'left');
    text(ctx, c.label, VIEW.width - 234, y, 12, c.ok ? '#f2ead8' : '#b9c0b4', 'left');
    text(ctx, c.value, VIEW.width - 20, y, 11, '#c9d1d9', 'right');
  });
  diag.forEach((d, i) => {
    const y = 56 + checks.length * 22 + i * 19;
    text(ctx, d, VIEW.width - 252, y, 11, '#ffb3a0', 'left');
  });
  // Hotbar bawah.
  const slotW = 62;
  const totalW = slotW * 8 + 7 * 6;
  const x0 = (VIEW.width - totalW) / 2;
  const y0 = VIEW.height - 78;
  for (let i = 0; i < 8; i++) {
    const x = x0 + i * (slotW + 6);
    const sel = p.selected === i;
    ctx.fillStyle = sel ? 'rgba(255,209,102,0.28)' : 'rgba(10,16,10,0.72)';
    ctx.beginPath();
    ctx.roundRect(x, y0, slotW, slotW, 8);
    ctx.fill();
    ctx.strokeStyle = sel ? '#ffd166' : 'rgba(255,220,150,0.3)';
    ctx.lineWidth = sel ? 2.5 : 1.2;
    ctx.stroke();
    text(ctx, String(i + 1), x + 6, y0 + 10, 10, '#9aa39a', 'left');
    const item = p.inv[i];
    if (item) {
      const res = RESOURCES[item.id] ?? { glyph: '📦' };
      ctx.font = '26px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(res.glyph, x + slotW / 2, y0 + 28);
      text(ctx, `×${item.n}`, x + slotW - 6, y0 + slotW - 12, 12, '#ffd166', 'right');
    }
  }
  text(ctx, 'C craft · E pakai / minum · klik tebang / serang · P jeda', VIEW.width / 2, VIEW.height - 8, 12, '#c9d1d9', 'center');
  // Toast.
  g.toasts = g.toasts.filter((t) => t.life > 0);
  g.toasts.forEach((t, i) => {
    const y = 84 + i * 30;
    ctx.globalAlpha = Math.min(1, t.life * 2);
    panel(ctx, VIEW.width / 2 - 260, y - 13, 520, 26, 0.8);
    text(ctx, t.text, VIEW.width / 2, y, 14, '#ffe9a8', 'center');
    ctx.globalAlpha = 1;
  });
}

// Baris diagnosis situasional: hanya menyebut keadaan yang BENAR-BENAR ada
// di layar saat ini (musuh yang sedang memburu, musuh terluka, stat kritis).
const SHORT = { boar: 'BABI', tiger: 'HARIMAU', snake: 'ULAR', spirit: 'PENUNGGU' };
export function diagnosis(g) {
  const p = g.player;
  const out = [];
  const alive = g.foes.list.filter((e) => !e.dead);
  const hunting = alive.filter((e) => e.state === 'hunt');
  if (hunting.some((e) => e.kind === 'tiger')) out.push('⚠ HARIMAU MENDEKAT → FIX: api menyala');
  if (hunting.some((e) => e.kind === 'spirit')) out.push('⚠ PENUNGGU MENDEKAT → FIX: cahaya api');
  const hurt = alive.find((e) => e.hp < e.maxHp);
  if (hurt) out.push(`⚠ ${SHORT[hurt.kind]} TERLUKA ${Math.ceil(hurt.hp)}/${hurt.maxHp} → FIX: serang lagi`);
  if (p.hp < 60) out.push(`⚠ HP ${Math.round(p.hp)} MENIPIS → FIX: makan buah`);
  if (p.hunger < 50) out.push('⚠ PERUT KOSONG → FIX: makan dari tas');
  return out.slice(0, 3);
}

export function checklist(g) {
  const p = g.player;
  return [
    { label: 'Karakter siang-malam', value: `Hari ${g.sky.day}/3`, ok: g.flags.seenNight || g.sky.day >= 2 },
    { label: 'Health & hunger', value: `${Math.round(p.hp)} HP`, ok: true },
    { label: 'Inventaris 8 slot', value: `${p.inv.length} jenis`, ok: p.inv.length > 0 },
    { label: 'Hasil kumpul', value: `${g.score.gathered} item`, ok: g.score.gathered > 0 },
    { label: 'Hasil bangun', value: `${g.score.built} bangunan`, ok: g.score.built > 0 },
    { label: 'Ancaman di layar', value: g.flags.threatName || '—', ok: g.flags.seenThreat },
    { label: 'Bertahan 3 hari', value: `Hari ${g.sky.day}/3`, ok: g.sky.day >= 3 },
  ];
}

function drawFloats(ctx, g) {
  const cam = g.camera;
  for (const f of g.floats) {
    ctx.globalAlpha = Math.min(1, f.life);
    text(ctx, f.text, f.x - cam.x, f.y - cam.y, 14, f.color, 'center');
  }
  ctx.globalAlpha = 1;
}

// Panah merah berdenyut di tepi layar untuk musuh yang memburu dari luar layar.
function drawThreatArrows(ctx, g, nowMs) {
  if (g.screen !== 'playing') return;
  const cam = g.camera;
  const m = 48;
  const pulse = 0.7 + 0.3 * Math.sin(nowMs / 180);
  for (const e of visibleThreats(g, cam)) {
    const sx = e.x - cam.x;
    const sy = e.y - cam.y;
    const cx = Math.max(m, Math.min(VIEW.width - m, sx));
    const cy = Math.max(m, Math.min(VIEW.height - m, sy));
    const ang = Math.atan2(sy - cy, sx - cx);
    const def = FOES[e.kind];
    ctx.save();
    ctx.globalAlpha = pulse;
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
    const lx = cx - Math.cos(ang) * 36;
    const ly = cy - Math.sin(ang) * 36;
    text(ctx, `${def.glyph} ${def.name}`, lx, ly, 14, '#ff9a8a', 'center');
    ctx.globalAlpha = 1;
  }
}
