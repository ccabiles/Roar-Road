// The picture-instruction child: one jointed figure, drawn as SVG, that acts out every move.
import { POSES } from './hero.js';
const S = Math.sin, K = Math.cos;
function figure({ arm = [0.35, 0.2], leg = [[0.12, 0], [0.12, 0]], y = 0, lean = 0, crouch = 0, swing = 0, mouth = 0, finger = 0 }) {
  const cy = 118 + y + crouch * 34, sh = cy - 34 + crouch * 8, hip = cy + 10, head = sh - 31 + crouch * 6, out = [], line = (p, c, w) => out.push(`<polyline points="${p.map(q => q.map(v => v.toFixed(1)).join()).join(' ')}" stroke="${c}" stroke-width="${w}"/>`);
  [-1, 1].forEach((s, i) => {
    const [sp, lift] = leg[i], up = Math.max(lift, swing * s), hx = 100 + s * 9, foot = 190 + y, bent = up > 0.05 || crouch;
    const kx = hx + s * (S(sp) * 30 + crouch * 22) + (up > 0.05 ? s * 9 * up : 0), ky = bent ? hip + 28 - up * 16 - crouch * 12 : (hip + foot) / 2, fx = hx + s * (S(sp) * 66 + crouch * 6), fy = foot - (S(sp) * 8) - up * 44;
    line([[hx, hip], [kx, ky], [fx, fy]], '#2458c9', 17); line([[fx, fy + 2], [fx + s * 9, fy + 2]], '#ffc21a', 15);
  });
  line([[100, sh + 9], [100, hip - 1]], '#ff5a5f', 39);
  const hands = [-1, 1].map((s, i) => { const a = Array.isArray(arm[0]) ? arm[i] : arm, sx = 100 + s * 17, ex = sx + s * S(a[0]) * 24, ey = sh + 4 + K(a[0]) * 24, wx = ex + s * S(a[1]) * 24, wy = ey + K(a[1]) * 24; return [[sx, sh + 5], [ex, ey], [wx, wy]]; });
  const arms = () => hands.forEach(h => { line(h, '#ffb889', 13); line([h[0], [h[0][0] * 0.6 + h[1][0] * 0.4, h[0][1] * 0.6 + h[1][1] * 0.4]], '#ff5a5f', 16); });
  const high = hands.some(h => h[2][1] < head + 14 && Math.abs(h[2][0] - 100) < 30); if (!high) arms();
  out.push(`<circle cx="100" cy="${head}" r="25" fill="#ffb889" stroke="none"/><path d="M75 ${head - 1}a25 25 0 0 1 50 0c-8-10-14-13-22-13-10 0-20 4-28 13z" fill="#5b3022" stroke="none"/><circle cx="91" cy="${head + 3}" r="3.4" fill="#2a1a2e" stroke="none"/><circle cx="109" cy="${head + 3}" r="3.4" fill="#2a1a2e" stroke="none"/>`);
  out.push(mouth ? `<ellipse cx="100" cy="${head + 14}" rx="${5 + mouth * 3}" ry="${3 + mouth * 5}" fill="#8c2140" stroke="none"/>` : finger ? `<circle cx="100" cy="${head + 13}" r="3" fill="#8c2140" stroke="none"/>` : `<path d="M92 ${head + 11}q8 7 16 0" stroke="#8c2140" stroke-width="3.4" fill="none"/>`);
  if (high) arms();
  if (finger) line([[100 + 40, sh + 30], [104, head + 32], [101, head + 14]], '#ffb889', 9);
  return `<g transform="rotate(${lean} 100 190) translate(${lean * 1.6} 0)">${out.join('')}</g>`;
}
const arrow = (x, y, r, k) => `<path d="M0 -20L20 4H8V20H-8V4H-20z" transform="translate(${x} ${y}) rotate(${r}) scale(${k})" fill="#ff8a1f" stroke="none"/>`;
export function drawKid(svg, move, t) {
  const c = (t * 1.1) % 1, up = Math.max(0, S(c * Math.PI * 2)); let g = '';
  if (move === 'jump') g = figure({ y: -up * 34, crouch: c > 0.55 ? S((c - 0.55) / 0.45 * Math.PI) * 0.45 : 0, arm: up > 0.1 ? [2.4, 2.7] : [0.5, 0.3] }) + arrow(32, 90 - up * 24, 0, 1.1) + arrow(168, 90 - up * 24, 0, 1.1);
  else if (move === 'duck') { const k = Math.min(1, Math.max(0, S(t * 3) * 1.6 + 0.6)); g = figure({ crouch: k, arm: [0.7, 0.9] }) + arrow(32, 90 + k * 24, 180, 1.1) + arrow(168, 90 + k * 24, 180, 1.1); }
  else if (move === 'left' || move === 'right') { const s = move === 'left' ? -1 : 1, k = (t * 0.9) % 1; g = `<g transform="translate(${s * (k * 40 - 24)} 0)">${figure({ lean: s * 5, swing: S(t * 9), arm: [0.8, 0.7] })}</g>` + arrow(100 + s * 78, 118, s * 90, 1.25); }
  else if (move === 'run') { const s = S(t * 12); g = figure({ y: -Math.abs(s) * 6, swing: s, arm: [[0.55 + s * 0.4, 2.2], [0.55 - s * 0.4, 2.2]] }); }
  else if (move === 'spin') { const k = Math.cos(t * 5); g = `<g transform="translate(${100 - 100 * k} 0) scale(${Math.abs(k) < 0.08 ? 0.08 : k} 1)">${figure({ arm: [1.3, 1.5] })}</g><path d="M38 176a66 20 0 1 0 128-6" stroke="#ff8a1f" stroke-width="8" fill="none"/><path d="M156 176l12-22 10 23z" fill="#ff8a1f" stroke="none"/>`; }
  else if (move === 'throw') { const k = (t * 1.2) % 1, wind = k < 0.45, a = wind ? 2.6 + k : 2.9 - Math.min(1, (k - 0.45) * 5) * 1.9, q = Math.max(0, (k - 0.55) / 0.45); g = figure({ arm: [[0.5, 0.3], [a, wind ? 3.6 : a - 0.2]], lean: wind ? -5 : 6 }) + (wind ? `<circle cx="132" cy="22" r="11" fill="#fff" stroke="#3f9bff" stroke-width="5"/>` : `<circle cx="${140 + q * 46}" cy="${58 - S(q * Math.PI) * 26 + q * 10}" r="11" fill="#fff" stroke="#3f9bff" stroke-width="5"/>`); }
  else if (move === 'hide') { const k = Math.min(1, Math.max(0, S(t * 3) * 1.6 + 0.7)); g = figure({ crouch: k, arm: [0.7, 0.9] }) + `<rect x="46" y="146" width="108" height="52" rx="14" fill="#8fd0f2" stroke="#fff" stroke-width="5"/>` + arrow(22, 120, -90, 0.9) + arrow(178, 120, 90, 0.9); }
  else if (move === 'chest') { const c = (t * 0.28) % 1, i = Math.floor(c * 3), x = [-52, 0, 52][i], q = (c * 3) % 1, h = q > 0.45 ? Math.max(0, S((q - 0.45) / 0.55 * Math.PI * 2)) : 0; g = [0, 1, 2].map(k => { const cx = 40 + k * 60, on = k === i && q > 0.6; return `<g transform="translate(${cx} ${on ? 34 : 38})"><rect x="-21" y="0" width="42" height="24" rx="5" fill="${['#f0445a', '#ffa51f', '#2f86e8'][k]}" stroke="none"/><path d="M-21 -2a21 16 0 0 1 42 0z" transform="${on ? 'translate(0 -7) rotate(-16)' : ''}" fill="${['#f0445a', '#ffa51f', '#2f86e8'][k]}" stroke="none"/><rect x="-5" y="-4" width="10" height="12" rx="3" fill="#ffe37a" stroke="none"/></g>`; }).join('') + `<g transform="translate(${100 + x * 1.1 - 66} 68) scale(.66)">${figure({ y: -h * 26, arm: h > 0.1 ? [2.4, 2.7] : [0.5, 0.3] })}</g>`; }
  else if (move === 'fly') { const s = S(t * 8), a = 1.55 + s * 0.75; g = figure({ y: -10 + s * 7, arm: [a, a + s * 0.25] }) + arrow(24, 60, 0, 0.9) + arrow(176, 60, 0, 0.9); }
  else if (move === 'shout') { const k = 0.6 + 0.4 * S(t * 10); g = figure({ arm: [1.7, 2.7], mouth: 1 + k * 0.6 }) + [0, 1, 2].map(i => [-1, 1].map(s => `<path d="M${100 + s * (36 + i * 15)} ${50 - i * 7}q${s * (8 + i * 2)} ${17 + i * 6} 0 ${32 + i * 13}" stroke="#ff8a1f" stroke-width="7" fill="none" opacity="${(t * 3) % 3 > i ? 1 : 0.2}"/>`).join('')).join(''); }
  else if (move === 'quiet') g = figure({ finger: 1, arm: [[0.3, 0.2], [0.9, 0.2]], swing: Math.max(0, S(t * 3)) * 0.35 * Math.sign(S(t * 1.5)) });
  else if (POSES[move]) { const P = POSES[move]; g = figure({ arm: P.arm, leg: P.leg ? P.leg.map(([a, b]) => [Math.max(a, 0.08), b * 0.8]) : undefined, lean: S(t * 2.5) * 2 }); }
  else g = figure({ arm: [[0.35, 0.2], [2.2, 2.7 + S(t * 9) * 0.4]] });
  svg.innerHTML = g;
}
