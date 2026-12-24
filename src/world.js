import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Plant } from './plant.js';
import { random } from './dna.js';

const { damp, clamp, smoothstep, lerp } = THREE.MathUtils;
const RING = 13.4, ARC = 5.2;
export const HORIZON = 60;
const NOISE = `float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+17.;a*=.5;}return s;}`;

export const ground = (x, z) => {
  const r = Math.hypot(x, z);
  return 0.55 * Math.cos(Math.min(r / 11, 1) * 1.7) + Math.sin(x * 0.7 + 1) * Math.cos(z * 0.6) * 0.13 - 0.34 * Math.exp(-r * r * 0.55) - 0.12;
};

export class World {
  constructor(canvas, reduced) {
    this.reduced = reduced;
    this.renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.autoClear = false;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#cfe0ff', 30, 95);
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 400);
    this.shared = { uTime: { value: 0 }, uGlow: { value: 0 } };
    this.plants = new Map(); this.leaving = [];
    this.view = { az: 0.5, pol: 1.18, dist: 30, x: 0, y: 0.4, z: 0, ox: 0, oy: 0 };
    this.want = { ...this.view };
    this.days = 0; this.ringAz = 0; this.timeMode = false; this.sunDays = 0;
    this.drops = [];
    this.sky(); this.island(); this.ring(); this.particles();
    this.composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.25, 0.6, 0.92);
    this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());
    this.ratio = Math.min(devicePixelRatio, 2);
    this.resize();
  }

  sky() {
    this.skyU = { uTop: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Color() }, uNight: { value: 0 }, uTime: this.shared.uTime };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 vD; void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 vD; uniform vec3 uTop,uLow,uSun,uSunC; uniform float uNight,uTime; ${NOISE}
      void main(){ vec3 d=normalize(vD); float h=clamp(d.y,0.,1.);
        vec3 c=mix(uLow,uTop,pow(h,.55)); float s=max(dot(d,uSun),0.);
        c+=uSunC*(pow(s,6.)*.22+pow(s,60.)*.35+smoothstep(.9988,.9993,s)*4.);
        vec2 g=vec2(atan(d.z,d.x)*95.,d.y*110.); vec2 id=floor(g); float r=h2(id);
        float st=step(.972,r)*smoothstep(.2,.05,length(fract(g)-.5))*(.6+.4*sin(uTime*1.5+r*400.));
        c+=vec3(.9,.95,1.)*st*uNight*smoothstep(.0,.07,d.y);
        gl_FragColor=vec4(c,1.); }`,
    }));
    dome.renderOrder = -2; this.dome = dome; this.scene.add(dome);
    this.cloudU = { uLow: this.skyU.uLow, uLit: { value: new THREE.Color() }, uTime: this.shared.uTime };
    const sea = new THREE.Mesh(new THREE.CircleGeometry(190, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: this.cloudU,
      vertexShader: 'varying vec3 vP; void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `varying vec3 vP; uniform vec3 uLow,uLit; uniform float uTime; ${NOISE}
      void main(){ vec2 p=vP.xz*.055+vec2(uTime*.012,0.); float n=fbm(p+fbm(p*1.7)*.9); float e=fbm(p+vec2(.12,.1)+fbm(p*1.7)*.9);
        float lit=clamp(.5+(n-e)*5.,0.,1.); vec3 c=mix(mix(uLow,uLit,.25)*.86,uLit,smoothstep(.3,.68,n)*.6+lit*.4);
        gl_FragColor=vec4(mix(c,uLow,smoothstep(35.,170.,length(vP.xz))),1.); }`,
    }));
    sea.position.y = -13; this.scene.add(sea);
    this.hemi = new THREE.HemisphereLight('#dfeaff', '#7c8a4a', 1);
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.normalBias = 0.04; this.sun.shadow.bias = -0.0004;
    Object.assign(this.sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 5, far: 70 });
    this.scene.add(this.hemi, this.sun, this.sun.target);
  }

  island() {
    const rnd = random(7);
    const rings = 34, seg = 96, pos = [], col = [], idx = [], c = new THREE.Color();
    const A = new THREE.Color('#6fa246'), B = new THREE.Color('#a9c25a'), C = new THREE.Color('#8d6a44');
    const edge = (a) => 11 + Math.sin(a * 3 + 1) * 0.4 + Math.sin(a * 7) * 0.22 + Math.sin(a * 13 + 2) * 0.1;
    for (let i = 0; i <= rings; i++) for (let j = 0; j < seg; j++) {
      const a = j / seg * Math.PI * 2, r = (i / rings) * edge(a), x = Math.sin(a) * r, z = Math.cos(a) * r;
      pos.push(x, ground(x, z) - smoothstep(r, 10.2, 11.4) * 0.5, z);
      const n = Math.sin(x * 1.1) * Math.sin(z * 1.3 + 2) * 0.5 + 0.5;
      c.lerpColors(A, B, n * 0.8).lerp(C, Math.max(1 - smoothstep(r, 1, 1.5), smoothstep(r, 10.4, 11.1) * 0.7));
      col.push(c.r, c.g, c.b);
      if (i < rings) { const k = i * seg + j, l = i * seg + (j + 1) % seg; idx.push(k, k + seg, l, l, k + seg, l + seg); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const land = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    land.receiveShadow = true; this.scene.add(land);

    // Rocky underside with visible soil strata.
    const up = [], uc = [], ui = [], lay = 11, strata = ['#7d5637', '#94683f', '#b48a5c', '#8b7a70', '#74707c', '#5f6276'].map((s) => new THREE.Color(s));
    for (let i = 0; i <= lay; i++) for (let j = 0; j < seg; j++) {
      const a = j / seg * Math.PI * 2, t = i / lay, jag = i ? (rnd() - 0.5) * 0.9 : 0;
      const r = Math.max(0.05, edge(a) * (1 - t) ** 0.95 * (1 + Math.sin(a * 5 + i) * 0.05 * t) + jag * (1 - t));
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      up.push(x, i ? -0.5 - t * 9 - (Math.sin(a * 4) * 0.7 * t + jag * 0.4) * (1 - t) : ground(x, z) - 0.36, z);
      c.copy(strata[Math.min(5, Math.floor(t * 6))]).multiplyScalar(0.9 + rnd() * 0.2); uc.push(c.r, c.g, c.b);
      if (i < lay) { const k = i * seg + j, l = i * seg + (j + 1) % seg; ui.push(k, k + seg, l, l, k + seg, l + seg); }
    }
    const ug = new THREE.BufferGeometry();
    ug.setAttribute('position', new THREE.Float32BufferAttribute(up, 3)); ug.setAttribute('color', new THREE.Float32BufferAttribute(uc, 3)); ug.setIndex(ui); ug.computeVertexNormals();
    this.scene.add(new THREE.Mesh(ug, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide })));

    const water = new THREE.Mesh(new THREE.CircleGeometry(1.25, 40).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#4aa3d8', roughness: 0.08, metalness: 0.1, clearcoat: 1 }));
    water.position.y = 0.36; water.receiveShadow = true; this.scene.add(water);

    const stones = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#c9c4bd', roughness: 0.9, flatShading: true }), 58);
    const o = new THREE.Object3D();
    for (let i = 0; i < 58; i++) {
      const pond = i < 22, a = pond ? i / 22 * 6.283 : rnd() * 6.283, r = pond ? 1.32 + rnd() * 0.08 : 9.4 + rnd() * 1.3, s = pond ? 0.13 + rnd() * 0.08 : 0.1 + rnd() * 0.3;
      o.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); o.position.y = ground(o.position.x, o.position.z) + 0.02;
      o.rotation.set(rnd() * 3, rnd() * 3, 0); o.scale.set(s * 1.2, s * 0.75, s); o.updateMatrix(); stones.setMatrixAt(i, o.matrix);
    }
    stones.castShadow = stones.receiveShadow = true; this.scene.add(stones);

    const N = 14000, bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute([-0.022, 0, 0, 0.022, 0, 0, -0.014, 0.12, 0.01, 0.014, 0.12, 0.01, 0, 0.24, 0.05], 3));
    bg.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); bg.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
    const gm = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1 });
    gm.onBeforeCompile = (s) => {
      s.uniforms.uTime = this.shared.uTime;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 w=instanceMatrix[3].xyz; float a=sin(uTime*1.6+w.x*.8+w.z*.5)*.5+sin(uTime*3.1+w.z*2.)*.15; transformed.x+=a*position.y*position.y*1.6; }`);
    };
    gm.onBeforeCompile = ((f) => (s) => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'); })(gm.onBeforeCompile); // both sides lit alike
    const grass = new THREE.InstancedMesh(bg, gm, N);
    for (let i = 0; i < N; i++) {
      const r = Math.sqrt(rnd() * 0.985 + 0.018) * 10.7, a = rnd() * 6.283, x = Math.sin(a) * r, z = Math.cos(a) * r;
      const tuft = Math.sin(x * 1.7 + 1) * Math.sin(z * 1.9) * 0.5 + 0.5;
      o.position.set(x, ground(x, z) - smoothstep(r, 10.2, 11.4) * 0.5 - 0.02, z); o.rotation.set(0, rnd() * 6.283, 0);
      const s = r < 1.5 ? 0 : 0.5 + tuft * 0.9 + rnd() * 0.35; o.scale.set(1, s, 1); o.updateMatrix(); grass.setMatrixAt(i, o.matrix);
      grass.setColorAt(i, c.lerpColors(A, B, clamp(tuft * 0.7 + rnd() * 0.5, 0, 1)));
    }
    grass.receiveShadow = true; this.scene.add(grass);
  }

  ring() {
    this.ringG = new THREE.Group(); this.ringG.position.y = -0.55;
    const stone = new THREE.MeshStandardMaterial({ color: '#f1e6d2', roughness: 0.75 }), blue = new THREE.MeshStandardMaterial({ color: '#3f63cf', roughness: 0.6 });
    const prof = [[-0.75, 0], [-0.7, 0.16], [0.7, 0.16], [0.78, 0.06], [0.7, -0.35], [-0.65, -0.35], [-0.75, 0]].map(([x, y]) => new THREE.Vector2(RING + x, y)).reverse();
    const band = new THREE.Mesh(new THREE.LatheGeometry(prof, 128), new THREE.MeshStandardMaterial({ color: '#f1e6d2', roughness: 0.75, side: THREE.DoubleSide }));
    band.receiveShadow = true; this.ringG.add(band);
    const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 1), blue, HORIZON + 1), o = new THREE.Object3D();
    for (let d = 0; d <= HORIZON; d++) {
      const a = d / HORIZON * ARC, big = d % 7 === 0, len = big ? 0.5 : 0.22;
      o.position.set(Math.sin(a) * (RING - 0.62 + len / 2), 0.18, Math.cos(a) * (RING - 0.62 + len / 2)); o.rotation.y = a; o.scale.set(big ? 1.7 : 1, 1, len); o.updateMatrix(); ticks.setMatrixAt(d, o.matrix);
    }
    this.ringG.add(ticks); this.scene.add(this.ringG);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 16), new THREE.MeshStandardMaterial({ color: '#ffc62e', emissive: '#ff9d00', emissiveIntensity: 0.9, roughness: 0.3 }));
    ball.castShadow = true; this.ball = ball; this.scene.add(ball);
  }
  ringLabels() { // needs fonts
    for (const [d, s] of [[0, 'dziś'], [7, 'tydzień'], [14, '14 dni'], [30, 'miesiąc'], [45, '45 dni'], [60, '60 dni']]) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 128;
      const x = c.getContext('2d'); x.font = '84px "Yeseva One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#23356f'; x.fillText(s, 256, 60);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.8 }));
      const a = d / HORIZON * ARC, p = new THREE.Group(); p.rotation.y = a; m.rotation.x = -Math.PI / 2; m.position.set(0, 0.175, RING + 0.32); p.add(m); this.ringG.add(p);
    }
  }

  particles() {
    const N = 260, g = new THREE.BufferGeometry();
    this.pp = new Float32Array(N * 3).fill(-999); this.pc = new Float32Array(N * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pp, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.pc, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fill();
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.075, map: new THREE.CanvasTexture(c), alphaTest: 0.4, vertexColors: true })); this.points.frustumCulled = false; this.scene.add(this.points);
    this.parts = Array.from({ length: N }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), g: 0 })); this.pi = 0;
  }
  burst(plant, good) {
    const head = plant.head(), c = new THREE.Color();
    for (let i = 0; i < (good ? 90 : 14); i++) {
      const k = this.pi = (this.pi + 1) % this.parts.length, q = this.parts[k], a = Math.random() * 6.283, r = Math.random() * 0.5;
      q.life = 1.7; q.g = good ? 5 : 0.7;
      q.p.set(head.x + Math.cos(a) * r, head.y + (good ? 0.9 + Math.random() * 1.6 : -0.1), head.z + Math.sin(a) * r);
      q.v.set(Math.cos(a) * 0.25, good ? 0 : 0.2, Math.sin(a) * 0.25);
      good ? c.set(i % 5 ? '#8fd4ff' : '#ffe07a') : c.set('#b08d74'); c.toArray(this.pc, k * 3);
    }
    this.points.geometry.attributes.color.needsUpdate = true;
  }

  setPlants(list) { // [{id, kind, sentence}]
    const ids = new Set(list.map((l) => l.id));
    for (const [id, p] of this.plants) if (!ids.has(id)) { p.target.grow = -0.02; this.leaving.push(p); this.plants.delete(id); }
    const gap = Math.min(2.05, 9 / Math.sqrt(list.length + 2.2));
    list.forEach(({ id, kind, sentence }, i) => {
      let p = this.plants.get(id);
      const r = gap * Math.sqrt(i + 2.2), a = i * 2.39996, x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (!p) { p = new Plant(kind, sentence, this.shared); p.id = id; this.plants.set(id, p); this.scene.add(p.group); }
      p.group.position.set(x, ground(x, z), z);
      p.mesh.rotation.y = a - Math.PI / 2 + (p.tint - 0.5) * 0.9; // blooms face outward, toward the visitor
    });
  }

  // A water drop floats over every plant that is waiting today.
  setThirsty(ids) {
    this.dropGeo ??= (() => { const p = []; for (let i = 0; i <= 16; i++) { const t = i / 16 * Math.PI; p.push(new THREE.Vector2(0.17 * Math.sin(t) * Math.sin(t / 2) ** 1.4 + 0.001, 0.23 * Math.cos(t))); } return new THREE.LatheGeometry(p, 20); })();
    this.dropMat ??= new THREE.MeshStandardMaterial({ color: '#2f9df4', emissive: '#1f7fe0', emissiveIntensity: 0.55, roughness: 0.12, side: THREE.DoubleSide });
    for (const d of this.drops) d.removeFromParent();
    this.drops = ids.map((id) => { const m = new THREE.Mesh(this.dropGeo, this.dropMat); m.userData.plant = this.plants.get(id); this.scene.add(m); return m; }).filter((m) => m.userData.plant || (m.removeFromParent(), false));
  }

  resize() {
    const w = innerWidth, h = innerHeight; this.w = w; this.h = h;
    this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(this.ratio); this.composer.setSize(w, h);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  get fit() { return Math.max(1, 1.12 / (this.w / this.h)); }

  overview(az = this.want.az) {
    this.focused = null; this.timeMode = false;
    Object.assign(this.want, { az, pol: 1.27, dist: 31 * this.fit ** 0.8, x: 0, y: -1.2, z: 0, ox: 0, oy: 0 });
    for (const p of this.plants.values()) p.part = false;
  }
  time() { this.overview(); this.timeMode = true; Object.assign(this.want, { pol: 1.05, dist: 36 * this.fit ** 0.72, oy: 0.07 }); }
  focus(plant, side) {
    this.focused = plant; const g = plant.group.position;
    let az = Math.atan2(g.x, g.z); az += Math.round((this.view.az - az) / 6.28318) * 6.28318;
    Object.assign(this.want, { az, pol: 1.22, dist: 4.2 + plant.height * 1.35, x: g.x, y: g.y + plant.height * 0.55, z: g.z, ox: side ? 0.19 : 0, oy: side ? 0 : 0.2 });
    const dx = Math.sin(az), dz = Math.cos(az);
    for (const p of this.plants.values()) {
      const ax = p.group.position.x - g.x, az2 = p.group.position.z - g.z, along = ax * dx + az2 * dz;
      p.part = p !== plant && (Math.hypot(ax, az2) < 1 || (along > 0 && Math.abs(ax * dz - az2 * dx) < 2.1));
    }
  }

  pick(x, y) {
    const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.camera);
    return r.intersectObjects([...this.plants.values()].map((p) => p.hit))[0]?.object.userData.plant;
  }

  light() {
    const d = new Date(), real = d.getHours() + d.getMinutes() / 60;
    // One sky cycle per 12 simulated days: visible time travel without strobing.
    const hour = this.hour ?? (real + (this.reduced ? 0 : this.sunDays * 2)), a = (hour / 24) * Math.PI * 2 - Math.PI / 2, e = Math.sin(a);
    const day = smoothstep(e, -0.12, 0.35), dusk = Math.exp(-(((e - 0.05) / 0.2) ** 2)), night = 1 - smoothstep(e, -0.25, 0.08);
    const C = (s) => new THREE.Color(s), mix = (n, dd, k) => C(n).lerp(C(dd), k);
    this.skyU.uTop.value.copy(mix('#111c4e', '#2f6fe0', day)).lerp(C('#5a62b8'), dusk * 0.5);
    this.skyU.uLow.value.copy(mix('#3a4a8c', '#a9d2fa', day)).lerp(C('#ffb18a'), dusk * 0.75);
    this.skyU.uNight.value = night;
    this.skyU.uSunC.value.copy(mix('#ff9a55', '#fff0c8', day)).multiplyScalar(1 - night);
    this.cloudU.uLit.value.copy(mix('#7f8fce', '#ffffff', day)).lerp(C('#ffd9bd'), dusk * 0.7);
    this.scene.fog.color.copy(this.skyU.uLow.value);
    const s = this.skyU.uSun.value.set(Math.cos(a) * 0.8, e, 0.55).normalize();
    const moon = e < 0.02; // low moon-side key light at night
    this.sun.position.copy(moon ? new THREE.Vector3(-0.45, 0.8, 0.4) : new THREE.Vector3(s.x, Math.max(s.y, 0.22), s.z)).multiplyScalar(32);
    this.sun.color.copy(moon ? C('#9db4ff') : mix('#ffa869', '#fff3dc', day)); this.sun.intensity = moon ? 1.2 + 0.6 * night : 1 + 2.5 * day;
    this.hemi.color.copy(mix('#7f95e8', '#dbe9ff', day)); this.hemi.groundColor.set(day > 0.5 ? '#8a8f55' : '#4a4a6e'); this.hemi.intensity = lerp(1.15, 1.5, day) + dusk * 0.5;
    this.shared.uGlow.value = 0.2 + night * 0.6; this.bloom.strength = 0.12 + night * 0.4;
  }

  update(dt) {
    this.shared.uTime.value += this.reduced ? dt * 0.25 : dt;
    this.sunDays = damp(this.sunDays, this.days, 3, dt); this.light();
    for (const p of this.plants.values()) p.update(dt);
    this.leaving = this.leaving.filter((p) => { p.update(dt); if (p.u.uGrow.value > 0) return true; p.dispose(); return false; });
    const v = this.view, w = this.want;
    for (const k in v) v[k] = this.reduced ? w[k] : damp(v[k], w[k], 2.8, dt);
    this.camera.position.set(v.x + Math.sin(v.az) * Math.sin(v.pol) * v.dist, v.y + Math.cos(v.pol) * v.dist, v.z + Math.cos(v.az) * Math.sin(v.pol) * v.dist);
    this.camera.lookAt(v.x, v.y, v.z);
    this.camera.setViewOffset(this.w, this.h, v.ox * this.w, v.oy * this.h, this.w, this.h);
    const rot = (this.timeMode ? v.az : this.ringAz) - (this.sunDays / HORIZON) * ARC;
    if (this.timeMode) this.ringAz = v.az;
    this.ringG.rotation.y = rot;
    this.ball.position.set(Math.sin(this.ringAz) * (RING - 0.35), -0.05 + (this.timeMode ? 0.08 * Math.sin(this.shared.uTime.value * 3) : 0), Math.cos(this.ringAz) * (RING - 0.35));
    this.drops.forEach((m, i) => { const p = m.userData.plant; p.head(m.position); m.position.y = p.group.position.y + p.height * Math.max(0.35, p.u.uGrow.value) + 0.55 + (this.reduced ? 0 : Math.sin(this.shared.uTime.value * 2 + i) * 0.08); m.rotation.y = this.shared.uTime.value; m.visible = !p.part; });
    this.parts.forEach((q, i) => {
      if (q.life > 0) {
        q.life -= dt; q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt);
        if (q.life <= 0 || q.p.y < ground(q.p.x, q.p.z)) { q.life = 0; q.p.y = -999; }
      }
      q.p.toArray(this.pp, i * 3);
    });
    this.points.geometry.attributes.position.needsUpdate = true;
  }
  render() { this.composer.render(); }
}
