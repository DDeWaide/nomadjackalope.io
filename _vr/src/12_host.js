/* ---------- The engine: one renderer, the headset session, the player as a giant, the loop ---------- */
const { Vector3: V3, Quaternion: Q4, Matrix4: M4 } = THREE;
const vrClamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), vrMix = (a, b, t) => a + (b - a) * t, vrStep = (a, b, x) => { const t = vrClamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const UPY = new V3(0, 1, 0);

/* What each headset is asked to carry. ?q=low|mid|high forces one, ?scale= sets the sharpness */
VR.pickTier = () => {
  const ua = navigator.userAgent, quest = /Quest|OculusBrowser/i.test(ua), old = /Quest 2|Quest Pro/i.test(ua) || (quest && !/Quest 3/i.test(ua)), id = VR.q.get('q') || (quest ? (old ? 'low' : 'mid') : 'high');
  const t = { low: { phone: true, scale: .95, fov: 1, every: 3, shadow: 1024 }, mid: { phone: true, scale: 1.2, fov: .6, every: 2, shadow: 1536 }, high: { phone: false, scale: 1, fov: 0, every: 1, shadow: 2048 } }[id] || {}; t.id = id; if (VR.q.get('scale')) t.scale = +VR.q.get('scale'); return t;
};

VR.wide = 1; VR.im = 0; VR.persp = 'chest';   /* see 13_view.js */
const seat = { o: new V3(), yaw: 0, H: .62, dist: 1.5, up: .62, size: 1, ready: false, tune: { H: 0, d: 0 } };   /* where the chest stands in the player's room, metres */
const rig = new THREE.Group(), rigS = new THREE.Group(), vrCam = new THREE.PerspectiveCamera(55, 1.6, .5, 3000); rig.add(vrCam, rigS); rig.matrixAutoUpdate = true; VR.rig = rig;
const lobby = new THREE.Scene(); lobby.name = 'lobby'; lobby.matrixAutoUpdate = false;
const seen = { x: 0, y: 0, z: 0, yaw: 0, s: 20, dim: 1, scene: null };          /* what the chest shows, eased */
const headR = { p: new V3(0, .62, .92), q: new Q4() };                          /* the head in rig metres */
const flatHead = { x: 0, y: .64, z: .97, tx: 0, ty: .015, tz: .03, fov: 58, up: 1 };      /* without a headset */
VR.toWorld = new M4().makeScale(20, 20, 20); VR.S = 20; VR.frameN = 0; VR.now = 0; VR.xr = null; VR.ar = false; VR.cur = null; VR.mode = 'boot';

/* A shadow is looked up sixteen times for every painted point. Not where the light does not reach anyway: the side turned away, and what lies
   outside the shadow's picture. Looked up without a mip level the card can really leave it out */
VR.fewerShades = () => { const C = THREE.ShaderChunk, put = (k, a, b) => { if (C[k].includes(b)) return; if (!C[k].includes(a)) { console.warn('VR: chunk', k); return; } C[k] = C[k].replace(a, b); };
  put('shadowmap_pars_fragment', 'unpackRGBAToDepth( texture2D( depths, uv ) )', 'unpackRGBAToDepth( textureLod( depths, uv, 0.0 ) )');
  put('lights_fragment_begin', 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]', 'directLight.color *= ( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 ) ? getShadow( directionalShadowMap[ i ]'); };
VR.init = canvas => {
  VR.tier = VR.pickTier(); VR.fewerShades();
  const r = VR.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false, alpha: true, preserveDrawingBuffer: !!VR.q.get('shots') }); VR.gl = r.getContext();
  /* a shader that does not compile leaves a hole in the world without a word: it is noted with the other faults */
  r.debug.onShaderError = (gl, p, vs, fs) => { const of = (s, k) => { const l = (gl.getShaderInfoLog(s) || '').trim(); if (!l) return ''; const m = /ERROR: \d+:(\d+)/.exec(l), src = gl.getShaderSource(s).split('\n'); return k + ': ' + l.split('\n')[0] + (m ? ' in: ' + (src[m[1] - 1] || '').trim().slice(0, 160) : ''); }; VR.fault('shader', new Error(of(vs, 'vertex') || of(fs, 'fragment') || gl.getProgramInfoLog(p) || 'link')); };
  VR.clipHW = VR.testClip(VR.gl); VR.startPairs(VR.gl); r.resetState(); r.setClearColor(0x000000, 0);
  r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false; r.xr.enabled = true; r.xr.setReferenceSpaceType('local-floor'); r.xr.setFramebufferScaleFactor(VR.tier.scale); r.info.autoReset = false;
  { const sm = r.shadowMap, draw = sm.render.bind(sm); sm.render = (l, sc, c) => { const a = r.info.render, c0 = a.calls, t0 = a.triangles; const two = duo.on; VR.clipOn(false); if (two) { VR.duoClip(false); duo.on = false; } if (!VR.thin) c.layers.enable(10); draw(l, sc, c); c.layers.disable(10); if (two) { VR.duoClip(true); duo.on = true; } VR.clipOn(VR.eyes); VR.shadowInfo = { calls: a.calls - c0, tris: a.triangles - t0 }; }; }
  /* The card may start on the first things while the page is still sending the rest. On a PC that gives back a quarter of a picture's time
     (RTX 3090, both eyes: 9.0 ms became 6.7). A headset's own chip draws in tiles and must not be interrupted. ?kick=0 turns it off */
  { const n = VR.own ? 0 : VR.q.get('kick') === null ? 36 : +VR.q.get('kick'), draw = r.renderBufferDirect, gl = VR.gl; let k = 0; if (n) r.renderBufferDirect = function (a, b, c, d, e, f) { draw.call(r, a, b, c, d, e, f); if (++k >= n) { k = 0; gl.flush(); } }; }
  VR.size(); addEventListener('resize', VR.size); r.setAnimationLoop(VR.loop);
};
VR.size = () => { if (VR.xr) return; const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2); VR.renderer.setPixelRatio(d); VR.renderer.setSize(w, h, false); vrCam.aspect = w / h; VR.eyeH = h * d; };
/* the games get the shared renderer. What they set for themselves is remembered per game; size and pixel ratio are not theirs */
VR.rendererFor = id => { const r = VR.renderer, keep = { type: THREE.PCFShadowMap }, sm = new Proxy(r.shadowMap, { get: (o, k) => k === 'type' ? keep.type : o[k], set(o, k, v) { if (k === 'type') { keep.type = v; o.type = v; } else if (k === 'needsUpdate') o.needsUpdate = v; return true; } });
  const f = new Proxy(r, { get(o, k) { if (k === 'setSize' || k === 'setPixelRatio' || k === 'setAnimationLoop') return () => { }; if (k === 'shadowMap') return sm; const v = o[k]; return typeof v === 'function' ? v.bind(o) : v; }, set(o, k, v) { if (k !== 'outputColorSpace') o[k] = v; return true; } }); f.keep = keep; (VR.facade = VR.facade || {})[id] = { keep }; return f; };

/* ---------- the headset ---------- */
/* How the pictures travel to the headset. A headset's own browser has a newer and faster way, the projection layer. Chrome and Edge
   on a PC offer it as well, but what is drawn there never arrives: the headset stays dark and says "This page isn't responding"
   (Chromium bugs 470685252 and 579302690), and Three.js takes the newer way wherever it is offered. So a PC is given the classic
   layer, which every browser carries. So is a headset whose last visit brought no picture. ?way=classic or ?way=layer forces one. */
VR.own = /Quest|OculusBrowser|Pico|Wolvic|Android/i.test(navigator.userAgent); VR.way = ''; VR.heads = 0; VR.since = 0;
VR.pickWay = s => { const q = VR.q.get('way'); if (q) return q; let bad = false; try { bad = localStorage.getItem('vr:classic') === VR.stamp; } catch (e) { } return VR.own && !bad && (!s || !s.enabledFeatures || [...s.enabledFeatures].includes('layers')) ? 'layer' : 'classic'; };
/* Three.js looks at one thing only, whether the session has a list of layers. For the classic way it is not shown any */
const asClassic = s => Object.defineProperty(s, 'renderState', { configurable: true, get() { const r = Reflect.get(Object.getPrototypeOf(s), 'renderState', s); return { layers: undefined, baseLayer: r.baseLayer, depthNear: r.depthNear, depthFar: r.depthFar }; } });
VR.enter = async (ar = false) => {
  const s = await navigator.xr.requestSession(ar ? 'immersive-ar' : 'immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['bounded-floor', 'hand-tracking', ...(VR.pickWay() === 'layer' ? ['layers'] : [])] });
  VR.ar = ar; VR.xr = s; VR.way = VR.pickWay(s); VR.heads = 0; VR.since = performance.now(); seat.ready = false; VR.renderer.xr.setFramebufferScaleFactor(VR.tier.scale * (VR.sharp || 1));
  /* the headset's own picture needs no soft edges of its own when the eyes are drawn elsewhere first */
  const L0 = window.XRWebGLLayer; if (VR.way === 'classic' && VR.sizeStart() && L0) window.XRWebGLLayer = function (a, b, o) { return new L0(a, b, Object.assign({}, o, { antialias: false })); };
  try { if (VR.way === 'classic') asClassic(s); await VR.renderer.xr.setSession(s); } catch (e) { VR.xr = null; VR.ar = false; s.end().catch(() => { }); throw e; } finally { delete s.renderState; if (L0) window.XRWebGLLayer = L0; }
  /* the page's own picture is as large as both eyes now and nobody sees it: its memory goes back until the headset comes off */
  { const L = VR.renderer.xr.getBaseLayer(), cv = VR.renderer.domElement; if (L && (L.textureWidth || L.framebuffer)) cv.width = cv.height = 16; }
  VR.renderer.xr.setFoveation(Math.min(1, VR.tier.fov + (VR.level ? steps[VR.level].fov : 0))); VR.startPace();
  { const rs = VR.renderer.xr.getReferenceSpace(); if (rs && rs.addEventListener) rs.addEventListener('reset', () => { seat.ready = false; }); }
  if (s.updateTargetFrameRate && s.supportedFrameRates && [...s.supportedFrameRates].includes(72)) s.updateTargetFrameRate(+VR.q.get('hz') || 72).catch(() => { });
  s.addEventListener('end', () => { if (VR.way === 'layer' && !VR.heads && performance.now() - VR.since > 5000) { try { localStorage.setItem('vr:classic', VR.stamp); } catch (e) { } } VR.keepLevel && VR.keepLevel(); VR.sizeEnd(); VR.xr = null; VR.ar = false; seat.ready = false; VR.size(); VR.on && VR.on('left'); }); s.addEventListener('visibilitychange', () => { if (s.visibilityState !== 'visible') VR.on && VR.on('hidden'); }); VR.on && VR.on('entered'); return s;
};
const _a = new V3(), _b = new V3(), _q = new Q4(), _q2 = new Q4(), _m = new M4(), _s = new V3(1, 1, 1), xrToRig = new M4();
/* Puts the chest in front of the player: the middle of the miniature `up` below the eyes and `dist` ahead of them */
VR.recentre = (hp, hq) => { if (VR.im && VR.stage && seat.was) VR.turn += yawOf(headR.q); const f = _a.set(0, 0, -1).applyQuaternion(hq); f.y = 0; f.normalize(); seat.yaw = Math.atan2(-f.x, -f.z); seat.H = vrClamp(hp.y - seat.up, .42, 1.1) + seat.tune.H; seat.o.set(hp.x + f.x * (seat.dist + seat.tune.d), seat.H, hp.z + f.z * (seat.dist + seat.tune.d)); seat.ready = true; seat.was = 1; seat.fix(); h0.copy(hp).applyMatrix4(xrToRig); vw.body = 0; VR.on && VR.on('seat', seat.H); };
seat.fix = () => { _q.setFromAxisAngle(UPY, seat.yaw); _m.compose(seat.o, _q, _s.set(1, 1, 1)); xrToRig.copy(_m).invert(); };
seat.fix();

/* ---------- the loop ---------- */
let vrLast = 0;
/* The browser calls a little early or late every time. At the sleigh's speed three thousandths of a second are a hand's breadth, and
   the world would tremble. So a step is always a whole number of the headset's own beats; what is left over is carried along. */
const beat = { gaps: new Float32Array(48), i: 0, n: 0, hz: 0, owe: 0 }, BEATS = [60, 72, 80, 90, 96, 100, 120, 144];
VR.even = dt => {
  if (dt > .004 && dt < .05) { beat.gaps[beat.i] = dt; beat.i = (beat.i + 1) % 48; beat.n++; if (beat.n % 24 === 0 && beat.n >= 48) { const g = Array.from(beat.gaps).sort((a, b) => a - b), m = 1 / g[14]; let b = 0; for (const h of BEATS) if (Math.abs(h - m) < Math.abs(b - m)) b = h; beat.hz = Math.abs(b - m) < b * .07 ? b : 0; if (beat.hz) VR.beatHz = beat.hz; } }
  if (!beat.hz || dt > .09) { beat.owe = 0; return dt; } const s = 1 / beat.hz, n = Math.max(1, Math.round((dt + beat.owe) / s)); beat.owe = Math.max(-s, Math.min(s, beat.owe + dt - n * s)); return n * s;
};
VR.loop = (t, xf) => { if (!xf && VR.busy && !VR.looking && t - vrLast < 85) return; let dt = Math.min(Math.max((t - vrLast) / 1000, 0), .1); vrLast = t; if (VR.hold) return; if (xf) dt = VR.even(dt); try { VR.tick(dt, xf); } catch (e) { VR.fault('frame', e); VR.mend(); } };
/* Three.js asks for the next frame after this one has come back, so an error in here would stop the headset for good. It is noted, the switches go back to where they belong, and the next frame has another try. */
VR.faults = []; VR.fault = (where, e) => { const s = where + ': ' + String(e && e.message || e).trim().slice(0, 300); if (VR.faults.includes(s)) return; VR.faults.push(s); console.error(where, e); VR.pageLog && VR.pageLog(); };
VR.mend = () => { VR.duoOut(); VR.renderer.xr.cameraAutoUpdate = true; VR.eyes = false; VR.renderer.xr.enabled = true; VR.clipOn(false); VR.chipOff(); VR.renderer.setRenderTarget(null); };
VR.tick = (dt, xf = null) => {
  const r = VR.renderer; VR.t0 = performance.now(); VR.frameN++; VR.now += dt; r.info.reset(); const eyeRT = r.getRenderTarget();
  if (xf) { const pose = xf.getViewerPose(r.xr.getReferenceSpace()); if (pose) { VR.heads++; VR.sharpen && VR.sharpen(pose); { const c = r.xr.getCamera().cameras[0]; if (c && c.viewport && c.viewport.w) VR.eyeH = c.viewport.w * c.projectionMatrix.elements[5] * .5543 * (sized.on ? sized.k : 1); }   /* flakes and sparks are as large as on the page */ _m.fromArray(pose.transform.matrix).decompose(_a, _q, _s); const p = _a.clone(), q = _q.clone(); if (!seat.ready) VR.recentre(p, q); headR.p.copy(p).applyMatrix4(xrToRig); headR.q.copy(_q2.setFromAxisAngle(UPY, -seat.yaw)).multiply(q); } }
  else if (VR.im && VR.stage) VR.flatEyes();
  else { const up = VR.mode === 'doors' || VR.mode === 'boot' ? 1 : VR.mode === 'opening' || VR.mode === 'closing' ? 1 - opening.t : 0; flatHead.up += (up - flatHead.up) * (dt > .09 ? 1 : 1 - Math.exp(-dt * 4)); const lk = VR.view_ && VR.view_.look || 0; flatHead.lk = (flatHead.lk || 0) + (lk - (flatHead.lk || 0)) * (1 - Math.exp(-dt * 1.4)); headR.p.set(flatHead.x, flatHead.y, flatHead.z + .28 * flatHead.up + .16 * flatHead.lk); _m.lookAt(headR.p, _a.set(flatHead.tx, flatHead.ty + .44 * flatHead.up + .24 * flatHead.lk, flatHead.tz), UPY); headR.q.setFromRotationMatrix(_m); }
  VR.input && VR.input(dt, xf);
  /* the game's step and every off-screen picture it draws: before the eyes, never between them */
  const g = VR.cur; r.xr.enabled = false; VR.eyes = false; r.setRenderTarget(null); if (g && VR.mode === 'play') g.step(dt); if (!VR.blind) VR.offscreen && VR.offscreen(dt); r.setRenderTarget(null);
  /* which part of the world the chest frames */
  const scene = g && VR.stage ? g.scene() : lobby, v = VR.view_ || (VR.view_ = { x: 0, y: 0, z: 0, yaw: 0, s: 20, dim: 1 }); if (g && VR.stage) g.view(v); else Object.assign(v,  { x: 0, y: 0, z: 0, yaw: 0, s: 20, dim: 1 });
  const cut = scene !== seen.scene; if (cut) { if (rig.parent !== scene) scene.add(rig); seen.scene = scene; vw.cut = 1; } if (cut || VR.frameN % 144 === 0) VR.sortKinds([scene]); const kS = cut || v.snap ? 1 : 1 - Math.exp(-dt * 3.2);
  const im = VR.im && g && VR.stage; if (im) VR.place(g, v, dt, scene); else { seen.s += (v.s / seat.size - seen.s) * kS; seen.x = v.x; seen.y = v.y; seen.z = v.z; seen.yaw = v.yaw; seen.dim = v.dim === undefined ? 1 : 1 - v.dim; }
  v.snap = 0; const S = seen.s; rig.position.set(seen.x, seen.y, seen.z); rig.quaternion.setFromAxisAngle(UPY, seen.yaw); rigS.scale.setScalar(S); rig.updateMatrix(); VR.S = S;
  _m.copy(rig.matrix).scale(_s.set(S, S, S)); VR.u.vrBox.value.copy(_m).invert(); VR.toWorld.copy(_m); VR.u.vrRoom.value.copy(_m); VR.u.vrHead.value.copy(headR.p).applyMatrix4(_m); VR.u.vrDim.value = seen.dim * (VR.fade === undefined ? 1 : VR.fade);
  if (im) { meOut(); handsOut(S); const P = vw.part, on = VR.persp === 'first'; hand3.forEach(h => { h.grp.visible = on && h.on && !ui.menuOn; }); if (on && P && P.hands) P.hands(hand3, dt); }
  VR.dress && VR.dress(dt); VR.viewStep(dt);
  { const n = vrClamp(S * .03, .03, .5); if (Math.abs(vrCam.near - n) > n * .1) { vrCam.near = n; vrCam.updateProjectionMatrix(); } }
  /* the shadow map is drawn inside render(), before the eye buffer is cleared, so the eyes are still one unbroken pass */
  const sm = r.shadowMap, sun = g && VR.stage && g.sun ? g.sun() : null; sm.autoUpdate = false; sm.needsUpdate = !!sun && (cut || VR.frameN % VR.tier.every === 0 || !sun.shadow.map); if (sun && VR.facade[g.id]) sm.type = VR.facade[g.id].keep.type;
  /* the eyes */
  VR.lookId = g && VR.stage ? g.id : 'host'; VR.eyes = true; r.xr.enabled = true; r.setRenderTarget(eyeRT);
  let small = false; if (r.xr.isPresenting) { const A = r.xr.getCamera(); small = !VR.blind && VR.sizeIn(eyeRT, A.cameras); for (const c of A.cameras) { c.matrix.premultiply(xrToRig); const e = c.matrix.elements; e[12] *= S; e[13] *= S; e[14] *= S; } if (VR.pairs && !VR.blind) { rig.updateWorldMatrix(true, false); r.xr.updateCamera(vrCam); r.xr.cameraAutoUpdate = !VR.duoIn(A); } }
  else { vrCam.fov = im ? 78 : flatHead.fov; vrCam.position.copy(headR.p).multiplyScalar(S); vrCam.quaternion.copy(headR.q); vrCam.updateProjectionMatrix(); }
  r.setClearColor(0x060403, VR.ar ? 0 : 1);
  if (!VR.blind) { VR.chipOn(); VR.clipOn(!im); r.render(scene, vrCam); VR.clipOn(false); if (duo.on) { VR.duoOut(); r.xr.cameraAutoUpdate = true; } if (small) VR.sizeOut(eyeRT); VR.chipOff(); } VR.eyes = false;
  VR.stats && VR.stats(dt, xf);
};
/* compile everything a scene holds ahead of time, so the first look does not stutter */
VR.warm = scene => { VR.eyes = true; try { VR.renderer.compile(scene, vrCam); } finally { VR.eyes = false; } };
