# Zapominajka

A memory garden in full 3D. Every word you want to remember grows into a plant that wilts as you forget it.

**Live:** https://zapominajka.vercel.app

- **Words are DNA.** Vowels bloom, consonants grow leaves, so every answer has its own shape and melody.
- **Wilting is a real estimate.** A forgetting curve drives each plant. Recall the word to water it and the next interval gets longer.
- **Time ring.** Turn the stone ring to see what you will forget over the next 60 days.
- **Type or speak** the answer. Buds start pink and turn blue as memories settle, like real forget-me-nots.
- The interface is 3D too, backed by native controls for keyboard and touch.

Cards are stored in the browser (localStorage). Voice input uses the browser's speech recognition, which may send audio to the browser vendor.

## Run

```bash
npm install
npm run dev
npm test
npm run build
```

Built with three.js and Vite. The UI is in Polish.
