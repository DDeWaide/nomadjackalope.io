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
