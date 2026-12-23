/* ---------- 1. Helpers, painted textures, materials ---------- */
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
  TX.wood = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = grey(205); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) { const x = R(w), l = R(40, 240), y = R(-40, h); g.strokeStyle = grey(R(90, 245), R(.06, .3)); g.lineWidth = R(.5, 2.4); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + R(-4, 4), y + l * .3, x + R(-4, 4), y + l * .6, x + R(-3, 3), y + l); g.stroke(); }
    for (let i = 0; i < 7; i++) { const x = R(w), y = R(h), r = R(3, 8); for (let k = 5; k > 0; k--) { g.strokeStyle = grey(70 + k * 18, .35); g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, r * k * .32, r * k * .55, 0, 0, TAU); g.stroke(); } }
  });
  TX.planks = canvasTex(512, 512, (g, w, h) => {
    const n = 8; for (let i = 0; i < n; i++) { const x = i * w / n, v = R(170, 225); g.fillStyle = grey(v); g.fillRect(x, 0, w / n, h);
      for (let k = 0; k < 90; k++) { const px = x + R(w / n), l = R(30, 260), y = R(-30, h); g.strokeStyle = grey(R(80, 240), R(.05, .24)); g.lineWidth = R(.5, 2); g.beginPath(); g.moveTo(px, y); g.lineTo(px + R(-2, 2), y + l); g.stroke(); }
      g.fillStyle = grey(28, .9); g.fillRect(x, 0, 3, h); g.fillStyle = grey(255, .2); g.fillRect(x + 3, 0, 2, h);
      const cut = R(h); g.fillStyle = grey(30, .85); g.fillRect(x, cut, w / n, 3); g.fillStyle = grey(20, .8); for (const d of [-10, 12]) for (const e of [.25, .75]) { g.beginPath(); g.arc(x + w / n * e, cut + d, 2.2, 0, TAU); g.fill(); } }
  });
  TX.plaster = canvasTex(256, 256, (g, w, h) => {
    pixels(g, w, h, (x, y) => { const v = 196 + fbm(x * .035, y * .035, 4) * 62 + (hash2(x, y) - .5) * 14; return [v, v, v]; });
    for (let i = 0; i < 110; i++) { g.strokeStyle = grey(R(150, 255), .1); g.lineWidth = R(3, 9); g.lineCap = 'round'; const x = R(w), y = R(h), a = R(-.5, .5); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * R(14, 50), y + Math.sin(a) * 26); g.stroke(); }
  });
  TX.stone = canvasTex(256, 256, (g, w, h) => pixels(g, w, h, (x, y) => { const v = 130 + fbm(x * .06, y * .06, 5) * 130 + (hash2(x, y) - .5) * 26; return [v, v, v]; }));
  TX.cloth = canvasTex(64, 64, (g, w, h) => pixels(g, w, h, (x, y) => { const v = 205 + ((x >> 1) + (y >> 1) & 1) * 32 + (hash2(x, y) - .5) * 40 + (x % 4 === 0) * -26 + (y % 4 === 0) * -26; return [v, v, v]; }));
  TX.noise = canvasTex(256, 256, (g, w, h) => pixels(g, w, h, (x, y) => [hash2(x, y) * 255, fbmTile(x, y, 8) * 255, fbmTile(x + 91, y + 37, 16) * 255, 255]), { data: true });
  TX.fur = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2300; i++) { const x = R(w), y = R(h), r = R(1.6, 3.3), v = R(90, 255); for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { g.fillStyle = grey(v); g.beginPath(); g.ellipse(x + ox, y + oy, r * .8, r * 1.5, 0, 0, TAU); g.fill(); } } }, { data: true });
  // A fir sprig with snow lying along it: the garlands, wreaths and every tree are made of these.
  TX.fir = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.lineCap = 'round';
    const branch = (x0, y0, x1, y1, len, snow) => {
      g.strokeStyle = '#3b2a1c'; g.lineWidth = 5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      const n = 60, a = Math.atan2(y1 - y0, x1 - x0);
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const t = i / n, x = mix(x0, x1, t), y = mix(y0, y1, t), l = len * (1 - t * .55) * R(.7, 1.1), b = a + s * R(.55, 1.05); const c = R(); g.strokeStyle = `rgb(${18 + c * 40 | 0},${62 + c * 72 | 0},${44 + c * 40 | 0})`; g.lineWidth = R(2, 4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke(); }
      if (snow) for (let i = 0; i < 20; i++) { const t = R(.1, 1), x = mix(x0, x1, t) + R(-len, len) * .4 * (1 - t * .5), y = mix(y0, y1, t) + R(-len, len) * .32 * (1 - t * .5); g.fillStyle = `rgba(${225 + R(25) | 0},${235 + R(18) | 0},252,.95)`; g.beginPath(); g.ellipse(x, y, R(3, 7.5), R(2, 4.5), a + R(-.6, .6), 0, TAU); g.fill(); }
    };
    // left half has snow, right half is plain (for indoors)
    for (const [ox, sn] of [[0, 1], [128, 0]]) { g.save(); g.beginPath(); g.rect(ox, 0, 128, 256); g.clip(); g.translate(ox, 0);
      branch(64, 250, 22, 128, 34, sn); branch(64, 250, 106, 128, 34, sn); branch(64, 180, 26, 74, 30, sn); branch(64, 180, 102, 74, 30, sn); branch(64, 255, 64, 12, 42, sn); g.restore(); }
  }, { clamp: true });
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
  TX.pane = canvasTex(256, 256, (g, w, h) => {
    const q = g.createRadialGradient(120, 160, 10, 128, 128, 190); q.addColorStop(0, '#fff3c4'); q.addColorStop(.35, '#ffc55c'); q.addColorStop(.8, '#e8802a'); q.addColorStop(1, '#a34714'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(90,30,8,.55)'; g.fillRect(0, 196, w, 60); g.beginPath(); g.moveTo(170, 200); g.lineTo(196, 92); g.lineTo(222, 200); g.fill(); g.beginPath(); g.ellipse(62, 180, 17, 24, 0, 0, TAU); g.arc(62, 146, 13, 0, TAU); g.fill();
    for (const s of [0, 1]) { g.save(); if (s) { g.translate(w, 0); g.scale(-1, 1); } const c = g.createLinearGradient(0, 0, 80, 0); c.addColorStop(0, 'rgba(120,28,14,.92)'); c.addColorStop(1, 'rgba(180,60,24,.55)'); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.lineTo(98, 0); g.quadraticCurveTo(86, 110, 30, 150); g.lineTo(36, 256); g.lineTo(0, 256); g.fill(); g.restore(); }
    const f = g.createLinearGradient(0, h, 0, h - 60); f.addColorStop(0, 'rgba(235,244,255,.55)'); f.addColorStop(1, 'rgba(235,244,255,0)'); g.fillStyle = f; g.fillRect(0, h - 60, w, 60);
  }, { clamp: true });
  TX.quilt = canvasTex(256, 256, (g, w) => { const cs = ['#8c2227', '#e9dfc6', '#27503f', '#b98435', '#2d4470']; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = cs[(x * 2 + y * 3) % 5]; g.fillRect(x * 64, y * 64, 64, 64); g.fillStyle = cs[(x + y * 2 + 2) % 5]; g.beginPath(); g.moveTo(x * 64 + 32, y * 64 + 8); g.lineTo(x * 64 + 56, y * 64 + 32); g.lineTo(x * 64 + 32, y * 64 + 56); g.lineTo(x * 64 + 8, y * 64 + 32); g.fill(); g.strokeStyle = 'rgba(255,250,235,.5)'; g.setLineDash([4, 4]); g.strokeRect(x * 64 + 3, y * 64 + 3, 58, 58); } });
  TX.rug = canvasTex(256, 256, (g, w) => { g.fillStyle = '#6d151b'; g.fillRect(0, 0, w, w); g.lineWidth = 7; for (const [i, c] of [[10, '#d7b26a'], [24, '#1f3f38'], [38, '#d7b26a']]) { g.strokeStyle = c; g.strokeRect(i, i, w - 2 * i, w - 2 * i); } g.fillStyle = '#d7b26a'; for (let k = 0; k < 8; k++) { g.save(); g.translate(128, 128); g.rotate(k * TAU / 8); g.beginPath(); g.ellipse(0, -40, 9, 30, 0, 0, TAU); g.fill(); g.restore(); } g.fillStyle = '#1f3f38'; g.beginPath(); g.arc(128, 128, 20, 0, TAU); g.fill(); pixelsNoise(g, w, 18); });
}
function pixelsNoise(g, w, a) { const d = g.getImageData(0, 0, w, w), p = d.data; for (let i = 0; i < p.length; i += 4) { const n = (rnd() - .5) * a * 2; p[i] += n; p[i + 1] += n; p[i + 2] += n; } g.putImageData(d, 0, 0); }
function fbmTile(x, y, f) { // tiling noise over 256 pixels
  let s = 0, a = .5; for (let o = 0; o < 4; o++) { const c = 256 / f, u = x / c, v = y / c, xi = Math.floor(u), yi = Math.floor(v), q = u - xi, r = v - yi, i = q * q * (3 - 2 * q), j = r * r * (3 - 2 * r), H = (X, Y) => hash2((X % f + f) % f + o * 131, (Y % f + f) % f); s += a * mix(mix(H(xi, yi), H(xi + 1, yi), i), mix(H(xi, yi + 1), H(xi + 1, yi + 1), i), j); f *= 2; a *= .5; } return s;
}

/* Shared shader values. Every painted material reads these. */
const U = {
  uTime: { value: 0 }, uFocus: { value: V() }, uLF: { value: null }, uLFOn: { value: 1 }, uWarm: { value: new T.Color(1, .47, .16) },
  uHaze: { value: new T.Color(.05, .1, .22) }, uHazeOn: { value: 1 }, uSeen: { value: new T.Vector4(0, 0, 0, 0) }, uSnowOn: { value: 1 },
  uDecal: { value: null }, uRect: { value: new T.Vector4(0, 0, 1, 1) }, uTx: { value: 1 / 2048 }, uNoise: { value: null }, uSplat: { value: null },
  uGust: { value: V() }, uSack: { value: 0 }, uGore: { value: 0 }, uRim: { value: new T.Color(.2, .32, .6) }
};
const WORLD = { x0: -34, z0: -34, w: 68, d: 62 };

/* Adds snow dust, baked firelight, haze, blood and see-through to a standard material. */
function painted(m, o = {}) {
  m.customProgramCacheKey = () => 'p' + JSON.stringify(o);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vWP; varying vec3 vWN; varying float vSh; uniform float uTime, uSack; uniform vec3 uGust; ${o.vHead || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vSh = 0.; ${o.vBody || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
vec4 wp_ = vec4(transformed, 1.); vec3 wn_ = objectNormal;
#ifdef USE_INSTANCING
wp_ = instanceMatrix * wp_; wn_ = mat3(instanceMatrix) * wn_;
#endif
wp_ = modelMatrix * wp_; vWP = wp_.xyz; vWN = normalize(mat3(modelMatrix) * wn_);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP; varying vec3 vWN; varying float vSh;
uniform float uTime, uLFOn, uHazeOn, uSnowOn, uTx, uGore; uniform vec3 uFocus, uWarm, uHaze, uRim; uniform vec4 uSeen, uRect; uniform sampler2D uLF, uDecal, uNoise, uSplat;
float wetness = 0.; ${o.fHead || ''}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
${o.see ? `if (uSeen.z > 0. && -vWP.z + uFocus.z < -.6 && vWP.y > .9) { float r_ = length((gl_FragCoord.xy - uSeen.xy) * vec2(1., .82)) / uSeen.z; float d_ = texture2D(uNoise, gl_FragCoord.xy / 256.).r; if (r_ < .72 + d_ * .4) discard; }` : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
${o.snow ? `{ float n_ = texture2D(uNoise, vWP.xz * .22 + vWP.y * .05).g; float s_ = smoothstep(.5, .74, vWN.y + (n_ - .5) * .55) * uSnowOn; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .87, .97), s_ * ${o.snow.toFixed(2)}); }` : ''}
${o.fColor || ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, .16, wetness);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
${o.fNormal || ''}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{ // firelight from windows, lanterns and candles, baked into one small map
  vec4 lf_ = texture2D(uLF, (vWP.xz - vec2(${WORLD.x0.toFixed(1)}, ${WORLD.z0.toFixed(1)})) / vec2(${WORLD.w.toFixed(1)}, ${WORLD.d.toFixed(1)}));
  vec3 to_ = normalize(vec3((lf_.g - .5) * 2., .42, (lf_.b - .5) * 2.) + vec3(0., 0., .001));
  float fl_ = .9 + .1 * sin(uTime * 7. + vWP.x * .7) * sin(uTime * 4.3 + vWP.z * .6);
  float am_ = lf_.r * lf_.r * 5.2 * uLFOn * fl_ * exp(-max(vWP.y - .8, 0.) * .36);
  reflectedLight.directDiffuse += uWarm * am_ * material.diffuseColor * (.28 + .72 * max(dot(normalize(vWN), to_), 0.)); }`)
      .replace('#include <opaque_fragment>', `
{ vec3 vd_ = normalize(cameraPosition - vWP); float rim_ = pow(1. - max(dot(normalize(vWN), vd_), 0.), 3.); outgoingLight += uRim * rim_ * ${(o.rim === undefined ? .25 : o.rim).toFixed(2)} * (.3 + diffuseColor.rgb);
  float hz_ = uHazeOn * (smoothstep(9., 44., length(vWP.xz - uFocus.xz)) * .8 + .12 * smoothstep(2.5, 0., vWP.y) * smoothstep(5., 20., length(vWP.xz - uFocus.xz))); outgoingLight = mix(outgoingLight, uHaze * (1. + am2_() ), hz_); }
#include <opaque_fragment>`)
      .replace('void main() {', `float am2_() { float r_ = texture2D(uLF, (vWP.xz - vec2(${WORLD.x0.toFixed(1)}, ${WORLD.z0.toFixed(1)})) / vec2(${WORLD.w.toFixed(1)}, ${WORLD.d.toFixed(1)})).r; return r_ * 1.6; }
void main() {`);
  };
  return m;
}

const GROUND_COLOR = `
{ vec2 du_ = (vWP.xz - uRect.xy) * uRect.zw; vec4 dc_ = texture2D(uDecal, du_);
  float n_ = texture2D(uNoise, vWP.xz * .9).g, n2_ = texture2D(uNoise, vWP.xz * 3.1).b;
  diffuseColor.rgb *= mix(vec3(1.), FOOT, dc_.g * .8);
  float b_ = smoothstep(.12, .3, dc_.r + (n_ - .5) * .16 + (n2_ - .5) * .08);
  vec3 bc_ = mix(vec3(.62, .012, .016), vec3(.2, .002, .006), smoothstep(.35, 1., dc_.r + (n_ - .5) * .3));
  diffuseColor.rgb = mix(diffuseColor.rgb, bc_, b_ * .97); wetness = b_ * .9; }`;
const GROUND_NORMAL = `
{ vec2 du_ = (vWP.xz - uRect.xy) * uRect.zw; float gx_ = texture2D(uDecal, du_ + vec2(uTx, 0.)).g - texture2D(uDecal, du_ - vec2(uTx, 0.)).g, gz_ = texture2D(uDecal, du_ + vec2(0., uTx)).g - texture2D(uDecal, du_ - vec2(0., uTx)).g;
  float bx_ = texture2D(uDecal, du_ + vec2(uTx, 0.)).r - texture2D(uDecal, du_ - vec2(uTx, 0.)).r, bz_ = texture2D(uDecal, du_ + vec2(0., uTx)).r - texture2D(uDecal, du_ - vec2(0., uTx)).r;
  normal = normalize(normal + mat3(viewMatrix) * vec3(gx_ * DEEP - bx_ * .5, 0., gz_ * DEEP - bz_ * .5)); }`;

const M = {};
function makeMaterials() {
  U.uNoise.value = TX.noise; U.uSplat.value = TX.splat;
  const std = (o, p) => painted(new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, ...o }), p);
  M.wood = std({ map: TX.wood, bumpMap: TX.wood, bumpScale: 1.2 }, { snow: .9, see: 1 });
  M.planks = std({ map: TX.planks, bumpMap: TX.planks, bumpScale: 1.6 }, { snow: .9, see: 1 });
  M.plaster = std({ map: TX.plaster, bumpMap: TX.plaster, bumpScale: .8, roughness: .95 }, { snow: 0, see: 1 });
  M.stone = std({ map: TX.stone, bumpMap: TX.stone, bumpScale: 2.2, roughness: .9 }, { snow: .95, see: 1 });
  M.cloth = std({ map: TX.cloth, bumpMap: TX.cloth, bumpScale: .5, roughness: .95 }, { snow: 0 });
  M.matte = std({ roughness: .62 }, { snow: .5, see: 1 });
  M.snow = std({ map: TX.plaster, bumpMap: TX.plaster, bumpScale: .9, roughness: .78 }, { snow: 0, see: 1, rim: .8, fColor: `diffuseColor.rgb *= 1.24; { float g_ = texture2D(uNoise, vWP.xz * 2.7 + vWP.y).r; wetness = step(.985, g_) * .8; }` });
  M.ice = std({ roughness: .08, transparent: true, opacity: .72 }, { snow: 0, see: 1, rim: 2.2 });
  M.metal = std({ roughness: .34, metalness: .85 }, { snow: .3 });
  M.glass = std({ roughness: .1, metalness: .55, envMapIntensity: 2.6 }, { snow: 0, rim: .6 });
  M.fir = std({ map: TX.fir, alphaTest: .42, side: T.DoubleSide, roughness: .9 }, { snow: 0, see: 1, fColor: '' });
  M.quilt = std({ map: TX.quilt, bumpMap: TX.quilt, bumpScale: .8 }, { snow: 0 });
  M.rug = std({ map: TX.rug, roughness: 1 }, { snow: 0, fColor: GROUND_COLOR.replace('FOOT', 'vec3(1.)') });
  M.glow = new T.MeshBasicMaterial({ vertexColors: true });           // vertex colours above 1 bloom
  M.figure = std({ roughness: .52 }, { snow: .55, rim: 1.1 });        // hand-painted figures
  M.skin = std({ roughness: .5 }, { snow: 0, rim: 1.3, fColor: `{ float n_ = texture2D(uNoise, vWP.xy * 1.3 + vWP.z).g; float b_ = smoothstep(1. - uGore * .8, 1.15 - uGore * .8, n_ + .25); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .006, .01), b_); wetness = b_ * .8; }` });
  M.sack = std({ map: TX.cloth, bumpMap: TX.cloth, bumpScale: 1.6, roughness: 1 }, { snow: .5, rim: .9, vBody: `
{ float w_ = uSack; vec3 q_ = position * 3.4; float k_ = sin(q_.x * 1.7 + uTime * 5.1) * sin(q_.y * 2.1 - uTime * 4.3) * sin(q_.z * 1.9 + uTime * 3.7); transformed += objectNormal * (k_ * .13 * w_ + sin(q_.y * 5. + q_.x * 3.) * .012); }` });
  // Fur is drawn as stacked shells, each a little further out with fewer strands left
  M.fur = std({ roughness: .8, side: T.FrontSide }, { snow: .42, rim: 1.5, vHead: 'attribute float aFur; uniform float uShells;', uniforms: { uShells: { value: 14 }, uFurTex: { value: TX.fur } }, fHead: 'uniform sampler2D uFurTex;', vBody: `
vSh = (float(gl_InstanceID) + 1.) / uShells; { float l_ = aFur * vSh; vec3 g_ = transpose(mat3(modelMatrix)) * (uGust + vec3(0., -1.1, 0.)); transformed += objectNormal * l_ + g_ * l_ * vSh * .55; }`, fColor: `
{ float f_ = texture2D(uFurTex, vFurUv).r; if (f_ < vSh * .9 + .06) discard; diffuseColor.rgb *= mix(.22, 1.35, vSh * (.6 + .4 * f_)); float n_ = texture2D(uNoise, vWP.xy * .9 + vWP.z).g; float b_ = smoothstep(1. - uGore * .7, 1.2 - uGore * .7, n_ + .2); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .004, .008), b_ * .85); }` });
  { const old = M.fur.onBeforeCompile; M.fur.onBeforeCompile = s => { old(s); s.vertexShader = s.vertexShader.replace('attribute float aFur;', 'attribute float aFur; attribute vec2 aFuv; varying vec2 vFurUv;').replace('vSh = 0.;', 'vSh = 0.; vFurUv = aFuv;'); s.fragmentShader = s.fragmentShader.replace('uniform sampler2D uFurTex;', 'uniform sampler2D uFurTex; varying vec2 vFurUv;'); }; }
  M.ground = painted(new T.MeshStandardMaterial({ roughness: .82, bumpMap: TX.plaster, bumpScale: 1.4 }), { snow: 0, rim: .5, fHead: 'uniform sampler2D uPaths;', uniforms: { uPaths: { value: null } }, fColor: `
{ vec2 pu_ = (vWP.xz - vec2(${WORLD.x0.toFixed(1)}, ${WORLD.z0.toFixed(1)})) / vec2(${WORLD.w.toFixed(1)}, ${WORLD.d.toFixed(1)}); diffuseColor.rgb = texture2D(uPaths, pu_).rgb;
  float g_ = texture2D(uNoise, vWP.xz * 1.9).r * texture2D(uNoise, vWP.xz * 1.13 + .5).r; float tw_ = step(.9, g_) * (.5 + .5 * sin(uTime * 3. + g_ * 400.)); diffuseColor.rgb += tw_ * .9; }` + GROUND_COLOR.replace('FOOT', 'vec3(.5, .6, .82)'), fNormal: GROUND_NORMAL.replace(/DEEP/g, '1.5') });
  M.floor = std({ map: TX.planks, bumpMap: TX.planks, bumpScale: 2, roughness: .6 }, { snow: 0, rim: .1, fColor: GROUND_COLOR.replace('FOOT', 'vec3(1.)'), fNormal: GROUND_NORMAL.replace(/DEEP/g, '0.') });
}

/* ---------- Shape building: everything static is merged by material ---------- */
const _v = V(), _n = V(), _q = new T.Quaternion(), _e = new T.Euler(), _s = V(1, 1, 1), _m = new T.Matrix4(), _c = new T.Color(), _nm = new T.Matrix3();
function mat4(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { return new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz)); }
const UVS = { wood: .55, planks: .32, plaster: .3, stone: .5, cloth: 2.4, snow: .22, quilt: .5, floor: .26 };
class Batch {
  constructor() { this.b = {}; this.top = new T.Matrix4(); }
  // geo is consumed. colour: hex, or [hex, brightness]. m: a Matrix4 relative to this.top
  add(mat, geo, m, colour = 0xffffff, o = {}) {
    const b = this.b[mat] || (this.b[mat] = { p: [], n: [], u: [], c: [], i: [], f: [] });
    const P = geo.attributes.position, N = geo.attributes.normal, UV = geo.attributes.uv, base = b.p.length / 3;
    const M4 = m ? _m.multiplyMatrices(this.top, m) : _m.copy(this.top); _nm.getNormalMatrix(M4);
    let k = 1; if (Array.isArray(colour)) { k = colour[1]; colour = colour[0]; }
    _c.set(colour); if (!o.exact) k *= R(.9, 1.1);
    const r = _c.r * k, g = _c.g * k, l = _c.b * k, own = o.uv || !UVS[mat], sc = (o.scale || 1) * (UVS[mat] || 1);
    let ax = 1; if (!own) { geo.computeBoundingBox(); const d = geo.boundingBox.getSize(V()); ax = d.x > d.y && d.x > d.z ? 0 : d.z > d.y ? 2 : 1; }
    const ou = own ? 0 : R(), ov = own ? 0 : R();
    for (let i = 0; i < P.count; i++) {
      const px = P.getX(i), py = P.getY(i), pz = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i);
      _v.set(px, py, pz).applyMatrix4(M4); b.p.push(_v.x, _v.y, _v.z);
      _n.set(nx, ny, nz).applyMatrix3(_nm).normalize(); b.n.push(_n.x, _n.y, _n.z);
      const sh = o.shade ? o.shade(px, py, pz) : 1; b.c.push(r * sh, g * sh, l * sh);
      if (own) b.u.push(UV ? UV.getX(i) : 0, UV ? UV.getY(i) : 0);
      else { const a = Math.abs(nx), d = Math.abs(ny), e = Math.abs(nz); let u, v; if (a >= d && a >= e) { u = ax === 2 ? py : pz; v = ax === 2 ? pz : py; } else if (d >= e) { u = ax === 0 ? pz : px; v = ax === 0 ? px : pz; } else { u = ax === 0 ? py : px; v = ax === 0 ? px : py; } b.u.push(u * sc + ou, v * sc + ov); }
    }
    if (geo.index) for (let i = 0, I = geo.index; i < I.count; i++) b.i.push(base + I.getX(i)); else for (let i = 0; i < P.count; i++) b.i.push(base + i);
    geo.dispose(); return this;
  }
  build(parent, o = {}) {
    const out = {};
    for (const k in this.b) { const g = this.geo(k), me = new T.Mesh(g, M[k]); me.castShadow = !['glow', 'ice', 'glass', 'rug'].includes(k) && o.cast !== false; me.receiveShadow = k !== 'glow'; me.name = k; parent.add(me); out[k] = me; }
    this.b = {}; return out;
  }
  geo(k) { const b = this.b[k], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); return g; }
}
// Box with softened edges. j wobbles it so nothing looks machine-made.
function rbox(w, h, d, r = .04, j = 0) {
  r = Math.min(r, w * .48, h * .48, d * .48); const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2];
  for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)], o = [0, 0, 0]; for (let a = 0; a < 3; a++) { const s = q[a]; const inner = H[a] - r; const pos = Math.abs(s) > .4 ? Math.sign(s) * H[a] : Math.sign(s) * inner; q[a] = pos; o[a] = clamp(pos, -inner, inner); }
    const dx = q[0] - o[0], dy = q[1] - o[1], dz = q[2] - o[2], l = Math.hypot(dx, dy, dz) || 1; p.setXYZ(i, o[0] + dx / l * r + R(-j, j), o[1] + dy / l * r + R(-j, j), o[2] + dz / l * r + R(-j, j)); if (l) n.setXYZ(i, dx / l * .6 + n.getX(i) * .4, dy / l * .6 + n.getY(i) * .4, dz / l * .6 + n.getZ(i) * .4); }
  return g;
}
const cyl = (r0, r1, h, s = 10, open) => new T.CylinderGeometry(r1, r0, h, s, 1, !!open);
const ball = (r, s = 10) => new T.SphereGeometry(r, s, Math.max(6, s * .7 | 0));
const cone = (r, h, s = 10) => new T.ConeGeometry(r, h, s);
const lathe = (pts, s = 14) => new T.LatheGeometry((pts[0][1] > pts[pts.length - 1][1] ? pts.slice().reverse() : pts).map(p => new T.Vector2(Math.max(p[0], .0001), p[1])), s);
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
