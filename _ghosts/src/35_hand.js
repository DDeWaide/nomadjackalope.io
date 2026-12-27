/* ---------- The player: head, hands, keys ----------
   In the headset the player walks on his own feet and the controller is the handle of the detector. Whichever hand squeezes the trigger holds it. On a screen: W A S D and the
   mouse, the left button for the trigger, C to crouch. */
const cam = GH.cam = new THREE.PerspectiveCamera(66, 1, .03, 60), rigG = GH.rig = new THREE.Group(); rigG.add(cam);
const you = GH.you = { head: new V3(0, 1.5, 0), q: new Q4(), q0: new Q4(), spin: 0, fwd: new V3(0, 0, -1), right: new V3(1, 0, 0), x: 0, y: 0, z: 0, yaw: 0, tall: 1.5, vel: 0, low: 0 };
const flat = GH.flat = { yaw: 0, pitch: -.04, crouch: 0, keys: {}, click: 0, sway: new V2(), drag: null, go: 0 };
const hand = i => ({ i, ok: false, src: null, bare: false, p: new V3(0, -9, 0), q: new Q4(), g: new V3(0, -9, 0), gq: new Q4(), v: new V3(), last: new V3(), acc: 0, trig: 0, was: 0, grip: 0, sx: 0, sy: 0, knockAt: 0, tip: new V3() });
const hands = GH.hands = [hand(0), hand(1)];
const inp = GH.inp = { pull: false, held: 0, knock: 0, turn: 0, any: false, t: 0 };
GH.pulse = (k, ms = 30, i = TOOL.hand) => { const s = hands[i] && hands[i].src, a = s && s.gamepad && (s.gamepad.hapticActuators && s.gamepad.hapticActuators[0] || s.gamepad.vibrationActuator); if (!a) return; try { a.pulse ? a.pulse(clamp(k), ms) : a.playEffect && a.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(k), weakMagnitude: clamp(k) }); } catch (e) { } };
TOOL.hand = SET.hand === 'left' ? 0 : 1; const rest = new V3(.150, -.300, -.56);
const place = new M4(), rigQ = new Q4(), one = new V3(1, 1, 1);
const readHands = (dt, xf, space) => {
  for (const h of hands) h.ok = false; const S = GH.xr.inputSources; for (const s of S) {
    if (s.targetRayMode !== 'tracked-pointer') continue; const h = hands[s.handedness === 'left' ? 0 : 1], r = xf.getPose(s.targetRaySpace, space), g = s.gripSpace && xf.getPose(s.gripSpace, space); if (!r || (h.ok && s.hand)) continue; /* a controller goes before the bare hand that holds it */ h.src = s; h.bare = !!s.hand; h.ok = true;
    h.p.copy(r.transform.position).applyMatrix4(rigG.matrixWorld); h.q.copy(r.transform.orientation).premultiply(rigQ); if (g) { h.g.copy(g.transform.position).applyMatrix4(rigG.matrixWorld); h.gq.copy(g.transform.orientation).premultiply(rigQ); } else { h.g.copy(h.p); h.gq.copy(h.q); }
    /* the tip of a bare hand's first finger, for stroking a cat */ h.tip.copy(h.g); if (h.bare && xf.getJointPose) try { const j = xf.getJointPose(s.hand.get('middle-finger-phalanx-proximal'), space); if (j) h.tip.copy(j.transform.position).applyMatrix4(rigG.matrixWorld); } catch (e) { }
    if (dt > 0) { _a.copy(h.g).sub(h.last).multiplyScalar(1 / dt); if (_a.lengthSq() > 100) _a.set(0, 0, 0); h.acc = _b.copy(_a).sub(h.v).length() / dt; h.v.copy(_a); h.last.copy(h.g); }
    const gp = s.gamepad; h.was = h.trig; h.trig = gp && gp.buttons[0] ? gp.buttons[0].value || (gp.buttons[0].pressed ? 1 : 0) : 0; h.grip = gp && gp.buttons[1] ? gp.buttons[1].value : 0; const ax = gp ? gp.axes : []; h.sx = ax.length > 2 ? ax[2] : ax[0] || 0; h.sy = ax.length > 2 ? ax[3] : ax[1] || 0; h.menu = !!(gp && ((gp.buttons[4] && gp.buttons[4].pressed) || (gp.buttons[5] && gp.buttons[5].pressed)));
    /* a rap with the knuckles or the controller: something that moved is stopped short */ if (h.acc > 24 && h.speed > .28 && GH.now - h.knockAt > .19 && !h.bare) { h.knockAt = GH.now; inp.knock++; inp.how = 'hand'; } h.speed = h.v.length();
  }
};
/* The lantern stands upright over the fist and turns its face to the player, so nobody has to bend a wrist to read it. Only its light goes where the controller points.
   Its place follows the hand at once; its turn follows a little later, which takes the tremble out */
const HELD = { size: .72, q: new Q4(), sway: 0, e: new E3() };
const carry = (h, dt) => {
  const g = TOOL.g, f = TOOL.fwd.set(0, 0, -1).applyQuaternion(h.q), s = TOOL.size = HELD.size, x = h.g.x, y = h.g.y + .046, z = h.g.z, vx = you.head.x - x, vy = you.head.y - y - .15 * s, vz = you.head.z - z, me = atan2(vx, vz), lies = clamp((hypot(f.x, f.z) - .25) / .4), yaw = me + clamp(turnTo(me, atan2(-f.x, -f.z)) * .5, -.55, .55) * lies, lean = clamp(atan2(vy, hypot(vx, vz)) * .78, -.25, .95);
  /* it hangs a little: a quick move to the side lets it swing */ HELD.sway = damp(HELD.sway, clamp((h.v.x * cos(yaw) - h.v.z * sin(yaw)) * .07, -.16, .16), 6, dt); _q.setFromEuler(HELD.e.set(-lean, yaw, HELD.sway, 'YXZ')); if (GH.now - (TOOL.seen || -9) > .3) HELD.q.copy(_q); else HELD.q.slerp(_q, 1 - exp(-15 * dt)); g.position.set(x, y, z); g.quaternion.copy(HELD.q); g.scale.setScalar(s);
};
let snap = 0;
GH.input = (dt, xf, space) => {
  inp.pull = false; inp.knock = 0; inp.t += dt; rigQ.setFromAxisAngle(UP, you.yaw);
  if (GH.xr && xf) {
    readHands(dt, xf, space); for (const h of hands) if (h.ok && h.trig > .55 && h.was <= .55) { if (h.i !== TOOL.hand && !GH.busyHand) { TOOL.hand = h.i; SET.hand = h.i ? 'right' : 'left'; GH.keepSet(); } if (h.i === TOOL.hand) inp.pull = true; inp.any = true; }
    let h = hands[TOOL.hand]; if (!h.ok && hands[1 - TOOL.hand].ok && !GH.busyHand && GH.now > 3 && (you.lost = (you.lost || 0) + dt) > 1.5) { TOOL.hand = 1 - TOOL.hand; h = hands[TOOL.hand]; } else if (h.ok) you.lost = 0;
    inp.held = h.ok ? h.trig : 0; TOOL.held = h.ok || GH.now - (TOOL.seen || 0) < .6; if (h.ok) { carry(h, dt); TOOL.seen = GH.now; }
    /* in the practice house one walks with the stick and turns in steps */
    if (!GH.live) { const L = hands[0], R = hands[1], mv = abs(L.sx) + abs(L.sy) > .15 ? L : null; if (mv) { const f = atan2(-you.fwd.x, -you.fwd.z), s = 1.5 * dt; walk((cos(f) * mv.sx + sin(f) * mv.sy) * s, (-sin(f) * mv.sx + cos(f) * mv.sy) * s); } if (abs(R.sx) > .6 && !snap) { snap = 1; const a = -sign(R.sx) * 30 * DEG, dx = you.head.x - you.x, dz = you.head.z - you.z, c = cos(a), s = sin(a); you.x = you.head.x - (dx * c + dz * s); you.z = you.head.z - (-dx * s + dz * c); you.yaw += a; } else if (abs(R.sx) < .3) snap = 0; }
  } else {
    const k = flat.keys, r = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), f = max((k.KeyW || k.ArrowUp ? 1 : 0), flat.go) - (k.KeyS || k.ArrowDown ? 1 : 0), run = k.ShiftLeft ? 2.3 : 1.35, y = flat.yaw + you.yaw, l = hypot(r, f) || 1; if (r || f) walk((cos(y) * r - sin(y) * f) / l * run * dt, (-sin(y) * r - cos(y) * f) / l * run * dt);
    flat.crouch = damp(flat.crouch, k.KeyC ? 1 : 0, 7, dt); if (flat.click) { inp.pull = true; inp.any = true; flat.click = 0; } inp.held = flat.down || k.Space ? 1 : 0; if (k.KeyK && !flat.kWas) { inp.knock = 1; inp.how = 'key'; } flat.kWas = k.KeyK;
    flat.sway.x = damp(flat.sway.x, 0, 5, dt); flat.sway.y = damp(flat.sway.y, 0, 5, dt);
  }
};
/* walls stop one, and one slides along them */
const inside = (b, x, z) => min(x - b.lo[0] + .2, b.hi[0] + .2 - x, z - b.lo[2] + .2, b.hi[2] + .2 - z);
const walk = (dx, dz) => { const h = you.head, inHouse = (x, z) => !ROOM.rooms.length || ROOM.rooms.some(q => x > q[0] && x < q[1] && z > q[2] && z < q[3]) || abs(z) < .32, ok = (x, z) => { for (const b of ROOM.boxes) if (b.lo[1] < 1.4 && b.hi[1] > .35) { const d = inside(b, x, z); if (d > 0 && d > inside(b, h.x, h.z)) return false; } return inHouse(x, z) || !inHouse(h.x, h.z); }; const fx = ok(h.x + dx, h.z) ? dx : 0; you.x += fx; h.x += fx; const fz = ok(h.x, h.z + dz) ? dz : 0; you.z += fz; h.z += fz; };
GH.seat = () => { rigG.position.set(you.x, you.y, you.z); rigG.rotation.y = you.yaw; rigG.updateMatrix(); rigG.updateMatrixWorld(true); };
GH.youStep = (dt, pose) => {
  GH.seat(); const h = you.head, ox = h.x, oz = h.z;
  if (pose) { _m.fromArray(pose.transform.matrix).premultiply(rigG.matrixWorld); _m.decompose(h, you.q, _a); }
  else { const y = 1.52 - .78 * flat.crouch; cam.position.set(0, y + (hypot(flat.vx || 0, 0) > .1 ? sin(GH.now * 8) * .008 : 0), 0); cam.rotation.set(flat.pitch, flat.yaw, 0, 'YXZ'); cam.updateMatrix(); cam.updateMatrixWorld(true); h.setFromMatrixPosition(cam.matrixWorld); you.q.setFromRotationMatrix(cam.matrixWorld); }
  /* how fast the head turns */ if (dt > 0) { const w = 2 * Math.acos(min(1, abs(you.q.dot(you.q0)))) / dt; you.spin = w > you.spin ? w : damp(you.spin, w, 12, dt); you.q0.copy(you.q); } you.fwd.set(0, 0, -1).applyQuaternion(you.q); you.right.set(1, 0, 0).applyQuaternion(you.q); if (dt > 0) you.vel = damp(you.vel, hypot(h.x - ox, h.z - oz) / dt, 6, dt); flat.vx = you.vel; U.uHead.value.copy(h);
  /* how tall the player stands: the height the head comes back to, and where it is while somebody walks about on this floor. Crouching is measured from there. Much higher than that is on a chair or on the stairs */
  const e = h.y - ROOM.floor, up = e - you.tall; if (GH.live && !ROOM.floorKnown) you.tall = clamp(e, .85, 2); else if (up > 0 && up < .3) you.tall = damp(you.tall, e, GH.now - FEET.ok < .7 ? 1 : .15, dt); else if (up < 0 && e > you.tall * .86) you.tall = damp(you.tall, e, .15, dt); else if (GH.now - FEET.ok < .7 && you.vel > .35 && e > .75 && e < 2.1) you.tall = damp(you.tall, e, .25, dt); you.low = clamp((you.tall - e) / (you.tall * .42));
  if (!GH.xr) { TOOL.held = true; TOOL.size = 1; const g = TOOL.g; g.scale.setScalar(1); _a.copy(rest); if (!GH.playing && !GH.hold) { /* on the page it is shown, not held */ const w = GH.frontX, d = w === null ? .95 : clamp(.30 / max(.05, (1 - w) * .5 * cam.aspect), .56, .8); _a.set(w === null ? 0 : w * .649 * cam.aspect * d, -.170 * d / .56 + .01, -d); } const narrow = clamp((1.15 - cam.aspect) / .7); _a.x *= 1 - narrow; _a.y += narrow * .02; _a.x += flat.sway.x * .3; _a.y += flat.sway.y * .3 + sin(GH.now * 1.1) * .003; g.position.copy(_a).applyQuaternion(you.q).add(h); g.quaternion.copy(you.q).multiply(_q.setFromEuler(new E3(.10 - .02 * wob(GH.now * .8) - flat.sway.y * .6, .16 + flat.sway.x * .8 + (GH.playing || GH.hold ? 0 : .26 * sin(GH.now * .35) - .30), 0))); }
};
GH.lookKeys = cv => {
  addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName)) return; flat.keys[e.code] = true; if (/^(Space|Arrow)/.test(e.code)) e.preventDefault(); }); addEventListener('keyup', e => { flat.keys[e.code] = false; }); addEventListener('blur', () => { flat.keys = {}; flat.down = 0; });
  const turn = (dx, dy, k) => { flat.yaw -= dx * k; flat.pitch = clamp(flat.pitch - dy * k, -1.35, 1.2); flat.sway.x = clamp(flat.sway.x - dx * k * .35, -.12, .12); flat.sway.y = clamp(flat.sway.y + dy * k * .35, -.12, .12); };
  cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { if (document.pointerLockElement !== cv && GH.playing) { try { const p = cv.requestPointerLock(); p && p.catch && p.catch(() => { }); } catch (x) { } } if (e.button === 0) { flat.click = 1; flat.down = 1; } } else { cv.setPointerCapture(e.pointerId); flat.drag = { x: e.clientX, y: e.clientY, d: 0 }; flat.down = 1; } });
  addEventListener('pointerup', e => { flat.down = 0; if (flat.drag) { if (flat.drag.d < 8) flat.click = 1; flat.drag = null; } });
  addEventListener('pointermove', e => { if (document.pointerLockElement === cv) turn(e.movementX, e.movementY, .0022); else if (flat.drag && e.pointerType !== 'mouse') { const dx = e.clientX - flat.drag.x, dy = e.clientY - flat.drag.y; flat.drag.x = e.clientX; flat.drag.y = e.clientY; flat.drag.d += abs(dx) + abs(dy); turn(dx, dy, .005); } });
};
