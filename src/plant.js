import * as THREE from 'three';
import { dna, random } from './dna.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const STEM = 0, LEAF = 1, PETAL = 2, POLLEN = 3, SEED = 4, SPINE = 5;

// A petal or leaf: a cupped sheet growing along +Y from the origin.
function blade(len, width, pointed, cup, nx = 6, ny = 9) {
  const g = new THREE.PlaneGeometry(1, 1, nx, ny);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = p.getY(i) + 0.5;
    const round = Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.9) ** 1.5) ** 0.6;
    const sharp = Math.sin(Math.PI * v ** 0.75);
    const w = (round * (1 - pointed) + sharp * pointed) * width * 0.5 + 0.004;
    p.setXYZ(i, u * w, v * len, cup * len * v * v * 0.6 + Math.abs(u) ** 2 * w * 0.45);
  }
  g.computeVertexNormals();
  return g;
}

class Builder {
  constructor() { this.a = { position: [], normal: [], aPivot: [], aBirth: [], aKind: [], aShade: [] }; this.idx = []; }
  add(g, m, pivot, birth, kind, shade) {
    const base = this.a.aKind.length, p = g.attributes.position, n = g.attributes.normal;
    const nm = new THREE.Matrix3().getNormalMatrix(m), v = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) {
      const raw = v.fromBufferAttribute(p, i).clone();
      v.applyMatrix4(m); this.a.position.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.a.normal.push(v.x, v.y, v.z);
      const c = typeof pivot === 'function' ? pivot(i) : pivot; this.a.aPivot.push(c.x, c.y, c.z);
      this.a.aBirth.push(typeof birth === 'function' ? birth(i) : birth);
      this.a.aKind.push(kind); this.a.aShade.push(shade ? shade(raw) : 0.5);
    }
    for (const i of g.index.array) this.idx.push(base + i);
    g.dispose();
  }
  tube(curve, r0, segs, b0, b1) {
    const sides = 6, g = new THREE.TubeGeometry(curve, segs, r0, sides);
    const ring = (i) => Math.floor(i / (sides + 1));
    const pts = [...Array(segs + 1).keys()].map((i) => curve.getPointAt(i / segs));
    const p = g.attributes.position, v = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) {
      const c = pts[ring(i)], k = 1 - 0.55 * ring(i) / segs;
      v.fromBufferAttribute(p, i).sub(c).multiplyScalar(k).add(c); p.setXYZ(i, v.x, v.y, v.z);
    }
    this.add(g, new THREE.Matrix4(), (i) => pts[ring(i)], (i) => b0 + (b1 - b0) * ring(i) / segs, STEM);
  }
  flower(at, dir, size, f, birth) {
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir.clone().normalize());
    for (let i = 0; i < f.petals; i++) {
      const m = new THREE.Matrix4().makeRotationZ(i / f.petals * Math.PI * 2).multiply(new THREE.Matrix4().makeRotationX(0.1 + f.cup * 0.8));
      const small = size < 0.12;
      this.add(blade(size, size * (6.4 / f.petals) * f.width, f.pointed, 0.05 + f.cup * 0.5, small ? 2 : 4, small ? 4 : 6), m.premultiply(new THREE.Matrix4().compose(at, q, V(1, 1, 1))), at, birth, PETAL, (r) => r.y / size);
    }
    const c = new THREE.SphereGeometry(size * f.eye, size < 0.12 ? 6 : 12, size < 0.12 ? 5 : 8);
    this.add(c, new THREE.Matrix4().compose(at.clone().addScaledVector(dir.clone().normalize(), size * 0.05), q, V(1, 1, 0.6)), at, birth, POLLEN);
  }
  build() {
    const g = new THREE.BufferGeometry();
    for (const [k, v] of Object.entries(this.a)) g.setAttribute(k, new THREE.Float32BufferAttribute(v, ['position', 'normal', 'aPivot'].includes(k) ? 3 : 1));
    g.setIndex(this.idx);
    return g;
  }
}

// A curved shell around the Y axis: tulip and poppy petals, bells.
function shell(radius, len, angle, spread, nx = 5, ny = 7) {
  const g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = p.getY(i) + 0.5, a = angle + u * spread * Math.min(1, 0.35 + 1.5 * v) * (1 - Math.max(0, v - 0.72) ** 1.5 * 3.2);
    const r = radius(v) * (1 + u * u * 0.06);
    p.setXYZ(i, Math.sin(a) * r, v * len, Math.cos(a) * r);
  }
  g.computeVertexNormals(); return g;
}
const at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
const facing = (pos, dir, scale = 1) => new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize()), V(scale, scale, scale));
// Orientation for a leaf growing outwards at angle a, rising by `lift`.
function leafAt(pos, a, lift) {
  const out = V(Math.cos(a), 0, Math.sin(a)), y = out.clone().multiplyScalar(Math.cos(lift)).addScaledVector(UP, Math.sin(lift));
  return new THREE.Matrix4().makeBasis(V(-out.z, 0, out.x), y, out.clone().multiplyScalar(-Math.sin(lift)).addScaledVector(UP, Math.cos(lift))).setPosition(pos);
}
const curve = (...p) => new THREE.CatmullRomCurve3(p);
const tip = (r) => r.y;

const BUILD = {
  stokrotka(b, d, r) {
    const n = 2 + Math.round(d.words / 3);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + d.turn, R = i ? 0.2 + r() * 0.08 : 0, h = i ? 0.42 + r() * 0.3 : 0.82, end = V(Math.cos(a) * R * 1.5, h, Math.sin(a) * R * 1.5);
      b.tube(curve(V(Math.cos(a) * 0.04, -0.05, Math.sin(a) * 0.04), V(end.x * 0.4, h * 0.55, end.z * 0.4), end), 0.016, 8, 0, h * 0.8);
      b.flower(end, V(0.55 + Math.cos(a) * 0.2, 0.9, Math.sin(a) * 0.3), i ? 0.13 : 0.17, { petals: 14, pointed: 0.1, cup: 0.12, width: 1.05, eye: 0.3 }, h * 0.85);
    }
    for (let i = 0; i < 9; i++) b.add(blade(0.26, 0.1, 0.3, -0.35), leafAt(V(0, 0.01, 0), i * 2.4, 0.35), V(0, 0, 0), 0.02 + i * 0.01, LEAF, (q) => tip(q) / 0.26);
  },
  tulipan(b, d, r) {
    const n = d.words > 7 ? 3 : d.words > 5 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const a = d.turn + i * 2.1, h = i ? 0.62 + r() * 0.12 : 0.92, o = i ? 0.17 : 0, end = V(Math.cos(a) * o * 1.3, h, Math.sin(a) * o * 1.3);
      b.tube(curve(V(end.x * 0.3, -0.05, end.z * 0.3), V(end.x * 0.6, h * 0.5, end.z * 0.6), end), 0.026, 8, 0, h * 0.75);
      const k = i ? 0.85 : 1, rad = (inner) => (v) => (0.03 + 0.125 * Math.sin(Math.min(1, 0.12 + v * 0.8) * Math.PI) ** 0.7 + v * 0.02) * inner * k;
      for (let j = 0; j < 6; j++) b.add(shell(rad(j % 2 ? 0.9 : 1), 0.33 * k, j * Math.PI / 3, 0.62), at(end.x, end.y - 0.01, end.z), end, h * 0.78 + (j % 2) * 0.03, PETAL, (q) => 0.12 + q.y * 2.6);
    }
    for (let i = 0; i < 3 + (n > 1 ? 1 : 0); i++) b.add(blade(0.62 + r() * 0.12, 0.17, 0.7, -0.22), leafAt(V(0, 0, 0), d.turn + i * 1.9 + 1, 1.12), V(0, 0, 0), 0.03 + i * 0.03, LEAF, (q) => tip(q) / 0.7);
  },
  slonecznik(b, d, r) {
    const H = 1.45, end = V(0.05, H, 0), stem = curve(V(0, -0.06, 0), V(-0.03, H * 0.5, 0.03), end);
    b.tube(stem, 0.042, 14, 0, 0.8);
    const dir = V(1, 0.42, 0).normalize(), m = facing(end, dir), q0 = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir);
    for (let l = 0; l < 2; l++) for (let i = 0; i < 18; i++) {
      const len = l ? 0.21 : 0.26, w = new THREE.Matrix4().makeRotationZ((i + l * 0.5) / 18 * Math.PI * 2).multiply(at(0, 0.15, l * 0.012)).multiply(new THREE.Matrix4().makeRotationX(0.12 + l * 0.22));
      b.add(blade(len, 0.085, 0.75, 0.15), w.premultiply(new THREE.Matrix4().compose(end, q0, V(1, 1, 1))), end, 0.82 + l * 0.03, PETAL, (q) => 0.2 + q.y / len);
    }
    b.add(new THREE.SphereGeometry(0.185, 20, 10), m.clone().multiply(new THREE.Matrix4().makeScale(1, 0.32, 1)), end, 0.8, SEED);
    const leaves = Math.max(4, Math.min(7, d.words - 1));
    for (let i = 0; i < leaves; i++) { const t = 0.16 + i / leaves * 0.62, p = stem.getPointAt(t), a = i * 2.4 + d.turn, L = 0.42 - t * 0.17; b.add(blade(L, L * 0.72, 0.45, -0.4), leafAt(p, a, 0.35), p, t * 0.8, LEAF, (q) => tip(q) / L); }
  },
  kaktus(b, d, r) {
    const body = (R, H, m, birth) => {
      const g = new THREE.CapsuleGeometry(R, H, 8, 40, 8), p = g.attributes.position, ribs = 10;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.1 * Math.cos(a * ribs); p.setX(i, x * k); p.setZ(i, z * k); }
      g.computeVertexNormals(); const o = V(0, 0, 0).applyMatrix4(m.clone().multiply(at(0, -H / 2 - R, 0)));
      b.add(g, m, o, birth, LEAF, (q) => 0.15 + 0.75 * Math.max(0, Math.hypot(q.x, q.z) / R - 0.88) * 4);
      for (let i = 0; i < ribs; i++) for (let j = 0; j <= Math.round(H / 0.09); j++) {
        const a = i / ribs * Math.PI * 2, y = -H / 2 + j * 0.09, base = V(Math.cos(a) * R * 1.1, y, Math.sin(a) * R * 1.1);
        for (const s of [-0.5, 0.5]) b.add(new THREE.ConeGeometry(0.005, 0.075, 3), m.clone().multiply(facing(base, V(Math.cos(a + s), 0.35, Math.sin(a + s)))), base.clone().applyMatrix4(m), birth + 0.12, SPINE);
      }
    };
    const H = 0.5; body(0.2, H, at(0, H / 2 + 0.16, 0), 0);
    const arms = d.words > 8 ? 2 : d.words > 5 ? 1 : 0;
    for (let i = 0; i < arms; i++) { const s = i ? -1 : 1, z = s * 0.3; b.tube(curve(V(0, 0.34 + i * 0.1, s * 0.14), V(0, 0.33 + i * 0.1, s * 0.26), V(0, 0.42 + i * 0.1, z + s * 0.01)), 0.075, 6, 0.3, 0.42); body(0.085, 0.15, at(0, 0.5 + i * 0.1, z + s * 0.01), 0.42); }
    const f = { petals: 9, pointed: 0.5, cup: 0.6, width: 0.9, eye: 0.24 };
    b.flower(V(0.03, H + 0.35, 0), V(0.5, 1, 0), 0.17, f, 0.7);
    if (arms) b.flower(V(0.01, 0.68, 0.31), V(0.5, 1, 0.3), 0.1, f, 0.74);
    if (arms > 1) b.flower(V(0.01, 0.78, -0.31), V(0.5, 1, -0.3), 0.1, f, 0.76);
  },
  konwalia(b, d, r) {
    const bells = Math.max(5, d.words);
    for (let k = 0; k < 2; k++) {
      const s = k ? -1 : 1, H = k ? 0.72 : 0.95, stem = curve(V(0, -0.05, 0), V(-0.03, H * 0.55, s * 0.05), V(0.06, H * 0.95, s * 0.12), V(0.24, H * 0.98, s * 0.2));
      b.tube(stem, 0.018, 12, 0, 0.8);
      const n = k ? bells - 2 : bells;
      for (let i = 0; i < n; i++) {
        const t = 0.45 + i / n * 0.55, p = stem.getPointAt(t), z = (i % 2 ? 1 : -1) * 0.05, q = V(p.x + 0.075, p.y - 0.035, p.z + z), R = 0.052 - t * 0.012;
        b.tube(curve(p, V(p.x + 0.05, p.y + 0.012, p.z + z * 0.7), q), 0.007, 3, t * 0.8, t * 0.8 + 0.04);
        for (let j = 0; j < 6; j++) b.add(shell((v) => R * (Math.sin(Math.min(1, v * 1.5) * Math.PI / 2) + Math.max(0, v - 0.75) * 1.4), R * 1.9, j * Math.PI / 3, 0.56, 2, 5), facing(q, V(0.25, -1, 0)), q, t * 0.8 + 0.05, PETAL, () => 0.8);
      }
    }
    for (const s of [-1, 1]) b.add(blade(0.78, 0.3, 0.55, -0.3), leafAt(V(0, 0, 0), s * 1.25 + Math.PI, 1.02), V(0, 0, 0), 0.03, LEAF, (q) => tip(q) / 0.78);
  },
  mak(b, d, r) {
    const n = d.words > 7 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const a = d.turn + i * 2.2, h = [1.02, 0.78, 0.6][i], o = i ? 0.2 : 0.02, end = V(Math.cos(a) * o * 1.4, h, Math.sin(a) * o * 1.4), dir = V(0.75, 0.8, Math.sin(a) * 0.3).normalize();
      b.tube(curve(V(0, -0.05, 0), V(end.x * 0.5 - 0.05, h * 0.55, end.z * 0.4), end), 0.014, 9, 0, h * 0.72);
      const R = i ? 0.17 : 0.22, m = facing(end, dir);
      for (let j = 0; j < 5; j++) b.add(shell((v) => R * (0.12 + v ** 0.75 * 1.02 + Math.sin(j * 2 + v * 3) * 0.03), R * (0.5 + (j % 2) * 0.12), j * Math.PI * 0.4, 0.74, 7, 7), m, end, h * 0.74 + j * 0.012, PETAL, (q) => q.y / R * 1.5);
      b.add(new THREE.SphereGeometry(R * 0.22, 10, 8), m.clone().multiply(at(0, R * 0.16, 0)), end, h * 0.76, SEED);
    }
    const bud = V(-0.16, 0.62, 0.14); b.tube(curve(V(0, -0.05, 0), V(-0.12, 0.55, 0.1), V(-0.17, 0.7, 0.14), bud), 0.011, 8, 0, 0.5);
    b.add(new THREE.SphereGeometry(0.045, 8, 8), at(bud.x, bud.y - 0.03, bud.z).multiply(new THREE.Matrix4().makeScale(0.8, 1.4, 0.8)), bud, 0.52, LEAF, () => 0.3);
    for (let i = 0; i < 7; i++) { const a = i * 2.4, L = 0.34; for (let j = 0; j < 5; j++) { const p = V(Math.cos(a) * L * j / 5 * 0.9, 0.03 + j * 0.035, Math.sin(a) * L * j / 5 * 0.9); b.add(blade(0.13, 0.03, 0.9, 0, 1, 3), leafAt(p, a + (j % 2 ? 0.7 : -0.7), 0.4), p, 0.03 + j * 0.03, LEAF, (q) => tip(q) / 0.13); } }
  },
  lawenda(b, d, r) {
    const n = 5 + d.words;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + d.turn, R = 0.05 + Math.sqrt(i / n) * 0.3, h = 0.92 - R * 0.7 + r() * 0.12, end = V(Math.cos(a) * R * 1.35, h, Math.sin(a) * R * 1.35), stem = curve(V(Math.cos(a) * R * 0.25, -0.04, Math.sin(a) * R * 0.25), V(end.x * 0.6, h * 0.5, end.z * 0.6), end);
      b.tube(stem, 0.011, 7, 0, h * 0.75);
      for (let j = 0; j < 9; j++) for (let k = 0; k < 4; k++) {
        const t = 0.66 + j / 9 * 0.36, p = stem.getPointAt(Math.min(1, t)), w = k * 1.571 + j * 0.8, s = 0.031 * (1 - Math.abs(j - 3) * 0.07); if (t > 1) p.y += 0.02;
        b.add(new THREE.SphereGeometry(s, 4, 3), at(p.x + Math.cos(w) * s * 0.85, p.y, p.z + Math.sin(w) * s * 0.85).multiply(new THREE.Matrix4().makeScale(0.8, 1.25, 0.8)), p, h * 0.75 + j * 0.012, PETAL, () => 0.25 + j * 0.09);
      }
    }
    for (let i = 0; i < 22; i++) b.add(blade(0.3, 0.032, 0.8, -0.1, 1, 4), leafAt(V(0, 0.01, 0), i * 2.4, 0.5 + r() * 0.6), V(0, 0, 0), 0.02 + i * 0.006, LEAF, (q) => tip(q) / 0.3);
  },
  niezapominajka(b, d, r) {
    const n = 2 + Math.round(d.words / 2.5);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + d.turn, R = i ? 0.24 : 0.04, h = i ? 0.45 + r() * 0.25 : 0.78, end = V(Math.cos(a) * R * 1.3, h, Math.sin(a) * R * 1.3), stem = curve(V(0, -0.05, 0), V(end.x * 0.35, h * 0.55, end.z * 0.35), end);
      b.tube(stem, 0.016, 8, 0, h * 0.75);
      for (let j = 0; j < 7; j++) {
        const w = j * 1.05, rr = j ? 0.105 : 0, p = V(end.x + Math.cos(w) * rr, end.y + 0.05 - rr * 0.35, end.z + Math.sin(w) * rr);
        b.tube(curve(end.clone().addScaledVector(UP, -0.07), p), 0.007, 2, h * 0.75, h * 0.78);
        b.flower(p, V(Math.cos(w) * rr * 5 + 0.3, 1, Math.sin(w) * rr * 5), 0.066, { petals: 5, pointed: 0, cup: 0.06, width: 0.92, eye: 0.24 }, h * 0.8 + j * 0.01);
      }
      for (const t of [0.25, 0.5]) { const p = stem.getPointAt(t); b.add(blade(0.22, 0.07, 0.5, -0.3), leafAt(p, a + t * 6, 0.6), p, t * h * 0.8, LEAF, (q) => tip(q) / 0.22); }
    }
  },
  paproc(b, d, r) {
    const n = 7 + Math.round(d.words / 2);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + d.turn, L = 0.5 + r() * 0.16, H = 0.62 + r() * 0.25 - (i / n) * 0.2, o = (x, y) => V(Math.cos(a) * L * x, H * y, Math.sin(a) * L * x), rib = curve(o(0.02, -0.05), o(0.25, 0.65), o(0.68, 1), o(1.12, 0.82));
      b.tube(rib, 0.012, 10, 0, 0.7);
      for (let j = 1; j < 13; j++) for (const s of [-1, 1]) {
        const t = 0.14 + j / 13 * 0.84, p = rib.getPointAt(t), len = 0.21 * Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 0.7 + 0.03;
        b.add(blade(len, 0.052, 0.45, -0.25, 2, 3), leafAt(p, a + s * 1.2, -0.12), p, t * 0.75, LEAF, (q) => 0.2 + t * 0.7);
      }
    }
  },
  cytryna(b, d, r) {
    b.tube(curve(V(0, -0.06, 0), V(0.03, 0.35, 0.02), V(-0.01, 0.75, 0)), 0.055, 8, 0, 0.45);
    for (let i = 0; i < 5; i++) { const a = i * 1.257; b.tube(curve(V(0, 0.55 + i * 0.03, 0), V(Math.cos(a) * 0.14, 0.78, Math.sin(a) * 0.14), V(Math.cos(a) * 0.27, 0.98 + (i % 2) * 0.1, Math.sin(a) * 0.27)), 0.024, 5, 0.3, 0.6); }
    const N = 210, c = V(0, 1.02, 0);
    for (let i = 0; i < N; i++) {
      const y = 1 - 2 * (i + 0.5) / N, q = Math.sqrt(1 - y * y), a = i * 2.39996, R = 0.36 + r() * 0.09, n = V(Math.cos(a) * q, y * 0.92, Math.sin(a) * q), p = c.clone().addScaledVector(n, R);
      b.add(blade(0.17, 0.078, 0.6, -0.3, 2, 3), leafAt(p, a + (r() - 0.5) * 1.5, y * 0.9 - 0.15), p, 0.2 + (y + 1) * 0.22, LEAF, (k) => 0.15 + (y + 1) * 0.28 + k.y);
    }
    for (let i = 0; i < d.words; i++) {
      const a = (i % 2 ? -1 : 1) * (i * 0.33 + 0.12), y = [-0.2, 0.12, -0.05, 0.26][i % 4], q = Math.sqrt(1 - y * y), p = V(Math.cos(a) * q * 0.46, 1.02 + y, Math.sin(a) * q * 0.46);
      if (i % 3 === 2) b.flower(p, V(p.x, 0.2, p.z), 0.07, { petals: 5, pointed: 0.5, cup: 0.3, width: 0.85, eye: 0.3 }, 0.82);
      else b.add(new THREE.SphereGeometry(0.066, 12, 10), at(p.x, p.y, p.z).multiply(new THREE.Matrix4().makeScale(1, 1.32, 1)), p, 0.78 + i * 0.012, POLLEN);
    }
  },
};
const HEIGHT = { stokrotka: 0.95, tulipan: 1.25, slonecznik: 1.7, kaktus: 1.05, konwalia: 1, mak: 1.15, lawenda: 1.1, niezapominajka: 0.9, paproc: 0.85, cytryna: 1.5 };
// petal [young, old], heart, pollen/fruit, stem, leaf dark, leaf light, bend when dry, scale
const LOOK = {
  stokrotka: { petal: ['#ffffff', '#ffe3ef'], heart: '#fff6d8', leaf: ['#2c6a24', '#7db63c'], size: 1.55 },
  tulipan: { petal: ['#ff5a4d', '#ff9a2e'], heart: '#ffd23e', leaf: ['#2d7050', '#7fb98a'], size: 1.5 },
  slonecznik: { petal: ['#ffc91f', '#ffb000'], heart: '#ff8a00', leaf: ['#2f6b22', '#79b03a'], size: 1.6 },
  kaktus: { petal: ['#ff4fa0', '#ff7a5c'], heart: '#ffe28a', leaf: ['#1f6b4c', '#5fb587'], stem: '#2b7a58', size: 1.6, flex: 0.45 },
  konwalia: { petal: ['#ffffff', '#f4fff0'], heart: '#ffffff', leaf: ['#1f6a34', '#5fae4f'], size: 1.6 },
  mak: { petal: ['#f0301f', '#ff5a2a'], heart: '#4a0d12', leaf: ['#4a7a3a', '#8db565'], size: 1.6 },
  lawenda: { petal: ['#8a5cf0', '#6f6af5'], heart: '#5b3cc4', leaf: ['#55806a', '#9dbd9a'], size: 1.6 },
  niezapominajka: { petal: ['#3f7dff', '#6aa2ff'], heart: '#fff3d0', leaf: ['#2c6a34', '#74b04c'], size: 1.6 },
  paproc: { petal: ['#ffffff', '#ffffff'], heart: '#ffffff', leaf: ['#1c6b33', '#8fd047'], size: 1.75 },
  cytryna: { petal: ['#ffffff', '#fff0f5'], heart: '#ffffff', pollen: '#ffd91a', stem: '#6d4a2c', leaf: ['#1d6330', '#6fb23c'], size: 1.7, flex: 0.35 },
};

function geometry(kind, d) { const b = new Builder(); BUILD[kind](b, d, random(d.seed + 1)); return b.build(); }

const HEAD = `attribute vec3 aPivot; attribute float aBirth, aKind, aShade;
uniform float uGrow, uWilt, uTime, uH, uPulse, uPhase, uFlex; varying float vKind, vShade;
float gK(){ float k=(uWilt*2.2*uFlex+sin(uTime*1.3+uPhase)*.07*uFlex+sin(uTime*2.9+uPhase*2.)*.025*uFlex)/uH; return abs(k)<1e-3?1e-3:k; }`;
const POS = `
vKind=aKind; vShade=aShade;
float grown=smoothstep(aBirth,aBirth+.18,uGrow*1.18);
float open=aKind>4.5?1.:(aKind>1.5?mix(1.,.55,uWilt):(aKind>.5?mix(1.,mix(.86,.7,uFlex),uWilt):1.));
transformed=aPivot+(position-aPivot)*grown*open*(1.+uPulse*.22*step(1.5,aKind)*step(aKind,4.5));
{ float k=gK(), th=k*max(transformed.y,0.), x=transformed.x, y=transformed.y;
  if(y>0.) transformed=vec3((1.-cos(th))/k+x*cos(th), sin(th)/k-x*sin(th), transformed.z); }`;

function inject(mat, u) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD)
      .replace('#include <begin_vertex>', '#include <begin_vertex>' + POS)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        { float th=gK()*max(position.y,0.); vec3 n=objectNormal; objectNormal=vec3(n.x*cos(th)+n.y*sin(th), n.y*cos(th)-n.x*sin(th), n.z); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform vec3 uPetal, uHeart, uPollen, uStem, uLeafA, uLeafB; uniform float uWilt, uGlow, uPulse; varying float vKind, vShade;`)
      .replace('#include <color_fragment>', `
        vec3 stemC=mix(uStem,vec3(.30,.19,.08),uWilt);
        vec3 leafC=mix(mix(uLeafA,uLeafB,clamp(vShade,0.,1.)),vec3(.42,.27,.10),uWilt);
        vec3 petalC=mix(mix(uHeart,uPetal,smoothstep(.08,.42,vShade)),vec3(.36,.27,.20),uWilt*.88);
        vec3 pollenC=vKind>4.5?vec3(.95,.88,.68):(vKind>3.5?mix(vec3(.13,.055,.03),vec3(.05,.03,.02),uWilt):mix(uPollen,vec3(.25,.15,.07),uWilt));
        diffuseColor.rgb=vKind<.5?stemC:(vKind<1.5?leafC:(vKind<2.5?petalC:pollenC));`)
      .replace('#include <emissivemap_fragment>', `
        if(vKind>1.5&&vKind<3.5) totalEmissiveRadiance+=diffuseColor.rgb*(uGlow*(1.-uWilt)+uPulse*.5);`);
  };
  mat.customProgramCacheKey = () => 'plant';
  return mat;
}

const C = (h) => new THREE.Color(h), PINK = C('#ff86ae');
const damp = THREE.MathUtils.damp;

export class Plant {
  constructor(kind, sentence, shared) {
    const d = dna(sentence), look = LOOK[kind], size = look.size * d.size, H = HEIGHT[kind];
    this.kind = kind; this.height = H * size; this.size = size; this.tint = d.tint;
    this.color = C(look.petal[0]).lerp(C(look.petal[1]), d.tint); this.young = kind === 'niezapominajka' ? PINK : null;
    this.u = {
      uGrow: { value: 0 }, uWilt: { value: 0 }, uH: { value: H }, uPulse: { value: 0 }, uPhase: { value: d.turn * 3 }, uFlex: { value: look.flex ?? 1 },
      uPetal: { value: this.color.clone() }, uHeart: { value: C(look.heart) }, uPollen: { value: C(look.pollen ?? '#ffb70a') }, uStem: { value: C(look.stem ?? '#3f7a2c') },
      uLeafA: { value: C(look.leaf[0]) }, uLeafB: { value: C(look.leaf[1]) }, uTime: shared.uTime, uGlow: shared.uGlow,
    };
    this.target = { grow: 1, wilt: 0, mature: 0 };
    this.mature = 0; this.part = false;
    this.mesh = new THREE.Mesh(geometry(kind, d), inject(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.62 }), this.u));
    this.mesh.customDepthMaterial = inject(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), this.u);
    this.mesh.customDepthMaterial.customProgramCacheKey = () => 'plant-depth';
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, H + 0.2, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = H / 2; hit.userData.plant = this; this.hit = hit;
    this.group = new THREE.Group(); this.group.add(this.mesh, hit); this.group.scale.setScalar(size);
  }
  update(dt) {
    const u = this.u, t = this.target;
    u.uGrow.value = damp(u.uGrow.value, this.part ? 0 : t.grow, this.part ? 6 : 1.8, dt);
    u.uWilt.value = damp(u.uWilt.value, t.wilt, 3, dt);
    u.uPulse.value = damp(u.uPulse.value, 0, 3, dt);
    this.mature = damp(this.mature, t.mature, 2, dt);
    // Older memories are bigger; forget-me-nots also turn from pink to blue, as in nature.
    this.group.scale.setScalar(this.size * (0.88 + this.mature * 0.27));
    if (this.young) this.u.uPetal.value.lerpColors(this.young, this.color, Math.min(1, 0.25 + this.mature * 1.6));
  }
  head(out = new THREE.Vector3()) { return out.copy(this.group.position).add(V(0, this.height, 0)); }
  dispose() {
    this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.customDepthMaterial.dispose();
    this.hit.geometry.dispose(); this.hit.material.dispose(); this.group.removeFromParent();
  }
}
