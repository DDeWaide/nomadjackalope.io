/* ---------- The engine: one renderer, the headset, the loop, the start ---------- */
BL.stamp = '%STAMP%'; BL.far = 40000; BL.stages = BL.stages || []; BL.drawn = { calls: 0, tris: 0 }; BL.heads = 0; BL.xr = null; BL.way = ''; BL.since = 0; BL.ghost = !!BL.q.get('ghost');
/* What each machine is asked to carry. ?q=low|mid|high forces one, ?scale= sets the sharpness in a headset */
BL.pickTier = () => {
  const ua = navigator.userAgent, quest = /Quest|OculusBrowser|Pico|Wolvic/i.test(ua), phone = /Android|iPhone|iPad/i.test(ua) && !quest, id = BL.q.get('q') || (quest ? 'solo' : phone ? 'low' : 'high');
  /* solo: a headset with no PC behind it. Its chip has about a twentieth of what a desk machine's has, for two eyes, 72 times a second */
  const t = { solo: { fine: 4, sheet: 1024, n: 96, cell: .125, levels: 13, skin: 1024, puff: 48, dome: 1536, hill: 2, cast: 1024, blades: 18, grass: .1, trees: 12000, treesFew: 700, treeRange: 3000, scale: 1, view: 4, fov: .34, ratio: 1 }, low: { fine: 2, sheet: 512, n: 64, cell: .125, levels: 12, skin: 512, puff: 48, dome: 512, hill: 4, cast: 1024, blades: 14, grass: .25, trees: 7000, treesFew: 400, treeRange: 1600, scale: 1, fov: 1, ratio: 1 },
    mid: { fine: 2, sheet: 1024, n: 96, cell: .125, levels: 12, skin: 1024, puff: 64, dome: 1024, hill: 2, cast: 1024, blades: 20, grass: .45, trees: 12000, treesFew: 900, treeRange: 3600, scale: 1, fov: .6, ratio: 1 },
    high: { fine: 4, sheet: 2048, n: 256, cell: .0625, levels: 13, skin: 1024, puff: 96, dome: 2048, hill: 1, cast: 2048, blades: 48, grass: 1, trees: 12000, treesFew: 2400, treeRange: 7000, scale: 1, fov: 0, ratio: 1.5 } }[id] || {}; t.id = id;
  /* a headset whose last visit with this very build broke off while the land was being laid out is given less to carry */
  { const s = note.stops[0]; if (id === 'solo' && s && s.loading && s.build === BL.stamp && Date.now() - s.when < 864e5) Object.assign(t, { skin: 512, scale: .8, view: 1, light: 1 }); }
  if (BL.q.get('scale')) t.scale = +BL.q.get('scale'); for (const kv of (BL.q.get('tier') || '').split(',').filter(Boolean)) { const [k, v] = kv.split(':'); if (k in t && k !== 'id') t[k] = +v; } return t;     /* ?tier=sheet:1024,n:96 tries out single numbers */
};
BL.init = canvas => {
  BL.tier = BL.pickTier();
  const r = BL.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false, alpha: false, preserveDrawingBuffer: !!BL.q.get('shots') }); BL.gl = r.getContext(); BL.safeSums(BL.gl);
  /* some shaders read more than 16 pictures, part of them where the corners are placed and part where the points are coloured. The chip allows that. Three.js counts them together and would write a warning 13 times a frame, which costs half a millisecond */
  r.capabilities.maxTextures = BL.gl.getParameter(BL.gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS);
  /* a shader that does not compile leaves a hole in the world without a word: it is noted with the other faults */
  r.debug.onShaderError = (gl, p, vs, fs) => { const of = (s, k) => { const l = (gl.getShaderInfoLog(s) || '').trim(); if (!l) return ''; const m = /ERROR: \d+:(\d+)/.exec(l), src = gl.getShaderSource(s).split('\n'); return k + ': ' + l.split('\n')[0] + (m ? ' in: ' + (src[m[1] - 1] || '').trim().slice(0, 160) : ''); }; BL.fault('shader', new Error(of(vs, 'vertex') || of(fs, 'fragment') || gl.getProgramInfoLog(p) || 'link')); };
  BL.startEyes(BL.gl); BL.startKick(r); r.resetState(); r.setClearColor(0x0b0a09, 1); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.xr.enabled = true; r.xr.setReferenceSpaceType('local-floor'); r.xr.setFramebufferScaleFactor(BL.tier.scale); r.info.autoReset = false; r.sortObjects = true;
  press.init(); BL.size(); addEventListener('resize', BL.size); r.setAnimationLoop(BL.loop);
};
BL.size = () => { if (BL.xr) return; const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, BL.tier.ratio) * meter.flatR; BL.renderer.setPixelRatio(d); BL.renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };

/* ---------- the headset ----------
   How the pictures travel to the headset. A headset's own browser has a newer and faster way, the projection layer. Chrome and Edge
   on a PC offer it as well, but what is drawn there never arrives: the headset stays dark and says "This page isn't responding"
   (Chromium bugs 470685252 and 579302690), and Three.js takes the newer way wherever it is offered. So a PC is given the classic
   layer, which every browser carries. So is a headset whose last visit brought no picture. ?way=classic or ?way=layer forces one. */
BL.own = /Quest|OculusBrowser|Pico|Wolvic|Android/i.test(navigator.userAgent);
BL.pickWay = s => { const q = BL.q.get('way'); if (q) return q; let bad = false; try { bad = localStorage.getItem('bl:classic') === BL.stamp; } catch (e) { } return BL.own && !bad && (!s || !s.enabledFeatures || [...s.enabledFeatures].includes('layers')) ? 'layer' : 'classic'; };
/* Three.js looks at one thing only, whether the session has a list of layers. For the classic way it is not shown any */
const asClassic = s => Object.defineProperty(s, 'renderState', { configurable: true, get() { const r = Reflect.get(Object.getPrototypeOf(s), 'renderState', s); return { layers: undefined, baseLayer: r.baseLayer, depthNear: r.depthNear, depthFar: r.depthFar }; } });
BL.enter = async () => {
  const r = BL.renderer, s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: BL.pickWay() === 'layer' ? ['layers'] : [] });
  BL.xr = s; BL.way = BL.pickWay(s); BL.heads = 0; BL.since = performance.now(); BL.unseat(); r.xr.setFramebufferScaleFactor(BL.tier.scale);
  /* the headset's own picture needs no soft edges of its own when the eyes are drawn elsewhere first */
  const L0 = window.XRWebGLLayer; sized.on = false; if (BL.way === 'classic' && BL.sizeStart() && L0) window.XRWebGLLayer = function (a, b, o) { return new L0(a, b, Object.assign({}, o, { antialias: false })); };
  try { if (BL.way === 'classic') asClassic(s); await r.xr.setSession(s); } catch (e) { BL.xr = null; s.end().catch(() => { }); throw e; } finally { delete s.renderState; if (L0) window.XRWebGLLayer = L0; }
  /* the page's own picture is as large as both eyes now and nobody sees it: its memory goes back until the headset comes off */
  { const L = r.xr.getBaseLayer(), cv = r.domElement; if (L && (L.textureWidth || L.framebuffer)) cv.width = cv.height = 16; }
  r.xr.setFoveation(BL.tier.fov);
  /* the headset draws the page's picture once more, through its lenses, and is asked to keep the edges while it does (WebXR Layers: quality). ?crisp=0 leaves that away */
  { const L = r.xr.getBaseLayer(); if (L && 'quality' in L && BL.q.get('crisp') !== '0') try { L.quality = 'graphics-optimized'; } catch (e) { } BL.crisp = L && L.quality || ''; }
  meter.view = BL.tier.view || 1; meter.wait = SOLO ? 4 : 6; meter.slow = []; meter.turning = false; meter.bad = meter.good = meter.noHelp = 0; meter.locked = meter.noView = meter.noShed = false; meter.kind = meter.upKind = meter.avoid = ''; meter.need = SOLO ? 5 : 15; meter.from = meter.shedAt = meter.viewOff = meter.shedOff = 0; meter.offFor = 45000; meter.home = BL.tier.view || 1; meter.px = undefined; meter.on_ = 0; meter.hold = meter.holdAt = 0; meter.holdFor = 20000; meter.upFrom = 1; meter.fov = BL.tier.fov; meter.busy = false; meter.upAt = -1e9; meter.pace = 0; meter.n = meter.i = 0;
  { const rs = r.xr.getReferenceSpace(); if (rs && rs.addEventListener) rs.addEventListener('reset', () => BL.unseat()); }
  if (s.updateTargetFrameRate && s.supportedFrameRates && [...s.supportedFrameRates].includes(72)) s.updateTargetFrameRate(+BL.q.get('hz') || 72).catch(() => { });
  me.yaw += flat.yaw; flat.yaw = 0; flat.pitch = 0;
  /* The headset's own menu is open, or the headset is off the head: the world holds its breath (BL.asleep), the hands count for nothing, and it is quiet until you are back */
  s.addEventListener('visibilitychange', () => { BL.earSleep(BL.asleep()); meter.last = 0; if (BL.asleep() && BL.ready) BL.keep(); }); s.addEventListener('selectstart', () => { if (BL.ready) BL.tune(); });
  s.addEventListener('end', () => { if (BL.way === 'layer' && !BL.heads && performance.now() - BL.since > 5000) { try { localStorage.setItem('bl:classic', BL.stamp); } catch (e) { } } me.yaw += head.yaw; BL.xr = null; BL.sizeEnd(); sized.on = false; BL.diary && BL.diary(true); BL.unseat(); BL.size(); BL.keep(); BL.earSleep(document.hidden); BL.page && BL.page('left'); });
  BL.page && BL.page('entered'); return s;
};
/* 'visible-blurred' is the headset's word for its menu lying over the game, and then no hands reach the page. If hands do reach it for two seconds, there is no menu, and that headset says so by mistake: it is not believed again */
let tugged = 0; BL.asleep = () => { const s = BL.xr, v = s && s.visibilityState; return !!v && v !== 'visible' && !(v === 'visible-blurred' && s.blMistaken); };
const tugs = dt => { const s = BL.xr; if (s.visibilityState !== 'visible-blurred') { tugged = 0; return; } let on = false; for (const q of s.inputSources) { const g = q.gamepad; if (g && (g.buttons.some(b => b.pressed) || g.axes.some(a => Math.abs(a) > .4))) on = true; } tugged = on ? tugged + dt : Math.max(0, tugged - dt); if (tugged > 2) { s.blMistaken = true; tugged = 0; BL.earSleep(false); } };

/* ---------- what the keys and buttons ask for ---------- */
BL.commands = dt => { const h = inp.hit;
  if (inp.time) { if (inp.days) BL.passDays(inp.time * dt * 24); else BL.setTime(sky.hours + inp.time * dt * 2.2); BL.say(BL.clock(), 2.2); } if (h.season) BL.nextSeason();
  if (h.pause) { sky.paused = !sky.paused; BL.say((sky.paused ? 'Time stands still: ' : 'Time runs again: ') + BL.clock(), 3); }
  if (h.size) { const ids = Object.keys(SIZES); BL.setSize(ids[(ids.indexOf(me.size) + 1) % ids.length]); BL.say(SIZES[me.size].name, 3.5); }
  if (h.place) BL.goPlace(h.place - 1); if (h.next && me.veil < .55) BL.goPlace(me.place + 1);     /* pressed in a hurry it is one place, not five: each is a whole land laid out anew */
  if (h.nums) meter.on = !meter.on; if (h.rec && meter.on && !meter.rec) BL.record();
  if (h.music && BL.music) BL.music(); if (h.comfort) { me.comfort = !me.comfort; try { localStorage.setItem('bl:comfort', me.comfort ? '1' : '0'); } catch (e) { } BL.say(me.comfort ? 'Halo while moving: on' : 'Halo while moving: off', 3); }
};
/* where you were is kept, so the next visit goes on from there */
BL.keep = () => { if (BL.apart) return; try { localStorage.setItem('bl:at', JSON.stringify({ v: 2, x: +me.x.toFixed(1), z: +me.z.toFixed(1), yaw: +((me.yaw + head.yaw) / DEG).toFixed(1), hours: +sky.hours.toFixed(3), doy: sky.doy, paused: sky.paused, size: me.size, walked: Math.round(me.walked), build: BL.stamp, when: new Date().toISOString().slice(0, 16), in: BL.xr ? 1 : 0 })); } catch (e) { } };

/* ---------- the loop ---------- */
let lastT = 0, keptAt = 0; const hp = new V3(), hq = new Q4();
/* the headset's beat, read off the times it gives its pictures; at half pace nothing is learned, and what was known stays */
const BEATS = [60, 72, 80, 90, 120], beat = BL.beat = { gaps: new Float32Array(48), i: 0, n: 0, hz: 0 };
const beatIn = g => { if (!(g > .004 && g < .05)) return; beat.gaps[beat.i] = g; beat.i = (beat.i + 1) % 48; if (++beat.n % 24 || beat.n < 48) return; const m = 1 / Array.from(beat.gaps).sort((a, b) => a - b)[14]; let b = 0; for (const h of BEATS) if (Math.abs(h - m) < Math.abs(b - m)) b = h; if (Math.abs(b - m) < b * .05) beat.hz = b; };
BL.loop = (t, xf) => { const dt = Math.min(Math.max((t - lastT) / 1000, 0), .1); if (xf) beatIn((t - lastT) / 1000); lastT = t; if (!BL.ready) { if (xf && BL.xr) BL.waitDraw(t, xf); return; } if (BL.hold) return; try { const off = BL.asleep(); if (off) tugs(dt); BL.tick(off ? 0 : dt, xf, off); } catch (e) { BL.fault('frame', e); BL.mend(); } };
/* Three.js asks for the next frame after this one has come back, so an error in here would stop the headset for good. It is noted and the next frame has another try. */
BL.fault = (where, e) => { const s = where + ': ' + String(e && e.message || e).trim().slice(0, 300); if (BL.faults.includes(s)) return; BL.faults.push(s); console.error(where, e); BL.pageLog && BL.pageLog(); };
BL.mend = () => { press.on = false; duoOut(); BL.renderer.resetState(); BL.renderer.xr.enabled = true; chip.q = null; casts.on = BL.faults.length < 3 && casts.on; };
BL.tick = (dt, xf = null, off = false) => {
  const r = BL.renderer; if (meter.resize) { meter.resize = false; BL.size(); }     /* before the frame is drawn: a canvas that changes its size is wiped */
  BL.t0 = performance.now(); BL.frameN++; BL.now += dt; r.info.reset(); let xh = null; const eyeRT = r.getRenderTarget();
  if (xf) { const pose = xf.getViewerPose(r.xr.getReferenceSpace()); if (pose) { BL.heads++; BL.sharpen(pose); _m.fromArray(pose.transform.matrix).decompose(hp, hq, _s); if (!BL.seated()) BL.recentre(hp, hq); xh = { p: hp, q: hq }; } }
  if (off || PR) { inp.mx = inp.mz = inp.time = 0; inp.run = inp.slow = inp.stand = inp.days = false; inp.hit = {}; } else { BL.input(); BL.menuTake(xf); tour.take(); BL.commands(dt); tour.step(dt); } BL.playerStep(dt, xh); const still = PR && PR.still; if (!still) BL.skyStep(dt); U.uCamP.value.copy(eyeP);
  BL.groundStep(eyeP); if (!still) for (const f of BL.steps) f(dt); BL.signStep(dt);
  /* what the chip draws for itself comes before the eyes, never between them */
  /* In most scenes of the tour the page took 18 to 34 thousandths of a second for one single picture (Damon's run of January 2, 2027). At a desk the dearest picture by far is the one on which something is found: the find, its sign, and a picture of it for the field book,
     which is one more look at the whole land (150 to 184 things drawn in place of 77 to 87), all at once. So in a headset the book's picture comes two pictures after the find, and on one that is alone nothing else is drawn for the land with that one */
  const anew = BL.anew, ask = album.asks[0], shot = BL.xr && ask && BL.frameN - (ask.seen = ask.seen || BL.frameN) < 2 ? null : album.due(off), rest = casts.rest = SOLO && !!shot && !anew; BL.anew = false; if (!shot) BL.chipOn();     /* a picture for the field book is drawn with this one (66_album.js): then the chip's clock would tell of that, not of the land */ press.begin(); /* A headset alone gets a little of everything with every picture, always about as much. Work that comes in lumps makes the picture it falls on late, however quick the others are; and while the clock was turned all of it was
     done anew each time, as after a leap to another place (Damon, December 30, 2026: "Changing the time of day tanked the frames"). Now turning asks twice as much of the clouds and the hills' shadows, no more */
  if (PR && PR.side && !anew); else if (SOLO && !anew) { const rush = sky.rush > 0; if (!rest) { if (BL.frameN % (rush ? 2 : 4) === 0) BL.skyPress(); BL.hillStep(false, rush ? .5 : .25); if (!rush || BL.frameN & 1) BL.sheetStep(eyeP, false); } BL.cloudStep(dt, false); }
  else { BL.skyPress(); BL.hillStep(anew || sky.rush > 0); BL.sheetStep(eyeP, anew); BL.cloudStep(dt, false); } BL.feetStep(); press.end(eyeRT); if (!(PR && PR.side)) BL.castStep(r, eyeP, eyeRT, anew); if (shot) album.shoot(r, eyeRT, shot); BL.kick();
  BL.eyes(); if (r.xr.isPresenting) { const A = r.xr.getCamera(); r.xr.updateCamera(cam); r.xr.cameraAutoUpdate = false; try { BL.headDraw(A, eyeRT, () => r.render(BL.scene, cam)); } finally { r.xr.cameraAutoUpdate = true; } } else r.render(BL.scene, cam);
  BL.chipOff(); BL.drawn.calls = r.info.render.calls; BL.drawn.tris = r.info.render.triangles; album.step();
  if (off) meter.last = 0; else BL.stats(dt, xf); inp.hit = {}; if (BL.now - keptAt > 5) { keptAt = BL.now; BL.keep(); } BL.jotStep(); if (PR && !off) PR.tick();
};

/* ---------- start ---------- */
(async () => {
  let slowNote = 0; const cv = document.getElementById('c'), say = t => { BL.loading = t; BL.waitAt(t); BL.pageStep && BL.pageStep(); const n = performance.now(), p = BL.jot(t, { loading: 1 }).then(() => { if (performance.now() - n > 80) slowNote++; }); return slowNote > 2 ? null : p; };     /* written before the step begins, unless the disk is slow */ await BL.openNote(); BL.pageLog && BL.pageLog();
  if (BL.q.get('sessions') !== null) { BL.dead = 'Only the numbers of the last visits. The land is not loaded.'; BL.sessions && BL.sessions(); return; }
  /* is there a headset? Only then are the shaders made for two eyes at once */
  try { BL.hasHead = !!(navigator.xr && await Promise.race([navigator.xr.isSessionSupported('immersive-vr'), new Promise(ok => setTimeout(() => ok(false), 2500))])); } catch (e) { BL.hasHead = false; }
  try { BL.init(cv); } catch (e) { console.error(e); BL.dead = 'This browser cannot draw 3D (WebGL 2). Open the page in Chrome or Edge on a PC with its graphics acceleration on, or in the Quest browser.'; BL.pageStep && BL.pageStep(); return; }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); BL.dead = 'The graphics chip ran out of memory or was reset. Please load the page again.'; BL.jot('the graphics chip was lost', { loading: BL.ready ? 0 : 1 }); if (BL.xr) BL.xr.end().catch(() => { }); });
  BL.open = true; if (BL.asApp()) BL.goIn(true);     /* as a package it starts in the headset, and waits there */
  try {
    say('Reading the map'); await BL.loadWorld(say); BL.glsl(); const scene = BL.scene = new THREE.Scene(); scene.add(rig); await say('Lighting the sky'); await BL.breath(); await BL.initSky(scene); BL.initShade();
    say('Raising the ground'); await BL.initGround(scene, say); for (const [t, f] of BL.stages) { await say(t); await BL.breath(); await f(scene); }
    /* where and when: the address line, or where you last were, or the foot of the green trail on a May evening */
    const q = BL.q; let at = null; try { at = JSON.parse(localStorage.getItem('bl:at') || 'null'); if (at && at.v !== 2) { at = null; localStorage.removeItem('bl:size'); } } catch (e) { } if (BL.apart || q.get('place') || q.get('at')) at = null;
    try { const s = q.get('size') || (at && at.size) || (BL.apart ? 'hare' : localStorage.getItem('bl:size')); if (s) BL.setSize(s, true); } catch (e) { } me.S = SIZES[me.size].eye / head.H;
    if (q.get('t')) sky.hours = +q.get('t'); else if (at) { sky.hours = at.hours; sky.doy = at.doy; sky.paused = !!at.paused; } if (q.get('day')) sky.doy = +q.get('day'); if (q.get('rate')) sky.rate = +q.get('rate'); if (q.get('cloud')) sky.cloud = +q.get('cloud');
    if (q.get('at')) { const a = q.get('at').split(',').map(Number); BL.goTo(a[0], a[1], a[2] || 0); } else if (at) { BL.goTo(at.x, at.z, at.yaw); me.walked = at.walked || 0; } else { const i = (+q.get('place') || 1) - 1, p = W.places[i] || W.places[0]; me.place = i; BL.goTo(p.x, p.z, p.yaw); }
    if (q.get('yaw')) me.yaw = +q.get('yaw') * DEG; if (q.get('pitch')) flat.pitch = +q.get('pitch') * DEG;
    try { const o = JSON.parse(localStorage.getItem('bl:shed') || 'null'); if (o && o.tier === BL.tier.id && o.build === BL.stamp && o.n > 0 && !q.get('fresh')) { meter.shed = Math.min(3, o.n | 0); BL.shed(meter.shed); } } catch (e) { } if (q.get('shed')) { meter.shed = +q.get('shed'); BL.shed(meter.shed); }
    BL.bindLook(cv); BL.playerStep(0, null); BL.skyStep(0); U.uCamP.value.copy(eyeP); BL.groundStep(eyeP);
    await say('Mixing the colours'); await mixed(); await say('Warming up'); await BL.settleSoft(); if (!BL.xr) BL.eyes(); await BL.waitOver();
  } catch (e) { console.error(e); BL.dead = 'The map could not be opened: ' + (e && e.message || e); BL.pageStep && BL.pageStep(); /* whoever waits inside reads it there first, and then on the page */ if (BL.xr) setTimeout(() => { if (BL.xr) BL.xr.end().catch(() => { }); }, 6000); return; }
  BL.loading = ''; BL.ready = true; if (BL.q.get('hold')) BL.hold = true; if (BL.xr) { me.veil = 1.1; BL.anew = true; BL.tune(); } BL.pageStep && BL.pageStep();
})();
/* Every shader is given to the chip's driver now, a few at a time, and waited for beside the page. Before, they were all asked for at once with the first picture, and the page stood still until the last was done */
/* On a headset alone every shader of the eyes and of the light's pictures looks its noise up among the written-down dice (GLSL.dice) in place of reckoning it: as far as 512 squares from the middle the very same numbers, farther out others just like them.
   One look where there were some sixty steps, and grass asks for noise six times at every corner */
const written = () => { if (!SOLO) return; const old = GLSL.noise.slice(GLSL.noise.indexOf('float vnoise(')), met = new Set(); for (const sc of [BL.scene, casts.scene]) sc.traverse(o => { for (const m of o.mats || [o.material]) { if (!m || !m.isShaderMaterial || met.has(m)) continue; met.add(m); for (const k of ['vertexShader', 'fragmentShader']) { const t = m[k]; if (!t.includes(old)) continue; m[k] = t.replace(old, 'uniform highp sampler2D tDice; float vnoise(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return textureLod(tDice, (i + f + .5) / 1024., 0.).r; }').replace(/(uniform highp sampler2D tDice;[^]*?)uniform highp sampler2D tDice;/, '$1'); m.needsUpdate = true; } m.uniforms.tDice = U.tDice; } }); };
/* The first time a thing is drawn the page asks the chip's driver, five questions one after the other, whether its shader came out well and where its numbers go, and stands still until the driver has answered. In seventy scenes of the tour that happened sixty-five times, in seventeen
   of them, mostly in the dark between two scenes or while the picture opens; and the ground's shaders for water and for snow, rain and floods were not even begun before the first drop fell. All of it is done here now, while the page loads (counted January 2, 2027: none left) */
async function mixed() { written(); if (PR) await PR.twins(); const r = BL.renderer, met = new Set(); let t = performance.now(); const rest = async () => { if (performance.now() - t > 14) { await BL.breath(); t = performance.now(); } }, mix = (o, sc) => { try { r.compile(o, cam, sc); } catch (e) { BL.fault('warm-up', e); } };
  for (const sc of [BL.scene, casts.scene]) { const L = []; sc.traverse(o => { if (o.material && !met.has(o.material)) { met.add(o.material); L.push(o); } }); for (const o of L) { mix(o, sc); await rest(); } }
  for (const l of ground.rings) { const o = l.ms[0], k = o.material; for (const m of l.mats) { if (!m || met.has(m)) continue;     /* the ground makes some of its shaders only when they are needed */ met.add(m); o.material = m; mix(o, BL.scene); o.material = k; await rest(); } }
  const t0 = performance.now(), made = m => r.properties.get(m).currentProgram; for (const m of met) { const p = made(m); while (p && p.isReady && !p.isReady() && performance.now() - t0 < 45000) await new Promise(ok => setTimeout(ok, 12)); }
  for (const m of met) { const p = made(m); if (!p || !p.getUniforms) continue; p.getUniforms(); p.getAttributes(); await rest(); } }
addEventListener('pagehide', () => { if (BL.ready) BL.keep(); });
/* everything round you made ready at once: at the start, and whenever a test asks */
const rounds = () => [...BL.steps.map(f => () => f(0, true)), ...[() => BL.skyPress(), () => BL.hillStep(true), () => BL.cloudStep(0, true), () => BL.sheetStep(eyeP, true), () => BL.feetStep()].map(f => () => { press.begin(); f(); press.end(null); }), () => BL.castStep(BL.renderer, eyeP, null, true)];
BL.settle = () => { for (const f of rounds()) f(); BL.anew = false; };
/* the same with a breath here and there, while the page is still loading */
BL.settleSoft = async () => { let t = performance.now(); for (const f of rounds()) { f(); if (performance.now() - t > 14) { await BL.breath(); t = performance.now(); } } BL.anew = false; };
