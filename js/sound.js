// Effects are synthesised here, music in music.js. Speech plays recorded clips, with the browser's own voice as a stand-in.
import { Music } from './music.js';
const hz = n => 440 * 2 ** ((n - 69) / 12);
export class Sound {
  constructor() { this.muted = false; this.speaking = false; this.tempo = 1; this.zone = 0; this.want = 0; this.theme = '0'; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 0.9;
    const comp = c.createDynamicsCompressor(); this.out.connect(comp).connect(c.destination);
    this.music = c.createGain(); this.music.gain.value = 0; this.music.connect(this.out);
    this.fx = c.createGain(); this.fx.gain.value = 0.7; this.fx.connect(this.out); this.voice = c.createGain(); this.voice.gain.value = 1.25; this.voice.connect(this.out); this.loadClips();
    const n = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.tunes = new Music(c, this.music, n);
    setInterval(() => this.schedule(), 60);
    this.pickVoice(); if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => this.pickVoice();
  }
  mute(m) { this.muted = m; if (this.out) this.out.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.05); if (m) this.hush(); }
  // quieter effects while the game is listening, so it does not hear itself
  soften(on) { if (this.ctx && this.soft !== on) { this.soft = on; this.fx.gain.setTargetAtTime(on ? 0.25 : 0.7, this.ctx.currentTime, 0.1); } }
  get loud() { return this.speaking || performance.now() - (this.noiseAt || 0) < 300; }
  setMusic(v) { if (this.want === v || !this.ctx) return; this.want = v; this.level(); }
  level() { this.music.gain.setTargetAtTime(this.want * (this.speaking ? 0.35 : 1), this.ctx.currentTime, 0.12); }
  tone(f, t, len, vol, type = 'sine', to = this.fx, slide) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(to); o.start(t); o.stop(t + len + 0.03);
  }
  hiss(t, len, vol, freq, to = this.fx, q = 1, slide) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true;
    f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.Q.value = q; if (slide) f.frequency.exponentialRampToValueAtTime(slide, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f).connect(g).connect(to); s.start(t, Math.random()); s.stop(t + len);
  }
  schedule() { if (this.ctx.state !== 'running') return; Object.assign(this.tunes, { tempo: this.tempo, want: this.theme, zone: this.zone }); this.tunes.schedule(this.ctx.currentTime + 0.18); }
  play(name, n = 0) {
    if (!this.ctx) return; this.noiseAt = performance.now(); const t = this.ctx.currentTime, T = this.tone.bind(this), H = this.hiss.bind(this);
    if (name === 'star') { T(hz(84 + [0, 2, 4, 7, 9, 12][n % 6]), t, 0.22, 0.16); T(hz(96 + [0, 2, 4, 7, 9, 12][n % 6]), t + 0.05, 0.25, 0.08); }
    if (name === 'jump') T(240, t, 0.32, 0.25, 'sine', this.fx, 760);
    if (name === 'land') { T(130, t, 0.14, 0.3, 'sine', this.fx, 60); H(t, 0.1, 0.1, 700); }
    if (name === 'duck') T(560, t, 0.26, 0.2, 'sine', this.fx, 210);
    if (name === 'good') [0, 4, 7, 12].forEach((k, i) => T(hz(72 + k), t + i * 0.07, 0.35, 0.16, 'triangle'));
    if (name === 'open') { H(t, 0.7, 0.18, 300, this.fx, 1, 1400);[0, 4, 7, 12, 16].forEach((k, i) => T(hz(67 + k), t + i * 0.09, 0.5, 0.16, 'triangle')); }
    if (name === 'roar') { T(150, t, 0.9, 0.35, 'sawtooth', this.fx, 62); T(97, t, 0.9, 0.28, 'square', this.fx, 48); H(t, 0.9, 0.5, 900, this.fx, 0.6, 240); }
    if (name === 'magic') [0, 3, 7, 10, 14, 17, 21, 24].forEach((k, i) => T(hz(74 + k), t + i * 0.045, 0.4, 0.1, 'sine'));
    if (name === 'toss') { H(t, 0.22, 0.22, 700, this.fx, 1.2, 2600); }
    if (name === 'bonk') { T(320, t, 0.16, 0.3, 'triangle', this.fx, 130); T(900, t, 0.06, 0.1); }
    if (name === 'splat') { H(t, 0.28, 0.4, 1200, this.fx, 0.7, 260); T(260, t + 0.02, 0.3, 0.22, 'sine', this.fx, 80); }
    if (name === 'warn') [0, 0.24, 0.48].forEach(q => T(196, t + q, 0.2, 0.22, 'triangle', this.fx, 262));
    if (name === 'clap') { H(t, 0.09, 0.55, 1500, this.fx, 0.8); H(t + 0.012, 0.12, 0.3, 2400, this.fx, 0.8); T(190, t, 0.12, 0.25, 'sine', this.fx, 110); }
    if (name === 'freeze') [0, 5, 9, 14].forEach((k, i) => T(hz(98 - k), t + i * 0.05, 0.5, 0.1));
    if (name === 'stomp') { T(95, t, 0.24, 0.45, 'sine', this.fx, 42); H(t, 0.12, 0.16, 260); }
    if (name === 'pop') { T(420, t, 0.1, 0.22, 'sine', this.fx, 900); }
    if (name === 'party') [0, 4, 7, 12, 7, 12, 16, 19].forEach((k, i) => { T(hz(67 + k), t + i * 0.13, 0.5, 0.18, 'triangle'); T(hz(55 + k), t + i * 0.13, 0.5, 0.1, 'square'); });
  }
  pickVoice() {
    const v = window.speechSynthesis?.getVoices().filter(v => /^en/i.test(v.lang)) || [];
    this.browserVoice = [/natural/i, /Samantha|Ava|Allison|Karen/, /Google US/, /Google UK English Female/, /Zira|Jenny|Aria/, /en.US/i].map(r => v.find(x => r.test(x.name + x.lang))).find(Boolean) || v[0];
  }
  // The recorded lines: { words: sound file as text }. They arrive after the game is on screen.
  loadClips() { return this.clips ??= import('./lines.js').then(m => { this.lines = m.LINES; this.longest = Object.keys(m.LINES).sort((a, b) => b.length - a.length); }).catch(() => { }); }
  // Splits a sentence into recorded pieces, longest first. Nothing comes back if a piece is missing.
  pieces(text) { const out = []; if (!this.longest) return null; for (let rest = text.trim(); rest;) { const k = this.longest.find(k => rest.startsWith(k)); if (!k) return null; out.push(k); rest = rest.slice(k.length).trim(); } return out; }
  sample(k) { return (this.heard ??= {})[k] ??= this.ctx.decodeAudioData(Uint8Array.from(atob(this.lines[k]), c => c.charCodeAt(0)).buffer); }
  hush() { window.speechSynthesis?.cancel(); this.endSpeech?.(); }
  // Resolves when the words are over, even in a browser that has no voice or never says it finished.
  say(text) {
    this.hush(); if (!this.ctx || this.muted) return new Promise(r => setTimeout(r, 900));
    return new Promise(done => {
      let tm, on = []; const end = this.endSpeech = () => { if (this.endSpeech !== end) return; this.endSpeech = null; clearTimeout(tm); on.forEach(n => { try { n.stop(); } catch (e) { } }); this.speaking = false; this.level(); done(); };
      this.speaking = true; this.level(); const parts = this.pieces(text); if (!parts) return this.robot(text, end, t => tm = t); tm = setTimeout(end, 9000);
      Promise.all(parts.map(k => this.sample(k))).then(bufs => {
        if (this.endSpeech !== end) return; const c = this.ctx; let t = c.currentTime + 0.03; for (const b of bufs) { const n = c.createBufferSource(); n.buffer = b; n.connect(this.voice); n.start(t); on.push(n); t += b.duration + 0.06; }
        clearTimeout(tm); tm = setTimeout(end, (t - c.currentTime) * 1000);
      }, () => this.robot(text, end, t => { clearTimeout(tm); tm = t; }));
    });
  }
  robot(text, end, timer) {
    if (!window.speechSynthesis) return timer(setTimeout(end, 900)); this.lastRobot = text;
    const u = this.utter = new SpeechSynthesisUtterance(text); if (this.browserVoice) { u.voice = this.browserVoice; u.lang = this.browserVoice.lang; } u.rate = 0.98; u.pitch = 1.1; u.onend = u.onerror = end; timer(setTimeout(end, 1200 + text.length * 95)); speechSynthesis.speak(u);
  }
}
