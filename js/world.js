// The road, the three lands it runs through, and the things that stand in the way.
import { sheet } from './skins.js';
import { POSES } from './hero.js';
import { THREE, bend, bendy, BUMP, fine, shine, mat, furry, rocky, woody, leafy, snowy, planky, mesh, ball, cyl, cone, group, starGeo, RoundBox, pill, lerp, clamp, ease } from './kit.js';
import { blob, clay, nub } from './clay.js';
import { Grade } from './grade.js';
import { BOSSES, makeBoss, makeShot } from './bosses.js';
const PI = Math.PI, CH = 40, V = THREE.Vector3;
const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const singHeight = (z, len) => 0.5 + Math.sin(clamp(z / len) * Math.PI) * 1.5; // the hump of the rainbow bridge
const GRUMBLE = {}; // his shapes, sculpted once
export const LANDS = [
  { name: 'Blossom Valley', top: 0x2f9bea, low: 0xffe3bd, g1: 0x86d94f, g2: 0x55bb4c, road: [0xf6cf8d, 0xeebc72], edge: 0xffffff, hill: 0x62b5a0, sun: 0xfff1d0, sunI: 2.9, sky: 0xcfe9ff, gnd: 0x86b04c, hemi: 1.5, log: 0x9a5a34, logEnd: 0xf0c48a, star: 0 },
  { name: 'Glowing Woods', top: 0x5a4aa8, low: 0xf7a8bd, g1: 0x5cc4b4, g2: 0x45a5b0, road: [0xcdb8f0, 0xbaa3e6], edge: 0xa8f2e2, hill: 0x8f6cba, sun: 0xffd0c0, sunI: 2.3, sky: 0xc9bdff, gnd: 0x5a9aa0, hemi: 1.75, log: 0xe07ac8, logEnd: 0x8ff5dc, star: 1 },
  { name: 'Snowy Peaks', top: 0x1f78c8, low: 0xffd9e0, g1: 0xf7fbff, g2: 0xc9e2f8, road: [0x8fd0f2, 0x77c0ea], edge: 0xff8fae, hill: 0x8fb4dd, sun: 0xffe9d2, sunI: 2.5, sky: 0xd8ecff, gnd: 0xa9c8e8, hemi: 1.4, log: 0xffffff, logEnd: 0xbfe4fb, star: 0.12 },
  { name: 'Sunny Beach', top: 0x1a9be6, low: 0xfff2d6, g1: 0xffe6ae, g2: 0xf7d190, road: [0xdca873, 0xcb9360], edge: 0xffffff, hill: 0x4fb0a4, sun: 0xfff3cf, sunI: 2.8, sky: 0xd4f0ff, gnd: 0xe0bf85, hemi: 1.45, log: 0xd0a880, logEnd: 0xf3dcb4, star: 0 },
  { name: 'Wild Jungle', top: 0x2f9fb0, low: 0xf4f7bd, g1: 0x5fbf3f, g2: 0x349545, road: [0xc6c0a4, 0xaea78c], edge: 0x9cbf66, hill: 0x2f7d56, sun: 0xfff2b0, sunI: 2.7, sky: 0xd6ffd4, gnd: 0x3f7a35, hemi: 1.5, log: 0x8d6840, logEnd: 0xd8b47a, star: 0 },
  { name: 'Outer Space', top: 0x07061f, low: 0x54349a, g1: 0xc9c2e6, g2: 0x9f96c8, road: [0x6fe4ff, 0xa79bff], edge: 0xffe27a, hill: 0x6a58b0, sun: 0xfff6e6, sunI: 2.7, sky: 0xbdb4ff, gnd: 0x5a5490, hemi: 1.5, log: 0xcfd8ea, logEnd: 0xff8f5a, star: 1.6, space: 1 }
];
const C = h => new THREE.Color(h);
let WIDE = 1; // the road is wider when two run side by side
const hills = (x, d) => { const e = Math.max(0, Math.abs(x) - 5 * WIDE); return ease(clamp(e / 26)) * (5 + 3 * Math.sin(d * 0.06 + (x > 0 ? 2 : 0)) + 2 * Math.sin(d * 0.021)) + Math.sin(x * 0.7 + d * 0.4) * 0.12 * clamp(e / 3); };
const SHORE = 9.5, SEA = -0.62; // how far from the road the sea starts, and how high it lies
const pits = (x, d) => { let h = 0; const i = Math.floor(x / 17), j = Math.floor(d / 17); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const s = (i + a) * 7.1 + (j + b) * 13.3, cx = (i + a + 0.2 + rnd(s) * 0.6) * 17, r = 3.2 + rnd(s + 1) * 3.4; if (Math.abs(cx) < 6.5 * WIDE + r * 1.4) continue; const k = Math.hypot(x - cx, d - (j + b + 0.2 + rnd(s + 2) * 0.6) * 17) / r; h += k < 1 ? (k * k - 1) * 1.5 + 0.75 : 0.75 * Math.max(0, 1 - (k - 1) / 0.45) ** 2; } return h; };
const shapeOf = (l, x, d) => l === 3 ? (x > 0 ? -4 * ease(clamp((x - 5 * WIDE - 6.2) / 15)) : hills(x, d) * 0.6) : l === 4 ? hills(x, d) * 1.2 : l === 5 ? hills(x, d) * 0.55 + pits(x, d) : hills(x, d);
const KIND = [0, 1, 2, 2, 0, 3]; // which ground each land wears: grass, moss, snow (or sand), moon rock

export class World {
  constructor(canvas) {
    const r = this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.22; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.ratio = Math.min(devicePixelRatio, 1.5); r.setPixelRatio(this.ratio); this.grade = new Grade(r);
    const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog(0xffffff, 34, 112);
    this.cam = new THREE.PerspectiveCamera(52, 1, 0.1, 400); this.camPos = new V(0, 4, 8); this.camAt = new V(0, 1.5, -5);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x88aa66, 1.4); s.add(this.hemi);
    const L = this.sun = new THREE.DirectionalLight(0xffffff, 2.5); L.position.set(-9, 16, 9); L.castShadow = true; L.shadow.mapSize.set(1536, 1536);
    Object.assign(L.shadow.camera, { left: -15, right: 15, top: 20, bottom: -14, near: 1, far: 50 }); L.shadow.normalBias = 0.05; L.shadow.radius = 7; L.shadow.intensity = 0.5; s.add(L, L.target); L.target.position.set(0, 0, -5);
    this.sky(); this.shiny(); this.track = new THREE.Group(); s.add(this.track); this.confetti(); this.time = 0;
    addEventListener('resize', () => this.size()); this.size();
  }
  size() { const w = innerWidth, h = innerHeight; this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  sky() {
    this.skyU = { top: { value: C(0) }, low: { value: C(0) }, sun: { value: C(0) }, star: { value: 0 }, t: { value: 0 }, mist: { value: sheet[2] } };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 p; void main(){p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 p; uniform vec3 top,low,sun; uniform float star,t; uniform sampler2D mist;
        float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}
        void main(){vec3 d=normalize(p); float y=clamp((d.y+.12)/.62,0.,1.); vec3 c=mix(low,top,pow(y,.75));
        float s=dot(d,normalize(vec3(-.28,.16,-1.))); c+=sun*(smoothstep(.989,.9985,s)*.42+pow(max(s,0.),26.)*.26);
        vec2 q=vec2(atan(d.x,-d.z)*26.,d.y*30.); vec2 i=floor(q); vec2 f=fract(q)-.5; float r=h(i);
        c+=star*step(.82,r)*smoothstep(.13*r,.0,length(f+vec2(r-.9,.3-r*.4)))*(.6+.4*sin(t*2.+r*60.))*smoothstep(.0,.3,d.y);
        vec2 m=d.xz/(max(d.y,.0)+.22); float w=texture2D(mist,m*.11+vec2(t*.0012,0.)).a*.65+texture2D(mist,m*.29-vec2(t*.002,.3)).a*.35;
        c=mix(c,mix(low,vec3(1.),.55)+sun*pow(max(s,0.),8.)*.12,smoothstep(.42,.95,w)*smoothstep(.02,.22,d.y)*(.62-star*.3));
        gl_FragColor=vec4(c,1.); #include <colorspace_fragment>
        }`.replace(' #include', '\n#include') });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), m); this.dome.renderOrder = -10; this.scene.add(this.dome);
    this.hills = [0, 1].map(k => {
      const n = 160, pos = [], R = 210 - k * 40, idx = [];
      for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, y = (k ? 2 : 14) + Math.sin(a * 7 + k) * 7 + Math.sin(a * 17 + k * 3) * 4 + Math.abs(Math.sin(a * 11 + 1)) * (k ? 6 : 14); pos.push(Math.sin(a) * R, y - 14, -Math.cos(a) * R, Math.sin(a) * R, -110, -Math.cos(a) * R); if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      const o = new THREE.Mesh(g, this.ridge(k)); o.renderOrder = -9 + k; this.scene.add(o); return o;
    });
    const cm = puffy();
    this.clouds = Array.from({ length: 9 }, (_, i) => { const g = new THREE.Group(); for (let j = 0; j < 4; j++) { const b = new THREE.Mesh(ball, cm); b.position.set((j - 1.5) * 7, rnd(i * 9 + j) * 3, 0); b.scale.set(7 + rnd(j + i) * 3, 3.4 + rnd(j * 3 + i) * 2, 3); g.add(b); } g.position.set((i - 4) * 48 + rnd(i) * 20, 34 + rnd(i * 5) * 40, -190); g.scale.setScalar(0.7 + rnd(i * 7) * 0.6); g.renderOrder = -7; this.scene.add(g); return g; });
    this.cloudMat = cm;
    // planets, for outer space
    const pl = this.planets = new THREE.Group(), pm = (c, o) => new THREE.Mesh(ball, globe(c, o)), a = pm(0xffa65c, 0xffe0a6), b = pm(0x3f8fe8, 0x6fdc7a), c = pm(0xff7fc0, 0xffc4e4); a.scale.setScalar(22); a.position.set(62, 62, -190); b.scale.setScalar(11); b.position.set(-88, 74, -200); c.scale.setScalar(5); c.position.set(-34, 92, -200);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(34, 3.6, 2, 64), new THREE.MeshBasicMaterial({ color: 0xffdf9e, fog: false, side: THREE.DoubleSide })); ring.scale.z = 0.1; ring.position.copy(a.position); ring.rotation.set(1.25, 0.35, 0); pl.add(a, b, c, ring); this.scene.add(pl);
  }
  // far hills: rock and woods, fading into the haze at their feet
  ridge(k) {
    const m = new THREE.MeshBasicMaterial({ fog: false, side: THREE.DoubleSide, depthWrite: false }); this.haze ??= { value: C(0xffffff) };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, { tA: { value: sheet[0] }, tC: { value: sheet[2] }, haze: this.haze }); s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP=position;');
      s.fragmentShader = 'varying vec3 vP; uniform sampler2D tA,tC; uniform vec3 haze;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec2 q=vec2(atan(vP.x,-vP.z)*${(210 - k * 40).toFixed(1)},vP.y); float r=texture2D(tA,q*vec2(.022,.03)).${k ? 'a' : 'b'},w=texture2D(tC,q*.009).a;
        diffuseColor.rgb*=.7+r*.42+w*.25; diffuseColor.rgb=mix(haze,diffuseColor.rgb,smoothstep(-14.,${k ? '12.' : '24.'},vP.y)*.65+.35);`); };
    m.customProgramCacheKey = () => 'ridge' + k; return m;
  }
  shiny() {
    const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 24, 16), p = g.attributes.position, col = [], a = C(0), top = C(0x3f8fd8), mid = C(0xffffff), low = C(0x7a8a70); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; a.copy(mid).lerp(y > 0 ? top : low, Math.min(1, Math.abs(y) * 1.6)).toArray(col, i * 3); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); const l = new THREE.Mesh(new THREE.SphereGeometry(1.6), new THREE.MeshBasicMaterial({ color: C(0xfff2d8).multiplyScalar(6) })); l.position.set(-4, 7, 4); s.add(l);
    const pm = new THREE.PMREMGenerator(this.gl); shine.env = pm.fromScene(s, 0.03).texture; pm.dispose();
  }
  // which land is at distance d, with a soft border: [index, next index, mix]
  landAt(d) { const R = this.route, A = this.starts; let i = R.length - 1; while (i && d < A[i]) i--; const n = Math.min(R.length - 1, i + 1), k = n > i ? ease(clamp((d - A[n] + 16) / 16)) : 0; return [R[i], R[n], k]; }
  high(x, d) { const [l, n, k] = this.landAt(d), a = shapeOf(l, x, d); return k ? lerp(a, shapeOf(n, x, d), k) : a; }

  build(length, two, route = [0, 1, 2], starts) { // starts: how far along the road each land begins
    WIDE = this.W = two ? 1.42 : 1;
    this.track.clear(); this.length = length; this.route = route; this.starts = starts || route.map((_, i) => i * length / route.length); this.chunks = []; this.things = []; this.spin = [];
    const shapes = this.shapes ??= this.decor(), end = length + 90;
    this.groundMat ??= earth();
    for (let c = -1; c * CH < end; c++) {
      const g = new THREE.Group(), d0 = c * CH; g.userData.d = d0; this.chunks.push(g); this.track.add(g);
      // ground
      const geo = new THREE.PlaneGeometry(130, CH, 52, 20).rotateX(-PI / 2), p = geo.attributes.position, col = new Float32Array(p.count * 3), kinds = new Float32Array(p.count * 4), a = C(0), b = C(0);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), d = d0 + CH / 2 - p.getZ(i); p.setZ(i, -d); p.setY(i, this.high(x, d) - 0.06);
        const [l, n, k] = this.landAt(d), w = clamp(0.5 + Math.sin(x * 0.5 + Math.sin(d * 0.23) * 2) * 0.28 + Math.sin(d * 0.31 + x * 0.17) * 0.3);
        a.set(LANDS[l].g1).lerp(b.set(LANDS[l].g2), w); if (k) { const e = C(LANDS[n].g1).lerp(b.set(LANDS[n].g2), w); a.lerp(e, k); }
        a.toArray(col, i * 3); kinds[i * 4 + KIND[l]] += 1 - k; kinds[i * 4 + KIND[n]] += k;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('kind', new THREE.BufferAttribute(kinds, 4)); geo.computeVertexNormals(); const gm = new THREE.Mesh(geo, this.groundMat); gm.receiveShadow = true; gm.frustumCulled = false; g.add(gm);
      // road slabs and edge stones
      const put = (shape, list) => { if (!list.length) return; for (const part of shape) { const im = new THREE.InstancedMesh(part.g, part.m, list.length); im.frustumCulled = false; im.castShadow = !!part.shadow; im.receiveShadow = true; list.forEach((q, i) => { this.o.position.set(q.x, q.y, -q.d); this.o.rotation.set(0, q.r || 0, 0); this.o.scale.setScalar(q.s || 1); this.o.scale.x *= q.w || 1; this.o.updateMatrix(); im.setMatrixAt(i, this.o.matrix); if (q.c !== undefined && part.tint) im.setColorAt(i, a.set(q.c)); }); g.add(im); } };
      this.o ??= new THREE.Object3D();
      const slabs = LANDS.map(() => []), edges = [], sets = {};
      for (let i = 0; i < CH / 2; i++) {
        const d = d0 + i * 2 + 1, land = this.pickLand(d, i), L = LANDS[land]; if (two) edges.push({ x: 0, y: 0.13, d, r: d, s: 0.3, c: 0xffffff }); slabs[land].push({ x: 0, y: 0, d, w: WIDE, c: L.road[(i + c * 20) & 1] });
        for (const s of [-1, 1]) edges.push({ x: s * 3.95 * WIDE, y: 0.12, d: d + rnd(d * s) * 0.4, r: rnd(d + s) * 3, s: 0.85 + rnd(d * 3 + s) * 0.35, c: L.edge });
      }
      slabs.forEach((q, i) => put(shapes['slab' + i], q)); put(shapes.edge, edges);
      // plants
      for (let i = 0; i < 74; i++) {
        const q = d0 * 7.3 + i * 13.7, d = d0 + rnd(q) * CH, land = this.pickLand(d, q), side = rnd(q + 1) < 0.5 ? -1 : 1, big = i < 26, x = side * ((WIDE - 1) * 6 + (big ? 7.6 + rnd(q + 2) ** 1.5 * 34 : 4.9 + rnd(q + 2) ** 1.6 * 16));
        if (d < 14 && d > -30 && Math.abs(x) < 7 * WIDE) continue;
        if (land === 3 && x > 5 * WIDE + 7) continue; // nothing grows in the sea
        const names = [['tree', 'blossom', 'tree', 'bush'], ['shroom', 'shroom2', 'shroom', 'shroom2'], ['pine', 'pine', 'crystal', 'pine'], ['palm', 'palm', 'parasol', 'castle'], ['jungle', 'fan', 'palm', 'jungle'], ['gem', 'rocket', 'gem', 'boulder']][land], small = [['flower', 'flower2', 'grass', 'flower3', 'bush'], ['tiny', 'fern', 'tiny', 'orb', 'fern'], ['snowball', 'crystal2', 'berry', 'snowball', 'crystal2'], ['shell', 'starfish', 'beachball', 'dune', 'shell'], ['leaves', 'bloom', 'leaves', 'bush', 'bloom'], ['gem2', 'boulder2', 'alien', 'gem2', 'boulder2']][land];
        const n = big ? names[Math.floor(rnd(q + 3) * 4)] : small[Math.floor(rnd(q + 3) * 5)];
        (sets[n] ??= []).push({ x, y: this.high(x, d) - 0.1, d, r: rnd(q + 4) * 6, s: (big ? 0.8 : 0.75) + rnd(q + 5) * 0.75 });
      }
      for (const n in sets) put(shapes[n], sets[n]);
    }
    route.forEach((l, i) => { if (l === 3) this.sea(this.starts[i] - 14, (this.starts[i + 1] ?? length) + 4); });
  }
  sea(from, to) {
    const n = to - from, g = new THREE.PlaneGeometry(130, n, 40, Math.ceil(n / 3)).rotateX(-PI / 2).translate(5 * WIDE + 65 + 5, SEA, -(from + to) / 2), m = new THREE.Mesh(g, water(this.skyU.t, 5 * WIDE + SHORE)); m.frustumCulled = false; m.receiveShadow = true; m.userData.d = from; m.userData.len = n; this.track.add(m); this.things.push(m);
  }
  pickLand(d, seed) { const [l, n, k] = this.landAt(d); return rnd(seed * 3.3 + d) < k ? n : l; }
  decor() {
    const P = (g, m, shadow = true, tint) => ({ g, m: typeof m === 'number' ? mat(m) : m, shadow, tint });
    const at = (g, x, y, z, sx = 1, sy = sx, sz = sx) => g.clone().scale(sx, sy, sz).translate(x, y, z);
    const lo = new THREE.IcosahedronGeometry(1, 2), dome = new THREE.SphereGeometry(1, 18, 9, 0, PI * 2, 0, PI / 2), glow = (c, i = 0.8) => mat(c, { emissive: c, emissiveIntensity: i });
    const join = (...gs) => { const pos = [], nor = []; for (let g of gs) { g = g.index ? g.toNonIndexed() : g; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return o; };
    const slab = new THREE.CapsuleGeometry(0.98, 5.4, 3, 12).rotateZ(PI / 2).scale(1, 0.13, 1);
    const petals = r => join(...[0, 1, 2, 3, 4].map(i => at(lo, Math.cos(i * 1.257) * r, 0.62, Math.sin(i * 1.257) * r, 0.13, 0.06, 0.13))), stem = at(cyl, 0, 0.3, 0, 0.035, 0.6, 0.035);
    const crown = join(at(lo, 0, 2.9, 0, 1.35, 1.25, 1.35), at(lo, 0.95, 2.4, 0.3, 0.85), at(lo, -0.85, 2.5, -0.3, 0.9), at(lo, 0.1, 3.75, 0.1, 0.85)), trunk = at(cyl, 0, 0.9, 0, 0.24, 1.9, 0.24);
    const spots = join(...[0, 1, 2, 3, 4, 5].map(i => at(lo, Math.cos(i * 1.05) * 1.13, 2.75 + (i % 2) * 0.42, Math.sin(i * 1.05) * (1.13 - (i % 2) * 0.1), 0.22, 0.14, 0.22)), at(lo, 0, 3.52, 0, 0.3, 0.12, 0.3));
    const shroom = (c, sc) => [P(at(cyl, 0, 1.2, 0, 0.32, 2.5, 0.32), woody(0xffeedd, { amt: 0.22, bump: 0.04, grad: [0, 2.2, 0.3] })), P(at(dome, 0, 2.3, 0, 1.6, 1.25, 1.6), mat(c, { emissive: c, emissiveIntensity: 0.3, tex: 'stone', ts: 0.3, amt: 0.3, bump: 0.05, roughness: 0.5 })), P(at(cyl, 0, 2.28, 0, 1.45, 0.08, 1.45), glow(sc, 0.9), false), P(spots, glow(sc, 0.9), false)];
    const tiers = join(at(cone, 0, 1.6, 0, 1.45, 1.9, 1.45), at(cone, 0, 2.6, 0, 1.15, 1.7, 1.15), at(cone, 0, 3.6, 0, 0.8, 1.5, 0.8)), caps = join(at(cone, 0, 2.18, 0, 0.98, 0.95, 0.98), at(cone, 0, 3.12, 0, 0.8, 0.85, 0.8), at(cone, 0, 4.08, 0, 0.56, 0.8, 0.56));
    const warp = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i), p.getY(i), p.getZ(i))); g.computeVertexNormals(); return g; };
    const frond = warp(new THREE.SphereGeometry(1, 14, 8), (x, y, z) => { const u = (x + 1) * 1.15; return [u * 0.95, y * 0.05 + 0.42 * u - 0.36 * u * u + Math.abs(z) * -0.16, z * 0.42 * (1.15 - u * 0.25)]; }); // one drooping leaf
    const wedges = (odd, rx, ry, y, ball) => join(...[0, 1, 2].map(i => new THREE.SphereGeometry(1, 5, ball ? 12 : 6, (i * 2 + odd) * PI / 3, PI / 3, 0, ball ? PI : PI / 2).scale(rx, ry, rx).translate(0, y, 0))); // slices, for parasols and beach balls
    const gem = new THREE.OctahedronGeometry(1, 0), ice = mat(0x9fe4ff, { emissive: 0x3aa8ff, emissiveIntensity: 0.35, roughness: 0.15, flatShading: true, tex: 'stone', ts: 0.35, amt: 0.3, bump: 0.02 });
    return {
      slab0: [P(slab, mat(0xffffff, { roughness: 0.92, tex: 'cobble', ts: 0.3, amt: 0.36, bump: 0.09 }), false, true)], slab1: [P(slab, planky(0xffffff, { ts: 0.42, amt: 0.5 }), false, true)], slab2: [P(slab, mat(0xffffff, { roughness: 0.32, tex: 'stone', ts: 0.22, amt: 0.26, bump: 0.05 }), false, true)],
      slab3: [P(slab, planky(0xffffff, { ts: 0.34, amt: 0.44 }), false, true)], slab4: [P(slab, rocky(0xffffff, { ts: 0.3, amt: 0.5 }), false, true)], slab5: [P(slab, mat(0xffffff, { roughness: 0.3, tex: 'metal', ts: 0.16, amt: 0.4, bump: 0.05, emissive: 0x2a5cff, emissiveIntensity: 0.22 }), false, true)],
      // beach
      palm: [P(warp(new THREE.CylinderGeometry(0.17, 0.3, 4.8, 12, 10).translate(0, 2.35, 0), (x, y, z) => [x + (y / 4.75) ** 2 * 1.55, y, z]), woody(0xb98a5c, { ts: 0.5 })), P(join(...[0, 1, 2, 3, 4, 5, 6].map(i => frond.clone().rotateY(i * 0.9).translate(1.55, 4.75, 0))), leafy(0x4fc25a, { ts: 0.35, amt: 0.4 })), P(join(...[0, 1, 2].map(i => at(lo, 1.55 + Math.cos(i * 2.1) * 0.3, 4.5, Math.sin(i * 2.1) * 0.3, 0.2))), woody(0x8a5a34))],
      parasol: [P(at(cyl, 0, 1.4, 0, 0.06, 2.8, 0.06), 0xffffff), P(wedges(0, 1.7, 0.75, 2.3), 0xff5a6e), P(wedges(1, 1.7, 0.75, 2.3), 0xffffff), P(at(lo, 0, 3.08, 0, 0.13), 0xffc21a, false), P(new RoundBox(1.1, 0.08, 2.2, 0.05).translate(1.5, 0.12, 0.4), mat(0x3fa9f5, { tex: 'knit', ts: 0.5, amt: 0.3, bump: 0.01 }), false)],
      castle: [P(join(at(cyl, 0, 0.45, 0, 0.95, 1.1, 0.95), at(cyl, -0.95, 0.65, 0.5, 0.42, 1.5, 0.42), at(cyl, 0.95, 0.65, 0.5, 0.42, 1.5, 0.42), at(cyl, 0, 1.3, 0, 0.5, 0.9, 0.5)), rocky(0xf6cd8a, { ts: 0.6, amt: 0.25, bump: 0.03 })), P(join(at(cone, -0.95, 1.75, 0.5, 0.52, 0.75, 0.52), at(cone, 0.95, 1.75, 0.5, 0.52, 0.75, 0.52), at(cone, 0, 2.15, 0, 0.6, 0.85, 0.6)), 0xff7f6a), P(at(dome, 0, 0.1, 0.8, 0.26, 0.5, 0.2), 0x8a5a34, false)],
      shell: [P(join(...[-2, -1, 0, 1, 2].map(i => at(lo, 0, 0.3, 0, 0.08, 0.26, 0.06).translate(0, 0, 0).rotateZ(i * 0.42).translate(0, 0.05, 0))), 0xffb0c4, false)], starfish: [P(starGeo.clone().rotateX(-PI / 2).scale(0.75, 0.6, 0.75).translate(0, 0.16, 0), mat(0xff8a4c, { tex: 'scale', ts: 2, amt: 0.3, bump: 0.01 }), false)],
      beachball: [P(wedges(0, 0.42, 0.42, 0.45, true), 0xff4d5e), P(wedges(1, 0.42, 0.42, 0.45, true), 0xffffff)], dune: [P(join(...[-0.2, 0, 0.2, 0.1, -0.1].map((x, i) => at(cone, x, 0.4, i * 0.08, 0.05, 0.8 + i * 0.1, 0.05).rotateZ((i - 2) * 0.1))), 0xb7c56a, false)],
      // jungle
      jungle: [P(join(at(cyl, 0, 2.6, 0, 0.36, 5.4, 0.36), ...[0, 1, 2, 3].map(i => at(cone, 0, 0.55, 0, 0.3, 1.5, 0.3).rotateZ(0.5).translate(0.35, 0, 0).rotateY(i * 1.57))), woody(0x8f6a48)), P(join(at(lo, 0, 5.4, 0, 2.3, 0.95, 2.3), at(lo, 1.3, 4.6, 0.5, 1.4, 0.65, 1.3), at(lo, -1.4, 4.9, -0.4, 1.4, 0.7, 1.4), at(lo, 0.1, 6.2, 0, 1.4, 0.8, 1.4)), leafy(0x46b04a, { ts: 0.42, grad: [4, 6.5, 0.45] })), P(join(...[0, 1, 2, 3, 4].map(i => at(cyl, Math.cos(i * 1.3) * 1.7, 3.7 + (i % 2) * 0.3, Math.sin(i * 1.3) * 1.6, 0.05, 2.1, 0.05))), 0x7fd05a, false)],
      fan: [P(join(...[0, 1, 2, 3, 4, 5, 6].map(i => frond.clone().scale(1.05, 1.7, 1.5).rotateY(i * 0.9).translate(0, 1.0 + (i % 2) * 0.4, 0))), leafy(0x2fae62, { ts: 0.3, amt: 0.35, grad: [0, 1.6, 0.4] }))],
      leaves: [P(join(...[0, 1, 2, 3, 4].map(i => frond.clone().scale(0.42, 0.7, 0.6).rotateY(i * 1.257).translate(0, 0.35, 0))), leafy(0x58c84e, { ts: 0.8 }), false)], bloom: [P(stem, 0x2f8f45, false), P(petals(0.24).scale(1.5, 1, 1.5), 0xff7a2e, false), P(at(lo, 0, 0.68, 0, 0.16), 0xffe14a, false)],
      // space
      gem: [P(join(at(gem, 0, 1.5, 0, 0.6, 2.0, 0.6), at(gem, 0.75, 0.8, 0.1, 0.4, 1.2, 0.4), at(gem, -0.7, 0.7, 0.2, 0.36, 1, 0.36)), mat(0xff8fe6, { emissive: 0xd23cff, emissiveIntensity: 0.5, roughness: 0.15, flatShading: true }))], gem2: [P(join(at(gem, 0, 0.3, 0, 0.2, 0.55, 0.2), at(gem, 0.24, 0.2, 0, 0.14, 0.36, 0.14)), mat(0x7ff6ff, { emissive: 0x20c8ff, emissiveIntensity: 0.7, roughness: 0.15, flatShading: true }), false)],
      rocket: [P(join(at(lo, 0, 2.3, 0, 0.8, 2.0, 0.8)), mat(0xf6f8ff, { roughness: 0.35, tex: 'metal', ts: 0.35, amt: 0.3, bump: 0.03 })), P(join(at(cone, 0, 4.1, 0, 0.5, 0.95, 0.5), ...[0, 1, 2].map(i => at(lo, 0, 0.75, 0, 0.5, 0.8, 0.1).translate(0.75, 0, 0).rotateY(i * 2.09))), 0xff5a4c), P(join(at(cyl, 0, 0.4, 0, 0.4, 0.4, 0.4), at(lo, 0, 2.8, 0.66, 0.34, 0.34, 0.14), at(lo, 0, 2.8, -0.66, 0.34, 0.34, 0.14)), 0x35466e)],
      boulder: [P(join(at(lo, 0, 0.5, 0, 1.3, 1, 1.1), at(lo, 1, 0.3, 0.4, 0.7, 0.55, 0.6)), rocky(0xb3abd6))], boulder2: [P(at(lo, 0, 0.12, 0, 0.4, 0.3, 0.36), rocky(0xb3abd6, { ts: 0.9 }), false)],
      alien: [P(join(at(lo, 0, 0.42, 0, 0.34, 0.42, 0.32), at(cyl, -0.14, 0.95, 0, 0.022, 0.3, 0.022), at(cyl, 0.14, 0.95, 0, 0.022, 0.3, 0.022), at(lo, -0.14, 1.12, 0, 0.07), at(lo, 0.14, 1.12, 0, 0.07)), glow(0x7dff6a, 0.35)), P(join(...[0, PI].map(a => at(lo, 0, 0.55, 0.26, 0.17, 0.18, 0.1).rotateY(a))), 0xffffff, false), P(join(...[0, PI].map(a => at(lo, 0, 0.55, 0.345, 0.08, 0.1, 0.04).rotateY(a))), 0x2a1a2e, false)],
      edge: [P(at(lo, 0, 0, 0, 0.42, 0.3, 0.42), rocky(0xffffff, { ts: 0.8, amt: 0.3, bump: 0.06 }), true, true)],
      tree: [P(trunk, woody(0xa86c46)), P(crown, leafy(0x5cc955, { grad: [1.4, 3.9, 0.42] }))], blossom: [P(trunk, woody(0x935c48)), P(crown, leafy(0xffabc6, { amt: 0.26, grad: [1.4, 3.9, 0.28] }))], bush: [P(join(at(lo, 0, 0.4, 0, 0.75, 0.6, 0.7), at(lo, 0.6, 0.3, 0.2, 0.5), at(lo, -0.55, 0.32, 0.1, 0.52)), leafy(0x38a95e, { ts: 0.7, grad: [-0.1, 0.8, 0.4] }))],
      flower: [P(stem, 0x3b9b45, false), P(petals(0.17), 0xff5d73, false), P(at(lo, 0, 0.65, 0, 0.11), 0xffd23e, false)], flower2: [P(stem, 0x3b9b45, false), P(petals(0.17), 0xffffff, false), P(at(lo, 0, 0.65, 0, 0.11), 0xffb21e, false)], flower3: [P(stem, 0x3b9b45, false), P(petals(0.17), 0x7a5cff, false), P(at(lo, 0, 0.65, 0, 0.11), 0xffe37a, false)],
      grass: [P(join(...[-0.2, 0, 0.2, 0.1].map((x, i) => at(cone, x, 0.3, i * 0.08, 0.07, 0.6 + i * 0.1, 0.07))), mat(0x5fc452, { grad: [0, 0.6, 0.45], tex: 'grass', amt: 0.2, bump: 0 }), false)],
      shroom: shroom(0xff4f8b, 0xffe0f0), shroom2: shroom(0x3f7bff, 0x9ffbe6),
      tiny: [P(at(cyl, 0, 0.2, 0, 0.07, 0.42, 0.07), 0xffe9d6, false), P(at(dome, 0, 0.36, 0, 0.32, 0.28, 0.32), glow(0x4ff0c8, 0.7), false)], orb: [P(at(lo, 0, 0.9, 0, 0.13), glow(0xfff29a, 1.6), false), P(at(cyl, 0, 0.42, 0, 0.025, 0.85, 0.025), 0x3fae9a, false)],
      fern: [P(join(...[0, 1, 2, 3, 4].map(i => at(cone, 0, 0.45, 0, 0.09, 0.95, 0.05).rotateX(0.7).rotateY(i * 1.257))), 0x35c49a, false)],
      pine: [P(at(cyl, 0, 0.4, 0, 0.24, 0.9, 0.24), woody(0x93614a)), P(tiers, leafy(0x37a094, { ts: 0.6, amt: 0.6, grad: [0.6, 4, 0.4] })), P(caps, snowy(0xffffff), false)], crystal: [P(join(at(gem, 0, 1.3, 0, 0.6, 1.7, 0.6), at(gem, 0.75, 0.7, 0.1, 0.4, 1, 0.4), at(gem, -0.65, 0.6, 0.2, 0.36, 0.9, 0.36)), ice)], crystal2: [P(join(at(gem, 0, 0.3, 0, 0.18, 0.5, 0.18), at(gem, 0.22, 0.2, 0, 0.13, 0.32, 0.13)), ice, false)],
      snowball: [P(at(lo, 0, 0.12, 0, 0.6, 0.35, 0.5), snowy(0xffffff), false)], berry: [P(at(lo, 0, 0.3, 0, 0.42, 0.36, 0.42), leafy(0x37a094, { ts: 0.9 }), false), P(join(...[0, 1, 2, 3, 4].map(i => at(lo, Math.cos(i * 1.257) * 0.32, 0.45, Math.sin(i * 1.257) * 0.32, 0.1))), 0xff3f5e, false)]
    };
  }

  // ---- things on the road. Each returns a group with an optional tick(dt, t).
  add(d, g) { g.position.z = -d; g.userData.d = d; this.track.add(g); this.things.push(g); return g; }
  remove(g) { this.track.remove(g); this.things = this.things.filter(x => x !== g); }
  land(d) { return this.landAt(d)[0]; }
  star(d, x, y = 1.1) { const m = mesh(starGeo, this.gold ??= mat(0xffc21a, { emissive: 0xff9a00, emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.15 }), x, y, 0, 1.15); m.receiveShadow = false; const g = this.add(d, group(m)); g.userData.star = { x, y, m }; return g; }
  log(d) {
    const n = this.land(d), L = LANDS[n], g = new THREE.Group();
    if (n === 2) [-2.6, -0.9, 0.9, 2.6].forEach((x, i) => g.add(mesh(ball, snowy(0xffffff), x, 0.45, (i % 2) * 0.15, 0.95, 0.62 + (i % 2) * 0.08, 0.7)));
    else { const b = mesh(cyl, n === 5 ? mat(L.log, { roughness: 0.3, tex: 'metal', ts: 0.3, amt: 0.4, bump: 0.05 }) : woody(L.log, { ts: 0.5 }), 0, 0.48, 0, 0.52, 7, 0.52); b.rotation.z = PI / 2; g.add(b); for (const s of [-1, 1]) for (const [r, c] of [[0.44, L.logEnd], [0.3, L.log], [0.18, L.logEnd]]) { const e = mesh(cyl, c, s * (3.5 + (0.5 - r) * 0.06), 0.48, 0, r, 0.06, r); e.rotation.z = PI / 2; g.add(e); }
      for (const x of [-2.1, 0.6, 2.4]) g.add(mesh(ball, n === 5 ? mat(0xff8f5a, { emissive: 0xff5a20, emissiveIntensity: 0.4 }) : leafy([0x6fcb4a, 0x4ff0c8, 0, 0xffa9bd, 0x6fd04a][n], { ts: 1.1, bump: 0.05 }), x, 0.92, 0, 0.55, 0.14, 0.42)); }
    g.scale.x = this.W; return this.add(d, g);
  }
  branch(d) {
    const n = this.land(d), wood = n === 5 ? mat(0xcfd8ea, { roughness: 0.3, tex: 'metal', ts: 0.3, amt: 0.4, bump: 0.05 }) : woody([0xb06c42, 0x8050b8, 0xff7f9d, 0xe0ba78, 0x8f6a48][n]), leaf = n === 2 ? snowy(0xffffff) : leafy([0x52bd4e, 0x35dcb8, 0, 0x58c860, 0x3aa84a, 0x8d7bff][n], { ts: 0.8, bump: 0.08 }), bud = n === 5 ? mat(0xffe27a, { emissive: 0xffc030, emissiveIntensity: 0.9 }) : [0xff8fb0, 0xffe27a, 0xff3f5e, 0x9a6238, 0xff7a2e][n], g = new THREE.Group(), vines = [];
    for (const s of [-1, 1]) g.add(mesh(cyl, wood, s * 4.3, 1.4, 0, 0.32, 3.2, 0.32), mesh(ball, leaf, s * 4.3, 3.2, 0, 1.05, 0.85, 0.9)); const beam = mesh(cyl, wood, 0, 2.95, 0, 0.27, 8.6, 0.27); beam.rotation.z = PI / 2; g.add(beam);
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.86, v = new THREE.Group(); v.position.set(x, 2.95, 0); const len = 0.75 + (i % 3) * 0.13; v.add(mesh(ball, leaf, 0, -0.05, 0, 0.6, 0.42, 0.5), mesh(cyl, leaf, 0, -len / 2, 0, 0.09, len, 0.09), mesh(ball, bud, 0, -len, 0, 0.24)); g.add(v); vines.push(v); }
    g.scale.x = this.W; g.userData.tick = (dt, t) => vines.forEach((v, i) => { v.rotation.x = Math.sin(t * 1.8 + i) * 0.09; }); return this.add(d, g);
  }
  rock(d, free, x0 = 0, size = 1) {
    const n = this.land(d), c = rocky([0xaab3c5, 0xab9bf8, 0xb4def9, 0xf0cb94, 0xa3b39a, 0xaaa2d4][n]), g = new THREE.Group(), b = group(mesh(ball, c, 0, 1.25, 0, 1.75, 1.5, 1.25), mesh(ball, c, -1.05, 0.7, 0.35, 0.95, 0.8, 0.85), mesh(ball, c, 1.1, 0.6, 0.3, 0.85, 0.7, 0.8), mesh(ball, n === 2 || n === 3 ? snowy(n === 2 ? 0xffffff : 0xfff0cc) : n === 5 ? mat(0x7dff6a, { emissive: 0x3fd040, emissiveIntensity: 0.4 }) : leafy([0x6fcb4a, 0x4ff0c8, 0, 0, 0x5cc24a][n], { ts: 0.9, bump: 0.07 }), 0, 2.35, -0.05, 1.15, 0.5, 0.95));
    b.position.x = -free * 1.45; for (const s of [-1, 1]) { b.add(mesh(ball, 0xffffff, s * 0.5, 1.6, 1.0, 0.27, 0.3, 0.2), mesh(ball, 0x2a1a2e, s * 0.5 + free * 0.09, 1.58, 1.17, 0.13, 0.16, 0.08), mesh(ball, 0xff9aa2, s * 0.95, 1.2, 1.02, 0.18, 0.12, 0.1)); } const m = mesh(new THREE.TorusGeometry(0.24, 0.06, 8, 16, PI), 0x2a1a2e, 0, 1.28, 1.24); m.rotation.z = PI; b.add(m); g.add(b);
    const ar = this.arrows ??= new THREE.ShapeGeometry(new THREE.Shape([[-0.7, 0], [0, 0.9], [0.7, 0], [0.7, -0.55], [0, 0.35], [-0.7, -0.55]].map(p => new THREE.Vector2(...p)))).rotateX(-PI / 2), am = [];
    for (let i = 0; i < 3; i++) { const a = mesh(ar, bendy(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true })), free * 2.1, 0.2, 4.2 - i * 1.7); a.castShadow = a.receiveShadow = false; g.add(a); am.push(a); }
    g.userData.tick = (dt, t) => { am.forEach((a, i) => a.material.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(t * 5 - i))); b.rotation.z = Math.sin(t * 2) * 0.03; }; g.position.x = x0; g.scale.setScalar(size); return this.add(d, g);
  }
  gate(d, two) { // with two players each opens a door of their own
    const W = this.W;
    const n = this.land(d), c = [0xff6f61, 0x7a5cff, 0x2f86e8, 0xff8a4c, 0x2fa060, 0x7a5cff][n], g = new THREE.Group(), doors = [];
    for (const s of [-1, 1]) { g.add(mesh(cyl, mat(0xfff3dc, { tex: 'cobble', ts: 0.32, amt: 0.26, bump: 0.05 }), s * 4.05 * W, 2.1, 0, 0.62, 4.4, 0.62), mesh(cyl, c, s * 4.05 * W, 0.25, 0, 0.8, 0.5, 0.8), mesh(cone, mat(c, { tex: 'scale', ts: 0.3, amt: 0.35, bump: 0.06 }), s * 4.05 * W, 5.2, 0, 1.0, 1.7, 1.0), mesh(ball, 0xffc928, s * 4.05 * W, 6.1, 0, 0.2)); const h = new THREE.Group(); h.position.set(s * 3.5 * W, 0, 0); h.scale.x = W; for (let i = 0; i < 4; i++) h.add(mesh(new THREE.BoxGeometry(0.8, 3.5 + Math.sin((i + 0.6) / 4 * 1.4) * 0.9, 0.24), woody(i % 2 ? c : 0xffc928, { amt: 0.3, bump: 0.05 }), -s * (0.43 + i * 0.87), 1.85 + Math.sin((i + 0.6) / 4 * 1.4) * 0.45, 0)); h.add(mesh(new THREE.BoxGeometry(3.3, 0.24, 0.34), 0xfff3dc, -s * 1.72, 1.1, 0)); g.add(h); doors.push([h, s]); }
    const locks = (two ? [-1, 1] : [0]).map(s => { const l = mesh(starGeo, this.gold ?? 0xffc21a, s * 2.85, 2.6, 0.3, two ? 1.9 : 2.3); g.add(l); return l; }), k0 = [0, 0], u = g.userData; u.open = [false, false];
    u.tick = (dt, t) => { doors.forEach(([h, s], i) => { if (u.open[two ? i : 0]) k0[i] = Math.min(1, k0[i] + dt * 1.5); h.rotation.y = s * ease(k0[i]) * 1.75; }); locks.forEach((l, i) => { const k = ease(k0[i]); l.scale.setScalar((two ? 1.9 : 2.3) * (1 - k) + 0.001); l.rotation.z = Math.sin(t * 2) * 0.15 + k * 5; }); }; return this.add(d, g);
  }
  // a wall that slides up the road, with a hole in the shape of a pose
  wall(d, sides, pose, two) {
    const g = new THREE.Group(), u = g.userData, n = this.land(d), art = hole(pose, [0xff8a5c, 0x8f6bff, 0x4fa8f0, 0xffb14a, 0x3fae6a, 0x6a7cff][n]), W = two ? 5.3 : 6.2, H = W * 0.8, plane = new THREE.PlaneGeometry(W, H, 6, 1);
    const cut = (map, o) => bendy(new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.8, side: THREE.DoubleSide, ...o })), face = cut(art.face), side = cut(art.face, { color: 0x9a86a8 });
    u.z = sides.map(() => -26); u.lit = sides.map(() => 0); u.fall = sides.map(() => 0); u.len = 30;
    const walls = sides.map(cx => { const w = new THREE.Group(), q = new THREE.Group(), rim = new THREE.Mesh(plane, bendy(new THREE.MeshBasicMaterial({ map: art.rim, transparent: true, depthWrite: false, fog: false }))); q.position.x = cx; q.add(w); w.position.y = 0; for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(plane, i ? side : face); m.position.set(0, H / 2, -i * 0.11); m.castShadow = !i; m.receiveShadow = !i; w.add(m); } rim.position.set(0, H / 2, 0.04); w.add(rim); g.add(q); return { q, w, rim }; });
    u.tick = (dt, t) => walls.forEach((v, i) => { v.q.position.z = u.z[i]; v.w.rotation.x = -u.fall[i] * 1.52; const k = u.lit[i]; v.rim.material.color.setRGB(2.2 - k * 2, 1.7, 0.3 + k * 0.2); v.rim.material.opacity = 0.9 + Math.sin(t * 6) * 0.1; v.q.visible = u.z[i] < 13; }); return this.add(d, g);
  }
  // a dance floor under a mirror ball. u.on: 1 while the music plays, 0 when everyone must freeze
  disco(d) {
    const g = new THREE.Group(), u = g.userData, cs = [0xff4d8d, 0xffc21a, 0x3fd0ff, 0x7dff6a, 0xa56bff].map(C), n = 8, m = 5, im = new THREE.InstancedMesh(new RoundBox(1, 0.24, 1, 0.05), mat(0xffffff, { roughness: 0.25, emissive: 0xffffff, emissiveIntensity: 0.12 }), n * m), o = new THREE.Object3D(), a = C(0); im.frustumCulled = false; im.receiveShadow = true;
    for (let i = 0; i < n * m; i++) { o.position.set((i % n - (n - 1) / 2) * 1.0 * this.W, 0.14, Math.floor(i / n) * 1.0); o.scale.set(0.95 * this.W, 1, 0.95); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, cs[i % 5]); } g.add(im);
    const orb = mesh(new THREE.IcosahedronGeometry(0.85, 2), mat(0xe8ecff, { roughness: 0.08, metalness: 0.7, flatShading: true }), 0, 5.4, 0.5), post = mat(0x3a2f6b, { roughness: 0.3, tex: 'metal', ts: 0.3, amt: 0.3, bump: 0.03 }); g.add(orb, mesh(cyl, post, 0, 6.35, 0.5, 0.04, 1.2, 0.04)); const top = mesh(cyl, post, 0, 6.95, 0.5, 0.13, 9.4 * this.W, 0.13); top.rotation.z = PI / 2; g.add(top, mesh(cyl, post, -4.7 * this.W, 3.5, 0.5, 0.16, 7, 0.16), mesh(cyl, post, 4.7 * this.W, 3.5, 0.5, 0.16, 7, 0.16));
    const beams = [0, 1, 2, 3, 4, 5].map(i => { const b = mesh(new THREE.ConeGeometry(0.9, 6, 14, 1, true).translate(0, -3, 0), bendy(new THREE.MeshBasicMaterial({ color: cs[i % 5], transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })), 0, 5.4, 0.5); b.castShadow = b.receiveShadow = false; g.add(b); return b; });
    const ice = C(0x9fe4ff); u.on = 0; u.tick = (dt, t) => { orb.rotation.y += dt * 1.6 * u.on; beams.forEach((b, i) => { b.visible = u.on > 0.1; if (u.on) b.rotation.set(Math.sin(t * 1.3 + i) * 0.7, 0, Math.sin(t * 0.9 + i * 1.05) * 0.9); }); const beat = Math.floor(t * 3); if (u.beat !== beat || u.was !== u.on) { u.beat = beat; u.was = u.on; for (let i = 0; i < n * m; i++) im.setColorAt(i, u.on ? cs[Math.floor(rnd(i + beat * 7.7) * 5)] : a.copy(ice).offsetHSL(0, 0, (rnd(i) - 0.5) * 0.12)); im.instanceColor.needsUpdate = true; } };
    return this.add(d, g);
  }
  // soap bubbles for each player to pop. u.sets[k] holds { x, y, r, life } in metres from the player's spot
  bubbles(d, sides) {
    const g = new THREE.Group(), u = g.userData, tint = [0x4fd0ff, 0xff86d0, 0xffd84a, 0x8cf07a], film = tint.map(c => mat(c, { transparent: true, opacity: 0.74, emissive: c, emissiveIntensity: 0.3, roughness: 0.05, depthWrite: false })), glint = mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }), spark = mat(0xfff2a0, { emissive: 0xffd040, emissiveIntensity: 1.3 });
    u.sets = sides.map((cx, k) => [0, 1, 2].map(i => { const b = new THREE.Group(), s = mesh(ball, film[(i + k) % 4], 0, 0, 0, 1); s.castShadow = s.receiveShadow = false; const q = mesh(ball, glint, -0.42, 0.45, 0.72, 0.16, 0.11, 0.06); q.castShadow = false; b.add(s, q); b.visible = false; g.add(b); return { m: b, x: 0, y: 0, k: 0, on: false, cx }; }));
    u.hands = sides.map(() => [0, 1].map(() => { const h = mesh(starGeo, spark, 0, 0, 0, 0.6); h.castShadow = h.receiveShadow = false; h.visible = false; g.add(h); return h; }));
    u.tick = (dt, t) => u.sets.forEach(set => set.forEach((b, i) => { b.k += ((b.on ? 1 : 0) - b.k) * (1 - Math.exp(-dt * (b.on ? 5 : 30))); b.m.visible = b.k > 0.03; b.m.position.set(b.cx + b.x + Math.sin(t * 1.3 + i * 2) * 0.08, b.y + Math.sin(t * 1.9 + i) * 0.1, 3); b.m.scale.setScalar(Math.max(0.001, b.k * 0.58 * (1 + Math.sin(t * 5 + i) * 0.04))); })); return this.add(d, g);
  }
  // a stream across the road, with a thin beam or a wooden bridge for each player
  stream(d, len, sides, beam) {
    const g = new THREE.Group(), u = g.userData, W = this.W, n = this.land(d), stone = rocky([0xd9dde8, 0xab9bf8, 0xe4f2ff, 0xf0cb94, 0xa3b39a, 0xaaa2d4][n]), wood = planky([0xd99a5c, 0xc58cf0, 0xb98a68, 0xe8b87a, 0xb07c4a, 0xb9c6e6][n], { ts: 0.5 }), rope = woody(0xf3dcb0, { ts: 2 }); u.len = len;
    const w = new THREE.Mesh(new THREE.PlaneGeometry(8.6 * W, len, 8, Math.ceil(len / 1.5)).rotateX(-PI / 2).translate(0, 0.19, -len / 2), stream(this.skyU.t, [0x2fb4e6, 0x4a5cf0, 0x5cc8f0, 0x25c0d8, 0x2fae9a, 0x8a4cff][n])); w.receiveShadow = true; w.frustumCulled = false; g.add(w);
    for (const z of [0.2, -len - 0.2]) for (let i = 0; i < 9; i++) g.add(mesh(ball, stone, (i - 4) * 1.05 * W, 0.16, z + rnd(i + z) * 0.3, 0.62 * W, 0.26 + rnd(i * 3 + z) * 0.12, 0.45));
    for (const cx of sides) {
      const wide = beam ? 0.75 : W > 1 ? 2.2 : 2.8, parts = Math.round(len / 2); for (let i = 0; i < parts; i++) g.add(mesh(new RoundBox(wide, 0.2, len / parts - 0.08, 0.06), wood, cx, 0.42, -(i + 0.5) * len / parts));
      if (!beam) for (const s of [-1, 1]) for (let i = 0; i <= 4; i++) { const z = -i * len / 4; g.add(mesh(cyl, wood, cx + s * wide / 2, 0.9, z, 0.09, 1.1, 0.09)); if (i < 4) { const r = mesh(cyl, rope, cx + s * wide / 2, 1.3, z - len / 8, 0.045, len / 4, 0.045); r.rotation.x = PI / 2; g.add(r); } }
    }
    const fish = [0, 1, 2].map(i => { const f = group(mesh(ball, [0xff8a3c, 0xffd23e, 0xff6fb5][i], 0, 0, 0, 0.2, 0.17, 0.36), mesh(cone, [0xff8a3c, 0xffd23e, 0xff6fb5][i], 0, 0, 0.42, 0.18, 0.3, 0.06), mesh(ball, 0x2a1a2e, 0.15, 0.06, -0.2, 0.045), mesh(ball, 0x2a1a2e, -0.15, 0.06, -0.2, 0.045)); f.children[1].rotation.x = -PI / 2; g.add(f); return f; }); // jumping fish
    u.tick = (dt, t) => fish.forEach((f, i) => { const c = (t * 0.45 + i * 0.37) % 1, k = c / 0.45, x = (sides.length > 1 ? [0, -4.9, 4.9] : [-2.6, 2.6, -3.2])[i]; f.visible = k < 1; f.position.set(x, 0.1 + Math.sin(k * PI) * 1.5, -len * (0.25 + i * 0.25) - k * 1.8 + 0.9); f.rotation.x = Math.cos(k * PI) * 1.1; }); return this.add(d, g);
  }
  // ---- things that listen. u.v goes from 0 to 1 as the players do it, and u.done makes them finish
  cake(d) { // candles to blow out
    const g = new THREE.Group(), b = new THREE.Group(), u = g.userData; g.add(b); u.v = 0; u.gone = 0; u.puff = 0; g.scale.setScalar(this.W > 1 ? 1.25 : 1);
    const pink = mat(0xffb3cf, { tex: 'mist', ts: 0.5, amt: 0.15, bump: 0.05 }), cream = mat(0xfff4df, { tex: 'mist', ts: 0.5, amt: 0.12, bump: 0.05 }), sponge = mat(0xf0c48a, { tex: 'grain', ts: 0.8, amt: 0.2, bump: 0.03 });
    b.add(mesh(cyl, 0xffffff, 0, 0.16, 0, 2.9, 0.14, 2.9), mesh(cyl, sponge, 0, 0.75, 0, 2.3, 1.1, 2.3), mesh(cyl, pink, 0, 1.42, 0, 2.38, 0.34, 2.38), mesh(cyl, sponge, 0, 2.0, 0, 1.5, 0.9, 1.5), mesh(cyl, cream, 0, 2.52, 0, 1.58, 0.3, 1.58));
    for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; b.add(mesh(ball, pink, Math.sin(a) * 2.3, 1.22, Math.cos(a) * 2.3, 0.3, 0.3 + rnd(i) * 0.3, 0.2)); if (i % 2) b.add(mesh(ball, [0xff5a6a, 0xffc21a, 0x4bb8f0][i % 3], Math.sin(a) * 1.95, 1.72, Math.cos(a) * 1.95, 0.17)); }
    for (const s of [-1, 1]) b.add(mesh(ball, 0x2a1a2e, s * 0.45, 0.85, 2.28, 0.13, 0.17, 0.07), mesh(ball, 0xff8fa8, s * 0.85, 0.65, 2.18, 0.17, 0.1, 0.06)); const smile = mesh(new THREE.TorusGeometry(0.24, 0.05, 8, 16, PI), 0x2a1a2e, 0, 0.68, 2.31); smile.rotation.z = PI; b.add(smile);
    const lit = bendy(new THREE.MeshBasicMaterial({ color: 0xffd45a })), core = bendy(new THREE.MeshBasicMaterial({ color: 0xfffbe0 })), smoke = mat(0xffffff, { transparent: true, opacity: 0.5, depthWrite: false });
    u.flames = [-1.05, -0.52, 0, 0.52, 1.05].map((x, i) => { const z = Math.sqrt(1.25 - x * x) * 0.9; b.add(mesh(cyl, [0x5ac8fa, 0xffd84a, 0xff7fb5, 0x8ee07a, 0xa88bff][i], x, 3.05, z, 0.09, 0.8, 0.09)); const f = new THREE.Group(); f.position.set(x, 3.5, z); const s = mesh(ball, smoke, 0, 0.3, 0, 0.2); f.add(mesh(ball, lit, 0, 0.2, 0, 0.17, 0.32, 0.17), mesh(ball, core, 0, 0.13, 0.05, 0.09, 0.17, 0.12)); b.add(f); s.visible = false; s.position.set(x, 3.7, z); b.add(s); return { f, s, k: 1, x }; });
    u.tick = (dt, t) => { u.flames.forEach((q, i) => { const on = (i + 0.7) / 5 > u.v && !u.done; q.k += ((on ? 1 : 0) - q.k) * (1 - Math.exp(-dt * 12)); if (q.was && !on) q.age = 0; q.was = on; q.f.visible = q.k > 0.05; q.f.scale.set(q.k, q.k * (1 + Math.sin(t * 13 + i * 2) * 0.12), q.k); q.f.rotation.x = -u.puff * 1.0; if (q.age !== undefined) { q.age += dt; q.s.visible = q.age < 1.2; q.s.position.y = 3.7 + q.age * 1.3; q.s.scale.setScalar(0.2 + q.age * 0.25); } });
      if (u.done) u.gone = Math.min(1, u.gone + dt * 1.1); const k = u.gone; b.position.set(0, Math.sin(k * PI) * 2.4 + k * k * 3, -k * 9); b.rotation.y = k * 5; b.scale.setScalar(Math.max(0.001, 1 - k * k)); }; return this.add(d - 1, g);
  }
  mills(d) { // windmills that lift a barrier as they turn
    const g = new THREE.Group(), u = g.userData, W = this.W, n = this.land(d); u.v = 0; u.puff = 0; const spin = [], c = [0xff7f7f, 0x9a7bff, 0x4b9df0, 0xff9a5c, 0x3fae70, 0x8f7bff][n], wall = mat(0xfff3dc, { tex: 'cobble', ts: 0.35, amt: 0.2, bump: 0.04 });
    for (const s of [-1, 1]) { const x = s * 5.4 * W, m = new THREE.Group(); m.position.set(x, 4.5, 1.25); g.add(mesh(new THREE.CylinderGeometry(0.95, 1.5, 4.6, 18), wall, x, 2.3, 0), mesh(cone, mat(c, { tex: 'scale', ts: 0.3, amt: 0.3, bump: 0.05 }), x, 5.45, 0, 1.3, 1.7, 1.3), mesh(ball, 0x8a5a3c, x, 0.8, 1.3, 0.42, 0.75, 0.2)); for (const q of [-1, 1]) g.add(mesh(ball, 0x2a1a2e, x + q * 0.3, 2.7, 1.13, 0.1, 0.14, 0.06));
      for (let i = 0; i < 4; i++) { const a = new THREE.Group(); a.rotation.z = i * PI / 2; a.add(mesh(new RoundBox(0.12, 2.5, 0.1, 0.04), 0xa8744a, 0, 1.3, 0), mesh(new RoundBox(0.72, 1.75, 0.1, 0.04), [0xff8f8f, 0xffd45a, 0x7fd0ff, 0xa8e88a][i], 0.36, 1.65, 0)); m.add(a); } m.add(mesh(ball, 0xffc21a, 0, 0, 0.1, 0.24)); g.add(m); spin.push(m); }
    const arm = new THREE.Group(); arm.position.set(-3.9 * W, 1.0, 1.4); for (let i = 0; i < 8; i++) arm.add(mesh(cyl, i % 2 ? 0xffffff : c, (i + 0.5) * 0.97 * W, 0, 0, 0.17, 0.98 * W, 0.17)); arm.children.forEach(q => q.rotation.z = PI / 2); g.add(arm, mesh(cyl, c, -3.9 * W, 0.6, 1.4, 0.26, 1.2, 0.26), mesh(cyl, c, 3.9 * W, 0.45, 1.4, 0.2, 0.9, 0.2));
    u.tick = dt => { u.rate = (u.rate || 0) + ((0.25 + u.puff * 7 + (u.done ? 5 : 0)) - (u.rate || 0)) * (1 - Math.exp(-dt * 2.5)); spin.forEach((m, i) => m.rotation.z -= dt * u.rate * (i ? -1 : 1)); arm.rotation.z += ((u.done ? 1.45 : u.v * 1.1) - arm.rotation.z) * (1 - Math.exp(-dt * 5)); }; return this.add(d - 1, g);
  }
  flowers(d) { // sleepy flowers: u.n of them are awake
    const g = new THREE.Group(), u = g.userData, W = this.W, stem = mat(0x4fb55a, { tex: 'leaf', ts: 0.6, amt: 0.25, bump: 0.03 }), leaf = leafy(0x5cc865), face = mat(0xffdf6a, { tex: 'grain', ts: 0.8, amt: 0.15, bump: 0.02, emissive: 0xffb020, emissiveIntensity: 0.15 }), ink = mat(0x2a1a2e), glow = mat(0xfff3a0, { emissive: 0xffd040, emissiveIntensity: 1.2 }); u.n = 0;
    const list = [[-4.9, 1.6, 3.4], [4.9, 1.0, 3.6], [-6.3, -1.4, 4.4], [6.3, -1.8, 4.2], [-4.9, -4.4, 3.8], [4.9, -4.8, 3.6]].map(([x, z, h], i) => {
      const f = new THREE.Group(), top = new THREE.Group(), cs = [0xff8fb8, 0x9fb0ff, 0xffb070, 0xd39bff, 0x7fd8e8, 0xff9f9f][i], pet = mat(cs, { tex: 'grain', ts: 0.6, amt: 0.15, bump: 0.02 }); f.position.set(x * W, 0, z); f.add(mesh(cyl, stem, 0, h / 2, 0, 0.14, h, 0.14), mesh(ball, leaf, 0.5, h * 0.3, 0, 0.6, 0.12, 0.28), mesh(ball, leaf, -0.5, h * 0.42, 0, 0.6, 0.12, 0.28)); f.children[1].rotation.z = 0.5; f.children[2].rotation.z = -0.5; top.position.y = h; f.add(top);
      const petals = [...Array(8)].map((_, k) => { const q = new THREE.Group(); q.rotation.z = k * PI / 4; const r = new THREE.Group(); r.add(mesh(ball, pet, 0, 0.82, 0, 0.36, 0.62, 0.13)); q.add(r); top.add(q); return r; }); top.add(mesh(ball, face, 0, 0, 0.08, 0.6, 0.6, 0.3)); const shut = [], open = [];
      for (const s of [-1, 1]) { const l = mesh(new THREE.TorusGeometry(0.1, 0.028, 6, 10, PI), ink, s * 0.2, 0.08, 0.37); l.rotation.z = PI; top.add(l); shut.push(l); const e = mesh(ball, ink, s * 0.2, 0.08, 0.36, 0.075, 0.11, 0.05); top.add(e); open.push(e); } const m = mesh(new THREE.TorusGeometry(0.15, 0.03, 6, 12, PI), ink, 0, -0.12, 0.36); m.rotation.z = PI; top.add(m);
      const flies = [0, 1, 2].map(k => { const y = mesh(ball, glow, 0, 0, 0, 0.09); y.castShadow = false; f.add(y); return y; }); g.add(f); return { f, top, petals, shut, open, flies, h, k: 0 };
    });
    u.count = list.length; u.tick = (dt, t) => list.forEach((q, i) => { const on = i < u.n || u.done; q.k += ((on ? 1 : 0) - q.k) * (1 - Math.exp(-dt * 7)); const k = q.k; q.top.rotation.x = (1 - k) * 0.95 + Math.sin(t * 2 + i) * 0.05; q.top.scale.setScalar(0.8 + k * 0.35 + (on ? Math.sin(t * 5 + i) * 0.03 : 0)); q.petals.forEach(r => r.rotation.x = (1 - k) * 1.15); q.shut.forEach(e => e.visible = k < 0.5); q.open.forEach(e => e.visible = k >= 0.5); q.f.rotation.z = Math.sin(t * (on ? 3 : 1) + i) * (on ? 0.06 : 0.02); q.flies.forEach((y, j) => { const a = t * 1.7 + j * 2.1 + i; y.visible = k > 0.3; y.position.set(Math.sin(a) * 1.3, q.h + Math.sin(a * 1.6) * 0.8, Math.cos(a) * 0.9); }); });
    return this.add(d, g);
  }
  beans(d) { // giant beanstalks: u.v 0..3, one stage each for a whisper, a voice and a shout
    const g = new THREE.Group(), u = g.userData, W = this.W, stem = leafy(0x5cc558, { ts: 0.7 }), leaf = leafy(0x7ada68), pot = mat(0xe08a5a, { tex: 'stone', ts: 0.5, amt: 0.2, bump: 0.04 }), soil = mat(0x7a5238); u.v = 0; u.show = 0.12;
    const all = [-1, 1].map(s => { const f = new THREE.Group(); f.position.set(s * 4.9 * W, 0, 0); f.add(mesh(new THREE.CylinderGeometry(1.0, 0.72, 1.1, 18), pot, 0, 0.55, 0), mesh(cyl, pot, 0, 1.08, 0, 1.1, 0.24, 1.1), mesh(cyl, soil, 0, 1.18, 0, 0.95, 0.1, 0.95)); for (const q of [-1, 1]) f.add(mesh(ball, 0x2a1a2e, q * 0.26, 0.66, 0.9, 0.08, 0.12, 0.06));
      const bits = [...Array(15)].map((_, i) => { const b = new THREE.Group(); b.add(mesh(ball, stem, 0, 0, 0, 0.32 - i * 0.008, 0.42, 0.32 - i * 0.008)); if (i % 2) { const l = mesh(ball, leaf, (i % 4 > 1 ? 1 : -1) * 0.62, 0.1, 0.1, 0.62, 0.1, 0.36); l.rotation.z = (i % 4 > 1 ? 1 : -1) * 0.45; b.add(l); } f.add(b); return b; });
      const top = new THREE.Group(); for (let k = 0; k < 7; k++) { const a = k / 7 * PI * 2; top.add(mesh(ball, 0xffa3c4, Math.sin(a) * 0.72, Math.cos(a) * 0.72, 0, 0.42, 0.42, 0.16)); } top.add(mesh(ball, 0xffd84a, 0, 0, 0.08, 0.5, 0.5, 0.26)); for (const q of [-1, 1]) top.add(mesh(ball, 0x2a1a2e, q * 0.16, 0.06, 0.34, 0.06, 0.09, 0.04)); f.add(top); g.add(f); return { s, bits, top }; });
    u.tick = (dt, t) => { u.show += ((u.done ? 1 : 0.12 + u.v * 0.26) - u.show) * (1 - Math.exp(-dt * 3)); for (const { s, bits, top } of all) { const len = u.show * 15; let x = 0, y = 1.2, last = 0; bits.forEach((b, i) => { const k = clamp(len - i), bend = i / 15; x += -s * bend * bend * 0.62 * u.show * k + Math.sin(t * 1.5 + i * 0.6) * 0.012 * i * 0.2; y += 0.44 * k * (1 - bend * bend * 0.75); b.visible = k > 0.02; b.position.set(x, y, 0); b.scale.setScalar(Math.max(0.01, k)); if (k > 0) last = k; }); top.position.set(x, y + 0.35, 0.15); top.scale.setScalar(clamp((u.show - 0.55) * 2.6, 0.001, 1.25)); top.rotation.z = Math.sin(t * 2) * 0.12; } }; return this.add(d, g);
  }
  drums(d, most) { // two drums and a row of lamps, one lamp for each clap
    const g = new THREE.Group(), u = g.userData, W = this.W, c = mat(0xff6f7f, { tex: 'grain', ts: 0.6, amt: 0.15, bump: 0.02 }), skin = mat(0xfff4df, { tex: 'mist', ts: 0.4, amt: 0.12, bump: 0.03 }), post = mat(0x7a5cc8, { tex: 'metal', ts: 0.4, amt: 0.15, bump: 0.02 }); u.hit = 0; u.n = 0; u.pip = 0; u.kid = 0;
    const ds = [-1, 1].map(s => { const b = new THREE.Group(); b.position.set(s * 4.8 * W, 0, 0.4); b.add(mesh(cyl, c, 0, 0.95, 0, 1.25, 1.5, 1.25), mesh(cyl, 0xffd45a, 0, 0.28, 0, 1.33, 0.2, 1.33), mesh(cyl, 0xffd45a, 0, 1.66, 0, 1.33, 0.2, 1.33), mesh(cyl, skin, 0, 1.76, 0, 1.18, 0.1, 1.18)); for (const q of [-1, 1]) b.add(mesh(ball, 0x2a1a2e, q * 0.35, 1.05, 1.22, 0.12, 0.17, 0.07)); const m = mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 14, PI), 0x2a1a2e, 0, 0.85, 1.25); m.rotation.z = PI; b.add(m); g.add(b, mesh(cyl, post, s * 6.3 * W, 2.9, -0.6, 0.16, 5.8, 0.16)); return b; });
    const bar = mesh(cyl, post, 0, 5.7, -0.6, 0.16, 12.8 * W, 0.16); bar.rotation.z = PI / 2; g.add(bar); const off = mat(0xd9d2ee), pip = mat(0xffe27a, { emissive: 0xffc21a, emissiveIntensity: 0.9 }), kid = mat(0x8dff9a, { emissive: 0x37d95a, emissiveIntensity: 0.9 }), lamps = [...Array(most)].map(() => { const l = group(mesh(cyl, post, 0, 0.55, 0, 0.05, 0.5, 0.05), mesh(ball, off, 0, 0, 0, 0.46)); g.add(l); return l; });
    u.tick = dt => { u.hit = Math.max(0, u.hit - dt * 5); ds.forEach(b => b.scale.set(1 + u.hit * 0.12, 1 - u.hit * 0.16, 1 + u.hit * 0.12)); lamps.forEach((l, i) => { l.visible = i < u.n; l.position.set((i - (u.n - 1) / 2) * 1.35, 4.8, -0.6); l.children[1].material = u.done || i < u.kid ? kid : i < u.pip ? pip : off; }); }; return this.add(d, g);
  }
  singway(d, len) { // a stream with a rainbow that grows across it. u.v: how much of it is there
    const g = this.stream(d, len, [], false), u = g.userData, was = u.tick, W = this.W, cs = [0xff6b6b, 0xffa94d, 0xffe066, 0x69db7c, 0x4dabf7, 0xb197fc].map(c => mat(c, { emissive: c, emissiveIntensity: 0.22, roughness: 0.45 })), n = 16, wide = 5.6 * W / 6, rows = [...Array(n)].map((_, i) => { const r = new THREE.Group(), z = -(i + 0.5) * (len + 1.6) / n + 0.8; cs.forEach((c, k) => r.add(mesh(new RoundBox(wide, 0.24, (len + 1.6) / n + 0.04, 0.06), c, (k - 2.5) * wide, 0, 0))); r.position.set(0, singHeight(-z, len) - 0.14, z); r.rotation.x = Math.cos(clamp(-z / len) * PI) * 1.5 * PI / len; g.add(r); return r; });
    u.v = 0; u.tick = (dt, t) => { was(dt, t); rows.forEach((r, i) => { const k = clamp(u.v * (n + 1) - i); r.visible = k > 0.02; r.scale.set(k, 1, Math.max(0.05, k)); }); }; return g;
  }
  balloons(d, sides) { // a hot-air balloon for each player, moved by the game: u.at[k] = [x, y, z] or null
    const g = new THREE.Group(), u = g.userData; u.at = sides.map(() => null); const all = sides.map((cx, k) => { const b = new THREE.Group(), cs = [[0xff7f8f, 0xfff0d8], [0x6fb8ff, 0xfff0d8]][k].map(c => mat(c, { tex: 'knit', ts: 0.5, amt: 0.15, bump: 0.02 })); for (let i = 0; i < 10; i++) b.add(new THREE.Mesh(new THREE.SphereGeometry(1.7, 6, 18, i * PI / 5, PI / 5), cs[i % 2])); b.children.forEach(q => { q.position.y = 4.5; q.scale.y = 1.12; q.castShadow = true; });
      const wick = mat(0xd9a05c, { tex: 'knit', ts: 1.2, amt: 0.4, bump: 0.05 }); b.add(mesh(new THREE.CylinderGeometry(0.85, 0.72, 0.5, 18, 1, true), wick, 0, 0.13, 0), mesh(cyl, wick, 0, -0.1, 0, 0.7, 0.08, 0.7)); const rim = mesh(new THREE.TorusGeometry(0.85, 0.08, 8, 22), wick, 0, 0.4, 0); rim.rotation.x = PI / 2; b.add(rim); for (const s of [-1, 1]) for (const q of [-1, 1]) { const r = mesh(cyl, 0xb98a50, s * 0.72, 1.75, q * 0.5, 0.03, 2.3, 0.03); b.add(r); } b.position.set(cx, 0, 0); g.add(b); return b; });
    u.tick = (dt, t) => all.forEach((b, k) => { const a = u.at[k]; if (a) b.position.set(...a); else if (u.done) b.position.y += dt * 4; b.rotation.z = Math.sin(t * 1.4 + k) * 0.04; }); return this.add(d, g);
  }
  cloud(d) {
    const g = new THREE.Group(), b = new THREE.Group(), puffs = []; b.position.y = 2; g.add(b); const m = mat(0x868db6, { roughness: 1, tex: 'mist', ts: 0.28, amt: 0.3, bump: 0.25 }), m2 = mat(0xa2aad0, { roughness: 1, tex: 'mist', ts: 0.28, amt: 0.3, bump: 0.25 });
    [[0, 0.2, 0, 1.7], [-1.7, -0.2, 0, 1.25], [1.7, -0.2, 0, 1.25], [-0.9, 1.05, -0.2, 1.15], [0.95, 1.1, -0.2, 1.05], [-2.9, -0.5, 0, 0.8], [2.9, -0.5, 0, 0.8]].forEach((p, i) => { const o = mesh(ball, i % 2 ? m2 : m, p[0], p[1], p[2], p[3]); b.add(o); puffs.push([o, p]); });
    for (const s of [-1, 1]) { b.add(mesh(ball, 0xffffff, s * 0.55, 0.4, 1.52, 0.32, 0.36, 0.2), mesh(ball, 0x2a1a2e, s * 0.5, 0.36, 1.7, 0.15, 0.18, 0.09)); const br = mesh(new THREE.BoxGeometry(0.65, 0.14, 0.14), 0x3b3f63, s * 0.55, 0.86, 1.68); br.rotation.z = s * 0.35; b.add(br); } const mo = mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 16, PI), 0x3b3f63, 0, -0.35, 1.68); b.add(mo);
    const u = g.userData; g.scale.setScalar(this.W > 1 ? 1.2 : 1); u.push = 0; u.gone = 0; u.tick = (dt, t) => { if (u.blown) u.gone = Math.min(1, u.gone + dt * 0.9); const k = u.gone, p = u.push; b.position.set(Math.sin(t * 40) * p * 0.12, 2 + Math.sin(t * 1.6) * 0.15 + k * k * 16, -p * 0.8 - k * k * 26); b.scale.setScalar(Math.max(0.001, 1 - p * 0.22 - k * 0.7)); b.rotation.z = k * 2; puffs.forEach(([o, q], i) => o.scale.setScalar(q[3] * (1 + Math.sin(t * 2 + i * 1.7) * 0.05))); }; return this.add(d, g);
  }
  bear(d) {
    const g = new THREE.Group(), fur = furry(0xffffff, { amt: 0.42, ts: 0.6, bump: 0.06, vertexColors: true }), F = 0xab6f4a, T = 0xf0c696, body = clay(blob([{ at: [0, 1.0, 0], r: [1.75, 1.18, 1.28] }, { at: [-1.1, 0.8, 0.5], r: [0.8, 0.7, 0.7], k: 0.5 }, { at: [-0.6, 0.3, 1.2], r: [0.78, 0.32, 0.42], k: 0.25 }, { at: [1.2, 0.38, 0.9], r: [0.68, 0.42, 0.62], k: 0.3 }, { at: [1.72, 0.95, -0.2], r: [0.28, 0.28, 0.28], k: 0.15 }], { cell: 0.11, color: F, paint: [{ at: [0.95, 0.38, 0], r: [0.28, 0.2, 0], c: T }] }), fur), head = new THREE.Group(); head.position.set(-1.55, 0.85, 0.75);
    head.add(clay(blob([{ at: [0, 0, 0], r: [0.85, 0.75, 0.78] }, { at: [0, -0.16, 0.6], r: [0.42, 0.3, 0.32], k: 0.25, c: T }, ...[-1, 1].map(q => ({ at: [q * 0.6, 0.6, -0.05], r: [0.28, 0.28, 0.17], k: 0.16 }))], { cell: 0.075, color: F, paint: [-1, 1].map(q => ({ at: [q * 0.6, 0.62, 0], r: [0.15, 0.15, 0], c: T })) }), fur), mesh(ball, 0x2a1a2e, 0, 0.02, 0.92, 0.14, 0.1, 0.08)); const lids = [], eyes = [];
    for (const s of [-1, 1]) { const lid = mesh(new THREE.TorusGeometry(0.14, 0.035, 6, 12, PI), 0x2a1a2e, s * 0.33, 0.16, 0.71); lid.rotation.z = PI; head.add(lid); lids.push(lid); const e = mesh(ball, 0x2a1a2e, s * 0.33, 0.17, 0.72, 0.11, 0.13, 0.06); head.add(e); eyes.push(e); }
    g.add(body, head); const cap = mesh(nub, mat(0x3f7bff, { tex: 'knit', ts: 0.8, amt: 0.4, bump: 0.03 }), 0.15, 0.95, -0.05, 0.5, 1, 0.5); cap.rotation.z = -0.5; head.add(cap, mesh(ball, 0xffffff, 0.42, 1.42, -0.05, 0.17));
    const zs = [0, 1, 2].map(i => { const z = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.zTex ??= letter('z'), transparent: true, fog: false })); g.add(z); return z; }); g.position.x = 0; const all = new THREE.Group(); while (g.children.length) all.add(g.children[0]); all.position.set(5.5 * this.W - (this.W > 1 ? 0.3 : 0), 0.1, 0); all.rotation.y = -0.75; g.add(all);
    const u = g.userData; u.stir = 0; u.tick = (dt, t) => { const s = u.stir; body.scale.y = 1.2 + Math.sin(t * 1.7) * 0.07; head.position.y = 0.85 + Math.sin(t * 1.7 - 0.5) * 0.04 + s * 0.6; head.rotation.z = Math.sin(t * 9) * 0.1 * s; eyes.forEach(e => e.visible = s > 0.55); lids.forEach(e => e.visible = s <= 0.55); zs.forEach((z, i) => { const k = (t * 0.35 + i / 3) % 1; z.position.set(-1.2 + k * 1.3, 2 + k * 2.6, 0.7); z.scale.setScalar(0.4 + k * 0.7); z.material.opacity = Math.sin(k * PI) * (1 - s); }); }; return this.add(d, g);
  }
  rainbow(d, len) {
    const g = new THREE.Group(), cs = [0xff4d5e, 0xff9a2e, 0xffdc3e, 0x46cf6b, 0x3f9bff, 0x9a62ff];
    const n = Math.ceil(len / 2); cs.forEach((c, i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.08, len, 1, n).rotateX(-PI / 2), mat(c, { emissive: c, emissiveIntensity: 0.25, roughness: 0.5 })); p.position.set((i - 2.5) * 1.08, 0.17, -len / 2); p.receiveShadow = true; p.frustumCulled = false; g.add(p); });
    g.scale.x = this.W; for (const z of [0, -len]) { cs.forEach((c, i) => { const a = mesh(new THREE.TorusGeometry(4.9 - i * 0.26, 0.15, 8, 40, PI), c, 0, 0, z); g.add(a); }); } g.userData.len = len; return this.add(d, g);
  }
  // three treasure chests for each player: red, yellow and blue, so a child can name the one they want
  chests(d, sides, gap, size) {
    const g = new THREE.Group(), u = g.userData, gold = mat(0xffc21a, { emissive: 0xff9a00, emissiveIntensity: 0.3, roughness: 0.3 }), glow = mat(0xfff0a0, { emissive: 0xffd040, emissiveIntensity: 1.2 });
    u.pick = sides.map(() => -1); u.open = sides.map(() => -1); u.gone = sides.map(() => false);
    const sets = sides.map(cx => [0xf0445a, 0xffa51f, 0x2f86e8].map((c, i) => {
      const q = new THREE.Group(), lid = new THREE.Group(), half = this.lidGeo ??= new THREE.CylinderGeometry(0.55, 0.55, 1.5, 20, 1, false, 0, PI).rotateZ(PI / 2); q.position.set(cx + (i - 1) * gap, 0.1, 0); q.scale.setScalar(size);
      const wood = planky(c, { ts: 0.75, amt: 0.42 }); q.add(mesh(new RoundBox(1.5, 0.8, 1.1, 0.1), wood, 0, 0.45, 0), mesh(ball, glow, 0, 0.8, 0, 0.6, 0.12, 0.42)); for (const x of [-0.52, 0.52]) q.add(mesh(new THREE.BoxGeometry(0.16, 0.84, 1.16), gold, x, 0.45, 0));
      lid.position.set(0, 0.86, -0.55); const top = mesh(half, wood, 0, 0, 0.55); lid.add(top); for (const x of [-0.52, 0.52]) { const b = mesh(half, gold, x, 0, 0.55, 0.11, 1.07, 1.07); lid.add(b); } lid.add(mesh(new RoundBox(0.36, 0.4, 0.14, 0.08), gold, 0, -0.04, 1.12)); q.add(lid); g.add(q); return { q, lid, k: 0, y: 0 };
    }));
    u.tick = (dt, t) => sets.forEach((set, n) => set.forEach((c, i) => {
      const on = u.pick[n] === i; c.k += ((u.open[n] === i ? 1 : 0) - c.k) * (1 - Math.exp(-dt * 9)); c.y += ((u.gone[n] ? -3 : 0) - c.y) * (1 - Math.exp(-dt * 5));
      c.lid.rotation.x = -c.k * 1.9 - (on && u.open[n] < 0 ? Math.abs(Math.sin(t * 9)) * 0.16 : 0); const s = size * (on ? 1.16 + Math.sin(t * 9) * 0.03 : u.open[n] < 0 ? 1 : 0.86); c.q.scale.setScalar(s); c.q.position.y = 0.1 + c.y + (on && u.open[n] < 0 ? Math.abs(Math.sin(t * 6)) * 0.18 : 0);
    })); return this.add(d, g);
  }
  // Grumble, the boss: big, grumpy and silly rather than frightening. Low walls to duck behind, tall rocks to stand behind.
  grumble() {
    const g = new THREE.Group(), f = furry(0x965ae2, { ts: 0.42, amt: 0.5, bump: 0.09 }), f2 = furry(0xc088f8, { ts: 0.42, amt: 0.42, bump: 0.08 }), dark = mat(0x2a1a2e, { roughness: 0.3 }), white = mat(0xffffff, { roughness: 0.4 }), horn = mat(0xffd98a, { tex: 'grain', ts: 0.8, amt: 0.35, bump: 0.05 }), u = g.userData, b = new THREE.Group(); g.add(b);
    const fur = furry(0xffffff, { ts: 0.42, amt: 0.5, bump: 0.09, vertexColors: true }), A = 0x965ae2, B = 0xc088f8, tufts = [...Array(11)].map((_, i) => { const a = (i + 0.5) / 11 * PI, x = Math.cos(a), y = Math.sin(a); return { at: [x * 1.75, 2.9 + y * 1.85, -0.1], to: [x * 2.5 + 0.12 * (i % 3 - 1), 3.0 + y * 2.55, -0.25], r: [0.52, 0.13], k: 0.4, c: i % 2 ? B : A }; });
    b.add(clay(GRUMBLE.body ??= blob([{ at: [0, 2.5, 0], r: [2.3, 2.4, 1.95] }, { at: [0, 1.3, 0.15], r: [2.1, 1.25, 1.75], k: 0.8 }, { at: [0, 2.75, 1.45], r: [0.95, 0.55, 0.62], k: 0.6 }, ...[-1, 1].map(q => ({ at: [q * 1.9, 3.0, 0.1], r: [0.62, 0.66, 0.62], k: 0.6 })), ...tufts], { cell: 0.15, color: A, paint: [{ at: [0, 1.65, 0], r: [1.45, 1.35, 0], c: B, edge: 0.2 }] }), fur));
    for (const s of [-1, 1]) { const h = mesh(nub, horn, s * 1.35, 5.0, 0.1, 0.42, 1.5, 0.42); h.rotation.z = -s * 0.5; b.add(h, mesh(ball, white, s * 0.68, 3.55, 1.6, 0.56, 0.62, 0.35), mesh(ball, mat(0xff8fb0), s * 1.45, 2.85, 1.5, 0.32, 0.22, 0.2), clay(GRUMBLE.foot ??= blob([{ at: [0, 0.3, 0.1], r: [0.82, 0.4, 0.8] }, ...[-0.5, 0, 0.5].map(x => ({ at: [x, 0.24, 0.85 - Math.abs(x) * 0.25], r: [0.3, 0.26, 0.32], k: 0.16 }))], { cell: 0.11 }), mat(0xffc928))); b.children.at(-1).position.set(s * 1.0, 0, 0.45); }
    const pupils = [-1, 1].map(s => { const p = mesh(ball, dark, s * 0.6, 3.5, 1.92, 0.24, 0.29, 0.12); b.add(p); return p; }), brows = [-1, 1].map(s => { const p = mesh(ball, dark, s * 0.7, 4.25, 1.75, 0.6, 0.15, 0.16); b.add(p); return [p, s]; }), mouth = mesh(ball, 0x5a1238, 0, 2.6, 2.0, 0.75, 0.25, 0.25); b.add(mouth, mesh(ball, white, -0.3, 2.73, 2.18, 0.15, 0.2, 0.08), mesh(ball, white, 0.32, 2.73, 2.18, 0.15, 0.2, 0.08));
    const arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 2.0, 3.0, 0.2); a.add(clay(GRUMBLE.arm ??= blob([{ at: [0, 0, 0], to: [0, -1.6, 0], r: [0.58, 0.46] }, { at: [0, -1.95, 0.05], r: [0.7, 0.66, 0.62], k: 0.4, c: B }, ...[-0.42, 0, 0.42].map(x => ({ at: [x, -2.4, 0.16], r: [0.24, 0.32, 0.26], k: 0.18, c: B }))], { cell: 0.11, color: A }), fur)); b.add(a); return [a, s]; }), ball0 = mesh(ball, 0xffffff, 0, -2.8, 0.2, 0.85); arms[1][0].add(ball0);
    const frost = mesh(ball, mat(0x9fe8ff, { transparent: true, opacity: 0.42, emissive: 0x3ab0ff, emissiveIntensity: 0.4, depthWrite: false }), 0, 0.7, 0, 2.7, 1.1, 2.4); frost.castShadow = false; frost.visible = false; b.add(frost); u.wind = 0; u.hurt = 0; u.happy = 0; u.leave = 0; u.pose = (dt, t) => {
      u.hurt = Math.max(0, u.hurt - dt * 2.5); frost.visible = !!u.ice && !u.happy; const w = u.wind, h = u.happy, wob = Math.sin(t * (h ? 9 : 2.2));
      b.position.y = h ? Math.abs(Math.sin(t * 5)) * 0.6 : 0; b.scale.set(1 + u.hurt * 0.12 + wob * 0.015, 1 - u.hurt * 0.14 - wob * 0.015, 1 + u.hurt * 0.12); b.rotation.z = Math.sin(t * 34) * u.hurt * 0.09 + (h ? wob * 0.1 : wob * 0.02);
      arms.forEach(([a, s]) => { a.rotation.z = h ? s * (2.5 + Math.sin(t * 9) * 0.3) : s * (0.45 + (s > 0 ? w * 2.3 : 0.1 * wob)); a.rotation.x = s > 0 && !h ? -w * 0.25 : 0; }); ball0.visible = w > 0.08 && !h; ball0.scale.setScalar(0.85 * Math.min(1, w * 1.6) + 0.01);
      brows.forEach(([p, s]) => { p.rotation.z = s * (h ? -0.2 : 0.38 + w * 0.15); p.position.y = h ? 4.5 : 4.25 - w * 0.08; }); mouth.scale.set(0.75 + h * 0.2, 0.25 + w * 0.2 + h * 0.35 + u.hurt * 0.2, 0.25); pupils.forEach((p, i) => p.position.y = 3.5 + (u.hurt > 0.2 ? Math.sin(t * 30 + i * 3) * 0.12 : 0));
    };
    return g;
  }
  boss(d, stand, sides, gap, size, land, reach) {
    const g = new THREE.Group(), b = makeBoss(BOSSES[land].id, this, sides, reach, stand), u = g.userData, cover = new THREE.Group(), n = land, ice = mat([0x6fcb4a, 0x4ff0c8, 0x9adffd, 0xffd98a, 0x6fcb4a, 0xb7a8ff][n], { roughness: 0.3, tex: 'stone', ts: 0.45, amt: 0.28, bump: 0.04 }), rock = rocky([0xaab3c5, 0xab9bf8, 0xb4d0f4, 0xf0cb94, 0xa3b39a, 0xaaa2d4][n]), cap = snowy(0xffffff); g.add(b, cover); u.b = b.userData; u.len = 16;
    if (BOSSES[land].dodge === 'hide') for (const cx of sides) {
      for (let i = 0; i < 3; i++) cover.add(mesh(new RoundBox(0.72 * size * 1.0, 0.62, 0.6, 0.12), ice, cx + (i - 1) * 0.7 * size, 0.42, stand - 2.3), i < 2 ? mesh(new RoundBox(0.72 * size, 0.5, 0.56, 0.12), cap, cx + (i - 0.5) * 0.7 * size, 0.95, stand - 2.3) : new THREE.Group());
      for (const s of [-1, 1]) cover.add(mesh(ball, rock, cx + s * gap, 1.35, stand - 2.5, 0.88 * size, 1.75, 0.75), mesh(ball, cap, cx + s * gap, 2.75, stand - 2.5, 0.62 * size, 0.42, 0.55));
    }
    u.tick = (dt, t) => { u.b.pose(dt, t); if (u.beaten) { u.gone = Math.min(1, (u.gone || 0) + dt * 0.55); const k = clamp((u.gone - 0.45) / 0.55); b.position.y = Math.sin(k * PI) * 5 + k * 3; b.position.z = -k * 60; b.scale.setScalar(Math.max(0.001, 1 - k)); cover.position.y = -ease(clamp(u.gone * 1.6)) * 4.5; } }; return this.add(d, g);
  }
  shot(kind, size) { const m = makeShot(kind, size); if (!m) return this.snowball(size); this.track.add(m); return m; }
  snowball(size) { const m = mesh(ball, snowy(0xffffff, { emissive: 0x9fd0ff, emissiveIntensity: 0.25 }), 0, 0, 0, size); this.track.add(m); return m; }
  // what was inside, held up over the finder's head
  prize(kind) {
    const g = new THREE.Group(), gold = this.gold;
    if (kind === 'stars') g.add(mesh(starGeo, gold, 0, 0, 0, 2.1), mesh(starGeo, gold, -0.85, -0.2, 0, 1.1), mesh(starGeo, gold, 0.85, -0.2, 0, 1.1));
    const snow = mat(0xffffff, { emissive: 0x9fd0ff, emissiveIntensity: 0.35, flatShading: true }), lump = new THREE.IcosahedronGeometry(1, 1);
    if (kind === 'triple') g.add(mesh(lump, snow, 0, 0.42, 0, 0.42), mesh(lump, snow, -0.46, -0.3, 0, 0.42), mesh(lump, snow, 0.46, -0.3, 0, 0.42));
    if (kind === 'shield') g.add(this.bubble(0.85), mesh(starGeo, gold, 0, 0, 0, 1.1));
    if (kind === 'freeze') { const m = mat(0x7fdcff, { emissive: 0x2aa0ff, emissiveIntensity: 0.5, roughness: 0.15, flatShading: true }), gem = new THREE.OctahedronGeometry(1, 0); for (let k = 0; k < 3; k++) { const o = mesh(gem, m, 0, 0, 0, 0.2, 0.95, 0.2); o.rotation.z = k * PI / 3; g.add(o); } }
    if (kind === 'heart') { const h = new THREE.Shape(); h.moveTo(0, -0.7); h.bezierCurveTo(-1.3, 0.1, -0.7, 1, 0, 0.4); h.bezierCurveTo(0.7, 1, 1.3, 0.1, 0, -0.7); g.add(mesh(new THREE.ExtrudeGeometry(h, { depth: 0.2, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.1 }), 0xff4d6d)); }
    if (kind === 'buddy') { g.add(mesh(ball, 0xffc21a, 0, -0.1, 0, 0.72, 0.68, 0.6)); for (const s of [-1, 1]) g.add(mesh(ball, 0xffc21a, s * 0.5, 0.52, 0, 0.26), mesh(ball, 0x2a1b4a, s * 0.25, 0.02, 0.56, 0.1), mesh(ball, 0xff8fb0, s * 0.42, -0.2, 0.48, 0.12)); g.add(mesh(ball, 0x2a1b4a, 0, -0.24, 0.57, 0.14, 0.07, 0.05)); }
    if (kind === 'giant') g.add(mesh(ball, mat(0x57cf78, { emissive: 0x2fbf5a, emissiveIntensity: 0.5, roughness: 0.15 }), 0, -0.1, 0, 0.55), mesh(cyl, 0xd9fff0, 0, 0.5, 0, 0.17, 0.4, 0.17), mesh(cyl, 0x9a5a34, 0, 0.76, 0, 0.21, 0.18, 0.21));
    return g;
  }
  bubble(r) { const m = mesh(ball, mat(0x8fe8ff, { transparent: true, opacity: 0.34, emissive: 0x4fc8ff, emissiveIntensity: 0.4, roughness: 0.05, depthWrite: false }), 0, 0, 0, r); m.castShadow = m.receiveShadow = false; return m; }
  // a river of cloud to fly over, with a hoop at each end
  sky2(d, len) {
    const g = new THREE.Group(), n = Math.round(len * 1.9 * this.W), im = new THREE.InstancedMesh(ball, mat(0xffffff, { roughness: 1, emissive: 0xbfd8ff, emissiveIntensity: 0.22 }), n), o = new THREE.Object3D(); im.frustumCulled = false; im.receiveShadow = true;
    for (let i = 0; i < n; i++) { const s = 0.9 + rnd(i * 3.1 + d) * 0.9; o.position.set((rnd(i * 1.7 + d) - 0.5) * 9.5 * this.W, 0.1 + rnd(i * 5.3) * 0.25, -1 - rnd(i * 2.3 + d) * (len - 2)); o.scale.set(s * 1.25, s * 0.6, s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } g.add(im);
    for (const z of [0, -len]) { const h = mesh(new THREE.TorusGeometry(3.6, 0.28, 12, 48), 0xff6f91, 0, 2.7, z); h.scale.x = this.W * 1.15; g.add(h); for (let i = 0; i < 12; i++) { const a = i * PI / 6; g.add(mesh(ball, mat(0xffffff), Math.sin(a) * 3.6 * this.W * 1.15, 2.7 + Math.cos(a) * 3.6, z + 0.12, 0.34)); } }
    g.userData.len = len; return this.add(d, g);
  }
  party(d) {
    const g = new THREE.Group(), cs = [0xff4d5e, 0xffc21a, 0x46cf6b, 0x3f9bff, 0x9a62ff, 0xff8fb0], bal = [];
    g.add(mesh(cyl, 0xffe9b8, 0, 0.1, 0, 5.2, 1, 5.2), mesh(cyl, 0xff6f91, 0, 0, 0, 5.7, 0.9, 5.7));
    for (let i = 0; i < 26; i++) { const a = PI * (0.04 + i / 25 * 0.92), b = mesh(ball, mat(cs[i % 6], { roughness: 0.25 }), Math.cos(a) * 5.6, 0.6 + Math.sin(a) * 5.6, -2.6 + (i % 2) * 0.35, 0.62, 0.7, 0.62); g.add(b); bal.push([b, b.position.y, i]); }
    g.userData.tick = (dt, t) => bal.forEach(([b, y, i]) => b.position.y = y + Math.sin(t * 2 + i) * 0.07); return this.add(d, g);
  }
  // ---- confetti
  confetti() { const n = 260, m = this.conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.17, 0.25), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n), cs = [0xff4d5e, 0xffc21a, 0x46cf6b, 0x3f9bff, 0x9a62ff, 0xffffff]; m.frustumCulled = false; this.bits = Array.from({ length: n }, (_, i) => { m.setColorAt(i, C(cs[i % 6])); return { life: 0, p: new V(0, -50, 0), v: new V(), r: Math.random() * 6 }; }); this.bi = 0; this.scene.add(m); this.co = new THREE.Object3D(); }
  burst(x, y, z, n = 40, f = 1) { for (let i = 0; i < n; i++) { const b = this.bits[this.bi++ % this.bits.length]; b.life = 1.6 + Math.random(); b.p.set(x, y, z); b.v.set((Math.random() - 0.5) * 9 * f, 3 + Math.random() * 7 * f, (Math.random() - 0.5) * 7 * f); } }

  update(dt, dist, hero, o = {}) {
    const t = this.time += dt; this.track.position.z = dist; bend.value.set(Math.sin(dist * 0.017 + 0.6) * 0.0021, -0.0017 + Math.sin(dist * 0.011) * 0.0007);
    for (const c of this.chunks) c.visible = c.userData.d < dist + 118 && c.userData.d + CH > dist - 14;
    for (const g of this.things) { const r = g.userData.d - dist; g.visible = r < 105 && r + (g.userData.len || 0) > -14; if (!g.visible) continue; g.userData.tick?.(dt, t); const s = g.userData.star; if (s) { s.m.rotation.y = t * 2.6 + g.userData.d; } }
    // sky and light blend from land to land
    const [l, n, k] = this.landAt(dist), A = LANDS[l], B = LANDS[n], mix = q => this.tmp.set(A[q]).lerp(this.tmp2.set(B[q]), k), num = q => lerp(A[q], B[q], k); this.tmp ??= C(0); this.tmp2 ??= C(0);
    this.skyU.top.value.copy(mix('top')); this.skyU.low.value.copy(mix('low')); this.scene.fog.color.copy(this.tmp); this.skyU.sun.value.copy(mix('sun')); this.sun.color.copy(this.tmp); this.sun.intensity = num('sunI') * 0.72; this.skyU.star.value = num('star'); this.skyU.t.value = t;
    this.hemi.color.copy(mix('sky')); this.hemi.groundColor.copy(mix('gnd')); this.hemi.intensity = num('hemi') * 1.12;
    const deep = lerp(A.space || 0, B.space || 0, k); this.planets.visible = deep > 0.01; this.planets.position.y = (1 - deep) * -150; this.planets.children.forEach((q, i) => { if (i < 3) q.rotation.y = t * 0.05; }); this.clouds.forEach((q, i) => { q.visible = deep < 0.95; q.position.y = 34 + rnd(i * 5) * 40 + deep * 120; });
    this.haze.value.copy(this.scene.fog.color); this.hills.forEach((h, i) => { h.material.color.copy(mix('hill')).lerp(this.scene.fog.color, i ? 0.12 : 0.36); h.rotation.y = -Math.sin(dist * 0.017) * 0.12; }); this.clouds.forEach((c, i) => { c.position.x += dt * 0.6; if (c.position.x > 230) c.position.x = -230; }); this.cloudMat.color.copy(mix('low')).lerp(this.tmp2.set(0xffffff), 0.6);
    this.bits.forEach((b, i) => { if (b.life > 0) { b.life -= dt; b.v.y -= 9 * dt; b.v.multiplyScalar(1 - dt * 1.3); b.p.addScaledVector(b.v, dt); this.co.position.copy(b.p); this.co.rotation.set(t * 5 + b.r, t * 4 + i, b.r); this.co.scale.setScalar(clamp(b.life * 2)); } else this.co.scale.setScalar(0); this.co.updateMatrix(); this.conf.setMatrixAt(i, this.co.matrix); }); this.conf.instanceMatrix.needsUpdate = true;
    // camera
    const tall = this.cam.aspect < 1 ? 1.5 : 1, g = 1 - Math.exp(-dt * 3.2), V2 = { run: [0, 4.3, 7.6, 0, 1.7, -7], face: [0, 2.3, 6.4, 0, 1.55, 0], pop: [0, 3.0, 6.6, 0, 2.0, -3], pop2: [0, 4.0, 10.2, 0, 1.7, -4], wall: [2.7, 4.0, 8.4, 0.5, 2.0, -7], title: [-1.2, 1.9, 6.4, -1.75, 1.7, 0], party: [0, 3.3, 9.8, 0, 2.4, 0], boss: [0, 4.9, 9.2, 0, 2.7, -9], boss2: [0, 6.0, 11.6, 0, 2.0, -9], tiptoe: [-2.0, 3.0, 6.4, 1.4, 1.1, -5], pick: [0, 2.0, 7.6, 0, 0.75, 0], run2: [0, 5.4, 10.4, 0, 1.2, -7], face2: [0, 3.3, 9.4, 0, 1.4, 0] }[o.shot || 'run'];
    const hx = hero.x * (o.shot === 'title' ? 0 : 0.55); this.goal ??= new V(); this.goal.set(V2[0] * (tall > 1 ? 0 : 1) + hx, V2[1] + (o.up || 0) * 0.55, V2[2] * tall); o.cut ? this.camPos.copy(this.goal) : this.camPos.lerp(this.goal, g); this.goal.set(V2[3] * (tall > 1 ? 0 : 1) + hx, V2[4] + (o.up ? o.up * 0.5 : hero.y * 0.25), V2[5]); o.cut ? this.camAt.copy(this.goal) : this.camAt.lerp(this.goal, g);
    const f = 52 + (o.speed || 0) * 0.9; this.cam.fov += (f - this.cam.fov) * g; this.cam.updateProjectionMatrix(); this.cam.position.copy(this.camPos); this.cam.lookAt(this.camAt);
    this.dome.position.copy(this.camPos);
    this.grade.aim(this.landAt(dist), o.mood, o.cut ? 9 : dt); if (!this.still) { this.gl.render(this.scene, this.cam); if (!this.raw) this.grade.draw(!!fine.value); }
    // on slower laptops, quietly drop the bumps first, then the resolution
    if (dt < 0.2) this.avg = (this.avg || 0.017) * 0.98 + dt * 0.02; if (t > 5 && this.avg > 0.026 && fine.value) { fine.value = 0; this.cutAt = t; this.avg = 0.02; } else if (t > 5 && this.avg > 0.029 && this.ratio > 0.7 && t - (this.cutAt || 0) > 3) { this.ratio *= 0.8; this.gl.setPixelRatio(this.ratio); this.size(); this.cutAt = t; if (this.ratio < 1) this.gl.shadowMap.autoUpdate = true; }
  }

  // a small picture of each character for the chooser
  icons(kinds) {
    const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, 0.1, 50), l = new THREE.DirectionalLight(0xffffff, 2.2); l.position.set(-3, 5, 6); s.add(new THREE.HemisphereLight(0xffffff, 0xb8a8c8, 2.2), l); s.background = C(0x5b4a94); c.position.set(0, 0.1, 5); this.gl.setPixelRatio(1); this.gl.setSize(120, 120, false);
    const out = Object.fromEntries(kinds.map(k => { const g = this.prize(k); s.add(g); this.gl.render(s, c); this.grade.card(); const cv = document.createElement('canvas'); cv.width = cv.height = 120; cv.getContext('2d').drawImage(this.gl.domElement, 0, 0); s.remove(g); return [k, cv.toDataURL('image/jpeg', 0.9)]; })); this.gl.setPixelRatio(this.ratio); this.size(); return out;
  }
  portraits(heroes) {
    const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, 0.1, 50), l = new THREE.DirectionalLight(0xffffff, 2.2); l.position.set(-3, 5, 6); s.add(new THREE.HemisphereLight(0xffffff, 0xb8a8c8, 2.2), l); c.position.set(0.9, 2.3, 5.4); c.lookAt(0, 1.85, 0);
    this.gl.setPixelRatio(1); this.gl.setSize(220, 220, false);
    const out = heroes.map(h => { const from = h.root.parent; s.background = C(h.c.card); s.add(h.root); h.root.position.set(0, 0, 0); h.turn = 0; for (let i = 0; i < 20; i++) h.update(0.05, 0.3, { speed: 0, face: 0, wave: true }); this.gl.render(s, c); this.grade.card(); const cv = document.createElement('canvas'); cv.width = cv.height = 220; cv.getContext('2d').drawImage(this.gl.domElement, 0, 0); s.remove(h.root); from?.add(h.root); return cv.toDataURL('image/jpeg', 0.9); });
    this.gl.setPixelRatio(this.ratio); this.size(); return out;
  }
}
function letter(ch) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = '900 120px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 14; x.strokeStyle = '#3a2a6b'; x.fillStyle = '#fff'; x.strokeText(ch, 64, 60); x.fillText(ch, 64, 60); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// The ground: grass, moss or snow, blended where one land meets the next, with broad patches so it never looks repeated.
function earth() {
  return bendy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), s => {
    Object.assign(s.uniforms, { uFine: fine, tA: { value: sheet[0] }, tB: { value: sheet[1] }, tC: { value: sheet[2] } });
    s.vertexShader = 'attribute vec4 kind; varying vec4 vKind; varying vec2 vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vKind=kind; vG=position.xz;');
    s.fragmentShader = 'varying vec4 vKind; varying vec2 vG; uniform sampler2D tA,tB,tC; uniform float uFine; float high; vec2 rise;\n' + s.fragmentShader.replace('void main() {', BUMP + 'void main() {').replace('#include <color_fragment>', `#include <color_fragment>
      vec4 g1=texture2D(tB,vG*.2,.8),g2=texture2D(tB,vG.yx*.071+.3); vec2 gx=dFdx(vG)*.34,gy=dFdy(vG)*.34; float moss=vKind.y>0.?textureGrad(tA,vG*.17,gx,gy).a*.7+g2.r*.3:0., rock=vKind.w>0.?textureGrad(tA,vG*.1,gx*.5,gy*.5).b*.7+g2.g*.3:0., wide=texture2D(tC,vG*.016).a;
      high=dot(vKind,vec4(g1.r*.65+g2.r*.35,moss,g1.g*.5+g2.g*.5,rock)); float k=dot(vKind,vec4(.27,.3,.12,.22));
      rise=vec2(0.); if(uFine>.5&&dot(gx,gx)+dot(gy,gy)<.0006){vec4 ex=textureGrad(tB,vG*.2+gx,gx,gy)-g1,ey=textureGrad(tB,vG*.2+gy,gx,gy)-g1; rise=vec2(dot(vKind,vec4(ex.r,ex.r,ex.g,ex.g)),dot(vKind,vec4(ey.r,ey.r,ey.g,ey.g)));}
      diffuseColor.rgb*=(1.+(high-.5)*2.*k)*(.9+wide*.2);`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=bump(normal,rise,dot(vKind,vec4(.035,.05,.09,.13)));');
  }, 'earth');
}
// Clouds in the sky: lit from above, soft and mottled, tinted by the land.
function puffy() {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  m.onBeforeCompile = s => { s.uniforms.tC = { value: sheet[2] }; s.vertexShader = 'varying vec3 vN,vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vN=normal; vP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = 'varying vec3 vN,vP; uniform sampler2D tC;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float w=texture2D(tC,vP.xy*.021).a; diffuseColor.rgb*=.8+.2*smoothstep(-.7,.6,vN.y+(w-.5)*1.1); diffuseColor.rgb+=.1*w;'); };
  m.customProgramCacheKey = () => 'puffy'; return m;
}

// The sea: rolling ripples, brighter near the sand, with foam that slides up and down the beach.
function water(time, shore) {
  return bendy(new THREE.MeshStandardMaterial({ color: 0x25b6d6, roughness: 0.16, envMap: shine.env, envMapIntensity: 0.9 }), s => {
    Object.assign(s.uniforms, { tC: { value: sheet[2] }, uTime: time }); s.vertexShader = 'varying vec2 vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vG=position.xz;');
    s.fragmentShader = 'varying vec2 vG; uniform sampler2D tC; uniform float uTime; float high; vec2 rise;\n' + s.fragmentShader.replace('void main() {', BUMP + 'void main() {').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 a=vG*.05+vec2(uTime*.012,uTime*.02),b=vG*.083-vec2(uTime*.018,0.),dx=dFdx(vG),dy=dFdy(vG); high=texture2D(tC,a).a*.5+texture2D(tC,b).a*.5;
      rise=vec2(texture2D(tC,a+dx*.05).a*.5+texture2D(tC,b+dx*.083).a*.5,texture2D(tC,a+dy*.05).a*.5+texture2D(tC,b+dy*.083).a*.5)-high;
      float off=vG.x-${shore.toFixed(2)}, edge=off-sin(uTime*.9+vG.y*.15)*.55-(high-.5)*2.2; diffuseColor.rgb=mix(vec3(.42,.92,.86),diffuseColor.rgb,smoothstep(0.,14.,off));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),max(smoothstep(1.3,.2,abs(edge-.5)),smoothstep(.78,.9,high)*.55));`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=bump(normal,rise,.9);');
  }, 'sea' + shore.toFixed(2));
}
// Quick little ripples for a stream across the road.
function stream(time, colour) {
  return bendy(new THREE.MeshStandardMaterial({ color: colour, roughness: 0.18, envMap: shine.env, envMapIntensity: 0.7 }), s => {
    Object.assign(s.uniforms, { tC: { value: sheet[2] }, uTime: time }); s.vertexShader = 'varying vec2 vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vG=position.xz;');
    s.fragmentShader = 'varying vec2 vG; uniform sampler2D tC; uniform float uTime;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float w=texture2D(tC,vG*.09+vec2(uTime*.09,0.)).a*.6+texture2D(tC,vG*.17+vec2(uTime*.13,.4)).a*.4; diffuseColor.rgb*=.75+w*.6; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),smoothstep(.72,.86,w)*.7);');
  }, 'stream');
}
// A planet in the sky, with swirls of a second colour and a night side.
function globe(c1, c2) {
  const m = new THREE.MeshBasicMaterial({ color: c1, fog: false }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { tC: { value: sheet[2] }, uTwo: { value: C(c2) } }); s.vertexShader = 'varying vec3 vP,vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP=position; vW=mat3(modelMatrix)*normal;');
    s.fragmentShader = 'varying vec3 vP,vW; uniform sampler2D tC; uniform vec3 uTwo;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float w=texture2D(tC,vec2(vP.x+vP.z*.6,vP.y*1.7)*.24).a; diffuseColor.rgb=mix(diffuseColor.rgb,uTwo,smoothstep(.35,.65,w)); diffuseColor.rgb*=.3+.85*smoothstep(-.35,.8,dot(normalize(vW),normalize(vec3(-.5,.5,.7))));'); };
  m.customProgramCacheKey = () => 'globe'; return m;
}
// Draws the wall for a pose: bricks with a body-shaped hole, and a glowing outline to go over it.
const holes = {};
function hole(pose, colour) {
  return holes[pose + colour] ??= (() => {
    const P = POSES[pose], S = 640, T = 512, k = 118, ox = S / 2, oy = T - 6, at = (x, y) => [ox + x * k, oy - y * k], sheetOf = () => { const c = document.createElement('canvas'); c.width = S; c.height = T; return c; };
    const body = (x, w) => { // the outline of someone holding the pose, `w` metres fatter all round
      x.lineCap = x.lineJoin = 'round'; const line = (pts, r) => { x.lineWidth = (r + w) * 2 * k; x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...at(...p))); x.stroke(); }, [a, f] = P.arm;
      line([[0, 0.85], [0, 1.45]], 0.5); line([[0, 2.2], [0, 2.35]], 0.56);
      for (const s of [-1, 1]) { const e = [s * (0.5 + Math.sin(a) * 0.62), 1.5 - Math.cos(a) * 0.62], h = [e[0] + s * Math.sin(f) * 0.62, e[1] - Math.cos(f) * 0.62]; line([[s * 0.3, 1.5], e, h], 0.27); const [sp, up] = P.leg?.[s < 0 ? 0 : 1] || [0, 0], hx = s * 0.27; line(up ? [[hx, 0.75], [hx + s * 0.62, 0.62], [hx + s * 0.12, 0.3]] : [[hx, 0.75], [hx + s * Math.sin(sp) * 0.75, 0.1]], 0.27); }
    };
    const c = sheetOf(), x = c.getContext('2d'), css = q => '#' + C(colour).lerp(C(q > 0 ? 0xffffff : 0x2a1a4a), Math.abs(q)).getHexString();
    x.fillStyle = css(-0.35); x.beginPath(); x.roundRect(0, 0, S, T + 60, 46); x.fill(); x.save(); x.clip(); for (let r = 0; r < 9; r++) for (let i = -1; i < 7; i++) { x.fillStyle = css([0, 0.12, -0.08, 0.06, 0.2][(r * 3 + i * 7 + 14) % 5]); x.beginPath(); x.roundRect(i * 100 + (r % 2) * 50 + 4, r * 58 + 4, 92, 50, 12); x.fill(); x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.roundRect(i * 100 + (r % 2) * 50 + 12, r * 58 + 10, 76, 9, 5); x.fill(); } x.restore();
    x.strokeStyle = css(-0.6); body(x, 0.15); x.globalCompositeOperation = 'destination-out'; x.strokeStyle = '#000'; body(x, 0.04);
    const c2 = sheetOf(), y = c2.getContext('2d'); y.strokeStyle = '#ffffff'; body(y, 0.16); y.globalCompositeOperation = 'destination-out'; y.strokeStyle = '#000'; body(y, 0.05);
    const tex = q => { const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return t; }; return { face: tex(c), rim: tex(c2) };
  })();
}
