// Smooth, sculpted shapes. blob() melts simple forms together into one skin; noodle() makes a bendy tube that follows a chain of bones.
import { THREE } from './kit.js';
const C = h => new THREE.Color(h), hyp = Math.hypot;
// A form: { at: [x, y, z], r: [rx, ry, rz] } is an egg, with { box, round } a soft box, with { to: [x, y, z], r: [r1, r2] } a tapering sausage.
// k: how far it melts into the rest. c: its colour. tilt: turn round the z axis.
function dist(f, x, y, z) {
  x -= f.at[0]; y -= f.at[1]; z -= f.at[2]; if (f.tilt) { const c = f.cos ??= Math.cos(f.tilt), s = f.sin ??= Math.sin(f.tilt), q = x * c + y * s; y = y * c - x * s; x = q; }
  if (f.box) { const a = Math.abs(x) - f.box[0] + f.round, b = Math.abs(y) - f.box[1] + f.round, d = Math.abs(z) - f.box[2] + f.round; return hyp(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0)) + Math.min(Math.max(a, b, d), 0) - f.round; }
  if (f.to) { const a = f.to[0] - f.at[0], b = f.to[1] - f.at[1], d = f.to[2] - f.at[2], t = Math.min(1, Math.max(0, (x * a + y * b + z * d) / (a * a + b * b + d * d))); return hyp(x - a * t, y - b * t, z - d * t) - (f.r[0] + (f.r[1] - f.r[0]) * t); }
  const [a, b, d] = f.r, m = hyp(x / a, y / b, z / d), n = hyp(x / (a * a), y / (b * b), z / (d * d)); return n ? m * (m - 1) / n : -Math.min(a, b, d);
}
// paint: patches of another colour on the finished skin, { at, r, c, edge }, only on the front unless back is set
export function blob(forms, { cell = 0.05, paint = [], color = 0xffffff } = {}) {
  const field = (x, y, z) => { let v = 1e9; for (const f of forms) { const d = dist(f, x, y, z), k = f.k ?? 0.12, h = Math.max(k - Math.abs(v - d), 0) / k; v = Math.min(v, d) - h * h * k / 4; } return v; };
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const f of forms) for (const p of [f.at, f.to || f.at]) { const q = f.box ? hyp(...f.box) : Math.max(...f.r); for (let i = 0; i < 3; i++) { const e = f.tilt || f.to || f.box ? q : f.r[i]; lo[i] = Math.min(lo[i], p[i] - e - cell * 2.5); hi[i] = Math.max(hi[i], p[i] + e + cell * 2.5); } }
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1), at = (i, j, k) => i + n[0] * (j + n[1] * k), V = new Float32Array(n[0] * n[1] * n[2]), id = new Int32Array(V.length).fill(-1), pos = [], idx = [];
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) V[at(i, j, k)] = field(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) { // one point in every cell that the skin passes through
    let x = 0, y = 0, z = 0, m = 0; const v = q => V[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))];
    for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) if (!(q & b)) { const a = v(q), c = v(q | b); if (a < 0 !== c < 0) { const t = a / (a - c); x += (q & 1) + (b === 1 ? t : 0); y += (q >> 1 & 1) + (b === 2 ? t : 0); z += (q >> 2) + (b === 4 ? t : 0); m++; } }
    if (m) { id[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / m) * cell, lo[1] + (j + y / m) * cell, lo[2] + (k + z / m) * cell); }
  }
  const quad = (a, b, c, d, flip) => flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d);
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const a = V[at(i, j, k)] < 0;
    if (a !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !a);
    if (a !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !a);
    if (a !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !a); }
  const nor = new Float32Array(pos.length), col = new Float32Array(pos.length), e = cell * 0.4, base = C(color), cs = forms.map(f => f.c === undefined ? base : C(f.c)), ps = paint.map(q => C(q.c)), tint = C(0);
  for (let q = 0; q < pos.length; q += 3) {
    let [x, y, z] = pos.slice(q, q + 3), gx, gy, gz; for (let r = 0; r < 2; r++) { gx = field(x + e, y, z) - field(x - e, y, z); gy = field(x, y + e, z) - field(x, y - e, z); gz = field(x, y, z + e) - field(x, y, z - e); const l = hyp(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (!r) { const d = Math.max(-cell, Math.min(cell, field(x, y, z))); x -= gx * d; y -= gy * d; z -= gz * d; } }
    pos[q] = x; pos[q + 1] = y; pos[q + 2] = z; nor[q] = gx; nor[q + 1] = gy; nor[q + 2] = gz;
    let R = 0, G = 0, B = 0, W = 0; forms.forEach((f, i) => { const w = Math.exp(-Math.max(-0.02, dist(f, x, y, z)) * 38); R += cs[i].r * w; G += cs[i].g * w; B += cs[i].b * w; W += w; }); tint.setRGB(R / W, G / W, B / W);
    paint.forEach((p, i) => { const m = hyp((x - p.at[0]) / p.r[0], (y - p.at[1]) / p.r[1], p.r[2] ? (z - p.at[2]) / p.r[2] : 0), s = p.edge ?? 0.14, t = Math.min(1, Math.max(0, (1 + s - m) / (2 * s))), f = p.back ? 1 : Math.min(1, Math.max(0, gz * 4 + 0.6)); tint.lerp(ps[i], t * t * (3 - 2 * t) * f); });
    col[q] = tint.r; col[q + 1] = tint.g; col[q + 2] = tint.b;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
export function clay(geometry, material) { const m = new THREE.Mesh(geometry, material); m.castShadow = m.receiveShadow = true; return m; }
// bones: a chain of THREE.Bone, already in place under `parent`. end: where the last bone stops, measured from it.
// size(t): thickness from 0 to 1 along the tube. o: { flat, color(t), round, soft: how gently it bends }
export function noodle(parent, bones, end, size, material, { flat = 1, color = () => 0xffffff, soft = 0.13, rings = 22, sides = 14, grow = 1 } = {}) {
  parent.updateWorldMatrix(true, true); const V = (x, y, z) => new THREE.Vector3(x, y, z), back = parent.matrixWorld.clone().invert(), P = bones.map(b => V(0, 0, 0).applyMatrix4(b.matrixWorld).applyMatrix4(back)); P.push(end.clone().applyMatrix4(bones.at(-1).matrixWorld).applyMatrix4(back));
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1])); const all = L.at(-1), dir = P.at(-1).clone().sub(P[0]).normalize(), side = Math.abs(dir.x) > 0.9 ? V(0, 0, 1) : V(1, 0, 0), up = dir.clone().cross(side).normalize(), right = up.clone().cross(dir).normalize();
  const r0 = size(0), r1 = size(1) * grow, rows = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; rows.push([-Math.cos(a) * r0 * 0.9, Math.sin(a) * r0, Math.sin(a), 0]); } for (let i = 1; i < rings; i++) rows.push([i / rings * all, size(i / rings), 1, i / rings]); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; rows.push([all + Math.sin(a) * r1 * 0.9, Math.cos(a) * size(1), Math.cos(a), 1]); }
  const pos = [], nor = [], col = [], si = [], sw = [], idx = [], c = C(0), S = t => t * t * (3 - 2 * t);
  rows.forEach(([l, r, , t], n) => { const q = Math.min(all, Math.max(0, l)); let s = 0; while (s < bones.length - 1 && q > L[s + 1]) s++; const at = P[s].clone().lerp(P[s + 1], (q - L[s]) / (L[s + 1] - L[s])).addScaledVector(dir, l - q), a = rows[Math.max(0, n - 1)], b = rows[Math.min(rows.length - 1, n + 1)], slope = (b[1] - a[1]) / Math.max(1e-4, b[0] - a[0]);
    let w = [s, s, 1, 0]; const before = q - L[s], after = L[s + 1] - q; if (s > 0 && before < soft) w = [s, s - 1, 0.5 + 0.5 * S(before / soft), 0]; else if (s < bones.length - 1 && after < soft) w = [s, s + 1, 0.5 + 0.5 * S(after / soft), 0]; c.set(color(t));
    for (let i = 0; i <= sides; i++) { const h = i / sides * Math.PI * 2, x = Math.cos(h), y = Math.sin(h), p = at.clone().addScaledVector(right, x * r).addScaledVector(up, y * r * flat), m = right.clone().multiplyScalar(x).addScaledVector(up, y / flat).normalize().addScaledVector(dir, Math.max(-9, Math.min(9, -slope))).normalize(); pos.push(p.x, p.y, p.z); nor.push(m.x, m.y, m.z); col.push(c.r, c.g, c.b); si.push(w[0], w[1], 0, 0); sw.push(w[2], 1 - w[2], 0, 0); } });
  const k = sides + 1; for (let n = 0; n < rows.length - 1; n++) for (let i = 0; i < sides; i++) { const a = n * k + i; idx.push(a, a + k, a + 1, a + 1, a + k, a + k + 1); }
  const g = new THREE.BufferGeometry(); for (const [n, v, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['skinWeight', sw, 4]]) g.setAttribute(n, new THREE.Float32BufferAttribute(v, s)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setIndex(idx);
  // the winding must face outwards whichever way the tube runs
  const A = V(...pos.slice(8 * k * 3, 8 * k * 3 + 3)), B = V(...pos.slice(9 * k * 3, 9 * k * 3 + 3)), D = V(...pos.slice((8 * k + 1) * 3, (8 * k + 1) * 3 + 3)); if (B.sub(A).cross(D.sub(A)).dot(V(...nor.slice(8 * k * 3, 8 * k * 3 + 3))) < 0) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx);
  const m = new THREE.SkinnedMesh(g, material); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; parent.add(m); m.updateWorldMatrix(true, false); m.bind(new THREE.Skeleton(bones)); return m;
}
// a cone with a soft, rounded tip, the same size as the plain one
export const nub = new THREE.LatheGeometry([[0, -0.5], [0.8, -0.5], [0.97, -0.46], [1, -0.38], [0.93, -0.2], [0.78, 0.02], [0.6, 0.2], [0.42, 0.34], [0.26, 0.44], [0.12, 0.49], [0, 0.5]].map(q => new THREE.Vector2(...q)), 18);
