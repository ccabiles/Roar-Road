// Buttons for phones and tablets: left, right, and one action button that does whatever the moment asks for.
// They press the same keys that a keyboard would, so the game itself does not need to know about them.
import { drawKid } from './kid.js';
const TAP = { jump: 'up', chest: 'up', frog: 'up', throw: 'toss', spin: 'spin' }; // one press, one move
const HOLD = { duck: 'duck', hide: 'duck', run: 'run', dance: 'run', freeze: 'run', elephant: 'run', penguin: 'run', fly: 'fly', beam: 'pose', shout: 'roar', quiet: 'roar', blow: 'roar', hold: 'roar', sing: 'roar', clap: 'roar', beat: 'roar', whisper: 'roar', talk: 'roar', yell: 'roar' }; // works for as long as it is held; anything else is a pose
const LONGER = { run: 0.4, fly: 0.4, pose: 0.4, duck: 0.45 }, CALM = ['freeze', 'quiet']; // quick little taps count as holding on, except where letting go matters
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.500 4.500L7.500 12l8 7.500" fill="none" stroke="currentColor" stroke-width="4.600" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export class Pad {
  constructor(box, keys) {
    this.keys = keys; this.box = box; this.sides = [0, 1].map(k => {
      const el = document.createElement('div'); el.className = 'pad p' + k; el.innerHTML = `<div class="arrows"><button class="go left" aria-label="Left">${ARROW}</button><button class="go right" aria-label="Right">${ARROW}</button></div><button class="act" aria-label="Action"><svg viewBox="0 0 200 208" aria-hidden="true"></svg></button>`; box.append(el);
      const s = { el, act: el.querySelector('.act'), svg: el.querySelector('.act svg'), arrows: [...el.querySelectorAll('.go')], lane: 0, step: 0, down: false, until: 0, laneUntil: 0, press: false, set: new Set() };
      // a thumb can slide from one arrow to the other
      const row = el.querySelector('.arrows'), side = e => { const r = row.getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? -1 : 1; };
      row.onpointerdown = e => { e.preventDefault(); row.setPointerCapture?.(e.pointerId); s.thumb = e.pointerId; s.lane = s.last = side(e); s.step = s.lane; };
      row.onpointermove = e => { if (s.thumb === e.pointerId && s.lane && side(e) !== s.lane) { s.lane = s.last = side(e); s.step = s.lane; } };
      row.onpointerup = row.onpointercancel = row.onlostpointercapture = e => { if (s.thumb === e.pointerId) { s.lane = 0; s.thumb = null; } };
      s.act.onpointerdown = e => { e.preventDefault(); s.act.setPointerCapture?.(e.pointerId); s.down = s.press = true; };
      s.act.onpointerup = s.act.onpointercancel = s.act.onlostpointercapture = () => { s.down = false; };
      s.act.onclick = e => { if (!e.detail) { s.press = true; s.tapped = true; } }; // switch control and screen readers click without a finger
      return s;
    });
    box.oncontextmenu = e => e.preventDefault();
  }
  reset() { for (const s of this.sides) { for (const k of s.set) this.keys[k] = false; s.set.clear(); Object.assign(s, { lane: 0, step: 0, down: false, press: false, until: 0, laneUntil: 0, chest: null, move: null }); } }
  // once a frame, before the game looks at its keys. near: this player is standing at treasure chests
  update(t, players, keysOf, near) {
    players.forEach((p, k) => {
      const s = this.sides[k], K = keysOf(p), want = new Set(), move = !p.cue || p.cue === 'left' || p.cue === 'right' ? 'jump' : p.cue, tap = TAP[move], hold = tap || move === 'bubbles' ? null : HOLD[move] || 'pose';
      if (move !== s.move) { s.move = move; s.until = 0; s.since = t; }
      if (s.press) { if (tap) this.keys['tap' + K[tap]] = true; else if (move === 'bubbles') this.keys['pop' + k] = true; else s.until = t + (CALM.includes(move) ? 0.05 : LONGER[hold] || 0.12); if (s.tapped) { s.tapped = false; s.until = t + 0.5; } }
      else if (s.down && hold && LONGER[hold] && !CALM.includes(move)) s.until = t + LONGER[hold];
      if (hold && (s.down || t < s.until)) { const talk = ['whisper', 'talk', 'yell'].includes(move); if (!talk || (t - s.since) % 0.6 < 0.45) want.add(K[hold]); } // short words, one after the other
      // chests: each press moves one chest along and stays there, so the thumb is free to open it
      if (near(p)) { s.chest ??= 0; if (s.step) s.chest = Math.max(-1, Math.min(1, s.chest + s.step)); if (s.chest) want.add(s.chest < 0 ? K.left : K.right); }
      else { s.chest = null; const lane = s.lane || (t < s.laneUntil ? s.last : 0); if (s.lane || s.step) { s.laneUntil = t + (move === 'bubbles' ? 0.06 : 0.4); } if (lane || s.step) want.add((s.step || lane) < 0 ? K.left : K.right); }
      s.press = false; s.step = 0;
      for (const q of s.set) if (!want.has(q)) this.keys[q] = false; for (const q of want) this.keys[q] = true; s.set = want;
      s.act.classList.toggle('on', s.down); s.act.classList.toggle('now', !!p.cue && move === p.cue && !CALM.includes(move)); s.act.classList.toggle('calm', CALM.includes(move)); s.arrows.forEach((a, i) => { a.classList.toggle('on', s.lane === (i ? 1 : -1)); a.classList.toggle('now', p.cue === (i ? 'right' : 'left')); });
      if ((this.n = (this.n || 0) + 1) % 2 || move !== s.drawn) { s.drawn = move; drawKid(s.svg, move, t); }
    });
  }
}
