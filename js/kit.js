// Shared materials and small shape helpers. Every material bends with the road.
import * as THREE from '../vendor/three.module.js';
import { find } from './skins.js';
export { THREE };
// Soft light: it wraps round every shape instead of stopping at a hard edge, with a gentle glow along the outline and calmer colours.
const chunk = THREE.ShaderChunk, soften = (name, a, b) => { chunk[name] = chunk[name].replace(a, b); };
soften('lights_physical_pars_fragment', 'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\tvec3 irradiance', 'float dotNL = saturate( dot( geometryNormal, directLight.direction ) * 0.62 + 0.38 );\n\tvec3 irradiance');
soften('lights_physical_pars_fragment', 'reflectedLight.directSpecular += irradiance * specularBRDF', 'reflectedLight.directSpecular += saturate( dot( geometryNormal, directLight.direction ) ) * directLight.color * specularBRDF'); // shine keeps the plain light, or it sparkles at the edges
chunk.lights_fragment_end += '\nreflectedLight.indirectDiffuse += material.diffuseColor * pow3( 1.0 - saturate( dot( normal, geometryViewDir ) ) ) * 0.22;';
chunk.opaque_fragment = 'outgoingLight = mix( vec3( dot( outgoingLight, vec3( 0.3, 0.59, 0.11 ) ) ), outgoingLight, 0.86 );\n' + chunk.opaque_fragment;
export const bend = { value: new THREE.Vector2(0, -0.0016) };
export function bendy(m, extra, key = 'plain') {
  m.onBeforeCompile = s => {
    s.uniforms.uBend = bend; extra?.(s);
    s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n float bz=max(0.,-mvPosition.z-9.); mvPosition.xy+=uBend*bz*bz; gl_Position=projectionMatrix*mvPosition;');
  };
  m.customProgramCacheKey = () => key; return m;
}
export const fine = { value: 1 }; // 1: bumps are drawn. 0: colours only, for slower laptops
// Raises and lowers the light on a surface by its height `h`, so it looks bumpy without extra shapes.
export const BUMP = `vec3 bump(vec3 n,vec2 dh,float k){vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r=cross(b,n),q=cross(n,a);float d=dot(a,r);
  return normalize(abs(d)*n-sign(d)*k*(dh.x*r+dh.y*q));}\n`;
// Wraps a surface round any shape from three sides, so shapes need no unwrapping and parts of any size match.
// ts: repeats per metre. amt: how strong the light and dark are. bump: height in metres. grad: [low y, high y, darkness at the bottom].
export function skin(m, name, { ts = 0.8, amt = 0.4, bump = 0.03, grad = [0, 1, 0] } = {}) {
  const { map, mask } = find(name), u = { uFine: fine, uSkin: { value: map }, uMask: { value: mask }, uAmt: { value: new THREE.Vector3(ts, amt * 0.5, bump * 0.4) }, uGrad: { value: new THREE.Vector3(...grad) } };
  return bendy(m, s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'varying vec3 vAt,vFace; varying float vUp;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vAt=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz)); vFace=abs(normal); vUp=position.y;
      #ifdef USE_INSTANCING
        vAt+=instanceMatrix[3].xyz*vec3(.37,0.,.37);
      #endif`);
    s.fragmentShader = 'varying vec3 vAt,vFace; varying float vUp; uniform sampler2D uSkin; uniform vec4 uMask; uniform vec3 uAmt,uGrad; uniform float uFine; float high; vec2 rise;\n' + s.fragmentShader
      .replace('void main() {', BUMP + 'void main() {')
      .replace('#include <color_fragment>', `#include <color_fragment>
        // only the sides that face us are read, and the slope only close by, where it can be seen
        vec3 q3=vAt*uAmt.x,qx=dFdx(q3)*1.7,qy=dFdy(q3)*1.7,w3=vFace*vFace; w3*=w3; w3/=w3.x+w3.y+w3.z+1e-5; w3=max(w3-.12,0.); w3/=w3.x+w3.y+w3.z+1e-5; high=0.; rise=vec2(0.);
        vec2 f,fx,fy; float hx=0.,hy=0.,hz=0.,h0;
        if(w3.x>0.) hx=dot(textureGrad(uSkin,q3.zy,qx.zy,qy.zy),uMask); if(w3.y>0.) hy=dot(textureGrad(uSkin,q3.xz,qx.xz,qy.xz),uMask); if(w3.z>0.) hz=dot(textureGrad(uSkin,q3.xy,qx.xy,qy.xy),uMask);
        high=dot(vec3(hx,hy,hz),w3);
        if(w3.x>max(w3.y,w3.z)){f=q3.zy;fx=qx.zy;fy=qy.zy;h0=hx;}else if(w3.y>w3.z){f=q3.xz;fx=qx.xz;fy=qy.xz;h0=hy;}else{f=q3.xy;fx=qx.xy;fy=qy.xy;h0=hz;}
        if(uFine>.5&&dot(fx,fx)+dot(fy,fy)<.0006) rise=vec2(dot(textureGrad(uSkin,f+fx,fx,fy),uMask),dot(textureGrad(uSkin,f+fy,fx,fy),uMask))-h0;
        diffuseColor.rgb*=(1.+(high-.5)*2.*uAmt.y)*(1.-uGrad.z*(1.-smoothstep(uGrad.x,uGrad.y,vUp)));`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=bump(normal,rise,uAmt.z);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+(.5-high)*.25,.05,1.);');
  }, 'skin');
}
export const shine = { env: null }; // a small picture of the sky for glossy things to reflect
const cache = {};
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o); if (cache[key]) return cache[key];
  const { tex, ts, amt, bump, grad, ...rest } = o, m = new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...rest });
  if (m.roughness <= 0.4 && shine.env) { m.envMap = shine.env; m.envMapIntensity = 0.7; }
  return cache[key] = tex ? skin(m, tex, { ts, amt, bump, grad }) : bendy(m);
}
// ready-made surfaces
export const furry = (c, o) => mat(c, { roughness: 0.92, tex: 'fur', ts: 0.95, amt: 0.3, bump: 0.035, ...o }), rocky = (c, o) => mat(c, { roughness: 0.88, tex: 'stone', ts: 0.42, amt: 0.42, bump: 0.07, ...o });
export const woody = (c, o) => mat(c, { roughness: 0.9, tex: 'bark', ts: 0.6, amt: 0.5, bump: 0.09, ...o }), leafy = (c, o) => mat(c, { roughness: 0.85, tex: 'leaf', ts: 0.5, amt: 0.42, bump: 0.07, ...o });
export const snowy = (c, o) => mat(c, { roughness: 0.8, tex: 'snow', ts: 0.6, amt: 0.14, bump: 0.12, ...o }), planky = (c, o) => mat(c, { roughness: 0.75, tex: 'grain', ts: 0.55, amt: 0.4, bump: 0.05, ...o });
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
