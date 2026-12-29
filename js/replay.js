// Highlight replays. The last few seconds of the camera picture are kept in memory as small frames, and the best moments are copied out of them.
// Nothing is written to disk or sent anywhere: clips live in this page only, and wipe() destroys them.
const W = 320, COLS = 8, ROWS = 8, KEEP = COLS * ROWS, LAST = 4.2; // LAST: how many seconds back a clip may reach
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export class Replay {
  constructor() { this.clips = []; this.best = []; this.due = []; this.now = 0; this.n = 0; this.at = []; }
  // takes a frame from the camera, mirrored like a mirror. slow: take fewer on a slower laptop
  grab(video, slow) {
    this.now = performance.now() / 1000; if (!video?.videoWidth) return; if (this.now - (this.lastAt ?? -1) >= (slow ? 1 / 11 : 1 / 16)) {
      const h = Math.round(W * video.videoHeight / video.videoWidth); if (!this.ring || this.h !== h) { this.h = h; this.ring = sheet(W * COLS, h * ROWS); this.x = this.ring.getContext('2d', { alpha: false }); this.n = 0; this.at = []; }
      const i = this.n++ % KEEP, x = this.x; x.save(); x.translate((i % COLS + 1) * W, Math.floor(i / COLS) * h); x.scale(-1, 1); x.drawImage(video, 0, 0, W, h); x.restore(); this.at[i] = this.now; this.lastAt = this.now;
    }
    this.due = this.due.filter(d => { if (this.now < d.to) return true; this.cut(d); return false; });
  }
  // a moment worth keeping: from and to are seconds before and after now, score says how special it is
  mark({ kind, label, who, cx = 0.5, from = 1.1, to = 0.9, score = 1 }) {
    if (!this.ring) return; const q = { kind, label, who, cx, from: this.now - Math.min(from, LAST), to: this.now + to, key: this.now - (from - to) / 2, score: score + Math.random() * 0.8 };
    const same = c => c.kind === kind && c.who === who; if (this.due.some(same)) return; const old = this.clips.find(same); if (old && old.score >= q.score) return; this.due.push(q);
  }
  cut(d) {
    const pick = this.at.map((t, i) => [t, i]).filter(([t]) => t >= d.from && t <= d.to).sort((a, b) => a[0] - b[0]); if (pick.length < 6) return;
    const cols = 8, c = sheet(W * cols, this.h * Math.ceil(pick.length / cols)), x = c.getContext('2d', { alpha: false }); pick.forEach(([, i], k) => x.drawImage(this.ring, (i % COLS) * W, Math.floor(i / COLS) * this.h, W, this.h, (k % cols) * W, Math.floor(k / cols) * this.h, W, this.h));
    const clip = { ...d, pic: c, cols, h: this.h, at: pick.map(([t]) => t - pick[0][0]), key: d.key - pick[0][0] };
    this.clips = this.clips.filter(q => { const out = q.kind === d.kind && q.who === d.who; if (out) free(q); return !out; }); this.clips.push(clip); if (this.clips.length > 6) { this.clips.sort((a, b) => b.score - a.score); free(this.clips.pop()); }
  }
  // the end of a land: its best moments, in the order they happened, shared fairly between two players
  finish(players, max = 4) {
    this.due.forEach(d => this.cut(d)); this.due = []; const by = [...this.clips].sort((a, b) => b.score - a.score), show = [];
    for (let k = 0; show.length < max && k < by.length; k++) for (let p = 0; p < players; p++) { const c = by.filter(c => c.who === p)[k]; if (c && show.length < max) show.push(c); }
    this.clips.filter(c => !show.includes(c)).forEach(free); this.clips = []; return show.sort((a, b) => a.from - b.from);
  }
  // keeps one clip of a finished land for the end of the trip and destroys the rest
  keep(show) { const top = [...show].sort((a, b) => b.score - a.score)[0]; show.forEach(c => c !== top && free(c)); if (top) this.best.push(top); }
  wipe() { [...this.clips, ...this.best].forEach(free); this.clips = []; this.best = []; this.due = []; this.at = []; this.n = 0; if (this.ring) { this.ring.width = this.ring.height = 1; this.ring = null; } }
}
const free = c => { c.pic.width = c.pic.height = 1; };
// Plays clips round and round on a small canvas: normal speed, slow motion at the best instant, and a gentle zoom towards the player.
export class Player {
  constructor(canvas, onClip) { this.c = canvas; this.x = canvas.getContext('2d', { alpha: false }); this.onClip = onClip; this.list = []; }
  play(list) { this.list = list; this.i = -1; this.next(); }
  next() { this.i = (this.i + 1) % (this.list.length || 1); this.t = 0; this.rest = 0; const c = this.list[this.i]; if (c) { this.c.width = 640; this.c.height = Math.round(640 * c.h / W); this.onClip(c, this.i, this.list.length); } }
  stop() { this.list = []; this.x.fillRect(0, 0, this.c.width, this.c.height); }
  tick(dt) {
    const c = this.list[this.i]; if (!c) return; const end = c.at.at(-1), off = Math.abs(this.t - c.key); this.t += dt * (off < 0.35 ? 0.42 : 0.95); if (this.t >= end) { this.t = end; this.rest += dt; if (this.rest > 0.35) return this.next(); }
    let k = c.at.findIndex(t => t > this.t); if (k < 0) k = c.at.length; const a = Math.max(0, k - 1), b = Math.min(c.at.length - 1, k), mix = b > a ? (this.t - c.at[a]) / (c.at[b] - c.at[a]) : 0, z = 1 + 0.3 * Math.min(1, this.t / end), w = W / z, h = c.h / z, ox = Math.min(W - w, Math.max(0, c.cx * W - w / 2)), oy = (c.h - h) * 0.4;
    const put = (i, alpha) => { this.x.globalAlpha = alpha; this.x.drawImage(c.pic, (i % c.cols) * W + ox, Math.floor(i / c.cols) * c.h + oy, w, h, 0, 0, this.c.width, this.c.height); }; put(a, 1); if (mix > 0.05) put(b, mix); this.x.globalAlpha = 1;
  }
}
