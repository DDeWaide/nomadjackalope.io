/* ---------- 1. Helpers, tuning, painted textures, materials ---------- */
const T = THREE, TAU = Math.PI * 2;

/* Every number worth tuning lives here. */
const TUNE = {
  sledLogs: 8, sleighLogs: 48, deerNeeded: 8, mushNeed: 12, giftNeed: 12, giftAll: 18,   // what Act 1 asks for: all four, or the sleigh stays down
  chops: 5, chopTime: .56, logsPerTree: 4, carryBack: 4, carrySled: 16,
  run: 5.4, creep: 2.0, boostRun: 6.9, boostTime: 14,            // speeds are units a second; he is 1.8 tall
  mushEvery: 10, mushMax: 4, mushGrow: 9,                         // seconds between mushrooms, most at once, seconds from button to open cap
  rideAfter: 1.0, ride: 8.6,                                      // seconds of straight running before he jumps on the sled, and how fast it goes
  grazeT: [2.7, 4.3], lookT: [1.5, 2.2], sight: 12, earshot: 10, noticeT: .5, ropeR: 2.6,
  houses: 40, lapTime: 78, laps: 2, latMax: 9.5, hitAlong: 4.2, hitAcross: 3.3, nudge: 1.6
};
/* He changes in four steps, three mushrooms apart. */
const STAGES = [0, 3, 6, 9, 12], STAGE_NAMES = ['Woodsman', 'The Red Coat', 'The White Beard', 'Ho Ho Ho', 'Santa Claus'];
const stage = () => G.mode === 'title' || G.mode === 'boot' ? 0 : ['launch', 'fly', 'moon', 'end'].includes(G.mode) ? 4 : Math.min(4, G.mush / 3 | 0);
const WOOD_ALL = TUNE.sledLogs + TUNE.sleighLogs, CHIMNEYS = TUNE.houses;

const stat = (n, t) => { if (window.njStat) njStat('fliegenpilz/' + n, 'Fliegenpilz: ' + t); };   // counted only on nomadjackalope.io
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const $ = id => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const mix = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
const spring = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 13);
const PHONE = matchMedia('(pointer:coarse)').matches;
const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* rnd is seeded, so the forest is the same every game. MR is for play. */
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
function fbmTile(x, y, f) { // tiling noise over 256 pixels
  let s = 0, a = .5;
  for (let o = 0; o < 4; o++) {
    const c = 256 / f, u = x / c, v = y / c, xi = Math.floor(u), yi = Math.floor(v), q = u - xi, r = v - yi, i = q * q * (3 - 2 * q), j = r * r * (3 - 2 * r);
    const H = (X, Y) => hash2((X % f + f) % f + o * 131, (Y % f + f) % f);
    s += a * mix(mix(H(xi, yi), H(xi + 1, yi), i), mix(H(xi, yi + 1), H(xi + 1, yi + 1), i), j); f *= 2; a *= .5;
  }
  return s;
}

/* ---------- textures, drawn on canvases ---------- */
function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping;
  t.colorSpace = o.data ? T.NoColorSpace : T.SRGBColorSpace; t.anisotropy = 4; return t;
}
const grey = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
const rgb = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
function pixels(g, w, h, fn) {
  const d = g.createImageData(w, h), p = d.data;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const c = fn(x, y); p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; p[i + 3] = c[3] === undefined ? 255 : c[3]; }
  g.putImageData(d, 0, 0);
}
const wrapDraw = (w, h, x, y, r, fn) => { for (const ox of [0, -w, w]) for (const oy of [0, -h, h]) if (x + ox > -r && x + ox < w + r && y + oy > -r && y + oy < h + r) fn(x + ox, y + oy); };

const TX = {};
function makeTextures() {
  TX.noise = canvasTex(256, 256, (g, w, h) => pixels(g, w, h, (x, y) => [hash2(x, y) * 255, fbmTile(x, y, 8) * 255, fbmTile(x + 91, y + 37, 16) * 255, 255]), { data: true });
  TX.wood = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = grey(205); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) { const x = R(w), l = R(40, 240), y = R(-40, h); g.strokeStyle = grey(R(90, 245), R(.06, .3)); g.lineWidth = R(.5, 2.4); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + R(-4, 4), y + l * .3, x + R(-4, 4), y + l * .6, x + R(-3, 3), y + l); g.stroke(); }
    for (let i = 0; i < 6; i++) { const x = R(w), y = R(h), r = R(3, 7); for (let k = 5; k > 0; k--) { g.strokeStyle = grey(70 + k * 18, .35); g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, r * k * .32, r * k * .55, 0, 0, TAU); g.stroke(); } }
  });
  // spruce bark: short scales in warm grey-brown
  TX.bark = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = grey(120); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { const x = R(w), y = R(h), a = R(5, 15), b = R(8, 26), v = R(85, 230); wrapDraw(w, h, x, y, 30, (X, Y) => { g.fillStyle = grey(30, .5); g.beginPath(); g.ellipse(X + 1.5, Y + 2.5, a * .5, b * .5, R(-.2, .2), 0, TAU); g.fill(); g.fillStyle = grey(v, .8); g.beginPath(); g.ellipse(X, Y, a * .46, b * .46, 0, 0, TAU); g.fill(); }); }
  });
  // birch bark: chalk white with dark lenticels and a few black scars
  TX.birch = canvasTex(256, 256, (g, w, h) => {
    pixels(g, w, h, (x, y) => { const v = 214 + fbmTile(x, y, 8) * 46 + (hash2(x, y) - .5) * 12; return [v, v * .985, v * .95]; });
    for (let i = 0; i < 150; i++) { const x = R(w), y = R(h), l = R(6, 44); wrapDraw(w, h, x, y, 50, (X, Y) => { g.fillStyle = rgb(52, 42, 36, R(.35, .85)); g.beginPath(); g.ellipse(X, Y, l * .5, R(.7, 2.1), 0, 0, TAU); g.fill(); }); }
    for (let i = 0; i < 9; i++) { const x = R(w), y = R(h), s = R(8, 20); wrapDraw(w, h, x, y, 40, (X, Y) => { g.fillStyle = rgb(30, 24, 22, .92); g.beginPath(); g.moveTo(X - s, Y + s * .3); g.quadraticCurveTo(X, Y - s * 1.3, X + s, Y + s * .3); g.quadraticCurveTo(X, Y - s * .1, X - s, Y + s * .3); g.fill(); }); }
  });
  TX.cloth = canvasTex(64, 64, (g, w, h) => pixels(g, w, h, (x, y) => { const v = 208 + ((x >> 1) + (y >> 1) & 1) * 30 + (hash2(x, y) - .5) * 44 + (x % 4 === 0) * -22 + (y % 4 === 0) * -22; return [v, v, v]; }));
  TX.wool = TX.cloth.clone(); TX.wool.repeat.set(7, 7); TX.wool.needsUpdate = true;
  // hair and beard: long wavy strands. Pelt: short overlapping hairs.
  TX.hair = canvasTex(256, 256, (g, w, h) => { g.fillStyle = grey(150); g.fillRect(0, 0, w, h); g.lineCap = 'round'; for (let i = 0; i < 520; i++) { const x = R(w), v = R(105, 255), k = R(4, 11), f = i % 3 + 1, p = R(TAU); g.strokeStyle = grey(v, R(.35, .85)); g.lineWidth = R(.8, 2.8); for (const o of [-w, 0, w]) { g.beginPath(); for (let y = 0; y <= h; y += 8) g[y ? 'lineTo' : 'moveTo'](x + o + Math.sin(y / h * TAU * f + p) * k, y); g.stroke(); } } });
  TX.pelt = canvasTex(256, 256, (g, w, h) => { g.fillStyle = grey(196); g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const x = R(w), y = R(h), l = R(7, 17), a = R(-2.4, 2.4); wrapDraw(w, h, x, y, 20, (X, Y) => { g.strokeStyle = grey(R(120, 255), R(.3, .7)); g.lineWidth = R(.7, 1.7); g.beginPath(); g.moveTo(X, Y); g.lineTo(X + a, Y + l); g.stroke(); }); } });
  // prints: boot, hoof, runners, soft disc
  TX.print = canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.fillStyle = '#fff'; const at = (x, y, fn) => { g.save(); g.beginPath(); g.rect(x, y, 128, 128); g.clip(); g.translate(x + 64, y + 64); fn(); g.restore(); };
    at(0, 0, () => { g.filter = 'blur(4px)'; g.beginPath(); g.ellipse(0, -18, 19, 32, 0, 0, TAU); g.ellipse(0, 36, 15, 16, 0, 0, TAU); g.fill(); });
    at(128, 0, () => { g.filter = 'blur(3px)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 13, 0, 9, 36, s * .16, 0, TAU); g.fill(); } });
    at(0, 128, () => { g.filter = 'blur(2px)'; g.fillRect(-9, -64, 18, 128); });
    at(128, 128, () => { const q = g.createRadialGradient(0, 0, 4, 0, 0, 60); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(-64, -64, 128, 128); });
  }, { data: true, clamp: true });
}

/* Rendered in Blender from modelled needles, leaves and moss: colour, plus a surface map (the ground's third channel is height). */
const PICS = [['fir', 1, 1], ['fir_n', 0, 1], ['plant', 1, 1], ['plant_n', 0, 1], ['g_leaf', 1, 0], ['g_leaf_n', 0, 0], ['g_moss', 1, 0], ['g_moss_n', 0, 0], ['cloth_n', 0, 0]];
function loadPics(tell) { let k = 0; const L = new T.TextureLoader(); return Promise.all(PICS.map(([n, col, cl]) => new Promise((ok, no) => L.load('a/' + n + '.webp', t => { t.colorSpace = col ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = cl ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.anisotropy = 8; TX[n] = t; tell && tell(++k / PICS.length); ok(); }, undefined, () => no(new Error('A picture did not load. Check the connection and open the page again.')))))); }

/* ---------- shared shader values ---------- */
const U = {
  uTime: { value: 0 }, uTrip: { value: 0 }, uGent: { value: 1 }, uSnow: { value: 0 }, uXmas: { value: 0 }, uFur: { value: 0 }, uFly: { value: 0 },
  uFocus: { value: V() }, uSeen: { value: new T.Vector4() }, uHaze: { value: new T.Color(.4, .3, .2) }, uHazeR: { value: new T.Vector2(14, 46) }, uRim: { value: new T.Color(.5, .4, .2) },
  uLF: { value: null }, uLFr: { value: new T.Vector4(-45, -45, 90, 90) }, uLFOn: { value: 0 }, uWarm: { value: new T.Color(1, .5, .18) },
  uDecal: { value: null }, uRect: { value: new T.Vector4(-45, -45, 1 / 90, 1 / 90) }, uTx: { value: 1 / 2048 }, uNoise: { value: null }, uMask: { value: null }, uLeaf: { value: null }, uLeafN: { value: null }, uMoss: { value: null }, uMossN: { value: null }, uSunD: { value: V(-.6, .6, -.4) }, uSunC: { value: new T.Color(1, .8, .5) },
  uPulse: { value: new T.Vector4(0, 0, 0, 0) }, uBend: { value: new T.Vector2() }
};
const GLSL = `
uniform float uTime, uTrip, uGent, uSnow, uXmas, uFur, uFly, uLFOn, uTx; uniform vec2 uBend, uHazeR; uniform vec3 uFocus, uHaze, uRim, uWarm, uSunD, uSunC; uniform vec4 uSeen, uLFr, uRect, uPulse; uniform sampler2D uNoise, uLF;
/* The colours of the trip are those of Christmas: red, gold, green, gold and round again. Red and green never meet, there is always gold between them, or they would make brown.
   hue() dips a thing into gold light and then into red or green, by how far a is above or below nought. Half red on white would be pink, so what takes colour takes much of it */
vec3 pal(float t){ float x = cos(6.2832 * t); return mix(vec3(1., .55, .10), x > 0. ? vec3(1., .02, .025) : vec3(.015, .50, .07), smoothstep(.08, .62, abs(x))); }
vec3 hue(vec3 c, float a){ float q = abs(a); return mix(c, dot(c, vec3(.3, .59, .11)) * mix(vec3(1.65, .82, .16), a > 0. ? vec3(2., .12, .05) : vec3(.14, 1.12, .24), smoothstep(.16, .40, q)), smoothstep(.14, .56, q) * .74); }
vec4 bend(vec4 m){ float d = m.z * m.z; m.y -= d * uBend.x; m.x += d * uBend.y; return m; }
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
`;
/* burst(): a starburst as Christmas lights throw them, p from -1 to 1: four long rays, four short ones between them, a hot heart and a soft glow */
const SMALL_GLSL = `uniform float uTime, uTrip, uGent, uXmas; uniform vec2 uBend; float burst(vec2 p){ float f = max(1. - length(p), 0.); vec2 q = vec2(p.x + p.y, p.x - p.y) * .7071; f *= f; return f * (.30 + .035 / (abs(p.x) + .022) * step(abs(p.x), .3) + .035 / (abs(p.y) + .022) * step(abs(p.y), .3) + f * (.022 / (abs(q.x) + .022) + .022 / (abs(q.y) + .022))) + f * f * f * .9; } vec3 pal(float t){ float x = cos(6.2832 * t); return mix(vec3(1., .55, .10), x > 0. ? vec3(1., .02, .025) : vec3(.015, .50, .07), smoothstep(.08, .62, abs(x))); } vec4 bend(vec4 m){ float d = m.z * m.z; m.y -= d * uBend.x; m.x += d * uBend.y; return m; }\n`;
const smallU = o => ({ uTime: U.uTime, uTrip: U.uTrip, uGent: U.uGent, uXmas: U.uXmas, uBend: U.uBend, uNoise: U.uNoise, ...o });

/* Turns a plain material into a painted one: snow, candlelight, haze, rim light, the trip, and see-through trees.
   o.snow: how white it goes. o.sway: bends in the wind. o.see: opens a hole over the woodsman. o.grow: decoration that swells with Christmas. */
function painted(m, o = {}) {
  m.customProgramCacheKey = () => 'p' + JSON.stringify(o, (k, v) => k === 'uniforms' ? undefined : v);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vWP, vWN; varying float vK; ${GLSL} ${o.vHead || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vK = 0.; ${o.vBody || ''}`)
      .replace('#include <project_vertex>', `
vec4 wp_ = vec4(transformed, 1.); vec3 wn_ = objectNormal;
#ifdef USE_INSTANCING
wp_ = instanceMatrix * wp_; wn_ = mat3(instanceMatrix) * wn_;
#endif
wp_ = modelMatrix * wp_; wn_ = mat3(modelMatrix) * wn_;
${o.sway ? `{ float h_ = max(position.y, 0.); vec2 id_ = vec2(0.);
#ifdef USE_INSTANCING
id_ = instanceMatrix[3].xz;
#endif
float a_ = (.012 + uTrip * uTrip * .05 * uGent) * h_ * ${o.sway.toFixed(2)}; float p_ = uTime * (.9 + uTrip * .5) + id_.x * .23 + id_.y * .19;
wp_.x += sin(p_) * a_ + sin(p_ * 2.3 + position.y) * a_ * .3; wp_.z += cos(p_ * .8) * a_ * .7; wp_.y += sin(uTime * .8 + length(id_) * .22) * uTrip * uTrip * uGent * h_ * .035; }` : ''}
${o.vWorld || ''}
vWP = wp_.xyz; vWN = normalize(wn_); vec4 mvPosition = bend(viewMatrix * wp_); gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP, vWN; varying float vK; ${GLSL} ${o.fHead || ''}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
float cov_ = 1.; ${o.see ? `if (uSeen.z > 0. && vWP.z > uFocus.z + .45 && vWP.y > uFocus.y + .35) { float r_ = length((gl_FragCoord.xy - uSeen.xy) * vec2(1., .72)) / (uSeen.z * mix(2.5, 1., smoothstep(.38, .86, length(vWP - cameraPosition) / uSeen.w))); cov_ = smoothstep(.55, 1.2, r_); cov_ = mix(${o.leafy ? '0.' : '.0'}, 1., cov_); if (cov_ < .02) discard; }` : ''}`)
      .replace('#include <alphatest_fragment>', `${o.leafy ? `{ float a_ = diffuseColor.a; a_ = (a_ - .42) / max(fwidth(a_), .0001) + .5; if (a_ <= .02) discard; cov_ *= clamp(a_, 0., 1.); }` : ''}
#ifdef USE_ALPHATEST
if (diffuseColor.a < alphaTest) discard;
#endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float snow_ = 0.; ${o.fColor || ''}
${o.snow ? `{ float n_ = texture2D(uNoise, vWP.xz * .21 + vWP.y * .13).g; float u_ = smoothstep(.12, .75, normalize(vWN).y + (n_ - .5) * .5); snow_ = max(snow_, u_ * smoothstep(n_ * .7 + .08, n_ * .7 + .3, uSnow * 1.15) * ${o.snow.toFixed(2)}); }` : ''}
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .87, .97), snow_);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
${o.fNormal || ''}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{ vec4 lf_ = texture2D(uLF, (vWP.xz - uLFr.xy) / uLFr.zw); float fl_ = .92 + .08 * sin(uTime * 5. + vWP.x * .7) * sin(uTime * 3.3 + vWP.z * .6);
reflectedLight.directDiffuse += uWarm * lf_.r * lf_.r * .95 * uLFOn * fl_ * exp(-max(vWP.y - .8, 0.) * .3) * diffuseColor.rgb * (.45 + .55 * abs(normalize(vWN).y));
${o.trans ? `{ vec3 vd2_ = normalize(vWP - cameraPosition); float b_ = pow(clamp(dot(vd2_, uSunD) * .5 + .5, 0., 1.), 3.); reflectedLight.directDiffuse += diffuseColor.rgb * uSunC * (b_ * .9 + .1) * ${o.trans.toFixed(2)} * (1. - snow_ * .8) * smoothstep(-.5, 3., vWP.y - uFocus.y); }` : ''} }`)
      .replace('#include <opaque_fragment>', `
{ vec3 vd_ = normalize(cameraPosition - vWP); vec3 n_ = normalize(vWN); float d_ = length(vWP.xz - uFocus.xz);
  float ph_ = d_ * .045 - uTime * .11 + texture2D(uNoise, vWP.xz * .017).g * 1.6 + vWP.y * .03; vec3 rb_ = pal(ph_);
  float rim_ = pow(1. - abs(dot(n_, vd_)), 3.); outgoingLight += mix(uRim, rb_ * 1.5, uTrip * uTrip * .8 * uGent) * rim_ * ${(o.rim === undefined ? .3 : o.rim).toFixed(2)} * (1. + uTrip * uGent) * (.3 + diffuseColor.rgb);
  ${o.fGlow || ''}
  float l_ = dot(outgoingLight, vec3(.3, .59, .11)); outgoingLight = max(mix(vec3(l_), outgoingLight, 1. + uTrip * ${(o.sat === undefined ? .38 : o.sat).toFixed(2)}), 0.);
  float ht_ = uTrip * uTrip * uGent; outgoingLight = max(hue(outgoingLight, cos(ph_ * 6.2832) * ht_ * ${(o.hue === undefined ? .7 : o.hue).toFixed(2)}), 0.); outgoingLight = mix(outgoingLight, l_ * 1.5 * rb_ + rb_ * .03, ht_ * ${(o.tint === undefined ? .22 : o.tint).toFixed(2)});
  float pr_ = length(vWP.xz - uPulse.xy) - uPulse.z; float pk_ = exp(-pr_ * pr_ * .55) * uPulse.w; outgoingLight = mix(outgoingLight, (l_ * 1.6 + .12) * pal(d_ * .12 + uTime * .2) * 1.7, pk_ * ${(o.wave === undefined ? .75 : o.wave).toFixed(2)});
  float hz_ = smoothstep(uHazeR.x, uHazeR.y, d_) ; vec3 hc_ = mix(uHaze, uHaze * .40 + rb_ * .12, ht_); { float s_ = pow(clamp(dot(-vd_, uSunD) * .5 + .5, 0., 1.), 5.); hc_ += uSunC * s_ * .16; hz_ *= 1. - .35 * smoothstep(1., 9., vWP.y); } outgoingLight = mix(outgoingLight, hc_, hz_ * .92); }
#include <opaque_fragment>
gl_FragColor.a = clamp(cov_ + (ign(gl_FragCoord.xy) - .5) * .24 * step(.001, cov_) * step(cov_, .999), 0., 1.);`);
  };
  if (o.see || o.leafy || o.fur) m.alphaToCoverage = true;
  return m;
}

/* What he has trodden shows in every season: dark earth first, blue hollows in the snow later. */
const GROUND = {
  fHead: `uniform sampler2D uMask, uLeaf, uLeafN, uMoss, uMossN, uDecal; vec4 gn_ = vec4(0.);
float frost(vec2 p){ float v = 0., k = 1.; for (int i = 0; i < 6; i++) { p = abs(p) - .46; p = mat2(.79, .613, -.613, .79) * p * 1.42; v += k * smoothstep(.09, .0, abs(p.y)) * smoothstep(1.6, .1, abs(p.x)); k *= .76; } return v; }`,
  vWorld: `{ float n_ = texture2D(uNoise, wp_.xz * .07).g; wp_.y += uSnow * (.07 + .2 * n_) * GROUNDLIFT; }`,
  fColor: `
{ vec2 mu_ = (vWP.xz - uRect.xy) * uRect.zw; vec4 mk_ = texture2D(uMask, mu_); float pr_ = texture2D(uDecal, mu_).r;
  float n_ = texture2D(uNoise, vWP.xz * .16).g, n2_ = texture2D(uNoise, vWP.xz * .73).b, n3_ = texture2D(uNoise, vWP.xz * .043).g;
  // two copies of each picture, one turned, swapped by patches so the tile never shows
  vec2 a_ = vWP.xz * .25, c_ = vec2(vWP.z, -vWP.x) * .25 + .37; float sw_ = smoothstep(.47, .53, n3_ * .55 + n_ * .45);
  vec3 lf_ = mix(texture2D(uLeaf, a_).rgb, texture2D(uLeaf, c_).rgb, sw_), ms_ = mix(texture2D(uMoss, a_).rgb, texture2D(uMoss, c_).rgb, sw_);
  vec3 l1_ = texture2D(uLeafN, a_).rgb, l2_ = texture2D(uLeafN, c_).rgb, m1_ = texture2D(uMossN, a_).rgb, m2_ = texture2D(uMossN, c_).rgb; l1_.xy = l1_.xy * 2. - 1.; l2_.xy = l2_.xy * 2. - 1.; m1_.xy = m1_.xy * 2. - 1.; m2_.xy = m2_.xy * 2. - 1.;
  vec3 ln_ = mix(l1_, vec3(-l2_.y, l2_.x, l2_.z), sw_), mn_ = mix(m1_, vec3(-m2_.y, m2_.x, m2_.z), sw_);
  float mo_ = smoothstep(.40, .60, mk_.g * .62 + n_ * .5 + (mn_.z - ln_.z) * .22); vec3 b_ = mix(lf_ * (.66 + .62 * n3_), ms_ * (.75 + .6 * n_), mo_); vec3 nn_ = mix(ln_, mn_, mo_);
  float pa_ = smoothstep(.34, .72, mk_.r + (n_ - .5) * .4 - nn_.z * .28); b_ = mix(b_, mix(vec3(.105, .066, .038), vec3(.2, .132, .078), n2_), pa_ * .85); nn_.xy *= 1. - pa_ * .6;
  b_ *= 1. - pr_ * .45; b_ = mix(b_, vec3(.62, .68, .7), smoothstep(.62, .82, mk_.b * .5 + n2_ * .55) * .25 * step(.02, uSnow));
  // snow settles between the leaves first, then over them
  float th_ = n_ * .5 + nn_.z * .34 + n2_ * .14 + mk_.r * .16 + pr_ * .1; float s_ = smoothstep(th_ - .03, th_ + .13, uSnow * 1.42 - .06);
  vec3 sn_ = mix(vec3(.70, .79, .95), vec3(.86, .90, .97), n_); sn_ *= 1. - .07 * smoothstep(.5, .8, n2_); sn_ = mix(sn_, vec3(.42, .53, .80), clamp(pr_ * .8, 0., 1.));
  float g_ = texture2D(uNoise, vWP.xz * 1.9).r * texture2D(uNoise, vWP.xz * 1.13 + .5).r; sn_ += step(.93, g_) * (.5 + .5 * sin(uTime * 2.4 + g_ * 400.)) * .9;
  diffuseColor.rgb = mix(b_, sn_, s_); vK2_ = s_; gn_ = vec4(nn_.xy, nn_.z, s_); }`,
  fNormal: `
{ vec2 mu_ = (vWP.xz - uRect.xy) * uRect.zw; float gx_ = texture2D(uDecal, mu_ + vec2(uTx, 0.)).r - texture2D(uDecal, mu_ - vec2(uTx, 0.)).r, gz_ = texture2D(uDecal, mu_ + vec2(0., uTx)).r - texture2D(uDecal, mu_ - vec2(0., uTx)).r;
  float e_ = .07; float hx_ = texture2D(uNoise, (vWP.xz + vec2(e_, 0.)) * .17).g - texture2D(uNoise, (vWP.xz - vec2(e_, 0.)) * .17).g, hz_ = texture2D(uNoise, (vWP.xz + vec2(0., e_)) * .17).g - texture2D(uNoise, (vWP.xz - vec2(0., e_)) * .17).g; vec2 fz_ = texture2D(uNoise, vWP.xz * .9).gb - texture2D(uNoise, vWP.xz * .9 + .013).gb;
  vec2 q_ = mix(gn_.xy * 1.35, vec2(-hx_, -hz_) * 3.4 + fz_ * 1.1 + gn_.xy * .2, gn_.w); normal = normalize(normal + mat3(viewMatrix) * vec3(q_.x + gx_ * (.6 + uSnow * 1.1), 0., q_.y + gz_ * (.6 + uSnow * 1.1))); }`,
  // from the middle of the trip on, frost draws glowing patterns over the ground
  fGlow: `{ float w_ = smoothstep(.42, .95, uTrip) * uGent * (1. - .9 * uFly); if (w_ > .001) { vec2 q_ = mod(vWP.xz * FROSTSCALE + 1.7, 3.4) - 1.7; float t_ = uTime * .05; q_ = mat2(cos(t_), sin(t_), -sin(t_), cos(t_)) * q_; float f_ = frost(q_ * 1.25); float cr_ = .55 + .45 * sin(length(vWP.xz - uFocus.xz) * .35 - uTime * .7); outgoingLight = mix(outgoingLight, outgoingLight * .72, w_ * .6) + pal(f_ * .22 + ph_ + .1) * f_ * w_ * (.12 + .34 * cr_); } }`
};
const groundOpts = (lift, scale) => ({ rim: .12, tint: .16, hue: .5, fHead: GROUND.fHead + ' float vK2_ = 0.;', vWorld: GROUND.vWorld.replace('GROUNDLIFT', lift), fColor: GROUND.fColor, fNormal: GROUND.fNormal, fGlow: GROUND.fGlow.replace('FROSTSCALE', scale) });

const M = {};
function makeMaterials() {
  U.uNoise.value = TX.noise; U.uLeaf.value = TX.g_leaf; U.uLeafN.value = TX.g_leaf_n; U.uMoss.value = TX.g_moss; U.uMossN.value = TX.g_moss_n;
  const lam = (o, p) => painted(new T.MeshLambertMaterial({ vertexColors: true, ...o }), p), pho = (o, p) => painted(new T.MeshPhongMaterial({ vertexColors: true, ...o }), p);
  M.wood = lam({ map: TX.wood, bumpMap: TX.wood, bumpScale: 1.5 }, { snow: .9, see: 1 });
  M.woodIn = lam({ map: TX.wood, bumpMap: TX.wood, bumpScale: 1.2 }, { rim: .5 });                                // things he carries and rides
  M.bark = lam({ map: TX.bark, bumpMap: TX.bark, bumpScale: 2.5 }, { snow: .8, see: 1, sway: .3 });
  M.birch = lam({ map: TX.birch, bumpMap: TX.birch, bumpScale: 1 }, { snow: .8, see: 1, sway: .5 });
  const LN = k => `normal = normalize(normalize(vNormal) + (tbn[0] * mapN.x + tbn[1] * mapN.y) * ${k});`, leaf = (n, o, p) => lam({ map: TX[n], normalMap: TX[n + '_n'], side: T.DoubleSide, ...o }, { leafy: 1, fNormal: LN('1.'), ...p });
  M.fir = leaf('fir', {}, { snow: .96, see: 1, sway: 1, rim: .12, trans: .28 });
  M.twig = leaf('plant', {}, { see: 1, sway: 1, snow: .5, rim: .1, trans: .62, fColor: 'if (diffuseColor.r > .3 && texture2D(uNoise, vWP.xz * 1.3 + vWP.y).g + .06 < uSnow * 1.25) discard;' });
  M.plant = leaf('plant', {}, { snow: .85, sway: 2, rim: .12, trans: .4, vBody: 'transformed.y *= 1. - uSnow * .45;' });
  M.holly = leaf('plant', {}, { snow: .5, rim: .4, trans: .1 });
  M.stone = lam({ map: TX.bark, bumpMap: TX.bark, bumpScale: 1.2 }, { snow: 1, see: 1, fColor: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1, .15, .035), smoothstep(.5, .7, texture2D(uNoise, vWP.xz * .5 + vWP.y * .3).g + vWN.y * .22) * .8);' });
  M.cloth = lam({ map: TX.cloth, bumpMap: TX.cloth, bumpScale: .6 }, { rim: .55 });
  M.matte = lam({}, { snow: .7, rim: .4 });
  M.toy = pho({ specular: 0x998877, shininess: 60 }, { rim: .9, fGlow: 'outgoingLight += diffuseColor.rgb * .16;' });
  M.metal = pho({ specular: 0xffffff, shininess: 70 }, { rim: 1.1, snow: .2 });
  M.glow = painted(new T.MeshLambertMaterial({ vertexColors: true }), { rim: 0, fGlow: 'outgoingLight = diffuseColor.rgb;', hue: .3, tint: .1 }); // colours above 1 bloom
  // the woodsman: colours move from brown wool to scarlet as he changes
  TX.cloth_n.repeat.set(2, 1.4); TX.hair.repeat.set(3, 1); TX.pelt.repeat.set(5, 4);
  const fig = (c, p, map) => lam({ color: c, ...(map ? { normalMap: TX.cloth_n } : {}) }, { rim: .75, ...(map ? { fColor: 'diffuseColor.rgb *= mix(.5, 1.12, texture2D(normalMap, vNormalMapUv).b);', fNormal: '{ vec3 q_ = texture2D(normalMap, vNormalMapUv).xyz; normal = normalize(normalize(vNormal) * faceDirection + (tbn[0] * (q_.x * 2. - 1.) + tbn[1] * (q_.y * 2. - 1.)) * 1.1); }' } : {}), hue: .06, tint: .02, wave: .08, fGlow: 'outgoingLight += diffuseColor.rgb * (.05 + uFly * .3);', ...p });
  M.coat = fig(0x6a4a30, {}, 1); M.hat = fig(0x4b3d2c, {}, 1); M.trouser = fig(0x4d4a3c, {}, 1); M.scarf = fig(0xb23a1c, {}, 1); M.skin = pho({ specular: 0x442211, shininess: 20 }, { rim: .7, hue: .15, tint: .03, wave: .08, sat: .1, fGlow: 'outgoingLight += diffuseColor.rgb * .17;' });
  M.hair = painted(new T.MeshLambertMaterial({ vertexColors: true, color: 0x3a2413, map: TX.hair, bumpMap: TX.hair, bumpScale: 2.2 }), { fColor: 'diffuseColor.rgb *= 1.55;', hue: .06, tint: .02, wave: .08, rim: .8, sat: -.35, fGlow: 'outgoingLight += diffuseColor.rgb * diffuseColor.b * vec3(.1, .12, .17);' }); M.leather = fig(0x3b2616, {}); M.boot = pho({ color: 0x4a3018, specular: 0x222222, shininess: 24 }, { rim: .6, hue: .2, tint: .05 });
  const SHELL = { vHead: 'attribute vec3 aC; attribute float aS; varying float vSh; varying vec2 vFu;', fHead: 'varying float vSh; varying vec2 vFu;', fColor: '{ float h_ = texture2D(uNoise, vFu * vec2(1.7, .55)).r * .75 + texture2D(uNoise, vFu * vec2(.6, .2) + .3).b * .5; cov_ *= vSh < .01 ? 1. : clamp((h_ - vSh * .92) * 5., 0., 1.); if (cov_ < .02) discard; diffuseColor.rgb *= mix(.62, 1.1, vSh); }', rim: .5, leafy: 0, see: 0, fur: 1, sat: -.35 };
  M.furW = fig(0xeef1fb, { ...SHELL, fGlow: 'outgoingLight += vec3(.06, .075, .115);', vBody: 'vSh = aS; vFu = uv * vec2(5., 1.6); transformed = mix(aC, transformed, uFur);' });
  M.furS = fig(0xf0f3fb, { ...SHELL, fGlow: 'outgoingLight += diffuseColor.rgb * vec3(.07, .085, .13);', vBody: 'vSh = aS; vFu = uv * vec2(5., 1.6);' }); M.furW.alphaToCoverage = M.furS.alphaToCoverage = true;
  M.wart = fig(0xfff4de, { rim: .3, sat: -.3, fGlow: 'outgoingLight += vec3(.08, .09, .11);' });
  // fly agaric: wet scarlet cap, everything on it by vertex colour. It glows a little from the first bite on.
  M.agaric = pho({ specular: 0x9a8a80, shininess: 150 }, { rim: .5, hue: .12, tint: 0, fGlow: 'outgoingLight += diffuseColor.rgb * (.1 + uTrip * .55 + .12 * sin(uTime * 1.6 + vWP.x * 3.));' });
  M.agaricS = pho({ specular: 0xffe0d0, shininess: 95 }, { rim: .5, hue: .12, tint: 0, vHead: 'attribute float aT;', vBody: '{ float g_ = smoothstep(aT, aT + .07, uTrip); transformed *= g_; }', fGlow: 'outgoingLight += diffuseColor.rgb * (.06 + uTrip * .5);' });
  M.deer = lam({ map: TX.pelt, bumpMap: TX.pelt, bumpScale: 1.6 }, { rim: .22, hue: .1, tint: .01, snow: .1, fGlow: 'outgoingLight += diffuseColor.rgb * uFly * vec3(.40, .34, .24);' });
  M.antler = lam({ bumpMap: TX.noise, bumpScale: 2 }, { rim: .6, tint: .05, fGlow: 'outgoingLight += pal(uTime * .12 + vWP.y * .35 + vWP.x * .1) * smoothstep(.5, 1., uTrip) * mix(1.1, .75, uFly) * (.5 + .5 * uGent);' });
  M.sleigh = pho({ specular: 0x884433, shininess: 40, color: 0x8a5a34 }, { rim: .7, hue: .08, tint: .02, fGlow: 'outgoingLight += diffuseColor.rgb * (.05 + uFly * .32);' });
  M.gold = pho({ specular: 0xffffff, shininess: 80 }, { rim: 1.2, hue: .15, tint: .05, fGlow: 'outgoingLight += diffuseColor.rgb * .16;' });
  // baubles and stars swell out of the trees as Christmas comes
  M.bauble = pho({ specular: 0xffffff, shininess: 120 }, { rim: 1.4, hue: .5, tint: .1, vHead: 'attribute float aT;', vBody: 'transformed *= smoothstep(aT, aT + .08, uXmas);', fGlow: 'outgoingLight += diffuseColor.rgb * (.14 + uTrip * .35);' });
  M.garland = leaf('fir', {}, { snow: .5, rim: .2, vHead: 'attribute float aT;', vBody: 'transformed *= smoothstep(aT, aT + .05, uXmas);' });
  M.berry = pho({ specular: 0xffffff, shininess: 90 }, { rim: .8, fColor: 'diffuseColor.rgb = mix(vec3(.12, .13, .03), diffuseColor.rgb, smoothstep(.1, .5, uXmas));', fGlow: 'outgoingLight += diffuseColor.rgb * uXmas * .25;' });
  M.drift = lam({}, { rim: .5, fColor: 'diffuseColor.rgb = vec3(.79, .86, .97);', vBody: 'transformed.y *= smoothstep(.3, 1., uSnow); transformed.y -= (1. - smoothstep(.25, .5, uSnow)) * 2.;' });
  M.stream = pho({ specular: 0xffffff, shininess: 60, transparent: true, opacity: .9 }, { rim: 1.2, fColor: `{ float f_ = texture2D(uNoise, vec2(vUv2_.x * .35 - uTime * .035, vUv2_.y * .9)).g, h_ = texture2D(uNoise, vec2(vUv2_.x * .8 - uTime * .09, vUv2_.y * 2.1 + .4)).b; vec3 v_ = normalize(cameraPosition - vWP); float fr_ = pow(1. - max(v_.y, 0.), 3.); float rp_ = texture2D(uNoise, vWP.xz * .55 + vec2(uTime * .05, -uTime * .03)).g + texture2D(uNoise, vWP.xz * 1.3 - vec2(uTime * .07, uTime * .02)).b * .6; vec3 w_ = mix(vec3(.012, .03, .032), vec3(.05, .07, .05), f_) + mix(vec3(.16, .2, .22), uSunC * .5, .25) * smoothstep(.62, 1.02, rp_) * (.25 + fr_ * 1.6) + smoothstep(.74, .8, h_) * .1; float n_ = texture2D(uNoise, vWP.xz * .4).g; float ic_ = smoothstep(n_ * .8, n_ * .8 + .25, uSnow * 1.3 - .35); vec3 i_ = mix(vec3(.3, .46, .6), vec3(.75, .86, .95), smoothstep(.45, .7, n_ + texture2D(uNoise, vWP.xz * 2.).b * .3 - .1)); diffuseColor.rgb = mix(w_, i_, ic_); }`, vHead: 'varying vec2 vUv2_;', vBody: 'vUv2_ = uv;', fHead: 'varying vec2 vUv2_;', vWorld: 'wp_.y += uSnow * .1;' });
  M.ground = painted(new T.MeshLambertMaterial(), groundOpts('1.', '.24'));
}

/* ---------- shape building: everything static is merged by material ---------- */
const _v = V(), _n = V(), _q = new T.Quaternion(), _e = new T.Euler(), _s = V(1, 1, 1), _m = new T.Matrix4(), _c = new T.Color(), _nm = new T.Matrix3();
function mat4(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { return new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz)); }
const UVS = { wood: .55, woodIn: 1.1, bark: .5, birch: .42, stone: .35, cloth: 2.4, coat: 2.2, hat: 2.6, trouser: 2.4 };
class Batch {
  constructor() { this.b = {}; this.top = new T.Matrix4(); }
  // geo is consumed. colour: hex, or [hex, brightness]. m: a Matrix4 relative to this.top
  add(mat, geo, m, colour = 0xffffff, o = {}) {
    const b = this.b[mat] || (this.b[mat] = { p: [], n: [], u: [], c: [], i: [], a: [] });
    const P = geo.attributes.position, N = geo.attributes.normal, UV = geo.attributes.uv, AC = geo.attributes.aC, base = b.p.length / 3;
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
      if (AC) { _v.set(AC.getX(i), AC.getY(i), AC.getZ(i)).applyMatrix4(M4); b.a.push(_v.x, _v.y, _v.z); }
      if (o.tint) { const q = o.tint(px, py, pz, i); b.c.push(q[0], q[1], q[2]); } else { const sh = o.shade ? o.shade(px, py, pz) : 1; b.c.push(r * sh, g * sh, l * sh); }
      if (own) b.u.push(UV ? UV.getX(i) : 0, UV ? UV.getY(i) : 0);
      else { const a = Math.abs(nx), d = Math.abs(ny), e = Math.abs(nz); let u, v; if (a >= d && a >= e) { u = ax === 2 ? py : pz; v = ax === 2 ? pz : py; } else if (d >= e) { u = ax === 0 ? pz : px; v = ax === 0 ? px : pz; } else { u = ax === 0 ? py : px; v = ax === 0 ? px : py; } b.u.push(u * sc + ou, v * sc + ov); }
    }
    if (geo.index) for (let i = 0, I = geo.index; i < I.count; i++) b.i.push(base + I.getX(i)); else for (let i = 0; i < P.count; i++) b.i.push(base + i);
    geo.dispose(); return this;
  }
  geo(k) {
    const b = this.b[k], g = new T.BufferGeometry(), set = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s));
    set('position', b.p, 3); set('normal', b.n, 3); set('uv', b.u, 2); set('color', b.c, 3); if (b.a.length) set('aC', b.a, 3); g.setIndex(b.i); return g;
  }
  build(parent, o = {}) {
    const out = {};
    for (const k in this.b) { const me = new T.Mesh(this.geo(k), M[k]); me.castShadow = !['glow', 'berry'].includes(k) && o.cast !== false; me.receiveShadow = k !== 'glow'; me.name = k; parent.add(me); out[k] = me; }
    this.b = {}; return out;
  }
}
/* An InstancedMesh with optional per-item colour and threshold (aT) */
function inst(geo, mat, n, o = {}) {
  const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = o.cast !== false; m.receiveShadow = o.receive !== false; m.count = o.count === undefined ? n : o.count;
  if (o.aT) geo.setAttribute('aT', m.aT = new T.InstancedBufferAttribute(new Float32Array(n), 1)); return m;
}
// Box with softened edges. j wobbles it so nothing looks machine-made.
const box = (w, h, d) => new T.BoxGeometry(w, h, d);
function rbox(w, h, d, r = .04, j = 0) {
  r = Math.min(r, w * .48, h * .48, d * .48); const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2];
  for (let i = 0; i < p.count; i++) {
    const q = [p.getX(i), p.getY(i), p.getZ(i)], o = [0, 0, 0];
    for (let a = 0; a < 3; a++) { const s = q[a], inner = H[a] - r, pos = Math.abs(s) > .4 ? Math.sign(s) * H[a] : Math.sign(s) * inner; q[a] = pos; o[a] = clamp(pos, -inner, inner); }
    const dx = q[0] - o[0], dy = q[1] - o[1], dz = q[2] - o[2], l = Math.hypot(dx, dy, dz) || 1;
    p.setXYZ(i, o[0] + dx / l * r + R(-j, j), o[1] + dy / l * r + R(-j, j), o[2] + dz / l * r + R(-j, j)); n.setXYZ(i, dx / l * .6 + n.getX(i) * .4, dy / l * .6 + n.getY(i) * .4, dz / l * .6 + n.getZ(i) * .4);
  }
  return g;
}
const cyl = (r0, r1, h, s = 10, open) => new T.CylinderGeometry(r1, r0, h, s, 1, !!open);          // r0 is the bottom
const ball = (r, s = 10) => new T.SphereGeometry(r, s, Math.max(6, s * .7 | 0));
const cone = (r, h, s = 10) => new T.ConeGeometry(r, h, s);
const lathe = (pts, s = 14) => new T.LatheGeometry((pts[0][1] > pts[pts.length - 1][1] ? pts.slice().reverse() : pts).map(p => new T.Vector2(Math.max(p[0], .0001), p[1])), s);
function tube(pts, rad, seg = 14, rs = 7) { // rad: number or t => radius
  const c = new T.CatmullRomCurve3(pts), g = new T.TubeGeometry(c, seg, 1, rs, false), p = g.attributes.position;
  for (let i = 0; i <= seg; i++) { const t = i / seg, o = c.getPointAt(t), r = typeof rad === 'function' ? rad(t) : rad; for (let j = 0; j <= rs; j++) { const k = i * (rs + 1) + j; p.setXYZ(k, o.x + (p.getX(k) - o.x) * r, o.y + (p.getY(k) - o.y) * r, o.z + (p.getZ(k) - o.z) * r); } }
  return g;
}
/* A smooth body through elliptical slices: [x, y, z, halfWidth, halfHeight, tilt]. Used for deer, faces and boots. */
function loft(sl, seg = 12, o = {}) {
  const n = sl.length, p = [], ix = [], uv = [];
  for (let i = 0; i < n; i++) { const s = sl[i], a = sl[Math.max(0, i - 1)], b = sl[Math.min(n - 1, i + 1)], t = _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); const up = V(0, 1, 0).addScaledVector(t, -t.y); if (up.lengthSq() < .02) up.set(0, 0, t.y > 0 ? -1 : 1).addScaledVector(t, t.z * (t.y > 0 ? 1 : -1)); up.normalize(); const sd = V().crossVectors(up, t).normalize(); for (let k = 0; k <= seg; k++) { const q = k / seg * TAU, c = Math.cos(q), d = Math.sin(q); p.push(s[0] + sd.x * c * s[3] + up.x * d * s[4], s[1] + sd.y * c * s[3] + up.y * d * s[4], s[2] + sd.z * c * s[3] + up.z * d * s[4]); uv.push(k / seg, i / (n - 1)); } }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k, b = a + seg + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  for (const [i, s] of [[0, 1], [n - 1, 0]]) { const c = p.length / 3, q = sl[i]; p.push(q[0], q[1], q[2]); uv.push(.5, i ? 1 : 0); for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k; s ? ix.push(c, a + 1, a) : ix.push(c, a, a + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i < n; i++) { const a = i * (seg + 1), b = a + seg; const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } return g;
}
/* A lumpy roll of fur along a curve. aC keeps its centre line, so the material can grow it out of nothing. */
function furRoll(pts, rad, closed, seg = 40, rs = 8, shells = PHONE ? 6 : 9) {
  const c = new T.CatmullRomCurve3(pts, closed), P = [], N = [], A = [], S = [], UVs = [], ix = [], o = V(), base = new T.TubeGeometry(c, seg, 1, rs, closed), p = base.attributes.position, n = base.attributes.normal, u = base.attributes.uv, len = c.getLength();
  for (let s = 0; s < shells; s++) { const f = s / (shells - 1), b0 = P.length / 3; for (let i = 0; i <= seg; i++) { c.getPointAt((i / seg) % 1 || (closed ? 0 : i / seg), o); for (let j = 0; j <= rs; j++) { const k = i * (rs + 1) + j, ii = closed ? i % seg : i, r = rad * (.7 + hash2(ii * 7 + 3, (j % rs) * 13 + 5) * .3) * (1 + f * .72); P.push(o.x + (p.getX(k) - o.x) * r, o.y + (p.getY(k) - o.y) * r - f * f * rad * .16, o.z + (p.getZ(k) - o.z) * r); N.push(n.getX(k), n.getY(k), n.getZ(k)); A.push(o.x, o.y, o.z); S.push(f); UVs.push(i / seg * len, j / rs * rad * 6.28); } } for (let i = 0, I = base.index; i < I.count; i++) ix.push(b0 + I.getX(i)); }
  const g = new T.BufferGeometry(), set = (k, a, z) => g.setAttribute(k, new T.Float32BufferAttribute(a, z)); set('position', P, 3); set('normal', N, 3); set('aC', A, 3); set('aS', S, 1); set('uv', UVs, 2); g.setIndex(ix); return g;
}
const ringPts = (r, y, n = 10, sq = 1) => Array.from({ length: n }, (_, i) => V(Math.cos(i / n * TAU) * r, y, Math.sin(i / n * TAU) * r * sq));
function lumpy(geo, a, f = 3) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + (vnoise(x * f + 9, y * f + z * f * 1.7 + 4) - .5) * a; p.setXYZ(i, x * n, y * n, z * n); } geo.computeVertexNormals(); return geo; }
const G3 = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); if (p) p.add(g); return g; };
