import * as THREE from 'three';
import { dna, random } from './dna.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const STEM = 0, LEAF = 1, PETAL = 2, POLLEN = 3;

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
  flower(at, dir, size, d, birth) {
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir.clone().normalize());
    const layers = size > 0.2 ? 2 : 1;
    for (let l = 0; l < layers; l++) for (let i = 0; i < d.petals; i++) {
      const len = size * (l ? 0.66 : 1);
      const m = new THREE.Matrix4().makeRotationZ((i + l * 0.5) / d.petals * Math.PI * 2);
      m.multiply(new THREE.Matrix4().makeRotationX(0.12 + d.cup * 0.55 + l * 0.35));
      m.premultiply(new THREE.Matrix4().compose(at, q, V(1, 1, 1)));
      this.add(blade(len, len * (6.4 / d.petals) * 0.88, d.pointed, 0.1 + d.cup * 0.5), m, at, birth + l * 0.03, PETAL, (r) => r.y / len);
    }
    const c = new THREE.SphereGeometry(size * 0.2, 10, 7);
    this.add(c, new THREE.Matrix4().compose(at.clone().addScaledVector(dir, size * 0.07), q, V(1, 1, 0.65)), at, birth, POLLEN);
  }
  build() {
    const g = new THREE.BufferGeometry();
    for (const [k, v] of Object.entries(this.a)) g.setAttribute(k, new THREE.Float32BufferAttribute(v, ['position', 'normal', 'aPivot'].includes(k) ? 3 : 1));
    g.setIndex(this.idx);
    return g;
  }
}

function geometry(d) {
  const b = new Builder(), H = d.height, n = d.nodes.length, rnd = random(d.seed + 1);
  const pts = [V(0, -0.08, 0)];
  for (let i = 1; i <= 5; i++) {
    const t = i / 5, a = d.turn + t * 3;
    pts.push(V(Math.cos(a) * d.lean * t, H * t, Math.sin(a) * d.lean * t));
  }
  const stem = new THREE.CatmullRomCurve3(pts);
  b.tube(stem, 0.034, 14, 0, 0.8);
  d.nodes.forEach((node, i) => {
    const t = (i + 0.9) / (n + 0.9), at = stem.getPointAt(t);
    const a = i * 2.39996 + node.code * 0.09, out = V(Math.cos(a), 0, Math.sin(a));
    if (node.bloom) {
      const reach = 0.2 + (1 - t) * 0.16;
      const end = at.clone().addScaledVector(out, reach).addScaledVector(UP, 0.13 + rnd() * 0.08);
      const mid = at.clone().lerp(end, 0.55).addScaledVector(UP, -0.03);
      b.tube(new THREE.CatmullRomCurve3([at, mid, end]), 0.016, 5, t * 0.8, t * 0.8 + 0.08);
      b.flower(end, out.clone().addScaledVector(UP, 0.75).normalize(), 0.17 + (node.code % 5) * 0.014, d, t * 0.8 + 0.09);
    } else {
      const len = 0.3 + (1 - t) * 0.2 + (node.code % 4) * 0.025;
      const m = new THREE.Matrix4().makeBasis(V(-out.z, 0, out.x), out.clone().multiplyScalar(0.8).addScaledVector(UP, 0.6), out.clone().multiplyScalar(-0.6).addScaledVector(UP, 0.8));
      m.setPosition(at);
      b.add(blade(len, len * 0.42, 0.55 + d.pointed * 0.45, -0.55), m, at, t * 0.8, LEAF, (r) => r.y / len);
    }
  });
  b.flower(stem.getPointAt(1), V(0.85, 0.8, 0).normalize(), 0.33, d, 0.8);
  return b.build();
}

const HEAD = `attribute vec3 aPivot; attribute float aBirth, aKind, aShade;
uniform float uGrow, uWilt, uTime, uH, uPulse, uPhase; varying float vKind, vShade;
float gK(){ float k=(uWilt*2.2+sin(uTime*1.3+uPhase)*.07+sin(uTime*2.9+uPhase*2.)*.025)/uH; return abs(k)<1e-3?1e-3:k; }`;
const POS = `
vKind=aKind; vShade=aShade;
float grown=smoothstep(aBirth,aBirth+.18,uGrow*1.18);
float open=aKind>1.5?mix(1.,.55,uWilt):(aKind>.5?mix(1.,.7,uWilt):1.);
transformed=aPivot+(position-aPivot)*grown*open*(1.+uPulse*.3*step(1.5,aKind));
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
        uniform vec3 uPetal, uHeart; uniform float uWilt, uGlow, uPulse; varying float vKind, vShade;`)
      .replace('#include <color_fragment>', `
        vec3 stemC=mix(vec3(.16,.36,.10),vec3(.30,.19,.08),uWilt);
        vec3 leafC=mix(mix(vec3(.10,.33,.11),vec3(.30,.56,.17),vShade),vec3(.42,.27,.10),uWilt);
        vec3 petalC=mix(mix(uHeart,uPetal,smoothstep(.08,.42,vShade)),vec3(.36,.27,.20),uWilt*.88);
        vec3 pollenC=mix(vec3(1.,.62,.05),vec3(.25,.15,.07),uWilt);
        diffuseColor.rgb=vKind<.5?stemC:(vKind<1.5?leafC:(vKind<2.5?petalC:pollenC));`)
      .replace('#include <emissivemap_fragment>', `
        if(vKind>1.5) totalEmissiveRadiance+=diffuseColor.rgb*(uGlow*(1.-uWilt)+uPulse*.5);`);
  };
  mat.customProgramCacheKey = () => 'plant';
  return mat;
}

const SIZE = 1.6;
const PINK = new THREE.Color('#ff86ae'), LILAC = new THREE.Color('#a884f2'), BLUE = new THREE.Color('#4a7dff');
const damp = THREE.MathUtils.damp;

export class Plant {
  constructor(word, shared) {
    const d = dna(word);
    this.word = word; this.height = d.height * SIZE; this.tint = d.tint;
    this.u = {
      uGrow: { value: 0 }, uWilt: { value: 0 }, uH: { value: d.height }, uPulse: { value: 0 }, uPhase: { value: d.turn * 3 },
      uPetal: { value: new THREE.Color() }, uHeart: { value: new THREE.Color('#fff3d0') }, uTime: shared.uTime, uGlow: shared.uGlow,
    };
    this.target = { grow: 1, wilt: 0, mature: 0 };
    this.mature = 0; this.part = false;
    this.mesh = new THREE.Mesh(geometry(d), inject(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.62 }), this.u));
    this.mesh.customDepthMaterial = inject(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), this.u);
    this.mesh.customDepthMaterial.customProgramCacheKey = () => 'plant-depth';
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.4, d.height + 0.3, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = d.height / 2; hit.userData.plant = this; this.hit = hit;
    this.group = new THREE.Group(); this.group.add(this.mesh, hit); this.group.scale.setScalar(SIZE);
  }
  update(dt) {
    const u = this.u, t = this.target;
    u.uGrow.value = damp(u.uGrow.value, this.part ? 0 : t.grow, this.part ? 6 : 1.8, dt);
    u.uWilt.value = damp(u.uWilt.value, t.wilt, 3, dt);
    u.uPulse.value = damp(u.uPulse.value, 0, 3, dt);
    this.mature = damp(this.mature, t.mature, 2, dt);
    // Like real forget-me-nots: buds open pink and turn blue with age.
    const m = Math.min(1, this.mature * 1.15 + this.tint * 0.22);
    m < 0.5 ? u.uPetal.value.lerpColors(PINK, LILAC, m * 2) : u.uPetal.value.lerpColors(LILAC, BLUE, m * 2 - 1);
  }
  head(out = new THREE.Vector3()) { return out.copy(this.group.position).add(V(0, this.height, 0)); }
  dispose() {
    this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.customDepthMaterial.dispose();
    this.hit.geometry.dispose(); this.hit.material.dispose(); this.group.removeFromParent();
  }
}
