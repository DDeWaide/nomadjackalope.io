/* ---------- Before the first look: every shader compiled and every picture sent to the chip ----------
   The first time something is drawn the headset would stop for it. So each thing in a game's worlds is drawn once, very small,
   a few at a time, while the title pictures still say "packing". */
VR.warmGame = async (g, tell) => {
  const r = VR.renderer, rt = new THREE.WebGLRenderTarget(64, 64, { samples: 4 }), cam = new THREE.PerspectiveCamera(60, 1, 1, 4000), rest = () => new Promise(ok => setTimeout(ok, 0)); cam.layers.set(11); cam.position.set(0, 40, 60); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  const steps = g.warm ? g.warm() : [{}], was = new Map(); let n = 0;
  for (const st of steps) {
    st.go && st.go(); const sc = g.scene(), L = [], O = [], more = st.extra ? st.extra() : []; if (!n && g.sky && Rm && Rm.sky[1]) { const q = new THREE.Mesh(Rm.sky[1].geometry, VR.raw(g.sky())); more.push(q); } more.forEach(o => sc.add(o));
    if (!st.last) sc.traverse(o => { if (o.isLight) { L.push(o); return; } if (!(o.isMesh || o.isPoints || o.isLine) || !o.material) return; const mk = o.userData.vkL === undefined ? o.layers.mask : o.userData.vkL; if (!(mk & 1025)) return; let p = o; while (p && p !== rigS) p = p.parent; if (p) return; const k = was.get(o); if (k && k.has(sc)) return; if (!k) was.set(o, new Set([sc])); else k.add(sc); O.push(o); });
    for (let i = 0; i < O.length; i += 10) {
      const part = O.slice(i, i + 10), up = [], cull = part.map(o => o.frustumCulled), eyes = VR.eyes, id = VR.lookId, xr = r.xr.enabled, tgt = r.getRenderTarget(), need = r.shadowMap.needsUpdate;
      for (const l of L) l.layers.enable(11); for (const o of part) { o.layers.enable(11); o.frustumCulled = false; let p = o; while (p) { if (!p.visible) { up.push(p); p.visible = true; } p = p.parent; } }
      VR.eyes = true; VR.lookId = g.id; r.xr.enabled = false; r.shadowMap.needsUpdate = true; r.setRenderTarget(rt); try { r.render(sc, cam); } catch (e) { console.error('warm', e); }
      r.setRenderTarget(tgt); r.xr.enabled = xr; r.shadowMap.needsUpdate = need; VR.eyes = eyes; VR.lookId = id; for (const o of up) o.visible = false; part.forEach((o, k) => { o.layers.disable(11); o.frustumCulled = cull[k]; }); for (const l of L) l.layers.disable(11);
      tell && tell((n + (i + part.length) / O.length) / steps.length); await rest();
    }
    more.forEach(o => o.removeFromParent()); n++;
  }
  rt.dispose();
};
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
