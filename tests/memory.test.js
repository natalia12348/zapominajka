import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY, DAILY, newCard, retention, review, isDue, dayOf, grade, hint, queue, doneToday } from '../src/memory.js';
import { SPECIES, KINDS } from '../src/species.js';

const t0 = new Date(2026, 11, 24, 12).getTime();
const card = (species = 'stokrotka', k = 0) => newCard({ front: 'I buy bread ' + k, back: 'Compro pan ' + k, species }, t0);

test('recall falls to 90% exactly after S days', () => { const c = card(); assert.ok(Math.abs(retention(c, t0 + c.s * DAY) - 0.9) < 1e-9); });
test('species drink at different rhythms', () => {
  const due = KINDS.map((k) => review(card(k), true, t0).due - dayOf(t0));
  assert.ok(new Set(due).size >= 5); assert.equal(due[KINDS.indexOf('kaktus')], 7); assert.equal(due[KINDS.indexOf('paproc')], 1);
});
test('success lengthens the interval, failure shortens it, a hint slows growth', () => {
  const c = review(card(), true, t0), later = t0 + c.s * DAY;
  assert.ok(review(c, true, later).s > c.s * 1.8); assert.ok(review(c, false, later).s < c.s);
  assert.ok(review(c, true, later, [], true).s < review(c, true, later).s);
});
test('a year with 60 sentences never asks for more than three plants a day', () => {
  let cards = Array.from({ length: 60 }, (_, i) => card(KINDS[i % 10], i)), total = 0;
  for (let d = 0; d < 365; d++) {
    const now = t0 + d * DAY; if (d % 11 === 5) continue; // some days are skipped
    const q = queue(cards, now); assert.ok(q.length <= DAILY);
    for (const c of q) { const i = cards.findIndex((k) => k.id === c.id); cards[i] = review(c, (total++ * 7) % 10 > 1, now, cards); }
    assert.equal(queue(cards, now).filter((c) => q.some((k) => k.id === c.id)).length, 0);
    assert.ok(doneToday(cards, dayOf(now)) <= DAILY);
    const load = {}; for (const c of cards) if (c.reps && c.due > dayOf(now)) load[c.due] = (load[c.due] ?? 0) + 1;
    assert.ok(Math.max(0, ...Object.values(load)) <= DAILY);
  }
  assert.ok(cards.every((c) => c.reps > 0));
});
test('grading a sentence', () => {
  const alts = ['Mi hermana compra el/la coche/carro todos los viernes.', 'Todos los viernes mi hermana compra el/la coche/carro.'];
  const ok = (s) => grade(s, alts).ok;
  assert.ok(ok('mi hermana compra el carro todos los viernes')); assert.ok(ok('Todos los viernes mi hermana compra el coche.'));
  assert.ok(!ok('mi hermana compró el coche todos los viernes') || grade('mi hermana compró el coche todos los viernes', alts).ok === false);
  assert.ok(!ok('mi hermana compro el coche todos los viernes')); assert.ok(!ok('mi hermana compra coche todos los viernes')); assert.ok(!ok(''));
  assert.ok(ok('mi hermana conpra el coche todos los viernes') === false, 'short words must be exact');
  const g = grade('Yo compre pan ayer', ['Compré pan ayer.']); assert.ok(g.ok && g.accents);
  assert.ok(grade('Llame a un taxi', ['Llamé a/- un taxi.']).ok && grade('Llamé un taxi', ['Llamé a/- un taxi.']).ok);
  const near = grade('Ayer compramos leche', ['Ayer compramos pan.']); assert.ok(!near.ok && near.score > 0.5); assert.deepEqual(near.marks.map((m) => m.ok), [true, true, false]);
  assert.ok(grade('Estamos desayunado', ['Estamos desayunando.']).ok === false);
});
test('hint shows first letters only', () => assert.equal(hint('¿Compró pan?'), '¿C····· p··?'));
