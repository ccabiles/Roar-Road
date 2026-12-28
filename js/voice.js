// Listens for loudness, claps and sung notes. The microphone signal is measured here and thrown away: never recorded, never sent.
export class Voice {
  constructor() { this.level = 0; this.floor = 0.01; this.on = false; this.pitch = 0; this.clear = 0; this.claps = 0; this.slow = 0; this.now = 0; this.lastClap = -1; this.held = 0; }
  start(ctx, stream) {
    const src = ctx.createMediaStreamSource(new MediaStream(stream.getAudioTracks()));
    this.an = ctx.createAnalyser(); this.an.fftSize = 2048; this.buf = new Float32Array(2048); this.rate = ctx.sampleRate;
    src.connect(this.an); this.on = true;
  }
  // canLearn: true while the game itself is making no sound, so the room's own noise can be measured
  // tune: true while someone is asked to sing, because finding the note takes a little more work
  update(dt, canLearn, tune) {
    if (!this.on) return; this.now += dt;
    this.an.getFloatTimeDomainData(this.buf); const loud = n => { let s = 0; for (let i = 2048 - n; i < 2048; i++) s += this.buf[i] ** 2; return Math.sqrt(s / n); }, rms = loud(1024), snap = loud(512);
    // a clap: a sudden burst, far louder than the moment before, that is gone again in a blink
    if (!this.burst && snap > Math.max(0.035, this.floor * 5, this.slow * 3.2) && this.now - this.lastClap > 0.16) this.burst = { at: this.now, top: snap };
    else if (this.burst) { this.burst.top = Math.max(this.burst.top, snap); const age = this.now - this.burst.at; if (snap < this.burst.top * 0.45 && age < 0.2) { this.claps++; this.lastClap = this.burst.at; this.burst = null; } else if (age >= 0.2) this.burst = null; }
    this.slow += (snap - this.slow) * (1 - Math.exp(-dt / 0.12));
    this.level += (rms - this.level) * (rms > this.level ? 0.6 : 1 - Math.exp(-dt / 0.15));
    if (canLearn) this.floor += (Math.min(rms, 0.05) - this.floor) * (1 - Math.exp(-dt / (rms < this.floor ? 0.3 : 6)));
    this.floor = Math.max(0.002, this.floor);
    if (tune && rms > this.hearAt * 0.8) this.listen(); else { this.pitch = 0; this.clear = 0; }
    this.held = this.sound ? this.held + dt : 0;
  }
  // How high the note is, in Hz (0: no clear note): the shift at which the sound best matches itself.
  listen() {
    const q = 4, n = 512, d = this.d ??= new Float32Array(n), r = this.rate / q; for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < q; k++) s += this.buf[i * q + k]; d[i] = s / q; }
    const a = Math.floor(r / 900), z = Math.min(200, Math.ceil(r / 110)), m = this.m ??= new Float32Array(201); let top = 0;
    for (let g = a; g <= z; g++) { let x = 0, y = 0; for (let i = 0; i < n - g; i++) { x += d[i] * d[i + g]; y += d[i] * d[i] + d[i + g] * d[i + g]; } m[g] = y ? 2 * x / y : 0; if (m[g] > top) top = m[g]; }
    let g = a + 1; while (g < z && !(m[g] > top * 0.88 && m[g] >= m[g - 1] && m[g] >= m[g + 1])) g++;
    const A = m[g - 1], B = m[g], D = m[g + 1] || 0, fix = A + D - 2 * B ? (A - D) / (2 * (A + D - 2 * B)) : 0; this.clear = top; this.pitch = top > 0.6 ? r / (g + fix) : 0;
  }
  get shout() { return Math.min(1, Math.max(0, (this.level - this.shoutAt * 0.5) / (this.shoutAt * 0.5))); } // 1 = a proper shout
  get shoutAt() { return Math.max(0.09, this.floor * 5); }
  get noisy() { return this.level > Math.max(0.028, this.floor * 3); }
  get hearAt() { return Math.max(0.009, this.floor * 2.2); }
  get sound() { return this.level > this.hearAt; } // anything above the room's own noise, even a whisper
}
