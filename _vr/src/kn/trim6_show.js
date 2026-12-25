/* ---------- The finery comes and goes: made while the title packs, there in god mode and first person on a PC ---------- */
{
  const X = VkTrim, eye = V(), was = V(1e9, 0, 0), dir = V(), wasDir = V(); let fell = 0, half = false;
  X.make = () => {
    if (X.root || X.failed || !X.rich()) return; const t0 = performance.now(); X.failed = true; X.read(); X.find(); X.green.fill(); const root = X.root = new T.Group(); root.name = 'finery'; root.matrixAutoUpdate = false; X.shapes.make(root); X.green.make(root); if (X.star) X.star.make(root); root.updateMatrixWorld(true); root.matrixWorldAutoUpdate = false; root.visible = false; scene.add(root); X.ready = true; X.failed = false; X.ms = performance.now() - t0;
  };
  X.meshes = () => [X.shapes.near.m, X.shapes.wide.m, ...X.green.lod.map(l => l.m), X.green.near.m, X.green.far, ...(X.star && X.star.m ? [X.star.m] : [])];
  const make_ = () => { try { X.make(); } catch (e) { console.error('VR finery', e); } }; /* if that fails, the old things simply stay */
  X.show = () => {
    const open_ = !!VR.im && !G.room && X.rich(); if (open_ && !X.root && !X.failed) make_(); const on = open_ && X.ready; X.swap(on); if (!X.root) return; X.root.visible = on; if (X.star) X.star.show(on); if (!on) return; eye.copy(VR.u.vrHead.value); dir.copy(VR.me.look); X.u.uSee.value.copy(eye);
    { const air = VR.airOf ? VR.airOf('kn') : null, w = air && air.inside < .5 ? air.wind : 0, f = air ? air.from : 0, k = .12 + w; X.u.uAir.value.set(-Math.sin(f) * k, -Math.cos(f) * k, k, 0); } X.shapes.mt.uniforms.uFirst.value = VR.persp === 'first' ? 1 : 0;
    const fall = Stage.u.uTop.value.x > .5 ? 1 : 0, step_ = clamp(eye.y * .05, .22, .7); if (half) { half = false; X.green.sort(was, wasDir); return; } /* the round things in one picture, the twigs in the next */ const far = eye.distanceToSquared(was); if (fall === fell && far < step_ * step_ && dir.dot(wasDir) > .97) return; was.copy(eye); wasDir.copy(dir); fell = fall; X.loose = fall; X.shapes.sort(eye, dir); if (far > 4) X.green.sort(eye, dir); else half = true;
  };
  { const s2 = VkSky.step; VkSky.step = () => { s2(); X.show(); }; }
  /* the bulbs on the strings have real glass now: their halo is air again, no painted disc */
  { const b0 = VkGlow.build; VkGlow.build = function (p, f) { b0.call(this, p, f); const m = this.mat; if (!m || m.uniforms.uTrim || !X.rich()) return; m.uniforms.uTrim = X.u.uTrim; const a = 'vR = clamp(sz * 1.16 / s, .12, .34);'; if (!m.vertexShader.includes(a)) { console.warn('VR: the halos have changed'); return; } m.vertexShader = 'uniform float uTrim;\n' + m.vertexShader.replace(a, `if (uTrim > .5) a = .22; else ${a}`); }; }
  vkFirst.early.push(w => { if (w === 'out' && X.rich()) { make_(); if (!X.ready) return []; X.root.visible = true; for (const m of X.meshes()) { m.visible = true; if (m.geometry.isInstancedBufferGeometry) m.geometry.instanceCount = Math.max(1, m.geometry.instanceCount); } } return []; });
}
