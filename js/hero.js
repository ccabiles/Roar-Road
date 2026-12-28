// The twelve characters. Built facing the player; turned round to run up the road.
import { THREE, mat, furry, mesh, ball, cyl, group, starGeo, clamp } from './kit.js';
import { blob, clay, noodle, nub as cone } from './clay.js';
const PI = Math.PI;
// arm = [upper angle, forearm angle], measured outward from hanging straight down. leg = [spread, lift] for left then right.
export const POSES = {
  idle: { arm: [0.35, 0.2] },
  airplane: { arm: [PI / 2, PI / 2], word: 'Airplane!', say: 'Be an airplane! Arms out wide!' },
  tree: { arm: [2.9, 3.05], word: 'Tall tree!', say: 'Be a tall tree! Reach up high!' },
  bunny: { arm: [2.0, 4.0], word: 'Hands on head!', say: 'Put your hands on your head!' },
  hero: { arm: [1.0, -0.75], word: 'Superhero!', say: 'Be a superhero! Hands on your hips!' },
  flamingo: { arm: [1.35, 1.6], leg: [[0, 0], [0, 1]], word: 'Flamingo!', say: 'Be a flamingo! Stand on one leg!' },
  star: { arm: [2.1, 2.2], leg: [[0.5, 0], [0.5, 0]], word: 'Big star!', say: 'Be a big star! Arms and legs out wide!' }
};
// The cast. `kind` chooses ears, tail and face; the colours do the rest.
export const CAST = [
  { id: 'pip', name: 'Pip', what: 'the dinosaur', kind: 'dino', skin: 0xff7a3d, belly: 0xffe2b0, trim: 0xffc928, scarf: 0x1d6fe0, card: '#bfe8ff' },
  { id: 'momo', name: 'Momo', what: 'the bunny', kind: 'bunny', skin: 0xfff4f2, belly: 0xffc4d4, trim: 0xff8fb0, scarf: 0x2fb7a0, card: '#ffd3df' },
  { id: 'kiki', name: 'Kiki', what: 'the cat', kind: 'cat', skin: 0x4c5a86, belly: 0xe9edff, trim: 0xffd23e, scarf: 0xff4d5e, card: '#ffe9a8' },
  { id: 'nova', name: 'Nova', what: 'the unicorn', kind: 'unicorn', skin: 0xc9a7ff, belly: 0xfbeeff, trim: 0xffc21a, scarf: 0xff6fb5, card: '#e3f7d2' },
  { id: 'bolt', name: 'Bolt', what: 'the robot', kind: 'robot', skin: 0x35c4c9, belly: 0xf4fbff, trim: 0xff5a36, scarf: 0xffc21a, card: '#ffd9c2' },
  { id: 'coco', name: 'Coco', what: 'the panda', kind: 'panda', skin: 0xffffff, belly: 0xffffff, trim: 0x33304a, limb: 0x33304a, scarf: 0x46b85a, card: '#d9d2ff' },
  { id: 'leo', name: 'Leo', what: 'the lion', kind: 'lion', skin: 0xffc65a, belly: 0xfff0cc, trim: 0xd9752e, scarf: 0x3f9b6a, card: '#cfeecb' },
  { id: 'pogo', name: 'Pogo', what: 'the penguin', kind: 'penguin', skin: 0x4a8fdc, belly: 0xffffff, trim: 0xffa02e, scarf: 0xff5a5a, card: '#d5f0ff' },
  { id: 'ruby', name: 'Ruby', what: 'the fox', kind: 'fox', skin: 0xe0523a, belly: 0xfff3e6, trim: 0x5a3034, limb: 0x6b3a3a, scarf: 0xffd04a, card: '#ffe3d0' },
  { id: 'ember', name: 'Ember', what: 'the dragon', kind: 'dragon', skin: 0x62cc78, belly: 0xfff0a8, trim: 0xff7fa8, scarf: 0x7a5cff, card: '#ffd9ea' },
  { id: 'stella', name: 'Stella', what: 'the astronaut', kind: 'astro', skin: 0xf4f6ff, belly: 0xdfe6fa, trim: 0xff8a3c, face: 0xb97a52, hair: 0x4a2a22, scarf: 0x4b7cf0, card: '#c9cffa' },
  { id: 'marina', name: 'Marina', what: 'the mermaid', kind: 'mermaid', skin: 0xb488f5, limb: 0xffcfa8, belly: 0xe3ccff, trim: 0x35c9b8, face: 0xffcfa8, hair: 0xff6f91, scarf: 0xffe9a0, card: '#c4f3ee' }
];
const RAINBOW = [0xff5a6e, 0xffa03a, 0xffdc3e, 0x57cf78, 0x4aa3ff];
export class Hero {
  constructor(c = CAST[0]) {
    this.c = c; const kind = c.kind, dragon = kind === 'dragon', dino = dragon || kind === 'dino', astro = kind === 'astro', fish = kind === 'mermaid', person = astro || fish, bot = kind === 'robot';
    const g = this.root = new THREE.Group(), b = this.body = new THREE.Group(); g.add(b);
    const hide = (q, o = {}) => bot ? mat(q, { roughness: 0.3, metalness: 0.2, tex: 'metal', ts: 0.55, amt: 0.2, bump: 0.02, ...o }) : dino ? mat(q, { roughness: 0.65, tex: 'scale', ts: 0.62, amt: 0.12, bump: 0.012, ...o }) : person ? mat(q, { roughness: 0.7, ...(astro ? { tex: 'knit', ts: 1.1, amt: 0.12, bump: 0.01 } : {}), ...o }) : furry(q, o);
    // skinned: one skin for the whole body, coloured from shape to shape
    const skinned = hide(0xffffff, { vertexColors: true }), sk = hide(c.skin), be = furry(c.belly, { amt: 0.22 }), sp = mat(c.trim, { roughness: 0.5 }), dark = mat(0x2a1a2e, { roughness: 0.25 }), white = mat(0xffffff, { roughness: 0.3 }), limb = c.limb ?? c.skin;
    const torso = bot ? [{ at: [0, 0.98, 0], box: [0.57, 0.56, 0.47], round: 0.36 }, { at: [0, 1.42, 0], r: [0.36, 0.26, 0.34], k: 0.2 }] : [{ at: [0, 0.9, 0], r: [0.59, 0.56, 0.53] }, { at: [0, 1.28, 0], r: [0.42, 0.42, 0.38], k: 0.35 }];
    for (const q of [-1, 1]) torso.push({ at: [q * 0.44, 1.28, 0.02], r: [0.2, 0.2, 0.19], k: 0.26, c: limb }, { at: [q * 0.27, 0.56, 0.01], r: [0.24, 0.24, 0.25], k: 0.22, c: limb });
    if (dino) torso.push({ at: [0, 0.68, -0.4], r: [0.33, 0.31, 0.32], k: 0.3 });
    b.add(clay(blob(torso, { color: c.skin, cell: 0.045, paint: bot ? [] : astro ? [{ at: [0, 0.62, 0], r: [2, 0.05, 0], c: c.trim, edge: 0.3, back: 1 }] : fish ? [{ at: [0, 1.1, 0], r: [0.17, 0.17, 0], c: c.belly, edge: 0.08 }, { at: [0, 0.42, 0], r: [2, 0.36, 0], c: c.trim, edge: 0.06, back: 1 }] : [{ at: [0, 0.93, 0], r: [0.4, 0.5, 0], c: c.belly }] }), skinned));
    if (bot) { b.add(clay(blob([{ at: [0, 1.0, 0.42], box: [0.36, 0.26, 0.1], round: 0.1 }], { cell: 0.04 }), mat(c.belly))); [-0.2, 0, 0.2].forEach((x, i) => b.add(mesh(ball, mat(RAINBOW[i], { emissive: RAINBOW[i], emissiveIntensity: 0.4 }), x, 1.02, 0.53, 0.075))); }
    const h = this.head = new THREE.Group(); h.position.set(0, 1.62, 0.04); b.add(h); this.eyes = []; this.flop = [];
    const eyeAt = (x, y, z, k = 1) => { for (const s of [-1, 1]) { h.add(mesh(ball, white, s * x, y, z, 0.175 * k, 0.205 * k, 0.13)); const e = mesh(ball, dark, s * (x - 0.015), y, z + 0.095, 0.1 * k, 0.13 * k, 0.06); h.add(e, mesh(ball, white, s * (x - 0.015) + 0.035, y + 0.055, z + 0.145, 0.036)); this.eyes.push(e); } };
    const cheeks = (y, z) => { for (const s of [-1, 1]) h.add(mesh(ball, mat(0xff9aa2), s * 0.46, y, z, 0.11, 0.075, 0.06)); };
    let my = 0.08, mz = 0.56;
    if (bot) {
      h.add(clay(blob([{ at: [0, 0.42, 0], box: [0.64, 0.52, 0.5], round: 0.4 }, { at: [0, 0.9, 0], r: [0.16, 0.1, 0.16], k: 0.16 }], { color: c.skin }), skinned), clay(blob([{ at: [0, 0.42, 0.4], box: [0.48, 0.34, 0.13], round: 0.13 }], { cell: 0.045 }), dark)); const lit = mat(0x8ffcff, { emissive: 0x5ff2ff, emissiveIntensity: 0.9 });
      for (const s of [-1, 1]) { const e = mesh(ball, lit, s * 0.23, 0.5, 0.52, 0.11, 0.13, 0.05); h.add(e, mesh(cyl, sp, s * 0.68, 0.42, 0, 0.17, 0.17, 0.17)); h.children.at(-1).rotation.z = PI / 2; this.eyes.push(e); }
      const an = new THREE.Group(); an.position.set(0, 0.9, 0); an.add(mesh(cyl, white, 0, 0.18, 0, 0.035, 0.36, 0.035), mesh(ball, mat(0xffc21a, { emissive: 0xffa000, emissiveIntensity: 0.6 }), 0, 0.42, 0, 0.13)); h.add(an); this.flop.push([an, 0, 0.12]); my = 0.24; mz = 0.52;
    } else if (dino) {
      h.add(clay(blob([{ at: [0, 0.38, -0.02], r: [0.61, 0.56, 0.55] }, { at: [0, 0.19, 0.34], r: [0.44, 0.31, 0.37], k: 0.3 }, ...[-1, 1].flatMap(q => [{ at: [q * 0.27, 0.56, 0.22], r: [0.2, 0.22, 0.17], k: 0.2 }, { at: [q * 0.1, 0.36, 0.62], r: [0.08, 0.06, 0.08], k: 0.12 }]), ...(dragon ? [-1, 1].map(q => ({ at: [q * 0.5, 0.5, -0.12], to: [q * 0.84, 0.72, -0.24], r: [0.15, 0.05], k: 0.16 })) : [])], { cell: 0.042, color: c.skin, paint: [{ at: [0, -0.02, 0.45], r: [0.46, 0.2, 0.5], c: c.belly, back: 1 }] }), skinned)); for (const s of [-1, 1]) h.add(mesh(ball, dark, s * 0.1, 0.365, 0.7, 0.03));
      eyeAt(0.27, 0.54, 0.45); cheeks(0.22, 0.4); my = 0.06; mz = 0.62;
      if (dragon) { for (const q of [-1, 1]) { const o = mesh(cone, mat(0xfff0cf, { roughness: 0.5 }), q * 0.3, 1.06, -0.12, 0.1, 0.46, 0.1); o.rotation.set(-0.35, 0, -q * 0.3); h.add(o); const w = clay(blob([{ at: [0, 0, 0], to: [q * 0.42, 0.26, -0.06], r: [0.09, 0.05] }, { at: [q * 0.22, 0.02, -0.03], r: [0.24, 0.14, 0.05], k: 0.12 }, { at: [q * 0.42, 0.06, -0.05], r: [0.13, 0.15, 0.045], k: 0.1 }], { cell: 0.04 }), sp); w.position.set(q * 0.3, 1.28, -0.46); w.rotation.y = q * 0.35; b.add(w); this.small = [...(this.small || []), w]; } }
      [[0.92, 0.1, 0.17, 0.25], [0.84, -0.26, 0.2, -0.35], [0.56, -0.52, 0.19, -0.95]].forEach(([y, z, s, q]) => { const o = mesh(cone, sp, 0, y, z, s * 0.8, s * 1.9, s * 0.8); o.rotation.x = q; h.add(o); });
      [[1.42, -0.46, 0.2, -1.1], [1.05, -0.58, 0.2, -1.5]].forEach(([y, z, s, q]) => { const o = mesh(cone, sp, 0, y, z, s * 0.8, s * 1.9, s * 0.8); o.rotation.x = q; b.add(o); });
    } else if (person) {
      const hair = furry(c.hair, { amt: 0.25, bump: 0.02 }), skull = [{ at: [0, 0.4, 0], r: [0.55, 0.53, 0.5] }, { at: [0, 0.18, 0.08], r: [0.42, 0.28, 0.4], k: 0.25 }, { at: [0, 0.3, 0.5], r: [0.06, 0.05, 0.07], k: 0.07 }]; for (const q of [-1, 1]) skull.push({ at: [q * 0.55, 0.34, 0], r: [0.09, 0.12, 0.07], k: 0.06 });
      h.add(clay(blob(skull, { cell: 0.042 }), mat(c.face, { roughness: 0.7 }))); eyeAt(0.22, 0.44, 0.41, 0.92); cheeks(0.23, 0.4); my = 0.1; mz = 0.46;
      const locks = [{ at: [0, 0.52, -0.13], r: [0.6, 0.54, 0.52] }, { at: [-0.2, 0.86, 0.22], r: [0.32, 0.17, 0.26], k: 0.12 }, { at: [0.26, 0.84, 0.2], r: [0.26, 0.16, 0.25], k: 0.1 }];
      if (fish) for (const q of [-1, 1]) locks.push({ at: [q * 0.5, 0.5, 0], to: [q * 0.58, -0.35, -0.12], r: [0.17, 0.13], k: 0.16 }, { at: [q * 0.58, -0.35, -0.12], to: [q * 0.48, -0.62, -0.02], r: [0.13, 0.05], k: 0.1 }, { at: [q * 0.24, 0, -0.42], to: [q * 0.24, -0.72, -0.46], r: [0.26, 0.12], k: 0.2 });
      else for (const q of [-1, 1]) locks.push({ at: [q * 0.42, 0.98, -0.16], r: [0.2, 0.2, 0.2], k: 0.06 });
      h.add(clay(blob(locks), hair));
      if (fish) { const o = mesh(starGeo, mat(0xffd84a, { roughness: 0.35, emissive: 0xffa000, emissiveIntensity: 0.25 }), 0.44, 0.84, 0.32, 0.42); o.rotation.set(-0.3, 0.6, -0.2); h.add(o); }
      else { const glass = mesh(ball, mat(0xd5ecff, { transparent: true, opacity: 0.27, roughness: 0.08, depthWrite: false }), 0, 0.46, 0, 0.87); glass.castShadow = glass.receiveShadow = false; const rim = mesh(new THREE.TorusGeometry(0.6, 0.1, 14, 36), sp, 0, -0.14, 0); rim.rotation.x = PI / 2; h.add(glass, rim); for (const q of [-1, 1]) { const o = mesh(ball, sp, q * 0.87, 0.44, 0, 0.09, 0.2, 0.2); h.add(o); } const shine = mesh(ball, mat(0xffffff, { transparent: true, opacity: 0.6, depthWrite: false }), -0.42, 0.98, 0.5, 0.16, 0.08, 0.05); shine.rotation.set(-0.5, -0.5, 0.6); shine.castShadow = false; h.add(shine); }
    } else {
      const uni = kind === 'unicorn', skull = [{ at: [0, 0.4, 0], r: [0.64, 0.57, 0.56] }, { at: [0, 0.14, 0.06], r: [0.5, 0.32, 0.46], k: 0.25 }, { at: [0, uni ? 0.14 : 0.17, 0.4], r: uni ? [0.38, 0.27, 0.34] : [0.27, 0.18, 0.22], k: 0.2, c: c.belly }];
      const bird = kind === 'penguin', fox = kind === 'fox', lion = kind === 'lion'; if (bird) skull.length = 2; if (fox) skull[2] = { at: [0, 0.16, 0.3], to: [0, 0.15, 0.66], r: [0.27, 0.1], k: 0.2, c: c.belly };
      if (lion) for (const q of [-1, 1]) skull.push({ at: [q * 0.44, 0.88, 0.02], r: [0.18, 0.18, 0.11], k: 0.1 });
      if (fox) for (const q of [-1, 1]) skull.push({ at: [q * 0.36, 0.7, -0.02], to: [q * 0.47, 1.2, -0.04], r: [0.22, 0.05], k: 0.2 });
      if (bird) skull.push({ at: [0, 0.9, -0.05], to: [0.06, 1.12, -0.12], r: [0.08, 0.04], k: 0.12 }, { at: [0, 0.9, -0.08], to: [-0.1, 1.06, -0.16], r: [0.07, 0.035], k: 0.1 });
      const extra = { fox: [-1, 1].flatMap(q => [{ at: [q * 0.46, 1.12, 0], r: [0.16, 0.13, 0], c: c.trim, back: 1 }, { at: [q * 0.38, 0.12, 0.3], r: [0.3, 0.24, 0.6], c: c.belly }]), penguin: [-1, 1].map(q => ({ at: [q * 0.2, 0.42, 0], r: [0.31, 0.36, 0], c: c.belly })).concat({ at: [0, 0.12, 0], r: [0.42, 0.28, 0], c: c.belly }), lion: [-1, 1].map(q => ({ at: [q * 0.44, 0.89, 0], r: [0.09, 0.09, 0], c: c.trim })) }[kind];
      if (!uni && !bird && !fox) for (const q of [-1, 1]) skull.push({ at: [q * 0.13, 0.17, 0.5], r: [0.15, 0.125, 0.12], k: 0.1, c: c.belly });
      if (kind === 'panda') for (const q of [-1, 1]) skull.push({ at: [q * 0.47, 0.84, -0.05], r: [0.22, 0.22, 0.15], k: 0.12, c: c.trim });
      if (kind === 'cat') for (const q of [-1, 1]) skull.push({ at: [q * 0.36, 0.72, -0.02], to: [q * 0.5, 1.13, -0.04], r: [0.2, 0.055], k: 0.22 });
      h.add(clay(blob(skull, { cell: 0.042, color: c.skin, paint: extra || (kind === 'cat' ? [-1, 1].map(q => ({ at: [q * 0.45, 0.94, 0], r: [0.085, 0.17, 0], c: c.trim })) : kind === 'panda' ? [-1, 1].map(q => ({ at: [q * 0.29, 0.45, 0.4], r: [0.24, 0.26, 0.4], c: c.trim })) : []) }), skinned)); cheeks(bird ? 0.2 : 0.24, 0.42); mz = uni ? 0.7 : bird ? 0.5 : fox ? 0.52 : 0.6; my = uni ? 0.04 : bird ? -0.02 : fox ? 0.0 : 0.1;
      if (bird) { h.add(clay(blob([{ at: [0, 0.25, 0.5], r: [0.17, 0.085, 0.2] }, { at: [0, 0.22, 0.62], r: [0.09, 0.06, 0.12], k: 0.08 }], { cell: 0.035 }), sp)); }
      if (lion) h.add(clay(blob([...Array(13)].map((_, i) => { const a = i / 13 * PI * 2; return { at: [Math.sin(a) * 0.62, 0.4 + Math.cos(a) * 0.58, -0.14], r: [0.25, 0.25, 0.27], k: 0.12 }; }).concat({ at: [0, 0.4, -0.3], r: [0.62, 0.6, 0.36], k: 0.2 }), { cell: 0.05 }), furry(c.trim, { amt: 0.45 })));
      eyeAt(0.26, 0.48, 0.44, kind === 'panda' ? 0.8 : 1);
      if (uni) for (const s of [-1, 1]) h.add(mesh(ball, sp, s * 0.13, 0.2, 0.73, 0.035)); else if (fox) h.add(mesh(ball, dark, 0, 0.19, 0.75, 0.085, 0.07, 0.07)); else if (!bird) h.add(mesh(ball, kind === 'panda' || lion ? dark : mat(0xff7f9f), 0, 0.29, 0.62, 0.085, 0.06, 0.06));
      for (const s of [-1, 1]) {
        const e = new THREE.Group();
        if (kind === 'bunny') { e.position.set(s * 0.26, 0.82, -0.02); e.add(clay(blob([{ at: [0, -0.02, 0], to: [0, 0.35, 0], r: [0.15, 0.17] }, { at: [0, 0.62, 0], r: [0.19, 0.5, 0.12], k: 0.2 }], { color: c.skin, paint: [{ at: [0, 0.58, 0], r: [0.095, 0.42, 0], c: c.trim }] }), skinned)); this.flop.push([e, -s * 0.2, 0.16]); }
        if (kind === 'cat') { for (const k of [-1, 1]) { const w = mesh(cyl, white, s * 0.58, 0.18 + k * 0.05, 0.5, 0.014, 0.42, 0.014); w.rotation.z = PI / 2 + k * s * 0.16; h.add(w); } }
        if (uni) { e.position.set(s * 0.42, 0.85, -0.02); e.add(clay(blob([{ at: [0, -0.06, 0], to: [0, 0.12, 0], r: [0.12, 0.13] }, { at: [0, 0.12, 0], to: [0, 0.3, 0], r: [0.13, 0.04], k: 0.1 }], { cell: 0.04, color: c.skin, paint: [{ at: [0, 0.12, 0], r: [0.06, 0.14, 0], c: c.belly }] }), skinned)); this.flop.push([e, -s * 0.35, 0.08]); }
        h.add(e);
      }
      if (uni) { const horn = mesh(cone, mat(0xffc21a, { emissive: 0xff9a00, emissiveIntensity: 0.35, roughness: 0.3 }), 0, 1.16, 0.24, 0.13, 0.62, 0.13); horn.rotation.x = 0.28; h.add(horn); h.add(clay(blob(RAINBOW.map((q, i) => { const a = i * 0.55 - 0.15; return { at: [(i % 2 - 0.5) * 0.1, 0.42 + Math.cos(a) * 0.55, -Math.sin(a) * 0.56 - 0.05], r: [0.24, 0.23, 0.22], c: q, k: 0.14 }; })), furry(0xffffff, { vertexColors: true }))); }
    }
    this.mouth = mesh(ball, bot ? mat(0x8ffcff, { emissive: 0x5ff2ff, emissiveIntensity: 0.9 }) : mat(0x8c2140), 0, my, mz, 0.15, 0.045, bot ? 0.04 : 0.1); this.mouthDepth = bot ? 0.04 : 0.1; h.add(this.mouth);
    // tail
    const chain = (n, place) => { const all = []; for (let i = 0; i < n; i++) { const t = new THREE.Bone(); t.position.set(...place(i)); (all.at(-1) || b).add(t); all.push(t); } return all; }, V = (x, y, z) => new THREE.Vector3(x, y, z);
    this.tail = dino || ['cat', 'unicorn', 'lion', 'fox'].includes(kind) ? chain(4, i => i ? [0, kind === 'fox' ? 0.07 : 0.02, kind === 'cat' || kind === 'lion' ? -0.24 : -0.27] : [0, 0.68, dino ? -0.42 : -0.46]) : [];
    if (dino) { noodle(b, this.tail, V(0, 0.03, -0.24), t => 0.31 - 0.25 * t ** 0.9, skinned, { color: () => c.skin, soft: 0.14 }); this.tail.forEach((t, i) => { if (i) { const q = [0, 0.27, 0.2, 0.135][i], o = mesh(cone, sp, 0, q, -0.06, 0.09, 0.26, 0.09); o.rotation.x = -0.3; t.add(o); } }); }
    if (kind === 'cat') noodle(b, this.tail, V(0, 0, -0.24), t => 0.115 + 0.035 * t, skinned, { color: t => t > 0.8 ? c.belly : c.skin, soft: 0.12 });
    if (kind === 'lion') { noodle(b, this.tail, V(0, 0, -0.24), () => 0.085, skinned, { color: () => c.skin, soft: 0.12 }); this.tail[3].add(mesh(ball, furry(c.trim, { amt: 0.45 }), 0, 0, -0.28, 0.18, 0.18, 0.24)); }
    if (kind === 'fox') noodle(b, this.tail, V(0, 0.05, -0.3), t => 0.12 + 0.2 * Math.sin(Math.min(1, t * 1.05) ** 1.2 * PI) - 0.05 * t, skinned, { color: t => t > 0.72 ? c.belly : c.skin, soft: 0.14, rings: 28 });
    if (kind === 'unicorn') noodle(b, this.tail, V(0, 0, -0.26), t => 0.13 + 0.12 * Math.sin(Math.min(1, t * 1.15) * PI) - 0.07 * t, furry(0xffffff, { vertexColors: true }), { color: t => RAINBOW[Math.min(4, Math.floor(t * 5))], soft: 0.13 });
    if (kind === 'bunny' || kind === 'panda' || kind === 'penguin') { const t = new THREE.Bone(); t.position.set(0, 0.68, -0.5); t.add(mesh(ball, kind === 'panda' ? furry(c.trim) : sk, 0, 0, -0.04, 0.21, 0.21, 0.2)); b.add(t); this.tail.push(t); }
    if (astro) b.add(clay(blob([{ at: [0, 1.05, -0.56], box: [0.4, 0.46, 0.2], round: 0.17 }]), mat(0xcfd8f0, { roughness: 0.6 })), mesh(ball, mat(0xff5a5a, { emissive: 0xff3030, emissiveIntensity: 0.4 }), -0.14, 1.02, 0.52, 0.055), mesh(ball, mat(0x5fd36a, { emissive: 0x30c040, emissiveIntensity: 0.4 }), 0.02, 1.02, 0.535, 0.055), mesh(ball, mat(0x5aa8ff, { emissive: 0x2070ff, emissiveIntensity: 0.4 }), 0.18, 1.02, 0.52, 0.055));
    if (bot) for (const s of [-1, 1]) b.add(mesh(cyl, sp, s * 0.24, 1.05, -0.56, 0.18, 0.62, 0.18), mesh(cone, white, s * 0.24, 1.48, -0.56, 0.18, 0.26, 0.18));
    // scarf
    this.scarf = [];
    if (fish) for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; b.add(mesh(ball, mat(0xfffaf0, { roughness: 0.2 }), Math.sin(a) * 0.4, 1.5 - Math.cos(a) * 0.05, Math.cos(a) * 0.37 + 0.02, 0.068)); }
    else if (!astro) {
    const sc = mat(c.scarf, { roughness: 0.95, tex: 'knit', ts: 1.3, amt: 0.5, bump: 0.02 }), ring = mesh(new THREE.TorusGeometry(0.38, 0.12, 12, 28), sc, 0, 1.52, 0.02); ring.rotation.x = PI / 2; b.add(ring);
    this.scarf = chain(3, i => i ? [0, 0, -0.3] : [0.2, 1.54, -0.34]); noodle(b, this.scarf, V(0, 0, -0.26), () => 0.13, mat(c.scarf, { roughness: 0.95, tex: 'knit', ts: 1.3, amt: 0.4, bump: 0.02, vertexColors: true }), { flat: 0.34, soft: 0.14 });
    }
    // arms and legs
    this.arms = [-1, 1].map(s => {
      const up = new THREE.Bone(), fore = new THREE.Bone(); up.position.set(s * (bot ? 0.55 : 0.47), 1.3, 0.04); fore.position.y = -0.44; up.add(fore); b.add(up); // a soft arm that swells into a round hand
      noodle(b, [up, fore], V(0, -0.42, 0), t => t < 0.62 ? 0.15 - 0.032 * Math.sin(t / 0.62 * PI / 2) : 0.118 + 0.052 * Math.sin((t - 0.62) / 0.38 * PI / 2), skinned, { color: t => (bot || astro) && t > 0.72 ? c.trim : limb, soft: 0.17, rings: 26, flat: kind === 'penguin' ? 0.55 : 1 }); const thumb = mesh(ball, bot || astro ? sp : hide(limb), -s * 0.1, -0.36, 0.09, 0.075, 0.09, 0.075); fore.add(thumb); return { s, up, fore, a: 0.35, f: 0.2 };
    });
    this.legs = [-1, 1].map(s => {
      const up = new THREE.Bone(), fore = new THREE.Bone(); up.position.set(s * 0.27, 0.62, 0); fore.position.y = -0.27; up.add(fore); g.add(up); if (fish) return { s, up, fore, spread: 0, lift: 0 };
      noodle(g, [up, fore], V(0, -0.2, 0), t => 0.21 - 0.045 * t, skinned, { color: () => limb, soft: 0.13 });
      fore.add(clay(blob([{ at: [0, -0.24, 0.1], r: [0.2, 0.13, 0.27] }, { at: [0, -0.17, 0], r: [0.17, 0.14, 0.17], k: 0.14 }], { cell: 0.045 }), sp)); return { s, up, fore, spread: 0, lift: 0 };
    });
    if (fish) { // one swishing tail in place of legs
      const up = new THREE.Bone(), mid = new THREE.Bone(), low = new THREE.Bone(); up.position.set(0, 0.6, 0); mid.position.set(0, -0.2, 0); low.position.set(0, -0.18, 0); up.add(mid); mid.add(low); g.add(up); const scales = mat(0xffffff, { roughness: 0.45, tex: 'scale', ts: 0.8, amt: 0.3, bump: 0.03, vertexColors: true });
      noodle(g, [up, mid, low], V(0, -0.12, 0), t => 0.5 - 0.36 * t ** 0.8, scales, { color: () => c.trim, soft: 0.09 });
      const fluke = clay(blob([{ at: [0, -0.06, 0], r: [0.14, 0.14, 0.12] }, ...[-1, 1].flatMap(q => [{ at: [q * 0.08, -0.08, 0.04], to: [q * 0.44, -0.1, 0.12], r: [0.13, 0.11], k: 0.16 }, { at: [q * 0.44, -0.1, 0.12], to: [q * 0.6, 0.06, 0.06], r: [0.11, 0.04], k: 0.08 }])], { cell: 0.04 }), mat(0x7fe6d6, { roughness: 0.5 })); low.add(fluke); this.fin = [up, mid, low];
    }
    // wings, folded away until it is time to fly
    this.wings = [-1, 1].map(s => {
      const w = new THREE.Group(); w.position.set(s * 0.22, 1.32, -0.42); [[0.55, 0.2, 0.62, 0.3], [0.95, 0.02, 0.6, 0.25], [0.6, -0.22, 0.5, 0.22], [0.3, -0.36, 0.34, 0.18]].forEach(([x, y, l, q], i) => { const f = mesh(ball, i % 2 ? sp : white, s * x, y, -i * 0.03, l, q, 0.07); f.rotation.z = s * (0.25 - i * 0.22); w.add(f); }); w.scale.setScalar(0.001); w.visible = false; b.add(w); return { s, w, k: 0 };
    });
    // the winner's crown
    const gold = mat(0xffc21a, { emissive: 0xff9a00, emissiveIntensity: 0.4, roughness: 0.25 }), cr = this.crown = group(mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.2, 24, 1, true), mat(0xffc21a, { emissive: 0xff9a00, emissiveIntensity: 0.4, side: THREE.DoubleSide }), 0, 0, 0));
    for (let i = 0; i < 6; i++) cr.add(mesh(cone, gold, Math.sin(i * PI / 3) * 0.4, 0.22, Math.cos(i * PI / 3) * 0.4, 0.1, 0.3, 0.1)); cr.position.set(0, 1.0, 0); cr.visible = false; h.add(cr);
    this.phase = 0; this.turn = PI; this.squash = 0; this.crouch = 0; this.blink = 2; this.open = 0; this.wave = 0;
  }
  // o.fly: wings out, 0..1 how hard they beat
  // o: {speed, air 0..1, duck, face (radians), pose name, live arms, roar, tiptoe}
  update(dt, t, o) {
    const k = 1 - Math.exp(-dt * 12), run = clamp(o.speed / 9), P = POSES[o.pose] || null, flying = o.fly !== undefined, moving = o.speed > 0.3 && !o.air && !flying;
    this.phase += dt * (o.tiptoe ? 5 : 6 + o.speed * 0.9) * (moving ? 1 : 0);
    this.turn += (((o.face ?? PI) - this.turn)) * (1 - Math.exp(-dt * 7)); this.twirl = Math.max(0, (this.twirl || 0) - dt * 1.5); this.root.rotation.y = this.turn + this.twirl * this.twirl * PI * 4;
    this.crouch += ((o.duck ? 1 : 0) - this.crouch) * (1 - Math.exp(-dt * 14)); this.squash += (0 - this.squash) * (1 - Math.exp(-dt * 9));
    const w = Math.sin(this.phase), bob = moving ? Math.abs(w) * (o.tiptoe ? 0.05 : 0.09 + run * 0.07) : Math.sin(t * 2.4) * 0.018, c = this.crouch;
    this.body.position.y = bob - c * 0.36; this.body.scale.set(1 + c * 0.12 + this.squash * 0.2, 1 - c * 0.3 - this.squash * 0.25, 1 + c * 0.12 + this.squash * 0.2);
    this.body.rotation.x = c * 0.35 + (flying ? 0.45 : moving && !P ? run * 0.2 : 0); this.body.rotation.z = -(o.lean || 0) * 0.22;
    this.head.rotation.x = -c * 0.3 - (o.roar ? 0.35 : 0) + (o.look || 0); this.head.rotation.z = moving ? w * 0.05 : Math.sin(t * 1.3) * 0.05;
    if (o.groove) { const q = o.groove, m = Math.sin(t * 6.5); this.body.position.y += Math.abs(m) * 0.16 * q; this.body.rotation.z += m * 0.2 * q; this.head.rotation.z -= m * 0.22 * q; this.body.rotation.y = Math.sin(t * 3.25) * 0.35 * q; } else this.body.rotation.y *= 0.8;
    this.arms.forEach((A, i) => {
      let a = 0.35, f = 0.25, sw = moving ? w * A.s * (0.5 + run * 0.6) : 0, bendx = moving && !o.tiptoe ? -0.9 * run - 0.3 : 0;
      if (flying) { a = f = 1.5 + Math.sin(t * 11) * (0.12 + o.fly * 0.7); sw = bendx = 0; }
      if (o.air) { a = 2.5; f = 2.7; sw = 0; bendx = 0; }
      if (o.tiptoe) { a = 0.9; f = 1.6 + w * 0.2; sw = 0; }
      const L = o.live?.[o.face === 0 ? 1 - i : i]; if (L && L.ok && !o.air && (L.up > 0.75 || L.fore > 1.2 || L.fore < -0.5)) { a = clamp(L.up, 0, 3.1); f = L.fore < -1.5 ? L.fore + 2 * PI : L.fore; sw = bendx = 0; }
      if (P) { a = P.arm[0]; f = P.arm[1]; sw = bendx = 0; if (o.pose === 'airplane') a = f += Math.sin(t * 3) * 0.12 * A.s; }
      if (o.groove && !L?.ok) { a = 1.4 + Math.sin(t * 6.5 + i * PI) * 0.9; f = a + 0.7; sw = bendx = 0; }
      if (o.wave && A.s > 0) { a = 2.2; f = 2.7 + Math.sin(t * 9) * 0.45; }
      if (this.toss > 0 && A.s > 0) { const q = 1 - this.toss / 0.4; a = q < 0.35 ? 2.9 : 2.9 - (q - 0.35) * 3; f = a + (q < 0.35 ? 0.7 : -0.1); bendx = 0; sw = q < 0.35 ? 0.5 : -1.3; }
      if (o.cheer) { a = 2.6 + Math.sin(t * 10 + i) * 0.25; f = a; }
      A.a += (a - A.a) * k; A.f += (f - A.f) * k; A.up.rotation.set(-sw, 0, A.s * A.a); A.fore.rotation.set(bendx, 0, A.s * (A.f - A.a));
    });
    this.legs.forEach((L, i) => {
      const q = P?.leg?.[i] || [0, 0], s = Math.sin(this.phase + (L.s > 0 ? PI : 0));
      L.spread += (q[0] - L.spread) * k; L.lift += (q[1] - L.lift) * k;
      const sw = moving ? s * (o.tiptoe ? 0.4 : 0.55 + run * 0.45) : o.air ? -0.7 : flying ? 0.55 + Math.sin(t * 5 + i * 2) * 0.12 : 0;
      L.up.rotation.set(sw - L.lift * 1.35 - c * 0.7, 0, L.s * L.spread); L.fore.rotation.x = (moving ? Math.max(0, Math.cos(this.phase + (L.s > 0 ? PI : 0))) * -1 : 0) * -0.9 + L.lift * 1.7 + (o.air ? 1 : 0) + c * 0.9;
      L.up.position.y = 0.62 - c * 0.16 + (moving ? Math.max(0, s) * 0.06 : 0);
    });
    if (this.fin) { const [u, m, l] = this.fin, q = moving ? 0.35 + run * 0.35 : 0.08, a = moving ? this.phase : t * 2; u.position.y = 0.6 - c * 0.2 + (moving ? Math.abs(w) * 0.14 : 0); this.body.position.y += moving ? Math.abs(w) * 0.08 : 0; u.rotation.x = Math.sin(a) * q + (o.air || flying ? 0.5 : 0); m.rotation.x = Math.sin(a - 0.8) * q + c * 0.5; l.rotation.x = Math.sin(a - 1.6) * q * 1.3; u.rotation.z = Math.sin(t * 1.7) * 0.04; }
    this.small?.forEach((q, i) => { q.visible = !flying; q.rotation.z = (i ? -1 : 1) * (0.1 + Math.sin(t * 5) * 0.12); });
    this.toss = Math.max(0, (this.toss || 0) - dt);
    this.wings.forEach(w => { w.k += ((flying ? 1 : 0) - w.k) * (1 - Math.exp(-dt * 9)); w.w.visible = w.k > 0.02; w.w.scale.setScalar(Math.max(0.001, w.k * 1.25)); w.w.rotation.z = w.s * (flying ? this.arms[0].a - 1.35 : -0.6); });
    this.tail.forEach((s, i) => { s.rotation.y = Math.sin(t * (o.cheer ? 12 : 4) + this.phase * 0.5 - i * 0.7) * 0.2; s.rotation.x = 0.08 + (o.air ? 0.2 : 0); });
    this.scarf.forEach((s, i) => { s.rotation.x = (i ? 0 : -0.75 + run * 0.7) + Math.sin(t * 9 - i) * 0.1 * (0.3 + run); s.rotation.y = Math.sin(t * 6 - i) * 0.15 * run; });
    this.blink -= dt; if (this.blink < -0.12) this.blink = 2 + Math.random() * 3; this.eyes.forEach(e => e.scale.y = this.blink < 0 ? 0.015 : 0.13);
    this.flop.forEach(([e, z, k], i) => { e.rotation.z = z + Math.sin(t * 3 + i) * k * 0.4; e.rotation.x = -run * k * 2.2 - bob * k * 9 + (o.air ? k : 0); });
    this.open += ((o.roar ? 1 : o.cheer || o.wave || o.pose ? 0.55 : 0) - this.open) * k; this.mouth.scale.set(0.15 + this.open * 0.07, 0.045 + this.open * 0.13, this.mouthDepth);
  }
}
