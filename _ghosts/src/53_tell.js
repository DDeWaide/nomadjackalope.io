/* ---------- How things happen one after the other ----------
   An event is a generator: "yield 2" waits two seconds, "yield" one frame (and gets the frame's length), "yield* say('a1')" speaks and waits for the end. Several run at once. */
const TALE = GH.tale = { runs: [], dusk: 0, duskNow: 0, sig: null, trig: null, pingAt: -9, found: 0, friends: {}, stage: '', idle: 0 };
GH.run = (g, name = '') => { const r = { g, name, wait: 0, stop() { const i = TALE.runs.indexOf(this); if (i >= 0) TALE.runs.splice(i, 1); try { g.return(); } catch (e) { } } }; TALE.runs.push(r); return r; };
const runAll = dt => { for (const r of [...TALE.runs]) { if (!TALE.runs.includes(r)) continue; if (r.wait > 0) { r.wait -= dt; if (r.wait > 0) continue; } try { const q = r.g.next(dt); if (q.done) r.stop(); else if (typeof q.value === 'number') r.wait = q.value; } catch (e) { GH.fault('event ' + r.name, e); r.stop(); if (r.name === 'evening') GH.run(evening(), 'evening'); } } };
function* say(id, o) { while (SAY.now && !(o && o.over)) yield; GH.say(id, o); while (SAY.now && SAY.now.id === id) yield; yield .12; }
function* until(f, most = 1e9) { let t = 0; while (!f()) { t += (yield) || 0; if (t > most) return false; } return true; }
/* from 0 to 1 in so many seconds */
function* over(secs, f) { let t = 0; while (t < secs) { t += (yield) || 0; f(ease(0, 1, t / secs), t); } f(1, secs); }
const dist = (p, q = you.head) => hypot(p.x - q.x, p.z - q.z);
const lampAt = (i, o = new V3()) => TOOL.at ? o.set(TOOL.at.lamps[i][0] * .01, TOOL.at.lamps[i][2] * .01, -TOOL.at.lamps[i][1] * .01).applyMatrix4(TOOL.g.matrix) : o;
const lampP = Array.from({ length: 7 }, () => new V3()), hug = new V3();

/* ---------- the signal: what the needle, the numbers, the flame and the scope have to say about the one that is looked for ---------- */
const sigStep = dt => {
  const s = TALE.sig, A = GH.auto; let read = 0, cold = 68; if (s && s.at) { const d = max(.2, dist(s.at)), dx = s.at.x - you.head.x, dz = s.at.z - you.head.z, dir = (dx * TOOL.fwd.x + dz * TOOL.fwd.z) / (d * (hypot(TOOL.fwd.x, TOOL.fwd.z) || 1)), near = clamp(1.12 - d / 7); read = (s.k === undefined ? 1 : s.k) * (.10 + .80 * near) * lerp(.40, 1, ease(-.3, .95, dir)); if (d < 1.1) read = max(read, .86 * (s.k === undefined ? 1 : s.k)); cold = lerp(68, s.cold || 47, ease(5.5, 1.2, d) * (s.k === undefined ? 1 : s.k)); TOOL.point = s.at; TOOL.near = d; const since = GH.now - TALE.pingAt, k = max(s.blip || 0, since < 9 ? 1 - ease(6, 9, since) : .16 + .12 * max(0, wob(GH.now * 3))); TOOL.blips.push({ p: s.at, k, warm: s.warm }); }
  for (const b of TALE.more || []) TOOL.blips.push(b); TOOL.read = damp(TOOL.read, read, 3, dt); TOOL.temp = TALE.cold === undefined ? cold : TALE.cold; void A;
};
/* the trigger: light goes out, and what hides has to glow and answer */
const pull = () => { if (!TOOL.on || GH.now - TALE.pingAt < .65) return; TALE.pingAt = GH.now; GH.sendPing(TOOL.tip); GH.play('ping', { at: TOOL.glass, k: .75, near: .8 }); GH.pulse(.8, 60); TOOL.shake = .35; GH.count && GH.count('pings'); const s = TALE.sig; if (s && s.at) { const d = s.at.distanceTo(you.head); GH.play('echo', { at: s.at, k: .9, wait: .25 + d * .22, near: 1.6 }); s.lit = GH.now + d * .28; s.pings = (s.pings || 0) + 1; } };
/* how brightly something hidden glows after the ring of light has passed over it */
const glowing = p => { const a = GH.now - TALE.pingAt, d = p.distanceTo(GLOW.ping.at), at = Math.log(1 + d * 1.15 / 1.6) / 1.15; return a < at ? 0 : exp(-(a - at) * .75); };
/* is it seen through the glass? */
const eyed = (p, cone = 15) => { if (TOOL.look < .55) return false; _a.copy(p).sub(you.head).normalize(); _b.copy(TOOL.glass).sub(you.head).normalize(); return _a.dot(_b) > cos(cone * DEG); };
/* the nearest hand (the detector counts as one), and how far it is */
const nearest = p => { let d = TOOL.glass.distanceTo(p), w = 'tool'; const c = TOOL.tip.distanceTo(p); if (c < d) d = c; for (const h of hands) if (h.ok && h.i !== TOOL.hand) { const e = h.tip.distanceTo(p); if (e < d) { d = e; w = h.i; } } return { d, w, p: w === 'tool' ? TOOL.glass : hands[w].tip }; };

/* ---------- what many of them have in common ---------- */
/* a line that helps when nothing has happened for a while */
function* nudge(f, lines, every = 16) { let t = 0, i = 0; while (true) { const dt = (yield) || 0; if (f()) return true; t += dt; if (t > every) { t = 0; if (!SAY.now) GH.say(lines[i++ % lines.length]); } } }
/* walk to it: the needle leads. o.r: how near is near enough */
function* seek(at, o = {}) { TALE.sig = Object.assign({ at }, o); const far = dist(at) > 4.2 || !ROOM.sees(you.head, _c.copy(at).setY(1.2)); if (o.say !== false && !SAY.now) { const a = abs(turnTo(atan2(-you.fwd.x, -you.fwd.z), atan2(-(at.x - you.head.x), -(at.z - you.head.z)))); GH.say(far ? 'b10' : a > 2.0 ? 'b11' : 'b7'); } let t = 0, n = 0, warm = false; while (dist(at) > (o.r || 1.7)) { const dt = (yield) || 0; t += dt; if (!warm && dist(at) < (o.r || 1.7) + .8 && t > 5) { warm = true; if (!SAY.now) GH.say('b12'); } if (t > 24) { t = 0; if (!SAY.now) GH.say(['f10', 'f14', 'b9'][n++ % 3]); if (n > 3 && o.come) o.come(); } } }
/* turn the wrist until the two waves are one. It helps itself after a while */
function* tuneIn(c, first) {
  const T = TOOL.tune; T.c.set(...c); T.on = 1; T.lock = 0; const r0 = inp.roll; T.want = (abs(r0) > .5 ? -sign(r0) : pick([-1, 1])) * rand(.42, .72); let hold = 0, t = 0, told = false, buzz = 0; T.off = 1; if (first) { GH.hold_(); GH.say('b4'); } while (hold < 1.25) { const dt = (yield) || 0; t += dt; const help = clamp((t - 14) / 16), e = clamp((inp.roll - T.want) / .85, -1.25, 1.25) * (1 - help); T.off = damp(T.off, e, 10, dt); T.mine = inp.roll; const ok = abs(T.off) < .17; hold = ok ? hold + dt : max(0, hold - dt * 1.4); T.lock = clamp(hold / 1.25); buzz -= dt; if (buzz < 0) { buzz = lerp(.24, .06, T.lock); GH.pulse(.08 + (1 - min(1, abs(T.off))) * .3 + T.lock * .3, 12); } if (ok && first && !told && hold > .3 && !SAY.now) { told = true; GH.say('b5'); } if (t > 12 && first && !told && !SAY.now) { told = true; GH.say('b4'); } } T.on = 0; T.lock = 1; GH.play('lock', { at: TOOL.glass, k: .9 }); GH.pulse(1, 140); TOOL.shake = .6; if (first) { GH.hold_(); yield* say('b6'); } T.lock = 0;
}
/* out of mist into a figure that the naked eye can see */
function* reveal(s, secs = 1.7) { GH.play('bloom', { at: _c.copy(s.p).setY(s.p.y + s.H * .6).clone(), k: .9, near: 1.6 }); const c = s.un.uC2.value; GH.burst(_c.copy(s.p).setY(s.p.y + s.H * .5).clone(), 46, { speed: .5, r: s.H * .28, tall: 1.6, c: [c.x, c.y, c.z], life: 1.6, size: .016, lift: .12 }); s.form = .02; s.gone = 0; const a = s.seen; yield* over(secs, u => { s.form = max(.02, u); s.seen = max(a, min(1, u * 1.6)); }); }
/* a friend becomes light and goes into his lamp on the rim */
function* home(s, i, o = {}) {
  const c = s ? s.un.uC2.value : o.c, C = c.x === undefined ? c : [c.x, c.y, c.z], n = o.n || 120, from = o.from || ((q, j) => { const h = s.H * s.k; q.set(s.p.x + rand(-.18, .18) * h * .6, s.p.y + rand(.05, 1) * h, s.p.z + rand(-.18, .18) * h * .6); }); GH.stream(from, lampP[i], n, C, 1.7); GH.play('whirl', { at: s ? s.p.clone().setY(1) : TOOL.glass, k: .5, r: .7 }); if (s && !o.stay) yield* over(1.3, u => { s.form = 1 - u * .96; s.gone = u * u; }); else yield 1.3; if (s && !o.stay) { s.seen = 0; s.gone = 0; s.form = 1; } yield* light(i);
}
function* light(i) { GH.play('lamp', { at: TOOL.glass, k: 1 }); GH.pulse(1, 200); TALE.found = i + 1; GH.found && GH.found(i); GH.burst(lampP[i], 26, { speed: .5, c: HUES[i], life: .9, size: .012 }); const L = TOOL.lamps; yield* over(.9, u => { L[i] = u * (1 + 1.6 * sin(u * PI)); }); L[i] = 1; TOOL.happy = true; yield 1.2; TOOL.happy = false; }
/* a way from here to there, over ground that has been walked: a list of places a step apart */
const route = (a, b, step = .3) => { const P = ROOM.path; let pts = [a]; if (!ROOM.sees(_a.copy(a).setY(.6).clone(), _b.copy(b).setY(.6).clone()) && P.length > 3) { let i = 0, j = 0, d1 = 1e9, d2 = 1e9; P.forEach((q, k) => { const x = flat2(q, a), y = flat2(q, b); if (x < d1) { d1 = x; i = k; } if (y < d2) { d2 = y; j = k; } }); for (let k = i; k !== j; k += sign(j - i)) pts.push(P[k]); } pts.push(b); const out = []; let rest = 0; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], l = hypot(q.x - p.x, q.z - p.z); if (l < .01) continue; let t = rest; for (; t < l; t += step) out.push(new V3(lerp(p.x, q.x, t / l), ROOM.floor, lerp(p.z, q.z, t / l))); rest = t - l; } out.push(new V3(b.x, ROOM.floor, b.z)); return out; };
/* a trail that shows in the glass */
const trail = (a, b, kind, c, size, step, wide) => { const R = route(a, b, step).slice(-34), L = []; R.forEach((p, i) => { const q = R[min(i + 1, R.length - 1)], r = R[max(0, i - 1)], f = new V3(q.x - r.x, 0, q.z - r.z).normalize(), s = i % 2 ? 1 : -1; if (f.lengthSq() < .1) return; L.push(GH.print(kind, new V3(p.x - f.z * wide * s, ROOM.floor, p.z + f.x * wide * s), UP, f, size, c, 1, s > 0)); }); return L; };
/* someone goes there: turns first, then walks. Gives way to nothing, they are ghosts */
function* go(s, to, v = .7, o = {}) { let t = 0; while (flat2(s.p, to) > (o.near || .06) && t < 14) { const dt = (yield) || 0; t += dt; const d = flat2(s.p, to), a = atan2(to.x - s.p.x, to.z - s.p.z), e = abs(turnTo(s.yaw, a)); s.yaw += turnTo(s.yaw, a) * min(1, dt * (o.turn || 5)); const u = min(v * (e > 1.2 ? .15 : 1) * min(1, d * 3 + .15) * min(1, t * 2), d / max(dt, .001)); s.p.x += (to.x - s.p.x) / d * u * dt; s.p.z += (to.z - s.p.z) / d * u * dt; } }
function* turn(s, p, secs = .7) { const a = s.yaw, b = turnTo(a, atan2(p.x - s.p.x, p.z - s.p.z)); yield* over(secs, u => { s.yaw = a + b * u; }); }
const ahead = (d, side = 0) => { const y = atan2(-you.fwd.x, -you.fwd.z); return new V3(you.head.x - sin(y) * d + cos(y) * side, ROOM.floor, you.head.z - cos(y) * d - sin(y) * side); };
/* a place for someone to stand near the player that is not inside a wall */
const beside = (d, side = 0) => { for (const [k, s] of [[1, 1], [1, -1], [.8, 0], [.7, 1.4], [.7, -1.4], [.55, 0]]) { const p = ahead(d * k, side * s); if (ROOM.isFree(p.x, p.z, .15) && ROOM.sees(you.head, _c.copy(p).setY(1))) return p; } return ahead(d * .55); };
