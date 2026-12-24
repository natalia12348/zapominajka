// Forgetting model. Stability S (days) is the time after which recall drops to 90%.
import { SPECIES } from './species.js';
export const DAY = 86400000, DAILY = 3;

export const plain = (s) =>
  s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Local calendar day, so "3 a day" resets at midnight.
export const dayOf = (ms) => { const d = new Date(ms); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); };

export function newCard({ front, back, alts, species }, now = Date.now()) {
  return {
    id: globalThis.crypto.randomUUID(), front: front.trim(), back: back.trim(), alts: alts ?? [back.trim()], species,
    created: now, last: now, reps: 0, lapses: 0, s: SPECIES[species].days, due: null, done: null,
  };
}

export const retention = (c, now) => 1 / (1 + Math.max(0, now - c.last) / DAY / (9 * c.s));
export const isDue = (c, day) => c.reps > 0 && c.due <= day;

// The nearest day around the ideal one that still has room, so no day asks for more than DAILY plants.
export function freeDay(cards, today, ideal) {
  const load = new Map();
  for (const c of cards) if (c.reps > 0) load.set(c.due, (load.get(c.due) ?? 0) + 1);
  const free = (d) => d > today && (load.get(d) ?? 0) < DAILY;
  const early = Math.max(1, Math.round((ideal - today) * 0.25));
  for (let k = 0; k <= early; k++) { if (free(ideal - k)) return ideal - k; if (free(ideal + k)) return ideal + k; }
  let d = ideal; while (!free(d)) d++; return d;
}

export function review(c, ok, now, cards = [], helped = false) {
  const r = retention(c, now), today = dayOf(now), sp = SPECIES[c.species];
  let s = c.s;
  if (!ok) s = Math.max(1, s * 0.35);
  // Recalling something half forgotten strengthens it more than an early repeat.
  else if (c.reps > 0) s *= 1 + Math.min(1, (1 - r) / 0.1) * (0.9 + 2 * (1 - r)) * (helped ? 0.35 : 1) * sp.pace;
  s = Math.min(s, 730);
  return { ...c, s, last: now, done: today, reps: c.reps + 1, lapses: c.lapses + (ok ? 0 : 1), due: freeDay(cards.filter((k) => k.id !== c.id), today, today + Math.max(1, Math.round(s))) };
}

export const doneToday = (cards, day) => cards.filter((c) => c.done === day).length;
// Today's plants: the most faded first, new seedlings only if there is room.
export function queue(cards, now) {
  const day = dayOf(now), left = Math.max(0, DAILY - doneToday(cards, day));
  const due = cards.filter((c) => isDue(c, day) && c.done !== day).sort((a, b) => retention(a, now) - retention(b, now));
  return [...due, ...cards.filter((c) => c.reps === 0)].slice(0, left);
}

// 0 = young, 1 = settled for months
export const maturity = (c) => Math.min(1, Math.max(0, Math.log(c.s) / Math.log(90)));
export const wiltOf = (r) => Math.min(1, Math.max(0, (0.94 - r) / 0.6));

function distance(a, b) {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

const clean = (w) => w.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '');
const FREE = new Set(['yo', 'tu', 'nosotros', 'nosotras']); // Spanish drops these subjects
// 0 exact, 1 accent missing, 2 small typo, 9 different. Endings must match: they carry the grammar.
function compare(given, options) {
  let best = 9;
  for (const o of options) {
    const a = clean(given), b = clean(o), pa = plain(a), pb = plain(b);
    if (a === b) return 0;
    if (pa === pb) best = Math.min(best, 1);
    else if (pb.length >= 7 && pa.slice(-4) === pb.slice(-4) && distance(pa, pb) === 1) best = Math.min(best, 2);
  }
  return best;
}

function align(given, answer) {
  const want = answer.split(/\s+/).map((w) => { const o = w.replace(/[.,?!¿¡]/g, '').split('/'); return { options: o.filter((x) => x !== '-'), skip: o.includes('-') }; });
  const n = given.length, m = want.length, cost = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  const drop = (i) => (FREE.has(plain(given[i])) ? 0.01 : 1), miss = (j) => (want[j].skip ? 0 : 1);
  const swap = (i, j) => { const k = compare(given[i], want[j].options); return k === 9 ? 1.1 : k * 0.001; };
  for (let i = n; i >= 0; i--) for (let j = m; j >= 0; j--) {
    if (i === n && j === m) continue;
    cost[i][j] = Math.min(i < n ? cost[i + 1][j] + drop(i) : 1e9, j < m ? cost[i][j + 1] + miss(j) : 1e9, i < n && j < m ? cost[i + 1][j + 1] + swap(i, j) : 1e9);
  }
  const marks = []; let i = 0, j = 0;
  while (i < n || j < m) {
    const c = cost[i][j], is = (x) => Math.abs(c - x) < 1e-9;
    if (i < n && j < m && is(cost[i + 1][j + 1] + swap(i, j))) { const k = compare(given[i], want[j].options); marks.push({ text: given[i], ok: k !== 9, level: k }); i++; j++; }
    else if (j < m && is(cost[i][j + 1] + miss(j))) { if (!want[j].skip) marks.push({ text: '…', ok: false, level: 9 }); j++; }
    else { marks.push({ text: given[i], ok: drop(i) < 1, level: drop(i) < 1 ? 0 : 9 }); i++; }
  }
  return { cost: cost[0][0], marks, words: want.filter((w) => !w.skip).length };
}

// Compares a whole sentence with every accepted translation and returns the closest one, word by word.
export function grade(text, alts) {
  const given = text.trim().split(/\s+/).filter((w) => plain(w));
  const best = alts.map((a) => align(given, a)).reduce((a, b) => (b.cost < a.cost ? b : a));
  const ok = given.length > 0 && best.marks.every((m) => m.ok);
  return { ok, marks: best.marks, accents: ok && best.marks.some((m) => m.level === 1), typo: ok && best.marks.some((m) => m.level === 2), score: Math.max(0, 1 - best.cost / best.words) };
}

export const hint = (back) => back.split(' ').map((w) => { let first = true; return [...w].map((ch) => (/[\p{L}\p{N}]/u.test(ch) ? (first ? ((first = false), ch) : '·') : ch)).join(''); }).join(' ');
