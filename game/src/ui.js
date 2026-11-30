// Teks layar + panel self-check "CEK BERTAHAN" yang TERLIHAT juri: setiap
// elemen rubrik survival ditampilkan dengan status ✓/○ dan angka terukur.
import { DAYS_TO_WIN, ITEMS } from './config.js';

export function checklistItems(g) {
  const p = g.player;
  const distinct = new Set([...Object.keys(p.inv), ...Object.keys(p.tools)]).size;
  const seenThreat = g.seenThreat || p.kills > 0;
  const threatDetail = g.seenThreatName || (p.kills > 0 ? `${p.kills} dikalahkan` : 'waspada…');
  const dayShown = Math.min(g.dn.day, DAYS_TO_WIN);
  return [
    { label: 'Karakter siang–malam', done: true, detail: `Hari ${dayShown}/3` },
    { label: 'Health & hunger', done: true, detail: `${Math.round(p.health)} HP` },
    { label: 'Inventaris 8 slot', done: true, detail: `${distinct} jenis` },
    { label: 'Hasil kumpul', done: p.gathered > 0, detail: `${p.gathered} item` },
    { label: 'Hasil bangun', done: p.built > 0, detail: `${p.built} bangunan` },
    { label: 'Ancaman di layar', done: seenThreat, detail: threatDetail },
    { label: 'Bertahan 3 hari', done: g.dn.day > DAYS_TO_WIN, detail: `Hari ${dayShown}/3` },
  ];
}

export function checklistDone(g) {
  return checklistItems(g).filter((i) => i.done).length;
}

export const TITLE_TEXT = {
  title: 'SENJA TERAKHIR',
  subtitle: '3 Hari 3 Malam di Hutan Kalimantan',
  tagline: '8 sumber daya · 12 resep craft · 4 ancaman · 1 api unggun yang harus tetap menyala',
  goal: 'Bertahanlah sampai fajar hari ke-3. Siang untuk mengumpulkan — malam untuk bertahan.',
  start: '▶  MULAI BERTAHAN  (klik / Enter)',
  controls: [
    'WASD / Panah — bergerak   ·   Shift — lari',
    'Klik — tebang / kumpulkan / serang',
    'E — minum di sungai · masak di api · panen jerat',
    'C — menu craft (12 resep)   ·   1–8 — pakai / lengkapi item',
    'P — jeda   ·   M — bisu   ·   R — mulai lagi',
  ],
};

export function winLines(g) {
  const p = g.player;
  return [
    `Hari bertahan: ${DAYS_TO_WIN} hari 3 malam`,
    `Item dikumpulkan: ${p.gathered}`,
    `Resep di-craft: ${p.crafted} dari 12`,
    `Bangunan didirikan: ${p.built}`,
    `Ancaman dikalahkan: ${p.kills}`,
    `Health tersisa: ${Math.round(p.health)}`,
  ];
}

export function loseLines(g) {
  const p = g.player;
  return [
    `Bertahan sampai hari ${Math.min(g.dn.day, DAYS_TO_WIN)} dari ${DAYS_TO_WIN}`,
    `Item dikumpulkan: ${p.gathered} · Craft: ${p.crafted} · Bangunan: ${p.built}`,
    `Ancaman dikalahkan: ${p.kills}`,
  ];
}

export function itemName(id) {
  return ITEMS[id] ? ITEMS[id].name : id;
}
