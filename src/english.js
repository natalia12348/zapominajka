const IRR = {};
for (const row of `be was been|begin began begun|blow blew blown|book booked booked|break broke broken|bring brought brought|build built built|buy bought bought|choose chose chosen|cut cut cut|do did done|draw drew drawn|drink drank drunk|drive drove driven|eat ate eaten|feed fed fed|get got gotten|give gave given|go went gone|grow grew grown|hang hung hung|have had had|keep kept kept|knit knitted knitted|learn learned learned|lead led led|leave left left|lend lent lent|light lit lit|lose lost lost|make made made|meet met met|pay paid paid|put put put|read read read|ride rode ridden|run ran run|sell sold sold|send sent sent|set set set|sew sewed sewn|sing sang sung|sit sat sat|sleep slept slept|speak spoke spoken|spend spent spent|sweep swept swept|swim swam swum|take took taken|teach taught taught|tell told told|think thought thought|throw threw thrown|understand understood understood|wake woke woken|wear wore worn|win won won|withdraw withdrew withdrawn|write wrote written`.split('|')) {
  const [b, past, part] = row.split(' '); IRR[b] = { past, part };
}
const DOUBLE = new Set('plan chat set stop get cut hug put run sit swim win wrap knit begin'.split(' '));
const cvc = (v) => (DOUBLE.has(v) ? v + v.at(-1) : v);
export function verb(b) {
  const s = b === 'have' ? 'has' : /(s|sh|ch|x|z|o)$/.test(b) ? b + 'es' : /[^aeiou]y$/.test(b) ? b.slice(0, -1) + 'ies' : b + 's';
  const ed = /e$/.test(b) ? b + 'd' : /[^aeiou]y$/.test(b) ? b.slice(0, -1) + 'ied' : cvc(b) + 'ed';
  const ing = /[^eoy]e$/.test(b) ? b.slice(0, -1) + 'ing' : cvc(b) + 'ing';
  return { base: b, s, past: IRR[b]?.past ?? ed, part: IRR[b]?.part ?? ed, ing };
}
const MY = ['my', 'your', '', 'our', 'their'];
export function english(en, form, who) {
  const [v, ...rest] = en.split(' ');
  const f = form === 'pres' ? (who.p === 2 ? 's' : 'base') : form;
  return [verb(v)[f], ...rest].join(' ').replace('{my}', who.p === 2 ? { she: 'her', he: 'his' }[who.pron] : MY[who.p]);
}
