/* ---------- Krampusnacht in the chest ----------
   Runs inside the game's own function, after its sources, so every name of the game is in reach.
   Part A: what replaces the flat page: the last pass, words on the screen, light effects that need perspective.
   Built from work files named 30_kn_*.js (see _vr/krampus/README.md). New names begin with Vk or vk. */
const vkS = { ready: 0, calm: false, say: null, sayT: 0, hint: '', hintT: 0, eye: 1700, goal: null, place: null, zoomS: 24, shake: 0, end: null, quality: 1 };
const vkHit = V(), vkA = V(), vkB = V(), vkC = V();
var KIDS_TOTAL = 17; /* the flat page keeps this one on window */
{ const o0 = openPlaces; openPlaces = () => { o0(); KIDS_TOTAL = window.KIDS_TOTAL || 17; }; }

/* What the flat game's last pass did to colour: dawn, contrast, saturation, highlight roll-off, gamma */
Post.init = () => { Post.blur = { uniforms: { foc: { value: V(.5, .16, 1) } } }; Post.fin = { uniforms: { uDawn: { value: 0 }, uKill: { value: 0 }, res: { value: new T.Vector2() } } }; VR.look.kn.uniforms.uDawnV_ = Post.fin.uniforms.uDawn; VR.look.kn.uniforms.uKillV_ = Post.fin.uniforms.uKill; };
Post.size = (w, h) => { Post.w = w; Post.h = h; }; Post.render = () => { };
VR.look.kn = { glsl: `
uniform float uDawnV_, uKillV_;
vec3 vrGrade(vec3 c){ c *= mix(vec3(.97), vec3(1.14, 1.02, .95), uDawnV_); float m = max(c.r, max(c.g, c.b)); c = mix(c, c * c * (3. - 2. * min(c, 1.)), .22 * step(m, 1.)); float l = dot(c, vec3(.299, .587, .114)); c = max(mix(vec3(l), c, 1.08), 0.); m = max(c.r, max(c.g, c.b)); if (m > .72) { float h = m - .72; c = mix(c * ((.72 + h / (1. + h * 2.6)) / m), vec3(1.), smoothstep(1.6, 6., m) * .5); }
  c = mix(c, c * vec3(1.1, .84, .82), uKillV_ * .5); return pow(max(c, 0.), vec3(1. / 2.2)); }`, uniforms: { uDawnV_: { value: 0 }, uKillV_: { value: 0 } } };

/* --- words: the flat page's lines, said for a wand and a stick --- */
const VkWords = [[/^Get close to a child.*$/, 'Get close to a child, then squeeze the grip'], [/^Right-click or press E.*$/, 'Squeeze the grip to put the child in the sack']];
say = (t, sub) => { vkS.say = [t, sub || '']; vkS.sayT = 2.6; G.sayT = 2.4; };
hint = t => { for (const [a, b] of VkWords) t = t.replace(a, b); vkS.hint = t; vkS.hintT = 5.5; G.hintT = 5; };
howTo = () => { }; restStick = () => { };
resize = () => { vw = innerWidth || 1; vh = innerHeight || 1; };
hud.live = 0;

/* --- every shader that looked along one fixed direction now looks from the eye --- */
{ const live0 = live; live = o => { const m = live0(o); m.fragmentShader = m.fragmentShader.replace('vec3 V_ = uView;', 'vec3 V_ = normalize(cameraPosition - vP);'); if (!m.fragmentShader.includes('cameraPosition - vP')) console.warn('VR: live shader changed'); return m; }; }

/* a point pulled toward the eye by d units keeps its place in the picture; k is how much bigger it looks for it */
const VkPull = 'vec4 vkPull(vec4 c, float d, out float k) { float l = length(c.xyz); k = max(1. - d / max(l, .001), .2); return vec4(c.xyz * k, 1.); }';

/* Fire: the filmed flames stand on cards that turn to each eye and lean a little toward it */
{ const Fire0 = Fire; Fire = class extends Fire0 { constructor(a, b, n) { super(a, b, n || 60); const m = scene.children[scene.children.length - 1]; this.m = m; m.material.vertexShader = `attribute vec4 aP, aS; varying vec2 vU; varying vec4 vS; ${VkPull}
    void main(){ vU = uv; vS = aS; vec3 w = aP.xyz; float s = aP.w, k = 1.;
      if (aS.y > 1.5) { vec4 c = vkPull(viewMatrix * vec4(w, 1.), min(s * .45, 1.4), k); c.xy += position.xy * s * k; gl_Position = projectionMatrix * c; return; }
      vec3 to = cameraPosition - w, f = normalize(vec3(to.x, 0., to.z)), r = vec3(f.z, 0., -f.x), e = normalize(to), up = normalize(mix(vec3(0., 1., 0.), cross(e, r), .3)); float y = uv.y - .03;
      w += r * position.x * s * .72 + up * y * s * 1.28 + f * .05; w.x += y * y * s * aS.z; w.z += y * s * aS.w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
    m.material.fragmentShader = m.material.fragmentShader.replace('gl_FragColor = vec4(vec3(1., .5, .16) * a, 0.); return;', 'a *= .8; gl_FragColor = vec4(vec3(1., .52, .19) * a, 0.); return;'); m.material.userData.vr = { grade: false, add: true }; } }; }
/* Lights on garlands and trees */
{ const Tw0 = Twinkles; Twinkles = class extends Tw0 { constructor(n) { super(n); const m = this.m.material; m.vertexShader = `attribute vec4 aC; uniform float uTime, uPx; varying vec3 vC; ${VkPull}
    void main(){ float t = .5 + .5 * sin(uTime * (1.1 + fract(aC.w * 7.3) * 2.2) + aC.w * 40.), k; vC = aC.rgb * (.2 + .8 * t * t); vec4 c = vkPull(viewMatrix * vec4(position, 1.), .22, k); gl_Position = projectionMatrix * c; gl_PointSize = (.22 + .16 * t) * k * uPx * projectionMatrix[1][1] * .5 / -c.z; }`; m.userData.vr = { grade: false }; } }; }
/* Snow in the air: flakes hang where they are, in front of and behind things */
addSnow = (sc, n, box, near) => {
  const g = new T.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p.set([Math.random(), Math.random(), Math.random()], i * 3); s.set([Math.random(), Math.random()], i * 2); } g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aS', new T.BufferAttribute(s, 2));
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uC: { value: V() }, uB: { value: V(...box) }, uPx: { value: 1 } }, vertexShader: `attribute vec2 aS; uniform float uTime, uPx; uniform vec3 uC, uB; varying float vA; void main(){ vec3 v = vec3(.42 + aS.x * .4, -(.8 + aS.y * .9), .1), p = position * uB + v * uTime; p.x += sin(uTime * (.7 + aS.x) + aS.y * 30.) * .35; p.z += cos(uTime * (.6 + aS.y) + aS.x * 30.) * .3; p = mod(p - uC, uB) - uB * .5 + uC; vec4 c = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * c; float sz = mix(.045, .12, aS.x * aS.x) * uPx * projectionMatrix[1][1] * .5 / -c.z; gl_PointSize = max(sz, 1.6); vA = mix(.5, .95, aS.y) * min(1., sz / 1.6 + .25); }`,
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .3, d); gl_FragColor = vec4(vec3(.6, .7, .9), a * vA); }' })); m.frustumCulled = false; m.renderOrder = 8; m.name = near ? 'snowNear' : 'snow'; if (near) m.scale.setScalar(0); sc.add(m); return m;
};
/* Streaks that follow claws: only the push toward the eye changes */
{ const Tr0 = Trail; Trail = class extends Tr0 { constructor(n, r) { super(n, r); this.mat.vertexShader = `varying vec2 vU; ${VkPull} void main(){ vU = uv; float k; vec4 c = vkPull(viewMatrix * vec4(position, 1.), .3, k); gl_Position = projectionMatrix * c; }`; this.mat.userData.vr = { grade: false, add: true }; this.mat.fragmentShader = this.mat.fragmentShader.replace('gl_FragColor = vec4(uC * a, a * .35);', 'gl_FragColor = vec4(uC * a * .75, a * .35);'); } }; }

/* Soft shadows under figures are painted from above into one small picture that the ground reads, so they lie on every drift */
const VkShade = { n: 512, rt: null, rect: new T.Vector4(0, 0, 1, 1), u: { value: null }, uR: { value: new T.Vector4(0, 0, 1, 1) } };
Blobs = class {
  constructor(n = 80) {
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); this.a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.b = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('aA', this.a); g.setAttribute('aB', this.b); this.g = g; this.n = n; this.i = 0;
    this.mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, uniforms: { uR: { value: VkShade.rect } }, vertexShader: 'attribute vec4 aA, aB; uniform vec4 uR; varying vec2 vU; varying float vK; void main(){ vU = position.xy; vK = aB.w; vec2 p = position.xy * vec2(aA.w, aB.x); p.y += aB.x * aB.z; float c = cos(aB.y), s = sin(aB.y); p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y) + aA.xz; gl_Position = vec4((p - uR.xy) * uR.zw * 2. - 1., 0., 1.); }', fragmentShader: 'varying vec2 vU; varying float vK; void main(){ float d = length(vU), a = smoothstep(1., .12, d) * vK; gl_FragColor = vec4(vec3(1. - a) + vec3(0., .02, .05) * a, 1.); }' });
    this.m = new T.Mesh(g, this.mat); this.m.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(this.m); this.cam = new T.Camera(); VkShade.rt = new T.WebGLRenderTarget(VkShade.n, VkShade.n, { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); VkShade.u.value = VkShade.rt.texture;
  }
  begin() { this.i = 0; } put(x, y, z, r, l, rot, k, shift = 0) { if (this.i < this.n) { this.a.setXYZW(this.i, x, y, z, r); this.b.setXYZW(this.i++, l, rot, shift, k); } } end() { this.g.instanceCount = this.i; this.a.needsUpdate = this.b.needsUpdate = true; }
  draw(x, z, w, d) { const r = VkShade.rect; r.set(x - w / 2, z - d / 2, 1 / w, 1 / d); VkShade.uR.value.copy(r); const o = renderer.getRenderTarget(), ac = renderer.autoClear, a = renderer.getClearAlpha(); renderer.getClearColor(_c); const c = _c.clone(); renderer.autoClear = false; renderer.setRenderTarget(VkShade.rt); renderer.setClearColor(0xffffff, 1); renderer.clear(); if (this.i) renderer.render(this.sc, this.cam); renderer.setRenderTarget(o); renderer.setClearColor(c, a); renderer.autoClear = ac; }
};

/* ---------- Part B: the world as geometry ----------
   Files vr/kn/PLACE.bin hold the village and the eight rooms as real shapes, cut into tiles. Every corner knows where it lies in the
   flat game's picture (page A) or in the page of hidden sides (page S). The shader is the flat stage's, with the place in space
   coming from the shape and not from the picture. */
const VkWorld = {
  base: '/vr/kn/', files: {}, leaf: { value: null }, pics: {}, groups: new Map(), mats: null, tris: 0,
  async get(name) { const r = await fetch(this.base + name + '.bin' + (VR.stamp ? '?v=' + VR.stamp : '')); if (!r.ok) throw new Error('A part of the village did not load. Check the connection and open the page again.'); let b = await r.arrayBuffer(); const h = new Uint8Array(b, 0, 2); if (h[0] === 0x1f && h[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); const n = new Uint32Array(b, 0, 2)[1], j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))); this.files[name] = { j, b, at: 8 + n }; return this.files[name]; },
  img(name) { return vkFetch(this.base + name + (VR.stamp ? '?v=' + VR.stamp : ''), name).then(r => this.pics[name] = r); },
  /* one mesh for each tile. id 0 is the set, 1..N a thing that stands, 512 + i what is seen once thing i is gone */
  build(p, name) {
    const f = this.files[name], g = new T.Group(); g.matrixAutoUpdate = false; g.name = 'world ' + name; g.visible = false; const list = [];
    const raw = new Uint8Array(f.b), at = f.at, un = f.un = (o, n, k, w, A) => { const out = new A(n * k); let r = at + o; for (let c = 0; c < k; c++) { let v = 0; if (w === 1) for (let i = 0; i < n; i++) { v = (v + raw[r++]) & 255; out[i * k + c] = v; } else { const h = r + n; for (let i = 0; i < n; i++) { const z = raw[r + i] | raw[h + i] << 8; v = (v + (z >> 1 ^ -(z & 1))) & 65535; out[i * k + c] = v; } r = h + n; } } return out; };
    for (const q of f.j.meshes) {
      const G_ = new T.BufferGeometry(); G_.setAttribute('aP', new T.BufferAttribute(un(q.p, q.nv, 4, 2, Int16Array), 4)); G_.setAttribute('aN', new T.BufferAttribute(un(q.n, q.nv, 4, 1, Int8Array), 4)); G_.setAttribute('aU', new T.BufferAttribute(un(q.u, q.nv, 4, 2, Uint16Array), 4, true)); if (q.c !== undefined) G_.setAttribute('aC', new T.BufferAttribute(un(q.c, q.nv, 4, 1, Uint8Array), 4, true));
      G_.setIndex(new T.BufferAttribute(un(q.i, q.ni, 1, 2, Uint16Array), 1)); const m = new T.Mesh(G_, this.mats[q.m || 'set']); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = q.m === 'leaf' ? -9 : -10; m.name = 'tile'; const b = new T.Box3(V(...q.box.slice(0, 3)), V(...q.box.slice(3, 6))); G_.boundingBox = b; G_.boundingSphere = b.getBoundingSphere(new T.Sphere()); g.add(m); list.push({ m, b, tris: q.ni / 3 });
    }
    scene.add(g); const w = { g, list, j: f.j, feet: null }; { const F = f.j.feet || [[0, 0, 0, -1]], a = new Float32Array(512 * 4); a.fill(-1); F.forEach((v, i) => a.set(v, i * 4)); /* the arch between the two pillars of the gate goes down with them and stays as wide as they stand apart (+100). By itself it folded long before them and hung in the air between them, small */ F.forEach((v, i) => { const two = v[3] > 1.5 ? F.filter(q => q[3] < 1 && Math.abs(q[2] - v[2]) < .05 && Math.abs(Math.abs(q[0] - v[0]) - v[3]) < .2) : []; if (two.length === 2) a[i * 4 + 3] = 100 + two[0][3]; }); const t = w.feet = new T.DataTexture(a, 512, 1, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; } this.groups.set(p, w); VkGlow.build(p, f); f.b = null; f.un = null; return w;
  },
  /* only what the chest's window shows is drawn */
  cull(o) { const w = this.groups.get(Stage.cur); if (!w) return; const hx = .65 * o.s * VR.wide, hz = .5 * o.s * VR.wide; let n = 0, k = 0; for (const t of w.list) { const b = t.b, on = b.max.x > o.x - hx && b.min.x < o.x + hx && b.max.z > o.z - hz && b.min.z < o.z + hz; t.m.visible = on; if (on) { n += t.tris; k++; } } this.tris = n; this.draws = k; },
  show(p) { for (const [q, w] of this.groups) w.g.visible = q === p; VkGlow.show(p); }
};

/* Everything that stands folds down at the window's edges and rises as it comes in, like a pop-up book. aU.z names the foot it stands on.
   uTop: the great tree on its way down */
const VK_FOLD = `uniform highp sampler2D uFeet; uniform vec3 uWin; uniform vec4 uTop; void vkFold(inout vec3 p, int o) { if (o < 1) return; vec4 f = texelFetch(uFeet, ivec2(o, 0), 0); if (f.w < 0.) return; bool arch = f.w > 99.; if (arch) f.w -= 100.; vec2 b = (f.xz - uWin.xy) / uWin.z; float r = f.w / uWin.z, k = smoothstep(r * .1, r * 1.3 + .01, .5 - b.y) * smoothstep(-r * .8 - .05, -r * .1, b.y + .5) * smoothstep(-r * .55 - .04, -r * .1 + .03, .65 - abs(b.x)); if (k < 1.) { k = k * (1. + .30 * sin(k * 3.1416) * k); p = arch ? vec3(p.x, f.y + (p.y - f.y) * k, p.z) : f.xyz + (p - f.xyz) * k; } }`;
/* toward the front of the window the land settles, so the snow meets the chest's rail in one straight line */
const VK_SETTLE = `uniform sampler2D uG; uniform vec4 uGR; uniform vec2 uGN; uniform float uFlat, uFront; void vkSettle(inout vec3 p) { if (uFlat > .5) return; float k = smoothstep(uFront - 7., uFront - .8, p.z); if (k <= 0.) return; vec2 q = clamp((p.xz - uGR.xy) * uGR.zw, 0., 1.); p.y -= max(textureLod(uG, (q * (uGN - 1.) + .5) / uGN, 0.).r - .1, 0.) * k; }`;
const VK_WORLD_VERT = `
attribute vec4 aP, aN, aU; uniform highp sampler2D uLut; uniform float uQ; varying highp vec3 vP; varying vec3 vN; varying highp vec2 vT; varying float vF, vI; uniform float uShell; ${VK_SETTLE} ${VK_FOLD}
void main(){ vec3 p = aP.xyz * uQ; int id = int(aP.w + .5); vN = aN.xyz; vF = aN.w; vT = aU.xy; vI = float(id);
  /* under a roof (first person, see kn/shells.js) no snow lies on the cut-off walls and on the chimney */
  if (uShell > 0. && vF > 3.5 && vF < 5.5 && p.y > .1 && abs(p.x) < uShell + .9 && p.z < 6.3 && (abs(p.x) > uShell - .3 || p.z > 5.6 || p.y > 4.2)) { gl_Position = vec4(0., 0., -9., 1.); return; }
  if (id > 0) { bool after = id > 511 && id < 1024; vec4 st = texelFetch(uLut, ivec2(id & 511, 0), 0); bool top = uTop.x > .5 && id == int(uTop.x + .5); if (top) { float a = uTop.y, c = cos(a), s = sin(a); p.xy = vec2(uTop.z + (p.x - uTop.z) * c + p.y * s, -(p.x - uTop.z) * s + p.y * c); p.y = max(p.y, .02) * uTop.w; } else if ((st.x > .5) != after) { gl_Position = vec4(0., 0., -9., 1.); return; } if (id < 512) p.x += st.z * clamp(p.y * .8, .3, 2.2); }
  vkFold(p, int(aU.z * 65535. + .5)); vkSettle(p); vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const VK_WORLD_FRAG = `
varying highp vec3 vP; varying vec3 vN; varying highp vec2 vT; varying float vF, vI;
uniform sampler2D uA, uL, uB, uS, uSL, uKM, uBody, uG, uDecal, uNoise, uShade; uniform highp sampler2D uK, uLut; uniform vec4 uGR, uRect, uER, uDim[8], uShR; uniform vec2 uGN; uniform float uFlat, uFront, uTx, uTime, uSnowy, uGlint, uFine; uniform vec3 uFl, uMoonC, uHF, uHL, uHM, uShK, uSun, uFoot, uWin; uniform sampler2D uE; ${LIGHT_GLSL}
@NIGHT@
/* VK_LEAN: a headset on its own (46_thin.js). It does not look for what is not there: tracks where nobody trod, blood where nobody bled, a dark house while all lamps burn */
#ifdef VK_LEAN
uniform float uDimAny;
#define VK_LOOK(s) texture2D(s, tc).rgb
#define VK_TRACK(p) textureLod(uDecal, p, 0.)
#else
#define VK_LOOK(s) textureGrad(s, tc, dx, dy).rgb
#endif
vec3 h3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
vec3 el2(vec2 q) { vec3 e = texture2D(uE, q).rgb; return e * e; }
/* close to the eyes the painted pictures run out of detail: grain, pores or crust, chosen by what the picture shows there, and gone
   beyond some seven metres. kd: 2 is snow. px: metres to a pixel, for the size at which the noise is read */
vec3 fine_(vec3 c, vec3 a8, vec3 P, vec3 N, vec3 E, float kd, float far, float px) {
  float k = uFine * (1. - smoothstep(2.5, 7.5, far)) * (kd > 2.5 ? .3 : 1.); if (k < .01) return c; vec3 an = abs(N); bool fl = an.y > .6; vec2 q = fl ? P.xz : an.x > an.z ? P.zy : P.xy; float lod = log2(px * 256.);
  if (kd > 1.5 && kd < 2.5) { float l1 = max(lod + .8, 0.), l2 = max(lod + 2.9, 0.), a = textureLod(uNoise, q * 1.7, l1).g, b = textureLod(uNoise, q * 1.7 + vec2(.006, .004), l1).g, d = textureLod(uNoise, q * 7.3, l2).b, e = textureLod(uNoise, q * 7.3 + vec2(.010, .006), l2).b; float r = textureLod(uNoise, q * 2.9, max(lod + 1.54, 0.)).r; /* crystals that flash as the head moves */ float sp = smoothstep(.965, .985, r) * smoothstep(.72, 1., fract(r * 97. + dot(E, vec3(17., 11., 23.)))); return c * (1. + k * (clamp((a - b) * 5.5 + (d - e) * 2.2 + (d - .5) * .16, -.34, .40) + 3.5 * sp)); }
  float mx = max(a8.r, max(a8.g, a8.b)), /* on walls plaster in lamplight is as warm as wood, but brighter */ wood = fl ? smoothstep(.34, .58, (a8.r - a8.b) / max(mx, .04)) * step(a8.b, a8.g + .02) : smoothstep(1.3, 1.7, a8.r / max(a8.g, .02)) * smoothstep(.46, .28, mx) * .75, l1 = max(lod + 2.4, 0.); vec2 w = fl ? vec2(q.x * .55, q.y * 5.5) : vec2(q.x * 5.5, q.y * .55);
  float g = textureLod(uNoise, w, max(l1 - .7, 0.)).b, h = textureLod(uNoise, q * 5.1, l1).g, s = (g - .5) * .85 - .30 * smoothstep(.40, .28, g), t_ = (h - .5) * .55; if (uFine > .8) { s += (textureLod(uNoise, w * 3.3 + .37, l1 + .9).g - .5) * .35; t_ += (textureLod(uNoise, q * 14.7, l1 + 1.5).b - .5) * .40; }
  if (uFine > .8 && !fl && wood < .5) { float w1 = textureLod(uNoise, q * .47 + .19, max(l1 - 3.4, 0.)).g, w2 = textureLod(uNoise, q * .47 + vec2(.61, .13), max(l1 - 3.4, 0.)).b; c *= 1. - k * .55 * (1. - smoothstep(.0, .010, abs(w1 - .52))) * smoothstep(.45, .6, w2) * (1. - wood * 2.); }
  return c * (1. + k * clamp(mix(t_, s, wood), -.45, .45)); }
float gnd(vec2 p) { if (uFlat > .5) return 0.; vec2 q = clamp((p - uGR.xy) * uGR.zw, 0., 1.); return texture2D(uG, (q * (uGN - 1.) + .5) / uGN).r; }
void main() {
  highp vec3 P = vP; vec3 N = normalize(vN), E = normalize(cameraPosition - P); if (dot(N, E) < 0. && !gl_FrontFacing) N = -N; vec2 tc = vT, dx = dFdx(tc), dy = dFdy(tc); vec3 a8, k; float kind = floor(vF * .5 + .01), page = vF - kind * 2.;
  if (page < .5) { k = texture2D(uL, tc).rgb; a8 = VK_LOOK(uA);
    if (vI < .5) { float g_ = texture2D(uK, tc).g; int c_ = int(texelFetch(uK, ivec2(tc * vec2(textureSize(uK, 0))), 0).r * 255. + .5); if (c_ > 0 && texelFetch(uLut, ivec2(c_, 0), 0).x > .5) g_ = 1.; if (g_ > .01) a8 = mix(a8, textureGrad(uB, tc, dx, dy).rgb, g_); } else if (vI > 511.5 && vI < 1023.5) a8 = textureGrad(uB, tc, dx, dy).rgb; }
  else { k = texture2D(uSL, tc).rgb; a8 = VK_LOOK(uS); }
  if (kind > .5 && kind < 1.5) { a8 = textureLod(uA, tc, 5.).rgb * .42; } /* where the picture never saw: dark plausible walls */
  vec3 A = pow(a8, vec3(2.2)); float g = gnd(P.xz); g -= uFlat > .5 ? 0. : max(g - .1, 0.) * smoothstep(uFront - 7., uFront - .8, P.z); float on = (uFlat > .5 ? 1. - smoothstep(.03, .1, abs(P.y)) : 1. - smoothstep(.2, .42, abs(P.y - g - .05))) * smoothstep(.3, .7, N.y);
  float lamp = uFl.y * (1. - texture2D(uKM, (P.xz - uER.xy) * uER.zw).r);
#ifdef VK_LEAN
  if (uDimAny > .5)
#endif
  for (int i = 0; i < 8; i++) { if (uDim[i].w < .01) continue; float d = length(P.xz - uDim[i].xy); lamp *= 1. - uDim[i].w * smoothstep(uDim[i].z, uDim[i].z * .72, d); }
  float sh = shade_(P + N * .03 + vec3(0., .03, 0.), .003, 1.6), shl = 1. - (1. - sh) * on; vec3 mc = 1. - (1. - sh) * uShK.x * vec3(.86, 1., 1.1); vec2 kk = vec2(k.g * mix(1., shl, uShK.y), k.b * mix(1., shl, uShK.z));
  vec3 lit = uMoonC * k.r * uFl.x * max(mc, 0.) + vec3(kk.x * lamp + kk.y * uFl.z), c = A * lit; float la = dot(A, vec3(.299, .587, .114)); vec3 alb = mix(clamp(A / (la + .03) * .34, 0., 1.), vec3(.82, .85, .9), on * uSnowy); bool cob = vI < -.5; if (cob) alb = mix(vec3(.10, .10, .115), vec3(.30, .27, .25), -vI - 1.); /* one of the stones of kn/night_up.js */
  /* the night: each light is taken out of the painted colour and put back on its own (kn/night.js) */
  float nd = uNight.x, snw = 0.; vec4 nv = vec4(0.); if (nd > 0.) { vec3 un = uHM * k.r + uHL * k.g + uHF * k.b, al = min(A / max(un, vec3(.12)), vec3(1.6)); float fm = max(dot(N, uSun), 0.), f2 = fm * fm, ml = .024 + 1.25 * f2 * f2 * f2 * f2 * (.10 + .90 * sh); nv = vknAt(P + N * .06) * lamp; float la2 = clamp(la * 2.4 + .12, 0., 1.);
    vec3 nw = al * ( uHL * kk.x * kk.x * lamp * (.20 + .66 * smoothstep(.02, .95, nv.w)) + uHF * kk.y * uFl.z * 1.05) + (cob ? alb * 1.5 : mix(alb * la2, alb, on * .7)) * uHL * vknLit(nv, N) * .29; float hot = max(nw.r, max(nw.g, nw.b)); nw *= 1. / (1. + .75 * hot); /* walls beside a window glow, they do not burn */ if (kind > 1.5 && kind < 2.5 && !cob) { snw = smoothstep(.07, .20, dot(al, vec3(.30, .59, .11))) * smoothstep(3.4, 2.2, al.r / max(al.b, .02)); nw = vknSnow(nw, snw); } c = mix(c, nw + al * uHM * uMoonC * k.r * uFl.x * ml, mix(nd, 1., smoothstep(.70, .85, nd))); /* in the open views nothing of the painted moonlight stays */ }
  vec2 sq = (P.xz - uShR.xy) * uShR.zw; if (sq.x > 0. && sq.x < 1. && sq.y > 0. && sq.y < 1.) c *= mix(vec3(1.), texture2D(uShade, sq).rgb, (1. - smoothstep(.12, .7, P.y - g)) * smoothstep(-.1, .5, N.y));
  vec3 tl = vec3(0.); for (int i = 0; i < 4; i++) { vec3 d = uPL[i].xyz - P; float q = dot(d, d); tl += uHF * uPL[i].w / (1. + q * .9) * clamp(dot(N, d) / sqrt(q + .001) * .7 + .3, 0., 1.); }
  float near_ = max(on, (1. - smoothstep(.25, .6, P.y - g)) * step(.2, N.y));
  if (near_ > .01) { vec2 du = (P.xz - uRect.xy) * uRect.zw; vec4 dc = texture2D(uDecal, du);
#ifdef VK_LEAN
    float px = 0., pz = 0.; if (dc.g > .004) { px = VK_TRACK(du + vec2(uTx, 0.)).g - VK_TRACK(du - vec2(uTx, 0.)).g; pz = VK_TRACK(du + vec2(0., uTx * uRect.w / uRect.z)).g - VK_TRACK(du - vec2(0., uTx * uRect.w / uRect.z)).g; }
#else
    float px = texture2D(uDecal, du + vec2(uTx, 0.)).g - texture2D(uDecal, du - vec2(uTx, 0.)).g, pz = texture2D(uDecal, du + vec2(0., uTx * uRect.w / uRect.z)).g - texture2D(uDecal, du - vec2(0., uTx * uRect.w / uRect.z)).g;
#endif
    dc *= near_; float rel = clamp((px * .55 + pz * .75) * 1.5, -.55, .7) * uSnowy * near_; c *= (1. - min(dc.g, 1.) * .34 * uSnowy) * (1. + rel); tl *= 1. + rel;
#ifdef VK_LEAN
    highp vec2 nx_ = dFdx(P.xz), nz_ = dFdy(P.xz); float n1 = .5, n2 = .5, b = 0., deep = 0.; if (dc.r > .004) { n1 = textureGrad(uNoise, P.xz * .9, nx_ * .9, nz_ * .9).g; n2 = textureGrad(uNoise, P.xz * 3.1, nx_ * 3.1, nz_ * 3.1).b; b = smoothstep(.1, .42, dc.r + (n1 - .5) * .2 + (n2 - .5) * .16); deep = smoothstep(.3, 1.15, dc.r + (n1 - .5) * .45 + (n2 - .5) * .2); c *= mix(vec3(1.), vec3(.98, .6, .6), smoothstep(.015, .16, dc.r) * (.6 + .8 * n1) * (.45 + .55 * uSnowy)); }
#else
    float n1 = texture2D(uNoise, P.xz * .9).g, n2 = texture2D(uNoise, P.xz * 3.1).b, b = smoothstep(.1, .42, dc.r + (n1 - .5) * .2 + (n2 - .5) * .16), deep = smoothstep(.3, 1.15, dc.r + (n1 - .5) * .45 + (n2 - .5) * .2);
    c *= mix(vec3(1.), vec3(.98, .6, .6), smoothstep(.015, .16, dc.r) * (.6 + .8 * n1) * (.45 + .55 * uSnowy));
#endif
    if (b > .001) { float bx = texture2D(uDecal, du + vec2(uTx, 0.)).r - texture2D(uDecal, du - vec2(uTx, 0.)).r, bz = texture2D(uDecal, du + vec2(0., uTx)).r - texture2D(uDecal, du - vec2(0., uTx)).r; vec3 E_ = c / max(alb, .12); float le = dot(E_, vec3(.34, .45, .21)); E_ = mix(E_, vec3(le) * vec3(1.35, 1., .9), .55); vec3 bc = E_ * mix(vec3(.5, .011, .013), vec3(.11, .0015, .003), deep);
      vec3 bn = normalize(N + vec3(-bx, 0., -bz) * 1.6 + vec3(n2 - .5, 0., n1 - .5) * .5); vec3 hv = normalize(uSun + E); float gls = pow(max(dot(bn, hv), 0.), 60.) * 1.4 + pow(clamp(.62 + bx * 1.1 - bz * 1.6 + (n2 - .5) * .7, 0., 1.), 9.) * .55; bc += E_ * gls * deep * .5; c = mix(c, bc, b * .97); alb = mix(alb, mix(vec3(.6, .012, .014), vec3(.22, .003, .005), deep), b); } }
  if (page < .5) { vec4 bd = texture2D(uBody, tc); if (bd.a > .003) { vec3 bc = pow(bd.rgb / bd.a, vec3(2.2)); c = mix(c, bc * mix(1., shl, .4), bd.a); alb = mix(alb, bc * 2., bd.a); } }
  c += nd > 0. ? vknSnow(alb * tl * .8, snw * .7) : alb * tl * .8; if (uFine > .01) { vec3 w_ = fwidth(P); c = fine_(c, a8, P, N, E, kind, distance(cameraPosition, P), clamp(max(w_.x, max(w_.y, w_.z)), .0003, .1)); }
  /* what moves with the head: glints in snow, the sky in the ice, shine on glass and paint */
  float moon = k.r * uFl.x * max(mc.g, 0.) * mix(1., .34, nd), ne = max(dot(N, E), 0.); vec3 R_ = reflect(-E, N), H = normalize(uSun + E);
  if (uSnowy > .5 && kind > 1.5 && kind < 2.5) { float w_ = fwidth(P.x) + fwidth(P.z) + fwidth(P.y), sn = smoothstep(.05, .22, dot(A, vec3(.33))) * (1. - smoothstep(1.7, 3., c.r / max(c.g, .01))); float gli = 0.; /* a glint finer than its point is none */ if (w_ < .1) { vec3 q = P * 21., ci = floor(q), r1 = h3(ci); if (r1.x > .86) { vec3 fn = normalize(N * 1.15 + (h3(ci + 17.) - .5) * 2.1); float d2 = length(fract(q) - .5 - (r1.yzx - .5) * .5); gli = pow(max(dot(fn, H), 0.), 260.) * smoothstep(.42, .10, d2) * 5. * (moon * 1.4 + .25 * k.g * lamp); gli *= clamp(1.6 - w_ * 16., 0., 1.); } } c += vec3(.86, .93, 1.) * gli * sn * uGlint; c += vec3(.35, .5, .85) * moon * pow(1. - ne, 4.) * mix(.10, .028, nd) * sn; }
  if (uSnowy > .5) { float pe = length((P.xz - vec2(-5.6, 10.4)) / vec2(4.1, 3.0)), ic = (1. - smoothstep(.90, 1.0, pe)) * smoothstep(.6, .9, N.y) * (1. - smoothstep(.10, .2, abs(P.y + .13))); if (ic > .01) { vec3 rn = texture2D(uNoise, P.xz * .41).gbr - .5, r2 = texture2D(uNoise, P.xz * 1.9 + .3).gbr - .5; vec3 Ni = normalize(vec3(rn.x * .05 + r2.x * .035, 1., rn.y * .05 + r2.y * .035)), Ri = reflect(-E, Ni); float fr = (.03 + .75 * pow(1. - max(dot(Ni, E), 0.), 4.)) * ic, frost = smoothstep(.10, .5, dot(A, vec3(.33))); vec3 sky_ = mix(vec3(.05, .09, .21), vec3(.008, .02, .07), clamp(Ri.y * 1.3, 0., 1.)) * uMoonC, fd = vec3(5.4, 1.2, 2.8) - P; float ld = length(fd), ms = pow(max(dot(Ri, normalize(vec3(-.27, .60, -.75))), 0.), 380.);
    if (nd > 0.) { float cr1 = abs(texture2D(uNoise, P.xz * .23 + rn.xy * .05).g - .5), cr2 = abs(texture2D(uNoise, P.xz * .61 + .37).b - .5), cr = (1. - smoothstep(.0, .012, cr1)) * .8 + (1. - smoothstep(.0, .016, cr2)) * .4; frost *= 1. - .72 * nd; c = mix(c, c * .16 + vec3(.0012, .0022, .0045), nd * ic * (1. - frost * .55)); c += ic * nd * cr * (uHL * nv.w * .10 + uHM * uMoonC * .05); c += uHL * vknShine(nv, Ni, E, 120.) * ic * nd * 1.6; }
    c = mix(c, sky_ * 1.5, fr * (1. - frost * .6)) + ic * (vec3(.70, .82, 1.) * ms * (1.5 - frost) * moon + uHF * pow(max(dot(Ri, fd / ld), 0.), 34.) * uFl.z * (1. - frost * .7) * .9 / (1. + ld * .1)); } }
  if (kind > 2.5 && kind < 3.5) { vec2 eq = (P.xz - uER.xy) * uER.zw; vec3 e0 = el2(eq), ex = el2(eq + vec2(.8 * uER.z, 0.)) - el2(eq - vec2(.8 * uER.z, 0.)), ez = el2(eq + vec2(0., .8 * uER.w)) - el2(eq - vec2(0., .8 * uER.w)); vec3 wd = normalize(vec3(ex.y + ex.z, .3 * (e0.y + e0.z) + .02, ez.y + ez.z)); float fr = .10 + .9 * pow(1. - ne, 5.); vec3 env = mix(vec3(.85, .42, .13) * (k.g * lamp + k.b), vec3(.13, .24, .52) * (k.r + .25), smoothstep(-.25, .55, R_.y)); c += env * fr * .55 + (vec3(1., .72, .38) * pow(max(dot(R_, wd), 0.), 42.) * (k.g * lamp + k.b) * .9 + vec3(.7, .85, 1.) * pow(max(dot(N, H), 0.), 90.) * moon * (.07 + .93 * smoothstep(.0, .05, length(fwidth(vN))))) * .8; }
  /* wet stone and ice give the lamps back; low fog between the houses, a little light in it near a lamp */
  if (nd > 0.) { float wet = cob ? 1.1 : on * (1. - smoothstep(.16, .42, la)) + ((kind > 2.5) ? .8 : .12); wet *= nd * .55;
#ifdef VK_LEAN
    if (wet * nv.w > .002)
#endif
    c += uHL * vknShine(nv, N, E, 46.) * wet; if (uNight.y > 0.) { float fd = distance(cameraPosition, P), ff = nd * (1. - exp(-fd * .021)) * (.42 + .58 * exp(-max(P.y - g, 0.) * .55)); if (uFine > .8) { float b_ = texture2D(uNoise, P.xz * .031 + vec2(uTime * .0021, uTime * .0013)).g; ff *= .55 + 1.5 * smoothstep(.38, .68, b_) * exp(-max(P.y - g, 0.) * .9); } c = mix(c, uFoot * 1.35 + uHL * nv.w * .035, min(ff * .8, .8)); } }
  /* night mist lies on the land at the back */
  float zb = (P.z - uWin.y) / uWin.z + .5; c = mix(c, uFoot, .82 * smoothstep(.17, .0, zb) * exp(-max(P.y - g, 0.) * .42) * (1. - uFlat * .35)); gl_FragColor = vec4(c, 1.); }`;

/* needles: boughs folded along their spine, with holes between the needles. aC: how much light falls there, and how warm it is */
const VK_LEAF_VERT = `
attribute vec4 aP, aN, aC, aU; uniform highp sampler2D uLut; uniform float uQ; varying highp vec3 vP; varying vec3 vN; varying highp vec2 vT; varying vec4 vC; ${VK_SETTLE} ${VK_FOLD}
void main(){ vec3 p = aP.xyz * uQ; int id = int(aP.w + .5); vN = aN.xyz; vT = aU.xy; vC = vec4(aC.rgb * aC.rgb * 4., aC.a); if (id > 0) { vec4 st = texelFetch(uLut, ivec2(id & 511, 0), 0); bool top = uTop.x > .5 && id == int(uTop.x + .5); if (top) { float a = uTop.y, c = cos(a), s = sin(a); p.xy = vec2(uTop.z + (p.x - uTop.z) * c + p.y * s, -(p.x - uTop.z) * s + p.y * c); p.y = max(p.y, .02) * uTop.w; } else if (st.x > .5) { gl_Position = vec4(0., 0., -9., 1.); return; } p.x += st.z * clamp(p.y * .8, .3, 2.2); } vkFold(p, int(aU.z * 65535. + .5)); vkSettle(p); vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const VK_LEAF_FRAG = `
varying highp vec3 vP; varying vec3 vN; varying highp vec2 vT; varying vec4 vC; uniform sampler2D uLeaf, uKM; uniform vec4 uER, uDim[8]; uniform vec3 uFl, uMoonC, uHF, uHL, uSun, uFoot, uShK; ${LIGHT_GLSL}
@NIGHT@
#ifdef VK_LEAN
uniform float vrPre;
uniform float uDimAny;
#endif
void main(){ vec4 t = texture2D(uLeaf, vT, -.5); float a = clamp((t.a - .42) / max(fwidth(t.a), .02) + .5, 0., 1.); if (a < .12) discard;
#ifdef VK_LEAN
  if (vrPre > .5) { gl_FragColor = vec4(0., 0., 0., a); return; } /* the first of two passes only finds out what is in front (12_front.js, kn/zz_light.js) */
#endif
  vec3 N = normalize(vN), P = vP; if (!gl_FrontFacing) t.rgb *= .62;
  float lamp = uFl.y * (1. - texture2D(uKM, (P.xz - uER.xy) * uER.zw).r);
#ifdef VK_LEAN
  if (uDimAny > .5)
#endif
  for (int i = 0; i < 8; i++) { if (uDim[i].w < .01) continue; float d = length(P.xz - uDim[i].xy); lamp *= 1. - uDim[i].w * smoothstep(uDim[i].z, uDim[i].z * .72, d); }
  vec3 A = pow(t.rgb, vec3(2.2)), c = A * vC.rgb * (uMoonC * uFl.x * (1. - vC.a) + lamp * vC.a), tl = vec3(0.); for (int i = 0; i < 4; i++) { vec3 d = uPL[i].xyz - P; float q = dot(d, d); tl += uHF * uPL[i].w / (1. + q * .9) * clamp(dot(N, d) / sqrt(q + .001) * .5 + .5, 0., 1.); }
  c += A * tl * .8; if (uNight.x > 0.) { vec4 nv = vknAt(P) * lamp; float fm = max(dot(N, uSun), 0.); vec3 nc = A * vC.rgb * (uMoonC * uFl.x * (1. - vC.a) * (.12 + 1.1 * fm * fm * fm * fm) + lamp * vC.a * vC.a * 1.1) + A * uHL * vknLit(nv, N) * .42 + A * tl * .8; if (uNight.y > 0.) nc = mix(nc, uFoot * 1.05, (1. - exp(-distance(cameraPosition, P) * .021)) * .6); c = mix(c, nc, uNight.x); } gl_FragColor = vec4(c, a); }`;

/* the great tree goes over as itself: the world's shader turns it about its foot, then the game's own pieces fly */
Wreck.topple = function (t, dx) {
  const s = dx >= 0 ? 1 : -1, m = new T.Object3D(); m.geometry = { dispose() { } }; m.material = { dispose() { }, uniforms: { uK: { value: 1 } } }; this.fall = { m, t: 0, s, th: t }; for (const q of village.things) if (q.k === 'string') this.crash(q); Snd.play('timber', { x: t.x }); G.trauma = Math.min(1, G.trauma + .4); say('The great tree falls', ''); for (const f of foes) if (f.standing && dist(f, t) < 6) { f.st = 'flee'; cry(f, 'long'); }
};
const vkTopple = () => { const F = Wreck.fall, u = Stage.u.uTop.value; if (!F) { u.set(0, 0, 0, 1); return; } const a = Math.min(1, F.t / 1.35); u.set(F.th.i + 1, F.s * 1.5 * Math.pow(a, 2.6), F.th.x, F.m.material.uniforms.uK.value); };
/* --- pictures. They arrive as files. Each is unpacked away from the main thread, sent to the graphics chip before play and let go,
   so that no picture has to be unpacked or sent while he plays, and never more than one lies unpacked in memory --- */
const vkFetch = (url, name) => fetch(url).then(r => { if (!r.ok) throw new Error('A picture did not load (' + name + '). Check the connection and open the page again.'); return r.blob(); }).then(blob => ({ blob, name }));
{ const img0 = Files.img; Files.img = function (src) { if (/_(h|c|ch)\.webp$/.test(src)) { const c = document.createElement('canvas'); c.width = c.height = 1; return Promise.resolve(c); } if (/\.webp$/.test(src)) { this.total++; return vkFetch(src + VER, src).then(r => { this.tick(); return r; }); } return img0.call(this, src); }; }
/* o.mip: small versions too; o.near: exact values; o.two: only red and green are used; o.pic: a painted picture, smaller on weak headsets */
const vkTex = (rec, o = {}) => { const t = new T.Texture(); t.colorSpace = T.NoColorSpace; t.generateMipmaps = !!o.mip; t.magFilter = o.near ? T.NearestFilter : T.LinearFilter; t.minFilter = o.near ? T.NearestFilter : o.mip ? T.LinearMipmapLinearFilter : T.LinearFilter; if (o.mip) t.anisotropy = 6; if (o.two) { t.format = T.RGFormat; t.internalFormat = 'RG8'; } t.vk = { rec, o }; return t; };
const vkPlainImage = blob => new Promise((ok, no) => { const u = URL.createObjectURL(blob), i = new window.Image(); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = no; i.src = u; });
async function vkUnpack(t) { const { rec, o } = t.vk; if (!rec.blob) { t.image = rec; t.flipY = !o.down; return; }
  const how = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; let im = null; t.flipY = false;
  try { im = await createImageBitmap(rec.blob, how); if (o.pic && VR.tier && VR.tier.id === 'low') { const b = await createImageBitmap(rec.blob, { ...how, resizeWidth: Math.round(im.width * .7), resizeHeight: Math.round(im.height * .7), resizeQuality: 'medium' }); im.close(); im = b; } } catch (e) { im = await vkPlainImage(rec.blob); t.flipY = true; }
  t.image = im; rec.blob = null; }
async function vkUpload(t) { const im = t.image, w = im.width, h = im.height; t.needsUpdate = true; renderer.initTexture(t); if (t.vk.o.pic && VR.squeeze) { await VR.breath(); VR.squeeze(t); } if (t.vk.rec.blob !== undefined) { if (im.close) im.close(); t.image = { width: w, height: h }; } t.vk = null; return w * h; }
/* a line of pictures: three are unpacked ahead, one large one is sent for each frame the headset draws */
async function vkFill(list, tell) { const go = []; let t0 = performance.now(); for (let k = 0; k < list.length; k++) { for (let j = k; j < Math.min(list.length, k + 3); j++) go[j] = go[j] || vkUnpack(list[j]); await go[k]; go[k] = 1; await vkUpload(list[k]); if (performance.now() - t0 > 6) { await VR.breath(); t0 = performance.now(); } tell && tell((k + 1) / list.length); } }
/* all pictures of a place, in the order the stage expects */
const vkTexs = p => [vkTex(p.img[0], { mip: 1, pic: 1 }), vkTex(p.img[1]), null, vkTex(p.img[3], { down: 1 }), vkTex(p.img[4], { mip: 1, pic: 1 }), null, null, ...(p.side ? [vkTex(p.side[0], { mip: 1, pic: 1 }), vkTex(p.side[1]), vkTex(p.side[2], { two: 1 })] : [null, null, null])];

Stage.init = function () {
  const g = DATA.village.gh, hf = new Uint16Array(g.n * g.m); for (let i = 0; i < hf.length; i++) hf[i] = T.DataUtils.toHalfFloat(g.h[i]); const gt = new T.DataTexture(hf, g.n, g.m, T.RedFormat, T.HalfFloatType); gt.magFilter = gt.minFilter = T.LinearFilter; gt.needsUpdate = true;
  const z4 = n => Array.from({ length: n }, () => new T.Vector4(0, 0, 1, 0)); this.u = { ...U, uA: { value: null }, uL: { value: null }, uH: { value: null }, uB: { value: null }, uC: { value: TX.none }, uCH: { value: TX.none }, uCS: { value: new T.Vector4(1, 1, 1, 1) }, uS: { value: TX.none }, uSL: { value: TX.none }, uLut: { value: null }, uK: { value: TX.none }, uFeet: { value: TX.none }, uWin: { value: V(0, 0, 24) }, uTop: { value: new T.Vector4(0, 0, 0, 1) }, uFoot: VkSky.foot, uBody: { value: TX.none }, uMap: { value: new T.Vector4() }, uG: { value: gt }, uGR: { value: new T.Vector4(g.x0, g.z0, 1 / g.w, 1 / g.d) }, uGN: { value: new T.Vector2(g.n, g.m) }, uFlat: { value: 0 }, uDim: { value: z4(8) }, uSnowy: { value: 1 }, uShell: { value: 0 }, uFine: { value: 0 }, ...VkN.u, uShK: { value: V(.8, .15, .1) }, uShade: VkShade.u, uShR: VkShade.uR, uQ: { value: 1 / 600 }, uGlint: { value: 1 }, uFront: { value: 99 }, uDimAny: { value: 0 } }; const lean = this.lean = VR.spareOn && VR.spareOn() ? { VK_LEAN: 1 } : {};
  const m = new T.ShaderMaterial({ defines: { ...lean }, uniforms: this.u, vertexShader: VK_WORLD_VERT, fragmentShader: VK_WORLD_FRAG.replace('@NIGHT@', VkN.glsl) }); m.name = 'world'; const lf = new T.ShaderMaterial({ defines: { ...lean }, uniforms: { ...this.u, uLeaf: VkWorld.leaf, vrPre: { value: 0 } }, vertexShader: VK_LEAF_VERT, fragmentShader: VK_LEAF_FRAG.replace('@NIGHT@', VkN.glsl), side: T.DoubleSide, alphaToCoverage: true }); this.mat = m; lf.name = 'leaf'; if (lean.VK_LEAN) lf.userData.vr = { front: true }; VkWorld.mats = { set: m, leaf: lf };
  const s = this.sun = new T.DirectionalLight(0xffffff, 1); s.castShadow = true; const k = VR.tier && VR.tier.shadow || 1280; s.shadow.mapSize.set(k, k); const c = s.shadow.camera; c.left = c.bottom = -14; c.right = c.top = 14; c.near = 1; c.far = 60; c.updateProjectionMatrix(); s.shadow.autoUpdate = true; scene.add(s, s.target); U.uShTx.value = 1 / s.shadow.mapSize.x;
};
Stage.open = function (p) {
  this.cur = p; const m = p.map, v = p === village; if (!p.tex) p.tex = vkTexs(p);
  const u = this.u; u.uA.value = p.tex[0]; u.uL.value = p.tex[1]; u.uK.value = p.tex[9] || TX.none; u.uB.value = p.tex[4]; u.uC.value = p.tex[5] || TX.none; u.uCH.value = p.tex[6] || TX.none; u.uS.value = p.tex[7] || TX.none; u.uSL.value = p.tex[8] || TX.none; { const w = VkWorld.groups.get(p); if (w) u.uFeet.value = w.feet; } if (p.cs) u.uCS.value.set(p.cs[0], p.cs[1], 1 / p.cs[2], 1 / p.cs[3]); u.uLut.value = p.lutT; U.uKM.value = p.darkT; U.uE.value = p.tex[3]; u.uMap.value.set(m.x0, m.v0, 1 / (m.x1 - m.x0), 1 / (m.v1 - m.v0)); U.uER.value.set(m.rect[0], m.rect[1], 1 / m.rect[2], 1 / m.rect[3]); U.uEM.value.set(...m.max); U.uHM.value.set(...m.hue[0]); U.uHL.value.set(...m.hue[1]); U.uHF.value.set(...m.hue[2]);
  u.uFlat.value = v ? 0 : 1; U.uFill.value = v ? 1.4 : 1.12; u.uSnowy.value = v ? 1 : 0; u.uShK.value.set(...(v ? [.68, .16, .12] : [.6, .42, .34])); U.uSun.value.set(...(v ? [-.42, .8, -.36] : [.12, .95, .3])).normalize(); this.dims(); VkWorld.show(p);
};
/* the sun's shadow box follows the window; the picture itself is the world now */
Stage.draw = function () { this.u.uDimAny.value = this.u.uDim.value.some(v => v.w > .009) ? 1 : 0; const c = cam, s = this.sun, d = U.uSun.value; this.body(); const z = -c.v / SP, R_ = Math.min(20, Math.max(c.hw, c.hv / SP * .62) + 1), sc = s.shadow.camera; if (Math.abs(sc.right - R_) > .5) { sc.left = sc.bottom = -R_; sc.right = sc.top = R_; sc.updateProjectionMatrix(); } const q = R_ / 40; s.target.position.set(Math.round(c.x / q) * q, 0, Math.round(z / q) * q); s.position.copy(s.target.position).addScaledVector(d, 30); s.updateMatrixWorld(); s.target.updateMatrixWorld(); if (s.shadow.map) { U.uSh.value = s.shadow.map.texture; U.uShM.value = s.shadow.matrix; U.uShOn.value = 1; } };

/* ---------- Part C: the sky in the lid ----------
   A window into a deep winter night: stars, a moon low over two mountain ridges, thin cloud, and the dawn that ends the hunt.
   The direction is taken from each eye, so the mountains are as far away as mountains are. */
const VkSky = { mat: null, peaks: { value: null }, haze: new T.Color(), foot: { value: new T.Color(.05, .085, .19) }, all: { value: 0 } }; /* all: 1 when one stands under the sky and may turn round */
VkSky.make = () => {
  const m = VkSky.mat = new T.ShaderMaterial({ defines: VR.spareOn && VR.spareOn() ? { VK_LEAN: 1 } : {}, uniforms: { uTime: U.uTime, uNoise: U.uNoise, uDawn: Post.fin.uniforms.uDawn, uFoot: VkSky.foot, uPeaks: VkSky.peaks, uUp: { value: .43 }, uIn: VkSky.all, uNight: VkN.u.uNight },
    vertexShader: 'uniform float uUp, uIn; attribute vec3 aOpen; varying highp vec3 vD; varying vec3 vS; void main(){ vS = aOpen; vec4 w = modelMatrix * vec4(position, 1.); vD = (w.xyz - cameraPosition) / length(modelMatrix[0].xyz); vD.y += uUp * (1. - uIn); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `
varying highp vec3 vD; varying vec3 vS; uniform sampler2D uNoise; uniform highp sampler2D uPeaks; uniform float uTime, uDawn, uIn; uniform vec3 uFoot; uniform vec4 uNight;
float h1(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec3 stars(vec2 q, float cell, float seed, float px) { vec2 c = floor(q * cell), f = fract(q * cell) - .5; vec3 s = vec3(0.); float r = h1(c + seed);
#ifdef VK_LEAN
  if (r < .55) return s; /* half of the cells hold a star that nobody sees */
#endif
  vec2 o = (vec2(h1(c + seed + 7.7), h1(c + seed + 3.1)) - .5) * .7; float b = pow(r, 14.) * 1.6 + step(.86, r) * .22, d = length(f - o) / cell, w = max(.0008 + b * .0006, px * .8), t = .82;
#ifdef VK_LEAN
  if (d > 3. * w) return s;
#endif
  t += .18 * sin(uTime * (1.3 + 3. * h1(c + 9.)) + r * 90.); float a = exp(-d * d / (w * w)) * b * t * min(1., .0016 / w + .25); return a * mix(vec3(1., .82, .62), vec3(.72, .84, 1.), h1(c + seed + 1.3)); }
void main(){
  vec3 d = normalize(vD); float e = d.y, a = atan(d.x, -d.z); vec2 q = d.xy / max(-d.z, .15); float px = max(fwidth(q.x), fwidth(q.y));
  /* under the open sky the stars lie on the six sides of a cube, each side as it is in front */
  if (uIn > .5) { vec3 b = abs(d), w = fwidth(d); float m = max(b.x, max(b.y, b.z)); px = max(w.x, max(w.y, w.z)) / m; q = b.z >= m ? vec2(d.z < 0. ? d.x : -d.x, d.y) / m + (d.z < 0. ? 0. : 7.3) : b.x >= m ? vec2(d.x > 0. ? d.z : -d.z, d.y) / m + (d.x > 0. ? 17.1 : 31.7) : d.xz / m + 43.9; }
  vec3 zen = mix(vec3(.0028, .0062, .022), vec3(.035, .062, .16), uDawn), mid_ = mix(vec3(.0095, .021, .066), vec3(.17, .15, .25), uDawn), hor = mix(vec3(.034, .062, .152), vec3(.62, .30, .19), uDawn * uDawn);
  float nk = uNight.x; zen *= mix(1., .24, nk); mid_ *= mix(1., .20, nk); hor *= mix(vec3(1.), vec3(.13, .165, .22), nk); float t = clamp(e * 1.45, 0., 1.); vec3 c = mix(mix(hor, mid_, smoothstep(0., .34, t)), zen, smoothstep(.22, 1., t)); c += vec3(1., .36, .12) * exp(-max(e, 0.) * 9.) * exp(-(a - .28) * (a - .28) * 2.89) * uDawn * .85;
  /* the range across the valley, its fir ridges and a hamlet with its lamps lit: a picture of a real height field, one spot for each pixel of the headset */
  float ua = a * .44762465 + .5; if (uIn > .5) ua = a > 1.11701 ? 1. - (a - 1.11701) * .49395 : a < -1.11701 ? .5 - abs((-1.11701 - a) * .49395 - .5) : ua; /* the same range goes on round him */
  vec4 pk = texture2D(uPeaks, vec2(ua, (atan(e, length(d.xz)) * 57.29578 + 4.) / 24.)); vec3 pl = pow(pk.rgb * .625, vec3(2.2)); float lu = dot(pl, vec3(.3, .59, .11)); pl = mix(pl, vec3(lu) * vec3(6.2, 3.9, 3.3) + vec3(.045, .030, .036), uDawn); pl *= mix(1., .19, nk); pl = mix(pl, hor * .9, .34 * smoothstep(.15, .0, e)); float kp = pk.a * smoothstep(.36, .33, e);
#ifdef VK_LEAN
  if (kp < .998) /* no stars, moon or clouds behind a mountain */
#endif
  {
  /* the moon */
  vec3 M = normalize(vec3(-.245, .43, -.92)); vec3 mx = normalize(cross(vec3(0., 1., 0.), M)), my = cross(M, mx); vec2 mq = vec2(dot(d, mx), dot(d, my)) / .046; float mr = length(mq), md = max(dot(d, M), 0.), dim = (1. - uDawn * .6) * mix(1., .55, nk);
  vec2 cu = uIn > .5 ? d.xz / (max(e, 0.) + .24) * .15 + vec2(uTime * .0011, 0.) : vec2(q.x * .11 + uTime * .0011, q.y * .34); float cl = texture2D(uNoise, cu).g * .62 + texture2D(uNoise, cu * 2.7 + .4).b * .38; cl = smoothstep(.47, .74, cl) * smoothstep(.05, .3, e);
  float st_ = (1. - cl * .8) * smoothstep(.02, .22, e) * (1. - uDawn * .92) * smoothstep(1., 1.5, mr); if (st_ > .01) c += (stars(q, 13., 0., px) * 1.5 + stars(q + .37, 29., 40., px) + stars(q + 1.7, 61., 90., px) * .8) * st_;
  vec2 bq = uIn > .5 ? vec2(d.x * .4 + d.y * .55, d.y * .3 - d.x * .18 + d.z * .45) : vec2(q.x * .35 + q.y * .5, q.y * .3 - q.x * .16); float band = texture2D(uNoise, bq * .6).g, bx = uIn > .5 ? dot(d, vec3(.55, -1., -.72)) * 1.15 : q.x * .55 - q.y + .72; c += vec3(.016, .02, .038) * smoothstep(.42, .8, band) * exp(-bx * bx * 5.76) * (1. - uDawn);
  c += (vec3(.17, .235, .42) * pow(md, 120.) + vec3(.030, .048, .105) * pow(md, 9.)) * dim; float aa = px / .046 * 1.2, disc = 1. - smoothstep(1. - aa, 1. + aa, mr);
  if (disc > 0.) { float z = sqrt(max(1. - mr * mr, 0.)); vec2 mu = mq * (.55 + .12 * (1. - z)); float sea = texture2D(uNoise, mu * .33 + .21).g * .7 + texture2D(uNoise, mu * .9 + .6).b * .3; vec3 mc = mix(vec3(1.02, 1., .92), vec3(.60, .64, .70), smoothstep(.44, .6, sea) * .8) * (.62 + .38 * z); c = mix(c, mc * mix(1.25, .75, uDawn), disc); }
  c = mix(c, mix(vec3(.055, .078, .14) + vec3(.34, .40, .52) * pow(md, 14.) * dim, vec3(.75, .36, .24), uDawn * exp(-max(e, 0.) * 3.)) * mix(1., .26, nk), cl * mix(.55, .85, nk));
  }
  c = mix(c, pl, kp);
  c = mix(c, uFoot, 1. - smoothstep(-.01, .15, vS.y)); gl_FragColor = vec4(c, 1.); }` });
  m.name = 'sky'; m.userData.vr = { cut: false }; return m;
};
/* the foot of the sky, which is also the haze the back of the village melts into */
VkSky.step = () => { const d = Post.fin.uniforms.uDawn.value, f = VkSky.foot.value; f.setRGB(mix(.034, .42, d * d), mix(.060, .235, d * d), mix(.145, .20, d * d)); VR.u && VR.u.vrHaze.value.set(f.r, f.g, f.b, .44); };

/* ---------- Part D: figures, debris and the fallen in a handful of draws ----------
   Each figure becomes one mesh whose parts follow the game's own groups like bones, so severing a limb needs nothing special.
   Pieces that fly share one mesh. What comes to rest is copied into one still mesh and stays on the snow. */

/* fewer corners: these figures stand seven centimetres tall */
{ const lo = (n, k, m) => n === undefined ? n : Math.max(m, Math.round(n * k)), S0 = T.SphereGeometry, C0 = T.CylinderGeometry, N0 = T.ConeGeometry, O0 = T.TorusGeometry, L0 = T.LatheGeometry;
  T.SphereGeometry = class extends S0 { constructor(r, w = 16, h = 10, ...a) { super(r, r < .03 ? 5 : lo(w, .62, 6), r < .03 ? 3 : lo(h, .62, 4), ...a); } }; T.CylinderGeometry = class extends C0 { constructor(a, b, h, s = 12, ...q) { super(a, b, h, Math.max(a, b) < .03 ? 4 : lo(s, .7, 5), ...q); } }; T.ConeGeometry = class extends N0 { constructor(r, h, s = 12, ...q) { super(r, h, r < .03 ? 4 : lo(s, .7, 5), ...q); } };
  T.TorusGeometry = class extends O0 { constructor(R_, r, s = 8, t = 20, ...q) { super(R_, r, r < .03 ? 3 : lo(s, .6, 4), lo(t, .55, R_ < .06 ? 8 : 9), ...q); } }; T.LatheGeometry = class extends L0 { constructor(p, s = 12, ...q) { super(p, lo(s, .62, 7), ...q); } }; }
lathe = (pts, s = 14) => { const q = (pts[0][1] > pts[pts.length - 1][1] ? pts.slice().reverse() : pts).map(p => V(Math.max(p[0], .0001), p[1], 0)); const c = q.length > 2 ? new T.CatmullRomCurve3(q, false, 'catmullrom', .35).getPoints(Math.max(q.length, Math.round(q.length * 1.25))) : q; return new T.LatheGeometry(c.map(p => new T.Vector2(Math.max(p.x, .0001), p.y)), Math.round(s * 1.25)); };
rbox = (w, h, d, r = .04, j = 0) => { /* two corners on each edge are enough: the light runs round them */
  r = Math.min(r, w * .48, h * .48, d * .48); const big = Math.max(w, h, d) > .3 && r > .03, g = new T.BoxGeometry(1, 1, 1, big ? 3 : 1, big ? 3 : 1, big ? 3 : 1), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2]; if (!big) { for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 2, y = p.getY(i) * 2, z = p.getZ(i) * 2, k = .92; p.setXYZ(i, x * H[0] * k + MR(-j, j) * .5, y * H[1] * k + MR(-j, j) * .5, z * H[2] * k); _n.set(n.getX(i) + x * .3, n.getY(i) + y * .3, n.getZ(i) + z * .3).normalize(); n.setXYZ(i, _n.x, _n.y, _n.z); } g.scale(1 / .955, 1 / .955, 1 / .955); return g; }
  for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)], o = [0, 0, 0]; for (let a = 0; a < 3; a++) { const s = q[a], inner = H[a] - r, pos = Math.abs(s) > .4 ? Math.sign(s) * H[a] : Math.sign(s) * inner; q[a] = pos; o[a] = clamp(pos, -inner, inner); } const dx = q[0] - o[0], dy = q[1] - o[1], dz = q[2] - o[2], l = Math.hypot(dx, dy, dz) || 1; p.setXYZ(i, o[0] + dx / l * r, o[1] + dy / l * r, o[2] + dz / l * r); n.setXYZ(i, dx / l * .6 + n.getX(i) * .4, dy / l * .6 + n.getY(i) * .4, dz / l * .6 + n.getZ(i) * .4); } return g; };
{ const tube0 = tube; tube = (pts, rad, seg = 14, rs = 7, ridge = 0) => tube0(pts, rad, ridge ? Math.round(seg * .75) : Math.max(3, Math.round(seg * .5)), ridge ? 7 : Math.max(4, Math.round(rs * .65)), ridge); }

/* the shared shader learns to follow a bone. Row four of a bone's matrix carries how bloody that part is */
{ const live1 = live; live = o => { const m = live1(o); m.vertexShader = m.vertexShader.replace('uniform sampler2D uE, uKM;', '#include <skinning_pars_vertex>\nvarying float vWet; uniform sampler2D uE, uKM;').replace('mat4 m = modelMatrix;', `mat4 m = modelMatrix; vWet = 0.;
#ifdef USE_SKINNING
  m = getBoneMatrix(skinIndex.x); vWet = m[0][3] * 1e4; m[0][3] = 0.;
#endif`).replace(/transpose\(mat3\(modelMatrix\)\)/g, 'transpose(mat3(m))'); m.fragmentShader = 'varying float vWet;\n' + m.fragmentShader; m.userData.vr = { grow: false }; return m; }; }
const VkM = {}; { const mm0 = makeMaterials; makeMaterials = () => { mm0(); VkM.foe = live({ side: T.DoubleSide, fColor: '{ if (vWet > .01) { vec2 q_ = vO.xy * 2.3 + vO.z * .7; float n_ = texture2D(uNoise, mat2(.8, .6, -.6, .8) * q_).g * .6 + texture2D(uNoise, mat2(.33, -.94, .94, .33) * q_ * .83 + .37).b * .4, b_ = smoothstep(.70, .79, n_ + .25) * vWet; C = mix(C, vec3(.3, .004, .008), b_ * .95); gl = mix(gl, 1.1, b_); sp = mix(sp, 60., b_); } }' }); VkM.foe.name = 'foe';
  /* the same look for things drawn by the hundred, and for still heaps: a material that is used in two ways makes Three.js look up its shader again at every change */
  for (const k of ['inst', 'still']) { const m = M.figure, t = VkM[k] = m.clone(); t.uniforms = m.uniforms; if (Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')) t.onBeforeCompile = m.onBeforeCompile; t.name = k; } }; }

/* --- merging: parts [geometry, mesh] into one, each corner knowing its part --- */
const VkSkins = new Map();
function vkMerge(list, extra = []) {
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; } const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), A = new Float32Array(nv * 2), B = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), I = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni), X = extra.map(([, s]) => new Float32Array(nv * s)); let v = 0, i = 0;
  list.forEach((g, b) => { const p = g.attributes.position, n = p.count, x = g.index; P.set(p.array.subarray(0, n * 3), v * 3); N.set(g.attributes.normal.array.subarray(0, n * 3), v * 3); if (g.attributes.color) C.set(g.attributes.color.array.subarray(0, n * 3), v * 3); if (g.attributes.aK) A.set(g.attributes.aK.array.subarray(0, n * 2), v * 2); extra.forEach(([k, s], e) => { if (g.attributes[k]) X[e].set(g.attributes[k].array.subarray(0, n * s), v * s); }); for (let q = 0; q < n; q++) { B[(v + q) * 4] = b; W[(v + q) * 4] = 255; } if (x) for (let q = 0; q < x.count; q++) I[i++] = v + x.array[q]; else for (let q = 0; q < n; q++) I[i++] = v + q; v += n; });
  const G_ = new T.BufferGeometry(), at = (k, a, s, nrm) => G_.setAttribute(k, new T.BufferAttribute(a, s, nrm)); at('position', P, 3); at('normal', N, 3); at('color', C, 3); at('aK', A, 2); at('skinIndex', B, 4); at('skinWeight', W, 4, true); extra.forEach(([k, s], e) => at(k, X[e], s)); G_.setIndex(new T.BufferAttribute(I, 1)); G_.boundingSphere = new T.Sphere(V(), 60); return G_;
}
/* a plain copy of the same parts for the shadow: only shape, few corners */
function vkMergeThin(list, cell) { const l = list.map(g => vkThin(g, cell)); let nv = 0, ni = 0; for (const r of l) { nv += r.n; ni += r.i.length; } const P = new Float32Array(nv * 3), B = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), I = new Uint16Array(ni); let v = 0, i = 0; l.forEach((r, b) => { P.set(r.p, v * 3); for (let q = 0; q < r.n; q++) { B[(v + q) * 4] = b; W[(v + q) * 4] = 255; } for (const x of r.i) I[i++] = v + x; v += r.n; }); const G_ = new T.BufferGeometry(); G_.setAttribute('position', new T.BufferAttribute(P, 3)); G_.setAttribute('skinIndex', new T.BufferAttribute(B, 4)); G_.setAttribute('skinWeight', new T.BufferAttribute(W, 4, true)); G_.setIndex(new T.BufferAttribute(I, 1)); G_.boundingSphere = new T.Sphere(V(), 60); return G_; }
const vkZero = new Float32Array(16), vkOff = m => m.layers.set(31); /* the game still moves the piece, but nobody draws it on its own */
const VkDark = new T.MeshBasicMaterial(); VkDark.userData.vr = false;
class VkRig { /* one mesh that follows many */
  constructor(key, meshes, mat, o = {}) {
    let g = key && VkSkins.get(key); if (!g) { g = vkMerge(meshes.map((m, i) => { const c = o.few && o.few(m, i); return c ? vkFewer(m.geometry, c) : m.geometry; }), o.extra); if (key) VkSkins.set(key, g); } this.meshes = meshes; this.gone = new Uint8Array(meshes.length); this.wet = null; if (o.shells) { const q = new T.InstancedBufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(g.index); q.instanceCount = o.shells; q.boundingSphere = g.boundingSphere; g = q; }
    const s = this.skel = o.skel || new T.Skeleton(meshes, meshes.map(() => new T.Matrix4())), me = this; if (!o.skel) s.update = function () { const a = this.boneMatrices; for (let i = 0; i < meshes.length; i++) { const m = meshes[i]; if (me.gone[i] || !m.visible) a.set(vkZero, i * 16); else { m.matrixWorld.toArray(a, i * 16); if (me.wet && me.wet[i]) a[i * 16 + 3] = 1e-4 * me.wet[i]; } } if (this.boneTexture) this.boneTexture.needsUpdate = true; };
    const mk = (geo, mt) => { const m = new T.SkinnedMesh(geo, mt); m.bind(s, new T.Matrix4()); m.bindMode = 'detached'; m.frustumCulled = false; m.boundingSphere = new T.Sphere(V(), 60); m.matrixAutoUpdate = false; scene.add(m); return m; };
    const m = this.m = mk(g, mat); m.castShadow = false; m.renderOrder = o.order || 0; m.name = o.name || 'rig'; if (o.cast) { const k2 = key && key + '|shade'; let h = k2 && VkSkins.get(k2); if (!h) { h = vkMergeThin(meshes.map(q => q.geometry), o.cast); if (k2) VkSkins.set(k2, h); } const c = this.c = mk(h, VkDark); c.castShadow = true; c.layers.set(10); c.name = 'shade'; } if (!o.quiet) meshes.forEach(vkOff);
  }
  show(v) { this.m.visible = v; if (this.c) this.c.visible = v; }
  drop() { this.m.removeFromParent(); if (this.c) this.c.removeFromParent(); if (this.skel.boneTexture) { this.skel.boneTexture.dispose(); this.skel.boneTexture = null; } }
}

/* villagers */
const VkFigs = new Map(); /* foe -> rig */
{ const F0 = Foe; Foe = class extends F0 { constructor(...a) { super(...a); const l = [], b = this.b; b.root.traverse(m => { if (m.isMesh) l.push(m); }); const r = new VkRig('foe' + b.k % PARTS.people.length + this.kind, l, VkM.foe, { name: 'foe', cast: .11, few: m => m.parent === b.head ? .024 : .032 }); r.wet = new Float32Array(l.length); r.soaks = [l.indexOf(b.mT), l.indexOf(b.mH)]; VkFigs.set(this, r); const so = b.soak.bind(b); b.soak = () => { so(); for (const i of r.soaks) if (i >= 0) r.wet[i] = 1; }; } }; }
/* children: one mesh, and one more in gold where furniture hides them */
const VkKids = new Map();
{ const K0 = Kid; Kid = class extends K0 { constructor(...a) { super(...a); const l = []; this.root.traverse(m => { if (m.isMesh && !this.ghosts.includes(m)) l.push(m); }); this.ghosts.forEach(vkOff); const r = new VkRig('kid' + this.v, l, VkM.kid || M.figure, { name: 'kid', cast: .09, extra: [['aPat', 2]] }), g = new VkRig('kid' + this.v, l, M.ghostKid, { name: 'ghost', order: -5, skel: r.skel, quiet: 1 }); VkKids.set(this, [r, g]); } }; }
/* Krampus */
const VkFur = 9;
{ const Kr0 = Krampus; Krampus = class extends Kr0 { constructor() { super(); const skin = [], fig = [], fur = [], sack = [];
  this.root.traverse(m => { if (!m.isMesh || this.ghosts.includes(m)) return; if (m.isInstancedMesh) fur.push(m); else if (m.material === M.skin) skin.push(m); else if (m.material === M.sack) sack.push(m); else fig.push(m); }); this.ghosts.forEach(vkOff);
  this.vk = { skin: new VkRig(null, skin, M.skin, { name: 'krampus skin', cast: .1, few: () => .018 }), fig: new VkRig(null, fig, M.figure, { name: 'krampus gear', cast: .1, few: () => .018 }), fur: new VkRig(null, fur, M.fur, { name: 'krampus fur', shells: VkFur, extra: [['aFur', 1], ['aFuv', 2]] }), sack: new VkRig(null, sack, M.sack, { name: 'krampus sack', cast: .12 }) }; M.fur.uniforms.uShells.value = VkFur; this.chain.material = VkM.inst;
  const all = [...skin, ...sack]; this.vk.ghost = new VkRig(null, all, M.ghost, { name: 'ghost', order: -5, quiet: 1, few: () => .05 }); } }; }

/* --- where something hides him he glows through it. The pattern sits on him, not on the screen, so both eyes agree --- */
{ const mf0 = makeFigureParts; makeFigureParts = () => { mf0(); const mk = c => { const m = new T.ShaderMaterial({ depthFunc: T.GreaterDepth, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { uC: { value: c } }, vertexShader: `#include <skinning_pars_vertex>
    varying vec3 vN, vE; ${VkPull}
    void main(){ mat4 m = modelMatrix;
#ifdef USE_SKINNING
      m = getBoneMatrix(skinIndex.x); m[0][3] = 0.;
#endif
      vec4 w = m * vec4(position, 1.), c = viewMatrix * w; vN = mat3(m) * normal; vE = cameraPosition - w.xyz; vec4 p = projectionMatrix * c; float k; vec4 q = projectionMatrix * vkPull(c, .75, k); p.z = q.z / q.w * p.w; gl_Position = p; }`, fragmentShader: 'varying vec3 vN, vE; uniform vec3 uC; void main(){ float r = 1. - abs(dot(normalize(vN), normalize(vE))); float a = .16 + .62 * r * r; gl_FragColor = vec4(uC * a, a * .55); }' }); m.userData.vr = { grade: false }; return m; }; M.ghost = mk(V(.95, .16, .08)); M.ghostKid = mk(V(1, .72, .24)); }; }

/* --- lighter copies: corners that fall into the same small cell become one --- */
const VkLight = new Map();
function vkThin(g, cell = .05) {
  const key = g.uuid + cell; let r = VkLight.get(key); if (r) return r; const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, K_ = g.attributes.aK, map = new Map(), id = new Int32Array(P.count), a = []; g.computeBoundingBox(); const b = g.boundingBox.getSize(_v), c = Math.min(cell, Math.max(b.x, b.y, b.z) / 4);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), k = Math.round(x / c) + ',' + Math.round(y / c) + ',' + Math.round(z / c) + ',' + (C ? Math.round(C.getX(i) * 6) + Math.round(C.getY(i) * 6) * 9 + Math.round(C.getZ(i) * 6) * 81 : 0) + ',' + (nx > .5 ? 1 : nx < -.5 ? 2 : ny > .5 ? 3 : ny < -.5 ? 4 : nz > 0 ? 5 : 6); let q = map.get(k); if (q === undefined) { q = a.length; map.set(k, q); a.push([0, 0, 0, 0, 0, 0, C ? C.getX(i) : 1, C ? C.getY(i) : 1, C ? C.getZ(i) : 1, K_ ? K_.getX(i) : 0, 0, 0]); } const e = a[q]; e[0] += x; e[1] += y; e[2] += z; e[3] += nx; e[4] += ny; e[5] += nz; e[10] += K_ ? K_.getY(i) : 1; e[11]++; id[i] = q; }
  const I = g.index ? g.index.array : null, n = I ? I.length : P.count, T_ = [], seen_ = new Set(); for (let i = 0; i < n; i += 3) { const x = id[I ? I[i] : i], y = id[I ? I[i + 1] : i + 1], z = id[I ? I[i + 2] : i + 2]; if (x === y || y === z || x === z) continue; const k = [x, y, z].sort((p, q) => p - q).join(); if (seen_.has(k)) continue; seen_.add(k); T_.push(x, y, z); }
  r = { n: a.length, p: new Float32Array(a.length * 3), q: new Float32Array(a.length * 3), c: new Float32Array(a.length * 3), k: new Float32Array(a.length * 2), i: new Uint16Array(T_) }; a.forEach((e, i) => { const w = e[11], l = Math.hypot(e[3], e[4], e[5]) || 1; r.p.set([e[0] / w, e[1] / w, e[2] / w], i * 3); r.q.set([e[3] / l, e[4] / l, e[5] / l], i * 3); r.c.set([e[6], e[7], e[8]], i * 3); r.k.set([e[9], e[10] / w], i * 2); }); VkLight.set(key, r); return r;
}
/* --- fewer triangles, the same outline: edges close one after another where the surface moves by less than err. Borders of colour stay --- */
const VkFew = new Map();
function vkFewer(g, err = .006) {
  const key = g.uuid + err; if (VkFew.has(key)) return VkFew.get(key); const P0 = g.attributes.position.array, N0 = g.attributes.normal.array, C0 = g.attributes.color ? g.attributes.color.array : null, K0 = g.attributes.aK ? g.attributes.aK.array : null, nv = g.attributes.position.count, I0 = g.index ? g.index.array : null, nt = (I0 ? I0.length : nv) / 3 | 0;
  /* wedges: a corner with its own direction and colour. at[w] is the place it stands on */
  const at = [], N = [], C = [], K_ = [], pos = [], seat = new Map(); for (let i = 0; i < nv; i++) { const k = Math.round(P0[i * 3] * 2e4) + ',' + Math.round(P0[i * 3 + 1] * 2e4) + ',' + Math.round(P0[i * 3 + 2] * 2e4); let s = seat.get(k); if (s === undefined) { s = pos.length / 3; seat.set(k, s); pos.push(P0[i * 3], P0[i * 3 + 1], P0[i * 3 + 2]); } at.push(s); N.push([N0[i * 3], N0[i * 3 + 1], N0[i * 3 + 2]]); C.push(C0 ? [C0[i * 3], C0[i * 3 + 1], C0[i * 3 + 2]] : [1, 1, 1]); K_.push(K0 ? [K0[i * 2], K0[i * 2 + 1]] : [0, 1]); }
  let T_ = []; for (let t = 0; t < nt; t++) { const a = I0 ? I0[t * 3] : t * 3, b = I0 ? I0[t * 3 + 1] : t * 3 + 1, c = I0 ? I0[t * 3 + 2] : t * 3 + 2; if (at[a] !== at[b] && at[b] !== at[c] && at[a] !== at[c]) T_.push([a, b, c]); }
  const ns = pos.length / 3, Q = new Float64Array(ns * 10), n3 = [0, 0, 0], face = (a, b, c) => { const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2], vx = pos[c * 3] - pos[a * 3], vy = pos[c * 3 + 1] - pos[a * 3 + 1], vz = pos[c * 3 + 2] - pos[a * 3 + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z); if (l > 1e-14) { x /= l; y /= l; z /= l; } n3[0] = x; n3[1] = y; n3[2] = z; return l; };
  const plane = (s, x, y, z, d, w) => { const q = s * 10; Q[q] += w * x * x; Q[q + 1] += w * x * y; Q[q + 2] += w * x * z; Q[q + 3] += w * x * d; Q[q + 4] += w * y * y; Q[q + 5] += w * y * z; Q[q + 6] += w * y * d; Q[q + 7] += w * z * z; Q[q + 8] += w * z * d; Q[q + 9] += w * d * d; };
  const cost = (a, b, p) => { const x = pos[p * 3], y = pos[p * 3 + 1], z = pos[p * 3 + 2], q = i => Q[a * 10 + i] + Q[b * 10 + i]; return q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9); }, same = (a, b) => Math.abs(C[a][0] - C[b][0]) + Math.abs(C[a][1] - C[b][1]) + Math.abs(C[a][2] - C[b][2]) < .06;
  const edges = () => { const E = new Map(); for (const t of T_) for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3], x = at[a], y = at[b], k = x < y ? x * ns + y : y * ns + x, q = E.get(k); if (q) { q.n++; const p = q.x === x; if (!same(q.w, p ? a : b) || !same(q.v, p ? b : a)) q.rim = 1; } else E.set(k, { x, y, w: a, v: b, t, n: 1, rim: 0 }); } return E; };
  for (const t of T_) { const [a, b, c] = t.map(w => at[w]); if (face(a, b, c) < 1e-14) continue; const [x, y, z] = n3, d = -(x * pos[a * 3] + y * pos[a * 3 + 1] + z * pos[a * 3 + 2]); for (const s of [a, b, c]) plane(s, x, y, z, d, 1); }
  for (const q of edges().values()) if (q.n === 1 || q.rim) { const [a, b, c] = q.t.map(w => at[w]); face(a, b, c); const ex = pos[q.y * 3] - pos[q.x * 3], ey = pos[q.y * 3 + 1] - pos[q.x * 3 + 1], ez = pos[q.y * 3 + 2] - pos[q.x * 3 + 2]; let x = ey * n3[2] - ez * n3[1], y = ez * n3[0] - ex * n3[2], z = ex * n3[1] - ey * n3[0]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const d = -(x * pos[q.x * 3] + y * pos[q.x * 3 + 1] + z * pos[q.x * 3 + 2]); plane(q.x, x, y, z, d, 1.5); plane(q.y, x, y, z, d, 1.5); }
  for (let pass = 0; pass < 14; pass++) {
    const L = []; for (const q of edges().values()) { const cy = cost(q.x, q.y, q.y), cx = cost(q.x, q.y, q.x), c = Math.min(cx, cy); if (c < err * err) L.push(cy <= cx ? [c, q.x, q.y] : [c, q.y, q.x]); } if (!L.length) break; L.sort((a, b) => a[0] - b[0]);
    const round = Array.from({ length: ns }, () => null), busy = new Uint8Array(ns); T_.forEach((t, i) => { for (const w of t) (round[at[w]] = round[at[w]] || []).push(i); }); let done = 0;
    for (const [, a, b] of L) { if (busy[a] || busy[b]) continue; const R_ = round[a].filter(i => T_[i]), near_ = R_.filter(i => !T_[i].some(w => at[w] === b)); let ok = true;
      for (const i of near_) { const s = T_[i].map(w => at[w]), l0 = face(...s), x = n3[0], y = n3[1], z = n3[2], l1 = face(...s.map(q => q === a ? b : q)); if (l1 < 1e-9 || (l0 > 1e-12 && x * n3[0] + y * n3[1] + z * n3[2] < .35)) { ok = false; break; } } if (!ok) continue;
      const mine = new Set(); for (const i of round[b]) if (T_[i]) for (const w of T_[i]) if (at[w] === b) mine.add(w); for (const i of R_) for (const w of T_[i]) busy[at[w]] = 1; busy[b] = 1;
      for (const i of R_) { const t = T_[i]; if (!near_.includes(i)) { T_[i] = null; continue; } for (let e = 0; e < 3; e++) if (at[t[e]] === a) { const w = t[e]; let best = -1, bd = .3; for (const v of mine) if (same(v, w)) { const d = N[v][0] * N[w][0] + N[v][1] * N[w][1] + N[v][2] * N[w][2]; if (d > bd) { bd = d; best = v; } } if (best < 0) { best = at.length; at.push(b); N.push(N[w]); C.push(C[w]); K_.push(K_[w]); mine.add(best); } t[e] = best; } }
      for (let i = 0; i < 10; i++) Q[b * 10 + i] += Q[a * 10 + i]; done++; }
    T_ = T_.filter(t => t); if (!done) break;
  }
  const id = new Map(), out = []; for (const t of T_) for (const w of t) { if (!id.has(w)) { id.set(w, id.size); out.push(w); } } const n = out.length, P = new Float32Array(n * 3), M = new Float32Array(n * 3), D = new Float32Array(n * 3), A = new Float32Array(n * 2); out.forEach((w, i) => { P.set([pos[at[w] * 3], pos[at[w] * 3 + 1], pos[at[w] * 3 + 2]], i * 3); M.set(N[w], i * 3); D.set(C[w], i * 3); A.set(K_[w], i * 2); });
  const q = new T.BufferGeometry(), set = (k, a, s) => q.setAttribute(k, new T.BufferAttribute(a, s)); set('position', P, 3); set('normal', M, 3); set('color', D, 3); set('aK', A, 2); q.setIndex(new T.BufferAttribute(new Uint16Array(T_.flatMap(t => t.map(w => id.get(w)))), 1)); VkFew.set(key, q); return q;
}
/* the same as plain lists, for the heaps */
const VkLean = new Map(); const vkLean = g => { let r = VkLean.get(g.uuid); if (!r) { const q = vkFewer(g, .05), a = q.attributes; VkLean.set(g.uuid, r = { n: a.position.count, p: a.position.array, q: a.normal.array, c: a.color.array, k: a.aK.array, i: q.index.array }); } return r; };
/* a mesh that is written by hand: pieces are copied in where they stand */
class VkHeap {
  constructor(nv, ni, name, o = {}) { this.nv = nv; this.ni = ni; this.v = this.i = 0; const g = this.g = new T.BufferGeometry(), at = (k, s) => { const a = new T.BufferAttribute(new Float32Array(nv * s), s); a.setUsage(o.still ? T.StaticDrawUsage : T.DynamicDrawUsage); g.setAttribute(k, a); return a; }; this.P = at('position', 3); this.N = at('normal', 3); this.C = at('color', 3); this.K = at('aK', 2); this.I = new T.BufferAttribute(new Uint16Array(ni), 1); this.I.setUsage(T.DynamicDrawUsage); g.setIndex(this.I); g.boundingSphere = new T.Sphere(V(), 60); g.setDrawRange(0, 0); const m = this.m = new T.Mesh(g, o.mat || VkM.still); m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = !!o.cast; m.name = name; scene.add(m); }
  put(r, M4, wet = 0) { /* returns [first corner, corners, first index, indices] or null when full */
    if (this.v + r.n > this.nv || this.i + r.i.length > this.ni) return null; const e = M4.elements, P = this.P.array, N = this.N.array, v0 = this.v, i0 = this.i, I = this.I.array; for (let i = 0, a = v0 * 3; i < r.n; i++, a += 3) { const j = i * 3, x = r.p[j], y = r.p[j + 1], z = r.p[j + 2], nx = r.q[j], ny = r.q[j + 1], nz = r.q[j + 2]; P[a] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[a + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[a + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; N[a] = e[0] * nx + e[4] * ny + e[8] * nz; N[a + 1] = e[1] * nx + e[5] * ny + e[9] * nz; N[a + 2] = e[2] * nx + e[6] * ny + e[10] * nz; }
    const C = this.C.array; C.set(r.c, v0 * 3); if (wet) for (let i = 0; i < r.n; i++) { const q = vnoise(r.p[i * 3] * 7 + v0, r.p[i * 3 + 1] * 7 + r.p[i * 3 + 2] * 5); if (q > .42) { const a = (v0 + i) * 3, k = sstep(.42, .62, q) * wet; C[a] = mix(C[a], .26, k); C[a + 1] = mix(C[a + 1], .006, k); C[a + 2] = mix(C[a + 2], .008, k); } } this.K.array.set(r.k, v0 * 2); for (let i = 0; i < r.i.length; i++) I[i0 + i] = v0 + r.i[i]; this.v += r.n; this.i += r.i.length; return [v0, r.n, i0, r.i.length]; }
  touch() { /* only what is written goes to the graphics chip */ for (const a of [this.P, this.N, this.C, this.K, this.I]) { if (a.addUpdateRange) { a.clearUpdateRanges(); a.addUpdateRange(0, a === this.I ? this.i : this.v * a.itemSize); } a.needsUpdate = true; } this.g.setDrawRange(0, this.i); this.m.visible = this.i > 0; }
  clear() { this.v = this.i = 0; }
}
/* the fallen and the broken stay where they came to rest: a heap for each place, the oldest making room for the new */
const VkRest = {
  heaps: new Map(), of(p) { let h = this.heaps.get(p); if (!h) { h = new VkHeap(p === village ? 36000 : 16000, p === village ? 45000 : 21000, 'rest', { still: 1 }); h.list = []; h.at = []; this.heaps.set(p, h); } return h; },
  add(p, geo, M4, wet) { const h = this.of(p), r = vkLean(geo); let q = h.put(r, M4, wet); if (!q) { this.squeeze(h); q = h.put(r, M4, wet); } if (q) h.list.push(q); h.dirty = 1; },
  squeeze(h) { /* let go of the oldest third */ const n = Math.max(1, h.list.length / 3 | 0), cut = h.list.splice(0, n), e = cut[cut.length - 1], v0 = e[0] + e[1], i0 = e[2] + e[3]; for (const a of [h.P, h.N, h.C, h.K]) a.array.copyWithin(0, v0 * a.itemSize, h.v * a.itemSize); const I = h.I.array; for (let i = i0; i < h.i; i++) I[i - i0] = I[i] - v0; h.v -= v0; h.i -= i0; for (const q of h.list) { q[0] -= v0; q[2] -= i0; } h.at.splice(0, h.at.length / 3 | 0); },
  clear(p) { const h = this.heaps.get(p); if (h) { h.clear(); h.list.length = 0; h.at.length = 0; h.dirty = 1; } },
  step() { for (const [p, h] of this.heaps) { if (h.dirty) { h.touch(); h.dirty = 0; } h.m.visible = p === Stage.cur && h.i > 0; } }
};
/* the game asks for a body to be painted into the picture: here its shape is kept instead */
Bodies.stamp = function (p, o, r) {
  o.updateMatrixWorld(true); let body = false; for (const [f, rig] of VkFigs) rig.meshes.forEach((m, i) => { if (rig.gone[i] || !m.visible) return; let q = m; while (q && q !== o) q = q.parent; if (q) { VkRest.add(p, m.geometry, m.matrixWorld, rig.wet[i] ? 1 : .55); rig.gone[i] = 1; m.userData.fig = 1; if (f.b.root === o) body = true; } });
  o.traverse(m => { if (m.isMesh && !m.isSkinnedMesh && !m.userData.fig && m.visible) VkRest.add(p, m.geometry, m.matrixWorld, m.geometry === PARTS.stump ? .5 : 0); }); if (body) VkRest.of(p).at.push([o.position.x, o.position.y, o.position.z]); o.removeFromParent();
};
{ const c0 = Bodies.clear; Bodies.clear = function (p) { VkRest.clear(p); return c0.call(this, p); }; }

/* everything loose that is not part of a figure: written anew each frame */
const VkLoose = { heap: null, props: null, room: null, n: -1,
  step() {
    if (!this.heap) { this.heap = new VkHeap(14000, 24000, 'debris', { cast: 1 }); this.props = new VkHeap(26000, 42000, 'props', { cast: 1, still: 1 }); for (const r of VkFigs.values()) r.meshes.forEach(m => { m.userData.fig = 1; }); } const h = this.heap; h.clear(); const put = m => { if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || m.userData.fig) return; if (m.layers.mask === 1) vkOff(m); h.put(vkThin(m.geometry, .045), m.matrixWorld, m.geometry === PARTS.stump ? .5 : 0); };
    for (const l of loose) if (l.o.parent) { l.o.updateMatrixWorld(true); l.o.traverse(put); } for (const f of foes) if (f.st !== 'dead' && VkFigs.has(f)) { for (const k in f.lost) { f.b.root.updateMatrixWorld(true); f.b.root.traverse(m => { if (m.geometry === PARTS.stump) put(m); }); break; } } if (!G.room) for (const m of hands) if (m.visible) put(m); h.touch();
    const r = G.room, n = r && r.live ? r.live.length : 0; if (r !== this.room || n !== this.n) { this.room = r; this.n = n; const p = this.props; p.clear(); if (r && r.live) for (const q of r.live) { q.o.updateMatrixWorld(true); q.o.traverse(m => { if (m.isMesh) { vkOff(m); p.put(vkThin(m.geometry, .04), m.matrixWorld); } }); } p.touch(); }
  } };
/* the eight stars that say a house is still lit */
let vkStars = null; { const a0 = makeAmbience; makeAmbience = () => { a0(); starM.forEach(vkOff); vkStars = new T.InstancedMesh(starM[0].geometry, VkM.inst, starM.length); for (const m of Bits.all) if (m.material === M.figure) m.material = VkM.inst;
  /* sparks: small round embers with a glow, not solids */
  Bits.spark.geometry.dispose(); Bits.spark.geometry = new T.PlaneGeometry(1, 1); const sp = Bits.spark.material = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2. - 1.; mat4 m = modelMatrix * instanceMatrix; vec4 c = viewMatrix * vec4(m[3].xyz, 1.); c.xy += position.xy * length(m[0].xyz) * 11.; gl_Position = projectionMatrix * c; }', fragmentShader: 'varying vec2 vU; void main(){ float d = dot(vU, vU); if (d > 1.) discard; gl_FragColor = vec4(vec3(1., .47, .12) * ((exp(-d * 4.6) - .01) * .30) + vec3(1., .72, .34) * exp(-d * 46.) * 1.5, 1.); }' }); sp.userData.vr = { grade: false, grow: false }; sp.name = 'spark'; Bits.spark.renderOrder = 6; vkStars.frustumCulled = false; vkStars.renderOrder = 4; vkStars.name = 'stars'; scene.add(vkStars); snowF[1].removeFromParent(); }; }
/* is this spot inside the chest's window, or within m units of it */
const vkIn = (x, z, m = 0) => { const w = Stage.u.uWin.value; return Math.abs(x - w.x) < .65 * w.z + m && Math.abs(z - w.y) < .5 * w.z + m; };
/* figures come and go: what the game took off the stage leaves here too */
function vkFigures() {
  for (const f of foes) if (f.kind === 'lamp' && !f.dropped && !f.lost.armR) { /* the lantern hangs from the hand */ const a = f.w.rotation.x, c = Math.cos(a), s = Math.sin(a); f.w.position.set(0, -.30 + .3 * c + .02 * s, .01 + .3 * s - .02 * c); f.w.updateMatrixWorld(true); }
  for (const [f, r] of VkFigs) { let on = false; for (let i = 0; i < r.meshes.length; i++) { r.meshes[i].userData.fig = 1; if (!r.gone[i]) { let q = r.meshes[i]; while (q.parent) q = q.parent; if (q === scene) { on = true; break; } } } if (!on) { r.drop(); VkFigs.delete(f); } else r.show(Object.keys(f.lost).length > 0 || f.st === 'air' || f.st === 'held' || vkIn(f.x, f.z, 1.7)); }
  for (const [k, [r, g]] of VkKids) { if (!k.root.parent) { r.drop(); g.m.removeFromParent(); VkKids.delete(k); } else { r.show(k.root.visible); g.m.visible = k.root.visible && k.st === 'hid'; k.root.matrixWorldAutoUpdate = k.root.visible; } }
  for (const r of rooms) for (const p of r.live || []) p.o.matrixWorldAutoUpdate = false; /* furniture stands in its heap; what is kicked loose is moved by hand */
  let n = 0; for (const m of starM) if (m.visible) { m.updateMatrix(); vkStars.setMatrixAt(n++, m.matrix); } vkStars.count = n; vkStars.instanceMatrix.needsUpdate = true; VkLoose.step(); VkRest.step();
}
/* every villager with every weapon, every piece that can break off, and the light copies of both are made while the chest is being packed.
   Made in the middle of a fight each of them would cost a few thousandths of a second at once */
async function vkPrepare(tell) {
  let t0 = performance.now(); const breathe = async () => { if (performance.now() - t0 > 7) { await new Promise(ok => setTimeout(ok, 0)); t0 = performance.now(); } }, n = PARTS.people.length, chance = Math.random; let k = 0;
  for (let i = 0; i < n; i++) { const b = new Body(i), l = []; b.root.traverse(m => { if (m.isMesh) l.push(m); }); for (const m of l) { vkFewer(m.geometry, m.parent === b.head ? .024 : .032); await breathe(); vkLean(m.geometry); vkThin(m.geometry, .045); await breathe(); } tell && tell(.5 * (i + 1) / n); }
  for (const kind of ['fork', 'torch', 'axe', 'lamp']) { vkLean(PARTS[kind]); await breathe(); } for (const kind of ['fork', 'torch', 'axe', 'lamp']) for (let i = 0; i < n; i++) { let f; Math.random = () => 0; try { f = new Foe(kind, 0, 0); } finally { Math.random = chance; } foes.splice(foes.indexOf(f), 1); f.b.root.removeFromParent(); const r = VkFigs.get(f); for (const m of r.meshes) vkThin(m.geometry, .045); r.drop(); VkFigs.delete(f); tell && tell(.5 + ++k / n / 16); await breathe(); }
  const light = g => { vkThin(g, .045); vkLean(g); }; for (const c of XC) light(chunk('bauble', c)); for (const c of [0xffb040, 0xff4a2a, 0x4ac86a, 0xffd070, 0x5a9aff]) light(chunk('bulb', c)); light(chunk('bough')); light(chunk('sprig')); light(PARTS.stump);
  for (const p of [village, ...rooms]) for (const t of p.things) { const F = FALL[t.k]; if (F) for (let i = 0; i < 3; i++) for (const q of F(t).p) light(chunk(q[0], q[4] || 0)); await breathe(); } tell && tell(.8);
  for (const r of rooms) for (const p of r.live || []) { p.o.traverse(m => { if (m.isMesh) { vkThin(m.geometry, .04); vkThin(m.geometry, .045); vkLean(m.geometry); } }); await breathe(); } tell && tell(1);
}
/* soft shade under those who lie still */
{ const am0 = ambient; ambient = dt => { const e0 = blobs.end; blobs.end = function () { const h = VkRest.heaps.get(Stage.cur); if (h) for (const [x, y, z] of h.at.slice(-40)) this.put(x, y, z, .8, .62, 0, .42); e0.call(this); }; try { am0(dt); } finally { delete blobs.end; } }; }

/* ---------- Part E: small lights ----------
   A headset has no bloom, so every candle, bulb, lantern, window and star gets a soft halo of its own. All of them are one draw. */
const VkGlow = { mat: null, of: new Map(),
  build(p, f) {
    const G0 = f.j.glow; if (!G0) return; if (!this.mat) { this.mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...Stage.u }, vertexShader: `
attribute vec4 aG, aH; attribute vec2 aX; uniform highp sampler2D uLut; uniform float uQ, uTime; uniform vec4 uDim[8]; uniform vec3 uFl; varying vec2 vU; varying vec3 vC; varying float vR; ${VK_SETTLE} ${VK_FOLD} ${VkPull}
void main(){ vU = position.xy * 2.; vec3 p = aG.xyz * uQ; int id = int(aG.w + .5); vC = vec3(0.); if (id > 0 && texelFetch(uLut, ivec2(id, 0), 0).x > .5 && !(uTop.x > .5 && id == int(uTop.x + .5) && uTop.y == 0.)) { gl_Position = vec4(0., 0., -9., 1.); return; }
  float t = floor(aH.w * 255. + .5), ph = fract(sin(dot(aG.xz, vec2(.129898, .78233))) * 43758.5453), sz = aX.y * .001, s, a, d = 1.; for (int i = 0; i < 8; i++) { if (uDim[i].w < .01) continue; float l = length(p.xz - uDim[i].xy); d *= 1. - uDim[i].w * smoothstep(uDim[i].z, uDim[i].z * .72, l); }
  vR = 0.; vkFold(p, int(aX.x + .5)); vkSettle(p); vec3 c = aH.rgb * aH.rgb; float fl = .86 + .14 * sin(uTime * (7. + ph * 6.) + ph * 40.) * sin(uTime * (4.3 + ph * 3.) + ph * 17.), tw = .5 + .5 * sin(uTime * (1.1 + ph * 2.2) + ph * 60.);
  if (t < .5) { s = 1.15; a = .34 * uFl.y; c = vec3(1., .66, .32); } else if (t < 1.5) { s = .62 * (.94 + .06 * fl); a = .62 * fl; c = vec3(1., .56, .2); } else if (t < 2.5) { s = .27; a = .16 + .34 * tw * tw; if (c.g > .2 && c.r > .8) c = mix(c, vec3(1., .68, .36), .6); } else if (t < 3.5) { s = .62; a = .40; c = mix(c, vec3(1., .8, .6), .25); vR = clamp(sz * 1.16 / s, .12, .34); } else if (t < 4.5) { s = max(.7, sz * 2.4); a = .42 + .06 * sin(uTime * 1.7 + ph * 9.); c = vec3(1., .80, .48); } else { s = 2.3; a = .13 * uFl.y; c = vec3(1., .62, .27); }
  vC = c * a * (t > 2.5 && t < 4.5 ? 1. : d); float k; vec4 v = vkPull(viewMatrix * vec4(p, 1.), min(.12 + s * .28, .7), k); v.xy += position.xy * s * k; gl_Position = projectionMatrix * v; }`,
      fragmentShader: 'varying vec2 vU; varying vec3 vC; varying float vR; void main(){ float d = dot(vU, vU); if (d > 1.) discard; float g = (exp(-d * 5.) - .0067) * .55 + exp(-d * 34.) * .75; if (vR > 0.) { float r = sqrt(d), w = fwidth(r); g += smoothstep(vR + w, vR - w, r) * 1.5; } /* a bulb is round */ gl_FragColor = vec4(vC * g, 1.); }' }); this.mat.userData.vr = { grade: false }; this.mat.name = 'glow'; }
    const n = G0.n, q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('aG', new T.InstancedBufferAttribute(f.un(G0.p, n, 4, 2, Int16Array), 4)); g.setAttribute('aH', new T.InstancedBufferAttribute(f.un(G0.c, n, 4, 1, Uint8Array), 4, true)); g.setAttribute('aX', new T.InstancedBufferAttribute(f.un(G0.x, n, 2, 2, Uint16Array), 2)); g.instanceCount = n; g.boundingSphere = new T.Sphere(V(), 60); const m = new T.Mesh(g, this.mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 5; m.name = 'glow'; if (n > 900) { m.userData.all = ['aG', 'aH', 'aX'].map(k => { g.attributes[k].setUsage(T.DynamicDrawUsage); return g.attributes[k].array.slice(); }); m.userData.at = [1e9, 0, 0]; } scene.add(m); this.of.set(p, m);
  },
  /* only the lights the window shows, gathered anew when it has moved a little */
  cull(x, z, s) { const m = this.of.get(Stage.cur), A = m && m.userData.all; if (!A) return; const a = m.userData.at; if (Math.abs(a[0] - x) < 1.2 && Math.abs(a[1] - z) < 1.2 && Math.abs(a[2] - s) < 1.5) return; a[0] = x; a[1] = z; a[2] = s; const g = m.geometry, B = ['aG', 'aH', 'aX'].map(k => g.attributes[k]), P = A[0], n = P.length / 4, hx = Math.min(50, .65 * s * VR.wide + 2.4) * 600, hz = Math.min(50, .5 * s * VR.wide + 2.4) * 600, cx = x * 600, cz = z * 600; let o = 0;
    for (let i = 0; i < n; i++) if (Math.abs(P[i * 4] - cx) < hx && Math.abs(P[i * 4 + 2] - cz) < hz) { for (let k = 0; k < 4; k++) { B[0].array[o * 4 + k] = P[i * 4 + k]; B[1].array[o * 4 + k] = A[1][i * 4 + k]; } B[2].array[o * 2] = A[2][i * 2]; B[2].array[o * 2 + 1] = A[2][i * 2 + 1]; o++; }
    for (const b of B) { if (b.addUpdateRange) { b.clearUpdateRanges(); b.addUpdateRange(0, o * b.itemSize); } b.needsUpdate = true; } g.instanceCount = o; this.n = o; },
  show(p) { for (const [q, m] of this.of) m.visible = q === p; twinkles.m.visible = !this.of.has(p); }
};
/* his eyes burn, and torches throw a wider light */
{ const am1 = ambient; ambient = dt => { const e0 = fire.end; fire.end = function () { if (kr && kr.head && !vkFirst.on) for (const e of [-1, 1]) { vkA.set(e * .105, .125, .30).applyMatrix4(kr.head.matrixWorld); this.halo(vkA.x, vkA.y, vkA.z, .42, .85); } e0.call(this); }; try { am1(dt); } finally { delete fire.end; } }; }

/* breath in the cold: a small cloud from every mouth, thrown forward and then taken by the air. Outside only */
const VkBreath = { n: 80, k: 0, m: null, at: new Map(),
  make() {
    const n = this.n, q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(), a = (k, s) => { const b = new T.InstancedBufferAttribute(new Float32Array(n * s).fill(-99), s); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); return b; }; g.index = q.index; g.setAttribute('position', q.attributes.position); this.p = a('aP', 4); this.v = a('aV', 4); g.instanceCount = n;
    const mt = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uNoise: U.uNoise, uMoonC: U.uMoonC }, vertexShader: `attribute vec4 aP, aV; uniform float uTime; varying vec3 vU; varying float vA; void main(){ float t = uTime - aP.w, l = t / (1. + aV.w * 1.6); if (t < 0. || l >= 1.) { gl_Position = vec4(0., 0., -9., 1.); return; } float s = aV.w * (.5 + 2.6 * sqrt(l)), a = aP.w * 17. + t * .5; vU = vec3(position.xy * 2., fract(aP.w * 3.7)); vec3 p = aP.xyz + aV.xyz * (1. - exp(-t * 3.)) * .34 + vec3(.16, .20, .03) * t * t; vec4 c = viewMatrix * vec4(p, 1.); c.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * s; gl_Position = projectionMatrix * c; vA = smoothstep(0., .1, l) * (1. - l) * (1. - l); }`,
      fragmentShader: 'varying vec3 vU; varying float vA; uniform sampler2D uNoise; uniform vec3 uMoonC; void main(){ float d = length(vU.xy), n = texture2D(uNoise, vU.xy * .16 + vU.z).g; float a = smoothstep(1., .05, d + (n - .5) * 1.1) * vA * .42; gl_FragColor = vec4(vec3(.40, .48, .66) * uMoonC, a); }' }); mt.name = 'breath'; const m = this.m = new T.Mesh(g, mt); m.frustumCulled = false; m.renderOrder = 6; m.name = 'breath'; scene.add(m);
  },
  puff(M4, y, z, s, v) { const e = M4.elements, i = this.k = (this.k + 1) % this.n, r = () => (Math.random() - .5) * .3 * v; this.p.setXYZW(i, e[4] * y + e[8] * z + e[12], e[5] * y + e[9] * z + e[13], e[6] * y + e[10] * z + e[14], U.uTime.value); this.v.setXYZW(i, e[8] * v + r(), e[9] * v - .15 * v + r() * .5, e[10] * v + r(), s); this.p.needsUpdate = this.v.needsUpdate = true; },
  step(dt) {
    if (!this.m) this.make(); const out = !G.room; this.m.visible = out; if (!out) return;
    const one = (o, head, y, z, s, v, rest) => { let q = this.at.get(o); if (!q) this.at.set(o, q = { t: Math.random() * rest, n: 0 }); q.t -= dt; if (q.t > 0) return; if (q.n <= 0) q.n = 4; q.n--; q.t = q.n ? .07 : rest * (.8 + Math.random() * .4); this.puff(head.matrixWorld, y, z, s * (.8 + Math.random() * .4), v); };
    for (const f of foes) if (f.standing && !f.lost.head && vkIn(f.x, f.z, .5)) one(f, f.b.head, .07, .17, .11, .9, f.st === 'flee' ? .7 : 2.1); if (this.at.size > 90) this.at.clear(); if (kr && G.mode === 'play') one(kr, vkFirst.on ? vkFirst.mouth : kr.head, vkFirst.on ? -.17 : -.02, vkFirst.on ? .30 : .52, vkFirst.on ? .09 : .20, 1.5, K.atk || Math.hypot(K.vx, K.vz) > 3 ? .75 : 1.7);
  }
};

/* ---------- Part Z: the adapter ---------- */
{ const f0 = finish; finish = k => { if (G.mode !== 'end' && G.mode !== 'ending') { vkS.end = k; vkS.endT = G.t; } f0(k); }; }
{ const play0 = Snd.play.bind(Snd), feel = { flesh: [.55, 45], rip: [.8, 70], bite: [.9, 90], stomp: [1, 160], smash: [.6, 60], crack: [.45, 45], crump: [.35, 40], stone: [.7, 70], glass: [.4, 40], hurt: [.7, 90], timber: [1, 420], mmph: [.45, 60], whip: [.4, 40], lash: [.35, 30], door: [.4, 80], bell: [.35, 220] }; let last = 0; Snd.play = (n, o) => { const f = feel[n], t = performance.now(); if (f && VR.mode === 'play' && VR.buzz && G.mode !== 'title' && t - last > 45) { last = t; VR.buzz(f[0] * (o && o.v !== undefined ? Math.min(1, o.v) : 1), f[1]); } return play0(n, o); }; }

/* --- the wand: he goes where it points, strikes what it touches --- */
function vkNear(ray, x, y0, y1, z) { let b = 1e9; for (let i = 0; i <= 3; i++) { vkA.set(x, mix(y0, y1, i / 3), z).sub(ray.o); const t = vkA.dot(ray.d); if (t < 0) continue; vkB.copy(ray.d).multiplyScalar(t); b = Math.min(b, vkA.distanceTo(vkB)); } return b; }
function vkGround(ray) { const o = ray.o, d = ray.d; if (d.y > -.02) return null; let h = K.y; for (let i = 0; i < 3; i++) { const t = (h - o.y) / d.y; h = G.floorAt(o.x + d.x * t, o.z + d.z * t); } const t = (h - o.y) / d.y; return { x: o.x + d.x * t, z: o.z + d.z * t }; }
function vkPick(ray) {
  let b = null, bs = 1; const see = (k, o, x, z, y0, y1, r, w = 1) => { const s = vkNear(ray, x, y0, y1, z) / r * w; if (s < bs) { bs = s; b = { k, o, x, z }; } };
  for (const f of foes) if (f.standing) { const h = G.floorAt(f.x, f.z); see('foe', f, f.x, f.z, h + .2, h + 1.8, 1.15, .6); } if (G.room) for (const k of G.room.kids) if (!['gone', 'grab'].includes(k.st)) see('kid', k, k.x, k.z, .1, 1.1, .95, .55);
  if (!G.room) for (const h of village.houses) if (!h.cleared) see('door', h, h.at[0], h.at[1], .2, 2.2, 1.5, .7); for (const t of G.place.things) if (Wreck.live(t)) { const h = G.floorAt(t.x, t.z); see('thing', t, t.x, t.z, h, h + Math.min(t.top || 1.5, 7), Math.max(.6, Math.min(t.r, 2.4)), .95); } return b;
}
/* the way there: distances spread over the ground he can walk, then he runs downhill */
function vkRoute(x, z) { const n = NAV.get(G.room), i0 = clamp(Math.round((x - n.x0) / CELL), 0, n.nx - 1), j0 = clamp(Math.round((z - n.z0) / CELL), 0, n.nz - 1); let s = -1, b = 1e9; const R_ = 22; for (let j = Math.max(0, j0 - R_); j <= Math.min(n.nz - 1, j0 + R_); j++) for (let i = Math.max(0, i0 - R_); i <= Math.min(n.nx - 1, i0 + R_); i++) { const k = j * n.nx + i; if (n.open[k]) { const d = (i - i0) ** 2 + (j - j0) ** 2; if (d < b) { b = d; s = k; } } } if (s < 0) return null;
  const D = new Uint16Array(n.open.length).fill(65535), q = new Int32Array(n.open.length); let a = 0, e = 0; q[e++] = s; D[s] = 0; while (a < e) { const k = q[a++], i = k % n.nx, d = D[k] + 1; for (const m of [i > 0 ? k - 1 : -1, i < n.nx - 1 ? k + 1 : -1, k - n.nx, k + n.nx]) if (m >= 0 && m < D.length && n.open[m] && D[m] === 65535) { D[m] = d; q[e++] = m; } } return { n, D }; }
function vkSteer(r) { const n = r.n, i0 = Math.round((K.x - n.x0) / CELL), j0 = Math.round((K.z - n.z0) / CELL); let b = 1e9, bx = 0, bz = 0; for (const [R_, w] of [[7, 1], [4, .6], [2, .3]]) for (let a = 0; a < 24; a++) { const t = a / 24 * TAU, dx = Math.cos(t), dz = Math.sin(t); let ok = 1, d = 65535; for (let s = 1; s <= R_; s++) { const i = Math.round(i0 + dx * s), j = Math.round(j0 + dz * s), k = j * n.nx + i; if (i < 0 || j < 0 || i >= n.nx || j >= n.nz || !n.open[k]) { ok = 0; break; } d = r.D[k]; } if (ok && d - w * R_ * .1 < b) { b = d - w * R_ * .1; bx = dx; bz = dz; } } return b < 65000 ? [bx, bz] : null; }
function vkSend(g) { g.r = vkRoute(g.x, g.z); g.t = 0; g.best = 1e9; vkS.goal = g; }
let vkOver = false;
function vkTap(ray, spot) {
  const g = spot ? { x: spot.x, z: spot.z } : vkGround(ray), q = vkPick(ray); if (q && q.k === 'foe' && dist(q.o, K) < 5) { vkS.goal = null; attack(q); return; } if (q && q.k === 'kid' && Math.hypot(q.x - K.x, q.z - K.z) < 2.7) { vkS.goal = null; grab(); return; }
  if (q && q.k === 'thing' && Wreck.gap(q.o, K.x, K.z)[0] < 2.1) { vkS.goal = null; const [, dx, dz] = Wreck.gap(q.o, K.x, K.z); attack({ x: K.x + dx, z: K.z + dz }); return; } if (q) vkSend(q); else if (g) { if (G.room && g.z > G.room.D / 2 - .3 && Math.abs(g.x) < 2) { g.x = 0; g.z = G.room.D / 2 + 1; g.out = 1; } vkSend({ k: 'spot', ...g }); }
}
function vkWalk(dt) { /* each moment on the way to where the wand sent him */
  const g = vkS.goal; if (!g) return; if (G.mode !== 'play' || G.fade || g.place !== undefined && g.place !== G.room) { vkS.goal = null; In.x = In.z = 0; return; } g.place = G.room; g.t += dt; const o = g.o; if (g.k === 'foe' || g.k === 'kid') { if (g.k === 'foe' ? !o.standing : ['gone', 'grab'].includes(o.st)) { vkS.goal = null; In.x = In.z = 0; return; } if (Math.hypot(o.x - g.x, o.z - g.z) > 1) { g.x = o.x; g.z = o.z; g.r = vkRoute(g.x, g.z); } }
  const d = Math.hypot(g.x - K.x, g.z - K.z), gap = g.k === 'thing' ? Wreck.gap(o, K.x, K.z)[0] : d, near_ = { foe: 4.2, kid: 2.4, thing: 1.7, door: .3, spot: g.out ? .1 : .4 }[g.k]; if (gap < near_ || g.t > 14) { vkS.goal = null; In.x = In.z = 0; if (g.t <= 14) { if (g.k === 'foe') attack(o); else if (g.k === 'kid') grab(); else if (g.k === 'thing' && Wreck.live(o)) { const [, dx, dz] = Wreck.gap(o, K.x, K.z); attack({ x: K.x + dx, z: K.z + dz }); } } return; }
  let v = d > 1.1 && g.r ? vkSteer(g.r) : null; if (!v || (g.out && K.z > G.room.D / 2 - 1.2 && Math.abs(K.x) < 1)) v = [(g.x - K.x) / d, (g.z - K.z) / d]; const f = g.out || g.k === 'door' ? 1 : clamp(d / 1.2, .35, 1); In.x = v[0] * f; In.z = v[1] * f;
}

function vkDraw(real) { /* what the flat page's draw() did, without the last pass */
  moveCamera(real); if (!G.room) { const z = -cam.v / SP; snowF[0].material.uniforms.uC.value.set(cam.x, 11, z); } const px = VR.eyeH || vkS.eye; for (const m of [...snowF, twinkles.m]) m.material.uniforms.uPx.value = px;
  for (const [p, o, r] of Bodies.pend.splice(0, 3)) Bodies.stamp(p, o, r); Bodies.flush(); Stage.body(); Bits.draw(); vkFigures(); VkBreath.step(Math.min(real, .05)); Stamps.flush(G.surf); const w = (2 * cam.hw + 5) * (VR.im ? 1.5 : 1); blobs.draw(cam.x, -cam.v / SP, w, Math.max(w * .8, 2 * cam.hv / SP + 5));
}
/* the red bauble: the next lit house, the way out, or a child who hides */
const vkNext = V(); let vkHasNext = false;
function vkGuide() {
  vkHasNext = false; if (G.mode !== 'play') return; if (G.room) { const l = G.room.kids.filter(k => k.st !== 'gone' && k.st !== 'grab'); if (!l.length) { vkNext.set(0, .5, G.room.D / 2 + .9); vkHasNext = true; } else if (G.roomT > 5 && !(vkFirst.on ? VkC.aim || VkC.st : reachable()) && !K.atk) { const q = l.sort((a, b) => Math.hypot(a.x - K.x, a.z - K.z) - Math.hypot(b.x - K.x, b.z - K.z))[0]; if (q.st === 'hid') { vkNext.set(q.x, 1.15, q.z); vkHasNext = true; } } }
  else { let b = 1e9; for (const h of village.houses) if (!h.cleared) { const d = Math.hypot(h.at[0] - K.x, h.at[1] - K.z); if (d < b) { b = d; vkNext.set(h.at[0], 1.4, h.at[1]); vkHasNext = true; } } }
}
const vkHud = { kids: 0, total: 17, hp: 100, t: 0, say: null, hint: '', mode: 'title', room: -1, next: null, act: 'Strike', act2: null, end: null, kills: 0 };
const VkSides = ['village', ...Array.from({ length: 8 }, (_, i) => 'room' + i)];
const vkText = id => { const e = $(id); return e ? e.textContent : ''; };
/* what the player's own eyes and hands need. Filled by the files in _vr/src/kn/, used by 13_view.js */
const vkFirst = { early: [] };
/* @parts */
return {
  id: 'kn', title: 'Krampusnacht', first: vkFirst, get bits() { return Bits.all; }, G, K, In, U, Snd, Wreck, Stage, village, rooms, VkWorld, vkS, get foes() { return foes; }, get loose() { return loose; }, get scn() { return scene; }, get kr() { return kr; },
  test: { eval: c => VR.q.get('hold') ? eval(c) : 0, run(n, dt = 1 / 45) { for (let i = 0; i < n; i++) guard(() => step(dt)); } },
  async load(tell) {
    const names = ['village', ...Array.from({ length: 8 }, (_, i) => 'room' + i)], tick0 = Files.tick; Files.tick = function () { tick0.call(this); tell && tell(Math.min(.8, this.done / Math.max(40, this.total) * .8)); }; const shapes = names.map(n => VkWorld.get(n)); shapes.push(VkWorld.img('leaf.webp'), VkWorld.img('peaks.webp'), ...VkSides.flatMap(n => [VkWorld.img(n + '_s.webp'), VkWorld.img(n + '_sl.webp'), VkWorld.img(n + '_k.webp')])); shapes.forEach(p => p.catch(() => { }));
    await boot(); if (!G.ready) throw new Error($('loadmsg').textContent || 'Krampusnacht did not start'); await Promise.all(shapes); const rest = () => new Promise(ok => setTimeout(ok, 0)), pics = [VkWorld.leaf.value = vkTex(VkWorld.pics['leaf.webp'], { mip: 1 }), VkSky.peaks.value = vkTex(VkWorld.pics['peaks.webp'], { mip: 1 })];
    for (const [i, p] of [village, ...rooms].entries()) { const n = names[i]; p.side = ['_s', '_sl', '_k'].map(k => VkWorld.pics[n + k + '.webp']); if (p.tex) for (const t of p.tex) if (t) t.dispose(); p.tex = vkTexs(p); pics.push(...p.tex.filter(t => t)); VkWorld.build(p, n); for (const t of [p.lutT, p.darkT]) renderer.initTexture(t); Bodies.target(p); Stamps.flush(p.surf); VkRest.of(p); tell && tell(.82 + .008 * i); await rest(); }
    await vkFill(pics, f => tell && tell(.89 + .08 * f)); await vkPrepare(f => tell && tell(.97 + .03 * f)); VkWorld.pics = {}; Stage.open(Stage.cur); if (VR.still) VR.still(scene); else scene.matrixAutoUpdate = false; vkS.ready = 1; tell && tell(1);
  },
  start(fresh) { vkS.end = null; vkS.goal = null; if (!fresh && G.mode === 'pause') { pause(); return; } if (G.mode !== 'title') { $('end').hidden = $('pause').hidden = true; if (Snd.ctx) Snd.ctx.resume(); G.mode = 'title'; } begin0(); },
  step(dt) {
    if (!vkS.ready || G.mode === 'pause') return; const real = Math.min(dt, .1); vkWalk(real); if (In.atk && !K.atk && G.mode === 'play' && !vkS.goal) attack(null); const n = real > .036 ? Math.min(3, Math.ceil(real / .034)) : 1; for (let i = 0; i < n; i++) guard(() => step(real / n)); guard(() => vkDraw(real));
    if (vkS.sayT > 0 && (vkS.sayT -= real) <= 0) vkS.say = null; if (vkS.hintT > 0 && (vkS.hintT -= real) <= 0) vkS.hint = ''; if (G.mode === 'play' && !G.seen.grab && vkS.hintT <= 0 && (vkFirst.on ? VkC.aim : reachable())) hint('Squeeze the grip to put the child in the sack'); vkGuide();
  },
  /* every kind of thing that can ever be drawn stands there once, before play: a fight, thrown pieces, the fallen, the great tree on its way down */
  warm() {
    const o = {}, see = () => { this.view(o); vkDraw(.016); this.view(o); for (const m of Bits.all) m.count = Math.max(1, m.count); vkStars.count = Math.max(1, vkStars.count); };
    return [
      { go: () => { place(null); K.x = 0; K.z = 3; G.snap = 1; const F = ['fork', 'torch', 'axe'].map((k, i) => new Foe(k, i * 1.4 - 1.4, 1)); for (const k of [0, 1, 2, 3]) Bits.burst(k, V(0, 1, 3), V(0, 1, 0), 3, 1, 1, .05); { const q = new Body(0).root; q.position.set(1, 1, 3); scene.add(q); hang(q, 0, V(), V()); } Bodies.stamp(village, new Body(1).root, 1.5); Stamps.add(G.surf, 0, 3, 1, 1, 0, 3, .5); wallMark(0, 1, 3, .5); for (const t of trails) for (let i = 0; i < 4; i++) t.step(.001, 1, V(i * .1, 1, 3), V(i * .1, 1.5, 3)); for (let i = 0; i < 3; i++) step(.016); see(); }, extra: () => vkFirst.early.flatMap(f => f('out') || []) },
      { go: () => { place(rooms[0]); K.x = 0; K.z = 3; G.snap = 1; Bodies.stamp(rooms[0], new Body(2).root, 1.5); Stamps.add(G.surf, 0, 2, 1, 1, 0, 3, .5); wallMark(0, 1, 2, .5); step(.016); see(); }, extra: () => vkFirst.early.flatMap(f => f('in') || []) },
      { last: 1, go: () => { reset(); G.mode = 'title'; populate(); G.snap = 1; vkS.end = null; vkS.goal = null; vkS.say = null; vkS.hint = ''; step(.016); see(); } }
    ];
  },
  scene: () => scene, sun: () => Stage.sun, sky: () => VkSky.mat || VkSky.make(),
  view(o) {
    o.s = 2 * cam.hv / SP; const s = vkS.calm || CALM ? 0 : G.trauma * G.trauma, t = performance.now() * .001; o.x = cam.x + Math.sin(t * 71) * s * .09; o.z = -cam.v / SP + Math.sin(t * 83 + 2) * s * .07; o.y = 0; o.yaw = 0; o.dim = G.fade ? (G.fade.t < .26 ? G.fade.t / .26 : clamp(1 - (G.fade.t - .3) / .26)) : 0; if (vkS.place !== Stage.cur) { vkS.place = Stage.cur; o.snap = 1; } { const s_ = Math.max(o.s, VR.S || 0); VkWorld.cull({ x: o.x, z: o.z, s: s_ }); VkGlow.cull(o.x, o.z, s_); }
    Stage.u.uWin.value.set(o.x, o.z, VR.im ? 400 : Math.max(o.s, VR.S || 0)); vkTopple(); Stage.u.uFront.value = VR.im ? 1e4 : o.z + .5 * Math.max(o.s, VR.S || 0); VkSky.step(); if (VR.u) VR.u.vrHero.value.w = 0;
  },
  input(i) {
    if (G.mode !== 'play') { In.x = In.z = In.atk = 0; vkS.goal = null; return; } const m = Math.hypot(i.mx, i.mz); if (m > .05) { In.x = i.mx; In.z = i.mz; vkS.goal = null; } else if (!vkS.goal) In.x = In.z = 0;
    if (i.ray && m < .1) { if (VR.frameN % 3 === 0) vkOver = !!vkPick(i.ray); i.on = vkOver; } if (i.pick && i.ray) vkTap(i.ray, i.spot); else if (i.act) { vkS.goal = null; attack(null); } else if (i.actHeld && i.ray && m < .05 && (vkS.goal === null || vkS.goal.k === 'spot') && !K.atk) { const g = i.spot ? { x: i.spot.x, z: i.spot.z } : vkGround(i.ray); vkS.held = (vkS.held || 0) + 1; if (g && vkS.held % 9 === 0 && Math.hypot(g.x - K.x, g.z - K.z) > .8) vkSend({ k: 'spot', ...g }); } if (!i.actHeld) vkS.held = 0;
    if (i.act2) { vkS.goal = null; grab(); } In.atk = i.actHeld && (!i.ray || m >= .1) && !vkS.goal ? 1 : 0;
  },
  hud() {
    const h = vkHud; h.kids = G.kids; h.total = KIDS_TOTAL; h.hp = G.hp; h.t = clamp(G.t / NIGHT); h.say = vkS.say; h.hint = vkS.hint; h.mode = G.mode; h.room = G.room ? G.room.idx : -1; h.next = vkHasNext ? vkNext : null; h.kills = G.kills; const k = G.mode === 'play' ? vkFirst.on ? VkC.aim : reachable() : null; h.act = 'Strike'; h.act2 = k && !K.atk ? vkFirst.on ? 'Throw the chain' : 'Into the sack' : null; h.mob = G.mob || 0; h.dawn = G.dawn; h.hurt = G.hurt;
    h.end = G.mode === 'end' ? h.end || { kind: vkS.end, title: vkText('eTitle'), lines: [vkText('eText'), `${G.kids} of ${KIDS_TOTAL} children taken`, `${G.kills} villagers felled, ${G.smashed || 0} things smashed`], time: vkText('eTime') } : null; return h;
  },
  pause(on) { if ((G.mode === 'pause') !== on && (G.mode === 'play' || G.mode === 'pause')) pause(); }, sound(on) { if (on !== undefined && Snd.on !== on) sound(); return Snd.on; }, gentle(on) { if (on !== undefined) vkS.calm = !!on; return vkS.calm || CALM; }, quit() { quit(); if (Snd.ctx) Snd.ctx.suspend(); },
};
