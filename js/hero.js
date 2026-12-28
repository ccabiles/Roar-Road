// The six characters. Built facing the player; turned round to run up the road.
import { THREE, mat, furry, mesh, ball, cone, cyl, pill, group, RoundBox, clamp } from './kit.js';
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
  { id: 'coco', name: 'Coco', what: 'the panda', kind: 'panda', skin: 0xffffff, belly: 0xffffff, trim: 0x33304a, limb: 0x33304a, scarf: 0x46b85a, card: '#d9d2ff' }
];
const RAINBOW = [0xff5a6e, 0xffa03a, 0xffdc3e, 0x57cf78, 0x4aa3ff];
export class Hero {
  constructor(c = CAST[0]) {
    this.c = c; const kind = c.kind, dino = kind === 'dino', bot = kind === 'robot';
    const g = this.root = new THREE.Group(), b = this.body = new THREE.Group(); g.add(b);
    const hide = q => bot ? mat(q, { roughness: 0.3, metalness: 0.25, tex: 'metal', ts: 0.55, amt: 0.3, bump: 0.02 }) : dino ? mat(q, { roughness: 0.6, tex: 'scale', ts: 0.62, amt: 0.13, bump: 0.012 }) : furry(q), sk = hide(c.skin), be = bot ? mat(c.belly) : dino ? mat(c.belly, { tex: 'grain', ts: 1.1, amt: 0.14, bump: 0.02 }) : furry(c.belly, { amt: 0.22 }), sp = mat(c.trim, { roughness: 0.5 }), li = hide(c.limb ?? c.skin), dark = mat(0x2a1a2e, { roughness: 0.25 }), white = mat(0xffffff, { roughness: 0.3 });
    if (bot) { b.add(mesh(new RoundBox(1.12, 1.1, 0.92), sk, 0, 1.0, 0), mesh(new RoundBox(0.72, 0.52, 0.2), be, 0, 1.0, 0.42)); [-0.2, 0, 0.2].forEach((x, i) => b.add(mesh(ball, mat(RAINBOW[i], { emissive: RAINBOW[i], emissiveIntensity: 0.4 }), x, 1.02, 0.54, 0.075))); }
    else b.add(mesh(ball, sk, 0, 0.98, 0, 0.6, 0.66, 0.54), mesh(ball, be, 0, 0.94, 0.13, 0.47, 0.54, 0.46));
    const h = this.head = new THREE.Group(); h.position.set(0, 1.62, 0.04); b.add(h); this.eyes = []; this.flop = [];
    const eyeAt = (x, y, z, k = 1) => { for (const s of [-1, 1]) { h.add(mesh(ball, white, s * x, y, z, 0.175 * k, 0.205 * k, 0.13)); const e = mesh(ball, dark, s * (x - 0.015), y, z + 0.095, 0.1 * k, 0.13 * k, 0.06); h.add(e, mesh(ball, white, s * (x - 0.015) + 0.035, y + 0.055, z + 0.145, 0.036)); this.eyes.push(e); } };
    const cheeks = (y, z) => { for (const s of [-1, 1]) h.add(mesh(ball, mat(0xff9aa2), s * 0.46, y, z, 0.11, 0.075, 0.06)); };
    let my = 0.08, mz = 0.56;
    if (bot) {
      h.add(mesh(new RoundBox(1.24, 0.98, 0.95), sk, 0, 0.42, 0), mesh(new RoundBox(0.98, 0.68, 0.16), dark, 0, 0.42, 0.44)); const lit = mat(0x8ffcff, { emissive: 0x5ff2ff, emissiveIntensity: 0.9 });
      for (const s of [-1, 1]) { const e = mesh(ball, lit, s * 0.23, 0.5, 0.52, 0.11, 0.13, 0.05); h.add(e, mesh(cyl, sp, s * 0.68, 0.42, 0, 0.17, 0.17, 0.17)); h.children.at(-1).rotation.z = PI / 2; this.eyes.push(e); }
      const an = new THREE.Group(); an.position.set(0, 0.9, 0); an.add(mesh(cyl, white, 0, 0.18, 0, 0.035, 0.36, 0.035), mesh(ball, mat(0xffc21a, { emissive: 0xffa000, emissiveIntensity: 0.6 }), 0, 0.42, 0, 0.13)); h.add(an); this.flop.push([an, 0, 0.12]); my = 0.24; mz = 0.52;
    } else if (dino) {
      h.add(mesh(ball, sk, 0, 0.36, 0, 0.62, 0.56, 0.56), mesh(ball, sk, 0, 0.2, 0.34, 0.45, 0.32, 0.38), mesh(ball, be, 0, 0.08, 0.36, 0.37, 0.2, 0.35)); for (const s of [-1, 1]) h.add(mesh(ball, dark, s * 0.1, 0.32, 0.69, 0.032));
      eyeAt(0.27, 0.52, 0.38); cheeks(0.22, 0.36); my = 0.06; mz = 0.62;
      [[0.92, 0.1, 0.17, 0.25], [0.84, -0.26, 0.2, -0.35], [0.56, -0.52, 0.19, -0.95]].forEach(([y, z, s, q]) => { const o = mesh(cone, sp, 0, y, z, s * 0.8, s * 1.9, s * 0.8); o.rotation.x = q; h.add(o); });
      [[1.42, -0.46, 0.2, -1.1], [1.05, -0.58, 0.2, -1.5]].forEach(([y, z, s, q]) => { const o = mesh(cone, sp, 0, y, z, s * 0.8, s * 1.9, s * 0.8); o.rotation.x = q; b.add(o); });
    } else {
      h.add(mesh(ball, sk, 0, 0.38, 0, 0.66, 0.58, 0.58)); const uni = kind === 'unicorn';
      h.add(mesh(ball, be, 0, uni ? 0.14 : 0.18, 0.4, uni ? 0.4 : 0.3, uni ? 0.28 : 0.2, uni ? 0.36 : 0.24)); cheeks(0.24, 0.42); mz = uni ? 0.7 : 0.6; my = uni ? 0.04 : 0.1;
      if (kind === 'panda') for (const s of [-1, 1]) { const e = mesh(ball, sp, s * 0.28, 0.46, 0.4, 0.24, 0.27, 0.13); e.rotation.z = s * 0.5; h.add(e); }
      eyeAt(0.26, 0.48, 0.45, kind === 'panda' ? 0.8 : 1);
      if (uni) for (const s of [-1, 1]) h.add(mesh(ball, sp, s * 0.13, 0.2, 0.73, 0.035)); else h.add(mesh(ball, kind === 'panda' ? dark : mat(0xff7f9f), 0, 0.29, 0.62, 0.085, 0.06, 0.06));
      for (const s of [-1, 1]) {
        const e = new THREE.Group();
        if (kind === 'bunny') { e.position.set(s * 0.26, 0.82, -0.02); e.add(mesh(ball, sk, 0, 0.5, 0, 0.17, 0.62, 0.12), mesh(ball, sp, 0, 0.5, 0.06, 0.1, 0.48, 0.09)); this.flop.push([e, -s * 0.2, 0.16]); }
        if (kind === 'cat') { e.position.set(s * 0.4, 0.8, 0); e.add(mesh(cone, sk, 0, 0.14, 0, 0.24, 0.5, 0.17), mesh(cone, sp, 0, 0.12, 0.07, 0.15, 0.34, 0.12)); this.flop.push([e, -s * 0.3, 0.05]); for (const k of [-1, 1]) { const w = mesh(cyl, white, s * 0.58, 0.18 + k * 0.05, 0.5, 0.014, 0.42, 0.014); w.rotation.z = PI / 2 + k * s * 0.16; h.add(w); } }
        if (kind === 'panda') { e.position.set(s * 0.48, 0.82, -0.05); e.add(mesh(ball, sp, 0, 0.06, 0, 0.22, 0.22, 0.14)); this.flop.push([e, 0, 0.04]); }
        if (uni) { e.position.set(s * 0.42, 0.85, -0.02); e.add(mesh(cone, sk, 0, 0.1, 0, 0.14, 0.36, 0.1)); this.flop.push([e, -s * 0.35, 0.08]); }
        h.add(e);
      }
      if (uni) { const horn = mesh(cone, mat(0xffc21a, { emissive: 0xff9a00, emissiveIntensity: 0.35, roughness: 0.3 }), 0, 1.16, 0.24, 0.13, 0.62, 0.13); horn.rotation.x = 0.28; h.add(horn); RAINBOW.forEach((q, i) => { const a = i * 0.55 - 0.15; h.add(mesh(ball, q, (i % 2 - 0.5) * 0.12, 0.42 + Math.cos(a) * 0.55, -Math.sin(a) * 0.56 - 0.05, 0.25, 0.23, 0.2)); }); }
    }
    this.mouth = mesh(ball, bot ? mat(0x8ffcff, { emissive: 0x5ff2ff, emissiveIntensity: 0.9 }) : mat(0x8c2140), 0, my, mz, 0.15, 0.045, bot ? 0.04 : 0.1); this.mouthDepth = bot ? 0.04 : 0.1; h.add(this.mouth);
    // tail
    let at = b; this.tail = []; const fat = dino ? [0.36, 0.285, 0.21, 0.135] : kind === 'cat' ? [0.13, 0.12, 0.12, 0.14] : kind === 'unicorn' ? [0.2, 0.22, 0.2, 0.15] : bot ? [] : [0.23];
    fat.forEach((q, i) => {
      const t = new THREE.Group(); t.position.set(0, i ? 0.02 : 0.68, i ? (kind === 'cat' ? -0.22 : -0.27) : dino ? -0.36 : -0.52);
      t.add(mesh(ball, kind === 'unicorn' ? RAINBOW[i] : kind === 'panda' ? sp : kind === 'cat' && i === 3 ? be : sk, 0, 0, -0.08, q, q, q * (kind === 'cat' ? 1.4 : 1.15)));
      if (dino && i > 0) { const o = mesh(cone, sp, 0, q * 1.15, -0.1, 0.09, 0.24, 0.09); o.rotation.x = -0.3; t.add(o); }
      at.add(t); at = t; this.tail.push(t);
    });
    if (bot) for (const s of [-1, 1]) b.add(mesh(cyl, sp, s * 0.24, 1.05, -0.56, 0.18, 0.62, 0.18), mesh(cone, white, s * 0.24, 1.48, -0.56, 0.18, 0.26, 0.18));
    // scarf
    const sc = mat(c.scarf, { roughness: 0.95, tex: 'knit', ts: 1.3, amt: 0.5, bump: 0.02 }), ring = mesh(new THREE.TorusGeometry(0.38, 0.12, 12, 28), sc, 0, 1.52, 0.02); ring.rotation.x = PI / 2; b.add(ring);
    this.scarf = []; at = b;
    for (let i = 0; i < 3; i++) { const t = new THREE.Group(); t.position.set(i ? 0 : 0.2, i ? 0 : 1.54, i ? -0.3 : -0.34); t.add(mesh(new THREE.BoxGeometry(0.24, 0.07, 0.32), sc, 0, 0, -0.15)); at.add(t); at = t; this.scarf.push(t); }
    // arms and legs
    this.arms = [-1, 1].map(s => {
      const up = new THREE.Group(), fore = new THREE.Group(); up.position.set(s * (bot ? 0.62 : 0.52), 1.3, 0.04); up.add(mesh(pill(0.125, 0.3), li, 0, -0.2, 0)); fore.position.y = -0.42;
      fore.add(mesh(pill(0.115, 0.24), li, 0, -0.17, 0), mesh(ball, bot ? sp : li, 0, -0.4, 0, 0.165)); up.add(fore); b.add(up); return { s, up, fore, a: 0.35, f: 0.2 };
    });
    this.legs = [-1, 1].map(s => {
      const up = new THREE.Group(), fore = new THREE.Group(); up.position.set(s * 0.28, 0.62, 0); up.add(mesh(pill(0.18, 0.12), li, 0, -0.12, 0)); fore.position.y = -0.27;
      fore.add(mesh(pill(0.15, 0.08), li, 0, -0.08, 0), mesh(ball, sp, 0, -0.24, 0.08, 0.2, 0.13, 0.28)); up.add(fore); g.add(up); return { s, up, fore, spread: 0, lift: 0 };
    });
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
    this.toss = Math.max(0, (this.toss || 0) - dt);
    this.wings.forEach(w => { w.k += ((flying ? 1 : 0) - w.k) * (1 - Math.exp(-dt * 9)); w.w.visible = w.k > 0.02; w.w.scale.setScalar(Math.max(0.001, w.k * 1.25)); w.w.rotation.z = w.s * (flying ? this.arms[0].a - 1.35 : -0.6); });
    this.tail.forEach((s, i) => { s.rotation.y = Math.sin(t * (o.cheer ? 12 : 4) + this.phase * 0.5 - i * 0.7) * 0.2; s.rotation.x = 0.08 + (o.air ? 0.2 : 0); });
    this.scarf.forEach((s, i) => { s.rotation.x = (i ? 0 : -0.75 + run * 0.7) + Math.sin(t * 9 - i) * 0.1 * (0.3 + run); s.rotation.y = Math.sin(t * 6 - i) * 0.15 * run; });
    this.blink -= dt; if (this.blink < -0.12) this.blink = 2 + Math.random() * 3; this.eyes.forEach(e => e.scale.y = this.blink < 0 ? 0.015 : 0.13);
    this.flop.forEach(([e, z, k], i) => { e.rotation.z = z + Math.sin(t * 3 + i) * k * 0.4; e.rotation.x = -run * k * 2.2 - bob * k * 9 + (o.air ? k : 0); });
    this.open += ((o.roar ? 1 : o.cheer || o.wave || o.pose ? 0.55 : 0) - this.open) * k; this.mouth.scale.set(0.15 + this.open * 0.07, 0.045 + this.open * 0.13, this.mouthDepth);
  }
}
