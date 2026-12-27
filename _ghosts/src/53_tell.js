/* ---------- How things happen one after the other ----------
   An event is a generator: "yield 2" waits two seconds, "yield" one frame (and gets the frame's length), "yield* say('a1')" speaks and waits for the end. Several run at once. */
const TALE = GH.tale = { runs: [], dusk: 0, duskNow: 0, sig: null, trig: null, pingAt: -9, found: 0, friends: {}, stage: '', idle: 0 };
GH.run = (g, name = '') => { const r = { g, name, wait: 0, stop() { const i = TALE.runs.indexOf(this); if (i >= 0) TALE.runs.splice(i, 1); try { g.return(); } catch (e) { } } }; TALE.runs.push(r); return r; };
const runAll = dt => { for (const r of [...TALE.runs]) { if (!TALE.runs.includes(r)) continue; if (r.wait > 0) { r.wait -= dt; if (r.wait > 0) continue; } try { const q = r.g.next(dt); if (q.done) r.stop(); else if (typeof q.value === 'number') r.wait = q.value; } catch (e) { GH.fault('event ' + r.name, e); r.stop(); if (r.name === 'evening') { /* a slip must not end the evening: on with the next lamp that is not lit yet */ TALE.from = TALE.done || 0; TALE.again = TALE.stage !== 'start'; GH.run(evening(), 'evening'); } else if (r.name === 'rounds') { SKY.k = PAPER.k = 0; GH.run(rounds(), 'rounds'); } } } };
function* say(id, o) { while (SAY.now && !(o && o.over)) yield; const s = GH.say(id, o); while (s && SAY.now === s) yield; yield .12; }
function* until(f, most = 1e9) { let t = 0; while (!f()) { t += (yield) || 0; if (t > most) return false; } return true; }
/* from 0 to 1 in so many seconds */
function* over(secs, f) { let t = 0; while (t < secs) { t += (yield) || 0; f(ease(0, 1, t / secs), t); } f(1, secs); }
const dist = (p, q = you.head) => hypot(p.x - q.x, p.z - q.z);
const lampAt = (i, o = new V3()) => TOOL.at ? o.set(TOOL.at.lamps[i][0] * .01, TOOL.at.lamps[i][2] * .01, -TOOL.at.lamps[i][1] * .01).applyMatrix4(TOOL.g.matrix) : o;
const lampP = Array.from({ length: 7 }, () => new V3()), hug = new V3();

/* ---------- the signal: what the needle, the numbers, the flame and the scope have to say about the one that is looked for ---------- */
const sigStep = dt => {
  const s = TALE.sig; let read = 0, cold = 68; if (s && s.at) { const d = max(.2, dist(s.at)), dx = s.at.x - you.head.x, dz = s.at.z - you.head.z, dir = (dx * TOOL.fwd.x + dz * TOOL.fwd.z) / (d * (hypot(TOOL.fwd.x, TOOL.fwd.z) || 1)), near = clamp(1.12 - d / 7); read = (s.k === undefined ? 1 : s.k) * (.10 + .80 * near) * lerp(.40, 1, ease(-.3, .95, dir)); if (d < 1.1) read = max(read, .86 * (s.k === undefined ? 1 : s.k)); cold = lerp(68, s.cold || 47, ease(5.5, 1.2, d) * (s.k === undefined ? 1 : s.k)); TOOL.point = s.at; TOOL.near = d; TOOL.span = s.at.distanceTo(you.head); const since = GH.now - TALE.pingAt, k = max(s.blip || .7, since < 9 ? 1 - ease(6, 9, since) : 0); TOOL.blips.push({ p: s.at, k, warm: s.warm }); }
  for (const b of TALE.more || []) TOOL.blips.push(b); TOOL.read = damp(TOOL.read, read, 3, dt); TOOL.temp = TALE.cold === undefined ? cold : TALE.cold;
};
/* the trigger: light goes out, and what hides has to glow and answer */
const pull = () => { if (!TOOL.on || GH.now - TALE.pingAt < .65) return; TALE.pingAt = GH.now; GH.sendPing(TOOL.tip); GH.play('ping', { at: TOOL.glass, k: .75, near: .8 }); GH.pulse(.8, 60); TOOL.shake = .35; GH.count && GH.count('pings'); const s = TALE.sig; if (s && s.at) { const d = s.at.distanceTo(you.head); GH.play('echo', { at: s.at, k: .9, wait: .25 + d * .22, near: 1.6 }); s.lit = GH.now + d * .28; s.pings = (s.pings || 0) + 1; } };
/* how brightly something hidden glows after the ring of light has passed over it */
const glowing = p => { const a = GH.now - TALE.pingAt, d = p.distanceTo(GLOW.ping.at), at = Math.log(1 + d * 1.15 / 1.6) / 1.15; return a < at ? 0 : exp(-(a - at) * .75); };
/* does the lantern's light fall on it? */
const eyed = (p, cone = 15) => { if (TOOL.torch < .25) return false; _a.copy(p).sub(TOOL.tip); const d = _a.length(); if (d > 7) return false; if (d < .3) return true; const k = _a.dot(TOOL.fwd) / d; return k > cos(cone * DEG) || (k > .5 && d * sqrt(1 - k * k) < .24); };
/* the nearest hand (the detector counts as one), and how far it is */
const nearest = p => { let d = TOOL.glass.distanceTo(p), w = 'tool', q = TOOL.glass; const c = TOOL.tip.distanceTo(p); if (c < d) { d = c; q = TOOL.tip; } for (const h of hands) if (h.ok) { const own = h.i === TOOL.hand, k = own ? h.g : h.tip, e = k.distanceTo(p); if (e < d) { d = e; w = own ? 'tool' : h.i; q = k; } } return { d, w, p: q }; };

/* ---------- what many of them have in common ---------- */
/* a line that helps when nothing has happened for a while */
function* nudge(f, lines, every = 16) { let t = 0, i = 0; while (true) { const dt = (yield) || 0; if (f()) return true; t += dt; if (t > every) { t = 0; if (!SAY.now) GH.say(lines[i++ % lines.length]); } } }
/* Somebody hides at s (a place that may move). The light on him, the trigger held: the two waves on the scope become one, and he has to come out. Who only points gets there too, but later */
function* callOut(s, c, o = {}) {
  const T = TOOL.tune, first = !TALE.tuned; T.c.set(...c); T.on = 1; T.lock = 0; T.off = 1; TALE.trig = 'hold'; let k = 0, t = 0, idle = 0, buzz = 0, n = 0; goal(o.text || 'Point the light at it. Squeeze and hold.', s, 8); if (first) { GH.hold_(); GH.say('n3'); }
  while (k < 1) { const dt = (yield) || 0; t += dt; const on = dist(s) < 5 && eyed(s, 16), pull_ = inp.held > .5; k = on && pull_ ? k + dt / (o.secs || 1.6) : on && t > 12 ? k + dt / 5 : max(0, k - dt * .3); if (!on || !pull_) idle += dt; else idle = max(0, idle - dt * 2); T.off = damp(T.off, 1 - min(1, k), 14, dt); T.lock = clamp(k); WISP.heat = clamp(k); buzz -= dt; if (k > .02 && buzz < 0) { buzz = lerp(.22, .05, clamp(k)); GH.pulse(.12 + clamp(k) * .55, 14); } if (idle > (first ? 7 : 5) && !SAY.now) { idle = -5; GH.say(on ? 'n4' : n % 2 ? 'n3' : 'n7'); n++; } }
  T.on = 0; T.lock = 1; TALE.trig = null; TALE.tuned = true; GH.play('lock', { at: TOOL.glass, k: .9 }); GH.pulse(1, 140); TOOL.shake = .6; WISP.want = 0; GH.burst(s, 40, { speed: 1.1, c, life: 1, size: .014 }); T.lock = 0; goal('');
}
/* out of mist into a figure that the naked eye can see */
function* reveal(s, secs = 1.7) { GH.play('bloom', { at: _c.copy(s.p).setY(s.p.y + s.H * .6).clone(), k: .9, near: 1.6 }); const c = s.un.uC2.value; GH.burst(_c.copy(s.p).setY(s.p.y + s.H * .5).clone(), 46, { speed: .5, r: s.H * .28, tall: 1.6, c: [c.x, c.y, c.z], life: 1.6, size: .016, lift: .12 }); s.form = .02; s.gone = 0; const a = s.seen; yield* over(secs, u => { s.form = max(.02, u); s.seen = max(a, min(1, u * 1.6)); }); }
/* a friend becomes light and goes into his lamp on the rim */
function* home(s, i, o = {}) {
  const c = s ? s.un.uC2.value : o.c, C = c.x === undefined ? c : [c.x, c.y, c.z], n = o.n || 120, from = o.from || ((q, j) => { const h = s.H * s.k; q.set(s.p.x + rand(-.18, .18) * h * .6, s.p.y + rand(.05, 1) * h, s.p.z + rand(-.18, .18) * h * .6); }); GH.stream(from, lampP[i], n, C, 1.7); GH.play('whirl', { at: s ? s.p.clone().setY(1) : TOOL.glass, k: .5, r: .7 }); if (s && !o.stay) yield* over(1.3, u => { s.form = 1 - u * .96; s.gone = u * u; }); else yield 1.3; if (s && !o.stay) { s.seen = 0; s.gone = 0; s.form = 1; } yield* light(i);
}
function* light(i) { GH.play('lamp', { at: TOOL.glass, k: 1 }); GH.pulse(1, 200); TALE.found = i + 1; GH.found && GH.found(i); GH.burst(lampP[i], 26, { speed: .5, c: HUES[i], life: .9, size: .012 }); const L = TOOL.lamps; yield* over(.9, u => { L[i] = u * (1 + 1.6 * sin(u * PI)); }); L[i] = 1; TOOL.happy = true; yield 1.2; TOOL.happy = false; }
/* a way from here to there that can be walked: a list of places a step apart */
const route = (a, b, step = .3) => { const straight = clearLine(a.x, a.z, b.x, b.z), R = straight ? [a, b] : [a, ...ROOM.route(b.x, b.z).slice(1)], pts = []; if (!straight && a.x !== undefined && flat2(a, you.head) > 1.5) { /* from somewhere else: the way back from there, then on */ const B = ROOM.route(a.x, a.z).slice(1, -1).reverse(); R.splice(1, 0, ...B); } let rest = 0; for (let i = 1; i < R.length; i++) { const p = R[i - 1], q = R[i], l = hypot(q.x - p.x, q.z - p.z); if (l < .01) continue; let t = rest; for (; t < l; t += step) pts.push(new V3(lerp(p.x, q.x, t / l), ROOM.floor, lerp(p.z, q.z, t / l))); rest = t - l; } pts.push(new V3(b.x, ROOM.floor, b.z)); return pts; };
/* a trail that shows in the light */
const trail = (a, b, kind, c, size, step, wide) => { const R = route(a, b, step).slice(-34), L = []; R.forEach((p, i) => { const q = R[min(i + 1, R.length - 1)], r = R[max(0, i - 1)], f = new V3(q.x - r.x, 0, q.z - r.z).normalize(), s = i % 2 ? 1 : -1; if (f.lengthSq() < .1) return; L.push(GH.print(kind, new V3(p.x - f.z * wide * s, ROOM.floor, p.z + f.x * wide * s), UP, f, size, c, 1, s > 0)); }); return L; };
/* someone goes there: turns first, then walks. Gives way to nothing, they are ghosts */
function* go(s, to, v = .7, o = {}) { let t = 0; while (flat2(s.p, to) > (o.near || .06) && t < 14) { const dt = (yield) || 0; t += dt; const d = flat2(s.p, to), a = atan2(to.x - s.p.x, to.z - s.p.z), e = abs(turnTo(s.yaw, a)); s.yaw += turnTo(s.yaw, a) * min(1, dt * (o.turn || 5)); const u = min(v * (e > 1.2 ? .15 : 1) * min(1, d * 3 + .15) * min(1, t * 2), d / max(dt, .001)); s.p.x += (to.x - s.p.x) / d * u * dt; s.p.z += (to.z - s.p.z) / d * u * dt; } }
function* turn(s, p, secs = .7) { const a = s.yaw, b = turnTo(a, atan2(p.x - s.p.x, p.z - s.p.z)); yield* over(secs, u => { s.yaw = a + b * u; }); }
const ahead = (d, side = 0) => { const y = atan2(-you.fwd.x, -you.fwd.z); return new V3(you.head.x - sin(y) * d + cos(y) * side, ROOM.floor, you.head.z - cos(y) * d - sin(y) * side); };
/* a place for someone to stand near the player that is not inside a wall */
const beside = (d, side = 0) => { for (const [k, s] of [[1, 1], [1, -1], [.8, 0], [.7, 1.4], [.7, -1.4], [.55, 0]]) { const p = ahead(d * k, side * s); if (ROOM.isFree(p.x, p.z, .2) && ROOM.ground(p.x, p.z) && ROOM.sees(you.head, _c.copy(p).setY(1).clone())) return p; } return ROOM.spot({ near: d * .5, far: d + 1.2, want: d * .8, room: .15 }); };
