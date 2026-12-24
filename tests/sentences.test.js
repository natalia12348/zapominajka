import test from 'node:test';
import assert from 'node:assert/strict';
import { TOTAL, THEMES, setAt } from '../src/sentences.js';
import { conjugate, phrase } from '../src/spanish.js';
import { verb } from '../src/english.js';
import { grade } from '../src/memory.js';
import { SPECIES } from '../src/species.js';

test('10,000 sets hold 30,000 different sentences', () => {
  const en = new Set(), es = new Set();
  for (let i = 0; i < TOTAL; i++) {
    const { cards } = setAt(i); assert.equal(new Set(cards.map((c) => c.species)).size, 3);
    for (const c of cards) { en.add(c.front); es.add(c.back); assert.ok(SPECIES[c.species]); if (/undefined|null|[{}/\x08]|  /.test(c.front + c.back)) assert.fail(c.front + c.back); if (i % 80 === 0) assert.ok(grade(c.back, c.alts).ok, c.back); }
  }
  assert.equal(en.size, 30000); assert.equal(es.size, 30000);
});
test('themes have twenty actions each', () => { assert.equal(THEMES.length, 25); for (const t of THEMES) assert.equal(t.actions.length, 20, t.name); });
test('irregular Spanish verbs', () => {
  const f = (v, t, p) => conjugate(v)[t][p];
  assert.deepEqual([f('hacer', 'pret', 2), f('pedir', 'pret', 4), f('dormir', 'subj', 3), f('jugar', 'pres', 0), f('buscar', 'pret', 0), f('conducir', 'pret', 4), f('leer', 'pret', 2), f('elegir', 'pres', 0), f('almorzar', 'subj', 1), f('andar', 'pret', 0), f('construir', 'pres', 2), f('proteger', 'subj', 2), f('poner', 'cond', 3)],
    ['hizo', 'pidieron', 'durmamos', 'juego', 'busqué', 'condujeron', 'leyó', 'elijo', 'almuerces', 'anduve', 'construye', 'proteja', 'pondríamos']);
  assert.equal(phrase('ducharse').gerund(0), 'duchándome'); assert.equal(phrase('vestirse rápido').finite('pret', 2), 'se vistió rápido');
});
test('English forms', () => assert.deepEqual(['set', 'lead', 'withdraw', 'carry', 'lose'].map((v) => verb(v).past), ['set', 'led', 'withdrew', 'carried', 'lost']));
