/* ---------- You, the jackalope: the head, the feet, and what the ground allows ---------- */
const M4 = THREE.Matrix4, Q4 = THREE.Quaternion, UPY = new V3(0, 1, 0);
/* eye: how high the eyes are carried. tall: on the hind legs. v: creeping, loping, running, in metres a second */
/* v: creeping, the usual pace and the run, metres a second. The hare's usual pace was 6 until December 30, 2026. At 3.5, just under eight miles an hour, the ground at its feet is always the finest there is (see stride in 30_ground.js) */
const SIZES = { hare: { eye: .30, tall: .62, v: [1.6, 3.5, 12], name: 'A jackalope: eyes a foot above the ground' }, person: { eye: 1.7, tall: 1.7, v: [1.6, 5, 11], name: 'On two legs, as tall as a person' }, giant: { eye: 70, tall: 200, v: [45, 140, 340], name: 'High over the land' } };
const me = BL.me = { x: 0, z: 0, y: 0, yaw: 0, size: 'hare', S: .19, vx: 0, vz: 0, speed: 0, blocked: 0, onTrail: false, steep: 0, place: 0, walked: 0, veil: 0, tunnel: 0, comfort: true, up: 0, white: 0 };
const head = BL.head = { p: new V3(0, 1.6, 0), q: new Q4(), last: new V3(0, 1.6, 0), yaw: 0, H: 1.6, body: 0 };      /* the head in the player's own room, in metres, as the seat sees it */
const seat = { o: new V3(), yaw: 0, ready: false }, xrToRig = new M4(), flat = BL.flat = { yaw: 0, pitch: -.04 };
const rig = BL.rig = new THREE.Group(), cam = BL.cam = new THREE.PerspectiveCamera(72, 1.6, .02, 30000); rig.add(cam); rig.matrixAutoUpdate = false;
const eyeP = BL.eye = new V3();                                                    /* where the eyes are in the world */
const inp = BL.inp = { mx: 0, mz: 0, run: false, slow: false, stand: false, time: 0, hit: {} }, EDGE = 330;
const _a = new V3(), _q = new Q4(), _m = new M4(), _s = new V3(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _o = {}, _g = {};
const yawOf = q => { _a.set(0, 0, -1).applyQuaternion(q); return Math.atan2(-_a.x, -_a.z); };
try { me.comfort = localStorage.getItem('bl:comfort') !== '0'; } catch (e) { }

/* a shell round the head: darkness between two places, a dark halo while the ground rushes by (the menu turns that off). A metre off, as the player's own room has it: at 16 centimetres, until January 1, 2027, the near edge of the picture cut
   it away everywhere more than 51 degrees from the middle, so the halo was a dark ring with light corners round it, and no place ever went quite dark */
const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: { uV: { value: 0 }, uB: { value: 0 }, uW: { value: 0 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'precision highp float; varying vec3 vD; uniform float uV, uB, uW; void main(){ float c = -normalize(vD).z, e = 1. - smoothstep(.50, .80, c); gl_FragColor = vec4(vec3(1., .96, .88) * step(.001, uW), max(uW, max(uV, e * uB))); }' }));
shell.renderOrder = 2000; shell.frustumCulled = false; shell.visible = false; rig.add(shell);

BL.setSize = (id, now) => { if (!SIZES[id]) return; me.size = id; if (now) me.S = SIZES[id].eye / head.H; try { if (!BL.apart) localStorage.setItem('bl:size', id); } catch (e) { } };
/* stand somewhere at once. yaw in degrees, 0 looks north, 90 west */
BL.goTo = (x, z, yawDeg) => { me.x = clamp(x, -W.hx + EDGE, W.hx - EDGE); me.z = clamp(z, -W.hz + EDGE, W.hz - EDGE); me.vx = me.vz = 0; me.y = W.ground(me.x, me.z, 1); if (yawDeg !== undefined) { me.yaw = yawDeg * DEG - head.yaw; } BL.jumped = BL.anew = true; };
BL.goPlace = i => { const P = W.places, n = P.length; me.place = ((i % n) + n) % n; const p = P[me.place]; me.veil = 1; BL.goTo(p.x, p.z, p.yaw); BL.say(p.name, 3.5); };

/* the seat: where the head was, and which way it looked, when the headset was put on */
BL.recentre = (p, q) => { const y = yawOf(q); seat.yaw = y; seat.o.set(p.x, 0, p.z); _q.setFromAxisAngle(UPY, y); _m.compose(seat.o, _q, _s.set(1, 1, 1)); xrToRig.copy(_m).invert(); head.H = clamp(p.y > .5 ? p.y : 1.6, 1.0, 2.0); seat.ready = true; head.last.set(0, p.y, 0); head.body = 0; me.S = SIZES[me.size].eye / head.H; };
BL.unseat = () => { seat.ready = false; }; BL.seated = () => seat.ready;

/* what stands about you: trunks and the larger animals are walked round (hoodoos and pinnacles too, see W.pushed), and a block of stone is hopped onto */
const solid = { t: 0, x: 1e9, z: 0, posts: [], blocks: [] }, BLOCK = [[.50, .34, .42, 3.4], [.56, .20, .46, 4.2], [.42, .44, .38, 2.6], [.64, .15, .50, 4]], BODY = { bison: [.80, .50, 0], calf: [.36, .22, 1], ram: [.40, .24, 0], prong: [.40, .20, 0], buck: [.42, .20, 0], doe: [.42, .20, 0], lion: [.42, .18, 1], coyote: [.26, .13, 1], porcupine: [.12, .14, 1], badger: [.18, .12, 1] }; BL.solid = solid;
const solidStep = dt => { solid.t -= dt; if (me.size === 'giant' || (solid.t > 0 && Math.hypot(me.x - solid.x, me.z - solid.z) < 1.5)) return; solid.t = .6; solid.x = me.x; solid.z = me.z; solid.posts.length = solid.blocks.length = 0; const each = (s, R, f) => { if (s) s.kinds.forEach((k, i) => { const a = k.ac.array, n = (k.live || 0) * 4; for (let o = 0; o < n; o += 4) { const dx = a[o] - me.x, dz = a[o + 1] - me.z; if (dx * dx + dz * dz < R * R) f(a[o], a[o + 1], a[o + 2], a[o + 3], i); } }); };
  each(plants.trunks, 7, (x, z, s) => solid.posts.push([x, z, .034 * s + .05])); each(plants.blocks, 9, (x, z, s, r, i) => { const b = BLOCK[i], a = r * 6.2831853; solid.blocks.push({ x, z, y: W.near(x, z) - .10 * s, c: Math.cos(a), s: Math.sin(a), X: b[0] * s, Y: b[1] * s, Z: b[2] * s, p: b[3] }); }); };
/* how high the stone under a spot stands */
W.over = (x, z) => { let h = finds.bankAt(x, z); for (const b of solid.blocks) { const dx = x - b.x, dz = z - b.z, t = Math.pow(Math.abs(b.c * dx - b.s * dz) / b.X, b.p) + Math.pow(Math.abs(b.s * dx + b.c * dz) / b.Z, b.p); if (t < 1) h = Math.max(h, b.y + b.Y * Math.pow(1 - t, 1 / b.p)); } return h; };
const roundAbout = (o, x0, z0) => { const out = (cx, cz, r) => { const dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz); if (d < r) { const k = Math.min(r - d, .035 + Math.max(0, Math.hypot(x0 - cx, z0 - cz) - d)) / (d + 1e-4); o.x += dx * k; o.z += dz * k; } }; for (const p of solid.posts) out(p[0], p[1], p[2]); const tall = me.size !== 'hare' || inp.stand; for (const a of beasts.all) { const b = BODY[a.kind]; if (!b || a.show < .5 || !(b[2] || tall)) continue; const dx = o.x - a.x, dz = o.z - a.z; if (dx * dx + dz * dz > 5 || Math.abs(a.y - me.y) > 2.5) continue; const s = a.size || 1, ux = -Math.sin(a.yaw), uz = -Math.cos(a.yaw), t = clamp(dx * ux + dz * uz, -b[0] * s, b[0] * s); out(a.x + ux * t, a.z + uz * t, b[1] * s); } };

/* The cliff above Deer Haven. Nothing climbs it, not even you, except where the deer have found a way through. o.low: how far a spot lies below its crest; false where there is no such cliff, 45 m from its line or past its ends */
{ const K = {}; W.cliffAt = (x, z, o) => { const L = W.cliff; if (!L) return false; if (!K.h) { K.h = L.map(q => W.worn(q[0], q[1])); K.b = [1e9, 1e9, -1e9, -1e9]; for (const q of L) { K.b[0] = Math.min(K.b[0], q[0]); K.b[1] = Math.min(K.b[1], q[1]); K.b[2] = Math.max(K.b[2], q[0]); K.b[3] = Math.max(K.b[3], q[1]); } } if (x < K.b[0] - 5 || x > K.b[2] + 5 || z < K.b[1] - 45 || z > K.b[3] + 45) return false;
  let m = 1e9, h = 0, end = false; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], ux = b[0] - a[0], uz = b[1] - a[1], t = ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz), k = clamp(t), d = Math.hypot(x - a[0] - ux * k, z - a[1] - uz * k); if (d < m) { m = d; h = mix(K.h[i], K.h[i + 1], k); end = (i === 0 && t < 0) || (i === L.length - 2 && t > 1); } } if (end || m > 45) return false; o.low = h - W.worn(x, z); o.d = m; return true; }; }
/* one small step. Nothing stops a jackalope but that one cliff, but the steeper the ground, the slower it goes: on a wall it is a scramble, hand over hand. A trail always goes easily */
const _c = {}, _wl = {}; me.wall = 0;
function tryStep(dx, dz) {
  const l = Math.hypot(dx, dz), walks = me.size !== 'giant' && !BL.ghost, wall = walks && W.cliffAt(me.x, me.z, _wl) && _wl.low > 3.2; let k = 1; if (l < 1e-7) return true;
  if (me.size !== 'giant' && !BL.ghost) { const o = W.spot(me.x, me.z, 1, _o); me.onTrail = o.trail < W.trailWide; const g = (W.ground(me.x + dx / l * .8, me.z + dz / l * .8, 1) - o.h) / .8, a = Math.atan(g) / DEG; me.steep = a; if (!me.onTrail) k = a > 15 ? Math.max(.045, Math.exp((15 - a) / 19)) : a < -25 ? Math.max(.22, Math.exp((a + 25) / 34)) : 1; if (a > 42 && !me.onTrail) { me.scramble = (me.scramble || 0) + l * k * g; if ((me.dug = (me.dug || 0) + l * k * g) > .35) { me.dug = 0; BL.buzz && BL.buzz(.22, 26); BL.scuff && BL.scuff(.9); } } else if (a < 20) me.scramble = Math.max(0, (me.scramble || 0) - l * .3); }
  if (wall && _wl.d < 26 && !me.onTrail && me.steep > 36 && W.trailAt(me.x, me.z) > 2.4) { /* along its foot one can go, not up */ W.steep(me.x, me.z, _c, .8); const q = Math.hypot(_c.gx, _c.gz) || 1, ux = _c.gx / q, uz = _c.gz / q, up = dx * ux + dz * uz; if (up > 0) { dx -= up * ux; dz -= up * uz; k = .5; if ((me.wall += up) > 2.2) { me.wall = -40; BL.buzz && BL.buzz(.3, 60); BL.scuff && BL.scuff(.9); BL.say('Too steep, even for you. The deer have a way up: look for their trail', 6); } } }
  let nx = clamp(me.x + dx * k, -W.hx + EDGE, W.hx - EDGE), nz = clamp(me.z + dz * k, -W.hz + EDGE, W.hz - EDGE); if (W.pushed && me.size !== 'giant' && !BL.ghost) { const o = W.pushed(nx, nz, _g); roundAbout(o, me.x, me.z); nx = o.x; nz = o.z; } if (wall && W.cliffAt(nx, nz, _wl) && _wl.low <= 3.2) { /* the last of it: only by the trail */ if (W.trailAt(nx, nz) > 2.4) { nx = me.x; nz = me.z; } else BL.find && BL.find('haven'); } me.slow = k; me.walked += Math.hypot(nx - me.x, nz - me.z); me.x = nx; me.z = nz; return true;
}

BL.tryStep = tryStep;
/* the middle the near things are reckoned from: a round number, moved along when you have left it behind */
BL.org = { x: 0, z: 0, n: 0 };
BL.orgStep = () => { const o = BL.org, k = me.S > 3 ? 1024 : 64; if (o.n > 0 && Math.max(Math.abs(me.x - o.x), Math.abs(me.z - o.z)) < k * .8) return; o.x = Math.round(me.x / k) * k; o.z = Math.round(me.z / k) * k; o.n = Math.abs(o.n) + 1; U.uOrg.value.set(o.x, 0, o.z); if (U.uTile) U.uWide.value.forEach((w, i) => U.uTile.value[i].set(fract(o.x / w), fract(o.z / w))); };
BL.playerStep = (dt, xrHead) => {
  const sz = SIZES[me.size];
  /* the head */
  if (xrHead) { head.p.copy(xrHead.p).applyMatrix4(xrToRig); head.q.copy(_q.setFromAxisAngle(UPY, -seat.yaw)).multiply(xrHead.q); }
  else if (!BL.xr) { head.H = 1.6; head.p.set(0, 1.6, 0); head.q.setFromEuler(_e.set(flat.pitch, flat.yaw, 0)); }
  head.yaw = yawOf(head.q);
  const want = (inp.stand ? sz.tall : sz.eye) / head.H; me.S = dt > 0 ? me.S + (want - me.S) * (1 - Math.exp(-dt * (me.size === 'giant' || me.S > 3 ? 2.2 : 7))) : want; const S = me.S;
  /* a step taken in the room is a step in the world */
  { const c = Math.cos(me.yaw), s = Math.sin(me.yaw), ax = (head.p.x - head.last.x) * S, az = (head.p.z - head.last.z) * S; if (Math.abs(ax) + Math.abs(az) < 2) { me.x += ax * c + az * s; me.z += -ax * s + az * c; } head.last.copy(head.p); }
  /* turning, in sixths of a half turn, about the place where the head is */
  if (inp.hit.turnL) me.yaw += Math.PI / 6; if (inp.hit.turnR) me.yaw -= Math.PI / 6;
  /* walking goes where the head looks */
  const yt = me.yaw + head.yaw, fx = -Math.sin(yt), fz = -Math.cos(yt), rx = Math.cos(yt), rz = -Math.sin(yt), mag = Math.min(1, Math.hypot(inp.mx, inp.mz));
  const v = mag < .01 ? 0 : inp.run ? sz.v[2] : inp.slow || mag < .6 ? mix(0, sz.v[0], Math.min(1, mag / .6)) : mix(sz.v[0], sz.v[1], (mag - .6) / .4);
  const k = dt > 0 ? 1 - Math.exp(-dt * 9) : 1, led = mag < .01 && tour.lead, tx = led ? led.x : mag < .01 ? 0 : (rx * inp.mx + fx * -inp.mz) / mag * v, tz = led ? led.z : mag < .01 ? 0 : (rz * inp.mx + fz * -inp.mz) / mag * v; me.vx += (tx - me.vx) * k; me.vz += (tz - me.vz) * k;
  solidStep(dt); const dx = me.vx * dt, dz = me.vz * dt, dist = Math.hypot(dx, dz); me.blocked -= dt;
  if (dist > 1e-5) { const n = me.size === 'giant' ? 1 : Math.max(1, Math.ceil(dist / .25)); for (let i = 0; i < n; i++) if (!tryStep(dx / n, dz / n)) { me.vx *= .2; me.vz *= .2; break; } }
  me.speed = Math.hypot(me.vx, me.vz);
  /* the feet follow the ground, a little ahead of it so a bank is met rising, and never let the eyes under it */
  const eyeH = head.p.y * S; let g;
  if (me.size === 'giant' || S > 6) { g = W.ground(me.x, me.z, 0); for (let i = 0; i < 8; i++) g = Math.max(g, W.ground(me.x + Math.cos(i * .785) * eyeH * 1.5, me.z + Math.sin(i * .785) * eyeH * 1.5, 0) - eyeH * .5); }
  else g = Math.max(W.ground(me.x, me.z, 1), W.ground(me.x + me.vx * .05, me.z + me.vz * .05, 1), W.ground(me.x + me.vx * .1, me.z + me.vz * .1, 1), W.over(me.x, me.z), W.over(me.x + me.vx * .08, me.z + me.vz * .08), W.over(me.x + me.vx * .17, me.z + me.vz * .17), W.flood(me.x, me.z) - Math.min(.55, .30 * eyeH));     /* a running creek one wades through, and a hare swims */
  if (BL.jumped || dt <= 0) { me.y = g; BL.jumped = false; } else me.y += (g - me.y) * (1 - Math.exp(-dt * (g > me.y ? 14 : 8) * (S > 6 ? .25 : 1)));
  me.y = Math.max(me.y, Math.max(W.ground(me.x, me.z, 2), me.size === 'giant' ? -1e9 : W.over(me.x, me.z)) + Math.min(.11, .4 * sz.eye) - eyeH);
  /* the room is set into the world so that the head stands over that spot */
  { const c = Math.cos(me.yaw), s = Math.sin(me.yaw), hx = head.p.x * S, hz = head.p.z * S; BL.orgStep(); rig.position.set(me.x - (hx * c + hz * s) - BL.org.x, me.y + me.up, me.z - (-hx * s + hz * c) - BL.org.z); rig.quaternion.setFromAxisAngle(UPY, me.yaw); rig.updateMatrix(); rig.matrixWorld.copy(rig.matrix); rig.matrixWorldNeedsUpdate = true; }
  eyeP.set(me.x, me.y + me.up + eyeH, me.z);
  /* the shell: dark between two places, a halo while the ground rushes by */
  me.veil = Math.max(0, me.veil - dt * 1.6); const fast = me.comfort && BL.xr && me.size !== 'giant' ? clamp((me.speed / S - 9) / 40) * .85 : 0; me.tunnel += (fast - me.tunnel) * (dt > 0 ? 1 - Math.exp(-dt * 5) : 1);
  const u = shell.material.uniforms; u.uV.value = Math.min(1, me.veil * 1.4); u.uB.value = me.tunnel; u.uW.value = me.white; shell.visible = u.uV.value > .004 || me.tunnel > .02 || me.white > .001; shell.position.copy(head.p).multiplyScalar(S); shell.quaternion.copy(head.q); shell.scale.setScalar(S);
  { let d = head.yaw - head.body; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > .6) head.body += (d - Math.sign(d) * .6) * (dt > 0 ? 1 - Math.exp(-dt * 6) : 1); }
  { const n = clamp(.1 * S, .012, 2); if (Math.abs(cam.near - n) > n * .12) { cam.near = n; cam.updateProjectionMatrix(); } }
};
/* the eyes: in a headset each eye's own place is moved from the room into the world; on a screen there is one eye */
BL.eyes = () => { const S = me.S, r = BL.renderer;
  if (r.xr.isPresenting) { for (const c of r.xr.getCamera().cameras) { c.matrix.premultiply(xrToRig); const e = c.matrix.elements; e[12] *= S; e[13] *= S; e[14] *= S; } }
  else { cam.position.copy(head.p).multiplyScalar(S); cam.quaternion.copy(head.q); cam.updateMatrix(); } };

/* ---------- keys, mouse, fingers, and the two controllers ---------- */
const keys = {}, was = [{}, {}]; let dragging = false, touchN = 0, tLast = null;
const KEYHIT = { KeyQ: 'turnL', KeyE: 'turnR', KeyP: 'pause', KeyG: 'size', KeyN: 'nums', KeyR: 'rec', KeyM: 'music', KeyB: 'next', KeyV: 'comfort', KeyH: 'help', KeyL: 'book', KeyT: 'storm', KeyK: 'season', KeyO: 'menu', KeyX: 'mark', Enter: 'press' };
addEventListener('keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return; keys[e.code] = true; if (KEYHIT[e.code]) inp.hit[KEYHIT[e.code]] = true; if (BL.book && BL.book.open && (e.code === 'ArrowRight' || e.code === 'ArrowLeft')) { inp.hit[e.code === 'ArrowRight' ? 'pageR' : 'pageL'] = true; keys[e.code] = false; } if (/^Digit\d$/.test(e.code)) inp.hit.place = +e.code.slice(5) || 10; if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
BL.bindLook = cv => {
  cv.addEventListener('mousedown', () => { dragging = true; }); addEventListener('mouseup', () => { dragging = false; });
  addEventListener('mousemove', e => { if (BL.xr || !(document.pointerLockElement === cv || dragging)) return; flat.yaw -= e.movementX * .0023; flat.pitch = clamp(flat.pitch - e.movementY * .0023, -1.45, 1.45); });
  cv.addEventListener('touchstart', e => { touchN = e.touches.length; tLast = e.touches[0]; e.preventDefault(); }, { passive: false });
  cv.addEventListener('touchmove', e => { const t = e.touches[0]; if (tLast && e.touches.length === 1) { flat.yaw -= (t.clientX - tLast.clientX) * .005; flat.pitch = clamp(flat.pitch - (t.clientY - tLast.clientY) * .005, -1.45, 1.45); } tLast = t; touchN = e.touches.length; e.preventDefault(); }, { passive: false });
  const end = e => { touchN = e.touches.length; tLast = e.touches[0] || null; }; cv.addEventListener('touchend', end); cv.addEventListener('touchcancel', end);
};
BL.buzz = (a, ms) => { const s = BL.xr; if (!s) return; for (const src of s.inputSources) { const h = src.gamepad && src.gamepad.hapticActuators && src.gamepad.hapticActuators[0]; if (h && h.pulse) h.pulse(a, ms).catch(() => { }); } };
let bare = 0, bareAt = 0; const dead = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84;
BL.input = () => {
  const k = keys; inp.mx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0); inp.mz = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0); if (touchN >= 2) inp.mz = -1;
  inp.run = !!(k.ShiftLeft || k.ShiftRight); inp.slow = !!k.KeyC; inp.stand = !!k.Space; inp.time = (k.BracketRight ? 1 : 0) - (k.BracketLeft ? 1 : 0); inp.days = !!(k.ShiftLeft || k.ShiftRight) && inp.time !== 0;
  const s = BL.xr; if (!s) return; let held = 0;
  for (const src of s.inputSources) { const gp = src.gamepad; if (!gp || src.hand || gp.axes.length < 2 || src.targetRayMode !== 'tracked-pointer') continue; held++; const right = src.handedness !== 'left', w = was[right ? 1 : 0];
    const ax = gp.axes.length > 3 ? [gp.axes[2], gp.axes[3]] : [gp.axes[0] || 0, gp.axes[1] || 0], b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), hit = i => { const d = b(i), h = d && !w[i]; w[i] = d; return h; };
    if (!right) { inp.mx = dead(ax[0]); inp.mz = dead(ax[1]); if (BL.book && BL.book.open) { if (Math.abs(ax[0]) > .6) { const t = performance.now(); if (!w.leaf || t > w.leafAt) { inp.hit[ax[0] > 0 ? 'pageR' : 'pageL'] = true; w.leafAt = t + (w.leaf ? 260 : 550); w.leaf = true; } } else if (Math.abs(ax[0]) < .3) w.leaf = false;     /* held, it goes on turning: the book has up to twenty pages */ inp.mx = inp.mz = 0; } if (hit(3)) inp.hit.nums = true; if (hit(4)) inp.hit.pause = true; if (hit(5)) inp.hit[b(1) ? 'storm' : 'size'] = true; if (hit(0)) inp.hit.menu = true; if (b(1)) inp.slow = true; }
    else { const x = ax[0], y = ax[1]; if (Math.abs(x) > .65 && Math.abs(x) > Math.abs(y)) { if (!w.turned) { inp.hit[x < 0 ? 'turnL' : 'turnR'] = true; w.turned = true; BL.buzz(.2, 14); } } else if (Math.abs(x) < .3) w.turned = false;
      inp.time = Math.abs(y) > .35 && Math.abs(y) > Math.abs(x) ? -dead(y) : 0; if (b(1)) inp.days = true; if (hit(0)) inp.hit.press = inp.hit.mark = true; if (hit(4)) inp.hit.press = true; if (b(0)) inp.run = true; if (b(4)) inp.stand = true; if (hit(5)) inp.hit.next = true; if (hit(3)) inp.hit.music = true; }
  }
  /* bare hands, or the controllers lie on the table: it is said, now and then */
  const now = performance.now(); if (held || now - bareAt > 1000) bare = now; else if (now - bare > 4000) { bare = now + 9000; BL.say('Pick up the controllers: this walk goes by their sticks', 5); } bareAt = now;
};
