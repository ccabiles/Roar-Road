// Runs the trip: what comes next, what counts as doing it, and what everyone says. One player, or two side by side.
import { THREE } from './kit.js';
import { World, LANDS, singHeight } from './world.js';
import { BOSSES, makeBoss } from './bosses.js';
import { Hero, POSES, CAST } from './hero.js';
import { STICKERS, total, earn, sticker, book } from './stickers.js';
import { Motion, assign } from './motion.js';
import { Tracker } from './tracker.js';
import { Voice } from './voice.js';
import { Sound } from './sound.js';
import { drawKid } from './kid.js';
import { Replay, Player } from './replay.js';
import { Pad } from './touch.js';
import { fine } from './kit.js';
const $ = id => document.getElementById(id), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), pickOne = a => a[Math.floor(Math.random() * a.length)];

const world = new World($('view')), sound = new Sound(), voice = new Voice(), heroes = CAST.map(c => new Hero(c));
const replay = new Replay();
const keys = {}, G = { state: 'title', two: false, trip: 'home', camera: false, dist: 0, t: 0, speed: 0, chosen: ['pip', 'momo'], choosing: 0, players: [] };
try { const c = JSON.parse(localStorage.getItem('roar-road-chosen')); if (c?.length === 2 && c[0] !== c[1] && c.every(id => CAST.some(k => k.id === id))) G.chosen = c; } catch (e) { }
let tracker = null, stream = null, motions = [];
const heroOf = id => heroes[CAST.findIndex(c => c.id === id)], onStage = (...list) => heroes.forEach(h => { h.crown.visible = false; h.root.scale.setScalar(1); list.includes(h) ? world.scene.add(h.root) : world.scene.remove(h.root); });

// ---------- the trip
const ANIMALS = { elephant: 'Stomp like an elephant! Boom, boom, boom!', frog: 'Hop like a frog! Ribbit, ribbit!', penguin: 'Waddle like a penguin! Side to side!' };
const TRIPS = { home: [0, 1, 2], far: [3, 4, 5], all: [0, 1, 3, 4, 2, 5] };
// Every trip draws a different mix of challenges, so it stays short but is never the same twice.
const HEAR = ['blow', 'clap', 'hold', 'sing', 'beat', 'steps'], BEATS = [[1, 1], [1, 1, 1], [0.5, 0.5, 1], [1, 0.5, 0.5]]; // sound games. A beat is a list of gaps after each clap
function plan(route, mic, two) {
  const poses = shuffle(Object.keys(POSES).filter(p => p !== 'idle')), n = route.length > 3 ? 2 : 3, starts = [], list = [], first = shuffle(['fly', 'run', 'pose', 'wall', 'freeze', 'bubbles', 'beam', 'animal', ...(two ? ['team'] : []), ...(mic ? shuffle(['shout', 'quiet', ...HEAR]).slice(0, 3) : [])]), zoo = shuffle(Object.keys(ANIMALS)), bag = [];
  let d = 34, side = Math.random() < 0.5 ? -1 : 1, posed = 0, walks = 0; const special = () => { if (!bag.length) bag.push(...(list.length < 9 ? first : shuffle([...first]))); return bag.shift(); };
  route.forEach((_, i) => {
    const moves = shuffle(['jump', 'dodge', 'duck']).slice(0, 2), land = []; starts.push(i ? d - 14 : 0); if (!i) moves.sort((a, b) => (b === 'jump') - (a === 'jump')); // start with something easy
    for (let k = 0; k < 2; k++) { land.push(moves[k]); if (k < n - 1) land.push(special()); } if (route.length < 4 || i % 2 === 0) land.push('chest');
    for (const type of land) {
      const e = { type, d, s: two ? [{}, {}] : [{}] }; if (type === 'dodge') e.free = side = -side; if (type === 'animal') e.animal = zoo[walks++ % 3]; if (['pose', 'wall', 'team'].includes(type)) e.pose = poses[posed++ % poses.length]; if (type === 'wall') e.d = d += 6;
      e.len = type === 'quiet' ? 15 : type === 'run' ? 46 : type === 'fly' ? 52 : type === 'beam' ? 17 : type === 'animal' ? 20 : type === 'hold' ? 16 : type === 'sing' ? 44 : 0; list.push(e); d += e.len + 30; if (list.length === 1 || list.length === 9) { e.hint = true; d += 20; } // room to try a spin
    }
    list.push({ type: 'boss', land: _, last: i === route.length - 1, d: d + 6, len: 0, s: two ? [{}, {}] : [{}] }); d += 40; // every land ends with its own boss
  });
  return { list, starts, length: d + 4 };
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const STAND = 15; // how far from the boss the players stop
function setTrip() {
  G.players.forEach(disarm); [0, 1].forEach(k => $('pow' + k).replaceChildren());
  const two = G.two, route = TRIPS[G.trip], trip = plan(route, voice.on || !G.camera, two);
  if (!G.camera) trip.list.forEach(e => { if (e.type === 'quiet') { e.type = 'jump'; e.len = 0; } });
  world.build(trip.length, two, route, trip.starts); G.landSeen = 0; G.events = trip.list; G.length = trip.length; G.dist = 0; G.speed = 0; G.said = {}; G.lostFor = 0; G.away = false;
  G.players = (two ? [0, 1] : [0]).map(k => ({ k, c: CAST.find(c => c.id === G.chosen[k]), hero: heroOf(G.chosen[k]), motion: motions[k], cx: two ? (k ? 2.85 : -2.85) : 0, reach: two ? 1.35 : 2.35, dist: 0, speed: 0, i: 0, x: two ? (k ? 2.85 : -2.85) : 0, y: 0, air: null, stars: 0, combo: 0, powers: [], health: HEARTS * 4, max: HEARTS * 4, jumpsSeen: motions[k]?.jumps || 0, spinsSeen: motions[k]?.spins || 0, throwsSeen: motions[k]?.throws || 0, clapsSeen: motions[k]?.claps || 0, tally: { jump: 0, duck: 0, pose: 0, shout: 0, quiet: 0, run: 0, fly: 0, spin: 0, chest: 0, toss: 0, first: 0, pop: 0, freeze: 0, animal: 0, sound: 0 } }));
  onStage(...G.players.map(p => p.hero));
  const make = { jump: 'log', duck: 'branch', shout: 'cloud', quiet: 'bear' }, sides = G.players.map(p => p.cx);
  G.events.forEach((e, i) => {
    if (e.type === 'dodge') { if (two) sides.forEach(cx => world.rock(e.d, e.free, cx, 0.72)); else world.rock(e.d, e.free); }
    else e.obj = e.type === 'boss' ? world.boss(e.d, STAND, sides, two ? 1.4 : 2.3, two ? 0.72 : 1, e.land, two ? 1.35 : 2.35) : e.type === 'chest' ? world.chests(e.d, sides, two ? 1.35 : 2.2, two ? 0.72 : 1) : e.type === 'fly' ? world.sky2(e.d, e.len) : e.type === 'run' ? world.rainbow(e.d, e.len) : e.type === 'pose' ? world.gate(e.d, two) : e.type === 'wall' ? world.wall(e.d, sides, e.pose, two) : e.type === 'freeze' ? world.disco(e.d) : e.type === 'bubbles' ? world.bubbles(e.d, sides) : e.type === 'beam' || e.type === 'animal' ? world.stream(e.d, e.len, sides, e.type === 'beam') : e.type === 'team' ? world.gate(e.d, false) : e.type === 'blow' ? world[(e.mill = Math.random() < 0.5) ? 'mills' : 'cake'](e.d) : e.type === 'clap' ? world.flowers(e.d) : e.type === 'steps' ? world.beans(e.d) : e.type === 'beat' ? world.drums(e.d, 3) : e.type === 'hold' ? world.singway(e.d, e.len) : e.type === 'sing' ? world.balloons(e.d, sides) : world[make[e.type]](e.type === 'quiet' ? e.d + e.len / 2 : e.d);
    // a trail of stars after each challenge, swinging to one side so there is a reason to step across
    const from = e.d + e.len + 6, wide = two ? 1.25 : 2.1, s = [-1, 1, 0][(i + 1) % 3] * wide;
    for (const cx of sides) {
      for (let k = 0; k < 5; k++) world.star(from + k * 2.6, cx + s * Math.min(1, k * 0.5));
      if (e.type === 'run') for (let k = 0; k < (two ? 9 : 14); k++) world.star(e.d + 3 + k * (two ? 4.6 : 3), cx, 1.2);
      if (e.type === 'fly') for (let k = 0; k < 14; k++) world.star(e.d + 5 + k * 3.2, cx + Math.sin(k * 0.45) * wide * 0.6, 3.1 + Math.sin(k * 0.8) * 1.0);
      if (e.type === 'sing') for (let k = 0; k < 11; k++) world.star(e.d + 5 + k * 3.2, cx, 2.6 + Math.sin(k * 0.62) * 1.5);
      if (e.type === 'dodge') for (let k = 0; k < 3; k++) world.star(e.d - 1.5 + k * 1.7, cx + e.free * wide);
    }
  });
  [...route].reverse().slice(0, 3).forEach((l, i) => { const g = makeBoss(BOSSES[l].id, world), u = g.userData, all = new THREE.Group(); u.happy = 1; g.position.set([0, -7.4, 7.4][i], 0, 0); g.scale.setScalar(i ? 0.8 : 1); all.add(g); all.userData.tick = u.pose; world.add(G.length + (i ? 6.6 : 5.4), all); }); // the bosses come to the party too
  $('boss').hidden = true; G.shots = [];
  world.party(G.length); G.players.forEach(p => { hearts(p); $('count' + p.k).textContent = 0; $('face' + p.k).src = G.faces[CAST.indexOf(p.c)]; });
}

// ---------- what gets said and shown
const LINES = {
  jump: ['Jump over it!', 'Get ready... jump!', 'Big jump!'], duck: ['Duck down low!', 'Get down low!', 'Crouch down!'], side: ['Step this way! Follow the arrows!', 'A rock! Step to the side!'], run: ['A rainbow! Run, run, run!', 'Run as fast as you can!'],
  fly: ['Flap your arms! Fly!', 'Time to fly! Flap, flap, flap!', 'Flap your wings and catch the stars!'],
  chest: ['Treasure! Pick a chest. Left, middle, or right? Then jump to open it!', 'Treasure chests! Choose one, then jump!'],
  wall: ['A wall is coming! Make the same shape as the hole!', 'Look at the hole in the wall! Can you make that shape?'],
  freeze: ['Dance party! Dance, dance, dance! When the music stops, freeze!'], bubbles: ['Bubbles! Reach out and pop them with your hands!', 'Pop the bubbles! Up high and down low!'], beam: ['A tiny bridge! Arms out wide, and walk slowly.', 'Balance time! Hold your arms out!'], team: ['A giant gate! It only opens if you both do it together!'],
  blow: ['Birthday candles! Take a big breath, and blow! Whoosh!'], mill: ['Windmills! Blow like the wind! Whoosh!'], clap: ['Shh, the flowers are asleep. Clap to wake them up!'], hold: ['The bridge is gone! Sing a long aaah to make a rainbow!'], sing: ['Balloon ride! Sing high to go up, and low to go down!'], beat: ['Listen to the beat, then clap it back!'], steps: ['Magic beans! First, whisper hello.'],
  shout: ['A grumpy cloud! Roar as loud as you can!', 'Blow the cloud away! Big roar!'], quiet: ['Shh. A sleeping bear. Tiptoe, and be very quiet.', 'Shh. Quiet as a mouse.'], good: ['Yes!', 'You did it!', 'Wow!', 'Super!', 'Great job!', 'Hooray!']
};
const WORDS = { jump: 'Jump!', duck: 'Duck!', left: 'Step left!', right: 'Step right!', spin: 'Spin to change!', throw: 'Throw!', hide: 'Hide!', chest: 'Pick, then jump!', run: 'Run!', fly: 'Flap!', blow: 'Blow!', clap: 'Clap!', hold: 'Sing aaah!', sing: 'Sing high, sing low!', beat: 'Listen!', whisper: 'Whisper', talk: 'Talk', yell: 'Shout!', dance: 'Dance!', freeze: 'Freeze!', bubbles: 'Pop them!', beam: 'Arms out!', elephant: 'Stomp!', frog: 'Hop!', penguin: 'Waddle!', shout: 'Roar!', quiet: 'Shh…' };
function cue(p, move) {
  if (p.cue === move) return; p.cue = move; const box = $('cue' + p.k); if (move) box.classList.toggle('aside', !!G.fighting || (['wall', 'team'].includes(G.events?.[p.i]?.type) && !!POSES[move]) || ['dance', 'freeze', 'bubbles', 'clap', 'hold', 'sing', 'beat', 'whisper', 'talk', 'yell', 'blow'].includes(move)); box.hidden = !move; box.classList.remove('good'); if (!move) return;
  box.querySelector('.word').textContent = WORDS[move] || POSES[move].word; box.querySelector('.meter').hidden = ['jump', 'duck', 'left', 'right', 'spin', 'chest', 'throw', 'hide'].includes(move) || (G.fighting && ['freeze', 'clap'].includes(move)); fill(p, 0, move === 'quiet' ? '#3f7bff' : move === 'shout' ? '' : '#37b95a');
}
function fill(p, v, color) { const f = $('cue' + p.k).querySelector('.meter i'); f.style.width = clamp(v) * 100 + '%'; if (color !== undefined) f.style.background = color; }
function banner(k, text, stay) { const m = $('msg' + k); m.textContent = text; m.classList.remove('pop'); if (!stay) { void m.offsetWidth; m.classList.add('pop'); } }
function addStar(p, n = 1) { p.stars += n; $('count' + p.k).textContent = p.stars; const s = $('stars' + p.k); s.classList.remove('hit'); void s.offsetWidth; s.classList.add('hit'); }
function win(e, s, p, big) {
  if (s.done) return; s.done = true; s.doneAt = G.t; setTimeout(() => cue(p, null), 700);
  if (s.helped) { sound.play('good'); return; }
  moment(p, e.type);
  const team = ['shout', 'quiet', 'boss', 'freeze', 'team', ...HEAR].includes(e.type), first = G.two && !team && e.type !== 'chest' && e.first === undefined; if (first) { e.first = p.k; p.tally.first++; }
  if (e.type === 'chest') { $('cue' + p.k).classList.add('good'); return; } // the treasure is the reward
  addStar(p, first ? 5 : 3); if (['pose', 'shout', 'quiet'].includes(e.type)) p.tally[e.type]++; if (e.type === 'wall' || e.type === 'team') p.tally.pose++; if (e.type === 'animal') p.tally.animal++; if (HEAR.includes(e.type)) p.tally.sound++;
  $('cue' + p.k).classList.add('good'); const g = pickOne(LINES.good), msg = first ? 'First!' : team && G.two ? 'Good team!' : g; banner(p.k, msg); sound.play(big ? 'open' : 'good'); world.burst(p.x, 2.4, G.dist - p.dist - 1, big ? 70 : 36, big ? 1.2 : 0.8);
  if (G.two ? first || (team && !p.k) : big || Math.random() < 0.4) sound.say(first ? `${p.c.name} is first!` : msg);
}

// ---------- inputs, from the body or from the keyboard (a grown-up can help with keys at any time)
const KEYS = { solo: [{ left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', duck: 'ArrowDown', run: 'KeyR', fly: 'KeyF', spin: 'KeyC', toss: 'KeyT', pose: 'KeyP', roar: 'KeyS' }], duo: [{ left: 'KeyA', right: 'KeyD', up: 'KeyW', duck: 'KeyS', run: 'KeyE', fly: 'KeyF', spin: 'KeyC', toss: 'KeyT', pose: 'KeyQ', roar: 'Space' }, { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', duck: 'ArrowDown', run: 'Comma', fly: 'Slash', spin: 'KeyM', toss: 'KeyL', pose: 'Period', roar: 'Space' }] };
const pad = new Pad($('pads'), keys);
const keysOf = p => KEYS[G.two ? 'duo' : 'solo'][p.k];
function inputs(p) {
  const m = p.motion, K = keysOf(p), live = G.camera && m?.seen && m.base, i = { lane: live ? m.lane : 0, duck: live && m.ducking, run: live ? m.run : 0, flap: live ? m.flap : 0, jump: live && m.jumps !== p.jumpsSeen };
  i.toss = live && m.throws !== p.throwsSeen; const kd = !!keys[K.roar], heard = voice.on ? voice.claps : 0; i.clap = (live && m.claps !== p.clapsSeen) || (kd && !p.roarWas) || (G.fighting && heard !== p.heardSeen && !sound.loud); p.roarWas = kd; p.heardSeen = heard; if (m) { p.jumpsSeen = m.jumps; p.throwsSeen = m.throws; p.clapsSeen = m.claps; } if (keys['tap' + K.toss]) { i.toss = true; keys['tap' + K.toss] = false; }
  if (keys[K.left]) i.lane = -1; if (keys[K.right]) i.lane = 1; if (keys[K.duck]) i.duck = true; if (keys[K.run]) i.run = 1; if (keys[K.fly]) i.flap = 1;
  if (keys['tap' + K.up]) { i.jump = true; keys['tap' + K.up] = false; } i.pose = n => keys[K.pose] || (live && m.matches(n));
  i.moving = Math.max(live ? m.moving : 0, keys[K.run] ? 1.2 : 0); i.sway = Math.max(live ? m.sway : 0, keys[K.run] ? 1.5 : 0); i.stomp = Math.max(live ? m.stomp : 0, keys[K.run] ? 2 : 0); i.armsOut = keys[K.pose] || (live && m.armsOut); i.hands = live ? m.hands : []; return i;
}
// A full turn on the spot changes you into the next free character.
function change(p) {
  const busy = [...G.players.flatMap(q => q.buddy ? [q.c, q.buddy.c] : [q.c]), ...(G.state === 'end' ? G.guests.map(h => h.c) : [])]; let i = CAST.indexOf(p.c); do i = (i + 1) % CAST.length; while (busy.includes(CAST[i]));
  const old = p.hero, h = p.hero = heroes[i]; p.c = CAST[i]; h.turn = old.turn; h.phase = old.phase; h.twirl = 1; h.squash = 1; h.crown.visible = old.crown.visible; old.crown.visible = false; h.root.scale.setScalar(1); h.root.position.copy(old.root.position); world.scene.remove(old.root); world.scene.add(h.root);
  G.chosen[p.k] = p.c.id; $('face' + p.k).src = G.faces[i]; p.tally.spin++; moment(p, 'spin'); world.burst(p.x, p.y + 1.4, G.dist - p.dist + 0.6, 60, 0.7); sound.play('magic'); if (p.cue === 'spin') cue(p, null); banner(p.k, p.c.name + '!'); if (G.music) sound.say(`${p.c.name} ${p.c.what}!`);
}
// ---------- highlights: which moments are worth a replay. Only with a camera, and only when the player did it themselves
const SHOW = { jump: ['Big jump!', 2], duck: ['Super duck!', 1.4], dodge: ['Quick step!', 1.4], pose: ['Great pose!', 2.6, 1.6, 0.6], wall: ['Perfect shape!', 2.6, 1.6, 0.6], team: ['Team pose!', 2.6, 1.6, 0.6], freeze: ['Dance and freeze!', 3, 3.6, -0.6], run: ['Fast feet!', 2, 3.2, -1], fly: ['Flying!', 3, 3.4, -1.2], beam: ['Super balance!', 1.8, 2.6, -0.4], animal: ['Animal walk!', 2.4, 3, -0.8], bubbles: ['Bubble pop!', 2.2, 2.2, 0], shout: ['Mighty roar!', 2.6, 1.8, 0.2], blow: ['Big blow!', 1.8, 1.8, 0.2], clap: ['Clap, clap!', 1.8, 1.8, 0.2], hold: ['Super singer!', 1.6, 2.4, -0.2], sing: ['High and low!', 1.8, 3.2, -0.8], beat: ['On the beat!', 2, 2, 0], steps: ['Loud and proud!', 1.8, 1.6, 0.2], spin: ['Magic spin!', 3.4, 1.7, 0.4], boss: ['Boss beaten!', 3, 0.3, 1.6], safe: ['Great dodge!', 2.6, 1.3, 0.6], fight: ['Boss move!', 2.8, 1.4, 0.6] };
function moment(p, kind) {
  const m = p.motion, [label, score, from, to] = SHOW[kind] || []; if (!label || !G.camera || !m?.seen || !m.p) return;
  const v = $('video'), wide = v.videoWidth / v.videoHeight || 16 / 9; replay.mark({ kind, label, score, from, to, who: p.k, cx: clamp(m.p.sh.x / wide) });
}
// ---------- the bosses. Everybody fights together; stars still count for the race. Nobody can lose.
const PATIENCE = [40, 70]; // seconds before a boss gives up by himself: on the way, and at the end of the trip
function fight(e, dt) {
  const P = G.players, u = e.obj.userData, B = u.b, T = BOSSES[e.land]; if (e.done) return;
  if (!P.every(p => G.events[p.i] === e && e.d - p.dist < STAND + 0.8)) return;
  const full = (e.last ? 20 : 12) * (G.two ? 1.65 : 1), slow = P.some(p => p.powers.includes('freeze')) ? 1.5 : 1, b = e.fight ??= { t: 0, hp: full, max: full, at: 4.2, round: 0 }; if (e.saying && b.t < 0.01) return;
  if (!b.armed) { b.armed = true; P.forEach(arm); if (slow > 1) sound.play('magic'); $('boss').querySelector('.word').textContent = T.name; } $('boss').hidden = false; b.t += dt; B.ice = slow > 1 ? 1 : 0;
  // he winds up slowly, so there is time to get ready
  const until = b.at - b.t, wind = T.wind * slow; b.danger = until < wind && !b.hitting; B.wind = b.danger ? clamp(1 - until / wind) : 0;
  if (b.danger && !b.warned) { b.warned = true; B.side = b.side = b.round ? -b.side : Math.random() < 0.5 ? -1 : 1; B.low = b.low = b.round % 2 === 1; sound.play('warn'); if (b.round < 2) sound.say(b.low && T.warn2 || T.warn); for (const p of P) p.moved = 0; }
  if (until <= 0 && !b.hitting) { b.hitting = true; b.act = 0; b.landed = false; b.round++; b.danger = false; if (T.dodge === 'hide') P.forEach(p => shoot({ kind: 'snow', from: [2.4, 5.2, -e.d + 1], to: () => [p.x, p.hidden ? 1.1 : 1.5, -p.dist - (p.hidden ? 2 : 0)], size: G.two ? 0.6 : 0.8, dur: T.dur, arc: 1.6, hit: () => { } })); else sound.play(T.dodge === 'freeze' ? 'magic' : 'toss'); }
  if (b.hitting) {
    b.act += dt / T.dur; B.act = Math.min(1, b.act); B.after = Math.max(0, b.act - 1) * T.dur;
    if (T.dodge === 'freeze') for (const p of P) { const I = inputsNow[p.k]; if (b.act > 0.2 && b.act < 1 && ((I?.moving || 0) > 0.6 || G.roar > 0.4 || p.air)) p.moved += dt; }
    if (!b.landed && b.act >= T.at) { b.landed = true; P.forEach(p => reach(e, T, b, p)); if (T.dodge === 'side') { sound.play('stomp'); P.forEach(p => world.burst(p.cx + b.side * p.reach * 0.8, 0.6, G.dist - p.dist, 20, 0.7)); } }
    if (b.act > 1 + 0.5 / T.dur) { b.hitting = false; B.act = B.after = 0; b.at = b.t + (e.last ? 3.6 : 3.9) * slow + wind; b.warned = false; }
  }
  const busy = b.danger || b.hitting && !b.landed, dodge = { side: b.side > 0 ? 'left' : 'right', beam: b.low ? 'jump' : 'duck' }[T.dodge] || T.dodge, move = T.fight === 'shout' && !canRoar() ? 'throw' : T.fight;
  for (const p of P) { cue(p, busy ? dodge : move); attack(p, e, T, busy, move, dt); }
  for (const p of P) if (p.buddy && G.t > p.buddyAt) { p.buddyAt = G.t + 2; p.buddy.toss = 0.4; const at = p.buddy.root.position; shoot({ kind: 'snow', from: [at.x, 1.6, -p.dist - 0.2], to: () => [0.6, 2.6, -e.d + 1.8], size: 0.28, dur: 0.65, arc: 2.2, hit: () => hurt(e, 1, 0.6, 2.6) }); }
  b.idle = P.some(p => G.t - (p.struck ?? -9) < 6) ? 0 : (b.idle || 0) + dt; if (b.idle > 7 && !busy && !sound.speaking) { b.idle = 0; sound.say(move === 'throw' ? 'Swing your arm! Throw!' : T.again); }
  if (b.t > PATIENCE[e.last ? 1 : 0]) { e.helped = true; b.hp = 0; }
  const left = b.hp / b.max; $('bossHp').style.width = left * 100 + '%'; $('bossHp').style.background = left > 0.6 ? '#37b95a' : left > 0.3 ? '#ffb01f' : '#f0445a'; $('boss').classList.toggle('ouch', B.hurt > 0.6);
  if (b.hp <= 0) { e.done = true; e.doneAt = G.t; Object.assign(B, { happy: 1, wind: 0, act: 0, after: 0 }); u.beaten = true; P.forEach(disarm); $('boss').hidden = true; sound.play('party'); world.burst(0, 4, G.dist - e.d + 2, 150, 1.6); sound.say(T.won + (e.last ? ' He wants to come to the party!' : '')); }
}
const canRoar = () => voice.on || !G.camera;
// his attack reaches a player: did they dodge it?
function reach(e, T, b, p) {
  const how = { side: 'side', beam: b.low ? 'jump' : 'duck' }[T.dodge] || T.dodge, I = inputsNow[p.k] || {}, safe = how === 'hide' ? p.hidden : how === 'duck' ? G.t - (p.duckAt ?? -9) < 0.4 : how === 'jump' ? !!p.air || G.t - (p.hopAt ?? -9) < 1.1 : how === 'side' ? I.lane * b.side < -0.35 : p.moved < 0.35;
  if (safe) { moment(p, 'safe'); banner(p.k, how === 'freeze' ? 'Ice cool!' : how === 'hide' ? 'Safe!' : 'Missed you!'); addStar(p, 2); sound.play('good'); }
  else if (p.powers.includes('shield')) { banner(p.k, 'Boing!'); sound.play('jump'); shoot({ kind: 'snow', from: [p.x, 1.8, -p.dist - 1.6], to: () => [0, 3, -e.d + 1.8], size: 0.5, dur: 0.6, arc: 1.5, hit: () => hurt(e, 2, 0, 3) }); }
  else hit(p, how === 'freeze' ? 'Spotted!' : how === 'hide' ? 'Splat!' : 'Bump!');
  world.burst(p.x, 1.6, G.dist - p.dist - (safe && how === 'hide' ? 1.8 : 0), 22, 0.7);
}
// fighting back: each boss has a move that beats him, and swinging an arm to throw always works too
function attack(p, e, T, busy, move, dt) {
  const I = inputsNow[p.k]; if (!I) return; if (I.toss) { strike(p, e, move === 'throw' ? T.fight === 'throw' ? 'snow' : T.shot : 'snow'); return; } if (busy) return;
  let go = 0; if (move === 'fly') go = I.flap > 0.2 ? 0.55 + I.flap * 0.75 : 0; else if (move === 'run') go = I.run > 0.2 ? 0.55 + I.run * 0.75 : 0; else if (move === 'star') go = I.pose('star') ? 1.35 : 0; else if (move === 'shout') go = G.roar > 0.3 ? 0.7 + G.roar * 0.7 : 0; else if (move === 'clap' && I.clap) go = 99;
  p.charge = go ? (p.charge || 0) + go * dt / 0.75 : Math.max(0, (p.charge || 0) - dt * 0.3); if (move !== 'clap') fill(p, go ? 0.35 + p.charge * 0.65 : 0); if (p.charge >= 1) { p.charge = 0; strike(p, e, T.shot); }
}
function strike(p, e, kind) {
  if (e.done || G.t - (p.struck ?? -9) < 0.35) return; p.struck = G.t; p.tally.toss++; moment(p, 'fight'); const big = p.powers.includes('giant'), nut = kind === 'nut', wide = kind === 'ring' || kind === 'star'; if (kind === 'snow') p.hero.toss = 0.4; sound.play(nut ? 'pop' : 'toss');
  for (const side of p.powers.includes('triple') ? [-1, 0, 1] : [0]) {
    const aim = [side * 1.3 + (Math.random() - 0.5) * 1.2, 2 + Math.random() * 1.8];
    shoot({ kind, from: nut ? [aim[0], 11, -e.d + 0.6] : [p.x + (wide ? 0 : 0.5), kind === 'splash' ? 0.6 : 2.2, -p.dist - 0.6], to: () => [aim[0], nut ? 5 : aim[1], -e.d + (nut ? 0.6 : 1.8)], size: (big ? 0.66 : 0.34) * (nut ? 1.2 : 1), dur: (nut ? 0.5 : 0.62) + side * 0.05, arc: nut ? 0 : wide ? 0.3 : 1.8, flat: wide || kind === 'wind', hit: () => { if (e.done) return; if (!side) addStar(p); hurt(e, big ? 2 : 1, ...aim); } });
  }
}
// He always gets an attack in before he can lose (two at the end of the trip), so there is dodging to do.
function hurt(e, n, x, y) { if (e.done) return; const b = e.fight, least = b.round < (e.last ? 2 : 1) || b.hitting && !b.landed ? 2 : 0; b.hp = Math.max(least, b.hp - n); e.obj.userData.b.hurt = 1; sound.play('bonk'); world.burst(x, y, G.dist - e.d + 2, 16, 0.7); }
function shoot(s) { s.m = world.shot(s.kind, s.size); s.t = 0; (G.shots ??= []).push(s); }
function shots(dt) { G.shots = (G.shots || []).filter(s => { s.t += dt / s.dur; const k = Math.min(1, s.t), to = s.to(); s.m.position.set(...[0, 1, 2].map(i => s.from[i] + (to[i] - s.from[i]) * k)); s.m.position.y += Math.sin(k * Math.PI) * s.arc; if (!s.flat) s.m.rotation.x += dt * 9; if (k < 1 && G.state === 'play') return true; world.track.remove(s.m); if (k >= 1) s.hit(); return false; }); }

// Every chest holds a power for the boss fight or an extra heart, so there is no wrong choice. One chest in each set of three hides a heart. Powers switch on by themselves when the fight starts.
const LOOT = {
  shield: ['Bubble shield!', 'A bubble shield! It keeps you safe from the bosses!'], triple: ['Triple power!', 'Triple power! Three shots at once!'], giant: ['Giant power!', 'Giant power! Great big shots!'],
  freeze: ['Ice power!', 'Ice power! It slows the bosses down!'], buddy: ['A helper!', 'A helper! A friend will fight with you!'], stars: ['10 stars!', 'Ten gold stars!'], heart: ['Extra heart!', 'An extra heart! Now you are even stronger!']
};
function lootFor(p, e, s) { return s.loot ??= shuffle(['heart', ...[...shuffle(['shield', 'triple', 'giant', 'freeze', 'buddy'].filter(k => !p.powers.includes(k))), 'stars', 'stars'].slice(0, 2)]); }
function treasure(p, kind) {
  p.tally.chest++; addStar(p, kind === 'stars' ? 10 : 5); if (kind === 'heart') { p.max += 4; p.health += 4; hearts(p); } else if (kind !== 'stars') { p.powers.push(kind); const im = new Image(); im.src = G.icons[kind]; im.alt = LOOT[kind][0]; $('pow' + p.k).append(im); } if (kind === 'giant') p.giant = 5;
  const m = world.prize(kind); world.scene.add(m); (G.prizes ??= []).push({ m, p, t: 0 }); banner(p.k, LOOT[kind][0]); sound.play('open'); sound.say((G.two ? p.c.name + '! ' : '') + LOOT[kind][1]); world.burst(p.x, 2.4, G.dist - p.dist - 1.5, 80, 1);
}
// Everyone starts with three hearts of four quarters; treasure chests can add more. Every hit takes a quarter; if they ever run out they fill up again, so nobody is sent back.
const HEARTS = 3, QUARTERS = ['inset(50%)', 'inset(-10% -10% 50% 50%)', 'inset(-10% -10% -10% 50%)', 'polygon(50% -10%, 110% -10%, 110% 110%, -10% 110%, -10% 50%, 50% 50%)', 'none'];
function hearts(p) {
  const box = $('hearts' + p.k), n = p.max / 4; while (box.children.length > n) box.lastElementChild.remove(); while (box.children.length < n) box.append(box.firstElementChild.cloneNode(true));
  $('pow' + p.k).style.top = `${130 + (G.two ? Math.ceil(n / 3) - 1 : 0) * 36}px`;
  [...box.children].forEach((h, i) => h.lastElementChild.style.clipPath = QUARTERS[clamp(p.health - i * 4, 0, 4)]); box.setAttribute('aria-label', `${p.health / 4} of ${n} hearts`);
}
function hit(p, word) {
  p.health--; banner(p.k, word); p.hero.twirl = 0.7; p.hero.squash = 1.4; sound.play('splat'); const box = $('hearts' + p.k); box.classList.remove('hurt'); void box.offsetWidth; box.classList.add('hurt');
  if (p.health <= 0) { p.health = p.max; banner(p.k, 'Hearts full!'); sound.play('magic'); sound.say('Magic hearts! All better! Keep going!'); } hearts(p);
}
function arm(p) { // the fight begins: every power that was collected wakes up
  if (p.powers.includes('shield')) { p.bubble = world.bubble(1.75); world.scene.add(p.bubble); }
  if (p.powers.includes('buddy')) { const h = shuffle(heroes.filter(h => !G.players.some(q => q.hero === h || q.buddy === h)))[0]; p.buddy = h; h.turn = Math.PI; world.scene.add(h.root); p.buddyAt = G.t + 1.5; }
}
function disarm(p) { if (p.bubble) { world.scene.remove(p.bubble); p.bubble = null; } if (p.buddy) { p.buddy.root.scale.setScalar(1); world.scene.remove(p.buddy.root); p.buddy = null; } }
function prizes(dt) { G.prizes = (G.prizes || []).filter(z => { z.t += dt; const k = Math.min(1, z.t * 2.5), end = z.t > 2.3 || G.state === 'title'; z.m.position.set(z.p.x, 2.2 + k * 1.75 + z.p.y, G.dist - z.p.dist); z.m.rotation.y = z.t * 2.6; z.m.scale.setScalar(Math.max(0.01, k * Math.min(1, (2.3 - z.t) * 4) * (G.two ? 0.75 : 0.9))); if (end) world.scene.remove(z.m); return !end; }); }
function spun(p) { const m = p.motion, k = 'tap' + keysOf(p).spin, yes = (m && m.spins !== p.spinsSeen) || keys[k]; if (m) p.spinsSeen = m.spins; keys[k] = false; return yes; }
function hop(p, speed, len = 0.8) { if (p.air) return; p.air = { t: 0, len, speed }; p.tally.jump++; sound.play('jump'); }
// ---------- sound games. There is one microphone, so everybody makes the sound together
const PUT = { blow: 7.6, clap: 6.5, steps: 6.5, beat: 6.5, hold: 1.4, sing: 0.5 };
function sounds(dt) {
  const e = G.events[Math.min(...G.players.map(p => p.i))], u = e?.obj?.userData; G.tune = false; if (!e || !HEAR.includes(e.type) || e.done) return; if (e.told) G.music = 0;
  if (!G.players.every(p => G.events[p.i] === e && e.d - p.dist < PUT[e.type] + 1.5)) return;
  const key = !!keys[keysOf(G.players[0]).roar], hit = key && !G.keyWas, deaf = G.t < (e.deaf || 0); G.keyWas = key; G.tune = e.type === 'hold' || e.type === 'sing'; if (e.claps === undefined || deaf || e.saying) e.claps = voice.claps; if (e.saying && !key) return;
  const claps = (hit ? 1 : 0) + (voice.on ? voice.claps - e.claps : 0), hear = voice.on && voice.sound && !e.saying, P = G.players, quiet = t => { e.deaf = G.t + t; }, help = (after, line) => { if (e.t > after && !e.again) { e.again = e.saying = true; sound.say(line).then(() => e.saying = false); } }, end = ok => { e.done = true; e.helped = !ok; u.done = true; sound.play('open'); }; e.claps = voice.claps; e.t = (e.t || 0) + dt;
  if (e.type === 'blow') { const on = key || hear && voice.held > 0.12 ? 1 : 0; u.puff += (on - u.puff) * (1 - Math.exp(-dt * 8)); e.hold = clamp((e.hold || 0) + (on ? dt / 1.9 : -dt * 0.04)); u.v = e.hold; P.forEach(p => fill(p, e.hold)); help(7, 'Take a big breath, and blow! Whoosh!'); if (e.hold >= 1 || e.t > 15) end(e.hold > 0.4); }
  else if (e.type === 'clap') { if (claps) { e.n = (e.n || 0) + claps; u.n = e.n; P.forEach(p => { fill(p, e.n / u.count); addStar(p); }); world.burst(((e.n % 2) ? -4.5 : 4.5) * (G.two ? 1.5 : 1), 3.6, G.dist - e.d, 16, 0.7); } help(7, 'Clap your hands! Clap, clap!'); if ((e.n || 0) >= u.count || e.t > 16) end(e.n >= 2); }
  else if (e.type === 'steps') {
    const want = ['whisper', 'talk', 'yell'], k = e.k || 0, at = [voice.hearAt, Math.max(voice.hearAt * 1.7, voice.shoutAt * 0.3), voice.shoutAt * 0.75][k], on = key ? (e.keyed = (e.keyed || 0) + dt) < 0.5 : hear && voice.level > at; if (!key) e.keyed = 0; e.hold = clamp((e.hold || 0) + (on ? dt / 0.4 : -dt * 0.2)); u.v = k + e.hold; P.forEach(p => fill(p, (k + e.hold) / 3)); e.wait = (e.wait || 0) + dt;
    if (e.hold >= 1 || e.wait > 7) { if (e.hold >= 1) e.good = (e.good || 0) + 1; e.k = k + 1; e.hold = e.wait = 0; e.keyed = 9; if (e.k > 2) end(e.good > 1); else { P.forEach(p => { cue(p, want[e.k]); fill(p, e.k / 3); addStar(p); }); u.v = e.k; e.saying = true; sound.say(e.k === 1 ? 'It is growing! Now say hello!' : 'Bigger! Now shout hello!').then(() => { e.saying = false; }); } }
  } else if (e.type === 'beat') {
    e.round ??= 0; e.plan ??= [BEATS[0], pickOne(BEATS.slice(1))]; const B = e.plan[e.round], unit = 0.62;
    if (e.stage === undefined) { Object.assign(e, { stage: 'show', at: 0, i: 0, got: 0 }); u.n = B.length; u.pip = u.kid = 0; P.forEach(p => { $('cue' + p.k).querySelector('.word').textContent = 'Listen!'; fill(p, 0); }); }
    e.at += dt;
    if (e.stage === 'show') { let due = 0.5; for (let i = 0; i < e.i; i++) due += B[i] * unit; if (e.i < B.length && e.at >= due) { sound.play('clap'); quiet(0.4); u.hit = 1; u.pip = ++e.i; P.forEach(p => { p.hero.squash = 0.5; }); } else if (e.i === B.length && e.at >= due) { Object.assign(e, { stage: 'copy', at: 0 }); u.pip = 0; P.forEach(p => { $('cue' + p.k).querySelector('.word').textContent = 'Your turn!'; banner(p.k, 'Your turn!'); }); } }
    else if (!deaf) { if (claps) { e.got += claps; u.kid = Math.min(e.got, B.length); u.hit = 1; e.last = e.at; P.forEach(p => fill(p, e.got / B.length)); }
      if (e.got >= B.length && e.at - e.last > 0.35) { P.forEach(p => addStar(p, 2)); e.won = (e.won || 0) + 1; e.stage = undefined; if (++e.round > 1) end(true); else { sound.play('good'); quiet(0.8); } }
      else if (e.at > 5) { e.miss = (e.miss || 0) + 1; e.stage = undefined; if (e.miss > 1) end(e.won > 0); else { e.saying = true; sound.say('Listen again, then clap!').then(() => { e.saying = false; }); } } }
  } else if (e.type === 'hold') { const on = key || hear; e.hold = clamp((e.hold || 0) + (on ? dt / 2.6 : 0)); u.v = e.hold; P.forEach(p => fill(p, e.hold)); help(7, 'Sing aaah, for as long as you can!'); if (e.hold >= 1 || e.t > 15) { u.v = 1; end(e.hold > 0.35); } }
  else if (e.type === 'sing') { // higher and lower than this singer's own middle note
    e.y ??= 0.15; let to = 0.12; if (key) to = 1; else if (hear && voice.pitch) { const l = Math.log2(voice.pitch); e.mid ??= l; e.mid += (l - e.mid) * (1 - Math.exp(-dt / 7)); to = clamp(0.5 + (l - e.mid) / 0.75); e.sung = (e.sung || 0) + dt; } else if (hear) to = 0.45; if (key) e.sung = (e.sung || 0) + dt; e.y += (to - e.y) * (1 - Math.exp(-dt * (to < e.y ? 1.4 : 2.6))); P.forEach(p => fill(p, e.y)); help(5, 'Sing! High up, and low down!'); }
}
// ---------- things that need everybody at once: the dance floor and the giant gate
function gathered(dt) {
  const e = G.events[Math.min(...G.players.map(p => p.i))]; if (!e || (e.type !== 'freeze' && e.type !== 'team') || e.done) return;
  if (!G.players.every(p => G.events[p.i] === e && e.d - p.dist < (e.type === 'freeze' ? 0.3 : 6))) return;
  if (e.type === 'team') {
    const ok = G.players.map(p => !!inputsNow[p.k]?.pose(e.pose)), all = ok.every(Boolean); e.wait = (e.wait || 0) + dt; e.hold = clamp((e.hold || 0) + (all ? dt / 1.1 : -dt / 2.5)); e.ok = ok; G.players.forEach(p => fill(p, all ? 0.3 + e.hold * 0.7 : ok[p.k] ? 0.3 : 0));
    if (all && Math.floor(e.hold * 4) !== e.tick) { e.tick = Math.floor(e.hold * 4); sound.play('star', e.tick); } if (e.wait > 7 && !e.again) { e.again = true; sound.say('Both together! ' + POSES[e.pose].say); }
    if (e.hold >= 1 || e.wait > 18) { e.done = true; e.helped = e.hold < 1; e.obj.userData.open[0] = true; }
    return;
  }
  // dance, freeze, dance, freeze
  if (e.saying && (e.t || 0) <= 0 && (e.waited = (e.waited || 0) + dt) < 4) { G.music = 1; e.obj.userData.on = 1; e.dancing = true; return; }
  const T = [5, 8, 12, 15.5]; e.t = (e.t || 0) + dt; const part = T.findIndex(q => e.t < q); if (part < 0) { e.done = true; return; }
  const ice = part % 2 === 1; if (part !== e.part) { e.part = part; G.players.forEach(p => { p.froze = true; p.wobble = 0; cue(p, ice ? 'freeze' : 'dance'); }); if (ice) { sound.play('freeze'); sound.say('Freeze!'); } else if (part) sound.say('Dance!'); }
  e.dancing = !ice; e.obj.userData.on = ice ? 0 : 1; const start = part ? T[part - 1] : 0, into = e.t - start, k = into / (T[part] - start);
  for (const p of G.players) {
    const go = inputsNow[p.k]?.moving || 0; if (!ice) { p.groove = clamp(go * 1.4); p.danced = (p.danced || 0) + p.groove * dt; if (p.danced > 1.3) { p.danced = 0; addStar(p); sound.play('star', p.combo++); world.burst(p.x, 2.6, G.dist - p.dist, 8, 0.6); } fill(p, p.groove, '#37b95a'); }
    else { fill(p, 1 - k, '#3f9bff'); if (into > 0.9 && go > 0.5) { p.wobble += dt; if (p.wobble > 0.25 && p.froze) { p.froze = false; banner(p.k, 'Wobble!'); } } if (into + dt >= T[part] - start && p.froze) { p.tally.freeze++; addStar(p, 3); banner(p.k, 'Ice cool!'); sound.play('good'); } }
  }
}
const inputsNow = [];
const REACH = [[-1.5, 2.9], [1.5, 2.9], [-1.95, 1.7], [1.95, 1.7], [0, 3.75], [-1.5, 0.95], [1.5, 0.95], [-0.8, 3.5], [0.8, 3.5]];

function next(p, e, s) { s.over = true; p.i++; if (p.cue && !s.done) cue(p, null); }

// ---------- roaring and tiptoeing are done together: there is one microphone, so nobody can own the noise
function together(dt) {
  G.roar = 0; const e = G.events[Math.min(...G.players.map(p => p.i))]; if (!e || (e.type !== 'shout' && e.type !== 'quiet')) return;
  const here = G.players.every(p => G.events[p.i] === e && e.d - p.dist < (e.type === 'shout' ? 9 : 0.6)), key = keys[keysOf(G.players[0]).roar], loud = Math.max(voice.on ? voice.shout : 0, key ? 1 : 0);
  if (!here || e.done || (e.saying && !key)) return;
  if (e.type === 'shout') {
    e.listen = (e.listen || 0) + dt; e.hold = clamp((e.hold || 0) + (loud > 0.35 ? dt * loud / 0.8 : -dt * 0.12)); G.roar = loud; e.obj.userData.push = Math.max(loud, e.hold); G.players.forEach(p => fill(p, e.hold));
    if (e.listen > 6 && !e.again) { e.again = e.saying = true; sound.say('Louder! Roar!').then(() => e.saying = false); }
    if (e.hold >= 1 || e.listen > 14) { e.done = true; e.helped = e.hold < 1; e.obj.userData.blown = true; sound.play('roar'); }
  } else {
    const u = e.obj.userData, noisy = (voice.on && voice.noisy) || key; e.go = true; e.loud = noisy ? 0.5 : (e.loud || 0) - dt; e.hush = e.loud <= 0; e.stuck = e.hush ? 0 : (e.stuck || 0) + dt;
    if (e.stuck > 7) { voice.floor = Math.max(voice.floor, voice.level / 2.5); e.stuck = 0; } // a noisy room: learn it and move on
    u.stir = clamp(u.stir + (e.hush ? -dt : dt * 3));
    for (const p of G.players) { $('cue' + p.k).querySelector('.word').textContent = e.hush ? 'Shh…' : 'Too loud!'; fill(p, (p.dist - e.d) / e.len, e.hush ? '#3f7bff' : ''); }
  }
}

// ---------- one step for one player
function stepPlayer(p, dt, away) {
  const I = inputsNow[p.k] = inputs(p), e = G.events[p.i], other = G.players[1 - p.k], lead = G.two ? p.dist - other.dist : 0, o = { face: Math.PI, live: G.camera ? p.motion.arms : null };
  if (away) { p.speed *= 0.85; p.hero.update(dt, G.t, { speed: 0, wave: true, face: 0 }); return; }
  if (spun(p)) change(p);
  const was = G.events[p.i - 1]; if (was?.hint && !p.cue && e && e.d - p.dist < 44 && e.d - p.dist > 24 && !was.s[p.k].hinted) { was.s[p.k].hinted = true; cue(p, 'spin'); if (!was.told2) { was.told2 = true; sound.say('Spin around to change into someone new!'); } }
  const inSky = e?.type === 'fly' && p.dist > e.d && p.dist < e.d + e.len; if (inSky) I.jump = I.duck = I.run = 0; // flapping can look like a hop
  let speed = 4.6 + I.run * 5, duck = I.duck, height = 0; if (lead < -3) speed += 1.6;
  if (I.run > 0.35) p.tally.run += dt; if (I.duck && !p.wasDuck) { p.tally.duck++; sound.play('duck'); } p.wasDuck = I.duck; if (I.duck) p.duckAt = G.t; if (I.jump) p.hopAt = G.t;
  if (I.duck || Math.abs(I.lane) > 0.42) p.hideAt = G.t; p.hidden = G.t - (p.hideAt ?? -9) < 0.35;
  if (e) {
    const gap = e.d - p.dist, s = e.s[p.k], rival = G.two && e.s[1 - p.k].done, patience = rival ? 5 : 8; s.wait = s.wait || 0;
    const stopAt = q => { if (!s.done) { speed = Math.min(speed, Math.max(0, (gap - q) * 1.7)); if (gap < q + 1.2) s.wait += dt; } };
    const tell = (move, line) => { if (!s.told) { s.told = true; cue(p, move); } if (!e.told) { e.told = e.saying = true; sound.say(line).then(() => e.saying = false); } };
    const again = (after, line) => { if (s.wait > after && !e.again && !s.done) { e.again = true; sound.say(line); } };
    if (e.type === 'jump') {
      if (gap < 17) tell('jump', pickOne(LINES.jump)); stopAt(2.5); again(3.2, 'Jump up high!');
      if (!s.done && gap < 9 && (I.jump || s.wait > patience)) { if (!I.jump) { s.helped = true; p.tally.jump--; sound.say('Let me help. Hop!'); } p.air = null; hop(p, (Math.max(gap, 2) + 2.9) / 0.95, 0.95); I.jump = false; win(e, s, p); }
      if (gap < -2) next(p, e, s);
    } else if (e.type === 'duck') {
      if (gap < 16) tell('duck', pickOne(LINES.duck)); stopAt(2.0); again(3.2, 'Down, down, down!');
      if (!s.done && gap < 7 && (I.duck || s.wait > patience)) { s.helped = !I.duck; win(e, s, p); } if (s.done && gap > -1.8 && gap < 4) duck = true; if (s.done) speed = clamp(speed, 5, 7);
      if (gap < -2) next(p, e, s);
    } else if (e.type === 'dodge') {
      if (gap < 18) tell(e.free < 0 ? 'left' : 'right', pickOne(LINES.side)); stopAt(3.6); again(3.2, 'Step to the side!');
      if (!s.done && gap < 9 && (I.lane * e.free > 0.42 || s.wait > patience)) { s.helped = I.lane * e.free <= 0.42; win(e, s, p); } if (s.done && gap > -2) I.lane = e.free * Math.max(0.9, Math.abs(I.lane));
      if (gap < -2.2) next(p, e, s);
    } else if (e.type === 'boss') {
      if (gap < STAND + 10 && !e.told) { e.told = e.saying = true; sound.say(BOSSES[e.land].intro).then(() => e.saying = false); } if (gap < STAND + 6) G.shot = 'boss';
      if (!e.done) { speed = Math.min(speed, Math.max(0, (gap - STAND) * 1.7)); const T = BOSSES[e.land], b = e.fight; if (b) { const busy = b.danger || b.hitting && !b.landed; if (!busy && T.fight === 'star' && I.pose('star')) o.pose = 'star'; if (!busy && T.fight === 'shout') o.roar = G.roar > 0.3; if (T.fight === 'clap' || T.fight === 'fly') I.jump = I.jump && busy; if (!busy && T.fight === 'fly' && I.flap > 0.2) o.fly = I.flap; } }
      else { if (!s.done) { s.helped = e.helped; win(e, s, p, true); } const since = G.t - e.doneAt; if (since < 2.6) { speed = 0; o.cheer = true; } if (since > 2 && !e.shown) { e.shown = true; stage(e); } }
      if (gap < -1) next(p, e, s);
    } else if (e.type === 'chest') {
      const u = e.obj.userData; if (gap < 17) tell('chest', pickOne(LINES.chest)); stopAt(3.4);
      if (!s.done && gap < 6) {
        const at = I.lane < -0.4 ? 0 : I.lane > 0.4 ? 2 : 1; if (at !== s.at) { if (s.at !== undefined) sound.play('pop'); s.at = at; s.hold = 0; } u.pick[p.k] = at;
        if (!e.saying) s.hold += dt; // standing by one for a while opens it too
        if (I.jump || s.hold > (rival ? 4 : 7)) { u.open[p.k] = at; if (!I.jump) hop(p, null, 0.75); win(e, s, p); treasure(p, lootFor(p, e, s)[at]); }
      }
      if (s.done) { const since = G.t - s.doneAt; if (since < 1.9) speed = 0; if (since > 1.3) u.gone[p.k] = true; o.cheer = since < 1.9 && since > 0.7; I.lane = [-1, 0, 1][s.at]; }
      if (gap < -1) next(p, e, s);
    } else if (e.type === 'pose') {
      stopAt(5.2); if (gap < 9 || s.told) { tell(e.pose, POSES[e.pose].say); if (!s.done) { o.face = 0; o.pose = e.pose; I.lane = 0; G.shot = 'face'; } }
      if (!s.done && gap < 7) { const ok = I.pose(e.pose); s.hold = clamp((s.hold || 0) + (ok ? dt / 1.1 : -dt / 2)); fill(p, s.hold); if (ok && Math.floor(s.hold * 4) !== s.tick) { s.tick = Math.floor(s.hold * 4); sound.play('star', s.tick); } again(6, 'Copy me! ' + POSES[e.pose].say); if (s.hold >= 1 || s.wait > (rival ? 8 : 16)) { s.helped = s.hold < 1; e.obj.userData.open[p.k] = true; win(e, s, p, true); } }
      if (s.done && G.t - s.doneAt < 0.8) speed = 0; if (gap < -1) next(p, e, s);
    } else if (e.type === 'freeze') {
      if (gap < 13) tell('dance', LINES.freeze[0]); if (gap < 3) { I.lane = 0; G.shot = e.done ? G.shot : 'face'; }
      if (!e.done) speed = Math.min(speed, Math.max(0, gap * 1.7)); G.hush = G.hush || gap < 0.6 && !e.done;
      if (gap < 1.2 && !e.done) { o.face = 0; o.groove = e.dancing ? Math.max(0.35, p.groove || 0) : 0; if (!e.dancing) { G.music = 0; I.jump = false; o.live = p.froze ? null : o.live; if (p.froze) o.pose = 'star'; } else sound.tempo = 1.25; }
      if (e.done && !s.done) win(e, s, p, true); if (gap < -1) next(p, e, s);
    } else if (['blow', 'clap', 'steps', 'beat'].includes(e.type)) {
      if (!e.done) stopAt(PUT[e.type]); if (gap < 15) { tell(e.type === 'steps' ? 'whisper' : e.type, LINES[e.mill ? 'mill' : e.type][0]); if (!e.done) { o.live = e.type === 'clap' || e.type === 'beat' ? o.live : null; I.jump = false; I.lane = 0; } } if (e.type === 'blow') o.roar = e.obj.userData.puff > 0.4 && !e.done;
      if (e.done && !s.done) { s.helped = e.helped; win(e, s, p, true); } if (s.done && G.t - s.doneAt < 1.2) { speed = 0; o.cheer = true; } if (gap < -1) next(p, e, s);
    } else if (e.type === 'hold') {
      if (!e.done) stopAt(PUT.hold); if (gap < 14) tell('hold', LINES.hold[0]); if (!e.done) { if (gap < 4) { I.lane = 0; I.jump = false; o.roar = e.hold > 0 && voice.sound; } } else if (!s.crossing) { s.crossing = true; sound.play('magic'); }
      if (gap < 1 && -gap < e.len + 1) { height = singHeight(-gap, e.len); I.jump = false; } if (-gap > e.len) { s.helped = e.helped; win(e, s, p, true); next(p, e, s); }
    } else if (e.type === 'sing') {
      const at = e.obj.userData.at; if (gap < 14) tell('sing', LINES.sing[0]); if (e.saying && gap < 5) speed = Math.min(speed, Math.max(0, (gap - 0.6) * 1.7)); if (gap < 2) I.lane = 0;
      if (gap < 0.8 && -gap < e.len) { height = 0.5 + clamp(-gap / 4) * clamp((e.len + gap) / 5) * (0.7 + (e.y || 0) * 3.4); speed = Math.max(speed, gap > 0.3 ? 1.5 : 0); speed = gap < 0.5 ? 4.3 : speed; I.jump = false; o.live = null; at[p.k] = [p.x, p.y + 0.05, gap]; } else if (-gap >= e.len) at[p.k] = null;
      if (-gap > e.len) { e.obj.userData.done = true; s.helped = !(e.sung > 0.8); win(e, s, p, true); next(p, e, s); if (G.players.every(q => G.events[q.i] !== e)) e.done = true; }
    } else if (e.type === 'team') {
      stopAt(5.2); if (gap < 9 || s.told) { tell(e.pose, LINES.team[0] + ' ' + POSES[e.pose].say); if (!e.done) { o.face = 0; o.pose = e.ok?.[p.k] || gap > 6 || G.t % 4 < 2 ? e.pose : undefined; I.lane = 0; G.shot = 'face'; } }
      if (e.done && !s.done) { s.helped = e.helped; win(e, s, p, true); } if (s.done && G.t - s.doneAt < 0.9) { speed = 0; o.cheer = true; } if (gap < -1) next(p, e, s);
    } else if (e.type === 'bubbles') {
      if (gap < 14) tell('bubbles', pickOne(LINES.bubbles)); stopAt(3.6);
      if (!s.done && gap < 5) {
        const u = e.obj.userData, set = u.sets[p.k], small = G.two ? 0.78 : 1, spot = p.cx, need = 7; G.shot = 'pop'; I.lane = 0; s.popped ??= 0; s.order ??= shuffle([...REACH.keys()]); s.n ??= 0;
        for (const b of set) if (!b.on && b.k < 0.05 && s.n < need && G.t > (b.next || 0)) { const [x, y] = REACH[s.order[s.n++ % REACH.length]]; Object.assign(b, { on: true, x: x * small, y, born: G.t }); }
        const pop = b => { b.on = false; b.next = G.t + 0.5; s.popped++; p.tally.pop++; addStar(p); sound.play('pop'); sound.play('star', s.popped); world.burst(p.x + b.x, b.y, G.dist - p.dist - 0.5, 14, 0.55); };
        I.hands.forEach((h, i) => { const x = h.x * 1.5 * small, y = 1.5 + h.y * 1.5, m = u.hands[p.k][i]; m.visible = h.ok; m.position.set(spot + x, y, 3.1); m.rotation.z = G.t * 4; if (h.ok) for (const b of set) if (b.on && G.t - b.born > 0.35 && Math.hypot(x - b.x, y - b.y) < 0.72) pop(b); });
        const key = I.jump ? 1 : I.duck && !s.low ? -1 : 0, K = keysOf(p), any = keys['pop' + p.k], side = keys[K.left] ? -1 : keys[K.right] ? 1 : 0; if (any) { keys['pop' + p.k] = false; const b = set.find(b => b.on && G.t - b.born > 0.15); if (b) pop(b); } else if ((key || (side && side !== s.was)) && G.t - (s.keyed || 0) > 0.12) { const hit = set.filter(b => b.on && G.t - b.born > 0.2 && (key > 0 ? b.y > 2.4 : key < 0 ? b.y < 1.4 : b.x * side > 0))[0]; if (hit && !(G.camera && !keys[K.left] && !keys[K.right] && !keys[K.duck])) { pop(hit); s.keyed = G.t; } } s.was = side; s.low = I.duck;
        fill(p, s.popped / need); again(9, 'Stretch! Touch a bubble with your hand!');
        if (s.popped >= need || s.wait > (rival ? 12 : 24)) { s.helped = s.popped < 3; set.forEach(b => b.on = false); u.hands[p.k].forEach(m => m.visible = false); win(e, s, p, true); }
      }
      if (s.done && G.t - s.doneAt < 0.7) speed = 0; if (gap < -1) next(p, e, s);
    } else if (e.type === 'beam') {
      if (gap < 14) tell('beam', pickOne(LINES.beam)); if (gap < 2.5) I.lane = 0;
      if (gap < 0.4 && -gap < e.len) {
        height = 0.52; I.jump = false; s.steady = clamp((s.steady ?? 0.5) + (I.armsOut ? dt * 2 : -dt * 1.2)); speed = 0.9 + s.steady * 2.6; o.lean = undefined; p.tip = Math.sin(G.t * 5) * (1 - s.steady) * 1.6; if (I.armsOut) o.pose = 'airplane'; else { s.low = (s.low || 0) + dt; } o.tiptoe = !I.armsOut; fill(p, -gap / e.len, s.steady > 0.5 ? '#37b95a' : '#ffb01f');
        if (s.low > 4 && !e.again) { e.again = true; sound.say('Arms out wide, like an airplane!'); } s.out = (s.out || 0) + (I.armsOut ? dt : 0);
      } else p.tip = 0;
      if (-gap > e.len) { s.helped = !(s.out > 1); win(e, s, p, true); next(p, e, s); }
    } else if (e.type === 'animal') {
      const A = e.animal; if (gap < 14) tell(A, ANIMALS[A]); if (gap < 2.5) I.lane = 0;
      if (gap < 0.4 && -gap < e.len) {
        height = 0.52; s.push = Math.max(0, (s.push || 0) - dt * 0.8); let go = 0; if (A === 'frog') { if (I.jump) { s.push = 1.1; s.good = (s.good || 0) + 1; hop(p, null, 0.6); I.jump = false; } go = s.push; } else { I.jump = false; go = clamp(A === 'elephant' ? (Math.max(I.stomp, I.moving * 0.8) - 0.35) / 1.1 : (I.sway - 0.25) / 0.9); s.good = (s.good || 0) + go * dt; }
        s.go = (s.go || 0) + (go - (s.go || 0)) * (1 - Math.exp(-dt * 4)); speed = 1.1 + s.go * 3.6; fill(p, -gap / e.len, go > 0.15 ? '#37b95a' : '#ffb01f'); s.slow = go > 0.15 ? 0 : (s.slow || 0) + dt; if (s.slow > 4.5 && !e.again) { e.again = true; sound.say(ANIMALS[A]); }
        const beat = A === 'elephant' ? 5 : 6.5; if (A !== 'frog') { p.tip = Math.sin(G.t * beat) * (A === 'penguin' ? 1.5 : 0.7) * clamp(0.3 + s.go); if (A === 'elephant' && s.go > 0.2 && Math.sin(G.t * beat * 2) > 0.95 && G.t - (s.boom || 0) > 0.4) { s.boom = G.t; sound.play('stomp'); p.hero.squash = 0.6; } }
      } else p.tip = 0;
      if (-gap > e.len) { s.helped = !(s.good > 0.8); win(e, s, p, true); next(p, e, s); }
    } else if (e.type === 'wall') {
      // the wall slides up to the player, waits politely, and passes when the shape is right
      const u = e.obj.userData, stop = 3.9; if (!s.done) speed = Math.min(speed, Math.max(0, (gap - 6) * 1.7)); I.lane = 0; if (!s.done && gap < 13) I.jump = false;
      if (gap < 12) { tell(e.pose, pickOne(LINES.wall) + ' ' + POSES[e.pose].say); if (!s.done) G.shot = 'wall'; }
      if (gap < 8 && !s.done) {
        const ok = I.pose(e.pose); s.hold = clamp((s.hold || 0) + (ok ? dt / 1.1 : -dt / 2.5)); u.lit[p.k] = s.hold; fill(p, s.hold); if (ok) o.pose = e.pose; if (ok && Math.floor(s.hold * 4) !== s.tick) { s.tick = Math.floor(s.hold * 4); sound.play('star', s.tick); }
        if (u.z[p.k] < stop) u.z[p.k] = Math.min(stop, u.z[p.k] + dt * (s.hold >= 1 ? 14 : 3.6)); else s.wait += dt;
        again(5, 'Look at the hole! ' + POSES[e.pose].say);
        if ((s.hold >= 1 && u.z[p.k] >= stop) || s.wait > (rival ? 7 : 13)) { s.helped = s.hold < 1; win(e, s, p, true); if (s.helped) { sound.say('Bonk! Down it goes!'); sound.play('bonk'); } }
      }
      if (s.done) { if (s.helped) u.fall[p.k] = Math.min(1, u.fall[p.k] + dt * 1.8); else { u.z[p.k] += dt * 9; o.pose = u.z[p.k] < 11 ? e.pose : undefined; } if (G.t - s.doneAt < 1.1) { speed = 0; G.shot = 'wall'; } }
      if (gap < -1) next(p, e, s);
    } else if (e.type === 'shout') {
      if (!e.done) stopAt(7); if (gap < 16) tell('shout', pickOne(LINES.shout)); if (e.told && !e.done) G.music = 0; o.roar = G.roar > 0.3;
      if (e.done && !s.done) { s.helped = e.helped; win(e, s, p, true); } if (s.done && G.t - s.doneAt < 1) { speed = 0; o.roar = true; } if (gap < -1) next(p, e, s);
    } else if (e.type === 'quiet') {
      if (gap < 13) tell('quiet', pickOne(LINES.quiet)); if (e.told) { G.music = 0; G.shot = G.shot === 'face' ? 'face' : 'tiptoe'; o.tiptoe = true; o.live = null; speed = Math.min(speed, 3.4); if (!G.two) I.lane = Math.min(I.lane, -0.3); }
      if (!e.go) speed = Math.min(speed, Math.max(0, gap * 1.7)); else if (gap < 1) speed = e.hush ? 2.5 : 0;
      if (-gap > e.len) { e.done = true; win(e, s, p, true); next(p, e, s); }
    } else if (e.type === 'fly') {
      if (gap < 13) tell('fly', pickOne(LINES.fly));
      if (gap < 0) {
        s.flew = (s.flew || 0) + I.flap * dt; p.tally.fly += I.flap > 0.25 ? dt : 0; fill(p, I.flap); speed = 5 + I.flap * 3.5; o.fly = I.flap;
        height = -gap > e.len - 5 ? 0.5 : 1.3 + I.flap * 2.5; if (-gap > 22 && s.flew < 1 && !e.again) { e.again = true; sound.say('Flap, flap, flap! Up you go!'); }
        if (!s.off) { s.off = true; sound.play('jump'); }
      }
      if (-gap > e.len) { s.helped = !s.flew || s.flew < 0.8; win(e, s, p, true); next(p, e, s); }
    } else if (e.type === 'run') {
      if (gap < 13) tell('run', pickOne(LINES.run)); if (gap < 0) { speed = 4 + I.run * 9.5; s.ran = (s.ran || 0) + I.run * dt; fill(p, I.run); if (I.run > 0.5 && Math.random() < dt * 14) world.burst(p.x + (Math.random() - 0.5) * 2, 0.4, G.dist - p.dist + 1, 3, 0.5); if (-gap > 24 && I.run < 0.2 && !e.again) { e.again = true; sound.say('Run, run, run!'); } }
      if (-gap > e.len) { s.helped = !s.ran || s.ran < 0.8; win(e, s, p, true); next(p, e, s); }
    }
  }
  if (e?.fight && !e.done && p.powers.includes('giant')) p.giant = 0.3;
  if (I.jump && !p.air) hop(p, null, 0.75);
  // the one in front waits before getting out of the picture
  const cap = e?.type === 'run' || e?.type === 'fly' ? 9 : 6.5; if (lead > cap - 2) { speed = Math.min(speed, Math.max(0, (cap - lead) * 3)); if (speed < 0.6 && !o.pose && !p.air) { o.face = 0; o.wave = true; speed = 0; } }
  if (p.air) { p.air.t += dt / p.air.len; if (p.air.speed) speed = p.air.speed; if (p.air.t >= 1) { p.air = null; p.hero.squash = 1; sound.play('land'); } }
  p.speed += (speed - p.speed) * (1 - Math.exp(-dt * (p.air?.speed ? 14 : 5))); if (!p.air?.speed) p.speed = Math.min(p.speed, Math.max(speed, p.speed * 0.5)); p.dist = Math.min(p.dist + p.speed * dt, G.length - 7);
  const wasX = p.x; p.x += (p.cx + I.lane * p.reach - p.x) * (1 - Math.exp(-dt * 7)); p.up = (p.up || 0) + (height - (p.up || 0)) * (1 - Math.exp(-dt * (height > (p.up || 0) ? 3.2 : 2.2))); if (p.up < 0.01) p.up = 0; p.y = p.up + (p.air ? 4 * p.air.t * (1 - p.air.t) * 2.1 : 0);
  for (const g of [...world.things]) { const s = g.userData.star; if (!s || Math.abs(s.x - p.cx) > 2.8) continue; const q = g.userData.d - p.dist;
    if (q < 0.7 && q > -0.8 && Math.abs(s.x - p.x) < (G.two ? 0.95 : 1.25) && Math.abs(s.y - 1.1 - p.y) < (s.y > 1.5 ? 1.3 : 2.4)) { world.remove(g); addStar(p); sound.play('star', p.combo++); world.burst(s.x, s.y + 0.3, G.dist - p.dist, 5, 0.5); } else if (q < -0.8 && q > -1.4) p.combo = 0; }
  p.giant = Math.max(0, (p.giant || 0) - dt); p.size = (p.size || 1) + ((p.giant ? (e?.fight ? 1.18 : G.two ? 1.35 : 1.55) : 1) - (p.size || 1)) * (1 - Math.exp(-dt * 6)); p.hero.root.scale.setScalar(p.size);
  p.hero.update(dt, G.t, { ...o, speed: p.speed, air: !!p.air, duck, lean: (p.x - wasX) / dt * 0.12 + (p.tip || 0) });
}
function play(dt) {
  const P = G.players, helping = Object.values(keys).some(Boolean), lost = G.camera && !helping && P.some(p => !p.motion.seen);
  G.lostFor = lost ? G.lostFor + dt : 0; const away = G.lostFor > (G.two ? 1.8 : 1.2);
  if (away !== G.away) { G.away = away; $('me').classList.toggle('lost', away); if (!away) P.forEach(p => banner(p.k, '', true)); else { const who = P.filter(p => !p.motion.seen); who.forEach(p => banner(p.k, 'Where are you?', true)); sound.say(G.two ? 'I need to see both of you! Come back!' : 'Where did you go? Come back so I can see you!'); } }
  G.shot = 'run'; G.music = 1; G.hush = false; if (!away) { together(dt); gathered(dt); sounds(dt); const e = G.events[P[0].i]; G.fighting = e?.type === 'boss' && !!e.fight && !e.done; sound.soften(G.fighting && G.camera && ['shout', 'clap'].includes(BOSSES[e.land].fight)); if (G.fighting) { const key = keys[keysOf(P[0]).roar]; G.roar = Math.max(key ? 1 : 0, voice.on && !sound.speaking ? voice.shout : 0); if (['shout', 'clap'].includes(BOSSES[e.land].fight) && G.camera) G.music = 0.3; } if (e?.type === 'boss') fight(e, dt); shots(dt); } P.forEach(p => stepPlayer(p, dt, away));
  if (!away) { const mean = P.reduce((q, p) => q + p.dist, 0) / P.length; G.dist = G.two ? G.dist + (mean - G.dist) * (1 - Math.exp(-dt * 8)) : mean; }
  G.speed = P.reduce((q, p) => q + p.speed, 0) / P.length; P.forEach(p => {
    const z = G.dist - p.dist; p.hero.root.position.set(p.x, p.y, z); if (p.bubble) { p.bubble.position.set(p.x, p.y + 1.35 * p.size, z); p.bubble.scale.setScalar(1.7 * p.size * (1 + Math.sin(G.t * 4) * 0.025)); }
    if (p.buddy) { p.buddy.root.scale.setScalar(0.55); p.buddy.root.position.set(p.cx + (G.two ? (p.k ? 2.35 : -2.35) : 3.1), 0, z + 0.3); p.buddy.update(dt, G.t, { speed: 0 }); }
  });
  if (!G.said.hi && G.dist > 3) { G.said.hi = true; sound.say(G.two ? `${P[0].c.name} against ${P[1].c.name}! Catch the stars!` : G.touch && !G.camera ? "Let's go! Press the arrows to move, and the big button to do each trick!" : "Let's go! Step side to side to catch the stars!"); }
  const here = world.starts.findLastIndex(q => G.dist >= q); if (here > G.landSeen && here < world.route.length) { G.landSeen = here; const name = LANDS[world.route[here]].name; P.forEach(p => banner(p.k, name)); if (!sound.speaking) sound.say(name + '!'); }
  if (!G.said.party && G.length - G.dist < 26) { G.said.party = true; sound.say('Look! The party!'); }
  sound.setMusic(G.music * 0.55); sound.tempo = 1 + clamp((G.speed - 5) / 9) * 0.35; sound.zone = world.land(G.dist); { const e = G.events[P[0].i]; sound.theme = e?.type === 'boss' && e.told && !e.done ? 'boss' : e?.type === 'freeze' && e.dancing && !e.done || G.said.party ? 'party' : String(sound.zone); }
  const q = G.events[Math.min(...P.map(p => p.i))]; G.canLearn = !sound.speaking && G.music === 0 && !q?.saying && q?.type === 'quiet' && !voice.noisy;
  $('ear').hidden = !(voice.on && G.music === 0 && !G.hush); $('earFill').style.width = clamp(voice.level / voice.shoutAt) * 100 + '%';
  P.forEach(p => { $('wayPip' + p.k).style.bottom = clamp(p.dist / (G.length - 7)) * 100 + '%'; }); $('wayFill').style.height = clamp(G.dist / G.length) * 100 + '%';
  if (P.every(p => p.dist >= G.length - 7.05)) arrive();
}

// ---------- the end of a land: what everyone did there, with the best moments playing in a small window
const inset = [], ROWS = [['stars', p => p.stars], ['firsts', (p, T) => G.two ? T.first : 0], ['jumps', (p, T) => T.jump], ['ducks', (p, T) => T.duck], ['seconds running', (p, T) => Math.round(T.run)], ['seconds flying', (p, T) => Math.round(T.fly)], ['poses', (p, T) => T.pose], ['bubbles popped', (p, T) => T.pop], ['freezes', (p, T) => T.freeze], ['animal walks', (p, T) => T.animal], ['sound games', (p, T) => T.sound], ['big roars', (p, T) => T.shout], ['quiet tiptoes', (p, T) => T.quiet], ['magic changes', (p, T) => T.spin], ['treasures', (p, T) => T.chest], ['throws', (p, T) => T.toss]];
function screenFor(id) { const box = $(id), dots = box.querySelector('.dots'), name = box.querySelector('.name'), show = new Player(box.querySelector('canvas'), (c, i, n) => { name.textContent = G.two ? `${G.players[c.who]?.c.name || ''}: ${c.label}` : c.label; name.classList.remove('pop'); void name.offsetWidth; name.classList.add('pop'); dots.replaceChildren(...Array.from({ length: n }, (_, k) => { const d = document.createElement('i'); d.className = k === i ? 'on' : ''; return d; })); }); inset.push(show); return { play(list) { box.hidden = !list.length; show.play(list); }, stop() { box.hidden = true; show.stop(); } }; }
const stageScreen = screenFor('stageShow'), endScreen = screenFor('endShow');
function stage(e) {
  const P = G.players, clips = G.stageClips = replay.finish(P.length); G.state = 'stage'; G.stageT = 0; G.stageTold = false; G.stageJumps = P.map(p => p.motion?.jumps || 0); P.forEach(p => { cue(p, null); banner(p.k, '', true); p.air = null; }); G.shots?.forEach(s => world.track.remove(s.m)); G.shots = [];
  $('stageHead').textContent = `${LANDS[e.land].name} complete!`; $('stageNext').textContent = e.last ? 'To the party!' : 'Keep going';
  $('stageTally').replaceChildren(...P.map(p => {
    const was = p.stageWas || {}, T = Object.fromEntries(Object.entries(p.tally).map(([k, v]) => [k, v - (was[k] || 0)])), rows = ROWS.map(([n, f]) => [n, n === 'stars' ? p.stars - (was.stars || 0) : f(p, T)]).filter(q => q[1] > 0), top = [...rows.slice(0, 1), ...rows.slice(1).sort((a, b) => NICE(b[0]) - NICE(a[0])).slice(0, G.two ? 4 : 6)]; p.stageWas = { ...p.tally, stars: p.stars };
    const d = document.createElement('div'); d.className = 'stat'; if (G.two) { const im = new Image(); im.src = G.faces[CAST.indexOf(p.c)]; im.alt = p.c.name; d.append(im); } const t = document.createElement('div'); t.append(...tally(top)); d.append(t); return d;
  }));
  show('recap'); stageScreen.play(clips); $('stageCard').classList.toggle('plain', !clips.length); $('stageNext').focus({ preventScroll: true }); sound.play('magic'); sound.say('All done! Look what you did!').then(() => { G.stageTold = true; });
}
const NICE = n => ({ firsts: 9, 'magic changes': 8, 'seconds flying': 7, 'animal walks': 7, 'big roars': 7, 'quiet tiptoes': 7, poses: 6, 'bubbles popped': 6, freezes: 6, 'sound games': 6, jumps: 5, 'seconds running': 4, ducks: 3, throws: 3, treasures: 2 }[n] || 0);
// Nobody has to walk to the laptop: a jump goes on, and so does waiting.
function stageStep(dt) {
  G.stageT += dt; const P = G.players, wait = G.stageClips.length ? 16 : 8; $('stageBar').style.width = clamp(G.stageT / wait) * 100 + '%';
  P.forEach(p => { p.hero.update(dt, G.t + p.k, { speed: 0, cheer: true, face: 0 }); }); if (G.stageT > 6 && !G.stageAsked) { G.stageAsked = true; if (!sound.speaking) sound.say('Jump to keep going!'); }
  const hopped = G.stageT > 5 && P.some((p, k) => (p.motion?.jumps || 0) !== G.stageJumps[k] || keys['tap' + keysOf(p).up]); if (G.stageT < 5) P.forEach((p, k) => { G.stageJumps[k] = p.motion?.jumps || 0; keys['tap' + keysOf(p).up] = false; }); if (hopped || G.stageT > wait) stageOver();
}
function stageOver() {
  if (G.state !== 'stage') return; stageScreen.stop(); replay.keep(G.stageClips); G.stageClips = []; G.stageAsked = false; sound.hush(); G.players.forEach(p => { const m = p.motion; if (m) { p.jumpsSeen = m.jumps; p.throwsSeen = m.throws; p.clapsSeen = m.claps; p.spinsSeen = m.spins; } }); for (const k in keys) keys[k] = false; G.lostFor = 0; G.state = 'play'; show('play'); document.activeElement?.blur?.();
}
$('stageNext').onclick = stageOver;

// ---------- the party
function arrive() {
  const P = G.players; G.state = 'end'; $('pads').hidden = true; P.forEach(p => { cue(p, null); banner(p.k, '', true); p.air = null; p.hero.root.scale.setScalar(1); }); sound.play('party'); world.burst(0, 4, -2, 160, 1.6); sound.setMusic(0.6); sound.tempo = 1.05; sound.theme = 'party'; $('ear').hidden = true;
  G.guests = shuffle(heroes.filter(h => !P.some(p => p.hero === h))).slice(0, 2); onStage(...P.map(p => p.hero), ...G.guests);
  if (G.two) {
    const [a, b] = P, tie = a.stars === b.stars, w = a.stars > b.stars ? a : b; P.forEach(p => p.hero.crown.visible = tie || p === w);
    $('endHead').textContent = tie ? "It's a tie! You both win!" : `${w.c.name} wins!`; $('tally').replaceChildren(...P.map(p => { const d = document.createElement('div'), im = new Image(), t = document.createElement('div'); d.className = 'side'; im.src = G.faces[CAST.indexOf(p.c)]; im.alt = p.c.name; t.append(...tally([['stars', p.stars], ['firsts', p.tally.first], ['jumps', p.tally.jump], ['seconds running', Math.round(p.tally.run)], ['seconds flying', Math.round(p.tally.fly)], ['bubbles popped', p.tally.pop], ['freezes', p.tally.freeze], ['sound games', p.tally.sound], ['treasures', p.tally.chest], ['throws', p.tally.toss]])); d.append(im, t); return d; }));
    sound.say((tie ? "It's a tie! You both win!" : `${w.c.name} wins! Well played, everyone!`) + ' Dance party!');
  } else {
    const p = P[0], T = p.tally; $('endHead').textContent = 'You made it to the party!'; p.hero.crown.visible = true;
    $('tally').replaceChildren(...tally([['stars', p.stars], ['jumps', T.jump], ['ducks', T.duck], ['seconds running', Math.round(T.run)], ['seconds flying', Math.round(T.fly)], ['poses', T.pose], ['bubbles popped', T.pop], ['freezes', T.freeze], ['animal walks', T.animal], ['sound games', T.sound], ['big roars', T.shout], ['quiet tiptoes', T.quiet], ['magic changes', T.spin], ['treasures', T.chest], ['throws', T.toss]])); sound.say('You made it! Look at all your stars! Dance party!');
  }
  const won = P.map(() => earn(TRIPS[G.trip])); countBook();
  $('won').replaceChildren(...won.map((s, i) => { const d = document.createElement('div'), t = document.createElement('span'); t.textContent = `${G.two ? P[i].c.name + ' got a ' : 'You got a '}${s.gold ? 'gold ' : 'new '}sticker: ${s.name}!`; d.append(sticker(s, G.faces, s.gold), t); return d; }));
  setTimeout(() => { if (G.state === 'end') { $('won').hidden = $('end').hidden = false; endScreen.play(replay.best); sound.play('magic'); sound.say(G.two ? 'You each got a sticker!' : 'You got a sticker!'); } }, 2600);
}
const countBook = () => { $('bookCount').textContent = `${total()} of ${STICKERS.length}`; };
function openBook() { const n = total(), all = STICKERS.length, from = document.activeElement; $('pages').replaceChildren(...book(G.faces)); $('bookNote').textContent = n === all ? 'Wow, the book is full! Now each trip turns a sticker gold.' : n ? `${n} of ${all} stickers. Every trip earns a new one.` : 'Finish a trip to earn your first sticker.'; $('book').hidden = false; $('bookShut').focus(); $('bookShut').onclick = () => { $('book').hidden = true; from?.focus?.(); }; sound.play('good'); }
$('bookOpen').onclick = $('bookEnd').onclick = openBook; $('book').onkeydown = e => { if (e.key === 'Escape') $('bookShut').click(); }; countBook();
const tally = rows => rows.filter(r => r[1] > 0).map(([n, v]) => { const s = document.createElement('span'), b = document.createElement('b'); b.textContent = v; s.append(b, v === 1 ? n.replace(/^(\w+)s\b|s$/, '$1') : n); return s; });
function party(dt) {
  G.dist += (G.length - G.dist) * (1 - Math.exp(-dt * 1.6));
  for (const p of G.players) {
    const m = p.motion, live = G.camera && m?.seen, K = keysOf(p); if (spun(p)) change(p); if ((live && m.jumps !== p.jumpsSeen) || keys['tap' + K.up]) hop(p, null, 0.7); if (m) p.jumpsSeen = m.jumps; keys['tap' + K.up] = false;
    const x = (G.two ? (p.k ? 1.7 : -1.7) : 0) + (live ? m.lane * (G.two ? 0.6 : 1.2) : 0); p.x += (x - p.x) * (1 - Math.exp(-dt * 5)); if (p.air) { p.air.t += dt / p.air.len; if (p.air.t >= 1) { p.air = null; p.hero.squash = 1; world.burst(p.x, 1, 0.5, 14, 0.7); } }
    p.hero.root.position.set(p.x, 0.6 + (p.air ? 4 * p.air.t * (1 - p.air.t) * 1.6 : 0), 1); p.hero.update(dt, G.t + p.k, { speed: 0, face: 0, air: !!p.air, duck: live && m.ducking, live: live ? m.arms : null, cheer: !live });
  }
  const z = G.dist - G.length; G.guests.forEach((f, i) => { f.root.position.set([-3.6, 3.6, 0][i], 0.6 + Math.abs(Math.sin(G.t * 5 + i * 1.2)) * 0.5, z - (i === 2 ? 2.6 : 0.9)); f.root.scale.setScalar(0.72); f.update(dt, G.t + i, { speed: 0, face: 0, cheer: true }); });
  if (Math.random() < dt * 1.3) world.burst((Math.random() - 0.5) * 9, 5, -3, 16, 0.8);
}

// ---------- camera picture with the found bodies drawn over it
const BONES = [['shL', 'shR'], ['shL', 'elL'], ['elL', 'wrL'], ['shR', 'elR'], ['elR', 'wrR'], ['shL', 'hipL'], ['shR', 'hipR'], ['hipL', 'hipR'], ['hipL', 'knL'], ['hipR', 'knR'], ['knL', 'anL'], ['knR', 'anR']], TINT = ['#ffc21a', '#35d0ff'];
function mirror(cv) {
  const v = $('video'); if (!v.videoWidth) return; const w = 512, h = Math.round(w * v.videoHeight / v.videoWidth), x = cv.getContext('2d'); if (cv.height !== h || cv.width !== w) { cv.width = w; cv.height = h; document.documentElement.style.setProperty('--cam', w / h); }
  x.save(); x.translate(w, 0); x.scale(-1, 1); x.drawImage(v, 0, 0, w, h); x.restore(); x.lineCap = 'round';
  if (G.two && G.state === 'setup') { x.strokeStyle = '#fff'; x.lineWidth = 6; x.setLineDash([4, 16]); x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.stroke(); x.setLineDash([]); }
  motions.forEach((m, k) => { const p = m.p; if (!p || !m.seen) return; x.lineWidth = 9; x.strokeStyle = m.base ? TINT[k] : '#fff'; for (const [a, b] of BONES) if (p[a].v > 0.45 && p[b].v > 0.45) { x.beginPath(); x.moveTo(p[a].x * h, p[a].y * h); x.lineTo(p[b].x * h, p[b].y * h); x.stroke(); } });
}

// ---------- screens
function show(s) { pad.reset(); $('pads').hidden = s !== 'play' || G.camera; for (const id of ['title', 'pick', 'setup', 'paused', 'recap', 'end']) $(id).hidden = id !== s; $('hud').hidden = !['play', 'paused', 'recap', 'end'].includes(s); document.body.classList.toggle('two', G.two); }
function choose(two) { sound.start(); sound.theme = String(TRIPS[G.trip][0]); sound.zone = TRIPS[G.trip][0]; sound.tempo = 1; sound.setMusic(0.28); G.two = two; G.choosing = 0; G.state = 'pick'; show('pick'); drawPick(); sound.say(two ? 'Who is on the left?' : 'Who do you want to be?'); }
function drawPick() {
  const [a, b] = G.chosen, now = G.choosing; $('pickHead').textContent = !G.two ? 'Who do you want to be?' : now ? 'Right player, who are you?' : 'Left player, who are you?';
  onStage(heroOf(a), ...(G.two ? [heroOf(b)] : [])); CAST.forEach((c, i) => { const el = $('cast').children[i], mine = G.chosen[now] === c.id, taken = G.two && G.chosen[1 - now] === c.id; el.setAttribute('aria-pressed', mine); el.disabled = taken; });
  $('sides').hidden = !G.two;[0, 1].forEach(k => { const el = $('side' + k); el.setAttribute('aria-pressed', now === k); el.textContent = `${k ? 'Right' : 'Left'}: ${CAST.find(c => c.id === G.chosen[k]).name}`; });
}
function take(id) {
  G.chosen[G.choosing] = id; const c = CAST.find(c => c.id === id), h = heroOf(id); h.squash = 1; h.cheerUntil = G.t + 1.4; sound.play('good'); try { localStorage.setItem('roar-road-chosen', JSON.stringify(G.chosen)); } catch (e) { }
  if (G.two && !G.choosing) { G.choosing = 1; sound.say(`${c.name} ${c.what}! Now, who is on the right?`); } else sound.say(`${c.name} ${c.what}!`); drawPick();
}
async function begin() {
  $('pickNote').textContent = '';
  try { if (!stream) { try { sessionStorage.setItem('asked', '1'); } catch (e) { } stream = await media(); } } catch (err) {
    $('pickNote').textContent = err.name === 'NotFoundError' ? 'I could not find a camera on this device. Use a laptop with a webcam, or choose ' + (G.touch ? 'Go!' : 'Play with keys.') : 'The camera is not available. If you just allowed it, press ' + ($('go').textContent.replace('!', '')) + ' again. Otherwise allow the camera for this page in the browser, or choose ' + (G.touch ? 'Go!' : 'Play with keys.'); return;
  }
  G.camera = true; G.state = 'setup'; motions = G.two ? [new Motion([0, 0.5]), new Motion([0.5, 1])] : [new Motion()]; G.setupT = 0; show('setup'); $('setupHead').textContent = 'Getting ready'; [0, 1].forEach(k => $('ring' + k).style.width = 0);
  $('setupSay').textContent = G.two ? 'Grown-up: stand both players side by side, an arm’s length apart, about 2.5 metres (8 feet) from the laptop, with both in the picture from head to knees.' : 'Grown-up: clear a space about 2 metres (6 feet) from the laptop, and tilt the screen until you can see your child from head to knees.';
  try {
    if (stream.getAudioTracks().length && !voice.on) voice.start(sound.ctx, stream);
    if (!tracker) { const tr = new Tracker((people, t, a) => assign(motions, people, t, a)); await tr.start($('video'), stream); tracker = tr; } G.ready = true;
  } catch (e) { console.error(e); if (G.state === 'setup') { $('setupHead').textContent = 'Body tracking could not start'; $('setupSay').textContent = 'Please reload the page, and check that the browser is up to date (Chrome, Edge and Firefox all work). You can also go back and choose Play with keys.'; } }
}
async function media() {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no camera'), { name: 'NotFoundError' });
  // a wide picture, so two people fit side by side
  const video = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 }, facingMode: 'user' }, audio = { echoCancellation: true, noiseSuppression: false, autoGainControl: false }, ask = c => navigator.mediaDevices.getUserMedia(c);
  try { return await ask({ video, audio }); } catch (e) { return await ask({ video }); } // still playable with no microphone
}
function setup(dt) {
  mirror($('camBig')); if (!G.ready) return; const M = motions, seen = M.filter(m => m.seen).length, all = M.every(m => m.base);
  const h = all ? (G.two ? 'I see you both!' : 'I see you!') : !seen ? (G.two ? 'Stand side by side' : 'Stand in front of the camera') : seen < M.length ? 'One player on each side' : M.some(m => !m.base && m.tooClose) ? 'Take a big step back' : 'Stand still like a statue';
  if ($('setupHead').textContent !== h) { $('setupHead').textContent = h; if (G.t - (G.lastSetup || -9) > 2.5) { G.lastSetup = G.t; sound.say(h); } } M.forEach((m, k) => $('ring' + k).style.width = m.calib * 100 + '%');
  if (all) { G.setupT += dt; if (G.setupT > 0.9) startTrip(); }
}
function startTrip() {
  endScreen.stop(); stageScreen.stop(); replay.wipe(); setTrip(); G.players.forEach(p => { p.cue = undefined; cue(p, null); }); [0, 1].forEach(k => banner(k, '', true)); G.state = 'play'; $('me').classList.remove('lost'); show('play'); $('me').hidden = !G.camera; $('keys').hidden = G.touch || G.camera || G.two; $('keys2').hidden = G.touch || G.camera || !G.two; sound.setMusic(0.55); G.players.forEach(p => banner(p.k, G.two ? 'Go!' : "Let's go!"));
}
function pause(on) { if (on && G.state === 'play') { G.state = 'paused'; sound.setMusic(0); sound.hush(); $('restSay').textContent = `Have a sip of water. ${G.players.map(p => p.c.name).join(' and ')} will wait.`; show('paused'); } else if (!on && G.state === 'paused') { G.state = 'play'; show('play'); sound.setMusic(0.55); } }
function toTitle(to = 'title') {
  endScreen.stop(); stageScreen.stop(); G.stageClips = []; replay.wipe(); G.players.forEach(disarm); G.camera = false; G.ready = false; G.players.forEach(p => cue(p, null)); sound.hush(); sound.setMusic(0); world.build(300, false, TRIPS[G.trip]); G.dist = 0; G.players = []; G.state = to; onStage(heroOf(G.chosen[0])); show(to);
  if (tracker || stream) { if (tracker) { tracker.stopped = true; tracker.worker.terminate(); } tracker = null; stream?.getTracks().forEach(t => t.stop()); stream = null; voice.on = false; } // camera light goes off
}
G.faces = world.portraits(heroes); G.icons = world.icons(['shield', 'triple', 'giant', 'freeze', 'buddy']);
$('cast').replaceChildren(...CAST.map((c, i) => { const b = document.createElement('button'), im = new Image(), n = document.createElement('span'); b.id = 'cast-' + c.id; im.src = G.faces[i]; im.alt = ''; n.textContent = c.name; b.append(im, n); b.onclick = () => take(c.id); return b; }));
$('one').onclick = () => choose(false); $('duo').onclick = () => choose(true); $('go').onclick = begin; $('pickBack').onclick = () => toTitle();
[0, 1].forEach(k => $('side' + k).onclick = () => { G.choosing = k; drawPick(); });
$('nocam').onclick = () => { G.camera = false; motions = []; startTrip(); };
const trips = Object.keys(TRIPS); trips.forEach(t => $('trip-' + t).onclick = () => { G.trip = t; if (G.state === 'pick') sound.theme = String(sound.zone = TRIPS[t][0]); trips.forEach(q => $('trip-' + q).setAttribute('aria-pressed', q === t)); world.build(300, false, TRIPS[t]); });
$('pauseBtn').onclick = () => pause(true); $('resume').onclick = () => pause(false); $('quit').onclick = $('home').onclick = () => toTitle(); $('setupBack').onclick = $('swap').onclick = () => { toTitle(); choose(G.two); }; $('again').onclick = startTrip;
$('muteBtn').onclick = () => { sound.mute(!sound.muted); $('waves').style.display = sound.muted ? 'none' : ''; };
addEventListener('keydown', e => { const hot = /^(Arrow|Space)/.test(e.code) && G.state === 'play'; if (hot) e.preventDefault(); if (e.repeat) return; keys[e.code] = true; keys['tap' + e.code] = /^(ArrowUp|KeyW|KeyC|KeyM|KeyT|KeyL)$/.test(e.code); if (e.code === 'Space' && !G.two) keys.tapArrowUp = true; if (e.code === 'Escape') pause(G.state === 'play'); });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { pad.reset(); for (const k in keys) keys[k] = false; });
// phones and tablets: buttons on the screen come first there, and the camera is the other choice
function touchy() {
  if (G.touch) return; G.touch = true; document.body.classList.add('touch'); $('nocam').textContent = 'Go!'; $('nocam').className = 'big'; $('go').textContent = 'Use the camera'; $('go').className = 'soft'; $('nocam').before($('go'));
  $('note').textContent = 'Play with the buttons on the screen, or let the camera see your moves. Video and sound stay on this device and are never saved.'; if (G.state === 'play') { $('keys').hidden = $('keys2').hidden = true; }
}
if (matchMedia('(pointer: coarse)').matches) touchy(); else addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touchy(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
try { if (sessionStorage.getItem('asked')) { sessionStorage.removeItem('asked'); $('note').textContent = 'The camera is allowed. Choose one or two players, then press ' + (G.touch ? 'Use the camera' : 'Go') + ' again.'; } } catch (e) { }

// ---------- the clock
let last = performance.now();
function frame(now) { const dt = clamp((now - last) / 1000, 0.001, 0.06); last = now; step(dt); requestAnimationFrame(frame); }
function step(dt) {
  G.t += dt; voice.update(dt, G.canLearn || G.state === 'setup' && !sound.speaking, G.tune && G.state === 'play'); let shot = 'title', x = 0, y = 0;
  if (G.state === 'title') { const h = heroOf(G.chosen[0]); h.root.position.set(0, 0, 0); h.update(dt, G.t, { speed: 0, face: -0.35, wave: true }); }
  if (G.state === 'pick' || G.state === 'setup') { shot = 'pick'; (G.two ? [0, 1] : [0]).forEach(k => { const h = heroOf(G.chosen[k]); h.root.position.set(G.two ? (k ? 1.25 : -1.25) : 0, 0, 0); h.update(dt, G.t + k, { speed: 0, face: 0, cheer: h.cheerUntil > G.t, wave: G.choosing === k || !G.two }); }); }
  if (G.state === 'setup') setup(dt);
  if (G.state === 'play' && G.camera) replay.grab($('video'), !fine.value); if (G.state === 'stage') stageStep(dt); inset.forEach(q => q.tick(dt));
  if (G.state === 'play') { if (G.touch && !G.camera) pad.update(G.t, G.players, keysOf, p => { const e = G.events[p.i]; return e?.type === 'chest' && !e.s[p.k].done && e.d - p.dist < 9; }); play(dt); shot = G.two ? (G.shot === 'face' ? 'face2' : G.shot === 'pop' ? 'pop2' : G.shot === 'boss' ? 'boss2' : 'run2') : G.shot; } else if (G.state === 'end') { party(dt); shot = 'party'; }
  if (G.state === 'stage') shot = G.two ? 'face2' : 'face';
  if (G.state === 'paused') { G.players.forEach(p => p.hero.update(dt, G.t, { speed: 0, face: 0, wave: true })); shot = G.two ? 'face2' : 'face'; }
  if (!G.two && G.players[0] && G.state !== 'pick') { x = G.players[0].hero.root.position.x; y = G.players[0].hero.root.position.y; }
  if (G.state !== 'paused') prizes(dt);
  for (const p of G.players) if (p.cue) drawKid($('cue' + p.k).querySelector('svg'), p.cue, G.t);
  if (G.camera && (G.state === 'play' || G.state === 'end' || G.state === 'stage') && (G.fr = !G.fr)) mirror($('camSmall'));
  world.update(dt, G.dist, { x, y }, { shot, up: G.state === 'play' ? G.players.reduce((q, p) => q + (p.up || 0), 0) / G.players.length : 0, speed: G.state === 'play' ? G.speed : 0, cut: G.first === undefined, mood: G.state === 'end' || G.state === 'play' && G.said.party ? 'party' : G.state === 'play' && G.fighting ? 'boss' : '' }); G.first = 1;
}
world.build(300); onStage(heroOf(G.chosen[0])); show('title'); requestAnimationFrame(frame);
window.roar = { G, pad, replay, step, world, voice, keys, sound, get motions() { return motions; } };
