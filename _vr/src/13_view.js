/* ---------- Three ways to be there: beside the chest, as a giant over the world, or in it with the hero's own eyes ----------
   The player's room is a stiff frame (rigS, metres). It is set into the game's world at some place, turned and scaled. Beside the
   chest, the middle of the miniature stands in it. In god mode the world's ground lies under his feet and the world goes on all
   round him. In first person the frame hangs on the hero's eyes. What is beside him (signs, menus, hands) stays in the frame.
   A game gives first.by[MODE] = { pose, hands, input, enter, leave } and first.god; see _vr/VIEWS.md. */
const VIEWS = { chest: 'In the chest', god: 'God mode', first: 'First person' };
VR.turn = 0; VR.godEye = 1.5; VR.comfort = true; try { VR.comfort = localStorage.getItem('vr:comfort') !== '0'; } catch (e) { }
const h0 = new V3(0, .62, 1.5);                       /* the head in rig metres when the view was set straight */
const vw = { to: null, then: null, veil: 0, turned: 0, zoom: 1, part: null, cut: 1, body: 0, menuYaw: 0, blind: 0, hurt: 0, dim: 0, s: 1, y: null, o: { x: 0, y: 0, z: 0, yaw: 0, s: 1, turn: 1, cut: 0, move: 0, dim: 0, hurt: 0 } };
VR.me = { eye: new V3(), look: new V3(0, 0, -1), flat: new V3(0, 0, -1), yaw: 0, tilt: 0 };
/* without a headset: where the head looks, and where the hands are held (metres from the head) */
const flatLook = { yaw: 0, pitch: -.14 }, flatHand = [{ x: -.22, y: -.36, z: -.42, rx: .5, ry: -.15, rz: 0, trig: 0, grip: 0 }, { x: .22, y: -.36, z: -.42, rx: .5, ry: .15, rz: 0, trig: 0, grip: 0 }];

const hand3 = VR.hand3 = [0, 1].map(i => ({ i, on: false, side: i ? 'right' : 'left', grp: new THREE.Group(), p: new V3(), q: new Q4(), v: new V3(), spd: 0, trig: 0, grip: 0, trigNow: 0, gripNow: 0, trigOff: 0, gripOff: 0, ray: { o: new V3(), d: new V3(0, 0, -1) },
  rp: new V3(), rq: new Q4(), rv: new V3(), ro: new V3(), rd: new V3(0, 0, -1), tip: new V3(), tv: new V3(), was: 0, rest: 0 }));
hand3.forEach(h => { h.grp.matrixAutoUpdate = false; h.grp.userData.vkR = -1; h.grp.name = 'hand'; });
const swing = { h: 0, v: new V3() };
const _v1 = new V3(), _v2 = new V3(), _q3 = new Q4(), _e3 = new THREE.Euler(0, 0, 0, 'YXZ'), _m3 = new M4(), ONE = new V3(1, 1, 1);

/* the sky all round */
const dome = new THREE.Mesh(new THREE.SphereGeometry(1400, 64, 40), new THREE.MeshBasicMaterial({ color: 0 })); { const g = dome.geometry, p = g.attributes.position.array, a = new Float32Array(p.length); for (let i = 0; i < p.length; i++) a[i] = p[i] / 1400; g.setAttribute('aOpen', new THREE.BufferAttribute(a, 3)); }
dome.frustumCulled = false; dome.renderOrder = 900;   /* after everything solid: most of it is hidden, and what is hidden is not painted */
 dome.visible = false; dome.userData.vkR = -1; dome.name = 'dome';
/* a shell close round the head: darkness between two views, blinders while the world rushes by, red when he is struck */
const shell = new THREE.Mesh(new THREE.SphereGeometry(.16, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: { uV: { value: 0 }, uB: { value: 0 }, uH: { value: 0 }, uVc: { value: VR.veilTint = new V3() }, uR: { value: new THREE.Vector2(.80, .55) } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 vD; uniform float uV, uB, uH; uniform vec3 uVc; uniform vec2 uR; void main(){ float c = -normalize(vD).z, e = smoothstep(uR.x, uR.y, c), r = smoothstep(.93, .60, c) * uH; float a = max(uV, max(e * uB, r * .75)); gl_FragColor = vec4(vec3(.42, .01, .0) * r * (1. - uV) * (1. - e * uB) + uVc * uV / max(a, .001), a); }' }));
shell.material.userData.vr = false; VR.raw(shell.material); shell.renderOrder = 2000; shell.frustumCulled = false; shell.visible = false; rigS.add(shell);

const viewKey = id => 'vr:view:' + id;
/* first person is offered once a game has its own eyes and hands for it */
VR.canView = (id, v) => v !== 'first' || !!(VR.games[id] && VR.games[id].first && VR.games[id].first.by) || VR.q.get('view') === 'first';
VR.viewFor = id => { const q = VR.q.get('view'); if (VIEWS[q]) return q; try { const v = localStorage.getItem(viewKey(id)); if (VIEWS[v] && VR.canView(id, v)) return v; } catch (e) { } return 'chest'; };
const putView = p => {
  const g = VR.cur, w = VR.u.vrWin.value; if (vw.part && vw.part.leave) vw.part.leave(); vw.part = null; VR.persp = p; VR.im = p === 'chest' ? 0 : 1; VR.u.vrNear.value = 0; VR.wide = VR.im ? { high: 5, mid: 3.4, low: 2.6 }[VR.tier.id] || 3 : 1; VR.turn = 0; vw.cut = 1; vw.zoom = 1; vw.y = null; vw.body = 0; seat.ready = false;
  VR.im ? w.set(1e4, 1e4, -1e4, .052) : w.set(WIN.x, WIN.z, WIN.y0, .052); if (g && g.first && g.first.view) g.first.view(p); if (!VR.im) { dome.removeFromParent(); hand3.forEach(h => h.grp.removeFromParent()); }
};
/* changes the view behind the storm (52_storm.js) or a short darkness, or at once */
VR.setPersp = (p, now, then) => { if (!VIEWS[p]) return; if (now) { vw.to = null; vw.veil = 0; if (VR.storm) VR.storm.on = false; putView(p); then && then(); return; } if (!vw.to && VR.storm && VR.stage) VR.storm.begin(VR.persp || 'chest', p); vw.to = p; vw.then = then || null; };
VR.rememberView = (id, p) => { try { localStorage.setItem(viewKey(id), p); } catch (e) { } };

const yawOf = q => { _v1.set(0, 0, -1).applyQuaternion(q); return Math.atan2(-_v1.x, -_v1.z); };
/* the head without a headset */
VR.flatEyes = () => { headR.p.copy(h0); headR.q.setFromEuler(_e3.set(flatLook.pitch, flatLook.yaw, 0)); };
/* one hand in rig metres. t: 1 while the trigger is held, g: the grip */
VR.hold3 = (h, on, dt, t, g) => {
  h.on = on; h.trig = t && !h.trigNow ? 1 : 0; h.grip = g && !h.gripNow ? 1 : 0; h.trigOff = !t && h.trigNow ? 1 : 0; h.gripOff = !g && h.gripNow ? 1 : 0; h.trigNow = t ? 1 : 0; h.gripNow = g ? 1 : 0; if (!on) { h.was = 0; return; }
  _v1.set(0, 0, -.45).applyQuaternion(h.rq).add(h.rp); if (h.was && dt > .001) { const k = 1 - Math.exp(-dt * 38); _v2.copy(h.rp).sub(h.last).divideScalar(dt); h.rv.lerp(_v2, k); _v2.copy(_v1).sub(h.tip).divideScalar(dt); h.tv.lerp(_v2, k); } else { h.rv.set(0, 0, 0); h.tv.set(0, 0, 0); h.last = h.last || new V3(); } h.last.copy(h.rp); h.tip.copy(_v1); h.was = 1; h.spd = h.rv.length(); h.rest -= dt;
};
/* the hands' places in the world, once the frame stands where it belongs */
const handsOut = S => { const qy = _q3.setFromAxisAngle(UPY, seen.yaw); for (const h of hand3) { h.p.copy(h.rp).applyMatrix4(VR.toWorld); h.q.copy(qy).multiply(h.rq); h.v.copy(h.rv).applyQuaternion(qy); h.ray.o.copy(h.ro).applyMatrix4(VR.toWorld); h.ray.d.copy(h.rd).applyQuaternion(qy); h.grp.matrix.compose(h.p, h.q, _v1.set(S, S, S)); h.grp.matrixWorldNeedsUpdate = true; } };
const meOut = () => { const q = _q3.setFromAxisAngle(UPY, seen.yaw).multiply(headR.q), M = VR.me; M.eye.copy(headR.p).applyMatrix4(VR.toWorld); M.look.set(0, 0, -1).applyQuaternion(q); M.flat.set(M.look.x, 0, M.look.z); if (M.flat.lengthSq() < 1e-4) M.flat.set(0, 0, -1); M.flat.normalize(); M.yaw = Math.atan2(-M.flat.x, -M.flat.z); M.tilt = headR.p.y - h0.y; };

/* the sticks and hands in the two open views. raw: both sticks as they are */
VR.viewInput = (i, dt, ls, rs) => {
  const g = VR.cur, one = VR.persp === 'first', P = vw.part, walk = !g || g.id !== 'fp' || g.G.mode === 'play'; i.sx = i.mx; i.sz = i.mz; i.swing = null;
  if (Math.abs(rs[0]) > .65) { if (!vw.turned && (!one || vw.o.turn)) { VR.turn -= Math.sign(rs[0]) * Math.PI / 6; vw.turned = 1; vw.cut = 1; VR.buzz(.2, 14); } } else if (Math.abs(rs[0]) < .3) vw.turned = 0;
  if (!one && Math.abs(rs[1]) > .3) vw.zoom = vrClamp(vw.zoom * Math.exp(rs[1] * dt * .8), .45, 2.4);
  if (walk) { const a = seen.yaw + yawOf(headR.q), c = Math.cos(a), s = Math.sin(a), x = i.mx, z = i.mz; i.mx = x * c + z * s; i.mz = -x * s + z * c; }
  if (one) { i.ray = null; for (const h of hand3) if (h.on && h.rest <= 0 && h.tv.length() > 2.4 && h.tv.y < 1.5) { h.rest = .34; swing.h = h.i; swing.v.copy(h.tv).applyQuaternion(_q3.setFromAxisAngle(UPY, seen.yaw)); i.swing = swing; break; } }
  if (one && P && P.input) P.input(i, hand3, dt); else { if (i.swing) i.act = 1; g.input(i); }
};

/* sets the player's frame into the world. v: the game's own idea of what the chest frames */
/* chips, drops and sparks shrink away before they reach his face: nothing makes both eyes chase it a hand's breadth away */
const softBits = L => { const e = VR.me.eye, S = VR.S || 1; for (const m of L) { const a = m.instanceMatrix.array; for (let i = 0, o = 0; i < m.count; i++, o += 16) { const d = Math.hypot(a[o + 12] - e.x, a[o + 13] - e.y, a[o + 14] - e.z) / S; if (d < .9) { let f = Math.min(1, Math.max(0, (d - .3) / .6)); f *= f * (3 - 2 * f); for (let j = 0; j < 11; j++) a[o + j] *= f; } } } };
/* A wall, a table or a villager in the way changes his speed at once. His eyes take it softly: what is more than a firm step is spread over a fifth of a second */
const knock = { on: 0, x: 0, z: 0, px: 0, pz: 0, vx: 0, vz: 0 };
const softStep = (o, dt, fresh) => {
  const k = knock; if (fresh || !k.on || !(dt > 0)) { k.on = 1; k.x = k.z = k.vx = k.vz = 0; k.px = o.x; k.pz = o.z; return; }
  const dx = o.x - k.px, dz = o.z - k.pz, ex = dx - k.vx * dt, ez = dz - k.vz * dt, l = Math.hypot(ex, ez), lim = 26 * dt * dt; if (l > lim) { const q = 1 - lim / l; k.x += ex * q; k.z += ez * q; } const f = Math.exp(-dt * 5.5), m = Math.hypot(k.x, k.z) * f, w = f * (m > .45 ? .45 / m : 1); k.x *= w; k.z *= w; k.px = o.x; k.pz = o.z; k.vx = dx / dt; k.vz = dz / dt;
};
VR.place = (g, v, dt, scene) => {
  const o = vw.o, first = VR.persp === 'first', cut = vw.cut; vw.cut = 0; let S, yaw;
  if (dome.parent !== scene) scene.add(dome); const sky = VR.raw(g.sky()); if (dome.material !== sky) { sky.side = THREE.DoubleSide; dome.material = sky; } dome.visible = true; VR.u.vrHaze.value.w = 0;
  if (first) {
    const by = g.first && g.first.by, P = by && (by[g.G.mode] || vw.part || by.play) || VR.plainEyes; if (P !== vw.part) { if (vw.part && vw.part.leave) vw.part.leave(); vw.part = P; o.yaw = 0; o.s = 1; o.turn = 1; o.move = o.dim = o.hurt = 0; if (P.enter) P.enter(); vw.y = null; }
    const same = P === knock.of; knock.of = P; o.cut = 0; P.pose(o, dt, g); softStep(o, dt, cut || o.cut || !same || g.G.mode !== 'play'); /* on foot only: in the sleigh the bench has to stay under him */ if (o.cut) { vw.veil = Math.max(vw.veil, 1); } S = o.s; yaw = o.yaw + VR.turn; const c = Math.cos(yaw), s = Math.sin(yaw); rig.position.set(o.x - knock.x - S * (h0.x * c + h0.z * s), o.y - S * h0.y, o.z - knock.z - S * (-h0.x * s + h0.z * c)); VR.u.vrHero.value.w = 0; if (g.bits) softBits(g.bits); for (const h of hand3) if (h.grp.parent !== scene) scene.add(h.grp);
  } else {
    const q = vw.g = vw.g || { x: 0, y: 0, z: 0, yaw: 0, s: 5 }; q.x = v.x; q.y = v.y; q.z = v.z; q.yaw = v.yaw; q.s = v.s * .28; q.up = VR.godEye; q.off = .55; q.near = .9; q.lo = .5; if (g.first && g.first.god) g.first.god(q, dt); S = q.s * vw.zoom; if (!cut && !v.snap) S = seen.s + (S - seen.s) * (1 - Math.exp(-dt * 2.4)); vw.y = vw.y === null || cut || v.snap ? q.y : vw.y + (q.y - vw.y) * (1 - Math.exp(-dt * 3)); yaw = q.yaw + VR.turn; /* the hero a step ahead of him, not under his nose */ rig.position.set(q.x + S * q.off * Math.sin(yaw), vw.y + S * (q.up - h0.y), q.z + S * q.off * Math.cos(yaw)); o.move = o.hurt = 0; o.dim = v.dim || 0; VR.u.vrNear.value = q.near * S; VR.u.vrNearLo.value = q.lo; VR.u.vrGrain.value = [0, .5, .25, .75][VR.frameN & 3];
  }
  seen.s = S; seen.yaw = yaw; seen.x = rig.position.x; seen.y = rig.position.y; seen.z = rig.position.z; seen.dim = 1; return S;
};
/* first person for a game that has not said anything */
VR.plainEyes = { pose(o, dt, g) { const K = g.K; o.x = K.x; o.y = (K.y || 0) + (g.id === 'kn' ? 2.35 : 1.62); o.z = K.z; o.move = 0; } };

VR.viewStep = dt => {
  if (!shell.visible) VR.veilTint.set(0, 0, 0);   /* the veil is black unless somebody says otherwise while it closes (fp/zz_alone.js) */
  /* the darkness between two views */
  const st = VR.storm && VR.storm.on ? VR.storm : null; if (st) vw.veil = st.step(dt, vw.veil, !!vw.to); else if (vw.to) vw.veil = Math.min(1, vw.veil + dt * 3.4); else vw.veil = Math.max(0, vw.veil - dt * 2.4);
  if (vw.to && vw.veil >= 1) { const p = vw.to, f = vw.then; vw.to = vw.then = null; putView(p); f && f(); }
  if (VR.storm) VR.storm.show && VR.storm.show(vw.veil);
  const o = vw.o, one = VR.persp === 'first', u = shell.material.uniforms, on = VR.im && VR.stage; vw.blind += ((one && VR.comfort && VR.mode === 'play' && o.move > .5 ? vrClamp(.35 + o.move * .12, 0, .92) : 0) - vw.blind) * (1 - Math.exp(-dt * 5)); vw.hurt += ((on ? o.hurt || 0 : 0) - vw.hurt) * (1 - Math.exp(-dt * 9));
  u.uV.value = Math.max(st ? 0 : vw.veil, on ? o.dim || 0 : 0); u.uB.value = vw.blind; u.uH.value = vw.hurt; shell.visible = u.uV.value > .004 || vw.blind > .02 || vw.hurt > .02; shell.position.copy(headR.p); shell.quaternion.copy(headR.q);
  if (ui.menuOn && document.pointerLockElement) document.exitPointerLock();
  if (!on) return; dome.position.copy(VR.me.eye); dome.updateMatrix(); dome.matrixWorldNeedsUpdate = true;
  /* the signs follow him, but not every turn of the head */
  const hy = yawOf(headR.q); let d = hy - vw.body; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > .6) vw.body += (d - Math.sign(d) * .6) * (1 - Math.exp(-dt * 6));
  const put = (m, yaw, x, y, z, tilt, k) => { const c = Math.cos(yaw), s = Math.sin(yaw); m.position.set(headR.p.x + x * c + z * s, h0.y + y, headR.p.z - x * s + z * c); m.rotation.set(tilt, yaw, 0, 'YXZ'); m.scale.setScalar(k); };
  put(ui.rail.mesh, vw.body, 0, one ? -.78 : -.86, one ? -.62 : -.66, -.98, one ? .72 : .8); put(ui.say.mesh, vw.body, 0, .02, -1.9, 0, 1.15); put(ui.menu.mesh, vw.menuYaw, 0, -.20, -1.05, -.16, 1); put(ui.stats.mesh, vw.body, .62, -.30, -.95, -.2, 1);
};
VR.viewUIBack = () => { ui.rail.mesh.rotation.set(-.815, 0, 0); ui.rail.mesh.position.set(0, -.0035, .5592); ui.rail.mesh.scale.setScalar(1); ui.say.mesh.position.set(0, .43, -.18); ui.menu.mesh.position.set(0, .225, .33); ui.menu.mesh.rotation.set(-.50, 0, 0); ui.menu.mesh.scale.setScalar(1); ui.stats.mesh.position.set(.62, .24, .42); ui.stats.mesh.rotation.set(-.45, -.55, 0, 'YXZ'); ui.stats.mesh.scale.setScalar(1); };
