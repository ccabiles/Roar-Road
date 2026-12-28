// The music: an original tune for each land, one for the bosses (in each land's own key and instrument) and one for the party. All played live by small synthesisers.
const hz = n => 440 * 2 ** ((n - 69) / 12), MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], DORIAN = [0, 2, 3, 5, 7, 9, 10], MIXO = [0, 2, 4, 5, 7, 9, 10], LYDIAN = [0, 2, 4, 6, 7, 9, 11];
const note = (T, d) => T.key + T.scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
// Tunes are written in steps of the scale, one entry per half beat: a number is a note, - holds it, . is a rest.
const tune = s => s.split('|').map(b => b.trim().split(/\s+/).map((x, i, a) => { if (x === '.' || x === '-') return null; let n = 1; while (a[i + n] === '-') n++; return [+x, n]; }));
export const THEMES = {
  0: { name: 'Blossom Valley', key: 60, scale: MAJOR, bpm: 112, beat: 8, swing: 0.1, lead: 'whistle', comp: 'pluck', drums: 'soft', a: [0, 4, 5, 3], b: [3, 0, 4, 0], A: tune('4 - 2 4 5 - 4 . | 6 - 4 6 8 - 6 . | 7 - 9 7 5 - 7 . | 5 4 3 5 4 - - .'), B: tune('7 - 7 5 7 8 9 - | 9 - 7 - 4 - . . | 8 - 8 6 8 9 8 - | 7 - - - . 4 5 6') },
  1: { name: 'Glowing Woods', key: 57, scale: DORIAN, bpm: 104, beat: 6, swing: 0, lead: 'bell', comp: 'kalimba', pad: 0.5, drums: 'twinkle', a: [0, 5, 2, 6], b: [3, 0, 3, 4], A: tune('7 - 4 9 - 7 | 5 - 7 9 - - | 6 - 4 9 - 8 | 6 - 8 . . .'), B: tune('10 - 9 7 - 5 | 7 - - 4 - . | 10 - 9 10 - 12 | 11 - - 8 - .') },
  2: { name: 'Snowy Peaks', key: 62, scale: MAJOR, bpm: 150, beat: 6, swing: 0, lead: 'celesta', comp: 'waltz', pad: 0.4, drums: 'sleigh', a: [0, 5, 3, 4], b: [3, 4, 0, 4], A: tune('7 - 9 - 11 - | 12 - 11 - 9 - | 10 - 9 - 7 - | 8 - - 6 8 .'), B: tune('12 - 10 - 12 - | 13 - 11 - 8 - | 11 - 9 - 7 - | 8 - 6 - 4 -') },
  3: { name: 'Sunny Beach', key: 65, scale: MAJOR, bpm: 104, beat: 8, swing: 0, lead: 'steel', comp: 'skank', drums: 'calypso', a: [0, 3, 4, 0], b: [5, 3, 0, 4], A: tune('4 . 4 2 . 4 5 - | 5 . 3 . 5 7 - . | 6 . 6 4 . 6 8 - | 7 . 4 . 2 0 - .'), B: tune('7 - . 7 9 . 7 5 | 5 - . 3 5 . 7 - | 4 - . 4 7 . 9 7 | 8 . 6 . 4 - . .') },
  4: { name: 'Wild Jungle', key: 55, scale: MIXO, bpm: 118, beat: 8, swing: 0.14, lead: 'marimba', comp: 'thumb', drums: 'toms', a: [0, 0, 6, 3], b: [3, 0, 6, 4], A: tune('7 7 . 9 . 7 11 - | 9 7 . 4 5 - 7 . | 8 8 . 10 . 8 6 - | 5 7 . 5 3 - . .'), B: tune('10 . 9 . 7 . 5 7 | 9 . 7 . 4 . 7 - | 8 . 6 . 8 . 10 - | 11 . 8 . 6 8 . .') },
  5: { name: 'Outer Space', key: 64, scale: LYDIAN, bpm: 96, beat: 8, swing: 0, lead: 'theremin', comp: 'arp', pad: 0.8, drums: 'pulse', a: [0, 1, 5, 4], b: [2, 5, 1, 4], A: tune('4 - - - 7 - 6 - | 5 - - - 8 - - - | 9 - - 7 5 - 7 - | 8 - - - - - . .'), B: tune('9 - - - 11 - 9 - | 7 - - - 5 - - - | 8 - - 10 8 - 5 - | 6 - 8 - 11 - - .') },
  boss: { name: 'Boss', key: 57, scale: MINOR, bpm: 138, beat: 8, swing: 0, lead: 'brass', comp: 'oompah', drums: 'march', a: [0, 0, 5, 4], b: [3, 0, 3, 4], A: tune('0 . 0 2 4 . 2 . | 7 . 6 5 4 - . . | 5 . 5 7 9 . 7 . | 8 7 6 5 4 - . .'), B: tune('7 . 5 . 3 . 5 . | 4 . 2 . 0 - . . | 3 4 5 . 7 5 3 . | 4 . 6 . 8 - . .') },
  party: { name: 'Party', key: 60, scale: MAJOR, bpm: 124, beat: 8, swing: 0, lead: 'synth', comp: 'stab', drums: 'disco', a: [0, 5, 3, 4], b: [3, 4, 2, 5], A: tune('7 . 7 9 . 7 11 - | 9 . 7 . 5 - 7 . | 10 . 10 9 . 7 5 - | 6 . 8 . 11 - . .'), B: tune('12 - 10 . 12 . 14 - | 13 - 11 . 8 . 11 - | 9 . 9 11 . 9 6 - | 7 . 9 . 12 - 11 .') }
};
const LEADS = { 0: 'whistle', 1: 'bell', 2: 'celesta', 3: 'steel', 4: 'marimba', 5: 'theremin' }, SHIFT = { 0: 0, 1: -2, 2: 2, 3: 5, 4: 0, 5: 4 }; // the boss tune borrows from the land
export class Music {
  constructor(ctx, out, noise) {
    this.c = ctx; this.noise = noise; this.out = out; this.dry = ctx.createGain(); this.dry.connect(out); this.step = 0; this.next = ctx.currentTime + 0.1; this.tempo = 1; this.want = '0'; this.zone = 0; this.on = null;
    // a soft hall around everything
    const n = Math.floor(ctx.sampleRate * 1.5), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let s = 0; for (let i = 0; i < n; i++) { s += ((Math.random() * 2 - 1) - s) * 0.4; d[i] = s * (1 - i / n) ** 3; } }
    this.wet = ctx.createGain(); this.wet.gain.value = 0.55; const hall = ctx.createConvolver(); hall.buffer = b; this.wet.connect(hall).connect(out);
  }
  // one voice: an oscillator with a soft start and end. wet: how much goes into the hall
  v(f, t, len, vol, { type = 'sine', a = 0.006, hold = 0, cut = 0, slide, vib = 0, wet = 0.4, det = 0 } = {}) {
    const c = this.c, o = c.createOscillator(), g = c.createGain(), end = t + Math.max(len, 0.05); o.type = type; o.frequency.setValueAtTime(slide || f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f, t + 0.09); o.detune.value = det;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); if (hold) g.gain.setValueAtTime(vol, Math.max(t + a, t + hold)); g.gain.exponentialRampToValueAtTime(0.0001, end);
    if (vib) { const l = c.createOscillator(), q = c.createGain(); l.frequency.value = 5.2; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(vib, t + 0.3); l.connect(q).connect(o.detune); l.start(t); l.stop(end + 0.02); }
    let last = o; if (cut) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; last = o.connect(q); } last.connect(g); g.connect(this.dry); if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w).connect(this.wet); } o.start(t); o.stop(end + 0.02);
  }
  h(t, len, vol, freq, q = 1, type = 'bandpass') { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f).connect(g).connect(this.dry); s.start(t, Math.random()); s.stop(t + len); }
  lead(kind, n, t, len) {
    const f = hz(n), V = this.v.bind(this);
    if (kind === 'whistle') { V(f * 2, t, len + 0.12, 0.075, { a: 0.03, hold: len * 0.7, vib: 14 }); V(f * 4, t, len, 0.012, { a: 0.03 }); this.h(t, 0.05, 0.02, f * 2, 6); }
    if (kind === 'bell') { V(f * 2, t, 1.5, 0.075, { wet: 0.9 }); V(f * 5.52, t, 0.5, 0.02, { wet: 0.9 }); }
    if (kind === 'celesta') { V(f, t, 1.0, 0.09, { wet: 0.7 }); V(f * 2, t, 0.8, 0.05, { wet: 0.7 }); V(f * 4, t, 0.35, 0.02, { wet: 0.7 }); }
    if (kind === 'steel') { V(f, t, 0.55 + len * 0.5, 0.11, { slide: f * 1.012 }); V(f * 2.005, t, 0.45, 0.06); V(f * 3.01, t, 0.25, 0.022); }
    if (kind === 'marimba') { V(f * 2, t, 0.42, 0.14); V(f * 8, t, 0.07, 0.035); }
    if (kind === 'theremin') { V(f, t, len + 0.35, 0.085, { a: 0.09, hold: len * 0.8, vib: 26, wet: 1, slide: this.glide || f }); V(f * 2, t, len + 0.2, 0.014, { a: 0.1, hold: len * 0.6, wet: 1 }); this.glide = f; }
    if (kind === 'brass') { V(f, t, len * 0.8 + 0.08, 0.07, { type: 'sawtooth', a: 0.02, hold: len * 0.5, cut: 1100, slide: f * 0.94 }); V(f / 2, t, len * 0.8, 0.06, { type: 'triangle', a: 0.02 }); }
    if (kind === 'synth') { for (const d of [-9, 9]) V(f, t, len + 0.1, 0.04, { type: 'sawtooth', a: 0.01, hold: len * 0.6, cut: 2400, det: d }); V(f * 2, t, len, 0.03); }
  }
  comp(kind, ch, root, i, beat, t, s) {
    const V = this.v.bind(this), low = hz(root - 12), pluck = (n, q, vol) => { V(hz(n), q, 0.32, vol, { type: 'triangle' }); V(hz(n) * 2, q, 0.12, vol * 0.35); };
    if (kind === 'pluck') { if ([0, 3, 4, 6].includes(i)) ch.forEach((n, k) => pluck(n, t + k * 0.012, 0.04)); if (i % 4 === 0) V(low, t, 0.45, 0.17, { type: 'triangle', wet: 0 }); if (i === 6) V(low * 1.5, t, 0.22, 0.11, { type: 'triangle', wet: 0 }); }
    if (kind === 'kalimba') { const n = ch[[0, 2, 1, 2, 1, 2][i]] + (i === 3 ? 12 : 0); V(hz(n), t, 0.7, 0.06, { wet: 0.6 }); V(hz(n) * 3, t, 0.06, 0.02); if (!i) V(low, t, 1.0, 0.14, { wet: 0.2 }); }
    if (kind === 'waltz') { if (!i) V(low, t, 0.6, 0.17, { type: 'triangle', wet: 0 }); if (i === 2 || i === 4) ch.forEach(n => pluck(n, t, 0.035)); }
    if (kind === 'skank') { if (i % 2) ch.forEach(n => V(hz(n), t, 0.13, 0.036, { type: 'triangle' })); const r = [0, , , 0, , , 7,][i]; if (r !== undefined) V(hz(root - 12 + r), t, 0.34, 0.17, { type: 'triangle', wet: 0 }); }
    if (kind === 'thumb') { const r = [0, , 7, 0, , 10, 12,][i]; if (r !== undefined) V(hz(root - 12 + r), t, 0.24, 0.16, { type: 'triangle', wet: 0 }); if ([1, 4, 7].includes(i)) ch.forEach(n => V(hz(n + 12), t, 0.14, 0.03)); }
    if (kind === 'arp') { for (const q of [0, 1]) { const n = ch[(s * 2 + q) % 3] + 12 * (((s * 2 + q) >> 1) % 2); V(hz(n), t + q * this.half, 0.26, 0.034, { type: 'square', cut: 1500, wet: 0.7 }); } if (i % 4 === 0) V(low, t, 0.9, 0.13, { type: 'triangle', wet: 0.1 }); }
    if (kind === 'oompah') { if (i % 4 === 0) V(low * (i ? 1.5 : 1), t, 0.22, 0.2, { type: 'triangle', wet: 0, slide: low * 1.3 }); if (i % 4 === 2) ch.forEach(n => V(hz(n), t, 0.1, 0.03, { type: 'square', cut: 1300 })); if (i % 2) V(hz(ch[2]), t, 0.07, 0.03); }
    if (kind === 'stab') { V(low * (i % 2 ? 2 : 1), t, 0.17, 0.15, { type: 'triangle', wet: 0 }); if (i === 3 || i === 6) ch.forEach(n => V(hz(n + 12), t, 0.18, 0.03, { type: 'sawtooth', cut: 2000 })); }
  }
  drums(kind, i, t, s) {
    const kick = v => this.v(48, t, 0.18, v, { slide: 130, wet: 0 }), hat = (v, l = 0.04) => this.h(t, l, v, 8500, 0.8, 'highpass'), snare = v => this.h(t, 0.11, v, 1900, 0.7), tom = (f, v) => this.v(f, t, 0.24, v, { slide: f * 1.5, wet: 0.15 }), wood = (f, v) => this.v(f, t, 0.05, v, { wet: 0.2 });
    if (kind === 'soft') { hat(i % 2 ? 0.035 : 0.02); if (i === 4) snare(0.05); if (!i) kick(0.16); }
    if (kind === 'twinkle') { if (i === 3) wood(1500, 0.03); if (!i) kick(0.1); if (s % 12 === 9) this.v(hz(93 + (s % 7)), t, 1.2, 0.016, { wet: 1 }); }
    if (kind === 'sleigh') { if (i % 2 === 0) { this.h(t, 0.09, i ? 0.03 : 0.05, 6400, 3); this.h(t + this.half, 0.05, 0.018, 6400, 3); } if (!i) kick(0.12); }
    if (kind === 'calypso') { hat(i % 2 ? 0.02 : 0.045, 0.06); if (i === 0 || i === 3 || i === 6) wood(820, 0.05); if (i === 2 || i === 5) wood(620, 0.045); if (i % 4 === 0) kick(0.15); if (i === 4) snare(0.04); }
    if (kind === 'toms') { const f = [95, , 140, 95, , 175, 140, 110][i]; if (f) tom(f, i ? 0.13 : 0.22); this.h(t, 0.05, i % 2 ? 0.04 : 0.02, 5200, 1.4); if (i === 1 || i === 4) wood(980, 0.035); }
    if (kind === 'pulse') { if (i % 4 === 0) kick(0.15); if (i === 4) this.h(t, 0.25, 0.028, 3200, 0.6); if (i % 2) hat(0.014); }
    if (kind === 'march') { if (i % 4 === 0) kick(0.24); if (i % 4 === 2) snare(0.085); if (i === 7) { snare(0.04); } hat(0.018); if (i === 5) wood(760, 0.05); }
    if (kind === 'disco') { if (i % 2 === 0) kick(0.24); else hat(0.06, 0.09); if (i % 4 === 2) snare(0.09); }
  }
  // plays everything due before `until`
  schedule(until) {
    if (this.next < this.c.currentTime) this.next = this.c.currentTime + 0.04;
    while (this.next < until) {
      let T = this.on; const n = T?.beat || 8; if (!T || (this.now !== this.want + this.zone && this.step % n === 0)) { this.now = this.want + this.zone; T = this.on = this.want === 'boss' ? { ...THEMES.boss, key: 57 + SHIFT[this.zone] - (SHIFT[this.zone] > 4 ? 12 : 0), lead2: LEADS[this.zone] } : THEMES[this.want]; this.step = 0; this.glide = 0; }
      const s = this.step, i = s % T.beat, bar = Math.floor(s / T.beat), part = Math.floor(bar / 4) % 4, half = this.half = 15 / T.bpm / this.tempo, B = part === 2, root = (B ? T.b : T.a)[bar % 4], t = this.next, ch = [0, 2, 4].map(d => note(T, root + d)).map(n => n > T.key + 9 ? n - 12 : n);
      this.comp(T.comp, ch, note(T, root > 4 ? root - 7 : root) - 12, i, T.beat, t, s); this.drums(T.drums, i, t, s);
      if (T.pad && !i) ch.forEach((n, k) => this.v(hz(n), t, half * 2 * T.beat + 0.5, 0.026 * T.pad, { type: 'sawtooth', a: 0.4, hold: half * T.beat, cut: 700, wet: 0.8, det: k * 5 - 5 }));
      const m = (B ? T.B : T.A)[bar % 4][i]; if (m) { this.lead(part === 3 && T.lead2 ? T.lead2 : T.lead, note(T, m[0]), t, m[1] * half * 2); if (part === 3 && !T.lead2) this.v(hz(note(T, m[0] - 2)), t, m[1] * half * 2, 0.03, { type: 'triangle' }); }
      this.step++; this.next += half * 2 * (1 + (s % 2 ? -T.swing : T.swing));
    }
  }
}
