// The film look: one light pass over the finished picture that gives every land its own mood. Kept gentle, so things on the road stay easy to see.
import { THREE, clamp } from './kit.js';
// low, high: colour pushed into the shadows and the highlights. lift: how soft the blacks are. con: contrast. sat: colour strength. glow: halo round bright things. vig: darker corners
const look = (low, high, lift, con, sat, glow, vig) => [...low, ...high, lift, con, sat, glow, vig];
export const LOOKS = [
  look([-0.030, 0.004, 0.070], [0.050, 0.022, -0.045], 0.026, 0.30, 1.14, 0.24, 0.13), // Blossom Valley: honey-coloured morning
  look([-0.050, 0.014, 0.085], [0.060, -0.018, 0.020], 0.030, 0.34, 1.12, 0.46, 0.24), // Glowing Woods: teal dusk, rosy light
  look([-0.045, 0.006, 0.085], [0.040, 0.012, -0.012], 0.014, 0.38, 1.18, 0.16, 0.09), // Snowy Peaks: blue shade, peach sun
  look([-0.060, 0.026, 0.062], [0.050, 0.020, -0.040], 0.018, 0.34, 1.16, 0.22, 0.10), // Sunny Beach: teal and gold
  look([-0.040, 0.022, 0.034], [0.055, 0.032, -0.045], 0.012, 0.36, 1.08, 0.34, 0.22), // Wild Jungle: emerald shade, golden sun
  look([0.022, -0.022, 0.070], [0.012, 0.010, 0.030], 0.024, 0.36, 1.16, 0.55, 0.26) //  Outer Space: indigo and neon
];
const BOSS = look([0.012, -0.012, 0.022], [0.012, -0.004, -0.010], -0.010, 0.10, 0.0, 0.04, 0.12), PARTY = look([0.014, -0.006, 0.010], [0.022, 0.006, -0.018], 0.010, 0.0, 0.05, 0.14, 0.02), CARD = look([-0.012, 0, 0.03], [0.024, 0.008, -0.026], 0.02, 0.2, 1.06, 0, 0);
export class Grade {
  constructor(gl) {
    this.gl = gl; this.now = null; this.size = new THREE.Vector2(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene(); const v = () => ({ value: new THREE.Vector3() }), n = () => ({ value: 0 });
    this.u = { pic: { value: null }, low: v(), high: v(), lift: n(), con: n(), sat: n(), glow: n(), vig: n(), big: n() };
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 at; void main(){at=uv; gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 at; uniform sampler2D pic; uniform vec3 low,high; uniform float lift,con,sat,glow,vig,big;
        const vec3 W=vec3(.2126,.7152,.0722);
        vec3 soft(vec2 d){return max(textureLod(pic,at+d,big).rgb-.62,0.);}
        void main(){ vec3 c=texture2D(pic,at).rgb;
          if(glow>0.){ vec2 r=vec2(.012,.02); vec3 g=(soft(r)+soft(-r)+soft(vec2(r.x,-r.y))+soft(vec2(-r.x,r.y)))*.25; c=1.-(1.-c)*(1.-g*glow); }
          c=mix(c,c*c*(3.-2.*c),con);
          float l=dot(c,W); c+=low*(1.-smoothstep(.05,.62,l))+high*smoothstep(.42,.95,l)*(.2+.8*smoothstep(-.1,.16,c.r-c.b)); // blue skies and white snow stay clean
          l=dot(c,W); float vivid=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)); c=mix(vec3(l),c,1.+(sat-1.)*(1.-vivid*.7));
          c=lift*vec3(.9,.88,1.12)+c*(1.-lift);
          vec2 q=at-vec2(.5,.47); c*=1.-vig*smoothstep(.16,.62,dot(q,q)*1.35)*vec3(1.,.96,.82);
          c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
          gl_FragColor=vec4(c,1.); }` })); quad.frustumCulled = false; this.scene.add(quad);
  }
  // blends towards the look for this spot on the road; mood: 'boss' or 'party' adds a little on top
  aim([l, n, k], mood, dt) {
    const add = mood === 'boss' ? BOSS : mood === 'party' ? PARTY : null, to = LOOKS[l].map((v, i) => v + (LOOKS[n][i] - v) * k + (add ? add[i] : 0)); if (!this.now) this.now = to; const e = 1 - Math.exp(-dt * 2.2); this.now = this.now.map((v, i) => v + (to[i] - v) * e);
  }
  // takes the picture that was just drawn on the canvas and puts it back graded
  draw(halo = true, w = this.now) {
    const gl = this.gl, s = gl.getDrawingBufferSize(this.size), u = this.u; let t = this.tex; if (!t || t.image.width !== s.x || t.image.height !== s.y) { t?.dispose(); t = this.tex = new THREE.FramebufferTexture(s.x, s.y); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; u.pic.value = t; }
    t.generateMipmaps = halo; const f = halo ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; if (t.minFilter !== f) { t.minFilter = f; t.needsUpdate = true; } gl.copyFramebufferToTexture(t);
    u.low.value.set(w[0], w[1], w[2]); u.high.value.set(w[3], w[4], w[5]); u.lift.value = w[6]; u.con.value = clamp(w[7]); u.sat.value = w[8]; u.glow.value = halo ? w[9] : 0; u.vig.value = w[10]; u.big.value = Math.max(0, Math.log2(s.y / 36));
    const auto = gl.autoClear; gl.autoClear = false; gl.render(this.scene, this.cam); gl.autoClear = auto;
  }
  card() { this.draw(false, CARD); }
}
