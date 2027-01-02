/* ---------- Both eyes in one walk, on a PC ----------
   Three.js draws a picture for the headset by walking through everything twice, once for each eye, and the page's own time for that is
   a good part of what a picture may cost. Here every thing is sent once, as two copies. The first lands in the left half of the wide
   picture, the second in the right half. The eyes of a headset look the same way and only stand apart, so the second copy is moved
   sideways and nothing else changes. A clip plane keeps each copy in its own half,
   or a test in every pixel where there are no clip planes.
   Whether a program does this is known by its shader, so nobody who draws has to think about it. Without a headset, and wherever two
   eyes do not stand side by side like that, the second copy is folded away. ?pair=0 turns all of it off, ?pair=1 forces it. */
const duo = { on: false, now: false, shaders: new WeakSet(), programs: new WeakSet(), cam: new THREE.PerspectiveCamera(), list: [], was: null, m: new M4(), odd: 0 };
duo.cam.matrixAutoUpdate = false; duo.cam.viewport = new THREE.Vector4(); duo.list.push(duo.cam);
VR.u.vrEyeL = { value: new THREE.Vector4(1, 0, 0, 0) };      /* for each eye: how wide it sees, how far off its middle, how far it stands from between the eyes; the last number says whether there are two */
VR.u.vrEyeR = { value: new THREE.Vector4(1, 0, 0, 0) }; VR.u.vrHalf = { value: new THREE.Vector2() }; VR.u.vrOff = { value: new THREE.Vector3() };   /* from between the eyes to the right one, in the world */
VR.pairs = false;
VR.startPairs = gl => {
  if (VR.startViews(gl)) { VR.pairs = true; return; }   /* a headset's own way, 12_views.js */
  if (VR.q.get('pair') === '0' || ((VR.own || VR.tier.id !== 'high') && !VR.q.get('pair'))) return; VR.pairs = true;
  /* Windows gives a value that is flat over a triangle to its first corner, OpenGL to its last. Chrome bridges that with a step in between which loses the
     clip planes: whatever had a flat value (the chest, the table, the candles, his gloves) hung over into the other eye. So the first corner it is */
  { const X = gl.getExtension('WEBGL_provoking_vertex'); VR.firstCorner = !!X; if (X) X.provokingVertexWEBGL(X.FIRST_VERTEX_CONVENTION_WEBGL); }
  const G = {}; for (const k of ['shaderSource', 'attachShader', 'useProgram', 'drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'vertexAttribDivisor']) G[k] = gl[k].bind(gl);
  /* a crowd counts in pairs now: numbers 0 and 1 are both the first of it */
  gl.shaderSource = (s, src) => { if (src.includes('VR_COPY')) { duo.shaders.add(s); src = src.replace(/gl_InstanceID/g, '(gl_InstanceID >> 1)').replace(/VR_COPY/g, '(gl_InstanceID & 1)'); } G.shaderSource(s, src); };
  gl.attachShader = (p, s) => { if (duo.shaders.has(s)) duo.programs.add(p); G.attachShader(p, s); };
  gl.useProgram = p => { duo.now = !!p && duo.programs.has(p); G.useProgram(p); };
  const odd = () => { if (duo.on) duo.odd++; };
  gl.drawElements = (m, c, t, o) => { if (duo.now) G.drawElementsInstanced(m, c, t, o, 2); else { odd(); G.drawElements(m, c, t, o); } };
  gl.drawArrays = (m, f, c) => { if (duo.now) G.drawArraysInstanced(m, f, c, 2); else { odd(); G.drawArrays(m, f, c); } };
  gl.drawElementsInstanced = (m, c, t, o, n) => { if (!duo.now) odd(); G.drawElementsInstanced(m, c, t, o, duo.now ? n * 2 : n); };
  gl.drawArraysInstanced = (m, f, c, n) => { if (!duo.now) odd(); G.drawArraysInstanced(m, f, c, duo.now ? n * 2 : n); };
  gl.vertexAttribDivisor = (l, d) => G.vertexAttribDivisor(l, duo.now ? d * 2 : d);
};
/* the last step of every vertex shader. projectionMatrix belongs to the camera between the eyes; what lies on the far plane (a sky) has no two sides */
const VR_DUO = (mark, hw, lit) => mv.on ? `  { highp vec4 c_ = gl_Position; bool b_ = VR_COPY == 1;
    if (vrEyeL.w > .5) { highp vec4 e_ = b_ ? vrEyeR : vrEyeL; highp float x_ = (c_.x + projectionMatrix[2][0] * c_.w) / projectionMatrix[0][0] + (c_.z < c_.w * .9999999 ? e_.z : 0.); gl_Position.x = e_.x * x_ - e_.y * c_.w;${lit ? ' vViewPosition.x -= e_.z;' : ''} }
    else if (b_) gl_Position = vec4(2., 2., 2., 1.); }
` : `  { highp vec4 c_ = gl_Position; bool b_ = VR_COPY == 1; ${mark ? 'vrEye_ = b_ ? 1. : 0.; ' : ''}${hw ? 'gl_ClipDistance[5] = 1.;' : ''}
    if (vrEyeL.w > .5) { highp vec4 e_ = b_ ? vrEyeR : vrEyeL; highp float x_ = (c_.x + projectionMatrix[2][0] * c_.w) / projectionMatrix[0][0] + (c_.z < c_.w * .9999999 ? e_.z : 0.);
      c_.x = (e_.x * x_ - e_.y * c_.w + (b_ ? c_.w : -c_.w)) * .5; gl_Position = c_; ${hw ? 'gl_ClipDistance[5] = b_ ? c_.x : -c_.x;' : ''}${lit ? ' vViewPosition.x -= e_.z;' : ''} }
    else if (b_) gl_Position = vec4(2., 2., 2., 1.); }
`;
/* the camera that stands for both: between the eyes, looking their way. Nothing, if these two cannot be drawn in one walk */
VR.duoFrom = (l, r) => {
  if (!VR.pairs) return null; const a = l.projectionMatrix.elements, b = r.projectionMatrix.elements, u = l.viewport, v = r.viewport, e = duo.m.copy(l.matrixWorldInverse).multiply(r.matrixWorld).elements, d = e[12];
  if (!u || !v || v.x !== (mv.on ? u.x : u.x + u.z) || u.z !== v.z || u.y !== v.y || u.w !== v.w || Math.abs(a[5] - b[5]) > 1e-4 * a[5] || Math.abs(a[9] - b[9]) > 1e-4 || Math.abs(e[0] - 1) > 2e-6 || Math.abs(e[5] - 1) > 2e-6 || !(d > 0) || Math.abs(e[13]) > .01 * d || Math.abs(e[14]) > .01 * d) return null;
  const c = duo.cam, h = d / 2, p = c.projectionMatrix.copy(l.projectionMatrix).elements; p[0] = Math.min(a[0], b[0]); p[8] = 0; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  c.matrixWorld.copy(l.matrixWorld).multiply(duo.m.makeTranslation(h, 0, 0)); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.near = l.near; c.far = l.far; c.layers.mask = l.layers.mask | r.layers.mask; c.viewport.set(u.x, u.y, mv.on ? u.z : u.z * 2, u.w);
  VR.u.vrEyeL.value.set(a[0], a[8], h, 1); VR.u.vrEyeR.value.set(b[0], b[8], -h, 1); VR.u.vrHalf.value.set(u.x + u.z, 1); VR.u.vrOff.value.setFromMatrixColumn(c.matrixWorld, 0).normalize().multiplyScalar(h); return c;
};
/* around the one render() call of a picture. A: Three.js's own pair of eye cameras, already where they belong */
VR.duoIn = A => { const c = A.cameras.length === 2 ? VR.duoFrom(A.cameras[0], A.cameras[1]) : null; if (!c) return false; duo.was = A; A.vrEyes = A.cameras; A.cameras = duo.list; duo.on = true; VR.duoClip(true); return true; };
VR.duoOut = () => { if (!duo.on) return; duo.on = false; VR.duoClip(false); if (duo.was) { duo.was.cameras = duo.was.vrEyes; duo.was = null; } VR.u.vrEyeL.value.w = VR.u.vrEyeR.value.w = 0; VR.u.vrHalf.value.y = 0; VR.u.vrOff.value.set(0, 0, 0); };
VR.duoClip = on => { if (!VR.clipHW) return; const gl = VR.gl; on ? gl.enable(VR.clipHW.CLIP_DISTANCE0_WEBGL + 5) : gl.disable(VR.clipHW.CLIP_DISTANCE0_WEBGL + 5); };
