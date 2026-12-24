import { melody } from './dna.js';
let ctx, out;
export const sound = { on: true };
export function wake() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); out = ctx.createGain(); out.gain.value = 0.5;
    const comp = ctx.createDynamicsCompressor(), delay = ctx.createDelay(1), fb = ctx.createGain(), lp = ctx.createBiquadFilter();
    delay.delayTime.value = 0.31; fb.gain.value = 0.36; lp.frequency.value = 1700;
    out.connect(comp); out.connect(delay); delay.connect(lp).connect(fb).connect(delay); lp.connect(comp); comp.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
}
function note(f, at, len, vol, type = 'triangle') {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0005, at + len);
  o.connect(g).connect(out); o.start(at); o.stop(at + len + 0.05);
}
// A fading memory sings slower, quieter and out of tune.
export function sing(word, wilt = 0, vol = 0.3) {
  if (!sound.on || ctx?.state !== 'running') return;
  for (const [i, n] of melody(word).entries()) {
    const f = n.f * 2 ** (Math.sin(i * 7.3 + 1) * wilt * 90 / 1200), at = ctx.currentTime + 0.03 + n.t * (1 + wilt * 0.7), v = vol * (1 - wilt * 0.55);
    note(f, at, n.long ? 1.5 : 0.7, v); note(f * 2.003, at, 0.35, v * 0.3, 'sine');
  }
}
export function tick(f = 520, vol = 0.05) { if (sound.on && ctx?.state === 'running') note(f, ctx.currentTime, 0.07, vol, 'sine'); }
