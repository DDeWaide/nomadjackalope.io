/* ---------- Both eyes in one walk, on a headset alone ----------
   Damon's numbers of January 2, 2027: with the picture already down to three quarters of its size it still fell to 49 of 72 at the height of the trip, and how many pictures
   a second there were followed the page's own time: 5 ms gave 72, 6 gave 69, 9 gave 60. Every thing was sent twice, once for each eye, two hundred draws and a hundred and
   forty-five changes of shader for a picture. A PC has one walk for both (12_pair.js), but with a clip plane, which the Quest's browser does not have.
   What it has is multiview: one draw goes into both layers of a picture with two layers, and the shader asks which eye it is drawing (gl_ViewID_OVR). The headset takes such a picture
   as it is. Its soft edges are made in the chip's own tiles, and how far things are away is never written to memory.
   The shaders are those of 12_pair.js, VR_COPY is the eye. A shader made for two layers cannot draw into one, so everything that is drawn with these shaders goes into a picture
   with two: the page before he goes in, and the small one in which the shaders are warmed up.
   A small picture decides whether the chip can do it. If it goes wrong in the headset all the same, the old way is taken from then on (vr:single). ?mv=0 turns it off, ?mv=1 forces it. */
const mv = VR.mv = { on: false, ms: false, ext: null, w: 0, h: 0, sub: null, fb: new Map(), deep: null, flat: null, tiny: null, n: 0, stub: null };
VR.startViews = gl => {
  const q = VR.q.get('mv'); if (q === '0' || VR.q.get('pair') || (!q && (!VR.own || VR.tier.id === 'high'))) return false; try { if (!q && localStorage.getItem('vr:single') === VR.stamp) return false; } catch (e) { }
  const own = gl.getExtension('OCULUS_multiview'), X = own || gl.getExtension('OVR_multiview2'); if (!X || (!own && !q) || gl.getParameter(X.MAX_VIEWS_OVR) < 2) return false; mv.ext = X; mv.ms = !!own; if (!mvTest(gl)) { mv.ext = null; return false; }
  mv.on = true; const src0 = gl.shaderSource.bind(gl), HEAD = /^\s*#version 300 es[^\n]*\n(?:\s*#extension[^\n]*\n)*/, NEED = '#extension GL_OVR_multiview2 : require\n';
  gl.shaderSource = (s, src) => { const two = src.includes('VR_COPY'), side = src.includes('gl_FragCoord.x > vrHalf.x');
    if (two || side) { const h = (HEAD.exec(src) || [''])[0]; if (!h) console.warn('VR: a shader without a version'); src = h + NEED + (two ? 'layout(num_views = 2) in;\n' : '') + src.slice(h.length).replace(/VR_COPY/g, 'int(gl_ViewID_OVR)').replace(/gl_FragCoord\.x > vrHalf\.x/g, 'gl_ViewID_OVR == 1u'); } src0(s, src); };
  return true;
};
/* a picture with two layers, and a frame for it. tex: the headset's own, or nothing for one of ours */
const mvFrame = (tex, w, h, deep) => {
  const gl = VR.gl, f = gl.createFramebuffer(), D = gl.DRAW_FRAMEBUFFER, arr = gl.TEXTURE_2D_ARRAY, make = kind => { const t = gl.createTexture(); gl.bindTexture(arr, t); gl.texStorage3D(arr, 1, kind, w, h, 2); gl.texParameteri(arr, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(arr, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; };
  const put = (at, t) => mv.ms ? mv.ext.framebufferTextureMultisampleMultiviewOVR(D, at, t, 0, 4, 0, 2) : mv.ext.framebufferTextureMultiviewOVR(D, at, t, 0, 0, 2);
  const o = { f, w, h, tex: tex || make(gl.RGBA8), deep: deep || make(gl.DEPTH_COMPONENT24), mine: !tex, shared: !!deep }; gl.bindFramebuffer(D, f); put(gl.COLOR_ATTACHMENT0, o.tex); put(gl.DEPTH_ATTACHMENT, o.deep); o.ok = gl.checkFramebufferStatus(D) === gl.FRAMEBUFFER_COMPLETE; gl.bindTexture(arr, null); gl.bindFramebuffer(D, null); return o;
};
const mvDrop = o => { if (!o) return; const gl = VR.gl; gl.deleteFramebuffer(o.f); if (o.mine) gl.deleteTexture(o.tex); if (!o.shared) gl.deleteTexture(o.deep); };
/* red on the left and green on the right, and then a look at both */
const mvTest = gl => {
  while (gl.getError()); const o = mvFrame(null, 8, 8), sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = gl.createProgram(); let ok = o.ok;
  if (ok) { gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\n#extension GL_OVR_multiview2 : require\nlayout(num_views = 2) in;\nvoid main(){ vec2 q = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2. - 1.; if (int(gl_ViewID_OVR) == 1) q.x += 1.; gl_Position = vec4(q, 0., 1.); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\n#extension GL_OVR_multiview2 : require\nprecision highp float; out vec4 c;\nvoid main(){ c = gl_ViewID_OVR == 1u ? vec4(0., 1., 0., 1.) : vec4(1., 0., 0., 1.); }')); gl.linkProgram(p); ok = !!gl.getProgramParameter(p, gl.LINK_STATUS); }
  if (ok) { const vao = gl.createVertexArray(), r = gl.createFramebuffer(), px = new Uint8Array(4), at = (layer, x) => { gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, o.tex, 0, layer); gl.readPixels(x, 4, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return px.join(); };
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, o.f); gl.viewport(0, 0, 8, 8); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(p); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, r);
    ok = at(0, 1) === '255,0,0,255' && at(1, 6) === '0,255,0,255' && at(1, 1) === '0,0,0,0' && !gl.getError(); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindVertexArray(null); gl.useProgram(null); gl.deleteFramebuffer(r); gl.deleteVertexArray(vao); }
  gl.deleteProgram(p); mvDrop(o); while (gl.getError()) ok = false; return ok;
};
/* Three.js is given a target it knows, with our frame in it */
const mvAim = (o, rt) => { const r = VR.renderer, P = r.properties.get(rt); P.__webglFramebuffer = o.f; rt.width = o.w; rt.height = o.h; rt.viewport.set(0, 0, o.w, o.h); rt.scissor.set(0, 0, o.w, o.h); r.setRenderTarget(rt); mv.now = o; };
const mvRT = xr => { const rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true, generateMipmaps: false }); rt.isXRRenderTarget = xr; rt.texture.colorSpace = VR.renderer.outputColorSpace; return rt; };
/* the small one for warming up (48_warm.js) */
VR.viewsTiny = () => { if (!mv.tiny) { mv.tiny = { o: mvFrame(null, 64, 64), rt: mvRT(false) }; VR.renderer.resetState(); } mvAim(mv.tiny.o, mv.tiny.rt); };
/* a small picture of the world from above (50_stats.js): drawn with two layers, kept as an ordinary one. f draws */
VR.viewsSmall = (to, f) => { const r = VR.renderer; r.setRenderTarget(to); if (!mv.on) { f(); return; } if (!mv.small) { mv.small = { o: mvFrame(null, to.width, to.height), rt: mvRT(false) }; r.resetState(); } mvAim(mv.small.o, mv.small.rt); f(); mvCopy(mv.small.o, to); };
/* Three.js asks for the picture as it always does. It gets one with two layers, believes that it is tiny (it would make a depth of its own in full size) and is handed a stub to draw on */
VR.viewsEnter = () => {
  if (!mv.on || !window.XRWebGLBinding) return; const B = XRWebGLBinding.prototype; if (B.vrTwo) return; B.vrTwo = true; const make = B.createProjectionLayer, sub = B.getViewSubImage;
  B.createProjectionLayer = function (o) { if (!mv.on || !VR.mvWant) return make.call(this, o); const L = make.call(this, { ...o, textureType: 'texture-array', depthFormat: 0 }); mv.w = L.textureWidth; mv.h = L.textureHeight; mv.layer = L; for (const k of ['textureWidth', 'textureHeight']) Object.defineProperty(L, k, { configurable: true, value: 16 }); return L; };
  B.getViewSubImage = function (L, v) { const s = sub.call(this, L, v); if (L !== mv.layer) return s; if (v.eye !== 'right') mv.sub = s.colorTexture; if (!mv.stub) { const gl = VR.gl; mv.stub = gl.createTexture(); VR.renderer.state.bindTexture(gl.TEXTURE_2D, mv.stub); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 16, 16); VR.renderer.state.unbindTexture(); } return { colorTexture: mv.stub, depthStencilTexture: undefined, viewport: s.viewport }; };
};
/* where the next picture goes. In the headset its own layers, each with a frame that is kept; on the page one of ours as large as the window */
VR.viewsAim = xr => {
  const r = VR.renderer; if (!mv.rt) mv.rt = mvRT(true); let o;
  if (xr && mv.layer && mv.sub) { o = mv.fb.get(mv.sub); if (!o) { if (!mv.deep) { const a = mvFrame(mv.sub, mv.w, mv.h); mv.deep = a.deep; a.shared = true; o = a; } else o = mvFrame(mv.sub, mv.w, mv.h, mv.deep); mv.fb.set(mv.sub, o); r.resetState(); if (!o.ok) VR.viewsFail('the frame is not complete'); } }
  else { const c = r.domElement, w = Math.max(8, c.width), h = Math.max(8, c.height); if (!mv.flat || mv.flat.w !== w || mv.flat.h !== h) { mvDrop(mv.flat); mv.flat = mvFrame(null, w, h); r.resetState(); } o = mv.flat; }
  mvAim(o, mv.rt);
};
/* and afterwards: nobody needs the depth any more; and what was drawn for the page goes on to the page */
VR.viewsDone = xr => {
  const gl = VR.gl, r = VR.renderer, o = mv.now; gl.invalidateFramebuffer(gl.DRAW_FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]); mv.n++;
  if (xr) { if (mv.n === mv.from + 2 || mv.n === mv.from + 40) { const e = gl.getError(); if (e) VR.viewsFail('the chip says ' + e); } return; }
  mvCopy(o, null);
};
/* the left layer on to an ordinary picture: the page, or one of ours */
const mvCopy = (o, to) => {
  const gl = VR.gl, r = VR.renderer; if (!mv.copy) { const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = mv.copy = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 q = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(q * 2. - 1., 0., 1.); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; precision highp sampler2DArray; uniform sampler2DArray t; uniform int n; out vec4 c;\nvoid main(){ c = texelFetch(t, ivec3(ivec2(gl_FragCoord.xy), n), 0); }')); gl.linkProgram(p); mv.copyN = gl.getUniformLocation(p, 'n'); mv.vao = gl.createVertexArray(); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, to ? r.properties.get(to).__webglFramebuffer : null); gl.viewport(0, 0, o.w, o.h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.colorMask(true, true, true, true); gl.useProgram(mv.copy); gl.uniform1i(mv.copyN, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, o.tex); gl.bindVertexArray(mv.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); if (to && to.texture.generateMipmaps) { gl.bindTexture(gl.TEXTURE_2D, r.properties.get(to.texture).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D); gl.bindTexture(gl.TEXTURE_2D, null); } r.resetState();
};
VR.viewsEnd = () => { for (const o of mv.fb.values()) mvDrop(o); mv.fb.clear(); if (mv.deep) VR.gl.deleteTexture(mv.deep); mv.deep = mv.sub = mv.layer = null; };
/* the shaders are made for one way or the other, so the page has to begin again */
VR.viewsFail = why => { if (mv.failed) return; mv.failed = true; VR.fault('both eyes at once', new Error(why)); if (VR.q.get('mv')) return; try { localStorage.setItem('vr:single', VR.stamp); } catch (e) { return; } const go = () => location.reload(); if (VR.xr) VR.xr.end().then(go, go); else go(); };
