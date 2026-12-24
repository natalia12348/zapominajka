// Spanish conjugation for the verbs used in the sentence sets.
// Persons: 0 yo, 1 tú, 2 él/ella, 3 nosotros, 4 ellos
const words = (s) => s.split(' ');
const STEM = {};
for (const [k, list] of Object.entries({
  ie: 'cerrar regar fregar despertar sentar pensar empezar comenzar recomendar encender perder entender invertir querer calentar',
  ue: 'contar probar mostrar encontrar colgar acostar dormir volver devolver envolver resolver mover oler poder almorzar renovar',
  i: 'pedir servir vestir medir repetir elegir corregir seguir despedir',
})) for (const v of words(list)) STEM[v] = k;
STEM.tender = 'ie'; STEM.jugar = 'ue';
const ACCENT = { enviar: 'í', esquiar: 'í', fotografiar: 'í', confiar: 'í', continuar: 'ú', actuar: 'ú' };
const YO = { hacer: 'hago', poner: 'pongo', salir: 'salgo', tener: 'tengo', venir: 'vengo', traer: 'traigo', decir: 'digo', oír: 'oigo' };
const PAST = { hacer: 'hic', poner: 'pus', tener: 'tuv', estar: 'estuv', venir: 'vin', traer: 'traj', decir: 'dij', poder: 'pud', querer: 'quis', andar: 'anduv' };
const FUTURE = { hacer: 'har', poner: 'pondr', salir: 'saldr', tener: 'tendr', venir: 'vendr', decir: 'dir', poder: 'podr', querer: 'querr' };
const PART = { hacer: 'hecho', poner: 'puesto', ver: 'visto', escribir: 'escrito', abrir: 'abierto', romper: 'roto', volver: 'vuelto', devolver: 'devuelto', envolver: 'envuelto', resolver: 'resuelto', decir: 'dicho', cubrir: 'cubierto', imprimir: 'impreso/imprimido', reír: 'reído' };
const FIXED = {
  ir: { pres: 'voy vas va vamos van', pret: 'fui fuiste fue fuimos fueron', impf: 'iba ibas iba íbamos iban', subj: 'vaya vayas vaya vayamos vayan', ger: 'yendo' },
  dar: { pres: 'doy das da damos dan', pret: 'di diste dio dimos dieron', subj: 'dé des dé demos den' },
  ver: { pres: 'veo ves ve vemos ven', pret: 'vi viste vio vimos vieron', impf: 'veía veías veía veíamos veían', subj: 'vea veas vea veamos vean' },
  oler: { pres: 'huelo hueles huele olemos huelen', subj: 'huela huelas huela olamos huelan' },
  reír: { pres: 'río ríes ríe reímos ríen', pret: 'reí reíste rio reímos rieron', subj: 'ría rías ría riamos rían', ger: 'riendo' },
  decir: { pres: 'digo dices dice decimos dicen', ger: 'diciendo' },
  estar: { pres: 'estoy estás está estamos están' },
};
const last = (s, from, to) => { const i = s.lastIndexOf(from); return s.slice(0, i) + to + s.slice(i + from.length); };
const cache = new Map();

export function conjugate(inf) {
  if (cache.has(inf)) return cache.get(inf);
  const kind = inf.slice(-2).replace('í', 'i'), root = inf.slice(0, -2), change = STEM[inf];
  const strong = !change ? root : change === 'ie' ? last(root, 'e', 'ie') : change === 'i' ? last(root, 'e', 'i') : inf === 'jugar' ? 'jueg' : last(root, 'o', 'ue');
  const weak = kind === 'ir' && change ? (change === 'ue' ? last(root, 'o', 'u') : last(root, 'e', 'i')) : root;
  const accented = ACCENT[inf] ? root.slice(0, -1) + ACCENT[inf] : strong;
  // Keep the consonant sound when the vowel after it changes.
  const soft = (s) => (kind === 'ar' ? s.replace(/c$/, 'qu').replace(/g$/, 'gu').replace(/z$/, 'c')
    : s.replace(/gu$/, 'g').replace(/g$/, 'j').replace(/([aeiou])c$/, '$1zc').replace(/([nr])c$/, '$1z'));
  const vowelStem = /[aeou]$/.test(root) && kind !== 'ar' && inf !== 'reír';
  const u = kind === 'ir' && /[^gq]u$/.test(root);
  const stems = [accented, accented, accented, root, accented];
  const E = { ar: words('o as a amos an'), er: words('o es e emos en'), ir: words('o es e imos en') }[kind];
  const pres = stems.map((s, i) => (i === 0 ? (YO[inf] ?? (kind === 'ar' ? s : u ? root + 'y' : /duc$/.test(root) ? root.slice(0, -1) + 'zc' : soft(s)) + 'o') : (u && i !== 3 ? root + 'y' : s) + E[i]));
  let pret;
  if (PAST[inf] || /ducir$/.test(inf)) {
    const p = PAST[inf] ?? root.slice(0, -1) + 'j';
    pret = [p + 'e', p + 'iste', (inf === 'hacer' ? 'hiz' : p) + 'o', p + 'imos', p + (/j$/.test(p) ? 'eron' : 'ieron')];
  } else if (kind === 'ar') pret = [soft(root) + 'é', root + 'aste', root + 'ó', root + 'amos', root + 'aron'];
  else if (vowelStem) pret = [root + 'í', root + (u ? 'iste' : 'íste'), root + 'yó', root + (u ? 'imos' : 'ímos'), root + 'yeron'];
  else pret = [root + 'í', root + 'iste', weak + 'ió', root + 'imos', weak + 'ieron'];
  const impf = (kind === 'ar' ? words('aba abas aba ábamos aban') : words('ía ías ía íamos ían')).map((e) => root + e);
  const S = kind === 'ar' ? words('e es e emos en') : words('a as a amos an');
  const yo = FIXED[inf]?.pres ? null : pres[0].slice(0, -1);
  const subjStem = (i) => {
    if (YO[inf]) return yo;
    if (kind === 'ar') return soft(i === 3 ? root : accented);
    if (i !== 3 || !change) return yo;
    return soft(weak);
  };
  const fixed = FIXED[inf] ?? {};
  const f = {
    pres: fixed.pres ? words(fixed.pres) : pres,
    pret: fixed.pret ? words(fixed.pret) : pret,
    impf: fixed.impf ? words(fixed.impf) : impf,
    subj: fixed.subj ? words(fixed.subj) : S.map((e, i) => (inf === 'decir' ? 'dig' : subjStem(i)) + e),
    part: PART[inf] ?? (kind === 'ar' ? root + 'ado' : vowelStem && !u ? root + 'ído' : root + 'ido'),
    ger: fixed.ger ?? (kind === 'ar' ? root + 'ando' : vowelStem || u ? root + 'yendo' : weak + 'iendo'),
  };
  const fut = FUTURE[inf] ?? inf.replace('í', 'i');
  f.fut = words('é ás á emos án').map((e) => fut + e);
  f.cond = words('ía ías ía íamos ían').map((e) => fut + e);
  const past = f.pret[4].slice(0, -3), long = past.slice(0, -1) + { a: 'á', e: 'é' }[past.at(-1)];
  f.impsubj = ['ra', 'ras', 'ra', 'ramos', 'ran'].map((e, i) => (i === 3 ? long : past) + e + '/' + (i === 3 ? long : past) + e.replace('ra', 'se'));
  cache.set(inf, f);
  return f;
}

const PRON = ['me', 'te', 'se', 'nos', 'se'];
// An action phrase such as "lavarse/cepillarse los dientes".
export function phrase(es) {
  const [head, ...tail] = es.split(' '), reflexive = head.endsWith('se'), verbs = head.split('/').map((v) => (reflexive ? v.replace(/se$/, '') : v));
  const rest = tail.length ? ' ' + tail.join(' ') : '';
  const all = (fn) => [...new Set(verbs.map(fn))].join('/');
  return {
    verbs, reflexive,
    finite: (tense, p) => (reflexive ? PRON[p] + ' ' : '') + all((v) => conjugate(v)[tense][p]) + rest,
    infinitive: (p) => all((v) => v + (reflexive ? PRON[p] : '')) + rest,
    participle: () => all((v) => conjugate(v).part) + rest,
    gerund: (p) => all((v) => { const g = conjugate(v).ger; return reflexive ? g.replace(/ando$/, 'ándo').replace(/endo$/, 'éndo') + PRON[p] : g; }) + rest,
    pronoun: (p) => (reflexive ? PRON[p] + ' ' : ''),
    plainGerund: () => all((v) => conjugate(v).ger) + rest,
  };
}
