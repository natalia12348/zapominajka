// Ten species, one per kind of grammar. `days` = first watering interval, `pace` = how quickly the intervals grow.
export const SPECIES = {
  stokrotka: { name: 'Stokrotka', about: 'codzienność', days: 4, pace: 1 },
  tulipan: { name: 'Tulipan', about: 'chęci i nadzieje', days: 3, pace: 0.95 },
  slonecznik: { name: 'Słonecznik', about: 'przyszłość', days: 2, pace: 0.95 },
  kaktus: { name: 'Kaktus', about: 'obowiązki', days: 7, pace: 1.25 },
  konwalia: { name: 'Konwalia', about: 'pytania', days: 3, pace: 0.9 },
  mak: { name: 'Mak', about: 'to, co trwa', days: 2, pace: 0.9 },
  lawenda: { name: 'Lawenda', about: 'co lubię, a czego nie', days: 5, pace: 1.1 },
  niezapominajka: { name: 'Niezapominajka', about: 'przeszłość', days: 2, pace: 0.85 },
  paproc: { name: 'Paproć', about: 'dawniej i opowieści', days: 1, pace: 0.85 },
  cytryna: { name: 'Drzewko cytrynowe', about: 'gdybanie', days: 1, pace: 0.8 },
};
export const KINDS = Object.keys(SPECIES);
