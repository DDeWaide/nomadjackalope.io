/* built by _vr/build.py. Do not edit */
/* ---------- The wrapper: lets an untouched flat game live inside the VR page ----------
   Each game's sources run inside one function (see build.py). The names they expect from a browser page are handed in
   as arguments from here: their own hidden page, their own storage keys, their own copy of THREE that shares one renderer. */
const VR = window.VR = { stamp: 'a078cf26', look: {}, tier: null, calm: matchMedia('(prefers-reduced-motion:reduce)').matches, renderer: null, games: {}, q: new URLSearchParams(location.search) };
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
  /* on a headset of its own a picture is unpacked beside the page, not in the middle of it at the moment when it goes to the chip */
  T.TextureLoader = class extends THREE.TextureLoader { load(u, a, b, c) { if (!(VR.tier && VR.tier.id !== 'high') || !window.createImageBitmap) return super.load(rel(u), a, b, c); const t = new THREE.Texture(); t.flipY = false; fetch(rel(u)).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.blob(); }).then(f => createImageBitmap(f, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then(im => { t.image = im; t.needsUpdate = true; a && a(t); }).catch(e => { console.error('picture', e); c && c(e); }); return t; } };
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
  vrRoom: { value: new THREE.Matrix4() },     /* and back */
  vrHead: { value: new THREE.Vector3() },     /* the middle of the head, in world units */
  vrHero: { value: new THREE.Vector4() },     /* the one to keep in sight: position, and the radius of the hole in front of him */
  vrWin: { value: new THREE.Vector4(WIN.x, WIN.z, WIN.y0, .052) },   /* half width, half depth, floor, width of the dark band */
  vrDim: { value: 1 },
  vrNear: { value: 0 },                       /* god mode: what stands this close to the eyes (world units) gives way */
  vrNearLo: { value: 1 },                     /* low things (a villager, a deer, a window) let him come this much closer before they do */
  vrGrain: { value: 0 },                      /* and the grain it gives way with, another one in every picture */
  vrHaze: { value: new THREE.Vector4(0, 0, 0, 0) },                 /* colour at the back wall before the grade, and how much */
};
VR.eyes = false; VR.clipHW = null; VR.lookId = 'host';
VR.look.host = { glsl: 'vec3 vrGrade(vec3 c){ return c; }', uniforms: {} };

/* what a material may say in userData.vr: cut (it ends at the chest's walls), grade (the game's own colours), see (it gives way in front of the hero), grow (crowds fold up at the edges),
   near: false for a ground, which never comes near the giant's eyes (a third of a millisecond), front (12_front.js) */
VR.optOf = m => { const o = m.userData && m.userData.vr; return o === false ? { cut: false, grade: false } : Object.assign({ cut: true, grade: true, see: false, grow: true }, o || {}); };
/* Whatever stands in the world by the hundred (trees, houses, fences) folds away at the window's edges and grows up out of the
   ground as it comes in, like a pop-up book. Without this a tree at the front edge is a black shape cut in half.
   These names come first in every cut shader, so a game's own shader may call vrPop() for things that sit on such a tree. */
const VR_DECL = `uniform mat4 vrBox, vrRoom; uniform vec4 vrWin; uniform float vrNear, vrNearLo; varying highp vec3 vrP; varying highp vec3 vrW;
float vrGrowK(vec3 b){ return smoothstep(-.012, .105, vrWin.y - b.z) * smoothstep(-.03, .055, vrWin.x - abs(b.x)) * smoothstep(-.11, .0, b.z + vrWin.y); }
float vrPop(inout vec3 w){ vec3 b = (vrBox * vec4(w, 1.)).xyz; float k = vrGrowK(b); b.y = mix(min(b.y, .05), b.y, k); w = (vrRoom * vec4(b, 1.)).xyz; return k; }
`;
const VR_GROW = `
#ifdef USE_INSTANCING
  { vec3 b_ = (vrBox * (modelMatrix * vec4(instanceMatrix[3].xyz, 1.))).xyz; float k_ = vrGrowK(b_);
    if (k_ < 1.) { k_ = k_ * (1. + .35 * sin(k_ * 3.1416) * k_); b_.y = clamp(b_.y, -.05, .05); vrP = b_ + (vrP - b_) * k_; vrW = (vrRoom * vec4(vrP, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vrW, 1.); } }
#endif
`;
/* flakes, leaves and sparks: none so close to the face that both eyes have to chase it */
const VR_NEAR = `  { float n_ = smoothstep(.30, .62, distance(vrP, (vrBox * vec4(cameraPosition, 1.)).xyz)); gl_PointSize *= n_; if (n_ < .05) gl_Position = vec4(2., 2., 2., 1.); }
`;
/* One walk for both eyes (12_pair.js) has one camera, and it stands between them. But what shines, what turns to the eye and what is seen through a
   window looks different to each eye, and that is half of what makes it real. So in every shader that asks where the camera is, it is his left eye
   in the left half of the picture and his right eye in the right half. A shader that sees to it by itself (it knows vrEyeL) is left alone. */
const VR_EYEV = `uniform highp vec4 vrEyeL, vrEyeR;
highp float vrEyeX(){ return vrEyeL.w > .5 ? (VR_COPY == 1 ? vrEyeR.z : vrEyeL.z) : 0.; }
highp vec3 vrCam_(){ return cameraPosition - vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * vrEyeX(); }
#define cameraPosition vrCam_()
`, VR_EYEF = `uniform highp vec2 vrHalf; uniform highp vec3 vrOff;
highp vec3 vrCam_(){ return cameraPosition + (gl_FragCoord.x > vrHalf.x ? vrOff : -vrOff); }
#define cameraPosition vrCam_()
`;
/* a headset's own chip must not throw points away one by one. There the first clip plane, which has nothing to do while he stands in the world, cuts off what comes near the giant's eyes */
const VR_CLOSE_HW = '(vrNear > 0. ? distance(vrW, cameraPosition) - vrNear * .74 * mix(vrNearLo, 1., smoothstep(2.6, 4.4, vrW.y)) : vrWin.x - vrP.x)';
const VR_VERT = (cut, hw, grow, dots, mark, two, lit, close) => `
${two ? '#undef cameraPosition' : ''}
${hw ? `out highp float gl_ClipDistance[${VR.pairs ? 6 : 5}];` : ''}
${VR.pairs ? (two ? '' : 'uniform highp vec4 vrEyeL, vrEyeR;') + (mark ? ' varying highp float vrEye_;' : '') : ''}
void main(){ vr_main_();
${cut ? `  { highp vec4 c_ = gl_Position; highp vec3 v_ = vec3((c_.x + projectionMatrix[2][0] * c_.w) / projectionMatrix[0][0], (c_.y + projectionMatrix[2][1] * c_.w) / projectionMatrix[1][1], -c_.w);
    vrW = v_ * mat3(viewMatrix) + cameraPosition; vrP = (vrBox * vec4(vrW, 1.)).xyz; }
  ${grow ? VR_GROW : ''}
${dots ? VR_NEAR : ''}  ${hw ? 'gl_ClipDistance[0] = ' + (close ? VR_CLOSE_HW : 'vrWin.x - vrP.x') + '; gl_ClipDistance[1] = vrWin.x + vrP.x; gl_ClipDistance[2] = vrWin.y - vrP.z; gl_ClipDistance[3] = vrWin.y + vrP.z; gl_ClipDistance[4] = vrP.y - vrWin.z;' : ''}` : `${hw ? 'for (int i_ = 0; i_ < 5; i_++) gl_ClipDistance[i_] = 1.;' : ''}`}
${VR.pairs ? VR_DUO(mark, hw, lit) : ''}}`;
/* the giant's lantern (14_lamp.js). What a thing is made of is not known here any more, only how it looks in the dark: its hue is taken from
   that, and the darker it is the more the lantern brings out. Which way it faces is read from its neighbours */
const VR_LAMP = o => o.cut && !o.add && VR.tier && VR.tier.id === 'high';
const VR_LAMPED = `  if (vrLampC.w > 0.) { vec3 l_ = vrLamp.xyz - vrW, n_ = normalize(cross(dFdx(vrW), dFdy(vrW)) + 1e-9), q_ = gl_FragColor.rgb; n_ *= sign(dot(n_, cameraPosition - vrW)); float d_ = length(l_), r_ = d_ / vrLamp.w, m_ = max(q_.r, max(q_.g, q_.b));
    gl_FragColor.rgb += mix(q_ / (m_ + .012), vec3(1.), .30) * vrLampC.rgb * sqrt(max(m_, 0.) + .0012) * max(1. - m_, 0.) * vrLampC.w * clamp(dot(n_, l_) / d_ * .66 + .34, 0., 1.) * 6. * smoothstep(5.4, .8, r_) / (1. + 1.1 * r_ * r_); }`;
/* what comes very near the giant's eyes gives way, on a PC */
const VR_CLOSE = o => o.cut && o.near !== false && VR.tier && VR.tier.id === 'high';
const VR_FRAG = (o, look, hw, mark, two) => `
${VR.pairs && mark ? (two ? '' : 'uniform highp vec2 vrHalf;') + ' varying highp float vrEye_;' : ''}
${o.cut ? 'uniform vec4 vrWin; uniform float vrDim, vrNear, vrNearLo, vrGrain; uniform vec4 vrHaze; varying highp vec3 vrP; varying highp vec3 vrW;' : ''}
${o.see ? 'uniform vec3 vrHead; uniform vec4 vrHero;' : ''}
${VR_LAMP(o) ? 'uniform vec4 vrLamp, vrLampC;' : ''}
${o.grade ? look.glsl : ''}
void main(){
${VR.pairs && mark ? '  if (vrHalf.y > .5 && (gl_FragCoord.x > vrHalf.x) != (vrEye_ > .5)) discard;   /* a flake at the inner edge of one eye must not reach into the other */' : ''}
${o.cut && !hw ? '  if (abs(vrP.x) > vrWin.x || abs(vrP.z) > vrWin.y || vrP.y < vrWin.z) discard;' : ''}
${o.see ? `  if (vrHero.w > 0.) { vec3 a_ = vrHero.xyz - vrHead, b_ = vrW - vrHead; float t_ = dot(a_, b_) / dot(a_, a_); if (t_ < .985 && t_ > .1 && vrW.y > vrHero.y - .65) { float r_ = length(b_ - a_ * t_) / (vrHero.w * (.35 + .65 * t_)); if (r_ < 1.) { float k_ = smoothstep(.62, 1., r_) * smoothstep(.985, .97, t_) + smoothstep(.97, .985, t_); if (k_ < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) + .001) discard; } } }` : ''}
${VR_CLOSE(o) ? `  float close_ = 1.; if (vrNear > 0.) { float d_ = distance(vrW, cameraPosition) / (vrNear * mix(vrNearLo, 1., smoothstep(2.6, 4.4, vrW.y))); ${o.add || o.fade ? 'close_ = smoothstep(.62, 1., d_); if (close_ < .004) discard;' /* light, smoke and glass fade; as a pattern of holes they would look like a sieve */ : 'if (d_ < 1. && smoothstep(.62, 1., d_) < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + vrGrain) + .001) discard;'} }\n` : ''}  vr_main_();
${o.front ? '  if (vrPre > .5) return;' : ''}
${o.cut ? `  float e_ = 1.; ${VR.light() ? 'if (vrWin.x < 1e3) ' : ''}{ e_ = min(vrWin.x - abs(vrP.x), vrP.z > 0. ? (vrWin.y - vrP.z) * 3.4 : (vrWin.y + vrP.z)${o.add ? ' * .45' : ' + 9. * vrHaze.w'}); e_ = smoothstep(0., vrWin.w, e_); e_ *= e_ * (3. - 2. * e_);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vrHaze.rgb, vrHaze.w * ${o.add ? '0.' : 'smoothstep(-vrWin.y + .20, -vrWin.y + .01, vrP.z) * (1. - .72 * smoothstep(.06, .30, vrP.y))'}); }   /* the mist lies low: the top of a tall tree stands out of it, dark like the woods painted behind. In the world there are no walls, and a headset on its own does not look for them */` : ''}
${VR_LAMP(o) ? VR_LAMPED : ''}
${o.grade ? '  gl_FragColor.rgb = vrGrade(max(gl_FragColor.rgb, 0.));' : ''}
${o.cut ? `  gl_FragColor.rgb *= e_ * vrDim; ${o.fade ? 'gl_FragColor.a *= e_;' : ''}` : ''}
${VR_CLOSE(o) && (o.add || o.fade) ? (o.prem ? '  gl_FragColor *= close_;' : o.fade ? '  gl_FragColor.a *= close_;' : '  gl_FragColor.rgb *= close_;') : ''}
#ifdef OPAQUE
  gl_FragColor.a = 1.;   /* on his own table the headset shows the room through anything less than solid */
#endif
}`;
const vrMain = /void\s+main\s*\(\s*(void)?\s*\)\s*\{/;
VR.patch = (s, m) => {
  if (s.vertexShader.includes('vr_main_')) return;
  const o = VR.optOf(m), look = VR.look[VR.lookId] || VR.look.host, hw = !!VR.clipHW;
  if (m.blending === THREE.AdditiveBlending) o.add = true; if (m.transparent && m.blending !== THREE.AdditiveBlending) o.fade = true; if (o.fade && (m.blending === THREE.CustomBlending || m.premultipliedAlpha)) o.prem = true;
  if (!vrMain.test(s.vertexShader) || !vrMain.test(s.fragmentShader)) { console.warn('VR: no main in', m.type, m.name); return; }
  /* does it see to the two eyes by itself? If not, and if it asks where the camera is, it gets the answer for each eye */
  const knows = /\bvrEye[LR]\b/.test(s.vertexShader + s.fragmentShader) || Object.keys(s.uniforms).some(k => k !== 'vrEyeL' && s.uniforms[k] === VR.u.vrEyeL), two = VR.pairs && !knows;
  Object.assign(s.uniforms, VR.u, o.grade ? look.uniforms : {}); if (VR.shadeHW && m.lights !== false && !m.isRawShaderMaterial) s.fragmentShader = '#define VR_SHADE\n' + s.fragmentShader;
  if (o.front) VR.frontPatch(s, m);
  /* Three.js tells only the first half of a shader that the thing has bones. A villager's second half wants to know it too: his wounds and the snow on his hat hang on it */
  if (s.skinning && m.isShaderMaterial && s.fragmentShader.includes('#ifdef USE_SKINNING')) s.fragmentShader = '#define USE_SKINNING\n' + s.fragmentShader;
  const dots = /gl_PointSize/.test(s.vertexShader) || !!m.isPointsMaterial, mark = !mv.on && (dots || !hw || (!VR.firstCorner && /\bflat\s+(varying|out)\b/.test(s.vertexShader))), ahead = (txt, raw, add) => txt.startsWith(raw) ? raw + add + txt.slice(raw.length) : add + txt;
  let v = s.vertexShader.replace(vrMain, 'void vr_main_(){'), f = s.fragmentShader; const lit = two && v.includes('vViewPosition = - mvPosition.xyz;');
  if (two) v = ahead(v.replace('vec3 eyeHere(){ vec3 t = modelViewMatrix[3].xyz;', 'vec3 eyeHere(){ vec3 t = modelViewMatrix[3].xyz; t.x += vrEyeX();'), VR_RAWV, VR_EYEV);
  s.vertexShader = (o.cut ? VR_DECL : '') + v + VR_VERT(o.cut, hw, o.cut && o.grow, dots, mark, two, lit, o.near !== false && VR.light());
  if (o.cut || o.grade || o.see || (VR.pairs && mark)) f = f.replace(vrMain, 'void vr_main_(){') + VR_FRAG(o, look, hw, mark, two);
  s.fragmentShader = two && (mark || f.includes('cameraPosition')) ? ahead(f, VR_RAWF, VR_EYEF) : f;
  VR.blockPatch(s);
  if (VR.lab) s.fragmentShader = VR.lab(s.fragmentShader, m);   /* for measuring: _vr/test/cost.js, TRY() */
};
/* A shader's name must be the same before and after the patch, or Three.js compiles it twice. So the name a game gives its
   material is caught here, and the patch's own part always stands in front of it. */
{ const P = THREE.Material.prototype;
  /* what is neither cut nor graded is the same in every world: a plate made for the parlour must not be compiled again in the forest */
  const keyOf = function () { const m = this, o = VR.optOf(m), base = m.__key ? m.__key.call(m) : (m.__obc || m.onBeforeCompile).toString(); return VR.eyes || m.__vr ? 'vr|' + (VR.lab ? VR.lab.id : '') + (o.cut || o.grade || o.see ? m.__vr || VR.lookId : 'any') + JSON.stringify(o) + m.blending + (m.transparent ? 't' : '') + base : base; };
  Object.defineProperty(P, 'customProgramCacheKey', { configurable: true, get() { return keyOf; }, set(f) { this.__key = f; } });
  P.onBuild = function () { if (!VR.eyes || this.isMeshDepthMaterial || this.isMeshDistanceMaterial || this.__vr) return; const f = this.onBeforeCompile; this.__vr = VR.lookId; this.__obc = f; this.onBeforeCompile = function (s, r) { f.call(this, s, r); VR.patch(s, this); }; };
}

/* The chest, the room and the painted boards move with the player from world to world, and Three.js would compile each of their
   shaders again for every world's set of lights, though none of them uses a light. As "raw" shaders they are compiled once. */
const VR_RAWV = 'precision highp float; precision highp int; precision highp sampler2D;\n#define attribute in\n#define varying out\n#define texture2D texture\nuniform mat4 modelMatrix, modelViewMatrix, projectionMatrix, viewMatrix; uniform mat3 normalMatrix; uniform vec3 cameraPosition; uniform bool isOrthographic; in vec3 position, normal; in vec2 uv;\n';
const VR_RAWF = 'precision highp float; precision highp int; precision highp sampler2D;\n#define varying in\nlayout(location = 0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n#define texture2D texture\n#define textureCube texture\nuniform mat4 viewMatrix; uniform vec3 cameraPosition; uniform bool isOrthographic;\n';
VR.raw = m => { if (!m || !m.isShaderMaterial || m.isRawShaderMaterial || m.userData.noRaw || /#include/.test(m.vertexShader + m.fragmentShader)) return m; m.isRawShaderMaterial = true; m.glslVersion = THREE.GLSL3; m.vertexShader = VR_RAWV + m.vertexShader; m.fragmentShader = VR_RAWF + m.fragmentShader; m.needsUpdate = true; return m; };
VR.rawAll = g => g.traverse(o => { if (o.material) for (const m of [].concat(o.material)) VR.raw(m); });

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
/* at the chest all five walls of the window; in god mode on a headset alone only the first, see VR_CLOSE_HW */
VR.clipOn = on => { if (!VR.clipHW) return; const gl = VR.gl, n = !on ? 0 : !VR.imNow ? 5 : VR.light() && VR.u.vrNear.value > 0 ? 1 : 0; for (let i = 0; i < 5; i++) i < n ? gl.enable(VR.clipHW.CLIP_DISTANCE0_WEBGL + i) : gl.disable(VR.clipHW.CLIP_DISTANCE0_WEBGL + i); };

/* ---------- Shadows: the same soft edge with a quarter of the looks ----------
   Three.js keeps a shadow's picture as colours and looks sixteen times for every painted point (3 by 3 dots, softly weighed).
   Graphics chips can compare four dots in one look by themselves, if the picture is a depth picture. With the four looks set
   between the dots, each by its own weight, the result is the same to the last digit. And no look at all where the light does
   not reach anyway: on the side turned away from it, and outside the shadow's picture. ?shade=0 turns it off. */
VR.u.vrShadow = { value: null }; VR.shadeHW = false;
VR.startShades = () => {
  const C = THREE.ShaderChunk, put = (k, a, b) => { if (C[k].includes(b)) return true; if (!C[k].includes(a)) { console.warn('VR: shader part changed:', k); return false; } C[k] = C[k].replace(a, b); return true; };
  put('shadowmap_pars_fragment', 'unpackRGBAToDepth( texture2D( depths, uv ) )', 'unpackRGBAToDepth( textureLod( depths, uv, 0.0 ) )');
  const old = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
  const lit = 'directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0';
  const ok = put('lights_fragment_begin', old, `\n#ifdef VR_SHADE\n\t\tdirectLight.color *= ( ${lit} ) ? vrShade( vDirectionalShadowCoord[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias ) : 1.0;\n#else\n\t\t${old.replace('directLight.visible && receiveShadow', lit)}\n#endif\n`);
  if (!ok || VR.q.get('shade') === '0') return; VR.shadeHW = true;
  /* a headset on its own: ten steps away a dot of the shadow's picture (2.5 cm of forest) is two or three of his own dots wide, and one look, which weighs four dots by itself, will do */
  const far = VR.light() && VR.q.get('spare') !== '0' ? '  if ( gl_FragCoord.w < .1 ) { vec2 e = min( c.xy, 1. - c.xy ); return mix( 1., textureLod( vrShadow, c, 0. ), smoothstep( 0., .07, min( e.x, e.y ) ) ); }\n' : '';
  C.shadowmap_pars_fragment += `
#if defined( USE_SHADOWMAP ) && defined( VR_SHADE )
uniform highp sampler2DShadow vrShadow;
float vrShade( vec4 sc, vec2 size, float bias ) {
  vec3 c = sc.xyz / sc.w; c.z += bias; if ( c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1. ) return 1.;
${far}  vec2 q = c.xy * size + .5, m = floor( q ), f = q - m, wa = 2. - f, wb = 1. + f, a = ( m - 1.5 + 1. / wa ) / size, b = ( m + .5 + f / wb ) / size;
  /* toward the edge of the sun's picture the shadows fade, so that they do not jump when it moves on */
  vec2 e = min( c.xy, 1. - c.xy ); float k = smoothstep( 0., .07, min( e.x, e.y ) );
  return 1. - k + k * ( wa.x * wa.y * textureLod( vrShadow, vec3( a, c.z ), 0. ) + wb.x * wa.y * textureLod( vrShadow, vec3( b.x, a.y, c.z ), 0. ) + wa.x * wb.y * textureLod( vrShadow, vec3( a.x, b.y, c.z ), 0. ) + wb.x * wb.y * textureLod( vrShadow, vec3( b, c.z ), 0. ) ) / 9.;
}
#endif
`;
};
/* every sun gets its shadow picture from here, with a depth picture in it. Called before the shadows are drawn, and before anything that shows them */
VR.shadeMaps = lights => {
  if (!VR.shadeHW) return; let first = null;
  for (const l of lights) {
    if (!l.isDirectionalLight || !l.shadow) continue; const s = l.shadow, w = s.mapSize.x, h = s.mapSize.y;
    if (s.map && !s.map.depthTexture) { s.map.dispose(); s.map = null; }
    if (!s.map) { const d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.LinearFilter; d.compareFunction = THREE.LessEqualCompare; s.map = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: d, ...(VR.light() ? { format: THREE.RedFormat } : { }) /* nobody reads its colours: on a headset of its own they need not be large */ }); s.map.texture.name = l.name + '.shadowMap'; s.camera.updateProjectionMatrix(); VR.renderer.shadowMap.needsUpdate = true; }
    if (!first) first = s.map.depthTexture;
  }
  if (first) VR.u.vrShadow.value = first;
};

/* ---------- A piece of snow, seen from close by ----------
   2.6 metres square, made here once and used by both games (fp/zz_ground.js, kn/zz_land.js): soft lumps, grains, the dents of what fell from
   the boughs, a few needles. Red and green: how steep it is, .502 is level, times VR.SNOW_STEEP * 2. Blue: how high. Alpha: .50 plain, above
   .66 a crystal with a number of its own, below .3 a needle or a crumb of bark. */
VR.SNOW_STEEP = 1.1;
VR.snowFace = () => {
  if (VR.snowFace.tex) return VR.snowFace.tex; const T = THREE, TAU = Math.PI * 2, S = 512, SM = VR.SNOW_STEEP, H = new Float32Array(S * S), A = new Uint8Array(S * S).fill(128); let s0 = 77123; const r = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647, m_ = 2.6 / S;
  /* lumps: five sizes from half a metre down to two centimetres, each one round and without a direction */
  for (const [n, a] of [[5, .052], [11, .021], [23, .0082], [53, .0030], [127, .0010]]) { const L = new Float32Array(n * n); for (let i = 0; i < L.length; i++) L[i] = r(); const X0 = new Int32Array(S), X1 = new Int32Array(S), F = new Float32Array(S); for (let i = 0; i < S; i++) { const u = i / S * n, k = Math.floor(u), f = u - k; X0[i] = k % n; X1[i] = (k + 1) % n; F[i] = f * f * f * (f * (f * 6 - 15) + 10); }
    for (let y = 0, i = 0; y < S; y++) { const y0 = X0[y] * n, y1 = X1[y] * n, g = F[y]; for (let x = 0; x < S; x++, i++) { const f = F[x], p = L[y0 + X0[x]], q = L[y0 + X1[x]], u = L[y1 + X0[x]], v = L[y1 + X1[x]]; H[i] += a * (p + (q - p) * f + (u - p) * g + (p - q - u + v) * f * g); } } }
  /* dents: a hole with a low rim, none of them quite round */
  for (let i = 0; i < 17; i++) { const R = .012 + .034 * r() * r(), D = R * (.22 + .4 * r()), a = r() * TAU, w = .45 + .55 * r(), ca = Math.cos(a), sa = Math.sin(a), wob = r() * 9, cx = r() * S | 0, cy = r() * S | 0, k = Math.ceil(R * 3.4 / m_);
    for (let y = -k; y <= k; y++) for (let x = -k; x <= k; x++) { if (Math.hypot(x, y) * m_ >= R * 3.4) continue; const u = (x * ca + y * sa) * m_, v = (y * ca - x * sa) * m_ / w, d = Math.hypot(u, v) * (1 + .16 * Math.sin(Math.atan2(v, u) * 3 + wob)); H[((cy + y + S) % S) * S + (cx + x + S) % S] += -D * Math.exp(-d * d / R / R) + D * .20 * Math.exp(-((d - R * 1.6) ** 2) / (R * R * .34)); } }
  /* grains; crystals: one point in seventy has a number of its own */
  for (let i = 0; i < H.length; i++) H[i] += (r() - .5) * .0016; for (let i = 0; i < A.length / 70; i++) A[r() * A.length | 0] = 170 + r() * 85;
  /* needles and crumbs of bark, a little sunk in */
  for (let i = 0; i < 46; i++) { let x = r() * S, y = r() * S; const a = r() * TAU, n = 3 + r() * 9, t = 20 + r() * 50; for (let k = 0; k < n; k++) { const j = ((y | 0) + S) % S * S + ((x | 0) + S) % S; A[j] = t; H[j] -= .001; x += Math.cos(a); y += Math.sin(a); } }
  const o = new Uint8Array(S * S * 4), c8 = v => v < 0 ? 0 : v > 255 ? 255 : v; let lo = 9, hi = -9; for (const v of H) { if (v < lo) lo = v; if (v > hi) hi = v; }
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const a = H[y * S + (x + 1) % S] - H[y * S + (x + S - 1) % S], b = H[(y + 1) % S * S + x] - H[(y + S - 1) % S * S + x]; o[i * 4] = c8(128 + a / m_ / 2 / SM * 127); o[i * 4 + 1] = c8(128 + b / m_ / 2 / SM * 127); o[i * 4 + 2] = (H[i] - lo) / (hi - lo) * 255; o[i * 4 + 3] = A[i]; }
  const t = VR.snowFace.tex = new T.DataTexture(o, S, S, T.RGBAFormat, T.UnsignedByteType); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = T.NoColorSpace; t.flipY = false; t.needsUpdate = true; return t;
};
/* the two looks, for a shader that has a point vPOS on the ground: k1_, k2_ (as above) and sl_, how the surface leans there */
VR.SNOW_LOOK = p => `vec4 k1_ = texture2D(uCru, ${p} * .385), k2_ = texture2D(uCru, mat2(.8, .6, -.6, .8) * ${p} * 1.27 + .37); vec2 sa_ = (k1_.rg - .502) * ${(2 * VR.SNOW_STEEP).toFixed(2)}, sb_ = (k2_.rg - .502) * ${(2 * VR.SNOW_STEEP).toFixed(2)}, sl_ = sa_ * 1.15 + vec2(sb_.x * .8 - sb_.y * .6, sb_.x * .6 + sb_.y * .8) * .55;`;
/* crystals that flash one by one as the head moves. ev: the way to the eyes, dv: how far they are. Gives how bright */
VR.SNOW_GLINT = `float snowGlint(vec4 k1, vec4 k2, vec3 ev, float dv) { float a = max(k2.a - .60, 0.) * 2.5, b = max(k1.a - .60, 0.) * 2.5, s = abs(sin(a * 91. + dot(ev, vec3(31., 57., 43.)))), t = abs(sin(b * 77. + dot(ev, vec3(43., 37., 59.)))); s *= s; s *= s; s *= s; t *= t; t *= t; t *= t; return smoothstep(.02, .30, a) * s * smoothstep(5., 1., dv) * 2.4 + smoothstep(.02, .30, b) * t * smoothstep(12., 2., dv) * 2.; }`;

/* ---------- Pictures packed for the graphics chip ----------
   A picture is small on its way here and four bytes a pixel once it lies in the graphics memory. The headset's chip can also
   read a packed form, ASTC, a quarter that size: less memory, and less to fetch for every pixel of every frame. The page packs
   its large painted pictures itself, on the chip, right after each has arrived, so nothing more has to be downloaded.
   A PC has the same idea under another name, BC7. A small test picture is packed, unpacked and compared first; if that does not
   come out right, everything stays as it was. ?pack=0 turns it off.
   One line of colours per block of 4 by 4 pixels: its two ends, and for each pixel how far along the line it lies. */
VR.packInfo = { form: '', n: 0, from: 0, to: 0, ms: 0 };
VR.squeeze = (() => {
  let P = null, tried = false, fb = null, rt = null, vao = null, side = 0, whole = null;
  /* writes v (n bits) at bit `at` of the four words. The places are known here, so the shader needs no moving index */
  const put = (v, at, n) => { const w = at >> 5, s = at & 31, c = 'xyzw'; return `o.${c[w]} |= (${v}) << ${s}u;` + (s + n > 32 ? ` o.${c[w + 1]} |= (${v}) >> ${32 - s}u;` : ''); };
  const FORMS = {
    /* one part, colours from end to end in 8 bits (mode 8), a 4 by 4 grid of 3-bit steps written backwards from the top */
    astc: { levels: 7, ends: 'vec3 fit(vec3 e){ return floor(clamp(e, 0., 255.) + .5); }', at: 'float at_(int q){ return float(q * 9 + (q > 3 ? 1 : 0)) / 64.; }',
      bits: `bool sw = u1.r + u1.g + u1.b < u0.r + u0.g + u0.b; uvec3 s_ = sw ? u1 : u0, e_ = sw ? u0 : u1; ${put('83u', 0, 11)} ${put('8u', 13, 4)} ${['s_.r', 'e_.r', 's_.g', 'e_.g', 's_.b', 'e_.b'].map((v, i) => put(v, 17 + 8 * i, 8)).join(' ')}
        ${[...Array(16)].map((_, i) => `{ uint w = uint(sw ? 7 - q[${i}] : q[${i}]); w = (w >> 2u) | (w & 2u) | ((w & 1u) << 2u); ${put('w', 125 - 3 * i, 3)} }`).join('\n')}` },
    /* mode 6: ends in 7 bits and a shared last bit, which is one because the picture has no holes; 4-bit steps, the first without its top bit */
    bc7: { levels: 15, ends: 'vec3 fit(vec3 e){ return floor(clamp((e - 1.) * .5, 0., 127.) + .5) * 2. + 1.; }', at: 'const int W_[16] = int[16](0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64); float at_(int q){ return float(W_[q]) / 64.; }',
      bits: `bool sw = q[0] > 7; uvec3 s_ = (sw ? u1 : u0) >> 1u, e_ = (sw ? u0 : u1) >> 1u; ${put('64u', 0, 7)} ${['s_.r', 'e_.r', 's_.g', 'e_.g', 's_.b', 'e_.b', '127u', '127u'].map((v, i) => put(v, 7 + 7 * i, 7)).join(' ')} ${put('3u', 63, 2)}
        ${[...Array(16)].map((_, i) => `{ uint w = uint(sw ? 15 - q[${i}] : q[${i}]); ${i ? put('w', 64 + 4 * i, 4) : put('w', 65, 3)} }`).join('\n')}` } };
  const FS = F => `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp usampler2D;
uniform sampler2D t; uniform int lod; uniform ivec2 size; uniform bool srgb; layout(location = 0) out uvec4 o;
vec3 c[16]; int q[16];
${F.ends}
${F.at}
float walk(vec3 a, vec3 b){ vec3 d = b - a; float k = float(${F.levels}) / max(dot(d, d), 1e-3), e = 0.; for (int i = 0; i < 16; i++) { q[i] = int(clamp(dot(c[i] - a, d) * k + .5, 0., ${F.levels}.)); vec3 r = c[i] - mix(a, b, at_(q[i])); e += dot(r, r); } return e; }
void main(){
  ivec2 p0 = ivec2(gl_FragCoord.xy) * 4; vec3 m = vec3(0.);
  for (int i = 0; i < 16; i++) { vec3 v = texelFetch(t, min(p0 + ivec2(i & 3, i >> 2), size - 1), lod).rgb; if (srgb) v = mix(v * 12.92, 1.055 * pow(max(v, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(vec3(.0031308), v)); c[i] = v * 255.; m += c[i]; }
  m /= 16.; vec3 xx = vec3(0.), xy = vec3(0.); for (int i = 0; i < 16; i++) { vec3 d = c[i] - m; xx += d * d; xy += d.xyz * d.yzx; }
  mat3 C = mat3(xx.x, xy.x, xy.z, xy.x, xx.y, xy.y, xy.z, xy.y, xx.z); vec3 v = xx.x > xx.y ? (xx.x > xx.z ? C[0] : C[2]) : (xx.y > xx.z ? C[1] : C[2]);
  for (int k = 0; k < 4; k++) { v = C * v; v /= max(max(abs(v.x), max(abs(v.y), abs(v.z))), 1e-6); } v = dot(v, v) < 1e-6 ? vec3(.577) : normalize(v);
  float lo = 1e9, hi = -1e9; for (int i = 0; i < 16; i++) { float s = dot(c[i] - m, v); lo = min(lo, s); hi = max(hi, s); }
  vec3 a = fit(m + v * lo), b = fit(m + v * hi); float e = walk(a, b);
  /* the ends that suit these steps best; kept only if the block really gets better */
  float aa = 0., bb = 0., ab = 0.; vec3 ac = vec3(0.), bc = vec3(0.); for (int i = 0; i < 16; i++) { float w = at_(q[i]), u = 1. - w; aa += u * u; bb += w * w; ab += u * w; ac += u * c[i]; bc += w * c[i]; }
  float det = aa * bb - ab * ab; if (det > 1e-3) { vec3 a2 = fit((ac * bb - bc * ab) / det), b2 = fit((bc * aa - ac * ab) / det); if (walk(a2, b2) < e) { a = a2; b = b2; } else walk(a, b); }
  uvec3 u0 = uvec3(a), u1 = uvec3(b); o = uvec4(0u);
  ${F.bits}
}`;
  const make = (gl, F) => { const sh = (k, src) => { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); return s; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ gl_Position = vec4(vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2. - 1., 0., 1.); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS(F))); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('packing: ' + gl.getShaderInfoLog(gl.getAttachedShaders(p)[1])); const u = n => gl.getUniformLocation(p, n); return { p, t: u('t'), lod: u('lod'), size: u('size'), srgb: u('srgb') }; };
  /* the packed blocks of one size of a GL picture */
  const target = (gl, w, h) => { const need = Math.max(Math.ceil(w / 4), Math.ceil(h / 4), 64); if (need > side) { side = need; if (rt) gl.deleteTexture(rt); rt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, rt); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, side, side); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); } fb = fb || gl.createFramebuffer(); vao = vao || gl.createVertexArray(); const fresh = whole !== rt; whole = rt; gl.bindVertexArray(vao); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rt, 0); if (fresh && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('packing: no target'); for (const c of [gl.DEPTH_TEST, gl.CULL_FACE, gl.BLEND, gl.SCISSOR_TEST, gl.DITHER]) gl.disable(c); gl.colorMask(true, true, true, true); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.activeTexture(gl.TEXTURE0); };
  const blocks = (gl, prog, src, w, h, l, srgb, buf) => { gl.useProgram(prog.p); gl.uniform1i(prog.t, 0); gl.uniform1i(prog.srgb, srgb ? 1 : 0); gl.uniform1i(prog.lod, l); gl.uniform2i(prog.size, w, h); gl.bindTexture(gl.TEXTURE_2D, src); const x = Math.ceil(w / 4), y = Math.ceil(h / 4); gl.viewport(0, 0, x, y); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, x, y, gl.RGBA_INTEGER, gl.UNSIGNED_INT, buf); return x * y * 16; };
  /* the same without the way through the page: the blocks go into a buffer on the chip and from there into the packed picture, and nobody waits */
  const packIn = (gl, src, w, h, levels, srgb) => {
    target(gl, w, h); const dst = gl.createTexture(), fmt = srgb ? P.srgb : P.rgb, pb = gl.createBuffer(), one = (l, d) => Math.ceil(Math.max(1, d >> l) / 4); let all = 0, at = 0; for (let l = 0; l < levels; l++) all += one(l, w) * one(l, h) * 16; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dst); gl.texStorage2D(gl.TEXTURE_2D, levels, fmt, w, h); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb); gl.bufferData(gl.PIXEL_PACK_BUFFER, all, gl.STREAM_COPY);
    for (let l = 0; l < levels; l++) { const lw = Math.max(1, w >> l), lh = Math.max(1, h >> l); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb); const n = blocks(gl, P.prog, src, lw, lh, l, srgb, at); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, pb); gl.bindTexture(gl.TEXTURE_2D, dst); gl.compressedTexSubImage2D(gl.TEXTURE_2D, l, 0, 0, lw, lh, fmt, n, at); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); at += n; }
    gl.deleteBuffer(pb); gl.enable(gl.DITHER); return dst;
  };
  /* packs every size of a GL picture into a new one and gives that back */
  const pack = (gl, src, w, h, levels, srgb) => {
    target(gl, w, h); const dst = gl.createTexture(), fmt = srgb ? P.srgb : P.rgb, buf = new Uint32Array(Math.ceil(w / 4) * Math.ceil(h / 4) * 4); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dst); gl.texStorage2D(gl.TEXTURE_2D, levels, fmt, w, h);
    for (let l = 0; l < levels; l++) { const lw = Math.max(1, w >> l), lh = Math.max(1, h >> l), n = blocks(gl, P.prog, src, lw, lh, l, srgb, buf); gl.bindTexture(gl.TEXTURE_2D, dst); gl.compressedTexSubImage2D(gl.TEXTURE_2D, l, 0, 0, lw, lh, fmt, new Uint8Array(buf.buffer, 0, n)); }
    gl.enable(gl.DITHER); return dst;
  };
  /* the smallest size of a picture is its average: a picture with holes is less than solid there, and stays as it is */
  const hollow = (gl, src, l) => { const px = new Uint8Array(4); target(gl, 4, 4); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, src, l); const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; if (ok) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return !ok || px[3] < 255; };
  const start = gl => {
    tried = true; if (VR.q.get('pack') === '0') return; const A = gl.getExtension('WEBGL_compressed_texture_astc'), B = !A && gl.getExtension('EXT_texture_compression_bptc'); if (!A && !B) return;
    const kind = A ? 'astc' : 'bc7'; P = { kind, rgb: A ? 0x93B0 : 0x8E8C, srgb: A ? 0x93D0 : 0x8E8D }; while (gl.getError()) { }
    try {
      P.prog = make(gl, FORMS[kind]); const n = 32, px = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, k = (x >> 3) + (y >> 3) * 4; px[i] = k % 3 === 0 ? x * 8 : 40 + (x & 3) * 30; px[i + 1] = k % 3 === 1 ? 255 - y * 8 : 200 - (x & 3) * 20 - (y & 3) * 6; px[i + 2] = k % 2 ? 90 + y * 4 : 30; px[i + 3] = 255; }
      const s = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      const d = pack(gl, s, n, n, 1, false), sh = (k, x) => { const z = gl.createShader(k); gl.shaderSource(z, x); gl.compileShader(z); return z; }, p = gl.createProgram(); gl.bindTexture(gl.TEXTURE_2D, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ gl_Position = vec4(vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2. - 1., 0., 1.); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; uniform sampler2D t; out vec4 o; void main(){ o = texelFetch(t, ivec2(gl_FragCoord.xy), 0); }')); gl.linkProgram(p); gl.useProgram(p); gl.uniform1i(gl.getUniformLocation(p, 't'), 0);
      const back = gl.createTexture(), f2 = gl.createFramebuffer(), got = new Uint8Array(n * n * 4); gl.bindTexture(gl.TEXTURE_2D, back); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, n, n); gl.bindFramebuffer(gl.FRAMEBUFFER, f2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, back, 0); gl.viewport(0, 0, n, n); const read = d => { gl.bindFramebuffer(gl.FRAMEBUFFER, f2); gl.viewport(0, 0, n, n); gl.useProgram(p); gl.bindTexture(gl.TEXTURE_2D, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, got); let sum = 0, worst = 0; for (let i = 0; i < got.length; i++) { const e = Math.abs(got[i] - px[i]); sum += e; worst = Math.max(worst, e); } return [sum / got.length, worst, gl.getError()]; };
      const [mean, worst, err] = read(d); VR.packInfo.test = [+mean.toFixed(2), worst, err];
      /* a headset on its own: does the way that stays on the chip give the same? */
      if (VR.light() && !err && VR.q.get('pack') !== 'old') { try { const d2 = packIn(gl, s, n, n, 1, false), [m2, w2, e2] = read(d2); gl.deleteTexture(d2); P.inside = !e2 && m2 <= mean + .01 && w2 <= worst; VR.packInfo.inside = P.inside; } catch (e) { P.inside = false; } while (gl.getError()) { } }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f2); for (const x of [s, d, back]) gl.deleteTexture(x); gl.deleteProgram(p); if (err || mean > 6 || worst > 48) { P = null; return; } VR.packInfo.form = kind;
    } catch (e) { console.warn(e.message || e); P = null; }
  };
  /* t: a texture that is already in the graphics memory and never changes again. True when it was packed */
  const squeeze = t => {
    const r = VR.renderer, gl = VR.gl, pr = r.properties.get(t), src = pr && pr.__webglTexture, im = t.image || {}, w = im.width | 0, h = im.height | 0; if (!src || pr.vrPacked || w * h < 65536 || t.format !== THREE.RGBAFormat || t.type !== THREE.UnsignedByteType || t.isCanvasTexture || t.isDataTexture) return false;
    if (!tried) { const e0 = gl.getError(); start(gl); r.resetState(); if (e0) console.warn('GL error before packing', e0); } if (!P || (P.kind === 'bc7' && (w % 4 || h % 4))) return false;
    const t0 = performance.now(), mip = t.generateMipmaps && t.minFilter !== THREE.LinearFilter && t.minFilter !== THREE.NearestFilter, levels = mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1; let dst = null; while (gl.getError()) { }
    try { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); const par = [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER, gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].map(k => [k, gl.getTexParameter(gl.TEXTURE_2D, k)]), an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) par.push([an.TEXTURE_MAX_ANISOTROPY_EXT, gl.getTexParameter(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT)]);
      if (levels > 1 && hollow(gl, src, levels - 1)) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); r.resetState(); return false; } dst = pack(gl, src, w, h, levels, t.colorSpace === THREE.SRGBColorSpace); gl.bindTexture(gl.TEXTURE_2D, dst); for (const [k, v] of par) gl.texParameterf(gl.TEXTURE_2D, k, v); const e = gl.getError(); if (e) throw new Error('packing: GL error ' + e); } catch (e) { console.warn(e.message || e); if (dst) gl.deleteTexture(dst); gl.bindFramebuffer(gl.FRAMEBUFFER, null); r.resetState(); P = null; return false; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteTexture(src); pr.__webglTexture = dst; pr.vrPacked = true; r.resetState(); const I = VR.packInfo, k = mip ? 1.333 : 1; I.n++; I.from += w * h * 4 * k; I.to += w * h * k; I.ms += performance.now() - t0; return true;
  };
  /* The same without one question that the chip would have to answer at once. In a headset's own browser every such question makes the page
     stand still until all that was sent before is done. Whether the picture has holes comes back through a buffer, some moments later */
  const WRAP = { 1000: 10497, 1001: 33071, 1002: 33648 }, FILT = { 1003: 9728, 1004: 9984, 1005: 9986, 1006: 9729, 1007: 9985, 1008: 9987 };
  squeeze.soon = async t => {
    const r = VR.renderer, gl = VR.gl; if (!VR.light()) return squeeze(t); if (!tried) { start(gl); r.resetState(); await VR.breath(); } if (!P || !P.inside) return squeeze(t);
    const pr = r.properties.get(t), src = pr && pr.__webglTexture, im = t.image || {}, w = im.width | 0, h = im.height | 0; if (!src || pr.vrPacked || w * h < 65536 || t.format !== THREE.RGBAFormat || t.type !== THREE.UnsignedByteType || t.isCanvasTexture || t.isDataTexture || (P.kind === 'bc7' && (w % 4 || h % 4))) return false;
    const t0 = performance.now(), mip = t.generateMipmaps && t.minFilter !== THREE.LinearFilter && t.minFilter !== THREE.NearestFilter, levels = mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1;
    if (levels > 1) {
      const b = gl.createBuffer(), px = new Uint8Array(4); target(gl, 4, 4); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, src, levels - 1); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.bufferData(gl.PIXEL_PACK_BUFFER, 4, gl.STREAM_READ); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); r.resetState();
      for (let i = 0; i < 600 && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED; i++) await VR.nap(4); gl.deleteSync(f); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteBuffer(b); if (px[3] < 255) return false;
    }
    let dst = null; try { dst = packIn(gl, src, w, h, levels, t.colorSpace === THREE.SRGBColorSpace); const T2 = gl.TEXTURE_2D; gl.bindTexture(T2, dst); gl.texParameteri(T2, gl.TEXTURE_WRAP_S, WRAP[t.wrapS]); gl.texParameteri(T2, gl.TEXTURE_WRAP_T, WRAP[t.wrapT]); gl.texParameteri(T2, gl.TEXTURE_MAG_FILTER, FILT[t.magFilter]); gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, FILT[t.minFilter]); const an = t.anisotropy > 1 && gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(T2, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(t.anisotropy, r.capabilities.getMaxAnisotropy())); if (!P.sure) { const e = gl.getError(); if (e) throw new Error('packing: GL error ' + e); P.sure = 1; } } catch (e) { console.warn(e.message || e); if (dst) gl.deleteTexture(dst); gl.bindFramebuffer(gl.FRAMEBUFFER, null); r.resetState(); P.inside = false; return squeeze(t); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteTexture(src); pr.__webglTexture = dst; pr.vrPacked = true; r.resetState(); const I = VR.packInfo, k = mip ? 1.333 : 1; I.n++; I.from += w * h * 4 * k; I.to += w * h * k; I.ms += performance.now() - t0; return true;
  };
  /* every painted picture of the named kinds in a scene */
  squeeze.all = async (roots, names) => { const L = new Set(); for (const g of roots) g.traverse(o => { for (const m of [].concat(o.material || [])) for (const n of names) { const t = m[n] && m[n].isTexture ? m[n] : m.uniforms && m.uniforms[n] && m.uniforms[n].value; if (t && t.isTexture && t.image && !t.isCanvasTexture && !(t.image instanceof HTMLCanvasElement)) L.add(t); } }); for (const t of L) { if (!VR.renderer.properties.get(t).__webglTexture) { VR.renderer.initTexture(t); await VR.breath(); } await squeeze.soon(t); await VR.breath(); } return L.size; };
  /* gives the working space back once everything is packed */
  squeeze.done = () => { const gl = VR.gl; if (rt) gl.deleteTexture(rt); rt = null; side = 0; };
  /* for the test: the blocks of any form, so that the headset's form can be checked against another decoder */
  squeeze.raw = (t, kind) => { const gl = VR.gl, r = VR.renderer, w = t.image.width, h = t.image.height, b = new Uint32Array(Math.ceil(w / 4) * Math.ceil(h / 4) * 4); target(gl, w, h); blocks(gl, make(gl, FORMS[kind]), r.properties.get(t).__webglTexture, w, h, 0, t.colorSpace === THREE.SRGBColorSpace, b); gl.bindFramebuffer(gl.FRAMEBUFFER, null); r.resetState(); return new Uint8Array(b.buffer); };
  return squeeze;
})();

/* ---------- What every shader has to know, told once ----------
   In every picture Three.js tells each of some ninety shaders again where the eyes are, how late it is and how the light stands: two thousand
   small messages, and the page and the browser's graphics process pay for every one. Here the numbers that are the same for all lie in a few
   blocks which all of these shaders read, and each block is sent once. The pictures do not change. A PC only. ?blocks=0 turns it off.
   A number goes into a block only if the material uses the shared one; a material that brings its own keeps it. */
const blk = VR.blk = { on: false, pass: 0, fed: -1, lit: -1, cam: null, sets: {}, buf: {}, sent: 0 };
{
  const AT = { VrCam: 0, VrHost: 1, VrDir: 2, VrPoint: 3, VrHemi: 4, VrSun: 5, VrGame_fp: 6, VrGame_kn: 7 }, CAM = 'layout(std140) uniform VrCam { highp mat4 viewMatrix; highp vec3 cameraPosition; };\n';
  const DECL = /uniform\s+((?:lowp|mediump|highp)\s+)?(float|vec2|vec3|vec4|mat4)\s+([^;]+);/g;
  const kindOf = v => typeof v === 'number' ? 'float' : !v ? '' : v.isVector2 ? 'vec2' : v.isVector3 || v.isColor ? 'vec3' : v.isVector4 ? 'vec4' : v.isMatrix4 ? 'mat4' : Array.isArray(v) && v.length && v[0] && v[0].isVector4 ? 'vec4' : '';
  const ALIGN = { float: 1, vec2: 2, vec3: 4, vec4: 4, mat4: 4 }, SIZE = { float: 1, vec2: 2, vec3: 3, vec4: 4, mat4: 16 }, RANK = { mat4: 0, vec4: 1, vec3: 2, vec2: 3, float: 4 };
  /* the plan of a block: every number at its place, counted as std140 counts */
  const plan = (id, from) => {
    const L = []; for (const k in from) { const type = kindOf(from[k].value); if (type) L.push({ k, type, u: from[k], n: Array.isArray(from[k].value) ? from[k].value.length : 0 }); } L.sort((a, b) => RANK[a.type] - RANK[b.type]);
    let o = 0; const by = new Map(); for (const e of L) { const a = ALIGN[e.type]; o = Math.ceil(o / a) * a; e.o = o; o += e.n ? e.n * 4 : SIZE[e.type]; by.set(e.k, e); } const size = Math.ceil(o / 4) * 4; make(id, size); return { id, L, by, data: new Float32Array(size) };
  };
  const make = (id, size) => { const gl = VR.gl, b = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, b); gl.bufferData(gl.UNIFORM_BUFFER, size * 4, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, AT[id], b); blk.buf[id] = { b, last: new Float32Array(size), sent: false }; };
  const send = (id, d) => { const B = blk.buf[id], l = B.last; if (B.sent) { let i = 0; const n = d.length; while (i < n && l[i] === d[i]) i++; if (i === n) return; } l.set(d); B.sent = true; blk.sent++; const gl = VR.gl; gl.bindBuffer(gl.UNIFORM_BUFFER, B.b); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, d); };
  const feed = S => { const d = S.data; for (const e of S.L) { const v = e.u.value, o = e.o; if (e.n) { for (let i = 0; i < e.n; i++) { const q = v[i], p = o + i * 4; d[p] = q.x; d[p + 1] = q.y; d[p + 2] = q.z; d[p + 3] = q.w; } } else if (e.type === 'float') d[o] = v; else if (e.type === 'mat4') d.set(v.elements, o); else if (v.isColor) { d[o] = v.r; d[o + 1] = v.g; d[o + 2] = v.b; } else { d[o] = v.x; d[o + 1] = v.y; if (e.type !== 'vec2') { d[o + 2] = v.z; if (e.type === 'vec4') d[o + 3] = v.w; } } } send(S.id, d); };
  const setsOf = id => { const L = []; if (!blk.sets.host) blk.sets.host = plan('VrHost', VR.u); L.push(blk.sets.host); const k = VR.look[id]; if (k && k.shared) { if (!blk.sets[id]) blk.sets[id] = plan('VrGame_' + id, Object.assign({}, k.shared, k.uniforms)); L.push(blk.sets[id]); } return L; };

  /* called at the end of the shader patch (10_patch.js) */
  VR.blockPatch = s => {
    if (!blk.on) return; const sets = setsOf(VR.lookId), used = new Map(sets.map(S => [S, new Set()]));
    const take = src => src.replace(DECL, (all, prec, type, list) => { const keep = []; for (const item of list.split(',')) { const q = item.trim(), k = q.match(/^(\w+)\s*(?:\[\s*(\d+)\s*\])?$/); let S = null; if (k) for (const c of sets) { const e = c.by.get(k[1]); if (e && e.type === type && e.n === +(k[2] || 0) && s.uniforms[k[1]] === e.u) S = c; } if (S) used.get(S).add(k[1]); else keep.push(q); } return keep.length ? `uniform ${prec || ''}${type} ${keep.join(', ')};` : ''; });
    let v = take(s.vertexShader), f = take(s.fragmentShader), head = '#define VR_BLOCKS\n';
    for (const [S, U_] of used) if (U_.size) head += `layout(std140) uniform ${S.id} {\n${S.L.map((e, i) => `  highp ${e.type} ${U_.has(e.k) ? e.k : 'free_' + S.id + i}${e.n ? `[${e.n}]` : ''};`).join('\n')}\n};\n`;
    s.vertexShader = head + v; s.fragmentShader = head + f;
  };

  VR.startBlocks = r => {
    if (((VR.own || VR.tier.id !== 'high') && !VR.q.get('blocks')) || VR.q.get('blocks') === '0') return; const gl = VR.gl, C = THREE.ShaderChunk; let ok = true;
    const put = (k, a, b) => { if (!C[k].includes(a)) { ok = false; console.warn('VR: shader part changed:', k); return; } C[k] = C[k].replace(a, `\n#ifdef VR_BLOCKS\n\t${b}\n#else\n\t${a}\n#endif\n`); };
    put('lights_pars_begin', 'uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];', 'layout(std140) uniform VrDir { DirectionalLight directionalLights[ NUM_DIR_LIGHTS ]; };');
    put('lights_pars_begin', 'uniform PointLight pointLights[ NUM_POINT_LIGHTS ];', 'layout(std140) uniform VrPoint { PointLight pointLights[ NUM_POINT_LIGHTS ]; };');
    put('lights_pars_begin', 'uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];', 'layout(std140) uniform VrHemi { HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ]; };');
    put('shadowmap_pars_vertex', 'uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];', 'layout(std140) uniform VrSun { mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ]; };');
    if (!ok) return; blk.on = true; make('VrCam', 20); make('VrDir', 4 * 8); make('VrPoint', 8 * 12); make('VrHemi', 2 * 12); make('VrSun', 4 * 16);
    /* the eyes: Three.js writes these two itself in front of every shader */
    const src0 = gl.shaderSource.bind(gl); gl.shaderSource = (sh, src) => { if (src.includes('#define VR_BLOCKS')) { let first = true; src = src.replace(DECL, (all, prec, type, list) => { const L = list.split(',').map(q => q.trim()), keep = L.filter(q => q !== (type === 'mat4' ? 'viewMatrix' : type === 'vec3' ? 'cameraPosition' : '')); if (keep.length === L.length) return all; const b = first ? CAM : ''; first = false; return b + (keep.length ? `uniform ${prec || ''}${type} ${keep.join(', ')};` : ''); }); } src0(sh, src); };
    /* a shader that has just been linked is shown its blocks, and Three.js forgets the names it no longer has to send */
    const prune = c => { c.seq = c.seq.filter(q => { if (q.seq) { prune(q); if (!q.seq.length) delete c.map[q.id]; return q.seq.length > 0; } if (q.addr === null) { delete c.map[q.id]; return false; } return true; }); };
    const P = r.info.programs, push = P.push.bind(P); P.push = p => { const g = p.getUniforms; p.getUniforms = () => { const u = g.call(p); if (!u.vrCut) { u.vrCut = true; for (const id in AT) { const i = gl.getUniformBlockIndex(p.program, id); if (i !== gl.INVALID_INDEX) gl.uniformBlockBinding(p.program, i, AT[id]); } prune(u); } return u; }; return push(p); };
  };

  /* before the first draw of every walk through a scene (12_host.js) */
  const cam_ = new Float32Array(20), dir_ = new Float32Array(32), point_ = new Float32Array(96), hemi_ = new Float32Array(24), sun_ = new Float32Array(64);
  const three = (d, o, v) => { if (v.isColor) { d[o] = v.r; d[o + 1] = v.g; d[o + 2] = v.b; } else { d[o] = v.x; d[o + 1] = v.y; d[o + 2] = v.z; } };
  VR.blockFeed = (cam, m) => {
    if (blk.fed !== blk.pass || blk.cam !== cam) { blk.fed = blk.pass; blk.cam = cam; const e = cam.matrixWorld.elements; cam_.set(cam.matrixWorldInverse.elements); cam_[16] = e[12]; cam_[17] = e[13]; cam_[18] = e[14]; send('VrCam', cam_); for (const S of setsOf(VR.lookId)) feed(S); }
    if (blk.lit !== blk.pass) { const u = VR.renderer.properties.get(m).uniforms; if (u && u.pointLights && u.directionalLights && u.directionalLights.value) { blk.lit = blk.pass; const D = u.directionalLights.value, L = u.pointLights.value || [], H = u.hemisphereLights ? u.hemisphereLights.value || [] : [], M = u.directionalShadowMatrix ? u.directionalShadowMatrix.value || [] : [];
      for (let i = 0; i < D.length && i < 4; i++) { three(dir_, i * 8, D[i].direction); three(dir_, i * 8 + 4, D[i].color); } if (D.length) send('VrDir', dir_);
      for (let i = 0; i < L.length && i < 8; i++) { const o = i * 12; three(point_, o, L[i].position); three(point_, o + 4, L[i].color); point_[o + 7] = L[i].distance; point_[o + 8] = L[i].decay; } if (L.length) send('VrPoint', point_);
      for (let i = 0; i < H.length && i < 2; i++) { const o = i * 12; three(hemi_, o, H[i].direction); three(hemi_, o + 4, H[i].skyColor); three(hemi_, o + 8, H[i].groundColor); } if (H.length) send('VrHemi', hemi_);
      for (let i = 0; i < M.length && i < 4; i++) if (M[i]) sun_.set(M[i].elements, i * 16); if (M.length) send('VrSun', sun_); } }
  };
}

/* ---------- Boughs behind boughs ----------
   A crowd of firs hides itself many times over: each point of it would be painted three, four, five times, and only the last one seen. So
   such a crowd goes through twice. First without any colour, only to find out what is in front, and that costs next to nothing. Then with
   colour, after everything else that is solid, and each point is painted once. Both times it is the same shader, so both times every
   needle is at the same place to the last digit. ?front=0 turns it off.
   A headset on its own needs it more than a PC: its far firs were painted fourteen times over (fp/zz_spare.js). */
VR.frontOn = () => VR.tier && VR.q.get('front') !== '0';
/* before a material is used for the first time. Its fragment shader has to have cov_, how much of the point it covers */
VR.frontMat = m => { m.userData.vr = Object.assign({}, m.userData.vr, { front: true }); return m; };
/* the first pass for a crowd m that is already in its scene, or for a single thing that stands still. It shares everything with it. The material must be this crowd's own: it stops writing how far away it is, and whoever used it without a first pass would be painted over */
VR.frontFirst = m => {
  if (!VR.frontOn() || !m.userData || m.userData.front) return null; const a = m.material, p = a.__front || (a.__front = VR.twin(a)); p.__pre = true; p.colorWrite = false; p.name = a.name + ', first'; a.depthWrite = false;
  const q = m.isInstancedMesh ? new THREE.InstancedMesh(m.geometry, p, 1) : new THREE.Mesh(m.geometry, p); if (m.isInstancedMesh) q.instanceMatrix = m.instanceMatrix; q.layers = m.layers; q.matrixWorld = m.matrixWorld; q.name = m.name + ', first'; q.receiveShadow = m.receiveShadow; q.frustumCulled = m.frustumCulled; q.matrixAutoUpdate = q.matrixWorldAutoUpdate = false; q.userData = { vkR: -1, vk: 1, front: true };
  let shown = false; if (m.isInstancedMesh) Object.defineProperty(q, 'count', { get: () => m.count, set() { }, configurable: true, enumerable: true }); Object.defineProperty(q, 'visible', { get: () => shown || m.visible, set(v) { shown = !!v; }, configurable: true, enumerable: true }); /* set only by the warm-up */
  q.renderOrder = -60; m.renderOrder = 700; m.userData.front = true; m.parent.add(q); return q;
};
/* called by the shader patch (10_patch.js) */
VR.frontPatch = (s, m) => {
  if (s.uniforms.vrPre) return; /* a shader that brings a first pass of its own: the needles in Krampus's village */
  const at = '#include <specularmap_fragment>'; if (!s.fragmentShader.includes(at) || !s.fragmentShader.includes('cov_')) { console.warn('VR: no first pass for', m.name); return; }
  s.uniforms.vrPre = { value: m.__pre ? 1 : 0 };
  s.fragmentShader = 'uniform float vrPre;\n' + s.fragmentShader.replace(at, 'if (vrPre > .5) { gl_FragColor = vec4(0., 0., 0., clamp(cov_ + (ign(gl_FragCoord.xy) - .5) * .24 * step(.001, cov_) * step(cov_, .999), 0., 1.)); return; }\n' + at);
};

/* ---------- The engine: one renderer, the headset session, the player as a giant, the loop ---------- */
const { Vector3: V3, Quaternion: Q4, Matrix4: M4 } = THREE;
const vrClamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), vrMix = (a, b, t) => a + (b - a) * t, vrStep = (a, b, x) => { const t = vrClamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const UPY = new V3(0, 1, 0);

/* What each headset is asked to carry. ?q=low|mid|high forces one, ?scale= sets the sharpness */
VR.pickTier = () => {
  const ua = navigator.userAgent, quest = /Quest|OculusBrowser/i.test(ua), old = /Quest 2|Quest Pro/i.test(ua) || (quest && !/Quest 3/i.test(ua)), id = VR.q.get('q') || (quest ? (old ? 'low' : 'mid') : 'high');
  const t = { low: { phone: true, scale: .95, fov: 1, every: 3, shadow: 1024 }, mid: { phone: true, scale: 1.2, fov: .6, every: 2, shadow: 1536 }, high: { phone: false, scale: 1, fov: 0, every: 1, shadow: 2048 } }[id] || {}; t.id = id; if (VR.q.get('scale')) t.scale = +VR.q.get('scale'); return t;
};

VR.wide = 1; VR.im = 0; VR.persp = 'chest';   /* see 13_view.js */
const seat = { o: new V3(), yaw: 0, H: .62, dist: 1.5, up: .62, size: 1, ready: false, tune: { H: 0, d: 0 } };   /* where the chest stands in the player's room, metres */
const rig = new THREE.Group(), rigS = new THREE.Group(), vrCam = new THREE.PerspectiveCamera(55, 1.6, .5, 3000); rig.add(vrCam, rigS); rig.matrixAutoUpdate = true; VR.rig = rig;
const lobby = new THREE.Scene(); lobby.name = 'lobby'; lobby.matrixAutoUpdate = false;
const seen = { x: 0, y: 0, z: 0, yaw: 0, s: 20, dim: 1, scene: null };          /* what the chest shows, eased */
const headR = { p: new V3(0, .62, .92), q: new Q4() };                          /* the head in rig metres */
const flatHead = { x: 0, y: .64, z: .97, tx: 0, ty: .015, tz: .03, fov: 58, up: 1 };      /* without a headset */
VR.toWorld = new M4().makeScale(20, 20, 20); VR.S = 20; VR.frameN = 0; VR.now = 0; VR.xr = null; VR.ar = false; VR.cur = null; VR.mode = 'boot';

VR.init = canvas => {
  VR.tier = VR.pickTier(); VR.startShades();
  const r = VR.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false, alpha: true, preserveDrawingBuffer: !!VR.q.get('shots') }); VR.gl = r.getContext();
  /* a shader that does not compile leaves a hole in the world without a word: it is noted with the other faults */
  r.debug.onShaderError = (gl, p, vs, fs) => { const of = (s, k) => { const l = (gl.getShaderInfoLog(s) || '').split('\n').filter(x => /ERROR/.test(x)).join('\n').trim(); if (!l) return ''; const m = /ERROR: \d+:(\d+)/.exec(l), src = gl.getShaderSource(s).split('\n'); return k + ': ' + l.split('\n')[0] + (m ? ' in: ' + (src[m[1] - 1] || '').trim().slice(0, 160) : ''); }; VR.fault('shader', new Error(of(vs, 'vertex') || of(fs, 'fragment') || gl.getProgramInfoLog(p) || 'link')); };
  VR.clipHW = VR.testClip(VR.gl); VR.startPairs(VR.gl); VR.startBlocks(r); r.resetState(); r.setClearColor(0x000000, 0);
  r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false; r.xr.enabled = true; r.xr.setReferenceSpaceType('local-floor'); r.xr.setFramebufferScaleFactor(VR.tier.scale); r.info.autoReset = false;
  { const sm = r.shadowMap, draw = sm.render.bind(sm); sm.render = (l, sc, c) => { blk.pass++; VR.shadeMaps(l); const a = r.info.render, c0 = a.calls, t0 = a.triangles; const two = duo.on; VR.clipOn(false); if (two) { VR.duoClip(false); duo.on = false; } if (!VR.thin) c.layers.enable(10); draw(l, sc, c); c.layers.disable(10); if (two) { VR.duoClip(true); duo.on = true; } VR.clipOn(VR.eyes); VR.shadowInfo = { calls: a.calls - c0, tris: a.triangles - t0 }; }; }
  /* The card may start on the first things while the page is still sending the rest. On a PC that gives back a quarter of a picture's time
     (RTX 3090, both eyes: 9.0 ms became 6.7). A headset's own chip draws in tiles and must not be interrupted. ?kick=0 turns it off */
  { const n = VR.own ? 0 : VR.q.get('kick') === null ? 36 : +VR.q.get('kick'), draw = r.renderBufferDirect, gl = VR.gl; let k = 0; if (n || blk.on) r.renderBufferDirect = function (a, b, c, d, e, f) { const own = blk.on && !d.isMeshDepthMaterial && !d.isMeshDistanceMaterial; if (own) VR.blockFeed(a, d); draw.call(r, a, b, c, d, e, f); if (own && blk.lit !== blk.pass) VR.blockFeed(a, d); if (n && ++k >= n) { k = 0; gl.flush(); } }; }
  VR.size(); addEventListener('resize', VR.size); r.setAnimationLoop(VR.loop);
};
VR.size = () => { if (VR.xr) return; const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2); VR.renderer.setPixelRatio(d); VR.renderer.setSize(w, h, false); vrCam.aspect = w / h; VR.eyeH = h * d; };
/* the games get the shared renderer. What they set for themselves is remembered per game; size and pixel ratio are not theirs */
VR.rendererFor = id => { const r = VR.renderer, keep = { type: THREE.PCFShadowMap }, sm = new Proxy(r.shadowMap, { get: (o, k) => k === 'type' ? keep.type : o[k], set(o, k, v) { if (k === 'type') { keep.type = v; o.type = v; } else if (k === 'needsUpdate') o.needsUpdate = v; return true; } });
  const f = new Proxy(r, { get(o, k) { if (k === 'setSize' || k === 'setPixelRatio' || k === 'setAnimationLoop') return () => { }; if (k === 'shadowMap') return sm; const v = o[k]; return typeof v === 'function' ? v.bind(o) : v; }, set(o, k, v) { if (k !== 'outputColorSpace') o[k] = v; return true; } }); f.keep = keep; (VR.facade = VR.facade || {})[id] = { keep }; return f; };

/* ---------- the headset ---------- */
/* How the pictures travel to the headset. A headset's own browser has a newer and faster way, the projection layer. Chrome and Edge
   on a PC offer it as well, but what is drawn there never arrives: the headset stays dark and says "This page isn't responding"
   (Chromium bugs 470685252 and 579302690), and Three.js takes the newer way wherever it is offered. So a PC is given the classic
   layer, which every browser carries. So is a headset whose last visit brought no picture. ?way=classic or ?way=layer forces one. */
VR.own = /Quest|OculusBrowser|Pico|Wolvic|Android/i.test(navigator.userAgent); VR.way = ''; VR.heads = 0; VR.since = 0;
VR.pickWay = s => { const q = VR.q.get('way'); if (q) return q; let bad = false; try { bad = localStorage.getItem('vr:classic') === VR.stamp; } catch (e) { } return VR.own && !bad && (!s || !s.enabledFeatures || [...s.enabledFeatures].includes('layers')) ? 'layer' : 'classic'; };
/* Three.js looks at one thing only, whether the session has a list of layers. For the classic way it is not shown any */
const asClassic = s => Object.defineProperty(s, 'renderState', { configurable: true, get() { const r = Reflect.get(Object.getPrototypeOf(s), 'renderState', s); return { layers: undefined, baseLayer: r.baseLayer, depthNear: r.depthNear, depthFar: r.depthFar }; } });
VR.enter = async (ar = false) => {
  const s = await navigator.xr.requestSession(ar ? 'immersive-ar' : 'immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['bounded-floor', 'hand-tracking', ...(VR.pickWay() === 'layer' ? ['layers'] : [])] });
  VR.ar = ar; VR.xr = s; VR.way = VR.pickWay(s); VR.heads = 0; VR.since = performance.now(); seat.ready = false; VR.renderer.xr.setFramebufferScaleFactor(VR.tier.scale * (VR.sharp || 1));
  /* the headset's own picture needs no soft edges of its own when the eyes are drawn elsewhere first */
  const L0 = window.XRWebGLLayer; if (VR.way === 'classic' && VR.sizeStart() && L0) window.XRWebGLLayer = function (a, b, o) { return new L0(a, b, Object.assign({}, o, { antialias: false })); };
  VR.mvWant = VR.way === 'layer'; mv.from = mv.n; VR.viewsEnter();
  try { if (VR.way === 'classic') asClassic(s); await VR.renderer.xr.setSession(s); } catch (e) { VR.xr = null; VR.ar = false; s.end().catch(() => { }); throw e; } finally { delete s.renderState; if (L0) window.XRWebGLLayer = L0; }
  /* the page's own picture is as large as both eyes now and nobody sees it: its memory goes back until the headset comes off */
  { const L = VR.renderer.xr.getBaseLayer(), cv = VR.renderer.domElement; if (L && (L.textureWidth || L.framebuffer)) cv.width = cv.height = 16; }
  VR.renderer.xr.setFoveation(Math.min(1, VR.tier.fov + (VR.level ? steps[VR.level].fov : 0))); VR.startPace();
  { const rs = VR.renderer.xr.getReferenceSpace(); if (rs && rs.addEventListener) rs.addEventListener('reset', () => { seat.ready = false; }); }
  if (s.updateTargetFrameRate && s.supportedFrameRates && [...s.supportedFrameRates].includes(72)) s.updateTargetFrameRate(+VR.q.get('hz') || 72).catch(() => { });
  s.addEventListener('end', () => { if (VR.way === 'layer' && !VR.heads && performance.now() - VR.since > 5000) { try { localStorage.setItem('vr:classic', VR.stamp); } catch (e) { } } VR.keepLevel && VR.keepLevel(); VR.pageLog && VR.pageLog(); VR.sizeEnd(); VR.viewsEnd(); VR.xr = null; VR.ar = false; seat.ready = false; VR.size(); VR.on && VR.on('left'); }); s.addEventListener('visibilitychange', () => { if (s.visibilityState !== 'visible') VR.on && VR.on('hidden'); }); VR.on && VR.on('entered'); return s;
};
const _a = new V3(), _b = new V3(), _q = new Q4(), _q2 = new Q4(), _m = new M4(), _s = new V3(1, 1, 1), xrToRig = new M4();
/* Puts the chest in front of the player: the middle of the miniature `up` below the eyes and `dist` ahead of them */
VR.recentre = (hp, hq) => { if (VR.im && VR.stage && seat.was) VR.turn += yawOf(headR.q); const f = _a.set(0, 0, -1).applyQuaternion(hq); f.y = 0; f.normalize(); seat.yaw = Math.atan2(-f.x, -f.z); seat.H = vrClamp(hp.y - seat.up, .42, 1.1) + seat.tune.H; seat.o.set(hp.x + f.x * (seat.dist + seat.tune.d), seat.H, hp.z + f.z * (seat.dist + seat.tune.d)); seat.ready = true; seat.was = 1; seat.fix(); h0.copy(hp).applyMatrix4(xrToRig); vw.body = 0; VR.on && VR.on('seat', seat.H); };
seat.fix = () => { _q.setFromAxisAngle(UPY, seat.yaw); _m.compose(seat.o, _q, _s.set(1, 1, 1)); xrToRig.copy(_m).invert(); };
seat.fix();

/* ---------- the loop ---------- */
let vrLast = 0;
/* The browser calls a little early or late every time. At the sleigh's speed three thousandths of a second are a hand's breadth, and
   the world would tremble. So a step is always a whole number of the headset's own beats; what is left over is carried along. */
const beat = { gaps: new Float32Array(48), i: 0, n: 0, hz: 0, owe: 0 }, BEATS = [60, 72, 80, 90, 96, 100, 120, 144];
VR.even = dt => {
  if (dt > .004 && dt < .05) { beat.gaps[beat.i] = dt; beat.i = (beat.i + 1) % 48; beat.n++; if (beat.n % 24 === 0 && beat.n >= 48) { const g = Array.from(beat.gaps).sort((a, b) => a - b), m = 1 / g[14]; let b = 0; for (const h of BEATS) if (Math.abs(h - m) < Math.abs(b - m)) b = h; beat.hz = Math.abs(b - m) < b * .07 ? b : 0; if (beat.hz) VR.beatHz = beat.hz; } }
  if (!beat.hz || dt > .09) { beat.owe = 0; return dt; } const s = 1 / beat.hz, n = Math.max(1, Math.round((dt + beat.owe) / s)); beat.owe = Math.max(-s, Math.min(s, beat.owe + dt - n * s)); return n * s;
};
VR.loop = (t, xf) => { if (!xf && VR.busy && !VR.looking && t - vrLast < 85) return; let dt = Math.min(Math.max((t - vrLast) / 1000, 0), .1); vrLast = t; if (VR.hold) return; if (xf) dt = VR.even(dt); try { VR.tick(dt, xf); } catch (e) { VR.fault('frame', e); VR.mend(); } };
/* Three.js asks for the next frame after this one has come back, so an error in here would stop the headset for good. It is noted, the switches go back to where they belong, and the next frame has another try. */
VR.faults = []; VR.fault = (where, e) => { const s = where + ': ' + String(e && e.message || e).trim().slice(0, 300); if (VR.faults.includes(s)) return; VR.faults.push(s); console.error(where, e); VR.pageLog && VR.pageLog(); };
VR.mend = () => { VR.duoOut(); VR.renderer.xr.cameraAutoUpdate = true; VR.eyes = false; VR.renderer.xr.enabled = true; VR.clipOn(false); VR.chipOff(); VR.renderer.setRenderTarget(null); };
VR.tick = (dt, xf = null) => {
  const r = VR.renderer; VR.t0 = performance.now(); VR.frameN++; VR.now += dt; r.info.reset(); const eyeRT = r.getRenderTarget();
  if (xf) { const pose = xf.getViewerPose(r.xr.getReferenceSpace()); if (pose) { VR.heads++; VR.sharpen && VR.sharpen(pose); { const c = r.xr.getCamera().cameras[0]; if (c && c.viewport && c.viewport.w) VR.eyeH = c.viewport.w * c.projectionMatrix.elements[5] * .5543 * (sized.on ? sized.k : 1); }   /* flakes and sparks are as large as on the page */ _m.fromArray(pose.transform.matrix).decompose(_a, _q, _s); const p = _a.clone(), q = _q.clone(); if (!seat.ready) VR.recentre(p, q); headR.p.copy(p).applyMatrix4(xrToRig); headR.q.copy(_q2.setFromAxisAngle(UPY, -seat.yaw)).multiply(q); } }
  else if (VR.im && VR.stage) VR.flatEyes();
  else { const up = VR.mode === 'doors' || VR.mode === 'boot' ? 1 : VR.mode === 'opening' || VR.mode === 'closing' ? 1 - opening.t : 0; flatHead.up += (up - flatHead.up) * (dt > .09 ? 1 : 1 - Math.exp(-dt * 4)); const lk = VR.view_ && VR.view_.look || 0; flatHead.lk = (flatHead.lk || 0) + (lk - (flatHead.lk || 0)) * (1 - Math.exp(-dt * 1.4)); headR.p.set(flatHead.x, flatHead.y, flatHead.z + .28 * flatHead.up + .16 * flatHead.lk); _m.lookAt(headR.p, _a.set(flatHead.tx, flatHead.ty + .44 * flatHead.up + .24 * flatHead.lk, flatHead.tz), UPY); headR.q.setFromRotationMatrix(_m); }
  VR.input && VR.input(dt, xf);
  /* the game's step and every off-screen picture it draws: before the eyes, never between them */
  const g = VR.cur; r.xr.enabled = false; VR.eyes = false; r.setRenderTarget(null); if (g && VR.mode === 'play') g.step(VR.storm ? dt * VR.storm.pace : dt); /* nobody strikes him while the storm is thick */ if (!VR.blind) VR.offscreen && VR.offscreen(dt); r.setRenderTarget(null);
  /* which part of the world the chest frames */
  const scene = g && VR.stage ? g.scene() : lobby, v = VR.view_ || (VR.view_ = { x: 0, y: 0, z: 0, yaw: 0, s: 20, dim: 1 }); if (g && VR.stage) g.view(v); else Object.assign(v,  { x: 0, y: 0, z: 0, yaw: 0, s: 20, dim: 1 });
  const cut = scene !== seen.scene; if (cut) { if (rig.parent !== scene) scene.add(rig); seen.scene = scene; vw.cut = 1; } if (cut || VR.frameN % 144 === 0) VR.sortKinds([scene]); const kS = cut || v.snap ? 1 : 1 - Math.exp(-dt * 3.2);
  const im = VR.im && g && VR.stage; if (im) VR.place(g, v, dt, scene); else { seen.s += (v.s / seat.size - seen.s) * kS; seen.x = v.x; seen.y = v.y; seen.z = v.z; seen.yaw = v.yaw; seen.dim = v.dim === undefined ? 1 : 1 - v.dim; }
  v.snap = 0; const S = seen.s; rig.position.set(seen.x, seen.y, seen.z); rig.quaternion.setFromAxisAngle(UPY, seen.yaw); rigS.scale.setScalar(S); rig.updateMatrix(); VR.S = S;
  _m.copy(rig.matrix).scale(_s.set(S, S, S)); VR.u.vrBox.value.copy(_m).invert(); VR.toWorld.copy(_m); VR.u.vrRoom.value.copy(_m); VR.u.vrHead.value.copy(headR.p).applyMatrix4(_m); VR.u.vrDim.value = seen.dim * (VR.fade === undefined ? 1 : VR.fade);
  if (im) { meOut(); handsOut(S); const P = vw.part, on = VR.persp === 'first'; hand3.forEach(h => { h.grp.visible = on && h.on; }); if (on && P && P.hands) P.hands(hand3, dt); }
  VR.dress && VR.dress(dt); VR.viewStep(dt);
  { const n = vrClamp(S * .03, .03, .5); if (Math.abs(vrCam.near - n) > n * .1) { vrCam.near = n; vrCam.updateProjectionMatrix(); } }
  /* the shadow map is drawn inside render(), before the eye buffer is cleared, so the eyes are still one unbroken pass */
  const sm = r.shadowMap, sun = g && VR.stage && g.sun ? g.sun() : null; sm.autoUpdate = false; sm.needsUpdate = !!sun && (cut || VR.frameN % VR.tier.every === 0 || !sun.shadow.map); if (sun && VR.facade[g.id]) sm.type = VR.facade[g.id].keep.type;
  /* the eyes */
  VR.lookId = g && VR.stage ? g.id : 'host'; VR.eyes = true; r.xr.enabled = true; if (mv.on && !VR.blind) VR.viewsAim(r.xr.isPresenting); else r.setRenderTarget(eyeRT);
  let small = false; if (r.xr.isPresenting) { const A = r.xr.getCamera(); small = !VR.blind && VR.sizeIn(eyeRT, A.cameras); for (const c of A.cameras) { c.matrix.premultiply(xrToRig); const e = c.matrix.elements; e[12] *= S; e[13] *= S; e[14] *= S; } if (VR.pairs && !VR.blind) { rig.updateWorldMatrix(true, false); r.xr.updateCamera(vrCam); r.xr.cameraAutoUpdate = !VR.duoIn(A); } }
  else { vrCam.fov = im ? 78 : flatHead.fov; vrCam.position.copy(headR.p).multiplyScalar(S); vrCam.quaternion.copy(headR.q); vrCam.updateProjectionMatrix(); }
  r.setClearColor(0x060403, VR.ar ? 0 : 1);
  if (!VR.blind) { VR.chipOn(); VR.imNow = !!im; VR.clipOn(true); r.render(scene, vrCam); VR.clipOn(false); if (duo.on) { VR.duoOut(); r.xr.cameraAutoUpdate = true; } if (small) VR.sizeOut(eyeRT); VR.chipOff(); if (mv.on) { VR.viewsDone(r.xr.isPresenting); r.setRenderTarget(eyeRT); } } VR.eyes = false;
  VR.stats && VR.stats(dt, xf);
};
/* compile everything a scene holds ahead of time, so the first look does not stutter */
VR.warm = scene => { VR.eyes = true; try { VR.renderer.compile(scene, vrCam); } finally { VR.eyes = false; } };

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

/* ---------- Three ways to be there: beside the chest, as a giant over the world, or in it with the hero's own eyes ----------
   The player's room is a stiff frame (rigS, metres). It is set into the game's world at some place, turned and scaled. Beside the
   chest, the middle of the miniature stands in it. In god mode the world's ground lies under his feet and the world goes on all
   round him. In first person the frame hangs on the hero's eyes. What is beside him (signs, menus, hands) stays in the frame.
   A game gives first.by[MODE] = { pose, hands, input, enter, leave } and first.god; see _vr/VIEWS.md. */
const VIEWS = { chest: 'In the chest', god: 'God mode', first: 'First person' };
VR.turn = 0; VR.godEye = 1.5; VR.comfort = true; try { VR.comfort = localStorage.getItem('vr:comfort') !== '0'; } catch (e) { }
const h0 = new V3(0, .62, 1.5);                       /* the head in rig metres when the view was set straight */
const vw = { to: null, then: null, veil: 0, turned: 0, zoom: 1, part: null, cut: 1, body: 0, menuYaw: 0, blind: 0, hurt: 0, dim: 0, s: 1, y: null, o: { x: 0, y: 0, z: 0, yaw: 0, s: 1, turn: 1, cut: 0, move: 0, dim: 0, hurt: 0 } };
VR.me = { eye: new V3(), look: new V3(0, 0, -1), flat: new V3(0, 0, -1), yaw: 0, tilt: 0 };
/* without a headset: where the head looks, and where the hands are held (metres from the head) */
const flatLook = { yaw: 0, pitch: -.14 }, flatHand = [{ x: -.22, y: -.36, z: -.42, rx: .5, ry: -.15, rz: 0, trig: 0, grip: 0 }, { x: .22, y: -.36, z: -.42, rx: .5, ry: .15, rz: 0, trig: 0, grip: 0 }];

const hand3 = VR.hand3 = [0, 1].map(i => ({ i, on: false, side: i ? 'right' : 'left', grp: new THREE.Group(), p: new V3(), q: new Q4(), v: new V3(), spd: 0, trig: 0, grip: 0, trigNow: 0, gripNow: 0, trigOff: 0, gripOff: 0, ray: { o: new V3(), d: new V3(0, 0, -1) },
  rp: new V3(), rq: new Q4(), rv: new V3(), ro: new V3(), rd: new V3(0, 0, -1), tip: new V3(), tv: new V3(), was: 0, rest: 0 }));
hand3.forEach(h => { h.grp.matrixAutoUpdate = false; h.grp.userData.vkR = -1; h.grp.name = 'hand'; });
const swing = { h: 0, v: new V3() };
const _v1 = new V3(), _v2 = new V3(), _q3 = new Q4(), _e3 = new THREE.Euler(0, 0, 0, 'YXZ'), _m3 = new M4(), ONE = new V3(1, 1, 1);

/* the sky all round */
const dome = new THREE.Mesh(new THREE.SphereGeometry(1400, 64, 40), new THREE.MeshBasicMaterial({ color: 0 })); { const g = dome.geometry, p = g.attributes.position.array, a = new Float32Array(p.length); for (let i = 0; i < p.length; i++) a[i] = p[i] / 1400; g.setAttribute('aOpen', new THREE.BufferAttribute(a, 3)); }
dome.frustumCulled = false; dome.renderOrder = 900;   /* after everything solid: most of it is hidden, and what is hidden is not painted */
 dome.visible = false; dome.userData.vkR = -1; dome.name = 'dome';
/* a shell close round the head: darkness between two views, blinders while the world rushes by, red when he is struck */
const shell = new THREE.Mesh(new THREE.SphereGeometry(.16, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: { uV: { value: 0 }, uB: { value: 0 }, uH: { value: 0 }, uVc: { value: VR.veilTint = new V3() }, uR: { value: new THREE.Vector2(.80, .55) } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 vD; uniform float uV, uB, uH; uniform vec3 uVc; uniform vec2 uR; void main(){ float c = -normalize(vD).z, e = smoothstep(uR.x, uR.y, c), r = smoothstep(.93, .60, c) * uH; float a = max(uV, max(e * uB, r * .75)); gl_FragColor = vec4(vec3(.42, .01, .0) * r * (1. - uV) * (1. - e * uB) + uVc * uV / max(a, .001), a); }' }));
shell.material.userData.vr = false; VR.raw(shell.material); shell.renderOrder = 2000; shell.frustumCulled = false; shell.visible = false; rigS.add(shell);

const viewKey = id => 'vr:view:' + id;
/* first person is offered once a game has its own eyes and hands for it */
VR.canView = (id, v) => v !== 'first' || !!(VR.games[id] && VR.games[id].first && VR.games[id].first.by) || VR.q.get('view') === 'first';
VR.viewFor = id => { const q = VR.q.get('view'); if (VIEWS[q]) return q; try { const v = localStorage.getItem(viewKey(id)); if (VIEWS[v] && VR.canView(id, v)) return v; } catch (e) { } return 'chest'; };
const putView = p => {
  const g = VR.cur, w = VR.u.vrWin.value; if (vw.part && vw.part.leave) vw.part.leave(); vw.part = null; VR.persp = p; VR.im = p === 'chest' ? 0 : 1; VR.u.vrNear.value = 0; VR.wide = VR.im ? { high: 5, mid: 3.4, low: 2.6 }[VR.tier.id] || 3 : 1; VR.turn = 0; vw.cut = 1; vw.zoom = 1; vw.y = null; vw.body = 0; seat.ready = false;
  VR.im ? w.set(1e4, 1e4, -1e4, .052) : w.set(WIN.x, WIN.z, WIN.y0, .052); if (g && g.first && g.first.view) g.first.view(p); if (!VR.im) { dome.removeFromParent(); hand3.forEach(h => h.grp.removeFromParent()); }
};
/* changes the view behind the storm (52_storm.js) or a short darkness, or at once */
VR.setPersp = (p, now, then) => { if (!VIEWS[p]) return; if (now) { vw.to = null; vw.veil = 0; if (VR.storm) VR.storm.on = false; putView(p); then && then(); return; } if (!vw.to && VR.storm && VR.stage) VR.storm.begin(VR.persp || 'chest', p); vw.to = p; vw.then = then || null; };
VR.rememberView = (id, p) => { try { localStorage.setItem(viewKey(id), p); } catch (e) { } };

const yawOf = q => { _v1.set(0, 0, -1).applyQuaternion(q); return Math.atan2(-_v1.x, -_v1.z); };
/* the head without a headset */
VR.flatEyes = () => { headR.p.copy(h0); headR.q.setFromEuler(_e3.set(flatLook.pitch, flatLook.yaw, 0)); };
/* one hand in rig metres. t: 1 while the trigger is held, g: the grip */
VR.hold3 = (h, on, dt, t, g) => {
  h.on = on; h.trig = t && !h.trigNow ? 1 : 0; h.grip = g && !h.gripNow ? 1 : 0; h.trigOff = !t && h.trigNow ? 1 : 0; h.gripOff = !g && h.gripNow ? 1 : 0; h.trigNow = t ? 1 : 0; h.gripNow = g ? 1 : 0; if (!on) { h.was = 0; return; }
  _v1.set(0, 0, -.45).applyQuaternion(h.rq).add(h.rp); if (h.was && dt > .001) { const k = 1 - Math.exp(-dt * 38); _v2.copy(h.rp).sub(h.last).divideScalar(dt); h.rv.lerp(_v2, k); _v2.copy(_v1).sub(h.tip).divideScalar(dt); h.tv.lerp(_v2, k); } else { h.rv.set(0, 0, 0); h.tv.set(0, 0, 0); h.last = h.last || new V3(); } h.last.copy(h.rp); h.tip.copy(_v1); h.was = 1; h.spd = h.rv.length(); h.rest -= dt;
};
/* the hands' places in the world, once the frame stands where it belongs */
const handsOut = S => { const qy = _q3.setFromAxisAngle(UPY, seen.yaw); for (const h of hand3) { h.p.copy(h.rp).applyMatrix4(VR.toWorld); h.q.copy(qy).multiply(h.rq); h.v.copy(h.rv).applyQuaternion(qy); h.ray.o.copy(h.ro).applyMatrix4(VR.toWorld); h.ray.d.copy(h.rd).applyQuaternion(qy); h.grp.matrix.compose(h.p, h.q, _v1.set(S, S, S)); h.grp.matrixWorldNeedsUpdate = true; } };
const meOut = () => { const q = _q3.setFromAxisAngle(UPY, seen.yaw).multiply(headR.q), M = VR.me; M.eye.copy(headR.p).applyMatrix4(VR.toWorld); M.look.set(0, 0, -1).applyQuaternion(q); M.flat.set(M.look.x, 0, M.look.z); if (M.flat.lengthSq() < 1e-4) M.flat.set(0, 0, -1); M.flat.normalize(); M.yaw = Math.atan2(-M.flat.x, -M.flat.z); M.tilt = headR.p.y - h0.y; };

/* the sticks and hands in the two open views. raw: both sticks as they are */
VR.viewInput = (i, dt, ls, rs) => {
  const g = VR.cur, one = VR.persp === 'first', P = vw.part, walk = !g || g.id !== 'fp' || g.G.mode === 'play'; i.sx = i.mx; i.sz = i.mz; i.swing = null;
  if (Math.abs(rs[0]) > .65) { if (!vw.turned && (!one || vw.o.turn)) { VR.turn -= Math.sign(rs[0]) * Math.PI / 6; vw.turned = 1; vw.cut = 1; VR.buzz(.2, 14); } } else if (Math.abs(rs[0]) < .3) vw.turned = 0;
  if (!one && Math.abs(rs[1]) > .3) vw.zoom = vrClamp(vw.zoom * Math.exp(rs[1] * dt * .8), .45, 2.4);
  if (walk) { const a = seen.yaw + yawOf(headR.q), c = Math.cos(a), s = Math.sin(a), x = i.mx, z = i.mz; i.mx = x * c + z * s; i.mz = -x * s + z * c; }
  if (one) { i.ray = null; for (const h of hand3) if (h.on && h.rest <= 0 && h.tv.length() > 2.4 && h.tv.y < 1.5) { h.rest = .34; swing.h = h.i; swing.v.copy(h.tv).applyQuaternion(_q3.setFromAxisAngle(UPY, seen.yaw)); i.swing = swing; break; } }
  if (one && P && P.input) P.input(i, hand3, dt); else { if (i.swing) i.act = 1; g.input(i); }
};

/* sets the player's frame into the world. v: the game's own idea of what the chest frames */
/* chips, drops and sparks shrink away before they reach his face: nothing makes both eyes chase it a hand's breadth away */
const softBits = L => { const e = VR.me.eye, S = VR.S || 1; for (const m of L) { const a = m.instanceMatrix.array; for (let i = 0, o = 0; i < m.count; i++, o += 16) { const d = Math.hypot(a[o + 12] - e.x, a[o + 13] - e.y, a[o + 14] - e.z) / S; if (d < .9) { let f = Math.min(1, Math.max(0, (d - .3) / .6)); f *= f * (3 - 2 * f); for (let j = 0; j < 11; j++) a[o + j] *= f; } } } };
/* A wall, a table or a villager in the way changes his speed at once. His eyes take it softly: what is more than a firm step is spread over a fifth of a second */
const knock = { on: 0, x: 0, z: 0, px: 0, pz: 0, vx: 0, vz: 0 };
const softStep = (o, dt, fresh) => {
  const k = knock; if (fresh || !k.on || !(dt > 0)) { k.on = 1; k.x = k.z = k.vx = k.vz = 0; k.px = o.x; k.pz = o.z; return; }
  const dx = o.x - k.px, dz = o.z - k.pz, ex = dx - k.vx * dt, ez = dz - k.vz * dt, l = Math.hypot(ex, ez), lim = 26 * dt * dt; if (l > lim) { const q = 1 - lim / l; k.x += ex * q; k.z += ez * q; } const f = Math.exp(-dt * 5.5), m = Math.hypot(k.x, k.z) * f, w = f * (m > .45 ? .45 / m : 1); k.x *= w; k.z *= w; k.px = o.x; k.pz = o.z; k.vx = dx / dt; k.vz = dz / dt;
};
VR.place = (g, v, dt, scene) => {
  const o = vw.o, first = VR.persp === 'first', cut = vw.cut; vw.cut = 0; let S, yaw;
  if (dome.parent !== scene) scene.add(dome); const sky = VR.raw(g.sky()); if (dome.material !== sky) { sky.side = THREE.DoubleSide; dome.material = sky; } dome.visible = true; VR.u.vrHaze.value.w = 0;
  if (first) {
    const by = g.first && g.first.by, P = by && (by[g.G.mode] || vw.part || by.play) || VR.plainEyes; if (P !== vw.part) { if (vw.part && vw.part.leave) vw.part.leave(); vw.part = P; o.yaw = 0; o.s = 1; o.turn = 1; o.move = o.dim = o.hurt = 0; if (P.enter) P.enter(); vw.y = null; }
    const same = P === knock.of; knock.of = P; o.cut = 0; P.pose(o, dt, g); softStep(o, dt, cut || o.cut || !same || g.G.mode !== 'play'); /* on foot only: in the sleigh the bench has to stay under him */ if (o.cut) { vw.veil = Math.max(vw.veil, 1); } S = o.s; yaw = o.yaw + VR.turn; const c = Math.cos(yaw), s = Math.sin(yaw); rig.position.set(o.x - knock.x - S * (h0.x * c + h0.z * s), o.y - S * h0.y, o.z - knock.z - S * (-h0.x * s + h0.z * c)); VR.u.vrHero.value.w = 0; if (g.bits) softBits(g.bits); for (const h of hand3) if (h.grp.parent !== scene) scene.add(h.grp);
  } else {
    const q = vw.g = vw.g || { x: 0, y: 0, z: 0, yaw: 0, s: 5 }; q.x = v.x; q.y = v.y; q.z = v.z; q.yaw = v.yaw; q.s = v.s * .28; q.up = VR.godEye; q.off = .55; q.near = .9; q.lo = .5; if (g.first && g.first.god) g.first.god(q, dt); S = q.s * vw.zoom; if (!cut && !v.snap) S = seen.s + (S - seen.s) * (1 - Math.exp(-dt * 2.4)); vw.y = vw.y === null || cut || v.snap ? q.y : vw.y + (q.y - vw.y) * (1 - Math.exp(-dt * 3)); yaw = q.yaw + VR.turn; /* the hero a step ahead of him, not under his nose */ rig.position.set(q.x + S * q.off * Math.sin(yaw), vw.y + S * (q.up - h0.y), q.z + S * q.off * Math.cos(yaw)); o.move = o.hurt = 0; o.dim = v.dim || 0; VR.u.vrNear.value = q.near * S; VR.u.vrNearLo.value = q.lo; VR.u.vrGrain.value = [0, .5, .25, .75][VR.frameN & 3];
  }
  seen.s = S; seen.yaw = yaw; seen.x = rig.position.x; seen.y = rig.position.y; seen.z = rig.position.z; seen.dim = 1; return S;
};
/* first person for a game that has not said anything */
VR.plainEyes = { pose(o, dt, g) { const K = g.K; o.x = K.x; o.y = (K.y || 0) + (g.id === 'kn' ? 2.35 : 1.62); o.z = K.z; o.move = 0; } };

VR.viewStep = dt => {
  if (!shell.visible) VR.veilTint.set(0, 0, 0);   /* the veil is black unless somebody says otherwise while it closes (fp/zz_alone.js) */
  /* the darkness between two views */
  const st = VR.storm && VR.storm.on ? VR.storm : null; if (st) vw.veil = st.step(dt, vw.veil, !!vw.to); else if (vw.to) vw.veil = Math.min(1, vw.veil + dt * 3.4); else vw.veil = Math.max(0, vw.veil - dt * 2.4);
  if (vw.to && vw.veil >= 1) { const p = vw.to, f = vw.then; vw.to = vw.then = null; putView(p); f && f(); }
  if (VR.storm) VR.storm.show && VR.storm.show(vw.veil);
  const o = vw.o, one = VR.persp === 'first', u = shell.material.uniforms, on = VR.im && VR.stage; vw.blind += ((one && VR.comfort && VR.mode === 'play' && o.move > .5 ? vrClamp(.35 + o.move * .12, 0, .92) : 0) - vw.blind) * (1 - Math.exp(-dt * 5)); vw.hurt += ((on ? o.hurt || 0 : 0) - vw.hurt) * (1 - Math.exp(-dt * 9));
  u.uV.value = Math.max(st ? 0 : vw.veil, on ? o.dim || 0 : 0); u.uB.value = vw.blind; u.uH.value = vw.hurt; shell.visible = u.uV.value > .004 || vw.blind > .02 || vw.hurt > .02; shell.position.copy(headR.p); shell.quaternion.copy(headR.q);
  if (ui.menuOn && document.pointerLockElement) document.exitPointerLock();
  if (!on) return; dome.position.copy(VR.me.eye); dome.updateMatrix(); dome.matrixWorldNeedsUpdate = true;
  /* the signs follow him, but not every turn of the head */
  const hy = yawOf(headR.q); let d = hy - vw.body; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > .6) vw.body += (d - Math.sign(d) * .6) * (1 - Math.exp(-dt * 6));
  const put = (m, yaw, x, y, z, tilt, k) => { const c = Math.cos(yaw), s = Math.sin(yaw); m.position.set(headR.p.x + x * c + z * s, h0.y + y, headR.p.z - x * s + z * c); m.rotation.set(tilt, yaw, 0, 'YXZ'); m.scale.setScalar(k); };
  put(ui.rail.mesh, vw.body, 0, one ? -.78 : -.86, one ? -.62 : -.66, -.98, one ? .72 : .8); put(ui.say.mesh, vw.body, 0, .02, -1.9, 0, 1.15); put(ui.menu.mesh, vw.menuYaw, 0, -.20, -1.05, -.16, 1); put(ui.stats.mesh, vw.body, .62, -.30, -.95, -.2, 1);
};
VR.viewUIBack = () => { ui.rail.mesh.rotation.set(-.815, 0, 0); ui.rail.mesh.position.set(0, -.0035, .5592); ui.rail.mesh.scale.setScalar(1); ui.say.mesh.position.set(0, .43, -.18); ui.menu.mesh.position.set(0, .225, .33); ui.menu.mesh.rotation.set(-.50, 0, 0); ui.menu.mesh.scale.setScalar(1); ui.stats.mesh.position.set(.62, .24, .42); ui.stats.mesh.rotation.set(-.45, -.55, 0, 'YXZ'); ui.stats.mesh.scale.setScalar(1); };

/* ---------- Hands, stick and pointer. Without a headset: keys and mouse ---------- */
const inp = { mx: 0, mz: 0, act: 0, act2: 0, actHeld: 0, act2Held: 0, pick: 0, ray: null, spot: null, on: false, pause: 0, hit: null };
/* the pointer meets the miniature's ground, or, on its way over things that stand at the side, one of the chest's inner walls. Then the ground
   at the foot of that wall is the place he means, unless something stands in between */
const spotV = new V3(), beadOn = { v: false };
const boxHit = (o, d) => {
  if (VR.im) { inp.spot = null; if (d.y > -.05) return 0; const t = (h0.y - VR.godEye - o.y) / d.y; return t > 0 && t < 9 ? t : 0; }
  if (d.y < -.02) { const t = (.01 - o.y) / d.y; if (t > 0 && Math.abs(o.x + d.x * t) < WIN.x && Math.abs(o.z + d.z * t) < WIN.z) { inp.spot = null; return t; } }
  let t = Infinity; if (Math.abs(d.x) > 1e-4) { const a = (Math.sign(d.x) * WIN.x - o.x) / d.x; if (a > 0) t = a; } if (d.z < -1e-4) t = Math.min(t, (-WIN.z - o.z) / d.z); if (!(t > 0 && t < 3)) return 0;
  const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y < -.03 || y > .36 || Math.abs(x) > WIN.x + .01 || z > WIN.z || z < -WIN.z - .01) return 0; inp.spot = spotV.set(x * .92, 0, z * .92).applyMatrix4(VR.toWorld); return t;
};
const hands = [0, 1].map(() => ({ src: null, on: false, m: new M4(), p: new V3(), d: new V3(0, 0, -1), was: {}, g: new THREE.Group(), side: '' }));
const flatIn = { keys: {}, x: .5, y: .5, down: 0, click: 0, alt: 0, drag: null };
let aimHand = 1, aimWant = 1; const ray0 = { o: new V3(), d: new V3() }, rayW = { o: new V3(), d: new V3() };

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

VR.buzzHand = (i, k = .5, ms = 40) => { const h = hands[i], a = h && h.on && h.src && h.src.gamepad && h.src.gamepad.hapticActuators; if (a && a[0] && a[0].pulse) try { a[0].pulse(Math.min(1, k), ms); } catch (e) { } };
const edge = (h, k, v) => { const w = h.was[k]; h.was[k] = v; return v && !w; };
VR.input = (dt, xf) => {
  inp.mx = inp.mz = 0; inp.act = inp.act2 = inp.pick = inp.pause = 0; inp.actHeld = inp.act2Held = 0; inp.ray = null; let trig = 0, ray = null, grips = 0, rs = [0, 0], ls = [0, 0];
  if (xf) {
    /* while the headset's own menu lies over the game it shows its own hands, and a press is meant for it: ours are gone and do nothing */ const ses = VR.xr, ref = VR.renderer.xr.getReferenceSpace(), list = ses && (!ses.visibilityState || ses.visibilityState === 'visible') ? [...ses.inputSources].filter(s => s.targetRayMode === 'tracked-pointer') : []; hands.forEach(h => { h.on = false; });
    list.forEach((s, i) => {
      const h = hands[s.handedness === 'left' ? 0 : s.handedness === 'right' ? 1 : i % 2], pose = xf.getPose(s.targetRaySpace, ref); h.src = s; h.side = s.handedness; if (!pose) return; h.on = true;
      h.m.fromArray(pose.transform.matrix).premultiply(xrToRig); h.p.setFromMatrixPosition(h.m); h.d.set(0, 0, -1).transformDirection(h.m); h.g.matrix.copy(h.m); h.g.matrixWorldNeedsUpdate = true;
      const h3 = hand3[hands.indexOf(h)], gs = s.gripSpace && xf.getPose(s.gripSpace, ref); if (gs) _m3.fromArray(gs.transform.matrix).premultiply(xrToRig); else _m3.copy(h.m); _m3.decompose(h3.rp, h3.rq, _v1); h3.ro.copy(h.p); h3.rd.copy(h.d); { const G = s.gamepad, b = k => !!(G && G.buttons[k] && (G.buttons[k].value > .55 || G.buttons[k].pressed)); VR.hold3(h3, true, dt, b(0), s.hand ? b(0) : b(1)); h3.seen = VR.frameN; }
      const gp = s.gamepad; if (!gp) return; const b = k => (gp.buttons[k] ? gp.buttons[k].value > .55 || gp.buttons[k].pressed : false), ax = gp.axes.length > 3 ? [gp.axes[2], gp.axes[3]] : [gp.axes[0] || 0, gp.axes[1] || 0], me = hands.indexOf(h);
      if (h === hands[0]) ls = ax; else rs = ax; /* bare hands have one button, the pinch: the right one is the trigger, the left one the grip */ const bare = !!s.hand && me === 0 && list.length > 1, t = !bare && b(0), g = bare ? b(0) : b(1); if (edge(h, 't', t)) { aimHand = aimWant = me; trig = 1; } if (t) inp.actHeld = 1; if (edge(h, 'g', g)) inp.act2 = 1; if (g) { inp.act2Held = 1; grips++; }
      if (edge(h, 'a', b(4))) inp.act = 1; if (b(4)) inp.actHeld = 1; if (edge(h, 'b', b(5))) inp.pause = 1; if (edge(h, 's', b(3))) VR.on && VR.on('stick', me);
    });
    /* a controller that was lost and is found again points again */ if (hands[aimWant].on) aimHand = aimWant; else if (!hands[aimHand].on) aimHand = hands[1].on ? 1 : 0; const h = hands[aimHand]; if (h.on) ray = { o: h.p, d: h.d };
    hand3.forEach(q => { if (q.on && q.seen !== VR.frameN) VR.hold3(q, false, dt, 0, 0); }); /* first person has the hero's own hands, in a menu too: no stick, no pointer, only the thread of light */ hands.forEach(q => { q.g.visible = q.on && VR.persp !== 'first'; }); const pick = VR.im && hands[0].on ? ls : Math.hypot(...ls) > Math.hypot(...rs) ? ls : rs, l = Math.hypot(...pick), dz = .16; inp.both = grips > 1 && !VR.im; inp.ls = ls; inp.rs = rs;
    if (!inp.both && l > dz) { const k = Math.min(1, (l - dz) / (1 - dz)) / l; inp.mx = pick[0] * k; inp.mz = pick[1] * k; }
  } else {
    const k = flatIn.keys, x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), z = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0), l = Math.hypot(x, z) || 1; inp.mx = x / l; inp.mz = z / l; if (k.ShiftLeft || k.ShiftRight) inp.act2Held = 1;
    if (flatIn.press) { inp.act = 1; flatIn.press = 0; } if (k.Space) inp.actHeld = 1; if (flatIn.alt) { inp.act2 = 1; flatIn.alt = 0; } if (flatIn.esc) { inp.pause = 1; flatIn.esc = 0; }
    ray0.o.copy(headR.p); ray0.d.set((flatIn.x * 2 - 1) * Math.tan(flatHead.fov * Math.PI / 360) * vrCam.aspect, (1 - flatIn.y * 2) * Math.tan(flatHead.fov * Math.PI / 360), -1).normalize().applyQuaternion(headR.q); ray = ray0; if (flatIn.click) { trig = 1; flatIn.click = 0; }
    hands.forEach(h => { h.g.visible = false; }); if (VR.im) { inp.rs = rs; if (k.KeyQ && !flatIn.q) flatLook.yaw += .4; if (k.KeyR && !flatIn.q) flatLook.yaw -= .4; flatIn.q = k.KeyQ || k.KeyR; hand3.forEach((h, n) => { const F = flatHand[n]; h.rq.setFromEuler(_e3.set(F.rx, F.ry + flatLook.yaw, F.rz)); h.rp.set(F.x, F.y, F.z).applyAxisAngle(UPY, flatLook.yaw).add(h0); h.ro.copy(h.rp); h.rd.set(0, 0, -1).applyQuaternion(headR.q); VR.hold3(h, true, dt, F.trig, F.grip); }); }
  }
  /* what the pointer touches: a panel first, then the miniature's ground */
  let far = 1.4, over = null; if (ray) { over = VR.uiHit ? VR.uiHit(ray, trig) : null; if (over) far = over.t; else if (VR.stage && VR.persp !== 'first') { const t = boxHit(ray.o, ray.d); if (t) { far = t; inp.ray = rayW; rayW.o.copy(ray.o).applyMatrix4(VR.toWorld); rayW.d.copy(ray.d).transformDirection(VR.toWorld); } } }
  if (trig && !over) { if (inp.ray && Math.hypot(inp.mx, inp.mz) < .1) inp.pick = 1; else inp.act = 1; } if (over) { inp.act = inp.pick = 0; }
  const show = xf && ray && (over || inp.ray); beam.visible = bead.visible = !!show; if (show) { const h = hands[aimHand]; beam.matrixAutoUpdate = false; bead.position.copy(ray.o).addScaledVector(ray.d, far); if (h.stick && h.stick.visible) { /* the thread starts at the tip of the giant's stick */ _b.copy(STICK.tip).applyMatrix4(h.m); _a.copy(bead.position).sub(_b); const l = _a.length(); if (far < STICK.long + .06) beam.visible = false; else beam.matrix.compose(_b, _q.setFromUnitVectors(_v1.set(0, 0, -1), _a.divideScalar(l)), _s.set(1, 1, l)); } else beam.matrix.copy(h.m).scale(_s.set(1, 1, far)); beam.matrixWorldNeedsUpdate = true; const on = !!(over || (inp.ray && inp.on)); bead.scale.setScalar(on && !over ? 2.3 : 1); beam.material.uniforms.uA.value = on ? .95 : .5; if (on && !beadOn.v && !over) VR.buzz(.16, 14); beadOn.v = on; }
  if (inp.both && xf) VR.arrange && VR.arrange(dt, ls, rs); else if (VR.arranging) VR.arrange && VR.arrange(0, null, null);
  inp.on = false; if (VR.mode === 'play' && VR.cur && !inp.both) { if (VR.im) VR.viewInput(inp, dt, ls, rs); else VR.cur.input(inp); } if (inp.pause) VR.on && VR.on('pause');
};
{ const c = document.getElementById('c'), at = e => { flatIn.x = e.clientX / innerWidth; flatIn.y = e.clientY / innerHeight; };
  addEventListener('keydown', e => { if (e.repeat) return; flatIn.keys[e.code] = 1; if (e.code === 'Space') { flatIn.press = 1; e.preventDefault(); } if (e.code === 'KeyE') flatIn.alt = 1; if (e.code === 'Escape' || e.code === 'KeyP') flatIn.esc = 1; });
  addEventListener('keyup', e => { flatIn.keys[e.code] = 0; }); addEventListener('blur', () => { flatIn.keys = {}; });
  /* first person on a screen: the mouse turns the head once the picture has been clicked */
  const own = () => VR.persp === 'first' && !VR.xr && !ui.menuOn, locked = () => document.pointerLockElement === c; addEventListener('pointerup', () => { flatHand[1].trig = flatHand[0].grip = 0; }); addEventListener('pointermove', e => { if (locked()) { flatLook.yaw -= e.movementX * .0024; flatLook.pitch = vrClamp(flatLook.pitch - e.movementY * .0022, -1.35, 1.3); } });
  c.addEventListener('pointerdown', e => { at(e); if (own()) { if (!locked()) { try { const q = c.requestPointerLock(); q && q.catch && q.catch(() => { }); } catch (x) { } return; } if (e.button === 0) flatIn.click = flatHand[1].trig = 1; else flatIn.alt = flatHand[0].grip = 1; return; } if (e.button === 0) flatIn.click = 1; else flatIn.drag = [e.clientX, e.clientY, flatHead.x, flatHead.y]; }); addEventListener('pointermove', e => { at(e); const d = flatIn.drag; if (d && VR.im) { flatLook.yaw += (e.clientX - d[0]) * .005; flatLook.pitch = vrClamp(flatLook.pitch + (e.clientY - d[1]) * .004, -1.3, 1.2); d[0] = e.clientX; d[1] = e.clientY; } else if (d) { flatHead.x = vrClamp(d[2] - (e.clientX - d[0]) * .0022, -.75, .75); flatHead.y = vrClamp(d[3] + (e.clientY - d[1]) * .0022, .12, 1.15); } }); addEventListener('pointerup', () => { flatIn.drag = null; }); c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('wheel', e => { flatHead.z = vrClamp(flatHead.z + e.deltaY * .0007, .5, 1.5); }, { passive: true }); }

/* ---------- God mode: a lantern in the hand that does not point ----------
   The villages are dark, and he stands over them like a giant. So the hand that is not pointing carries an old storm lantern. It hangs from
   its ring and swings by its own weight, and what its flame comes near in the small world gets warm and bright. It is not one of
   Three.js's lights, which every painted point would have to pay for all evening: the last lines of each shader (10_patch.js) add its
   light, and only while it is out. Everything here is in the player's metres; the small world hears of it through VR.u.vrLamp. */
VR.u.vrLamp = { value: new THREE.Vector4(0, 0, 0, 1) };             /* where the flame is and how far it reaches, in the world's units */
VR.u.vrLampC = { value: new THREE.Vector4(1., .56, .22, 0) };       /* its colour, and how strong: at 0 nobody works it out */
VR.lampWanted = true; try { VR.lampWanted = localStorage.getItem('vr:lamp') !== '0'; } catch (e) { }
const lamp = { g: new THREE.Group(), k: 0, hand: 0, bob: new V3(), was: new V3(), d: new V3(0, -1, 0), yaw: 0, fresh: true, t: 0, fl: 1, u: { uT: { value: 0 }, uK: { value: 1 } } };
const LAMP_L = .062, LAMP_FLAME = -.112;   /* from the hand to the lantern's top, and from the hand down to its flame */

const lampMesh = () => {
  const P = [], N = [], C = [], E = [], I = [], c = new THREE.Color(), m = new M4(), q = new Q4(), v = new V3();
  /* e: 0 metal, 1 brass, 2 wax, 3 glass, 4 flame */
  const add = (g, hex, e, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.compose(v.set(x, y, z), q.setFromEuler(new THREE.Euler(rx, ry, rz)), ONE); g.applyMatrix4(m); const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal; c.set(hex).convertLinearToSRGB(); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.r, c.g, c.b); E.push(e); } const ix = g.index; if (ix) for (const i of ix.array) I.push(b + i); else for (let i = 0; i < p.count; i++) I.push(b + i); };
  const T = THREE, iron = 0x2c2823, brass = 0xb98a3c, top = -LAMP_L, y0 = top - .128, lathe = (pts, n = 28) => new T.LatheGeometry(pts.map(a => new T.Vector2(a[0], a[1])).reverse(), n); /* from the foot up, so that the outside is outside */
  /* the ring in the hand and two links to the lantern's own bow */
  add(new T.TorusGeometry(.017, .0021, 9, 30), iron, 0, 0, 0, 0, 0, Math.PI / 2, 0); add(new T.TorusGeometry(.0065, .0014, 7, 18).scale(1, 1.5, 1), iron, 0, 0, -.0245, 0); add(new T.TorusGeometry(.0065, .0014, 7, 18).scale(1, 1.5, 1), iron, 0, 0, -.0405, 0, 0, Math.PI / 2, 0);
  add(new T.TorusGeometry(.0135, .0016, 8, 26, Math.PI), brass, 1, 0, top - .004, 0);
  /* the roof: a small chimney with slits, a flared hood */
  add(lathe([[0, top - .002], [.010, top - .003], [.0125, top - .006], [.0125, top - .010], [.0095, top - .011], [.0095, top - .020], [.013, top - .0215], [.030, top - .030], [.0405, top - .039], [.0415, top - .0415], [.039, top - .0415], [.028, top - .033], [.0, top - .024]]), iron, 0);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(new T.BoxGeometry(.0024, .0062, .0012), 0xffb45a, 4, Math.sin(a) * .0099, top - .0155, Math.cos(a) * .0099, 0, a, 0); }
  /* four posts with a foot and a knob, rails above and below, crossed wires in front of the glass */
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4, x = Math.sin(a) * .0355, z = Math.cos(a) * .0355; add(new T.CylinderGeometry(.0017, .0019, .078, 8), iron, 0, x, top - .080, z); add(new T.SphereGeometry(.0033, 10, 8), brass, 1, x, top - .0425, z); add(new T.SphereGeometry(.0036, 10, 8), brass, 1, x, y0 + .009, z); }
  for (const y of [top - .044, y0 + .0105]) add(new T.TorusGeometry(.0355, .0014, 7, 40), iron, 0, 0, y, 0, Math.PI / 2, 0, 0);
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; for (const s of [-1, 1]) add(new T.CylinderGeometry(.0006, .0006, .083, 5), brass, 1, Math.sin(a) * .0342, top - .080, Math.cos(a) * .0342, 0, a, s * .52); }
  /* the floor with a rim, three feet, the candle and its puddle */
  add(lathe([[0, y0 + .006], [.030, y0 + .006], [.0385, y0 + .0085], [.040, y0 + .006], [.040, y0 + .001], [.036, y0 - .003], [.0, y0 - .003]]), iron, 0); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; add(new T.SphereGeometry(.0042, 10, 8), brass, 1, Math.sin(a) * .029, y0 - .0045, Math.cos(a) * .029); }
  add(lathe([[0, y0 + .046], [.0085, y0 + .0465], [.0112, y0 + .0445], [.0116, y0 + .040], [.0112, y0 + .014], [.0135, y0 + .0095], [.018, y0 + .0075], [.0, y0 + .0065]], 20), 0xf0e2c4, 2); for (const [a, h] of [[.4, .016], [2.2, .024], [3.9, .011], [5.1, .019]]) add(new T.CapsuleGeometry(.0015, h, 3, 6), 0xf0e2c4, 2, Math.sin(a) * .0113, y0 + .043 - h / 2, Math.cos(a) * .0113); add(new T.CylinderGeometry(.0006, .0007, .007, 5), 0x1a1410, 0, 0, y0 + .0495, 0);
  /* the flame: a drop, dark at its foot */
  { const g = new T.SphereGeometry(.0068, 16, 20), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / .0068, k = y > 0 ? 1 - .86 * Math.pow(y, 1.2) : 1; p.setXYZ(i, p.getX(i) * k, y > 0 ? y * .0255 : y * .0066, p.getZ(i) * k); } g.computeVertexNormals(); add(g, 0xffc05a, 4, 0, y0 + .058, 0); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('aE', new T.Float32BufferAttribute(E, 1)); g.setIndex(I);
  const mat = new T.ShaderMaterial({ transparent: true, uniforms: Object.assign({ uF: { value: LAMP_FLAME - .017 } }, lamp.u), vertexShader: 'attribute vec3 color; attribute float aE; uniform float uT, uF; varying vec3 vC, vN, vV, vL; varying float vE; void main(){ vec3 p = position; vC = color; vE = aE; if (aE > 3.5 && p.y < -.08) { float h = clamp((p.y - uF + .009) / .031, 0., 1.); p.x += (sin(uT * 11.) * .6 + sin(uT * 23.7) * .4) * .0011 * h * h; p.z += (sin(uT * 13.1 + 1.) * .6 + sin(uT * 19.3) * .4) * .0011 * h * h; p.y += (sin(uT * 17.) * .5 + sin(uT * 7.3) * .5) * .0016 * h; vC = mix(vec3(.25, .35, 1.), vec3(1., .72, .30), smoothstep(.0, .28, h)); } vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(p, 1.), f = modelMatrix * vec4(0., uF, 0., 1.); float s = length(modelMatrix[1].xyz); vL = (f.xyz - w.xyz) / s; vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying vec3 vC, vN, vV, vL; varying float vE; uniform float uK; void main(){ if (vE > 3.5) { gl_FragColor = vec4(vC * 1.25, 1.); return; } vec3 n = normalize(vN), v = normalize(vV), l = normalize(vL); float d2 = dot(vL, vL), nl = max(dot(n, l), 0.), on = uK * .0016 / (d2 + .0007), sp = pow(max(dot(reflect(-v, n), l), 0.), vE > .5 ? 26. : 12.); vec3 warm = vec3(1., .62, .27), c = vC * (warm * nl * on * 1.6 + vec3(.05, .065, .10) + vec3(.10, .13, .20) * max(n.y, 0.)) + warm * sp * on * (vE > .5 ? .55 : .16); if (vE > 1.5) c += vC * warm * uK * (.05 + .38 * smoothstep(.066, .004, length(vL))); c += vec3(.30, .40, .60) * pow(1. - max(dot(n, v), 0.), 4.) * .16; gl_FragColor = vec4(pow(c, vec3(.4545)), 1.); }' });
  mat.userData.vr = false; const o = new T.Mesh(g, mat); o.name = 'lantern'; o.renderOrder = 64; /* after the plate, which is drawn over the whole world: the lantern hangs in front of it */ o.frustumCulled = false; o.userData.vkR = -1; return o;
};
/* the light in the air round it, and a breath of it on the four panes */
const lampGlow = () => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: lamp.u, vertexShader: 'varying vec2 vU; void main(){ vU = position.xy; vec4 c = viewMatrix * modelMatrix * vec4(0., 0., 0., 1.); float s = length(modelMatrix[1].xyz); vec2 u = (viewMatrix * modelMatrix[1]).xy / s; c.xy += position.xy * .19 * s; c.z += (.010 - .34 * max(dot(position.xy, u), 0.)) * s; /* its upper part leans back, behind the roof */ gl_Position = projectionMatrix * c; }', fragmentShader: 'varying vec2 vU; uniform float uK; void main(){ float d = length(vU); float a = pow(max(1. - d, 0.), 3.) * .62 + exp(-d * d * 130.) * .85; gl_FragColor = vec4(mix(vec3(1., .52, .18), vec3(1., .80, .48), exp(-d * d * 240.)) * a * uK, 1.); }' }); m.userData.vr = false; const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 12, 12), m); o.position.y = LAMP_FLAME - .017; o.name = 'lantern glow'; o.frustumCulled = false; o.renderOrder = 64.5; return o; };

lamp.g.matrixAutoUpdate = false; lamp.g.visible = false; lamp.g.name = 'lamp'; rigS.add(lamp.g); if (VR.pickTier().id === 'high') lamp.g.add(lampMesh(), lampGlow());   /* a headset on its own never sees it (51_alone.js) */

const _l1 = new V3(), _l2 = new V3(), _l3 = new V3(), _lq = new Q4(), DOWN = new V3(0, -1, 0);
/* how strongly it lights: a game may say (first.lamp()), by night all of it */
VR.lampStep = dt => {
  const L = lamp, u = VR.u, g = VR.cur, hand = 1 - aimHand, own = g && g.first && g.first.lamp ? g.first.lamp() : g ? 1 : 0, out = VR.im && VR.persp === 'god' && VR.stage && VR.lampWanted && own > .04 && hand3[0].on && hand3[1].on && !ui.menuOn;
  if (hand !== L.hand && L.k < .02) L.hand = hand; const show = out && hand === L.hand; L.k += ((show ? 1 : 0) - L.k) * (1 - Math.exp(-dt * 7)); if (L.k < .01 && !show) { L.k = 0; L.g.visible = false; L.fresh = true; u.vrLampC.value.w = 0; return; }
  const q = hand3[L.hand]; L.t += dt; L.u.uT.value = L.t;
  /* a weight on a string: it falls, the hand holds it, the air slows it */
  const at = _l1.copy(q.rp); _l3.set(0, 0, -.012).applyQuaternion(q.rq); at.add(_l3); const len = -LAMP_FLAME; if (L.fresh || L.bob.distanceTo(at) > .6) { L.bob.copy(at).y -= len; L.was.copy(L.bob); L.fresh = false; }
  for (let n = Math.min(3, Math.max(1, Math.ceil(dt / .009))), s = Math.min(dt, .04) / n; n > 0; n--) { const f = Math.exp(-s * 1.7); _l2.copy(L.bob).sub(L.was).multiplyScalar(f); L.was.copy(L.bob); L.bob.add(_l2); L.bob.y -= 9.8 * s * s; _l2.copy(L.bob).sub(at); const d = _l2.length() || 1; L.bob.copy(at).addScaledVector(_l2, len / d); }
  L.d.copy(L.bob).sub(at).normalize(); _l3.set(0, 0, -1).applyQuaternion(q.rq); const yaw = Math.atan2(-_l3.x, -_l3.z); let dy = yaw - L.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); L.yaw += dy * (1 - Math.exp(-dt * 6)); _lq.setFromUnitVectors(DOWN, L.d).multiply(_q3.setFromAxisAngle(UPY, L.yaw)); const s = L.k * L.k * (3 - 2 * L.k); L.g.matrix.compose(at, _lq, _l2.set(s, s, s)); L.g.matrixWorldNeedsUpdate = true; L.g.visible = true;
  hands[L.hand].g.visible = false;   /* no wand in this hand */
  const t = L.t, sway = Math.min(1, _l2.copy(L.bob).sub(L.was).length() / Math.max(dt, .004) * 1.2); L.fl += ((.93 + .05 * Math.sin(t * 9.1) + .04 * Math.sin(t * 23.3 + 1) + .03 * Math.sin(t * 41) - .16 * sway) - L.fl) * Math.min(1, dt * 14); L.u.uK.value = L.fl * s;
  _l2.copy(at).addScaledVector(L.d, len + .017).applyMatrix4(VR.toWorld); u.vrLamp.value.set(_l2.x, _l2.y, _l2.z, .42 * VR.S); u.vrLampC.value.w = L.fl * s * own;
};
{ const step0 = VR.viewStep; VR.viewStep = dt => { step0(dt); VR.lampStep(dt); }; }

/* ---------- God mode: what the giant's hands touch ----------
   The hand that points carries a short hazel stick, the other one the lantern (14_lamp.js). Where the tip of the stick or the foot of the
   lantern meets something in the small world, the world answers: snow is pressed down and flies up, trees shake, bells ring, and he feels it
   in his fingers. The stick was 64 cm long at first and stood like a mast in the picture; now it ends a hand's length before the fist, and
   the thread of light that leaves its tip presses the snow where it meets the ground, as far away as the long stick reached.
   Nothing breaks and nobody is hurt, and none of it counts in the games.
   A game says what its things do: first.touch(t, i, dt). t.p: the tip in the world, t.v: how fast it moves, t.fresh: it has just come. */
const STICK = { long: .19, reach: .64, butt: .125, grip: [.015, .115], rg: .0105, x: z => .010 * Math.sin(z * 5.1 + .4) + .004 * Math.sin(z * 14.3), y: z => .008 * Math.cos(z * 4.3) + .003 * Math.sin(z * 17.1 + 1),
  /* how thick the wood is, without its two knots, and the knots themselves (0..1), z in front of the fist below nought */
  r: z => z > 0 ? .0078 + .0063 * z : .0078 + .019 * z, knot: [z => Math.exp(-Math.pow((z + .062) / .0118, 2)), z => Math.exp(-Math.pow((z + .131) / .0098, 2))], k: 1 };
/* A headset on its own shows no gloves (16_gloves_on.js), and without a fist round it the thick grip hung in the air like a spyglass. There it is a thin twig without a grip, 21 cm in all, no thicker than a pencil and cut off straight at the hand's end, and it takes the place of the showman's thick wand as well: at the doors, over the chest and in every menu */
if (VR.pickTier().id !== 'high') Object.assign(STICK, { long: .16, butt: .050, grip: null, r: z => .0036 + .0100 * z, k: .52 });
/* drawn after the plate, which lies over the whole world: the stick is in front of it */
const stickMat = wandMat.clone(); stickMat.transparent = true; stickMat.userData.vr = false;
const makeStick = () => {
  const P = [], N = [], C = [], I = [], c = new THREE.Color(), n = 9, R = 34, K = STICK.k, bark = [0x8a6a48, 0x74563a, 0x9a7a55], at = i => STICK.butt - i / R * (STICK.long + STICK.butt), x0 = STICK.x(0), y0 = STICK.y(0);
  for (let i = 0; i <= R; i++) { const z = at(i), knot = (STICK.knot[0](z) * .0020 + STICK.knot[1](z) * .0014) * K, grip = STICK.grip && z > STICK.grip[0] && z < STICK.grip[1], r = (grip ? STICK.rg : STICK.r(z)) + knot; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, u = Math.cos(a), v = Math.sin(a), w = 1 + .06 * Math.sin(k * 2.3 + i * 1.7); P.push(STICK.x(z) - x0 + u * r * w, STICK.y(z) - y0 + v * r * w, z); N.push(u, v, 0); c.set(grip ? (i % 2 ? 0x4a2414 : 0x5a2d18) : bark[(i * 7 + k * 3) % 3]).convertLinearToSRGB(); const d = grip ? 1 : 1 - knot * 170; C.push(c.r * d, c.g * d, c.b * d); } }
  for (let i = 0; i < R; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
  const add = (g, col, x, y, z) => { g.translate(x, y, z); const b = P.length / 3, p = g.attributes.position, m = g.attributes.normal; c.set(col).convertLinearToSRGB(); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(m.getX(i), m.getY(i), m.getZ(i)); C.push(c.r, c.g, c.b); } for (const i of g.index.array) I.push(b + i); };
  const zt = -STICK.long, xt = STICK.x(zt) - x0, yt = STICK.y(zt) - y0; add(new THREE.CylinderGeometry(.0050 * K, .0044 * K, .022 * K, 12).rotateX(-Math.PI / 2), 0xc9973f, xt, yt, zt + .008 * K); add(new THREE.SphereGeometry(.0062 * K, 14, 10), 0xe0ae52, xt, yt, zt - .004 * K); if (!STICK.grip) add(new THREE.CylinderGeometry(STICK.r(STICK.butt), STICK.r(STICK.butt), .001, n).rotateX(-Math.PI / 2), 0xb89a6a, STICK.x(STICK.butt) - x0, STICK.y(STICK.butt) - y0, STICK.butt); else for (const z of [STICK.grip[0] - .003, STICK.grip[1] + .003]) add(new THREE.CylinderGeometry(STICK.rg + .0013, STICK.rg + .0013, .005 * K, 14).rotateX(-Math.PI / 2), 0xc9973f, STICK.x(z) - x0, STICK.y(z) - y0, z);
  STICK.tip = new V3(xt, yt, zt - .006); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const m = new THREE.Mesh(g, stickMat); m.name = 'stick'; m.renderOrder = 64; m.visible = false; return m;
};
hands.forEach(h => { h.wand = h.g.children[0]; h.stick = makeStick(); h.g.add(h.stick); if (!STICK.grip) { h.wand.visible = false; h.stick.visible = true; } });

const touch = VR.touch = [0, 1].map(() => ({ p: new V3(), was: new V3(), v: new V3(), spd: 0, r: STICK.long, fresh: true, on: false, lamp: false }));
const _t1 = new V3(), _t2 = new V3(), _tq = new Q4();
VR.touchStep = dt => {
  const g = VR.cur, god = VR.im && VR.persp === 'god' && VR.stage, out = god && VR.mode === 'play' && !ui.menuOn && g && g.first && g.first.touch, long = !STICK.grip || (!!god && !ui.menuOn); /* true or false: Three.js draws what is only 0 */
  for (const h of hands) { h.wand.visible = !long; h.stick.visible = long; }
  hand3.forEach((h, i) => {
    const t = touch[i]; if (!out || !h.on || !(dt > 0)) { t.fresh = true; t.on = false; return; } t.lamp = lamp.g.visible && lamp.hand === i && lamp.k > .6;
    let slide = false; if (t.lamp) _t1.copy(h.rp).addScaledVector(lamp.d, LAMP_L + .134);
    else { /* the tip, or the place where its light meets the ground. From one to the other it glides, and that is not the hand's own speed */
      let r = STICK.long; if (h.rd.y < -.05) { const g = (h0.y - VR.godEye - h.ro.y) / h.rd.y; if (g > r && g < STICK.reach) r = g + .015; } t.r = t.fresh ? r : t.r + (r - t.r) * (1 - Math.exp(-dt * 24)); slide = Math.abs(r - t.r) > .02;
      _tq.setFromUnitVectors(_t2.set(0, 0, -1), h.rd); _t1.set(STICK.tip.x, STICK.tip.y, -t.r).applyQuaternion(_tq).add(h.ro); }
    t.p.copy(_t1).applyMatrix4(VR.toWorld); if (t.fresh || vw.cut || t.p.distanceTo(t.was) > VR.S * .8) { t.fresh = true; t.was.copy(t.p); t.v.set(0, 0, 0); } _t2.copy(t.p).sub(t.was).divideScalar(Math.max(dt, .004)); if (!slide) t.v.lerp(_t2, 1 - Math.exp(-dt * 30)); t.spd = t.v.length(); t.on = true; g.first.touch(t, i, dt); t.was.copy(t.p); t.fresh = false;
  });
};
{ const step0 = VR.viewStep; VR.viewStep = dt => { step0(dt); VR.touchStep(dt); }; }

/* ---------- The showman's hands: their shape ----------
   In god mode, at the chest and in the parlour the player is the travelling showman, and these are his hands: worn leather gloves, a brass
   button at the wrist, a white cuff, the end of a dark sleeve with gold braid. This file makes the shape, 16_gloves_on.js moves and paints it.
   Everything here is in the hand's own space, in millimetres: x across (thumb at -x, little finger at +x), y from the wrist to the
   fingertips, z out of the back of the hand. It is a right hand, flat and open; the left one is its mirror image.
   The glove is one skin: a field of distances to the bones and pads of a hand, blended softly, and the net where that distance is nothing.
   Each point of the net knows its finger and how much of each joint's bend it takes, so a bent finger keeps its thickness. */
VR.gloveShape = () => {
  const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, st = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, soft = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * .5 + t * t * (3 - 2 * t) * .5; };
  const len = v => Math.hypot(v[0], v[1], v[2]), nor = v => { const l = len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mad = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mid = (a, b, t = .5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  /* the bones. p: the three joints of a finger and the middle of its tip. r: how thick it is at the joints and between them */
  const chain = (p, deg, L) => { const a = deg * Math.PI / 180, e = [Math.sin(a), Math.cos(a), 0], o = [p]; for (const l of L) o.push(mad(o[o.length - 1], e, l)); return o; };
  const F = [
    { p: [[-19, 19, -10], [-46.5, 50.5, -21.5], [-62.5, 78, -27], [-70.5, 97.5, -29.5]], r: [14.5, 13.2, 12.2, 11.0, 10.9, 9.0], n: [-.66, -.10, .74] },
    { p: chain([-25.5, 90, 2.5], -6.5, [44, 26, 18.5]), r: [11.0, 10.2, 10.0, 9.2, 8.8, 7.5], n: [0, 0, 1] },
    { p: chain([-4, 94.5, 5.5], -1, [48.5, 30, 19]), r: [11.2, 10.4, 10.2, 9.4, 8.9, 7.6], n: [0, 0, 1] },
    { p: chain([16.5, 89, 3.5], 5.5, [45, 28, 19]), r: [10.9, 9.9, 9.7, 8.9, 8.5, 7.3], n: [0, 0, 1] },
    { p: chain([34.5, 79.5, -1.5], 13, [35.5, 21, 17]), r: [9.8, 8.7, 8.5, 7.8, 7.5, 6.5], n: [0, 0, 1] }];
  for (const f of F) { f.e = []; f.nn = []; f.l = []; f.ax = []; f.at = [0]; for (let k = 0; k < 3; k++) { const d = sub(f.p[k + 1], f.p[k]), e = nor(d), n = nor(mad(f.n, e, -dt(f.n, e))); f.e.push(e); f.nn.push(n); f.l.push(crs(e, n)); f.ax.push(crs(n, e)); f.at.push(f.at[k] + len(d)); } }

  /* ---------- the field ---------- */
  const cone = (a, ra, b, rb) => { const d = sub(b, a); return [a[0], a[1], a[2], d[0], d[1], d[2], 1 / Math.max(dt(d, d), 1e-6), ra, rb - ra]; };
  const dc = (c, x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; let t = (x * c[3] + y * c[4] + z * c[5]) * c[6]; t = t < 0 ? 0 : t > 1 ? 1 : t; x -= c[3] * t; y -= c[4] * t; z -= c[5] * t; return Math.sqrt(x * x + y * y + z * z) - c[7] - c[8] * t; };
  const sm = (a, b, k) => { const h = k - Math.abs(a - b); return h > 0 ? Math.min(a, b) - h * h / (4 * k) : a < b ? a : b; };
  F.forEach((f, i) => {
    const p = f.p, r = f.r, n = f.nn, c = f.c = []; c.push(cone(p[0], r[0], mid(p[0], p[1]), r[1]), cone(mid(p[0], p[1]), r[1], p[1], r[2]), cone(p[1], r[2], mid(p[1], p[2]), r[3]), cone(mid(p[1], p[2]), r[3], p[2], r[4]), cone(p[2], r[4], p[3], r[5]));
    /* the soft pads on the inner side, the bones' heads on the outer one */
    const pad = (k, a, b, off, q) => c.push(cone(mad(mid(p[k], p[k + 1], a), n[k], -off), q, mad(mid(p[k], p[k + 1], b), n[k], -off), q)); if (i) { pad(0, .46, .72, 2.9, r[1] - 1.9); pad(1, .34, .62, 2.5, r[3] - 1.7); pad(2, .30, .74, 1.6, r[5] - .1); } else { pad(1, .34, .66, 2.4, r[3] - 1.4); pad(2, .20, .74, 2.0, r[5] + .4); }
    c.push(cone(mad(p[1], n[0], 1.7), r[2] - 1.2, mad(p[1], n[0], 1.7), r[2] - 1.2), cone(mad(p[2], n[1], 1.2), r[4] - .9, mad(p[2], n[1], 1.2), r[4] - .9)); f.big = cone(p[0], r[0] + 3, p[3], r[5] + (i ? 4 : 9));
  });
  /* the bones' own cones meet without a seam; what lies on them is blended */
  const fd = (i, x, y, z) => { const c = F[i].c; let d = dc(c[0], x, y, z); for (let k = 1; k < 5; k++) d = Math.min(d, dc(c[k], x, y, z)); for (let k = 5; k < c.length; k++) d = sm(d, dc(c[k], x, y, z), 3); return d; }, near = (i, x, y, z, lim) => { const b = dc(F[i].big, x, y, z); return b > lim ? b : fd(i, x, y, z); };
  const M = F.map(f => f.p[0]), pal = [
    cone([-13, 17, 1], 14, M[1], 10.8), cone([-4, 15, 3.5], 14, M[2], 11), cone([6, 15, 2.5], 14, M[3], 10.6), cone([15, 17, -1.5], 13, M[4], 9.8),
    cone([1, 42, -2.5], 12, [0, 72, -3], 10.6),                                        /* the middle of the palm */
    cone([-12, 14, -11.5], 14, [-37, 45, -20.5], 12.2),                                /* the ball of the thumb */
    cone([21.5, 14, -9], 13, [31, 60, -7.5], 10.8),                                    /* the edge of the hand */
    cone([-20, 90, -5], 9, [30, 80, -6.5], 8.2),                                       /* the row of pads under the fingers */
    cone([-31, 42, -8], 10, [-27.5, 72, -3], 8.8),                                     /* the muscle between thumb and forefinger */
    cone([-10, 26, -1], 13.5, [-11.8, -8, -1.5], 17.9), cone([10, 26, -1], 13.5, [11.8, -8, -1.5], 17.7), cone([-11.8, -8, -1.5], 17.9, [-10, -52, -1], 19.6), cone([11.8, -8, -1.5], 17.7, [10, -52, -1], 19.6)];   /* the wrist */
  const pd = (x, y, z) => { let d = dc(pal[0], x, y, z); for (let k = 1; k < pal.length; k++) d = sm(d, dc(pal[k], x, y, z), k > 10 ? 3 : k > 3 ? 14 : 9); return d; };
  const knob = M.slice(1).map((m, i) => cone([m[0], m[1] - 3, m[2] + 3], F[i + 1].r[0] - 2.8, [m[0], m[1] + 2, m[2] + 2.6], F[i + 1].r[0] - 3));
  const D = (x, y, z) => { let p = pd(x, y, z); if (p < 16) for (const k of knob) p = sm(p, dc(k, x, y, z), 7); let f = near(1, x, y, z, p + 8); for (let i = 2; i < 5; i++) f = sm(f, near(i, x, y, z, Math.min(p + 8, f + 3)), 2.2); return Math.min(sm(p, near(0, x, y, z, p + 12), 11), sm(p, f, 7)); };
  const grad = (x, y, z, e = .45) => { const a = D(x + e, y - e, z - e), b = D(x - e, y - e, z + e), c = D(x - e, y + e, z - e), d = D(x + e, y + e, z + e); return nor([a - b - c + d, c - a - b + d, b - a - c + d]); };

  /* ---------- who moves a point ---------- */
  const place = (i, x, y, z) => { const f = F[i]; let k = 0; if (!i) { let b = 1e9; for (let j = 0; j < 3; j++) { const a = f.p[j], e = f.e[j], t = cl((x - a[0]) * e[0] + (y - a[1]) * e[1] + (z - a[2]) * e[2], 0, f.at[j + 1] - f.at[j]), d = Math.hypot(x - a[0] - e[0] * t, y - a[1] - e[1] * t, z - a[2] - e[2] * t); if (d < b - .01) { b = d; k = j; } } } const a = f.p[k], v = [x - a[0], y - a[1], z - a[2]]; return [f.at[k] + dt(v, f.e[k]), dt(v, f.l[k]), dt(v, f.nn[k])]; };
  const share = (i, s) => { const a = F[i].at, r = F[i].r, j = i ? 1 : 1; return [i ? soft(-8.5, 11.5, s) : 0, soft(a[1] - r[2] * .82, a[1] + r[2] * .82, s), soft(a[2] - r[4] * .78, a[2] + r[4] * .78, s)]; };
  const skin = (x, y, z) => {
    const o = { a: 0, b: 0, k: 0, w0: 1 - soft(-19, 15, y), w: [0, 0, 0], x: [0, 0, 0], s: [0, 0, 0] }, d = [0, 1, 2, 3, 4].map(i => near(i, x, y, z, 26));
    let a = 1; for (let i = 2; i < 5; i++) if (d[i] < d[a]) a = i; let b = a === 1 ? 2 : a === 4 ? 3 : d[a - 1] < d[a + 1] ? a - 1 : a + 1;
    /* the thumb: all of it beyond its ball, less and less toward the palm and the forefinger */
    const dT = Math.min(d[0], dc(pal[5], x, y, z) + 1.5), dI = Math.max(.01, Math.min(d[1], dc(pal[0], x, y, z), dc(pal[4], x, y, z) + 2)), pt = place(0, x, y, z), g = Math.max(st(.18, .80, dI / (dI + Math.max(dT, 0) + .01)) * (1 - st(4, 21, dT)), 1 - st(0, 5, d[0] + Math.max(0, 24 - pt[0]) * .8)) * st(-8, 20, pt[0]);
    const pa = place(a, x, y, z), wa = share(a, pa[0]), by = 1 - st(4, 13, d[a]); wa[0] *= by; wa[1] *= by; wa[2] *= by;
    if (g > .004 && wa[0] < .004) { o.a = 0; o.b = 0; o.w = share(0, pt[0]); o.w[0] = g; o.s = pt; if (g < .9) { o.w[1] *= g; o.w[2] *= g; } return o; }
    o.a = a; o.w = wa; o.s = pa; o.b = b;
    if (g > .004) { o.b = 0; o.k = -1; o.x = share(0, pt[0]); o.x[0] = g; o.x[1] *= g; o.x[2] *= g; return o; }
    o.x = share(b, place(b, x, y, z)[0]); o.k = .5 * (1 - cl((d[b] - d[a]) / 7)) * (1 - st(13, 25, pa[0])); return o;
  };

  /* ---------- the net ---------- */
  const P = [], N = [], AF = [], AW = [], AX = [], AS = [], I = [];
  /* kinds: 0 leather, 1 linen, 2 coat, 3 braid, 4 brass, 5 a seam that stands out, 6 the strap */
  const put = (p, n, kind, s, w) => { const k = w || skin(p[0], p[1], p[2]); P.push(...p); N.push(...n); AF.push(k.a, k.b, k.k, k.w0); AW.push(...k.w); AX.push(...k.x); const q = s || k.s; AS.push(q[0], q[1], q[2], kind); return P.length / 3 - 1; };
  const h = 3.4, lo = [-90, -34, -48], nx = 47, ny = 77, nz = 24, val = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), at = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz; k += 4) for (let j = 0; j < ny; j += 4) for (let i = 0; i < nx; i += 4) { /* far from the skin one look is enough for a whole block */
    const m = D(lo[0] + (i + 1.5) * h, lo[1] + (j + 1.5) * h, lo[2] + (k + 1.5) * h), far = Math.abs(m) > 13; for (let c = k; c < Math.min(nz, k + 4); c++) for (let b = j; b < Math.min(ny, j + 4); b++) for (let a = i; a < Math.min(nx, i + 4); a++) val[id(a, b, c)] = far ? m : D(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h); }
  const ED = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) ED.push([a, a | b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of ED) { const va = val[id(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))], vb = val[id(i + (b & 1), j + (b >> 1 & 1), k + (b >> 2))]; if (va < 0 === vb < 0) continue; const t = va / (va - vb); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    if (!n) continue; let p = [lo[0] + (i + x / n) * h, lo[1] + (j + y / n) * h, lo[2] + (k + z / n) * h]; const g = grad(...p); p = mad(p, g, -D(...p)); p = mad(p, g, -D(...p) * .9); at[id(i, j, k)] = put(p, grad(...p, .8), 0);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; const v = q => [P[q * 3], P[q * 3 + 1], P[q * 3 + 2]], e = (m, n) => { const q = sub(v(m), v(n)); return dt(q, q); }; const T = e(a, c) < e(b, d) ? [a, b, c, a, c, d] : [b, c, d, b, d, a]; for (let i = 0; i < 6; i += 3) f ? I.push(T[i], T[i + 1], T[i + 2]) : I.push(T[i], T[i + 2], T[i + 1]); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const v = val[id(i, j, k)] < 0, X = val[id(i + 1, j, k)] < 0, Y = val[id(i, j + 1, k)] < 0, Z = val[id(i, j, k + 1)] < 0, A = (a, b, c) => at[id(i + a, j + b, k + c)]; if (v !== X) quad(A(0, -1, -1), A(0, 0, -1), A(0, 0, 0), A(0, -1, 0), v); if (v !== Y) quad(A(-1, 0, -1), A(-1, 0, 0), A(0, 0, 0), A(0, 0, -1), v); if (v !== Z) quad(A(-1, -1, 0), A(0, -1, 0), A(0, 0, 0), A(-1, 0, 0), v); }
  const own = I.length / 3;

  /* where a line from outside meets the glove */
  const meet = (p, d, L = 60) => { let a = 0, b = L; for (let t = 0; t < L; t += 1.5) { const q = mad(p, d, t); if (D(...q) < 0) { b = t; a = Math.max(0, t - 1.5); break; } } for (let i = 0; i < 12; i++) { const m = (a + b) / 2; D(...mad(p, d, m)) < 0 ? b = m : a = m; } return mad(p, d, b); };
  /* a net of rows. f(i, j) gives [place, kind, s]; its normals come from its neighbours */
  const sheet = (n, m, f, wrap, flip, weigh) => {
    const g = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) g.push(f(i / n, j / m)); const w = m + 1, b = P.length / 3;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const q = (a, c) => g[cl(a, 0, n) * w + (wrap ? (c + m) % m : cl(c, 0, m))][0], u = sub(q(i + 1, j), q(i - 1, j)), v = sub(q(i, j + 1), q(i, j - 1)), k = g[i * w + j], nn = nor(crs(u, v)); put(k[0], flip ? nn.map(x => -x) : nn, k[1], k[2], weigh && weigh(k[0])); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = b + i * w + j, c = a + w; flip ? I.push(a, a + 1, c, a + 1, c + 1, c) : I.push(a, c, a + 1, a + 1, c, c + 1); }
  };
  /* the three points on the back of the hand: raised seams that run from between the knuckles toward the wrist */
  for (const L of [[[-15.5, 88], [-13, 66], [-9.5, 46]], [[6, 90], [4, 66], [2, 44]], [[25.5, 82], [19, 62], [13, 45]]]) {
    const n = 18, c = []; for (let i = 0; i <= n; i++) { const t = i / n, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), e = t * t, x = L[0][0] * a + L[1][0] * b + L[2][0] * e, y = L[0][1] * a + L[1][1] * b + L[2][1] * e, q = meet([x, y, 34], [0, 0, -1]); c.push([q, grad(...q)]); }
    sheet(n, 6, (i, j) => { const k = Math.round(i * n), [q, g] = c[k], d = nor(sub(c[Math.min(n, k + 1)][0], c[Math.max(0, k - 1)][0])), l = crs(d, g), a = (j - .5) * Math.PI * 1.12, r = 1.05 * Math.min(1, .25 + 5 * Math.min(i, 1 - i)); return [mad(mad(q, l, Math.sin(a) * r * 1.25), g, Math.cos(a) * r - .25), 5, [i * 46, Math.sin(a), 0]]; }, false, true);
  }
  /* the strap over the back of the wrist, and its button. a goes round the wrist, 0 on top */
  const round = (a, y) => meet([Math.sin(a) * 62, y, Math.cos(a) * 62 - 1], [-Math.sin(a), 0, -Math.cos(a)]), yS = -7;
  sheet(38, 8, (i, j) => { const e = .5 - Math.abs(j - .5), t = i, tip = Math.sqrt(Math.max(0, 1 - Math.pow(cl((t - .918) / .082), 2))), wd = 5.4 * (t > .918 ? Math.max(.04, tip) : 1), a = -2.30 + 2.64 * t, y = yS + (j - .5) * 2 * wd, q = round(a, y), g = grad(...q), up = e < .01 || i > .999 ? -.6 : e < .13 ? .95 : 1.35; return [mad(q, g, up), 6, [t * 82, (j - .5) * 2 * wd, wd]]; }, false, false);
  { const a = -2.30 + 2.64 * .928, q = round(a, yS), g = grad(...q), u = nor(crs(g, [0, 1, 0])), v = crs(g, u), c = mad(q, g, 1.1), R = [[4.5, -.3], [4.75, .5], [4.6, 1.25], [4.1, 1.7], [3.55, 1.75], [3.2, 1.45], [2.2, 1.75], [1.1, 1.95], [.02, 2.0]]; sheet(R.length - 1, 18, (i, j) => { const k = R[Math.round(i * (R.length - 1))], t = j * Math.PI * 2; return [mad(mad(mad(c, u, Math.cos(t) * k[0]), v, Math.sin(t) * k[0]), g, k[1]), 4, [k[0], Math.cos(t), Math.sin(t)]]; }, true, true); }

  /* ---------- cuff and sleeve: rings round the arm, which goes on along -y ---------- */
  const arm = { a: 0, b: 0, k: 0, w0: 1, w: [0, 0, 0], x: [0, 0, 0], s: [0, 0, 0] }, ring = (rows, m, f, kind) => sheet(rows.length - 1, m, (i, j) => { const k = rows[Math.round(i * (rows.length - 1))], t = j * Math.PI * 2, q = f(k, t); return [q, kind, [k[1], t, k[2] || 0]]; }, true, false, () => arm);
  const oval = (t, a, b) => [Math.sin(t) * a, Math.cos(t) * b - 1.5], sn = Math.sin;
  /* the cuff: linen, folded over at its edge. Its ends lie over each other on the little finger's side */
  ring([[-2.6, -34], [-2.4, -23.5], [-1.9, -21.4], [-.9, -20.3], [.2, -20.2], [1.0, -21.2], [1.25, -23], [1.3, -27], [1.5, -33], [1.7, -40], [1.6, -52]], 44, (k, t) => { const o = oval(t, 33.4 + k[0], 23.6 + k[0]), w = 1 + .010 * sn(t * 3 + 1) + .006 * sn(t * 7 + k[1] * .1); return [o[0] * w, k[1] + .8 * sn(t * 2 + .6), o[1] * w]; }, 1);
  /* the sleeve: heavy wool, wider toward the elbow, with folds that run round it */
  const wool = (k, t) => { const y = k[1], b = -y - 30, a = 38.6 + k[0] + b * .100, c = 29.4 + k[0] + b * .125, f = st(8, 45, b), w = 1 + f * (.030 * sn(y * .16 + 2.2 * sn(t + .7) + .4) + .020 * sn(y * .27 - 1.6 * sn(t * 2 + 2)) + .014 * sn(t * 5 + y * .05)), o = oval(t, a, c); return [o[0] * w, y + .7 * sn(t + 2) , o[1] * w - b * .02]; };
  const first = I.length; { const R = [[-3.6, -48], [-3.4, -34.5], [-2.8, -32.0], [-1.6, -30.6], [-.2, -30.4], [.9, -31.2], [1.3, -33]]; for (let y = -37; y > -190; y -= y > -60 ? 5 : 9) R.push([1.4, y]); ring(R, 42, wool, 2); }
  /* the sleeve is painted first: where it has faded nothing inside it shows. Who looks in at its end sees the dark */
  I.unshift(...I.splice(first)); sheet(3, 24, (i, j) => { const t = j * Math.PI * 2, r = (1 - i) * 1.02, q = wool([-1.5, -66], t); return [[q[0] * r, -66 + 4 * i, q[2] * r], 7, [0, 0, 0]]; }, true, false, () => arm);
  /* the braid: a flat woven band and a thin cord behind it */
  ring([[1.1, -36.0], [2.3, -36.3], [2.6, -37.4], [2.65, -39.2], [2.6, -41.0], [2.3, -42.1], [1.1, -42.4]], 48, wool, 3); ring([[1.0, -45.1], [2.1, -45.4], [2.35, -46.2], [2.1, -47.0], [1.0, -47.3]], 48, wool, 3);
  return { F, P, N, AF, AW, AX, AS, I, own, D, palm: pd };
};

/* ---------- The showman's hands: how they hold, move and see their light ----------
   Two gloves (16_gloves.js, painted by 16_gloves_paint.js) at the places of the player's own hands, in god mode, at the chest and in the
   parlour. In first person the heroes have hands of their own: these come only with the pointer, while a menu is open. Tier high only; two draws.
   A hand sits on the headset's grip pose: the palm round the handle, the thumb along it. The stick and the pointer lie on the pointing ray,
   which leaves the fist at about 45 degrees on a Quest controller, just where a forefinger points. The poses below were worked out for that:
   fingertips on the wood, the lantern's ring over the forefinger. Nothing here changes how lantern, stick or pointer move. */
{
  const T = THREE, rad = Math.PI / 180, TILT = .42, CT = Math.cos(TILT), SF = Math.sin(TILT);
  /* 24 numbers: the thumb's turn (a vector, degrees), its two joints; for each finger three bends and a spread; where in the hand the grip pose lies (mm).
     at: the hold itself. Added to it: trig and grip as far as they are pressed, idle while the forefinger is off the trigger, loose while the thumb is off everything */
  const HOLD = {
    stick: { at: [4.4, -21.3, -13.2, 4, 3, 18.5, 11, 6, 8.1, 51, 69, 49, -14, 80, 64, 29, -14, 88, 79, 52, -14, 12, 72, -33], trig: [0, 2, 0, 0, 6, .8, 39.6, 25.4, 7.8, 1, 1, 2, 0, 1, 1, 2], grip: [0, 1, -1, 1, 5, 0, 1, 2, 0, 3, 5, 6, 0, 4, 5, 8, 0, 4, 6, 9], idle: [0, 0, 0, 0, 0, -9, -5, -3, 0], loose: [-3, -7, 7, -3, -4] },
    lamp: { at: [-5.2, 1.1, -7.1, 17.8, 27.2, 76, 66, 36, 5, 56, 74, 40, -1, 52, 72, 40, -3, 47, 66, 36, -4, -11.3, 92.6, -28], trig: [0, 0, 0, 2, 5, 0, 8, 12, 0, 1, 2, 2], grip: [0, 0, 0, 0, 3, 0, 2, 2, 0, 5, 9, 8, 0, 8, 12, 10, 0, 10, 14, 12], idle: [0], loose: [-2, -5, 5, -3, -5] },
    rod: { at: [-4.2, -11, -15.7, 3, 5, 5, 34.8, 21.7, 0, 18, 88, 52, 8, 22, 88, 36, -3, 20, 84, 33, -5, 6, 72, -29], trig: [0, 1, 0, 2, 10, 1, 9, 9, 0, 2, 2, 2], grip: [0, 0, 0, 0, 2, 0, 2, 2, 0, 4, 2, 4, 0, 16, 4, 8, 0, 20, 4, 10], idle: [0, 0, 0, 0, 0, -5, -4, -2, 0], loose: [-2, -4, 4, -2, -3] },
    free: { at: [6, 12, -4, 12, 16, 20, 26, 12, 1, 27, 32, 16, 0, 32, 36, 18, -1, 35, 36, 18, -2, 6, 72, -29], trig: [0, 0, 0, 0, 0, 22, 40, 24, 0], grip: [4, 8, -4, 10, 18, 0, 0, 0, 0, 40, 50, 26, 0, 40, 50, 26, 0, 40, 48, 26], idle: [0], loose: [0] } };
  const N = 24, GL = VR.gloves = { h: null, HOLD, show: [0, 0] };

  /* a hand's own space (metres) to a right hand's grip pose; the left one is seen in a mirror */
  const gripOf = (m, gx, gy, gz) => { const x = gx * .001, y = gy * .001, z = gz * .001, e = m.elements; e[0] = 0; e[1] = -SF; e[2] = CT; e[4] = 0; e[5] = -CT; e[6] = -SF; e[8] = 1; e[9] = e[10] = 0; e[12] = -z; e[13] = SF * x + CT * y; e[14] = -CT * x + SF * y; e[3] = e[7] = e[11] = 0; e[15] = 1; return m; };
  /* On a Touch Plus controller the ray leaves the grip here and goes this way. Another controller may point a little differently: then the
     hand turns and moves a little (28 degrees and 3 centimetres at most), so that stick and pointer still lie in it */
  const RAY = { o: new V3(-.0100, -.0232, -.0457), d: new V3(-.1219, -.7018, -.7018).normalize() }, REST = RAY.o.clone().addScaledVector(RAY.d, -.055), _f = new M4(), _fq = new Q4(), _fp = new V3(), _fa = new V3(), NOQ = new Q4();
  const fit = (H, h, q, on, dt) => {
    if (on) { _fq.copy(q.rq).invert(); _fa.set(0, 0, -1).transformDirection(h.g.matrix).applyQuaternion(_fq); _fa.x *= H.side; _fp.setFromMatrixPosition(h.g.matrix).sub(q.rp).applyQuaternion(_fq); _fp.x *= H.side; _fp.addScaledVector(_fa, -.055); _fq.setFromUnitVectors(RAY.d, _fa); const a = 2 * Math.acos(Math.min(1, Math.abs(_fq.w))); if (a > .49) _fq.slerp(NOQ, 1 - .49 / a); _fa.copy(REST).applyQuaternion(_fq); _fp.sub(_fa).clampLength(0, .03); } else { _fq.identity(); _fp.set(0, 0, 0); }
    const k = H.fresh ? 1 : 1 - Math.exp(-dt * 9); H.fq.slerp(_fq, k); H.fp.lerp(_fp, k); return _f.compose(H.fp, H.fq, ONE);
  };

  GL.make = () => {
    const S = VR.gloveShape(), paint = VR.glovePaint(S.F), geo = new T.BufferGeometry(), F32 = (a, n) => new T.Float32BufferAttribute(a, n);
    geo.setAttribute('position', F32(S.P, 3)); geo.setAttribute('normal', F32(S.N, 3)); geo.setAttribute('aF', F32(S.AF, 4)); geo.setAttribute('aW', F32(S.AW, 3)); geo.setAttribute('aX', F32(S.AX, 3)); geo.setAttribute('aS', F32(S.AS, 4)); geo.setIndex(S.I); geo.boundingSphere = new T.Sphere(new V3(0, .02, -.02), .23);
    GL.J = S.F.map(f => f.p.map(p => new V3(...p).multiplyScalar(.001))); GL.A = S.F.map(f => f.ax.map(a => new V3(...a))); GL.R = S.F.map(f => [f.r[0], f.r[2], f.r[4], f.r[5]].map(r => r * .001)); S.P = S.N = S.AF = S.AW = S.AX = S.AS = S.I = null;
    /* of stick and pointer only the brass shines, not the wood */
    for (const m of [wandMat, stickMat]) m.fragmentShader = m.fragmentShader.replace('step(.5, vC.r)', 'step(.4, vC.r - vC.b)');
    for (const h of hands) { if (h.stick) knob(h.stick); if (h.wand) birch(h.wand); } GL.h = [0, 1].map(i => { const m = new T.Mesh(geo, paint()); m.name = 'glove'; m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = 64.2; m.userData.vkR = -1; rigS.add(m); return { i, side: i ? 1 : -1, m, u: m.material.uniforms, cur: new Float32Array(N), want: new Float32Array(N), fresh: true, inv: new M4(), wr: new V3(), fq: new Q4(), fp: new V3(), shut: 0, pull: 0, idle: 0, loose: 0 }; });
    GL.h.forEach((H, i) => { shaded(hands[i].stick, H, 'stick', 0); shaded(hands[i].wand, H, 'rod', -.0815); });
  };

  /* Hands hold stick and pointer now, and their ends look him in the face. Turned parts are added to a mesh: rings along z (radius, z), a
     colour or a function that gives one */
  const turned = (m, g, parts) => {
    const A = ['position', 'normal', 'color'].map(k => g ? [...g.attributes[k].array] : []), I = g ? [...g.index.array] : [], c = new T.Color();
    for (const [pts, col, z, x = 0, y = 0, seg = 26] of parts) { const k = new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg).rotateX(Math.PI / 2), b = A[0].length / 3, p = k.attributes.position, n = k.attributes.normal, w = pts.length; for (let i = 0; i < p.count; i++) { A[0].push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); A[1].push(n.getX(i), n.getY(i), n.getZ(i)); c.set(typeof col === 'function' ? col(i % w, Math.floor(i / w) % seg) : col).convertLinearToSRGB(); A[2].push(c.r, c.g, c.b); } for (const i of k.index.array) I.push(b + i); }
    const o = new T.BufferGeometry(); ['position', 'normal', 'color'].forEach((k, i) => o.setAttribute(k, new T.Float32BufferAttribute(A[i], 3))); o.setIndex(I); m.geometry = o;
  };
  const BRASS = 0xd2a04a, DARK = 0x8a6426, RING = [[.0106, -.0042], [.0124, -.0036], [.0128, -.0012], [.0119, 0], [.0128, .0012], [.0124, .0036], [.0106, .0042]], h01 = (a, b) => { const s = Math.sin(a * 91.3 + b * 47.7) * 43758.5; return s - Math.floor(s); };
  /* the hazel stick once more, on the same curve and to the same tip, but fine enough for eyes a forearm away: bark with pale dots and two knots,
     and a grip of dark cord wound round it */
  const hazel = m => {
    const zs = [], S = 14, P = [], C = [], I = [], c = new T.Color(), c2 = new T.Color(), L = STICK.long; for (let z = .124; z > -L; z -= z > -.002 ? .00125 : .005) zs.push(z); zs.push(-L);
    zs.forEach((z, i) => { const t = (.125 - z) / .765, cord = z > .016 && z < .116, w = 6.2832 * z / .0050; for (let j = 0; j < S; j++) { const a = j / S * 6.2832, k1 = STICK.knot[0](z), k2 = STICK.knot[1](z), wind = cord ? .5 + .5 * Math.cos(w + a) : 0, r = cord ? .0099 + .0009 * Math.sqrt(wind) : STICK.r(z) * (1 + .05 * Math.sin(a * 3 + z * 41) + .03 * Math.sin(a * 5 - z * 90)) + k1 * (.0021 + .0014 * Math.cos(a - 1)) + k2 * (.0015 + .0012 * Math.cos(a + 2));
      P.push(STICK.x(z) - STICK.x(0) + Math.cos(a) * r, STICK.y(z) - STICK.y(0) + Math.sin(a) * r, z); if (cord) c.set(0x5c3018).lerp(c2.set(0x1c0d06), 1 - wind); else { c.set(0x6a4c33).lerp(c2.set(0x94734e), .5 + .5 * Math.sin(a * 2 + z * 60 + Math.sin(z * 23) * 2)); if (h01(i, j) > .92) c.lerp(c2.set(0xc2a77e), .75); c.multiplyScalar(1 - .5 * Math.max(k1, k2) * (.5 + .5 * Math.cos(t * 900))); } c.convertLinearToSRGB(); C.push(c.r, c.g, c.b); } });
    for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S; I.push(a, a + S, b, b, a + S, b + S); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  };
  const knob = m => { const at = z => [z, STICK.x(z) - STICK.x(0), STICK.y(z) - STICK.y(0)], old = m.geometry, z1 = -STICK.long; turned(m, hazel(m), [[[[.0001, -.0104], [.0034, -.0096], [.0056, -.0072], [.0062, -.0040], [.0056, -.0008], [.0047, .0008], [.0060, .0020], [.0061, .0036], [.0050, .0046], [.0052, .0180], [.0046, .0186]], i => i === 5 || i === 8 ? DARK : BRASS, ...at(z1)], [[[.0108, -.0065], [.0128, -.0060], [.0131, -.0035], [.0120, -.0014], [.0126, .0006], [.0119, .0040], [.0098, .0072], [.0064, .0094], [.0030, .0103], [.0001, .0105]], i => i === 3 ? DARK : BRASS, ...at(.121)], [RING, i => i === 3 ? DARK : BRASS, ...at(.012)]]); old.dispose(); };
  /* the pointer: a birch twig with its bark on, a turned handle of dark wood, brass at both ends of it and a small brass tip */
  const birch = m => {
    const n = 64, bark = [], S = 16; for (let i = 0; i <= n; i++) { const t = i / n; bark.push([.0041 + .0026 * t + .00035 * Math.sin(t * 23) + .0009 * Math.exp(-Math.pow((t - .37) * 34, 2)) + .0008 * Math.exp(-Math.pow((t - .71) * 40, 2)), -.130 + .200 * t]); }
    const mark = (i, j) => { const r = Math.floor(i / 2), s = Math.floor(h01(r, 1) * S), l = h01(r, 2) > .52 ? 1 + Math.floor(h01(r, 3) * 5) : 0, q = Math.abs(i / n - .37) < .009 || Math.abs(i / n - .71) < .009; return q ? 0x86705a : i % 2 === 0 && ((j - s + S) % S) < l ? 0x4c3a2c : h01(i, j * 3) > .84 ? 0xc6a878 : h01(i, j) > .5 ? 0xe6d8bd : 0xdccbac; };
    turned(m, null, [[bark, mark, 0, 0, 0, S], [[[.0072, .068], [.0092, .074], [.0099, .084], [.0096, .096], [.0084, .106], [.0089, .114], [.0098, .121], [.0090, .127]], i => i === 4 ? 0x3a1c0c : 0x62331a, 0], [[[.0062, .062], [.0084, .0630], [.0088, .0655], [.0080, .0670], [.0090, .0688], [.0088, .0710], [.0070, .0722]], i => i === 3 ? DARK : BRASS, 0], [[[.0084, .1235], [.0106, .1245], [.0109, .1265], [.0100, .1282], [.0104, .1300], [.0088, .1330], [.0055, .1352], [.0001, .1362]], i => i === 3 ? DARK : BRASS, 0], [[[.0001, -.1405], [.0030, -.1396], [.0052, -.1372], [.0060, -.1340], [.0054, -.1306], [.0044, -.1288], [.0056, -.1276], [.0055, -.1262], [.0040, -.1255]], i => i === 5 ? DARK : BRASS, 0]]);
  };

  const _g = new M4(), _p = [0, 1, 2, 3].map(() => new V3()), _q1 = new Q4(), _q2 = new Q4(), _q3 = new Q4(), _qs = new Q4(), _w = new V3(), _w2 = new V3(), _w3 = new V3(), _ax = new V3(), ZED = new V3(0, 0, 1), body = { yaw: 0, set: false };
  /* the bones in this pose, as capsules for the shades */
  const PALM = [[-13, 17, 1, 11.6, -25.5, 90, 2.5, 10.4], [11, 17, 1, 12, 27, 84, 1, 10]];
  const bones = H => {
    const a = H.cur, C = H.u.uC.value, A = H.u.uA.value; let o = 0;
    { const x = a[0], y = a[1], z = a[2], l = Math.hypot(x, y, z); H.u.uT.value.set(l > 1e-3 ? x / l : 1, l > 1e-3 ? y / l : 0, l > 1e-3 ? z / l : 0, l * rad); } A[1] = a[3] * rad; A[2] = a[4] * rad; for (let k = 0; k < 16; k++) A[4 + k] = a[5 + k] * rad;
    for (let f = 0; f < 5; f++) {
      const J = GL.J[f], X = GL.A[f], R = GL.R[f], k = f * 4; if (f) { _q1.setFromAxisAngle(ZED, A[k + 3]); _q1.multiply(_qs.setFromAxisAngle(X[0], A[k])); } else { const t = H.u.uT.value; _ax.set(t.x, t.y, t.z); _q1.setFromAxisAngle(_ax, t.w); }
      _q2.setFromAxisAngle(X[1], A[k + 1]).premultiply(_q1); _q3.setFromAxisAngle(X[2], A[k + 2]).premultiply(_q2); _p[0].copy(J[0]); _p[1].copy(J[1]).sub(J[0]).applyQuaternion(_q1).add(_p[0]); _p[2].copy(J[2]).sub(J[1]).applyQuaternion(_q2).add(_p[1]); _p[3].copy(J[3]).sub(J[2]).applyQuaternion(_q3).add(_p[2]);
      for (let s = 0; s < 3; s++) { const p = _p[s], q = _p[s + 1]; C[o++] = p.x; C[o++] = p.y; C[o++] = p.z; C[o++] = R[s]; C[o++] = q.x; C[o++] = q.y; C[o++] = q.z; C[o++] = R[s + 1]; }
    }
    for (const p of PALM) for (let k = 0; k < 8; k++) C[o++] = p[k] * .001;
    return o;
  };
  const rodIn = (H, o, m, z0, z1, r) => { const C = H.u.uC.value; if (!r) { C[o + 3] = 0; return; } _w.set(0, 0, z0).applyMatrix4(m).applyMatrix4(H.inv); C[o] = _w.x; C[o + 1] = _w.y; C[o + 2] = _w.z; C[o + 3] = r; _w.set(0, 0, z1).applyMatrix4(m).applyMatrix4(H.inv); C[o + 4] = _w.x; C[o + 5] = _w.y; C[o + 6] = _w.z; C[o + 7] = r; };
  /* where the arm would come from: shoulder and elbow, guessed from the head. The sleeve goes that way, the glove bends at the wrist */
  const wrist = (H, dt) => {
    const c = Math.cos(body.yaw), s = Math.sin(body.yaw), x = H.side * .19; _w.set(headR.p.x + x * c + .03 * s, headR.p.y - .27, headR.p.z - x * s + .03 * c); _w2.setFromMatrixPosition(H.m.matrix); _w3.copy(_w2).sub(_w); const l = Math.max(.02, _w3.length()), h = Math.sqrt(Math.max(.0004, .29 * .29 - l * l * .25)); _w3.divideScalar(l);
    _ax.set(H.side * .42 * c + .30 * s, -1, -H.side * .42 * s + .30 * c); _ax.addScaledVector(_w3, -_ax.dot(_w3)).normalize(); _w.addScaledVector(_w3, l * .5).addScaledVector(_ax, h); _w.applyMatrix4(H.inv).normalize();   /* the elbow, from the wrist, in the hand's space */
    let a = Math.acos(vrClamp(-_w.y, -1, 1)); _ax.set(-_w.z, 0, _w.x); const n = _ax.length() || 1; a = .92 * Math.tanh(a / .92); _ax.multiplyScalar(a / n); if (H.fresh) H.wr.copy(_ax); else H.wr.lerp(_ax, 1 - Math.exp(-dt * 13)); a = H.wr.length(); const u = H.u.uW.value; if (a > 1e-4) u.set(H.wr.x / a, H.wr.y / a, H.wr.z / a, a); else u.set(1, 0, 0, 0);
  };

  /* the light where he stands */
  const light = { sky: new T.Color(), low: new T.Color(), amb: new T.Color(), warm: new T.Color(), moon: 0, rim: 1 }, mixC = (c, r, g, b, r2, g2, b2, k) => c.setRGB(r + (r2 - r) * k, g + (g2 - g) * k, b + (b2 - b) * k), flame = new V3(), sun = new V3(.40, .80, .50).normalize();
  const lights = god => {
    const L = light, g = VR.cur; if (god) { /* night, from 0 to 1. In the forest and in the flight the winter is the night */ const n = g && g.id === 'fp' && g.G ? vrClamp(((g.G.winter || 0) - .3) * 1.6) : g && g.first && g.first.lamp ? vrClamp(g.first.lamp() * 1.1) : 1; if (g && g.id === 'fp') { /* the forest's golden autumn */ mixC(L.sky, .92, .66, .36, .145, .195, .305, n); mixC(L.low, .42, .20, .06, .042, .050, .072, n); } else { mixC(L.sky, .58, .62, .74, .145, .195, .305, n); mixC(L.low, .20, .17, .15, .042, .050, .072, n); } mixC(L.amb, .05, .04, .03, .012, .012, .016, n); L.warm.setRGB(1, .56, .24); L.moon = 1 - .25 * n; L.rim = .35 + .75 * n; }
    else { const U = Rm && Rm.uniforms, i = U && U.cIn ? U.cIn.value : null; L.sky.setRGB(.050, .046, .052); L.low.setRGB(.030, .020, .014); if (i) { L.low.r += i.x * .022; L.low.g += i.y * .022; L.low.b += i.z * .022; } L.amb.setRGB(.030, .020, .013); L.warm.setRGB(1, .58, .27); L.moon = 0; L.rim = 1.3; }
  };
  const lit = (H, god) => {
    const u = H.u, L = light, inv = H.inv, Q = u.uQ.value; u.uSky.value.copy(L.sky); u.uLow.value.copy(L.low); u.uAmb.value.copy(L.amb); u.uWarm.value.copy(L.warm); u.uMoonK.value = L.moon; u.uRim.value = L.rim; u.uE.value.copy(headR.p).applyMatrix4(inv); u.uUp.value.set(0, 1, 0).transformDirection(inv);
    /* the moon stands still in the world while he turns */
    { const c = Math.cos(-seen.yaw), s = Math.sin(-seen.yaw); u.uMoon.value.set(sun.x * c + sun.z * s, sun.y, -sun.x * s + sun.z * c).transformDirection(inv); }
    Q[3] = Q[7] = u.uL.value.w = 0;
    if (god && lamp.g.visible) { flame.set(0, LAMP_FLAME - .017, 0).applyMatrix4(lamp.g.matrix); flame.applyMatrix4(inv); u.uL.value.set(flame.x, flame.y, flame.z, lamp.u.uK.value * 2.9); }
    if (!god) { const U = Rm && Rm.uniforms, cand = U && U.cCand ? U.cCand.value.x / 3.3 : 1, up = U && U.cLamp ? U.cLamp.value.x / 6 : .7; _w.set(H.side * .72, .47, .34).applyMatrix4(inv); Q[0] = _w.x; Q[1] = _w.y; Q[2] = _w.z; Q[3] = 1.15 * cand; _w.set(0, 1.50, .92).applyMatrix4(inv); Q[4] = _w.x; Q[5] = _w.y; Q[6] = _w.z; Q[7] = 2.3 * up; }
  };

  /* where a hand holds them, stick and pointer lie in its shade. Worked out once, for the hold they were made for */
  const shaded = (mesh, H, pose, z) => {
    if (!mesh) return; const g = mesh.geometry, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, U = H.u.uC.value, m = new M4(), r = new Q4().setFromUnitVectors(new V3(0, 0, -1), RAY.d), v = new V3(), w = new V3(), a = new V3(), b = new V3(), d = new V3(); H.cur.set(HOLD[pose].at); bones(H); gripOf(m, H.cur[21], H.cur[22], H.cur[23]).invert();
    for (let i = 0; i < p.count; i++) { v.set(p.getX(i) * H.side, p.getY(i), p.getZ(i) + z); if (v.z < -.16) continue; v.applyQuaternion(r).add(RAY.o).applyMatrix4(m); w.set(n.getX(i) * H.side, n.getY(i), n.getZ(i)).applyQuaternion(r).transformDirection(m); let ao = 1;
      for (let k = 0; k < (VR.gloveCaps - 1) * 8; k += 8) { a.set(U[k], U[k + 1], U[k + 2]); b.set(U[k + 4], U[k + 5], U[k + 6]).sub(a); d.copy(v).sub(a); const t = vrClamp(d.dot(b) / b.lengthSq()), q = U[k + 3] + (U[k + 7] - U[k + 3]) * t; d.negate().addScaledVector(b, t); const l = d.length() || 1; ao *= 1 - vrClamp(w.dot(d) / l * .8 + .2) * Math.min(1, q * q / (l * l)) * .85; }
      const k = .22 + .78 * Math.pow(ao, .8); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); }
    H.fresh = true;
  };

  const NOISE = Float32Array.from({ length: N }, (_, i) => .55 + (i * .377) % 1 * .8);
  VR.gloveStep = dt => {
    if (!GL.h) return; const god = !!(VR.im && VR.stage); let any = false;   /* out in the world: sky and lantern. Else the parlour's candles */
    for (let i = 0; i < 2; i++) { const h = hands[i], L = lamp.g.visible && lamp.hand === i; GL.show[i] = L || h.g.visible ? L ? 'lamp' : h.stick && h.stick.visible ? 'stick' : h.wand && h.wand.visible ? 'rod' : 'free' : 0; if (GL.show[i]) any = true; if (h.wand) h.wand.position.z = GL.show[i] === 'rod' ? -.0815 : .03; }
    if (any) { lights(god); const y = yawOf(headR.q); let d = y - body.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (!body.set) { body.yaw = y; body.set = true; } else if (Math.abs(d) > .5) body.yaw += (d - Math.sign(d) * .5) * (1 - Math.exp(-dt * 5)); }
    for (const H of GL.h) {
      const k = GL.show[H.i]; H.m.visible = !!k; if (!k) { H.fresh = true; continue; }
      const h = hands[H.i], q = hand3[H.i], P = HOLD[k], gp = VR.xr && h.src && h.src.gamepad, b = gp && !h.src.hand ? gp.buttons : null, e = 1 - Math.exp(-dt * 24), E = H.fresh ? 1 : e, W = H.want, C = H.cur;
      /* trigger and grip as far as they are pressed; and what his fingers only rest on, for the controllers that know */
      const on = (n, d) => b && b[n] ? b[n].value : d, felt = n => !!(b && b[n] && (b[n].touched || b[n].pressed)); H.pull += (on(0, q.trigNow) - H.pull) * E; H.shut += (on(1, q.gripNow) - H.shut) * E; H.idle += ((b && !felt(0) ? 1 : 0) - H.idle) * E * .7; H.loose += ((b && !(felt(3) || felt(4) || felt(5) || felt(2) || felt(6)) ? 1 : 0) - H.loose) * E * .7;
      const t = VR.now, br = Math.sin(t * 1.55 + H.i * .8);
      for (let n = 0; n < N; n++) { let v = P.at[n] + (P.trig[n] || 0) * H.pull + (P.grip[n] || 0) * H.shut + (P.idle[n] || 0) * H.idle * (1 - H.pull) + (P.loose[n] || 0) * H.loose; if (n < 21) v += (Math.sin(t * NOISE[n] + n * 2.1 + H.i * 1.3) * .55 + Math.sin(t * NOISE[n] * 2.3 + n) * .25 + br * .30) * (k === 'free' ? 1.5 : 1); W[n] = v; C[n] += (v - C[n]) * E; }
      gripOf(_g, C[21], C[22], C[23]).premultiply(fit(H, h, q, k === 'stick' || k === 'rod', dt)); { const e = _g.elements; if (H.side < 0) for (let n = 0; n < 16; n += 4) e[n] = -e[n]; } H.m.matrix.compose(q.rp, q.rq, ONE).multiply(_g); H.m.matrixWorldNeedsUpdate = true; H.inv.copy(H.m.matrix).invert();
      const o = bones(H); if (k === 'stick') rodIn(H, o, h.g.matrix, .125, -STICK.long, .0098); else if (k === 'rod') rodIn(H, o, h.g.matrix, .046, -.20, .0078); else rodIn(H, o, null, 0, 0, 0);
      wrist(H, dt); lit(H, god); H.fresh = false;
    }
  };
  { const init0 = VR.init; VR.init = c => { init0(c); if (VR.tier.id === 'high' && VR.q.get('gloves') !== '0') try { GL.make(); } catch (e) { GL.h = null; VR.fault('gloves', e); } }; }
  { const step0 = VR.viewStep; VR.viewStep = dt => { step0(dt); VR.gloveStep(dt); }; }
}

/* ---------- The showman's hands: leather, linen, wool and brass, and the light on them ----------
   There are no lights for the things a player holds, so these gloves carry their own: the flame of his lantern where it hangs, or the candles
   on the chest, the cold of the sky from above, a thin edge of it round the outline. The fingers throw soft shadows on each other and on the
   palm; for that every point asks the bones (as capsules) how much of the sky and of the flame they take away.
   All of it is worked out in the hand's own space, in metres, so it does not matter how large the player is in this world. */
VR.gloveCaps = 18;
VR.glovePaint = F => {
  const v3 = a => `vec3(${a.map(x => x.toFixed(4)).join(', ')})`, all = k => F.flatMap(f => f[k].slice(0, 3)).map(v3).join(', '), NC = VR.gloveCaps;
  /* the grain: small pebbles with pores between them, as slopes (red, green) and height (blue); alpha: large soft blotches of wear */
  const n = 256, H = new Float32Array(n * n), B = new Float32Array(n * n), C = 24, rnd = (i, j, k) => { const s = Math.sin(((i + C) % C) * 127.1 + ((j + C) % C) * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y, m, k) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), r = (p, q) => { const s = Math.sin(((p % m + m) % m) * 91.7 + ((q % m + m) % m) * 47.3 + k * 13.1) * 24634.6345; return s - Math.floor(s); }; return (r(i, j) * (1 - u) + r(i + 1, j) * u) * (1 - v) + (r(i, j + 1) * (1 - u) + r(i + 1, j + 1) * u) * v; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x / n * C, Y = y / n * C, i = Math.floor(X), j = Math.floor(Y); let a = 9, b = 9; for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const u = i + p + rnd(i + p, j + q, 1) - X, v = j + q + rnd(i + p, j + q, 2) - Y, d = Math.sqrt(u * u + v * v); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    const e = Math.min(1, (b - a) * 2.6), k = y * n + x; H[k] = e * (2 - e) * (.72 + .28 * noise(X, Y, C, 5)) + .12 * noise(X * 4, Y * 4, C * 4, 6); B[k] = .52 * noise(x / n * 3, y / n * 3, 3, 1) + .30 * noise(x / n * 7, y / n * 7, 7, 2) + .18 * noise(x / n * 17, y / n * 17, 17, 3);
  }
  const px = new Uint8Array(n * n * 4), at = (x, y) => H[((y + n) % n) * n + (x + n) % n]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y * n + x) * 4; px[k] = 127.5 + (at(x + 1, y) - at(x - 1, y)) * 150; px[k + 1] = 127.5 + (at(x, y + 1) - at(x, y - 1)) * 150; px[k + 2] = Math.min(255, at(x, y) * 235); px[k + 3] = B[y * n + x] * 255; }
  const grain = new THREE.DataTexture(px, n, n, THREE.RGBAFormat); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.minFilter = THREE.LinearMipmapLinearFilter; grain.magFilter = THREE.LinearFilter; grain.generateMipmaps = true; grain.anisotropy = 8; grain.needsUpdate = true;

  const HAND = `const vec3 J[15] = vec3[15](${all('p')}); const vec3 AX[15] = vec3[15](${all('ax')}); const vec3 EE[15] = vec3[15](${all('e')}); const vec3 LT[5] = vec3[5](${F.map(f => v3([f.at[1], f.at[2], f.at[3] + f.r[5]])).join(', ')});`;
  const vertexShader = `
    attribute vec4 aF, aS; attribute vec3 aW, aX; uniform vec4 uA[5], uT, uW, uC[${NC * 2}], uL, uQ[2]; uniform vec3 uE, uUp;
    varying vec3 vP, vN, vX, vY, vR, vM; varying vec4 vO, vS; varying vec2 vH; flat varying ivec2 vK; ${HAND}
    vec4 qa(vec3 a, float t){ return vec4(a * sin(t * .5), cos(t * .5)); }
    vec4 qm(vec4 a, vec4 b){ return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
    vec3 qr(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
    /* a finger bends like a hose, not like a hinge: each point turns by its own share of the angle, so nothing collapses at the knuckles */
    vec4 bend(int f, vec3 w, inout vec3 p){ int k = f * 3; vec4 a = uA[f], q, r;
      q = qa(AX[k + 2], a.z * w.z); p = J[k + 2] + qr(q, p - J[k + 2]);
      r = qa(AX[k + 1], a.y * w.y); p = J[k + 1] + qr(r, p - J[k + 1]); q = qm(r, q);
      r = f == 0 ? qa(uT.xyz, uT.w * w.x) : qm(qa(vec3(0., 0., 1.), a.w * w.x), qa(AX[k], a.x * w.x)); p = J[k] + qr(r, p - J[k]); return qm(r, q); }
    float shade(vec3 o, vec3 l, float L, float k){ float s = 1.; for (int i = 0; i < ${NC}; i++) { vec4 a = uC[i * 2], b = uC[i * 2 + 1]; if (a.w <= 0.) continue; vec3 ba = b.xyz - a.xyz, oa = o - a.xyz; float od = dot(oa, l), db = dot(l, ba), bb = dot(ba, ba), ob = dot(oa, ba), t = (db * ob - od * bb) / max(bb - db * db, 1e-9), h = clamp((ob + db * max(t, 0.)) / bb, 0., 1.); t = clamp(dot(a.xyz + ba * h - o, l), 1e-4, L); float d = length(a.xyz + ba * h - o - l * t) - mix(a.w, b.w, h), c = clamp(k * d / t + .5, 0., 1.); s = min(s, c * c * (3. - 2. * c)); } return s; }
    void main(){
      vec3 p = position, p1 = position, p2 = position; int f = int(aF.x + .5), g = int(aF.y + .5); vec4 q = bend(f, aW, p1), q2; p = p1;
      if (aF.z > .001) { q2 = bend(g, aX, p2); p = mix(p1, p2, aF.z); if (dot(q, q2) < 0.) q2 = -q2; q = normalize(mix(q, q2, aF.z)); }
      else if (aF.z < -.5) { q2 = bend(g, aX, p2); p = p1 + p2 - position; q = qm(q2, q); }
      { vec4 w = qa(uW.xyz, uW.w * aF.w); p = qr(w, p); q = qm(w, q); }
      vec3 n = qr(q, normal); vR = position; vM = normal; vX = qr(q, vec3(1., 0., 0.)); vY = qr(q, vec3(0., 1., 0.)); vN = n; vS = vec4(aS.xyz, aF.x); vK = ivec2(int(aS.w + .5), f); p *= .001; vP = p;
      float ao = 1.; for (int i = 0; i < ${NC}; i++) { vec4 a = uC[i * 2], b = uC[i * 2 + 1]; if (a.w <= 0.) continue; vec3 ba = b.xyz - a.xyz, pa = p - a.xyz; float t = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.), r = mix(a.w, b.w, t); vec3 d = ba * t - pa; float d2 = dot(d, d); ao *= 1. - clamp(dot(n, d) * inversesqrt(d2) * .85 + .15, 0., 1.) * min(r * r / d2, 1.) * .88; }
      vec3 o = p + n * .003, l = uL.xyz - o; float L = length(l), s1 = 1., s2 = 1., s3 = 1.; if (uL.w > .003 && dot(l, n) > -.2 * L) s1 = shade(o, l / L, L, 5.) * mix(1., .26, smoothstep(.48, .90, -dot(l, uUp) / L));   /* the lantern's own roof keeps its light from what is right above it */
      if (uQ[0].w > .003) { l = uQ[0].xyz - o; L = length(l); s2 = shade(o, l / L, L, 4.); } if (uQ[1].w > .003) { l = uQ[1].xyz - o; L = length(l); s3 = shade(o, l / L, L, 4.); }
      vO = vec4(ao, s1, s2, s3); vH = vec2(shade(o, uUp, 1., 1.6), aF.w); gl_Position = projectionMatrix * viewMatrix * (modelMatrix * vec4(p, 1.)); }`;
  const fragmentShader = `
    uniform sampler2D uG; uniform vec4 uA[5], uL, uQ[2]; uniform vec3 uE, uUp, uMoon, uSky, uLow, uWarm, uAmb; uniform float uMoonK, uRim;
    varying vec3 vP, vN, vX, vY, vR, vM; varying vec4 vO, vS; varying vec2 vH; flat varying ivec2 vK; ${HAND}
    vec3 lamp(vec3 n, vec3 v, vec3 l, float ro, float f0, float wrap, out float sp){ float nl = dot(n, l), a = ro * ro; a *= a; vec3 h = normalize(l + v); float nh = max(dot(n, h), 0.), lh = max(dot(l, h), .1), d = nh * nh * (a - 1.) + 1.; sp = max(nl, 0.) * a / (d * d) * (f0 + (1. - f0) * pow(1. - lh, 5.)) / (lh * lh * (ro + .5) * 4.); return vec3(max(nl + wrap, 0.) / (1. + wrap)); }
    /* a seam d millimetres away: how high it stands, how steep it is */
    vec2 ridge(float d, float w){ float h = exp(-d * d / (w * w)); return vec2(h, -2. * d / (w * w) * h); }
    void main(){
      vec3 n = normalize(vN), v = normalize(uE - vP), X = vX, Y = vY, Z = cross(vX, vY), nr = normalize(vM), slope = vec3(0.), alb, tint = vec3(1.); int kind = vK.x, f = vK.y; if (!gl_FrontFacing) n = -n;
      float ro = .64, f0 = .04, groove = 0., thread = 0., wear = 0., alpha = 1., sheen = 0., ao = vO.x;
      vec3 w = max(abs(nr) - .3, 0.); w /= w.x + w.y + w.z; vec3 r = vR; if (kind == 6 || kind == 5) r += 7.; vec4 a = texture2D(uG, r.yz * .058), b = texture2D(uG, r.xz * .058 + .37), c = texture2D(uG, r.xy * .058 + .71); vec4 big = texture2D(uG, r.xy * .0131 + r.z * .009);
      vec3 gs = vec3(0., a.xy * 2. - 1.) * w.x + vec3(b.x * 2. - 1., 0., b.y * 2. - 1.) * w.y + vec3(c.xy * 2. - 1., 0.) * w.z; float gh = a.z * w.x + b.z * w.y + c.z * w.z, bl = big.w;
      if (kind == 0 || kind == 5 || kind == 6) {
        float grit = .44; vec3 E = X, sd = vec3(0.);
        if (kind == 0) {
          float s = vS.x, rr = max(length(vS.yz), 3.), ph = atan(vS.y, vS.z), ap = abs(ph), co = vS.z / rr; vec3 at = LT[f], e = EE[f * 3 + (s > at.y ? 2 : s > at.x ? 1 : 0)]; E = X * e.x + Y * e.y + Z * e.z; vec3 S = normalize(cross(n, E)) * (ph < 0. ? 1. : -1.); float pure = step(abs(vS.w - float(f)), .004) /* not where two fingers meet in one triangle */, fin = pure * (f == 0 ? smoothstep(at.x - 6., at.x + 6., s) : smoothstep(9., 18., s));
          /* creases across the joints: many fine ones on the back, fewer and deeper ones on the inside, where the leather is pushed together */
          vec3 j = s - vec3(1., at.xy), q = exp(-j * j / vec3(38., 26., 20.)), bn = clamp(uA[f].xyz * .75, 0., 1.); if (f == 0) q.x = 0.; float back = smoothstep(-.15, .55, co), inn = smoothstep(.10, -.60, co), wob = 1.3 * sin(ph * 1.9 + float(f) * 2.1) + (bl - .5) * 15.; q *= pure;
          float eb = dot(q, vec3(.7, 1., .8) * (1. - .62 * bn)) * back * smoothstep(.22, .62, bl), ei = dot(q, vec3(.0, 1., .85) * (.55 + .6 * bn)) * inn, x1 = (s + wob) * 2.75, x2 = (s + wob * .6) * 1.55, c1 = .5 + .5 * cos(x1), c2 = .5 + .5 * cos(x2); c1 *= c1; c2 *= c2;
          float dn = eb * c1 * .55 + ei * c2 * .9, dd = -eb * .55 * (.5 + .5 * cos(x1)) * sin(x1) * 2.75 - ei * .9 * (.5 + .5 * cos(x2)) * sin(x2) * 1.55; slope -= E * dd * .30; groove += dn * .75;
          wear += dot(q, vec3(.55, .9, .75)) * back * (.55 + .45 * bl) + smoothstep(at.z - 13., at.z, s) * .5; ro -= .07 * dot(q, bn) * back;
          /* a strip is sewn in along both sides of every finger: two seams, with thread */
          if (fin > 0.) { float s1 = f == 0 ? 1.55 : 1.02, s2 = f == 0 ? 9. : 2.12, d1 = (ap - s1) * rr, d2 = (ap - s2) * rr, d = abs(d1) < abs(d2) ? d1 : d2; vec2 k = ridge(d, .62); float end = fin * smoothstep(at.z - 1., at.z - 6., s); slope += S * k.y * .34 * end; groove += end * (exp(-pow(abs(d) - 1.15, 2.) * 5.) * .42); thread = end * smoothstep(.46, .26, abs(d)) * smoothstep(-.35, .15, cos(s * 2.75)); wear += k.x * end * .35; }
          if (f == 0) { float d = s - (at.x - 13.) - 2.5 * sin(ph + .6); vec2 k = ridge(d, .7); float m = pure * smoothstep(21., 15., rr); slope += E * k.y * .34 * m; groove += m * exp(-pow(abs(d) - 1.2, 2.) * 5.) * .42; thread = max(thread, m * smoothstep(.46, .26, abs(d)) * smoothstep(-.35, .15, cos(ph * 14.))); }
          /* down the outer edge of the hand, and twice round the hem */
          float pm = 1. - smoothstep(4., 14., s) * step(.5, float(f)); if (pm > 0.) { float d = vR.z + 3.5 + vR.y * .01, m = pm * smoothstep(.45, .8, nr.x) * step(0., vR.x) * smoothstep(-14., -9., vR.y); vec2 k = ridge(d, .62); slope += Z * k.y * .34 * m; groove += m * exp(-pow(abs(d) - 1.15, 2.) * 5.) * .42; thread = max(thread, m * smoothstep(.46, .26, abs(d)) * smoothstep(-.35, .15, cos(vR.y * 2.75)));
            float y = vR.y + 15.6; m = smoothstep(4., 2., abs(y)); k = ridge(y, .55); slope += Y * k.y * -.30 * m; groove += m * k.x * .5; thread = max(thread, m * smoothstep(.40, .22, abs(y)) * smoothstep(-.2, .3, cos(atan(vR.x, vR.z) * 62.))); }
          /* the palm: a few long folds that open and close with the fist, and a shine from years of handles */
          float palm = smoothstep(-.35, -.85, nr.z) * (1. - fin); if (palm > 0.) { float u = vR.y - 62. - vR.x * .22 + 5. * sin(vR.x * .05), t = vR.y - 74. + vR.x * .10 + 3. * sin(vR.x * .07 + 1.); vec2 k = ridge(u, .8), l = ridge(t, .7); slope -= Y * (k.y + l.y) * .30 * palm; groove += (k.x + l.x) * .6 * palm; wear += palm * .30 * bl; ro -= palm * .05; }
        } else if (kind == 5) { thread = smoothstep(.62, .42, abs(vS.y)) * smoothstep(-.35, .15, cos(vS.x * 2.75)); wear = .35; grit = .3; groove = smoothstep(.72, 1., abs(vS.y)) * .7; }
        else { float d = abs(vS.y) - (vS.z - 1.35); if (vS.x > 75.) d = max(d, length(vec2(vS.x - 75.4, vS.y)) - 4.); vec2 k = ridge(d, .5); groove = k.x * .4 + smoothstep(.6, 1.4, d) * .35; thread = smoothstep(.42, .25, abs(d)) * smoothstep(-.35, .15, cos(vS.x * 2.75)); wear = .25 + smoothstep(.3, 1.2, d) * .4; }
        slope += (X * gs.x + Y * gs.y + Z * gs.z) * grit * (1. - .5 * min(wear, 1.));
        wear = clamp(wear * (.55 + .9 * bl) + (gh - .55) * .25, 0., 1.); groove = clamp(groove + (.42 - gh) * .35, 0., 1.);
        /* dark brown calf, handled for thirty winters: the dye has gone from the knuckles, and dirt sits in the folds */
        alb = mix(vec3(.060, .030, .017), vec3(.235, .122, .060), wear) * (.74 + .55 * bl) * (1. - .72 * groove); alb = mix(alb, vec3(.42, .29, .15) * (.7 + .3 * gh), thread * .85); ro = clamp(ro + .06 - .10 * wear + .20 * groove + .16 * thread + (.5 - gh) * .16, .42, .9); f0 = .042; ao *= 1. - .35 * groove;
      } else if (kind == 1) {
        float y = vS.x, t = vS.y, d = y + 26.2; vec2 k = ridge(d, .4); slope += Y * k.y * .25 + (X * gs.x + Y * gs.y) * .10; float st = smoothstep(.34, .16, abs(d)) * smoothstep(-.1, .3, cos(t * 82.)); alb = vec3(.64, .60, .52) * (.90 + .14 * bl) * (1. - .22 * k.x) * (1. - .16 * st); alb *= mix(1., .82, smoothstep(-21.6, -20.2, y) * bl); ro = .82; f0 = .03; ao *= mix(.42, 1., smoothstep(-31.5, -26., y)); sheen = .05;
      } else if (kind == 2) {
        float y = vS.x; slope += (X * gs.x + Y * gs.y + Z * gs.z) * .5; alb = mix(vec3(.030, .0095, .0120), vec3(.054, .018, .019), bl) * (.70 + .6 * gh); ro = .92; f0 = .02; sheen = .16; alpha = smoothstep(-178., -92., y); alpha *= alpha; ao *= smoothstep(-29.8, -33., y) * .55 + .45;
      } else if (kind == 3) {
        float y = vS.x, t = vS.y, m = y > -43.5 ? 1. : 0., q = m > .5 ? abs(y + 39.2) : (y + 46.2) * .8, x = t * 92. + q * 2.6, h = .5 + .5 * cos(x); slope += Y * sin(x) * (m > .5 ? sign(y + 39.2) : 1.) * .42 + normalize(cross(n, Y)) * sin(x) * -.42; alb = mix(vec3(.19, .080, .014), vec3(.78, .43, .085), h) * (.8 + .3 * bl); alb *= m > .5 ? 1. - .55 * smoothstep(.35, .05, q) : 1.; f0 = .42; tint = vec3(1.05, .66, .22); ro = .40 - .08 * h; ao *= .55 + .45 * h;
      } else if (kind == 7) { alb = vec3(.004, .002, .003); ro = 1.; f0 = 0.; ao = 0.;
      } else { float q = vS.x; alb = mix(vec3(.62, .33, .070), vec3(.74, .42, .095), bl) * (1. - .5 * smoothstep(2.6, 3.3, q) * smoothstep(4., 3.5, q)); f0 = .55; tint = vec3(1.05, .69, .25); ro = .25 + .25 * bl; }
      n = normalize(n - (slope - n * dot(slope, n)));
      float nv = max(dot(n, v), 0.), up = dot(n, uUp), sp, sky = vH.x * .65 + .35; vec3 dif = vec3(0.), spe = vec3(0.), l; float wrap = kind == 2 ? .35 : kind == 1 ? .28 : .12;
      if (uL.w > .003) { l = uL.xyz - vP; float d = length(l); l /= d; float I = uL.w / (1. + d * d * 13.); dif += lamp(n, v, l, ro, f0, wrap, sp) * uWarm * I * vO.y; spe += uWarm * sp * I * vO.y * (kind == 0 ? .6 : 1.); dif += uWarm * I * .10 * ao * (.6 + .4 * dot(n, l)); }
      for (int i = 0; i < 2; i++) if (uQ[i].w > .003) { l = uQ[i].xyz - vP; float d = length(l), s = i == 0 ? vO.z : vO.w; l /= d; float I = uQ[i].w / (1. + d * d * 2.2); dif += lamp(n, v, l, ro, f0, wrap + .1, sp) * uWarm * I * s; spe += uWarm * sp * I * s; }
      if (uMoonK > .003) { dif += lamp(n, v, uMoon, ro, f0, wrap, sp) * uSky * uMoonK * sky; spe += uSky * sp * uMoonK * sky; }
      dif += (mix(uLow, uSky, smoothstep(-.8, 1., up)) * sky + uAmb) * ao;
      /* what a dull surface mirrors of the sky, and the thin bright edge */
      float fr = pow(1. - nv, 5.), edge = pow(1. - nv, 3.2); vec3 rf = reflect(-v, n); spe += mix(uLow, uSky, smoothstep(-.5, .8, dot(rf, uUp))) * (f0 + (1. - f0) * fr * .5) * (1.15 - ro) * ao * sky * 1.2; spe += uSky * edge * (.10 + .20 * max(up, 0.)) * ao * uRim;
      vec3 col = alb * dif * (1. - f0) + spe * tint * mix(1., .55, groove); col += alb * uSky * sheen * edge * 6. * ao + alb * uWarm * sheen * edge * uL.w * 2.;
      gl_FragColor = vec4(pow(col / (1. + col * .35), vec3(.4545)) + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255., alpha); }`;
  const u = () => ({ uG: { value: grain }, uA: { value: new Float32Array(20) }, uT: { value: new THREE.Vector4(1, 0, 0, 0) }, uW: { value: new THREE.Vector4(1, 0, 0, 0) }, uC: { value: new Float32Array(NC * 8) }, uL: { value: new THREE.Vector4() }, uQ: { value: new Float32Array(8) }, uE: { value: new THREE.Vector3(0, 0, 1) }, uUp: { value: new THREE.Vector3(0, 0, 1) }, uMoon: { value: new THREE.Vector3(0, 0, 1) }, uSky: { value: new THREE.Color(.10, .14, .22) }, uLow: { value: new THREE.Color(.02, .02, .03) }, uWarm: { value: new THREE.Color(1, .56, .24) }, uAmb: { value: new THREE.Color(0, 0, 0) }, uMoonK: { value: 0 }, uRim: { value: 1 } });
  return () => { const m = new THREE.ShaderMaterial({ transparent: true, uniforms: u(), vertexShader, fragmentShader }); m.userData.vr = false; m.name = 'glove'; return m; };
};

/* ---------- Plates: everything that was HTML is now a small painted board on or over the chest ---------- */
class Plate {
  constructor(w, h, res, o = {}) {
    this.w = w; this.h = h; this.c = document.createElement('canvas'); this.c.width = Math.round(w * res); this.c.height = Math.round(h * res); this.g = this.c.getContext('2d'); this.W = this.c.width; this.H = this.c.height;
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.NoColorSpace; this.tex.premultiplyAlpha = true; this.tex.anisotropy = 8; this.tex.generateMipmaps = true; this.tex.minFilter = THREE.LinearMipmapLinearFilter;
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, side: o.double ? THREE.DoubleSide : THREE.FrontSide, depthTest: !o.over, uniforms: { t: { value: this.tex }, uA: { value: 1 }, uL: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; uniform sampler2D t; uniform float uA, uL; void main(){ vec4 c = texture2D(t, vU, -.6); gl_FragColor = vec4(c.rgb * uL, c.a) * uA; }' }); this.mat.userData.vr = false; VR.raw(this.mat);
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
/* a line that may break into two when it is long */
function para(g, t, x, y, w, px, k, fill, o = {}) { if (!t) return; g.font = F_(k, px, 0, o.it); if (g.measureText(t).width <= w * 1.06) { words(g, t, x, y, F_(k, px, 0, o.it), fill, { al: o.al, max: w }); return; } const q = px * .80, W2 = t.split(' '); let b = 1, bd = 1e9; g.font = F_(k, q, 0, o.it); for (let i = 1; i < W2.length; i++) { const d = Math.max(g.measureText(W2.slice(0, i).join(' ')).width, g.measureText(W2.slice(i).join(' ')).width); if (d < bd) { bd = d; b = i; } } words(g, W2.slice(0, b).join(' '), x, y - q * .56, F_(k, q, 0, o.it), fill, { al: o.al, max: w }); words(g, W2.slice(b).join(' '), x, y + q * .56, F_(k, q, 0, o.it), fill, { al: o.al, max: w }); }
/* the flat games' own icons, drawn once from their page */
const iconCache = {}; VR.icon = (env, sel, key) => { if (iconCache[key]) return iconCache[key]; const e = env.root.querySelector(sel); if (!e) return null; const s = e.cloneNode(true); s.removeAttribute('hidden'); s.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); s.setAttribute('width', 256); s.setAttribute('height', 256); const im = new window.Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(s)); im.onload = () => { VR.iconN = (VR.iconN || 0) + 1; }; return iconCache[key] = im; };
const pic = (g, im, x, y, s) => { if (im && im.complete && im.naturalWidth) g.drawImage(im, x, y, s, s); };

const ui = {
  rail: new Plate(1.04, .108, 2300, { order: 41 }), say: new Plate(.92, .19, 1400, { order: 60, over: true }), tag: new Plate(.15, .034, 2300, { order: 61, over: true }), eye: new Plate(.07, .07, 1600, { order: 62, over: true }), r1: new Plate(.06, .06, 1800, { order: 63, over: true }), r2: new Plate(.06, .06, 1800, { order: 63, over: true }), stats: new Plate(.44, .30, 1500, { order: 70, over: true }), menu: new Plate(.56, .44, 1500, { order: 65, over: true }), arrows: [0, 1, 2].map(() => new Plate(.075, .075, 1400, { order: 58, over: true })),
  buttons: [], hover: -1, cards: null, title: '', sub: '' };
ui.rail.mesh.rotation.x = -.815; ui.rail.mesh.position.set(0, -.0035, .5592); ui.say.mesh.position.set(0, .43, -.18); ui.menu.mesh.position.set(0, .225, .33); ui.menu.mesh.rotation.x = -.50; ui.stats.mesh.position.set(.62, .24, .42); ui.stats.mesh.rotation.set(-.45, -.55, 0, 'YXZ');
for (const p of [ui.say, ui.tag, ui.eye, ui.r1, ui.r2, ui.stats, ui.menu, ...ui.arrows]) p.mesh.visible = false;
const faceHead = (m, tilt = 1) => { _b.copy(headR.p).sub(m.position); m.rotation.set(-Math.atan2(_b.y, Math.hypot(_b.x, _b.z)) * tilt, Math.atan2(_b.x, _b.z), 0, 'YXZ'); };
/* a point of the game's world in the chest's own metres */
const inRig = (p, out) => out.set(p.x, p.y, p.z).applyMatrix4(VR.u.vrBox.value);

/* ---------- the pointer on plates and cards ---------- */
const caster = new THREE.Raycaster(), hitList = [];
VR.uiHit = (ray, trig) => {
  hitList.length = 0; if (VR.mode === 'play' && ui.rail.mesh.visible && VR.persp !== 'first') hitList.push(ui.rail.mesh); if (ui.menu.mesh.visible && ui.menu.a > .5) hitList.push(ui.menu.mesh); if (ui.stats.mesh.visible && ui.stats.a > .5) hitList.push(ui.stats.mesh); if (VR.mode === 'doors' && ui.cards && !ui.menuOn) hitList.push(...ui.cards.map(c => c.mesh)); if (!hitList.length) { ui.hover = -1; return null; }
  const M = VR.toWorld; caster.ray.origin.copy(ray.o).applyMatrix4(M); caster.ray.direction.copy(ray.d).transformDirection(M); caster.near = 0; caster.far = 1e5; caster.layers.enableAll(); const h = caster.intersectObjects(hitList, false)[0]; let hov = -1, card = -1;
  if (h && h.uv) { if (h.object === ui.rail.mesh) { const on = h.uv.x > .85; ui.railHot = on; if (on && trig) { VR.buzz(.5, 28); VR.on && VR.on('pause'); } else if (!on) { ui.hover = ui.card = -1; return null; } } else if (h.object === ui.menu.mesh) { const x = h.uv.x * ui.menu.W, y = (1 - h.uv.y) * ui.menu.H; hov = ui.buttons.findIndex(b => !b.off && x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h); if (hov !== ui.hover && hov >= 0) VR.buzz(.12, 12); if (trig && hov >= 0) { VR.buzz(.5, 28); ui.buttons[hov].f(); } } else if (h.object === ui.stats.mesh) { if (trig) VR.on && VR.on('stats'); } else { card = ui.cards.findIndex(c => c.mesh === h.object); if (card !== ui.card && card >= 0) VR.buzz(.15, 14); if (trig && card >= 0) { VR.buzz(.7, 40); ui.cards[card].f(); } } }
  if (!h || h.object !== ui.rail.mesh) ui.railHot = false; ui.hover = hov; ui.card = card; return h ? { t: h.distance / VR.S } : null;
};
ui.panel = (title, sub, list) => { ui.title = title; ui.sub = sub; ui.list = list; ui.buttons = []; ui.menu.key = null; if (list && !ui.menuOn) vw.menuYaw = yawOf(headR.q); ui.menuOn = !!list; };
function drawMenu() {
  const k = UIK[VR.cur && VR.stage ? VR.cur.id : 'host'], L = ui.list || []; if (!L.length) return; ui.menu.draw([ui.title, ui.sub, ui.hover, L.map(b => b.t).join(), document.fonts ? document.fonts.status : ''].join('|'), (g, W, H) => {
    const subs = Array.isArray(ui.sub) ? ui.sub : ui.sub ? [ui.sub] : [], n = L.length, two = n > 4, rows = two ? Math.ceil(n / 2) : n, bh = H * .135, gap = H * .022, hT = H * .20, hS = subs.length * H * .066 + (subs.length ? H * .025 : 0), all = hT + hS + rows * (bh + gap) + H * .045, y0 = Math.max(6, (H - all) / 2);
    plaque(g, 6, y0, W - 12, Math.min(all, H - 12), 34, k, { lw: 9 }); words(g, ui.title, W / 2, y0 + H * .115, F_(k, H * .125, 1), k.gold, { al: 'center', max: W * .88 }); let y = y0 + hT; for (const s of subs) { words(g, s, W / 2, y + H * .018, F_(k, H * .054, 0, 1), k.dim, { al: 'center', max: W * .9 }); y += H * .066; }
    const top = y0 + hT + hS; ui.buttons = L.map((b, i) => { const col = two ? i % 2 : 0, row = two ? i >> 1 : i, w = two ? W * .435 : W * .72, x = two ? W * .055 + col * W * .455 : W * .14, yy = top + row * (bh + gap); return { x, y: yy, w, h: bh, f: b.f, off: b.off }; });
    L.forEach((b, i) => { const q = ui.buttons[i], on = ui.hover === i; plaque(g, q.x, q.y, q.w, q.h, q.h * .3, k, { fill: b.off ? 'rgba(60,50,40,.35)' : on ? (k === UIK.kn ? 'rgba(150,26,24,.98)' : 'rgba(168,34,20,.98)') : 'rgba(70,40,18,.8)', lw: on ? 7 : 4 }); words(g, b.t, q.x + q.w / 2, q.y + q.h * .53, F_(k, q.h * .52, 0), b.off ? k.dim : k.ink, { al: 'center', max: q.w * .9 }); }); });
}
/* ---------- what the counters show ---------- */
const icons = () => (VR.iconN || 0) + (document.fonts ? document.fonts.status : '');
function railFP(h, env) {
  const k = UIK.fp, R = ui.rail, ic = [['#cW svg', 'wood', h.wood], ['#cD svg', 'deer', h.deer], ['#cT svg', 'gift', h.gift], ['#cM svg', 'mush', h.mush]], fly = h.mode === 'fly' || h.mode === 'moon', im = ic.map(q => VR.icon(env, q[0], 'fp-' + q[1])), ch = VR.icon(env, '#cC svg', 'fp-chim');
  R.draw(JSON.stringify([h.wood, h.deer, h.gift, h.mush, h.stage, h.pips, h.day, h.goal, h.hint, h.lit, fly, h.fly && Math.round(h.fly * 60), icons()]), (g, W, H) => {
    const p = H * .06, ph = H - p * 2; if (!fly) { let x = p; ic.forEach((q, i) => { const w = W * .124, v = q[2], done = v.done; plaque(g, x, p, w, ph, ph * .16, k, { fill: done ? 'rgba(24,58,34,.95)' : undefined }); pic(g, im[i], x + ph * .07, p + ph * .12, ph * .76); words(g, String(v.n), x + ph * .84, p + ph * .42, F_(k, ph * .52, 1), done ? '#bff0b8' : k.ink); words(g, 'of ' + v.of + (v.plus ? '  +' + v.plus : ''), x + ph * .84, p + ph * .8, F_(k, ph * .23, 0), k.dim, { max: w - ph * .92 }); x += w + W * .008; }); }
    else { const w = W * .225; plaque(g, p, p, w, ph, ph * .16, k); pic(g, ch, p + ph * .1, p + ph * .1, ph * .8); words(g, String(h.lit), p + ph * 1.05, p + ph * .45, F_(k, ph * .62, 1), k.ink); words(g, 'of 40 chimneys', p + ph * 1.05, p + ph * .84, F_(k, ph * .2, 0), k.dim); }
    const x0 = fly ? W * .245 : W * .532, w = fly ? W * .60 : W * .335; plaque(g, x0, p, w, ph, ph * .16, k); const sw = Math.min(w * (fly ? .5 : .45), words(g, h.stage, x0 + ph * .16, p + ph * .27, F_(k, ph * .36, 1), k.gold, { max: w * (fly ? .5 : .45) }));
    if (!fly) { const n = 12, s = w * .46 / n; for (let i = 0; i < n; i++) { const cx = x0 + w * .53 + i * s + s * .4, cy = p + ph * .27, r = s * .36; g.beginPath(); g.arc(cx, cy, r, 0, 7); if (i < h.pips) { const q = g.createRadialGradient(cx - r * .3, cy - r * .35, r * .1, cx, cy, r); q.addColorStop(0, '#fff5e2'); q.addColorStop(.28, '#ff5a40'); q.addColorStop(1, '#b0140c'); g.fillStyle = q; } else g.fillStyle = 'rgba(255,243,220,.12)'; g.fill(); g.lineWidth = 2; g.strokeStyle = i < h.pips ? '#2a1708' : 'rgba(255,243,220,.55)'; g.stroke(); } } else { const bx = x0 + Math.max(w * .42, sw + ph * .34), bw = x0 + w * .96 - bx, by = p + ph * .27; g.fillStyle = 'rgba(255,243,220,.16)'; g.beginPath(); g.roundRect(bx, by - 7, bw, 14, 7); g.fill(); g.fillStyle = k.gold; g.beginPath(); g.roundRect(bx, by - 7, Math.max(14, bw * h.fly), 14, 7); g.fill(); g.beginPath(); g.arc(bx + bw, by, 17, 0, 7); g.fillStyle = '#fff4cf'; g.fill(); }
    para(g, h.hint || h.goal || '', x0 + ph * .16, p + ph * .70, w - ph * .32, ph * .31, k, h.hint ? k.gold : k.ink); const xd = W * .876; plaque(g, xd, p, W - xd - p, ph, ph * .16, k); words(g, String(h.day), xd + (W - xd - p) / 2, p + ph * .4, F_(k, ph * .6, 1), k.gold, { al: 'center' }); words(g, 'December', xd + (W - xd - p) / 2, p + ph * .8, F_(k, ph * .25, 0), k.ink, { al: 'center' }); });
}
function railKN(h, env) {
  const k = UIK.kn, R = ui.rail, sack = VR.icon(env, '#sack svg', 'kn-sack'), hp = Math.ceil((h.hp || 0) / 10), t = Math.round((h.t || 0) * 180), left = h.total - h.kids, line = h.end ? '' : h.hint || h.goal || (h.room >= 0 ? 'Smash what hides them, then into the sack' : left > 1 ? left + ' children still in their beds' : left ? 'One child still in its bed' : 'All of them. Out by the gate');
  R.draw(JSON.stringify([h.kids, h.total, hp, t, line, h.act2, icons()]), (g, W, H) => {
    const p = H * .06, ph = H - p * 2; plaque(g, p, p, W * .17, ph, ph * .16, k); pic(g, sack, p + ph * .1, p + ph * .08, ph * .84); words(g, String(h.kids), p + ph * 1.06, p + ph * .43, F_(k, ph * .64, 1), k.ink); words(g, 'of ' + h.total, p + ph * 1.08, p + ph * .83, F_(k, ph * .25, 0), k.dim);
    const x0 = W * .18, w = W * .22; plaque(g, x0, p, w, ph, ph * .16, k); for (let i = 0; i < 10; i++) { const cx = x0 + w * (.075 + i * .0945), on = i < hp, by = p + ph * .82, cw = w * .05; VR.inkCandle(g, cx, by, cw, ph * .36, on, i); /* 17_fire.js */ }
    const x1 = W * .408, w1 = W * .44; plaque(g, x1, p, w1, ph, ph * .16, k); para(g, line, x1 + w1 / 2, p + ph * .52, w1 * .94, ph * .38, k, k.ink, { al: 'center', it: 1 });
    const xd = W * .857; plaque(g, xd, p, W - xd - p, ph, ph * .16, k); const cx = xd + ph * .5, cy = p + ph * .5, r = ph * .38; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = '#0c1a38'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#c9a15a'; g.stroke(); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r * .86, -Math.PI / 2, -Math.PI / 2 + t / 180 * Math.PI); g.closePath(); g.fillStyle = 'rgba(226,87,30,.85)'; g.fill(); const a = -Math.PI / 2 + t / 180 * Math.PI; g.lineWidth = 7; g.strokeStyle = '#ffd894'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r * .8, cy + Math.sin(a) * r * .8); g.stroke(); const left = Math.max(0, 6 - t / 30); words(g, left > .99 ? String(Math.ceil(left)) : '!', xd + ph * 1.16, p + ph * .4, F_(k, ph * .52, 1), k.gold, { al: 'center' }); words(g, left > .99 ? 'hours' : 'dawn', xd + ph * 1.16, p + ph * .8, F_(k, ph * .22, 0), k.dim, { al: 'center' }); });
}
const vA = new V3(), vB = new V3(); let sayKey = '', sayT = 0, tagKey = '';
/* the red glass bauble that shows Krampus where the next child sleeps: over the house, or on the rim toward it */
const bauble = new THREE.Group(); { const m = new THREE.ShaderMaterial({ vertexShader: 'attribute vec3 color; varying vec3 vC, vN, vV; void main(){ vC = color; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'varying vec3 vC, vN, vV; void main(){ vec3 n = normalize(vN), v = normalize(vV), r = reflect(-v, n); float f = pow(1. - max(dot(n, v), 0.), 3.), w = smoothstep(.80, .95, r.y) + .6 * smoothstep(.93, .985, dot(r, normalize(vec3(-.6, .35, .7)))) + .5 * smoothstep(.95, .99, dot(r, normalize(vec3(.75, .3, .5)))); vec3 c = vC * (.42 + .5 * max(n.y, 0.) + .25 * smoothstep(-.2, -.9, r.y)) + vec3(1., .78, .5) * w * .75 + vC * f * .9; gl_FragColor = vec4(pow(c, vec3(.75)), 1.); }' }); m.userData.vr = false; VR.raw(m);
  const P = [], N = [], C = [], I = [], add = (g, col, y) => { const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i) + y, p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(...col); } for (const i of g.index.array) I.push(b + i); }; add(new THREE.SphereGeometry(.0135, 22, 16), [.86, .035, .03], 0); add(new THREE.CylinderGeometry(.0042, .0048, .0052, 10), [.82, .60, .24], .0152); add(new THREE.TorusGeometry(.0028, .0007, 5, 12), [.86, .66, .30], .0202); add(new THREE.CylinderGeometry(.0004, .0004, .05, 4), [.7, .55, .3], .047); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); bauble.add(new THREE.Mesh(g, m)); bauble.visible = false; bauble.a = 0; rigS.add(bauble); }
const baubleTo = new V3();
function hangBauble(h, dt) { const q = h && h.next ? h.next : null; bauble.a += ((q ? 1 : 0) - bauble.a) * (1 - Math.exp(-dt * 6)); bauble.visible = bauble.a > .02; if (!q) return null; inRig(q, vA); const m = Math.max(Math.abs(vA.x) / .56, Math.abs(vA.z) / .40); let far = null; if (m > 1) { vA.x /= m; vA.z /= m; vA.y = .062; far = Math.atan2(vA.x, vA.z); } else vA.y = Math.max(vA.y, 0) + .085; vA.y += .006 * Math.sin(VR.now * 2.4); if (VR.im) { inRig(q, vA); vA.y += .9 / VR.S + .15; } if (bauble.a < .1 || baubleTo.distanceTo(vA) > .5) baubleTo.copy(vA); baubleTo.lerp(vA, 1 - Math.exp(-dt * 5)); bauble.position.copy(baubleTo); bauble.rotation.set(.08 * Math.sin(VR.now * 1.7), VR.now * .5, .10 * Math.sin(VR.now * 1.3)); bauble.scale.setScalar(bauble.a * (1.15 + .06 * Math.sin(VR.now * 4)) * (VR.im ? Math.max(1, baubleTo.distanceTo(headR.p) * 1.7) : 1)); return far; }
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
  const bf = hangBauble(h && play && g.id === 'kn' ? h : null, dt); const A = h && play && h.points ? h.points : bf !== null && h ? [{ x: h.next.x, y: h.next.y, z: h.next.z, icon: 'kn-way', col: '#e23a26', bare: 1 }] : []; ui.arrows.forEach((p, i) => { const q = A[i]; let show = false; if (q) { inRig(q, vA); let m; if (VR.im) { const dx = vA.x - headR.p.x, dz = vA.z - headR.p.z, l = Math.hypot(dx, dz); m = l > (VR.persp === 'first' ? 5 : 2.6) ? 1.01 : 0; vA.set(dx / l * .62 + headR.p.x, 0, dz / l * .62 + headR.p.z); vB.set(dx, 0, dz); } else { m = Math.max(Math.abs(vA.x) / .57, Math.abs(vA.z) / .42); vB.set(vA.x, 0, vA.z); } if (m > 1) { show = true; const a = Math.atan2(vB.x, vB.z); p.draw(q.icon + icons(), (c, W, H) => { c.save(); c.translate(W / 2, H / 2); const im = q.sel ? VR.icon(g.env, q.sel, q.icon) : null; c.beginPath(); c.moveTo(0, H * .49); c.lineTo(W * .16, H * .25); c.lineTo(-W * .16, H * .25); c.closePath(); c.fillStyle = q.col; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(20,9,3,.8)'; c.stroke(); c.restore(); p.im = im; }); p.mesh.position.set(vA.x / m, (VR.im ? h0.y - .62 : .035) + .012 * Math.sin(VR.now * 3 + i), vA.z / m); p.mesh.rotation.set(-Math.PI / 2, 0, 0); p.mesh.rotation.z = a; if (!p.ic) { p.ic = new Plate(.045, .045, 1400, { order: 59, over: true }); } if (p.im && !q.bare) p.ic.draw(q.icon + icons(), (c, W, H) => { c.beginPath(); c.arc(W / 2, H / 2, W * .47, 0, 7); c.fillStyle = 'rgba(30,18,8,.85)'; c.fill(); pic(c, p.im, W * .06, H * .06, W * .88); }); p.ic.mesh.position.copy(p.mesh.position); p.ic.mesh.position.y += .004; faceHead(p.ic.mesh); } } p.show(show, dt, 8); if (p.ic) p.ic.show(show && !(q && q.bare), dt, 8); });
  ui.menu.show(ui.menuOn, dt, 9); if (ui.menuOn) drawMenu();
};

/* ---------- Fire with depth ----------
   A flame on a card gives itself away as soon as there are two eyes. Here a flame is a body of hot air. Round it lies a tight hull; what a
   point of the hull shows is found by walking from there through the flame in a few steps, for each eye from where that eye stands.
   The flame itself: every spot of the bed has a height of its own that wanders slowly, so tongues stand beside each other; the rising
   air bends them the more the higher they are, and tears their tips off. The noise picture is looked at once or twice a step, not
   more than twelve steps, fewer from afar and fewer when the flame fills the view, long ones where there is no flame. The bonfire from
   two metres away: about 25 million looks for both eyes at 2064 x 2272, counted on paper, not on a card.
   One draw for all flames of a place, one more for their sparks and their smoke. Both games use it (kn/fire.js, fp/zz_fire.js); only on
   a strong computer. Colours are those of the finished picture. */
VR.fire = (() => {
  const T = THREE;
  /* the hull: how wide at which height, both as parts of the flame's own */
  const RING = [[1.04, 0], [1.08, .10], [1.02, .32], [.90, .55], [.74, .78], [.52, .96], [.20, 1.06]];
  const hull = n => { const P = [], I = [], m = RING.length; for (const [r, y] of RING) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = r / Math.cos(Math.PI / n); P.push(Math.cos(a) * k, y, Math.sin(a) * k); } P.push(0, 1.08, 0, 0, 0, 0); const top = m * n; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; if (j === m - 1) I.push(a, top, b); else I.push(a, a + n, b, b, a + n, b + n); } for (let i = 0; i < n; i++) I.push(i, (i + 1) % n, top + 1); return { P, I }; };
  const eyeOf = 'uniform highp vec4 vrEyeL, vrEyeR; highp vec3 fiEye(float b) { return cameraPosition - (vrEyeL.w > .5 ? (b > .5 ? vrEyeR.z : vrEyeL.z) : 0.) * vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); }';
  /* aP: foot and height. aS: half width along x and z, its own number, how strong. aL: which way the wind bends it, how pale its heart is */
  const VERT = () => `attribute vec4 aP, aS, aL; varying highp vec3 vP; varying vec4 vA, vB, vC; varying float vI; varying float vOut; uniform vec3 uFi;
void main(){ float y = position.y, H = aP.w * (.80 + .20 * uFi.y); vec3 w = aP.xyz + vec3(position.x * aS.x + aL.x * y * y * H, y * H - .01, position.z * aS.y + aL.y * y * y * H); vP = w; vA = vec4(aP.xyz, H); vB = aS; vI = ${VR.pairs ? 'float(VR_COPY)' : '0.'};
  vec3 m = cameraPosition - aP.xyz - vec3(aL.x * .22 * H, .47 * H, aL.y * .22 * H); float d = length(m), k = H / max(d, .001), s = mix(5., 12.4, smoothstep(.03, .7, k)) * mix(1., .60, smoothstep(.8, 2.4, k)); vOut = length(m / vec3(aS.x * 1.3, H * .75, aS.y * 1.3)) > 1. ? 1. : 0.; vC = vec4(aL.xy, floor(s + .5), aL.z); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); if (aS.w <= 0.) gl_Position = vec4(2., 2., 2., 1.); }`;
  /* o.heat: GLSL that turns the finished colour c into another one (Fliegenpilz's trip) */
  const FRAG = o => `varying highp vec3 vP; varying vec4 vA, vB, vC; varying float vI; varying float vOut; uniform sampler2D uNoise; uniform float uTime; uniform vec3 uFi; ${eyeOf} ${o.head || ''}
void main(){ if (gl_FrontFacing != (vOut > .5)) discard; highp vec3 eye = fiEye(vI), o = eye - vA.xyz, d = normalize(vP - eye); float H = vA.w; vec2 R = vB.xy / H, L = vC.xy; float sd = vB.z * 7.31, T_ = uTime * .62 * sqrt(2.7 / H);
  /* the way through a ball drawn out to the flame's own shape */
  vec3 s = 1. / vec3(vB.x * 1.24, H * .82, vB.y * 1.24), a = (o - vec3(L.x * .2 * H, .36 * H, L.y * .2 * H)) * s, b = d * s; float A = dot(b, b), B = dot(a, b), D = B * B - A * (dot(a, a) - 1.); if (D <= 0.) discard; D = sqrt(D); float t0 = max((-B - D) / A, vOut > .5 ? dot(vP - eye, d) : .02), t1 = (-B + D) / A; if (d.y < 0.) t1 = min(t1, -o.y / d.y); else if (o.y < 0.) t0 = max(t0, -o.y / max(d.y, .001)); if (t1 <= t0) discard;
  float was = 0., st = (t1 - t0) / vC.z, t = t0 + st * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + uFi.x), tr = 1., thick = 5.2 / max(vB.x * .5 + vB.y * .5, .02); vec3 c = vec3(0.);
  for (int i = 0; i < 13; i++) { if (t > t1 || tr < .08) break; vec3 p = o + d * t; float y = max(p.y / H, 0.), up = y - .2 * y * y; vec2 X = p.xz / H - L * y * y; vec2 w = textureLod(uNoise, vec2((X.x + X.y * .6) * .60 + sd, T_ - up * .38), 1.).gb - .46;
    vec2 l = X + w * (.05 + .42 * y), q = l / R, h2 = vec2(0.); float r2 = dot(q, q); bool far_ = r2 > 1.05 || y > 1.05; if (!far_) h2 = textureLod(uNoise, l * 1.02 + vec2(sd * .43 + T_ * .034, sd * .19 - T_ * .055), 1.).gb - .46; float n = h2.x + h2.y * .55, h = max(1. - r2 * .95, 0.) * (.53 + 2.6 * n) * (1. + .16 * sin(T_ * 9.8 + n * 11. + sd * 5.));
    float f = (h - y) / (.26 + .5 * y) + w.y * .8 * min(y * 1.6, 1.) - .25 * smoothstep(.10, .0, y); { vec2 e = X / R; f -= smoothstep(-.18, .0, length(e) - mix(1.06, .62, y)) * 1.5 + smoothstep(.82, 1.04, y) * 1.4; } if (far_) f = min(f, -.35 - (r2 - 1.05) * .8);
    if (f > 0.) { float ro = smoothstep(0., .30, f) * smoothstep(-.02, .20, y + h2.y * .3), k = min(f, 1.15) * mix(.5, 1., smoothstep(.02, .20, y)) + .10 + vC.w - y * .25;
      vec3 e = vec3(smoothstep(-.05, .20, k) * .78 + smoothstep(.15, .50, k) * .30, smoothstep(.02, .55, k) * .43 + smoothstep(.50, 1.05, k) * .44, smoothstep(.45, 1.05, k) * .26 + smoothstep(.90, 1.5, k) * .42 + .006) * mix(.62, 1., smoothstep(.05, .50, y)); e += vec3(-.10, .02, .30) * smoothstep(.09, .0, y) * smoothstep(.5, .1, f);
      float al = 1. - exp(-(ro + was) * .5 * st * thick); was = ro; c += tr * al * e; tr *= 1. - al * mix(.42, .86, smoothstep(.05, .50, y)); } else was = 0.;
    t += st * (1. + clamp(-f * 1.15 - .2, 0., 1.7)); }
  float a_ = 1. - tr; if (a_ < .004) discard; /* a thin flame is red, only a thick one is yellow */ c.g *= mix(.62, 1., smoothstep(.15, .95, c.r)); c.b *= smoothstep(.25, 1.05, c.r); c *= .90 + .14 * uFi.y; ${o.heat ? 'float y = clamp((vP.y - vA.y) / H, 0., 1.); ' + o.heat : ''} gl_FragColor = vec4(c * vB.w, a_ * vB.w); }`;
  /* sparks that go up and wander, and smoke with the fire's light on its belly. Everything from one number each, nothing is moved by hand.
     aP: foot, height of the flame. aS: its own number, how wide the bed is, kind (0 spark, 1 smoke), how strong */
  const VERT2 = `attribute vec4 aP, aS; varying vec2 vU; varying vec4 vS; uniform float uTime; uniform vec4 uWi;
void main(){ vU = position.xy * 2.; vS = vec4(0.); float s = aS.x, r1 = fract(s * 7.13), r2 = fract(s * 13.7), r3 = fract(s * 29.3), H = aP.w; vec3 q, v; float z; if (aS.w <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  if (aS.z < .5) { float T_ = 1.1 + 1.9 * r1, x = uTime / T_ + s * 17., l = fract(x), n = floor(x), a = fract(n * .37 + r2) * 6.283, b = fract(n * .71 + r3), g = l * T_; vec2 o = vec2(cos(a), sin(a)) * sqrt(b) * aS.y * .8;
    #define SP(g_) (vec3(o * (1. - .35 * min((g_), 1.)) + vec2(sin((g_) * 3.1 + a * 5.), cos((g_) * 2.7 + a * 3.)) * (.05 + .16 * (g_)) * (.4 + b) + uWi.xy * (g_) * (g_) * .30, 0.) + vec3(0., 0., .10 * H + (1.15 + 1.5 * r3) * (g_) * sqrt(H * .5) - .12 * (g_) * (g_)))
    q = SP(g).xzy; v = SP(g + .03).xzy - q; z = (.0085 + .009 * r2) * (1. - l * .5); vS = vec4(0., l, r1, smoothstep(0., .05, l) * (1. - l * l) * (.6 + .4 * sin(uTime * 31. + s * 90.)) * aS.w);
    vec3 c = aP.xyz + q, F = normalize(cameraPosition - c), U_ = normalize(v - F * dot(v, F) + vec3(0., .0001, 0.)), R_ = cross(U_, F); float far = distance(cameraPosition, c); z = max(z, far * .0011); gl_Position = projectionMatrix * viewMatrix * vec4(c + R_ * position.x * 2. * z + U_ * position.y * 2. * (z + length(v) * .40), 1.); return; }
  float l = fract(uTime * .115 + s), a = s * 40. + l * 1.3, k = mix(.42, 1.35, l) * aS.y; q = vec3(sin(l * 5. + s * 20.) * .10 * H * l, H * (.72 + l * 1.10), cos(l * 4. + s * 9.) * .08 * H * l) + vec3(uWi.x, 0., uWi.y) * l * l * H * .55; vS = vec4(1., l, r1, smoothstep(0., .18, l) * pow(1. - l, 1.5) * aS.w); vec4 c = viewMatrix * vec4(aP.xyz + q, 1.); c.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * 2. * k; gl_Position = projectionMatrix * c; }`;
  const FRAG2 = o => `varying vec2 vU; varying vec4 vS; uniform sampler2D uNoise; uniform vec3 uFi, uSm; uniform float uTime; ${o.head || ''}
void main(){ if (vS.w < .004) discard; float d = length(vU); if (d > 1.) discard; vec3 c; float a;
  if (vS.x < .5) { a = smoothstep(1., .25, d) * vS.w; c = mix(vec3(1., .74, .30), vec3(.95, .26, .03), smoothstep(.1, .8, vS.y)) * 1.15; ${o.heat ? 'float y = vS.z; ' + o.heat : ''} gl_FragColor = vec4(c * a, a * .5); return; }
  float n = texture2D(uNoise, vU * .17 + vS.z * 3. + vec2(0., -vS.y * .12)).g, m = texture2D(uNoise, vU * .43 - vS.z * 2.).b; a = smoothstep(1., .15, d + (n - .5) * 1.3) * smoothstep(.22, .72, n * .7 + m * .45) * vS.w * .30; c = uSm + vec3(.55, .20, .05) * uFi.y * pow(1. - vS.y, 3.) * clamp(.75 - vU.y * .45, 0., 1.); gl_FragColor = vec4(c * a, a); }`;
  const inst = (n, names) => { const g = new T.InstancedBufferGeometry(), A = {}; for (const k of names) { A[k] = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); A[k].setUsage(T.DynamicDrawUsage); g.setAttribute(k, A[k]); } g.instanceCount = 0; return [g, A]; };
  const over = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
  const add = (m, name, order, vr) => { m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = order; m.name = m.material.name = name; m.material.userData.vr = vr; return m; };
  return {
    /* o: n flames, sparks, noise and time (uniforms), smoke (colour of the smoke), head and heat (GLSL), uniforms */
    make(o) {
      const h = hull(12), [g, A] = inst(o.n, ['aP', 'aS', 'aL']); g.setIndex(h.I); g.setAttribute('position', new T.Float32BufferAttribute(h.P, 3)); const u = { uNoise: o.noise, uTime: o.time, uFi: { value: new T.Vector3(0, 1, 0) }, uWi: { value: new T.Vector4() }, uSm: { value: new T.Color(...(o.smoke || [.05, .055, .075])) }, ...(o.uniforms || {}) };
      const body = add(new T.Mesh(g, new T.ShaderMaterial({ ...over, side: T.DoubleSide, uniforms: u, vertexShader: VERT(), fragmentShader: FRAG(o) })), 'flames', o.order || 6, { grade: false, add: true });
      const [g2, B] = inst(o.sparks, ['aP', 'aS']), q = new T.PlaneGeometry(1, 1); g2.setIndex(q.index); g2.setAttribute('position', q.attributes.position); const bits = add(new T.Mesh(g2, new T.ShaderMaterial({ ...over, side: T.DoubleSide, uniforms: u, vertexShader: VERT2, fragmentShader: FRAG2(o) })), 'sparks', (o.order || 6) + 1, { grade: false, add: true });
      let i = 0, j = 0; return {
        body, bits, u, begin() { i = j = 0; u.uFi.value.x = Math.random(); },
        flame(x, y, z, H, rx, rz, seed, k = 1, lx = 0, lz = 0, pale = 0) { if (i >= o.n) return; A.aP.setXYZW(i, x, y, z, H); A.aS.setXYZW(i, rx, rz, seed, k); A.aL.setXYZW(i++, lx, lz, pale, 0); },
        spark(x, y, z, H, wide, seed, kind = 0, k = 1) { if (j >= o.sparks) return; B.aP.setXYZW(j, x, y, z, H); B.aS.setXYZW(j++, seed, wide, kind, k); },
        end() { g.instanceCount = i; g2.instanceCount = j; body.visible = i > 0; bits.visible = j > 0; for (const k in A) A[k].needsUpdate = true; for (const k in B) B[k].needsUpdate = true; } }; } };
})();
/* a candle in ink, for the board that counts Krampus's strength (16_ui.js). x: its middle, y: its foot, w: how thick, h: how tall the wax is.
   One that has gone out is burnt down, with a thread of smoke. no: every one has drips and a lean of its own */
VR.inkCandle = (g, x, y, w, h, on, no = 0) => {
  const r = (k => k - Math.floor(k))(Math.sin(no * 12.9898 + 4.1) * 43758.5453), r2 = (k => k - Math.floor(k))(Math.sin(no * 78.233 + 1.7) * 43758.5453), top = y - h * (on ? .94 + .12 * r : .50 + .16 * r), a = w / 2, q = g.createLinearGradient(x - a, 0, x + a, 0); g.save(); g.lineCap = 'round';
  for (const [t, c] of on ? [[0, '#a8875c'], [.30, '#fbf0d6'], [.62, '#e6cfa2'], [1, '#8a6a44']] : [[0, '#3a3735'], [.32, '#77726c'], [.65, '#5a5550'], [1, '#2c2a29']]) q.addColorStop(t, c); g.fillStyle = q; g.beginPath(); g.moveTo(x - a, y); g.lineTo(x - a, top + a * .3); g.quadraticCurveTo(x - a, top, x, top); g.quadraticCurveTo(x + a, top, x + a, top + a * .3); g.lineTo(x + a, y); g.closePath(); g.fill();
  /* drips, and the light that shines down into the wax */ for (const [e, l] of [[-1, .22 + .3 * r], [1, .14 + .34 * r2]]) { g.fillStyle = on ? (e < 0 ? '#f3e3bf' : '#c9a877') : '#6a655f'; g.beginPath(); g.ellipse(x + e * a * .82, top + (y - top) * l * .5, a * .34, (y - top) * l * .5 + a * .2, 0, 0, 7); g.fill(); }
  if (!on) { g.strokeStyle = 'rgba(190,196,210,.38)'; g.lineWidth = Math.max(1, w * .13); g.beginPath(); g.moveTo(x, top - h * .10); g.bezierCurveTo(x + a * 1.1, top - h * .30, x - a * 1.2, top - h * .48, x + a * .5, top - h * .78); g.stroke(); g.strokeStyle = '#141210'; g.lineWidth = Math.max(1.2, w * .18); g.beginPath(); g.moveTo(x, top); g.lineTo(x + a * .25, top - h * .11); g.stroke(); g.restore(); return; }
  { const k = g.createLinearGradient(0, top, 0, top + h * .5); k.addColorStop(0, 'rgba(255,170,70,.75)'); k.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = k; g.fillRect(x - a, top, w, h * .5); g.fillStyle = '#ffedb8'; g.beginPath(); g.ellipse(x, top + a * .16, a * .84, a * .28, 0, 0, 7); g.fill(); }
  const f = h * (.70 + .14 * r2), b = top - h * .05, lean = (r - .5) * a * .9, drop = (W_, H_, y0) => { g.beginPath(); g.moveTo(x + lean, b - f * H_); g.bezierCurveTo(x + lean * .6 + W_ * .55, b - f * H_ * .66, x + W_ * 1.18, b - f * .30, x + W_ * .62, b - f * y0); g.quadraticCurveTo(x, b + f * .05, x - W_ * .62, b - f * y0); g.bezierCurveTo(x - W_ * 1.18, b - f * .30, x + lean * .6 - W_ * .55, b - f * H_ * .66, x + lean, b - f * H_); g.fill(); };
  { const k = g.createRadialGradient(x, b - f * .42, 0, x, b - f * .42, f * .78); k.addColorStop(0, 'rgba(255,150,50,.55)'); k.addColorStop(.45, 'rgba(255,120,30,.20)'); k.addColorStop(1, 'rgba(255,100,20,0)'); g.fillStyle = k; g.fillRect(x - f * .8, b - f * 1.25, f * 1.6, f * 1.65); }
  { const k = g.createLinearGradient(0, b, 0, b - f); k.addColorStop(0, 'rgba(60,96,230,.85)'); k.addColorStop(.16, 'rgba(150,110,150,.85)'); k.addColorStop(.30, '#ff9a2c'); k.addColorStop(.70, '#ffb545'); k.addColorStop(1, 'rgba(255,110,24,.75)'); g.fillStyle = k; drop(a * .92, 1, .06); }
  { const k = g.createLinearGradient(0, b, 0, b - f * .84); k.addColorStop(.12, 'rgba(255,214,120,0)'); k.addColorStop(.38, '#fff6cf'); k.addColorStop(.75, '#ffeeb0'); k.addColorStop(1, 'rgba(255,200,90,.2)'); g.fillStyle = k; drop(a * .56, .82, .14); }
  g.strokeStyle = '#1a120c'; g.lineWidth = Math.max(1.2, w * .16); g.beginPath(); g.moveTo(x, top + a * .1); g.lineTo(x + lean * .12, b - f * .13); g.stroke(); g.restore();
};

/* ---------- Firs under snow, made of real shapes, for both games ----------
   A bough is a bent spine with twigs on both sides, and every twig carries teeth of needles. What lies on it is a cushion of its own:
   round on top, wider than it is thick, its rim a little above the twigs, dark and blue underneath. Nothing here is a card with
   holes, so nothing is painted twice. Two lists of corners come out of it, each made once:
     needles  position, normal, aD (its dye: the square root of half the colour; the fourth number is 1 for snow), uv, aC (the middle of the twig), aB
     snow     the same; aC is the place on the spine out of which the corner grows as snow falls
   aB: x how high the bough leaves the trunk, y the way it points (0..1), which is its own number as well,
       z how much snow must have fallen before some of it stays (-1: the dark inside), w how far out (0..1). uv: the needles' picture; for snow, how far along the bough and how far round it, unrolled, in units.
   lod: 2 close by, 1 a few steps off, 0 far, 3 farthest. PC only: nobody calls it on the lighter tiers. */
VR.firs = (() => {
  const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const dice = s => { s |= 0; const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return (a = 1, b) => b === undefined ? r() * a : a + r() * (b - a); };
  const h2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return mix(mix(h2(i, j), h2(i + 1, j), u), mix(h2(i, j + 1), h2(i + 1, j + 1), u), v); };

  /* a heap of corners */
  class Heap {
    constructor() { this.P = []; this.N = []; this.C = []; this.A = []; this.B = []; this.U = []; this.I = []; this.n = 0; this.b = [0, 0, 0, 0]; }
    v(x, y, z, nx, ny, nz, r, g, b, ax, ay, az, w, u = 0, v = 0) { this.P.push(x, y, z); this.N.push(nx, ny, nz); this.C.push(r, g, b); this.A.push(ax, ay, az); this.B.push(this.b[0], this.b[1], this.b[2], w); this.U.push(u, v); return this.n++; }
    t(a, b, c) { this.I.push(a, b, c); }
    /* snow: what the fourth number of the dye says. extra: more numbers for each corner, [name, list, size, normalised bytes?] */
    geo(snow = 0, extra) { const g = new THREE.BufferGeometry(), f = (k, a, s, T_ = Float32Array, nm) => g.setAttribute(k, new THREE.BufferAttribute(new T_(a), s, nm)), n = this.n, C = new Uint8Array(n * 4), Q = new Int8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { C[i * 4 + k] = cl(Math.sqrt(Math.max(this.C[i * 3 + k], 0) / 2)) * 255; } C[i * 4 + 3] = (this.S ? this.S[i] || 0 : snow) * 255; const x = this.N[i * 3], y = this.N[i * 3 + 1], z = this.N[i * 3 + 2], l = 127 / (Math.hypot(x, y, z) || 1); Q[i * 4] = x * l; Q[i * 4 + 1] = y * l; Q[i * 4 + 2] = z * l; }
      f('position', this.P, 3); g.setAttribute('normal', new THREE.BufferAttribute(Q, 4, true)); g.setAttribute('aD', new THREE.BufferAttribute(C, 4, true)); f('aC', this.A, 3); f('aB', this.B, 4); f('uv', this.U, 2); if (extra) for (const [k, a, z, b] of extra) f(k, a, z, b ? Uint8Array : Float32Array, !!b); g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(this.I) : new Uint32Array(this.I), 1)); g.computeBoundingSphere(); return g; }
    get tris() { return this.I.length / 3; }
    /* everything of another heap, as snow or not, moved by x y z */
    take(h, snow = 0, x = 0, y = 0, z = 0) { const n0 = this.n; this.S = this.S || new Array(n0).fill(0); for (let i = 0; i < h.n; i++) { const a = i * 3, b = i * 4; this.P.push(h.P[a] + x, h.P[a + 1] + y, h.P[a + 2] + z); this.N.push(h.N[a], h.N[a + 1], h.N[a + 2]); this.C.push(h.C[a], h.C[a + 1], h.C[a + 2]); this.A.push(h.A[a] + x, h.A[a + 1] + y, h.A[a + 2] + z); this.B.push(h.B[b], h.B[b + 1], h.B[b + 2], h.B[b + 3]); this.U.push(h.U[i * 2], h.U[i * 2 + 1]); this.S.push(snow); } for (let i = 0; i < h.I.length; i++) this.I.push(h.I[i] + n0); this.n += h.n; return this; }
  }
  /* the spine of a bough. o: y a L rise droop bend */
  const spine = (o, v, out) => { const L = o.L, r = L * v * (1 - .04 * v * v), h = L * (o.rise * v - o.droop * v * v + o.droop * .16 * v * v * v * v), s = o.bend * L * v * v, c = Math.cos(o.a), n = Math.sin(o.a); out[0] = c * r - n * s; out[1] = o.y + h; out[2] = n * r + c * s; return out; };
  /* how wide the spray is along its spine, 0..1 */
  const wide = v => v < .40 ? mix(.30, 1, ss(-.05, .40, v)) : mix(1, .16, Math.pow((v - .40) / .60, 1.2));
  const _p = [0, 0, 0], _q = [0, 0, 0];
  /* place, forward, side and up at v */
  const frame = (o, v, F) => { spine(o, v, _p); const e = .02; spine(o, v + e, _q); let x = _q[0] - _p[0], y = _q[1] - _p[1], z = _q[2] - _p[2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; let sx = -z, sz = x; const q = Math.hypot(sx, sz) || 1; sx /= q; sz /= q; F.p = [_p[0], _p[1], _p[2]]; F.t = [x, y, z]; F.s = [sx, 0, sz]; F.u = [-sz * y, sz * x - sx * z, sx * y]; return F; };

  /* --- the needles of one bough --- */
  const GREEN = [.036, .082, .042], YOUNG = [.135, .215, .068];
  /* where its twigs leave the spine: in pairs, longer in the middle, each hanging a little */
  function pairs(o, n) { const r = o.r, hw = o.hw * o.L, L = []; for (let i = 0; i < n; i++) { const v = .15 + .74 * (i + .5 + r(-.16, .16)) / n; L.push([-1, 1].map(e => { const an = mix(1.0, .66, v) + r(-.10, .10); return { e, v: v + r(-.012, .012), an, l: hw * wide(v) / Math.sin(an) * r(.84, 1.14), dn: r(.02, .14), hang: r(.10, .30) }; })); } return L; }
  function needles(H, o, lod) {
    const r = o.r, L = o.L, tone = r(.82, 1.18), warm = r(), k = o.k; H.b[0] = o.y; H.b[1] = o.id; H.b[2] = 0;
    /* one twig: from a point along a direction, hanging a little. Its teeth stand left, right and below */
    const twig = (p, d, s, u, l, w, m, hang, out0, young) => {
      const at = (t, q) => { q[0] = p[0] + d[0] * l * t; q[1] = p[1] + d[1] * l * t - hang * l * t * t; q[2] = p[2] + d[2] * l * t; return q; }, A = [0, 0, 0], B = [0, 0, 0], E = [0, 0, 0], out = t => cl(out0 + t * .30);
      const col = (t, e) => { const y = young * ss(.62, 1, t) * e, g = tone * k * mix(.62, 1.12, out(t)) * (e > .5 ? 1.22 : .74); return [mix(GREEN[0] * mix(.8, 1.35, warm), YOUNG[0], y) * g, mix(GREEN[1], YOUNG[1], y) * g, mix(GREEN[2], YOUNG[2], y) * g]; };
      const uv0 = r(), uv1 = r(), up = [u[0] + d[0] * .15, u[1], u[2] + d[2] * .15], mid = (q, t) => H.v(q[0], q[1], q[2], up[0], up[1], up[2], ...col(t, 0), q[0], q[1], q[2], out(t), uv0, uv1 + t * l); let i0 = mid(at(0, A), 0);
      for (let j = 0; j < m; j++) { const t0 = j / m, t1 = (j + 1) / m, ww = w * mix(1, .60, t0) * r(.86, 1.16), c1 = col(t1, 1); at(Math.min(1.06, t0 + (j === m - 1 ? 1.14 : 1.55) / m), E); const ax = [E[0], E[1], E[2]], i1 = mid(at(t1, B), t1);
        for (const e of [-1, 1]) { const x = ax[0] + s[0] * ww * e - u[0] * ww * .30, y = ax[1] + s[1] * ww * e - u[1] * ww * .30, z = ax[2] + s[2] * ww * e - u[2] * ww * .30, i2 = H.v(x, y, z, u[0] * .72 + s[0] * e * .7, u[1] * .72 + s[1] * e * .7, u[2] * .72 + s[2] * e * .7, ...c1, ax[0], ax[1], ax[2], out(t1), uv0 + ww * 2.4 * e, uv1 + t1 * l); e > 0 ? H.t(i1, i0, i2) : H.t(i0, i1, i2); }
        if (lod.fringe && w > .03) { const e = r(-.5, .5), h = ww * r(.75, 1.2), i2 = H.v(ax[0] + s[0] * h * e, ax[1] - h, ax[2] + s[2] * h * e, d[0] * .4 + s[0] * e, .15, d[2] * .4 + s[2] * e, c1[0] * .62, c1[1] * .62, c1[2] * .62, ax[0], ax[1], ax[2], out(t1), uv0 + .13, uv1 + t1 * l); H.t(i0, i1, i2); }
        i0 = i1; }
    };
    /* the spine itself */
    { const m = lod.along; let pv = null; for (let j = 0; j <= m; j++) { const v = mix(.10, 1, j / m), G = frame(o, v, {}); if (pv && j > 1) { const d = [G.p[0] - pv.p[0], G.p[1] - pv.p[1], G.p[2] - pv.p[2]], l = Math.hypot(...d); twig(pv.p, d.map(q => q / l), pv.s, pv.u, l, lod.w * mix(.92, 1.05, v), j === m ? 2 : 1, 0, v, j === m ? 1 : 0); } pv = G; } }
    for (const pr of o.pairs) for (const q of pr) { const G = frame(o, q.v, {}), c = Math.cos(q.an), s = Math.sin(q.an) * q.e; if (q.l < .03) continue; const d = [G.t[0] * c + G.s[0] * s, G.t[1] * c - q.dn, G.t[2] * c + G.s[2] * s], w = Math.hypot(...d); d[0] /= w; d[1] /= w; d[2] /= w; const sl = Math.hypot(d[0], d[2]) || 1; twig(G.p, d, [-d[2] / sl, 0, d[0] / sl], G.u, q.l, lod.w, Math.max(1, Math.round(q.l / lod.tooth)), q.hang, q.v * .72, r() < .8 ? r(.3, 1) : 0); }
  }

  /* the same bough for eyes a step or two away: on every twig two narrow strips, crossed, that carry a painted brush of needles (sprig()). They are
     no wider than the needles are long, so hardly anything see-through is painted */
  const SPRIG = .40, REACH = .043;
  function brush(H, o, light) {
    const r = o.r, L = o.L, tone = r(.82, 1.18), warm = r(), k = o.k; H.b[0] = o.y; H.b[1] = o.id; H.b[2] = 0;
    /* one strip. fold: 6 corners with a ridge along the middle, else 4 and flat. cross: a second one, upright, so that it is no line from the side */
    const strip = (p, d, s, u, l, w, hang, out0, young, fold, cross) => {
      const at = t => [p[0] + d[0] * l * t, p[1] + d[1] * l * t - hang * l * t * t, p[2] + d[2] * l * t], g = tone * k * r(.88, 1.12), v0 = 1 - Math.min(1, l / SPRIG), dye = (t, e) => { const y = young * t, q = g * mix(.62, 1.18, cl(out0 + t * .3)) * e; return [mix(GREEN[0] * mix(.8, 1.35, warm), YOUNG[0], y) * q, mix(GREEN[1], YOUNG[1], y) * q, mix(GREEN[2], YOUNG[2], y) * q]; };
      const lay = (a, b, es, W, drop, lean) => [0, 1].map(t => { const q = at(t * 1.02); return es.map(e => H.v(q[0] + a[0] * W * e - (e ? b[0] * W * drop : 0), q[1] + a[1] * W * e - (e ? b[1] * W * drop : 0), q[2] + a[2] * W * e - (e ? b[2] * W * drop : 0), u[0] * .7 + a[0] * e * lean, u[1] * .7 + a[1] * e * lean, u[2] * .7 + a[2] * e * lean, ...dye(t, e ? 1.12 : .85), q[0], q[1], q[2], cl(out0 + t * .3), .5 + e * .5, t ? 1 : v0)); }), join = ([a, b]) => { for (let i = 0; i + 1 < a.length; i++) { H.t(a[i + 1], a[i], b[i]); H.t(a[i + 1], b[i], b[i + 1]); } };
      join(lay(s, u, fold ? [-1, 0, 1] : [-1, 1], w, fold ? .22 : 0, .8)); if (cross) join(lay(u, s, [-1, 1], w * .82, 0, .5)); };
    /* the spine: strips, and its wood */
    { const m = light ? 2 : 3; let pv = null; for (let j = 0; j <= m; j++) { const v = mix(.02, 1, j / m), G = frame(o, v, {}); if (pv) { const d = [G.p[0] - pv.p[0], G.p[1] - pv.p[1], G.p[2] - pv.p[2]], l = Math.hypot(...d); strip(pv.p, d.map(q => q / l), pv.s, pv.u, l, j === 1 ? REACH * .5 : REACH, 0, v, j === m ? 1 : 0, 1, !light); } pv = G; } }
    if (!light) { let pv = null; for (const v of [.02, .42, .92]) { const G = frame(o, v, {}), R_ = mix(.014, .005, v) * (.4 + L * .4), ro = []; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, c = Math.cos(a), n = Math.sin(a), nx = G.s[0] * c + G.u[0] * n, ny = G.s[1] * c + G.u[1] * n, nz = G.s[2] * c + G.u[2] * n; ro.push(H.v(G.p[0] + nx * R_, G.p[1] + ny * R_, G.p[2] + nz * R_, nx, ny, nz, .075, .045, .026, G.p[0], G.p[1], G.p[2], v, .5, .3)); } if (pv) for (let i = 0; i < 3; i++) { const e = (i + 1) % 3; H.t(pv[i], pv[e], ro[i]); H.t(pv[e], ro[e], ro[i]); } pv = ro; } }
    for (const pr of o.pairs) for (const q of pr) { const G = frame(o, q.v, {}), c = Math.cos(q.an), s = Math.sin(q.an) * q.e; if (q.l < .03) continue; const d = [G.t[0] * c + G.s[0] * s, G.t[1] * c - q.dn, G.t[2] * c + G.s[2] * s], w = Math.hypot(...d); d[0] /= w; d[1] /= w; d[2] /= w; const sl = Math.hypot(d[0], d[2]) || 1, sd = [-d[2] / sl, 0, d[0] / sl]; strip(G.p, d, sd, G.u, q.l * 1.04, REACH * r(.9, 1.1), q.hang, q.v * .72, r() < .8 ? r(.3, 1) : 0, 1, !light);
      /* small side shoots on the long ones, and some that hang */
      if (q.l > .20) { const n = light ? 1 : q.l > .42 ? 4 : 3; for (let i = 0; i < n; i++) { const t = .22 + .66 * (i + r(.2, .8)) / n, e = i % 2 ? 1 : -1, p = [G.p[0] + d[0] * q.l * t, G.p[1] + d[1] * q.l * t - q.hang * q.l * t * t, G.p[2] + d[2] * q.l * t], dw = r(.10, .55), d2 = [d[0] * .74 + sd[0] * e * .66, d[1] * .74 - dw, d[2] * .74 + sd[2] * e * .66], z = Math.hypot(...d2), z2 = Math.hypot(d2[0], d2[2]) || 1; strip(p, d2.map(c => c / z), [-d2[2] / z2, 0, d2[0] / z2], G.u, q.l * r(.24, .38) * (1.25 - t * .6), REACH * .86, .2, q.v * .72 + t * .2, r() < .7 ? r(.4, 1) : 0, 0, 0); } } }
    /* tips that poke through the snow: two narrow strips, crossed, as light as what lies round them */
    H.b[2] = o.thr; if (o.pokes) for (const [p, d, l, v] of o.pokes) { const z = Math.hypot(d[0], d[2]) || 1, a = [-d[2] / z, 0, d[0] / z], u = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]], g = tone * r(1.2, 1.7), C = [0, 1, 2].map(c => mix(GREEN[c], YOUNG[c], .55) * g); for (const q of [a, u]) { const i = [0, 1].map(t => [-1, 1].map(e => H.v(p[0] + d[0] * l * t + q[0] * REACH * .62 * e, p[1] + d[1] * l * t + q[1] * REACH * .62 * e, p[2] + d[2] * l * t + q[2] * REACH * .62 * e, d[0] * .3, 1, d[2] * .3, C[0], C[1], C[2], p[0], p[1], p[2], cl(v), .5 + e * .5, t ? 1 : 1 - l / SPRIG))); H.t(i[0][1], i[0][0], i[1][0]); H.t(i[0][1], i[1][0], i[1][1]); } }
  }

  /* --- the cushion of one bough. q: how much lies on it, v0 v1: from where to where. It lies along the twigs: a ridge over each pair, a dip
     between them, so its rim has fingers and the needles look out between them --- */
  const SKY = [.86, .905, 1.0], RIM = [.60, .69, .93], LOW = [.155, .205, .385];
  function cushion(H, o, lod, q, v0 = .08, v1 = 1.02) {
    if (lod.soft && o.pairs) return bolster(H, o, lod, q, v0, v1);
    const r = o.r, L = o.L, I = lod.round, th0 = q * (.050 + .080 * L), sd = r(90), tone = r(.95, 1.04), base = H.n, R_ = []; H.b[0] = o.y; H.b[1] = o.id; H.b[2] = o.thr;
    /* the rows: v, and for each side the reach sideways, the lean forward, how the twig hangs there, how thick it is at the rim */
    const side = (p, k, g) => ({ w: p.l * Math.sin(p.an) * k, f: p.l * Math.cos(p.an) * k * g, dn: p.dn * p.l * k, h: p.hang * p.l * k * k }), P = o.pairs.filter(p => p[0].v > v0 - .02 && p[0].v < v1 - .04), dip = lod.dip;
    R_.push({ v: v0, k: 0, s: [0, 1].map(() => ({ w: .02, f: 0, dn: 0, h: 0 })), t: .3, rim: 1 });
    P.forEach((p, i) => { const a = i ? P[i - 1] : null, z = o.pairs.length > 1 ? i / Math.max(1, P.length - 1) : 1; if (a || lod.rim) { const m = a ? (a[0].v + p[0].v) / 2 : (v0 + p[0].v) / 2; R_.push({ v: m, k: 1, s: [0, 1].map(e => { const dp = dip * r(.86, 1.30), A = side(p[e], dp, .62); if (a) { const B = side(a[e], dp, .62); for (const c in A) A[c] = (A[c] + B[c]) / 2; } else for (const c in A) A[c] *= .8; return A; }), t: a ? .93 : .72, rim: .66 }); }
      const b_ = lod.blunt * .74 / o.pairs.length * L, sd2 = [0, 1].map(e => side(p[e], (r() < .13 ? r(.35, .6) : r(.74, .90)) * (lod.reach || 1), .92)), t2 = r(.92, 1.12) * mix(.92, 1.06, z), dv = b_ / L, arm = (o_, cut, rim) => R_.push({ v: p[0].v + o_ * dv, k: 1, s: sd2.map(q => { const w = Math.max(q.w - b_ * cut, q.w * .5); return { ...q, w, f: q.f * w / (q.w || 1) }; }), t: t2, rim }); if (dv) { arm(-1, lod.smooth ? .55 : .25, .94); if (lod.smooth) arm(-.05, 0, .98); arm(1, lod.smooth ? .75 : .45, .94); } else R_.push({ v: p[0].v, k: 1, s: sd2, t: t2, rim: 1 }); });
    { const w = o.hw * L * .30, e = Math.min(1, v1); if (v1 > .9) { R_.push({ v: e - .075, k: 1, s: [0, 1].map(() => ({ w: w * r(.75, 1.05), f: w * .25, dn: w * .10, h: w * .10 })), t: .92, rim: .9 }); R_.push({ v: e - .005, k: 1, s: [0, 1].map(() => ({ w: w * .62, f: 0, dn: w * .06, h: 0 })), t: .66, rim: 1 }); } R_.push({ v: v1 + (v1 > .9 ? .022 : .02), k: 0, s: [0, 1].map(() => ({ w: .015, f: 0, dn: 0, h: 0 })), t: .3, rim: 1 }); }
    let S = R_.map(R => { const G = frame(o, R.v, {}), T_ = th0 * R.t * (R.k ? mix(.74, 1.22, vn(R.v * 4.3 * (.6 + L * .4) + sd, sd * 1.7)) : .34), row = [];
      for (let i = 0; i < I; i++) { const a = I & 1 ? i / I * TAU - TAU / 4 : (i + .5) / I * TAU, c = Math.cos(a), s = Math.sin(a), Q = R.s[c > 0 ? 1 : 0], t = Math.pow(Math.abs(c), lod.square || .74), x = (c > 0 ? 1 : -1) * t * Q.w, up = s > 0, lump = .86 + .30 * vn(R.v * 9 + sd, c * 1.7 + 9), y = up ? T_ * (.22 + .78 * Math.pow(s, .70) * lump * mix(1, R.rim, t)) : T_ * (.22 - .30 * Math.pow(-s, .7)), sag = -Q.dn * t - Q.h * t * t + (lod.up || .016), fw = Q.f * t;
        const cx = G.p[0] + G.t[0] * fw + G.s[0] * x, cy = G.p[1] + G.t[1] * fw + sag, cz = G.p[2] + G.t[2] * fw + G.s[2] * x; row.push([cx + G.u[0] * y, cy + G.u[1] * y, cz + G.u[2] * y, s, R.v, G.p[0], G.p[1] - .012, G.p[2], R.rim * (R.k ? 1 : .9), y]); } return row; });
    if (lod.smooth) { const Q = [S[0]]; for (let j = 0; j + 1 < S.length; j++) for (const f of j ? j + 2 < S.length ? [.25, .75] : [.3] : [.7]) Q.push(S[j].map((p, i) => p.map((v, c) => mix(v, S[j + 1][i][c], f)))); Q.push(S[S.length - 1]); S = Q; }
    const J = S.length - 1, at = (j, i) => S[cl(j, 0, J)][(i + I) % I];
    for (let j = 0; j <= J; j++) for (let i = 0; i < I; i++) { const p = at(j, i), a = at(j + 1, i), b = at(j - 1, i), c = at(j, i + 1), d = at(j, i - 1), ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], wx = c[0] - d[0], wy = c[1] - d[1], wz = c[2] - d[2]; let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.hypot(nx, ny, nz); if (!j || j === J || l < 1e-9) { const e = j ? .8 : -.8, c1 = Math.cos(o.a), s1 = Math.sin(o.a); nx = nx / (l || 1) * .6 + c1 * e; ny = ny / (l || 1) * .6 + .15; nz = nz / (l || 1) * .6 + s1 * e; l = Math.hypot(nx, ny, nz); } nx /= l; ny /= l; nz /= l;
      const s = p[3], k = tone * mix(.70, 1, ss(.05, .42, p[4])) * mix(.80, 1, p[8]), t = s > 0 ? ss(0, .60, s) : 0, w = s < 0 ? ss(0, .55, -s) : 0, C = [0, 1, 2].map(e => mix(mix(RIM[e], SKY[e], t), LOW[e], w) * k); H.v(p[0], p[1], p[2], nx, ny, nz, C[0], C[1], C[2], p[5], p[6], p[7], cl(p[4]), p[9]); }
    for (let j = 0; j < J; j++) for (let i = 0; i < I; i++) { const a = base + j * I + i, b = base + j * I + (i + 1) % I, c = a + I, d = b + I; if (j) H.t(a, c, b); if (j < J - 1) H.t(b, c, d); }
  }
  /* The same cushion as one soft body. Not a mesh that is bent, but a formula: for a place v along the bough and a way a round it, where the skin of
     the snow is. Over every twig lies a lobe, broad and round like a cloud's; where two meet there is a soft fold. The lip hangs over the edge of the bough,
     lowest under the lobes, and both ends are round. How steep it is comes from the formula as well, not from its triangles: so it looks round even where
     only few are spent on it. Close by there are dents as well, each with a shoot that pokes through (o.pokes: from where, which way, how long).
     lod.soft: [corners round it, rows along a long bough], lod.fold: how deep the folds are, 1 if not said */
  function bolster(H, o, lod, q, v0, v1) {
    const r = o.r, L = o.L, sd = r(90), tone = r(.95, 1.04), n = o.pairs.length, [ring, most] = lod.soft, fine = ring > 8, rows = Math.max(ring > 7 ? 8 : 5, Math.round(most * cl(.34 + .50 * L * (v1 - v0), .3, 1))), th0 = q * (.056 + .096 * L), reach = lod.reach || 1, base = H.n, hw = o.hw * L; H.b[0] = o.y; H.b[1] = o.id; H.b[2] = o.thr;
    /* its lobes: for each side, where on the spine, how far out, how broad (R), how the twig under it leans and hangs */
    const gap = .74 / n, S = [0, 1].map(e => o.pairs.map(p => { const t = p[e], k = (r() < .13 ? r(.38, .58) : r(.70, .92)) * reach, f = t.l * Math.cos(t.an) * k; return { v: t.v + f * .60 / L, w: t.l * Math.sin(t.an) * k + .012, R: gap * r(.80, .98), f: f * .32, dn: t.dn * t.l * k, h: t.hang * t.l * k * k }; })), sg = .66 * gap, lean = r(.8, 1.2), end = r(.8, 1.15);
    const D = [], F = {}, r1 = Math.min(.18 * end, (v1 - v0) * L * .42), at = (v, a) => {
      const c = Math.cos(a), z = Math.sin(a), e = c > 0 ? 1 : 0; let W = Math.pow(hw * (.34 * wide(cl(v)) + .15 * ss(.45, 1, v) + .14 * (1 - ss(.12, .42, v))), 6), M = 0, G = 1e-6, f = 0, dn = 0, h = 0;
      for (const b of S[e]) { const d = v - b.v, g = Math.exp(-d * d / sg / sg), l = Math.max(0, 1 - Math.pow(Math.abs(d) / b.R, 2.4)); W += Math.pow(b.w * l, 6); M += Math.pow(l, 5); G += g; f += g * b.f; dn += g * b.dn; h += g * b.h; }
      W = Math.pow(W, 1 / 6) * (.80 + .22 * vn(v * L * 3.1 + sd, e * 7.7 + 3) + .16 * vn(v * L * 6.7 + sd, e * 5.1 + 8)); M = 1 - (1 - ss(.66, 1.02, Math.pow(M, 1 / 5))) * (lod.fold || 1); W *= .90 + .10 * M; f /= G; dn /= G; h /= G;
      /* both ends run out round: a quarter of an ellipse */ const u = cl(Math.min((v - v0) * L / (r1 * .9), (v1 - v) * L / r1)), cap = Math.sqrt(Math.max(0, 1 - (1 - u) * (1 - u))), T0 = th0 * (.80 + .42 * vn(v * 3.1 * (.6 + L * .4) + sd, sd * 1.7)) * (.76 + .32 * Math.sin(Math.PI * cl((v - v0) / (v1 - v0)))), T_ = T0 * cap; W = W * cap + .004;
      const t = Math.pow(Math.abs(c), .90), X = (c > 0 ? 1 : -1) * t * W, fold = 1 - .40 * (1 - M) * ss(.10, .75, t), lump = (.72 + .40 * vn(v * L * 3.6 + sd, c * 1.9 + 9) + .24 * vn(v * L * 7.3 + sd, c * 3.3 + 21)) * fold; let y = z > 0 ? T_ * (.20 + .84 * Math.pow(z, .86) * lump) : T_ * (.20 - .40 * Math.pow(-z, .86)), dent = 0; if (z > 0) for (const d of D) { const p = (v - d[0]) * L / d[2], x = (X - d[1]) / d[2], k = p * p + x * x; if (k < 9) dent += Math.exp(-k); } y *= 1 - .42 * Math.min(1, dent);
      const lip = T_ * (.08 + .58 * M) * ss(.45, 1.02, t) + (v * 2 > v0 + v1 ? T0 * .62 * (1 - u) * (1 - u) : 0) /* its nose hangs over the end of the bough as its sides do */, sag = (lod.up || .016) - (dn * t + h * t * t) * Math.pow(cap, .4) - lip;
      frame(o, v, F); const fw = f * t * lean; return [F.p[0] + F.t[0] * fw + F.s[0] * X + F.u[0] * y, F.p[1] + F.t[1] * fw + F.u[1] * y + sag, F.p[2] + F.t[2] * fw + F.s[2] * X + F.u[2] * y, F.p[0], F.p[1] - .012, F.p[2], y, W, fold * (1 - .5 * Math.min(1, dent)), v * L + fw, X, th0 * 1.02 - y - sag, u]; };
    if (fine) { o.pokes = []; for (let i = 0, m = Math.round(1 + 1.6 * L); i < m; i++) { const e = r() < .5 ? 0 : 1, b = S[e][r(n) | 0], v = b.v + r(-.4, .4) * gap, s = r(.30, .86); if (v < v0 + .12 || v > v1 - .10) continue; const x = b.w * s * (e ? 1 : -1) * .92, p = at(v, Math.acos((e ? 1 : -1) * Math.min(.95, Math.pow(s * .92, 1 / .90)))), l = .05 + r(.03, .055), d = [F.u[0] * .5 + F.s[0] * x * 1.6 + F.t[0] * .5, F.u[1] * .5 + F.t[1] * .3, F.u[2] * .5 + F.s[2] * x * 1.6 + F.t[2] * .5], g = Math.hypot(...d); D.push([v, x, r(.075, .115)]); o.pokes.push([p.slice(0, 3).map((c, k) => c - d[k] / g * .05), d.map(c => c / g), l, v]); } }
    /* round it: most corners on top and at the lip, few below, where it is dark */
    const A = (() => { const dn = ring > 11 ? 4 : ring > 7 ? 3 : 2, up = ring - dn, e = ring > 7 ? .10 : .30, l = dn > 3 ? [-1.0, -.36] : [dn > 2 ? -.45 : -.70]; for (let i = 0; i < up; i++) l.push(e + (Math.PI - 2 * e) * i / (up - 1)); if (dn > 3) l.push(Math.PI + .36, Math.PI + 1.0); else { l.push(Math.PI - l[0]); if (dn > 2) l.push(Math.PI * 1.5); } return l; })();
    /* along it: closer together where it runs out */
    const V_ = []; for (let j = 0; j <= rows; j++) { const f = j / rows; V_.push(v0 + (v1 - v0) * (f - Math.sin(f * TAU) * (fine ? .062 : .07))); } const ev = fine ? .020 : .35 * (v1 - v0) / rows, ea = fine ? .10 : .32;
    V_.forEach((v, j) => { A.forEach(a => { const p = at(v, a), z = Math.sin(a), edge = !j || j === rows, vq = edge ? (j ? v1 - ev : v0 + ev) : v, b = at(Math.max(v - ev, v0), a), c = at(Math.min(v + ev, v1), a), d = at(vq, a - ea), g = at(vq, a + ea), ux = c[0] - b[0], uy = c[1] - b[1], uz = c[2] - b[2], wx = g[0] - d[0], wy = g[1] - d[1], wz = g[2] - d[2]; let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.hypot(nx, ny, nz);
      if (edge || l < 1e-9) { const e = j ? .8 : -.8, c1 = Math.cos(o.a), s1 = Math.sin(o.a); nx = nx / (l || 1) * .6 + c1 * e; ny = ny / (l || 1) * .6 + .15; nz = nz / (l || 1) * .6 + s1 * e; l = Math.hypot(nx, ny, nz); } nx /= l; ny /= l; nz /= l;
      /* the grain lies over it like a cloth: seen from above, and what goes down is folded out to the side, at the ends to the front. So nothing smears */
      const c0 = Math.cos(a), sg_ = c0 < 0 ? -1 : 1, gx = z < 0 ? sg_ * (2 * p[7] - Math.abs(p[10])) : p[10] /* under the lip it goes on outwards */, gs = (z < 0 ? sg_ * .83 : c0 / (Math.abs(c0) + .2)) * p[12] * p[11] * 1.1, gt = (1 - p[12]) * (j * 2 > rows ? 1 : -1) * p[11];
      /* it is lit by the sky from above; under its lip and in the folds it is blue */
      const k = tone * mix(.74, 1, ss(.05, .42, v)) * mix(.80, 1, ss(.55, .97, p[8])), t = z > 0 ? ss(0, .55, z) : 0, w = z < 0 ? ss(0, .80, -z) * mix(.25, 1, p[12]) : 0, C = [0, 1, 2].map(e => mix(mix(RIM[e], SKY[e], t), LOW[e], w) * k); H.v(p[0], p[1], p[2], nx, ny, nz, C[0], C[1], C[2], p[3], p[4], p[5], cl(v), p[9] + gt, gx + gs); }); });
    for (let j = 0; j < rows; j++) for (let i = 0; i < ring; i++) { const a = base + j * ring + i, b = base + j * ring + (i + 1) % ring, c = a + ring, d = b + ring; H.t(a, c, b); H.t(b, c, d); }
  }
  /* a bough from afar: a folded leaf of needles, and on it a petal of snow with a ridge; fine: the snow has a crown as well. 4 or 6 triangles */
  function petal(N, W, o, q, fine) { const r = o.r, hw = o.hw * o.L, k = o.k * r(.85, 1.15), th = q * (.06 + .09 * o.L), G = [.10, .58, 1.0].map(v => frame(o, v, {})); for (const B of [N, W]) { B.b[0] = o.y; B.b[1] = o.id; B.b[2] = B === W ? o.thr : 0; }
    const at = (B, g, x, y, n, c, w) => B.v(g.p[0] + g.s[0] * x, g.p[1] + y, g.p[2] + g.s[2] * x, n[0], n[1], n[2], c[0], c[1], c[2], g.p[0], g.p[1], g.p[2], w), up = g => g.u, side = (g, e) => [g.u[0] * .35 + g.s[0] * e, .35, g.u[2] * .35 + g.s[2] * e], out = g => [g.t[0] * .8, .55, g.t[2] * .8], gr = z => [GREEN[0] * k * z, GREEN[1] * k * z, GREEN[2] * k * z], sn = t => [0, 1, 2].map(e => mix(RIM[e], SKY[e], t)), [A, M, Z] = G, wl = hw * r(1.0, 1.25), wr = hw * r(1.0, 1.25);
    { const i = at(N, A, 0, -.02, up(A), gr(.7), 0), l = at(N, M, -wl, -.36 * wl - .05, side(M, -1), gr(1.3), .5), e = at(N, M, wr, -.36 * wr - .05, side(M, 1), gr(1.3), .5), z = at(N, Z, 0, -.05, out(Z), gr(1.45), 1); N.t(z, i, e); N.t(i, z, l); }
    if (q > .1) { const F = frame(o, .92, {}), i = at(W, A, 0, th * .55, up(A), sn(.55).map(v => v * .72), .1), l = at(W, M, -wl * .84, -.32 * wl + th * .12, side(M, -1), sn(.05), .5), e = at(W, M, wr * .84, -.32 * wr + th * .12, side(M, 1), sn(.05), .5), z = at(W, F, 0, th * .22, out(F), sn(.35), .9); if (fine) { const c = at(W, M, 0, th * 1.05, up(M), sn(1), .5); W.t(c, i, e); W.t(z, c, e); W.t(i, c, l); W.t(c, z, l); } else { W.t(z, i, e); W.t(i, z, l); } } }
  /* a bough from some way off, needles and snow in one sheet: four triangles round its crown, five corners. The fourth number of the dye says how white a
     corner is; the edge of the snow runs where it passes one half, and what is seen from below is needles. aC: where the corner lies without snow */
  function leaf(H, o, q) { const r = o.r, hw = o.hw * o.L, k = o.k * r(.85, 1.15), th = q * (.07 + .10 * o.L), F = v => frame(o, v, { v }), A = F(.06), M = F(r(.50, .60)), Z = F(1.0), wl = hw * r(.92, 1.25), wr = hw * r(.92, 1.25); H.b[0] = o.y; H.b[1] = o.id; H.b[2] = o.thr;
    const at = (g, x, y, up, sd, fw, d, dy, w, sn) => { while (H.S.length < H.n) H.S.push(0); H.S.push(sn); const X = g.p[0] + g.s[0] * x, Y = g.p[1] + y, Z_ = g.p[2] + g.s[2] * x; return H.v(X, Y, Z_, g.s[0] * sd + g.t[0] * fw, up, g.s[2] * sd + g.t[2] * fw, GREEN[0] * k * d, GREEN[1] * k * d, GREEN[2] * k * d, X, Y - dy, Z_, w, uv + x * 2.4, g.v * o.L); }, uv = r();
    const a = at(A, 0, th * .3, 1, 0, .1, .55, th * .3, .02, q ? .78 : 0), l = at(M, -wl, -.40 * wl - .03, .42, -.9, .1, 1.15, 0, .55, q ? .16 : 0), e = at(M, wr, -.40 * wr - .03, .42, .9, .1, 1.15, 0, .55, q ? .16 : 0), z = at(Z, 0, -.03 + th * .15, .5, 0, .85, 1.45, th * .15, .95, q ? .36 : 0), c = at(M, 0, th * 1.1, .95, 0, .25, 1, th * 1.1, .5, q ? 1 : .16); H.t(c, a, e); H.t(z, c, e); H.t(a, c, l); H.t(c, z, l); }
  /* a tree from far off: storeys, each one star of boughs in one piece. Every bough has a tip and a crown and shares the dips beside it with its
     neighbours: four triangles for three corners. White and green as in the leaf */
  function stars(H, s, lod) {
    const r = dice((s.seed || 1) * 17 + lod.star), h = s.h, low = s.low === undefined ? .13 : s.low, M = lod.star, load = s.load || 1; let az = r(TAU); H.S = [];
    const put = (x, y, z, nx, ny, nz, g, dy, w, sn) => { H.S.push(sn); return H.v(x, y, z, nx, ny, nz, GREEN[0] * g, GREEN[1] * g, GREEN[2] * g, x, y - dy, z, w); };
    for (let t = 0; t < M; t++) { const f = t / (M - 1), n = Math.max(3, Math.round(mix(lod.full, 3, Math.pow(f, .9)))), y0 = h * mix(low + .065, .925, f), gap = h * .76 / M, k = mix(.80, 1.12, f), L0 = h * mix(s.w, .058, Math.pow(f, .86)) * lod.wide; az += 2.4;
      H.b = [y0, r(), .1, 0]; const c = put(0, t === M - 1 ? h * 1.03 : y0 + gap * .62, 0, 0, 1, 0, .45 * k, 0, 0, t === M - 1 ? .7 : .62), B = []; for (let i = 0; i < n; i++) B.push({ a: az + (i + r(-.24, .24)) / n * TAU, L: L0 * r(.78, 1.12) * (t ? 1 : r(.86, 1)), rise: mix(r(.02, .14), r(.4, .7), ss(.80, 1, f)), droop: mix(r(.46, .74), r(.2, .36), ss(.62, 1, f)), th: r(.75, 1.3) * load * (r() < (s.bare === undefined ? .1 : s.bare) ? 0 : 1), dy: r(-.34, .34) * gap });
      const S = B.map((b, i) => { const e = B[(i + 1) % n], da = ((e.a - b.a) % TAU + TAU) % TAU, a = b.a + da * r(.42, .58), L = Math.min(b.L, e.L) * r(.58, .78), y = y0 + (b.dy + e.dy) / 2 - L * (.30 + .16 * da) - .03; H.b = [y0, r(), .3, 0]; return put(Math.cos(a) * L, y, Math.sin(a) * L, Math.cos(a) * .9, .42, Math.sin(a) * .9, .60 * k, 0, .45, .10); });
      B.forEach((b, i) => { const ca = Math.cos(b.a), sa = Math.sin(b.a), th = b.th * (.055 + .085 * b.L), y = v => y0 + b.dy + b.L * (b.rise * v - b.droop * v * v * .86), l = S[(i + n - 1) % n], e = S[i], id = r(), v = r(.50, .62), q = b.L * v; H.b = [y0, id, r(.02, .34), 0]; const m = put(ca * q, y(v) + th, sa * q, ca * .5, .86, sa * .5, 1.0 * k, th, .55, b.th ? 1 : .22), z = put(ca * b.L, y(1) + th * .25, sa * b.L, ca * .85, .5, sa * .85, 1.45 * k, th * .25, .95, b.th ? .40 : .08); H.t(c, e, m); H.t(c, m, l); H.t(m, e, z); H.t(m, z, l); }); }
  }
  /* a small clump that stayed on a twig, or slid to its end */
  function clump(H, o, x, y, z, s, seg = 5) { const r = o.r, base = H.n, M = seg > 5 ? 4 : 3, sd = r(50); H.b[0] = o.y; H.b[1] = o.id; H.b[2] = o.thr + .1; for (let j = 0; j <= M; j++) { const b = j / M * Math.PI, sy = Math.cos(b), sr = Math.sin(b); for (let i = 0; i < seg; i++) { const a = i / seg * TAU, k = .8 + .45 * vn(Math.cos(a) * 1.4 + sd, Math.sin(a) * 1.4 + j), X = Math.cos(a) * sr * k, Z = Math.sin(a) * sr * k, t = ss(-.35, .55, sy); H.v(x + X * s, y + (sy > 0 ? sy * .72 : sy * .34) * s, z + Z * s, X, sy * 1.1, Z, mix(LOW[0], SKY[0], t), mix(LOW[1], SKY[1], t), mix(LOW[2], SKY[2], t), x, y - s * .3, z, .8, X * s + a, Z * s + sy * s); } } for (let j = 0; j < M; j++) for (let i = 0; i < seg; i++) { const a = base + j * seg + i, b = base + j * seg + (i + 1) % seg, c = a + seg, d = b + seg; if (j) H.t(a, b, c); if (j < M - 1) H.t(b, d, c); } }

  const LOD = [
    { leaf: 1, skip: 3, wide: 1.20 },                                                           /* 0: from some 13 to 35 metres. 250 triangles, 310 corners */
    { few: 3, twigs: 3.4, along: 3, tooth: .14, w: .064, round: 6, dip: .66, rim: 0, blunt: 0, soft: [6, 9] },    /* 1: a few steps off */
    { few: 3, twigs: 4.1, round: 7, dip: .64, rim: 1, blunt: .32, soft: [10, 18], fold: .85 },                              /* 2: close by. What is higher than his reach is made like 1 */
    { star: 7, full: 5, wide: 1.16 }];                                                          /* 3: far. 112 triangles, 91 corners */
  /* the trunk, for trees that have none of their own */
  function wood(N, s, n) { if (!s.trunk) return; const h = s.h, far_ = n < 4, H_ = h * .92, r0 = h * .026 + .05, flat = s.lod === 2, snow = N.S; N.b = [0, 0, 0, 0]; let pv = null; for (const t of far_ ? [0, 1] : [0, .04, .3, 1]) { const y = H_ * t - (t ? 0 : .5), R0 = mix(r0, h * .006, t) * (t === 0 ? 1.35 : 1), ro = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), e = Math.sin(a), k = .75 + .5 * (i * 5 % 3) / 2; if (snow) snow.push(0); ro.push(N.v(c * R0, y, e * R0, c, .1, e, .055 * k, .036 * k, .024 * k, c * R0, y, e * R0, 0, flat ? .5 : i * .7, flat ? .5 : y * .4)); } if (pv) for (let i = 0; i < n; i++) { const b = (i + 1) % n; N.t(pv[i], ro[i], pv[b]); N.t(pv[b], ro[i], ro[b]); } pv = ro; } }
  /* A whole tree. s: h height, w half width at the foot over the height, low where the first boughs start, rows how many storeys, full how many
     boughs in the lowest one, lod, soft: other numbers of corners for its cushions, seed, bare 0..1 how many boughs carry nothing, trunk: 1 with a trunk, tips a list of [x y z f] that must have a bough each.
     Gives { needles, snow, boughs }: two geometries and the list the boughs were made from; with one: 1, and for the two far kinds, a single geometry, all */
  function tree(s) {
    const r = dice(s.seed || 1), h = s.h, lod = s.soft ? { ...LOD[s.lod], soft: s.soft } : LOD[s.lod], far_ = !!lod.leaf, N = new Heap(), W = new Heap(), list = [], rows = s.rows, low = s.low === undefined ? .13 : s.low, bare = s.bare === undefined ? .1 : s.bare; let az = r(TAU);
    for (let t = 0; t < rows; t++) { const f = t / (rows - 1), n = Math.max(3, Math.round(mix(s.full, s.few || 4, Math.pow(f, .8)))), gap = h * .75 / rows; az += 2.4; for (let i = 0; i < n; i++) { const g = cl(f + r(-.38, .38) / rows, 0, 1), len = h * mix(s.w, .052, Math.pow(g, .86)); list.push({ f: g, y: h * mix(low + .07, .955, g), a: az + i / n * TAU + r(-.24, .24), L: len * r(.80, 1.10) * (g < .10 ? r(.82, 1) : 1), rise: mix(r(.02, .14), r(.45, .85), ss(.80, 1, g)), droop: mix(r(.46, .72), r(.16, .34), ss(.62, 1, g)), bend: r(-.13, .13), hw: mix(r(.30, .37), .42, ss(.7, 1, g)), k: mix(.74, 1.10, g) }); } }
    if (lod.star) { stars(N, s, lod); wood(N, s, 3); return { all: N.geo(), boughs: list, tris: [N.tris, 0] }; }
    /* boughs that hold something at their tips, first of all the ones the game counts on */
    if (s.tips) for (const [x, y, z, f] of s.tips) { const L = Math.hypot(x, z) / .93, a = Math.atan2(z, x), y0 = h * mix(low + .07, .95, f), dr = (y0 - y) / (L * .9), i = list.findIndex(b => !b.tip && Math.abs(b.y - y0) < h * .06 && Math.abs(Math.atan2(Math.sin(b.a - a), Math.cos(b.a - a))) < .30), b = { f, y: y0, a, L, rise: .06, droop: dr + .06, bend: 0, hw: r(.30, .37), k: mix(.74, 1.10, f), tip: 1 }; if (i < 0) list.push(b); else list[i] = b; }
    list.forEach((o, i) => { o.id = ((o.a / TAU) % 1 + 1) % 1; /* its own number is the way it points */ const far = far_; if (far && !o.tip && i % lod.skip === 1) return; const q0 = dice((s.seed || 1) * 7919 + i * 104729); if (far) { o.hw *= lod.wide; o.L *= 1.02; } o.thr = q0(.02, .34); const u = q0(), low_ = o.f < .06, qq = q0(.78, 1.30) * (s.load || 1) * (low_ ? .8 : 1), e0 = q0(.05, .13), e1 = q0(.98, 1.04), ec = q0(.40, .62), ed = q0(.34, .5); o.r = dice((s.seed || 1) * 31 + i * 611953); o.pairs = far ? null : pairs(o, Math.round(mix(lod.few, lod.twigs, cl((o.L - .35) / 1.1)))); const high = s.lod === 2 && o.y > (s.reach || 3.3), how = high ? { ...LOD[1], round: 6, soft: [7, 10] } : lod; o.r = dice(i * 3 + 5); if (lod.leaf) { N.S = N.S || []; leaf(N, o, u < bare ? 0 : qq); return; } o.r = dice(i * 7 + 11); const green = () => { o.r = dice(i * 3 + 5); if (s.lod === 2) brush(N, o, high); else needles(N, o, lod); };
      if (u < bare) { for (let c = 0; c < (s.lod === 2 && !high ? 3 : 1); c++) { const v = q0(.35, .95), G = frame(o, v, {}), x = q0(-.6, .6) * o.hw * o.L * wide(v), k = q0(.022, .045) * (.6 + o.L * .4); clump(W, o, G.p[0] + G.s[0] * x, G.p[1] - Math.abs(x) * .3 + k * .5, G.p[2] + G.s[2] * x, k, s.lod > 1 ? 9 : 4); } green(); return; }
      if (u < bare + .13) { cushion(W, o, how, qq * .95, e0, ec); if (s.lod) { const G = frame(o, .97, {}); clump(W, o, G.p[0], G.p[1] + .02, G.p[2], q0(.035, .06) * (.6 + o.L * .4), s.lod > 1 ? 9 : 4); } } else cushion(W, o, how, qq * (u < bare + .22 ? 1.05 : 1), u < bare + .22 ? ed : e0, e1); green(); });
    /* the dark inside: ragged skirts of needles close to the trunk, so that nobody looks through */
    if (far_) { const n = 5, y0 = h * (low + .05), R0 = h * s.w * .42, ri = []; N.b = [y0, 0, 0, 0]; const top = N.v(0, h * .93, 0, 0, 1, 0, .012, .026, .014, 0, h * .93, 0, 0); for (let i = 0; i < n; i++) { const a = i / n * TAU; ri.push(N.v(Math.cos(a) * R0, y0, Math.sin(a) * R0, Math.cos(a), .2, Math.sin(a), .010, .021, .012, 0, y0, 0, 0)); } for (let i = 0; i < n; i++) N.t(top, ri[(i + 1) % n], ri[i]); }
    else { const m = 7, seg = 7; for (let t = 0; t < m; t++) { const f = (t + .3) / m, y = h * mix(low + .06, .93, f), R0 = h * mix(s.w, .05, Math.pow(f, .86)) * .27, dy = h * .8 / m * 1.35; N.b = [y, 0, -1, 0]; const flat = s.lod === 2, top = N.v(0, y + dy * .62, 0, 0, 1, 0, .010, .022, .012, 0, y + dy * .62, 0, 0, .5, .5), ri = []; for (let i = 0; i < seg * 2; i++) { const a = i / seg / 2 * TAU + t, k = i % 2 ? r(.60, .78) : r(.95, 1.2), x = Math.cos(a) * R0 * k, z = Math.sin(a) * R0 * k; ri.push(N.v(x, y - dy * .38 * (i % 2 ? .4 : 1), z, Math.cos(a), .35, Math.sin(a), .017, .036, .019, x, y - dy * .38, z, .25, flat ? .5 : i * .21, flat ? .5 : R0 * 2)); } for (let i = 0; i < seg * 2; i++) N.t(top, ri[(i + 1) % (seg * 2)], ri[i]); } }
    wood(N, s, far_ ? 3 : 7);
    /* the leader: a spear of needles with a cap */
    if (far_) { N.b = [h * .88, .5, .1, 0]; const put = (x, y, z, d, sn) => { while (N.S.length < N.n) N.S.push(0); N.S.push(sn); return N.v(x, y, z, x * 9, .5, z * 9, GREEN[0] * d, GREEN[1] * d, GREEN[2] * d, x, y, z, .6, x, y); }, a = put(0, h * 1.035, 0, 1.3, .2), b = [0, 1, 2].map(i => put(Math.cos(i * 2.094) * h * .024, h * .885, Math.sin(i * 2.094) * h * .024, .9, .75)); for (let i = 0; i < 3; i++) N.t(a, b[(i + 1) % 3], b[i]); }
    else { const y0 = h * .90, y1 = h * 1.03, m = 5, o = { y: y0, a: 0, L: h * .05, id: .5, r, thr: .1, k: 1.1 }; N.b = [y0, .5, 0, 0]; let pa = null; for (let j = 0; j <= m; j++) { const t = j / m, y = mix(y0, y1, t), w = h * mix(.026, .010, t), c = [GREEN[0] * 1.5, GREEN[1] * 1.45, GREEN[2] * 1.3], b = N.v(0, y, 0, 0, 1, 0, ...c.map(q => q * .7), 0, y, 0, .4, 0, y); if (pa !== null) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + j * .7, x = Math.cos(a), z = Math.sin(a), e = N.v(x * w, y + w * .35, z * w, x, .5, z, ...c.map(q => q * 1.25), 0, y, 0, .8, .2 + i * .1, y); N.t(pa, b, e); } pa = b; }
      clump(W, o, 0, y1 - h * .008, 0, h * .0115, 5); clump(W, o, h * .006, y0 + h * .055, 0, h * .0155, 5); }
    return s.one ? { all: (N.S ? N : new Heap().take(W, 1).take(N, 0)).geo(), boughs: list, tris: [N.tris, W.tris] } : { needles: N.geo(0), snow: W.geo(1), boughs: list, tris: [N.tris, W.tris] };
  }
  /* --- many trees: which are seen, and how finely each is drawn ---
     levels go from close by to far. edges: for every step from one level to the next, where it begins and where it is done, in units for a tree of the
     shape's own size (a tree twice as high is drawn finely twice as far). In between both are there, and the shader takes grain after grain from
     one to the other. A list is made anew when the eyes have moved a step or turned a little; the nearest come first, what lies behind is left out. */
  class Crowds {
    constructor(total, caps) { this.key = new Float32Array(total); this.idx = new Uint16Array(total); this.src = new Uint16Array(total); this.no = new Uint16Array(total); this.L = caps.map(n => this.slots(n)); this.eye = new THREE.Vector3(1e9, 0, 0); this.dir = new THREE.Vector3(); this.max = [8, 18]; /* how many trees may be of the two rich kinds: where more stand together, the edges move in */ this.u = { uFirE: { value: new THREE.Vector4() }, uFirL: { value: new THREE.Vector4(3.0, 3.9, 8.0, 9.8) }, uFirG: { value: new THREE.Vector2(24, 28) } }; }
    slots(n) { const C = { m: new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16), a: new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), n: 0, max: n, all: [] }; C.m.setUsage(THREE.DynamicDrawUsage); C.a.setUsage(THREE.DynamicDrawUsage); return C; }
    /* one thing drawn as often as its level has trees */
    mesh(name, geo, mat, C) { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.index = geo.index; g.setAttribute('aI', C.a); const m = new THREE.InstancedMesh(g, mat, 1); m.instanceMatrix = C.m; m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.vkR = -1; m.userData.vk = 1; m.name = name; C.all.push(m); return m; }
    /* has he moved enough? */
    due(eye, dir) { this.u.uFirE.value.set(eye.x, eye.y, eye.z, 0); return eye.distanceToSquared(this.eye) > .5 || (dir && dir.dot(this.dir) < .966) || !!dir !== !!this.on; }
    /* S: lists of trees, { A: their matrices, n, h, w: height and width against the shape, vary, dress, at(i): the game's own tree }. seen(x, z, r): inside the window? */
    sort(S, eye, dir, seen) {
      const { key, idx, src, no, L } = this, E = this.u.uFirL.value, G = this.u.uFirG.value, edge = [E.x, E.y, E.z, E.w, G.x, G.y], last = L.length - 1; this.eye.copy(eye); if (dir) this.dir.copy(dir); this.on = !!dir; let n = 0;
      for (let e = 0; e < S.length; e++) { const { A, n: N, h } = S[e]; for (let i = 0; i < N; i++) { const j = i * 16, k = Math.hypot(A[j + 4], A[j + 5], A[j + 6]) * h; if (k < .004) continue; const x = A[j + 12], y = A[j + 13], z = A[j + 14], r = 3.4 * k; if (seen && !seen(x, z, r)) continue; const ex = x - eye.x, ez = z - eye.z; if (dir) { const ey = y + 2.9 * k - eye.y, D = Math.sqrt(ex * ex + ey * ey + ez * ez); if (D > r * 1.6 && (ex * dir.x + ey * dir.y + ez * dir.z) / D < .22 - r / D) continue; /* 77 degrees and its own width */ }
          const dy = Math.max(eye.y - y - 4.35 * k, 0); key[n] = Math.sqrt(ex * ex + ez * ez + dy * dy); src[n] = e; no[n] = i; idx[n] = n; n++; } }
      const Q = idx.subarray(0, n); Q.sort((a, b) => key[a] - key[b]); for (const C of L) C.n = 0;
      { const B = this.E0 || (this.E0 = E.clone()), size = u => { const q = S[src[u]], j = no[u] * 16; return key[u] / (Math.hypot(q.A[j + 4], q.A[j + 5], q.A[j + 6]) * q.h); }, m0 = this.max[0], m1 = this.max[1]; let f = 1; for (let g = 0; g < 9; g++) { let a = 0, b = 0; for (let u = 0; u < n && u < 160; u++) { const d = size(Q[u]); if (d < B.y * f) a++; if (d < B.w * f && !S[src[Q[u]]].dress) b++; } if (a <= m0 && b <= m1) break; f *= .92; } E.copy(B).multiplyScalar(f); edge[0] = E.x; edge[1] = E.y; edge[2] = E.z; edge[3] = E.w; }
      for (let u = 0; u < n; u++) { const t = Q[u], q = S[src[t]], i = no[t], A = q.A, j = i * 16, k = Math.hypot(A[j + 4], A[j + 5], A[j + 6]) * q.h, d = key[t] / k, m = .85 / k, tr = q.at && q.at(i), X = tr ? tr.x : A[j + 12], Z = tr ? tr.z : A[j + 14], no1 = Math.sin(X * 12.9898 + Z * 78.233) * 43758.5; /* its number comes from where it was planted: a falling tree must not change its boughs */
        for (let l = 0; l <= last; l++) { if ((l && d < edge[l * 2 - 2] - m) || (l < last && d > edge[l * 2 + 1] + m && !(l === 1 && q.dress)) || (l > 1 && q.dress)) continue; const C = L[l]; if (C.n >= C.max) continue; const B = C.m.array, v = C.n * 16, a = C.a.array, b = C.n * 4; for (let f = 0; f < 3; f++) { B[v + f] = A[j + f] * q.w; B[v + 4 + f] = A[j + 4 + f] * q.h; B[v + 8 + f] = A[j + 8 + f] * q.w; B[v + 12 + f] = A[j + 12 + f]; } B[v + 3] = B[v + 7] = B[v + 11] = 0; B[v + 15] = 1; a[b] = no1 - Math.floor(no1); a[b + 1] = q.vary; a[b + 2] = tr ? tr.vkShed || 0 : 0; a[b + 3] = q.dress || 0; C.n++; } }
      for (const C of L) this.send(C);
    }
    send(C) { for (const m of C.all) { m.count = C.n; m.visible = C.n > 0; } if (C.n) for (const A of [C.m, C.a]) { A.clearUpdateRanges(); A.addUpdateRange(0, C.n * A.itemSize); A.needsUpdate = true; } }
  }
  /* the shader's part. aI: its own number, how freely its boughs differ from the shape, how much snow has been shaken off, 1 if it carries candles at its tips (then it has no far shape).
     level: 0 close by .. 3 farthest. near: the name of a number above .5 while things right before the eyes give way. Works on p, a corner in the tree's own space, and N */
  const HEAD = '\n#ifdef USE_INSTANCING\n#define FIR_IM instanceMatrix\n#else\n#define FIR_IM modelMatrix /* a plain mesh: what is felled or thrown, and the warm-up */\n#endif\nattribute vec3 aC; attribute vec4 aB, aD, aI; varying vec3 vDy; varying vec2 vFd; varying float vSn; uniform vec4 uFirE, uFirL; uniform vec2 uFirG;';
  const bend = (level, o = {}) => { const snow = o.snow || '1.', near = level < 2 && o.near, sheet = level > 1 && !o.cushions; return `float hb_ = fract(aB.y * 7.31 + aI.x * 13.7), hd_ = fract(hb_ * 5.7); vDy = aD.rgb * aD.rgb * 2.; vSn = aD.a; vec3 fi_ = FIR_IM[3].xyz; float sc_ = length(FIR_IM[1].xyz);
{ vec3 de_ = uFirE.xyz - fi_; de_.y = max(de_.y - 4.35 * sc_, 0.); float ds_ = length(de_) / max(sc_, .001), all_ = step(aI.w, .5); vec3 md_ = (vec3(uFirL.x, uFirL.z, uFirG.x) + vec3(uFirL.y, uFirL.w, uFirG.y)) * .5;
/* close by, bough after bough changes over, each quickly. Further off grain after grain. The finer one stays until the plainer one is there, so no hole opens */
${level < 2 ? 'float b_ = clamp((clamp((ds_ - uFirL.x) / (uFirL.y - uFirL.x), 0., 1.) - hd_ * .85) / .15, 0., 1.);' : ''} vFd = ${['vec2(smoothstep(.5, 1., b_), 1.)', 'vec2(clamp((clamp((ds_ - md_.y) / (uFirL.w - md_.y), 0., 1.) - hd_ * .85) / .15, 0., 1.) * all_, smoothstep(0., .5, b_))', 'vec2(smoothstep(md_.z, uFirG.y, ds_), smoothstep(uFirL.z, md_.y, ds_))', 'vec2(0., smoothstep(uFirG.x, md_.z, ds_))'][level]}; 
#ifndef USE_INSTANCING
vFd = vec2(0., 1.);
#endif
}
{ float ln_ = 1. + (hb_ - .55) * .34 * aI.y, tw_ = (hd_ - .5) * .46 * aI.y, k1_ = cos(tw_), k2_ = sin(tw_); mat2 mt_ = mat2(k1_, k2_, -k2_, k1_) * ln_; float up_ = (1. - ${snow} * (1. - .5 * aI.z)) * .055 * aI.y;
#define FIR_BEND(q) q.xz = mt_ * q.xz; q.y = aB.x + (q.y - aB.x) * mix(1., ln_, .7) + dot(q.xz, q.xz) * up_;
FIR_BEND(p)
vec3 cc_ = aC; FIR_BEND(cc_) float of_ = smoothstep(hd_ * .86, hd_ * .86 + .14, aI.z), g_ = ${o.snow ? `smoothstep(aB.z, aB.z + .62, ${snow} * 1.06)` : '1.'} * (1. - min(aI.w, 1.) * smoothstep(.80, .90, aB.w)) * (1. - smoothstep(.75, 1., of_));
${sheet ? 'vSn *= g_; p = mix(cc_, p, g_); }' : `if (vSn > .5) { g_ = (g_ - .10) / .90; if (g_ < .02) p = cc_; else { float k_ = pow(g_, .36), hi_ = max(p.y - cc_.y, 0.); p = cc_ + (p - cc_) * k_; p.y -= hi_ * (k_ - g_) + of_ * of_ * 1.5; /* young snow lies thin and wide */ } } else if (aB.z > .001) p = mix(cc_, p, smoothstep(.45, .85, g_)); /* a tip that pokes through: only where there is snow */
${near && !level ? `/* a bough that points at his face ends an arm's length before it: it is shorter, never cut open. So he can stand at the trunk. The dark inside goes back to the trunk as well */ if (${near} > .5) { vec3 m0_ = FIR_IM[0].xyz, m1_ = FIR_IM[1].xyz, m2_ = FIR_IM[2].xyz, e_ = cameraPosition - fi_; e_ = vec3(dot(m0_, e_) / dot(m0_, m0_), dot(m1_, e_) / dot(m1_, m1_), dot(m2_, e_) / dot(m2_, m2_)); float D_ = length(e_.xz) + .001, q_;
if (aB.z < -.5) q_ = smoothstep(2.2, 4.2, D_ * sc_); else { float az_ = aB.y * 6.2831853; vec2 dr_ = mt_ * vec2(cos(az_), sin(az_)) / ln_; float s_ = dot(e_.xz, dr_), of2_ = length(vec2(e_.x * dr_.y - e_.z * dr_.x, e_.y - aB.x + .12 + .22 * max(s_, 0.))), R_ = .88 / sc_, L_ = 5.8 * mix(.36, .06, pow(clamp(aB.x / 5.8 * 1.325 - .265, 0., 1.), .86)) * ln_;
q_ = mix(clamp((s_ - sqrt(max(R_ * R_ - of2_ * of2_, 0.))) / L_, 0., 1.), 1., max(smoothstep(R_ * .98, R_ * 1.22, of2_), 1. - smoothstep(.12, .45, s_ / D_))); }
vec3 r_ = vec3(0., aB.x, 0.); p = q_ < .05 ? r_ : r_ + (p - r_) * q_; }` : ''} }`}
if (vFd.x > .999 || vFd.y < .001) p = vec3(0., aB.x, 0.);`; };
  /* the colour of a star, for the shaders of both games: C gets needles or snow. N: the way it looks, P: where, n: a number that differs from place to place, t: how bright the needles are there */
  const STAR = (P, N, n, t) => `float t_ = ${t}, sn_ = gl_FrontFacing ? clamp((vSn + (${n} - .5) * .42 - (t_ - .4) * .55 - .5) / max(fwidth(vSn) * 1.3, .05) + .5, 0., 1.) : 0.; vec3 gr_ = vDy * mix(.40, 1.95, t_) * (gl_FrontFacing ? .92 : .34), wh_ = mix(vec3(${RIM}), vec3(${SKY}), clamp(${N}.y * 1.25, 0., 1.)) * mix(.42, 1., smoothstep(.02, .42, vOu));`;
  /* The paint of snow right before the eyes: the same piece of snow that lies on the ground (11_snowface.js), laid round the bough. cr_: where on that
     piece, along the bough and round it. The slopes come out of its picture, so nothing jumps when the head moves. Gives al_ (how bright, with the needles that fell on it) and gli_ (a glint);
     lean(N) tips a normal of the world the way the snow is dented there. Wants uCru and VR.SNOW_GLINT in the shader's head */
  const CRUST = (P, cr) => `vec2 cr_ = ${cr}; ${VR.SNOW_LOOK('cr_')} vec3 al_; float gli_; { vec3 ev_ = cameraPosition - ${P}; float dv_ = length(ev_), nd_ = min(k1_.a, k2_.a + .16); gli_ = snowGlint(k1_, k2_, ev_ / dv_, dv_); al_ = vec3(.80 + .15 * texture2D(uNoise, ${P}.xz * .9 + ${P}.y * .7).g + .27 * (k1_.b * .6 + k2_.b * .4)) * mix(vec3(.36, .31, .27), vec3(1.), smoothstep(.20, .42, nd_)); }`;
  const LEAN = (N, P) => `{ vec3 p1_ = dFdx(${P}), p2_ = dFdy(${P}); vec2 u1_ = dFdx(cr_), u2_ = dFdy(cr_), q_ = texture2D(uNoise, ${P}.xz * .83 + ${P}.y * vec2(.61, -.37)).gb - .5; float dt_ = u1_.x * u2_.y < u1_.y * u2_.x ? -1. : 1.; vec3 h_ = (normalize((p1_ * u2_.y - p2_ * u1_.y) * dt_ + 1e-9) * sl_.x + normalize((p2_ * u1_.x - p1_ * u2_.x) * dt_ + 1e-9) * sl_.y) * .72 + vec3(q_.x, 0., q_.y) * .26; ${N} = normalize(${N} - h_ + ${N} * dot(${N}, h_)); }`;
  const FHEAD = 'varying vec3 vDy; varying vec2 vFd; varying float vSn;';
  /* grain is a number 0..1 that differs from point to point */
  const sift = grain => `if (vFd.x > .001 || vFd.y < .999) { float ig_ = ${grain}; if (ig_ < vFd.x || ig_ >= vFd.y) discard; }`;

  /* a tile of needles, grey: what is seen between the teeth. It repeats without a seam */
  let tile_ = null; const tile = () => { if (tile_) return tile_; const c = document.createElement('canvas'), w = 256; c.width = c.height = w; const g = c.getContext('2d'), r = dice(77); g.fillStyle = '#3c3c3c'; g.fillRect(0, 0, w, w); g.lineCap = 'round'; for (let i = 0; i < 2300; i++) { const f = i / 2300, x = r(w), y = r(w), a = Math.PI / 2 + r(-1.1, 1.1), l = r(12, 26), v = mix(40, 255, f * r(.55, 1)) | 0, X = Math.cos(a) * l, Y = Math.sin(a) * l; for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) { if (x + ox < -30 || x + ox > w + 30 || y + oy < -30 || y + oy > w + 30) continue; g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 4.2; g.beginPath(); g.moveTo(x + ox + 1.4, y + oy + 1.4); g.lineTo(x + ox + X + 1.4, y + oy + Y + 1.4); g.stroke(); g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 2.3; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + X, y + oy + Y); g.stroke(); } }
    const t = tile_ = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t; };
  /* the brush of needles that the strips carry: a twig from its middle to its tip, seen from the side. Grey, with holes */
  let sprig_ = null; const sprig = () => { if (sprig_) return sprig_; const c = document.createElement('canvas'), w = 256, h = 1024; c.width = w; c.height = h; const g = c.getContext('2d'), r = dice(41), px = w / 2 / REACH; g.fillStyle = 'rgba(70,70,70,0)'; g.fillRect(0, 0, w, h);
    const one = (y, e, a, l, b, v) => { const x0 = w / 2 + e * 2, dx = Math.sin(a) * e, dy = -Math.cos(a), bow = r(-.10, .18), X = x0 + dx * l, Y = y + dy * l * (1 + bow), mx = x0 + dx * l * .55, my = y + dy * l * .5; g.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`; g.beginPath(); g.moveTo(x0 - dy * b * .5, y + dx * b * .5); g.quadraticCurveTo(mx - dy * b * .62, my + dx * b * .62, X, Y); g.quadraticCurveTo(mx + dy * b * .62, my - dx * b * .62, x0 + dy * b * .5, y - dx * b * .5); g.fill(); };
    const L = r => .036 * px * r; for (const [n, v0, v1, s] of [[190, 46, 92, 1.0], [170, 88, 168, .96], [120, 150, 250, .86]]) for (let i = 0; i < n; i++) { const y = h - 4 - (i + r()) / n * (h - 78), top = y < 150 ? (150 - y) / 80 : 0; one(y, i % 2 ? 1 : -1, r(.62, 1.12) * (1 - top * .45), L(s) * r(.84, 1.12) * (1 - top * .18), 7.6, r(v0, v1)); }
    for (let i = 0; i < 26; i++) one(82 + r(-8, 14), i % 2 ? 1 : -1, r(.05, .62), L(1) * r(.62, .92), 7, r(120, 250)); g.strokeStyle = 'rgb(88,88,88)'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 90); g.stroke();
    const t = sprig_ = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t; };
  return { Crowds, HEAD, FHEAD, STAR, CRUST, LEAN, petal, bend, sift, REACH, SKY, RIM, LOW, GREEN, YOUNG, tile, sprig, tree, pairs, needles, brush, cushion, clump, Heap, LOD, frame, spine, wide, dice, vn, mix, cl, ss };
})();

/* ---------- Snow in the hand ----------
   The first thing everybody does in snow is to pick some up and throw it. In first person: a hand that hangs down or reaches for the ground, and a
   squeeze of the grip. A handful comes up, half a second later (or with the trigger, or when the other hand helps) it is pressed into a ball, and
   letting go throws it as fast and as far as the hand moves. Two handfuls pressed together make a larger one. In god mode a giant's ball grows at the tip of the stick (15_touch.js) while the
   grip is held, and a flick throws it. Before the snow it is leaves.
   Nothing breaks, nobody is hurt, nothing counts. As long as a squeeze belongs to the snow the game does not hear of it; whether it may is the
   game's to say, and in doubt it says no. PC only (tier high). What a game gives, first.snow (kn/zz_ball.js, fp/zz_ball.js):
     where()          something that changes when he is in another place. null: no snow here
     scene()          where to draw it
     kind()           'snow' or 'leaf': what lies on the ground
     may(h, god)      h: his hand, or the tip of the stick {p}. May this squeeze be snow?
     floor(x, z)      the height of the ground
     palm(h, r, p, q) sets the middle p and the turn q of a ball with radius r in his hand. x looks away from the palm, -z along the fingers
     skin(i)          meshes of this hand on which white stays for a moment, and which way the palm looks: [[mesh, x, y, z], ...]
     scoop(x, z, w)   the place where some was taken away
     hit(o)           does o (p, was, v, r, big, from) touch something? Sets o.n, o.on_ (what: 'ground' 'wall' 'body' (then p on its surface) 'boughs' 'fire'), o.who, o.thing, o.flat (a flat wall), o.round (a trunk; then p on its surface)
     land(o)          the world answers
     fresh()          once a picture, while there is snow about: colours of the air and the like
     paint            { lump, crumb, air, leaf }: makes the materials out of the shapes in here
   All of it is three draws: what is round or flat, crumbs, powder (leaves instead of them in autumn), and none while there is nothing to see. */
const snow = VR.snow = { hands: null, thrown: 0, landed: 0, last: null };
{
  const MAXB = 18, MAXC = 240, MAXA = 46, MAXL = 72, rnd = Math.random, rr = (a, b) => a + (b - a) * rnd(), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const rich = () => !!(VR.tier && VR.tier.id === 'high'), v1 = new V3(), v2 = new V3(), v3 = new V3(), v4 = new V3(), qa = new Q4(), qb = new Q4(), ma = new M4(), eu = new THREE.Euler(), UP = new V3(0, 1, 0), XX = new V3(1, 0, 0);
  const now = { W: null, persp: '', at: undefined, scene: null, first: true, S: 1, kind: 'snow' };

  /* ---------- shapes, for the games' materials ----------
     A ball is a round thing with lumps in it. aS: its number, how firmly it is pressed, how flat and ragged it lies (0: it does not lie), how much
     of it has gone. aT: how thick it lies. A handful is loose and flat on the side of the palm; pressed it is round and has the prints of four
     fingers and a thumb */
  snow.NOISE = `float sbH(vec3 p) { p = fract(p * .3183099 + vec3(.1, .13, .17)); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
vec4 sbD(vec3 x) { vec3 p = floor(x), w = fract(x), u = w * w * (3. - 2. * w), du = 6. * w * (1. - w); float a = sbH(p), b = sbH(p + vec3(1., 0., 0.)), c = sbH(p + vec3(0., 1., 0.)), d = sbH(p + vec3(1., 1., 0.)), e = sbH(p + vec3(0., 0., 1.)), f = sbH(p + vec3(1., 0., 1.)), g = sbH(p + vec3(0., 1., 1.)), h = sbH(p + vec3(1.)), k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + g, k6 = a - b - e + f, k7 = -a + b + c - d + e - f - g + h; return vec4(a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z, du * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y)); }
`;
  snow.VERT = snow.NOISE + `attribute vec4 aS; attribute float aT; varying vec3 vSbO, vSbX, vSbY; varying vec4 vSbS;
vec3 sbShape(vec3 d) { float n1 = sbD(d * 1.7 + aS.x).x - .5, n2 = sbD(d * 3.9 + aS.x * 1.31).x - .5;
  if (aS.z <= 0.) { float L = 1. - aS.y, n3 = sbD(d * 8.7 + aS.x * .77).x - .5, R = 1. + n1 * mix(.20, .95, L) + n2 * mix(.15, .50, L) + n3 * mix(.08, .13, L), f = atan(d.x, .0001 - d.z);
    float g = smoothstep(-.7, .0, f) * smoothstep(2.3, 1.5, f) * smoothstep(.98, .72, abs(d.y)) * pow(.5 + .5 * cos(d.y * 13.2 + .6), 1.6); vec3 t = d - vec3(.42, .86, -.22); R -= aS.y * (g * .19 + .22 * exp(-dot(t, t) * 8.)); vec3 p = d * R; p.x *= d.x < 0. ? mix(1., .48, L) : 1.; return p; }
  float r = length(d.xz); vec2 u = d.xz / max(r, 1e-4); float e1 = sbD(vec3(u * 1.7, aS.x)).x, e2 = smoothstep(.40, .90, sbD(vec3(u * 3.4, aS.x * 1.7)).x), e3 = sbD(vec3(d.xz * 7., aS.x * 2.3)).x - .5;
  float R = mix(.86, mix(1. + n1 * .30, .62 + .42 * e1 + .62 * e2 * e2 + .34 * e3, aS.z), smoothstep(.30, .95, r)) * (1. - aS.w * (.30 + .60 * e1));
  float y = pow(max(d.y, 0.), 1. + aS.z) * mix(1. + n2 * .5, .30 + sbD(vec3(d.xz * 2.6, aS.x + 3.)).x + .75 * sbD(vec3(d.xz * 6.1, aS.x + 5.)).x, .3 + .7 * aS.z); return vec3(u.x * r * R, y * aT * (1. - aS.w), u.y * r * R); }
`;
  /* gives sbP_, the corner, and objectNormal */
  snow.BODY = `vec3 sbP_, objectNormal; { vec3 d_ = normalize(position), a_ = normalize(cross(d_, abs(d_.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))), b_ = cross(d_, a_); sbP_ = sbShape(d_); objectNormal = normalize(cross(sbShape(normalize(d_ + a_ * .06)) - sbP_, sbShape(normalize(d_ + b_ * .06)) - sbP_) + d_ * 1e-5); vSbO = sbP_; vSbS = aS; vSbX = normalize(instanceMatrix[0].xyz); vSbY = normalize(instanceMatrix[1].xyz); }`;
  /* the grain bends the light, pits are darker and bluer, and a few crystals flash as the head moves */
  snow.FRAG = snow.NOISE + `varying vec3 vSbO, vSbX, vSbY; varying vec4 vSbS;
vec3 sbGrain(vec3 N, vec3 E, vec3 L, out float pit, out float spark) { vec3 w = fwidth(vSbO); float px = max(w.x, max(w.y, w.z)), k = 1. - smoothstep(.022, .075, px), k2 = 1. - smoothstep(.010, .034, px); vec4 a = sbD(vSbO * 9. + vSbS.x), b = sbD(vSbO * 23. + vSbS.x), c = sbD(vSbO * 51. + vSbS.x);
  vec3 g = a.yzw * (.34 * k) + b.yzw * (.30 * k) + c.yzw * (.24 * k2); g = vSbX * g.x + vSbY * g.y + cross(vSbX, vSbY) * g.z; pit = mix(.72, clamp(a.x * .45 + b.x * .35 + c.x * .30, 0., 1.), k);
  vec3 q = vSbO * 34. + vSbS.x, i = floor(q), h = vec3(sbH(i + .3), sbH(i + 7.7), sbH(i + 19.1)); spark = step(.80, h.x) * smoothstep(.976, .998, abs(dot(normalize(vec3(h.y, h.z, fract(h.x * 57.)) * 2. - 1.), normalize(E + L)))) * smoothstep(.46, .16, length(fract(q) - .5)) * k;
  return normalize(N - (g - N * dot(g, N))); }
`;
  /* the giant's lantern (14_lamp.js) on snow: C its colour */
  snow.LAMP = (P, N, C) => `(vrLampC.w > 0. ? ${C} * vrLampC.rgb * vrLampC.w * clamp(dot(${N}, normalize(vrLamp.xyz - ${P})) * .62 + .38, 0., 1.) * .9 * smoothstep(5.4, .8, distance(vrLamp.xyz, ${P}) / vrLamp.w) / (1. + 1.1 * dot(vrLamp.xyz - ${P}, vrLamp.xyz - ${P}) / (vrLamp.w * vrLamp.w)) : vec3(0.))`;
  /* powder and steam: a soft cloud with holes in it that opens and thins. aP: middle, size. aQ: how thick, its number, 1 for steam, the height of the ground, into which it fades. LIGHT: vec3 sbAir(vec3 P, float steam) */
  snow.AIR = light => ({ vertexShader: `attribute vec4 aP, aQ; varying vec2 vU; varying vec4 vC; varying vec2 vQ; ${light}
void main() { vU = position.xy * 2.; vQ = aQ.xy; vec4 c = viewMatrix * vec4(aP.xyz, 1.); float a = aQ.y * 40., s = sin(a), k = cos(a), n = smoothstep(.16, .55, -c.z); vQ.x *= n; vec2 e = vec2(k * position.x - s * position.y, s * position.x + k * position.y) * aP.w; vC = vec4(sbAir(aP.xyz, aQ.z), (aP.y + dot(e, vec2(viewMatrix[1][0], viewMatrix[1][1])) - aQ.w) / (aP.w * .30)); c.xy += e; gl_Position = projectionMatrix * c; if (aQ.x * n < .004) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: `varying vec2 vU; varying vec4 vC; varying vec2 vQ; uniform sampler2D uNoise; void main() { float d = length(vU); if (d > 1. || vC.w < 0.) discard; vec2 q = vU * .13 + vQ.y * vec2(3.1, 7.7); float n = texture2D(uNoise, q).g * .6 + texture2D(uNoise, q * 3.1).b * .4, a = smoothstep(1., .1, d + (n - .5) * 1.25) * smoothstep(1., .72, d) * smoothstep(0., 1., vC.w) * vQ.x; gl_FragColor = vec4(vC.rgb * (.82 + .36 * n), a); }` });

  const lumpGeo = () => { const g0 = new THREE.IcosahedronGeometry(1, 10), P = g0.attributes.position, m = new Map(), p = [], ix = []; for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 1e4)).join(); let j = m.get(k); if (j === undefined) { j = p.length / 3; m.set(k, j); p.push(P.getX(i), P.getY(i), P.getZ(i)); } ix.push(j); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.slice(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); return g; };
  /* a crumb is a broken lump: faces and edges, a little softened, and never a pearl */
  const bitGeo = () => { const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position, k = new Map(), n0 = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), id = [x, y, z].map(v => Math.round(v * 1e3)).join(); let q = k.get(id); if (!q) k.set(id, q = rr(.50, 1.30)); n0.push(x, y, z); P.setXYZ(i, x * q * 1.12, y * q * .74, z * q); } g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < N.count; i++) { v1.set(N.getX(i) * .62 + n0[i * 3] * .38, N.getY(i) * .62 + n0[i * 3 + 1] * .38, N.getZ(i) * .62 + n0[i * 3 + 2] * .38).normalize(); N.setXYZ(i, v1.x, v1.y, v1.z); } return g; };
  /* a birch leaf: pointed, a little folded along its middle, on a short stalk */
  const leafGeo = () => { const p = [], n = [], ix = [], c = [], S = [[0, .0], [.16, .10], [.42, .30], [.40, .52], [.24, .78], [.0, 1.06]], row = S.length; for (let i = 0; i < row; i++) for (const s of [-1, 0, 1]) { const w = S[i][0] * s, y = S[i][1] - .45; p.push(w * .82, Math.abs(w) * .30 + .10 * (y * y), y); n.push(-s * .30, 1, 0); const d = s ? 1 : .62; c.push(d, d, d); } for (let i = 0; i < row - 1; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } const b = p.length / 3; p.push(-.012, 0, -.45, .012, 0, -.45, .02, .05, -.78); n.push(0, 1, 0, 0, 1, 0, 0, 1, 0); c.push(.5, .5, .5, .5, .5, .5, .4, .4, .4); ix.push(b, b + 1, b + 2); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); return g; };

  /* ---------- the draws of one game ---------- */
  const sets = new Map();
  const make = W => {
    let D = sets.get(W); if (D) return D; const dyn = a => { a.setUsage(THREE.DynamicDrawUsage); return a; }, crowd = (g, m, n, name) => { const o = new THREE.InstancedMesh(g, m, n); dyn(o.instanceMatrix); o.frustumCulled = false; o.count = 0; o.visible = false; o.castShadow = false; o.receiveShadow = true; o.matrixAutoUpdate = false; o.userData.vkR = -1; o.name = name; return o; };
    D = { all: [] }; { const g = lumpGeo(); D.aS = dyn(new THREE.InstancedBufferAttribute(new Float32Array(MAXB * 4), 4)); D.aT = dyn(new THREE.InstancedBufferAttribute(new Float32Array(MAXB), 1)); g.setAttribute('aS', D.aS); g.setAttribute('aT', D.aT); D.lump = crowd(g, W.paint.lump(), MAXB, 'snowballs'); } D.crumb = crowd(bitGeo(), W.paint.crumb(), MAXC, 'snow crumbs'); D.all.push(D.lump, D.crumb);
    { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); D.aP = dyn(new THREE.InstancedBufferAttribute(new Float32Array(MAXA * 4), 4)); D.aQ = dyn(new THREE.InstancedBufferAttribute(new Float32Array(MAXA * 4), 4)); g.setAttribute('aP', D.aP); g.setAttribute('aQ', D.aQ); g.instanceCount = 0; const m = D.air = new THREE.Mesh(g, W.paint.air()); m.frustumCulled = false; m.visible = false; m.renderOrder = 9; m.matrixAutoUpdate = false; m.userData.vkR = -1; m.name = 'snow powder'; D.all.push(m); }
    if (W.paint.leaf) { D.leaf = crowd(leafGeo(), W.paint.leaf(), MAXL, 'leaves in the hand'); D.leaf.setColorAt(0, new THREE.Color(1, 1, 1)); dyn(D.leaf.instanceColor); D.all.push(D.leaf); } sets.set(W, D); return D;
  };
  /* while the title still says packing: made, compiled, drawn once (VIEWS.md, first.early) */
  snow.early = W => { if (!rich()) return []; const D = make(W); for (const m of D.all) { if (m.isInstancedMesh) { m.count = 1; m.setMatrixAt(0, ma.makeScale(.01, .01, .01)); } else m.geometry.instanceCount = 1; m.visible = true; } cook(); return D.all.slice(); };

  /* ---------- sounds, made once ---------- */
  let snd = null; const RATE = 24000;
  const cook = async () => {
    if (snd || !window.AudioBuffer) return; snd = {}; const R = {}; const box = y => { const b = new AudioBuffer({ numberOfChannels: 1, length: y.length, sampleRate: RATE }); let m = 1e-9; for (const v of y) m = Math.max(m, Math.abs(v)); for (let i = 0; i < y.length; i++) y[i] *= .8 / m * Math.min(1, i / 12, (y.length - i) / 200); b.copyToChannel(y, 0); return b; }, T = s => new Float32Array(s * RATE | 0);
    /* noise through a band that glides from f0 to f1 */
    const band = (y, at, len, f0, f1, q, env, k) => { let z1 = 0, z2 = 0; const i0 = at * RATE | 0, n = Math.min(y.length - i0, len * RATE | 0), r = 1 / q; for (let i = 0; i < n; i++) { const t = i / n, g = Math.tan(Math.PI * (f0 + (f1 - f0) * t) / RATE), d = 1 / (1 + g * (g + r)), a = d * (z1 + g * (rnd() * 2 - 1 - z2)), b = z2 + g * a; z1 = 2 * a - z1; z2 = 2 * b - z2; y[i0 + i] += a * r * env(t) * k; } };
    const grain = (y, at, f, tau, k) => { const i0 = at * RATE | 0, w = Math.PI * 2 * f / RATE, d = Math.exp(-1 / (tau * RATE)); let e = k; for (let i = 0; i < tau * RATE * 5 && i0 + i < y.length; i++) { y[i0 + i] += Math.sin(i * w) * e; e *= d; } };
    const rain = (y, at, len, n, lo, hi, k, sink = 1) => { for (let i = 0; i < n; i++) grain(y, at + Math.pow(rnd(), sink) * len, rr(lo, hi), rr(.0004, .0022), k * Math.pow(rnd(), 2.2)); };
    R.grab = [3, () => { const y = T(.30); band(y, 0, .20, 900, 1700, 1.1, t => Math.sin(Math.PI * Math.pow(t, .6)) * (.4 + .6 * rnd()), .5); rain(y, 0, .22, 260, 900, 5200, .55); return box(y); }];
    R.press = [3, () => { const y = T(.34); let at = .01, g = rr(.0052, .0070); while (at < .24) { const k = Math.sin(Math.PI * at / .25), f = rr(880, 1120) * (1 + at); grain(y, at, f, .0022, k); grain(y, at, f * 1.9, .0014, k * .5); grain(y, at, 330, .003, k * .5); at += g * rr(.7, 1.3); g *= 1.012; } rain(y, 0, .26, 160, 1500, 6000, .4); return box(y); }];
    R.hit = [4, () => { const y = T(.42); grain(y, .002, rr(105, 140), .020, 1.0); grain(y, .002, 230, .012, .7); band(y, 0, .17, 1300, 480, .9, t => Math.pow(1 - t, 2.2), 4.2); band(y, 0, .06, 3300, 2200, .8, t => 1 - t, 1.2); rain(y, .03, .34, 150, 1200, 5600, .45, 1.6); return box(y); }];
    R.big = [2, () => { const y = T(1.3); grain(y, .002, 58, .075, 1.2); grain(y, .004, 96, .05, .9); band(y, 0, .38, 720, 170, .8, t => Math.pow(1 - t, 1.7), 5.0); band(y, .02, .98, 1500, 560, .7, t => Math.pow(1 - t, 2.4) * Math.min(1, t * 12), 2.4); rain(y, .05, 1.1, 460, 700, 4600, .5, 1.7); return box(y); }];
    R.pot = [2, () => { const y = T(1.0), k = rr(.96, 1.05); for (const [f, t, a] of [[392, .16, 1], [1035, .11, .7], [1880, .07, .45], [2910, .04, .3], [4300, .02, .2]]) { grain(y, .002, f * k, t, a); grain(y, .002, f * k * 1.006, t * .8, a * .5); } band(y, 0, .06, 1600, 700, .9, t => 1 - t, .5); return box(y); }];
    R.hiss = [1, () => { const y = T(1.1); band(y, 0, 1.05, 5200, 3300, .9, t => Math.min(1, t * 26) * Math.pow(1 - t, 1.7) * (.75 + .25 * rnd()), 1); rain(y, 0, .8, 150, 2200, 7200, .5, 1.4); return box(y); }];
    for (const k in R) { const L = []; for (let i = 0; i < R[k][0]; i++) { L.push(R[k][1]()); await VR.breath(); } snd[k] = L; }
  };
  const say = snow.say = (k, x, y, z, v = 1, r = 1, ref = 2) => { const L = snd && snd[k]; if (!L || !VR.soundAt) return; const n = VR.soundAt(x, y, z, { v, ref, hold: 1.2 }); if (!n || !n.context) return; const s = n.context.createBufferSource(); s.buffer = L[rnd() * L.length | 0]; s.playbackRate.value = r * rr(.93, 1.08); s.connect(n); s.onended = () => s.disconnect(); s.start(); };

  /* ---------- what there is ---------- */
  const H = snow.hands = [0, 1].map(i => ({ i, st: 0, k: 0, kind: 'snow', big: false, t: 0, press: 0, want: 0, r: 0, seed: 0, rise: 1, from: new V3(), p: new V3(), q: new Q4(), last: new V3(), after: 0, shed: 0, tick: 0, own: 0, ownT: 0, sv: [0, 0, 0, 0, 0], tv: new V3(), hp: Array.from({ length: 10 }, () => new V3()), ht: new Float64Array(10), hn: 0, v: new V3(), leaves: 0 }));
  const fly = Array.from({ length: 6 }, () => ({ on: 0, p: new V3(), was: new V3(), v: new V3(), n: new V3(), q: new Q4(), ax: new V3(), spin: 0, r: 0, seed: 0, press: 1, hand: 0, big: false, t: 0, shed: 0, on_: '', flat: 0, round: 0, who: null, thing: null, from: new V3() }));
  const flat = Array.from({ length: 10 }, () => ({ on: 0, p: new V3(), n: new V3(), q: new Q4(), r: 0, h: 0, seed: 0, rag: 1, t: 0, T: 1, who: null, off: new V3(), rot: 0, thing: null, sink: 0, grow: 0 }));
  const bits = Array.from({ length: MAXC }, () => ({ on: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0, t: 0, T: 1, g: 9.8, gy: 0, a: 0, b: 0, w: 0, to: null, hand: 0, rest: 0, q: new Q4() })), puffs = Array.from({ length: MAXA }, () => ({ on: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 0, s1: 0, a: 0, t: 0, T: 1, k: 0, sd: 0, gy: 0 }));
  const leaves = Array.from({ length: MAXL }, () => ({ on: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0, t: 0, a: 0, b: 0, c: 0, w: 0, hand: -1, ox: 0, oy: 0, oz: 0, rest: 0, col: 0 })), HUE = [0xd0701c, 0xe29a24, 0xa8401c, 0xf0b832, 0x9a6228, 0xe8c244, 0xe07a1c].map(c => new THREE.Color(c));
  let nBit = 0, nPuff = 0, nLeaf = 0;
  const crumb = (x, y, z, vx, vy, vz, s, T, to = null) => { let b = null; for (let k = 0; k < 24; k++) { nBit = (nBit + 1) % MAXC; if (!bits[nBit].on || k === 23) { b = bits[nBit]; break; } } b.on = 1; b.x = x; b.y = y; b.z = z; b.vx = vx; b.vy = vy; b.vz = vz; b.s = s; b.t = 0; b.T = T; b.a = rr(0, 6.3); b.b = rr(0, 6.3); b.w = rr(-9, 9); b.to = to; b.hand = 0; b.rest = 0; b.gy = to || !now.W ? 0 : now.W.floor(x, z); b.g = now.first ? 9.8 : 6.9 * now.S; return b; };
  const puff = snow.puff = (x, y, z, vx, vy, vz, s0, s1, a, T, k = 0) => { let b = null; for (let i = 0; i < MAXA; i++) { nPuff = (nPuff + 1) % MAXA; if (!puffs[nPuff].on) { b = puffs[nPuff]; break; } } if (!b) return; b.on = 1; b.x = x; b.y = y; b.z = z; b.vx = vx; b.vy = vy; b.vz = vz; b.s0 = s0; b.s1 = s1; b.a = a; b.t = 0; b.T = T; b.k = k; b.sd = rnd(); b.gy = now.W ? now.W.floor(x, z) - .02 : -99; };
  const cloud = snow.cloud = (p, n, r, sp, a, T, k = 0) => { for (let i = 0; i < n; i++) { const f = rr(0, 6.3), u = rr(-.4, 1); puff(p.x + Math.cos(f) * r * .5, p.y + u * r * .4, p.z + Math.sin(f) * r * .5, Math.cos(f) * sp * rr(.3, 1), (k ? 1.1 : .4) * sp * rr(.3, 1.3), Math.sin(f) * sp * rr(.3, 1), r * rr(.7, 1.1), r * rr(2.2, 3.6), a * rr(.6, 1), T * rr(.7, 1.2), k); } };
  /* a tree or a roof lets go of its snow: lumps, and powder after them */
  snow.fall = (p, n, wide) => { const u = now.first ? 1 : 2.2; for (let i = 0; i < n; i++) crumb(p.x + rr(-wide, wide), p.y + rr(-.25, .35), p.z + rr(-wide, wide), rr(-.4, .4), rr(-.8, .2), rr(-.4, .4), rr(.006, .021) * u, rr(1.3, 2.6)); cloud(p, 4, wide * .8, .6, .5, 1.5); };
  /* something white that lies there for a while. rag: 0 a round heap, 1 a splash with rays */
  const lay = snow.lay = (p, n, r, h, rag, T, who = null, thing = null) => { let b = flat[0]; for (const f of flat) { if (!f.on) { b = f; break; } if (f.T - f.t < b.T - b.t) b = f; } b.on = 1; b.p.copy(p); b.n.copy(n).normalize(); qa.setFromUnitVectors(UP, b.n); b.q.copy(qa).multiply(qb.setFromAxisAngle(UP, rr(0, 6.3))); b.r = r; b.h = h; b.rag = Math.max(.02, rag); b.seed = rr(1, 60); b.t = 0; b.T = T; b.who = who; b.thing = thing; b.sink = 0; b.grow = 0; if (who) { b.off.set(p.x - who.x, p.y - (who.y || 0), p.z - who.z); b.rot = who.rot || 0; } return b; };

  const clear = snow.clear = () => { for (const h of H) { h.st = 0; h.k = 0; h.after = 0; h.leaves = 0; h.hn = 0; } for (const L of [fly, flat, bits, puffs, leaves]) for (const o of L) { o.on = 0; o.to = o.who = o.thing = null; } const D = now.W && sets.get(now.W); if (D) { D.up = 0; for (const m of D.all) { m.visible = false; m.removeFromParent(); } } };
  /* for the tests: is there still something? */
  snow.count = () => ({ hands: H.filter(h => h.st).length, fly: fly.filter(o => o.on).length, flat: flat.filter(o => o.on).length, bits: bits.filter(o => o.on).length, air: puffs.filter(o => o.on).length, leaves: leaves.filter(o => o.on).length });

  snow.floorAt = (x, z) => now.W ? now.W.floor(x, z) : 0; snow.drawn = () => { let n = 0; for (const D of sets.values()) for (const m of D.all) if (m.parent && m.visible) n++; return n; };

  /* ---------- the squeeze ---------- */
  const tip = { p: null, i: 0 }, game = () => { const g = VR.cur; return rich() && VR.im && VR.stage && VR.mode === 'play' && !ui.menuOn && g && g.first && g.first.snow || null; };
  const may = (W, h, god) => { if (H[h.i].st || W.where() === null || !W.kind()) return false; if (!god) return W.may(h, false); const t = VR.touch[h.i]; if (!t.on || t.lamp || t.p.y > W.floor(t.p.x, t.p.z) + .10) return false; tip.p = t.p; tip.i = h.i; return W.may(tip, true); };
  { const in0 = VR.viewInput; VR.viewInput = (i, dt, ls, rs) => {
    const W = game(), god = VR.persp === 'god'; if (!W) { for (const s of H) s.own = s.ownT = 0; in0(i, dt, ls, rs); return; } let any = 0;
    for (const h of hand3) { const s = H[h.i]; s.sv[4] = 0; if (h.on && h.grip && !s.own && may(W, h, god)) { s.own = 1; take(s, h, W, god); if (h.trigNow && !god) s.ownT = 1; }
      if (!h.gripNow && !h.gripOff) s.own = 0; if (s.own && !god && h.trig && s.st && s.t < .6) { s.ownT = 1; s.want = 1; } if (!h.trigNow) s.ownT = 0; if (s.own && !god && h.trig && !s.ownT && s.st) crush(s, W);
      if (s.st || s.after > 0) { h.rest = Math.max(h.rest, .12); s.tv.copy(h.tv); h.tv.set(0, 0, 0); s.sv[4] = 1; }
      s.sv[0] = h.grip; s.sv[1] = h.gripNow; s.sv[2] = h.trig; s.sv[3] = h.trigNow; if (s.own) { any = 1; h.grip = h.gripNow = 0; } if (s.ownT) { any = 1; h.trig = h.trigNow = 0; } }
    /* what the other hand does is still the game's */
    if (any) { const a = hand3[0], b = hand3[1]; i.act2 = i.act2 && (a.grip || b.grip) ? 1 : 0; i.act2Held = i.act2Held && (a.gripNow || b.gripNow) ? 1 : 0; if (H[0].ownT || H[1].ownT) { i.act = i.act && (a.trig || b.trig) ? 1 : 0; i.actHeld = i.actHeld && (a.trigNow || b.trigNow) ? 1 : 0; } }
    try { in0(i, dt, ls, rs); } finally { for (const h of hand3) { const s = H[h.i]; h.grip = s.sv[0]; h.gripNow = s.sv[1]; h.trig = s.sv[2]; h.trigNow = s.sv[3]; if (s.sv[4]) h.tv.copy(s.tv); } }
  }; }

  /* ---------- up it comes ---------- */
  const take = (s, h, W, god) => {
    s.kind = W.kind(); s.st = 1; s.t = 0; s.k = 0; s.big = god; s.want = 0; s.press = god ? .78 : 0; s.seed = rr(1, 60); s.rise = 0; s.shed = .1; s.tick = 0; s.hn = 0; s.after = 0; s.r = god ? .05 : W.size || .05; const p = god ? VR.touch[h.i].p : h.p, y = W.floor(p.x, p.z), u = god ? now.S : 1; s.from.set(p.x, y, p.z); s.last.copy(s.from); s.p.copy(s.from);
    if (s.kind === 'leaf') { s.leaves = god ? 22 : 17; let n = 0; for (const l of leaves) { if (n >= s.leaves) break; if (l.on) continue; n++; l.on = 1; l.hand = h.i; l.t = 0; l.rest = 0; const f = rr(0, 6.3), c = rr(-1, 1), q = Math.sqrt(1 - c * c), e = (god ? .16 : .062) * Math.pow(rnd(), .5); l.ox = Math.cos(f) * q * e; l.oy = c * e * .8; l.oz = Math.sin(f) * q * e; l.x = p.x + rr(-.1, .1) * u; l.z = p.z + rr(-.1, .1) * u; l.y = y + .03; l.s = (god ? .13 : .074) * rr(.75, 1.2); l.a = rr(0, 6.3); l.b = rr(0, 6.3); l.c = rr(0, 6.3); l.w = rr(4, 9) * (rnd() < .5 ? -1 : 1); l.col = rnd() * HUE.length | 0; } W.scoop(p.x, p.z, god ? .16 : .15, true); VR.buzzHand(h.i, .3, 30); W.rustle && W.rustle(p.x, y + .1, p.z); return; }
    W.scoop(p.x, p.z, god ? .16 : .17, false); say('grab', p.x, y + .1, p.z, god ? .42 : .36, god ? .82 : 1); VR.buzzHand(h.i, .45, 40);
    const n = god ? 8 : 16; for (let k = 0; k < n; k++) { const f = rr(0, 6.3), q = rr(.02, .10) * u; crumb(p.x + Math.cos(f) * q, y + .02, p.z + Math.sin(f) * q, Math.cos(f) * rr(.1, .6) * u, rr(.9, 2.6) * Math.sqrt(u), Math.sin(f) * rr(.1, .6) * u, rr(.004, .011) * (god ? 2.6 : 1), rr(.6, 1.1)); } v1.set(p.x, y + .04, p.z); cloud(v1, god ? 3 : 2, god ? .10 : .09, .35, .30, .7);
  };
  /* white stays on the hand for a moment */
  const whiten = (W, i, n) => { const L = W.skin && !now.god && W.skin(i); if (!L || !L.length) return; for (let k = 0; k < n; k++) { const [m, ax, ay, az] = L[rnd() * L.length | 0], P = m.geometry && m.geometry.attributes.position, N = m.geometry && m.geometry.attributes.normal; if (!P || !N) return; let j = 0, t = 0; for (; t < 14; t++) { j = rnd() * P.count | 0; if (N.getX(j) * ax + N.getY(j) * ay + N.getZ(j) * az > .12) break; } if (t === 14) continue;
    const T = rr(3.5, 8); for (let c = 0; c < 5; c++) { const e = c ? Math.max(0, Math.min(P.count - 1, j + (rr(-3, 4) | 0))) : j; v1.set(N.getX(e), N.getY(e), N.getZ(e)); if (v1.lengthSq() < .1) continue; v1.normalize(); const s = (c ? rr(.0016, .0042) : rr(.0036, .0078)), b = crumb(P.getX(e) + v1.x * s * .1 + (c ? rr(-.006, .006) : 0), P.getY(e) + v1.y * s * .1 + (c ? rr(-.006, .006) : 0), P.getZ(e) + v1.z * s * .1 + (c ? rr(-.006, .006) : 0), 0, 0, 0, s, T * rr(.6, 1), m); b.w = 0; b.hand = i; b.q.setFromUnitVectors(UP, v1).multiply(qb.setFromAxisAngle(UP, rr(0, 6.3))); } } };
  /* the game wants the hand: what is in it falls apart */
  const crush = (s, W) => { if (s.kind === 'leaf') { toss(s, W, .3); return; } for (let k = 0; k < 14; k++) crumb(s.p.x + rr(-.04, .04), s.p.y + rr(-.04, .04), s.p.z + rr(-.04, .04), rr(-.7, .7), rr(-.2, 1), rr(-.7, .7), rr(.005, .014), rr(.7, 1.3)); cloud(s.p, 2, .08, .4, .30, .6); say('hit', s.p.x, s.p.y, s.p.z, .22, 1.2); whiten(W, s.i, 5); s.st = 0; s.after = .3; };

  /* ---------- let go ---------- */
  /* how fast the snow itself was: people let go a little late, so the best of the last moment counts */
  const speed = (s, h, W) => { const n = Math.min(s.hn, 10), v = s.v; let best = -1; v.copy(now.god ? VR.touch[s.i].v : h.v); if (n < 3) return v; best = v.length() * .92; for (let k = 0; k + 2 < n; k++) { const a = (s.hn - 1 - k + 10) % 10, b = (s.hn - 3 - k + 20) % 10, dt = s.ht[a] - s.ht[b]; if (s.ht[(s.hn - 1) % 10] - s.ht[a] > .07 || dt < .004) break; v1.copy(s.hp[a]).sub(s.hp[b]).divideScalar(dt); const l = v1.length(); if (l > best && l < 15 * now.S) { best = l; v.copy(v1); } } return v; };
  const toss = (s, W, k = 1) => { const v = speed(s, hand3[s.i], W); for (const l of leaves) if (l.on && l.hand === s.i) { l.hand = -1; l.t = 0; const j = .25 + .16 * v.length(); l.vx = v.x * k * rr(.65, 1.05) + rr(-j, j); l.vy = v.y * k * rr(.65, 1.05) + rr(-j, j) * .7 + .2; l.vz = v.z * k * rr(.65, 1.05) + rr(-j, j); } s.st = 0; s.after = .5; s.leaves = 0; W.rustle && W.rustle(s.p.x, s.p.y, s.p.z); };
  const throw_ = (s, W) => {
    if (s.kind === 'leaf') { toss(s, W); return; } const v = speed(s, hand3[s.i], W), l = v.length(), u = now.god ? now.S : 1; s.st = 0; s.after = .5; whiten(W, s.i, 8);
    /* a loose handful is no ball: it flies apart */
    if (s.press < .35 && !s.big) { for (let k = 0; k < 30; k++) { const j = .3 + l * .13; crumb(s.p.x + rr(-.045, .045), s.p.y + rr(-.04, .04), s.p.z + rr(-.045, .045), v.x * rr(.5, 1.05) + rr(-j, j), v.y * rr(.5, 1.05) + rr(-j, j), v.z * rr(.5, 1.05) + rr(-j, j), rr(.004, .013), rr(.8, 1.7)); } for (let k = 0; k < 5; k++) { const q = rr(.35, .8); puff(s.p.x, s.p.y, s.p.z, v.x * q + rr(-.3, .3), v.y * q + rr(-.2, .3), v.z * q + rr(-.3, .3), .08, rr(.24, .42), .34, rr(.6, 1)); } if (l > 1.2) VR.buzzHand(s.i, .16, 18); return; }
    let b = fly[0]; for (const f of fly) { if (!f.on) { b = f; break; } if (f.t > b.t) b = f; } b.on = 1; b.p.copy(s.p); b.was.copy(s.p); b.v.copy(v); b.q.copy(s.q); b.r = s.r; b.seed = s.seed; b.press = s.press; b.hand = s.i; b.big = s.big; b.t = 0; b.shed = 0; b.from.copy(s.p); b.ax.set(v.z, rr(-.3, .3) * l, -v.x); if (b.ax.lengthSq() < 1e-6) b.ax.set(1, 0, 0); b.ax.normalize(); b.spin = Math.min(13, 2 + l / u * 1.7); snow.thrown++; VR.buzzHand(s.i, l > 1.5 * u ? .24 : .1, 18);
  };

  /* ---------- where it ends ---------- */
  const burst = (b, W) => {
    b.on = 0; snow.landed++; const big = b.big, u = big ? now.S : 1, sp = Math.min(b.v.length(), 14 * u), n = b.n, on = b.on_; const ref = v3.copy(b.v).addScaledVector(n, -1.75 * b.v.dot(n)).multiplyScalar(.24); snow.last = { on, x: b.p.x, y: b.p.y, z: b.p.z, big };
    const k = big ? 34 : 13 + Math.min(13, sp * 1.6) | 0, s0 = big ? b.r * .085 : .0052; for (let i = 0; i < k; i++) { const f = rr(0, 6.3), q = rr(-1, 1), c = Math.sqrt(1 - q * q), w = (.35 + sp / u * .13) * u * rr(.3, 1.2); v4.set(Math.cos(f) * c, q, Math.sin(f) * c); const d = v4.dot(n); if (d < 0) v4.addScaledVector(n, -1.6 * d); crumb(b.p.x + v4.x * b.r * .6, b.p.y + v4.y * b.r * .6, b.p.z + v4.z * b.r * .6, ref.x * rr(.2, 1.1) + v4.x * w, ref.y * rr(.2, 1.1) + v4.y * w + .35 * u, ref.z * rr(.2, 1.1) + v4.z * w, s0 * (rnd() < .2 ? rr(2, 3.3) : rr(.6, 1.7)), rr(.9, 2)); }
    v1.copy(b.p).addScaledVector(n, b.r * .4); if (big) { cloud(v1, 11, b.r * 2.1, 2.4, .85, 1.6); cloud(v1, 7, b.r * 3.3, 4.2, .46, 2.4); } else cloud(v1, 3 + (sp > 6 ? 2 : 0), b.r * (1.5 + sp * .06), .5 + sp * .07, .55, .8);
    if (on === 'ground') { v1.copy(b.p); if (big) { v1.y = W.floor(v1.x, v1.z) - .015; lay(v1, n, b.r * 1.55, .50, .14, 16); lay(v1, n, b.r * 2.4, .085, .50, 13); W.scoop(b.p.x, b.p.z, b.r * 2.1, false); } else { v1.y = W.floor(v1.x, v1.z) - .004; lay(v1, n, b.r * 1.7, .30, .55, 9); W.scoop(b.p.x, b.p.z, b.r * 2.4, false); } }
    else if (on === 'wall' || on === 'body') { const soft = on === 'body' || b.round; v1.copy(b.p).addScaledVector(n, soft ? -.014 * u : -b.r * .25); lay(v1, n, b.r * (soft ? 1.2 : big ? 1.7 : 1.45 + sp * .055), soft ? .55 : .26, soft ? .60 : .95, on === 'body' ? 5.5 : 13, b.who, b.thing);
      if (b.flat && on === 'wall') { v2.crossVectors(n, Math.abs(n.y) < .9 ? UP : XX).normalize(); for (let i = 0; i < 9; i++) { const f = rr(0, 6.3), q = b.r * rr(1.5, 3.4) * (big ? 1.1 : 1), c = Math.cos(f) * q, d = Math.sin(f) * q; v4.crossVectors(n, v2); const x = v1.x + v2.x * c + v4.x * d, y = v1.y + v2.y * c + v4.y * d, z = v1.z + v2.z * c + v4.z * d, o = crumb(x, y, z, 0, 0, 0, b.r * rr(.05, .19), rr(5, 11)); o.rest = 1; o.w = 0; } } }
    if (on === 'fire') { say('hiss', b.p.x, b.p.y, b.p.z, big ? .55 : .36, big ? .8 : 1.05, 2.4); cloud(b.p, big ? 12 : 7, big ? b.r * 2 : .14, big ? 1.2 : .7, .34, 1.9, 1); } else say(big ? 'big' : 'hit', b.p.x, b.p.y, b.p.z, big ? .75 : cl(.20 + sp * .035, .2, .6) * (on === 'boughs' ? .7 : 1), big ? cl(1.25 - b.r * 1.6, .8, 1.2) : 1, big ? 3 : 2.2);
    VR.buzzHand(b.hand, big ? .5 : .28, big ? 45 : 22); W.land(b);
  };

  /* ---------- time ---------- */
  const count = (m, n) => { m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true; } };
  const step = dt => {
    const W = rich() && VR.im && VR.stage && VR.cur && VR.cur.first && VR.cur.first.snow || null, at = W ? W.where() : null; now.god = VR.persp === 'god'; now.first = !now.god; now.S = now.god ? VR.S || 1 : 1;
    if (W !== now.W || VR.persp !== now.persp || at !== now.at) { clear(); now.W = W; now.persp = VR.persp; now.at = at; } if (!W || at === null || !(dt > 0)) return; dt = Math.min(dt, .05);
    /* a pause: what flies hangs in the air, what is in his hands goes with them */ if (VR.mode !== 'play' || ui.menuOn) { let d = 0; for (const s of H) if (s.st) { s.st = s.k = 0; d = 1; } if (!d) return; for (const l of leaves) if (l.hand >= 0) l.on = 0; dt = 1e-5; }
    let busy = 0; for (const s of H) { if (s.after > 0) s.after -= dt; if (s.st || s.after > 0) busy = 1; } if (!busy) { for (const L of [fly, flat, bits, puffs, leaves]) { for (const o of L) if (o.on) { busy = 1; break; } if (busy) break; } }
    const D = sets.get(W); if (!busy) { if (D && D.up) { D.up = 0; for (const m of D.all) { m.visible = false; m.removeFromParent(); } } return; } const Q = D || make(W); if (!Q.up) { Q.up = 1; const sc = W.scene(); for (const m of Q.all) { m.visible = false; sc.add(m); } }
    if (W.fresh) W.fresh(); const u = now.S; let nb = 0; const M = Q.lump.instanceMatrix.array, A = Q.aS.array, T = Q.aT.array, put = (p, q, r, seed, press, form, gone, thick) => { if (nb >= MAXB) return; ma.compose(p, q, v4.set(r, r, r)).toArray(M, nb * 16); A[nb * 4] = seed; A[nb * 4 + 1] = press; A[nb * 4 + 2] = form; A[nb * 4 + 3] = gone; T[nb++] = thick; };

    /* two handfuls pressed together are one, and larger: so it can be built up, to nearly twice the size */
    { const [a, b] = H; if (now.first && a.st && b.st && a.kind !== 'leaf' && b.kind !== 'leaf' && a.t > .2 && b.t > .2 && a.p.distanceTo(b.p) < (a.r + b.r) * 1.05) { const to = a.r > b.r ? a : b, of = to === a ? b : a; to.r = Math.min((W.size || .05) * 1.9, Math.cbrt(to.r ** 3 + of.r ** 3)); to.want = 1; to.press = Math.min(to.press, .55); of.st = 0; of.after = .25; say('press', to.p.x, to.p.y, to.p.z, .36, .92); whiten(W, 0, 5); whiten(W, 1, 5); for (const i of [0, 1]) VR.buzzHand(i, .5, 60); for (let k = 0; k < 12; k++) crumb(of.p.x + rr(-.05, .05), of.p.y + rr(-.04, .02), of.p.z + rr(-.05, .05), rr(-.4, .4), rr(-.1, .6), rr(-.4, .4), rr(.003, .010), rr(.6, 1.2)); } }
    /* in his hands */
    for (const s of H) {
      const h = hand3[s.i], t = VR.touch[s.i]; s.k += ((s.st ? 1 : 0) - s.k) * (1 - Math.exp(-dt * 16)); if (!s.st) continue; if (!h.on || (now.god && !t.on)) { s.own = 0; crush(s, W); continue; } s.t += dt; s.rise = Math.min(1, s.rise + dt / .16);
      if (now.god) { /* rolled along the ground it grows, up to a villager's head and shoulders */ const f = W.floor(t.p.x, t.p.z), low = t.p.y < f + s.r * .9 + .06, d = Math.hypot(t.p.x - s.last.x, t.p.z - s.last.z); if (s.kind !== 'leaf') { if (low && s.r < .30) { s.r = Math.min(.30, s.r + dt * (s.r < .13 ? .18 : .09) + Math.min(d, .4) * .030); s.tick -= dt + d * .2; if (s.tick <= 0) { s.tick = .15; VR.buzzHand(s.i, .12 + s.r * .6, 14); if (rnd() < .5) say('grab', t.p.x, f + .1, t.p.z, .15 + s.r * .5, .8 - s.r); v1.set(t.p.x, f + .03, t.p.z); if (d > .01) cloud(v1, 1, s.r * .7, .3, .22, .7); } } if (low && d > 1e-4) { v1.set(t.p.z - s.last.z, 0, s.last.x - t.p.x).normalize(); s.q.premultiply(qa.setFromAxisAngle(v1, d / s.r)); } }
        s.last.copy(t.p); s.p.copy(t.p); if (low && s.kind !== 'leaf') s.p.y = Math.max(s.p.y, f + s.r * .80); }
      else { W.palm(h, s.r, s.p, s.q); if (s.rise < 1) { const e = s.rise * s.rise * (3 - 2 * s.rise); v1.copy(s.p); s.p.lerpVectors(s.from, v1, e); }
        /* half a second in his fist, a pull of the trigger, or the other hand on it: pressed */
        if (s.kind !== 'leaf') { const o = hand3[1 - s.i]; if (s.t > .5 || (s.t > .16 && o.on && o.p.distanceTo(s.p) < .17 && (o.grip || o.trig))) s.want = 1; if (s.want && s.press < 1 && s.t > .16) { if (s.press === 0) { say('press', s.p.x, s.p.y, s.p.z, .34, 1); VR.buzzHand(s.i, .55, 70); whiten(W, s.i, 8); for (let k = 0; k < 9; k++) crumb(s.p.x + rr(-.05, .05), s.p.y - .02, s.p.z + rr(-.05, .05), rr(-.35, .35), rr(-.1, .5), rr(-.35, .35), rr(.003, .009), rr(.6, 1.1)); } s.press = Math.min(1, s.press + dt / .17); } } }
      s.hp[s.hn % 10].copy(s.p); s.ht[s.hn % 10] = VR.now; s.hn++;
      if (s.kind === 'leaf') { if (!h.gripNow) toss(s, W); continue; }
      s.shed -= dt * (1 + (now.god ? t.spd / u : h.spd) * 1.6); if (s.shed <= 0) { s.shed = rr(.12, .5) * (s.press > .5 ? 1.5 : .7); const f = rr(0, 6.3); crumb(s.p.x + Math.cos(f) * s.r * .7, s.p.y - s.r * rr(.2, .8), s.p.z + Math.sin(f) * s.r * .7, rr(-.12, .12) * u, rr(-.2, .1), rr(-.12, .12) * u, rr(.0022, .0062) * (now.god ? 3 : 1), rr(.7, 1.3)); }
      if (!h.gripNow) { throw_(s, W); continue; } const e = ss(0, 1, s.rise); put(s.p, s.q, s.r * (1 + (1 - s.press) * .16) * (.35 + .65 * e), s.seed, s.press, 0, 0, 1);
    }
    /* in the air */
    for (const b of fly) { if (!b.on) continue; b.t += dt; const l = b.v.length(), n = Math.min(24, Math.max(1, Math.ceil(l * dt / (b.big ? .16 : .11)))), e = dt / n; let end = 0;
      for (let k = 0; k < n; k++) { b.was.copy(b.p); b.v.y -= (b.big ? 6.9 * u : 9.8) * e; b.v.multiplyScalar(1 - (b.big ? .10 : .16) * e); b.p.addScaledVector(b.v, e); if (b.t > .03 || k) { b.n.set(0, 1, 0); b.who = b.thing = null; b.on_ = ''; b.flat = b.round = 0; if (W.hit(b)) { end = 1; break; } } } if (end) { burst(b, W); continue; } if (b.t > 9 || b.p.y < -40) { b.on = 0; continue; }
      b.q.premultiply(qa.setFromAxisAngle(b.ax, b.spin * dt)); b.shed += l * dt; const gap = b.big ? .55 : .34; while (b.shed > gap) { b.shed -= gap; const j = b.big ? .35 : .12; crumb(b.p.x + rr(-b.r, b.r) * .7, b.p.y + rr(-b.r, b.r) * .7, b.p.z + rr(-b.r, b.r) * .7, b.v.x * .55 + rr(-j, j), b.v.y * .55 + rr(-j, j), b.v.z * .55 + rr(-j, j), (b.big ? b.r * .06 : .0036) * rr(.6, 1.7), rr(.5, 1)); if (l > 3 * u || b.big) puff(b.p.x, b.p.y, b.p.z, b.v.x * .12, b.v.y * .12 + .05, b.v.z * .12, b.r * 1.5, b.r * rr(2.6, 4), b.big ? .26 : .15, rr(.4, .75)); }
      put(b.p, b.q, b.r, b.seed, b.press, 0, 0, 1); }
    /* on walls, on the ground, on somebody's coat */
    for (const f of flat) { if (!f.on) continue; f.t += dt; if (f.t > f.T || (f.thing && f.thing.dead) || (f.who && f.who.gone_ && f.who.gone_())) { f.on = 0; if (f.t < f.T) for (let k = 0; k < 6; k++) crumb(f.p.x, f.p.y, f.p.z, rr(-.5, .5), rr(0, 1), rr(-.5, .5), .01, 1); continue; }
      f.grow = Math.min(1, f.grow + dt / .09); const go = ss(.62, 1, f.t / f.T); if (f.who) { const w = f.who, a = (w.rot || 0) - f.rot, c = Math.cos(a), n = Math.sin(a); v1.set(w.x + f.off.x * c + f.off.z * n, (w.y || 0) + f.off.y, w.z - f.off.x * n + f.off.z * c); qb.setFromAxisAngle(UP, a).multiply(f.q); put(v1, qb, f.r * (.4 + .6 * f.grow), f.seed, 1, f.rag, go, f.h); if (rnd() < dt * 1.6) crumb(v1.x, v1.y, v1.z, rr(-.1, .1), 0, rr(-.1, .1), rr(.004, .009) * (now.god ? 2 : 1), 1); }
      else { if (f.n.y < .5) { f.sink += dt * .006 * u * ss(.3, 1, f.t / f.T); f.p.y -= dt * .006 * u * ss(.3, 1, f.t / f.T); if (rnd() < dt * .7) crumb(f.p.x, f.p.y - f.r * .5, f.p.z, f.n.x * .1, 0, f.n.z * .1, rr(.003, .008) * (now.god ? 2.4 : 1), 1.2); } put(f.p, f.q, f.r * (.4 + .6 * f.grow), f.seed, 1, f.rag, go, f.h); } }
    count(Q.lump, nb); if (nb) for (const a of [Q.aS, Q.aT]) { a.clearUpdateRanges(); a.addUpdateRange(0, nb * a.itemSize); a.needsUpdate = true; }

    /* crumbs */
    { const B = Q.crumb.instanceMatrix.array; let n = 0; for (const b of bits) { if (!b.on) continue; b.t += dt; if (b.t > b.T) { b.on = 0; b.to = null; continue; } const fade = 1 - ss(.7, 1, b.t / b.T); let x = b.x, y = b.y, z = b.z;
      if (b.to) { if (!hand3[b.hand].on) { b.on = 0; b.to = null; continue; } const s = b.s * fade; ma.compose(v1.set(x, y, z), b.q, v4.set(s * 1.5, s * .62, s * 1.25)).premultiply(b.to.matrixWorld).toArray(B, n * 16); n++; continue; }
      else if (!b.rest) { b.vy -= b.g * dt; const k = 1 - Math.min(.9, (.9 + .012 / Math.max(.004, b.s / u)) * dt); b.vx *= k; b.vz *= k; b.vy *= 1 - (1 - k) * .6; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; x = b.x; y = b.y; z = b.z; b.a += b.w * dt; if (b.vy < 0 && y < b.gy + .22 * u) { const f = W.floor(x, z) + b.s * .25; if (y < f) { b.y = y = f; b.rest = 1; b.T = Math.min(b.T, b.t + rr(.8, 2.4)); } } }
      const s = b.s * fade; qa.setFromEuler(eu.set(b.a, b.b, b.a * .6)); v1.set(x, y, z); ma.compose(v1, qa, v4.set(s, s, s)).toArray(B, n * 16); n++; } count(Q.crumb, n); }
    /* powder */
    { const P = Q.aP.array, C = Q.aQ.array; let n = 0; for (const b of puffs) { if (!b.on) continue; b.t += dt; if (b.t > b.T) { b.on = 0; continue; } const k = Math.exp(-dt * (b.k ? .9 : 2.6)); b.vx *= k; b.vz *= k; b.vy = b.vy * k - (b.k ? -.35 : .22) * dt * Math.sqrt(u); b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const q = b.t / b.T; P[n * 4] = b.x; P[n * 4 + 1] = b.y; P[n * 4 + 2] = b.z; P[n * 4 + 3] = 2 * (b.s0 + (b.s1 - b.s0) * (1 - (1 - q) * (1 - q))); C[n * 4] = b.a * Math.min(1, b.t / .04) * (1 - q) * (1 - q); C[n * 4 + 1] = b.sd; C[n * 4 + 2] = b.k; C[n * 4 + 3] = b.gy; n++; } Q.air.geometry.instanceCount = n; Q.air.visible = n > 0; if (n) for (const a of [Q.aP, Q.aQ]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } }
    /* leaves: they are light, so they stop at once, and then they whirl */
    if (Q.leaf) { const m = Q.leaf, B = m.instanceMatrix.array; let n = 0; for (const l of leaves) { if (!l.on) continue; l.t += dt; let s = l.s; if (l.hand >= 0) { const h = H[l.hand]; v1.set(l.ox, l.oy, l.oz).applyQuaternion(h.q).add(h.p); const k = ss(0, 1, h.rise); l.x += (v1.x - l.x) * k; l.y += (v1.y - l.y) * k; l.z += (v1.z - l.z) * k; }
        else if (!l.rest) { const a = l.t * 5.2 + l.a, w = now.first ? 1 : u * .6, k = Math.exp(-dt * 2.7); l.vx = l.vx * k + Math.sin(a) * 3.6 * w * dt; l.vz = l.vz * k + Math.cos(a * .83 + l.b) * 3.6 * w * dt; l.vy = l.vy * k - 2.9 * w * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.z += l.vz * dt; l.a += l.w * dt * .5; l.b += l.w * dt * .23; const f = W.floor(l.x, l.z) + .012; if (l.y < f) { l.y = f; l.rest = 1; l.t = 0; l.a = rr(-.25, .25); l.c = rr(-.25, .25); } }
        else { if (l.t > 9) { l.on = 0; continue; } s *= 1 - ss(6, 9, l.t); } qa.setFromEuler(eu.set(l.a, l.b, l.c)); if (l.hand >= 0) qa.premultiply(H[l.hand].q); v1.set(l.x, l.y, l.z); ma.compose(v1, qa, v4.set(s, s, s)).toArray(B, n * 16); m.instanceColor.setXYZ(n, HUE[l.col].r, HUE[l.col].g, HUE[l.col].b); n++; } count(m, n); if (n) m.instanceColor.needsUpdate = true; }
  };
  { const step0 = VR.viewStep; VR.viewStep = dt => { step0(dt); try { step(dt); } catch (e) { clear(); VR.fault('snow', e); } }; }
}

/* ---------- 40. The room, the table and the showman's chest ----------
   Everything is modelled and lit in Blender (_vr/room) and baked. Three pictures belong to each part: its colour, its light
   (red, green and blue are three separate lamps, so each can burn, flicker and go out on its own) and, close to the player,
   the direction of its surface, for highlights that move with the head. No lights, no shadows, no transparency but flames.
   Metres. The table and the chest stand in rig space; the shell's origin is on the floor under the chest. */
const Room = (() => {
  const T = THREE, H0 = .62, OPEN = 155 * Math.PI / 180, HX = .70, HZ = .62, LY = .34, LZ = -.52, NC = 10;
  const shell = new T.Group(), table = new T.Group(), chest = new T.Group(); shell.name = 'room-shell'; table.name = 'room-table'; chest.name = 'room-chest';
  const pivot = [chest, new T.Group(), new T.Group(), new T.Group()]; pivot[1].position.set(0, LY, LZ); pivot[2].position.set(-HX, 0, HZ); pivot[3].position.set(HX, 0, HZ); for (let i = 1; i < 4; i++) chest.add(pivot[i]);
  const sky = [], cards = [], wings = [], V3 = (x, y, z) => new T.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const part = [0, 1, 2, 3, 4, 5].map(() => new T.Matrix4()), turn = [0, 1, 2, 3, 4, 5].map(() => new T.Matrix3()), lit = new Float32Array(NC), smoke = new Float32Array(NC), want = { n: null };

  /* values every shader shares */
  const U = {
    uTime: { value: 0 }, uOpen: { value: 0 }, uDH: { value: 0 }, uPart: { value: part }, uTurn: { value: turn }, uLit: { value: lit }, uSmoke: { value: smoke }, uWax: { value: 0 }, uRow: { value: new T.Vector2() },
    cCand: { value: V3() }, cLamp: { value: V3() }, cFire: { value: V3() }, cMoon: { value: V3() }, cIn: { value: V3() }, cWarm: { value: V3() }, uFl: { value: new T.Vector4(1, 1, 1, 1) },
    uK: { value: 0 }, uKT: { value: 0 }, uTrip: { value: 0 }, uTint: { value: V3() }, uAmb: { value: V3() }, uDawn: { value: 0 }, uHasSnap: { value: 0 }, tSnap: { value: null }, uEye0: { value: V3(0, H0 + .62, .92) }, uAx: { value: V3() }, uAy: { value: V3() }, uFloor: { value: H0 }, uRoom: { value: 1 },
    tEnv: { value: null }, tDet: { value: null }, tPan: { value: null }, tWin: { value: null }, tLit: { value: null }, uLm: { value: V3(1, 1, 1) }
  };
  const KEYS = o => { const r = {}; for (const k in o) r[k] = o[k]; return r; };

  /* ---------- shaders ---------- */
  const TONE = `
    vec3 tone(vec3 x){ x = clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); return pow(x, vec3(.4545)); }
    float dither(){ return (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; }`;
  /* the eye in the mesh's own space, whatever scale the host gives the player */
  const EYE = 'vec3 eyeHere(){ vec3 t = modelViewMatrix[3].xyz; return -(t * mat3(modelViewMatrix)) / dot(modelViewMatrix[0].xyz, modelViewMatrix[0].xyz); }';
  const NEAR_V = `
    attribute vec4 aPos, aNrm, aMat; attribute vec2 aUv, aDet; uniform vec3 uLo, uS; uniform mat4 uPart[6]; uniform float uDH, uWax, uLit[10], uTime, uLi;
    varying vec2 vUv, vD; varying vec3 vP, vV, vN; varying vec4 vM; varying float vI, vG; flat varying int vPart; ${EYE}
    void main(){ vec3 p = (aPos.xyz / 65534. + .5) * uS + uLo; int k = int(aPos.w + .5); vG = -1.; vPart = 0; vN = aNrm.xyz;
      #ifdef CHEST
        int j = k < 4 ? k : k > 13 ? k - 10 : 0; if (j > 0) { p = (uPart[j] * vec4(p, 1.)).xyz; vN = mat3(uPart[j]) * vN; vPart = j; }
        if (k > 3 && k < 14) { vG = uLit[k - 4]; p.y = mix(.34, p.y, uWax); vI = 0.; }
      #else
        p.y -= aPos.w * uDH;
      #endif
      vP = p; vV = eyeHere() - p; vUv = aUv; vD = aDet * (1. / 4000.); vM = aMat; vI = max(aNrm.w, 0.); vI *= vI * uLi; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
  const LIGHTS = 'uniform vec3 cCand, cLamp, cFire, cMoon, cIn, cWarm; uniform float uTime;';
  /* two light pictures: chest shut and chest open. Only while it opens are both read */
  const LIGHT2 = 'if (uOpen <= .001) { L = texture2D(tLit0, vUv).rgb; L *= L * uLm0; } else { L = texture2D(tLit, vUv).rgb; L *= L * uLm; if (uOpen < .999) { vec3 l0 = texture2D(tLit0, vUv).rgb; L = mix(l0 * l0 * uLm0, L, uOpen); } }';
  const NEAR_F = `
    uniform sampler2D tAlb, tNrm, tLit, tLit0, tDet; uniform samplerCube tEnv; uniform vec3 uLm, uLm0; uniform vec3 uAmb; uniform float uOpen, uTrip; uniform vec2 uRow; uniform mat3 uTurn[6]; uniform vec4 uFl; ${LIGHTS}
    varying vec2 vUv, vD; varying vec3 vP, vV, vN; varying vec4 vM; varying float vI, vG; flat varying int vPart; ${TONE}
    /* the nearest burning candle of a row, as a mirror sees it */
    float row(vec3 r, float sx, float last, float sh){ if (last < 0.) return 0.; vec3 a = vec3(sx, .441, -.40) - vP; float rz = r.z, ar = dot(r, a), t = (ar * rz - a.z) / max(1. - rz * rz, .02) / .20; a.z += clamp(floor(t + .5), 0., last) * .20; float d2 = dot(a, a), c = dot(a, r) * inversesqrt(d2); return exp2((c - 1.) * sh) / (.25 + 6. * d2); }
    void main(){
      vec3 alb = texture2D(tAlb, vUv).rgb, L; ${LIGHT2}
      vec3 det = texture2D(tDet, vD * (vM.z < .5 && vM.z > .2 ? 7. : 4.3)).rgb; float metal = vM.x, gloss = vM.y, d = vM.z < .2 ? det.r : vM.z < .9 ? det.g : det.b; alb = mix(vec3(dot(alb, vec3(.30, .59, .11))), alb, .86) * (.52 + .96 * d);
      vec3 nt = texture2D(tNrm, vUv).rgb, ns = texture2D(tNrm, vUv, 2.7).rgb;
      /* where the surface turns within one pixel, a sharp highlight would break into dashes that sparkle as the head moves: it is spread out instead */
      vec3 q1 = dFdx(nt), q2 = dFdy(nt), q3 = dFdx(vN), q4 = dFdy(vN); float bend = mix(dot(q3, q3) + dot(q4, q4), 4. * (dot(q1, q1) + dot(q2, q2)), metal);
      /* the light pictures are coarser than the carving: what the fine normals add to it is put back here, for the nearer row of candles and for the lamp */
      { vec3 dn = uTurn[vPart] * (nt - ns) * 2., a = vec3((vP.x < 0. ? -.735 : .735) - vP.x, .46 - vP.y, .001 - vP.z * .35), b = vec3(-vP.x * .6, 1.56 - vP.y, 1.02 - vP.z); L.r *= clamp(1. + 1.25 * dot(dn, a) * inversesqrt(dot(a, a)), .15, 2.); L.g *= clamp(1. + 1.15 * dot(dn, b) * inversesqrt(dot(b, b)), .15, 2.); }
      vec3 irr = cCand * L.r + cWarm * L.g + cMoon * L.b + cIn * vI, col = alb * (irr + uAmb * (.30 + .70 * min(dot(L, vec3(7.)), 1.))) * (1. - .55 * metal);
      if (vM.z > .9 && gloss < .02 && vG < 0.) { vec3 n = uTurn[vPart] * (nt * 2. - 1.), v = normalize(vV); float q = 1. - clamp(dot(n, v), 0., 1.); col += irr * vec3(.085, .030, .026) * q * q * smoothstep(-.02, .33, vP.y); }
      #ifndef FLAT
      if (gloss > .02) {
        vec3 n = uTurn[vPart] * (nt * 2. - 1.) + (d - .5) * .10 * metal; if (metal < .99) { vec3 g0 = normalize(vN); if (!gl_FrontFacing) g0 = -g0; n = mix(mix(g0, uTurn[vPart] * (ns * 2. - 1.), .12), n, metal); } n = normalize(n);   /* varnish lies smooth over the grain, gold leaf follows every cut */
        vec3 v = normalize(vV); float nv = clamp(dot(n, v), 0., 1.); vec3 r = reflect(-v, n); float g = clamp(gloss + (d - .5) * .5, .05, .98), fr = 1. - nv; fr *= fr; fr *= fr * (1. - nv);
        vec3 F = mix(vec3(.035), alb * 1.25, metal) + fr * .30 * g * g; vec3 e = textureLod(tEnv, r, max((1. - g) * 5., 7.1 + .5 * log2(bend + 1e-6))).rgb; e *= e; e = cLamp * e.r + cFire * e.g + cMoon * e.b;
        float sh = 6. + 460. * g * g * g; sh /= 1. + sh * 1.2 * bend; float k = sh * .0042; float s = (row(r, -.735, uRow.x, sh) * uFl.x + row(r, .735, uRow.y, sh) * uFl.y) * k * min(1., L.r * 3.5 + .05);
        float occ = clamp(dot(irr, vec3(3.2)), 0., 1.); col += F * (e * 2.3 * occ * mix(.6, 1., g) + cCand * s * 2.6);
      }
      #endif
      if (vG >= 0.) { float h = clamp((vP.y - .352) / .066, 0., 1.); vec3 wax = vec3(1., .50, .17) * (h * h * h * .95 + .05) + vec3(.8, .55, .30) * smoothstep(.86, 1., h) * .35; col = mix(col * 1.1, col * .8 + wax * vG * (.80 + .20 * uFl.z), vM.y > .02 ? 1. : 0.); }
      gl_FragColor = vec4(tone(col) + dither(), 1.); }`;
  const FAR_V = `
    attribute vec4 aPos, aNrm, aMat; attribute vec2 aUv, aDet; uniform vec3 uLo, uS; varying vec2 vUv, vD; varying vec3 vP, vV, vN; varying vec4 vM; ${EYE}
    void main(){ vec3 p = (aPos.xyz / 65534. + .5) * uS + uLo; vP = p; vV = eyeHere() - p; vUv = aUv; vD = aDet * (1. / 4000.); vM = aMat; vN = aNrm.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
  /* ten mirrored wedges round the line from the player's seat to the chest. They are painted on the walls: nothing moves but the paint */
  const KAL = `
    uniform float uK, uKT, uHasSnap; uniform sampler2D tSnap; uniform vec3 uEye0, uAx, uAy, uTint;
    vec3 hue(vec3 c, float a){ float q = abs(a); return mix(c, dot(c, vec3(.3, .59, .11)) * mix(vec3(1.65, .82, .16), a > 0. ? vec3(2., .12, .05) : vec3(.14, 1.12, .24), smoothstep(.16, .40, q)), smoothstep(.14, .56, q) * .74); }
    vec3 bow(float t){ float x = cos(6.2832 * t); return mix(vec3(1., .55, .10), x > 0. ? vec3(1., .02, .025) : vec3(.015, .50, .07), smoothstep(.08, .62, abs(x))); }
    float tri(float x){ return abs(fract(x) - .5) * 2.; }
    vec3 kaleido(vec3 col, vec3 p, float shade){
      vec3 d = normalize(p - uEye0); float r = acos(clamp(dot(d, uAx), -.9999, .9999)) * .31831; const float SG = .628318;
      float a0 = atan(dot(d, uAy), d.x), r0 = mix(.62, .11, pow(uK, .2)), m = smoothstep(r0, r0 + .20, r + .022 * sin(a0 * 10. + uKT * .21) + .012 * sin(a0 * 20. - uKT * .33)); if (m <= .002) return col;
      /* rings turn against each other, so the whole never seems to spin. Dark lead lines part them, as in a rose window */
      float q = r * 4.4 - uKT * .012, i = floor(q), sw = mod(i, 2.) * 2. - 1., f = q - i, z = mod(i, 2.) < .5 ? f : 1. - f, a = abs(mod(a0 + sw * uKT * .040, SG) - SG * .5), b = a + uKT * .045 + i * .7; vec2 w = vec2(cos(b), sin(b)) * (.10 + .86 * z); float px = fwidth(r) * 4.4 + .0008;
      float u1 = tri(z * 2.6 + a * 1.9 - uKT * .031), u2 = tri(a * 4.7 + z * 1.3 + uKT * .043), u3 = tri(z * 4.1 - a * 3.1 + uKT * .027), l1 = abs(u1 - u2) * .30, l2 = abs(u2 - u3) * .22, web = smoothstep(.013 + px * 1.5, .004, l1) + .6 * smoothstep(.010 + px * 1.5, .002, l2);
      vec3 tint = bow(z * .55 + a * 1.1 + i * .23 - uKT * .036 + .16 * step(.5, u1) + .10 * step(.55, u2)); tint *= tint; vec3 kc = tint * (.45 + .75 * u1 * u2);
      /* the little world's own colours, but as gems: hue pushed to the full, light and dark pulled apart, snow turned into coloured glass */
      if (uHasSnap > .5) { vec3 c = textureLod(tSnap, .5 + .48 * w, .4).rgb; c *= c; float hi = max(max(c.r, c.g), max(c.b, .004)), lo = min(min(c.r, c.g), c.b), sat = 1. - lo / hi; vec3 h = c / hi; h *= h * h; h = mix(h * tint * 1.5, h, smoothstep(.15, .60, sat)); h = hue(h, .8 * sin(uKT * .20 + r * 5.)); kc = h * (.10 + 1.15 * hi * hi) + tint * .10 * u1; }
      kc += tint * web * .36; kc *= .10 + .90 * smoothstep(.006, .006 + .016 + px, min(f, 1. - f)); kc *= .50 + .50 * smoothstep(0., .020 + px, a);
      float g = uK * (.44 + .01 * uK); kc *= m * g * (.45 + 1.10 * shade);
      /* yellow and lime look far brighter than violet at the same strength: held down by how bright they look, so that the little world stays the brightest thing in view */
      kc /= 1. + dot(kc, vec3(.21, .72, .07)) / (.045 + .125 * uK); return col * (1. - m * .80 * min(1., uK * 2.6)) + kc; }`;
  const FAR_F = `
    uniform sampler2D tAlb, tLit, tLit0, tDet; uniform samplerCube tEnv; uniform vec3 uLm, uLm0, uAmb; uniform float uOpen; uniform vec4 uFl; ${LIGHTS} ${KAL} ${TONE}
    varying vec2 vUv, vD; varying vec3 vP, vV, vN; varying vec4 vM;
    void main(){
      vec3 alb = texture2D(tAlb, vUv).rgb, L; ${LIGHT2} vec3 det = texture2D(tDet, vD * vec2(1.15, 1.55)).rgb; float d = vM.z < .2 ? det.r : .5 + (det.b - .5) * .6; alb = mix(vec3(dot(alb, vec3(.30, .59, .11))), alb, .88) * (.58 + .84 * d);
      L.g /= 1. + .30 * L.g; float fl = mix(uFl.x, uFl.w, smoothstep(-1.4, 1.4, vP.x)); vec3 lampc = cLamp * .5 + cCand * .5, irr = lampc * (L.r * 1.30) + cFire * (fl * L.g) + cMoon * L.b, col = alb * (irr + uAmb * (.35 + .65 * min(dot(L, vec3(9.)), 1.))) * (1. - .74 * vM.x);
      if (vM.y > .55) { vec3 n = normalize(vN), v = normalize(vV), r = reflect(-v, n); float nv = clamp(dot(n, v), 0., 1.), fr = 1. - nv; fr *= fr; fr *= fr * (1. - nv); vec3 e = textureLod(tEnv, r, (1. - vM.y) * 6. + .6).rgb; e *= e; e += vec3(.010) * vM.x; col += (mix(vec3(.05), alb * 1.6, vM.x) + fr * .5) * (cLamp * e.r + cFire * (fl * e.g) + cMoon * e.b) * 2.2 * clamp(dot(irr, vec3(4.)) + .15, 0., 1.); vec3 q = vec3(0., 2.18, 1.02) - vP; float s1 = max(dot(q, r) * inversesqrt(dot(q, q)), 0.); q = vec3(sign(vP.x) * .735, 1.06, clamp(vP.z, -.4, .4)) - vP; float s2 = max(dot(q, r) * inversesqrt(dot(q, q)), 0.), sh = exp2(vM.y * 6.6 + 1.5); col += mix(vec3(.05), alb * 1.4, vM.x) * (cLamp * pow(s1, sh) * .55 + cCand * pow(s2, sh) * .55) * min(1., L.r * 14.) * vM.y; }
      if (uK > .003) col = kaleido(col, vP, min(dot(irr, vec3(.42)), .9)); else col += alb * uTint;
      gl_FragColor = vec4(tone(col) + dither(), 1.); }`;
  /* things that shine: 0 the window's night, 1 embers, 2 lamp glass, 3 the white inside of the lamp's shade */
  const GLOW_V = `attribute vec4 aPos, aNrm, aMat; attribute vec2 aUv; uniform vec3 uLo, uS; varying vec3 vP, vV, vN; varying float vK; varying vec2 vUv; ${EYE}
    void main(){ vec3 p = (aPos.xyz / 65534. + .5) * uS + uLo; vP = p; vV = eyeHere() - p; vN = aNrm.xyz; vK = aPos.w; vUv = aUv; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
  const GLOW_F = `
    uniform sampler2D tWin; uniform float uDawn; uniform vec4 uFl; uniform vec4 uWin; ${LIGHTS} ${TONE} varying vec3 vP, vV, vN; varying float vK; varying vec2 vUv;
    float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 u = i.xy + i.z * vec2(37., 17.); vec4 a = vec4(h1(u), h1(u + vec2(1., 0.)), h1(u + vec2(0., 1.)), h1(u + 1.)), b = vec4(h1(u + vec2(37., 17.)), h1(u + vec2(38., 17.)), h1(u + vec2(37., 18.)), h1(u + vec2(38., 18.))); a = mix(a, b, f.z); return mix(mix(a.x, a.y, f.x), mix(a.z, a.w, f.x), f.y); }
    /* flakes on a sheet of air t metres behind the glass */
    float flakes(vec2 p, float s, float sp, float seed){ p.x += sin(uTime * .35 + p.y * 1.7 + seed) * .06; p.y += uTime * sp; vec2 g = p / s, i = floor(g), f = fract(g) - .5; float h = h1(i + seed * 7.); vec2 o = vec2(fract(h * 57.) - .5, fract(h * 91.) - .5) * .7; float r = .045 + .065 * fract(h * 131.); return h > .40 ? smoothstep(r, r * .35, length(f - o)) : 0.; }
    void main(){ vec3 c;
      if (vK < .5) { vec3 d = -vV; d /= -d.z; vec2 w = vP.xy, sl = d.xy + (w - uWin.xy) / 16.; vec3 s = texture2D(tWin, vec2(sl.x / 1.3, (sl.y + .45) / 1.05)).rgb; s *= s; float dn = uDawn * smoothstep(-.1, .42, sl.y); s = mix(s, s * vec3(1.2, 1.12, 1.05) + vec3(.060, .036, .036) * smoothstep(-.12, .10, sl.y) * smoothstep(.60, .02, sl.y), uDawn);
        float f = 0.; f += flakes(w + d.xy * .45, .115, .42, 1.) * .9; f += flakes(w + d.xy * 1.1, .145, .50, 2.) * .75; f += flakes(w + d.xy * 2.3, .21, .55, 3.) * .6; f += flakes(w + d.xy * 4.5, .32, .62, 4.) * .5; f += flakes(w + d.xy * 9., .50, .7, 5.) * .4; c = s * 1.9 + f * vec3(.20, .27, .42);
        /* frost creeps in from the corners of every pane */
        vec2 q = abs(fract(vUv * vec2(4., 3.)) - .5) * 2.; float fr = n3(vec3(vP.xy * 46., 1.)) * .55 + n3(vec3(vP.xy * 130., 2.)) * .35, e = smoothstep(.75, 1.75, q.x * q.x * q.x + q.y * q.y * q.y + fr * .9); c = mix(c, vec3(.080, .125, .22) * (.55 + fr), e * .85); c += cFire * .004 * e; c *= cMoon.b * 1.35; }
      else if (vK < 1.5) { float t = uTime, a = n3(vP * 30. + vec3(0., t * .10, 0.)), b = n3(vP * 85. - vec3(t * .22, 0., 0.)), h = a * .7 + b * .45, g = smoothstep(.34, .86, h + .16 * sin(t * .9 + vP.x * 21.) + (uFl.x - 1.) * .5); g *= g; c = mix(vec3(.030, .009, .005), vec3(1.05, .155, .018), g) + vec3(.95, .42, .08) * smoothstep(.70, 1.05, h) * g; c *= .40 + .60 * max(vN.y, 0.); c *= min(cFire.r, 1.4) * .95 * uFl.x; }
      else if (vK < 2.5) { vec3 n = normalize(vN), v = normalize(vV); float k = clamp(dot(n, v), 0., 1.); c = vec3(1., .56, .20) * (.35 + 2.4 * k * k) * uFl.w * cLamp.r * .55; }
      else { float h = clamp((vP.y - 2.234) * 9.5, 0., 1.); c = mix(vec3(1., .47, .17), vec3(1., .68, .36), h) * (.09 + .60 * h * h) * cLamp.r * uFl.w; }
      gl_FragColor = vec4(tone(c) + dither(), 1.); }`;
  /* flames: small cards that turn to the eye, drawn last, only ever adding light. Kinds: 0 candle, 1 halo, 2 smoke, 3 log fire.
     One draw call for all of them. Lights 0 to 9 are the candles of the chest; 10 (fire) and 11 (lamp) belong to the room: they stand on its floor and go when it is hidden */
  const FLAME_V = `
    attribute vec3 aC; attribute vec2 aQ; attribute vec4 aT; uniform float uTime, uLit[10], uSmoke[10], uWax, uFloor, uRoom; uniform vec3 cFire, cLamp; varying vec2 vQ; varying vec2 vS; varying float vA; flat varying int vKind; ${EYE}
    void main(){ vKind = int(aT.x + .5); int i = int(aT.y + .5); vec3 c0 = aC; if (i > 9) c0.y -= uFloor; vec3 e = eyeHere() - c0; vec3 f = normalize(vec3(e.x, 0., e.z)), sd = vec3(f.z, 0., -f.x), up = vec3(0., 1., 0.); float a = i < 10 ? uLit[i] : i == 10 ? min(cFire.r * 1.2, 1.) : min(cLamp.r * 1.2, 1.); vec2 q = aQ; float s = aT.w, ph = aT.z * 6.283, t = uTime; vec3 p = c0; if (i > 9 && uRoom < .5) { gl_Position = vec4(0., 0., 2., 1.); vA = 0.; vQ = q; vS = vec2(0.); return; } vS = vec2(aT.z, t);
      if (vKind == 0) { float sw = (sin(t * 2.1 + ph) + .6 * sin(t * 5.3 + ph * 2.) + .35 * sin(t * 11.7 + ph * 3.)) * .055, st = (1. + .07 * sin(t * 7.1 + ph) + .05 * sin(t * 17.3 + ph * 1.7)) * (.35 + .65 * a); vec3 dv = normalize(e); up = normalize(mix(up, normalize(up - dv * dot(up, dv)), .35)); p += sd * (q.x * .0125 * s + sw * q.y * q.y * .045 * s) + up * q.y * .047 * s * st; if (a < .01) p = c0; }
      else if (vKind == 1) { vec3 dv = normalize(e), rx = normalize(cross(vec3(0., 1., 0.), dv)), uy = cross(dv, rx); p += (rx * q.x + uy * (q.y * 2. - 1.)) * .058 * s * (.94 + .06 * sin(t * 9. + ph)) + vec3(0., .012 * s, 0.); if (a < .01) p = c0; }
      else if (vKind == 2) { float k = uSmoke[i]; a = k; p += sd * (q.x * (.004 + .016 * q.y) + sin(q.y * 7. - t * 2.2 + ph) * .012 * q.y) + up * q.y * .17; if (k < .01) p = c0; }
      else { float sw = sin(t * 3.1 + ph) * .10 + sin(t * 7.7 + ph * 2.) * .05; p += sd * (q.x * .078 * s + sw * q.y * q.y * .10) + up * q.y * .19 * s * (.82 + .18 * sin(t * 4.7 + ph * 3.) + .08 * sin(t * 13. + ph)); }
      vA = i < 10 ? a * uWax : a; vQ = q; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
  const FLAME_F = `
    varying vec2 vQ, vS; varying float vA; flat varying int vKind;
    float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }
    void main(){ vec3 c; float x = vQ.x, y = vQ.y;
      if (vKind == 0) { float w = .78 * pow(clamp(y * 1.05, 0., 1.), .42) * pow(clamp(1. - y, 0., 1.), .72) * 1.45, d = abs(x) / max(w, .001), b = smoothstep(1., .55, d), core = smoothstep(.75, .1, d) * smoothstep(.06, .34, y) * smoothstep(1., .55, y); c = vec3(1., .42, .09) * b * .85 + vec3(1., .80, .42) * core; c *= smoothstep(0., .16, y); c += vec3(.10, .22, .75) * b * smoothstep(.30, .02, y) * .55; c *= 1. - .55 * exp(-x * x * 30.) * smoothstep(.30, .10, y); }
      else if (vKind == 1) { float r2 = x * x + (y * 2. - 1.) * (y * 2. - 1.); float g = max(1. - r2, 0.); c = vec3(1., .46, .14) * (g * g * g * .30 + pow(g, 12.) * .25); }
      else if (vKind == 2) { float g = max(1. - x * x, 0.); c = vec3(.26, .27, .30) * g * g * smoothstep(0., .08, y) * pow(1. - y, 1.3) * .7; }
      else { float n = vn(vec2(x * 2.3 + vS.x * 9., y * 2.6 - vS.y * 1.9)) * .6 + vn(vec2(x * 5. - vS.x * 5., y * 5.5 - vS.y * 3.3)) * .4, w = pow(clamp(1. - y, 0., 1.), .8), k = smoothstep(.10, .85, (1. - abs(x) / max(w, .001)) * .90 + n * .85 - .44 - y * .28); c = mix(vec3(.62, .10, .012), vec3(1., .62, .20), k * k) * k * smoothstep(0., .16, y) * .72; }
      gl_FragColor = vec4(c * vA, 0.); }`;
  /* the flat panels: painted boards on the doors, velvet with stars behind the little world */
  const PAN_V = `attribute vec3 aOpen; attribute vec2 aLuv; varying vec2 vUv, vL; varying vec3 vO, vV; ${EYE} void main(){ vUv = uv; vL = aLuv; vO = aOpen; vV = eyeHere() - position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
  const PAN_F = `
    uniform sampler2D tPan, tLit, tDet; uniform vec4 uRect; uniform vec3 uLm; uniform float uOpen, uArt, uGain; uniform sampler2D tArt; ${LIGHTS} ${TONE} varying vec2 vUv, vL; varying vec3 vO, vV;
    void main(){ vec3 L = texture2D(tLit, vL).rgb; L *= L * uLm; vec3 irr = cCand * L.r + cWarm * L.g + cMoon * L.b, a = uArt > .5 ? texture2D(tArt, vUv).rgb : texture2D(tPan, uRect.xy + vUv * uRect.zw).rgb; a = pow(a, vec3(2.2)); float d = texture2D(tDet, vUv * vec2(2.9, 1.5)).g; a *= .75 + .5 * d;
      vec3 c = a * irr * uGain; vec3 n = normalize(cross(dFdx(vV), dFdy(vV))), v = normalize(vV); float fr = 1. - abs(dot(n, v)); fr *= fr; c += irr * fr * fr * .05; gl_FragColor = vec4(tone(c) + dither(), 1.); }`;
  const SKY_F = `
    uniform sampler2D tLit, tDet; uniform vec3 uLm; ${LIGHTS} ${TONE} varying vec2 vUv, vL; varying vec3 vO, vV; float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float star(vec2 p, float s, float seed){ vec2 g = p / s, i = floor(g), f = fract(g) - .5; float h = h1(i + seed); if (h < .55) return 0.; vec2 o = f - vec2(fract(h * 57.) - .5, fract(h * 91.) - .5) * .62; float r = length(o) * s, a = atan(o.y, o.x), k = .0016 + .0030 * fract(h * 131.); a = abs(fract(a / 6.28318 * (h > .85 ? 8. : 5.) + h) - .5) * 2.; return smoothstep(k * (.38 + .62 * a * a * a), 0., r - .0006); }
    void main(){ vec3 L = texture2D(tLit, vL).rgb; L *= L * uLm; vec3 irr = cCand * L.r + cWarm * L.g + cMoon * L.b; float n = texture2D(tDet, vUv * vec2(5., 5.)).b; vec3 a = mix(vec3(.0026, .0031, .0072), vec3(.0050, .0058, .0118), n); float s = star(vO.xy, .071, 3.) + star(vO.xy + 9., .043, 11.) * .7; vec3 c = a * (irr + .06) + vec3(.80, .52, .19) * min(s, 1.) * (irr * .75 + cWarm * .012 + .010); gl_FragColor = vec4(tone(c) + dither(), 1.); }`;

  /* ---------- building ---------- */
  const mats = {}, meshes = {};
  function geom(J, bin, d) {
    const g = new T.BufferGeometry(), a = (T_, k, n, norm) => new T.BufferAttribute(new T_(bin, d[k][0], d[k][1]), n, norm);
    g.setAttribute('aPos', a(Int16Array, 'pos', 4, false)); g.setAttribute('aNrm', a(Int8Array, 'nrm', 4, true)); g.setAttribute('aUv', a(Uint16Array, 'uv', 2, true)); g.setAttribute('aDet', a(Int16Array, 'det', 2, false)); g.setAttribute('aMat', a(Uint8Array, 'mat', 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin, d.idx[0], d.idx[1]), 1));
    const c = V3(d.lo[0] + d.s[0] / 2, d.lo[1] + d.s[1] / 2, d.lo[2] + d.s[2] / 2); g.boundingSphere = new T.Sphere(c, Math.hypot(d.s[0], d.s[1], d.s[2]) / 2 + 1); g.boundingBox = new T.Box3(V3(...d.lo), V3(d.lo[0] + d.s[0], d.lo[1] + d.s[1], d.lo[2] + d.s[2])); return g;
  }
  const box = d => ({ uLo: { value: V3(...d.lo) }, uS: { value: V3(...d.s) } }), noHit = () => { };
  function add(name, g, m, to, order = 0) { m.userData.vr = false; m.toneMapped = false; const o = new T.Mesh(g, m); o.name = 'room-' + name; o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = order; o.raycast = noHit; to.add(o); mats[name] = m; meshes[name] = o; return o; }
  function flames(list, to, name) {
    const C = [], Q = [], K = [], I = []; for (const [c, kind, idx, seed, s] of list) { const b = C.length / 3; for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { C.push(...c); Q.push(x, y); K.push(kind, idx, seed, s); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('aC', new T.Float32BufferAttribute(C, 3)); g.setAttribute('aQ', new T.Float32BufferAttribute(Q, 2)); g.setAttribute('aT', new T.Float32BufferAttribute(K, 4)); g.setIndex(I); g.boundingSphere = new T.Sphere(V3(), 9);
    return add(name, g, new T.ShaderMaterial({ uniforms: KEYS(U), vertexShader: FLAME_V, fragmentShader: FLAME_F, transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, side: T.DoubleSide }), to, 20);
  }
  /* a flat panel from its four corners (closed position, rig space), with where it stands when the chest is open */
  const _m = new T.Matrix4(), _v = V3();
  function matrices(t, M) { M[1].makeRotationX(-t * Math.PI / 2); M[2].makeRotationY(-t * OPEN); M[3].makeRotationY(t * OPEN); for (let i = 1; i < 4; i++) { const p = pivot[i].position; if (M === part) turn[i].setFromMatrix4(M[i]); M[i].premultiply(_m.makeTranslation(p.x, p.y, p.z)).multiply(_m.makeTranslation(-p.x, -p.y, -p.z)); } return M; }
  const wide = matrices(1, [0, 1, 2, 3].map(() => new T.Matrix4()));
  function flat(d, mat, nx, ny, vr) {
    const P = [], O = [], N = [], UVs = [], L = [], I = [], k = d.part, piv = pivot[k].position, q = d.q, rows = d.rows || null, vs = []; for (let j = 0; j <= ny; j++) vs.push(j / ny);
    const put = (x, y, z, u, v, lu, lv, n) => { P.push(x - (k ? piv.x : 0), y - (k ? piv.y : 0), z - (k ? piv.z : 0)); _v.set(x, y, z); if (k) _v.applyMatrix4(wide[k]); O.push(_v.x, _v.y, _v.z); N.push(...n); UVs.push(u, v); L.push(lu, lv); };
    for (const v of vs) for (let i = 0; i <= nx; i++) { const u = i / nx, at = c => (q[0][c] * (1 - u) + q[1][c] * u) * (1 - v) + (q[3][c] * (1 - u) + q[2][c] * u) * v; put(at(0), at(1), at(2), u, vr ? vr[0] + (vr[1] - vr[0]) * v : v, d.l[0] + (d.l[4] ? v : u) * d.l[2], d.l[1] + (d.l[4] ? 1 - u : v) * d.l[3], d.n); }
    if (d.ledge) for (let i = 0; i <= nx; i++) { const u = i / nx, x = q[3][0] * (1 - u) + q[2][0] * u; put(x, d.ledge[0], d.ledge[1], u, vr ? vr[1] : 1, d.l[0] + (d.l[4] ? 1 : u) * d.l[2], d.l[1] + (d.l[4] ? 1 - u : 1) * d.l[3], d.n); }
    const R = ny + (d.ledge ? 1 : 0), w = nx + 1; for (let j = 0; j < R; j++) for (let i = 0; i < nx; i++) { const a = j * w + i; I.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UVs, 2)); g.setAttribute('aOpen', new T.Float32BufferAttribute(O, 3)); g.setAttribute('aLuv', new T.Float32BufferAttribute(L, 2)); g.setIndex(I); const o = new T.Mesh(g, mat); mat.userData.vr = false; mat.toneMapped = false; pivot[k].add(o); return o;
  }
  /* adds the second panel, where it stands when the chest is open, to the first. Then one draw call does for both: open() switches between the two ways */
  let backN = Infinity; const upN = V3();
  function both(a, b) {
    const A = a.geometry, B = b.geometry, n = A.attributes.position.count, piv = wide[1], I = Array.from(A.index.array); backN = I.length; for (const i of B.index.array) I.push(i + n);
    for (const k of ['position', 'normal', 'uv', 'aOpen', 'aLuv']) { const x = A.attributes[k], y = B.attributes[k], q = new Float32Array(x.array.length + y.array.length); q.set(x.array); q.set(k === 'position' ? B.attributes.aOpen.array : y.array, x.array.length); if (k === 'normal') for (let i = 0; i < y.count; i++) { upN.fromBufferAttribute(y, i).transformDirection(piv).toArray(q, x.array.length + i * 3); } A.setAttribute(k, new T.BufferAttribute(q, x.itemSize)); }
    A.setIndex(I); A.boundingSphere = null; A.boundingBox = null; A.computeBoundingSphere(); A.setDrawRange(0, backN);
  }
  const grab = async url => {
    try { const r = await fetch(url); if (!r.ok) throw 0; return await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
    catch (e) { return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('Room picture missing: ' + url)); im.src = url; }); }
  };
  const pic = async (url, o = {}) => {
    const im = await grab(url); if (o.stack) return pile(im, o); const t = new T.Texture(im); t.flipY = false; t.colorSpace = o.srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = o.tile ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.anisotropy = o.an || 1; t.minFilter = T.LinearMipmapLinearFilter; if (im.close) t.onUpdate = () => { const size = { width: im.width, height: im.height }; im.close(); t.image = size; t.onUpdate = null; };   /* once on the chip the picture itself can go; who packs it later still needs its size */
    t.needsUpdate = true; return t;
  };
  /* three grey pictures one under the other become red, green and blue: that way webp cannot smear one into the next */
  function pile(im, o) { const w = im.width, h = im.height / 3 | 0, c = document.createElement('canvas'); c.width = w; c.height = h * 3; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const s = x.getImageData(0, 0, w, h * 3).data, d = new Uint8Array(w * h * 4), n = w * h * 4; for (let i = 0; i < n; i += 4) { d[i] = s[i]; d[i + 1] = s[i + n]; d[i + 2] = s[i + 2 * n]; d[i + 3] = 255; } const t = new T.DataTexture(d, w, h); t.colorSpace = T.NoColorSpace; t.wrapS = t.wrapT = o.tile ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = o.an || 1; t.needsUpdate = true; return t; }
  /* six small faces side by side in one picture */
  const cube = async url => { const im = await grab(url), n = im.height, f = []; for (let i = 0; i < 6; i++) { const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').drawImage(im, -i * n, 0); f.push(c); } const t = new T.CubeTexture(f); t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.flipY = false; t.needsUpdate = true; return t; };

  function artMaterial(texture, gain = 1) { const m = new T.ShaderMaterial({ uniforms: { ...KEYS(U), tLit: { value: mats.chest ? mats.chest.uniforms.tLit.value : null }, uLm: { value: mats.chest ? mats.chest.uniforms.uLm.value : V3(1, 1, 1) }, uRect: { value: new T.Vector4(0, 0, 1, 1) }, uArt: { value: 1 }, tArt: { value: texture }, uGain: { value: gain } }, vertexShader: PAN_V, fragmentShader: PAN_F }); m.userData.vr = false; m.toneMapped = false; return m; }

  async function load(base = '/vr/room/', onProgress = () => { }) {
    const J = await (await fetch(base + 'room.json')).json(); let done = 0; const all = Object.keys(J.pics).length + 2, tick = x => { onProgress(++done / all); return x; }; const v = '?v=' + J.v, P = {};
    const binP = fetch(base + J.bin + v).then(r => { if (!r.ok) throw new Error('Room mesh missing'); return r.arrayBuffer(); }).then(tick);
    await Promise.all(Object.entries(J.pics).map(([k, o]) => (o.cube ? cube(base + o.f + v) : pic(base + o.f + v, o)).then(t => { P[k] = tick(t); }))); const bin = await binP, near = (n, def) => { const d = J.mesh[n], L = J.light[n]; return new T.ShaderMaterial({ defines: def, uniforms: { ...KEYS(U), ...box(d), tAlb: { value: P[n + '_a'] }, tNrm: { value: P[n + '_n'] }, tLit: { value: P[n + '_l'] }, tLit0: { value: P[n + '_l0'] }, uLm: { value: V3(...L.lo) }, uLm0: { value: V3(...L.lc) }, uLi: { value: L.li || 0 } }, vertexShader: NEAR_V, fragmentShader: NEAR_F, side: T.DoubleSide }); }, far = n => new T.ShaderMaterial({ uniforms: { ...KEYS(U), ...box(J.mesh[n]), tAlb: { value: P[n + '_a'] }, tLit: { value: P[n + '_l'] }, tLit0: { value: P[n + '_l0'] }, uLm: { value: V3(...J.light[n].lo) }, uLm0: { value: V3(...J.light[n].lc) } }, vertexShader: FAR_V, fragmentShader: FAR_F, side: n === 'props' ? T.DoubleSide : T.FrontSide });
    U.tEnv.value = P.env; U.tDet.value = P.det; U.tPan.value = P.pan; U.tWin.value = P.win; const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true; U.tSnap.value = blank; Room.blank = blank;
    add('chest', geom(J, bin, J.mesh.chest), near('chest', { CHEST: 1 }), chest); add('table', geom(J, bin, J.mesh.table), near('table', {}), table); add('shell', geom(J, bin, J.mesh.shell), far('shell'), shell); add('props', geom(J, bin, J.mesh.props), far('props'), shell);
    add('glow', geom(J, bin, J.mesh.glow), new T.ShaderMaterial({ uniforms: { ...KEYS(U), ...box(J.mesh.glow), uWin: { value: new T.Vector4(...J.win) } }, vertexShader: GLOW_V, fragmentShader: GLOW_F }), shell);
    U.tLit = mats.chest.uniforms.tLit; U.uLm = mats.chest.uniforms.uLm; const SHUT = { tLit: mats.chest.uniforms.tLit0, uLm: mats.chest.uniforms.uLm0 }, pm = (r, shut) => new T.ShaderMaterial({ uniforms: { ...KEYS(U), uRect: { value: new T.Vector4(...r) }, uArt: { value: 0 }, tArt: { value: blank }, uGain: { value: 1 }, ...(shut ? SHUT : {}) }, vertexShader: PAN_V, fragmentShader: PAN_F }), sm = () => new T.ShaderMaterial({ uniforms: KEYS(U), vertexShader: PAN_V, fragmentShader: SKY_F }), Q = J.panels, H = .34 + .065, HA = H + .015 + 1.02;
    sky.push(flat(Q.skyB, sm(), 6, 3, [0, H / HA]), flat(Q.skyL, sm(), 6, 6, [(H + .015) / HA, 1])); both(sky[0], sky[1]); cards.push(flat(Q.cardL, pm([0, 0, .5, .5], 1), 4, 2), flat(Q.cardR, pm([.5, 0, .5, .5], 1), 4, 2)); wings.push(flat(Q.wingL, pm([0, .5, .5, .5]), 4, 2), flat(Q.wingR, pm([.5, .5, .5, .5]), 4, 2));
    ['skyBack', 'skyLid'].forEach((n, i) => sky[i].name = 'room-' + n); ['cardLeft', 'cardRight'].forEach((n, i) => cards[i].name = 'room-' + n); ['wingLeft', 'wingRight'].forEach((n, i) => wings[i].name = 'room-' + n);
    const cl = []; J.candles.forEach((c, i) => { cl.push([[c[0], c[1] + J.ch * .985, c[2]], 0, i, (i * .37) % 1, 1], [[c[0], c[1] + J.ch * 1.05, c[2]], 1, i, (i * .37) % 1, 1], [[c[0], c[1] + J.ch * 1.03, c[2]], 2, i, (i * .37) % 1, 1]); }); flames(cl.concat(J.fires), chest, 'flames').onBeforeRender = () => { U.uRoom.value = shell.visible ? 1 : 0; };
    const t0 = Math.max(openT, 0); openT = -1; open(t0); if (!placed) setTable(H0); mood(9); onProgress(1); return Room;
  }

  /* ---------- what the host calls ---------- */
  let openT = -1, placed = false; const now = { lamp: 1, fire: 1, moon: 1, cand: 0, inn: 0, wax: 0 }, ic = V3(1, .75, .45);
  function setTable(H) { placed = true; U.uDH.value = H - H0; U.uFloor.value = H; shell.position.set(0, -H, 0); U.uEye0.value.set(0, H + .62, .92); const a = U.uAx.value.set(0, .10 - .62, -.92).normalize(); U.uAy.value.set(1, 0, 0).cross(a); }
  function open(t) {
    t = clamp(t, 0, 1); if (t === openT) return; openT = t; matrices(t, part); lean(t); pivot[1].rotation.x = -t * Math.PI / 2; pivot[2].rotation.y = -t * OPEN; pivot[3].rotation.y = t * OPEN; U.uOpen.value = sst(.15, .95, t);
    for (const c of cards) c.visible = t < .72; for (const w of wings) w.visible = t > .22; for (const s of sky) s.visible = t > .01; if (sky.length) { sky[0].geometry.setDrawRange(0, t < 1 ? backN : Infinity); if (t >= 1) sky[1].visible = false; }
  }
  /* carved frames for two pictures of .60 x .47 that lean on the shut chest; they leave the way the host's pictures do */
  let framed = false; function frames(on) { framed = !!on; const t = openT; openT = -1; open(t); }
  function lean(e) { const t = .5 - Math.sin(Math.asin(clamp(1 - 2 * e, -1, 1)) / 3), q = sst(0, .28, t), k = framed && q < 1 ? 1 - .25 * q : 0; for (let i = 4; i < 6; i++) part[i].makeScale(k, k, k).setPosition(0, -.5 * q * q, 0); }
  function candles(n) { want.n = n === null || n === undefined ? null : clamp(Math.round(n), 0, NC); }
  /* how bright each light is in each mood: lamp, fire, moon */
  const MOOD = { doors: [1, 1, 1], fp: [.60, .97, .85], kn: [.44, .95, 1.25] }, WARM = { cand: V3(1, .55, .23), lamp: V3(1, .635, .335), fire: V3(1, .335, .085) };
  let cur = MOOD.doors, trip = 0, night = 0;
  function mood(dt) {
    const k = 1 - Math.exp(-dt * 1.6), n = want.n; now.lamp += (cur[0] - now.lamp) * k; now.fire += (cur[1] - now.fire) * k; now.moon += (cur[2] * (1 + .35 * night) - now.moon) * k; now.wax += ((n === null ? 0 : 1) - now.wax) * (1 - Math.exp(-dt * 5)); if (dt > 5) { now.wax = n === null ? 0 : 1; now.lamp = cur[0]; now.fire = cur[1]; now.moon = cur[2]; }
    let sum = 0, L = 0, R = 0; for (let i = 0; i < NC; i++) { const on = n !== null && i < n, w = lit[i]; lit[i] += ((on ? 1 : 0) - w) * (1 - Math.exp(-dt * (on ? 7 : 14))); if (!on && w > .5 && lit[i] <= .5) smoke[i] = 1; smoke[i] = Math.max(0, smoke[i] - dt * .30); if (lit[i] < .004) lit[i] = 0; sum += lit[i]; if (lit[i] > .4) { if (i % 2) R = (i >> 1) + 1; else L = (i >> 1) + 1; } }
    now.cand = sum / NC; U.uRow.value.set(L - 1, R - 1); U.uWax.value = now.wax < .002 ? 0 : now.wax; U.uRoom.value = shell.visible ? 1 : 0; if (meshes.flames) meshes.flames.visible = now.wax > .01 || shell.visible;
  }
  const fli = (t, a, b) => .5 * Math.sin(t * 7.3 * a + b) * Math.sin(t * 3.1 * a + b * 2.1) + .3 * Math.sin(t * 13.7 * a + b * 1.3) * Math.sin(t * 1.7 + b) + .2 * Math.sin(t * 23.1 * a + b * 3.7);
  function update(dt, s) {
    const t = U.uTime.value = s.time % 3600, kk = clamp(s.k || 0, 0, 1); cur = MOOD[s.mood] || MOOD.doors; night = s.night || 0; trip += ((s.trip || 0) - trip) * Math.min(1, dt * 2); mood(Math.min(dt, .1));
    const calm = s.gentle ? .45 : 1, a = 1 + .10 * calm * fli(t, 1, 0), b = 1 + .10 * calm * fli(t, 1.13, 4.1), c = 1 + .06 * calm * fli(t, .8, 2.2), f = 1 + .17 * calm * fli(t, .62, 1.3) + .05 * Math.sin(t * .9); U.uFl.value.set(f, b, c, 1 + .05 * calm * fli(t, .9, 5.2)); const ab = (a + b) * .5, dn = U.uDawn.value = s.mood === 'kn' ? sst(.62, 1, night) : 0;
    U.cCand.value.copy(WARM.cand).multiplyScalar(EX.cand * now.cand * ab); U.cLamp.value.copy(WARM.lamp).multiplyScalar(EX.lamp * now.lamp * (1 + (c - 1) * .5)); U.cFire.value.copy(WARM.fire).multiplyScalar(EX.fire * now.fire); U.cMoon.value.set(.20 + .16 * dn, .37 + .08 * dn, .86 - .16 * dn).multiplyScalar(EX.moon * now.moon * (1 + .5 * dn));
    U.uAmb.value.set(.0150, .0098, .0066).multiplyScalar(EX.amb * (.45 + .55 * now.lamp)); U.cWarm.value.copy(U.cLamp.value).multiplyScalar(EX.near).addScaledVector(U.cFire.value, EX.nearFire * f);
    /* the little world lights its box: snow blue, forest gold, or whatever the mushrooms say */
    const w = trip * trip, h = t * .35; ic.set(s.mood === 'kn' ? .34 : 1, s.mood === 'kn' ? .50 : .74, s.mood === 'kn' ? 1 : .42); if (w > .001) { ic.x += (.5 + .5 * Math.sin(h) - ic.x) * w * .8; ic.y += (.5 + .5 * Math.sin(h + 2.1) - ic.y) * w * .8; ic.z += (.5 + .5 * Math.sin(h + 4.2) - ic.z) * w * .8; } U.cIn.value.copy(ic).multiplyScalar(EX.inner * U.uOpen.value * (s.mood === 'doors' ? .5 : 1) * (1 + .55 * Math.max(w, kk)));
    const g = s.gentle ? 0 : kk; U.uK.value = g; U.uKT.value = t; U.uTrip.value = trip; const tk = s.gentle ? kk : 0; U.uTint.value.set(.5 + .5 * Math.sin(h), .5 + .5 * Math.sin(h + 2.1), .5 + .5 * Math.sin(h + 4.2)).multiplyScalar(tk * .16);
    if (s.snap) { U.tSnap.value = s.snap.isTexture ? s.snap : s.snap.texture || Room.blank; U.uHasSnap.value = 1; } else U.uHasSnap.value = 0;
  }
  /* overall strength of each lamp. One place to make the room lighter or darker */
  const EX = { cand: 3.3, lamp: 6.0, fire: 3.0, moon: 2.8, inner: 1.6, near: 1.15, nearFire: 1.4, amb: 2.5 };
  return { shell, table, chest, load, setTable, open, sky, cards, wings, candles, frames, update, artMaterial, EX, MOOD, uniforms: U, meshes, blank: null };
})();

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
const DOORS = [{ id: 'kn', name: 'Krampusnacht', line: 'Be Krampus for one night. Blood and gore.', art: '/vr/cards/kn.webp', face: ['#eaf1fb', '#6f86ad', 'rgba(8,18,38,.75)', 'rgba(255,150,60,.45)'], size: .185 }, { id: 'fp', name: 'Fliegenpilz', line: 'A woodsman, red mushrooms, reindeer. Strong colors.', art: '/vr/cards/fp.webp', face: ['#fff3dc', '#c9a26a', 'rgba(40,20,6,.8)', 'rgba(60,24,4,.75)'], size: .215 }];
VR.furnish = async tell => {
  Rm = typeof Room !== 'undefined' && VR.q.get('room') !== '0' ? Room : Stub; try { await Rm.load('/vr/room/', tell); } catch (e) { console.error('room', e); Rm = Stub; await Rm.load(); }
  for (const g of [Rm.shell, Rm.table, Rm.chest]) { g.traverse(m => { if (m.material) for (const q of [].concat(m.material)) if (q.userData.vr === undefined) q.userData.vr = false; }); rigS.add(g); } Rm.setTable(seat.H); Rm.shell.position.y = -seat.H; Rm.open(0); Rm.candles && Rm.candles(10);
  /* the two titles are framed pictures that lean on the closed chest, each above its own door: the mushroom on the left, the bell on the right */
  rigS.add(topG); ui.cards = DOORS.map((d, i) => { const p = new Plate(.60, .47, 1400, { parent: topG, order: 30 }); d.im = new window.Image(); d.im.src = d.art + '?v=' + VR.stamp; p.mat.depthWrite = true; const side = d.id === 'fp' ? -1 : 1; p.mesh.position.set(side * .325, Rm.frames ? .614 : .60, -.02); p.mesh.rotation.set(-.24, -side * .20, 0, 'YXZ'); return { mesh: p.mesh, p, d, f: () => VR.askView(d.id) }; });
  Rm.frames && Rm.frames(true); VR.rawAll(rigS); await VR.squeeze.all([rigS], ['tAlb', 'tPan', 'tWin']); Rm.wings.forEach((m, i) => { m.material = wing[i].mat; }); VR.skyDef = Rm.sky.map(m => m.material);
  if (VR.q.get('warm') !== '0') { const L = []; rigS.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine) && o.material) L.push(o); }); rigS.visible = false; try { await VR.brew('host', lobby, L, [], vrCam, null); } finally { rigS.visible = true; } }
};
/* the painted door */
function drawCard(c, i) { const d = c.d, st = VR.state[d.id] || {}, hot = ui.card === i && VR.mode === 'doors'; c.p.draw([hot, st.f && Math.round(st.f * 40), st.err, st.ok, d.im.complete, icons()].join('|'), (g, W, H) => {
  const k = UIK[d.id]; g.fillStyle = '#120904'; g.fillRect(0, 0, W, H); const m = H * .055; g.save(); g.beginPath(); g.roundRect(m, m, W - m * 2, H - m * 2, H * .05); g.clip(); if (d.im.complete && d.im.naturalWidth) { const s = Math.max((W - m * 2) / d.im.naturalWidth, (H - m * 2) / d.im.naturalHeight), w = d.im.naturalWidth * s, h = d.im.naturalHeight * s; g.drawImage(d.im, (W - w) / 2, (H - h) / 2, w, h); }
  const v = g.createLinearGradient(0, H * .70, 0, H); v.addColorStop(0, 'rgba(8,4,2,0)'); v.addColorStop(.5, 'rgba(8,4,2,.62)'); v.addColorStop(1, 'rgba(8,4,2,.88)'); g.fillStyle = v; g.fillRect(0, 0, W, H); const e = g.createRadialGradient(W / 2, H / 2, H * .4, W / 2, H / 2, W * .62); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(8,3,0,.40)'); g.fillStyle = e; g.fillRect(0, 0, W, H); g.restore();
  /* the game's own lettering, cut like a wooden sign */
  { g.save(); g.font = F_(k, H * d.size, 1); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const x = W / 2, y = H * .255, em = H * d.size, mw = W * .86; g.shadowColor = d.face[3]; g.shadowBlur = em * .32; g.fillStyle = d.face[2]; g.fillText(d.name, x, y + em * .034, mw); g.fillText(d.name, x, y + em * .034, mw); g.shadowBlur = 0; g.fillStyle = d.face[1]; g.fillText(d.name, x, y + em * .015, mw); g.fillStyle = d.face[0]; g.fillText(d.name, x, y, mw); g.restore(); }
  plaque(g, m, m, W - m * 2, H - m * 2, H * .05, k, { fill: 'rgba(0,0,0,0)', lw: hot ? H * .034 : H * .02 }); words(g, st.err ? 'This one would not open' : d.line, W / 2, H * .845, F_(k, H * .062, 0, 1), k.ink, { al: 'center', max: W * .84, halo: 5 });
  if (st.ok) { if (hot) words(g, 'Open the chest', W / 2, H * .765, F_(k, H * .075, 1), k.gold, { al: 'center', halo: 8 }); } else if (!st.err) { const bw = W * .5, x = (W - bw) / 2, y = H * .775; g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.roundRect(x, y - 8, bw, 16, 8); g.fill(); g.fillStyle = k.gold; g.beginPath(); g.roundRect(x, y - 8, Math.max(16, bw * (st.f || 0)), 16, 8); g.fill(); words(g, 'packing', W / 2, y - H * .055, F_(k, H * .045, 0, 1), k.dim, { al: 'center', halo: 4 }); } }); c.p.mat.uniforms.uL.value = hot ? 1.22 : 1.04; }
/* the open wings tell how to play */
const HOWTO = { fp: [['Controls', ['Stick: walk. A light push creeps', 'Trigger or A: do the thing at hand', 'Point and trigger: he goes and does it', 'Hold a grip near reindeer: creep', 'B or Y: pause']], ['The way to the sky', ['Fell trees for a sled, then a sleigh', 'Pick the red mushrooms', 'Sneak up on eight reindeer', 'Find the presents he lost', 'Then climb in']]], kn: [['Controls', ['Stick: run', 'Trigger or A: strike', 'Grip: put a child in the sack', 'Point and trigger: run there, or strike', 'B or Y: pause']], ['The night', ['Seventeen children, eight houses', 'Look for lit windows', 'Smash what is in the way', 'The candles are your strength', 'Be gone before the bell tolls six']]] };
function drawWings(id) { const H2 = HOWTO[id], k = UIK[id]; if (!H2) return; wing.forEach((p, i) => p.draw(id + icons(), (g, W, H) => { const q = g.createLinearGradient(0, 0, W, H); if (id === 'kn') { q.addColorStop(0, '#0d1a36'); q.addColorStop(1, '#070d1e'); } else { q.addColorStop(0, '#3a1009'); q.addColorStop(1, '#1d0805'); } g.fillStyle = q; g.fillRect(0, 0, W, H); const m = H * .055; plaque(g, m, m, W - m * 2, H - m * 2, H * .05, k, { fill: 'rgba(0,0,0,0)', lw: H * .02 }); words(g, H2[i][0], W / 2, H * .185, F_(k, H * .13, 1), k.gold, { al: 'center', max: W * .8 }); H2[i][1].forEach((s, j) => words(g, s, W * .11, H * (.335 + j * .125), F_(k, H * .075, 0), k.ink, { max: W * .8 })); })); }

VR.state = { fp: {}, kn: {} }; VR.snd = true; VR.soft = false; try { VR.soft = localStorage.getItem('vr:gentle') === '1'; } catch (e) { }
VR.pack = async id => { const s = VR.state[id]; if (s.ok || s.go) return s.go; s.f = .04; VR.onLoad = (i, f) => { if (f !== undefined) VR.state[i].f = f; }; return s.go = VR.load(id).then(() => { s.ok = true; s.f = 1; }, e => { s.err = String(e && e.message || e); console.error(id, e); }); };
/* how he wants to be there. The last answer comes first */
VR.askView = (id, asked) => { const s = VR.state[id]; if (!s.ok || VR.mode !== 'doors') return; const D = DOORS.find(d => d.id === id), kept = VR.games[id].first && VR.games[id].first.keep;
  /* a night that was broken off (kn/zz_keep.js) */
  if (!asked && kept) { kept.fresh = 0; if (kept.has()) { ui.panel(D.name, kept.tell(), [{ t: 'Go on with the night', f: () => VR.askView(id, 1) }, { t: 'A new night', f: () => { kept.fresh = 1; VR.askView(id, 1); } }, { t: 'Back', f: () => ui.panel() }]); return; } }
  if (VR.q.get('view')) { VR.choose(id); return; } const was = VR.viewFor(id), go = v => () => { ui.panel(); VR.rememberView(id, v); VR.choose(id); }; ui.panel(D.name, [id === 'kn' ? 'Blood and gore, not for small children.' : 'Strong, moving colors. Real fly agarics are poisonous.', 'How do you want to be there?'], ['first', 'god', 'chest'].filter(v => VR.canView(id, v)).map(v => ({ t: VIEWS[v] + (v === was ? '  *' : ''), f: go(v) })).concat({ t: 'Back', f: () => ui.panel() })); };
VR.choose = id => { const s = VR.state[id]; if (!s.ok || VR.mode !== 'doors') return; VR.pending = id; VR.mode = 'opening'; opening.want = 1; const g = VR.games[id]; VR.cur = g; VR.stage = true; VR.fade = 0; { const k = g.first && g.first.keep; if (k) { k.want = k.fresh ? 0 : 1; k.fresh = 0; } } g.start(false); g.sound && g.sound(VR.snd); g.gentle && g.gentle(VR.soft); drawWings(id); Rm.sky.forEach(m => { m.material = g.sky ? VR.raw(g.sky()) || m.material : m.material; }); ui.panel(); };
VR.toDoors = () => { if (VR.im) { ui.panel(); VR.setPersp('chest', false, VR.toDoors); return; } const g = VR.cur; ui.panel(); if (g && g.quit) g.quit(); VR.mode = 'closing'; opening.want = 0; };
/* the next of the three views, from the pause */
const otherView = () => { const L = ['chest', 'god', 'first'].filter(v => VR.canView(VR.cur.id, v)), p = L[(L.indexOf(vw.to || VR.persp) + 1) % L.length]; VR.rememberView(VR.cur.id, p); VR.setPersp(p, false, () => { if (ui.menuOn) { ui.panel(); menuPause(); } }); };
/* a new evening: in the chest at once; in the open views through the storm, so that the world does not change before his eyes */
const anew = (g, was) => { const f = () => { ui.panel(); if (was) g.pause(false); g.start(true); VR.mode = 'play'; }; ui.panel(); if (VR.im) VR.setPersp(VR.persp, false, f); else f(); };
const menuPause = () => { const g = VR.cur; ui.panel(g.id === 'kn' ? 'The night waits' : 'A rest by the fire', g.id === 'kn' ? 'Old carols, played with recordings from VSCO 2 CE and FluidR3 GM (CC BY 3.0)' : 'Old carols, played with recordings from VSCO 2 CE and FluidR3 GM (CC BY 3.0)', [
  { t: 'Go on', f: () => VR.on('pause') }, { t: 'Start over', f: () => { ui.panel('Start over?', 'What you have done so far is lost.', [{ t: 'Yes, start over', f: () => anew(g, 1) }, { t: 'No, go on', f: () => VR.on('pause') }]); } },
  { t: 'Sound: ' + (VR.snd ? 'on' : 'off'), f: () => { VR.snd = !VR.snd; VR.games.fp && VR.games.fp.sound && VR.state.fp.ok && VR.games.fp.sound(VR.snd); VR.games.kn && VR.games.kn.sound && VR.state.kn.ok && VR.games.kn.sound(VR.snd); menuPause(); } }, { t: 'Gentler visuals: ' + (VR.soft ? 'on' : 'off'), f: () => { VR.soft = !VR.soft; try { localStorage.setItem('vr:gentle', VR.soft ? 1 : 0); } catch (e) { } g.gentle && g.gentle(VR.soft); menuPause(); } },
  { t: 'View: ' + VIEWS[vw.to || VR.persp], f: () => { otherView(); menuPause(); } }, VR.persp === 'god' && !vw.to && VR.tier.id === 'high' ? { t: 'Lantern: ' + (VR.lampWanted ? 'on' : 'off'), f: () => { VR.lampWanted = !VR.lampWanted; try { localStorage.setItem('vr:lamp', VR.lampWanted ? 1 : 0); } catch (e) { } menuPause(); } } : { t: 'Blinders: ' + (VR.comfort ? 'on' : 'off'), f: () => { VR.comfort = !VR.comfort; try { localStorage.setItem('vr:comfort', VR.comfort ? 1 : 0); } catch (e) { } menuPause(); } },
  { t: VR.im ? 'Set me straight' : 'Move the chest to me', f: () => { seat.ready = false; } }, { t: 'Close the chest', f: () => VR.toDoors() }]); };
VR.on = (ev, a) => {
  if (ev === 'pause' || ev === 'hidden') { if (VR.mode === 'play') { VR.mode = 'pause'; VR.cur.pause(true); menuPause(); } else if (VR.mode === 'pause' && ev === 'pause') { ui.panel(); VR.cur.pause(false); VR.mode = 'play'; } }
  else if (ev === 'seat') { if (Rm) { Rm.setTable(seat.H); Rm.shell.position.y = -seat.H; } }
  else if (ev === 'stick' && a === 1 && !inp.both) seat.ready = false;
  else if (ev === 'stick' && a === 0 && !inp.both) { meter.on = !meter.on; meter.show = 0; }
  else if (ev === 'stats') { if (!meter.rec) VR.record(); }
  else if (ev === 'left') { if (VR.mode === 'play') { VR.mode = 'pause'; VR.cur.pause(true); menuPause(); } document.body.classList.remove('in'); }
  else if (ev === 'entered') { document.body.classList.add('in'); }
  VR.page && VR.page(ev, a);
};
/* both grips held: the sticks move the table and the size, and the numbers show */
VR.arrange = (dt, ls, rs) => { if (!ls) { VR.arranging = false; try { localStorage.setItem('vr:seat', JSON.stringify([seat.tune.H, seat.tune.d, seat.size])); } catch (e) { } return; } VR.arranging = true; const q = v => Math.abs(v) < .2 ? 0 : v; seat.tune.H = vrClamp(seat.tune.H - q(rs[1]) * dt * .35, -.35, .45); seat.tune.d = vrClamp(seat.tune.d - q(ls[1]) * dt * .35, -.4, .5); seat.size = vrClamp(seat.size * Math.exp(q(rs[0]) * dt * .5), .7, 1.6); seat.move(dt, q(rs[1]), q(ls[1])); };
seat.move = (dt, h, d) => { seat.o.y = vrClamp(seat.o.y - h * dt * .35, .3, 1.35); seat.H = seat.o.y; const f = _a.set(-Math.sin(seat.yaw), 0, -Math.cos(seat.yaw)); seat.o.addScaledVector(f, -d * dt * .35); seat.fix(); VR.on('seat'); };
try { const s = JSON.parse(localStorage.getItem('vr:seat') || 'null'); if (s) { seat.tune.H = s[0]; seat.tune.d = s[1]; seat.size = s[2]; } } catch (e) { }

const dress = { was: 0 }, roomS = { time: 0, k: 0, snap: null, mood: 'doors', trip: 0, gentle: false, night: 0 }; let candleN = null;
VR.dress = dt => {
  if (!Rm) return; const g = VR.cur; opening.t += Math.sign(opening.want - opening.t) * Math.min(Math.abs(opening.want - opening.t), dt / (opening.want ? 2.6 : 1.5)); const t = opening.t, e = t * t * (3 - 2 * t); Rm.open(e); { const q = vrStep(.0, .28, t); topG.visible = q < 1; topG.position.y = -.5 * q * q; topG.scale.setScalar(1 - .25 * q); } VR.fade = vrStep(.35, 1, t);
  if (VR.mode === 'opening' && opening.t > .82) { VR.mode = 'play'; const p = VR.viewFor(g.id); if (p !== 'chest') VR.setPersp(p, VR.hold); } if (VR.mode === 'closing' && opening.t < .02) { VR.mode = 'doors'; VR.stage = false; VR.cur = null; Rm.sky.forEach((m, i) => { m.material = VR.skyDef[i]; }); }
  VR.uiStep(dt); VR.statsDraw(dt); if (ui.cards && opening.t < .5) ui.cards.forEach(drawCard); const h = VR.hudNow;
  if (VR.mode === 'play' && h && h.end && !ui.menuOn && !vw.to) { const E = h.end; ui.panel(E.title, [].concat(E.text || [], E.lines || []), [{ t: 'Again', f: () => anew(g) }, { t: 'Close the chest', f: () => VR.toDoors() }]); }
  const n = h && g.id === 'kn' ? Math.ceil((h.hp || 0) / 10) : 10; if (n !== candleN) { candleN = n; Rm.candles && Rm.candles(n); }
  roomS.time = VR.now; roomS.mood = g && VR.stage ? g.id : 'doors'; roomS.k = h && h.k ? h.k * e : 0; roomS.trip = h && h.trip || 0; roomS.night = h && h.night || 0; roomS.gentle = VR.soft; roomS.snap = VR.snapT || null; Rm.update && Rm.update(dt, roomS); { const out = VR.im && VR.stage; Rm.shell.visible = Rm.table.visible = !VR.ar && !out; Rm.chest.visible = !out; if (out) topG.visible = false; if (!out && dress.was) VR.viewUIBack(); dress.was = out; } VR.hear();
};

/* ---------- Lighter shapes for a headset that plays on its own ----------
   Beside the chest a headset's own chip can draw everything as it is. Inside the world, god mode or first person, everything is in
   sight at once, two to four times what it can carry. So there the tiers mid and low show the full shape only near the eyes. What is
   farther off gets a shape with a tenth of the corners, and what lies behind the player is left out. Tier high never comes here.
   The games' own parts are _vr/src/fp/light.js and _vr/src/kn/light.js. */
VR.light = () => !!VR.tier && VR.tier.id !== 'high';
/* fewer corners: all that lie in one cell of a grid and look the same way become one. cell: its size in the shape's own units.
   apart: an attribute whose first number must be the same (the bone a corner hangs on) */
VR.fewer = (g, cell, apart) => {
  const A = g.attributes, P = A.position, N = A.normal, I = g.index, n = P.count, names = Object.keys(A).filter(k => !A[k].isInstancedBufferAttribute), of = new Map(), to = new Uint32Array(n), sum = {}, num = []; for (const k of names) sum[k] = [];
  for (let i = 0; i < n; i++) {
    const s = N ? (N.getX(i) > .35 ? 1 : N.getX(i) < -.35 ? 2 : 0) + 3 * (N.getY(i) > .35 ? 1 : N.getY(i) < -.35 ? 2 : 0) + 9 * (N.getZ(i) > .35 ? 1 : N.getZ(i) < -.35 ? 2 : 0) : 0, key = Math.floor(P.getX(i) / cell) + ',' + Math.floor(P.getY(i) / cell) + ',' + Math.floor(P.getZ(i) / cell) + ',' + (s % 2) + (apart ? ',' + A[apart].getX(i) : '');
    let c = of.get(key); if (c === undefined) { of.set(key, c = num.length); num.push(0); for (const k of names) for (let q = 0; q < A[k].itemSize; q++) sum[k].push(0); } to[i] = c; num[c]++; for (const k of names) { const z = A[k].itemSize; for (let q = 0; q < z; q++) sum[k][c * z + q] += A[k].getComponent(i, q); }
  }
  const out = new THREE.BufferGeometry(), seen_ = new Set(), ix = []; for (const k of names) { const z = A[k].itemSize; out.setAttribute(k, new THREE.Float32BufferAttribute(sum[k].map((v, i) => v / num[i / z | 0]), z)); }
  for (let i = 0, m = I ? I.count : n; i < m; i += 3) { const a = to[I ? I.getX(i) : i], b = to[I ? I.getX(i + 1) : i + 1], c = to[I ? I.getX(i + 2) : i + 2]; if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((x, y) => x - y).join(); if (seen_.has(k)) continue; seen_.add(k); ix.push(a, b, c); }
  out.setIndex(ix); if (N) out.normalizeNormals(); return out;
};
/* the pieces a shape was put together from: lists of corners that hang together */
VR.pieces = g => {
  const n = g.attributes.position.count, I = g.index, up = new Uint32Array(n).map((_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, by = new Map(); for (let i = 0; i < I.count; i += 3) { const a = root(I.getX(i)); up[root(I.getX(i + 1))] = a; up[root(I.getX(i + 2))] = a; }
  for (let i = 0; i < n; i++) { const r = root(i); if (!by.has(r)) by.set(r, []); by.get(r).push(i); } return [...by.values()];
};
/* a new shape from corners of an old one. add(i, p): corner i, moved to p if given; tri(a, b, c): the side its normals point to is the front */
VR.recast = g => {
  const A = g.attributes, names = Object.keys(A).filter(k => !A[k].isInstancedBufferAttribute), d = {}, ix = [], u = new V3(), v = new V3(), w = new V3(), n = new V3(); for (const k of names) d[k] = []; let m = 0; const at = i => new V3(d.position[i * 3], d.position[i * 3 + 1], d.position[i * 3 + 2]), nr = i => n.set(d.normal[i * 3], d.normal[i * 3 + 1], d.normal[i * 3 + 2]);
  return { add(i, p) { for (const k of names) for (let q = 0; q < A[k].itemSize; q++) d[k].push(k === 'position' && p ? p.getComponent(q) : A[k].getComponent(i, q)); return m++; },
    tri(a, b, c) { const p = at(a); u.copy(at(b)).sub(p); v.copy(at(c)).sub(p); w.crossVectors(u, v); let s = 0; for (const i of [a, b, c]) s += w.dot(nr(i)); s < 0 ? ix.push(a, c, b) : ix.push(a, b, c); },
    done() { const o = new THREE.BufferGeometry(); for (const k of names) o.setAttribute(k, new THREE.Float32BufferAttribute(d[k], A[k].itemSize)); o.setIndex(ix); return o; } };
};
/* inside the world the whole lens is full of picture, so its edge is drawn more coarsely than beside the chest */
{ const step0 = VR.viewStep; let was = ''; VR.viewStep = dt => { step0(dt); if (!VR.xr || !VR.light()) { was = ''; return; } const now = VR.im + '/' + VR.level; if (now === was) return; was = now; VR.renderer.xr.setFoveation(Math.min(1, Math.max(VR.im ? .85 : 0, VR.tier.fov) + (VR.level ? steps[VR.level].fov : 0))); }; }

/* ---------- Sums without an answer ----------
   pow() of something below nought has no answer by the rules of the shading language, not even "to the power of two". A PC's compiler makes
   a plain multiplication of that and nobody notices. The headset's own chip answers "not a number", and such a point is painted black,
   whatever lies behind it: a black disc four metres wide over every chimney that still waited, and half the sky over the village. Seen on
   the first morning a Quest 3 ran this page without a PC ("the snow has big black dots on it").
   So on a headset of its own pow() leaves the sign away in every shader, whoever wrote it: a square stays right, and a hair below nought,
   where rounding made one minus one a little less than nothing, stays nothing. normalize() of nothing, a root below nought and an arc of
   more than one get an answer in the same way. test/nan.js paints every such point magenta. */
{ const T = ['float', 'vec2', 'vec3', 'vec4'], KIT = '\n' + T.map(t => `${t} vrPow(${t} a, ${t} b) { return pow(abs(a), b); } ${t} vrRoot(${t} a) { return sqrt(max(a, ${t}(0.))); } ${t} vrArc(${t} a) { return acos(clamp(a, ${t}(-1.), ${t}(1.))); } ${t} vrArs(${t} a) { return asin(clamp(a, ${t}(-1.), ${t}(1.))); } ${t === 'float' ? '' : `${t} vrUnit(${t} a) { return a * inversesqrt(max(dot(a, a), 1e-30)); }`}`).join('\n') + '\nfloat vrUnit(float a) { return sign(a); }\n#define pow vrPow\n#define sqrt vrRoot\n#define acos vrArc\n#define asin vrArs\n#define normalize vrUnit\n', AT = 'precision highp int;';
  VR.sums = t => { const i = t.indexOf(AT); return i < 0 || t.includes('vkBad_') || !/\b(pow|sqrt|acos|asin|normalize)\s*\(/.test(t) ? t : t.slice(0, i + AT.length) + KIT + t.slice(i + AT.length); };
  const f0 = VR.init; VR.init = c => { f0(c); if (!VR.light() || VR.q.get('sums') === '0') return; const gl = VR.gl, src = gl.shaderSource.bind(gl); gl.shaderSource = (s, t) => src(s, VR.sums(t)); };
}

/* ---------- Less paint for a headset that plays on its own ----------
   What a picture costs there is points times steps: how many points are painted, the hidden ones too, and how much is reckoned for each.
   test/bill.py works out both. The shapes had been made light for the headset's own chip, the painting never was: every stone, sleeve and leaf went
   through all of the mushroom trip, the snow, the lamps of the winter night and the chest's walls, on a clear autumn morning when none of it shows.
   So here the parts that have nothing to say are skipped. The numbers that decide it (uTrip, uSnow, uLFOn) are the same for the whole picture, and a chip leaps
   over such a part at next to no cost. What is painted stays what it was, but for changes far below what an eye tells apart: a turn of the hue
   by three degrees, a tint of two in a hundred.
   The rules change the shaders' text just before the chip gets it, for tiers mid and low only. ?spare=0 leaves them as they were. test/spare.py counts
   how often each rule found its place, for a rule that finds nothing any more helps nobody. */
{
  const R = VR.spareRules = [], rule = (name, re, to, game = 'fp') => R.push({ name, re, to, game, n: 0 });
  /* --- painted(), the flat games' own look ---
     the wandering colours of the trip. Damon, December 31, 2026, on the headset alone: it falls into the fifties "when the colors became more saturated". Every point of every surface reckoned
     the wave, two colours and a turn of the hue for itself, half as much again as on a calm morning. The wave is twenty metres long, so now each corner of a shape reckons it and the points
     between take the mean; the noise in it is two slow sines; and gold, red and green are laid on once instead of twice */
  rule('wave, at the corners', /vWP = wp_\.xyz; vWN = normalize\(wn_\);/g, (a, at, all) => !all.includes('uTrip') ? a : a + ' vTr_ = vec4(0.); if (uTrip > .001) { float p_ = length(wp_.xz - uFocus.xz) * .045 - uTime * .11 + .8 + .42 * sin(wp_.x * .13 + 1.7 * sin(wp_.z * .09)) + wp_.y * .03; vTr_ = vec4(pal(p_), p_); }');
  rule('wave, handed on', /varying vec3 vWP, vWN; varying float vK;/g, 'varying vec3 vWP, vWN; varying float vK; varying vec4 vTr_;');
  rule('wave', /float ph_ = d_ \* \.045 - uTime \* \.11 \+ texture2D\(uNoise, vWP\.xz \* \.017\)\.g \* 1\.6 \+ vWP\.y \* \.03; vec3 rb_ = pal\(ph_\);/g, 'bool vkT_ = uTrip > .001; float ph_ = vTr_.w; vec3 rb_ = vTr_.rgb;');
  rule('rim', /float rim_ = pow\(1\. - abs\(dot\(n_, vd_\)\), 3\.\); outgoingLight \+= mix\(uRim, rb_ \* 1\.5, uTrip \* uTrip \* \.8 \* uGent\) \* rim_ \* (-?[\d.]+) \* \(1\. \+ uTrip \* uGent\) \* \(\.3 \+ diffuseColor\.rgb\);/g,
    (a, k) => +k ? `float rim_ = 1. - abs(dot(n_, vd_)); rim_ *= rim_ * rim_; outgoingLight += (vkT_ ? mix(uRim, rb_ * 1.5, uTrip * uTrip * .8 * uGent) * (1. + uTrip * uGent) : uRim) * (rim_ * ${k}) * (.3 + diffuseColor.rgb);` : '');
  rule('trip', /float l_ = dot\(outgoingLight, vec3\(\.3, \.59, \.11\)\); outgoingLight = max\(mix\(vec3\(l_\), outgoingLight, 1\. \+ uTrip \* (-?[\d.]+)\), 0\.\);\s*float ht_ = uTrip \* uTrip \* uGent; outgoingLight = max\(hue\(outgoingLight, cos\(ph_ \* 6\.2832\) \* ht_ \* (-?[\d.]+)\), 0\.\); outgoingLight = mix\(outgoingLight, l_ \* 1\.5 \* rb_ \+ rb_ \* \.03, ht_ \* (-?[\d.]+)\);/g,
    (a, s, h, t) => { const H = +h > .15, C = H || +t > .021; return `float l_ = 0., ht_ = 0.; if (vkT_) { ht_ = uTrip * uTrip * uGent;${+s || C ? ' l_ = dot(outgoingLight, vec3(.3, .59, .11));' : ''}${+s ? ` outgoingLight = max(l_ + (outgoingLight - l_) * (1. + uTrip * ${s}), 0.);` : ''}${C ? ` outgoingLight = mix(outgoingLight, (l_ * ${H ? '1.75' : '1.5'} + .03) * rb_, ${H ? `smoothstep(.14, .56, abs(cos(ph_ * 6.2832)) * ht_ * ${h}) * .74 + ` : ''}ht_ * ${t});` : ''} }`; });
  rule('pulse', /float pr_ = (length\(vWP\.xz - uPulse\.xy\) - uPulse\.z); float pk_ = exp\(-pr_ \* pr_ \* \.55\) \* uPulse\.w; outgoingLight = mix\(outgoingLight, \(l_ \* 1\.6 \+ \.12\) \* pal\(d_ \* \.12 \+ uTime \* \.2\) \* 1\.7, pk_ \* (-?[\d.]+)\);/g,
    (a, r, k) => +k ? `if (uPulse.w > .001) { float pr_ = ${r}, pk_ = exp(-pr_ * pr_ * .55) * uPulse.w; outgoingLight = mix(outgoingLight, (dot(outgoingLight, vec3(.3, .59, .11)) * 1.6 + .12) * pal(d_ * .12 + uTime * .2) * 1.7, pk_ * ${k}); }` : '');
  rule('haze', /vec3 hc_ = (mix\(uHaze, uHaze \* \.40 \+ rb_ \* \.12, ht_\));/g, 'vec3 hc_ = uHaze; if (vkT_) hc_ = $1;');
  rule('sun in the haze', /float s_ = pow\(clamp\(dot\(-vd_, uSunD\) \* \.5 \+ \.5, 0\., 1\.\), 5\.\); hc_ \+= uSunC \* s_ \* \.16;/g, 'float s_ = dot(-vd_, uSunD) * .5 + .5, s2_ = s_ * s_; hc_ += uSunC * (s2_ * s2_ * s_ * .16);');
  rule('lamplight', /\{ vec4 lf_ = texture2D\(uLF, \(vWP\.xz - uLFr\.xy\) \/ uLFr\.zw\); (float fl_ = [^;]+;\s*reflectedLight\.directDiffuse \+= uWarm \* lf_\.r[^;]+;)/g, '{ if (uLFOn > .001) { vec4 lf_ = texture2D(uLF, (vWP.xz - uLFr.xy) / uLFr.zw); $1 }');
  /* the lamps' light: its flicker with one sine, how it falls off upward without a power of e */
  rule('lamplight, plainer', /float fl_ = \.92 \+ \.08 \* sin\(uTime \* 5\. \+ vWP\.x \* \.7\) \* sin\(uTime \* 3\.3 \+ vWP\.z \* \.6\);\s*reflectedLight\.directDiffuse \+= uWarm \* lf_\.r \* lf_\.r \* \.95 \* uLFOn \* fl_ \* exp\(-max\(vWP\.y - \.8, 0\.\) \* \.3\) \* diffuseColor\.rgb \* \(\.45 \+ \.55 \* abs\(normalize\(vWN\)\.y\)\);/g,
    'float hl_ = max(vWP.y - .8, 0.); reflectedLight.directDiffuse += diffuseColor.rgb * uWarm * (lf_.r * lf_.r * .95 * uLFOn * (.92 + .08 * sin(uTime * 5. + vWP.x * .7)) * (.45 + .55 * abs(vWN.y)) / (1. + hl_ * (.3 + .06 * hl_)));');
  /* the last touch to every colour: what is only there for glaring light, or for the fade between two views, waits until there is some */
  rule('grade', /float m = max\(c\.r, max\(c\.g, c\.b\)\); c \*= mix\(1\., 1\.15 \/ max\(m, \.001\), smoothstep\(1\., 3\.2, m\) \* \.82\);/g, 'float m = max(c.r, max(c.g, c.b)); if (m > 1.) c *= mix(1., 1.15 / m, smoothstep(1., 3.2, m) * .82);');
  rule('grade, warm lights', /c = mix\(c, c \* vec3\(1\.05, 1\.01, \.93\), smoothstep\(\.4, \.95, l\) \* \.5\); c = pow\(max\(c, 0\.\), vec3\(1\. \/ 2\.2\)\); return mix\(c, vec3\(\.045, \.055, \.13\), uFade_\);/g, 'c *= 1. + vec3(.025, .005, -.035) * clamp((l - .4) * 1.8, 0., 1.); c = pow(max(c, 0.), vec3(1. / 2.2)); return uFade_ > .001 ? mix(c, vec3(.045, .055, .13), uFade_) : c;');
  rule('light through leaves', /float b_ = pow\(clamp\(dot\(vd2_, uSunD\) \* \.5 \+ \.5, 0\., 1\.\), 3\.\);/g, 'float b_ = dot(vd2_, uSunD) * .5 + .5; b_ *= b_ * b_;');
  /* snow lies nowhere before a fifteenth of it has fallen, and a first pass that only looks what is in front (12_front.js) needs none */
  rule('snow', /\{ float n_ = texture2D\(uNoise, vWP\.xz \* \.21 \+ vWP\.y \* \.13\)\.g; float u_ = /g, (a, at, all) => `if (uSnow > .069${all.includes('uniform float vrPre;') ? ' && vrPre < .5' : ''}) ${a}`);
  rule('falling leaves', /if \(diffuseColor\.r > \.3 && texture2D\(uNoise, vWP\.xz \* 1\.3 \+ vWP\.y\)\.g/g, 'if (uSnow > .047 && diffuseColor.r > .3 && texture2D(uNoise, vWP.xz * 1.3 + vWP.y).g');
  /* the hole the flat page cuts in front of him; here nobody ever opens it (uSeen.z is nought) */
  rule('hole', /if \(uSeen\.z > 0\. && [^{]*\{ float r_ = [^}]*\}/g, '');
  /* --- Three.js's lamps: one that is out, too far off or behind the surface adds nothing, so it is not asked --- */
  rule('lamps', /(pointLight = pointLights\[ \d+ \];)(\s*getPointLightInfo\( pointLight, geometryPosition, directLight \);[\s\S]*?RE_Direct\( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight \);)/g,
    '$1 { vec3 pl_ = pointLight.position - geometryPosition; if ( pointLight.color.r + pointLight.color.g > 0. && ( pointLight.distance == 0. || dot( pl_, pl_ ) < pointLight.distance * pointLight.distance ) && dot( geometryNormal, pl_ ) > 0. ) {$2 } }');
  /* --- Krampus's village: a torch counts as far as it is seen to, and one that is out not at all (kn: VK_LEAN in 30_kn.js holds the rest) --- */
  rule('torches', /(vec3 d = uPL\[i\]\.xyz - \w+; float (q|r2) = dot\(d, d\);)/g, '$1 if ($2 * .0015 >= uPL[i].w) continue;', 'kn');
  VR.spare = t => { if (!t.includes('vr_main_')) return t; for (const r of R) { const u = t.replace(r.re, r.to); if (u !== t) { r.n++; t = u; } } return t; };
  VR.spareOn = () => VR.light() && VR.q.get('spare') !== '0';
  const f0 = VR.init; VR.init = c => { f0(c); if (!VR.spareOn()) return; const gl = VR.gl, src = gl.shaderSource.bind(gl); gl.shaderSource = (s, t) => src(s, VR.spare(t)); };
}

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

/* ---------- Sounds made from nothing ----------
   What the two flat games never recorded: an owl far off, a dog that answers another, wood that ticks in the frost, a clock, small
   bells, breath, water, people who sing behind a wall. Each recipe writes its samples once, while the title still says "packing", with
   dice of its own. await VR.tone.make(['owl', ...], tell) makes them, VR.tone.get('owl', i) gives take i as an AudioBuffer. */
const tone = VR.tone = { made: {}, how: {} };
tone.dice = s => { let a = (s * 2654435761) >>> 0; return (lo = 1, hi) => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); t = ((t ^ (t >>> 14)) >>> 0) / 4294967296; return hi === undefined ? t * lo : lo + (hi - lo) * t; }; };
{
  const SR = 24000, PI2 = Math.PI * 2, H = tone.how, T = s => new Float32Array(Math.round(s * SR)), up = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  /* the loudest sample becomes k, both ends run out to nothing */
  const fin = (y, k, i = 24, o = 240) => { let m = 1e-9; for (const v of y) m = Math.max(m, Math.abs(v)); m = k / m; const n = y.length; for (let j = 0; j < n; j++) y[j] *= m * Math.min(1, j / i) * Math.min(1, (n - 1 - j) / o); return y; };
  /* a noise that can go round: its end is folded into its beginning */
  const ring = (y, m) => { const n = y.length - m, o = y.slice(0, n); for (let i = 0; i < m; i++) { const u = i / m; o[i] = y[i] * Math.sin(u * Math.PI / 2) + y[n + i] * Math.cos(u * Math.PI / 2); } return o; };
  const level = (y, r) => { let s = 0; for (const v of y) s += v * v; s = r / Math.sqrt(s / y.length + 1e-12); for (let i = 0; i < y.length; i++) y[i] *= s; return y; };
  /* a thing that rings when it is struck: one tone that dies away */
  const hit = (y, at, f, tau, a, ph = 0) => { const i0 = Math.max(0, at * SR | 0), n = Math.min(y.length - i0, tau * 7 * SR | 0), w = PI2 * f / SR, c = 2 * Math.cos(w), r = Math.exp(-1 / (tau * SR)); let s1 = Math.sin(ph - w), s2 = Math.sin(ph - 2 * w), e = a; for (let i = 0; i < n; i++) { const s = c * s1 - s2; s2 = s1; s1 = s; y[i0 + i] += s * e; e *= r; } };
  /* noise through a band: f its middle, q how narrow. both can move */
  const band = (n, R, f, q, a) => { const y = new Float32Array(n); let z1 = 0, z2 = 0; for (let i = 0; i < n; i++) { const g = Math.tan(Math.PI * Math.min(.45, (typeof f === 'function' ? f(i / SR) : f) / SR)), k = 1 / (typeof q === 'function' ? q(i / SR) : q), d = 1 / (1 + g * (g + k)), v0 = R(-1, 1), v1 = d * (z1 + g * (v0 - z2)), v2 = z2 + g * v1; z1 = 2 * v1 - z1; z2 = 2 * v2 - z2; y[i] = v1 * k * a(i / SR); } return y; };
  const low = (y, f, times = 1) => { const k = 1 - Math.exp(-PI2 * f / SR); for (let t = 0; t < times; t++) { let s = 0; for (let i = 0; i < y.length; i++) y[i] = s += (y[i] - s) * k; } return y; };
  const add = (y, x, k = 1, at = 0) => { const o = at * SR | 0; for (let i = 0; i < x.length && i + o < y.length; i++) y[i + o] += x[i] * k; return y; };

  /* --- what goes on and on: played with changing speed and colour, so that nobody hears where it begins again --- */
  H.noise = [2, i => { const R = tone.dice(11 + i), y = T(10.7 + i * 1.9); let a = 0, b = 0, c = 0; for (let j = 0; j < y.length; j++) { const w = R(-1, 1); a = .99765 * a + w * .0990460; b = .96300 * b + w * .2965164; c = .57000 * c + w * 1.0526913; y[j] = a + b + c + w * .1848; } for (let k = 0; k < 2; k++) { let s = 0; for (let j = 0; j < y.length; j++) { s += (y[j] - s) * .0165; y[j] -= s; } } /* nothing below what an ear in the open would notice */ return level(ring(y, SR * .3 | 0), .2); }];
  /* dry flakes that settle by the thousand */
  H.hush = [1, () => { const R = tone.dice(21), y = T(8.3); for (let j = 0; j < 9500; j++) { const a = Math.pow(R(), 5); hit(y, R(8.2), R(3600, 9500), R(.0004, .0017), a * .6 + .03, R(6)); } return level(ring(y, SR * .2 | 0), .06); }];
  /* leaves: whole twigs of them at a time, dry and light */
  H.leaves = [1, () => { const R = tone.dice(31), y = T(9.4); for (let k = 0; k < 150; k++) { const at = R(9), w = R(.05, .5), n = R(10, 90) | 0, f = R(1700, 4200); for (let j = 0; j < n; j++) hit(y, at + (R() + R() - 1) * w, f * R(.7, 1.9), R(.0006, .0040), Math.pow(R(), 3), R(6)); } return level(ring(y, SR * .4 | 0), .07); }];
  /* water over stones: every bubble sings one short rising tone */
  H.brook = [1, () => { const R = tone.dice(41), y = T(9.1); for (let k = 0; k < 1500; k++) { const f = 330 * Math.pow(7, Math.pow(R(), 1.35)), d = .13 * f + .0072 * Math.pow(f, 1.5), at = R(8.9) * SR | 0, n = Math.min(y.length - at, 5.5 / d * SR | 0), rise = d * R(0, .22), a = Math.pow(R(), 2.4) * Math.pow(500 / f, .55) + .02; let p = 0; for (let i = 0; i < n; i++) { const t = i / SR; p += PI2 * f * (1 + rise * t) / SR; y[at + i] += Math.sin(p) * Math.exp(-d * t) * a * Math.min(1, i / 9); } } return level(ring(y, SR * .3 | 0), .08); }];
  /* a kettle that has just begun to talk */
  H.kettle = [1, () => { const R = tone.dice(51), y = T(7.7); for (let k = 0; k < 330; k++) { const at = R(7.5), f = 130 * Math.pow(5, R()), d = 24 + f * .16, n = 4 / d * SR | 0, i0 = at * SR | 0, a = Math.pow(R(), 2); let p = 0; for (let i = 0; i < n && i0 + i < y.length; i++) { const t = i / SR; p += PI2 * f * (1 + t * 7) / SR; y[i0 + i] += Math.sin(p) * Math.exp(-d * t) * a * Math.min(1, i / 30); } } add(y, band(y.length, R, 5200, .8, t => .10 + .04 * Math.sin(t * 2.3) * Math.sin(t * .9))); for (let at = .4; at < 7.3; at += R(.09, .8)) { const a = R(.05, .22); for (const [f, q] of [[1930, .012], [3270, .010], [4710, .006], [6890, .004]]) hit(y, at, f * R(.98, 1.02), q, a * R(.3, 1), R(6)); } return level(ring(y, SR * .2 | 0), .07); }];

  /* --- creatures --- */
  /* a tawny owl: one long call, a silence, one short, and the long trembling answer */
  H.owl = [3, i => { const R = tone.dice(61 + i), y = T(i === 2 ? 1.4 : 5.6), f0 = [790, 842, 818][i]; const call = (at, len, shake, a, bend = 0) => { const n = len * SR | 0, i0 = at * SR | 0; let p = R(6), w = 0; for (let j = 0; j < n; j++) { const t = j / SR, u = t / len; w += (R(-1, 1) - w) * .004; const f = f0 * (1 + .045 * Math.sin(Math.min(1, u * 1.35) * Math.PI) - .05 * u * u + bend * u + w * .012), tr = shake ? 1 - .62 * shake * (1 - up(.42, .8, u)) * (.5 + .5 * Math.sin(PI2 * 13.2 * t)) : 1; p += PI2 * f / SR; const e = up(0, shake ? .05 : .16, t) * (1 - up(.72, 1, u)) * tr; y[i0 + j] += (Math.sin(p) + .055 * Math.sin(2 * p + .6) + .018 * Math.sin(3 * p)) * e * a; } };
    if (i === 2) call(.05, 1.0, 0, 1); else { call(.05, .92, 0, .9); call(2.35 + i * .3, .16, 0, .35, .02); call(2.95 + i * .3, 1.75, 1, 1); } add(y, low(band(y.length, R, 820, 1.2, () => .02), 1500)); return fin(y, .8, 200, 2400); }];
  /* one bark. Far dogs are all chest and echo: the rest is taken by the way */
  H.dog = [4, i => { const R = tone.dice(71 + i), len = [.21, .17, .24, .34][i], y = T(len + .08), f = [[300, 415, 250], [330, 470, 290], [250, 350, 205], [290, 360, 300]][i], z = [[.55, 640, 110], [1, 1180, 170], [.45, 2450, 260]].map(([a, F, B]) => ({ a, w: 2 * Math.cos(PI2 * F / SR), r: Math.exp(-Math.PI * B / SR), s1: 0, s2: 0 })); let p = 0, w = 0; for (let j = 0; j < len * SR; j++) { const u = j / SR / len, hz = u < .25 ? f[0] + (f[1] - f[0]) * up(0, .25, u) : f[1] + (f[2] - f[1]) * up(.25, 1, u); w += (R(-1, 1) - w) * .02; p += hz * (1 + w * .25) / SR; if (p > 1) p -= 1; const e = up(0, .07, u) * Math.pow(1 - u, i === 3 ? .7 : 1.3), src = (p < .32 ? Math.sin(p / .32 * Math.PI) : 0) - .28 + R(-1, 1) * .22; let o = 0; for (const q of z) { const s = src * (1 - q.r) + q.r * (q.w * q.s1 - q.r * q.s2); q.s2 = q.s1; q.s1 = s; o += s * q.a; } y[j] = o * e; } return fin(y, .8, 40, 900); }];
  /* his breath: a chest like a barrel, in through the nose, out through the teeth, with something rough underneath */
  H.breath = [6, i => { const R = tone.dice(81 + i), out = i < 3, len = out ? 1.25 + i * .12 : .80 + (i - 3) * .08, y = T(len + .1), env = t => { const u = t / len; return u > 1 ? 0 : out ? up(0, .13, u) * Math.pow(1 - u, 1.25) : up(0, .55, u) * (1 - up(.72, 1, u)); }, fl = R(.9, 1.1); let p = 0; add(y, band(y.length, R, t => (out ? 520 - 170 * t / len : 760 + 260 * t / len) * fl, 1.5, t => env(t)), 1); add(y, band(y.length, R, t => (out ? 1350 - 420 * t / len : 1900) * fl, 1.8, t => env(t) * (out ? .42 : .50)), 1); if (out) for (let j = 0; j < y.length; j++) { const t = j / SR, hz = 31 + 7 * Math.sin(t * 3 + i) + R(-1, 1) * 6; p += hz / SR; if (p > 1) p -= 1; y[j] = y[j] * (.62 + .38 * Math.exp(-p * 4.5) * 1.5) + Math.sin(PI2 * 74 * t + 3 * Math.exp(-p * 6)) * Math.exp(-p * 7) * env(t) * .11; } return fin(low(y, 3400), .7, 300, 1600); }];

  /* the air that is pushed aside by something large he passes: the swell of it is made by the passing itself */
  H.swish = [2, i => { const R = tone.dice(161 + i), len = 1.3, y = T(len), e = t => up(0, .32, t) * (1 - up(len - .5, len, t)); add(y, band(y.length, R, t => (430 + i * 60) - 120 * t, .8, e)); add(y, band(y.length, R, t => 1500 - 500 * t, .7, e), .42); return fin(low(y, 3800), .8, 60, 600); }];

  /* --- wood, iron, small brass --- */
  /* frost works in a beam: one dry tick, now and then two */
  H.tick = [5, i => { const R = tone.dice(91 + i), y = T(.22), b = R(330, 620); const one = (at, a) => { hit(y, at, R(4200, 6800), .0007, a * .5, R(6)); hit(y, at, b * 3.9 * R(.95, 1.05), .004, a * .55, R(6)); hit(y, at, b * 2.2 * R(.95, 1.05), .009, a * .75, R(6)); hit(y, at, b, .017, a, R(6)); hit(y, at, b * .43, .026, a * .35, R(6)); }; one(.004, 1); if (i > 2) one(.05 + R(.06), .4); return fin(y, .8, 8, 400); }];
  /* a wall clock: tick 0, tock 1 */
  H.clock = [2, i => { const R = tone.dice(101 + i), y = T(.16), k = i ? .87 : 1; hit(y, .003, 5300 * k, .0012, .5); hit(y, .003, 3480 * k, .0030, .8, 1); hit(y, .003, 2120 * k, .0052, 1, 2); hit(y, .003, 940 * k, .009, .55, 1); hit(y, .003, 236 * k, .021, .50); hit(y, .021 + i * .004, 2950 * k, .0024, .34, 1); hit(y, .021 + i * .004, 760 * k, .006, .22); return fin(y, .8, 6, 500); }];
  /* the bird over the clock: two small pipes, a third apart, in the key of the tune that plays in the house */
  H.cuckoo = [1, () => { const R = tone.dice(111), y = T(.86); for (const [at, f, len] of [[.02, 783.99, .24], [.36, 659.26, .40]]) { let p = 0; const n = len * SR | 0, o = at * SR | 0; for (let j = 0; j < n; j++) { const t = j / SR, e = up(0, .028, t) * (1 - up(len - .09, len, t)); p += PI2 * f * (1 - .03 * Math.exp(-t * 60)) / SR; y[o + j] += (Math.sin(p) + .16 * Math.sin(2 * p + 1) + .05 * Math.sin(3 * p)) * e; } add(y, band(n, R, f * 1.02, 6, t => .22 * Math.exp(-t * 26) + .035 * (1 - up(len - .09, len, t))), 1, at); } for (const at of [.0, .33, .8]) { hit(y, at, 1240, .006, .10); hit(y, at, 2610, .003, .08); } return fin(y, .7, 30, 600); }];
  /* a hoof on stone: horn first, then the stone answers */
  H.stone = [4, i => { const R = tone.dice(121 + i), y = T(.26), k = R(.92, 1.09); hit(y, .002, 1760 * k, .013, .8, R(6)); hit(y, .002, 2890 * k, .019, .62, R(6)); hit(y, .002, 4430 * k, .012, .40, R(6)); hit(y, .002, 6120 * k, .007, .25, R(6)); hit(y, .002, 610 * k, .014, .75, R(6)); hit(y, .002, 172 * k, .024, .8, 0); hit(y, .030 + R(.02), 2300 * k, .008, .16, R(6)); add(y, band(.05 * SR | 0, R, 3200, .8, t => .5 * Math.exp(-t * 150))); return fin(y, .8, 6, 600); }];
  /* a board takes his weight */
  H.board = [4, i => { const R = tone.dice(131 + i), y = T(.42), k = R(.88, 1.14); hit(y, .002, 78 * k, .055, 1, 0); hit(y, .003, 131 * k, .042, .72, 0); hit(y, .004, 243 * k, .024, .45, 1); hit(y, .002, 520 * k, .010, .3, R(6)); hit(y, .002, 1240 * k, .004, .16, R(6)); if (i > 1) { let p = 0; const n = .19 * SR | 0; for (let j = 0; j < n; j++) { p += (38 + 26 * j / n + R(-9, 9)) / SR; if (p > 1) { p -= 1; const a = Math.sin(Math.PI * j / n) * R(.02, .05); hit(y, .10 + j / SR, 690 * k, .006, a, 0); hit(y, .10 + j / SR, 1530 * k, .003, a * .6, 0); } } } return fin(y, .8, 10, 1200); }];
  /* timber that gives a little: many small slips one after another. 0 to 2 a house or a tree, 3 the sleigh */
  H.creak = [4, i => { const R = tone.dice(141 + i), len = [.95, .6, 1.3, .42][i], y = T(len + .2), F = [[290, 640, 1180], [380, 830, 1520], [210, 520, 980], [560, 1230, 2150]][i]; let p = 0, r = [24, 31, 17, 46][i]; for (let j = 0; j < len * SR; j++) { const u = j / SR / len; p += r * (1 + 1.5 * Math.sin(u * Math.PI) + .5 * u) * (1 + R(-.5, .5)) / SR; if (p > 1) { p -= 1; const a = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.05)), .8) * R(.45, 1); F.forEach((f, q) => hit(y, j / SR, f * (1 + .10 * u) * R(.99, 1.01), [.011, .007, .0035][q], a * [1, .7, .4][q], 0)); } } return fin(low(y, 3800), .7, 100, 1500); }];
  /* small round bells on a strap: a handful of them, never all at once */
  H.jingle = [6, i => { const R = tone.dice(151 + i), y = T(.62), n = 4 + (i % 3) * 2; for (let k = 0; k < n; k++) { const f = R(2650, 4700), at = Math.pow(R(), 1.6) * .15, a = R(.35, 1); for (const [m, q, g] of [[1, .085, 1], [1.483, .060, .55], [2.094, .040, .42], [2.71, .022, .2]]) if (f * m < 11000) { hit(y, at, f * m * R(.996, 1.004), q * R(.7, 1.3), a * g, R(6)); hit(y, at, f * m * 1.007, q * .8, a * g * .4, R(6)); } if (R() < .5) hit(y, at + R(.03, .09), f * 1.002, .05, a * .35, R(6)); } return fin(y, .7, 12, 1500); }];
  /* the ring of a lantern on its hook: iron that slips over iron, and a link that falls to */
  H.ring = [4, i => { const R = tone.dice(191 + i), len = [.13, .09, .17, .11][i], y = T(len + .14), k = R(.9, 1.12); let p = 0; for (let j = 0; j < len * SR; j++) { const u = j / SR / len; p += (92 + 70 * u) * (1 + R(-.3, .3)) / SR; if (p > 1) { p -= 1; const a = Math.sin(Math.PI * Math.min(1, u + .05)) * R(.5, 1); hit(y, j / SR, (1820 + 260 * u) * k, .0042, a, 0); hit(y, j / SR, (3060 + 300 * u) * k, .0025, a * .5, 0); hit(y, j / SR, 640 * k, .003, a * .4, 0); } } for (const [f, q, a] of [[3420, .024, .5], [5210, .017, .36], [7850, .009, .2]]) hit(y, len * .9, f * k, q, a, R(6)); return fin(y, .7, 60, 900); }];
  /* cloth and something soft in it: the sack */
  H.whump = [2, i => { const R = tone.dice(161 + i), y = T(.6); hit(y, .01, 62 + i * 8, .07, .9, 0); add(y, low(band(y.length, R, 210, .7, t => 1.7 * up(0, .02, t) * Math.exp(-t * 13)), 500)); add(y, band(y.length, R, 2300, .6, t => .20 * up(0, .05, t) * Math.exp(-Math.max(0, t - .05) * 9) * (.6 + .4 * Math.sin(t * 60 + 3 * Math.sin(t * 23))))); return fin(y, .7, 60, 2000); }];
  /* one push of a skate: the edge bites, then runs */
  H.skate = [3, i => { const R = tone.dice(171 + i), len = [.62, .5, .74][i], y = T(len + .05); add(y, band(y.length, R, t => 2500 + 1500 * t / len, 1.7, t => up(0, .06, t) * Math.pow(Math.max(0, 1 - t / len), 1.5) * (.75 + .25 * Math.sin(t * 95)))); add(y, band(y.length, R, 6200, 1.1, t => .5 * Math.exp(-t * 20))); hit(y, .004, 410, .012, .22, 0); return fin(y, .7, 60, 800); }];
  /* eight hooves with nothing under them: air pushed aside, and tack */
  H.gallop = [3, i => { const R = tone.dice(181 + i), y = T(.34); add(y, low(band(y.length, R, 150 + i * 22, .9, t => 1.6 * up(0, .02, t) * Math.exp(-t * 19)), 420)); hit(y, .006, 74 + i * 6, .045, .55, 0); add(y, band(y.length, R, 900, 1, t => .13 * up(0, .015, t) * Math.exp(-t * 30))); return fin(y, .7, 80, 1500); }];

  /* --- people who sing. S: [[from second, midi note, seconds], ...]. Each singer has his own time, throat and small waver.
         vowel: how open the mouth is, 0 hum to 1 "ah". A cell at every step so that the page goes on drawing in between --- */
  tone.choir = async (S, len, o = {}) => {
    const sr = o.sr || 12000, y = new Float32Array(Math.ceil(len * sr)), R = tone.dice(o.seed || 7), who = o.who || [[0, 1], [0, .8], [-12, .9], [-12, .7]], open = o.vowel === undefined ? .4 : o.vowel, W = 512, waves = new Map();
    const F = [[290 + 380 * open, 70, 1], [740 + 420 * open, 95, .34 + .3 * open], [2350 + 260 * open, 150, .06 + .10 * open]], wave = (m, k) => { const id = m + '|' + k; let w = waves.get(id); if (w) return w; w = new Float32Array(W + 1); const f = 440 * Math.pow(2, (m - 69) / 12) * (1 + .0); let e = 0; for (let h = 1; h * f < Math.min(3400, sr * .45); h++) { let a = 0; for (const [c, b, g] of F) { const d = (h * f - c * (1 + k * .035)) / b; a += g / (1 + d * d); } a = (a + .012) / Math.pow(h, .55); e += a * a; for (let i = 0; i <= W; i++) w[i] += Math.sin(PI2 * h * i / W + h * h * .7) * a; } e = 1 / Math.sqrt(e / 2); for (let i = 0; i <= W; i++) w[i] *= e; waves.set(id, w); return w; };
    let left = 0; for (const [q, [shift, gain]] of who.entries()) { const vr = R(4.7, 5.8), cents = R(-9, 9), lag = R(-.012, .034); for (const [at, m, d] of S) { const midi = m + shift, w = wave(midi, q), f = 440 * Math.pow(2, (midi - 69) / 12 + cents / 1200) / sr * W, i0 = Math.max(0, (at + lag + R(-.012, .012)) * sr | 0), n = Math.min(y.length - i0, (d + .05) * sr | 0), depth = R(.0035, .0075), sag = R(.006, .016), a0 = R(.055, .10), v = gain * R(.85, 1); let p = R(W); for (let i = 0; i < n; i++) { const t = i / sr, e = Math.min(1, t / a0) * Math.min(1, (n - i) / (sr * .085)); p += f * (1 - sag * Math.exp(-t * 22) + depth * Math.min(1, t * 2.2) * Math.sin(PI2 * vr * t + q)); while (p >= W) p -= W; const k = p | 0; y[i0 + i] += (w[k] + (w[k + 1] - w[k]) * (p - k)) * e * e * (3 - 2 * e) * (1 - .18 * t / d) * v; } if ((left += n) > 60000) { left = 0; await VR.breath(); } } }
    level(y, o.rms || .1); let g = 0; for (let i = 0; i < y.length; i++) { g += (R(-1, 1) - g) * .5; y[i] += g * .0035; } return tone.box(y, sr);
  };

  tone.box = (y, sr = SR) => { const b = new AudioBuffer({ numberOfChannels: 1, length: y.length, sampleRate: sr }); b.copyToChannel(y, 0); return b; };
  tone.raw = (k, i) => H[k][1](i);
  tone.make = async (names, tell) => { let n = 0; for (const k of names) { const L = tone.made[k] = tone.made[k] || []; for (let i = 0; i < H[k][0]; i++) if (!L[i]) { L[i] = tone.box(H[k][1](i)); await VR.breath(); } tell && tell(++n / names.length); } };
  tone.get = (k, i = 0) => { const L = tone.made[k]; return L && L.length ? L[((i % L.length) + L.length) % L.length] : null; };
  tone.takes = k => tone.made[k] ? tone.made[k].length : 0;
}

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

/* ---------- Ears: in god mode and in first person every sound comes from where it happens ----------
   Beside the chest nothing changes: there everything comes out of the box (VR.hear in 48_warm.js). In the two open views the listener is
   the player's head, in the units of the game's world, and a sound stands where its cause stands. About two dozen panners (HRTF) are
   made once and used again and again; a sound close by is never louder than it was before.

   For everybody:

     const n = VR.soundAt(x, y, z, { v, ref, roll, hold, who, up, dull });
       A place in the current game's world to connect to, or null while there is no sound yet (then make none). Example:
         const n = VR.soundAt(p.x, p.y, p.z, { v: .3, hold: 1 }); if (n) { const o = n.context.createOscillator(); o.connect(n); o.start(); o.stop(n.context.currentTime + .2); }
       v: how loud (1). ref: metres from the ear up to which it is as loud as it was made (2). roll: how fast it fades beyond that (1).
       hold: seconds until the place may be given to another sound (2). who: something with x and z (and y) that moves; the sound goes
       along, up metres above it. dull: 0 clear to 1 behind a wall. Leave the node's own gain alone: the distance is in it.

     VR.airOf('kn')  ->  { wind, from, inside, node }
       The air of a game. wind: 0..1, how hard it blows this moment, from: out of which direction (radians, 0 is +z, a quarter turn +x),
       inside: 0..1, indoors. Let things sway with it and he sees the gust that he hears. node: for sounds that are all round him.

     VR.tone.get('jingle', i)  ->  a short sound made in code, as an AudioBuffer (48_tones.js has the list).

   Everything ends in the game's own Snd.out, so "Sound: off" and the pause silence it. ?ears=0 gives back the sound as it was.
   What each game does with this: kn/zz_ears.js, fp/zz_ears.js. How to listen without ears: test/ears.py. */
const ears = VR.ears = { on: VR.q.get('ears') !== '0', game: {}, airs: {}, POOL: 11, SMALL: 7, MAKEUP: .636 };
{
  const NONE = {}, clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x, qh = new Q4(), qy = new Q4(), fwd = new V3(), upv = new V3(), pt = new V3(), eyeRig = new V3();
  VR.airOf = id => ears.airs[id] || (ears.airs[id] = { wind: 0, from: 0, inside: 0, node: null });

  /* dice for time: the same moment always throws the same number, so a gust can be asked for a second later on the other side */
  const cast = i => { i = Math.imul(i ^ 0x27d4eb2d, 0x9E3779B1); i ^= i >>> 15; i = Math.imul(i, 0x85EBCA6B); i ^= i >>> 13; return (i >>> 0) / 4294967296; };
  const slow = ears.slow = (t, s) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f), a = cast(i * 7919 + s * 104729); return a + (cast((i + 1) * 7919 + s * 104729) - a) * u; };
  /* 0 a lull, 1 a gust. They come every ten seconds or so, with smaller ones in them */
  ears.gust = t => clamp01(1.1 * (.95 * slow(t / 9.5, 1) + .42 * slow(t / 3.7, 2) + .16 * slow(t / 1.15, 3) - .46));
  ears.dice = tone.dice(77);   /* its own, so that the games' dice fall as they always did */
  const RISE = new Float32Array(33).map((_, i) => Math.sin(i / 32 * Math.PI / 2)), FALL = new Float32Array(33).map((_, i) => Math.cos(i / 32 * Math.PI / 2));

  /* ---------- a place: gain (loudness and distance), a filter (far away, behind something), the direction ---------- */
  class Place {
    constructor(E, to) {
      const c = E.c; this.E = E; this.g = c.createGain(); this.lp = c.createBiquadFilter(); this.pan = c.createPanner(); this.g.gain.value = 0; this.lp.type = 'lowpass'; this.lp.frequency.value = 19000; this.lp.Q.value = -3;
      this.pan.panningModel = E.model; this.pan.distanceModel = 'inverse'; this.pan.rolloffFactor = 0; this.g.connect(this.lp); this.lp.connect(this.pan); this.pan.connect(to);
      this.x = this.y = this.z = this.py = this.pz = 0; this.px = 1e9; this.v = 1; this.ref = 2; this.roll = 1; this.dull = 0; this.shut = 0; this.who = null; this.up = 0; this.until = 0; this.fresh = true; this.now = 0; this.hz = 0; this.d = 1; this.look = 0; this.rq = this.kq = -1; this.rv = this.kv = 1;
    }
    /* sets it down somewhere at once */
    at(x, y, z, o = NONE) { this.x = x; this.y = y; this.z = z; this.v = o.v === undefined ? 1 : o.v; this.ref = o.ref || 2; this.roll = o.roll === undefined ? 1 : o.roll; this.dull = o.dull || 0; this.who = o.who || null; this.up = o.up || 0; this.set(this.E.c.currentTime, true); return this; }
    /* where it is, how far, how loud. snap: from this sample on; otherwise it glides */
    set(t, snap) {
      const E = this.E, w = this.who; if (w) { this.x = w.x; this.z = w.z; this.y = (w.y || 0) + this.up; } let x = this.x, y = this.y, z = this.z; if (!isFinite(x + y + z)) return;
      const e = E.eye, dx = x - e.x, dy = y - e.y, dz = z - e.z, d = this.d = Math.sqrt(dx * dx + dy * dy + dz * dz) / E.u, wide = this.ref > 1e6; let ref = this.ref, roll = this.roll;
      if (!E.first && !wide) { if (this.rq !== ref) { this.rq = ref; this.rv = 1.2 * Math.pow(ref / 2, .35); } ref = this.rv; roll = .85; }   /* a small world close by: all of it is near, and quiet things are not lost */
      if (E.first && !wide && E.hidden) { if (snap || --this.look < 0) { this.look = 9; this.shut = E.hidden(e, this); } } else this.shut = 0;
      const s = this.shut, q = Math.max(this.dull, s * .72); if (this.kq !== q) { this.kq = q; this.kv = Math.pow(.028, q); } const g = this.v * (d > ref ? ref / (ref + roll * (d - ref)) : 1) * (1 - .5 * s), hz = Math.max(170, 19000 / (1 + (wide ? 0 : d) / 45) * this.kv), G = this.g.gain, F = this.lp.frequency;
      if (snap) { G.cancelScheduledValues(t); G.setValueAtTime(g, t); F.cancelScheduledValues(t); F.setValueAtTime(hz, t); this.now = g; this.hz = hz; }
      else { if (Math.abs(g - this.now) > .008 * this.now + 1e-5) { G.setTargetAtTime(g, t, .03); this.now = g; } if (Math.abs(hz - this.hz) > .02 * this.hz) { F.setTargetAtTime(hz, t, .06); this.hz = hz; } }
      if (!E.open) { pt.set(x, y, z).applyMatrix4(VR.u.vrBox.value); x = pt.x; y = pt.y; z = pt.z; }   /* beside the chest the listener stands in the room, in metres */
      if (snap || Math.abs(x - this.px) + Math.abs(y - this.py) + Math.abs(z - this.pz) > .002) { this.px = x; this.py = y; this.pz = z; const p = this.pan; if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); }
    }
    keep(t) { if (t > this.until) this.until = t; }
    /* A panner glides from its old direction to a new one in a twentieth of a second, and the first moment is what tells the ear where a
       thing is. So a used one is given a new head while it rests */
    renew() { const p = this.pan; if (this.E.model === 'HRTF') { p.panningModel = 'equalpower'; p.panningModel = 'HRTF'; } this.fresh = true; }
  }

  /* ---------- the ears of one game's sound engine ---------- */
  class Ears {
    constructor(S, id) {
      const c = S.ctx, g = (v, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
      this.snd = S; this.c = c; this.id = id; this.rich = VR.tier.id === 'high'; this.model = this.rich ? 'HRTF' : 'equalpower'; this.open = this.first = false; this.eye = new V3(); this.u = 1; this.hidden = null; this.slowT = 0; this.air = VR.airOf(id); this.bus = this.W = this.lampP = null;
      /* blows, cries and falling things that come in heaps are held down a little, so that they do not bury the carols. What is
         quiet stays as it was. The gain behind it takes back what the browser adds by itself (its "makeup"). ?press=0 leaves them alone */
      let sum = S.out; if (VR.q.get('press') !== '0' && c.createDynamicsCompressor) { const p = this.press = c.createDynamicsCompressor(); p.threshold.value = -17; p.knee.value = 8; p.ratio.value = 2; p.attack.value = .010; p.release.value = .20; p.connect(g(ears.MAKEUP, S.out)); sum = p; }
      this.out = g(1, sum);        /* what stands at a place */
      this.head = g(1, sum);       /* what sounds inside his own head */
      this.round = g(1, S.out);    /* what is all round him */
      this.tune = g(1);            /* the carols, turned down a little where the place has its own voice */
      this.tune.connect(S.out); if (S.echo) this.out.connect(S.echo); this.air.node = this.round;
      this.list = []; this.fixed = []; this.runs = []; this.later = []; for (let i = 0; i < (this.rich ? ears.POOL : ears.SMALL); i++) this.list.push(new Place(this, this.out));
      /* the echo of a room of wood and wool: a few early walls, then short, warm, quickly gone */
      if (this.rich) { const r = c.sampleRate, n = r * .42 | 0, b = c.createBuffer(2, n, r); for (let k = 0; k < 2; k++) { const y = b.getChannelData(k), R = tone.dice(5 + k); let s = 0; for (const [t, a] of [[.0043, .8], [.0071, -.67], [.0113, .64], [.0162, -.53], [.0215, .48], [.0291, -.38]]) y[(t + R(.0012)) * r | 0] += a; for (let i = r * .004 | 0; i < n; i++) { const t = i / n; s += (R(-1, 1) - s) * (.62 - .50 * t); y[i] += s * Math.pow(1 - t, 3.4) * .5; } } const v = c.createConvolver(); v.buffer = b; this.room = g(1, v); v.connect(g(.55, S.out)); }
    }
    get live() { return this.snd.on && this.c.state === 'running'; }
    gain(v, to) { const n = this.c.createGain(); n.gain.value = v; if (to) n.connect(to.g || to); return n; }
    /* a place out of the pool. All taken: the sound goes along with its nearest neighbour */
    take(x, y, z, o = NONE) {
      const t = this.c.currentTime, L = this.list, till = t + (o.hold === undefined ? 2 : o.hold); let P = null, N = null, n = 1e18;
      for (let i = 0; i < L.length; i++) { const q = L[i]; if (q.until > t) { const d = (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y) + (q.z - z) * (q.z - z); if (d < n) { n = d; N = q; } } else if (!P || (q.fresh && !P.fresh)) P = q; }
      if (!P) { if (N) N.keep(till); return N; } P.until = till; P.fresh = false; P.look = 0; return P.at(x, y, z, o);
    }
    /* a place that belongs to one thing for as long as the view is open */
    fix(x, y, z, o) { const P = new Place(this, this.bus); this.fixed.push(P); P.until = 1e18; return P.at(x, y, z, o); }
    /* plays a buffer at a place, or into any node. v: loud, r: fast, wait: seconds, wet: how much of it goes into the game's echo */
    play(b, to, v = 1, r = 1, wait = 0, wet = 0) { if (!b || !to || !this.live) return 0; const c = this.c, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + wait; s.buffer = b; s.playbackRate.value = r; g.gain.value = v; s.connect(g); g.connect(to.g || to); if (wet && this.snd.wet) g.connect(this.gain(wet * (to.now === undefined ? 1 : to.now), this.snd.wet)); s.onended = () => g.disconnect(); s.start(t); if (to.keep) to.keep(t + b.duration / r + .1); return b.duration / r; }
    tone(k, i, to, v, r, wait, wet) { return this.play(tone.get(k, i), to, v, r, wait, wet); }
    /* a tune that goes round, begun somewhere in the middle. from, len: which part of the recording */
    loop(b, to, at = 0, from = 0, len = b.duration) { const c = this.c, s = c.createBufferSource(), g = this.gain(0, to); s.buffer = b; s.loop = true; s.loopStart = from; s.loopEnd = Math.min(b.duration, from + len); s.connect(g); s.start(c.currentTime, from + ((at % len) + len) % len); const V = { g, stop() { try { s.stop(); } catch (e) { } g.disconnect(); } }; this.runs.push(V); return V; }

    /* --- what goes on and on --- */
    /* noise through a filter that moves: set(v, hz, q, glide) */
    voice(to, type, o = NONE) {
      const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = this.gain(0, to), b = tone.get(o.tone || 'noise', o.take || 0); s.buffer = b; s.loop = true; s.playbackRate.value = o.rate || 1; f.type = type; f.frequency.value = o.hz || 400; f.Q.value = o.q || .7; s.connect(f); f.connect(g); s.start(c.currentTime, b ? ears.dice(b.duration) : 0);
      const V = { s, f, g, v: 0, stop() { try { s.stop(); } catch (e) { } g.disconnect(); }, set(v, hz, q, k = .22) { const t = c.currentTime; if (Math.abs(v - V.v) > .004 * V.v + 1e-6) { g.gain.setTargetAtTime(v, t, k); V.v = v; } if (hz) f.frequency.setTargetAtTime(hz, t, k); if (q) f.Q.setTargetAtTime(q, t, k); } }; this.runs.push(V); return V;
    }
    /* a recording that is not played as it is, but in slices from anywhere in it, each fading into the next: nobody hears it come round */
    slices(to, b, from, len, o = NONE) {
      const c = this.c, V = { v: 0, g: this.gain(0, to), next: c.currentTime + .02, stop() { V.v = 0; V.next = 1e18; V.g.disconnect(); }, set(v, k = .3) { if (Math.abs(v - V.v) > .004 * V.v + 1e-6) { V.g.gain.setTargetAtTime(v, c.currentTime, k); V.v = v; } },
        step(t) { if (V.v <= 0 && V.next < t + 1.2) { V.next = t + .05; return; } if (V.next > t + .6) return; const f = o.fade || 1.1, d = Math.min(len - .05, ears.dice(o.lo || 2.6, o.hi || 4.8)), r = ears.dice(.95, 1.05) * (o.rate || 1), at = Math.max(t + .01, V.next), s = c.createBufferSource(), g = c.createGain(), w = d / r; s.buffer = b; s.playbackRate.value = r; g.gain.setValueAtTime(0, t); g.gain.setValueCurveAtTime(RISE, at, f); g.gain.setValueCurveAtTime(FALL, at + w - f, f); s.connect(g); g.connect(V.g); s.onended = () => g.disconnect(); s.start(at, from + ears.dice(len - d), d); V.next = at + w - f; } }; this.runs.push(V); return V;
    }
    /* takes the rumble out of a recording on its way to a place: a fire crackles, a wind breathes, and neither drones */
    thin(to, hz) { const f = this.c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hz; f.Q.value = -3; f.connect(to.g || to); return f; }
    /* something that happens now and then, every lo to hi seconds. f may give back when it wants to be asked again */
    often(lo, hi, f) { const J = { t: this.c.currentTime + ears.dice(lo * .3, hi * .7), lo, hi, f }; this.later.push(J); return J; }

    /* --- the wind: three voices. A gust comes from one side, goes over the roofs and leaves on the other --- */
    windOn() { this.W = [0, 1, 2].map(i => { const P = this.fix(0, 0, 0, { ref: 1e9 }); return { P, V: this.voice(this.thin(P, 130), i < 2 ? 'lowpass' : 'bandpass', { take: i, rate: [1, .87, 1.06][i], hz: 300, q: [.6, .6, 2][i] }) }; }); this.flute = this.voice(this.W[2].P, 'bandpass', { take: 1, rate: 1.21, hz: 600, q: 14 }); }
    /* k: how much of it there is. high: 0 at the foot of a wall, 1 over the roofs. dull: 0 outside, 1 behind walls. put(W): sets the three places by hand */
    windStep(t, k, high, dull = 0, put) {
      const W = this.W, A = this.air, e = this.eye, R_ = 14 * this.u, a = ears.gust(t), b = ears.gust(t - 1.3), h = ears.gust(t - .6), from = A.from = .6 + 1.1 * (slow(t / 47, 9) - .5); A.wind = a * (k > 0 ? 1 - .8 * dull : 0); if (!W) return;
      if (put) put(W); else for (let i = 0; i < 3; i++) { const P = W[i].P, q = from + [0, 2.5, .5][i], y = i === 0 ? .12 : i === 1 ? .05 : .30 + 1.1 * (1 - high); P.x = e.x + Math.sin(q) * R_; P.z = e.z + Math.cos(q) * R_; P.y = e.y + y * R_; }
      const L = k * (1 - .55 * dull), D = 1 - .5 * dull; W[0].V.set(L * (.05 + .66 * a * a + .07 * high), (230 + 640 * a) * D); W[1].V.set(L * (.04 + .54 * b * b + .06 * high), (210 + 500 * b) * D); W[2].V.set(L * (1 - dull) * (.05 + .40 * h) * (.35 + .65 * high), 520 + 780 * h, .8 + .8 * h); this.flute.set(L * (1 - dull) * Math.max(0, h - .45) * .55 * (.3 + .7 * high), 470 + 420 * h + 60 * Math.sin(t * .7), 14);
    }

    /* --- god mode: the lantern in his free hand (14_lamp.js). Its ring creaks at every turn of a hard swing, and the flame flutters in the draught --- */
    lantern(dt, t) {
      if (typeof lamp === 'undefined' || this.first || !this.rich || !(dt > .001)) return; const L = lamp, on = L.k > .5; let P = this.lampP; if (!P) { if (!on) return; const p = VR.u.vrLamp.value; P = this.lampP = this.fix(p.x, p.y, p.z, { ref: .8 }); this.flame = this.voice(P, 'bandpass', { take: 1, rate: .85, hz: 420, q: .8 }); this.swung = { x: L.d.x, y: L.d.y, z: L.d.z, w: 0, low: 0, t: 0, f: 0 }; }
      const p = VR.u.vrLamp.value, q = this.swung; P.x = p.x; P.y = p.y; P.z = p.z; const w = on ? Math.min(14, Math.hypot(L.d.x - q.x, L.d.y - q.y, L.d.z - q.z) / dt) : 0; q.x = L.d.x; q.y = L.d.y; q.z = L.d.z; q.w += (w - q.w) * (1 - Math.exp(-dt * 26));
      q.low = Math.min(q.low, q.w); if (q.w > 2.4 && q.w > q.low + 1.4 && t > q.t) { q.low = q.w; q.t = t + .3; const k = Math.min(1, (q.w - 2.4) / 5); this.tone('ring', ears.dice(4) | 0, P, .018 + .05 * k, ears.dice(.88, 1.1)); }
      if (t > q.f) { q.f = t + .035; this.flame.set(on ? (.020 + .10 * Math.min(1, q.w / 6)) * (.45 + 1.1 * slow(t * 8.5, 31)) : 0, 330 + 420 * slow(t * 5, 32), 0, .035); }
    }

    /* --- once a frame --- */
    /* nine numbers for the browser's sound, and each costs a thirtieth of a millisecond: a third of them in every picture, all of them only at the start */
    listen(p, turn, all) {
      const L = this.c.listener; if (turn) { qy.setFromAxisAngle(UPY, seen.yaw); qh.copy(qy).multiply(headR.q); } else qh.copy(headR.q); fwd.set(0, 0, -1).applyQuaternion(qh); upv.set(0, 1, 0).applyQuaternion(qh); if (!isFinite(p.x + p.y + p.z + fwd.x)) return;
      const k = this.turnNo = ((this.turnNo || 0) + 1) % 3; if (L.positionX) { if (all || k === 0) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; } if (all || k === 1) { L.forwardX.value = fwd.x; L.forwardY.value = fwd.y; L.forwardZ.value = fwd.z; } if (all || k === 2) { L.upX.value = upv.x; L.upY.value = upv.y; L.upZ.value = upv.z; } } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(fwd.x, fwd.y, fwd.z, upv.x, upv.y, upv.z); }
    }
    step(dt) {
      const t = this.c.currentTime, L = this.list, F = this.fixed, G = ears.game[this.id] || NONE; this.u = VR.S || 1; this.eye.copy(VR.u.vrHead.value); if (this.open) this.listen(this.eye, true); else if (!VR.xr) this.listen(eyeRig.copy(headR.p), false);
      if (this.open) { if (G.step) G.step(this, dt, t); this.lantern(dt, t); } let one = 1; for (let i = 0; i < L.length; i++) { const P = L[i]; if (P.until > t) P.set(t, false); else if (!P.fresh && one && P.until < t - .08) { P.renew(); one = 0; } } for (let i = 0; i < F.length; i++) F[i].set(t, false);
      if (!this.open || t < this.slowT) return; this.slowT = t + .11; for (let i = 0; i < this.runs.length; i++) if (this.runs[i].step) this.runs[i].step(t);
      if (this.live) for (let i = 0; i < this.later.length; i++) { const J = this.later[i]; if (t >= J.t) { const w = J.f(this); J.t = t + (w > 0 ? w : ears.dice(J.lo, J.hi)); } } if (G.slow) G.slow(this, t);
    }

    /* --- in and out of the open views --- */
    wire(open) {
      const S = this.snd, c = this.c, t = c.currentTime, G = ears.game[this.id] || NONE, box = S.vrBox || S.out; if (open) { this.open = true; this.first = VR.persp === 'first'; this.u = VR.S || 1; this.eye.copy(VR.u.vrHead.value); this.listen(this.eye, true, true); this.bus = this.gain(0, S.out); this.bus.gain.setValueAtTime(0, t); this.bus.gain.linearRampToValueAtTime(1, t + .8); }
      /* the game's three busses: what has no place of its own, the voice, and what runs all the time */
      const B = this.B = open ? { fx: this.head, vox: this.head, bed: this.gain(0) } : this.B; if (open && G.open) G.open(this, B); for (const k of ['fx', 'vox', 'bed']) if (S[k]) { try { S[k].disconnect(open ? box : B[k].g || B[k]); } catch (e) { } S[k].connect(open ? B[k].g || B[k] : box); }
      const m = S.duck || S.song; try { m.disconnect(open ? S.out : this.tune); } catch (e) { } m.connect(open ? this.tune : S.out); if (open) return;
      this.open = this.first = false; if (G.close) G.close(this); const R = this.runs, F = this.fixed, bus = this.bus; this.runs = []; this.fixed = []; this.later = []; this.W = this.flute = this.bus = this.lampP = null; this.air.wind = this.air.inside = 0; for (const P of this.list) P.until = 0; if (bus) { bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(0, t, .04); } setTimeout(() => { for (const V of R) V.stop(); for (const P of F) P.pan.disconnect(); if (bus) bus.disconnect(); }, 350);
    }
  }

  /* The games' own limiter lets the first thousandths of a blow through, higher than a loudspeaker can go. So the very last node bends such
     peaks over instead of having them cut off: up to .7 nothing is changed, and nothing gets above .89. S.build() ends in ctx.destination,
     and for that moment this node answers to the name */
  ears.cap = (S, build) => {
    const c = S.ctx; if (!ears.on || !c) return build(); const n = 2049, y = new Float32Array(n), w = c.createWaveShaper(), g = c.createGain(); for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 2, a = Math.abs(x); y[i] = Math.sign(x) * (a < .7 ? a : .7 + .19 * Math.tanh((a - .7) / .19)); } w.curve = y; g.gain.value = .5; g.connect(w); w.connect(c.destination);
    try { Object.defineProperty(c, 'destination', { configurable: true, get: () => g }); } catch (e) { } try { build(); } finally { delete c.destination; }
  };

  ears.of = () => { const g = VR.cur, S = g && g.Snd; if (!ears.on || !S || !S.ctx || !S.out || !S.fx || !VR.stage) return null; let E = S.vkEars; if (!E || E.c !== S.ctx) E = S.vkEars = new Ears(S, g.id); return E; };
  VR.soundAt = (x, y, z, o) => { const E = ears.of(), P = E && E.take(x, y, z, o); return P ? P.g : null; };

  const box = VR.hear; let was = 0;
  VR.hear = () => {
    const E = ears.of(); if (!E) { if (!ears.on) box(); return; } const dt = Math.min(.1, Math.max(0, VR.now - was)); was = VR.now;
    try { const want = !!VR.im; if (E.open && (!want || (VR.persp === 'first') !== E.first)) E.wire(false); if (want && !E.open) E.wire(true); if (!E.open) box(); E.step(dt); }
    catch (e) { VR.fault('ears', e); ears.on = false; try { if (E.open) E.wire(false); } catch (x) { } }
  };
}

/* ---------- What the headset really does, and the hand that keeps it smooth ----------
   Left stick pressed: the numbers. Trigger on the plate: record one minute. The last recordings also stand on the front page. */
const meter = { on: false, sized: 0, win: [], mark: 0, ring: new Float32Array(216), i: 0, n: 0, cpu: 0, show: 0, rate: 72, rec: null, log: [], good: 0, wait: 6, bad: 0, frames: 0 };
VR.level = 0;                                    /* 0 all of it, 1 to 3: what is left out when frames are missed */
try { meter.log = JSON.parse(localStorage.getItem('vr:log') || '[]'); } catch (e) { }
const steps = [
  { fov: 0, every: 0, flakes: 1, size: 1, name: 'full' },
  { fov: .25, every: 1, flakes: .7, size: .92, name: 'one step down' },
  { fov: .5, every: 2, flakes: .45, size: .84, name: 'two steps down' },
  { fov: 1, every: 3, flakes: .25, size: .74, name: 'three steps down' }];
/* Part of the picture's area can be left unused from one frame to the next, which is the gentlest way to save time. Not every
   browser does it. Where it does not, the next visit starts with a smaller picture. The step is remembered either way. */
/* A headset on its own begins with a picture eight in a hundred larger than its browser would choose and earns the rest: an evening without a dropped picture
   makes the next one sharper, up to a fifth larger. What it had saved before its shaders were made lean (v 5) does not count any more */
VR.sharp = VR.own ? .84 : 1; /* December 31, 2026: Meta's own size at first, for the forest fell under sixty at the height of the trip */ let sizeNow = 1, sizeWas = 0, sizeWorks = null, stepWas = 0;
try { const o = JSON.parse(localStorage.getItem('vr:pace') || 'null'); if (o && (o.v === 8 || (o.v > 4 && !VR.own)) && o.tier === VR.pickTier().id) { if (o.k) { sized.k = vrClamp(+o.k || 1, .6, 1); sized.limit = vrClamp(+o.limit || .62, .46, .62); } VR.sharp = vrClamp(+o.sharp || 1, .7, VR.own ? .94 : 1.2); stepWas = vrClamp(o.level | 0, 0, 3); } } catch (e) { }
VR.sharpen = pose => { const want = steps[VR.level].size; if (want === 1 && sizeNow === 1) { const c = VR.renderer.xr.getCamera().cameras[0]; if (c && c.viewport) sizeWas = c.viewport.z; return; } sizeNow = want; for (const v of pose.views) v.requestViewportScale && v.requestViewportScale(want); const c = VR.renderer.xr.getCamera().cameras[0]; if (want < 1 && sizeWas && c && c.viewport && ++meter.sized > 10) { sizeWorks = c.viewport.z < sizeWas * .97; } };
VR.keepLevel = () => { VR.keepDiary(); if (VR.noSave) return; try { const n = meter.frames - (meter.f0 || 0), q = meterSum(Array.from(meter.ring.subarray(0, meter.n))); if (n > 200) localStorage.setItem('vr:last', JSON.stringify({ build: VR.stamp, when: new Date().toISOString().slice(0, 16), way: VR.way, view: VR.persp, game: VR.cur ? VR.cur.id : '', frames: n, seconds: Math.round((performance.now() - VR.since) / 1000), rate: meter.rate, fps: +q.fps.toFixed(1), missed: +q.miss.toFixed(1), worst: +q.worst.toFixed(1), chip: +chip.ms.toFixed(2), cpu: +meter.cpu.toFixed(2), level: VR.level })); meter.f0 = meter.frames; } catch (e) { } try { const pc = VR.own || sized.on ? 0 : VR.pcLoad(); if (sized.on) VR.sharp = 1; else if (pc) VR.sharp = vrClamp(VR.sharp * (pc.share > .72 || (pc.miss > .06 && pc.share > .5) ? .9 : pc.share < .42 && pc.miss < .02 ? 1.07 : 1), .75, 1.2); else if (!sizeWorks && VR.level >= 2) VR.sharp = Math.max(.7, VR.sharp * .87); else if (VR.level === 0 && meter.good >= 60) VR.sharp = Math.min(VR.own ? .94 : 1, VR.sharp * 1.05); localStorage.setItem('vr:pace', JSON.stringify({ v: 8, tier: VR.tier.id, level: VR.level, sharp: +VR.sharp.toFixed(3), k: sized.on ? +sized.k.toFixed(3) : 0, limit: +Math.min(.62, sized.limit + .02).toFixed(3) })); stepWas = VR.level; } catch (e) { } };
VR.setLevel = n => { VR.level = n; const s = steps[n], T0 = VR.tier; T0.every0 = T0.every0 || T0.every; T0.every = T0.every0 + (VR.own ? s.every : 0); VR.flakes = VR.own ? s.flakes : Math.max(.7, s.flakes); /* a PC draws the shadows for every picture: under a flying sleigh anything less looks like a stutter */ if (VR.xr) VR.renderer.xr.setFoveation(Math.min(1, T0.fov + s.fov)); };
VR.startPace = () => { if (stepWas > VR.level) VR.setLevel(stepWas); stepWas = 0; meter.wait = 6; meter.good = 0; meter.once = 0; };
VR.flakes = 1;
const pct = (a, p) => a.length ? a[Math.min(a.length - 1, a.length * p | 0)] : 0;
function meterSum(list) { const a = Float32Array.from(list).sort(), s = a.reduce((x, y) => x + y, 0), step = 1000 / meter.rate; let miss = 0; for (const v of a) miss += Math.max(0, Math.round(v / step) - 1); /* the beats without a new picture. Whole ones alone are not enough: a headset's browser hands pictures over at 17 ms each as well, and then this said nought and nothing was made lighter at 59 of 72 (learned in the Badlands, December 30, 2026) */
  const short = a.length ? 100 * Math.max(0, 1 - a.length * step / a.reduce((x, y) => x + Math.min(y, step * 4), 0)) : 0; return { fps: a.length ? 1000 * a.length / s : 0, p95: pct(a, .95), worst: a.length ? a[a.length - 1] : 0, miss: a.length ? Math.max(short, 100 * miss / (a.length + miss)) : 0 }; }
/* the graphics chip's own clock, where the browser lets a page read it: every seventh frame is timed */
const chip = { ext: undefined, q: null, wait: [], ms: 0, off: 0 }; /* off: how much longer the whole way of a picture is than the page's and the card's time together, or shorter */
VR.chipOn = () => { if (mv.on) return; /* the chip's clock does not run while it draws two layers */ if (chip.ext === undefined) chip.ext = VR.gl.getExtension('EXT_disjoint_timer_query_webgl2') || null; if (!chip.ext || !(VR.xr || VR.timeFlat) || VR.frameN % 7 || chip.wait.length > 3) return; chip.q = VR.gl.createQuery(); VR.gl.beginQuery(chip.ext.TIME_ELAPSED_EXT, chip.q); };
VR.chipOff = () => { if (!chip.q) return; VR.gl.endQuery(chip.ext.TIME_ELAPSED_EXT); chip.wait.push(chip.q); chip.q = null; };
const chipRead = () => { const gl = VR.gl; while (chip.wait.length && gl.getQueryParameter(chip.wait[0], gl.QUERY_RESULT_AVAILABLE)) { const q = chip.wait.shift(), bad = gl.getParameter(chip.ext.GPU_DISJOINT_EXT), ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); if (bad || !(ms > .2 && ms < 100)) continue; chip.ms += (ms - chip.ms) * (chip.ms ? .15 : 1); if (diary.at) { const d = diary.at; d.chip += ms; d.chips++; d.chipMax = Math.max(d.chipMax, ms); } if (meter.rec) meter.rec.gpu.push(ms); } };
/* When is a picture really finished? The next one can only begin once this one has been handed over, so what counts is not the card's
   own time but the whole way: page, browser, card. Every fortieth picture is watched until the card says done. */
const eye1 = { ch: null, s: null, t: 0, d: null };
const watch = () => { if (VR.own || eye1.s || !diary.at || VR.frameN % 40) return; const gl = VR.gl; if (!eye1.ch) { eye1.ch = new MessageChannel(); eye1.ch.port1.onmessage = () => { const s = eye1.s; if (!s) return; const ms = performance.now() - eye1.t; if (gl.getSyncParameter(s, gl.SYNC_STATUS) === gl.SIGNALED || ms > 80) { gl.deleteSync(s); eye1.s = null; const d = eye1.d; d.fin += ms; d.fins++; d.finMax = Math.max(d.finMax, ms); if (ms < 60) { const off = Math.max(-3, Math.min(4, ms - meter.cpu - chip.ms)); chip.off += (off - chip.off) * .2; } } else eye1.ch.port2.postMessage(0); }; } eye1.s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); eye1.t = VR.t0; eye1.d = diary.at; eye1.ch.port2.postMessage(0); };
VR.stats = (dt, xf) => {
  chipRead();
  const now = performance.now(), gap = meter.last ? now - meter.last : 0; meter.last = now; meter.cpu += ((now - (VR.t0 || now)) - meter.cpu) * .05; if (!xf || gap <= 0 || gap > 1000) return; const s = VR.xr; if (s && s.frameRate) meter.rate = s.frameRate; else if (VR.beatHz) meter.rate = VR.beatHz;
  if (VR.mode === 'play' && VR.cur) { VR.note(gap, now - VR.t0); if (diary.at && xf.predictedDisplayTime) { diary.at.lead += xf.predictedDisplayTime - VR.t0; diary.at.leads++; } watch(); } else diary.at = null;
  meter.ring[meter.i] = gap; meter.i = (meter.i + 1) % meter.ring.length; meter.n = Math.min(meter.n + 1, meter.ring.length); meter.frames++; const inf = VR.renderer.info.render;
  if (meter.rec) { const r = meter.rec; r.g.push(gap); r.cpu += now - VR.t0; r.calls = Math.max(r.calls, inf.calls); r.tris = Math.max(r.tris, inf.triangles); if (now - r.t > 60000) VR.recordEnd(); }
  /* the governor looks at two seconds of play at a time, never at a loading hitch */
  if (VR.mode !== 'play') { meter.win.length = 0; meter.mark = now; } else meter.win.push(gap);
  if (sized.on) { if (VR.mode === 'play') VR.sizePace(gap, now, meter.cpu + chip.off, chip.ms, meter.rate); meter.win.length = 0; meter.mark = now; }
  if (now - meter.mark > 2000) { const q = meterSum(meter.win); if (meter.win.length > 40) VR.noteLow(q); meter.win = []; meter.mark = now; if (meter.wait > 0) meter.wait -= 2; else if (q.miss > 7 && !(chip.ms && chip.ms < 520 / meter.rate)) { const far = q.miss > (VR.own ? 20 : 22); meter.good = 0; meter.bad += far ? 2 : 1; if (meter.bad >= 2 && VR.level < (VR.own && q.fps >= 61 ? 2 : 3) && !VR.q.get('hold')) { meter.bad = 0; meter.wait = 4; VR.setLevel(Math.min(3, VR.level + (far ? 2 : 1))); } } else { meter.bad = 0; if (q.miss < 1) meter.good += 2; if (meter.good >= 40 && VR.level > 0 && !meter.once && (!chip.ms || chip.ms < 720 / meter.rate)) { meter.once = 1; meter.good = 0; meter.wait = 6; VR.setLevel(VR.level - 1); } } }
};
/* What each part of the evening cost: one line for every game, place and view, kept for the next visit (vr:diary, the last three evenings) */
const diary = { at: null, key: '', all: {}, t: 0 };
/* A picture that hangs for a tenth of a second is written down with what was new right after it: shaders, pictures, things, and what the page's memory did */
const stops = [], before = { js: 0, p: 0, t: 0, g: 0, h: 0 };
/* whose shaders these are */
const whose = L => { const out = new Set(); for (const root of [rigS, VR.cur && VR.cur.scene()]) root && root.traverse(o => { for (const m of [].concat(o.material || [])) { const c = VR.renderer.properties.get(m), q = c && c.programs; if (q) for (const e of q.values()) if (L.includes(e)) out.add((o.name || (o.parent && o.parent.name) || 'thing') + '/' + (m.name || m.type)); } }); return '(' + [...out].slice(0, 4).join(' ').slice(0, 120) + ')'; };
const noteStop = (gap, js) => { const i = VR.renderer.info, b = before, p = i.programs.length, t = i.memory.textures, g = i.memory.geometries, h = (gap > 90 || VR.frameN % 64 === 0) && performance.memory ? performance.memory.usedJSHeapSize / 1e6 : b.h; /* asking costs a tenth of a millisecond */ if (gap > 90 && b.p && stops.length < 16) stops.push([Math.round((performance.now() - VR.since) / 1000) + ' s', diary.key, Math.round(gap) + ' ms', 'page ' + b.js.toFixed(0) + ' ' + js.toFixed(0), 'shaders ' + (p - b.p) + (p > b.p ? ' ' + whose(i.programs.slice(b.p)) : ''), 'pictures ' + (t - b.t), 'things ' + (g - b.g), 'memory ' + (h - b.h).toFixed(0)].join(', ')); b.js = js; b.p = p; b.t = t; b.g = g; b.h = h; };
VR.note = (gap, js) => {
  const g = VR.cur, up = g.id === 'fp' && g.G.mode === 'play' ? g.G.trip > .7 ? ':2' : g.G.trip > .25 ? ':1' : '' : '', key = g.id + ' ' + g.G.mode + up + (g.G.room ? ' room' : '') + ' ' + VR.persp; if (key !== diary.key || !diary.at) { diary.key = key; diary.at = diary.all[key] = diary.all[key] || { n: 0, ms: 0, miss: 0, worst: 0, js: 0, jsMax: 0, chip: 0, chips: 0, chipMax: 0, calls: 0, tris: 0, level: 0, beats: [0, 0, 0], fin: 0, fins: 0, finMax: 0, lead: 0, leads: 0 }; diary.skip = 20; } noteStop(gap, js); if (diary.skip > 0) { diary.skip--; return; }
  const d = diary.at, step = 1000 / meter.rate, inf = VR.renderer.info.render; d.n++; d.last = VR.frameN; d.ms += gap; { const b = Math.max(1, Math.round(gap / step)); d.miss += b - 1; d.beats[Math.min(b, 3) - 1]++; } d.worst = Math.max(d.worst, gap); d.js += js; d.jsMax = Math.max(d.jsMax, js); d.calls = Math.max(d.calls, inf.calls); d.tris = Math.max(d.tris, inf.triangles); d.level = Math.max(d.level, VR.level); if (sized.on) { d.k = (d.k || 0) + sized.k; d.ks = (d.ks || 0) + 1; d.kMin = Math.min(d.kMin || 1, sized.k); } if (performance.now() - diary.t > 15000) { diary.t = performance.now(); VR.keepDiary(); }
};
/* the busiest scene of the evening: how much of a picture's time the card needed, and how many pictures were missed. A PC with time to spare gets a sharper picture next time */
VR.pcLoad = () => { let share = 0, miss = 0; for (const k in diary.all) { const d = diary.all[k]; if (d.n < 300 || d.chips < 20) continue; share = Math.max(share, d.chip / d.chips * meter.rate / 1000); miss = Math.max(miss, d.miss / (d.n + d.miss)); } return share ? { share, miss } : 0; };
/* the lowest two seconds of every scene, and the worst moments of the visit with what he was doing. What follows on from the last one makes that one longer */
const lows = []; VR.noteLow = q => { const d = diary.at; if (!d || diary.skip > 0) return; const f = Math.round(q.fps); d.low = Math.min(d.low || 999, f); if (f >= 60 || meter.rate < 60) return; const t = Math.round((performance.now() - VR.since) / 1000), G = VR.cur.G, what = VR.cur.doing ? VR.cur.doing() : '', l = lows.last; if (l && t - l.t - l.s < 4 && l.key === diary.key && l.what === what) { l.s = t - l.t + 2; l.fps = Math.min(l.fps, f); return; }
  lows.last = { t: Math.max(0, t - 2), s: 2, key: diary.key, what, fps: f, trip: Math.round((G.trip || 0) * 100), size: Math.round(100 * (sized.on ? sized.k : steps[VR.level].size) * (VR.sharp || 1) * VR.tier.scale), level: VR.level }; lows.push(lows.last); if (lows.length > 40) { lows.sort((a, b) => a.fps - b.fps); lows.length = 24; } };
/* how large the headset's picture is, both eyes together. Once the headset is off it is no longer told, so it is remembered */
let eyesWas = ''; VR.eyesPx = L => { if (L) eyesWas = mv.layer === L ? mv.w * 2 + 'x' + mv.h : (L.framebufferWidth || L.textureWidth || 0) + 'x' + (L.framebufferHeight || L.textureHeight || 0); return eyesWas; };
VR.keepDiary = () => {
  if (VR.noSave) return; const L = VR.renderer.xr.getBaseLayer && VR.renderer.xr.getBaseLayer(), list = {}; for (const k in diary.all) { const d = diary.all[k]; if (d.n < 60) continue; list[k] = { low: d.low || 0, s: Math.round(d.ms / 1000), fps: +(1000 * d.n / d.ms).toFixed(1), miss: +Math.max(100 * d.miss / (d.n + d.miss), 100 - 1e5 * d.n / d.ms / meter.rate).toFixed(1), worst: Math.round(d.worst), js: +(d.js / d.n).toFixed(1), jsMax: +d.jsMax.toFixed(1), chip: d.chips ? +(d.chip / d.chips).toFixed(1) : 0, chipMax: +d.chipMax.toFixed(1), calls: d.calls, k: Math.round(d.tris / 1000), level: d.level, beats: d.beats.map(v => Math.round(100 * v / d.n)).join('/'), fin: d.fins ? +(d.fin / d.fins).toFixed(1) : 0, finMax: Math.round(d.finMax), lead: d.leads ? +(d.lead / d.leads).toFixed(1) : 0, size: d.ks ? +(d.k / d.ks).toFixed(2) : 1, sizeMin: +(d.kMin || 1).toFixed(2) }; } if (!Object.keys(list).length) return;
  try { const old = JSON.parse(localStorage.getItem('vr:diary') || '[]').filter(o => o.id !== diary.id), id = diary.id = diary.id || Date.now().toString(36); localStorage.setItem('vr:diary', JSON.stringify([{ id, build: VR.stamp, when: new Date().toISOString().slice(0, 16), hz: meter.rate, way: VR.way + (mv.on ? ', both eyes at once' : ''), tier: VR.tier.id, sharp: +(VR.sharp || 1).toFixed(2), eyes: VR.eyesPx(L), list, stops, lows: lows.slice().sort((a, b) => a.fps - b.fps || b.s - a.s).slice(0, 8) }, ...old].slice(0, 3))); } catch (e) { }
};
/* the evening in a few lines: the scenes played last, each with its pictures a second. One photograph of the panel then tells everything */
const eveScene = { fp: { play: 'Forest, calm', 'play:1': 'Forest, colors rising', 'play:2': 'Forest, full colors', launch: 'Take-off', fly: 'Sleigh', moon: 'Moon', end: 'The end' }, kn: { play: 'Village', ending: 'Way home', end: 'The end' } }, eveView = { first: 'first person', god: 'god mode', chest: 'chest' };
VR.sceneName = key => { const [id, mode, ...more] = key.split(' '), view = more.pop(); return ((more.length ? 'House' : (eveScene[id] || {})[mode]) || mode) + ', ' + (eveView[view] || view); };
VR.evening = n => Object.entries(diary.all).filter(e => e[1].n >= 120).sort((a, b) => b[1].last - a[1].last).slice(0, n).map(([key, d]) => { return [VR.sceneName(key), Math.round(1000 * d.n / d.ms), d.js / d.n]; });
VR.record = () => { meter.rec = { t: performance.now(), g: [], gpu: [], cpu: 0, calls: 0, tris: 0, game: VR.cur ? VR.cur.id : 'chest' }; };
VR.recordEnd = () => { const r = meter.rec, q = meterSum(r.g); meter.rec = null; const L = VR.renderer.xr.getBaseLayer && VR.renderer.xr.getBaseLayer(), o = { game: r.game, build: VR.stamp, when: new Date().toISOString().slice(0, 16), rate: meter.rate, fps: +q.fps.toFixed(1), p95: +q.p95.toFixed(1), worst: +q.worst.toFixed(1), missed: +q.miss.toFixed(2), cpu: +(r.cpu / Math.max(1, r.g.length)).toFixed(2), calls: r.calls, tris: r.tris, tier: VR.tier.id, level: VR.level, scale: VR.tier.scale, size: sized.on ? +sized.k.toFixed(2) : steps[VR.level].size, sizeWorks, sharp: VR.sharp, gpu: r.gpu.length ? +(r.gpu.reduce((x, y) => x + y, 0) / r.gpu.length).toFixed(1) : null, gpu95: r.gpu.length ? +pct(Float32Array.from(r.gpu).sort(), .95).toFixed(1) : null, packed: VR.packInfo.form, eye: VR.eyesPx(L), clip: !!VR.clipHW, ua: navigator.userAgent.replace(/^.*?\((.*?)\).*?(OculusBrowser\/[\d.]+)?.*$/, '$1 $2').slice(0, 90) };
  meter.log.unshift(o); meter.log.length = Math.min(meter.log.length, 6); try { localStorage.setItem('vr:log', JSON.stringify(meter.log)); } catch (e) { } VR.pageLog && VR.pageLog(); VR.buzz(.6, 120, true); };
VR.statsDraw = dt => {
  ui.stats.show(meter.on, dt, 9); if (!meter.on) return; meter.seen = true; meter.show -= dt; if (meter.show > 0) return; meter.show = .5; const inf = VR.renderer.info.render, q = meterSum(Array.from(meter.ring.subarray(0, meter.n))), sh = VR.shadowInfo || { calls: 0 }, L = VR.renderer.xr.getBaseLayer && VR.renderer.xr.getBaseLayer(); const k = UIK.host, rec = meter.rec, last = meter.log[0]; const calls = inf.calls, tris = inf.triangles;
  ui.stats.draw(String(VR.frameN), (g, W, H) => { plaque(g, 5, 5, W - 10, H - 10, 26, k, { lw: 7 }); const row = (y, a, b, c) => { words(g, a, W * .07, H * y, F_(k, H * .072, 0), k.dim); words(g, b, W * .93, H * y, F_(k, H * .078, 0), c || k.ink, { al: 'right', max: W * .56 }); };
    words(g, `${q.fps.toFixed(0)} of ${meter.rate}`, W * .07, H * .15, F_(k, H * .16, 1), q.miss < 1 ? '#a6e39a' : q.miss < 5 ? k.gold : '#ff8a6a'); words(g, 'frames a second', W * .93, H * .16, F_(k, H * .07, 0, 1), k.dim, { al: 'right' }); row(.285, 'Missed', q.miss.toFixed(1) + ' %', q.miss < 1 ? '#a6e39a' : '#ff8a6a'); const list = [['Slowest frame', q.worst.toFixed(1) + ' ms'], ['Processor a frame', meter.cpu.toFixed(1) + ' ms'], ['Graphics chip', chip.ms ? chip.ms.toFixed(1) + ' ms' : 'not told'], ['Draw calls', calls + (sh.calls ? ` (${sh.calls} shadow)` : '')], ['Triangles', Math.round(tris / 1000) + ' k'], ['Quality', VR.tier.id + ', ' + (sized.on ? Math.round(sized.k * 100) + ' % sharp' : steps[VR.level].name) + (sized.on ? '' : sizeWorks || VR.sharp < 1 ? ', ' + Math.round((sizeWorks ? steps[VR.level].size : 1) * VR.sharp * 100) + ' %' : '')]];
    /* a headset's browser never tells the chip's time: there the scenes of the evening take that room */ if (VR.own) { const eve = VR.evening(4).map(e => [e[0], e[1] + ' a second']); if (eve.length) list.splice(0, 6, list[1], list[5], ...eve); } list.forEach((e, i) => row(.363 + i * .078, e[0], e[1]));
    words(g, rec ? `Recording: ${Math.max(0, 60 - (performance.now() - rec.t) / 1000 | 0)}` : last ? `Last minute: ${last.fps} a second, ${last.missed} % missed` : 'Trigger here: record one minute', W / 2, H * .875, F_(k, H * .072, 0, 1), rec ? '#ff8a6a' : k.gold, { al: 'center', max: W * .88 }); words(g, 'build ' + VR.stamp + (L ? ', ' + VR.eyesPx(L) : '') + (VR.clipHW ? '' : ', no clip'), W / 2, H * .945, F_(k, H * .045, 0), k.dim, { al: 'center' }); }); };

/* ---------- The miniature seen from straight above, small: what the kaleidoscope on the walls is made of ---------- */
let snapRT = null, snapCam = null, snapOK = 0;
VR.offscreen = () => {
  const g = VR.cur, h = VR.hudNow; VR.snapT = snapOK ? snapRT.texture : null; if (!g || !VR.stage || !h || !(h.k > .04) || VR.ar || VR.im || VR.tier.id === 'low') return; /* nobody sees the walls from inside the little world. There this second look at everything cost a doubled picture three times a second, all through the trip */ if (snapOK && (VR.level > 0 || VR.frameN - snapOK < 24)) return;
  if (!snapRT) { snapRT = new THREE.WebGLRenderTarget(256, 256, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); snapRT.texture.colorSpace = THREE.LinearSRGBColorSpace; snapCam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 100); snapCam.rotation.x = -Math.PI / 2; }
  const r = VR.renderer, S = VR.S, sc = g.scene(); if (rig.parent !== sc) return; if (snapCam.parent !== rig) rig.add(snapCam); snapCam.left = snapCam.bottom = -.46 * S; snapCam.right = snapCam.top = .46 * S; snapCam.near = .02 * S; snapCam.far = 1.1 * S; snapCam.position.set(0, .8 * S, 0); snapCam.updateProjectionMatrix(); rigS.visible = false; const id = VR.lookId; VR.lookId = g.id; VR.eyes = true; r.shadowMap.needsUpdate = false; const c0 = r.info.render.calls;
  VR.viewsSmall(snapRT, () => { r.setClearColor(0x000000, 1); r.clear(); r.render(sc, snapCam); }); r.setRenderTarget(null); VR.eyes = false; VR.lookId = id; rigS.visible = true; snapOK = VR.frameN; VR.snapT = snapRT.texture; VR.snapCalls = r.info.render.calls - c0;
};

/* ---------- A headset that plays on its own (tiers mid and low) ----------
   No PC behind it: a slower processor, less memory, and a browser that closes a page which does not answer or takes too much.
   So the game he wants first is packed first, and with that he may go in. The other one is packed while he looks at the page or stands
   before the doors, never while he plays: each step of the packing ends in VR.breath(), and there it waits for him to come back.
   What it is measured with: test/alone.py. */
VR.later = null;   /* the game that is being packed second */
VR.order = () => { let a = VR.want || VR.q.get('first'); if (!a) try { a = localStorage.getItem('vr:first'); } catch (e) { } return a === 'kn' ? ['kn', 'fp'] : ['fp', 'kn']; };
{ const free = () => !VR.later || VR.mode === 'doors' || VR.mode === 'boot', go = ok => { if (free()) ok(); else setTimeout(() => go(ok), 300); };
  /* a timer of nought comes back after four milliseconds, as long as the helping before it; a letter to oneself comes back at once, after whatever else was waiting */
  const post = new MessageChannel(), who = []; post.port1.onmessage = () => { const f = who.shift(); if (f) go(f); };
  VR.breath = () => new Promise(ok => { who.push(ok); post.port2.postMessage(0); }); VR.nap = ms => new Promise(ok => setTimeout(() => go(ok), ms)); }
VR.packBoth = async () => { const [a, b] = VR.order(); if (!VR.light()) { await VR.pack('fp'); await VR.pack('kn'); return; } VR.which && VR.which(false); await VR.pack(a); VR.later = b; try { await VR.pack(b); } finally { VR.later = null; VR.noiseTab = {}; } };
/* a long maker, step by step (slowly() in build.py puts the steps in). t: { gen, done } */
VR.slowly = async (t, ...a) => { if (!VR.light()) return; const g = t.gen(...a); let r, t0 = performance.now(); for (;;) { r = g.next(); if (r.done) break; if (performance.now() - t0 > 4) { await VR.breath(); t0 = performance.now(); } } t.done = { v: r.value }; };
/* Large pictures are unpacked by a helper beside the page. In the page itself the last step, turning ten million points upside down, held everything up for a tenth of a second, for each of them */
if (VR.pickTier().id !== 'high' && window.createImageBitmap && window.Worker) {
  const own = window.createImageBitmap.bind(window), wait = new Map(); let n = 0, w = null; const back = () => { w = null; for (const q of wait.values()) own(q.b, q.o).then(q.ok, q.no); wait.clear(); };
  try { w = new Worker(URL.createObjectURL(new Blob(['onmessage = async e => { const [k, b, o] = e.data; try { const m = await createImageBitmap(b, o); postMessage([k, m], [m]); } catch (x) { postMessage([k, null]); } };'], { type: 'text/javascript' }))); w.onerror = back; w.onmessage = e => { const [k, m] = e.data, q = wait.get(k); if (!q) return; wait.delete(k); if (m) q.ok(m); else own(q.b, q.o).then(q.ok, q.no); }; } catch (e) { w = null; }
  window.createImageBitmap = (b, ...a) => !w || !(b instanceof Blob) || a.length !== 1 ? own(b, ...a) : new Promise((ok, no) => { const k = ++n; wait.set(k, { ok, no, b, o: a[0] }); w.postMessage([k, b, a[0]]); });
}
/* any other maker that stops at every yield */
VR.steps = async g => { let t0 = performance.now(); for (const _ of g) if (performance.now() - t0 > 4) { await VR.breath(); t0 = performance.now(); } };
/* what first person needs early (vkFirst.early) is made one thing after the other; warmGame waits for it */
VR.oneByOne = L => { L.flatMap = async function (f) { const out = []; for (const e of this.slice()) { out.push(...[].concat(f(e) || [])); await VR.breath(); } return out; }; };
/* The noise that repeats itself, of which both games paint their pictures (fbmTile): the same numbers to the last digit, but the corners of its
   four grids are looked up instead of reckoned four times for every point */
VR.noiseTab = {};   /* and whole pictures of it, 256 by 256, made in helpings before the first game paints (makeTextures in build.py); the second game finds them there */
VR.noiseFirst = async f0 => { if (VR.light()) for (const f of [8, 16, 6, 24]) if (!VR.noiseTab[f]) { const t = new Float64Array(65536); await VR.steps((function* () { for (let y = 0; y < 256; y++) { for (let x = 0; x < 256; x++) t[y << 8 | x] = f0(x, y, f); if (y % 8 === 7) yield; } })()); VR.noiseTab[f] = t; } };
VR.tileNoise = (hash2, slow) => {
  const all = new Map(), grids = f => { let L = all.get(f); if (!L) { L = []; for (let o = 0, F = f; o < 4; o++, F *= 2) { const a = new Float64Array(F * F); for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) a[y * F + x] = hash2(x + o * 131, y); L.push(a); } all.set(f, L); } return L; }; let f1 = 0, L1 = null;
  return (x, y, f) => {
    const t = VR.noiseTab[f]; if (t && x === (x | 0) && y === (y | 0)) return t[(y & 255) << 8 | x & 255]; if (!(f >= 1 && f <= 64) || f !== Math.floor(f)) return slow(x, y, f); if (f !== f1) { L1 = grids(f); f1 = f; } let s = 0, a = .5, F = f;
    for (let o = 0; o < 4; o++) { const A = L1[o], c = 256 / F, u = x / c, v = y / c, xi = Math.floor(u), yi = Math.floor(v), q = u - xi, r = v - yi, i = q * q * (3 - 2 * q), j = r * r * (3 - 2 * r), X_ = (xi | 0) % F, Y_ = (yi | 0) % F, X = X_ < 0 ? X_ + F : X_, Y = Y_ < 0 ? Y_ + F : Y_, X1 = X + 1 === F ? 0 : X + 1, y0 = Y * F, y1 = (Y + 1 === F ? 0 : Y + 1) * F, h = A[y0 + X], k = A[y1 + X], m = h + (A[y0 + X1] - h) * i, n = k + (A[y1 + X1] - k) * i; s += a * (m + (n - m) * j); F *= 2; a *= .5; }
    return s;
  };
};
/* may he go in? */
VR.letIn = () => { const S = VR.state; return VR.light() && (S.fp.ok || S.kn.ok); };
{ const f0 = VR.choose; VR.choose = id => { if (VR.light() && VR.state[id].ok) try { localStorage.setItem('vr:first', id); } catch (e) { } f0(id); }; }

/* ---------- No shader may take the page by surprise ----------
   VR.brew (48_warm.js) sends the shaders of everything to the driver and waits beside the page until they are done. It cannot know those that
   Three.js chooses only while it draws, above all the shadows' own, one for every kind of thing; for each of them the page had to stand still.
   So every helping is drawn once with a dry pen that only notes what it would have drawn with, and those shaders go along with the others.
   For all tiers. ?dry=0 leaves it out; test/alone.py counts the shaders that still come as a surprise. */
{ const f0 = VR.brew; VR.brew = async (id, sc, list, lights, cam, rt, tell) => {
  /* where the browser cannot say whether a shader is done (no KHR_parallel_shader_compile) the first question waits for all of them at once. A headset on its own then gets them one by one, with a breath after each */
  const one = VR.light(), ask = one && !VR.gl.getExtension('KHR_parallel_shader_compile'), touch = async () => { for (const p of [...VR.renderer.info.programs]) if (!p.vkSeen) { p.vkSeen = 1; p.getUniforms(); await VR.breath(); } };
  const done = new Set(), bare = { traverseVisible: f => sc.traverseVisible(f) }; if (VR.q.get('dry') !== '0') for (let i = 0; i < list.length; i += 12) {
    const part = list.slice(i, i + 12), up = [], cull = part.map(o => o.frustumCulled), got = []; for (const l of lights) l.layers.enable(11); for (const o of part) { o.layers.enable(11); o.frustumCulled = false; let p = o; while (p) { if (!p.visible) { up.push(p); p.visible = true; } p = p.parent; } }
    aside(id, rt, r => { const pen = r.renderBufferDirect; r.renderBufferDirect = (c, s, g, m, o) => { const k = [m.uuid, m.side, m.alphaTest > 0, !!m.map, !!m.alphaMap, o.isSkinnedMesh ? 3 : o.isInstancedMesh ? o.instanceColor ? 2 : 1 : 0, !!s].join(); if (!done.has(k)) { done.add(k); got.push([m, o, !!s, m.side, m.map, m.alphaMap, m.alphaTest]); } }; try { r.shadowMap.needsUpdate = true; r.render(sc, cam); } finally { r.renderBufferDirect = pen; } });
    for (const o of up) o.visible = false; part.forEach((o, k) => { o.layers.disable(11); o.frustumCulled = cull[k]; });
    for (const [m, o, s, side, map, alphaMap, alphaTest] of got) { aside(id, rt, r => { const was = { side: m.side, map: m.map, alphaMap: m.alphaMap, alphaTest: m.alphaTest }; Object.assign(m, { side, map, alphaMap, alphaTest }); r.compile({ traverse: f => f(Object.create(o, { material: { value: m } })), traverseVisible() { } }, cam, s ? sc : bare); Object.assign(m, was); }); if (ask) await touch(); }
    for (const l of lights) l.layers.disable(11); await VR.breath();
  }
  await f0(id, sc, list, lights, cam, rt, tell); if (one) await touch();
}; }

/* ---------- What was only needed for making goes back ----------
   Every shape lies twice in memory, on the chip and in the page, although nearly all of them never change once they are on the chip. On a
   headset of its own the page's copy goes. Three.js tells when a buffer has arrived (onUploadCallback); one that is marked as fixed and
   was never written to again gives its numbers back a while later. Should anything still ask for them, that is noted as a fault with the
   name of the shape. ?lean=0 keeps everything, ?lean=trap keeps everything but notes who asks (for the tests). */
VR.lean = { on: false, up: [], n: 0, bytes: 0, asked: [] };
VR.leanStart = () => {
  const L = VR.lean, q = VR.q.get('lean'); if (!VR.light() || q === '0' || L.on) return; L.on = true; L.trap = q === 'trap'; const A = THREE.BufferAttribute.prototype, G = THREE.BufferGeometry.prototype;
  A.onUploadCallback = function () { if (this.usage === 35044 && this.version === 0 && !this.isInstancedBufferAttribute && this.array && this.array.byteLength > 2048) { this.vkUp = performance.now(); L.up.push(this); } };
  const s0 = G.setAttribute, i0 = G.setIndex; G.setAttribute = function (n, a) { if (a && !a.isInterleavedBufferAttribute) { (a.vkOf = a.vkOf || []).push(this); a.vkAs = n; } return s0.call(this, n, a); }; G.setIndex = function (a) { const r = i0.call(this, a); if (this.index) { (this.index.vkOf = this.index.vkOf || []).push(this); this.index.vkAs = 'index'; } return r; };
};
/* the ball and the box round every shape while its numbers are still there, first for all of them: a mushroom that opens needs those of its other shapes as well */
VR.leanBall = a => { if (a.vkBall || a.vkAs !== 'position') return; a.vkBall = 1; for (const q of a.vkOf || []) if (q.attributes.position === a && !q.isInstancedBufferGeometry) { if (!q.boundingSphere) q.computeBoundingSphere(); if (!q.boundingBox) q.computeBoundingBox(); } };
VR.leanDrop = a => {
  const L = VR.lean, G = a.vkOf || [], v = a.array; if (!v || a.version !== 0 || a.usage !== 35044) return;
  if (a.vkAs === 'position' && G.some(q => q.attributes.position === a && !q.boundingSphere)) return;
  /* whoever keeps the numbers himself, to write into them later, finds them again; only those that nobody holds are really gone */
  const Of = v.constructor, size = v.length, held = new WeakRef(v), full = L.trap ? v : null, put = x => Object.defineProperty(a, 'array', { configurable: true, enumerable: true, writable: true, value: x }); L.n++; L.bytes += v.byteLength;
  Object.defineProperty(a, 'array', { configurable: true, enumerable: true, set: put, get() { const w = held.deref(), name = (G[0] && (G[0].name || G[0].type) || '?') + '.' + a.vkAs + ' ' + a.count; if (L.trap) L.asked.push(name + ' | ' + String(new Error().stack).split('\n').slice(2, 7).map(x => x.trim().replace(/^at /, '').replace(/\(?https?:.*\/(\w+)(?:\.min)?\.js.*?:(\d+):(\d+)\)?/, '$1:$2:$3')).join(' < ')); if (w || full) { put(w || full); return w || full; } const none = new Of(size); /* as many zeros: who writes all of it anew is served, and nothing breaks */ put(none); VR.fault('lean', new Error(name)); return none; } });
};
/* now: all of them in helpings, after a game has been packed. Otherwise a few in a picture, a quarter of a minute after they went up */
VR.leanAll = async () => { const L = VR.lean; let t0 = performance.now(); for (const a of L.up.slice()) { VR.leanBall(a); if (performance.now() - t0 > 6) { await VR.breath(); t0 = performance.now(); } } while (L.up.length) { VR.leanDrop(L.up.pop()); if (performance.now() - t0 > 6) { await VR.breath(); t0 = performance.now(); } } };
VR.leanStep = () => { const L = VR.lean; if (!L.up.length || VR.frameN % 30) return; const t = performance.now(); { let n = 0; for (const a of L.up) if (!a.vkBall && a.vkAs === 'position') { VR.leanBall(a); if (++n > 2) return; } } for (let n = 0; n < 3 && L.up.length && t - L.up[0].vkUp > 15000; n++) VR.leanDrop(L.up.shift()); };
/* A figure with bones needs a box and a ball round it, to leave it out when it is behind him and for the order of drawing. Three.js bends every
   one of its corners for that. Here each bone has the box of its own corners, found once, and only those boxes are turned */
VR.boneBall = () => {
  const M = new THREE.Matrix4(), X = new THREE.Box3(), W = new THREE.Box3(), of = new WeakMap(), P = THREE.SkinnedMesh.prototype;
  const parts = g => { let L = of.get(g); if (L) return L; L = []; const p = g.attributes.position, s = g.attributes.skinIndex; for (let i = 0; i < p.count; i++) { const b = s.getX(i), x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = L[b] || (L[b] = [x, y, z, x, y, z]); if (x < q[0]) q[0] = x; else if (x > q[3]) q[3] = x; if (y < q[1]) q[1] = y; else if (y > q[4]) q[4] = y; if (z < q[2]) q[2] = z; else if (z > q[5]) q[5] = z; } of.set(g, L); return L; };
  const box = (m, out) => { const k = m.skeleton; out.makeEmpty(); parts(m.geometry).forEach((q, b) => { X.min.set(q[0], q[1], q[2]); X.max.set(q[3], q[4], q[5]); M.multiplyMatrices(k.bones[b].matrixWorld, k.boneInverses[b]).multiply(m.bindMatrix).premultiply(m.bindMatrixInverse); out.union(X.applyMatrix4(M)); }); return out; };
  P.computeBoundingBox = function () { box(this, this.boundingBox || (this.boundingBox = new THREE.Box3())); }; P.computeBoundingSphere = function () { box(this, W).getBoundingSphere(this.boundingSphere || (this.boundingSphere = new THREE.Sphere())); };
};
{ const f0 = VR.init; VR.init = c => { f0(c); VR.leanStart(); if (VR.light()) VR.boneBall(); if (VR.light()) VR.lampWanted = false; /* the lantern would hang there without lighting anything: its light is for a PC (10_patch.js) */ }; }
{ const f0 = VR.warmGame; VR.warmGame = async (g, tell) => { if (VR.light() && g.first && g.first.ready) await g.first.ready(); await f0(g, tell); if (VR.lean.on) await VR.leanAll(); }; }
{ const f0 = VR.viewStep; VR.viewStep = dt => { f0(dt); if (VR.lean.on && VR.mode === 'play') VR.leanStep(); }; }
/* The same for pictures that were painted or unpacked in the page and lie on the chip now. L: textures that nobody paints again */
VR.leanPics = L => {
  if (!VR.lean.on) return; const pr = VR.renderer.properties, done = new Set(); for (const t of L) { if (!t || !t.isTexture || !t.source || done.has(t.source)) continue; const im = t.source.data, p = pr.has && !pr.has(t) ? null : pr.get(t); if (!im || !im.width || !p || !p.__webglTexture || p.__version !== t.version || t.isRenderTargetTexture || t.isDataTexture) continue; done.add(t.source);
    const w = im.width, h = im.height; VR.lean.n++; VR.lean.bytes += w * h * 4; if (VR.lean.trap) { Object.defineProperty(t, 'needsUpdate', { configurable: true, set(v) { if (v) { VR.lean.asked.push('picture ' + (t.name || w + 'x' + h)); t.version++; t.source.needsUpdate = true; } } }); continue; } if (im.close) im.close(); t.source.data = { width: w, height: h }; }
};
{ const f0 = VR.warmGame; VR.warmGame = async (g, tell) => { await f0(g, tell); if (VR.lean.on && g.first && g.first.lean) g.first.lean(); }; }

/* ---------- The storm out of the chest ----------
   How one gets from the parlour into the little world, and from one pair of eyes into another. When the doors stand open and he goes in, the
   snow (or the leaves) of the little world rises out of the chest, comes round him from all sides and closes; where it was thickest it parts
   again, and he stands inside. On the way out it is drawn back into the chest. Everything moves round him, never he himself, so the stomach has
   nothing to say against it: the world changes behind a mist that is the same all round. ?storm=0 brings back the plain short darkness.
   The clock is the veil of 13_view.js: 0 to 1 while it closes, 1 to 2 while it parts. */
VR.storm = (() => {
  const T = THREE, off = VR.q.get('storm') === '0', N = VR.light() ? 220 : 760, st = { on: false, s: 0, hold: 0, from: 0, to: 0, pace: 1, leaf: 0 }; if (off) return { on: false, begin() { }, step() { }, pace: 1 };
  /* what each world is made of: two colours of mist (below, above), the flakes' colour, leaves or not. Written as they are seen, without a grade */
  const LOOK = { kn: [[.150, .185, .285], [.060, .080, .150], [.80, .88, 1.0]], leaves: [[.62, .42, .17], [.80, .62, .34], [1.0, .62, .18]], snow: [[.36, .34, .58], [.20, .20, .42], [.92, .92, 1.0]] };
  const u = { uS: { value: 0 }, uFrom: { value: 0 }, uTo: { value: 0 }, uHead: { value: new T.Vector3() }, uA: { value: new T.Color() }, uB: { value: new T.Color() }, uC: { value: new T.Color() }, uLeaf: { value: 0 }, uEmber: { value: 0 }, uV: { value: 0 } };
  /* the mist: closes and parts in banks, and stays where it is when the head turns */
  const mist = new T.Mesh(new T.SphereGeometry(.17, 40, 24), VR.raw(new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vD; uniform vec3 uA, uB; uniform float uV, uS;
      float bank(vec3 p, float w){ vec3 q = p + .55 * sin(p.yzx * 1.9 + vec3(w, -w * .7, w * .4)); q += .30 * sin(q.zxy * 4.3 + vec3(-w * 1.3, w, 2.)); q += .15 * sin(q.yzx * 9.1 + vec3(3., w * 1.9, -w)); return .5 + .5 * sin(q.x * 2.1 + 1.3 * sin(q.y * 2.7) + q.z * 1.7); }
      void main(){ vec3 d = normalize(vD); float w = uS * 1.6, b = bank(d * 1.35, w) * .72 + bank(d.zxy * 3.1 + 4., w * 1.5) * .28, a = smoothstep(b * .60 - .02, b * .60 + .40, uV * 1.05);
        vec3 c = mix(uA, uB, clamp(d.y * .8 + .5, 0., 1.)) * (1. + .34 * (b - .5) * (1. - .75 * uV)); gl_FragColor = vec4(c, a); }` })));
  /* the flakes, in metres round him. aR: four dice; the place is a sum of them and of the clock, so nothing has to be moved by the page */
  const q = new T.PlaneGeometry(2, 2), g = new T.InstancedBufferGeometry(), D = new Float32Array(N * 4); g.setIndex(q.index); g.setAttribute('position', q.attributes.position); for (let i = 0; i < D.length; i++) D[i] = Math.random(); g.setAttribute('aR', new T.InstancedBufferAttribute(D, 4)); g.instanceCount = N;
  const bits = new T.Mesh(g, VR.raw(new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: u, vertexShader: `attribute vec4 aR; uniform vec3 uHead, uC; uniform float uS, uFrom, uTo, uLeaf, uEmber; varying vec2 vU; varying vec4 vC; varying float vK;
      vec3 ring(float s){ float a = aR.y * 6.2832 + (.9 + 1.2 * aR.z) * s * 1.25, r = mix(.50, 3.1, pow(aR.w, 1.4)); r *= mix(mix(2.6, 1., uFrom), 1., smoothstep(0., .9, s)) * (1. + (1. - uTo) * .55 * max(s - 1., 0.)); return uHead + vec3(cos(a) * r, (fract(aR.x * 7.3) - .5) * (.7 + r * .85) + .28 * (s - 1.), sin(a) * r); }
      vec3 box(){ return vec3((aR.y - .5) * 1.05, .02 + .16 * aR.w, (aR.z - .5) * .74); }   /* where it lies in the chest */
      vec3 at(float s){ vec3 p = ring(s); if (uFrom > .5 && s < 1.) { float k = clamp((s - aR.x * .42) / .58, 0., 1.), e = k * k * (3. - 2. * k); p = mix(box(), p, e); p.y += .42 * sin(3.1416 * e) * (.4 + aR.w); } if (uTo > .5 && s > 1.) { float k = clamp((s - 1.04 - aR.x * .38) / .52, 0., 1.), e = k * k * (3. - 2. * k); p = mix(p, box(), e); p.y += .30 * sin(3.1416 * e); } return p; }
      void main(){ vec3 p = at(uS), v = at(uS + .02) - p; float in_ = uFrom > .5 ? smoothstep(aR.x * .42, aR.x * .42 + .10, uS) : smoothstep(aR.x * .45, aR.x * .45 + .30, uS), out_ = uTo > .5 ? 1. - smoothstep(1.50 + aR.x * .38, 1.58 + aR.x * .38, uS) : 1. - smoothstep(1.20 + .45 * aR.x, 1.50 + .45 * aR.x, uS);
        vec4 c = modelViewMatrix * vec4(p, 1.); vec3 w = (modelViewMatrix * vec4(v, 0.)).xyz; float S = length(modelViewMatrix[0].xyz), dist = length(c.xyz) / S, hot = step(.955, fract(aR.w * 13.7)) * uEmber, sz = mix(mix(.0045, .012, aR.w * aR.z), mix(.016, .034, aR.z), uLeaf) * mix(1., .6, hot);
        vec2 d = normalize(w.xy + vec2(1e-5, 0.)), n = vec2(-d.y, d.x); float turn = aR.x * 40. + uS * (3. + 7. * aR.y), flip = mix(1., cos(turn * 1.7), uLeaf); if (uLeaf > .5) { d = vec2(cos(turn), sin(turn)); n = vec2(-d.y, d.x); }
        c.xy += (d * position.x * (sz + (1. - uLeaf) * min(length(w.xy) / S * mix(.18, .42, aR.x), .034)) + n * position.y * sz * mix(1., .62 * flip, uLeaf)) * S; gl_Position = projectionMatrix * c;
        vU = position.xy; vK = hot; float near = smoothstep(.16, .42, dist); vC = vec4(uLeaf > .5 ? mix(mix(vec3(.93, .60, .10), vec3(.86, .30, .06), smoothstep(.35, .75, aR.y)), vec3(.62, .10, .05), step(.86, aR.y)) * (.62 + .38 * abs(flip)) : mix(uC, vec3(1., .52, .14), hot), in_ * out_ * near * mix(.92, 1., uLeaf)); if (vC.a < .004) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: `varying vec2 vU; varying vec4 vC; varying float vK; uniform float uLeaf; void main(){ float a; vec3 c = vC.rgb; if (uLeaf > .5) { float x = vU.x, h = pow(max(1. - x * x, 0.), .8) * (.86 + .14 * sin(x * 21.)), e = abs(vU.y) - h; a = smoothstep(.05, -.05, e); c *= 1. - .30 * smoothstep(.10, .02, abs(vU.y)) - .10 * smoothstep(.12, .0, abs(fract(x * 3. + abs(vU.y)) - .5)); } else { float d = length(vU); a = smoothstep(1., .15, d); a *= mix(1., 1.3, vK); }
      a = min(a * vC.a, 1.); if (a < .004) discard; gl_FragColor = vec4(c, a); }` })));
  for (const [m, name, order] of [[bits, 'storm', 1990], [mist, 'storm, mist', 2001]]) { m.name = name; m.renderOrder = order; m.frustumCulled = false; m.visible = false; m.material.userData.vr = false; m.userData.vkR = -1; rigS.add(m); }
  /* two gusts that pass each other from ear to ear */
  /* the views are changed from the menu, and there the game's sound clock stands still. So the wind has a small one of its own, which sleeps otherwise */
  let own = null; const clock = () => {
    const G = VR.cur, S = G && G.Snd, c = S && S.ctx; if (!c || !VR.snd) return null; if (c.state === 'running' && (S.out || S.fx)) return [c, S.out || S.fx]; if (c.startRendering) return null;
    if (!own) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; const x = new A(), g = x.createGain(); g.gain.value = .85; g.connect(x.destination); own = { x, g, z: 0 }; } own.x.resume().catch(() => { }); clearTimeout(own.z); own.z = setTimeout(() => own.x.suspend().catch(() => { }), 2600); return [own.x, own.g];
  };
  let air = null; const swell = top => { const n = 65, y = new Float32Array(n); for (let i = 0; i < n; i++) { const u = i / (n - 1), q = u < .3 ? u / .3 : (1 - u) / .7; y[i] = top * Math.pow(Math.sin(q * Math.PI / 2), 2); } return y; }, blow = (long) => { const at_ = clock(); if (!at_) return; const [c, to] = at_; try {
    if (!air) { air = c.createBuffer(1, c.sampleRate * 2.3 | 0, c.sampleRate); const y = air.getChannelData(0); let a = 0, b = 0; for (let i = 0; i < y.length; i++) { const w = Math.random() * 2 - 1; a = .985 * a + .12 * w; b = .90 * b + .32 * w; y[i] = (a + b) * .30; } }
    const t = c.currentTime; for (const k of [-1, 1]) { const n = c.createBufferSource(), f = c.createBiquadFilter(), e = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null; n.buffer = air; f.type = 'bandpass'; f.Q.value = .9; f.frequency.setValueAtTime(k < 0 ? 240 : 420, t); f.frequency.exponentialRampToValueAtTime(k < 0 ? 1500 : 2300, t + .52); f.frequency.exponentialRampToValueAtTime(k < 0 ? 330 : 520, t + long);
      e.gain.setValueAtTime(0, 0); e.gain.setValueCurveAtTime(swell(k < 0 ? .95 : .55), t, long); n.connect(f); f.connect(e); /* it blows round him, whoever he is just now: not through the voice of the hero */ if (p) { p.pan.setValueAtTime(-.75 * k, t); p.pan.linearRampToValueAtTime(.75 * k, t + long); e.connect(p); p.connect(to); } else e.connect(to); n.start(t, Math.random() * (2.25 - long)); /* never over the end of the noise: there it would crack */ n.stop(t + long + .05); n.onended = () => { n.disconnect(); f.disconnect(); e.disconnect(); p && p.disconnect(); }; } } catch (e) { VR.fault('storm', e); } };
  return Object.assign(st, {
    begin(from, to) { const G = VR.cur, id = G ? G.id : 'kn', leaf = id === 'fp' && G.G && !(G.G.winter > .35) && G.G.mode === 'play', L = LOOK[id === 'kn' ? 'kn' : leaf ? 'leaves' : 'snow']; st.on = true; st.s = 0; st.hold = .07; u.uFrom.value = from === 'chest' ? 1 : 0; u.uTo.value = to === 'chest' ? 1 : 0; u.uA.value.setRGB(...L[0]); u.uB.value.setRGB(...L[1]); u.uC.value.setRGB(...L[2]); u.uLeaf.value = leaf ? 1 : 0; u.uEmber.value = id === 'kn' ? 1 : 0; blow(1.75); VR.buzz && VR.buzz(.22, 420, true); },
    /* veil: 0 open, 1 closed; closing: whether it still closes. Gives back the veil after this picture */
    step(dt, veil, closing) { if (closing) { veil = Math.min(1, veil + dt * 1.75); st.s = veil; } else if (st.hold > 0) st.hold -= Math.min(dt, .034); else { veil = Math.max(0, veil - Math.min(dt, .05) * .98); st.s = 2 - veil; } if (!closing && veil <= 0) st.on = false; st.pace = Math.max(1e-3, 1 - vrStep(.40, .85, veil)); return veil; },
    show(veil) { bits.visible = mist.visible = st.on; if (!st.on) { st.pace = 1; return; } u.uS.value = st.s; u.uV.value = st.s < 1 ? vrStep(.28, 1, st.s) : 1 - vrStep(1, 1.62, st.s); mist.visible = u.uV.value > .002; u.uHead.value.copy(headR.p); mist.position.copy(headR.p); } });
})();

/* ---------- A plate that does not stand in the picture ----------
   At an ending the world is the thing to look at. As long as a game has set VR.aside = { mid, half, stay }, a plate that comes by itself
   hangs to the left of the picture: mid is where the picture lies (yaw in the world, radians), half how far it reaches to the side.
   stay(): called by a third button, "Stay a while", that sends the plate away again. call = 1: he asked for it, so it comes to where he
   looks. The counters stay down as well. */
VR.aside = null;
{
  const p0 = ui.panel, u0 = VR.uiStep, turn = a => Math.atan2(Math.sin(a), Math.cos(a)); let moved = false;
  ui.panel = (title, sub, list) => {
    const A = VR.aside, own = A && list && VR.mode === 'play', fresh = own && !ui.menuOn; if (own && A.stay && !list.some(b => b.stay)) list = [...list, { t: 'Stay a while', stay: 1, f: () => { ui.panel(); A.stay(); } }];
    p0(title, sub, list); if (fresh) vw.menuYaw = A.mid + Math.min(Math.max(A.half, turn(vw.menuYaw + seen.yaw - A.mid) + .95), 2.7) - seen.yaw;
  };
  VR.uiStep = dt => {
    const A = VR.aside; if (A && A.call && ui.menuOn && VR.im) { A.call = 0; const g = yawOf(headR.q), d = turn(vw.menuYaw - g); if (Math.abs(d) > .95) vw.menuYaw = g + .72; }
    u0(dt); if (VR.aside) ui.rail.mesh.visible = false; if (VR.im) { moved = false; return; } /* over the chest: beside the miniature, turned to him */
    if (VR.aside && ui.menuOn && VR.mode === 'play') { moved = true; ui.menu.mesh.position.set(-.80, .34, .40); ui.menu.mesh.rotation.set(-.22, .62, 0, 'YXZ'); } else if (moved) { moved = false; VR.viewUIBack(); }
  };
}

/* ---------- Does the sound really run? ----------
   Each game has a sound clock of its own (an AudioContext). It stands still in the pause and while the chest is closed. When "run" and "stop"
   come in the same moment, and the games' own quit() does just that when it is called from the pause, Chrome says "running" and stands still for
   good: whoever closed the chest and opened it again had a night without a sound. So the two are kept apart here. And twice a second somebody
   looks whether the clock moves when it should, and winds it up again when it does not: after a headset that slept, or a loudspeaker that changed. */
{
  const done = new Set(), nothing = () => { }, part = g => {
    if (!g || !g.quit || done.has(g)) return; done.add(g); const q0 = g.quit;
    g.quit = function (...a) { const c = g.Snd && g.Snd.ctx; if (c) c.resume = () => Promise.resolve(); try { return q0.apply(g, a); } finally { if (c) delete c.resume; } };
  };
  const choose0 = VR.choose; VR.choose = id => { part(VR.games[id]); return choose0(id); };
  const was = {}, C = VR.clock = { wound: 0 }; let next = 0;
  C.look = now => {
    if (now < next) return; next = now + 500;
    for (const id in VR.games) {
      const g = VR.games[id], c = g.Snd && g.Snd.ctx; if (!c || c.state === 'closed' || c.startRendering) continue; /* a tape (test/ears.py) has its own clock */ const w = was[id] || (was[id] = { at: -1, still: 0, wait: 0, n: 0 }), moves = c.currentTime - w.at > .02, want = VR.cur === g && (VR.mode === 'play' || VR.mode === 'opening') && VR.snd; w.at = c.currentTime;
      if (!want) { w.still = w.n = 0; if (moves && VR.cur !== g && c.state === 'running') c.suspend().catch(nothing); continue; } if (moves) { w.still = w.n = 0; continue; }
      if (++w.still < 3 || now < w.wait) continue; w.still = 0; w.wait = now + Math.min(20000, 1500 * ++w.n); C.wound++; c.suspend().catch(nothing).then(() => c.resume()).catch(nothing);
    }
  };
  const hear0 = VR.hear; VR.hear = (...a) => { const r = hear0(...a); C.look(performance.now()); return r; };
}

/* ---------- The page before the headset ---------- */
{ const $$ = i => document.getElementById(i), vr = $$('vr'), ar = $$('ar'), look = $$('look'), note = $$('note'); let can = null, going = false, bad = '';
  /* nobody is let in before the chest is packed: packing makes the picture stop for moments, and in a headset that is unpleasant */
  const S0 = VR.state, over = s => s.ok || s.err, one = VR.q.get('game'), packed = () => one && S0[one] ? over(S0[one]) : VR.letIn() || over(S0.fp) && over(S0.kn) || performance.now() > 150000 && (S0.fp.ok || S0.kn.ok);
  const lock = () => { vr.disabled = ar.disabled = going || !packed(); };
  const go = async a => { bad = ''; going = true; lock(); try { await VR.enter(a); } catch (e) { bad = 'The headset did not start: ' + (e && e.message || e); console.error(e); } going = false; VR.pageStep(); };
  vr.onclick = () => go(false); ar.onclick = () => go(true); look.onclick = () => { VR.looking = true; document.body.classList.add('look'); $$('c').focus(); if (VR.state.fp.ok || VR.state.kn.ok) VR.unlock && VR.unlock(); };
  const ask = async () => { if (!navigator.xr) return false; const s = m => navigator.xr.isSessionSupported(m).catch(() => false); const v = await s('immersive-vr'); vr.hidden = !v; ar.hidden = !(await s('immersive-ar')); return v; };
  /* A package from the store opens in the headset: its browser says "sessiongranted", and then the page may go in without a finger. It does as soon as the parlour stands; what is still being packed says so on its lid */
  let granted = false; if (navigator.xr && navigator.xr.addEventListener) navigator.xr.addEventListener('sessiongranted', () => { granted = true; });
  VR.pageStep = () => { lock(); if (VR.dead) { note.textContent = VR.dead; vr.hidden = ar.hidden = look.hidden = true; return; } if (granted && VR.ready && !VR.xr && !going) { granted = false; go(false); return; } const S = VR.state, f = S.fp, k = S.kn; if (bad) { note.textContent = bad; return; } if (!packed()) { note.textContent = 'Packing the chest: ' + (VR.light() ? Math.round(100 * (S[VR.order()[0]].f || 0)) : Math.round(50 * ((over(f) ? 1 : f.f || 0) + (over(k) ? 1 : k.f || 0)))) + ' %' + (can ? '. Then you can enter.' : ''); return; } note.textContent = f.ok && k.ok ? (can ? 'Both games are packed. ' + (VR.own ? 'Press Enter VR.' : 'Put the headset on.') : 'Both games are packed.' + (can === false ? ' No headset found. Link one to this PC, or open this page in the headset\u2019s own browser.' : '')) : VR.letIn() && !f.err && !k.err ? (f.ok ? 'Fliegenpilz' : 'Krampusnacht') + ' is packed.' + (can ? ' Press Enter VR. ' : ' ') + (f.ok ? 'Krampusnacht' : 'Fliegenpilz') + ' is packed here, or while you stand before the closed chest: ' + Math.round(100 * ((f.ok ? k : f).f || 0)) + ' %' : f.ok ? 'Fliegenpilz is ready.' + (k.err ? ' Krampusnacht could not be opened: ' + k.err : ' Krampusnacht is still being packed.') : f.err ? 'Fliegenpilz could not be opened: ' + f.err : 'Packing the chest'; };
  VR.pageLog = () => { const e = $$('log'), l = meter.log.slice(0, 3), eve = meter.seen ? VR.evening(8) : []; e.hidden = !l.length && !VR.faults.length && !eve.length; e.textContent = VR.faults.slice(0, 3).map(s => 'Error in ' + s + ', build ' + VR.stamp).concat(eve.length ? 'This visit, pictures a second: ' + eve.map(v => v[0] + ' ' + v[1] + ' (processor ' + v[2].toFixed(1) + ' ms)').join('; ') + '; ' + VR.tier.id + '/' + VR.level + ', build ' + VR.stamp : [], l.map(o => `${o.when} ${o.game}: ${o.fps} of ${o.rate} fps, ${o.missed} % missed, slowest ${o.worst} ms, processor ${o.cpu} ms, chip ${o.gpu ? o.gpu + ' to ' + o.gpu95 + ' ms' : 'not told'}, ${o.calls} calls, ${Math.round(o.tris / 1000)}k triangles, ${o.tier}/${o.level}, eye ${o.eye}${o.sizeWorks ? ' at ' + Math.round(o.size * 100) + ' %' : ''}, pictures ${o.packed || 'plain'}, scale ${o.scale}, build ${o.build}`)).join('  |  '); }; VR.pageLog();
  /* a PC's own screen while the headset is on */
  $$('leave').onclick = () => { if (VR.xr) VR.xr.end().catch(() => { }); }; let at = 0, n0 = 0;
  const away = () => { if (!VR.xr) { at = 0; return; } const now = performance.now(), n = VR.heads, wait = now - VR.since; $$('how').textContent = VR.faults.length ? 'Something went wrong. Error in ' + VR.faults[0] : n ? 'It gets ' + (at && now > at ? Math.round((n - n0) * 1000 / (now - at)) + ' pictures a second.' : 'its pictures.') : wait < 8000 ? 'Waiting for the headset to look.' : 'The headset has not asked for a picture yet. Put it on. If it says that the page is not responding, press Leave VR and start again.'; at = now; n0 = n; };
  const keys = $$('keys'), k0 = keys.textContent; setInterval(() => { const t = VR.im && VR.stage ? 'WASD to walk, drag to look around, Q and R to turn, Space to act, E for the second thing, Esc to pause' : k0; if (keys.textContent !== t) keys.textContent = t; }, 700);
  setInterval(away, 1000); VR.page = ev => { if (ev === 'entered') { at = 0; away(); } };
  /* a headset on its own packs one box after the other: which one first? Asked until the first is begun */
  VR.which = on => { $$('which').hidden = !on; }; if (VR.pickTier().id !== 'high') { for (const id of ['kn', 'fp']) $$('w-' + id).onclick = () => { VR.want = id; for (const k of ['kn', 'fp']) $$('w-' + k).setAttribute('aria-pressed', k === id); }; $$('w-' + VR.order()[0]).setAttribute('aria-pressed', 'true'); VR.which(!one); }
  /* on a PC or a phone: Meta's own address that opens a page in the browser of one's headset. It takes https pages only */
  if (!/Quest|OculusBrowser|Pico|Wolvic/i.test(navigator.userAgent) && (location.protocol === 'https:' || VR.q.get('shots'))) { $$('send-a').href = 'https://www.oculus.com/open_url/?url=' + encodeURIComponent(location.origin + location.pathname); $$('send').hidden = false; }
  ask().then(v => { can = v; look.hidden = !!VR.dead; VR.pageStep(); }); if (navigator.xr) navigator.xr.addEventListener('devicechange', () => ask().then(v => { can = v; })); setInterval(VR.pageStep, 400); }

/* ---------- My sessions: everything a round of tuning needs, on one screen, for one photograph ----------
   As in the Badlands (Damon asked for it on December 31, 2026). After a visit on a test address it opens by itself in the headset's browser; elsewhere the button is there once the
   panel with the numbers was opened (left stick) or a minute recorded. ?sessions shows it without a visit. It is kept in this browser (vr:diary) and goes nowhere. */
{ const make = (tag, cls, to, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (to) to.append(e); return e; };
  const row = document.querySelector('#page .row'), tests = /\.workers\.dev$|^localhost$|^127\./.test(location.hostname) || VR.q.get('log') !== null || VR.q.get('sessions') !== null;
  const css = make('style', '', document.head); css.textContent = `#visits{position:fixed;inset:0;z-index:5;overflow:auto;box-sizing:border-box;padding:14px 22px;background:#0b0806;color:#f6ead0;font:20px/1.3 ui-sans-serif,system-ui,sans-serif;text-align:left}#visits[hidden]{display:none}#visits header{display:flex;gap:14px;align-items:center}#visits h2{flex:1;margin:0;font:700 30px/1.1 "UnifrakturCook",Georgia,serif;color:#f3cf86}#visits p{margin:4px 0 8px;color:#dccba6}#visits h3{margin:12px 0 2px;font-size:20px;color:#f3cf86}#visits table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}#visits th{font-weight:400;color:#c9b48a;font-size:16px;text-align:left}#visits td,#visits th{padding:3px 10px 3px 0;border-bottom:1px solid #3a2c1c;white-space:nowrap}#visits .ok{color:#a6e39a}#visits .so{color:#f3c566}#visits .bad{color:#ff8a6a}#visits button{font-size:18px;padding:9px 16px}`;
  const btn = make('button', 'alt', row, 'My sessions'); btn.type = 'button'; btn.hidden = true; const box = make('section', '', document.body); box.id = 'visits'; box.hidden = true; box.setAttribute('aria-label', 'My sessions');
  const kept = () => { try { const l = JSON.parse(localStorage.getItem('vr:diary') || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }, day = w => { const d = new Date(w + 'Z'); return isNaN(d) ? String(w) : d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); };
  const mark = f => (f = Math.round(f)) >= 66 ? 'ok' : f >= 60 ? 'so' : 'bad', clock = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const table = (to, head, rows) => { const t = make('table', '', to), h = t.insertRow(); for (const c of head) make('th', '', h, c); for (const r of rows) { const e = t.insertRow(); for (const c of r) Array.isArray(c) ? make('td', c[1], e, c[0]) : make('td', '', e, c); } };
  const show = () => { box.textContent = ''; const head = make('header', '', box); make('h2', '', head, 'My sessions'); const all = kept();
    const copy = make('button', 'alt', head, 'Copy as text'); copy.onclick = async () => { let ok = true; try { await navigator.clipboard.writeText(JSON.stringify({ build: VR.stamp, visits: kept(), recorded: meter.log }, null, 1)); } catch (e) { ok = false; } copy.textContent = ok ? 'Copied' : 'Not allowed here'; }; const back = make('button', 'alt', head, 'Back'); back.onclick = () => { box.hidden = true; btn.focus(); };
    if (!all.length) make('p', '', box, 'Nothing yet. Play for a minute in the headset, and the numbers stand here.');
    all.slice(0, 2).forEach((v, n) => { const L = Object.entries(v.list || {}).map(([k, d]) => [k, d]).filter(e => e[1].s >= 5), low = v.lows || [], secs = L.reduce((a, e) => a + e[1].s, 0);
      if (n) make('h3', '', box, 'The visit before'); make('p', '', box, `${day(v.when)}, ${clock(secs)} played, ${v.hz} Hz, quality ${v.tier}, picture ${v.eyes || 'size not told'}, ${/at once/.test(v.way) ? 'both eyes at once' : 'one eye after the other'}, build ${v.build}`);
      table(box, ['Scene', 'A second', 'Lowest 2 s', 'Missed', 'Page, ms', 'Triangles', 'Lightened', 'Time'], L.map(([k, d]) => [VR.sceneName(k), [d.fps.toFixed(0), mark(d.fps)], [d.low || '', mark(d.low || 99)], d.miss + ' %', `${d.js} to ${d.jsMax}`, d.k + ' k', d.level ? d.level + ' of 3' : 'no', clock(d.s)]));
      if (n) return; make('h3', '', box, low.length ? 'Slowest moments, under 60' : 'No moment under 60'); if (low.length) table(box, ['At', 'A second', 'For', 'Where', 'Doing', 'Colors', 'Picture'], low.map(l => [clock(l.t), [l.fps, 'bad'], l.s + ' s', VR.sceneName(l.key), l.what, l.trip + ' %', l.size + ' %']));
      for (const s of (v.stops || []).slice(0, 2)) make('p', '', box, 'Stood still: ' + s); });
    for (const f of VR.faults.slice(0, 2)) make('p', 'bad', box, 'Error in ' + f); box.hidden = false; box.scrollTop = 0; };
  btn.onclick = show; box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); box.hidden = true; btn.focus(); } }); VR.sessions = show;
  const step = () => { btn.hidden = !(kept().length && (tests || meter.seen || meter.log.length)); }; step(); const log0 = VR.pageLog; let was = ''; VR.pageLog = () => { log0(); step(); const v = kept()[0], id = v ? v.id + v.when : ''; if (tests && VR.own && diary.id && v && v.id === diary.id && id !== was) { was = id; show(); } };
  if (VR.q.get('sessions') !== null) show(); }

/* ---------- Start ---------- */
VR.load = async id => { while (!VR_GAMES[id]) await new Promise(r => setTimeout(r, 30)); const g = VR.games[id] || VR.make(id); if (!g.load) throw new Error('not built yet'); if (!g.loaded) { await g.load(f => VR.onLoad && VR.onLoad(id, f * .45)); if (VR.q.get('warm') !== '0' && (!VR.hold || VR.q.get('warm'))) await VR.warmGame(g, f => VR.onLoad && VR.onLoad(id, .45 + .55 * f)); else if (VR.light() && g.first && g.first.ready) await g.first.ready(); g.loaded = true; } return g; };
VR.busy = true;   /* the packing has the page to itself */
(async () => {
  try { VR.init(document.getElementById('c')); } catch (e) { console.error(e); VR.dead = 'This browser cannot draw 3D (WebGL 2). Open the page in the Quest browser, or in Chrome or Edge on a PC with its graphics acceleration on.'; return; }
  document.getElementById('c').addEventListener('webglcontextlost', e => { e.preventDefault(); VR.dead = 'The graphics chip ran out of memory or was reset. Please load the page again.'; });
  await VR.furnish(); VR.mode = 'doors'; VR.ready = true; if (VR.q.get('hold')) { VR.hold = true; return; }
  for (const f of ['700 20px "UnifrakturCook"', '20px "Fondamento"', '700 20px "Grenze Gotisch"', '20px "IM Fell English"', 'italic 20px "IM Fell English"', 'italic 20px "Fondamento"']) document.fonts.load(f).catch(() => { });
  const one = VR.q.get('game'); if (one) { await VR.pack(one); VR.busy = false; VR.choose(one); return; } await VR.packBoth(); VR.busy = false; VR.squeeze.done();
})();
