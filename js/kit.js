// Shared materials and small shape helpers. Every material bends with the road.
import * as THREE from '../vendor/three.module.js';
export { THREE };
export const bend = { value: new THREE.Vector2(0, -0.0016) };
export function bendy(m, extra) {
  m.onBeforeCompile = s => {
    s.uniforms.uBend = bend; extra?.(s);
    s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n float bz=max(0.,-mvPosition.z-9.); mvPosition.xy+=uBend*bz*bz; gl_Position=projectionMatrix*mvPosition;');
  };
  return m;
}
const cache = {};
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  return cache[key] ??= bendy(new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o }));
}
export function mesh(geo, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) {
  const o = new THREE.Mesh(geo, typeof m === 'number' ? mat(m) : m);
  o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; return o;
}
export const ball = new THREE.SphereGeometry(1, 36, 26);
export const cyl = new THREE.CylinderGeometry(1, 1, 1, 24);
export const cone = new THREE.ConeGeometry(1, 1, 20);
export const pill = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);
export function group(...kids) { const g = new THREE.Group(); g.add(...kids); return g; }
export function starShape(r = 1, inner = 0.52) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? r * inner : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  s.closePath(); return s;
}
export const starGeo = new THREE.ExtrudeGeometry(starShape(0.42), { depth: 0.12, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.08, bevelSegments: 3 }).center();
export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (k) => k * k * (3 - 2 * k);
export class RoundBox extends THREE.ExtrudeGeometry { // a box with soft edges
  constructor(w, h, d, q = 0.14) { const r = Math.min(q, w / 2 - 0.01, h / 2 - 0.01), k = Math.min(0.08, d / 3), a = w / 2 - k, b = h / 2 - k, s = new THREE.Shape(); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); super(s, { depth: d - k * 2, bevelEnabled: true, bevelSize: k, bevelThickness: k, bevelSegments: 3, curveSegments: 6 }); this.translate(0, 0, k - d / 2); }
}
