import '@fontsource/yeseva-one/400.css';
import '@fontsource/alegreya-sans/500.css';
import '@fontsource/alegreya-sans/700.css';
import { World, HORIZON } from './world.js';
import { Hud, icons, text, fit, display, body, INK, MUTED, BLUE } from './hud.js';
import { DAY, newCard, retention, review, isDue, dueAt, queue, matches, maturity, wiltOf } from './memory.js';
import { PACKS, LANGS, LOCALE } from './packs.js';
import { sound, wake, sing, tick } from './audio.js';

const KEY = 'zapominajka.v1', $ = (s) => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let cards = [], world, hud, screen = 'title', saveFailed = false;
try { cards = JSON.parse(localStorage.getItem(KEY))?.cards ?? []; } catch { /* start with an empty garden */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ cards })); saveFailed = false; } catch { saveFailed = true; } };
const say = (s) => { $('#live').textContent = ''; requestAnimationFrame(() => { $('#live').textContent = s; }); };
const langName = (l) => LANGS.find(([k]) => k === l)?.[1] ?? l;
const plural = (n, one, few, many) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
const until = (ms) => { const h = Math.max(1, Math.round(ms / 36e5)); if (h < 24) return `${h} ${plural(h, 'godzinę', 'godziny', 'godzin')}`; const d = Math.round(h / 24); return d === 1 ? '1 dzień' : `${d} dni`; };

function speak(card) {
  if (!sound.on || !window.speechSynthesis) return;
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(card.back.split('/')[0]); u.lang = LOCALE[card.lang]; u.rate = 0.9; speechSynthesis.speak(u);
}
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
function listen(lang, onText, onEnd) {
  rec?.abort(); const r = rec = new Rec(); r.lang = LOCALE[lang]; r.maxAlternatives = 5; r.interimResults = false;
  let err = ''; r.onresult = (e) => onText([...e.results[0]].map((a) => a.transcript)); r.onerror = (e) => { err = e.error; };
  r.onend = () => { if (rec === r) { rec = null; onEnd(err); } }; r.start();
}

// ---------- garden state ----------
const demo = PACKS[0].cards.concat(PACKS[1].cards).map((c, i) => ({ id: 'demo' + i, word: c.back }));
function sync() {
  world.setPlants(screen === 'title' ? demo : cards.map((c) => ({ id: c.id, word: c.back })));
  if (screen === 'title') return;
  const now = Date.now() + world.days * DAY;
  for (const c of cards) {
    const p = world.plants.get(c.id);
    Object.assign(p.target, { grow: c.reps ? 1 : 0.46, wilt: wiltOf(retention(c, now)), mature: maturity(c) });
  }
}
const recalled = (now) => Math.round(cards.filter((c) => c.reps).reduce((s, c) => s + retention(c, now), 0));

// ---------- layout ----------
const side = () => hud.W > hud.H * 1.05 && hud.W > 640;
function box(h) {
  const s = side(), w = s ? Math.min(410, hud.W * 0.5) : Math.min(hud.W - 24, 480);
  return { w, h, x: s ? hud.W - w - Math.max(24, hud.W * 0.06) : (hud.W - w) / 2, y: s ? (hud.H - h) / 2 : hud.H - h - 16 };
}
const row = (b, y, h, defs) => { const gap = 10, sum = defs.reduce((s, d) => s + (d.f ?? 1), 0), W = b.w - 40 - gap * (defs.length - 1); let x = b.x + 20; for (const d of defs) { const w = W * (d.f ?? 1) / sum; hud.button({ ...d, x, y, w, h }); x += w + gap; } };

// ---------- screens ----------
function title() {
  screen = 'title'; world.days = 0; sync(); world.overview(0.5); world.want.oy = 0.09;
  hud.show(() => packs(true));
}
function packs(first) {
  const W = hud.W, H = hud.H, short = H < 560, size = Math.min(W * 0.22, 118, H * 0.17);
  if (first) hud.title('Zapominajka', W / 2, (short ? 14 : H * 0.075) + size, size, W - 36);
  const wide = W > 860, w = Math.min(W - 24, wide ? 830 : 620), gap = 12, pw = Math.min(150, (w - 2 * gap) / 3), ph = short ? 118 : Math.min(pw * 1.36, H * 0.21), x0 = (W - (pw * 3 + gap * 2)) / 2;
  const bottom = H - 18, by = bottom - 50, py = by - 18 - ph, th = short ? 48 : wide ? 62 : 92;
  if (!short || !first || H > 330) hud.panel({ key: 'intro', x: (W - w) / 2, y: py - th - 16, w, h: th, draw: (x) => {
    const s = short ? 17 : 21, msg = first ? 'Z każdego słowa wyrasta roślina. Więdnie, gdy je zapominasz, i odżywa, gdy je sobie przypomnisz.' : 'Wybierz torebkę, a dosieję z niej słowa, których jeszcze nie ma w ogrodzie.';
    text(x, short ? 'Słowa rosną tu jak rośliny i więdną, gdy je zapominasz.' : msg, w / 2, short ? 30 : 40, { font: wide ? fit(x, msg, body, s, w - 44) : body(w < 420 ? s - 3 : s), w: w - 36, align: 'center', max: 3 });
  } });
  const art = ['#ff7fab', '#8f74ee', '#3f6ff0'];
  PACKS.forEach((p, i) => hud.button({ key: p.id, label: p.name, aria: `${p.name}, 12 nasion`, x: x0 + i * (pw + gap), y: py, w: pw, h: ph, radius: 8, depth: 10, onClick: () => addPack(p), draw: (x, w, h) => {
    const top = h - 60; x.fillStyle = art[i]; x.beginPath(); x.roundRect(7, 7, w - 14, top - 7, 5); x.fill();
    const cx = w / 2, cy = 7 + (top - 7) / 2, r = Math.min(w, top) * 0.17, n = 5 + i;
    x.fillStyle = '#fffaf0'; for (let k = 0; k < n; k++) { const a = k / n * 6.283 - 1.57; x.beginPath(); x.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.95, r * (0.78 - i * 0.12), a, 0, 7); x.fill(); }
    x.fillStyle = '#ffc52e'; x.beginPath(); x.arc(cx, cy, r * 0.52, 0, 7); x.fill();
    text(x, p.name, cx, h - 32, { font: fit(x, p.name, display, 20, w - 14, 11), align: 'center' }); text(x, '12 nasion', cx, h - 12, { font: body(15), color: MUTED, align: 'center' });
  } }));
  const bw = Math.min(260, W - 24);
  if (first) hud.button({ label: 'Posadzę własne słowa', x: (W - bw) / 2, y: by, w: bw, h: 50, onClick: () => { screen = 'home'; sync(); plantForm(); } });
  else hud.button({ label: 'Wróć', x: (W - bw) / 2, y: by, w: bw, h: 50, onClick: plantForm });
}
function addPack(p) {
  const have = new Set(cards.map((c) => c.lang + c.back.toLowerCase())), fresh = p.cards.filter((c) => !have.has(c.lang + c.back.toLowerCase()));
  cards.push(...fresh.map((c) => newCard(c))); save(); say(`Zasiano ${fresh.length}`); home();
}

function home() {
  screen = 'home'; rec?.abort(); world.days = 0; sync(); world.overview();
  const draw = () => {
    const now = Date.now(), due = cards.filter((c) => isDue(c, now)).length, known = cards.filter((c) => c.reps).length, seedlings = cards.length - known;
    const W = hud.W, H = hud.H, w = Math.min(W - 24, 390);
    const next = Math.min(...cards.map(dueAt)) - now;
    const line = !cards.length ? 'Ogród czeka na pierwsze słowo' : known ? `Pamiętasz około ${recalled(now)} z ${known}` : `${seedlings} ${plural(seedlings, 'siewka czeka', 'siewki czekają', 'siewek czeka')} na wodę`;
    const sub = saveFailed ? 'Przeglądarka nie zapisuje ogrodu na tym urządzeniu' : !cards.length ? 'Posadź je przyciskiem na dole' : due ? 'Dotknij rośliny, żeby zobaczyć jej słowo' : `Następne podlewanie za ${until(next)}`;
    hud.panel({ key: 'stat', x: (W - w) / 2, y: 16, w, h: 76, draw: (x) => { text(x, line, w / 2, 34, { font: fit(x, line, display, 23, w - 30), align: 'center' }); text(x, sub, w / 2, 58, { font: fit(x, sub, body, 17, w - 24, 12), color: MUTED, align: 'center' }); } });
    const items = [
      { label: 'Posadź', icon: icons.seed, onClick: plantForm },
      { label: due ? `Podlej (${due})` : 'Podlej', icon: icons.drop, kind: due ? 'main' : '', onClick: () => (due ? startReview() : (hud.shake('Podlej'), say('Nic nie potrzebuje wody'))) },
      { label: 'Czas', aria: 'Czas: zobacz, co zapomnisz', icon: icons.ring, onClick: timeScreen },
      { key: 'sound', label: sound.on ? 'Śpiew' : 'Cisza', aria: sound.on ? 'Wycisz ogród' : 'Włącz śpiew ogrodu', icon: () => icons.note(sound.on), onClick: () => { sound.on = !sound.on; if (!sound.on) window.speechSynthesis?.cancel(); hud.show(draw, false); } },
    ];
    const gap = 10, bw = Math.min(104, (W - 24 - gap * 3) / 4), bh = 88, x0 = (W - bw * 4 - gap * 3) / 2;
    items.forEach((b, i) => hud.button({ ...b, x: x0 + i * (bw + gap), y: H - bh - 20, w: bw, h: bh, radius: 20, draw: (x, w, h) => text(x, b.label, w / 2, h - 13, { font: fit(x, b.label, (s) => body(s, 700), 18, w - 10, 12), align: 'center' }) }));
  };
  hud.show(draw);
}

const form = { front: '', back: '', lang: 'en' };
function plantForm() {
  screen = 'form'; world.days = 0; world.overview(); sync(); let error = '';
  const submit = () => {
    if (!form.front.trim() || !form.back.trim()) { error = !form.front.trim() ? 'Wpisz pytanie' : 'Wpisz słowo do zapamiętania'; say(error); hud.show(draw, false); hud.shake('panel'); return hud.items.find((i) => i.key === (form.front.trim() ? 'back' : 'front')).el.focus(); }
    const c = newCard(form); cards.push(c); save(); form.front = form.back = ''; info(c, true);
  };
  const draw = () => {
    const b = box(330); world.want.ox = side() ? 0.14 : 0; world.want.oy = side() ? 0 : 0.24;
    hud.panel({ key: 'panel', ...b, draw: (x, w) => { text(x, 'Nowe nasiono', 20, 42, { font: display(27) }); if (error) text(x, error, w - 20, 40, { font: body(17, 700), color: '#b3261e', align: 'right' }); } });
    hud.field({ key: 'front', label: 'Pytanie', placeholder: 'Pytanie, np. księżyc', value: form.front, x: b.x + 20, y: b.y + 60, w: b.w - 40, h: 52, enter: 'next', onInput: (v) => { form.front = v; }, onEnter: () => hud.items.find((i) => i.key === 'back').el.focus() });
    hud.field({ key: 'back', label: 'Słowo do zapamiętania', placeholder: 'Do zapamiętania, np. moon', value: form.back, x: b.x + 20, y: b.y + 122, w: b.w - 40, h: 52, onInput: (v) => { form.back = v; }, onEnter: submit });
    row(b, b.y + 190, 50, [{ key: 'lang', label: `Język: ${langName(form.lang)}`, kind: 'quiet', onClick: () => { const k = LANGS.findIndex(([l]) => l === form.lang); form.lang = LANGS[(k + 1) % LANGS.length][0]; say(langName(form.lang)); hud.show(draw, false); } }, { label: 'Gotowe zestawy', kind: 'quiet', onClick: () => hud.show(() => packs(false)) }]);
    row(b, b.y + 256, 54, [{ label: 'Wróć', kind: 'quiet' , onClick: home }, { label: 'Posadź', kind: 'main', f: 1.6, onClick: submit }]);
  };
  hud.show(draw); if (matchMedia('(hover: hover)').matches) hud.items.find((i) => i.key === 'front').el.focus();
}

function info(c, planted = false) {
  screen = 'info'; world.days = 0; sync(); const p = world.plants.get(c.id); let sure = false;
  sing(c.back, p.target.wilt); p.u.uPulse.value = 1;
  const draw = () => {
    world.focus(p, side()); const b = box(262), now = Date.now(), r = Math.round(retention(c, now) * 100);
    const msg = planted ? 'Posadzone. Podlej siewkę, a zakwitnie.' : !c.reps ? 'Siewka. Zakwitnie po pierwszym podlaniu.' : isDue(c, now) ? `Pamięć ${r}%. Potrzebuje wody.` : `Pamięć ${r}%. Podlej za ${until(dueAt(c) - now)}.`;
    hud.panel({ key: 'panel', ...b, draw: (x, w) => {
      text(x, c.front, 22, 38, { font: fit(x, c.front, body, 20, w - 44, 13), color: MUTED }); text(x, c.back, 22, 82, { font: fit(x, c.back, display, 40, w - 44, 16) });
      text(x, msg, 22, 116, { font: fit(x, msg, body, 19, w - 44, 14) });
    } });
    row(b, b.y + 134, 48, [{ label: 'Posłuchaj', kind: 'quiet', onClick: () => { sing(c.back, p.target.wilt); p.u.uPulse.value = 1; setTimeout(() => speak(c), 1300); } }, { key: 'dig', label: sure ? 'Na pewno wykopać?' : 'Wykop', kind: 'quiet', onClick: () => { if (!sure) { sure = true; hud.show(draw, false); say('Naciśnij jeszcze raz, żeby usunąć słowo'); } else { cards = cards.filter((k) => k !== c); save(); home(); } } }]);
    row(b, b.y + 194, 50, planted ? [{ label: 'Do ogrodu', kind: 'quiet', onClick: home }, { label: 'Posadź kolejne', kind: 'main', f: 1.4, onClick: plantForm }] : [{ label: 'Wróć do ogrodu', kind: 'main', onClick: home }]);
  };
  hud.show(draw); say(`${c.front}: ${c.back}`);
}

function startReview() {
  const list = queue(cards, Date.now()), total = list.length, watered = new Set(); let n = 0; screen = 'review'; sync();
  const nextCard = () => (n < list.length ? ask(list[n]) : done());
  function ask(card) {
    const p = world.plants.get(card.id), learn = card.reps === 0; let value = '', note = '', hearing = false, phase = 'ask', answer = '';
    sing(card.back, p.target.wilt, 0.16);
    const store = (ok) => { const i = cards.findIndex((k) => k.id === card.id); cards[i] = review(card, ok, Date.now()); save(); sync(); return cards[i]; };
    let after = card;
    const win = () => { phase = 'good'; watered.add(card.id); after = store(true); world.burst(p, true); p.u.uPulse.value = 1; sing(card.back, 0); setTimeout(() => speak(card), 1500); say(`Dobrze. ${card.back}`); hud.show(draw); };
    const lose = (g) => { phase = 'bad'; answer = g; after = store(false); p.target.wilt = 0.85; world.burst(p, false); sing(card.back, 0.9, 0.2); say(`Poprawna odpowiedź: ${card.back}`); hud.show(draw); };
    const check = (tries = [value]) => {
      if (phase !== 'ask') return; if (!tries[0].trim()) return hud.shake('field');
      if (tries.some((t) => matches(t, card.back))) return win();
      if (learn) { note = 'Jeszcze nie. Porównaj litery.'; say(note); hud.show(draw, false); return hud.shake('field'); }
      lose(tries[0]);
    };
    const mic = () => {
      if (hearing) return rec?.abort(); hearing = true; note = 'Słucham…';
      try { listen(card.lang, (alts) => { value = alts[0]; check(alts); }, (err) => { hearing = false; if (phase !== 'ask' || screen !== 'review') return; if (note === 'Słucham…') note = err === 'not-allowed' ? 'Brak zgody na mikrofon' : err === 'aborted' ? '' : 'Nic nie słyszę, spróbuj jeszcze raz'; hud.show(draw, false); }); } catch { hearing = false; note = 'Mikrofon nie działa'; }
      hud.show(draw, false);
    };
    const go = () => { if (phase === 'bad') list.push(after); n++; // forgotten words return in the same session
      nextCard(); };
    const draw = () => {
      world.focus(p, side()); const b = box(phase === 'ask' ? 300 : 246), W = b.w;
      hud.panel({ key: 'panel', ...b, draw: (x) => {
        const label = phase === 'good' ? (learn ? 'Zakwitło!' : 'Pamiętasz!') : phase === 'bad' ? 'Uciekło z pamięci' : learn ? 'Nowe słowo: przepisz je' : `Po ${{ pl: 'polsku', en: 'angielsku', es: 'hiszpańsku', it: 'włosku', de: 'niemiecku', fr: 'francusku' }[card.lang]}?`;
        text(x, label, 22, 36, { font: body(19, 700), color: phase === 'bad' ? '#b3261e' : BLUE }); text(x, `${n + 1} z ${list.length}`, W - 22, 36, { font: body(18), color: MUTED, align: 'right' });
        if (phase === 'ask') {
          if (learn) { text(x, card.front, 22, 68, { font: fit(x, card.front, body, 21, W - 44, 13) }); text(x, card.back, 22, 110, { font: fit(x, card.back, display, 38, W - 44, 16) }); }
          else text(x, card.front, 22, 92, { font: fit(x, card.front, display, 38, W - 44, 17) });
          if (note) text(x, note, 22, 216, { font: body(17, 700), color: hearing ? BLUE : '#b3261e' });
        } else {
          text(x, card.back, 22, 88, { font: fit(x, card.back, display, 40, W - 44, 16) });
          text(x, phase === 'good' ? `Następne podlewanie za ${until(dueAt(after) - Date.now())}` : answer ? `Twoja odpowiedź: ${answer}` : 'Wróci do Ciebie wcześniej.', 22, 126, { font: body(19), w: W - 44, max: 2 });
        }
      } });
      if (phase === 'ask') {
        const mw = Rec ? 62 : 0;
        hud.field({ key: 'field', label: 'Twoja odpowiedź', placeholder: Rec ? 'Wpisz albo powiedz' : 'Wpisz odpowiedź', lang: card.lang, value, x: b.x + 20, y: b.y + 132, w: W - 40 - mw, h: 54, onInput: (v) => { value = v; tick(420 + v.length * 30); }, onEnter: () => check() });
        if (Rec) hud.button({ key: 'mic', label: 'Powiedz odpowiedź', x: b.x + W - 72, y: b.y + 132, w: 52, h: 54, kind: hearing ? 'main' : 'quiet', onClick: mic, draw: (x, w, h) => { x.strokeStyle = x.fillStyle = INK; x.lineWidth = 2.6; x.lineCap = 'round'; x.beginPath(); x.roundRect(w / 2 - 5, h / 2 - 16, 10, 19, 5); x.fill(); x.beginPath(); x.arc(w / 2, h / 2 - 2, 10.5, 0.1, Math.PI - 0.1); x.moveTo(w / 2, h / 2 + 9); x.lineTo(w / 2, h / 2 + 15); x.stroke(); } });
        row(b, b.y + 230, 52, [{ label: learn ? 'Zakończ' : 'Nie pamiętam', kind: 'quiet', onClick: () => (learn ? home() : lose('')) }, { label: 'Podlej', kind: 'main', f: 1.4, onClick: () => check() }]);
      } else row(b, b.y + 174, 52, phase === 'good' ? [{ label: 'Zakończ', kind: 'quiet', onClick: home }, { key: 'next', label: 'Dalej', kind: 'main', f: 1.6, onClick: go }] : [...(answer ? [{ label: 'Zalicz mimo to', kind: 'quiet', onClick: win }] : [{ label: 'Zakończ', kind: 'quiet', onClick: home }]), { key: 'next', label: 'Dalej', kind: 'main', f: 1.3, onClick: go }]);
      const f = hud.items.find((i) => i.key === (phase === 'ask' ? 'field' : 'next')); if (document.activeElement !== f.el && !hearing) f.el.focus({ preventScroll: true });
    };
    hud.show(draw); say(learn ? `Nowe słowo. ${card.front}: ${card.back}` : card.front);
  }
  function done() {
    home(); const left = cards.filter((c) => isDue(c, Date.now())).length;
    say(`Koniec. Podlane: ${watered.size} z ${total}. Zostało: ${left}`);
    [...world.plants.values()].forEach((p, i) => setTimeout(() => { p.u.uPulse.value = 1; }, 400 + i * 70));
  }
  nextCard();
}

let playing = false;
function setDays(d) {
  world.days = Math.min(HORIZON, Math.max(0, d)); sync();
  const day = Math.round(world.days); if (day !== setDays.last) { setDays.last = day; tick(340 - day * 2, 0.04); timeInfo?.redraw(); if (slider) { slider.value = day; slider.setAttribute('aria-valuetext', timeText().join(', ')); } }
}
let timeInfo, slider;
function timeText() {
  const d = Math.round(world.days), known = cards.filter((c) => c.reps).length;
  return [d === 0 ? 'Dziś' : d === 1 ? 'Jutro' : `Za ${d} dni`, known ? (d ? `Bez podlewania zostanie Ci około ${recalled(Date.now() + d * DAY)} z ${known}` : `Pamiętasz około ${recalled(Date.now())} z ${known}`) : 'Najpierw podlej siewki, żeby mieć co zapominać'];
}
function timeScreen() {
  screen = 'time'; playing = !reduced && cards.length > 0; world.time();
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
  addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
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
    if (e.key === 'Escape' && !['title', 'home'].includes(screen)) return cards.length || screen !== 'form' ? home() : title();
    if (screen === 'time' && e.target !== slider && /^Arrow(Left|Right)$/.test(e.key)) { playing = false; setDays(world.days + (e.key === 'ArrowRight' ? 1 : -1)); }
  });
}
const zoom = (k) => { const v = world.want; v.dist = Math.min(48, Math.max(3.5, v.dist * k)); };

// ---------- start ----------
async function start() {
  world = new World($('#c'), reduced); hud = new Hud(world.renderer, $('#dom'), reduced);
  await hud.load(); world.ringLabels(); pointers($('#c'));
  cards.length ? home() : title();
  const layout = () => { world.resize(); hud.relayout(); }; addEventListener('resize', layout);
  window.visualViewport?.addEventListener('resize', () => { if (visualViewport.height !== innerHeight || hud.H !== innerHeight) hud.relayout(); });
  let last = performance.now(), t = 0, singAt = 3, slow = 0, frames = 0, refresh = 0;
  const frame = (now) => {
    requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; t += dt;
    if (screen === 'title') [...world.plants.values()].forEach((p, i) => { p.target.wilt = reduced ? 0 : Math.max(0, Math.sin(t * 0.45 - i * 0.24 - 1.4)) ** 1.5; p.target.mature = (i * 0.37) % 1; });
    if (screen === 'time' && playing) { setDays(world.days + dt * 5); if (world.days >= HORIZON) { playing = false; hud.show(timeScreen.draw, false); } }
    if ((refresh += dt) > 30) { refresh = 0; if (screen === 'home') { sync(); hud.show(hud.build, false); } }
    if (t > singAt && (screen === 'home' || screen === 'time') && world.plants.size) { singAt = t + 2.6 + Math.random() * 2; const all = [...world.plants.values()], p = all[Math.floor(Math.random() * all.length)]; sing(p.word, p.target.wilt, 0.1); if (sound.on) p.u.uPulse.value = 0.8; }
    // Weak GPU: trade resolution and bloom for smooth motion.
    if (raw < 0.5 && ++frames > 40 && !document.hidden) { slow = slow * 0.97 + raw * 0.03; if (slow > 0.03 && world.ratio > 0.8) { world.ratio = Math.max(0.75, world.ratio * 0.72); if (world.ratio < 1) world.bloom.enabled = false; world.resize(); slow = 0; frames = 0; } }
    world.update(dt); hud.update(dt); world.render(); hud.render();
  };
  requestAnimationFrame(frame);
  if (import.meta.env.DEV) window.app = { world, hud, get cards() { return cards; }, setDays };
}
start().catch((e) => { console.error(e); const p = document.createElement('p'); p.className = 'fail'; p.textContent = 'Nie udało się uruchomić ogrodu 3D. Sprawdź, czy przeglądarka ma włączoną akcelerację WebGL.'; document.body.append(p); });
