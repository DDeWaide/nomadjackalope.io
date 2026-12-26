/* ---------- Hands, stick and pointer. Without a headset: keys and mouse ---------- */
const inp = { mx: 0, mz: 0, act: 0, act2: 0, actHeld: 0, act2Held: 0, pick: 0, ray: null, spot: null, on: false, pause: 0, hit: null };
/* the pointer meets the miniature's ground, or, on its way over things that stand at the side, one of the chest's inner walls. Then the ground
   at the foot of that wall is the place he means, unless something stands in between */
const spotV = new V3(), beadOn = { v: false };
const boxHit = (o, d) => {
  if (VR.im) { inp.spot = null; if (d.y > -.05) return 0; const t = (h0.y - VR.godEye - o.y) / d.y; return t > 0 && t < 9 ? t : 0; }
  if (d.y < -.02) { const t = (.01 - o.y) / d.y; if (t > 0 && Math.abs(o.x + d.x * t) < WIN.x && Math.abs(o.z + d.z * t) < WIN.z) { inp.spot = null; return t; } }
  let t = Infinity; if (Math.abs(d.x) > 1e-4) { const a = (Math.sign(d.x) * WIN.x - o.x) / d.x; if (a > 0) t = a; } if (d.z < -1e-4) t = Math.min(t, (-WIN.z - o.z) / d.z); if (!(t > 0 && t < 3)) return 0;
  const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y < -.03 || y > .36 || Math.abs(x) > WIN.x + .01 || z > WIN.z || z < -WIN.z - .01) return 0; inp.spot = spotV.set(x * .92, 0, z * .92).applyMatrix4(VR.toWorld); return t;
};
const hands = [0, 1].map(() => ({ src: null, on: false, m: new M4(), p: new V3(), d: new V3(0, 0, -1), was: {}, g: new THREE.Group(), side: '' }));
const flatIn = { keys: {}, x: .5, y: .5, down: 0, click: 0, alt: 0, drag: null };
let aimHand = 1, aimWant = 1; const ray0 = { o: new V3(), d: new V3() }, rayW = { o: new V3(), d: new V3() };

/* the pointer: a birch wand with a brass tip, and a thread of light to what it touches */
const wandMat = new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color() } }, vertexShader: 'attribute vec3 color; varying vec3 vC, vN, vV; void main(){ vC = color; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'varying vec3 vC, vN, vV; void main(){ vec3 n = normalize(vN); float d = .34 + .5 * max(dot(n, normalize(vec3(.4, .8, .5))), 0.) + .25 * max(n.x, 0.); float s = pow(max(dot(reflect(-normalize(vV), n), normalize(vec3(.3, .75, .55))), 0.), 24.); gl_FragColor = vec4(vC * d + vec3(1., .82, .5) * s * step(.5, vC.r) * .6, 1.); }' });
wandMat.userData.vr = false;
const beadMat = new THREE.MeshBasicMaterial({ color: 0xffdc96, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .9 }); beadMat.userData.vr = false;
function makeWand() {
  const parts = [[new THREE.CylinderGeometry(.0042, .0072, .20, 9), 0xd9cdb8, -.03], [new THREE.CylinderGeometry(.0085, .0095, .055, 12), 0x5a2f17, .098], [new THREE.CylinderGeometry(.0101, .0101, .006, 12), 0xc9973f, .068], [new THREE.CylinderGeometry(.0101, .0101, .006, 12), 0xc9973f, .126], [new THREE.SphereGeometry(.0066, 12, 9), 0xe0ae52, -.133]], P = [], N = [], C = [], I = []; const c = new THREE.Color();
  for (const [g, col, z] of parts) { g.rotateX(-Math.PI / 2); g.translate(0, 0, z); const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal; c.set(col).convertLinearToSRGB(); for (let i = 0; i < p.count; i++) { const k = col === 0xd9cdb8 && Math.sin(p.getZ(i) * 420 + p.getX(i) * 900) > .72 ? .35 : 1; P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.r * k, c.g * k, c.b * k); } for (const i of g.index.array) I.push(b + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const m = new THREE.Mesh(g, wandMat); m.position.z = .03; return m;
}
const beam = new THREE.Mesh(new THREE.CylinderGeometry(.0009, .0004, 1, 5, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -.5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: .5 } }, vertexShader: 'varying float vZ; void main(){ vZ = -position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float vZ; uniform float uA; void main(){ gl_FragColor = vec4(vec3(1., .82, .5) * uA * mix(.9, .25, vZ), 1.); }' }));
beam.material.userData.vr = false; beam.frustumCulled = false; const bead = new THREE.Mesh(new THREE.SphereGeometry(.0045, 12, 8), beadMat);
hands.forEach(h => { h.g.add(makeWand()); h.g.visible = false; h.g.matrixAutoUpdate = false; rigS.add(h.g); }); beam.visible = bead.visible = false; rigS.add(beam, bead);

VR.buzz = (k = .5, ms = 40, all = false) => { for (const h of hands) { if (!h.src || !h.src.gamepad || (!all && h !== hands[aimHand])) continue; const a = h.src.gamepad.hapticActuators; if (a && a[0] && a[0].pulse) try { a[0].pulse(Math.min(1, k), ms); } catch (e) { } } };

VR.buzzHand = (i, k = .5, ms = 40) => { const h = hands[i], a = h && h.on && h.src && h.src.gamepad && h.src.gamepad.hapticActuators; if (a && a[0] && a[0].pulse) try { a[0].pulse(Math.min(1, k), ms); } catch (e) { } };
const edge = (h, k, v) => { const w = h.was[k]; h.was[k] = v; return v && !w; };
VR.input = (dt, xf) => {
  inp.mx = inp.mz = 0; inp.act = inp.act2 = inp.pick = inp.pause = 0; inp.actHeld = inp.act2Held = 0; inp.ray = null; let trig = 0, ray = null, grips = 0, rs = [0, 0], ls = [0, 0];
  if (xf) {
    /* while the headset's own menu lies over the game it shows its own hands, and a press is meant for it: ours are gone and do nothing */ const ses = VR.xr, ref = VR.renderer.xr.getReferenceSpace(), list = ses && (!ses.visibilityState || ses.visibilityState === 'visible') ? [...ses.inputSources].filter(s => s.targetRayMode === 'tracked-pointer') : []; hands.forEach(h => { h.on = false; });
    list.forEach((s, i) => {
      const h = hands[s.handedness === 'left' ? 0 : s.handedness === 'right' ? 1 : i % 2], pose = xf.getPose(s.targetRaySpace, ref); h.src = s; h.side = s.handedness; if (!pose) return; h.on = true;
      h.m.fromArray(pose.transform.matrix).premultiply(xrToRig); h.p.setFromMatrixPosition(h.m); h.d.set(0, 0, -1).transformDirection(h.m); h.g.matrix.copy(h.m); h.g.matrixWorldNeedsUpdate = true;
      const h3 = hand3[hands.indexOf(h)], gs = s.gripSpace && xf.getPose(s.gripSpace, ref); if (gs) _m3.fromArray(gs.transform.matrix).premultiply(xrToRig); else _m3.copy(h.m); _m3.decompose(h3.rp, h3.rq, _v1); h3.ro.copy(h.p); h3.rd.copy(h.d); { const G = s.gamepad, b = k => !!(G && G.buttons[k] && (G.buttons[k].value > .55 || G.buttons[k].pressed)); VR.hold3(h3, true, dt, b(0), s.hand ? b(0) : b(1)); h3.seen = VR.frameN; }
      const gp = s.gamepad; if (!gp) return; const b = k => (gp.buttons[k] ? gp.buttons[k].value > .55 || gp.buttons[k].pressed : false), ax = gp.axes.length > 3 ? [gp.axes[2], gp.axes[3]] : [gp.axes[0] || 0, gp.axes[1] || 0], me = hands.indexOf(h);
      if (h === hands[0]) ls = ax; else rs = ax; /* bare hands have one button, the pinch: the right one is the trigger, the left one the grip */ const bare = !!s.hand && me === 0 && list.length > 1, t = !bare && b(0), g = bare ? b(0) : b(1); if (edge(h, 't', t)) { aimHand = aimWant = me; trig = 1; } if (t) inp.actHeld = 1; if (edge(h, 'g', g)) inp.act2 = 1; if (g) { inp.act2Held = 1; grips++; }
      if (edge(h, 'a', b(4))) inp.act = 1; if (b(4)) inp.actHeld = 1; if (edge(h, 'b', b(5))) inp.pause = 1; if (edge(h, 's', b(3))) VR.on && VR.on('stick', me);
    });
    /* a controller that was lost and is found again points again */ if (hands[aimWant].on) aimHand = aimWant; else if (!hands[aimHand].on) aimHand = hands[1].on ? 1 : 0; const h = hands[aimHand]; if (h.on) ray = { o: h.p, d: h.d };
    hand3.forEach(q => { if (q.on && q.seen !== VR.frameN) VR.hold3(q, false, dt, 0, 0); }); /* first person has the hero's own hands, in a menu too: no stick, no pointer, only the thread of light */ hands.forEach(q => { q.g.visible = q.on && VR.persp !== 'first'; }); const pick = VR.im && hands[0].on ? ls : Math.hypot(...ls) > Math.hypot(...rs) ? ls : rs, l = Math.hypot(...pick), dz = .16; inp.both = grips > 1 && !VR.im; inp.ls = ls; inp.rs = rs;
    if (!inp.both && l > dz) { const k = Math.min(1, (l - dz) / (1 - dz)) / l; inp.mx = pick[0] * k; inp.mz = pick[1] * k; }
  } else {
    const k = flatIn.keys, x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), z = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0), l = Math.hypot(x, z) || 1; inp.mx = x / l; inp.mz = z / l; if (k.ShiftLeft || k.ShiftRight) inp.act2Held = 1;
    if (flatIn.press) { inp.act = 1; flatIn.press = 0; } if (k.Space) inp.actHeld = 1; if (flatIn.alt) { inp.act2 = 1; flatIn.alt = 0; } if (flatIn.esc) { inp.pause = 1; flatIn.esc = 0; }
    ray0.o.copy(headR.p); ray0.d.set((flatIn.x * 2 - 1) * Math.tan(flatHead.fov * Math.PI / 360) * vrCam.aspect, (1 - flatIn.y * 2) * Math.tan(flatHead.fov * Math.PI / 360), -1).normalize().applyQuaternion(headR.q); ray = ray0; if (flatIn.click) { trig = 1; flatIn.click = 0; }
    hands.forEach(h => { h.g.visible = false; }); if (VR.im) { inp.rs = rs; if (k.KeyQ && !flatIn.q) flatLook.yaw += .4; if (k.KeyR && !flatIn.q) flatLook.yaw -= .4; flatIn.q = k.KeyQ || k.KeyR; hand3.forEach((h, n) => { const F = flatHand[n]; h.rq.setFromEuler(_e3.set(F.rx, F.ry + flatLook.yaw, F.rz)); h.rp.set(F.x, F.y, F.z).applyAxisAngle(UPY, flatLook.yaw).add(h0); h.ro.copy(h.rp); h.rd.set(0, 0, -1).applyQuaternion(headR.q); VR.hold3(h, true, dt, F.trig, F.grip); }); }
  }
  /* what the pointer touches: a panel first, then the miniature's ground */
  let far = 1.4, over = null; if (ray) { over = VR.uiHit ? VR.uiHit(ray, trig) : null; if (over) far = over.t; else if (VR.stage && VR.persp !== 'first') { const t = boxHit(ray.o, ray.d); if (t) { far = t; inp.ray = rayW; rayW.o.copy(ray.o).applyMatrix4(VR.toWorld); rayW.d.copy(ray.d).transformDirection(VR.toWorld); } } }
  if (trig && !over) { if (inp.ray && Math.hypot(inp.mx, inp.mz) < .1) inp.pick = 1; else inp.act = 1; } if (over) { inp.act = inp.pick = 0; }
  const show = xf && ray && (over || inp.ray); beam.visible = bead.visible = !!show; if (show) { const h = hands[aimHand]; beam.matrixAutoUpdate = false; bead.position.copy(ray.o).addScaledVector(ray.d, far); if (h.stick && h.stick.visible) { /* the thread starts at the tip of the giant's stick */ _b.copy(STICK.tip).applyMatrix4(h.m); _a.copy(bead.position).sub(_b); const l = _a.length(); if (far < STICK.long + .06) beam.visible = false; else beam.matrix.compose(_b, _q.setFromUnitVectors(_v1.set(0, 0, -1), _a.divideScalar(l)), _s.set(1, 1, l)); } else beam.matrix.copy(h.m).scale(_s.set(1, 1, far)); beam.matrixWorldNeedsUpdate = true; const on = !!(over || (inp.ray && inp.on)); bead.scale.setScalar(on && !over ? 2.3 : 1); beam.material.uniforms.uA.value = on ? .95 : .5; if (on && !beadOn.v && !over) VR.buzz(.16, 14); beadOn.v = on; }
  if (inp.both && xf) VR.arrange && VR.arrange(dt, ls, rs); else if (VR.arranging) VR.arrange && VR.arrange(0, null, null);
  inp.on = false; if (VR.mode === 'play' && VR.cur && !inp.both) { if (VR.im) VR.viewInput(inp, dt, ls, rs); else VR.cur.input(inp); } if (inp.pause) VR.on && VR.on('pause');
};
{ const c = document.getElementById('c'), at = e => { flatIn.x = e.clientX / innerWidth; flatIn.y = e.clientY / innerHeight; };
  addEventListener('keydown', e => { if (e.repeat) return; flatIn.keys[e.code] = 1; if (e.code === 'Space') { flatIn.press = 1; e.preventDefault(); } if (e.code === 'KeyE') flatIn.alt = 1; if (e.code === 'Escape' || e.code === 'KeyP') flatIn.esc = 1; });
  addEventListener('keyup', e => { flatIn.keys[e.code] = 0; }); addEventListener('blur', () => { flatIn.keys = {}; });
  /* first person on a screen: the mouse turns the head once the picture has been clicked */
  const own = () => VR.persp === 'first' && !VR.xr && !ui.menuOn, locked = () => document.pointerLockElement === c; addEventListener('pointerup', () => { flatHand[1].trig = flatHand[0].grip = 0; }); addEventListener('pointermove', e => { if (locked()) { flatLook.yaw -= e.movementX * .0024; flatLook.pitch = vrClamp(flatLook.pitch - e.movementY * .0022, -1.35, 1.3); } });
  c.addEventListener('pointerdown', e => { at(e); if (own()) { if (!locked()) { try { const q = c.requestPointerLock(); q && q.catch && q.catch(() => { }); } catch (x) { } return; } if (e.button === 0) flatIn.click = flatHand[1].trig = 1; else flatIn.alt = flatHand[0].grip = 1; return; } if (e.button === 0) flatIn.click = 1; else flatIn.drag = [e.clientX, e.clientY, flatHead.x, flatHead.y]; }); addEventListener('pointermove', e => { at(e); const d = flatIn.drag; if (d && VR.im) { flatLook.yaw += (e.clientX - d[0]) * .005; flatLook.pitch = vrClamp(flatLook.pitch + (e.clientY - d[1]) * .004, -1.3, 1.2); d[0] = e.clientX; d[1] = e.clientY; } else if (d) { flatHead.x = vrClamp(d[2] - (e.clientX - d[0]) * .0022, -.75, .75); flatHead.y = vrClamp(d[3] + (e.clientY - d[1]) * .0022, .12, 1.15); } }); addEventListener('pointerup', () => { flatIn.drag = null; }); c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('wheel', e => { flatHead.z = vrClamp(flatHead.z + e.deltaY * .0007, .5, 1.5); }, { passive: true }); }
