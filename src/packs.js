const make = (id, name, lang, rows) => ({ id, name, lang, cards: rows.map(([front, back]) => ({ front, back, lang })) });
export const PACKS = [
  make('es', 'Hiszpański', 'es', [['motyl', 'mariposa'], ['świt', 'amanecer'], ['parasol', 'paraguas'], ['truskawka', 'fresa'], ['cień', 'sombra'], ['wiewiórka', 'ardilla'], ['morze', 'mar'], ['tęsknić (za kimś)', 'extrañar'], ['chmura', 'nube'], ['klucz', 'llave'], ['sen', 'sueño'], ['słonecznik', 'girasol']]),
  make('it', 'Włoski', 'it', [['motyl', 'farfalla'], ['gwiazda', 'stella'], ['łyżka', 'cucchiaio'], ['deszcz', 'pioggia'], ['brzoskwinia', 'pesca'], ['wczoraj', 'ieri'], ['okno', 'finestra'], ['ptak', 'uccello'], ['uśmiech', 'sorriso'], ['książka', 'libro'], ['śnieg', 'neve'], ['ogród', 'giardino']]),
  make('geo', 'Stolice świata', 'pl', [['stolica Australii', 'Canberra'], ['stolica Kanady', 'Ottawa'], ['stolica Maroka', 'Rabat'], ['stolica Mongolii', 'Ułan Bator'], ['stolica Nowej Zelandii', 'Wellington'], ['stolica Peru', 'Lima'], ['stolica Kenii', 'Nairobi'], ['stolica Wietnamu', 'Hanoi'], ['stolica Islandii', 'Reykjavik'], ['stolica Turcji', 'Ankara'], ['stolica Brazylii', 'Brasília'], ['stolica Nepalu', 'Katmandu']]),
];
export const LANGS = [['pl', 'polski'], ['en', 'angielski'], ['es', 'hiszpański'], ['it', 'włoski'], ['de', 'niemiecki'], ['fr', 'francuski']];
export const LOCALE = { pl: 'pl-PL', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE', fr: 'fr-FR' };
