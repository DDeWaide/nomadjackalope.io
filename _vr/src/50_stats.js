/* ---------- What the headset really does, and the hand that keeps it smooth ----------
   Left stick pressed: the numbers. Trigger on the plate: record one minute. The last recordings also stand on the front page. */
const meter = { on: false, sized: 0, ring: new Float32Array(216), i: 0, n: 0, cpu: 0, show: 0, rate: 72, rec: null, log: [], good: 0, wait: 6, bad: 0, frames: 0 };
VR.level = 0;                                    /* 0 all of it, 1 to 3: what is left out when frames are missed */
try { meter.log = JSON.parse(localStorage.getItem('vr:log') || '[]'); } catch (e) { }
const steps = [
  { fov: 0, every: 0, flakes: 1, size: 1, name: 'full' },
  { fov: .25, every: 1, flakes: .7, size: .92, name: 'one step down' },
  { fov: .5, every: 2, flakes: .45, size: .84, name: 'two steps down' },
  { fov: 1, every: 3, flakes: .25, size: .74, name: 'three steps down' }];
/* Part of the picture's area can be left unused from one frame to the next, which is the gentlest way to save time. Not every
   browser does it. Where it does not, the next visit starts with a smaller picture. The step is remembered either way. */
VR.sharp = 1; let sizeNow = 1, sizeWas = 0, sizeWorks = null, stepWas = 0;
try { const o = JSON.parse(localStorage.getItem('vr:pace') || 'null'); if (o && o.tier === VR.pickTier().id) { VR.sharp = vrClamp(+o.sharp || 1, .7, 1); stepWas = vrClamp(o.level | 0, 0, 3); } } catch (e) { }
VR.sharpen = pose => { const want = steps[VR.level].size; if (want === 1 && sizeNow === 1) { const c = VR.renderer.xr.getCamera().cameras[0]; if (c && c.viewport) sizeWas = c.viewport.z; return; } sizeNow = want; for (const v of pose.views) v.requestViewportScale && v.requestViewportScale(want); const c = VR.renderer.xr.getCamera().cameras[0]; if (want < 1 && sizeWas && c && c.viewport && ++meter.sized > 10) { sizeWorks = c.viewport.z < sizeWas * .97; } };
VR.keepLevel = () => { try { if (!sizeWorks && VR.level >= 2) VR.sharp = Math.max(.7, VR.sharp * .87); else if (VR.level === 0 && meter.good >= 60) VR.sharp = Math.min(1, VR.sharp * 1.07); localStorage.setItem('vr:pace', JSON.stringify({ tier: VR.tier.id, level: VR.level, sharp: +VR.sharp.toFixed(3) })); stepWas = VR.level; } catch (e) { } };
VR.setLevel = n => { VR.level = n; const s = steps[n], T0 = VR.tier; T0.every0 = T0.every0 || T0.every; T0.every = T0.every0 + s.every; VR.flakes = s.flakes; if (VR.xr) VR.renderer.xr.setFoveation(Math.min(1, T0.fov + s.fov)); };
VR.startPace = () => { if (stepWas > VR.level) VR.setLevel(stepWas); stepWas = 0; meter.wait = 6; meter.good = 0; meter.once = 0; };
VR.flakes = 1;
const pct = (a, p) => a.length ? a[Math.min(a.length - 1, a.length * p | 0)] : 0;
function meterSum(list) { const a = Float32Array.from(list).sort(), s = a.reduce((x, y) => x + y, 0), step = 1000 / meter.rate; let miss = 0; for (const v of a) miss += Math.max(0, Math.round(v / step) - 1); return { fps: a.length ? 1000 * a.length / s : 0, p95: pct(a, .95), worst: a.length ? a[a.length - 1] : 0, miss: a.length ? 100 * miss / (a.length + miss) : 0 }; }
VR.stats = (dt, xf) => {
  const now = performance.now(), gap = meter.last ? now - meter.last : 0; meter.last = now; meter.cpu += ((now - (VR.t0 || now)) - meter.cpu) * .05; if (!xf || gap <= 0 || gap > 1000) return; const s = VR.xr; if (s && s.frameRate) meter.rate = s.frameRate;
  meter.ring[meter.i] = gap; meter.i = (meter.i + 1) % meter.ring.length; meter.n = Math.min(meter.n + 1, meter.ring.length); meter.frames++; const inf = VR.renderer.info.render;
  if (meter.rec) { const r = meter.rec; r.g.push(gap); r.cpu += now - VR.t0; r.calls = Math.max(r.calls, inf.calls); r.tris = Math.max(r.tris, inf.triangles); if (now - r.t > 60000) VR.recordEnd(); }
  /* the governor looks at whole seconds of play, never at a loading hitch */
  if (VR.mode === 'play' && meter.frames % Math.round(meter.rate * 2) === 0) { const q = meterSum(Array.from(meter.ring.subarray(0, meter.n)).slice(-Math.round(meter.rate * 2))); if (meter.wait > 0) meter.wait -= 2; else if (q.miss > 7) { meter.good = 0; if (++meter.bad >= 2 && VR.level < 3 && !VR.q.get('hold')) { meter.bad = 0; meter.wait = 6; VR.setLevel(VR.level + 1); } } else { meter.bad = 0; if (q.miss < 1) meter.good += 2; if (meter.good >= 40 && VR.level > 0 && !meter.once) { meter.once = 1; meter.good = 0; meter.wait = 6; VR.setLevel(VR.level - 1); } } }
};
VR.record = () => { meter.rec = { t: performance.now(), g: [], cpu: 0, calls: 0, tris: 0, game: VR.cur ? VR.cur.id : 'chest' }; };
VR.recordEnd = () => { const r = meter.rec, q = meterSum(r.g); meter.rec = null; const L = VR.renderer.xr.getBaseLayer && VR.renderer.xr.getBaseLayer(), o = { game: r.game, build: VR.stamp, when: new Date().toISOString().slice(0, 16), rate: meter.rate, fps: +q.fps.toFixed(1), p95: +q.p95.toFixed(1), worst: +q.worst.toFixed(1), missed: +q.miss.toFixed(2), cpu: +(r.cpu / Math.max(1, r.g.length)).toFixed(2), calls: r.calls, tris: r.tris, tier: VR.tier.id, level: VR.level, scale: VR.tier.scale, size: steps[VR.level].size, sizeWorks, sharp: VR.sharp, gauge: VR.gaugeInfo, packed: VR.packInfo.form, eye: L ? (L.framebufferWidth || L.textureWidth || 0) + 'x' + (L.framebufferHeight || L.textureHeight || 0) : '', clip: !!VR.clipHW, ua: navigator.userAgent.replace(/^.*?\((.*?)\).*?(OculusBrowser\/[\d.]+)?.*$/, '$1 $2').slice(0, 90) };
  meter.log.unshift(o); meter.log.length = Math.min(meter.log.length, 6); try { localStorage.setItem('vr:log', JSON.stringify(meter.log)); } catch (e) { } VR.pageLog && VR.pageLog(); VR.buzz(.6, 120, true); };
VR.statsDraw = dt => {
  ui.stats.show(meter.on, dt, 9); if (!meter.on) return; meter.show -= dt; if (meter.show > 0) return; meter.show = .5; const inf = VR.renderer.info.render, q = meterSum(Array.from(meter.ring.subarray(0, meter.n))), sh = VR.shadowInfo || { calls: 0 }, L = VR.renderer.xr.getBaseLayer && VR.renderer.xr.getBaseLayer(); const k = UIK.host, rec = meter.rec, last = meter.log[0]; const calls = inf.calls, tris = inf.triangles;
  ui.stats.draw(String(VR.frameN), (g, W, H) => { plaque(g, 5, 5, W - 10, H - 10, 26, k, { lw: 7 }); const row = (y, a, b, c) => { words(g, a, W * .07, H * y, F_(k, H * .072, 0), k.dim); words(g, b, W * .93, H * y, F_(k, H * .078, 0), c || k.ink, { al: 'right', max: W * .56 }); };
    words(g, `${q.fps.toFixed(0)} of ${meter.rate}`, W * .07, H * .15, F_(k, H * .16, 1), q.miss < 1 ? '#a6e39a' : q.miss < 5 ? k.gold : '#ff8a6a'); words(g, 'frames a second', W * .93, H * .16, F_(k, H * .07, 0, 1), k.dim, { al: 'right' }); row(.30, 'Missed', q.miss.toFixed(1) + ' %', q.miss < 1 ? '#a6e39a' : '#ff8a6a'); row(.39, 'Slowest frame', q.worst.toFixed(1) + ' ms'); row(.48, 'My work a frame', meter.cpu.toFixed(1) + ' ms'); row(.57, 'Draw calls', calls + (sh.calls ? ` (${sh.calls} shadow)` : '')); row(.66, 'Triangles', Math.round(tris / 1000) + ' k'); row(.75, 'Quality', VR.tier.id + ', ' + steps[VR.level].name + (sizeWorks || VR.sharp < 1 ? ', ' + Math.round((sizeWorks ? steps[VR.level].size : 1) * VR.sharp * 100) + ' %' : ''));
    words(g, rec ? `Recording: ${Math.max(0, 60 - (performance.now() - rec.t) / 1000 | 0)}` : last ? `Last minute: ${last.fps} a second, ${last.missed} % missed` : 'Trigger here: record one minute', W / 2, H * .875, F_(k, H * .072, 0, 1), rec ? '#ff8a6a' : k.gold, { al: 'center', max: W * .88 }); words(g, 'build ' + VR.stamp, W / 2, H * .945, F_(k, H * .045, 0), k.dim, { al: 'center' }); }); };

/* ---------- How fast is this headset? ----------
   While it is still in his hands, each game's first view is drawn a few times at the size of one eye, large and small, and timed.
   That tells how much of a frame goes into pixels, and so how sharp the picture may be. The figures also stand in the record:
   for each game the milliseconds an eye takes whatever its size, and those its pixels take at the browser's own size (1680 by 1760). */
VR.gaugeInfo = {};
VR.gauge = id => {
  const g = VR.games[id]; if (!g || !VR.state[id].ok || VR.xr || VR.hold || VR.cur || VR.mode !== 'doors' || !Rm || VR.q.get('warm') === '0') return;
  const r = VR.renderer, keep = { ...flatHead }, asp = vrCam.aspect, W = 1680, H = 1760, px = new Uint8Array(4), rts = [1, .5].map(k => new THREE.WebGLRenderTarget(W * k, H * k, { samples: 4 }));
  try {
    VR.cur = g; VR.stage = true; VR.mode = 'gauge'; opening.t = opening.want = 1; if (g.sky) Rm.sky.forEach(m => { m.material = VR.raw(g.sky()); }); Object.assign(flatHead, { x: 0, y: .62, z: .92, tx: 0, ty: .02, tz: 0, fov: 98, up: 0, lk: 0 }); vrCam.aspect = W / H;
    r.setRenderTarget(rts[0]); VR.tick(.001); const sc = g.scene(), draw = (rt, n) => { const t = performance.now(); for (let i = 0; i < n; i++) { r.setRenderTarget(rt); r.shadowMap.needsUpdate = false; VR.eyes = true; VR.lookId = id; VR.clipOn(true); r.render(sc, vrCam); VR.clipOn(false); VR.eyes = false; } r.readRenderTargetPixels(rt, 0, 0, 1, 1, px); return performance.now() - t; };
    draw(rts[0], 1); if (draw(rts[0], 1) > 300) VR.gaugeInfo[id] = null; else { const per = rt => { draw(rt, 2); return Math.max(0, (Math.min(draw(rt, 8), draw(rt, 8)) - Math.min(draw(rt, 2), draw(rt, 2))) / 6); }, big = per(rts[0]), small = per(rts[1]), p = Math.max(0, (big - small) / .75); VR.gaugeInfo[id] = [+Math.max(0, big - p).toFixed(2), +p.toFixed(2)]; }
  } catch (e) { console.warn('gauge', e && e.message || e); VR.eyes = false; VR.clipOn(false); }
  VR.cur = null; VR.stage = false; VR.mode = 'doors'; opening.t = opening.want = 0; Rm.open(0); Rm.sky.forEach((m, i) => { m.material = VR.skyDef[i]; }); Object.assign(flatHead, keep); vrCam.aspect = asp; r.setRenderTarget(null); rts.forEach(t => t.dispose()); seen.scene = null;
  /* an eye has about 5.7 of a frame's 13.9 milliseconds; the chip runs a little slower outside the headset's own mode; the trip costs a fifth
     more than the first view; and the edges of the lenses get fewer pixels */
  if (/Quest/i.test(navigator.userAgent)) { VR.tier.scale0 = VR.tier.scale0 || VR.tier.scale; let s = VR.tier.scale0; for (const k in VR.gaugeInfo) { const q = VR.gaugeInfo[k]; if (q && q[1] > .2) s = Math.min(s, Math.sqrt(Math.max(.1, 6.5 - q[0]) / (q[1] * 1.2 * .8))); } VR.tier.scale = Math.max(.85, Math.round(s * 20) / 20); }
};

/* ---------- The miniature seen from straight above, small: what the kaleidoscope on the walls is made of ---------- */
let snapRT = null, snapCam = null, snapOK = 0;
VR.offscreen = () => {
  const g = VR.cur, h = VR.hudNow; VR.snapT = snapOK ? snapRT.texture : null; if (!g || !VR.stage || !h || !(h.k > .04) || VR.ar || VR.tier.id === 'low') return; if (snapOK && (VR.level > 0 || VR.frameN - snapOK < 24)) return;
  if (!snapRT) { snapRT = new THREE.WebGLRenderTarget(256, 256, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); snapRT.texture.colorSpace = THREE.LinearSRGBColorSpace; snapCam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 100); snapCam.rotation.x = -Math.PI / 2; }
  const r = VR.renderer, S = VR.S, sc = g.scene(); if (rig.parent !== sc) return; if (snapCam.parent !== rig) rig.add(snapCam); snapCam.left = snapCam.bottom = -.46 * S; snapCam.right = snapCam.top = .46 * S; snapCam.near = .02 * S; snapCam.far = 1.1 * S; snapCam.position.set(0, .8 * S, 0); snapCam.updateProjectionMatrix(); rigS.visible = false; const id = VR.lookId; VR.lookId = g.id; VR.eyes = true; r.shadowMap.needsUpdate = false; const c0 = r.info.render.calls;
  r.setRenderTarget(snapRT); r.setClearColor(0x000000, 1); r.clear(); r.render(sc, snapCam); r.setRenderTarget(null); VR.eyes = false; VR.lookId = id; rigS.visible = true; snapOK = VR.frameN; VR.snapT = snapRT.texture; VR.snapCalls = r.info.render.calls - c0;
};
