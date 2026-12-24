import * as THREE from 'three';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { Font } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import titleFont from '@fontsource/yeseva-one/files/yeseva-one-latin-400-normal.woff?url';

export const INK = '#1c2b5e', CREAM = '#fff7e6', SUN = '#ffc52e', BLUE = '#3f63cf', MUTED = '#59648c';
export const display = (px) => `${px}px "Yeseva One"`;
export const body = (px, w = 500) => `${w} ${px}px "Alegreya Sans"`;
const damp = THREE.MathUtils.damp;

function slab(w, h, d, r) {
  r = Math.min(r, w / 2, h / 2) - 2; const x = w / 2 - 2, y = h / 2 - 2, s = new THREE.Shape();
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: 2, bevelThickness: 2, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -d - 2);
}

export function wrap(x, text, w) {
  const lines = ['']; for (const word of text.split(' ')) {
    const t = lines.at(-1) ? lines.at(-1) + ' ' + word : word;
    if (x.measureText(t).width > w && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = t;
  } return lines;
}
export function text(x, str, px, py, { font, color = INK, w = 1e4, lh = 1.25, align = 'left', max = 9 } = {}) {
  x.font = font; x.fillStyle = color; x.textAlign = align; x.textBaseline = 'alphabetic';
  const size = parseFloat(font.match(/([\d.]+)px/)[1]), lines = wrap(x, str, w).slice(0, max);
  lines.forEach((l, i) => x.fillText(l, px, py + i * size * lh)); return py + lines.length * size * lh;
}
// Largest font at which the text fits the box in `rows` lines; draws it and returns the next baseline.
export function para(x, str, px, py, w, { font = body, size = 26, min = 15, rows = 2, color = INK, lh = 1.18, align } = {}) {
  let s = size; for (; s > min; s--) { x.font = font(s); const l = wrap(x, str, w); if (l.length <= rows && l.every((k) => x.measureText(k).width <= w)) break; }
  return text(x, str, px, py + s, { font: font(s), color, w, lh, align });
}
// Words of an answer, wrong ones red and underlined.
export function marks(x, list, px, py, w, size = 19) {
  x.font = body(size, 700); x.textAlign = 'left'; let cx = px; const gap = x.measureText(' ').width, lh = size * 1.35;
  for (const m of list) { const mw = x.measureText(m.text).width; if (cx + mw > px + w && cx > px) { cx = px; py += lh; } x.fillStyle = m.ok ? (m.level === 1 || m.level === 2 ? '#8a5a00' : '#23703a') : '#b3261e'; x.fillText(m.text, cx, py); if (!m.ok) x.fillRect(cx, py + 4, mw, 2); cx += mw + gap; }
  return py + lh;
}
export function fit(x, str, fontOf, size, w, min = 18) { do x.font = fontOf(size); while (x.measureText(str).width > w && --size > min); return fontOf(size); }

export class Hud {
  constructor(renderer, dom, reduced) {
    this.r = renderer; this.dom = dom; this.reduced = reduced; this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(30, 1, 10, 9000);
    this.root = new THREE.Group(); this.scene.add(this.root); this.items = []; this.px = this.py = 0; this.t = 0;
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#d8cfe4', 2.75));
    const l = new THREE.DirectionalLight('#fff6e0', 1.5); l.position.set(-0.5, 1, 1.4); this.scene.add(l);
    addEventListener('pointermove', (e) => { this.px = e.clientX / innerWidth - 0.5; this.py = e.clientY / innerHeight - 0.5; });
    this.resize();
  }
  async load() {
    const s = 'aąćęłńóśźżñüß';
    await Promise.all(['20px "Yeseva One"', '500 20px "Alegreya Sans"', '700 20px "Alegreya Sans"'].map((f) => document.fonts.load(f, s)));
    this.font = new Font(await new TTFLoader().loadAsync(titleFont));
  }
  resize() {
    const v = window.visualViewport; this.W = innerWidth; this.fullH = innerHeight; this.H = v?.height ?? innerHeight; this.top = v?.offsetTop ?? 0;
    this.camera.aspect = this.W / this.fullH; this.camera.position.z = this.fullH / 2 / Math.tan(Math.PI / 12); this.camera.updateProjectionMatrix();
  }
  // Rebuild the current screen. `fresh` plays the entrance.
  show(build, fresh = true) {
    const active = document.activeElement?.dataset?.key;
    for (const i of this.items) this.drop(i); this.items = []; this.build = build; this.fresh = fresh;
    build(this);
    if (active) this.items.find((i) => i.key === active)?.el?.focus({ preventScroll: true });
  }
  relayout() { this.resize(); if (this.build) this.show(this.build, false); }
  drop(i) { i.g.traverse((o) => { o.geometry?.dispose(); if (o.material) for (const m of [o.material].flat()) { m.map?.dispose(); m.dispose(); } }); i.g.removeFromParent(); i.el?.remove(); }

  item(o) {
    const g = new THREE.Group(); g.position.set(o.x + o.w / 2 - this.W / 2, this.fullH / 2 - this.top - (o.y + o.h / 2), o.z ?? 0);
    const it = { ...o, g, z0: o.z ?? 0, lift: 0, press: 0, age: this.fresh && !this.reduced ? -(o.delay ?? this.items.length * 0.035) : 9, hover: false, down: false };
    this.items.push(it); this.root.add(g); return it;
  }
  body(it, { color, depth, radius }) {
    it.mat = new THREE.MeshStandardMaterial({ color, roughness: 0.55 }); it.g.add(new THREE.Mesh(slab(it.w, it.h, depth, radius), it.mat));
  }
  face(it, draw) {
    const k = Math.min(devicePixelRatio, 2) * (this.W < 500 ? 1.25 : 1), c = document.createElement('canvas'); c.width = it.w * k; c.height = it.h * k;
    const x = c.getContext('2d'), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(it.w, it.h), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, premultipliedAlpha: true })); m.position.z = 0.8; it.g.add(m);
    it.redraw = () => { x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, it.w, it.h); draw(x, it.w, it.h, it); map.needsUpdate = true; }; it.redraw();
  }
  place(it, el) {
    Object.assign(el.style, { left: it.x + 'px', top: it.y + this.top + 'px', width: it.w + 'px', height: it.h + 'px' });
    el.dataset.key = it.key; it.el = el; this.dom.append(el);
    el.onpointerenter = (e) => { if (e.pointerType === 'mouse') it.hover = true; }; el.onpointerleave = () => { it.hover = it.down = false; };
    el.onpointerdown = () => { it.down = true; }; el.onpointerup = el.onpointercancel = () => { it.down = false; };
    el.onfocus = () => { it.focus = el.matches(':focus-visible'); it.redraw?.(); }; el.onblur = () => { it.focus = false; it.redraw?.(); };
  }
  panel(o) { const it = this.item({ depth: 14, ...o }); this.body(it, { color: o.color ?? CREAM, depth: 14, radius: o.radius ?? 22 }); this.face(it, o.draw); return it; }
  button(o) {
    const it = this.item({ key: o.label, z: 16, ...o }), main = o.kind === 'main';
    this.body(it, { color: o.color ?? (main ? SUN : o.kind === 'quiet' ? '#e9dfca' : CREAM), depth: o.depth ?? 12, radius: o.radius ?? 16 });
    this.face(it, (x, w, h) => {
      if (o.draw) o.draw(x, w, h); else text(x, o.label, w / 2, h / 2 + 6.5, { font: fit(x, o.label, (s) => body(s, 700), 20, w - 18, 13), align: 'center' });
      if (it.focus) { x.strokeStyle = BLUE; x.lineWidth = 4; x.beginPath(); x.roundRect(5, 5, w - 10, h - 10, Math.min(12, o.radius ?? 12)); x.stroke(); }
    });
    if (o.icon) { const i = o.icon(); i.position.set(0, 13, 26); it.g.add(i); it.icon = i; }
    const el = document.createElement('button'); el.type = 'button'; el.textContent = o.aria ?? o.label; el.setAttribute('aria-label', o.aria ?? o.label); el.onclick = o.onClick; this.place(it, el); return it;
  }
  field(o) { // multi-line: Enter submits
    const it = this.item({ key: o.label, z: 4, ...o }); this.body(it, { color: '#ffffff', depth: 5, radius: 12 });
    const el = document.createElement('textarea'), LH = 28; Object.assign(el, { value: o.value ?? '', autocomplete: 'off', autocapitalize: 'sentences', spellcheck: false, maxLength: 160, enterKeyHint: o.enter ?? 'done' }); el.setAttribute('autocorrect', 'off'); el.setAttribute('aria-label', o.label); if (o.lang) el.lang = o.lang;
    this.place(it, el);
    this.face(it, (x, w, h) => {
      const on = document.activeElement === el, v = el.value, rows = Math.max(1, Math.floor((h - 12) / LH)), top = rows > 1 ? 12 : (h - LH) / 2; x.strokeStyle = on ? BLUE : '#a9a78f'; x.lineWidth = on ? 3 : 1.5; x.beginPath(); x.roundRect(3, 3, w - 6, h - 6, 11); x.stroke();
      if (!v) text(x, o.placeholder ?? '', 16, top + 21, { font: body(20), color: '#6b7393', w: w - 32, lh: 1.4 });
      x.font = body(22, 700); x.textAlign = 'left'; x.fillStyle = INK;
      // Wrap like the native textarea, remembering where each line starts.
      const lines = []; let from = 0, brk = -1;
      for (let i = 0; i < v.length; i++) { if (v[i] === ' ') brk = i + 1; if (v[i] !== ' ' && x.measureText(v.slice(from, i + 1)).width > w - 32) { const cut = brk > from ? brk : i; lines.push([from, cut]); from = cut; brk = -1; } }
      lines.push([from, v.length]);
      const s = el.selectionStart ?? v.length, e = el.selectionEnd ?? s, last = lines.length - 1, line = lines.findIndex(([, to], i) => e < to || i === last), skip = Math.max(0, line - rows + 1);
      x.save(); x.beginPath(); x.rect(8, 4, w - 16, h - 8); x.clip();
      lines.forEach(([a, b], i) => {
        const y = top + (i - skip) * LH, at = (k) => 16 + x.measureText(v.slice(a, k)).width;
        if (on && s !== e && s < b && e > a) { x.fillStyle = '#c3d2ff'; x.fillRect(at(Math.max(a, s)), y, at(Math.min(b, e)) - at(Math.max(a, s)), LH); }
        x.fillStyle = INK; x.fillText(v.slice(a, b), 16, y + 21);
        if (on && s === e && i === line && (this.t * 1.7) % 2 < 1.3) { x.fillStyle = BLUE; x.fillRect(at(s), y + 1, 2.5, 25); }
      }); x.restore();
    });
    const f = el.onfocus, bl = el.onblur; el.onfocus = () => { f(); it.redraw(); }; el.onblur = () => { bl(); it.redraw(); };
    for (const e of ['input', 'keyup', 'pointerup', 'select']) el.addEventListener(e, () => { if (/\n/.test(el.value)) el.value = el.value.replace(/\s*\n\s*/g, ' '); o.onInput?.(el.value); it.redraw(); });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); o.onEnter?.(el.value); } });
    it.isField = true; return it;
  }
  title(str, cx, y, size, max) {
    const em = [...str].reduce((s, ch) => s + this.font.data.glyphs[ch].ha, 0) / this.font.data.resolution; size = Math.min(size, max / em);
    let x = 0; const letters = [], pink = new THREE.Color('#ff7fab'), blue = new THREE.Color('#355fe0');
    for (const [i, ch] of [...str].entries()) {
      const g = new TextGeometry(ch, { font: this.font, size, depth: size * 0.22, curveSegments: 8, bevelEnabled: true, bevelSize: size * 0.012, bevelThickness: size * 0.025, bevelSegments: 3 });
      const glyph = this.font.data.glyphs[ch], adv = glyph.ha * size / this.font.data.resolution; g.translate(-adv / 2, 0, 0);
      letters.push({ g, x: x + adv / 2, i, c: pink.clone().lerp(blue, i / (str.length - 1)) }); x += adv;
    }
    for (const l of letters) {
      const it = this.item({ x: cx - x / 2 + l.x, y, w: 0, h: 0, z: 0, delay: l.i * 0.06, letter: l.i, key: 't' + l.i });
      it.g.add(new THREE.Mesh(l.g, [new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.4 }), new THREE.MeshStandardMaterial({ color: l.c, roughness: 0.5 })]));
    }
  }
  shake(key) { const i = this.items.find((i) => i.key === key); if (i) i.shake = 0.5; }
  update(dt) {
    this.t += dt;
    this.root.rotation.set(0, 0, 0);
    for (const i of this.items) {
      i.age += dt; const a = Math.max(0, i.age), e = i.age >= 1.6 ? 1 : 1 - Math.exp(-7 * a) * Math.cos(9 * a);
      i.lift = damp(i.lift, i.hover || i.focus ? 1 : 0, 14, dt); i.press = damp(i.press, i.down ? 1 : 0, 26, dt); i.shake = Math.max(0, (i.shake ?? 0) - dt);
      i.g.visible = i.age > 0; i.g.scale.setScalar(Math.max(0.001, e));
      i.g.position.z = i.z0 + i.lift * 12 - i.press * 18;
      const s = this.reduced ? 0 : 1, big = i.w > 250 ? 0.35 : 1;
      i.g.rotation.x = s * (this.py * 0.16 * big + (1 - e) * 0.9 + (i.letter !== undefined ? Math.sin(this.t * 1.1 + i.letter * 0.5) * 0.07 - 0.12 : 0));
      i.g.rotation.y = s * (this.px * 0.22 * big + (i.letter !== undefined ? Math.sin(this.t * 0.8 + i.letter * 0.6) * 0.16 : 0)) + Math.sin(i.shake * 50) * i.shake * 0.3;
      if (i.icon) { i.icon.rotation.y = s * (Math.sin(this.t * 0.9 + i.x) * 0.35 + i.lift * 0.6); }
      if (i.isField && document.activeElement === i.el) { const on = (this.t * 1.7) % 2 < 1.3; if (on !== i.blink) { i.blink = on; i.redraw(); } }
    }
  }
  render() { this.r.setRenderTarget(null); this.r.clearDepth(); this.r.render(this.scene, this.camera); }
}

const M = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
export const icons = {
  seed() {
    const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(1.8, 2.2, 18, 8), M('#4f8a35'), 0, -6));
    for (const s of [-1, 1]) { const l = mesh(new THREE.SphereGeometry(9, 16, 10), M('#76b548'), s * 8.5, 7); l.scale.set(1, 0.5, 0.35); l.rotation.z = s * 0.6; g.add(l); } return g;
  },
  drop() {
    const p = []; for (let i = 0; i <= 16; i++) { const t = i / 16 * Math.PI; p.push(new THREE.Vector2(12 * Math.sin(t) * Math.sin(t / 2) ** 1.4 + 0.01, 15 * Math.cos(t) + 1)); }
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.LatheGeometry(p, 24), M('#3f9be8', { roughness: 0.12, side: THREE.DoubleSide }))); return g;
  },
  ring() { const g = new THREE.Group(), t = mesh(new THREE.TorusGeometry(13, 2.6, 10, 36), M('#4c6fd8')); t.rotation.x = -1.05; g.add(t, mesh(new THREE.SphereGeometry(5, 16, 12), M('#ffb917', { emissive: '#ff9a00', emissiveIntensity: 0.3 }), 0, -6, 11)); return g; },
};
