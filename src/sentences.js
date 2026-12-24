// 10,000 sets of three sentences, composed from everyday actions and grammar patterns.
import { THEMES } from './actions.js';
import { phrase } from './spanish.js';
import { english } from './english.js';

export { THEMES };
export const TOTAL = 10000, PER_THEME = TOTAL / THEMES.length, LEVELS = ['łatwy', 'średni', 'trudny'];
const LEVEL_SIZE = [134, 133, 133], LEVEL_START = [0, 134, 267];

const P = (en, es, p, pron, g = 'm') => ({ en, es, p, pron, g });
const I = P('I', '', 0, 'I'), YOU = P('you', '', 1, 'you'), WE = P('we', '', 3, 'we');
const OTHERS = [P('my sister', 'mi hermana', 2, 'she', 'f'), P('my parents', 'mis padres', 4, 'they'), P('my brother', 'mi hermano', 2, 'he'), P('my friends', 'mis amigos/amigas', 4, 'they'), P('my mother', 'mi madre/mamá', 2, 'she', 'f'), P('Ana', 'Ana', 2, 'she', 'f'), P('my cousins', 'mis primos/primas', 4, 'they'), P('Pablo', 'Pablo', 2, 'he'), P('Lucía and Marcos', 'Lucía y Marcos', 4, 'they'), P('my father', 'mi padre/papá', 2, 'he')];
const ALL = [I, OTHERS[0], WE, OTHERS[1], OTHERS[2], YOU, OTHERS[3], OTHERS[4], I, OTHERS[5], WE, OTHERS[6], OTHERS[7]].filter((s, i, a) => a.indexOf(s) === i).concat(OTHERS.slice(8));
const NOT_I = ALL.filter((s) => s !== I), SPEAKERS = [I, WE];

const be = (s) => (s.p === 0 ? "I'm" : s.p === 2 ? s.en + ' is' : s.p === 4 ? s.en + ' are' : s.en + "'re");
const have = (s) => (s.p === 2 ? s.en + ' has' : s.p === 4 ? s.en + ' have' : s.en + "'ve");
const has = (s) => (s.p === 2 ? 'has' : 'have');
const dont = (s) => (s.p === 2 ? "doesn't" : "don't");
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const join = (...p) => p.filter(Boolean).join(' ');
const pick = (list, n) => list[((n % list.length) + list.length) % list.length];
const both = (time, clause) => time.es.flatMap((t) => [join(clause, t), join(t, clause)]);
const t = (en, ...es) => ({ en, es });

const TODAY = t('today', 'hoy'), TOMORROW = t('tomorrow', 'mañana'), WEEK = t('this week', 'esta semana');
const OFTEN = [t('every Friday', 'todos los viernes', 'cada viernes', 'los viernes'), t('almost every day', 'casi todos los días', 'casi cada día'), t('every week', 'todas las semanas', 'cada semana'), t('on weekends', 'los fines de semana'), t('twice a week', 'dos veces por semana', 'dos veces a la semana'), t('from time to time', 'de vez en cuando', 'a veces')];
const RARE = [t('once a year', 'una vez al año'), t('from time to time', 'de vez en cuando', 'a veces'), t('every summer', 'todos los veranos', 'cada verano'), t('every year', 'todos los años', 'cada año')];
const SOON = [TOMORROW, t('next week', 'la semana que viene', 'la próxima semana'), t('this weekend', 'este fin de semana'), t('on Friday', 'el viernes')];
const PAST = [t('yesterday', 'ayer'), t('last week', 'la semana pasada'), t('on Monday', 'el lunes'), t('two days ago', 'hace dos días'), t('last Saturday', 'el sábado pasado')];
const DUTY = [TODAY, TOMORROW, WEEK, t('before Friday', 'antes del viernes')];
const HAVE = ['he', 'has', 'ha', 'hemos', 'han'], ESTAR = ['estoy', 'estás', 'está', 'estamos', 'están'], IR = ['voy', 'vas', 'va', 'vamos', 'van'];
const DAT = ['me', 'te', 'le', 'nos', 'les'];
const solo = (s) => { const f = ['solo/sola', 'sola/solo', 'solos/solas']; return s.p >= 3 ? f[2] : s.g === 'f' ? f[1] : f[0]; };

// Every pattern gets { a: action phrase, en(form, who), s: subject, k: variant, tags } and returns [english, ...accepted spanish].
const FRAMES = [
  // --- easy
  { species: 'stokrotka', who: ALL, make: ({ a, en, s, k, r }) => { const w = pick(r ? RARE : OFTEN, k); return [join(s.en, en('pres', s), w.en), ...both(w, join(s.es, a.finite('pres', s.p)))]; } },
  { species: 'tulipan', who: ALL, make: ({ a, en, s, k, n }) => {
    const w = pick([TODAY, TOMORROW, WEEK], k), q = ['quiero', 'quieres', 'quiere', 'queremos', 'quieren'][s.p];
    return [n ? join(s.en, dont(s), 'want to', en('base', s), w.en) : join(s.en, s.p === 2 ? 'wants to' : 'want to', en('base', s), w.en), ...both(w, join(s.es, n ? 'no' : '', q, a.infinitive(s.p)))]; } },
  { species: 'slonecznik', who: ALL, make: ({ a, en, s, k }) => { const w = pick(SOON, k); return [join(be(s), 'going to', en('base', s), w.en), ...both(w, join(s.es, IR[s.p], 'a', a.infinitive(s.p)))]; } },
  { species: 'kaktus', who: ALL, make: ({ a, en, s, k }) => {
    const w = pick(DUTY, k), need = k % 2, v = need ? ['necesito', 'necesitas', 'necesita', 'necesitamos', 'necesitan'][s.p] : ['tengo que', 'tienes que', 'tiene que', 'tenemos que', 'tienen que'][s.p];
    return [join(s.en, need ? (s.p === 2 ? 'needs to' : 'need to') : has(s) + ' to', en('base', s), w.en), ...both(w, join(s.es, v, a.infinitive(s.p)))]; } },
  { species: 'konwalia', who: [YOU], make: ({ a, en, s, k }) => {
    const w = pick([TOMORROW, TODAY, WEEK], k), could = k % 2;
    return [join(could ? 'could you' : 'can you', en('base', s), w.en) + '?', ...both(w, join(could ? 'podrías' : 'puedes', a.infinitive(1)))].map((x, i) => (i ? `¿${x}?` : x)); } },
  { species: 'mak', who: ALL, make: ({ a, en, s, k }) => {
    const w = pick([t('right now', 'ahora mismo', 'ahora'), t('at the moment', 'en este momento', 'ahora mismo', 'ahora')], k);
    return [join(be(s), en('ing', s), w.en), ...both(w, join(s.es, a.pronoun(s.p) + ESTAR[s.p], a.plainGerund())), ...(a.reflexive ? both(w, join(s.es, ESTAR[s.p], a.gerund(s.p))) : [])]; } },
  { species: 'lawenda', who: [I], make: ({ a, en, s, v, n }) => {
    const [e, h] = pick(n ? [["I don't like", 'no me gusta'], ['I hate', 'odio/detesto'], ["I don't like", 'no me gusta nada', ' at all']] : [['I like', 'me gusta'], ['I love', 'me encanta'], ['I really like', 'me gusta mucho']], v);
    return [join(e, en('ing', s)) + (n && v === 2 ? ' at all' : ''), join(h, a.infinitive(0))]; } },
  // --- medium
  { species: 'niezapominajka', who: ALL, make: ({ a, en, s, k }) => { const w = pick(PAST, k); return [join(s.en, en('past', s), w.en), ...both(w, join(s.es, a.finite('pret', s.p)))]; } },
  { species: 'stokrotka', who: ALL, make: ({ a, en, s, k }) => {
    const hb = join(a.pronoun(s.p) + HAVE[s.p], a.participle()), m = k % 3;
    if (m === 0) return [join(have(s).replace(/ (has|have)$/, ' $1'), 'already', en('part', s)), join(s.es, 'ya', hb), join('ya', s.es, hb), join(s.es, hb, 'ya'), join(s.es, 'ya', a.finite('pret', s.p))];
    if (m === 1) return [join(s.en, s.p === 2 ? "hasn't" : "haven't", en('part', s), 'yet'), join(s.es, 'todavía/aún no', hb), join('todavía/aún', s.es, 'no', hb), join(s.es, 'no', hb, 'todavía/aún')];
    return [join('this week', have(s), en('part', s)), ...both(WEEK, join(s.es, hb)).reverse()]; } },
  { species: 'paproc', who: ALL, make: ({ a, en, s, k }) => {
    const main = join(s.es, a.finite('impf', s.p)), usedTo = join(s.es, ['solía', 'solías', 'solía', 'solíamos', 'solían'][s.p], a.infinitive(s.p)), city = pick([['in Madrid', 'en Madrid'], ['in the countryside', 'en el campo'], ['in Valencia', 'en Valencia'], ['near the sea', 'cerca del mar']], k);
    const live = ['vivía', 'vivías', 'vivía', 'vivíamos', 'vivían'][s.p], tail = (x) => x.replace(s.es, '').trim();
    const cond = join('cuando', s.es, live, city[1]);
    return [`when ${s.en} lived ${city[0]}, ${s.pron} used to ${en('base', s)}`, `${cond}, ${tail(main)}`, `${cond}, ${tail(usedTo)}`, join(main, 'cuando', live, city[1]), join(usedTo, 'cuando', live, city[1])]; } },
  { species: 'lawenda', who: NOT_I, make: ({ a, en, s, n, k }) => {
    if (n) return [join(s.en, s.p === 2 ? 'hates' : 'hate', en('ing', s)), join(s.es, ['', 'odias/detestas', 'odia/detesta', 'odiamos/detestamos', 'odian/detestan'][s.p], a.infinitive(s.p))];
    const w = pick([null, t('on weekends', 'los fines de semana'), t('in summer', 'en verano')], k), c = join(s.es && 'a ' + s.es, DAT[s.p], 'encanta', a.infinitive(s.p));
    return [join(s.en, s.p === 2 ? 'loves' : 'love', en('ing', s), w?.en), ...(w ? both(w, c) : [c])]; } },
  { species: 'konwalia', who: ALL.filter((s) => s.p !== 0 && s.p !== 3), make: ({ a, en, s, k }) => {
    const w = pick(PAST, k), v = a.finite('pret', s.p), c = join(s.es, v);
    return [join('did', s.en, en('base', s), w.en) + '?', ...both(w, c).map((x) => `¿${x}?`)]; } },
  { species: 'kaktus', who: [YOU], make: ({ a, en, s, k }) => {
    const w = pick([TODAY, TOMORROW, WEEK], k), rem = k % 2;
    return [join(rem ? 'remember to' : "don't forget to", en('base', s), w.en), ...(rem ? ['recuerda', 'acuérdate de'] : ['no olvides', 'no te olvides de']).flatMap((x) => both(w, join(x, a.infinitive(1))))]; } },
  { species: 'slonecznik', who: ALL, make: ({ a, en, s, k }) => {
    const w = pick([t('next week', 'la semana que viene', 'la próxima semana'), t('on Saturday', 'el sábado'), t('this summer', 'este verano'), t('next month', 'el mes que viene', 'el próximo mes')], k);
    return [join(w.en + ',', s.en, 'will', en('base', s)), ...both(w, join(s.es, a.finite('fut', s.p))).reverse()]; } },
  // --- hard
  { species: 'tulipan', who: NOT_I, make: ({ a, en, s, k }) => {
    const w = pick([TOMORROW, WEEK, t('soon', 'pronto'), TODAY], k), we = k % 3 === 2 && s !== WE;
    return [join(we ? 'we hope' : 'I hope', s.en, en('pres', s), w.en), join(we ? 'esperamos' : 'espero', 'que', s.es, a.finite('subj', s.p), w.es[0]), join(we ? 'esperamos' : 'espero', 'que', w.es[0], s.es, a.finite('subj', s.p))]; } },
  { species: 'cytryna', who: ALL.filter((s) => s !== YOU), make: ({ a, en, s, k, v }) => {
    const c = a.finite('cond', s.p), m = v % 3;
    if (m === 0) { const h = ['tuviera/tuviese', '', 'tuviera/tuviese', 'tuviéramos/tuviésemos', 'tuvieran/tuviesen'][s.p]; return [`if ${s.en} had more time, ${s.pron} would ${en('base', s)}`, `si ${join(s.es, h)} más tiempo, ${c}`, join(s.es, c, 'si', h, 'más tiempo')]; }
    if (m === 1) return [`if I were you, I would ${en('base', { p: 0 })} ${pick([TODAY, TOMORROW], k).en}`, ...['yo que tú', 'si yo fuera/fuese tú', 'si fuera/fuese tú', 'yo en tu lugar'].flatMap((x) => both({ es: pick([TODAY, TOMORROW], k).es }, a.finite('cond', 0)).map((y) => `${x}, ${y}`))];
    const h = ['pudiera/pudiese', '', 'pudiera/pudiese', 'pudiéramos/pudiésemos', 'pudieran/pudiesen'][s.p];
    return [`if ${s.en} could, ${s.pron} would ${en('base', s)} right now`, `si ${join(s.es, h)}, ${c} ahora mismo/-`, join(s.es, c, 'ahora mismo/- si', h)]; } },
  { species: 'stokrotka', who: SPEAKERS, make: ({ a, en, s, k, free }) => {
    const after = k % 2 === 0, [e, h] = free([[['drank some water', 'bebí/tomé un/- poco/- de/- agua'], ['', 'bebimos/tomamos un/- poco/- de/- agua'], 'water'], [['sent a message', 'mandé/envié un mensaje'], ['', 'mandamos/enviamos un mensaje'], 'message'], [['opened the window', 'abrí la ventana'], ['', 'abrimos la ventana'], 'window'], [['called Teresa', 'llamé a Teresa'], ['', 'llamamos a Teresa'], 'call']], k);
    const res = s.p === 0 ? e[1] : h[1], when = join(after ? 'después de' : 'antes de', a.infinitive(s.p));
    return [`${after ? 'after' : 'before'} ${en('ing', s)}, ${s.en} ${e[0]}`, `${when}, ${res}`, `${res} ${when}`]; } },
  { species: 'paproc', who: SPEAKERS, make: ({ a, en, s, k }) => {
    const by = pick([P('my mother', 'mi madre/mamá'), P('Ana', 'Ana'), P('my brother', 'mi hermano'), P('Pablo', 'Pablo'), P('my sister', 'mi hermana'), P('my father', 'mi padre/papá')], k), told = k % 2, o = s.p === 0 ? ['me', 'me'] : ['us', 'nos'];
    return [join(by.en, told ? 'told' : 'asked', o[0], 'to', en('base', s)), join(by.es, o[1], told ? 'dijo' : 'pidió', 'que', a.finite('impsubj', s.p))]; } },
  { species: 'kaktus', who: ALL, make: ({ a, en, s, k }) => {
    const w = pick(PAST.slice(0, 3), k), pr = a.reflexive ? a.pronoun(s.p).trim() : '', part = a.participle();
    const d = ['debería', 'deberías', 'debería', 'deberíamos', 'deberían'][s.p], q = ['tendría que', 'tendrías que', 'tendría que', 'tendríamos que', 'tendrían que'][s.p];
    return [join(s.en, 'should have', en('part', s), w.en), ...both(w, join(s.es, d, 'haber' + pr, part)), ...both(w, join(s.es, q, 'haber' + pr, part)), ...(pr ? both(w, join(s.es, pr, d, 'haber', part)) : [])]; } },
  { species: 'mak', who: ALL, make: ({ a, en, s, k, r }) => {
    if (r) return [join(be(s), 'about to', en('base', s)), join(s.es, ESTAR[s.p], 'a punto de', a.infinitive(s.p))];
    const [e, h] = pick([['for two hours', 'dos horas'], ['all day', 'todo el día'], ['for a long time', 'mucho tiempo'], ['all week', 'toda la semana']], k), l = ['llevo', 'llevas', 'lleva', 'llevamos', 'llevan'][s.p];
    return [join(have(s), 'been', en('ing', s), e), join(s.es, l, h, a.gerund(s.p)), join(s.es, l, a.gerund(s.p), h), join('hace', h, 'que', s.es, a.finite('pres', s.p))]; } },
  { species: 'slonecznik', who: ALL, make: ({ a, en, s, k }) => {
    const [e, he, h, conj] = pick([['have time', 'has time', ['tenga', 'tengas', 'tenga', 'tengamos', 'tengan'].map((x) => x + ' tiempo'), ['cuando']], ['can', 'can', ['pueda', 'puedas', 'pueda', 'podamos', 'puedan'], ['en cuanto', 'tan pronto como']], ['get home', 'gets home', ['llegue', 'llegues', 'llegue', 'lleguemos', 'lleguen'].map((x) => x + ' a casa'), ['cuando']]], k);
    const main = a.finite('fut', s.p);
    return [`${conj[0] === 'cuando' ? 'when' : 'as soon as'} ${s.en} ${s.p === 2 ? he : e}, ${s.pron} will ${en('base', s)}`, ...conj.flatMap((c) => [`${join(c, s.es, h[s.p])}, ${main}`, join(s.es, main, c, h[s.p])])]; } },
];

const overlap = (action, s) => /friend/.test(action.en) && /friend/.test(s.en);

function sentence(theme, level, m) {
  const f = m % 7, q = Math.floor(m / 7), frame = FRAMES[level * 7 + f];
  const ai = (q + f * 3) % 20, v = Math.floor(q / 20), action = THEMES[theme].actions[ai];
  const who = frame.who.filter((s) => !overlap(action, s)), s = pick(who, v * 5 + ai * 3 + f + theme * 2);
  const a = phrase(action.es.replace('{solo}', solo(s))), k = v + ai + theme;
  const [front, ...es] = frame.make({
    a, s, k, v, n: action.tags.includes('n'), r: action.tags.includes('r'), en: (form, w) => english(action.en, form, w),
    free: (list, n) => pick(list.filter((x) => !action.en.includes(x[2])), n),
  });
  const end = (x) => cap(x.replace(/^¿(.)/, (_, c) => '¿' + c.toUpperCase())) + (/\?$/.test(x) ? '' : '.');
  const answers = [...new Set(es)].map(end);
  return { front: end(front), back: show(answers[0]), alts: answers, species: frame.species, lang: 'es' };
}

// "coche/carro" -> "coche"; a dash means the word may be left out
export const show = (x) => x.split(' ').map((w) => { const tail = w.match(/[.,?!]+$/)?.[0] ?? '', first = w.slice(0, w.length - tail.length).split('/')[0]; return first === '-' ? (tail ? '\b' + tail : '') : first + tail; }).filter(Boolean).join(' ').replace(/ \x08/g, '');

export function setAt(id) { // 0 .. TOTAL-1
  const theme = Math.floor(id / PER_THEME), local = id % PER_THEME;
  const level = local >= LEVEL_START[2] ? 2 : local >= LEVEL_START[1] ? 1 : 0, n = local - LEVEL_START[level];
  return { id, theme, level, n, count: LEVEL_SIZE[level], cards: [0, 1, 2].map((j) => sentence(theme, level, n * 3 + j)) };
}
export const setId = (theme, level, n) => theme * PER_THEME + LEVEL_START[level] + n;
