// Loudness only. The microphone signal is measured, never recorded.
export class Voice {
  constructor() { this.level = 0; this.floor = 0.01; this.on = false; this.loudFor = 0; }
  start(ctx, stream) {
    const src = ctx.createMediaStreamSource(new MediaStream(stream.getAudioTracks()));
    this.an = ctx.createAnalyser(); this.an.fftSize = 1024; this.buf = new Float32Array(1024);
    src.connect(this.an); this.on = true;
  }
  // canLearn: true while the game itself is making no sound, so the room's own noise can be measured
  update(dt, canLearn) {
    if (!this.on) return;
    this.an.getFloatTimeDomainData(this.buf);
    let s = 0; for (const v of this.buf) s += v * v;
    const rms = Math.sqrt(s / this.buf.length);
    this.level += (rms - this.level) * (rms > this.level ? 0.6 : 1 - Math.exp(-dt / 0.15));
    if (canLearn) this.floor += (Math.min(rms, 0.05) - this.floor) * (1 - Math.exp(-dt / (rms < this.floor ? 0.3 : 6)));
    this.floor = Math.max(0.002, this.floor);
  }
  get shout() { return Math.min(1, Math.max(0, (this.level - this.shoutAt * 0.5) / (this.shoutAt * 0.5))); } // 1 = a proper shout
  get shoutAt() { return Math.max(0.09, this.floor * 5); }
  get noisy() { return this.level > Math.max(0.028, this.floor * 3); }
}
