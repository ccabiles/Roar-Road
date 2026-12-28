// Turns body landmarks into game moves. Pure logic: no DOM, so it can be tested on its own.
// Everything is measured in "torsos" (shoulder-to-hip length), so it works for a small child
// near the camera or a grown-up far away.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: Math.min(a.v, b.v) });
const NAMES = { nose: 0, earL: 7, earR: 8, shL: 11, shR: 12, elL: 13, elR: 14, wrL: 15, wrR: 16, hipL: 23, hipR: 24, knL: 25, knR: 26, anL: 27, anR: 28 };

export class Motion {
  // zone: the part of the picture this player stands in, 0 to 1 from the left as the player sees it
  constructor(zone = [0, 1]) { this.zone = zone; this.reset(); }
  reset() {
    this.p = null; this.base = null; this.last = 0; this.lostAt = 0; this.calib = 0; this.calRef = null;
    this.ducking = false; this.duckAt = 0; this.uprightAt = 0; this.jumpAt = -9; this.jumps = 0;
    this.run = 0; this.runRaw = 0; this.flap = 0; this.flapRaw = 0; this.spins = 0; this.throws = 0; this.throwAt = -9; this.claps = 0; this.apart = false; this.nearest = 9; this.widest = 0; this.clapAt = -9; this.trail = []; this.turnAt = 0; this.dips = 0; this.side = false; this.back = false; this.spinAt = -9; this.oddSince = 0; this.moving = 0; this.sway = 0; this.stomp = 0; this.hands = []; this.lane = 0; this.seen = false; this.arms = null; this.armed = true;
  }
  // How badly a found body fits this player. Follow the same person from frame to frame.
  cost(l, aspect) {
    if ((l[11].visibility ?? 1) < 0.4 || (l[12].visibility ?? 1) < 0.4) return Infinity;
    const s = mid2(l[11], l[12]), x = (1 - s.x) * aspect, size = Math.abs(l[23].y - l[11].y), [a, b] = this.zone;
    if (this.base && this.p) return Math.hypot(x - this.p.sh.x, s.y - this.p.sh.y) + Math.abs(size - this.base.T);
    return x < a * aspect || x > b * aspect ? Infinity : Math.abs(x - aspect * (a + b) / 2);
  }
  update(lm, t, aspect = 4 / 3) {
    if (!lm) { if (t - this.lastSeen > 0.4 || !this.lastSeen) this.seen = false; this.run *= 0.9; this.flap *= 0.9; return; }
    this.seen = true; this.lastSeen = t; this.aspect = aspect;
    const dt = clamp(t - this.last, 0.01, 0.2); this.last = t;
    const prev = this.p, p = {}, k = 1 - Math.exp(-dt / 0.045);
    for (const n in NAMES) {
      const q = lm[NAMES[n]], o = { x: (1 - q.x) * aspect, y: q.y, v: q.visibility ?? 1 };
      if (prev) { o.x = prev[n].x + (o.x - prev[n].x) * k; o.y = prev[n].y + (o.y - prev[n].y) * k; }
      p[n] = o;
    }
    p.sh = mid(p.shL, p.shR); p.hip = mid(p.hipL, p.hipR);
    this.p = p;
    this.hipsSeen = p.hip.v > 0.5 && p.hip.y < 1.02;
    this.legsSeen = p.knL.v > 0.5 && p.knR.v > 0.5 && p.knL.y < 1.02 && p.knR.y < 1.02;
    this.feetSeen = p.anL.v > 0.5 && p.anR.v > 0.5 && p.anL.y < 1.02 && p.anR.y < 1.02;
    const width = Math.abs(p.shL.x - p.shR.x);
    const T = Math.max(this.hipsSeen ? p.hip.y - p.sh.y : width * 1.35, 0.05);
    if (!this.base) { this.calibrate(p, T, t, dt); return; }
    const b = this.base, up = (b.y - p.sh.y) / b.T, hipUp = this.hipsSeen ? (b.hy - p.hip.y) / b.T : up;
    const vy = prev ? (prev.sh.y - p.sh.y) / dt / b.T : 0;

    // jump: shoulders AND hips rise quickly. Raising the arms alone lifts only the shoulders.
    if (up < 0.1) this.armed = true;
    if (this.armed && !this.ducking && up > 0.2 && hipUp > 0.13 && vy > 0.7 && t - this.jumpAt > 0.55) { this.jumpAt = t; this.jumps++; this.armed = false; }

    // duck: shoulders drop quickly by a third of a torso
    if (up > -0.16) this.uprightAt = t;
    if (!this.ducking && up < -0.34 && t - this.uprightAt < 1.3 && t - this.jumpAt > 0.5) { this.ducking = true; this.duckAt = t; }
    if (this.ducking && (up > -0.2 || t - this.duckAt > 8)) { if (t - this.duckAt > 8) this.setBase(p, T); this.ducking = false; }

    // follow slow drift (walking nearer or further), but never while ducking or in the air
    if (!this.ducking && Math.abs(up) < 0.25) {
      const g = 1 - Math.exp(-dt / 1.6);
      b.y += (p.sh.y - b.y) * g; b.hy += (p.hip.y - b.hy) * g; b.T += (T - b.T) * g * 0.6; this.oddSince = t;
    } else if (!this.ducking && t - this.oddSince > 2.2) { this.setBase(p, T); this.oddSince = t; }

    // run on the spot: bouncing body, alternating knees, pumping arms
    if (prev) {
      const rate = (a, c) => Math.abs((p[a].y - p[c].y) - (prev[a].y - prev[c].y)) / dt / b.T;
      const raw = Math.abs(vy) * 0.5 + (this.legsSeen ? rate('knL', 'knR') * 0.45 : 0) + Math.min(rate('wrL', 'wrR'), 6) * 0.12;
      this.runRaw += (Math.min(raw, 4) - this.runRaw) * (1 - Math.exp(-dt / 0.45));
      this.run = clamp((this.runRaw - 0.4) / 0.9);
      // flap: both hands going up and down together. Running arms go opposite ways and cancel out.
      const hands = q => (q.wrL.y + q.wrR.y) / 2 - q.sh.y, beat = p.wrL.v > 0.35 && p.wrR.v > 0.35 ? Math.abs(hands(p) - hands(prev)) / dt / b.T : 0;
      this.flapRaw += (Math.min(beat, 6) - this.flapRaw) * (1 - Math.exp(-dt / 0.4)); this.flap = clamp((this.flapRaw - 0.7) / 1.3);
    }

    // how much the whole body is moving, for dancing and freezing; tiny tracking jitters do not count
    if (prev) {
      const go = ['nose', 'wrL', 'wrR', 'elL', 'elR', 'hipL', 'hipR', ...(this.legsSeen ? ['knL', 'knR'] : [])].filter(n => p[n].v > 0.4 && prev[n].v > 0.4), avg = go.reduce((q, n) => q + Math.max(0, Math.hypot(p[n].x - prev[n].x, p[n].y - prev[n].y) / dt / b.T - 0.12), 0) / Math.max(1, go.length);
      this.moving += (Math.min(avg, 3) - this.moving) * (1 - Math.exp(-dt / 0.25));
      // waddling: shoulders swinging or tipping from side to side
      const tip = q => (q.shR.y - q.shL.y) / b.T, side = Math.abs(p.sh.x - prev.sh.x) / dt / b.T + Math.abs(tip(p) - tip(prev)) / dt * 0.8; this.sway += (Math.min(side, 3) - this.sway) * (1 - Math.exp(-dt / 0.5));
      // stomping: knees going up and down in turn, however slowly
      const knees = this.legsSeen ? Math.abs((p.knL.y - p.knR.y) - (prev.knL.y - prev.knR.y)) / dt / b.T : 0; this.stomp += (Math.min(knees, 4) - this.stomp) * (1 - Math.exp(-dt / 0.6));
    }
    // where the hands are, in torsos from the middle of the shoulders: right and up are positive
    this.hands = ['L', 'R'].map(s => ({ x: (p['wr' + s].x - p.sh.x) / b.T, y: (p.sh.y - p['wr' + s].y) / b.T, ok: p['wr' + s].v > 0.35 }));

    // clap: the hands come together after being well apart
    const [hl, hr] = this.hands, gap = hl.ok && hr.ok ? Math.hypot(hl.x - hr.x, hl.y - hr.y) : 0;
    if (gap) { // tracking smooths out quick claps, so watch for the hands closing in and opening again rather than a fixed distance
      if (this.apart) { this.widest = Math.max(this.widest, gap); if (gap < 0.62 && gap < this.widest - 0.24) { this.apart = false; this.nearest = gap; if (t - this.clapAt > 0.22) { this.claps++; this.clapAt = t; } } }
      else { this.nearest = Math.min(this.nearest, gap); if (gap > this.nearest + 0.2) { this.apart = true; this.widest = gap; } }
    }

    // throw: one hand sweeps a long way, fast. Overarm, underarm and wild swings all count.
    const now = { t, h: ['L', 'R'].map(s => ({ x: p['wr' + s].x - p['sh' + s].x, y: p['wr' + s].y - p['sh' + s].y, ok: p['wr' + s].v > 0.3 })) };
    this.trail = this.trail.filter(q => t - q.t < 0.42); this.trail.push(now);
    if (t - this.throwAt > 0.6) for (const i of [0, 1]) {
      const far = q => q.h[i].ok && now.h[i].ok ? Math.hypot(now.h[i].x - q.h[i].x, now.h[i].y - q.h[i].y) / b.T : 0, near = this.trail.findLast(q => t - q.t > 0.06);
      const down = near && now.h[i].y > near.h[i].y; // a slow lift of the hand is only the wind-up
      if (near && Math.max(...this.trail.map(far)) > 0.62 && far(near) / (t - near.t) > (down ? 2.2 : 3.4)) { this.throws++; this.throwAt = t; this.trail = []; break; }
    }

    // spin: seen from the front the shoulders are wide apart, side-on they close up, from behind they swap over
    const face = (p.shR.x - p.shL.x) / b.T;
    if (face > 0.34) {
      if (this.side) { this.side = false; if (this.back || this.dips >= 2) { if (t - this.turnAt > 0.35 && t - this.spinAt > 1.8) { this.spins++; this.spinAt = t; } this.dips = 0; this.back = false; } }
      if (this.dips && t - this.turnAt > 3) this.dips = 0;
    } else if (face < 0.2) {
      if (!this.side) { this.side = true; if (!this.dips) { this.turnAt = t; this.back = false; } this.dips++; }
      if (face < -0.2) this.back = true;
      if (t - this.turnAt > 5) { this.dips = 0; this.back = false; } // standing with their back to us is not a spin
    }

    // left and right: how far the shoulders are from where the child first stood
    const half = width / 2, solo = this.zone[1] - this.zone[0] > 0.9, room = Math.max(0.05, Math.min(b.x - this.zone[0] * aspect, this.zone[1] * aspect - b.x) - half);
    const x = (p.sh.x - b.x) / (solo ? Math.min(b.T * 1.05, room * 0.75) : clamp(room * 0.75, b.T * 0.45, b.T * 0.75));
    this.lane = clamp(Math.abs(x) < 0.12 ? 0 : x, -1, 1);

    this.arms = ['L', 'R'].map(s => {
      const S = p['sh' + s], W = p['wr' + s], E = p['el' + s], side = Math.sign(S.x - p.sh.x) || 1;
      return { side, ok: W.v > 0.4, up: Math.atan2(side * (E.x - S.x), E.y - S.y), fore: Math.atan2(side * (W.x - E.x), W.y - E.y) };
    });
  }
  calibrate(p, T, t, dt) {
    const [lo, hi] = this.zone, w = hi - lo, at = p.sh.x / this.aspect, framed = p.sh.y > 0.08 && at > lo + w * 0.15 && at < hi - w * 0.15 && p.sh.v > 0.5;
    this.tooClose = !this.hipsSeen || p.nose.y < 0.02;
    if (this.calRef && framed && !this.tooClose && Math.hypot(p.sh.x - this.calRef.x, p.sh.y - this.calRef.y) < T * 0.35) {
      this.calib = Math.min(1, this.calib + dt / 1.4);
    } else { this.calib = Math.max(0, this.calib - dt); this.calRef = { x: p.sh.x, y: p.sh.y }; }
    if (this.calib >= 1) { this.base = { x: clamp(p.sh.x, this.aspect * (lo + w * 0.3), this.aspect * (hi - w * 0.3)) }; this.setBase(p, T); this.oddSince = this.uprightAt = t; }
  }
  setBase(p, T) { Object.assign(this.base, { y: p.sh.y, hy: p.hip.y, T }); }

  get armsOut() { const p = this.p; return !!p && !!this.base && this.seen && this.hands.length > 1 && this.hands.every((h, i) => h.ok && Math.abs(h.x) > 0.55 && h.y > -0.75) && this.hands[0].x * this.hands[1].x < 0; }
  // Generous matching: four-year-old poses are rarely tidy.
  matches(name) {
    const p = this.p; if (!p || !this.base || !this.seen) return false;
    const T = this.base.T;
    const both = f => ['L', 'R'].every(s => { const S = p['sh' + s], W = p['wr' + s], side = Math.sign(S.x - p.sh.x) || 1; return W.v > 0.35 && f(S, W, p['el' + s], side, p['hip' + s]); });
    switch (name) {
      case 'airplane': return both((S, W, E, d) => d * (W.x - S.x) > T * 0.5 && Math.abs(W.y - S.y) < T * 0.42);
      case 'tree': return both((S, W) => W.y < p.nose.y - T * 0.35);
      case 'bunny': return both((S, W) => Math.abs(W.x - p.nose.x) < T * 0.6 && W.y < S.y - T * 0.18 && W.y > p.nose.y - T * 0.75);
      case 'hero': return both((S, W, E, d, H) => Math.hypot(W.x - H.x, W.y - H.y) < T * 0.5 && d * (E.x - S.x) > T * 0.1 && W.y < H.y + T * 0.2);
      case 'flamingo': return this.legsSeen && (Math.abs(p.knL.y - p.knR.y) > T * 0.2 || (this.feetSeen && Math.abs(p.anL.y - p.anR.y) > T * 0.25));
      case 'star': return both((S, W, E, d) => d * (W.x - S.x) > T * 0.35 && W.y < S.y + T * 0.05) && (!this.feetSeen || Math.abs(p.anL.x - p.anR.x) > T * 0.6);
    }
    return false;
  }
}
const mid2 = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// Give each player the body that fits best, never the same body twice.
export function assign(players, people, t, aspect) {
  const c = players.map(m => people.map(l => m.cost(l, aspect))); let best = players.map(() => -1), score = Infinity;
  const all = players.length === 1 ? people.map((_, i) => [i]) : [-1, ...people.keys()].flatMap(a => [-1, ...people.keys()].filter(b => b < 0 || b !== a).map(b => [a, b]));
  for (const pick of all) { const s = pick.reduce((q, i, k) => q + (i < 0 ? 1.2 : c[k][i]), 0); if (s < score) { score = s; best = pick; } }
  players.forEach((m, k) => m.update(best[k] >= 0 ? people[best[k]] : null, t, aspect));
}
