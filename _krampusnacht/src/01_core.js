/* ---------- 1. Helpers, painted textures, materials ---------- */
const HOME = ''; // where Exit goes. The site build fills this in; empty means back to the title screen
const SCORES = ''; // where the fastest nights are kept. The site build fills this in; empty means no board
const VER = ''; // the site build puts a stamp here, so a browser never mixes old pictures with a new page
const T = THREE, TAU = Math.PI * 2;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const $ = id => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const mix = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
const PHONE = matchMedia('(pointer:coarse)').matches;
const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;

// Seeded random for the set, so the village is the same every night. MR is for play.
let seed = 1763;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = (a = 1, b) => b === undefined ? rnd() * a : a + rnd() * (b - a);
const MR = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[(rnd() * a.length) | 0], mpick = a => a[(Math.random() * a.length) | 0];

const hash2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return mix(mix(hash2(xi, yi), hash2(xi + 1, yi), u), mix(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v);
}
function fbm(x, y, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * vnoise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s; }

/* Textures are drawn on canvases. Those named grey are tinted by vertex colour. */
function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: !!o.read }); draw(g, w, h);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping;
  t.colorSpace = o.data ? T.NoColorSpace : T.SRGBColorSpace; t.anisotropy = 4; return t;
}
const grey = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
function pixels(g, w, h, fn) { const d = g.createImageData(w, h), p = d.data; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const c = fn(x, y); p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; p[i + 3] = c[3] === undefined ? 255 : c[3]; } g.putImageData(d, 0, 0); }

const TX = {};
function makeTextures() {
  TX.noise = canvasTex(256, 256, (g, w, h) => pixels(g, w, h, (x, y) => [hash2(x, y) * 255, fbmTile(x, y, 8) * 255, fbmTile(x + 91, y + 37, 16) * 255, 255]), { data: true });
  { // relief: slope in red and green, height in blue
    const n = 256, H = new Float32Array(n * n), d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) H[y * n + x] = fbmTile(x, y, 6) * .7 + fbmTile(x + 40, y + 80, 24) * .3; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, a = H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n], b = H[(y + 1) % n * n + x] - H[(y + n - 1) % n * n + x]; d[i] = clamp(.5 + a * 4) * 255; d[i + 1] = clamp(.5 + b * 4) * 255; d[i + 2] = clamp(H[y * n + x]) * 255; d[i + 3] = 255; }
    const t = TX.relief = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; }
  TX.fur = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2300; i++) { const x = R(w), y = R(h), r = R(1.6, 3.3), v = R(90, 255); for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { g.fillStyle = grey(v); g.beginPath(); g.ellipse(x + ox, y + oy, r * .8, r * 1.5, 0, 0, TAU); g.fill(); } } }, { data: true });
  // Blood splashes and prints, 4 x 4 cells, brightness is amount
  TX.splat = canvasTex(1024, 1024, (g, w) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, w); const C = 256;
    const cell = (i, fn) => { g.save(); g.beginPath(); g.rect(i % 4 * C, (i >> 2) * C, C, C); g.clip(); g.translate(i % 4 * C + C / 2, (i >> 2) * C + C / 2); fn(); g.restore(); };
    const blob = (x, y, r, a = 1) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, grey(255, a)); q.addColorStop(.62, grey(255, a * .85)); q.addColorStop(1, grey(255, 0)); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    for (let i = 0; i < 8; i++) cell(i, () => { for (let k = 0; k < 9; k++) { const a = R(TAU), r = R(26); blob(Math.cos(a) * r, Math.sin(a) * r, R(18, 42)); }
      for (let k = 0; k < 26; k++) { const a = R(TAU), r0 = R(20, 40), r1 = R(48, 118), n = 8; for (let j = 0; j < n; j++) { const t = j / n; if (R() < .35 && t > .3) continue; blob(Math.cos(a) * mix(r0, r1, t), Math.sin(a) * mix(r0, r1, t), mix(9, 2.5, t) * R(.7, 1.4)); } blob(Math.cos(a) * r1, Math.sin(a) * r1, R(3, 9)); } });
    for (let i = 8; i < 12; i++) cell(i, () => { for (let k = 0; k < 5; k++) { const x = R(-16, 16), y0 = R(40, 100); for (let j = 0; j < 26; j++) { const t = j / 26; if (t > .5 && R() < .3) continue; blob(x + R(-3, 3), mix(y0, -110, t), mix(15, 3, t) * R(.6, 1.2)); } } });
    cell(12, () => { g.fillStyle = '#fff'; g.filter = 'blur(5px)'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 8, 70); g.bezierCurveTo(s * 66, 76, s * 62, -20, s * 18, -92); g.bezierCurveTo(s * 4, -40, s * 6, 10, s * 8, 70); g.fill(); } g.filter = 'none'; });
    cell(13, () => { g.fillStyle = '#fff'; g.filter = 'blur(6px)'; g.beginPath(); g.ellipse(0, -32, 34, 58, 0, 0, TAU); g.ellipse(0, 64, 26, 30, 0, 0, TAU); g.fill(); g.filter = 'none'; });
    cell(14, () => { const q = g.createRadialGradient(0, 0, 10, 0, 0, 120); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(-128, -128, 256, 256); });
    cell(15, () => { blob(0, 0, 90); });
  }, { data: true, clamp: true });
  { const d = new Uint8Array(4); const t = TX.none = new T.DataTexture(d, 1, 1); t.needsUpdate = true; }
}
function fbmTile(x, y, f) { // tiling noise over 256 pixels
  let s = 0, a = .5; for (let o = 0; o < 4; o++) { const c = 256 / f, u = x / c, v = y / c, xi = Math.floor(u), yi = Math.floor(v), q = u - xi, r = v - yi, i = q * q * (3 - 2 * q), j = r * r * (3 - 2 * r), H = (X, Y) => hash2((X % f + f) % f + o * 131, (Y % f + f) % f); s += a * mix(mix(H(xi, yi), H(xi + 1, yi), i), mix(H(xi, yi + 1), H(xi + 1, yi + 1), i), j); f *= 2; a *= .5; } return s;
}


/* The stage is a finished picture; everything that moves is lit from the same light.
   uE holds the light that reaches the ground: moon, lamps and fire in red, green and blue. */
const PITCH = .7, CP = Math.cos(PITCH), SP = Math.sin(PITCH);
const U = {
  uTime: { value: 0 }, uNoise: { value: null }, uRelief: { value: null }, uSplat: { value: null }, uDecal: { value: null }, uRect: { value: new T.Vector4(0, 0, 1, 1) }, uTx: { value: 1 / 2048 },
  uE: { value: null }, uER: { value: new T.Vector4(0, 0, 1, 1) }, uEM: { value: V(1, 1, 1) }, uHM: { value: V(.66, 1, 1.87) }, uHL: { value: V(1.63, .82, .28) }, uHF: { value: V(1.96, .68, .14) }, uFl: { value: V(1, 1, 1) }, uMoonC: { value: V(1, 1, 1) },
  uSh: { value: null }, uShM: { value: new T.Matrix4() }, uShOn: { value: 0 }, uShTx: { value: 1 / 1024 }, uSun: { value: V(-.42, .8, -.36).normalize() }, uPL: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, -50, 0, 0)) },
  uView: { value: V(0, SP, CP) }, uExp: { value: 1.25 }, uGust: { value: V() }, uSack: { value: 0 }, uGore: { value: 0 }, uFill: { value: 1 }, uKM: { value: null }
};
const LIGHT_GLSL = `
uniform sampler2D uSh; uniform mat4 uShM; uniform float uShOn, uShTx; uniform vec4 uPL[4];
#include <packing>
float shade_(vec3 p, float bias, float r) { if (uShOn < .5) return 1.; vec4 c = uShM * vec4(p, 1.); c.xyz /= c.w; if (c.x < .01 || c.x > .99 || c.y < .01 || c.y > .99 || c.z > 1.) return 1.; float s = 0.; c.z -= bias; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) s += step(c.z, unpackRGBAToDepth(texture2D(uSh, c.xy + vec2(x, y) * uShTx * r))); return s / 9.; }
vec3 aces(vec3 x) { x = max(x, 0.); return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }`;

/* One shader for every live thing. aK.x is what it is made of, aK.y how sheltered that spot is. */
const SKINK = 0, CLOTH = 1, WOOD = 2, METAL = 3, HAIR = 4, GLOW = 5, BONE = 6, WET = 7;
function live(o = {}) {
  return new T.ShaderMaterial({ side: o.side || T.FrontSide, uniforms: { ...U, ...(o.uniforms || {}) }, vertexShader: `
attribute vec3 color; attribute vec2 aK; varying vec3 vP, vN, vC, vO, vR, vE, vD; varying vec2 vK; varying float vSh;
uniform sampler2D uE, uKM; uniform vec4 uER; uniform vec3 uEM; uniform float uTime, uSack; uniform vec3 uGust; ${o.vHead || ''}
vec3 el_(vec2 q) { vec3 e = texture2D(uE, q).rgb; return e * e * uEM; }
void main() {
  vec3 p = position, n = normal; vSh = 0.; mat4 m = modelMatrix;
#ifdef USE_INSTANCING
  ${o.shells ? '' : 'm = m * instanceMatrix;'}
#endif
  ${o.vBody || ''}
  vec4 w = m * vec4(p, 1.); vP = w.xyz; vN = normalize(mat3(m) * n); vC = color; vK = aK; vO = position; vR = normal;
  vec2 q = (w.xz - uER.xy) * uER.zw; vec2 dx = vec2(.8 * uER.z, 0.), dz = vec2(0., .8 * uER.w); vE = el_(q); vE.y *= 1. - texture2D(uKM, q).r; vec3 a = el_(q + dx) - el_(q - dx), b = el_(q + dz) - el_(q - dz); float t = vE.y + vE.z; vD = normalize(vec3(a.y + a.z, .28 * t + .01, b.y + b.z));
  gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: `
varying vec3 vP, vN, vC, vO, vR, vE, vD; varying vec2 vK; varying float vSh;
uniform float uTime, uExp, uGore, uFill; uniform vec3 uHM, uHL, uHF, uFl, uMoonC, uSun, uView; uniform sampler2D uNoise, uRelief; ${LIGHT_GLSL} ${o.fHead || ''}
void main() {
  vec3 N = normalize(vN), C = vC; if (!gl_FrontFacing) N = -N; float k = floor(vK.x + .5), ao = vK.y; vec3 g3 = abs(vR); vec2 u = g3.x > g3.y && g3.x > g3.z ? vO.zy : g3.y > g3.z ? vO.xz : vO.xy; float gl = .12, sp = 24., soft = 0.;
  if (k == ${GLOW}.) { gl_FragColor = vec4(C, 1.); return; }
  vec3 r = texture2D(uRelief, k == ${WOOD}. ? u * vec2(5., .7) : k == ${HAIR}. ? u * vec2(6., 1.1) : k == ${CLOTH}. ? u * 1.5 : u * 2.2).rgb; vec2 s2 = (r.rg - .5) * (k == ${CLOTH}. ? 1.15 : k == ${SKINK}. ? .45 : k == ${METAL}. ? .25 : .8); vec3 tg = normalize(cross(N, vec3(.13, .2, 1.))), bt = cross(N, tg); N = normalize(N + (tg * s2.x + bt * s2.y));
  if (k == ${CLOTH}.) { C *= .72 + .56 * r.b; soft = .5; gl = .04; sp = 8.; } else if (k == ${WOOD}.) { C *= .6 + .8 * r.b; gl = .16; } else if (k == ${HAIR}.) { C *= .55 + .9 * r.b; gl = .2; sp = 18.; } else if (k == ${METAL}.) { gl = 1.5; sp = 46.; } else if (k == ${BONE}.) { gl = .5; sp = 40.; C *= .8 + .4 * r.b; } else if (k == ${WET}.) { gl = 1.5; sp = 70.; } else { C *= .9 + .2 * r.b; gl = .2; sp = 20.; }
  ${o.fColor || ''}
  float sh = shade_(vP + N * .03, .0016, 1.), up = N.y * .5 + .5; vec3 V_ = uView;
  float md = max(dot(N, uSun), 0.); vec3 Lm = uHM * uMoonC * vE.x * uFl.x; vec3 Lw = uHL * vE.y * uFl.y + uHF * vE.z * uFl.z; float wd = max(dot(N, vD) * .7 + .3, 0.);
  vec3 L = uFill * (Lm * (.5 * (.45 + .55 * up) * ao + .85 * md * sh) + Lw * ((.34 * (.4 + .6 * up) * ao) + 1.25 * wd * wd * mix(.55, 1., ao)) + (uHM * .02 + uHL * .035) * ao);
  vec3 S = Lm * pow(max(dot(N, normalize(uSun + V_)), 0.), sp) * sh + Lw * pow(max(dot(N, normalize(vD + V_)), 0.), sp) * 1.3;
  for (int i = 0; i < 4; i++) { vec3 d = uPL[i].xyz - vP; float q = dot(d, d); vec3 e = uHF * uPL[i].w * 1.35 / (1.8 + q * .9); d /= sqrt(q + .001); L += e * max(dot(N, d) * .75 + .25, 0.) * mix(.6, 1., ao); S += e * pow(max(dot(N, normalize(d + V_)), 0.), sp); }
  float rim = pow(1. - max(dot(N, V_), 0.), 3.) * (.25 + .75 * ao); vec3 c = C * L; if (k == ${SKINK}.) c += C * vec3(.5, .1, .05) * Lw * (1. - wd) * .35;
  if (k == ${METAL}.) c = C * L * .45 + C * (Lm * 1.1 * smoothstep(-.1, .8, N.y - N.x * .4) + Lw * smoothstep(-.2, .9, dot(N, vD))) * .9;
  c += S * gl * mix(vec3(1.), C * 1.6, k == ${METAL}. ? .8 : 0.) + (Lm * .75 + Lw * .55) * rim * (.12 + C * (.5 + soft));
  gl_FragColor = vec4(aces(c * uExp) * 1.02, 1.); }` });
}
const M = {};
function makeMaterials() {
  U.uNoise.value = TX.noise; U.uRelief.value = TX.relief; U.uSplat.value = TX.splat; U.uSh.value = TX.none; U.uDecal.value = TX.none; U.uKM.value = TX.none;
  const SOAK = (a, b, q = 1.1) => `{ vec2 q_ = vO.xy * float(${q}) + vO.z * .7; float n_ = texture2D(uNoise, mat2(.8, .6, -.6, .8) * q_).g * .6 + texture2D(uNoise, mat2(.33, -.94, .94, .33) * q_ * .83 + .37).b * .4; float b_ = smoothstep(1. - ${a}, 1.09 - ${a}, n_ + .25); C = mix(C, vec3(.3, .004, .008), b_ * ${b}); gl = mix(gl, 1.1, b_); sp = mix(sp, 60., b_); }`;
  M.figure = live({ side: T.DoubleSide }); M.metal = M.figure; M.bloody = live({ side: T.DoubleSide, fColor: SOAK('.3', '.95', 2.3) }); M.skin = live({ fColor: SOAK('uGore * .8', '.95') });
  M.sack = live({ side: T.DoubleSide, vBody: `{ vec3 q_ = position * 3.4; float k_ = sin(q_.x * 1.7 + uTime * 5.1) * sin(q_.y * 2.1 - uTime * 4.3) * sin(q_.z * 1.9 + uTime * 3.7); p += n * (k_ * .13 * uSack + sin(q_.y * 5. + q_.x * 3.) * .012); }`, fColor: `{ vec2 w_ = vec2(atan(vO.z, vO.x) * 13., vO.y * 26.); float t_ = .82 + .18 * sin(w_.x * 6.28) * sin(w_.y * 3.14); C *= t_; }` });
  // Fur is drawn as stacked shells, each a little further out with fewer strands left
  M.fur = live({ shells: 1, uniforms: { uShells: { value: FUR_SHELLS }, uFurTex: { value: TX.fur } }, vHead: 'attribute float aFur; attribute vec2 aFuv; varying vec2 vFuv; uniform float uShells;', fHead: 'uniform sampler2D uFurTex; varying vec2 vFuv;', vBody: `
  vSh = (float(gl_InstanceID) + 1.) / uShells; vFuv = aFuv; { float l_ = aFur * vSh; vec3 g_ = transpose(mat3(modelMatrix)) * (uGust + vec3(0., -1.25, 0.)); p += n * l_ * .92 + g_ * l_ * vSh * .62; }`, fColor: `
  { float f_ = texture2D(uFurTex, vFuv).r; if (f_ < vSh * .9 + .06) discard; C = vC * mix(.2, 1.75, pow(vSh, 1.3) * (.55 + .45 * f_)); ao *= .35 + .65 * vSh; gl = .3 * vSh; sp = 14.; float n_ = texture2D(uNoise, vO.xy * .9 + vO.z).g; float b_ = smoothstep(1. - uGore * .7, 1.2 - uGore * .7, n_ + .2); C = mix(C, vec3(.2, .003, .006), b_ * .85); gl += b_ * .7; }` });
}
const FUR_SHELLS = PHONE ? 13 : 18;

/* ---------- Shape building ---------- */
const _v = V(), _n = V(), _q = new T.Quaternion(), _e = new T.Euler(), _s = V(1, 1, 1), _m = new T.Matrix4(), _c = new T.Color(), _nm = new T.Matrix3();
function mat4(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { return new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz)); }
const MATK = { skin: SKINK, cloth: CLOTH, wood: WOOD, planks: WOOD, metal: METAL, glow: GLOW, figure: CLOTH, wool: CLOTH }, KMAP = {}; // colour decides the stuff unless told otherwise
for (const [k, l] of [[METAL, [0x9aa0ab, 0xb5bac4, 0x7d8088, 0xe0b45c, 0xd9a441, 0xd19c3c, 0x5a5e68, 0xe2e8f0, 0x4a4644, 0xc9973c]], [WOOD, [0x8a6240, 0x6b4a30, 0x1c1614, 0x2a1d16, 0x6f5a42, 0x5b4330, 0x75573e, 0x4a3324, 0x40352a, 0x1d1a1c, 0x8c4a36]], [BONE, [0xf1e6cc, 0xd9cbb0, 0xf3e6d0]], [WET, [0x17120f, 0x1a1512, 0x120a08, 0xc01822, 0x8e0a10, 0xc4323a, 0xfdf6ea]], [HAIR, [0x3a2618, 0x8a8078, 0x6b4526, 0xb48a4a, 0xd8d4cc, 0x9c5a2a]]]) for (const c of l) KMAP[c] = k;
class Batch {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; this.i = []; }
  add(mat, geo, m, colour = 0xffffff, o = {}) {
    const P = geo.attributes.position, N = geo.attributes.normal, base = this.p.length / 3; _nm.getNormalMatrix(m || _m.identity()); let k = 1; if (Array.isArray(colour)) { k = colour[1]; colour = colour[0]; } const kind = o.k !== undefined ? o.k : mat === 'glow' ? GLOW : KMAP[colour] !== undefined ? KMAP[colour] : MATK[mat] || 0; _c.set(colour); const r = _c.r * k, g = _c.g * k, b = _c.b * k;
    for (let i = 0; i < P.count; i++) { const px = P.getX(i), py = P.getY(i), pz = P.getZ(i); _v.set(px, py, pz); if (m) _v.applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z); _n.set(N.getX(i), N.getY(i), N.getZ(i)); if (m) _n.applyMatrix3(_nm); _n.normalize(); this.n.push(_n.x, _n.y, _n.z); const s = o.shade ? o.shade(px, py, pz) : 1; this.c.push(r * s, g * s, b * s); this.k.push(kind, 1); }
    if (geo.index) for (let i = 0, I = geo.index; i < I.count; i++) this.i.push(base + I.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(base + i); geo.dispose(); return this;
  }
  geo() { const g = new T.BufferGeometry(), f = (a, n) => new T.Float32BufferAttribute(a, n); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aK', f(this.k, 2)); g.setIndex(this.i); return g; }
  build(parent, mat = M.figure) { const m = new T.Mesh(this.geo(), mat); m.castShadow = true; parent.add(m); return m; }
}
/* How sheltered is each point? Fill a coarse grid with the figure, then look around from every vertex. */
const DIRS = Array.from({ length: 22 }, (_, i) => { const y = 1 - (i + .5) / 22, a = i * 2.39996, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r]; });
function bakeAO(list, cell = .05, k = .95) {
  const pts = [], set = new Set(), key = (x, y, z) => (Math.floor(x / cell) + 512) * 1048576 + (Math.floor(y / cell) + 512) * 1024 + Math.floor(z / cell) + 512; for (const { g, m } of list) { const P = g.attributes.position, N = g.attributes.normal, a = new Float32Array(P.count * 6); _nm.getNormalMatrix(m); for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i).applyMatrix4(m); _n.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize(); a.set([_v.x, _v.y, _v.z, _n.x, _n.y, _n.z], i * 6); set.add(key(_v.x - _n.x * cell * .5, _v.y - _n.y * cell * .5, _v.z - _n.z * cell * .5)); } pts.push(a); }
  list.forEach(({ g }, j) => { const a = pts[j], K = g.attributes.aK; for (let i = 0; i < K.count; i++) { const x = a[i * 6], y = a[i * 6 + 1], z = a[i * 6 + 2], nx = a[i * 6 + 3], ny = a[i * 6 + 4], nz = a[i * 6 + 5]; let tx = Math.abs(nx) > .8 ? 0 : 1, ty = Math.abs(nx) > .8 ? 1 : 0, tz = 0, d = tx * nx + ty * ny; tx -= nx * d; ty -= ny * d; tz -= nz * d; const l = Math.hypot(tx, ty, tz); tx /= l; ty /= l; tz /= l; const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx; let o = 0; for (const [u, v, w] of DIRS) { const ex = tx * u + nx * v + bx * w, ey = ty * u + ny * v + by * w, ez = tz * u + nz * v + bz * w; for (const s of [2.1, 3.4, 5]) if (set.has(key(x + ex * cell * s, y + ey * cell * s, z + ez * cell * s))) { o += s < 3 ? 1 : s < 4 ? .75 : .5; break; } } K.setY(i, clamp(1 - o / DIRS.length * k * 1.5, .12, 1)); } });
}
// Box with softened edges. j wobbles it so nothing looks machine-made.
function rbox(w, h, d, r = .04, j = 0) {
  r = Math.min(r, w * .48, h * .48, d * .48); const k_ = Math.max(w, h, d) < .13 ? 1 : 3, g = new T.BoxGeometry(1, 1, 1, k_, k_, k_), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2];
  for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)], o = [0, 0, 0]; for (let a = 0; a < 3; a++) { const s = q[a]; const inner = H[a] - r; const pos = Math.abs(s) > .4 ? Math.sign(s) * H[a] : Math.sign(s) * inner; q[a] = pos; o[a] = clamp(pos, -inner, inner); }
    const dx = q[0] - o[0], dy = q[1] - o[1], dz = q[2] - o[2], l = Math.hypot(dx, dy, dz) || 1; p.setXYZ(i, o[0] + dx / l * r + R(-j, j), o[1] + dy / l * r + R(-j, j), o[2] + dz / l * r + R(-j, j)); if (l) n.setXYZ(i, dx / l * .6 + n.getX(i) * .4, dy / l * .6 + n.getY(i) * .4, dz / l * .6 + n.getZ(i) * .4); }
  return g;
}
const DET = PHONE ? .82 : 1, cyl = (r0, r1, h, s = 10, open) => new T.CylinderGeometry(r1, r0, h, Math.max(5, Math.round(s * DET)), 1, !!open);
const ball = (r, s = 10) => new T.SphereGeometry(r, r < .05 ? Math.max(5, Math.round(s * .85 * DET)) : Math.round(s * 1.3 * DET), r < .05 ? Math.max(4, s * .6 * DET | 0) : Math.max(6, s * .85 * DET | 0));
const cone = (r, h, s = 10) => new T.ConeGeometry(r, h, Math.max(5, Math.round(s * 1.1 * DET)), 1);
// A turned shape. The outline is smoothed first, so nothing looks faceted.
function lathe(pts, s = 14) { const q = (pts[0][1] > pts[pts.length - 1][1] ? pts.slice().reverse() : pts).map(p => V(Math.max(p[0], .0001), p[1], 0)); const c = q.length > 2 ? new T.CatmullRomCurve3(q, false, 'catmullrom', .35).getPoints(Math.round(q.length * 2 * DET)) : q; return new T.LatheGeometry(c.map(p => new T.Vector2(Math.max(p.x, .0001), p.y)), Math.round(s * 1.25 * DET)); }
function tube(pts, rad, seg = 14, rs = 7, ridge = 0) { // rad: number or t => radius
  const c = new T.CatmullRomCurve3(pts), g = new T.TubeGeometry(c, seg, 1, rs, false), p = g.attributes.position;
  for (let i = 0; i <= seg; i++) { const t = i / seg, o = c.getPointAt(t), r = (typeof rad === 'function' ? rad(t) : rad) * (1 + (ridge ? ridge * Math.max(0, Math.sin(i * 2.1)) : 0)); for (let k = 0; k <= rs; k++) { const j = i * (rs + 1) + k; _v.fromBufferAttribute(p, j).sub(o).multiplyScalar(r).add(o); p.setXYZ(j, _v.x, _v.y, _v.z); } }
  g.computeVertexNormals(); return g;
}
// A pillow of settled snow, w by d, sitting on y = 0 and drooping past its edges
function snowPad(w, d, t = .2, droop = .1, nx = 10, nz = 8) {
  const g = new T.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position, sx = R(99), sz = R(99);
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) * 2, eu = 1 - Math.pow(Math.abs(u), 5), ev = 1 - Math.pow(Math.abs(v), 5), e = Math.min(eu, ev), x = u * w / 2, z = v * d / 2, n = fbm(x * .9 + sx, z * .9 + sz, 3);
    let y = t * Math.pow(Math.max(e, 0), .42) * (.62 + n * .85); if (e < .02) y = -droop * (.4 + n); const out = 1 + (e < .02 ? .02 : 0); p.setXYZ(i, x * out + (n - .5) * .06, y, z * out + (n - .5) * .06); }
  const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a; } g.computeVertexNormals(); return g;
}
function mound(r, h, s = 14) { const g = new T.SphereGeometry(1, s, 8, 0, TAU, 0, Math.PI / 2), p = g.attributes.position, o = R(99); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = fbm(x * 1.6 + o, z * 1.6 + o, 3); p.setXYZ(i, x * r * (.8 + n * .4), y * h * (.7 + n * .6), z * r * (.8 + n * .4)); } g.computeVertexNormals(); return g; }
