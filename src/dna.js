import { plain } from './memory.js';

export function hash(str) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return h >>> 0;
}
export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A word is read from the soil up: vowels bloom, consonants grow leaves.
export function dna(word) {
  const text = plain(word).replace(/ /g, '') || 'x';
  const letters = [...text].slice(0, 14);
  const seed = hash(text);
  const rnd = random(seed);
  return {
    seed,
    nodes: letters.map((ch) => ({ bloom: 'aeiouy'.includes(ch), code: ch.codePointAt(0) % 26 })),
    height: 0.8 + letters.length * 0.065 + rnd() * 0.35,
    petals: 5 + Math.floor(rnd() * 4),
    pointed: rnd(),
    cup: rnd(),
    lean: rnd() * 0.16,
    tint: rnd(),
    turn: rnd() * Math.PI * 2,
  };
}

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
export function melody(word) {
  const { nodes, seed } = dna(word);
  const root = 220 * 2 ** ([0, 5, 7, -5][seed % 4] / 12);
  let t = 0;
  return nodes.slice(0, 7).map((n) => {
    const note = { t, f: root * 2 ** (SCALE[n.code % 8] / 12), long: n.bloom };
    t += n.bloom ? 0.34 : 0.17;
    return note;
  });
}
