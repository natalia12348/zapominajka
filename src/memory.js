// Forgetting model. Stability S (days) is the time after which recall drops to 90%.
export const DAY = 86400000;

export const plain = (s) =>
  s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function newCard({ front, back, lang = 'pl' }, now = Date.now()) {
  const len = [...plain(back)].length;
  return {
    id: globalThis.crypto.randomUUID(), front: front.trim(), back: back.trim(), lang,
    created: now, last: now, reps: 0, lapses: 0,
    // Longer answers fade faster.
    s: Math.max(1, 3.4 - len * 0.17),
  };
}

export const retention = (c, now) => 1 / (1 + Math.max(0, now - c.last) / DAY / (9 * c.s));
export const isDue = (c, now) => c.reps === 0 || retention(c, now) <= 0.9;
export const dueAt = (c) => c.last + c.s * DAY;

export function review(c, ok, now) {
  const r = retention(c, now);
  let s = c.s;
  if (!ok) s = Math.max(0.5, s * 0.35);
  // Recalling something half forgotten strengthens it more than an early repeat.
  else if (c.reps > 0) s *= 1 + Math.min(1, (1 - r) / 0.1) * (1.2 + 2 * (1 - r));
  return { ...c, s: Math.min(s, 730), last: now, reps: c.reps + (ok ? 1 : 0), lapses: c.lapses + (ok ? 0 : 1) };
}

export function queue(cards, now, limit = 10) {
  const seen = cards.filter((c) => c.reps > 0 && isDue(c, now)).sort((a, b) => retention(a, now) - retention(b, now));
  return [...seen, ...cards.filter((c) => c.reps === 0)].slice(0, limit);
}

// 0 = young (pink bud), 1 = settled for months (blue bloom)
export const maturity = (c) => Math.min(1, Math.max(0, Math.log(c.s) / Math.log(60)));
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

// Accepts missing accents, alternatives split by "/" or ",", and one typo in longer answers.
export function matches(given, answer) {
  const g = plain(given);
  if (!g) return false;
  return [answer, ...answer.split(/[\/,;]/)].map(plain).filter(Boolean)
    .some((a) => g === a || (a.length >= 6 && !/\d/.test(a) && distance(g, a) <= 1));
}
