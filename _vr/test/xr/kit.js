/* What a whole visit in the emulated headset needs (visit_kn.js, visit_fp.js). emu.py puts this in front of every page.
   Two hands that really point and press, and an eye that watches every single picture:
   OK(what, right, more)   one line of the list; a wrong one is counted            STEP(name)   says where in the visit we are
   UNTIL(f, ms)            waits, true or false                                   S(sec)       waits by the game's clock
   PRESS('Go on')          points at that button of the open panel and pulls       CARD('kn')   the same for a picture on the chest
   HAND(h, x, y, z, pitch) a hand beside the head: right, up, back, metres          SWING(h, a, b, ms)  moves it from a to b
   MENU(...)               B, the buttons one after the other                      VIEW('god')  goes there through the menu, checks what stays
   NEAR()                  what is drawn close round him, by name                  EARS()       sounds that live right now: loops and single ones
   REPORT()                the list as text */
{
  const W = window, L = [], NAN = [], JUMP = [], now = () => performance.now(), nap = ms => new Promise(r => setTimeout(r, ms)), f2 = v => typeof v === 'number' ? +v.toFixed(2) : v; let step = 'start', wrong = 0, faults = 0;
  W.STEP = s => { step = s; L.push('-- ' + s); }; W.OK = (what, right, more) => { if (!right) wrong++; L.push((right ? 'ok     ' : 'WRONG  ') + what + (more === undefined ? '' : '   ' + (typeof more === 'string' ? more : JSON.stringify(more)))); return !!right; }; W.NOTE = (what, more) => { L.push('       ' + what + '   ' + (typeof more === 'string' ? more : JSON.stringify(more))); };
  W.UNTIL = async (f, ms = 20000) => { const t = now(); for (; ;) { try { if (f()) return true; } catch (e) { } if (now() - t > ms) return false; await nap(15); } }; W.S = async s => { const t = VR.now + s, m = now(); while (VR.now < t && now() - m < s * 9000 + 20000) await nap(10); };

  /* ---------- sounds that live ---------- */
  const alive = W.__alive = new Set(), P = W.AudioScheduledSourceNode && AudioScheduledSourceNode.prototype;
  if (P) for (const C of [AudioBufferSourceNode, OscillatorNode, ConstantSourceNode]) { const s0 = C.prototype.start; C.prototype.start = function (...a) { const e = { n: this, t: now(), at: step, loop: C !== AudioBufferSourceNode || !!this.loop, sec: this.buffer ? this.buffer.duration : 0, kind: C.name, who: new Error().stack.split('\n').slice(2, 6).map(q => q.trim().replace(/^at /, '').replace(/https?:\S*\/|\?v=\w+/g, '')).join(' < ') }; alive.add(e); if (/\bblow\b/.test(e.who)) setTimeout(() => { if (this.context.state === 'running') W.__gusts = (W.__gusts || 0) + 1; }, 450); this.addEventListener('ended', () => alive.delete(e)); return s0.apply(this, a); }; }
  const clocks = new Map(); W.TICKING = c => { const w = clocks.get(c); return !!w && now() - w.moved < 700; }; setInterval(() => { for (const e of alive) { const c = e.n.context, w = clocks.get(c); if (!w) clocks.set(c, { t: c.currentTime, moved: now() }); else if (c.currentTime !== w.t) { w.t = c.currentTime; w.moved = now(); } } }, 100);
  W.EARS = () => { const a = [...alive].filter(e => W.TICKING(e.n.context)); return { loops: a.filter(e => e.loop).length, single: a.filter(e => !e.loop).length, still: alive.size - a.length }; };
  W.EARSBY = () => { const m = {}; for (const e of alive) { const k = (e.loop ? 'loop ' : 'once ') + (W.TICKING(e.n.context) ? '' : '(still) ') + e.who.split(' < ').slice(0, 3).join(' < '); m[k] = (m[k] || 0) + 1; } return Object.entries(m).sort((a, b) => b[1] - a[1]).map(q => q[1] + ' x ' + q[0]); };

  /* ---------- rumble ---------- */
  const buzz = W.__buzz = []; const feel = () => { if (!VR.xr) return; for (const s of VR.xr.inputSources) { const g = s.gamepad, a = g && g.hapticActuators && g.hapticActuators[0]; if (!a || a.__heard) continue; a.__heard = 1; const p0 = a.pulse; a.pulse = function (k, ms) { buzz.push({ t: now(), h: s.handedness, k, ms, at: step }); return p0 ? p0.call(this, k, ms) : Promise.resolve(true); }; } };
  /* how much of the last ms the controllers were shaking, 0 to 1 */
  W.SHAKE = ms => { const t = now(), b = buzz.filter(q => q.t > t - ms); return f2(Math.max(...['left', 'right'].map(h => b.filter(q => q.h === h).reduce((s, q) => s + Math.min(q.ms, 400), 0))) / ms); };

  /* ---------- the eye on every picture ---------- */
  let was = null; const eyeOn = (dt, xf) => {
    feel(); const N = { head: headR.p.toArray(), turn: headR.q.toArray(), S: [VR.S], seen: [seen.s, seen.yaw, seen.x, seen.y, seen.z], eye: VR.me.eye.toArray(), veil: [vw.veil], menu: ui.menu.mesh.position.toArray() }; hand3.forEach(h => { if (h.on) { N['hand ' + h.side] = [...h.rp.toArray(), ...h.rq.toArray(), ...h.p.toArray(), ...h.q.toArray(), ...h.v.toArray(), ...h.tv.toArray()]; } }); const g = VR.cur, K = g && VR.stage && g.K; if (K) N.K = [K.x, K.z, K.rot, K.y || 0, K.vx || 0, K.vz || 0];
    for (const k in N) if (!N[k].every(Number.isFinite) && NAN.length < 12 && !NAN.some(q => q[1] === k && q[0] === step)) NAN.push([step, k, N[k].map(String).join(' ')]);
    if (VR.faults && VR.faults.length > faults) { L.push('WRONG  a fault: ' + JSON.stringify(VR.faults.slice(faults)).slice(0, 700)); wrong++; faults = VR.faults.length; }
    /* the world must not leap under him while he can see it */
    if (VR.im && VR.stage) { const s = shell.material.uniforms.uV.value, dark = Math.max(s, VR.storm && VR.storm.on ? vw.veil : 0) > .9, e = [seen.x, seen.y, seen.z]; if (was && was.p === VR.persp && was.g === g && !dark && !was.dark) { const d = Math.hypot(e[0] - was.e[0], e[1] - was.e[1], e[2] - was.e[2]) / (VR.S || 1); if (d > .45 && seen.yaw === was.yaw && now() > (W.MOVED || 0)) JUMP.push([step, VR.persp, f2(d), g.G && g.G.mode, 'veil ' + f2(s), ].filter(q => q !== '')); } was = { p: VR.persp, g, dark, e, yaw: seen.yaw }; } else was = null;
  };
  W.WATCH = () => { const t0 = VR.tick; VR.tick = (dt, xf) => { const r = t0(dt, xf); try { eyeOn(dt, xf); } catch (e) { if (!W.__bad) { W.__bad = 1; L.push('WRONG  the watch itself: ' + e); wrong++; } } return r; }; };
  /* broken places of drawn things: a matrix with something that is no number */
  W.SOUND = () => { const bad = []; const go = o => { if (!o.visible) return; if (!o.matrixWorld.elements.every(Number.isFinite)) bad.push(o.name || o.type); o.children.forEach(go); }; go(rigS); hand3.forEach(h => h.grp.parent && go(h.grp)); return bad; };

  /* ---------- hands ---------- */
  const T3 = () => THREE, put = (h, p, q) => { dev.controllers[h].position.set(p.x, p.y, p.z); dev.controllers[h].quaternion.set(q.x, q.y, q.z, q.w); };
  /* p, to: places in the room's metres (rigS). The hand's ray goes from p to to */
  W.AIM = (h, p, to) => { const T = T3(), inv = xrToRig.clone().invert(), a = new T.Vector3(...p).applyMatrix4(inv), b = new T.Vector3(...to).applyMatrix4(inv); put(h, a, new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(a, b, new T.Vector3(0, 1, 0)))); };
  const side = h => h === 'left' ? -1 : 1, base = () => { const y = yawOf(headR.q); return { c: Math.cos(y), s: Math.sin(y) }; }, off = (x, y, z) => { const b = base(), p = headR.p; return [p.x + x * b.c + z * b.s, p.y + y, p.z - x * b.s + z * b.c]; };
  W.HAND = (h, x, y, z, pitch = -.35) => { const p = off(x, y, z), q = off(x, y + Math.sin(pitch), z - Math.cos(pitch)); W.AIM(h, p, q); }; W.REST = () => { W.HAND('left', -.22, -.40, -.36); W.HAND('right', .22, -.40, -.36); };
  W.SWING = async (h, a, b, ms = 200, pitch = -.35) => { const t = now(); let u = 0; while (u < 1) { u = Math.min(1, (now() - t) / ms); W.HAND(h, ...a.map((v, i) => v + (b[i] - v) * u), pitch); await F(1); } };
  W.PULL = async (h, n = 3, b = 'trigger') => { BTN(h, b, 1); await F(n); BTN(h, b, 0); await F(2); };
  /* a point of a drawn thing in the room's metres */
  const inRoom = v => v.applyMatrix4(VR.toWorld.clone().invert());
  const pointAt = async (h, f) => { for (let i = 0; i < 2; i++) { const v = f(); W.AIM(h, off(side(h) * .16, -.30, -.18), [v.x, v.y, v.z]); await F(3); } };
  W.PRESS = async (label, h = 'right') => {
    const find = () => (ui.list || []).findIndex(b => b.t.startsWith(label)); if (!await W.UNTIL(() => ui.menuOn && ui.menu.mesh.visible && ui.menu.a > .9 && find() >= 0 && ui.buttons.length === ui.list.length, 12000)) { W.OK('a button "' + label + '"', false, { menuOn: ui.menuOn, seen: ui.menu.mesh.visible, a: f2(ui.menu.a), list: (ui.list || []).map(b => b.t), mode: VR.mode, persp: VR.persp }); return false; }
    await pointAt(h, () => { const b = ui.buttons[find()], m = ui.menu.mesh; m.updateMatrix(); return new THREE.Vector3(((b.x + b.w / 2) / ui.menu.W - .5) * ui.menu.w, (.5 - (b.y + b.h / 2) / ui.menu.H) * ui.menu.h, 0).applyMatrix4(m.matrix); });
    const i = find(), hit = ui.hover === i; if (!hit) { W.OK('the ray meets "' + label + '"', false, { hover: ui.hover, i, mode: VR.mode }); BTN(h, 'trigger', 0); return false; } await W.PULL(h, 2); return true;
  };
  W.CARD = async (id, h = 'right') => {
    const c = () => ui.cards.find(q => q.d.id === id); if (!await W.UNTIL(() => VR.mode === 'doors' && VR.state[id].ok && !ui.menuOn && ui.menu.a < .5 && opening.t < .02, 60000)) return W.OK('the card ' + id + ' can be had', false, { mode: VR.mode, state: VR.state[id], menu: ui.menuOn });
    await pointAt(h, () => { const m = c().mesh; m.updateWorldMatrix(true, false); return inRoom(new THREE.Vector3().setFromMatrixPosition(m.matrixWorld)); }); const hit = ui.cards[ui.card] === c(); await W.PULL(h, 2); return W.OK('the picture ' + id + ' answers the ray', hit && await W.UNTIL(() => ui.menuOn || VR.mode === 'opening', 4000), { card: ui.card, menu: ui.title });
  };
  W.B = async (h = 'right') => { await W.PULL(h, 2, h === 'right' ? 'b-button' : 'y-button'); }; W.MENU = async (...a) => { if (!ui.menuOn) { await W.B(); W.OK('B opens the menu', await W.UNTIL(() => ui.menuOn && VR.mode === 'pause', 4000), VR.mode); } for (const s of a) if (!await W.PRESS(s)) return false; return true; };

  /* the test itself puts him somewhere: no leap to be counted */
  W.TELEPORT = s => { W.MOVED = now() + 900; return VR.cur.test.eval(s); };

  /* ---------- what is there round him ---------- */
  W.NEAR = (r = 1.6) => { const e = VR.me.eye, S = VR.S || 1, v = new THREE.Vector3(), m = {}, tell = (o, way) => { m[way + (o.name || o.type + ' ' + (o.renderOrder || ''))] = 1; }, go = (o, way, all) => { if (!o.visible) return; if (o.isMesh || o.isPoints || o.isLine) { v.setFromMatrixPosition(o.matrixWorld); if (all || (!o.isInstancedMesh && o.name !== 'dome' && v.distanceTo(e) / S < r)) { const d = o.geometry && o.geometry.drawRange, some = !(d && d.count === 0) && !(o.isInstancedMesh && !o.count); if (some) tell(o, way); } } if (o !== rigS) o.children.forEach(c => go(c, way + (o.name ? o.name + '/' : ''), all)); };
    rigS.children.forEach(c => go(c, 'room:', 1)); hand3.forEach(h => { if (h.grp.parent) h.grp.children.forEach(c => go(c, h.side + ':', 1)); }); return Object.keys(m).sort(); };
  /* the drawn things of the game's own scene whose place lies close to one of his hands, or to his eyes */
  const label = o => { let q = o, n = ''; while (q && !n) { n = q.name; q = q.parent; } return n || o.type; }, there = o => { let q = o; while (q) { if (!q.visible) return false; if (q.isScene) return true; q = q.parent; } return false; };
  W.BY = (r = .34, eyes) => { const g = VR.cur, sc = g && g.scene && g.scene(), v = new THREE.Vector3(), S = VR.S || 1, L = [[], []]; if (!sc) return L; sc.updateMatrixWorld && 0; const go = o => { if (!o.visible) return; if (o.isMesh && !o.isInstancedMesh && o !== dome && !(o.geometry.drawRange.count === 0)) { v.setFromMatrixPosition(o.matrixWorld); if (eyes) { if (v.distanceTo(VR.me.eye) / S < r) L[0].push(o); } else for (const h of hand3) if (h.on && v.distanceTo(h.p) / S < r) L[h.i].push(o); } o.children.forEach(go); }; go(sc); return L; };
  const mine = new Set();
  /* after the storm: nothing of the old view may hang about. One line when all is well */
  W.CLEAN = (p, more) => {
    const N = W.NEAR(), has = r => N.filter(n => r.test(n)), S = VR.snow && VR.snow.count ? VR.snow.count() : null, bad = [], is = (what, right, m) => { if (!right) bad.push([what, m]); };
    is('the view', VR.persp === p && !vw.to, [VR.persp, vw.to]); is('the storm is over', !VR.storm.on && vw.veil <= .001 && !has(/room:storm/).length, [VR.storm.on, f2(vw.veil), has(/room:storm/)]); is(ui.menuOn ? 'the panel hangs there' : 'the panel is gone', ui.menuOn ? ui.menu.mesh.visible : ui.menu.a < .2 || !ui.menu.mesh.visible, f2(ui.menu.a)); if (S) is('no snowball in a hand', !S.hands, S);
    if (p === 'chest') is('no hand of the open views', hand3.every(h => !h.grp.parent) && !dome.parent, has(/^(left|right):/)); if (p === 'first' && VR.cur.G.mode === 'play' && !ui.menuOn) { const L = W.BY(); is('both his hands', L[0].length && L[1].length, L.map(q => q.map(label))); for (const o of L.flat()) if (o.matrixAutoUpdate === false || hand3.some(h => { let q = o; while (q && q !== h.grp) q = q.parent; return !!q; })) mine.add(o); }
    if (p === 'first') is('nothing but his own in his hands, in a menu too', !has(/room:(glove|stick|lamp)/).length && !hands.some(h => h.g.visible), has(/glove|stick|lamp/)); if (ui.menuOn && VR.tier.id === 'high' && p !== 'first') is('gloves for the pointer', !!has(/room:glove/).length, N); if (p !== 'first') { const L = [...mine].filter(o => !o.isInstancedMesh && there(o)); is('his own hands are put away', !L.length, L.map(label)); } if (p !== 'god') is('the giant\'s lantern and stick are away', !has(VR.tier.id === 'high' ? /room:(lamp|stick)/ : /room:lamp/).length, has(/lamp|stick/)); if (VR.tier.id !== 'high') is('no thick wand on a headset alone, only the twig', !hands.some(h => h.g.visible && h.wand.visible)); const nan = W.SOUND(); is('every place is a number', !nan.length, nan);
    W.OK('view ' + p + (more ? ', ' + more : ''), !bad.length, bad.length ? bad : undefined); return N;
  };
  const NAME = { chest: 'In the chest', god: 'God mode', first: 'First person' };
  /* through the menu to a view. after: stay in the menu */
  W.VIEW = async (p, after) => { let n = 0; if (!ui.menuOn) await W.MENU(); while (VR.persp !== p && n++ < 3) { const from = VR.persp, gusts = W.__gusts || 0; if (!await W.PRESS('View: ' + NAME[from])) return false; if (!await W.UNTIL(() => VR.persp !== from && !vw.to && !VR.storm.on && vw.veil <= 0, 15000)) { W.OK('the storm from ' + from + ' ends', false, { persp: VR.persp, to: vw.to, on: VR.storm.on, veil: f2(vw.veil) }); return false; } await F(3); W.CLEAN(VR.persp, 'menu open'); if (VR.snd) W.OK('  one hears the storm', (W.__gusts || 0) > gusts); } if (!after) { await W.PRESS('Go on'); W.OK('  and on it goes', await W.UNTIL(() => VR.mode === 'play' && !ui.menuOn && ui.menu.a < .1, 5000), { mode: VR.mode, menu: ui.menuOn, a: f2(ui.menu.a) }); } return VR.persp === p; };
  W.PIC = async () => { const u = await new Promise(ok => { const f = VR.stats; VR.stats = (...a) => { f && f(...a); VR.stats = f; ok(document.getElementById('c').toDataURL('image/jpeg', .85)); }; }); (W.__pics = W.__pics || []).push(u); if (W.__save) W.__save(W.__pics.length - 1, u); };
  W.REPORT = () => {
    STEP('all in all'); W.OK('no fault', !(VR.faults || []).length, VR.faults); W.OK('nothing was ever not a number', !NAN.length, NAN); W.OK('the world never leapt before his eyes', !JUMP.length, JUMP.slice(0, 10).concat(JUMP.length > 10 ? [JUMP.length] : []));
    const by = {}; buzz.forEach(b => { const k = b.at; by[k] = by[k] || [0, 0]; by[k][0]++; by[k][1] += b.ms; }); NOTE('rumble (times, ms) by step', by); return '\n' + L.join('\n') + '\n' + (wrong ? wrong + ' WRONG' : 'ALL RIGHT') + ', ' + L.filter(s => s.startsWith('ok')).length + ' checked';
  };
}
