/* built by _vr/build.py. Do not edit */
/* ---------- The wrapper: lets an untouched flat game live inside the VR page ----------
   Each game's sources run inside one function (see build.py). The names they expect from a browser page are handed in
   as arguments from here: their own hidden page, their own storage keys, their own copy of THREE that shares one renderer. */
const VR = window.VR = { stamp: '9a4dca01', look: {}, tier: null, calm: matchMedia('(prefers-reduced-motion:reduce)').matches, renderer: null, games: {}, q: new URLSearchParams(location.search) };
const VR_GAMES = window.VR_GAMES = {};

VR.env = (id, base, shell) => {
  const el = document.createElement('div'); el.id = 'shell-' + id; el.style.display = 'none'; document.body.appendChild(el);
  const root = el.attachShadow({ mode: 'open' }); root.innerHTML = '<style>' + shell.css + '</style><div id="vrbody">' + shell.html + '</div>'; const body = root.getElementById('vrbody');
  const bus = {}, on = (t, f) => { (bus[t] = bus[t] || []).push(f); }, off = (t, f) => { bus[t] = (bus[t] || []).filter(g => g !== f); };
  const rel = u => typeof u !== 'string' || /^([a-z]+:|\/)/i.test(u) ? u : base + u;
  const doc = new Proxy({}, { get(_, k) {
    switch (k) {
      case 'getElementById': return i => root.getElementById(i);
      case 'querySelector': return q => root.querySelector(q);
      case 'querySelectorAll': return q => root.querySelectorAll(q);
      case 'body': case 'documentElement': return body;
      case 'hidden': return false;
      case 'visibilityState': return 'visible';
      case 'activeElement': return root.activeElement || body;
      case 'addEventListener': return on;
      case 'removeEventListener': return off;
      default: { const v = document[k]; return typeof v === 'function' ? v.bind(document) : v; }
    }
  }, set() { return true; } });
  const store = { getItem: k => localStorage.getItem('vr:' + k), setItem: (k, v) => { if (!VR.noSave) localStorage.setItem('vr:' + k, v); }, removeItem: k => { if (!VR.noSave) localStorage.removeItem('vr:' + k); } };
  const loc = new Proxy({}, { get: (_, k) => k === 'href' ? location.href : k === 'search' ? '' : k === 'hash' ? '' : typeof location[k] === 'function' ? () => 0 : location[k], set(_, k) { if (k === 'href') VR.leave && VR.leave(id); return true; } });
  /* one shared renderer. The games size it and pick its colour space at boot; in the headset neither is theirs to set */
  const T = Object.assign({}, THREE);
  T.WebGLRenderer = function () { return VR.rendererFor(id); };
  T.TextureLoader = class extends THREE.TextureLoader { load(u, a, b, c) { return super.load(rel(u), a, b, c); } };
  const own = { FPTEST: 1, KNTEST: 1, VRHOST: 1, THREE: T, claude: undefined, FP_HOME: undefined, njStat: undefined, localStorage: store, document: doc, location: loc };
  const win = new Proxy(own, { get(o, k) { if (k in o) return o[k]; const v = window[k]; return typeof v === 'function' && !/^[A-Z]/.test(String(k)) ? v.bind(window) : v; }, has: (o, k) => k in o || k in window, set(o, k, v) { o[k] = v; return true; } });
  const mm = q => ({ matches: /coarse/.test(q) ? !!(VR.tier && VR.tier.phone) : /reduced-motion/.test(q) ? VR.calm : false, addEventListener() { }, addListener() { } });
  const Img = function (w, h) { const im = new window.Image(w, h), d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'); Object.defineProperty(im, 'src', { get() { return d.get.call(im); }, set(v) { d.set.call(im, rel(v)); }, configurable: true }); return im; };
  const Aud = function (u) { return u === undefined ? new window.Audio() : new window.Audio(rel(u)); };
  /* the flat camera frames what the chest's window frames: 1.30 m wide, 1.00 m deep, seen from 0.70 rad */
  const size = VR.flatSize || [1616, 800];
  return { id, root, body, bus, emit(t, e = {}) { for (const f of bus[t] || []) f(e); }, T,
    args: { window: win, document: doc, location: loc, localStorage: store, addEventListener: on, removeEventListener: off, requestAnimationFrame: f => setTimeout(() => f(performance.now()), 0), cancelAnimationFrame: clearTimeout, innerWidth: size[0], innerHeight: size[1], devicePixelRatio: 1, matchMedia: mm, fetch: (u, o) => fetch(rel(u), o), Image: Img, Audio: Aud, self: win, THREE: T } };
};

/* runs a game's function with its stand-ins. Returns the adapter */
VR.make = id => { const g = VR_GAMES[id], env = VR.env(id, g.base, g.shell); const a = g.run(VR, env, ...g.names.map(n => env.args[n])); a.env = env; return VR.games[id] = a; };

/* ---------- Shader patch: the window's cut, the dark toward its walls, the haze at the back, the game's grade ----------
   Three.js calls onBuild for every material just before it is compiled. In the eye pass that is where each shader gets its
   last step: "main" is renamed and a new one runs it. The flat games' shaders are not edited. */
const WIN = { x: .65, z: .5, y0: -.06 };
VR.u = {
  vrBox: { value: new THREE.Matrix4() },      /* world to rig metres */
  vrHead: { value: new THREE.Vector3() },     /* the middle of the head, in world units */
  vrHero: { value: new THREE.Vector4() },     /* the one to keep in sight: position, and the radius of the hole in front of him */
  vrWin: { value: new THREE.Vector4(WIN.x, WIN.z, WIN.y0, .075) },   /* half width, half depth, floor, width of the dark band */
  vrDim: { value: 1 },
  vrHaze: { value: new THREE.Vector4(0, 0, 0, 0) },                 /* colour at the back wall before the grade, and how much */
};
VR.eyes = false; VR.clipHW = null; VR.lookId = 'host';
VR.look.host = { glsl: 'vec3 vrGrade(vec3 c){ return c; }', uniforms: {} };

VR.optOf = m => { const o = m.userData && m.userData.vr; return o === false ? { cut: false, grade: false } : Object.assign({ cut: true, grade: true, see: false }, o || {}); };
const VR_VERT = (cut, hw) => `
${hw ? 'out highp float gl_ClipDistance[5];' : ''}
${cut ? 'uniform mat4 vrBox; uniform vec4 vrWin; varying highp vec3 vrP; varying highp vec3 vrW;' : ''}
void main(){ vr_main_();
${cut ? `  { highp vec4 c_ = gl_Position; highp vec3 v_ = vec3((c_.x + projectionMatrix[2][0] * c_.w) / projectionMatrix[0][0], (c_.y + projectionMatrix[2][1] * c_.w) / projectionMatrix[1][1], -c_.w);
    vrW = v_ * mat3(viewMatrix) + cameraPosition; vrP = (vrBox * vec4(vrW, 1.)).xyz; }
  ${hw ? 'gl_ClipDistance[0] = vrWin.x - vrP.x; gl_ClipDistance[1] = vrWin.x + vrP.x; gl_ClipDistance[2] = vrWin.y - vrP.z; gl_ClipDistance[3] = vrWin.y + vrP.z; gl_ClipDistance[4] = vrP.y - vrWin.z;' : ''}` : `${hw ? 'for (int i_ = 0; i_ < 5; i_++) gl_ClipDistance[i_] = 1.;' : ''}`}
}`;
const VR_FRAG = (o, look, hw) => `
${o.cut ? 'uniform vec4 vrWin; uniform float vrDim; uniform vec4 vrHaze; varying highp vec3 vrP; varying highp vec3 vrW;' : ''}
${o.see ? 'uniform vec3 vrHead; uniform vec4 vrHero;' : ''}
${o.grade ? look.glsl : ''}
void main(){
${o.cut && !hw ? '  if (abs(vrP.x) > vrWin.x || abs(vrP.z) > vrWin.y || vrP.y < vrWin.z) discard;' : ''}
${o.see ? `  if (vrHero.w > 0.) { vec3 a_ = vrHero.xyz - vrHead, b_ = vrW - vrHead; float t_ = dot(a_, b_) / dot(a_, a_); if (t_ < .985 && t_ > .1 && vrW.y > vrHero.y - .65) { float r_ = length(b_ - a_ * t_) / (vrHero.w * (.35 + .65 * t_)); if (r_ < 1.) { float k_ = smoothstep(.62, 1., r_) * smoothstep(.985, .97, t_) + smoothstep(.97, .985, t_); if (k_ < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) + .001) discard; } } }` : ''}
  vr_main_();
${o.cut ? `  float e_ = min(vrWin.x - abs(vrP.x), vrP.z > 0. ? vrWin.y - vrP.z : (vrWin.y + vrP.z)${o.add ? ' * .45' : ' + 9. * vrHaze.w'}); e_ = smoothstep(0., vrWin.w, e_); e_ *= e_ * (3. - 2. * e_);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vrHaze.rgb, vrHaze.w * ${o.add ? '0.' : 'smoothstep(-vrWin.y + .20, -vrWin.y + .01, vrP.z)'});` : ''}
${o.grade ? '  gl_FragColor.rgb = vrGrade(max(gl_FragColor.rgb, 0.));' : ''}
${o.cut ? `  gl_FragColor.rgb *= e_ * vrDim; ${o.fade ? 'gl_FragColor.a *= e_;' : ''}` : ''}
}`;
const vrMain = /void\s+main\s*\(\s*(void)?\s*\)\s*\{/;
VR.patch = (s, m) => {
  if (s.vertexShader.includes('vr_main_')) return;
  const o = VR.optOf(m), look = VR.look[VR.lookId] || VR.look.host, hw = !!VR.clipHW;
  if (m.blending === THREE.AdditiveBlending) o.add = true; if (m.transparent && m.blending !== THREE.AdditiveBlending) o.fade = true;
  if (!vrMain.test(s.vertexShader) || !vrMain.test(s.fragmentShader)) { console.warn('VR: no main in', m.type, m.name); return; }
  Object.assign(s.uniforms, VR.u, o.grade ? look.uniforms : {});
  s.vertexShader = s.vertexShader.replace(vrMain, 'void vr_main_(){') + VR_VERT(o.cut, hw);
  if (o.cut || o.grade || o.see) s.fragmentShader = s.fragmentShader.replace(vrMain, 'void vr_main_(){') + VR_FRAG(o, look, hw);
};
{ const P = THREE.Material.prototype, key0 = P.customProgramCacheKey;
  P.onBuild = function (obj, params) {
    if (!VR.eyes || this.isMeshDepthMaterial || this.isMeshDistanceMaterial || this.__vr) return; this.__vr = 1;
    const f = this.onBeforeCompile, own = Object.prototype.hasOwnProperty.call(this, 'customProgramCacheKey') ? this.customProgramCacheKey : null, id = VR.lookId, opt = JSON.stringify(VR.optOf(this));
    this.onBeforeCompile = function (s, r) { f.call(this, s, r); VR.patch(s, this); };
    const base = own ? own.call(this) : f.toString(); this.customProgramCacheKey = () => 'vr|' + id + opt + base;
  };
  P.customProgramCacheKey = function () { return VR.eyes ? 'vr|' + VR.lookId + JSON.stringify(VR.optOf(this)) + this.onBeforeCompile.toString() : key0.call(this); };
}

/* Clip distances cut the miniature at the walls without a discard in every pixel, which keeps the headset chip's hidden-surface
   rejection. Not every driver has them, or has them right, so a tiny test picture decides. */
VR.testClip = gl => {
  if (VR.q.get('clip') === '0') return null; const ext = gl.getExtension('WEBGL_clip_cull_distance'); if (!ext) return null;
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\n#extension GL_ANGLE_clip_cull_distance : require\nprecision highp float;\nout highp float gl_ClipDistance[5];\nvoid main(){ vec2 q = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2. - 1.; gl_Position = vec4(q, 0., 1.); for (int i = 0; i < 5; i++) gl_ClipDistance[i] = 1.; gl_ClipDistance[3] = q.x; gl_ClipDistance[4] = q.y; }'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision mediump float;\nout vec4 o;\nvoid main(){ o = vec4(1.); }')); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  const tex = gl.createTexture(), fb = gl.createFramebuffer(), vao = gl.createVertexArray(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 8, 8, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.viewport(0, 0, 8, 8); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(p); gl.bindVertexArray(vao); for (let i = 0; i < 5; i++) gl.enable(ext.CLIP_DISTANCE0_WEBGL + i); gl.drawArrays(gl.TRIANGLES, 0, 3); for (let i = 0; i < 5; i++) gl.disable(ext.CLIP_DISTANCE0_WEBGL + i);
  const px = new Uint8Array(256); gl.readPixels(0, 0, 8, 8, gl.RGBA, gl.UNSIGNED_BYTE, px); const at = (x, y) => px[(y * 8 + x) * 4], ok = at(6, 6) === 255 && at(1, 6) === 0 && at(6, 1) === 0 && at(1, 1) === 0 && !gl.getError();
  gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null); gl.useProgram(null); gl.deleteTexture(tex); gl.deleteFramebuffer(fb); gl.deleteProgram(p); gl.deleteVertexArray(vao);
  if (!ok) return null;
  const src0 = gl.shaderSource.bind(gl); gl.shaderSource = (s, src) => src0(s, src.includes('gl_ClipDistance') && !src.includes('GL_ANGLE_clip_cull_distance') ? src.replace(/^#version 300 es\n?/, '#version 300 es\n#extension GL_ANGLE_clip_cull_distance : require\n') : src);
  return ext;
};
VR.clipOn = on => { if (!VR.clipHW) return; const gl = VR.gl; for (let i = 0; i < 5; i++) on ? gl.enable(VR.clipHW.CLIP_DISTANCE0_WEBGL + i) : gl.disable(VR.clipHW.CLIP_DISTANCE0_WEBGL + i); };

/* ---------- The engine: one renderer, the headset session, the player as a giant, the loop ---------- */
const { Vector3: V3, Quaternion: Q4, Matrix4: M4 } = THREE;
const vrClamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), vrMix = (a, b, t) => a + (b - a) * t, vrStep = (a, b, x) => { const t = vrClamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const UPY = new V3(0, 1, 0);

/* What each headset is asked to carry. ?q=low|mid|high forces one, ?scale= sets the sharpness */
VR.pickTier = () => {
  const ua = navigator.userAgent, quest = /Quest|OculusBrowser/i.test(ua), old = /Quest 2|Quest Pro/i.test(ua) || (quest && !/Quest 3/i.test(ua)), id = VR.q.get('q') || (quest ? (old ? 'low' : 'mid') : 'high');
  const t = { low: { phone: true, scale: .95, fov: 1, every: 3, shadow: 1024 }, mid: { phone: true, scale: 1.2, fov: .6, every: 2, shadow: 1536 }, high: { phone: false, scale: 1.25, fov: 0, every: 1, shadow: 2048 } }[id] || {}; t.id = id; if (VR.q.get('scale')) t.scale = +VR.q.get('scale'); return t;
};

const seat = { o: new V3(), yaw: 0, H: .62, dist: .92, up: .62, size: 1, ready: false, tune: { H: 0, d: 0 } };   /* where the chest stands in the player's room, metres */
const rig = new THREE.Group(), rigS = new THREE.Group(), vrCam = new THREE.PerspectiveCamera(55, 1.6, .5, 3000); rig.add(vrCam, rigS); rig.matrixAutoUpdate = true;
const lobby = new THREE.Scene(); lobby.name = 'lobby';
const seen = { x: 0, y: 0, z: 0, yaw: 0, s: 20, dim: 1, scene: null };          /* what the chest shows, eased */
const headR = { p: new V3(0, .62, .92), q: new Q4() };                          /* the head in rig metres */
const flatHead = { x: 0, y: .62, z: .92, tx: 0, ty: -.02, tz: .06, fov: 56, up: 1 };      /* without a headset */
VR.toWorld = new M4().makeScale(20, 20, 20); VR.S = 20; VR.frameN = 0; VR.now = 0; VR.xr = null; VR.ar = false; VR.cur = null; VR.mode = 'boot';

VR.init = canvas => {
  VR.tier = VR.pickTier();
  const r = VR.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false, alpha: true, preserveDrawingBuffer: !!VR.q.get('shots') }); VR.gl = r.getContext();
  VR.clipHW = VR.testClip(VR.gl); r.resetState(); r.setClearColor(0x000000, 0);
  r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false; r.xr.enabled = true; r.xr.setReferenceSpaceType('local-floor'); r.xr.setFramebufferScaleFactor(VR.tier.scale); r.info.autoReset = false;
  { const sm = r.shadowMap, draw = sm.render.bind(sm); sm.render = (l, sc, c) => { const a = r.info.render, c0 = a.calls, t0 = a.triangles; VR.clipOn(false); draw(l, sc, c); VR.clipOn(VR.eyes); VR.shadowInfo = { calls: a.calls - c0, tris: a.triangles - t0 }; }; }
  VR.size(); addEventListener('resize', VR.size); r.setAnimationLoop(VR.loop);
};
VR.size = () => { if (VR.xr) return; const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2); VR.renderer.setPixelRatio(d); VR.renderer.setSize(w, h, false); vrCam.aspect = w / h; VR.eyeH = h * d; };
/* the games get the shared renderer. What they set for themselves is remembered per game; size and pixel ratio are not theirs */
VR.rendererFor = id => { const r = VR.renderer, keep = { type: THREE.PCFShadowMap }, sm = new Proxy(r.shadowMap, { get: (o, k) => k === 'type' ? keep.type : o[k], set(o, k, v) { if (k === 'type') { keep.type = v; o.type = v; } else if (k === 'needsUpdate') o.needsUpdate = v; return true; } });
  const f = new Proxy(r, { get(o, k) { if (k === 'setSize' || k === 'setPixelRatio' || k === 'setAnimationLoop') return () => { }; if (k === 'shadowMap') return sm; const v = o[k]; return typeof v === 'function' ? v.bind(o) : v; }, set(o, k, v) { if (k !== 'outputColorSpace') o[k] = v; return true; } }); f.keep = keep; (VR.facade = VR.facade || {})[id] = { keep }; return f; };

/* ---------- the headset ---------- */
VR.enter = async (ar = false) => {
  const mode = ar ? 'immersive-ar' : 'immersive-vr', s = await navigator.xr.requestSession(mode, { requiredFeatures: ['local-floor'], optionalFeatures: ['bounded-floor', 'hand-tracking'] });
  VR.ar = ar; VR.xr = s; seat.ready = false; await VR.renderer.xr.setSession(s); VR.renderer.xr.setFoveation(VR.tier.fov);
  if (s.updateTargetFrameRate && s.supportedFrameRates && [...s.supportedFrameRates].includes(72)) s.updateTargetFrameRate(+VR.q.get('hz') || 72).catch(() => { });
  s.addEventListener('end', () => { VR.xr = null; VR.ar = false; seat.ready = false; VR.size(); VR.on && VR.on('left'); }); s.addEventListener('visibilitychange', () => { if (s.visibilityState !== 'visible') VR.on && VR.on('hidden'); }); VR.on && VR.on('entered'); return s;
};
const _a = new V3(), _b = new V3(), _q = new Q4(), _q2 = new Q4(), _m = new M4(), _s = new V3(1, 1, 1), xrToRig = new M4();
/* Puts the chest in front of the player: the middle of the miniature `up` below the eyes and `dist` ahead of them */
VR.recentre = (hp, hq) => { const f = _a.set(0, 0, -1).applyQuaternion(hq); f.y = 0; f.normalize(); seat.yaw = Math.atan2(-f.x, -f.z); seat.H = vrClamp(hp.y - seat.up, .42, 1.1) + seat.tune.H; seat.o.set(hp.x + f.x * (seat.dist + seat.tune.d), seat.H, hp.z + f.z * (seat.dist + seat.tune.d)); seat.ready = true; seat.fix(); VR.on && VR.on('seat', seat.H); };
seat.fix = () => { _q.setFromAxisAngle(UPY, seat.yaw); _m.compose(seat.o, _q, _s.set(1, 1, 1)); xrToRig.copy(_m).invert(); };
seat.fix();

/* ---------- the loop ---------- */
let vrLast = 0;
VR.loop = (t, xf) => { const dt = Math.min(Math.max((t - vrLast) / 1000, 0), .1); vrLast = t; if (VR.hold) return; VR.tick(dt, xf); };
VR.tick = (dt, xf = null) => {
  const r = VR.renderer; VR.frameN++; VR.now += dt; r.info.reset(); const eyeRT = r.getRenderTarget();
  if (xf) { const pose = xf.getViewerPose(r.xr.getReferenceSpace()); if (pose) { _m.fromArray(pose.transform.matrix).decompose(_a, _q, _s); const p = _a.clone(), q = _q.clone(); if (!seat.ready) VR.recentre(p, q); headR.p.copy(p).applyMatrix4(xrToRig); headR.q.copy(_q2.setFromAxisAngle(UPY, -seat.yaw)).multiply(q); } }
  else { const up = VR.mode === 'doors' || VR.mode === 'boot' ? 1 : VR.mode === 'opening' || VR.mode === 'closing' ? 1 - opening.t : 0; flatHead.up += (up - flatHead.up) * (dt > .09 ? 1 : 1 - Math.exp(-dt * 4)); headR.p.set(flatHead.x, flatHead.y, flatHead.z + .28 * flatHead.up); _m.lookAt(headR.p, _a.set(flatHead.tx, flatHead.ty + .44 * flatHead.up, flatHead.tz), UPY); headR.q.setFromRotationMatrix(_m); }
  VR.input && VR.input(dt, xf);
  /* the game's step and every off-screen picture it draws: before the eyes, never between them */
  const g = VR.cur; r.xr.enabled = false; VR.eyes = false; r.setRenderTarget(null); if (g && VR.mode === 'play') g.step(dt); VR.offscreen && VR.offscreen(dt); r.setRenderTarget(null);
  /* which part of the world the chest frames */
  const scene = g && VR.stage ? g.scene() : lobby, v = VR.view_ || (VR.view_ = { x: 0, y: 0, z: 0, yaw: 0, s: 20, dim: 1 }); if (g && VR.stage) g.view(v); else Object.assign(v, { x: 0, y: 0, z: 0, yaw: 0, s: 20, dim: 1 });
  const cut = scene !== seen.scene; if (cut) { if (rig.parent !== scene) scene.add(rig); seen.scene = scene; } const kS = cut || v.snap ? 1 : 1 - Math.exp(-dt * 3.2); v.snap = 0;
  seen.s += (v.s / seat.size - seen.s) * kS; seen.x = v.x; seen.y = v.y; seen.z = v.z; seen.yaw = v.yaw; seen.dim = v.dim === undefined ? 1 : 1 - v.dim;
  const S = seen.s; rig.position.set(seen.x, seen.y, seen.z); rig.quaternion.setFromAxisAngle(UPY, seen.yaw); rigS.scale.setScalar(S); rig.updateMatrix(); VR.S = S;
  _m.copy(rig.matrix).scale(_s.set(S, S, S)); VR.u.vrBox.value.copy(_m).invert(); VR.toWorld = (VR.toWorld || new M4()).copy(_m); VR.u.vrHead.value.copy(headR.p).applyMatrix4(_m); VR.u.vrDim.value = seen.dim * (VR.fade === undefined ? 1 : VR.fade);
  VR.dress && VR.dress(dt);
  /* the shadow map is drawn inside render(), before the eye buffer is cleared, so the eyes are still one unbroken pass */
  const sm = r.shadowMap, sun = g && VR.stage && g.sun ? g.sun() : null; sm.autoUpdate = false; sm.needsUpdate = !!sun && (cut || VR.frameN % VR.tier.every === 0 || !sun.shadow.map); if (sun && VR.facade[g.id]) sm.type = VR.facade[g.id].keep.type;
  /* the eyes */
  VR.lookId = g && VR.stage ? g.id : 'host'; VR.eyes = true; r.xr.enabled = true; r.setRenderTarget(eyeRT);
  if (r.xr.isPresenting) { for (const c of r.xr.getCamera().cameras) { c.matrix.premultiply(xrToRig); const e = c.matrix.elements; e[12] *= S; e[13] *= S; e[14] *= S; } }
  else { vrCam.fov = flatHead.fov; vrCam.position.copy(headR.p).multiplyScalar(S); vrCam.quaternion.copy(headR.q); vrCam.updateProjectionMatrix(); }
  r.setClearColor(0x060403, VR.ar ? 0 : 1);
  VR.clipOn(true); r.render(scene, vrCam); VR.clipOn(false); VR.eyes = false;
  VR.stats && VR.stats(dt, xf);
};
/* compile everything a scene holds ahead of time, so the first look does not stutter */
VR.warm = scene => { VR.eyes = true; try { VR.renderer.compile(scene, vrCam); } finally { VR.eyes = false; } };

/* ---------- Hands, stick and pointer. Without a headset: keys and mouse ---------- */
const inp = { mx: 0, mz: 0, act: 0, act2: 0, actHeld: 0, act2Held: 0, pick: 0, ray: null, pause: 0, hit: null };
const hands = [0, 1].map(() => ({ src: null, on: false, m: new M4(), p: new V3(), d: new V3(0, 0, -1), was: {}, g: new THREE.Group(), side: '' }));
const flatIn = { keys: {}, x: .5, y: .5, down: 0, click: 0, alt: 0, drag: null };
let aimHand = 1; const ray0 = { o: new V3(), d: new V3() }, rayW = { o: new V3(), d: new V3() };

/* the pointer: a birch wand with a brass tip, and a thread of light to what it touches */
const wandMat = new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color() } }, vertexShader: 'attribute vec3 color; varying vec3 vC, vN, vV; void main(){ vC = color; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'varying vec3 vC, vN, vV; void main(){ vec3 n = normalize(vN); float d = .34 + .5 * max(dot(n, normalize(vec3(.4, .8, .5))), 0.) + .25 * max(n.x, 0.); float s = pow(max(dot(reflect(-normalize(vV), n), normalize(vec3(.3, .75, .55))), 0.), 24.); gl_FragColor = vec4(vC * d + vec3(1., .82, .5) * s * step(.5, vC.r) * .6, 1.); }' });
wandMat.userData.vr = false;
const beadMat = new THREE.MeshBasicMaterial({ color: 0xffdc96, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .9 }); beadMat.userData.vr = false;
function makeWand() {
  const parts = [[new THREE.CylinderGeometry(.0042, .0072, .20, 9), 0xd9cdb8, -.03], [new THREE.CylinderGeometry(.0085, .0095, .055, 12), 0x5a2f17, .098], [new THREE.CylinderGeometry(.0101, .0101, .006, 12), 0xc9973f, .068], [new THREE.CylinderGeometry(.0101, .0101, .006, 12), 0xc9973f, .126], [new THREE.SphereGeometry(.0066, 12, 9), 0xe0ae52, -.133]], P = [], N = [], C = [], I = []; const c = new THREE.Color();
  for (const [g, col, z] of parts) { g.rotateX(-Math.PI / 2); g.translate(0, 0, z); const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal; c.set(col).convertLinearToSRGB(); for (let i = 0; i < p.count; i++) { const k = col === 0xd9cdb8 && Math.sin(p.getZ(i) * 420 + p.getX(i) * 900) > .72 ? .35 : 1; P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.r * k, c.g * k, c.b * k); } for (const i of g.index.array) I.push(b + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const m = new THREE.Mesh(g, wandMat); m.position.z = .03; return m;
}
const beam = new THREE.Mesh(new THREE.CylinderGeometry(.0009, .0004, 1, 5, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -.5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: .5 } }, vertexShader: 'varying float vZ; void main(){ vZ = -position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float vZ; uniform float uA; void main(){ gl_FragColor = vec4(vec3(1., .82, .5) * uA * mix(.9, .25, vZ), 1.); }' }));
beam.material.userData.vr = false; beam.frustumCulled = false; const bead = new THREE.Mesh(new THREE.SphereGeometry(.0045, 12, 8), beadMat);
hands.forEach(h => { h.g.add(makeWand()); h.g.visible = false; h.g.matrixAutoUpdate = false; rigS.add(h.g); }); beam.visible = bead.visible = false; rigS.add(beam, bead);

VR.buzz = (k = .5, ms = 40, all = false) => { for (const h of hands) { if (!h.src || !h.src.gamepad || (!all && h !== hands[aimHand])) continue; const a = h.src.gamepad.hapticActuators; if (a && a[0] && a[0].pulse) try { a[0].pulse(Math.min(1, k), ms); } catch (e) { } } };

const edge = (h, k, v) => { const w = h.was[k]; h.was[k] = v; return v && !w; };
VR.input = (dt, xf) => {
  inp.mx = inp.mz = 0; inp.act = inp.act2 = inp.pick = inp.pause = 0; inp.actHeld = inp.act2Held = 0; inp.ray = null; let trig = 0, ray = null, grips = 0, rs = [0, 0], ls = [0, 0];
  if (xf) {
    const ses = VR.xr, ref = VR.renderer.xr.getReferenceSpace(), list = ses ? [...ses.inputSources].filter(s => s.targetRayMode === 'tracked-pointer') : []; hands.forEach(h => { h.on = false; });
    list.forEach((s, i) => {
      const h = hands[s.handedness === 'left' ? 0 : s.handedness === 'right' ? 1 : i % 2], pose = xf.getPose(s.targetRaySpace, ref); h.src = s; h.side = s.handedness; if (!pose) return; h.on = true;
      h.m.fromArray(pose.transform.matrix).premultiply(xrToRig); h.p.setFromMatrixPosition(h.m); h.d.set(0, 0, -1).transformDirection(h.m); h.g.matrix.copy(h.m); h.g.matrixWorldNeedsUpdate = true;
      const gp = s.gamepad; if (!gp) return; const b = k => (gp.buttons[k] ? gp.buttons[k].value > .55 || gp.buttons[k].pressed : false), ax = gp.axes.length > 3 ? [gp.axes[2], gp.axes[3]] : [gp.axes[0] || 0, gp.axes[1] || 0], me = hands.indexOf(h);
      if (h === hands[0]) ls = ax; else rs = ax; const t = b(0), g = b(1); if (edge(h, 't', t)) { aimHand = me; trig = 1; } if (t) inp.actHeld = 1; if (edge(h, 'g', g)) inp.act2 = 1; if (g) { inp.act2Held = 1; grips++; }
      if (edge(h, 'a', b(4))) inp.act = 1; if (b(4)) inp.actHeld = 1; if (edge(h, 'b', b(5))) inp.pause = 1; if (edge(h, 's', b(3))) VR.on && VR.on('stick', me);
    });
    if (!hands[aimHand].on) aimHand = hands[1].on ? 1 : 0; const h = hands[aimHand]; if (h.on) ray = { o: h.p, d: h.d };
    hands.forEach(q => { q.g.visible = q.on; }); const pick = Math.hypot(...ls) > Math.hypot(...rs) ? ls : rs, l = Math.hypot(...pick), dz = .16; inp.both = grips > 1; inp.ls = ls; inp.rs = rs;
    if (!inp.both && l > dz) { const k = Math.min(1, (l - dz) / (1 - dz)) / l; inp.mx = pick[0] * k; inp.mz = pick[1] * k; }
  } else {
    const k = flatIn.keys, x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), z = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0), l = Math.hypot(x, z) || 1; inp.mx = x / l; inp.mz = z / l; if (k.ShiftLeft || k.ShiftRight) inp.act2Held = 1;
    if (flatIn.press) { inp.act = 1; flatIn.press = 0; } if (k.Space) inp.actHeld = 1; if (flatIn.alt) { inp.act2 = 1; flatIn.alt = 0; } if (flatIn.esc) { inp.pause = 1; flatIn.esc = 0; }
    ray0.o.copy(headR.p); ray0.d.set((flatIn.x * 2 - 1) * Math.tan(flatHead.fov * Math.PI / 360) * vrCam.aspect, (1 - flatIn.y * 2) * Math.tan(flatHead.fov * Math.PI / 360), -1).normalize().applyQuaternion(headR.q); ray = ray0; if (flatIn.click) { trig = 1; flatIn.click = 0; }
    if (hands[0].fake || hands[1].fake) { } hands.forEach(h => { h.g.visible = false; });
  }
  /* what the pointer touches: a panel first, then the miniature's ground */
  let far = 1.4, over = null; if (ray) { over = VR.uiHit ? VR.uiHit(ray, trig) : null; if (over) far = over.t; else if (ray.d.y < -.02) { const t = (.01 - ray.o.y) / ray.d.y, x = ray.o.x + ray.d.x * t, z = ray.o.z + ray.d.z * t; if (t > 0 && Math.abs(x) < WIN.x && Math.abs(z) < WIN.z) { far = t; inp.ray = rayW; rayW.o.copy(ray.o).applyMatrix4(VR.toWorld || rigS.matrixWorld); rayW.d.copy(ray.d).transformDirection(VR.toWorld || rigS.matrixWorld); } } }
  if (trig && !over) { if (inp.ray && Math.hypot(inp.mx, inp.mz) < .1) inp.pick = 1; else inp.act = 1; } if (over) { inp.act = inp.pick = 0; }
  const show = xf && ray && (over || inp.ray); beam.visible = bead.visible = !!show; if (show) { const h = hands[aimHand]; beam.matrixAutoUpdate = false; beam.matrix.copy(h.m).scale(_s.set(1, 1, far)); beam.matrixWorldNeedsUpdate = true; bead.position.copy(ray.o).addScaledVector(ray.d, far); }
  if (inp.both && xf) VR.arrange && VR.arrange(dt, ls, rs); else if (VR.arranging) VR.arrange && VR.arrange(0, null, null);
  if (VR.mode === 'play' && VR.cur && !inp.both) VR.cur.input(inp); if (inp.pause) VR.on && VR.on('pause');
};
{ const c = document.getElementById('c'), at = e => { flatIn.x = e.clientX / innerWidth; flatIn.y = e.clientY / innerHeight; };
  addEventListener('keydown', e => { if (e.repeat) return; flatIn.keys[e.code] = 1; if (e.code === 'Space') { flatIn.press = 1; e.preventDefault(); } if (e.code === 'KeyE') flatIn.alt = 1; if (e.code === 'Escape' || e.code === 'KeyP') flatIn.esc = 1; });
  addEventListener('keyup', e => { flatIn.keys[e.code] = 0; }); addEventListener('blur', () => { flatIn.keys = {}; });
  c.addEventListener('pointerdown', e => { at(e); if (e.button === 0) flatIn.click = 1; else flatIn.drag = [e.clientX, e.clientY, flatHead.x, flatHead.y]; }); addEventListener('pointermove', e => { at(e); const d = flatIn.drag; if (d) { flatHead.x = vrClamp(d[2] - (e.clientX - d[0]) * .0022, -.75, .75); flatHead.y = vrClamp(d[3] + (e.clientY - d[1]) * .0022, .12, 1.15); } }); addEventListener('pointerup', () => { flatIn.drag = null; }); c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('wheel', e => { flatHead.z = vrClamp(flatHead.z + e.deltaY * .0007, .5, 1.5); }, { passive: true }); }

/* ---------- Plates: everything that was HTML is now a small painted board on or over the chest ---------- */
class Plate {
  constructor(w, h, res, o = {}) {
    this.w = w; this.h = h; this.c = document.createElement('canvas'); this.c.width = Math.round(w * res); this.c.height = Math.round(h * res); this.g = this.c.getContext('2d'); this.W = this.c.width; this.H = this.c.height;
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.NoColorSpace; this.tex.premultiplyAlpha = true; this.tex.anisotropy = 8; this.tex.generateMipmaps = true; this.tex.minFilter = THREE.LinearMipmapLinearFilter;
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, side: o.double ? THREE.DoubleSide : THREE.FrontSide, depthTest: !o.over, uniforms: { t: { value: this.tex }, uA: { value: 1 }, uL: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; uniform sampler2D t; uniform float uA, uL; void main(){ vec4 c = texture2D(t, vU, -.6); gl_FragColor = vec4(c.rgb * uL, c.a) * uA; }' }); this.mat.userData.vr = false;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.mat); this.mesh.renderOrder = o.order || 40; this.key = null; this.a = 0; this.want = 1; if (o.parent !== null) (o.parent || rigS).add(this.mesh);
  }
  draw(key, f) { if (key === this.key) return; this.key = key; const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.W, this.H); f(g, this.W, this.H); this.tex.needsUpdate = true; }
  show(v, dt, k = 7) { this.a += ((v ? 1 : 0) - this.a) * (1 - Math.exp(-dt * k)); this.mesh.visible = this.a > .01; this.mat.uniforms.uA.value = this.a; }
}
const UIK = { fp: { big: '"UnifrakturCook"', text: '"Fondamento"', ink: '#fff3dc', gold: '#f3c566', dim: '#cdb48c', dark: 'rgba(34,18,8,.93)', line: '#b98a3e' }, kn: { big: '"Grenze Gotisch"', text: '"IM Fell English"', ink: '#eaf1fb', gold: '#e2b15c', dim: '#a9b6cf', dark: 'rgba(8,16,34,.94)', line: '#b98a3e' }, host: { big: '"Grenze Gotisch"', text: '"IM Fell English"', ink: '#fff3dc', gold: '#f3c566', dim: '#cdb48c', dark: 'rgba(24,13,7,.95)', line: '#b98a3e' } };
const F_ = (k, px, big, it) => `${it ? 'italic ' : ''}${big ? '700 ' : ''}${px}px ${big ? k.big : k.text}, Georgia, serif`;
/* an enamel plaque in a worn brass frame */
function plaque(g, x, y, w, h, r, k, o = {}) {
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = o.fill || k.dark; g.fill(); const s = g.createLinearGradient(x, y, x, y + h); s.addColorStop(0, 'rgba(255,240,210,.10)'); s.addColorStop(.45, 'rgba(255,240,210,.02)'); s.addColorStop(1, 'rgba(0,0,0,.22)'); g.fillStyle = s; g.fill();
  const b = g.createLinearGradient(x, y, x + w, y + h); b.addColorStop(0, '#f0cf86'); b.addColorStop(.3, '#9a6a27'); b.addColorStop(.55, '#e3b862'); b.addColorStop(.8, '#7d5420'); b.addColorStop(1, '#d9aa55'); g.lineWidth = o.lw || Math.max(3, h * .028); g.strokeStyle = b; g.stroke(); g.lineWidth = Math.max(1, h * .008); g.strokeStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.roundRect(x + h * .035, y + h * .035, w - h * .07, h - h * .07, Math.max(1, r - h * .03)); g.stroke(); g.restore();
}
function words(g, t, x, y, font, fill, o = {}) { g.font = font; g.textAlign = o.al || 'left'; g.textBaseline = o.base || 'middle'; if (o.max && g.measureText(t).width > o.max) { const q = o.max / g.measureText(t).width; g.save(); g.translate(x, y); g.scale(q, q); x = y = 0; } if (o.halo) { g.lineJoin = 'round'; g.lineWidth = o.halo; g.strokeStyle = o.hc || 'rgba(20,9,3,.9)'; g.strokeText(t, x, y); } g.fillStyle = fill; g.fillText(t, x, y); if (o.max && x === 0 && y === 0) g.restore(); return g.measureText(t).width; }
/* the flat games' own icons, drawn once from their page */
const iconCache = {}; VR.icon = (env, sel, key) => { if (iconCache[key]) return iconCache[key]; const e = env.root.querySelector(sel); if (!e) return null; const s = e.cloneNode(true); s.removeAttribute('hidden'); s.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); s.setAttribute('width', 256); s.setAttribute('height', 256); const im = new window.Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(s)); im.onload = () => { VR.iconN = (VR.iconN || 0) + 1; }; return iconCache[key] = im; };
const pic = (g, im, x, y, s) => { if (im && im.complete && im.naturalWidth) g.drawImage(im, x, y, s, s); };

const ui = {
  rail: new Plate(1.04, .108, 2300, { order: 41 }), say: new Plate(.92, .19, 1400, { order: 60, over: true }), tag: new Plate(.15, .034, 2300, { order: 61, over: true }), eye: new Plate(.07, .07, 1600, { order: 62, over: true }), r1: new Plate(.06, .06, 1800, { order: 63, over: true }), r2: new Plate(.06, .06, 1800, { order: 63, over: true }), stats: new Plate(.44, .30, 1500, { order: 70, over: true }), menu: new Plate(.56, .44, 1500, { order: 65, over: true }), arrows: [0, 1, 2].map(() => new Plate(.075, .075, 1400, { order: 58, over: true })),
  buttons: [], hover: -1, cards: null, title: '', sub: '' };
ui.rail.mesh.rotation.x = -.815; ui.rail.mesh.position.set(0, -.0035, .5592); ui.say.mesh.position.set(0, .43, -.18); ui.menu.mesh.position.set(0, .27, .30); ui.menu.mesh.rotation.x = -.50; ui.stats.mesh.position.set(.62, .24, .42); ui.stats.mesh.rotation.set(-.45, -.55, 0, 'YXZ');
for (const p of [ui.say, ui.tag, ui.eye, ui.r1, ui.r2, ui.stats, ui.menu, ...ui.arrows]) p.mesh.visible = false;
const faceHead = (m, tilt = 1) => { _b.copy(headR.p).sub(m.position); m.rotation.set(-Math.atan2(_b.y, Math.hypot(_b.x, _b.z)) * tilt, Math.atan2(_b.x, _b.z), 0, 'YXZ'); };
/* a point of the game's world in the chest's own metres */
const inRig = (p, out) => out.set(p.x, p.y, p.z).applyMatrix4(VR.u.vrBox.value);

/* ---------- the pointer on plates and cards ---------- */
const caster = new THREE.Raycaster(), hitList = [];
VR.uiHit = (ray, trig) => {
  hitList.length = 0; if (ui.menu.mesh.visible && ui.menu.a > .5) hitList.push(ui.menu.mesh); if (ui.stats.mesh.visible && ui.stats.a > .5) hitList.push(ui.stats.mesh); if (VR.mode === 'doors' && ui.cards) hitList.push(...ui.cards.map(c => c.mesh)); if (!hitList.length) { ui.hover = -1; return null; }
  const M = VR.toWorld; caster.ray.origin.copy(ray.o).applyMatrix4(M); caster.ray.direction.copy(ray.d).transformDirection(M); caster.near = 0; caster.far = 1e5; caster.layers.enableAll(); const h = caster.intersectObjects(hitList, false)[0]; let hov = -1, card = -1;
  if (h && h.uv) { if (h.object === ui.menu.mesh) { const x = h.uv.x * ui.menu.W, y = (1 - h.uv.y) * ui.menu.H; hov = ui.buttons.findIndex(b => !b.off && x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h); if (hov !== ui.hover && hov >= 0) VR.buzz(.12, 12); if (trig && hov >= 0) { VR.buzz(.5, 28); ui.buttons[hov].f(); } } else if (h.object === ui.stats.mesh) { if (trig) VR.on && VR.on('stats'); } else { card = ui.cards.findIndex(c => c.mesh === h.object); if (card !== ui.card && card >= 0) VR.buzz(.15, 14); if (trig && card >= 0) { VR.buzz(.7, 40); ui.cards[card].f(); } } }
  ui.hover = hov; ui.card = card; return h ? { t: h.distance / VR.S } : null;
};
ui.panel = (title, sub, list) => { ui.title = title; ui.sub = sub; ui.list = list; ui.buttons = []; ui.menu.key = null; ui.menuOn = !!list; };
function drawMenu() {
  const k = UIK[VR.cur && VR.stage ? VR.cur.id : 'host'], L = ui.list || []; if (!L.length) return; ui.menu.draw([ui.title, ui.sub, ui.hover, L.map(b => b.t).join(), document.fonts ? document.fonts.status : ''].join('|'), (g, W, H) => {
    plaque(g, 6, 6, W - 12, H - 12, 34, k, { lw: 9 }); words(g, ui.title, W / 2, H * .125, F_(k, H * .125, 1), k.gold, { al: 'center', max: W * .88 }); let y = H * .2; const subs = Array.isArray(ui.sub) ? ui.sub : ui.sub ? [ui.sub] : []; for (const s of subs) { words(g, s, W / 2, y + H * .035, F_(k, H * .052, 0, 1), k.dim, { al: 'center', max: W * .9 }); y += H * .062; }
    const n = L.length, two = n > 5, rows = two ? Math.ceil(n / 2) : n, top = y + H * .03, bh = Math.min(H * .135, (H * .94 - top) / rows - H * .018); ui.buttons = L.map((b, i) => { const col = two ? i % 2 : 0, row = two ? i >> 1 : i, w = two ? W * .435 : W * .72, x = two ? W * .055 + col * W * .455 : W * .14, yy = top + row * (bh + H * .018); return { x, y: yy, w, h: bh, f: b.f, off: b.off }; });
    L.forEach((b, i) => { const q = ui.buttons[i], on = ui.hover === i; plaque(g, q.x, q.y, q.w, q.h, q.h * .3, k, { fill: b.off ? 'rgba(60,50,40,.35)' : on ? (k === UIK.kn ? 'rgba(150,26,24,.98)' : 'rgba(168,34,20,.98)') : 'rgba(70,40,18,.8)', lw: on ? 7 : 4 }); words(g, b.t, q.x + q.w / 2, q.y + q.h * .53, F_(k, q.h * .52, 0), b.off ? k.dim : k.ink, { al: 'center', max: q.w * .9 }); }); });
}
/* ---------- what the counters show ---------- */
const icons = () => (VR.iconN || 0) + (document.fonts ? document.fonts.status : '');
function railFP(h, env) {
  const k = UIK.fp, R = ui.rail, ic = [['#cW svg', 'wood', h.wood], ['#cD svg', 'deer', h.deer], ['#cT svg', 'gift', h.gift], ['#cM svg', 'mush', h.mush]], fly = h.mode === 'fly' || h.mode === 'moon', im = ic.map(q => VR.icon(env, q[0], 'fp-' + q[1])), ch = VR.icon(env, '#cC svg', 'fp-chim');
  R.draw(JSON.stringify([h.wood, h.deer, h.gift, h.mush, h.stage, h.pips, h.day, h.goal, h.hint, h.lit, fly, h.fly && Math.round(h.fly * 60), icons()]), (g, W, H) => {
    const p = H * .06, ph = H - p * 2; if (!fly) { let x = p; ic.forEach((q, i) => { const w = W * .124, v = q[2], done = v.done; plaque(g, x, p, w, ph, ph * .16, k, { fill: done ? 'rgba(24,58,34,.95)' : undefined }); pic(g, im[i], x + ph * .07, p + ph * .12, ph * .76); words(g, String(v.n), x + ph * .84, p + ph * .42, F_(k, ph * .52, 1), done ? '#bff0b8' : k.ink); words(g, 'of ' + v.of + (v.plus ? '  +' + v.plus : ''), x + ph * .84, p + ph * .8, F_(k, ph * .23, 0), k.dim, { max: w - ph * .92 }); x += w + W * .008; }); }
    else { const w = W * .225; plaque(g, p, p, w, ph, ph * .16, k); pic(g, ch, p + ph * .1, p + ph * .1, ph * .8); words(g, String(h.lit), p + ph * 1.05, p + ph * .45, F_(k, ph * .62, 1), k.ink); words(g, 'of 40 chimneys', p + ph * 1.05, p + ph * .84, F_(k, ph * .2, 0), k.dim); }
    const x0 = fly ? W * .245 : W * .532, w = fly ? W * .60 : W * .335; plaque(g, x0, p, w, ph, ph * .16, k); words(g, h.stage, x0 + ph * .16, p + ph * .27, F_(k, ph * .36, 1), k.gold, { max: w * .5 });
    if (!fly) { const n = 12, s = w * .46 / n; for (let i = 0; i < n; i++) { const cx = x0 + w * .53 + i * s + s * .4, cy = p + ph * .27, r = s * .36; g.beginPath(); g.arc(cx, cy, r, 0, 7); if (i < h.pips) { const q = g.createRadialGradient(cx - r * .3, cy - r * .35, r * .1, cx, cy, r); q.addColorStop(0, '#fff5e2'); q.addColorStop(.28, '#ff5a40'); q.addColorStop(1, '#b0140c'); g.fillStyle = q; } else g.fillStyle = 'rgba(255,243,220,.12)'; g.fill(); g.lineWidth = 2; g.strokeStyle = i < h.pips ? '#2a1708' : 'rgba(255,243,220,.55)'; g.stroke(); } } else { const bx = x0 + w * .42, bw = w * .54, by = p + ph * .27; g.fillStyle = 'rgba(255,243,220,.16)'; g.beginPath(); g.roundRect(bx, by - 7, bw, 14, 7); g.fill(); g.fillStyle = k.gold; g.beginPath(); g.roundRect(bx, by - 7, Math.max(14, bw * h.fly), 14, 7); g.fill(); g.beginPath(); g.arc(bx + bw, by, 17, 0, 7); g.fillStyle = '#fff4cf'; g.fill(); }
    words(g, h.hint || h.goal || '', x0 + ph * .16, p + ph * .7, F_(k, ph * .31, 0), h.hint ? k.gold : k.ink, { max: w - ph * .32 }); const xd = W * .876; plaque(g, xd, p, W - xd - p, ph, ph * .16, k); words(g, String(h.day), xd + (W - xd - p) / 2, p + ph * .4, F_(k, ph * .6, 1), k.gold, { al: 'center' }); words(g, 'December', xd + (W - xd - p) / 2, p + ph * .8, F_(k, ph * .25, 0), k.ink, { al: 'center' }); });
}
function railKN(h, env) {
  const k = UIK.kn, R = ui.rail, sack = VR.icon(env, '#sack svg', 'kn-sack'), hp = Math.ceil((h.hp || 0) / 10), t = Math.round((h.t || 0) * 180), line = h.end ? '' : h.hint || h.goal || '';
  R.draw(JSON.stringify([h.kids, h.total, hp, t, line, h.act2, icons()]), (g, W, H) => {
    const p = H * .06, ph = H - p * 2; plaque(g, p, p, W * .17, ph, ph * .16, k); pic(g, sack, p + ph * .1, p + ph * .08, ph * .84); words(g, String(h.kids), p + ph * 1.06, p + ph * .43, F_(k, ph * .64, 1), k.ink); words(g, 'of ' + h.total, p + ph * 1.08, p + ph * .83, F_(k, ph * .25, 0), k.dim);
    const x0 = W * .18, w = W * .22; plaque(g, x0, p, w, ph, ph * .16, k); for (let i = 0; i < 10; i++) { const cx = x0 + w * (.075 + i * .0945), on = i < hp, by = p + ph * .82, cw = w * .05; g.fillStyle = on ? '#f4e6c8' : '#5c5a58'; g.fillRect(cx - cw / 2, by - ph * .36, cw, ph * .36); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(cx + cw * .15, by - ph * .36, cw * .35, ph * .36); if (on) { const q = g.createRadialGradient(cx, by - ph * .5, 1, cx, by - ph * .5, ph * .2); q.addColorStop(0, 'rgba(255,236,170,1)'); q.addColorStop(.35, 'rgba(255,160,50,.75)'); q.addColorStop(1, 'rgba(255,110,20,0)'); g.fillStyle = q; g.fillRect(cx - ph * .2, by - ph * .72, ph * .4, ph * .44); g.fillStyle = '#fff6d2'; g.beginPath(); g.ellipse(cx, by - ph * .47, cw * .28, ph * .1, 0, 0, 7); g.fill(); } }
    const x1 = W * .408, w1 = W * .44; plaque(g, x1, p, w1, ph, ph * .16, k); words(g, line, x1 + w1 / 2, p + ph * .52, F_(k, ph * .38, 0, 1), k.ink, { al: 'center', max: w1 * .94 });
    const xd = W * .857; plaque(g, xd, p, W - xd - p, ph, ph * .16, k); const cx = xd + ph * .5, cy = p + ph * .5, r = ph * .38; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = '#0c1a38'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#c9a15a'; g.stroke(); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r * .86, -Math.PI / 2, -Math.PI / 2 + t / 180 * Math.PI); g.closePath(); g.fillStyle = 'rgba(226,87,30,.85)'; g.fill(); const a = -Math.PI / 2 + t / 180 * Math.PI; g.lineWidth = 7; g.strokeStyle = '#ffd894'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r * .8, cy + Math.sin(a) * r * .8); g.stroke(); const left = Math.max(0, 6 - t / 30); words(g, left > .99 ? String(Math.ceil(left)) : '!', xd + ph * 1.16, p + ph * .4, F_(k, ph * .52, 1), k.gold, { al: 'center' }); words(g, left > .99 ? 'hours' : 'dawn', xd + ph * 1.16, p + ph * .8, F_(k, ph * .22, 0), k.dim, { al: 'center' }); });
}
const vA = new V3(), vB = new V3(); let sayKey = '', sayT = 0, tagKey = '';
VR.uiStep = dt => {
  const g = VR.cur, on = VR.stage && g && (VR.mode === 'play' || VR.mode === 'pause'), h = on && g.hud ? g.hud() : null; VR.hudNow = h; if (h) (g.id === 'fp' ? railFP : railKN)(h, g.env); ui.rail.show(!!h, dt); const k = UIK[g ? g.id : 'host'], play = VR.mode === 'play';
  /* the banner over the miniature */
  const s = h && play && h.say; if (s) { const key = s.join('|'); ui.say.draw(key + icons(), (c, W, H) => { words(c, s[0], W / 2, H * (s[1] ? .38 : .5), F_(k, H * .52, 1), k.ink, { al: 'center', halo: H * .075, max: W * .94, hc: g.id === 'fp' ? 'rgba(50,18,4,.92)' : 'rgba(8,14,32,.92)' }); if (s[1]) words(c, s[1], W / 2, H * .82, F_(k, H * .19, 0, 1), k.gold, { al: 'center', halo: H * .05, max: W * .94, hc: 'rgba(12,8,6,.92)' }); }); if (key !== sayKey) { sayKey = key; sayT = 0; } sayT += dt; } else if (ui.say.a < .02) sayKey = '';
  ui.say.show(!!s, dt, 6); ui.say.mesh.scale.setScalar(.86 + .14 * vrStep(0, .35, sayT)); faceHead(ui.say.mesh, .8);
  /* what the trigger would do, written over the thing */
  const t = h && play ? h.tag : null; if (t) { ui.tag.draw(t.text + (t.warn ? '!' : '') + icons(), (c, W, H) => { plaque(c, 3, 3, W - 6, H - 6, H * .4, k, { fill: t.warn ? 'rgba(150,20,14,.96)' : undefined }); words(c, t.text, W / 2, H * .53, F_(k, H * .58, 0), t.warn ? '#fff' : k.gold, { al: 'center', max: W * .9 }); }); inRig(t, ui.tag.mesh.position); ui.tag.mesh.position.y += .012; faceHead(ui.tag.mesh); } ui.tag.show(!!t, dt, 14);
  const e = h && play ? h.eye : null; if (e) { ui.eye.draw(e.st + Math.round(e.n * 20) + icons(), (c, W, H) => { const col = { safe: '#8fd08a', soon: '#f3c566', look: '#ff9a3a', bad: '#ff3a22' }[e.st]; c.lineWidth = W * .06; c.beginPath(); c.arc(W / 2, H / 2, W * .42, 0, 7); c.fillStyle = 'rgba(20,10,5,.82)'; c.fill(); c.strokeStyle = 'rgba(255,243,220,.25)'; c.stroke(); c.beginPath(); c.arc(W / 2, H / 2, W * .42, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * vrClamp(e.n)); c.strokeStyle = '#ff3a22'; c.stroke(); c.strokeStyle = col; c.lineWidth = W * .05; c.lineCap = 'round'; if (e.st === 'safe') { c.beginPath(); c.moveTo(W * .26, H * .47); c.quadraticCurveTo(W * .5, H * .68, W * .74, H * .47); c.moveTo(W * .33, H * .58); c.lineTo(W * .28, H * .66); c.moveTo(W * .5, H * .62); c.lineTo(W * .5, H * .71); c.moveTo(W * .67, H * .58); c.lineTo(W * .72, H * .66); c.stroke(); } else { c.beginPath(); c.moveTo(W * .22, H * .5); c.quadraticCurveTo(W * .5, H * .16, W * .78, H * .5); c.quadraticCurveTo(W * .5, H * .84, W * .22, H * .5); c.fillStyle = '#fff3dc'; c.fill(); c.stroke(); c.beginPath(); c.arc(W / 2, H / 2, W * .12, 0, 7); c.fillStyle = '#2a1708'; c.fill(); } }); inRig(e, ui.eye.mesh.position); ui.eye.mesh.position.x = vrClamp(ui.eye.mesh.position.x, -.58, .58); ui.eye.mesh.position.z = vrClamp(ui.eye.mesh.position.z, -.42, .42); faceHead(ui.eye.mesh); } ui.eye.show(!!e, dt, 10);
  /* the ring that closes as the axe comes down: pull again when it meets the other */
  const q0 = h && play && h.ring && h.ring.on > 0 ? h.ring : null; if (q0) { ui.r1.draw(q0.good ? 'g' : 'w', (c, W, H) => { c.beginPath(); c.arc(W / 2, H / 2, W * .30, 0, 7); c.lineWidth = W * (q0.good ? .10 : .055); c.strokeStyle = q0.good ? '#ffd766' : 'rgba(255,243,220,.95)'; c.shadowColor = q0.good ? '#ffc850' : '#1e0f00'; c.shadowBlur = W * .08; c.stroke(); }); ui.r2.draw('r', (c, W, H) => { c.beginPath(); c.arc(W / 2, H / 2, W * .30, 0, 7); c.lineWidth = W * .05; c.strokeStyle = '#f3c566'; c.stroke(); }); for (const p of [ui.r1, ui.r2]) { inRig(q0, p.mesh.position); faceHead(p.mesh); } ui.r2.mesh.scale.setScalar(1 + q0.u * 1.9); } ui.r1.show(!!q0, dt, 40); ui.r2.show(!!q0 && !q0.good, dt, 40);
  /* arrows on the rim for what lies outside the chest */
  const A = h && play && h.points ? h.points : []; ui.arrows.forEach((p, i) => { const q = A[i]; let show = false; if (q) { inRig(q, vA); const ox = Math.abs(vA.x) / .57, oz = Math.abs(vA.z) / .42, m = Math.max(ox, oz); if (m > 1) { show = true; const a = Math.atan2(vA.x, vA.z); p.draw(q.icon + icons(), (c, W, H) => { c.save(); c.translate(W / 2, H / 2); const im = VR.icon(g.env, q.sel, q.icon); c.beginPath(); c.moveTo(0, H * .49); c.lineTo(W * .16, H * .25); c.lineTo(-W * .16, H * .25); c.closePath(); c.fillStyle = q.col; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(20,9,3,.8)'; c.stroke(); c.restore(); p.im = im; }); p.mesh.position.set(vA.x / m, .035 + .012 * Math.sin(VR.now * 3 + i), vA.z / m); p.mesh.rotation.set(-Math.PI / 2, 0, 0); p.mesh.rotation.z = a; if (!p.ic) { p.ic = new Plate(.045, .045, 1400, { order: 59, over: true }); } if (p.im) p.ic.draw(q.icon + icons(), (c, W, H) => { c.beginPath(); c.arc(W / 2, H / 2, W * .47, 0, 7); c.fillStyle = 'rgba(30,18,8,.85)'; c.fill(); pic(c, p.im, W * .06, H * .06, W * .88); }); p.ic.mesh.position.copy(p.mesh.position); p.ic.mesh.position.y += .004; faceHead(p.ic.mesh); } } p.show(show, dt, 8); if (p.ic) p.ic.show(show, dt, 8); });
  ui.menu.show(ui.menuOn, dt, 9); if (ui.menuOn) drawMenu();
};

/* ---------- The evening: doors, opening, playing, pausing, the end ---------- */
/* a plain chest for when the real one has not loaded (or ?room=0) */
const Stub = {
  shell: new THREE.Group(), table: new THREE.Group(), chest: new THREE.Group(), sky: [], cards: [], wings: [], parts: {},
  async load() {
    const wood = new THREE.ShaderMaterial({ vertexShader: 'varying vec3 vN, vP; void main(){ vN = normal; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 vN, vP; void main(){ float g = sin(vP.x * 60. + sin(vP.y * 30. + vP.z * 14.) * 2.) * .5 + .5; vec3 c = mix(vec3(.13, .07, .035), vec3(.22, .12, .06), g * .6); gl_FragColor = vec4(c * (.45 + .55 * max(dot(normalize(vN), normalize(vec3(.3, .8, .5))), 0.)), 1.); }' }), box = (w, h, d, x, y, z, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(x, y, z); p.add(m); return m; }, C = this.chest;
    box(1.40, .02, 1.12, 0, -.076, .03, C); box(.03, .41, 1.02, -.67, .135, 0, C); box(.03, .41, 1.02, .67, .135, 0, C); box(1.37, .41, .03, 0, .135, -.52, C); const r = box(1.36, .02, .125, 0, -.0185, .553, C); r.rotation.x = .76; const lid = this.parts.lid = new THREE.Group(); lid.position.set(0, .34, -.52); C.add(lid); box(1.40, 1.02, .03, 0, .51, -.015, lid);
    const pan = (y0, y1, par, oy) => { const g = new THREE.PlaneGeometry(1.31, y1 - y0); g.translate(0, (y0 + y1) / 2, -.5); const P = g.attributes.position, a = new Float32Array(P.array); g.setAttribute('aOpen', new THREE.BufferAttribute(a, 3)); if (oy) g.translate(0, -.34, .52); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x05060a })); par.add(m); this.sky.push(m); return m; }; pan(-.06, .34, C, 0); pan(.34, 1.36, lid, 1);
    for (const s of [-1, 1]) { const d = new THREE.Group(); d.position.set(s * .70, 0, .62); C.add(d); box(.69, .40, .025, -s * .345, .14, 0, d); const f = (z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.65, .36), new THREE.MeshBasicMaterial({ color: 0x120a06 })); m.position.set(-s * .345, .14, z); m.rotation.y = ry; d.add(m); return m; }; this.cards.push(f(.0135, 0)); this.wings.push(f(-.0135, Math.PI)); (this.parts.doors = this.parts.doors || []).push([d, s]); }
    box(1.7, .05, 1.4, 0, -.112, .12, this.table); this.open(0); [this.shell, this.table, this.chest].forEach(g => g.traverse(m => { if (m.material) m.material.userData.vr = false; }));
  },
  setTable() { }, open(t) { if (!this.parts.lid) return; this.parts.lid.rotation.x = (1 - t) * Math.PI / 2; for (const [d, s] of this.parts.doors) d.rotation.y = s * t * 155 * Math.PI / 180 * -1; }, candles() { }, update() { },
};
let Rm = null; const topG = new THREE.Group(), opening = { t: 0, want: 0 }; const wing = [new Plate(.65, .36, 1300, { parent: null }), new Plate(.65, .36, 1300, { parent: null })];
const DOORS = [{ id: 'kn', name: 'Krampusnacht', line: 'Be Krampus for one night. Blood and gore.', art: '/krampusnacht/og.jpg' }, { id: 'fp', name: 'Fliegenpilz', line: 'A woodsman, red mushrooms, reindeer. Strong colors.', art: '/fliegenpilz/og.jpg' }];
VR.furnish = async tell => {
  Rm = typeof Room !== 'undefined' && VR.q.get('room') !== '0' ? Room : Stub; try { await Rm.load('/vr/room/', tell); } catch (e) { console.error('room', e); Rm = Stub; await Rm.load(); }
  for (const g of [Rm.shell, Rm.table, Rm.chest]) { g.traverse(m => { if (m.material) for (const q of [].concat(m.material)) if (q.userData.vr === undefined) q.userData.vr = false; }); rigS.add(g); } Rm.setTable(seat.H); Rm.shell.position.y = -seat.H; Rm.open(0); Rm.candles && Rm.candles(null);
  /* the two titles are framed pictures that lean on the closed chest */
  rigS.add(topG); ui.cards = DOORS.map((d, i) => { const p = new Plate(.60, .47, 1400, { parent: topG, order: 30 }); d.im = new window.Image(); d.im.src = d.art; p.mat.depthWrite = true; p.mesh.position.set((i ? 1 : -1) * .325, .60, -.02); p.mesh.rotation.set(-.24, (i ? -1 : 1) * .20, 0, 'YXZ'); return { mesh: p.mesh, p, d, f: () => VR.choose(d.id) }; });
  Rm.wings.forEach((m, i) => { m.material = wing[i].mat; }); VR.skyDef = Rm.sky.map(m => m.material);
};
/* the painted door */
function drawCard(c, i) { const d = c.d, st = VR.state[d.id] || {}, hot = ui.card === i && VR.mode === 'doors'; c.p.draw([hot, st.f && Math.round(st.f * 40), st.err, st.ok, d.im.complete, icons()].join('|'), (g, W, H) => {
  const k = UIK[d.id]; g.fillStyle = '#120904'; g.fillRect(0, 0, W, H); const m = H * .055; g.save(); g.beginPath(); g.roundRect(m, m, W - m * 2, H - m * 2, H * .05); g.clip(); if (d.im.complete && d.im.naturalWidth) { const s = Math.max((W - m * 2) / d.im.naturalWidth, (H - m * 2) / d.im.naturalHeight), w = d.im.naturalWidth * s, h = d.im.naturalHeight * s; g.drawImage(d.im, (W - w) / 2, (H - h) / 2, w, h); }
  const v = g.createLinearGradient(0, H * .62, 0, H); v.addColorStop(0, 'rgba(8,4,2,0)'); v.addColorStop(.6, 'rgba(8,4,2,.78)'); v.addColorStop(1, 'rgba(8,4,2,.92)'); g.fillStyle = v; g.fillRect(0, 0, W, H); const e = g.createRadialGradient(W / 2, H / 2, H * .4, W / 2, H / 2, W * .62); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(8,3,0,.72)'); g.fillStyle = e; g.fillRect(0, 0, W, H); g.restore();
  plaque(g, m, m, W - m * 2, H - m * 2, H * .05, k, { fill: 'rgba(0,0,0,0)', lw: hot ? H * .034 : H * .02 }); words(g, st.err ? 'This one would not open' : d.line, W / 2, H * .845, F_(k, H * .062, 0, 1), k.ink, { al: 'center', max: W * .84, halo: 5 });
  if (st.ok) { if (hot) words(g, 'Open the chest', W / 2, H * .765, F_(k, H * .075, 1), k.gold, { al: 'center', halo: 8 }); } else if (!st.err) { const bw = W * .5, x = (W - bw) / 2, y = H * .775; g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.roundRect(x, y - 8, bw, 16, 8); g.fill(); g.fillStyle = k.gold; g.beginPath(); g.roundRect(x, y - 8, Math.max(16, bw * (st.f || 0)), 16, 8); g.fill(); words(g, 'packing', W / 2, y - H * .055, F_(k, H * .045, 0, 1), k.dim, { al: 'center', halo: 4 }); } }); c.p.mat.uniforms.uL.value = hot ? 1.18 : .92; }
/* the open wings tell how to play */
const HOWTO = { fp: [['Controls', ['Stick: walk. A light push creeps', 'Trigger or A: do the thing at hand', 'Point and trigger: he goes and does it', 'Hold a grip near reindeer: creep', 'B or Y: pause']], ['The way to the sky', ['Fell trees for a sled, then a sleigh', 'Pick the red mushrooms', 'Sneak up on eight reindeer', 'Find the presents he lost', 'Then climb in']]], kn: [['Controls', ['Stick: run', 'Trigger or A: strike', 'Grip: put a child in the sack', 'Point and trigger: run there, or strike', 'B or Y: pause']], ['The night', ['Seventeen children, eight houses', 'Look for lit windows', 'Smash what is in the way', 'The candles are your strength', 'Be gone before the bell tolls six']]] };
function drawWings(id) { const H2 = HOWTO[id], k = UIK[id]; if (!H2) return; wing.forEach((p, i) => p.draw(id + icons(), (g, W, H) => { const q = g.createLinearGradient(0, 0, W, H); if (id === 'kn') { q.addColorStop(0, '#0d1a36'); q.addColorStop(1, '#070d1e'); } else { q.addColorStop(0, '#3a1009'); q.addColorStop(1, '#1d0805'); } g.fillStyle = q; g.fillRect(0, 0, W, H); const m = H * .055; plaque(g, m, m, W - m * 2, H - m * 2, H * .05, k, { fill: 'rgba(0,0,0,0)', lw: H * .02 }); words(g, H2[i][0], W / 2, H * .185, F_(k, H * .13, 1), k.gold, { al: 'center', max: W * .8 }); H2[i][1].forEach((s, j) => words(g, s, W * .11, H * (.335 + j * .125), F_(k, H * .075, 0), k.ink, { max: W * .8 })); })); }

VR.state = { fp: {}, kn: {} }; VR.snd = true; VR.soft = false; try { VR.soft = localStorage.getItem('vr:gentle') === '1'; } catch (e) { }
VR.pack = async id => { const s = VR.state[id]; if (s.ok || s.go) return s.go; s.f = .04; VR.onLoad = (i, f) => { if (f !== undefined) VR.state[i].f = f; }; return s.go = VR.load(id).then(() => { s.ok = true; s.f = 1; }, e => { s.err = String(e && e.message || e); console.error(id, e); }); };
VR.choose = id => { const s = VR.state[id]; if (!s.ok || VR.mode !== 'doors') return; VR.pending = id; VR.mode = 'opening'; opening.want = 1; const g = VR.games[id]; VR.cur = g; VR.stage = true; VR.fade = 0; g.start(false); g.sound && g.sound(VR.snd); g.gentle && g.gentle(VR.soft); drawWings(id); Rm.sky.forEach(m => { m.material = g.sky ? g.sky() || m.material : m.material; }); ui.panel(); };
VR.toDoors = () => { const g = VR.cur; ui.panel(); if (g && g.quit) g.quit(); VR.mode = 'closing'; opening.want = 0; };
const menuPause = () => { const g = VR.cur; ui.panel(g.id === 'kn' ? 'The night waits' : 'A rest by the fire', g.id === 'kn' ? 'Old carols, played with recordings from VSCO 2 CE and FluidR3 GM (CC BY 3.0)' : 'Old carols, played with recordings from VSCO 2 CE and FluidR3 GM (CC BY 3.0)', [
  { t: 'Go on', f: () => VR.on('pause') }, { t: 'Start over', f: () => { ui.panel('Start over?', 'What you have done so far is lost.', [{ t: 'Yes, start over', f: () => { ui.panel(); g.pause(false); g.start(true); VR.mode = 'play'; } }, { t: 'No, go on', f: () => VR.on('pause') }]); } },
  { t: 'Sound: ' + (VR.snd ? 'on' : 'off'), f: () => { VR.snd = !VR.snd; VR.games.fp && VR.games.fp.sound && VR.state.fp.ok && VR.games.fp.sound(VR.snd); VR.games.kn && VR.games.kn.sound && VR.state.kn.ok && VR.games.kn.sound(VR.snd); menuPause(); } }, { t: 'Gentler visuals: ' + (VR.soft ? 'on' : 'off'), f: () => { VR.soft = !VR.soft; try { localStorage.setItem('vr:gentle', VR.soft ? 1 : 0); } catch (e) { } g.gentle && g.gentle(VR.soft); menuPause(); } },
  { t: 'Move the chest to me', f: () => { seat.ready = false; } }, { t: 'Close the chest', f: () => VR.toDoors() }]); };
VR.on = (ev, a) => {
  if (ev === 'pause' || ev === 'hidden') { if (VR.mode === 'play') { VR.mode = 'pause'; VR.cur.pause(true); menuPause(); } else if (VR.mode === 'pause' && ev === 'pause') { ui.panel(); VR.cur.pause(false); VR.mode = 'play'; } }
  else if (ev === 'seat') { if (Rm) { Rm.setTable(seat.H); Rm.shell.position.y = -seat.H; } }
  else if (ev === 'stick' && a === 1 && !inp.both) seat.ready = false;
  else if (ev === 'left') { if (VR.mode === 'play') { VR.mode = 'pause'; VR.cur.pause(true); menuPause(); } document.body.classList.remove('in'); }
  else if (ev === 'entered') { document.body.classList.add('in'); }
  VR.page && VR.page(ev, a);
};
/* both grips held: the sticks move the table and the size, and the numbers show */
VR.arrange = (dt, ls, rs) => { if (!ls) { VR.arranging = false; try { localStorage.setItem('vr:seat', JSON.stringify([seat.tune.H, seat.tune.d, seat.size])); } catch (e) { } return; } VR.arranging = true; const q = v => Math.abs(v) < .2 ? 0 : v; seat.tune.H = vrClamp(seat.tune.H - q(rs[1]) * dt * .35, -.35, .45); seat.tune.d = vrClamp(seat.tune.d - q(ls[1]) * dt * .35, -.4, .5); seat.size = vrClamp(seat.size * Math.exp(q(rs[0]) * dt * .5), .7, 1.6); seat.move(dt, q(rs[1]), q(ls[1])); };
seat.move = (dt, h, d) => { seat.o.y = vrClamp(seat.o.y - h * dt * .35, .3, 1.35); seat.H = seat.o.y; const f = _a.set(-Math.sin(seat.yaw), 0, -Math.cos(seat.yaw)); seat.o.addScaledVector(f, -d * dt * .35); seat.fix(); VR.on('seat'); };
try { const s = JSON.parse(localStorage.getItem('vr:seat') || 'null'); if (s) { seat.tune.H = s[0]; seat.tune.d = s[1]; seat.size = s[2]; } } catch (e) { }

const roomS = { time: 0, k: 0, snap: null, mood: 'doors', trip: 0, gentle: false, night: 0 }; let candleN = null;
VR.dress = dt => {
  if (!Rm) return; const g = VR.cur; opening.t += Math.sign(opening.want - opening.t) * Math.min(Math.abs(opening.want - opening.t), dt / (opening.want ? 2.6 : 1.5)); const t = opening.t, e = t * t * (3 - 2 * t); Rm.open(e); { const q = vrStep(.0, .28, t); topG.visible = q < 1; topG.position.y = -.5 * q * q; topG.scale.setScalar(1 - .25 * q); } VR.fade = vrStep(.35, 1, t);
  if (VR.mode === 'opening' && opening.t > .82) VR.mode = 'play'; if (VR.mode === 'closing' && opening.t < .02) { VR.mode = 'doors'; VR.stage = false; VR.cur = null; Rm.sky.forEach((m, i) => { m.material = VR.skyDef[i]; }); }
  VR.uiStep(dt); if (ui.cards && opening.t < .5) ui.cards.forEach(drawCard); const h = VR.hudNow;
  if (VR.mode === 'play' && h && h.end && !ui.menuOn) { const E = h.end; ui.panel(E.title, [].concat(E.text || [], E.lines || []), [{ t: 'Again', f: () => { ui.panel(); g.start(true); } }, { t: 'Close the chest', f: () => VR.toDoors() }]); }
  const n = h && g.id === 'kn' ? Math.ceil((h.hp || 0) / 10) : null; if (n !== candleN) { candleN = n; Rm.candles && Rm.candles(n); }
  roomS.time = VR.now; roomS.mood = g && VR.stage ? g.id : 'doors'; roomS.k = h && h.k ? h.k * e : 0; roomS.trip = h && h.trip || 0; roomS.night = h && h.night || 0; roomS.gentle = VR.soft; roomS.snap = VR.snapT || null; Rm.update && Rm.update(dt, roomS); Rm.shell.visible = !VR.ar;
};

/* ---------- The page before the headset ---------- */
{ const $$ = i => document.getElementById(i), vr = $$('vr'), ar = $$('ar'), look = $$('look'), note = $$('note'); let can = null;
  const go = async a => { try { vr.disabled = ar.disabled = true; await VR.enter(a); } catch (e) { note.textContent = 'The headset did not start: ' + (e && e.message || e); console.error(e); } vr.disabled = ar.disabled = false; };
  vr.onclick = () => go(false); ar.onclick = () => go(true); look.onclick = () => { document.body.classList.add('look'); $$('c').focus(); if (VR.state.fp.ok || VR.state.kn.ok) VR.unlock && VR.unlock(); };
  const ask = async () => { if (!navigator.xr) return false; const s = m => navigator.xr.isSessionSupported(m).catch(() => false); const v = await s('immersive-vr'); vr.hidden = !v; ar.hidden = !(await s('immersive-ar')); return v; };
  VR.pageStep = () => { const S = VR.state, f = S.fp, k = S.kn; note.textContent = f.ok && k.ok ? (can ? 'Both games are packed. Put the headset on.' : 'Both games are packed.' + (can === false ? ' This browser has no headset. Open this page in the Quest browser.' : '')) : f.ok ? 'Fliegenpilz is ready.' + (k.err ? '' : ' Krampusnacht is still being packed.') : 'Packing the chest'; };
  ask().then(v => { can = v; look.hidden = false; VR.pageStep(); }); if (navigator.xr) navigator.xr.addEventListener('devicechange', () => ask().then(v => { can = v; })); setInterval(VR.pageStep, 400); }

/* ---------- Start ---------- */
VR.load = async id => { while (!VR_GAMES[id]) await new Promise(r => setTimeout(r, 30)); const g = VR.games[id] || VR.make(id); if (!g.load) throw new Error('not built yet'); if (!g.loaded) { await g.load(f => VR.onLoad && VR.onLoad(id, f)); g.loaded = true; } return g; };
(async () => {
  VR.init(document.getElementById('c')); await VR.furnish(); VR.mode = 'doors'; VR.ready = true; if (VR.q.get('hold')) { VR.hold = true; return; }
  for (const f of ['700 20px "UnifrakturCook"', '20px "Fondamento"', '700 20px "Grenze Gotisch"', '20px "IM Fell English"', 'italic 20px "IM Fell English"', 'italic 20px "Fondamento"']) document.fonts.load(f).catch(() => { });
  const one = VR.q.get('game'); if (one) { await VR.pack(one); VR.choose(one); return; } await VR.pack('fp'); await VR.pack('kn');
})();
