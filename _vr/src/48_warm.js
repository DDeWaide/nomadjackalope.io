/* ---------- Before the first look: every shader compiled and every picture sent to the chip ----------
   The first time something is drawn the headset would stop for it. So everything in a game's worlds is prepared while the title
   pictures still say "packing". Shaders come first and take longest: the driver gets all of them at once and works on them beside
   the page. When they are done, each thing is drawn once, very small, in helpings short enough that the page never stands still. */
VR.breath = () => new Promise(ok => setTimeout(ok, 0)); VR.nap = ms => new Promise(ok => setTimeout(ok, ms));
/* runs f with the renderer set as it is for the eyes, but aimed at a tiny picture, and puts everything back. Thin: only the things of this helping throw a shadow */
const aside = (id, rt, f) => { const r = VR.renderer, eyes = VR.eyes, was = VR.lookId, xr = r.xr.enabled, tgt = r.getRenderTarget(), sm = r.shadowMap, need = sm.needsUpdate, kind = sm.type; VR.eyes = true; VR.lookId = id; r.xr.enabled = false; if (VR.facade && VR.facade[id]) sm.type = VR.facade[id].keep.type; if (mv.on) VR.viewsTiny(); else r.setRenderTarget(rt); VR.thin = true; try { f(r); } catch (e) { VR.fault('warm-up', e); } VR.thin = false; r.setRenderTarget(tgt); r.xr.enabled = xr; sm.needsUpdate = need; sm.type = kind; VR.eyes = eyes; VR.lookId = was; };
VR.brew = async (id, sc, list, lights, cam, rt, tell) => {
  for (let i = 0; i < list.length; i += 6) { const part = list.slice(i, i + 6); aside(id, rt, r => { for (const l of lights) l.layers.enable(11); r.compile({ traverse: f => part.forEach(f), traverseVisible() { } }, cam, sc); for (const l of lights) l.layers.disable(11); }); await VR.breath(); }
  const P = VR.renderer.info.programs, t0 = performance.now(), left = () => P.reduce((n, p) => n + (p.isReady() ? 0 : 1), 0), all = left(); let n = all; while (n && performance.now() - t0 < 90000) { tell && tell(1 - n / all); await VR.nap(40); n = left(); }
};
VR.warmGame = async (g, tell) => {
  const r = VR.renderer, rt = new THREE.WebGLRenderTarget(64, 64, { samples: 4 }), cam = new THREE.PerspectiveCamera(60, 1, 1, 4000); cam.layers.set(11); cam.position.set(0, 40, 60); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  const steps = g.warm ? g.warm() : [{}], was = new Map(), say = (n, f) => tell && tell((n + f) / steps.length); let n = 0;
  for (const st of steps) {
    st.go && st.go(); await VR.breath(); const sc = g.scene(), L = [], O = [], more = st.extra ? await st.extra() : []; if (!n && g.sky && Rm && Rm.sky[1]) { const q = new THREE.Mesh(Rm.sky[1].geometry, VR.raw(g.sky())); more.push(q); } if (!n && wing[0]) more.push(new THREE.Mesh(wing[0].mesh.geometry, wing[0].mat)); /* the plates hang in every world too */ const home = more.map(o => o.parent); more.forEach(o => sc.add(o));
    if (!st.last) sc.traverse(o => { if (o.isLight) { L.push(o); return; } if (!(o.isMesh || o.isPoints || o.isLine) || !o.material) return; const mk = o.userData.vkL === undefined ? o.layers.mask : o.userData.vkL; if (!(mk & 1025)) return; let p = o; while (p && p !== rigS) p = p.parent; if (p) return; const k = was.get(o); if (k && k.has(sc)) return; if (!k) was.set(o, new Set([sc])); else k.add(sc); O.push(o); });
    await VR.brew(g.id, sc, O, L, cam, rt, f => say(n, f * .7));
    for (let i = 0, size = 3; i < O.length;) {
      const part = O.slice(i, i + size), up = [], cull = part.map(o => o.frustumCulled), t0 = performance.now();
      for (const l of L) l.layers.enable(11); for (const o of part) { o.layers.enable(11); o.frustumCulled = false; let p = o; while (p) { if (!p.visible) { up.push(p); p.visible = true; } p = p.parent; } }
      aside(g.id, rt, r => { r.shadowMap.needsUpdate = true; r.render(sc, cam); });
      for (const o of up) o.visible = false; part.forEach((o, k) => { o.layers.disable(11); o.frustumCulled = cull[k]; }); for (const l of L) l.layers.disable(11);
      i += part.length; { const ms = performance.now() - t0; size = ms > 24 ? Math.max(1, size >> 1) : ms < 9 ? Math.min(24, size * 2) : size; } say(n, .7 + .3 * i / O.length); await VR.breath();
    }
    more.forEach((o, i) => { o.removeFromParent(); if (home[i]) home[i].add(o); }); n++;
  }
  rt.dispose();
};
/* Three.js looks a shader up by a long name each time one material goes from a crowd to a single thing or to a figure with bones,
   and that costs the headset's processor more than the drawing. So each kind of thing gets its own twin of the material, sharing its colours. */
VR.twin = (m, t) => { const kept = m.__twins || (m.__twins = {}); if (t && kept[t]) return kept[t]; const c = m.clone(); if (t) kept[t] = c; c.__twins = kept; for (const k in m) { const v = m[k]; if (v && typeof v === 'object' && (v.isColor || v.isTexture || v.isVector2)) c[k] = v; } c.onBeforeCompile = m.__obc || m.onBeforeCompile; if (m.__key) c.customProgramCacheKey = m.__key; c.userData = m.userData; c.name = m.name; return c; };
/* the shadows' own material goes the same way */
const shadeOf = {}, shadeFor = t => shadeOf[t] || (shadeOf[t] = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
VR.sortKinds = scenes => { const all = new Map(); for (const sc of scenes) sc.traverse(o => { const m = o.material; if (!o.isMesh || !m || Array.isArray(m) || m.isShaderMaterial || m.isMeshBasicMaterial || o.layers.mask === 512) return; const t = o.isSkinnedMesh ? 's' : o.isInstancedMesh ? (o.instanceColor ? 'c' : 'i') : 'p'; if (t !== 'p' && o.castShadow && !o.customDepthMaterial && !m.alphaTest && !m.alphaMap && !m.displacementMap) o.customDepthMaterial = shadeFor(t); let k = all.get(m); if (!k) all.set(m, k = {}); (k[t] = k[t] || []).push(o); }); let n = 0; for (const [m, k] of all) ['s', 'p', 'i', 'c'].filter(t => k[t]).slice(1).forEach(t => { const c = VR.twin(m, t); n++; for (const o of k[t]) o.material = c; }); return n; };
/* things that never move need no new matrix every frame */
VR.still = (sc, more = () => false) => { sc.matrixAutoUpdate = false; sc.updateMatrixWorld(true); for (const o of sc.children) if ((o.isInstancedMesh && !o.position.lengthSq() && o.scale.x === 1) || more(o)) { o.updateMatrix(); o.updateMatrixWorld(true); o.matrixAutoUpdate = false; o.matrixWorldAutoUpdate = false; } };
/* one plain mesh of every material that a world so far holds only by the hundred or on bones: what falls, flies or breaks off later needs that shader */
VR.plain = sc => { const have = new Set(), all = new Set(); sc.traverse(o => { const m = o.material; if (!m || Array.isArray(m) || m.isShaderMaterial || !(o.isMesh || o.isInstancedMesh)) return; all.add(m); if (!o.isInstancedMesh && !o.isSkinnedMesh && (o.userData.vkL === undefined ? o.layers.mask : o.userData.vkL) & 1) have.add(m); }); const g = new THREE.PlaneGeometry(.01, .01); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3)); return [...all].filter(m => !have.has(m)).map(m => { const q = new THREE.Mesh(g, m); q.receiveShadow = true; return q; }); };
/* ---------- Where the sounds come from: out of the chest. The music fills the room ---------- */
const ear = new V3(), earF = new V3(), earU = new V3();
VR.hear = () => {
  const g = VR.cur, S = g && g.Snd; if (!VR.xr || !S || !S.ctx || !S.fx || !S.out) return; const c = S.ctx;
  if (!S.vrBox) { const p = S.vrBox = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = .95; p.rolloffFactor = .8; p.maxDistance = 6; if (p.positionX) { p.positionX.value = 0; p.positionY.value = .08; p.positionZ.value = -.05; } else p.setPosition(0, .08, -.05); p.connect(S.out); for (const k of ['fx', 'vox', 'bed']) if (S[k]) { try { S[k].disconnect(S.out); S[k].connect(p); } catch (e) { } } }
  if (VR.frameN % 2) return; const L = c.listener; ear.copy(headR.p); earF.set(0, 0, -1).applyQuaternion(headR.q); earU.set(0, 1, 0).applyQuaternion(headR.q);
  if (L.positionX) { L.positionX.value = ear.x; L.positionY.value = ear.y; L.positionZ.value = ear.z; L.forwardX.value = earF.x; L.forwardY.value = earF.y; L.forwardZ.value = earF.z; L.upX.value = earU.x; L.upY.value = earU.y; L.upZ.value = earU.z; } else { L.setPosition(ear.x, ear.y, ear.z); L.setOrientation(earF.x, earF.y, earF.z, earU.x, earU.y, earU.z); }
};
