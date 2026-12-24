# Zapominajka

A Spanish-writing garden in full 3D. You read a sentence in English and write it in Spanish. Every sentence is a plant that wilts as you forget it.

**Live:** https://zapominajka.vercel.app

- **10,000 sets, 30,000 sentences.** 500 everyday actions in 25 themes and three levels, combined with 21 grammar patterns. Verb forms were compared with reference conjugation tables.
- **Ten species, one per kind of grammar.** Sunflowers grow from the future, forget-me-nots from the past, cacti from duties. Each species has its own watering rhythm.
- **Three plants a day at most.** The scheduler spreads repetitions so no day asks for more.
- **Whole sentences, checked word by word.** Synonyms and other word orders are accepted, missing accents are pointed out, wrong words turn red.
- **Time ring.** Turn the stone ring to see what you will forget over the next 60 days.
- The interface is 3D too, backed by native controls for keyboard and touch.

Sentences are stored in the browser (localStorage).

## Run

```bash
npm install
npm run dev
npm test
npm run build
```

Built with three.js and Vite. The UI is in Polish.
