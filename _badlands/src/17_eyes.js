/* ---------- The two eyes of a headset that hangs on a PC ----------
   Measured in Damon's headset on December 24, 2026, over Link: 33 pictures a second instead of 72, though the page needed 3 ms and the card 5 to 7.
   The browser begins a picture only when the last one has been handed over, so what counts is the page's time and the card's time together, and
   once a picture comes late, Link gives every second beat only, for a while. (Worked out for the Christmas games, _vr/PROGRESS.md on the branch vr:
   up to about 8.6 of the 13.9 ms every picture arrived, from 11 ms on none did.) So, on a PC:
   1. Both eyes in one walk. Every thing is sent once, as two copies: the first lands in the left half of the wide picture, the second in the
      right half. The eyes look the same way and only stand apart, so the second copy is moved sideways and nothing else changes. A clip plane keeps
      each in its own half, or a test in every point where there are no clip planes. ?pair=0 turns it off.
   2. The eyes are drawn into a picture of their own. It gets smaller while the card is busy, a little every half second, and larger again; the last
      step brings it to the headset's size and gives back some of the edge. ?size=0 turns it off, ?size=.8 holds it there.
   3. The card starts on the first things while the page still sends the rest. ?kick=0 turns it off.
   A headset's own browser has its own ways for this, and its chip draws in tiles and must not be interrupted: there all three stay off. */
const duo = BL.duo = { can: false, on: false, now: false, shaders: new WeakSet(), programs: new WeakSet(), cam: new THREE.PerspectiveCamera(), list: [], was: null, m: new THREE.Matrix4(), d: new Float32Array(12), buf: null, ext: null, last: false };
duo.cam.matrixAutoUpdate = false; duo.cam.viewport = new THREE.Vector4(); duo.list.push(duo.cam);
/* the last step of every vertex shader that draws for the eyes. blEyeL and blEyeR: how wide the eye sees, how far off its middle, how far it stands from
   between the eyes; the last number says whether there are two. What lies on the far plane, the sky, has no two sides */
const EYES = `
layout(std140) uniform BlEyes { highp vec4 blEyeL; highp vec4 blEyeR; highp vec4 blMid; };`;
const twoV = hw => EYES + (hw ? '' : '\nout highp float blSide;') + `
void main(){ blMain(); bool b_ = (gl_InstanceID & 1) == 1; ${hw ? 'gl_ClipDistance[0] = 1.;' : 'blSide = b_ ? 1. : 0.;'}
  if (blEyeL.w > .5){ highp vec4 c_ = gl_Position, e_ = b_ ? blEyeR : blEyeL; highp float x_ = (c_.x + projectionMatrix[2][0] * c_.w) / projectionMatrix[0][0] + (c_.z < c_.w * .9999999 ? e_.z : 0.);
    c_.x = (e_.x * x_ - e_.y * c_.w + (b_ ? c_.w : -c_.w)) * .5; gl_Position = c_; ${hw ? 'gl_ClipDistance[0] = b_ ? c_.x : -c_.x;' : ''} }
  else if (b_) gl_Position = vec4(2., 2., 2., 1.); }`, twoF = EYES + `
in highp float blSide;
void main(){ if (blMid.y > .5 && (gl_FragCoord.x > blMid.x) != (blSide > .5)) discard; blMain(); }`;
/* not every driver has clip planes, or has them right: a tiny test picture decides */
const clipTest = gl => { const ext = gl.getExtension('WEBGL_clip_cull_distance'); if (!ext) return null; const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\n#extension GL_ANGLE_clip_cull_distance : require\nprecision highp float;\nvoid main(){ vec2 q = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2. - 1.; gl_Position = vec4(q, 0., 1.); gl_ClipDistance[0] = q.x; }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision mediump float;\nout vec4 o;\nvoid main(){ o = vec4(1.); }')); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  const tex = gl.createTexture(), fb = gl.createFramebuffer(), vao = gl.createVertexArray(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 8, 8, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.viewport(0, 0, 8, 8); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(p); gl.bindVertexArray(vao); gl.enable(ext.CLIP_DISTANCE0_WEBGL); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(ext.CLIP_DISTANCE0_WEBGL); const px = new Uint8Array(256); gl.readPixels(0, 0, 8, 8, gl.RGBA, gl.UNSIGNED_BYTE, px); const at = (x, y) => px[(y * 8 + x) * 4], ok = at(6, 6) === 255 && at(1, 6) === 0 && at(6, 1) === 255 && at(1, 1) === 0 && !gl.getError();
  gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null); gl.useProgram(null); gl.deleteTexture(tex); gl.deleteFramebuffer(fb); gl.deleteProgram(p); gl.deleteVertexArray(vao); return ok ? ext : null; };
BL.startEyes = gl => { const q = BL.q.get('pair'), high = BL.tier.id === 'high'; if (BL.own || q === '0' || !(high && BL.hasHead || q)) return; duo.ext = BL.q.get('clip') === '0' ? null : clipTest(gl); duo.can = true;
  duo.buf = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, duo.buf); gl.bufferData(gl.UNIFORM_BUFFER, 48, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, duo.buf);
  const G = {}; for (const k of ['shaderSource', 'attachShader', 'useProgram', 'drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'vertexAttribDivisor']) G[k] = gl[k].bind(gl);
  /* whatever draws for the light only, or for the page's own sheets, stays as it is. A crowd counts in pairs now: numbers 0 and 1 are both the first of it */
  const hw = !!duo.ext, MAIN = /void\s+main\s*\(\s*(void)?\s*\)/;
  gl.shaderSource = (s, src) => { if (src.includes('gl_Position')) { duo.last = src.includes('uniform mat4 projectionMatrix') && !src.includes('uCastV') && MAIN.test(src); if (duo.last) { duo.shaders.add(s); src = src.replace(/gl_InstanceID/g, '(gl_InstanceID >> 1)').replace(MAIN, 'void blMain()') + twoV(hw); if (hw) src = src.replace(/^#version 300 es\n?/, '#version 300 es\n#extension GL_ANGLE_clip_cull_distance : require\n'); } }
    else if (!hw && duo.last) { duo.last = false; src = src.replace(MAIN, 'void blMain()') + twoF; } G.shaderSource(s, src); };
  gl.attachShader = (p, s) => { if (duo.shaders.has(s)) duo.programs.add(p); G.attachShader(p, s); };
  gl.useProgram = p => { duo.now = !!p && duo.programs.has(p); G.useProgram(p); };
  gl.drawElements = (m, c, t, o) => { if (duo.now) G.drawElementsInstanced(m, c, t, o, 2); else G.drawElements(m, c, t, o); };
  gl.drawArrays = (m, f, c) => { if (duo.now) G.drawArraysInstanced(m, f, c, 2); else G.drawArrays(m, f, c); };
  gl.drawElementsInstanced = (m, c, t, o, n) => G.drawElementsInstanced(m, c, t, o, duo.now ? n * 2 : n);
  gl.drawArraysInstanced = (m, f, c, n) => G.drawArraysInstanced(m, f, c, duo.now ? n * 2 : n);
  gl.vertexAttribDivisor = (l, d) => G.vertexAttribDivisor(l, duo.now ? d * 2 : d);
};
const duoSet = on => { const gl = BL.gl; duo.d[3] = duo.d[7] = duo.d[9] = on ? 1 : 0; gl.bindBuffer(gl.UNIFORM_BUFFER, duo.buf); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, duo.d); if (duo.ext) on ? gl.enable(duo.ext.CLIP_DISTANCE0_WEBGL) : gl.disable(duo.ext.CLIP_DISTANCE0_WEBGL); };
/* the camera that stands for both: between the eyes, looking their way. Nothing, if these two cannot be drawn in one walk */
const duoFrom = (l, r) => { const a = l.projectionMatrix.elements, b = r.projectionMatrix.elements, u = l.viewport, v = r.viewport, e = duo.m.copy(l.matrixWorldInverse).multiply(r.matrixWorld).elements, d = e[12];
  if (!u || !v || v.x !== u.x + u.z || u.z !== v.z || u.y !== v.y || u.w !== v.w || Math.abs(a[5] - b[5]) > 1e-4 * a[5] || Math.abs(a[9] - b[9]) > 1e-4 || Math.abs(e[0] - 1) > 2e-6 || Math.abs(e[5] - 1) > 2e-6 || !(d > 0) || Math.abs(e[13]) > .01 * d || Math.abs(e[14]) > .01 * d) return null;
  const c = duo.cam, h = d / 2, p = c.projectionMatrix.copy(l.projectionMatrix).elements; p[0] = Math.min(a[0], b[0]); p[8] = 0; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.matrixWorld.copy(l.matrixWorld).multiply(duo.m.makeTranslation(h, 0, 0)); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.near = l.near; c.far = l.far; c.layers.mask = l.layers.mask | r.layers.mask; c.viewport.set(u.x, u.y, u.z * 2, u.w); duo.d.set([a[0], a[8], h, 1, b[0], b[8], -h, 1, u.x + u.z, 1, 0, 0]); return c; };
/* A: Three.js's own pair of eye cameras, already where they belong */
const duoIn = A => { const c = duo.can && A.cameras.length === 2 ? duoFrom(A.cameras[0], A.cameras[1]) : null; if (!c) return false; duo.was = A; A.blEyes = A.cameras; A.cameras = duo.list; duo.on = true; duoSet(true); return true; };
const duoOut = () => { if (!duo.on) return; duo.on = false; duoSet(false); duo.was.cameras = duo.was.blEyes; duo.was = null; };

/* ---- the eyes' own picture, and how large it is ---- */
const sized = BL.sized = { on: false, k: .86, top: 1, fix: 0, rt: null, sc: null, cam: null, q: null, limit: .60, mark: 0, n: 0, miss: 0, calm: 0, low: 1, w: 0, h: 0, sw: 0, sh: 0, avg: 0, from: 0, gpu0: 0, avg0: 0, at: 0, hold: 0, vain: 0 };
BL.sizeStart = () => { const q = BL.q.get('size'); sized.on = (!BL.own && BL.tier.id === 'high' && q !== '0') || !!(q && +q); sized.fix = q && +q > 0 && +q <= 1 ? +q : 0; sized.k = sized.fix || Math.min(sized.k, .86);     /* it begins a little smaller, so that the first look is smooth */ sized.n = sized.miss = sized.calm = sized.avg = sized.from = sized.hold = sized.vain = 0; sized.limit = .60; sized.mark = performance.now(); sized.low = 1; return sized.on; };
BL.sizeEnd = () => { if (sized.rt) { sized.rt.dispose(); sized.rt = null; } };
const sizeMake = (w, h) => { BL.sizeEnd(); const T = THREE, r = BL.renderer, rt = sized.rt = new T.WebGLRenderTarget(w, h, { samples: 4, depthBuffer: true, stencilBuffer: false, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, colorSpace: r.outputColorSpace }); rt.isXRRenderTarget = true; r.properties.get(rt).__ignoreDepthValues = true; sized.w = w; sized.h = h;
  if (!sized.q) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const m = new T.RawShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, uS: { value: new T.Vector4(1, 1, 1, 1) }, uK: { value: 0 } }, vertexShader: 'in vec3 position; out vec2 vU; void main(){ vU = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
      /* each eye stays in its own half. The edge: what differs from the four neighbours is raised a little, never beyond them */
      fragmentShader: 'precision highp float; in vec2 vU; out vec4 o; uniform sampler2D t; uniform vec4 uS; uniform float uK; void main(){ vec2 u = vU * uS.xy; float h = uS.x * .5; u.x = vU.x < .5 ? min(u.x, h - uS.z * .5) : max(u.x, h + uS.z * .5); vec3 c = texture(t, u).rgb; if (uK > .001) { vec3 a = texture(t, u + vec2(uS.z, 0.)).rgb, b = texture(t, u - vec2(uS.z, 0.)).rgb, d = texture(t, u + vec2(0., uS.w)).rgb, e = texture(t, u - vec2(0., uS.w)).rgb; c = clamp(c + (c * 4. - a - b - d - e) * uK, min(c, min(min(a, b), min(d, e))), max(c, max(max(a, b), max(d, e)))); } o = vec4(c, 1.); }' });
    sized.q = new T.Mesh(g, m); sized.q.frustumCulled = false; sized.sc = new T.Scene(); sized.sc.matrixAutoUpdate = false; sized.sc.add(sized.q); sized.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); }
  sized.q.material.uniforms.t.value = rt.texture; };
/* before the eyes are drawn: another target, and the eyes' windows on it */
const sizeIn = (to, cams) => { if (!sized.on || !to || !cams.length || !cams[0].viewport) return false; if (!sized.rt || sized.w !== to.width || sized.h !== to.height) sizeMake(to.width, to.height); const k = sized.k; sized.sw = 0; for (const c of cams) { const v = c.viewport; v.set(Math.round(v.x * k), Math.round(v.y * k), Math.round(v.z * k), Math.round(v.w * k)); sized.sw = Math.max(sized.sw, v.x + v.z); } sized.sh = cams[0].viewport.w; BL.renderer.setRenderTarget(sized.rt); return true; };
/* and after them: on to the headset's own picture */
const sizeOut = to => { const r = BL.renderer, u = sized.q.material.uniforms, xr = r.xr.enabled, clear = r.autoClear; u.uS.value.set(sized.sw / sized.w, sized.sh / sized.h, 1 / sized.w, 1 / sized.h); u.uK.value = .16 * sstep(.98, .72, sized.k); r.xr.enabled = false; r.autoClear = false; r.setRenderTarget(to); r.render(sized.sc, sized.cam); r.autoClear = clear; r.xr.enabled = xr; };
/* how large the next pictures are. js and gpu: what the page and the card take now, in milliseconds */
BL.sizePace = (gap, now, js, gpu, rate) => { const z = sized, beat = 1000 / rate; if (!z.on || z.fix) return; z.n++; z.miss += Math.max(0, Math.round(gap / beat) - 1); if (now - z.mark < 500) return; const miss = z.miss / Math.max(1, z.n + z.miss), room = z.limit * beat; z.mark = now; z.n = z.miss = 0; let t = z.top;
  /* the card starts while the page is still sending, so about a quarter of the page's time is not lost (measured on the RTX 3090: done = card + .75 page). A third of
     the card's time does not shrink with the picture: shadows, sheets of ground, corners */
  js *= .75; if (gpu) t = z.k * Math.sqrt(Math.max(.1, ((room - js) / gpu - .35) / .65)); if (miss > .12) { z.calm = 0; t = Math.min(t, z.k * .93); if (gpu && js + gpu < room) z.limit = Math.max(.42, z.limit - .015); } else if (++z.calm > 20) z.limit = Math.min(.60, z.limit + .005);
  z.avg += (miss - z.avg) * .25; if (z.hold && gpu && js + gpu > .74 * beat) z.hold = 0;
  /* Is it any use? Damon's visit of December 25 (RTX 3090): the picture went down to 60 % and stayed there, while the card needed 4 to 5 ms at any size, all of it for
     corners, and just as many beats were missed. So once the picture is a tenth smaller and three seconds have gone by, it is asked whether the card's time or the misses came
     down with it. If neither did, the misses come from somewhere else: the whole picture is given back and left alone for a minute and a half, the next time twice as long */
  if (now < z.hold) { z.k = Math.min(z.top, z.k * 1.05); z.from = 0; return; }
  if (z.from && z.k > z.from * .985) z.from = 0;
  if (z.from && z.k < z.from * .9) { if (!z.at) z.at = now; else if (now - z.at > 3000) { const use = gpu && z.gpu0 && gpu < z.gpu0 * .93 || z.avg < z.avg0 * .6; z.at = 0; if (use) { z.from = z.k; z.gpu0 = gpu; z.avg0 = z.avg; } else { z.vain++; z.from = 0; z.hold = now + 90000 * Math.min(4, 2 ** (z.vain - 1)); return; } } } else z.at = 0;
  if (t < z.k * .985) { if (!z.from) { z.from = z.k; z.gpu0 = gpu; z.avg0 = Math.max(z.avg, miss * .5); z.at = 0; } if (!z.at || !gpu || js + gpu > .6 * beat) z.k = Math.max(.6, t, z.k * .86); } else if (z.calm > 5 && t > z.k * 1.01) z.k = Math.min(z.top, t, z.k * 1.025); z.low = Math.min(z.low, z.k); };
/* a picture for a headset. A: its pair of cameras; to: its own picture; draw: the walk */
BL.headDraw = (A, to, draw, pair = true) => { const small = sizeIn(to, A.cameras), two = pair && duoIn(A); try { draw(two); } finally { if (two) duoOut(); } if (small) sizeOut(to); return two; };
/* the card may start on what it has been given. Not on a headset's own chip */
BL.startKick = r => { const n = BL.own ? 0 : BL.q.get('kick') === null ? 30 : +BL.q.get('kick'), draw = r.renderBufferDirect, gl = BL.gl; let k = 0; BL.kick = () => { if (n) { k = 0; gl.flush(); } }; if (n) r.renderBufferDirect = function (a, b, c, d, e, f) { draw.call(r, a, b, c, d, e, f); if (++k >= n) { k = 0; gl.flush(); } }; };
