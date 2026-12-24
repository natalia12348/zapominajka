import '@fontsource/yeseva-one/400.css';
import '@fontsource/alegreya-sans/500.css';
import '@fontsource/alegreya-sans/700.css';
import { World, HORIZON } from './world.js';
import { Hud, icons, text, para, marks, fit, display, body, INK, MUTED, BLUE } from './hud.js';
import { DAY, DAILY, dayOf, newCard, retention, review, isDue, queue, doneToday, grade, hint, maturity, wiltOf } from './memory.js';
import { SPECIES, KINDS } from './species.js';
import { THEMES, TOTAL, LEVELS, setAt, setId } from './sentences.js';
import { hash } from './dna.js';

// v1 held single words with music; sentences live in their own garden.
const KEY = 'zapominajka.v2', $ = (s) => document.querySelector(s), RED = '#b3261e', ROOM = 120;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let cards = [], world, hud, screen = 'title', saveFailed = false;
try { cards = JSON.parse(localStorage.getItem(KEY))?.cards ?? []; } catch { /* start with an empty garden */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ cards })); saveFailed = false; } catch { saveFailed = true; } };
const say = (s) => { $('#live').textContent = ''; requestAnimationFrame(() => { $('#live').textContent = s; }); };
const plural = (n, one, few, many) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
const plants = (n) => `${n} ${plural(n, 'roślina', 'rośliny', 'roślin')}`;
const when = (d) => (d <= 0 ? 'dziś' : d === 1 ? 'jutro' : `za ${d} dni`);
const today = () => dayOf(Date.now());

function speak(c) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(c.back); u.lang = 'es-ES'; u.rate = 0.88; speechSynthesis.speak(u);
}

// ---------- garden state ----------
const demo = Array.from({ length: 26 }, (_, i) => ({ id: 'demo' + i, kind: KINDS[(i * 3 + 2 + Math.floor(i / 10)) % 10], sentence: setAt(i * 377).cards[0].back }));
// A very large garden keeps its best remembered plants off the island, so it stays fast.
function onIsland() {
  if (cards.length <= ROOM) return cards;
  const need = new Set(queue(cards, Date.now()).map((c) => c.id)), rest = cards.filter((c) => !need.has(c.id)).sort((a, b) => a.s - b.s).slice(0, ROOM - need.size).map((c) => c.id);
  const keep = new Set([...need, ...rest]); return cards.filter((c) => keep.has(c.id));
}
function sync() {
  if (screen === 'title') { world.setPlants(demo); world.setThirsty([]); return; }
  const shown = onIsland(), now = Date.now() + world.days * DAY, day = today() + Math.round(world.days);
  world.setPlants(shown.map((c) => ({ id: c.id, kind: c.species, sentence: c.back })));
  for (const c of shown) Object.assign(world.plants.get(c.id).target, { grow: c.reps ? 1 : 0.42, wilt: c.reps ? Math.max(wiltOf(retention(c, now)), isDue(c, day) ? 0.32 : 0) : 0, mature: maturity(c) });
  world.setThirsty(screen === 'home' ? queue(cards, Date.now()).map((c) => c.id) : []);
}
const recalled = (now) => Math.round(cards.filter((c) => c.reps).reduce((s, c) => s + retention(c, now), 0));

// ---------- layout ----------
const side = () => hud.W > hud.H * 1.05 && hud.W > 640;
function box(h) {
  const s = side(), w = s ? Math.min(440, hud.W * 0.54) : Math.min(hud.W - 24, 480);
  return { w, h, x: s ? hud.W - w - Math.max(20, hud.W * 0.05) : (hud.W - w) / 2, y: s ? Math.max(6, (hud.H - h) / 2) : Math.max(6, hud.H - h - 14) };
}
const row = (b, y, h, defs) => { const gap = 10, sum = defs.reduce((s, d) => s + (d.f ?? 1), 0), W = b.w - 40 - gap * (defs.length - 1); let x = b.x + 20; for (const d of defs) { const w = W * (d.f ?? 1) / sum; hud.button({ ...d, x, y, w, h }); x += w + gap; } };
const focusKey = (k) => hud.items.find((i) => i.key === k)?.el?.focus({ preventScroll: true });
const arrow = (dir) => (x, w, h) => { x.strokeStyle = INK; x.lineWidth = 3.5; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(w / 2 - dir * 4, h / 2 - 8); x.lineTo(w / 2 + dir * 5, h / 2); x.lineTo(w / 2 - dir * 4, h / 2 + 8); x.stroke(); };

// ---------- screens ----------
const STARTERS = [['Kuchnia', '#ff7f5c'], ['Podróże', '#4d79ee'], ['Przyjaciele', '#8f6be8']];
function title() {
  screen = 'title'; world.days = 0; sync(); world.overview(0.5); world.want.oy = 0.09;
  hud.show(() => {
    const W = hud.W, H = hud.H, short = H < 560, wide = W > 860, size = Math.min(W * 0.22, 118, H * 0.17);
    hud.title('Zapominajka', W / 2, (short ? 14 : H * 0.075) + size, size, W - 36);
    const w = Math.min(W - 24, wide ? 780 : 620), gap = 12, pw = Math.min(150, (w - 2 * gap) / 3), ph = short ? 118 : Math.min(pw * 1.36, H * 0.21), x0 = (W - (pw * 3 + gap * 2)) / 2;
    const by = H - 68, py = by - 18 - ph, th = short ? 48 : wide ? 62 : 92;
    if (!short || H > 330) hud.panel({ key: 'intro', x: (W - w) / 2, y: py - th - 16, w, h: th, draw: (x) => {
      const msg = short ? 'Pisz zdania po hiszpańsku, a ogród zakwitnie.' : 'Czytasz zdanie po angielsku, piszesz je po hiszpańsku. Trzy rośliny dziennie, dziesięć gatunków.';
      para(x, msg, w / 2, short ? 12 : wide ? 18 : 14, w - 40, { size: short ? 17 : 21, rows: short || wide ? 1 : 3, align: 'center' });
    } });
    STARTERS.forEach(([name, color], i) => { const theme = THEMES.findIndex((t) => t.name === name); hud.button({ key: name, label: name, aria: `${name}, 3 zdania`, x: x0 + i * (pw + gap), y: py, w: pw, h: ph, radius: 8, depth: 10, onClick: () => addSet(setAt(setId(theme, 0, 0))), draw: (x, w, h) => packet(x, w, h, name, '3 zdania', color, 5 + i) }); });
    const bw = Math.min(330, W - 24);
    hud.button({ label: 'Przejrzyj 10 000 zestawów', x: (W - bw) / 2, y: by, w: bw, h: 50, onClick: () => browse() });
  });
}
function packet(x, w, h, name, sub, color, n) {
  const top = h - 60; x.fillStyle = color; x.beginPath(); x.roundRect(7, 7, w - 14, top - 7, 5); x.fill();
  const cx = w / 2, cy = 7 + (top - 7) / 2, r = Math.min(w, top) * 0.17;
  x.fillStyle = '#fffaf0'; for (let k = 0; k < n; k++) { const a = k / n * 6.283 - 1.57; x.beginPath(); x.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.95, r * (0.78 - (n - 5) * 0.12), a, 0, 7); x.fill(); }
  x.fillStyle = '#ffc52e'; x.beginPath(); x.arc(cx, cy, r * 0.52, 0, 7); x.fill();
  text(x, name, cx, h - 32, { font: fit(x, name, display, 20, w - 14, 11), align: 'center' }); text(x, sub, cx, h - 12, { font: body(15), color: MUTED, align: 'center' });
}
function addSet(set) {
  const have = new Set(cards.map((c) => c.front)), fresh = set.cards.filter((c) => !have.has(c.front));
  cards.push(...fresh.map((c) => newCard(c))); save(); say(`Posadzono ${fresh.length}`); home();
}

function home() {
  screen = 'home'; world.days = 0; sync(); world.overview();
  const draw = () => {
    const day = today(), now = Date.now(), todo = queue(cards, now).length, known = cards.filter((c) => c.reps).length, fresh = cards.length - known;
    const W = hud.W, H = hud.H, w = Math.min(W - 24, 420);
    const tomorrow = Math.min(DAILY, cards.filter((c) => isDue(c, day + 1) && c.done !== day).length + fresh);
    const next = Math.min(...cards.filter((c) => c.reps).map((c) => c.due)) - day;
    const line = !cards.length ? 'Ogród czeka na pierwsze zdania' : todo ? `Na dziś: ${plants(todo)}` : 'Na dziś wszystko podlane';
    const sub = saveFailed ? 'Przeglądarka nie zapisuje ogrodu na tym urządzeniu' : !cards.length ? 'Posadź zestaw przyciskiem na dole' : todo ? (known ? `Pamiętasz około ${recalled(now)} z ${known} ${plural(known, 'zdania', 'zdań', 'zdań')}` : 'Podlej je, a zakwitną') : tomorrow ? `Jutro ${plural(tomorrow, 'czeka', 'czekają', 'czeka')} ${plants(tomorrow)}` : `Następna roślina ${when(next)}`;
    hud.panel({ key: 'stat', x: (W - w) / 2, y: 16, w, h: 76, draw: (x) => { text(x, line, w / 2, 34, { font: fit(x, line, display, 23, w - 30), align: 'center' }); text(x, sub, w / 2, 58, { font: fit(x, sub, body, 17, w - 24, 12), color: MUTED, align: 'center' }); } });
    const items = [
      { label: 'Posadź', icon: icons.seed, onClick: () => browse() },
      { label: todo ? `Podlej (${todo})` : 'Podlej', icon: icons.drop, kind: todo ? 'main' : '', onClick: () => (todo ? startReview() : (hud.shake('Podlej'), say('Na dziś wszystko podlane'))) },
      { label: 'Czas', aria: 'Czas: zobacz, co zapomnisz', icon: icons.ring, onClick: timeScreen },
    ];
    const gap = 10, bw = Math.min(118, (W - 24 - gap * 2) / 3), bh = 88, x0 = (W - bw * 3 - gap * 2) / 2;
    items.forEach((b, i) => hud.button({ ...b, x: x0 + i * (bw + gap), y: H - bh - 20, w: bw, h: bh, radius: 20, draw: (x, w, h) => text(x, b.label, w / 2, h - 13, { font: fit(x, b.label, (s) => body(s, 700), 18, w - 10, 12), align: 'center' }) }));
  };
  hud.show(draw);
}

// Flip through all 10,000 sets by theme, level and number.
let at = { theme: 1, level: 0, n: 0 };
function browse(random = false) {
  screen = 'browse'; world.days = 0; world.overview(); sync();
  const go = (id) => { const s = setAt(((id % TOTAL) + TOTAL) % TOTAL); at = { theme: s.theme, level: s.level, n: s.n }; };
  const step = (d) => { go(setId(at.theme, at.level, at.n) + d); refresh(); };
  const turn = (d) => { at = { theme: (at.theme + d + THEMES.length) % THEMES.length, level: at.level, n: 0 }; refresh(); };
  const refresh = () => { hud.show(draw, false); const s = setAt(setId(at.theme, at.level, at.n)); say(`${THEMES[s.theme].name}, poziom ${LEVELS[s.level]}, zestaw ${s.id + 1}. ${s.cards.map((c) => c.front).join(' ')}`); };
  if (random) go(Math.floor(Math.random() * TOTAL));
  const draw = () => {
    const set = setAt(setId(at.theme, at.level, at.n)), have = new Set(cards.map((c) => c.front)), grown = set.cards.every((c) => have.has(c.front));
    const tight = hud.H < 440, b = box(tight ? 344 : 408), lineH = tight ? 42 : 54; world.want.ox = side() ? 0.15 : 0; world.want.oy = side() ? 0 : 0.27;
    hud.panel({ key: 'panel', ...b, draw: (x, w) => {
      text(x, THEMES[set.theme].name, w / 2, 41, { font: fit(x, THEMES[set.theme].name, display, 25, w - 140, 14), align: 'center' });
      const c = `Zestaw ${(set.id + 1).toLocaleString('pl-PL')} z 10 000`; text(x, c, w / 2, 94, { font: fit(x, c, (s) => body(s, 700), 19, w - 140, 12), align: 'center' });
      set.cards.forEach((k, i) => {
        const y = 118 + i * lineH; x.fillStyle = '#f1e6cf'; x.beginPath(); x.roundRect(16, y, w - 32, lineH - 6, 9); x.fill();
        para(x, k.front, 28, y + (tight ? 3 : 4), w - 56, { size: tight ? 15 : 17, min: 11, rows: 1, font: (s) => body(s, 700) });
        text(x, `${SPECIES[k.species].name}: ${SPECIES[k.species].about}`, 28, y + lineH - (tight ? 12 : 16), { font: body(tight ? 13 : 15), color: MUTED });
      });
    } });
    const nav = (y, name, fn) => { hud.button({ key: name + '-', label: `${name}: poprzedni`, kind: 'quiet', x: b.x + 16, y, w: 46, h: 42, onClick: () => fn(-1), draw: arrow(-1) }); hud.button({ key: name + '+', label: `${name}: następny`, kind: 'quiet', x: b.x + b.w - 62, y, w: 46, h: 42, onClick: () => fn(1), draw: arrow(1) }); };
    nav(b.y + 12, 'Temat', turn); nav(b.y + 66, 'Zestaw', step);
    const y = b.y + 118 + lineH * 3 + 6, h = tight ? 40 : 46;
    row(b, y, h, [{ key: 'level', label: `Poziom: ${LEVELS[at.level]}`, kind: 'quiet', f: 1.25, onClick: () => { at = { ...at, level: (at.level + 1) % 3, n: 0 }; refresh(); } }, { label: 'Losuj', kind: 'quiet', f: 0.75, onClick: () => { go(Math.floor(Math.random() * TOTAL)); refresh(); } }, { label: 'Własne', aria: 'Dodaj własne zdanie', kind: 'quiet', f: 0.85, onClick: plantForm }]);
    row(b, y + h + 8, h, [{ label: 'Wróć', kind: 'quiet', onClick: () => (cards.length ? home() : title()) }, grown ? { key: 'plant', label: 'Już rośnie', kind: 'quiet', f: 1.7, onClick: () => hud.shake('plant') } : { key: 'plant', label: 'Posadź ten zestaw', kind: 'main', f: 1.7, onClick: () => addSet(set) }]);
  };
  hud.show(draw);
}

const form = { front: '', back: '' };
function plantForm() {
  screen = 'form'; world.days = 0; world.overview(); sync(); let error = '';
  const submit = () => {
    const front = form.front.trim(), back = form.back.trim();
    if (!front || !back) { error = !front ? 'Wpisz zdanie po angielsku' : 'Wpisz zdanie po hiszpańsku'; say(error); hud.show(draw, false); hud.shake('panel'); return focusKey(front ? 'back' : 'front'); }
    const c = newCard({ front, back, species: KINDS[hash(back) % KINDS.length] }); cards.push(c); save(); form.front = form.back = ''; info(c, true);
  };
  const draw = () => {
    const tight = hud.H < 400, fh = tight ? 62 : 74, b = box(150 + fh * 2); world.want.ox = side() ? 0.15 : 0; world.want.oy = side() ? 0 : 0.24;
    hud.panel({ key: 'panel', ...b, draw: (x, w) => { text(x, error || 'Własne zdanie', 20, 40, { font: error ? body(19, 700) : display(25), color: error ? RED : INK }); } });
    hud.field({ key: 'front', label: 'Zdanie po angielsku', placeholder: 'Po angielsku: I love this song.', lang: 'en', value: form.front, x: b.x + 20, y: b.y + 56, w: b.w - 40, h: fh, enter: 'next', onInput: (v) => { form.front = v; }, onEnter: () => focusKey('back') });
    hud.field({ key: 'back', label: 'Zdanie po hiszpańsku', placeholder: 'Po hiszpańsku: Me encanta esta canción.', lang: 'es', value: form.back, x: b.x + 20, y: b.y + 64 + fh, w: b.w - 40, h: fh, onInput: (v) => { form.back = v; }, onEnter: submit });
    row(b, b.y + 78 + fh * 2, 52, [{ label: 'Wróć', kind: 'quiet', onClick: () => browse() }, { label: 'Posadź', kind: 'main', f: 1.6, onClick: submit }]);
  };
  hud.show(draw); if (matchMedia('(hover: hover)').matches) focusKey('front');
}

function info(c, planted = false) {
  screen = 'info'; world.days = 0; sync(); const p = world.plants.get(c.id); if (!p) return home(); let sure = false; p.u.uPulse.value = 1;
  const waiting = queue(cards, Date.now()).some((k) => k.id === c.id), sp = SPECIES[c.species];
  const draw = () => {
    world.focus(p, side()); const b = box(282), r = Math.round(retention(c, Date.now()) * 100), d = c.reps ? c.due - today() : 0;
    const msg = planted ? 'Posadzone. Zakwitnie po pierwszym podlaniu.' : waiting ? 'Chce pić. Napisz to zdanie po hiszpańsku.' : !c.reps ? 'Siewka czeka na swoją kolej.' : d <= 0 ? 'Dziś masz już trzy podlane. Poczeka do jutra.' : `Pamięć ${r}%. Podlej ${when(d)}.`;
    hud.panel({ key: 'panel', ...b, draw: (x, w) => {
      text(x, `${sp.name}: ${sp.about}`, 22, 36, { font: body(18, 700), color: BLUE });
      let y = para(x, c.front, 22, 44, w - 44, { size: 20, rows: 2, color: waiting ? INK : MUTED });
      // A thirsty plant keeps its answer to itself.
      if (!waiting || planted) para(x, c.back, 22, y - 10, w - 44, { size: 25, rows: 2, min: 15, font: display });
      text(x, msg, 22, 148, { font: fit(x, msg, body, 18, w - 44, 13) });
    } });
    const dig = { key: 'dig', label: sure ? 'Na pewno?' : 'Wykop', aria: sure ? 'Na pewno wykopać?' : 'Wykop', kind: 'quiet', onClick: () => { if (!sure) { sure = true; hud.show(draw, false); say('Naciśnij jeszcze raz, żeby usunąć zdanie'); } else { cards = cards.filter((k) => k !== c); save(); cards.length ? home() : title(); } } };
    row(b, b.y + 164, 46, waiting && !planted ? [dig] : [{ label: 'Posłuchaj', aria: 'Przeczytaj zdanie na głos', kind: 'quiet', onClick: () => speak(c) }, dig]);
    row(b, b.y + 220, 48, planted ? [{ label: 'Do ogrodu', kind: 'quiet', onClick: home }, { label: 'Dodaj kolejne', kind: 'main', f: 1.4, onClick: plantForm }] : waiting ? [{ label: 'Wróć', kind: 'quiet', onClick: home }, { label: 'Podlej', kind: 'main', f: 1.6, onClick: () => startReview(c.id) }] : [{ label: 'Wróć do ogrodu', kind: 'main', onClick: home }]);
  };
  hud.show(draw); say(waiting && !planted ? c.front : `${c.front} ${c.back}`);
}

function startReview(first) {
  const list = queue(cards, Date.now()), watered = new Set(); let n = 0; screen = 'review';
  if (first) list.sort((a, b) => (b.id === first) - (a.id === first)); sync();
  const nextCard = () => (n < list.length ? ask(list[n]) : done());
  function ask(card) {
    const p = world.plants.get(card.id), learn = card.reps === 0, sp = SPECIES[card.species]; let value = '', phase = 'ask', result = null, helped = false, clue = false, after = card;
    const store = (ok) => { const i = cards.findIndex((k) => k.id === card.id); cards[i] = review(card, ok, Date.now(), cards, helped); save(); sync(); return cards[i]; };
    const win = () => { phase = 'good'; watered.add(card.id); after = store(true); world.burst(p, true); p.u.uPulse.value = 1; say(`Dobrze. ${card.back}`); hud.show(draw); };
    const lose = () => { phase = 'bad'; after = store(false); p.target.wilt = 0.85; world.burst(p, false); say(`Poprawnie: ${card.back}`); hud.show(draw); };
    const check = () => {
      if (phase !== 'ask') return; if (!value.trim()) return hud.shake('field');
      result = grade(value, card.alts);
      if (result.ok) return win();
      // New sentences can be fixed freely; a nearly right answer gets one more try.
      if (learn || (!helped && result.score >= 0.5)) { helped = !learn; say(`Popraw: ${result.marks.filter((m) => !m.ok).map((m) => (m.text === '…' ? 'brakuje słowa' : m.text)).join(', ')}`); hud.show(draw, false); return hud.shake('field'); }
      lose();
    };
    const go = () => { if (phase === 'bad') list.push(after); n++; nextCard(); }; // forgotten sentences return in the same session
    const draw = () => {
      world.focus(p, side()); const tight = hud.H < 400, asking = phase === 'ask', showBack = learn || clue, b = box(asking ? (tight ? 340 : showBack ? 384 : 344) : 272), W = b.w;
      const fy = asking ? (tight ? (showBack ? 134 : 108) : showBack ? 170 : 130) : 0, fh = tight ? 68 : 74;
      hud.panel({ key: 'panel', ...b, draw: (x) => {
        const label = phase === 'good' ? (learn ? 'Zakwitło!' : 'Pamiętasz!') : phase === 'bad' ? 'Uciekło z pamięci' : learn ? 'Nowe zdanie: przepisz je' : 'Napisz po hiszpańsku';
        text(x, label, 22, 36, { font: body(19, 700), color: phase === 'bad' ? RED : BLUE }); text(x, `${n + 1} z ${list.length}`, W - 22, 36, { font: body(18), color: MUTED, align: 'right' });
        if (asking) {
          const y = para(x, card.front, 22, 44, W - 44, { size: showBack ? 20 : 26, rows: 2, font: showBack ? body : display });
          if (showBack) para(x, learn ? card.back : hint(card.back), 22, y - (tight ? 18 : 14), W - 44, { size: learn ? 26 : 22, rows: 2, font: learn ? display : (s) => body(s, 700), color: learn ? INK : MUTED });
          if (result) marks(x, result.marks, 22, fy + fh + 26, W - 44, tight ? 16 : 18);
        } else {
          const y = para(x, card.back, 22, 48, W - 44, { size: 27, rows: 2, font: display });
          if (phase === 'bad') { if (result) marks(x, result.marks, 22, y + 2, W - 44, 18); else text(x, 'Zaraz spróbujesz jeszcze raz.', 22, y + 4, { font: body(18) }); } else {
            text(x, `${sp.name}. Następne podlewanie ${when(after.due - today())}.`, 22, y + 4, { font: fit(x, `${sp.name}. Następne podlewanie ${when(after.due - today())}.`, body, 18, W - 44, 13) });
            const note = result?.accents ? 'Uważaj na akcenty w zapisie powyżej.' : result?.typo ? 'Była drobna literówka.' : ''; if (note) text(x, note, 22, y + 30, { font: body(17, 700), color: '#8a5a00' });
          }
        }
      } });
      if (asking) {
        hud.field({ key: 'field', label: 'Twoje zdanie po hiszpańsku', placeholder: 'Escribe en español…', lang: 'es', value, x: b.x + 20, y: b.y + fy, w: W - 40, h: fh, onInput: (v) => { value = v; }, onEnter: check });
        row(b, b.y + b.h - 66, 50, learn ? [{ label: 'Zakończ', kind: 'quiet', onClick: home }, { label: 'Podlej', kind: 'main', f: 1.6, onClick: check }]
          : [{ label: 'Nie pamiętam', kind: 'quiet', f: 1.1, onClick: () => { result = null; lose(); } }, ...(clue ? [] : [{ label: 'Podpowiedź', kind: 'quiet', onClick: () => { clue = helped = true; say(hint(card.back)); hud.show(draw, false); focusKey('field'); } }]), { label: 'Podlej', kind: 'main', f: 1.1, onClick: check }]);
      } else row(b, b.y + b.h - 68, 50, phase === 'good' ? [{ label: 'Zakończ', kind: 'quiet', onClick: home }, { key: 'next', label: 'Dalej', kind: 'main', f: 1.6, onClick: go }] : [...(result ? [{ label: 'Zalicz mimo to', kind: 'quiet', onClick: () => { result = null; win(); } }] : [{ label: 'Zakończ', kind: 'quiet', onClick: home }]), { key: 'next', label: 'Dalej', kind: 'main', f: 1.3, onClick: go }]);
      if (!['Podpowiedź', 'Nie pamiętam'].includes(document.activeElement?.dataset?.key)) focusKey(asking ? 'field' : 'next');
    };
    hud.show(draw); say(learn ? `Nowe zdanie. ${card.front} ${card.back}` : card.front);
  }
  function done() {
    home(); say(`Koniec na dziś. Podlane: ${watered.size}`);
    [...world.plants.values()].forEach((p, i) => setTimeout(() => { p.u.uPulse.value = 1; }, 400 + i * 70));
  }
  nextCard();
}

let playing = false, timeInfo, slider;
function setDays(d) {
  world.days = Math.min(HORIZON, Math.max(0, d)); sync();
  const day = Math.round(world.days); if (day !== setDays.last) { setDays.last = day; timeInfo?.redraw(); if (slider) { slider.value = day; slider.setAttribute('aria-valuetext', timeText().join(', ')); } }
}
function timeText() {
  const d = Math.round(world.days), known = cards.filter((c) => c.reps).length;
  return [d === 0 ? 'Dziś' : d === 1 ? 'Jutro' : `Za ${d} dni`, known ? (d ? `Bez podlewania zostanie Ci około ${recalled(Date.now() + d * DAY)} z ${known} zdań` : `Pamiętasz około ${recalled(Date.now())} z ${known} zdań`) : 'Najpierw podlej siewki, żeby mieć co zapominać'];
}
function timeScreen() {
  screen = 'time'; playing = !reduced && cards.length > 0; world.time(); sync();
  const draw = () => {
    const W = hud.W, H = hud.H, w = Math.min(W - 24, 460);
    timeInfo = hud.panel({ key: 'time', x: (W - w) / 2, y: 16, w, h: 104, draw: (x) => { const [a, b] = timeText(); text(x, a, w / 2, 44, { font: display(34), align: 'center' }); text(x, b, w / 2, 78, { font: fit(x, b, body, 19, w - 28, 13), align: 'center' }); } });
    slider = document.createElement('input'); Object.assign(slider, { type: 'range', min: 0, max: HORIZON, className: 'sr' }); slider.value = Math.round(world.days); slider.setAttribute('aria-label', 'Dni od dziś'); slider.oninput = () => { playing = false; setDays(+slider.value); }; hud.place({ ...timeInfo, g: null }, slider); timeInfo.el = slider; Object.assign(slider.style, { width: '', height: '' });
    const bw = Math.min(170, (W - 36) / 2);
    hud.button({ key: 'play', label: playing ? 'Zatrzymaj' : 'Puść czas', kind: 'main', x: W / 2 - bw - 6, y: H - 74, w: bw, h: 54, onClick: () => { playing = !playing; if (playing && world.days >= HORIZON) setDays(0); hud.show(draw, false); } });
    hud.button({ label: 'Wróć do dziś', x: W / 2 + 6, y: H - 74, w: bw, h: 54, onClick: () => { playing = false; home(); } });
  };
  timeScreen.draw = draw; hud.show(draw); say('Przeciągnij w bok albo użyj strzałek, żeby przesunąć czas');
}

// ---------- input ----------
const touches = new Map(); let moved = 0, pinch = 0;
function pointers(cv) {
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); touches.set(e.pointerId, [e.clientX, e.clientY]); if (touches.size === 1) moved = 0; pinch = 0; document.activeElement?.blur?.(); });
  cv.addEventListener('pointermove', (e) => {
    const p = touches.get(e.pointerId);
    if (!p) { if (screen === 'home') cv.classList.toggle('over', !!world.pick(e.clientX, e.clientY)); return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; touches.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); const v = world.want;
    if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; moved = 99; return; }
    if (screen === 'time') { if (playing) { playing = false; hud.show(timeScreen.draw, false); } setDays(world.days - dx / Math.min(world.w, 900) * 34); }
    else { v.az -= dx * 0.006; v.pol = Math.min(1.42, Math.max(0.35, v.pol - dy * 0.004)); }
  });
  const up = (e) => { if (!touches.delete(e.pointerId)) return; if (e.type === 'pointerup' && moved < 8 && (screen === 'home' || screen === 'info')) { const p = world.pick(e.clientX, e.clientY), c = p && cards.find((k) => k.id === p.id); if (c) info(c); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); if (screen === 'time') { playing = false; setDays(world.days + e.deltaY * 0.02); } else zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !['title', 'home'].includes(screen)) { playing = false; return cards.length ? home() : title(); }
    if (screen === 'time' && e.target !== slider && /^Arrow(Left|Right)$/.test(e.key)) { playing = false; setDays(world.days + (e.key === 'ArrowRight' ? 1 : -1)); }
  });
}
const zoom = (k) => { const v = world.want; v.dist = Math.min(48, Math.max(3.5, v.dist * k)); };

// ---------- start ----------
async function start() {
  world = new World($('#c'), reduced); hud = new Hud(world.renderer, $('#dom'), reduced);
  await hud.load(); world.ringLabels(); pointers($('#c'));
  cards.length ? home() : title();
  addEventListener('resize', () => { world.resize(); hud.relayout(); });
  window.visualViewport?.addEventListener('resize', () => { if (visualViewport.height !== innerHeight || hud.H !== innerHeight) hud.relayout(); });
  let last = performance.now(), t = 0, slow = 0, frames = 0, refresh = 0;
  const frame = (now) => {
    requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; t += dt;
    if (screen === 'title') [...world.plants.values()].forEach((p, i) => { p.target.wilt = reduced ? 0 : Math.max(0, Math.sin(t * 0.45 - i * 0.24 - 1.4)) ** 1.5; p.target.mature = (i * 0.37) % 1; });
    if (screen === 'time' && playing) { setDays(world.days + dt * 5); if (world.days >= HORIZON) { playing = false; hud.show(timeScreen.draw, false); } }
    if ((refresh += dt) > 30) { refresh = 0; if (screen === 'home') { sync(); hud.show(hud.build, false); } }
    // Weak GPU: trade resolution and bloom for smooth motion.
    if (raw < 0.5 && ++frames > 40 && !document.hidden) { slow = slow * 0.97 + raw * 0.03; if (slow > 0.03 && world.ratio > 0.8) { world.ratio = Math.max(0.75, world.ratio * 0.72); if (world.ratio < 1) world.bloom.enabled = false; world.resize(); slow = 0; frames = 0; } }
    world.update(dt); hud.update(dt); world.render(); hud.render();
  };
  requestAnimationFrame(frame);
  if (import.meta.env.DEV) window.app = { world, hud, get cards() { return cards; }, setDays, grade };
}
start().catch((e) => { console.error(e); const p = document.createElement('p'); p.className = 'fail'; p.textContent = 'Nie udało się uruchomić ogrodu 3D. Sprawdź, czy przeglądarka ma włączoną akcelerację WebGL.'; document.body.append(p); });
