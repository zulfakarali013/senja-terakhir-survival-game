// Layar penuh: judul, menu craft, menang, dan kalah.
import { VIEW, RECIPES, RESOURCES } from './config.js';
import { canCraft, recipeCostText } from './craft.js';
import { countItem } from './player.js';

function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function panel(ctx, x, y, w, h, alpha = 0.8) {
  ctx.fillStyle = `rgba(8,14,8,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,150,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawScreen(ctx, g, which, nowMs) {
  ctx.fillStyle = '#16281a';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Hutan senja di latar: siluet pohon acak yang tenang.
  ctx.fillStyle = '#1d3a1e';
  for (let i = 0; i < 26; i++) {
    const x = ((i * 197) % 1300) - 10;
    const h = 120 + ((i * 53) % 90);
    ctx.beginPath();
    ctx.arc(x, VIEW.height - h + 60, 46 + (i % 3) * 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ff9a4d';
  ctx.beginPath();
  ctx.arc(VIEW.width - 220, 130, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,154,77,0.25)';
  ctx.beginPath();
  ctx.arc(VIEW.width - 220, 130, 84, 0, Math.PI * 2);
  ctx.fill();
  if (which === 'title') {
    text(ctx, '🌿 SENJA TERAKHIR 🌿', VIEW.width / 2, 120, 52, '#ffd166', 'center');
    text(ctx, '3 Hari 3 Malam di Hutan Kalimantan', VIEW.width / 2, 172, 24, '#e8e0cc', 'center');
    panel(ctx, VIEW.width / 2 - 330, 220, 660, 190);
    const lines = [
      '🌳 Kumpulkan 8 sumber daya — kayu, batu, buah, jamur, daun, rotan, bambu, daging',
      '🛠  Craft 12 resep yang menjawab bahaya — kapak, tombak, api unggun, pagar, bedeng',
      '🐅  Siang aman untuk berkumpul · malam harimau & penunggu hutan memburu',
      '🔥  Api unggun adalah zona aman — jaga tetap menyala, tidur di bedeng sampai fajar',
      '🏆  Bertahan sampai fajar hari ke-4 untuk menang',
    ];
    lines.forEach((l, i) => text(ctx, l, VIEW.width / 2 - 310, 246 + i * 32, 16, '#f2ead8', 'left', 'normal'));
    const blink = Math.sin(nowMs / 350) > -0.2;
    if (blink) text(ctx, '▶  Klik atau tekan ENTER untuk mulai', VIEW.width / 2, 470, 24, '#8affc1', 'center');
    text(ctx, 'WASD bergerak · Shift lari · Klik tebang/serang · C craft · E pakai/minum · P jeda · R ulang', VIEW.width / 2, 530, 14, '#c9d1d9', 'center');
    text(ctx, 'Game survival 2D orisinal — dimainkan dengan keyboard + mouse, tanpa jaringan', VIEW.width / 2, 560, 13, '#9aa39a', 'center');
  } else if (which === 'win') {
    text(ctx, '🌅 KAMU BERTAHAN!', VIEW.width / 2, 150, 54, '#8affc1', 'center');
    text(ctx, 'Fajar hari ke-4 menyingsing. Hutan Kalimantan takluk di tanganmu.', VIEW.width / 2, 205, 20, '#e8e0cc', 'center');
    drawScoreCard(ctx, g, 260);
    text(ctx, 'Tekan R untuk bermain lagi', VIEW.width / 2, 560, 18, '#ffd166', 'center');
  } else if (which === 'lose') {
    text(ctx, '🥀 KAMU TIDAK BERTAHAN', VIEW.width / 2, 150, 48, '#ff6b5e', 'center');
    text(ctx, `Penyebab: ${g.deathCause || 'Hutan yang tak kenal ampun'}.`, VIEW.width / 2, 205, 20, '#e8e0cc', 'center');
    drawScoreCard(ctx, g, 260);
    text(ctx, 'Tekan R untuk mencoba lagi', VIEW.width / 2, 560, 18, '#ffd166', 'center');
  }
}

function drawScoreCard(ctx, g, y0, alpha = 0.8) {
  panel(ctx, VIEW.width / 2 - 250, y0, 500, 240, alpha);
  const rows = [
    ['Skor akhir', String(g.score.total)],
    ['Hari bertahan', `${Math.min(g.sky.day, 4)} / 4`],
    ['Item dikumpulkan', `${g.score.gathered} item`],
    ['Resep di-craft', `${g.score.crafted} resep`],
    ['Bangunan didirikan', `${g.score.built} bangunan`],
    ['Musuh ditumbangkan', `${g.score.kills} musuh`],
  ];
  rows.forEach(([k, v], i) => {
    const y = y0 + 30 + i * 36;
    text(ctx, k, VIEW.width / 2 - 220, y, 17, '#f2ead8', 'left', 'normal');
    text(ctx, v, VIEW.width / 2 + 220, y, 17, '#ffd166', 'right');
  });
}

// Layar menang DI ATAS dunia: perkemahan tetap terlihat, fajar gradien senja,
// matahari terbit gradien radial, kartu skor semi-transparan.
export function drawWinOverlay(ctx, g, nowMs) {
  // Cuci gradien senja di atas dunia yang sudah digambar.
  const wash = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  wash.addColorStop(0, 'rgba(255,138,76,0.30)');
  wash.addColorStop(0.45, 'rgba(255,180,110,0.10)');
  wash.addColorStop(1, 'rgba(10,16,30,0.20)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Matahari terbit: halo gradien + inti terang.
  const sunX = VIEW.width - 230;
  const sunY = 138;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 165);
  halo.addColorStop(0, 'rgba(255,205,130,0.75)');
  halo.addColorStop(0.35, 'rgba(255,150,70,0.35)');
  halo.addColorStop(1, 'rgba(255,150,70,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 165, 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(sunX - 10, sunY - 10, 4, sunX, sunY, 52);
  core.addColorStop(0, '#ffe9bb');
  core.addColorStop(0.7, '#ffb35c');
  core.addColorStop(1, '#ff8a3d');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 52, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '🌅 KAMU BERTAHAN!', VIEW.width / 2, 150, 54, '#8affc1', 'center');
  text(ctx, 'Fajar hari ke-4 menyingsing. Hutan Kalimantan takluk di tanganmu.', VIEW.width / 2, 205, 20, '#fff6e0', 'center');
  drawScoreCard(ctx, g, 260, 0.62);
  text(ctx, 'Tekan R untuk bermain lagi', VIEW.width / 2, 560, 18, '#ffd166', 'center');
}

// Menu craft: 12 resep dalam grid 3×4, klik untuk membuat.
export function drawCraftMenu(ctx, g) {
  const p = g.player;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x0 = VIEW.width / 2 - 420;
  const y0 = 76;
  panel(ctx, x0, y0, 840, 540);
  text(ctx, '🛠  MENU CRAFT — 12 resep', VIEW.width / 2, y0 + 30, 24, '#ffd166', 'center');
  text(ctx, 'Klik resep untuk membuat · C / Esc untuk tutup', VIEW.width / 2, y0 + 58, 14, '#c9d1d9', 'center');
  const cw = 264;
  const ch = 100;
  RECIPES.forEach((r, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = x0 + 16 + col * (cw + 8);
    const y = y0 + 82 + row * (ch + 8);
    const ok = canCraft(p, r);
    ctx.fillStyle = ok ? 'rgba(60,110,55,0.55)' : 'rgba(40,40,40,0.55)';
    ctx.beginPath();
    ctx.roundRect(x, y, cw, ch, 10);
    ctx.fill();
    ctx.strokeStyle = ok ? '#8affc1' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = ok ? 2 : 1;
    ctx.stroke();
    ctx.font = '30px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.glyph, x + 12, y + 26);
    text(ctx, r.name, x + 52, y + 22, 15, ok ? '#f2ead8' : '#9aa39a', 'left');
    text(ctx, r.desc, x + 12, y + 52, 12, '#c9d1d9', 'left', 'normal');
    const cost = recipeCostText(r);
    const have = Object.entries(r.cost).map(([id, n]) => `${countItem(p, id)}/${n}`).join('  ');
    text(ctx, `Biaya: ${cost}`, x + 12, y + 74, 12, ok ? '#8affc1' : '#ff9a8a', 'left', 'normal');
    text(ctx, `Punya: ${have}`, x + 12, y + 92, 11, '#9aa39a', 'left', 'normal');
  });
  // Inventaris saat ini di bawah grid.
  const inv = p.inv.map((s) => `${RESOURCES[s.id]?.glyph ?? '📦'} ${s.id} ×${s.n}`).join('   ');
  text(ctx, inv || 'Inventaris kosong — kumpulkan dulu!', VIEW.width / 2, y0 + 540 - 18, 14, '#ffd166', 'center');
}

// Hit-test menu craft: kembalikan id resep di titik klik (atau null).
export function craftHit(g, mx, my) {
  const x0 = VIEW.width / 2 - 420;
  const y0 = 76;
  const cw = 264;
  const ch = 100;
  for (let i = 0; i < RECIPES.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = x0 + 16 + col * (cw + 8);
    const y = y0 + 82 + row * (ch + 8);
    if (mx >= x && mx <= x + cw && my >= y && my <= y + ch) return RECIPES[i].id;
  }
  return null;
}
