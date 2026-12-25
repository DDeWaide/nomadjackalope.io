/* ---------- On a PC: as sharp as the card can carry, and never a missed picture ----------
   Measured in the headset on December 24, 2026: a PC keeps 72 pictures a second as long as the page's own time and the card's time
   together stay under about 8.6 of the 13.9 milliseconds; the rest belongs to Link and its compositor. One missed picture and Link drops to every second
   one, and stays there for a while. So the eyes are drawn into a picture of their own, and how large that is follows the clock, a
   little every half second. The last step brings it to the headset's size and gives back some of the edge. ?size=0 turns it off,
   ?size=.8 holds it there. A headset's own browser does the same by itself (requestViewportScale, 50_stats.js). */
const sized = { on: false, k: 1, fix: 0, rt: null, sc: null, cam: null, q: null, limit: .60, wall: 1, wallT: 0, mark: 0, n: 0, miss: 0, calm: 0, low: 1, w: 0, h: 0 };
VR.sizeStart = () => { const q = VR.q.get('size'); sized.on = !VR.own && q !== '0' && VR.tier.id === 'high' || !!(q && +q); sized.fix = q && +q > 0 && +q <= 1 ? +q : 0; if (sized.fix) sized.k = sized.fix; sized.n = sized.miss = sized.calm = 0; sized.mark = performance.now(); sized.low = 1; return sized.on; };
VR.sizeEnd = () => { if (sized.rt) { sized.rt.dispose(); sized.rt = null; } };
const sizeMake = (w, h) => {
  VR.sizeEnd(); const T = THREE, r = VR.renderer, rt = sized.rt = new T.WebGLRenderTarget(w, h, { samples: 4, depthBuffer: true, stencilBuffer: false, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, colorSpace: r.outputColorSpace }); rt.isXRRenderTarget = true; r.properties.get(rt).__ignoreDepthValues = true; sized.w = w; sized.h = h;
  if (!sized.q) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const m = new T.RawShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, uS: { value: new T.Vector4(1, 1, 1, 1) }, uK: { value: 0 } },
      vertexShader: 'in vec3 position; out vec2 vU; void main(){ vU = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
      /* each eye stays in its own half. The edge: what differs from the four neighbours is raised a little, never beyond them */
      fragmentShader: 'precision highp float; in vec2 vU; out vec4 o; uniform sampler2D t; uniform vec4 uS; uniform float uK; void main(){ vec2 u = vU * uS.xy; float h = uS.x * .5; u.x = vU.x < .5 ? min(u.x, h - uS.z * .5) : max(u.x, h + uS.z * .5); vec3 c = texture(t, u).rgb; if (uK > .001) { vec3 a = texture(t, u + vec2(uS.z, 0.)).rgb, b = texture(t, u - vec2(uS.z, 0.)).rgb, d = texture(t, u + vec2(0., uS.w)).rgb, e = texture(t, u - vec2(0., uS.w)).rgb; c = clamp(c + (c * 4. - a - b - d - e) * uK, min(c, min(min(a, b), min(d, e))), max(c, max(max(a, b), max(d, e)))); } o = vec4(c, 1.); }' });
    m.userData.vr = false; sized.q = new T.Mesh(g, m); sized.q.frustumCulled = false; sized.sc = new T.Scene(); sized.sc.matrixAutoUpdate = false; sized.sc.add(sized.q); sized.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  sized.q.material.uniforms.t.value = rt.texture;
};
/* before the eyes are drawn: another target, and the eyes' windows on it. cams: Three.js's own, set anew for every picture */
VR.sizeIn = (to, cams) => { if (!sized.on || !to || !cams.length || !cams[0].viewport) return false; if (!sized.rt || sized.w !== to.width || sized.h !== to.height) sizeMake(to.width, to.height); const k = sized.k; for (const c of cams) { const v = c.viewport; v.set(Math.round(v.x * k), Math.round(v.y * k), Math.round(v.z * k), Math.round(v.w * k)); } sized.sw = 0; for (const c of cams) sized.sw = Math.max(sized.sw, c.viewport.x + c.viewport.z); sized.sh = cams[0].viewport.w; VR.renderer.setRenderTarget(sized.rt); return true; };
/* and after them: on to the headset's own picture */
VR.sizeOut = to => { const r = VR.renderer, u = sized.q.material.uniforms, xr = r.xr.enabled, clear = r.autoClear, eyes = VR.eyes, sm = r.shadowMap.needsUpdate; u.uS.value.set(sized.sw / sized.w, sized.sh / sized.h, 1 / sized.w, 1 / sized.h); u.uK.value = .16 * vrStep(.98, .72, sized.k); VR.eyes = false; r.xr.enabled = false; r.autoClear = false; r.shadowMap.needsUpdate = false; r.setRenderTarget(to); r.render(sized.sc, sized.cam); r.shadowMap.needsUpdate = sm; r.autoClear = clear; r.xr.enabled = xr; VR.eyes = eyes; };
/* how large the next pictures are. js and gpu: what the page and the card take now, in milliseconds. js already holds what else there is on a picture's way (50_stats.js, chip.off).
   Pictures missed although there seemed to be time mean that the limit was too high: it goes down a step. But that can have been another program on the same card, too. (On December 25 it
   was a test in another tab, and the whole evening stayed at 61 % because the limit never came back.) So after ten calm seconds it rises again a step, for two minutes to just below
   where it went wrong, then further. A hang, where something new was made, says nothing about the size at all. */
VR.sizePace = (gap, now, js, gpu, rate) => {
  const z = sized, beat = 1000 / rate; if (!z.on || z.fix) return; if (gap > 90) { z.mark = now; z.n = z.miss = 0; return; } z.n++; z.miss += Math.max(0, Math.round(gap / beat) - 1); if (now - z.mark < 500) return; const miss = z.miss / Math.max(1, z.n + z.miss), room = z.limit * beat; z.mark = now; z.n = z.miss = 0; let t = 1;
  if (gpu) t = z.k * Math.sqrt(Math.max(.1, ((room - js) / gpu - .35) / .65)); if (miss > .12) { z.calm = 0; t = Math.min(t, z.k * .93); if (gpu && js + gpu < room) { z.wall = z.limit; z.wallT = now; z.limit = Math.max(.46, z.limit - .015); } } else if (++z.calm > 26) { z.calm = 6; const top = now - z.wallT > 120000 ? .62 : Math.min(.62, z.wall - .015); if (z.limit < top) z.limit = Math.min(top, z.limit + .015); }
  if (t < z.k * .985) z.k = Math.max(.6, t, z.k * .86); else if (z.calm > 5 && t > z.k * 1.01) z.k = Math.min(1, t, z.k * 1.025); z.low = Math.min(z.low, z.k);
};
