// Surface textures, all drawn by the code below when the game starts: nothing to download.
// Three tiling pictures hold four surfaces each, one per colour channel, as heights from 0 (deep) to 1 (raised).
import * as THREE from '../vendor/three.module.js';
const N = 384, mod = (a, n) => ((a % n) + n) % n, fract = x => x - Math.floor(x), clamp = v => Math.min(1, Math.max(0, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const hash = (x, y, s) => fract(Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453);
// smooth noise that repeats after px cells across and py cells down
const table = {};
function noise(u, v, px, py, s) {
  const t = table[px + '_' + py + '_' + s] ??= Float32Array.from({ length: px * py }, (_, i) => hash(i % px, Math.floor(i / px), s));
  const x = u * px, y = v * py, i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  const a = mod(i, px), b = mod(i + 1, px), c = mod(j, py) * px, d = mod(j + 1, py) * px; return (t[c + a] * (1 - f) + t[c + b] * f) * (1 - g) + (t[d + a] * (1 - f) + t[d + b] * f) * g;
}
const fbm = (u, v, p, oct, s) => { let a = 0, w = 0.5, t = 0; for (let i = 0; i < oct; i++) { a += w * noise(u, v, p << i, p << i, s + i); t += w; w /= 2; } return a / t; };
// distance to the nearest and second nearest of n x n scattered points, and which one it was
const pts = {}, near = [0, 0, 0];
function cells(u, v, n, s, jitter = 0.8) {
  const p = pts[n + '_' + s] ??= Float32Array.from({ length: n * n * 3 }, (_, i) => hash(Math.floor(i / 3), i % 3, s));
  const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = 0;
  for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { const k = (mod(j + q, n) * n + mod(i + r, n)) * 3, dx = i + r + 0.5 + (p[k] - 0.5) * jitter - x, dy = j + q + 0.5 + (p[k + 1] - 0.5) * jitter - y, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; id = p[k + 2]; } else if (d < b) b = d; }
  near[0] = Math.sqrt(a); near[1] = Math.sqrt(b); near[2] = id; return near;
}
const draw = {
  fur(u, v) { const w = u + (noise(u, v, 6, 6, 1) - 0.5) * 0.07; return clamp((noise(w, v, 64, 9, 2) * 0.55 + noise(w, v, 128, 16, 3) * 0.45 - 0.5) * 1.7 + 0.5); },
  bark(u, v) { const w = u + (fbm(u, v, 4, 3, 5) - 0.5) * 0.16, r = 1 - Math.abs(noise(w, v, 14, 3, 6) * 2 - 1); return clamp(0.15 + smooth(0.15, 0.85, 1 - r) * 0.62 + (noise(w, v, 90, 12, 7) - 0.5) * 0.5 + 0.12); },
  stone(u, v) { const w = (fbm(u, v, 6, 2, 9) - 0.5) * 0.12, c = cells(u + w, v - w, 4, 10), crack = smooth(0, 0.07, c[1] - c[0]); return clamp((0.3 + fbm(u, v, 8, 5, 11) * 0.75) * (0.45 + 0.55 * crack) - 0.05); },
  leaf(u, v) { const w = u + (noise(u, v, 9, 9, 13) - 0.5) * 0.1, a = cells(w, v, 20, 14, 1), h = 0.75 - a[0] * 0.75 + (a[2] - 0.5) * 0.35, b = cells(v + 0.37, w, 13, 15, 1); return clamp(Math.max(h, 0.62 - b[0] * 0.8 + (b[2] - 0.5) * 0.3) + (fbm(u, v, 5, 2, 12) - 0.5) * 0.5); },
  grass(u, v) { const w = u + (noise(u, v, 12, 12, 16) - 0.5) * 0.045; return clamp((noise(w, v, 90, 26, 17) * 0.55 + noise(v, w, 60, 40, 18) * 0.2 + fbm(u, v, 7, 3, 19) * 0.5 - 0.62) * 1.9 + 0.5); },
  snow(u, v) { const g = noise(u, v, 200, 200, 21); return clamp(fbm(u, v, 5, 4, 22) * 0.85 + 0.05 + (g > 0.9 ? (g - 0.9) * 5 : 0)); },
  grain(u, v) { const row = Math.floor(v * 6), e = fract(v * 6), w = v + (noise(u, v, 5, 6, 24) - 0.5) * 0.06, l = 0.5 + 0.5 * Math.sin(w * 6.2832 * 42 + noise(u, v, 4, 12, 25) * 7), gap = smooth(0, 0.07, Math.min(e, 1 - e)), off = hash(row, 3, 26), j = fract(u + off), joint = smooth(0, 0.012, Math.min(j, 1 - j)); return clamp((0.42 + l * 0.22 + noise(u, v, 10, 120, 27) * 0.25 + (off - 0.5) * 0.22) * gap * joint); },
  scale(u, v) { let d = 9; const y = v * 14, j = Math.floor(y); for (let q = -1; q < 2; q++) { const o = (j + q) & 1 ? 0.5 : 0, x = u * 12 - o, dx = x - Math.floor(x) - 0.5, dy = y - (j + q) - 0.5; d = Math.min(d, dx * dx + dy * dy * 0.8); } return smooth(0, 1, 1.12 - d * 2.6); },
  knit(u, v) { const x = u * 18, col = fract(x), s = fract(v * 14 + Math.abs(col - 0.5) * 1.1); return clamp(0.12 + Math.sin(s * Math.PI) * 0.75 * smooth(0, 0.22, Math.min(col, 1 - col)) + (hash(Math.floor(u * 256), Math.floor(v * 256), 30) - 0.5) * 0.14); },
  cobble(u, v) { const c = cells(u, v, 6, 32, 0.62), e = smooth(0.02, 0.32, c[1] - c[0]); return clamp(e * (0.62 + c[2] * 0.3) + (fbm(u, v, 24, 3, 33) - 0.5) * 0.34 + 0.05); },
  metal(u, v) { const a = fract(u * 4), b = fract(v * 4), g = smooth(0, 0.035, Math.min(a, 1 - a, b, 1 - b)), da = Math.min(a, 1 - a) - 0.13, db = Math.min(b, 1 - b) - 0.13, r = da * da + db * db < 0.0022 ? 0.32 : 0; return clamp(0.14 + g * 0.42 + r + (noise(u, v, 5, 240, 35) - 0.5) * 0.14); },
  mist(u, v) { const w = fbm(u, v, 3, 3, 40) * 0.25; return smooth(0.22, 0.8, fbm(u + w, v + w, 4, 6, 41)); }
};
const sheets = [['fur', 'bark', 'stone', 'leaf'], ['grass', 'snow', 'grain', 'scale'], ['knit', 'cobble', 'metal', 'mist']];
export const sheet = sheets.map(names => {
  const data = new Uint8Array(N * N * 4); names.forEach((n, c) => { const f = draw[n]; for (let y = 0, i = c; y < N; y++) for (let x = 0; x < N; x++, i += 4) data[i] = f(x / N, y / N) * 255; });
  const t = new THREE.DataTexture(data, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
});
// Where a surface lives: which picture, and which channel of it.
export function find(name) { for (let i = 0; i < 3; i++) { const c = sheets[i].indexOf(name); if (c >= 0) return { map: sheet[i], mask: new THREE.Vector4(...[0, 1, 2, 3].map(k => +(k === c))) }; } throw new Error('No surface called ' + name); }
