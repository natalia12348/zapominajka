import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY, newCard, retention, review, isDue, matches, queue } from '../src/memory.js';
import { dna, melody } from '../src/dna.js';
import { PACKS } from '../src/packs.js';

const t0 = 1e12;
const card = () => newCard({ front: 'morze', back: 'mar' }, t0);

test('recall falls to 90% exactly after S days', () => {
  const c = card();
  assert.equal(retention(c, t0), 1);
  assert.ok(Math.abs(retention(c, t0 + c.s * DAY) - 0.9) < 1e-9);
});
test('success lengthens the interval, failure shortens it', () => {
  const c = review(card(), true, t0);
  const later = t0 + c.s * DAY;
  assert.ok(isDue(c, later + 1));
  assert.ok(review(c, true, later).s > c.s * 2);
  assert.ok(review(c, false, later).s < c.s);
});
test('cramming gives no benefit', () => {
  const c = review(card(), true, t0);
  assert.equal(review(c, true, t0).s, c.s);
});
test('a failed new card stays due', () => assert.ok(isDue(review(card(), false, t0), t0)));
test('answers forgive accents, case and one typo in long words', () => {
  assert.ok(matches('Sueno', 'sueño'));
  assert.ok(matches('ulan bator', 'Ułan Bator'));
  assert.ok(matches('maripsa', 'mariposa'));
  assert.ok(matches('mar', 'mar / océano'));
  assert.ok(!matches('mal', 'mar'));
  assert.ok(!matches('', 'mar'));
  assert.ok(!matches('123457', '123456'));
});
test('queue puts the most faded first and new cards last', () => {
  const a = { ...review(card(), true, t0), s: 1 }, b = { ...review(card(), true, t0), s: 4 }, n = card();
  assert.deepEqual(queue([n, b, a], t0 + 10 * DAY).map((c) => c.id), [a.id, b.id, n.id]);
});
test('dna is stable, vowels bloom', () => {
  assert.deepEqual(dna('mariposa'), dna('Mariposa'));
  assert.equal(dna('mariposa').nodes.filter((n) => n.bloom).length, 4);
  assert.ok(melody('mar').length === 3 && dna('東京').nodes.length === 2 && dna('!').nodes.length === 1);
});
test('packs have unique answers', () => {
  for (const p of PACKS) assert.equal(new Set(p.cards.map((c) => c.back)).size, p.cards.length);
});
