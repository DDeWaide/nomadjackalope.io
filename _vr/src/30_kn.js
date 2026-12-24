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
vec3 vrGrade(vec3 c){ c *= mix(vec3(.97), vec3(1.14, 1.02, .95), uDawnV_); float m = max(c.r, max(c.g, c.b)); c = mix(c, c * c * (3. - 2. * min(c, 1.)), .22 * step(m, 1.)); float l = dot(c, vec3(.299, .587, .114)); c = max(mix(vec3(l), c, 1.08), 0.); vec3 h = max(c - .72, 0.); c = min(c, .72) + h / (1. + h * 2.6);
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
    m.material.fragmentShader = m.material.fragmentShader.replace('gl_FragColor = vec4(vec3(1., .5, .16) * a, 0.); return;', 'a *= .8; gl_FragColor = vec4(vec3(1., .52, .19) * a, 0.); return;'); m.material.userData.vr = { grade: false }; } }; }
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
{ const Tr0 = Trail; Trail = class extends Tr0 { constructor(n, r) { super(n, r); this.mat.vertexShader = `varying vec2 vU; ${VkPull} void main(){ vU = uv; float k; vec4 c = vkPull(viewMatrix * vec4(position, 1.), .3, k); gl_Position = projectionMatrix * c; }`; this.mat.userData.vr = { grade: false }; this.mat.fragmentShader = this.mat.fragmentShader.replace('gl_FragColor = vec4(uC * a, a * .35);', 'gl_FragColor = vec4(uC * a * .75, a * .35);'); } }; }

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
  base: '/vr/kn/', files: {}, groups: new Map(), mats: null, tris: 0,
  async get(name) { const r = await fetch(this.base + name + '.bin' + (VR.stamp ? '?v=' + VR.stamp : '')); if (!r.ok) throw new Error('A part of the village did not load. Check the connection and open the page again.'); let b = await r.arrayBuffer(); const h = new Uint8Array(b, 0, 2); if (h[0] === 0x1f && h[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); const n = new Uint32Array(b, 0, 2)[1], j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))); this.files[name] = { j, b, at: 8 + n }; return this.files[name]; },
  /* one mesh for each tile. id 0 is the set, 1..N a thing that stands, 512 + i what is seen once thing i is gone */
  build(p, name) {
    const f = this.files[name], g = new T.Group(); g.matrixAutoUpdate = false; g.name = 'world ' + name; g.visible = false; const list = [];
    for (const q of f.j.meshes) {
      const G_ = new T.BufferGeometry(), at = f.at; G_.setAttribute('aP', new T.BufferAttribute(new Int16Array(f.b, at + q.p, q.nv * 4), 4)); G_.setAttribute('aN', new T.BufferAttribute(new Int8Array(f.b, at + q.n, q.nv * 4), 4)); G_.setAttribute('aU', new T.BufferAttribute(new Uint16Array(f.b, at + q.u, q.nv * 2), 2, true)); if (q.c !== undefined) G_.setAttribute('aC', new T.BufferAttribute(new Uint8Array(f.b, at + q.c, q.nv * 4), 4, true));
      G_.setIndex(new T.BufferAttribute(q.wide ? new Uint32Array(f.b, at + q.i, q.ni) : new Uint16Array(f.b, at + q.i, q.ni), 1)); const m = new T.Mesh(G_, this.mats[q.m || 'set']); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = -10 + (q.o || 0); m.name = 'tile'; const b = new T.Box3(V(...q.box.slice(0, 3)), V(...q.box.slice(3, 6))); G_.boundingBox = b; G_.boundingSphere = b.getBoundingSphere(new T.Sphere()); g.add(m); list.push({ m, b, tris: q.ni / 3 });
    }
    scene.add(g); const w = { g, list, j: f.j }; this.groups.set(p, w); f.b = null; return w;
  },
  /* only what the chest's window shows is drawn */
  cull(o) { const w = this.groups.get(Stage.cur); if (!w) return; const hx = .65 * o.s, hz = .5 * o.s; let n = 0, k = 0; for (const t of w.list) { const b = t.b, on = b.max.x > o.x - hx && b.min.x < o.x + hx && b.max.z > o.z - hz && b.min.z < o.z + hz; t.m.visible = on; if (on) { n += t.tris; k++; } } this.tris = n; this.draws = k; },
  show(p) { for (const [q, w] of this.groups) w.g.visible = q === p; }
};

const VK_WORLD_VERT = `
attribute vec4 aP, aN; attribute vec2 aU; uniform highp sampler2D uLut; uniform float uQ; varying highp vec3 vP; varying vec3 vN; varying highp vec2 vT; varying float vF, vI;
void main(){ vec3 p = aP.xyz * uQ; int id = int(aP.w + .5); vN = aN.xyz; vF = aN.w; vT = aU; vI = float(id);
  if (id > 0) { bool after = id > 511; int i = after ? id - 512 : id; vec4 st = texelFetch(uLut, ivec2(i, 0), 0); if ((st.x > .5) != after) { gl_Position = vec4(0., 0., -9., 1.); return; } p.x += st.z * clamp(p.y * .8, .3, 2.2); }
  vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const VK_WORLD_FRAG = `
varying highp vec3 vP; varying vec3 vN; varying highp vec2 vT; varying float vF, vI;
uniform sampler2D uA, uL, uB, uS, uSL, uKM, uBody, uG, uDecal, uNoise, uShade; uniform highp sampler2D uH, uLut; uniform vec4 uGR, uRect, uER, uDim[8], uShR; uniform vec2 uGN; uniform float uFlat, uTx, uTime, uSnowy, uGlint; uniform vec3 uFl, uMoonC, uHF, uHL, uHM, uShK, uSun; ${LIGHT_GLSL}
float gnd(vec2 p) { if (uFlat > .5) return 0.; vec2 q = clamp((p - uGR.xy) * uGR.zw, 0., 1.); return texture2D(uG, (q * (uGN - 1.) + .5) / uGN).r; }
void main() {
  highp vec3 P = vP; vec3 N = normalize(vN), E = normalize(cameraPosition - P); if (dot(N, E) < 0. && !gl_FrontFacing) N = -N; vec2 tc = vT, dx = dFdx(tc), dy = dFdy(tc); vec3 a8, k; float kind = floor(vF * .5 + .01), page = vF - kind * 2.;
  if (page < .5) { k = texture2D(uL, tc).rgb; a8 = textureGrad(uA, tc, dx, dy).rgb;
    if (vI < .5) { vec3 hh = texture2D(uH, tc).rgb; int c_ = int(hh.b * 255. + .5); if (c_ > 0) { bool gone = texelFetch(uLut, ivec2(c_, 0), 0).x > .5; if (gone || abs(hh.r - hh.g) > .014) a8 = textureGrad(uB, tc, dx, dy).rgb; } } else if (vI > 511.5) a8 = textureGrad(uB, tc, dx, dy).rgb; }
  else { k = texture2D(uSL, tc).rgb; a8 = textureGrad(uS, tc, dx, dy).rgb; }
  if (kind > .5 && kind < 1.5) { a8 = textureLod(uA, tc, 5.).rgb * .42; } /* where the picture never saw: dark plausible walls */
  vec3 A = pow(a8, vec3(2.2)); float g = gnd(P.xz), on = (uFlat > .5 ? 1. - smoothstep(.03, .1, abs(P.y)) : 1. - smoothstep(.2, .42, abs(P.y - g - .05))) * smoothstep(.3, .7, N.y);
  float lamp = uFl.y * (1. - texture2D(uKM, (P.xz - uER.xy) * uER.zw).r); for (int i = 0; i < 8; i++) { if (uDim[i].w < .01) continue; float d = length(P.xz - uDim[i].xy); lamp *= 1. - uDim[i].w * smoothstep(uDim[i].z, uDim[i].z * .72, d); }
  float sh = shade_(P + N * .03 + vec3(0., .03, 0.), .003, 1.6), shl = 1. - (1. - sh) * on; vec3 mc = 1. - (1. - sh) * uShK.x * vec3(.86, 1., 1.1); vec2 kk = vec2(k.g * mix(1., shl, uShK.y), k.b * mix(1., shl, uShK.z));
  vec3 lit = uMoonC * k.r * uFl.x * max(mc, 0.) + vec3(kk.x * lamp + kk.y * uFl.z), c = A * lit; float la = dot(A, vec3(.299, .587, .114)); vec3 alb = mix(clamp(A / (la + .03) * .34, 0., 1.), vec3(.82, .85, .9), on * uSnowy);
  vec2 sq = (P.xz - uShR.xy) * uShR.zw; if (sq.x > 0. && sq.x < 1. && sq.y > 0. && sq.y < 1.) c *= mix(vec3(1.), texture2D(uShade, sq).rgb, (1. - smoothstep(.12, .7, P.y - g)) * smoothstep(-.1, .5, N.y));
  vec3 tl = vec3(0.); for (int i = 0; i < 4; i++) { vec3 d = uPL[i].xyz - P; float q = dot(d, d); tl += uHF * uPL[i].w / (1. + q * .9) * clamp(dot(N, d) / sqrt(q + .001) * .7 + .3, 0., 1.); }
  float near_ = max(on, (1. - smoothstep(.25, .6, P.y - g)) * step(.2, N.y));
  if (near_ > .01) { vec2 du = (P.xz - uRect.xy) * uRect.zw; vec4 dc = texture2D(uDecal, du);
    float px = texture2D(uDecal, du + vec2(uTx, 0.)).g - texture2D(uDecal, du - vec2(uTx, 0.)).g, pz = texture2D(uDecal, du + vec2(0., uTx * uRect.w / uRect.z)).g - texture2D(uDecal, du - vec2(0., uTx * uRect.w / uRect.z)).g;
    dc *= near_; float rel = clamp((px * .55 + pz * .75) * 1.5, -.55, .7) * uSnowy * near_; c *= (1. - min(dc.g, 1.) * .34 * uSnowy) * (1. + rel); tl *= 1. + rel;
    float n1 = texture2D(uNoise, P.xz * .9).g, n2 = texture2D(uNoise, P.xz * 3.1).b, b = smoothstep(.1, .42, dc.r + (n1 - .5) * .2 + (n2 - .5) * .16), deep = smoothstep(.3, 1.15, dc.r + (n1 - .5) * .45 + (n2 - .5) * .2);
    c *= mix(vec3(1.), vec3(.98, .6, .6), smoothstep(.015, .16, dc.r) * (.6 + .8 * n1) * (.45 + .55 * uSnowy));
    if (b > .001) { float bx = texture2D(uDecal, du + vec2(uTx, 0.)).r - texture2D(uDecal, du - vec2(uTx, 0.)).r, bz = texture2D(uDecal, du + vec2(0., uTx)).r - texture2D(uDecal, du - vec2(0., uTx)).r; vec3 E_ = c / max(alb, .12); float le = dot(E_, vec3(.34, .45, .21)); E_ = mix(E_, vec3(le) * vec3(1.35, 1., .9), .55); vec3 bc = E_ * mix(vec3(.5, .011, .013), vec3(.11, .0015, .003), deep);
      vec3 bn = normalize(N + vec3(-bx, 0., -bz) * 1.6 + vec3(n2 - .5, 0., n1 - .5) * .5); vec3 hv = normalize(uSun + E); float gls = pow(max(dot(bn, hv), 0.), 60.) * 1.4 + pow(clamp(.62 + bx * 1.1 - bz * 1.6 + (n2 - .5) * .7, 0., 1.), 9.) * .55; bc += E_ * gls * deep * .5; c = mix(c, bc, b * .97); alb = mix(alb, mix(vec3(.6, .012, .014), vec3(.22, .003, .005), deep), b); } }
  if (page < .5) { vec4 bd = texture2D(uBody, tc); if (bd.a > .003) { vec3 bc = pow(bd.rgb / bd.a, vec3(2.2)); c = mix(c, bc * mix(1., shl, .4), bd.a); alb = mix(alb, bc * 2., bd.a); } }
  c += alb * tl * .8; gl_FragColor = vec4(c, 1.); }`;

const vkTex = (img, o = {}) => { const t = new T.Texture(img); t.colorSpace = T.NoColorSpace; t.generateMipmaps = !!o.mip; t.magFilter = o.near ? T.NearestFilter : T.LinearFilter; t.minFilter = o.near ? T.NearestFilter : o.mip ? T.LinearMipmapLinearFilter : T.LinearFilter; if (o.mip) t.anisotropy = 6; t.needsUpdate = true; if (o.once) t.onUpdate = () => { t.onUpdate = null; t.image = { width: img.width, height: img.height }; img.src = 'data:,'; }; return t; };

Stage.init = function () {
  const g = DATA.village.gh, hf = new Uint16Array(g.n * g.m); for (let i = 0; i < hf.length; i++) hf[i] = T.DataUtils.toHalfFloat(g.h[i]); const gt = new T.DataTexture(hf, g.n, g.m, T.RedFormat, T.HalfFloatType); gt.magFilter = gt.minFilter = T.LinearFilter; gt.needsUpdate = true;
  const z4 = n => Array.from({ length: n }, () => new T.Vector4(0, 0, 1, 0)); this.u = { ...U, uA: { value: null }, uL: { value: null }, uH: { value: null }, uB: { value: null }, uC: { value: TX.none }, uCH: { value: TX.none }, uCS: { value: new T.Vector4(1, 1, 1, 1) }, uS: { value: TX.none }, uSL: { value: TX.none }, uLut: { value: null }, uBody: { value: TX.none }, uMap: { value: new T.Vector4() }, uG: { value: gt }, uGR: { value: new T.Vector4(g.x0, g.z0, 1 / g.w, 1 / g.d) }, uGN: { value: new T.Vector2(g.n, g.m) }, uFlat: { value: 0 }, uDim: { value: z4(8) }, uSnowy: { value: 1 }, uShK: { value: V(.8, .15, .1) }, uShade: VkShade.u, uShR: VkShade.uR, uQ: { value: 1 / 600 }, uGlint: { value: 1 } };
  const m = new T.ShaderMaterial({ uniforms: this.u, vertexShader: VK_WORLD_VERT, fragmentShader: VK_WORLD_FRAG }); m.name = 'world'; VkWorld.mats = { set: m };
  const s = this.sun = new T.DirectionalLight(0xffffff, 1); s.castShadow = true; const k = VR.tier && VR.tier.shadow || 1280; s.shadow.mapSize.set(k, k); const c = s.shadow.camera; c.left = c.bottom = -14; c.right = c.top = 14; c.near = 1; c.far = 60; c.updateProjectionMatrix(); s.shadow.autoUpdate = true; scene.add(s, s.target); U.uShTx.value = 1 / s.shadow.mapSize.x;
};
Stage.open = function (p) {
  if (this.cur && this.cur !== p && this.cur !== village && this.cur.tex) { for (const t of this.cur.tex) t && t.dispose(); this.cur.tex = null; } this.cur = p; const m = p.map, v = p === village;
  if (!p.tex) p.tex = [vkTex(p.img[0], { mip: 1, once: v }), vkTex(p.img[1]), vkTex(p.img[2], { near: 1, once: v }), vkTex(p.img[3]), vkTex(p.img[4], { mip: 1, once: v }), p.img[5] ? vkTex(p.img[5]) : null, p.img[6] ? vkTex(p.img[6], { near: 1 }) : null, p.side ? vkTex(p.side[0], { mip: 1, once: v }) : null, p.side ? vkTex(p.side[1]) : null];
  const u = this.u; u.uA.value = p.tex[0]; u.uL.value = p.tex[1]; u.uH.value = p.tex[2]; u.uB.value = p.tex[4]; u.uC.value = p.tex[5] || TX.none; u.uCH.value = p.tex[6] || TX.none; u.uS.value = p.tex[7] || TX.none; u.uSL.value = p.tex[8] || TX.none; if (p.cs) u.uCS.value.set(p.cs[0], p.cs[1], 1 / p.cs[2], 1 / p.cs[3]); u.uLut.value = p.lutT; U.uKM.value = p.darkT; U.uE.value = p.tex[3]; p.tex[3].flipY = false; u.uMap.value.set(m.x0, m.v0, 1 / (m.x1 - m.x0), 1 / (m.v1 - m.v0)); U.uER.value.set(m.rect[0], m.rect[1], 1 / m.rect[2], 1 / m.rect[3]); U.uEM.value.set(...m.max); U.uHM.value.set(...m.hue[0]); U.uHL.value.set(...m.hue[1]); U.uHF.value.set(...m.hue[2]);
  u.uFlat.value = v ? 0 : 1; U.uFill.value = v ? 1.4 : 1.12; u.uSnowy.value = v ? 1 : 0; u.uShK.value.set(...(v ? [.68, .16, .12] : [.6, .42, .34])); U.uSun.value.set(...(v ? [-.42, .8, -.36] : [.12, .95, .3])).normalize(); this.dims(); VkWorld.show(p);
};
/* the sun's shadow box follows the window; the picture itself is the world now */
Stage.draw = function () { const c = cam, s = this.sun, d = U.uSun.value; this.body(); const z = -c.v / SP, R_ = Math.min(20, Math.max(c.hw, c.hv / SP * .62) + 1), sc = s.shadow.camera; if (Math.abs(sc.right - R_) > .5) { sc.left = sc.bottom = -R_; sc.right = sc.top = R_; sc.updateProjectionMatrix(); } const q = R_ / 40; s.target.position.set(Math.round(c.x / q) * q, 0, Math.round(z / q) * q); s.position.copy(s.target.position).addScaledVector(d, 30); s.updateMatrixWorld(); s.target.updateMatrixWorld(); if (s.shadow.map) { U.uSh.value = s.shadow.map.texture; U.uShM.value = s.shadow.matrix; U.uShOn.value = 1; } };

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
function vkTap(ray) {
  const g = vkGround(ray), q = vkPick(ray); if (q && q.k === 'foe' && dist(q.o, K) < 5) { vkS.goal = null; attack(q); return; } if (q && q.k === 'kid' && Math.hypot(q.x - K.x, q.z - K.z) < 2.7) { vkS.goal = null; grab(); return; }
  if (q && q.k === 'thing' && Wreck.gap(q.o, K.x, K.z)[0] < 2.1) { vkS.goal = null; const [, dx, dz] = Wreck.gap(q.o, K.x, K.z); attack({ x: K.x + dx, z: K.z + dz }); return; } if (q) vkSend(q); else if (g) { if (G.room && g.z > G.room.D / 2 - .3 && Math.abs(g.x) < 2) { g.x = 0; g.z = G.room.D / 2 + 1; g.out = 1; } vkSend({ k: 'spot', ...g }); }
}
function vkWalk(dt) { /* each moment on the way to where the wand sent him */
  const g = vkS.goal; if (!g) return; if (G.mode !== 'play' || G.fade || g.place !== undefined && g.place !== G.room) { vkS.goal = null; In.x = In.z = 0; return; } g.place = G.room; g.t += dt; const o = g.o; if (g.k === 'foe' || g.k === 'kid') { if (g.k === 'foe' ? !o.standing : ['gone', 'grab'].includes(o.st)) { vkS.goal = null; In.x = In.z = 0; return; } if (Math.hypot(o.x - g.x, o.z - g.z) > 1) { g.x = o.x; g.z = o.z; g.r = vkRoute(g.x, g.z); } }
  const d = Math.hypot(g.x - K.x, g.z - K.z), gap = g.k === 'thing' ? Wreck.gap(o, K.x, K.z)[0] : d, near_ = { foe: 4.2, kid: 2.4, thing: 1.7, door: .3, spot: g.out ? .1 : .4 }[g.k]; if (gap < near_ || g.t > 14) { vkS.goal = null; In.x = In.z = 0; if (g.t <= 14) { if (g.k === 'foe') attack(o); else if (g.k === 'kid') grab(); else if (g.k === 'thing' && Wreck.live(o)) { const [, dx, dz] = Wreck.gap(o, K.x, K.z); attack({ x: K.x + dx, z: K.z + dz }); } } return; }
  let v = d > 1.1 && g.r ? vkSteer(g.r) : null; if (!v || (g.out && K.z > G.room.D / 2 - 1.2 && Math.abs(K.x) < 1)) v = [(g.x - K.x) / d, (g.z - K.z) / d]; const f = g.out || g.k === 'door' ? 1 : clamp(d / 1.2, .35, 1); In.x = v[0] * f; In.z = v[1] * f;
}

function vkDraw(real) { /* what the flat page's draw() did, without the last pass */
  moveCamera(real); if (!G.room) { const z = -cam.v / SP; snowF[0].material.uniforms.uC.value.set(cam.x, 11, z); } const px = VR.eyeH || vkS.eye; for (const m of [...snowF, twinkles.m]) m.material.uniforms.uPx.value = px;
  for (const [p, o, r] of Bodies.pend.splice(0, 3)) Bodies.stamp(p, o, r); Bodies.flush(); Stage.body(); Bits.draw(); Stamps.flush(G.surf); const w = 2 * cam.hw + 5; blobs.draw(cam.x, -cam.v / SP, w, Math.max(w * .8, 2 * cam.hv / SP + 5));
}
/* the red bauble: the next lit house, the way out, or a child who hides */
const vkNext = V(); let vkHasNext = false;
function vkGuide() {
  vkHasNext = false; if (G.mode !== 'play') return; if (G.room) { const l = G.room.kids.filter(k => k.st !== 'gone' && k.st !== 'grab'); if (!l.length) { vkNext.set(0, .5, G.room.D / 2 + .9); vkHasNext = true; } else if (G.roomT > 5 && !reachable() && !K.atk) { const q = l.sort((a, b) => Math.hypot(a.x - K.x, a.z - K.z) - Math.hypot(b.x - K.x, b.z - K.z))[0]; if (q.st === 'hid') { vkNext.set(q.x, 1.15, q.z); vkHasNext = true; } } }
  else { let b = 1e9; for (const h of village.houses) if (!h.cleared) { const d = Math.hypot(h.at[0] - K.x, h.at[1] - K.z); if (d < b) { b = d; vkNext.set(h.at[0], 1.4, h.at[1]); vkHasNext = true; } } }
}
const vkHud = { kids: 0, total: 17, hp: 100, t: 0, say: null, hint: '', mode: 'title', room: -1, next: null, act: 'Strike', act2: null, end: null, kills: 0 };
const vkText = id => { const e = $(id); return e ? e.textContent : ''; };
return {
  id: 'kn', title: 'Krampusnacht', G, K, In, U, Snd, Wreck, Stage, village, rooms, VkWorld, vkS, get foes() { return foes; }, get loose() { return loose; }, get scn() { return scene; }, get kr() { return kr; },
  test: { eval: c => eval(c), run(n, dt = 1 / 45) { for (let i = 0; i < n; i++) guard(() => step(dt)); } },
  async load(tell) {
    const names = ['village', ...Array.from({ length: 8 }, (_, i) => 'room' + i)], tick0 = Files.tick; Files.tick = function () { tick0.call(this); tell && tell(Math.min(.8, this.done / Math.max(40, this.total) * .8)); }; const shapes = names.map(n => VkWorld.get(n)); shapes.forEach(p => p.catch(() => { }));
    await boot(); if (!G.ready) throw new Error($('loadmsg').textContent || 'Krampusnacht did not start'); await Promise.all(shapes); tell && tell(.92); [village, ...rooms].forEach((p, i) => VkWorld.build(p, names[i])); VkWorld.show(Stage.cur); vkS.ready = 1; tell && tell(1);
  },
  start(fresh) { vkS.end = null; vkS.goal = null; if (!fresh && G.mode === 'pause') { pause(); return; } if (G.mode !== 'title') { $('end').hidden = $('pause').hidden = true; if (Snd.ctx) Snd.ctx.resume(); G.mode = 'title'; } begin0(); },
  step(dt) {
    if (!vkS.ready || G.mode === 'pause') return; const real = Math.min(dt, .1); vkWalk(real); if (In.atk && !K.atk && G.mode === 'play' && !vkS.goal) attack(null); const n = real > .036 ? Math.min(3, Math.ceil(real / .034)) : 1; for (let i = 0; i < n; i++) guard(() => step(real / n)); guard(() => vkDraw(real));
    if (vkS.sayT > 0 && (vkS.sayT -= real) <= 0) vkS.say = null; if (vkS.hintT > 0 && (vkS.hintT -= real) <= 0) vkS.hint = ''; if (G.mode === 'play' && !G.seen.grab && vkS.hintT <= 0 && reachable()) hint('Squeeze the grip to put the child in the sack'); vkGuide();
  },
  scene: () => scene, sun: () => Stage.sun, sky: () => null,
  view(o) {
    o.s = 2 * cam.hv / SP; const s = vkS.calm || CALM ? 0 : G.trauma * G.trauma, t = performance.now() * .001; o.x = cam.x + Math.sin(t * 71) * s * .09; o.z = -cam.v / SP + Math.sin(t * 83 + 2) * s * .07; o.y = 0; o.yaw = 0; o.dim = G.fade ? (G.fade.t < .26 ? G.fade.t / .26 : clamp(1 - (G.fade.t - .3) / .26)) : 0; if (vkS.place !== Stage.cur) { vkS.place = Stage.cur; o.snap = 1; } VkWorld.cull({ x: o.x, z: o.z, s: Math.max(o.s, VR.S || 0) });
    if (VR.u) { VR.u.vrHaze.value.set(0, 0, 0, 0); VR.u.vrHero.value.w = 0; }
  },
  input(i) {
    if (G.mode !== 'play') { In.x = In.z = In.atk = 0; vkS.goal = null; return; } const m = Math.hypot(i.mx, i.mz); if (m > .05) { In.x = i.mx; In.z = i.mz; vkS.goal = null; } else if (!vkS.goal) In.x = In.z = 0;
    if (i.pick && i.ray) vkTap(i.ray); else if (i.act) { vkS.goal = null; attack(null); } else if (i.actHeld && i.ray && m < .05 && (vkS.goal === null || vkS.goal.k === 'spot') && !K.atk) { const g = vkGround(i.ray); vkS.held = (vkS.held || 0) + 1; if (g && vkS.held % 9 === 0 && Math.hypot(g.x - K.x, g.z - K.z) > .8) vkSend({ k: 'spot', ...g }); } if (!i.actHeld) vkS.held = 0;
    if (i.act2) { vkS.goal = null; grab(); } In.atk = i.actHeld && !i.ray && !vkS.goal ? 1 : 0;
  },
  hud() {
    const h = vkHud; h.kids = G.kids; h.total = KIDS_TOTAL; h.hp = G.hp; h.t = clamp(G.t / NIGHT); h.say = vkS.say; h.hint = vkS.hint; h.mode = G.mode; h.room = G.room ? G.room.idx : -1; h.next = vkHasNext ? vkNext : null; h.kills = G.kills; const k = G.mode === 'play' ? reachable() : null; h.act = 'Strike'; h.act2 = k && !K.atk ? 'Into the sack' : null; h.mob = G.mob || 0; h.dawn = G.dawn; h.hurt = G.hurt;
    h.end = G.mode === 'end' ? h.end || { kind: vkS.end, title: vkText('eTitle'), lines: [vkText('eText'), `${G.kids} of ${KIDS_TOTAL} children taken`, `${G.kills} villagers felled, ${G.smashed || 0} things smashed`], time: vkText('eTime') } : null; return h;
  },
  pause(on) { if ((G.mode === 'pause') !== on && (G.mode === 'play' || G.mode === 'pause')) pause(); }, sound(on) { if (on !== undefined && Snd.on !== on) sound(); return Snd.on; }, gentle(on) { if (on !== undefined) vkS.calm = !!on; return vkS.calm || CALM; }, quit() { quit(); if (Snd.ctx) Snd.ctx.suspend(); },
};
