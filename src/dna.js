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
// The sentence shapes the plant: more words, more blooms or leaves.
export function dna(sentence) {
  const text = plain(sentence), seed = hash(text), rnd = random(seed);
  return { seed, words: Math.min(12, Math.max(3, text.split(' ').length)), size: 0.92 + rnd() * 0.2, tint: rnd(), turn: rnd() * Math.PI * 2 };
}
