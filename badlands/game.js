/* built by _badlands/build.py from _badlands/src. Do not edit */
(() => {
'use strict';
/* ---------- The world's data, and the one height function that the picture and the feet share ---------- */
const BL = window.BL = { q: new URLSearchParams(location.search), ready: false, hold: false, now: 0, frameN: 0, faults: [] };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const fr = Math.fround, fract = x => x - Math.floor(x), DEG = Math.PI / 180;
const lin = (r, g, b) => new THREE.Vector3(Math.pow(r / 255, 2.2), Math.pow(g / 255, 2.2), Math.pow(b / 255, 2.2));   /* a colour picked by eye, as the light sees it */
const W = BL.world = {};
BL.breath = () => new Promise(r => setTimeout(r, 0));          /* long preparations pause here, or a headset's browser says the page is not responding */

async function pixels(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = b.width; c.height = b.height;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); const d = x.getImageData(0, 0, b.width, b.height); if (b.close) b.close(); c.width = c.height = 1; return d;
}
function dataTex(arr, w, h, fmt, type, linear, mips) {
  const t = new THREE.DataTexture(arr, w, h, fmt, type); t.magFilter = linear ? THREE.LinearFilter : THREE.NearestFilter; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : t.magFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = !!mips; t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
const bytes = d => new Uint8Array(d.data.buffer, d.data.byteOffset, d.data.length);
function heights(d, base, step) { const n = d.width * d.height, a = new Float32Array(n), s = d.data; for (let i = 0; i < n; i++) a[i] = (s[i * 4] * 256 + s[i * 4 + 1]) * step; return a; }

BL.loadWorld = async (say) => {
  const V = '?v=' + BL.stamp, D = 'data/';
  Object.assign(W, await (await fetch(D + 'world.json' + V)).json()); W.hx = W.w * W.cell / 2; W.hz = W.h * W.cell / 2; W.fx = W.far_w * W.far_cell / 2; W.rimY = W.rim - W.base;
  say('the ground'); const [hi, fa] = await Promise.all([pixels(D + 'height.png' + V), pixels(D + 'far.png' + V)]);
  W.H = heights(hi, W.base, W.step); W.F = heights(fa, W.base, W.step); await BL.breath();
  say('what grows on it'); const [no, co, ma] = await Promise.all([pixels(D + 'normal.png' + V), pixels(D + 'cover.png' + V), pixels(D + 'marks.png' + V)]);
  W.cov = bytes(co); W.mk = bytes(ma); W.nrm = bytes(no); await BL.breath();
  say('the long shadows'); const [ho, tp] = await Promise.all([pixels(D + 'horizon.png' + V), pixels(D + 'trail.png' + V)]), hz = new Uint8Array(ho.width * ho.height), tr = W.tr = new Uint8Array(tp.width * tp.height); for (let i = 0; i < hz.length; i++) hz[i] = ho.data[i * 4]; for (let i = 0; i < tr.length; i++) tr[i] = tp.data[i * 4];
  W.tex = { tH: dataTex(W.H, W.w, W.h, THREE.RedFormat, THREE.FloatType), tF: dataTex(W.F, W.far_w, W.far_h, THREE.RedFormat, THREE.FloatType),
    tNormal: dataTex(W.nrm, W.w, W.h, THREE.RGBAFormat, THREE.UnsignedByteType, true, true), tCover: dataTex(W.cov, W.w, W.h, THREE.RGBAFormat, THREE.UnsignedByteType, true, true),
    tMarks: dataTex(W.mk, W.w, W.h, THREE.RGBAFormat, THREE.UnsignedByteType, true, true), tHorizon: dataTex(hz, ho.width, ho.height, THREE.RedFormat, THREE.UnsignedByteType, true), tTrail: dataTex(tr, tp.width, tp.height, THREE.RedFormat, THREE.UnsignedByteType, true, true) };
  await BL.breath();
};

/* the same small noise on the page and in the shaders */
const K1 = fr(.1031), K33 = fr(33.33);      /* sums in single precision, step for step as a graphics chip does them: or the two would not agree */
function hash12(x, y) { let a = fr(fr(x) * K1); a = fr(a - Math.floor(a)); let b = fr(fr(y) * K1); b = fr(b - Math.floor(b)); const d = fr(fr(fr(a * fr(b + K33)) + fr(b * fr(a + K33))) + fr(a * fr(a + K33))), X = fr(a + d), P = fr(fr(X + fr(b + d)) * X); return P - Math.floor(P); }
function vnoise(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(hash12(i, j), hash12(i + 1, j), u), mix(hash12(i, j + 1), hash12(i + 1, j + 1), u), v); }
function bil(A, w, h, fx, fy) { const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, i0 = clamp(i, 0, w - 1), i1 = clamp(i + 1, 0, w - 1), j0 = clamp(j, 0, h - 1) * w, j1 = clamp(j + 1, 0, h - 1) * w; return mix(mix(A[j0 + i0], A[j0 + i1], u), mix(A[j1 + i0], A[j1 + i1], u), v); }
function bil4(A, w, h, fx, fy, ch) { const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, i0 = clamp(i, 0, w - 1) * 4 + ch, i1 = clamp(i + 1, 0, w - 1) * 4 + ch, j0 = clamp(j, 0, h - 1) * w * 4, j1 = clamp(j + 1, 0, h - 1) * w * 4; return mix(mix(A[j0 + i0], A[j0 + i1], u), mix(A[j1 + i0], A[j1 + i1], u), v) / 255; }

/* The fine shape the map cannot hold (its ground is measured every 10 m): hard beds that stand out as ledges, and gullies that run
   straight down every steep face. Both are plain sums, so the page and the graphics chip come to the same ground. */
const LAY = 6, LEDGE = .7, FL1 = 1.5, FL2 = .45, DSTEP = Math.PI / 8;
const ridge = s => { const v = Math.abs(s - Math.floor(s) - .5) * 2; return v * (2 - v); }, warpA = (x, y) => .55 * Math.sin(.047 * x + .029 * y) + .35 * Math.sin(.083 * y - .051 * x + 1.7);
function flutes(x, z, gx, gz, o) { let f = Math.atan2(gx, -gz + 1e-6) / DSTEP; f -= 8 * Math.floor(f / 8); const k = Math.floor(f); let w = f - k; w = w * w * (3 - 2 * w);
  const a0 = k * DSTEP, a1 = ((k + 1) % 8) * DSTEP, s0 = x * Math.cos(a0) + z * Math.sin(a0), s1 = x * Math.cos(a1) + z * Math.sin(a1), wa = warpA(x, z), wb = warpA(z * 1.9 + 31, x * 1.9 + 31) + .37;
  o.f1 = mix(ridge(s0 / 7.3 + wa), ridge(s1 / 7.3 + wa), w); o.f2 = mix(ridge(s0 / 2.7 + wb), ridge(s1 / 2.7 + wb), w); return o; }
/* metres to the nearest marked trail (63.75 when there is none near), and how near counts as being on it */
W.trailWide = 1.5;
W.trailAt = (x, z) => { const B = W.trail_box, u = x - B.x0 - .5, v = z - B.z0 - .5; if (u < -.5 || v < -.5 || u > B.w - .5 || v > B.h - .5) return 63.75; const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, i0 = clamp(i, 0, B.w - 1), i1 = clamp(i + 1, 0, B.w - 1), j0 = clamp(j, 0, B.h - 1) * B.w, j1 = clamp(j + 1, 0, B.h - 1) * B.w, T = W.tr; return mix(mix(T[j0 + i0], T[j0 + i1], fu), mix(T[j1 + i0], T[j1 + i1], fu), fv) / 8; };
/* everything known about one spot. o is filled and returned: h0 the measured height, h the ground as walked on, and the cover and marks.
   lod 0: the ground as the far land shows it. 1: with ledges and gullies, as the feet meet it. 2: with the small bumps too, as the eye sees it close by */
const _spot = {}, _fl = {};
W.spot = (x, z, lod = 2, o = _spot) => {
  const e = clamp(Math.min(W.hx - Math.abs(x), W.hz - Math.abs(z)) / 256), hf = bil(W.F, W.far_w, W.far_h, (x + W.fx) / W.far_cell - .5, (z + W.fx) / W.far_cell - .5);
  const fx = (x + W.hx) / W.cell - .5, fz = (z + W.hz) / W.cell - .5; o.e = e; o.h0 = e <= 0 ? hf : mix(hf, bil(W.H, W.w, W.h, fx, fz), e);
  o.grass = bil4(W.cov, W.w, W.h, fx, fz, 0); o.wash = bil4(W.cov, W.w, W.h, fx, fz, 1); o.jun = bil4(W.cov, W.w, W.h, fx, fz, 2);
  o.sd = (bil4(W.mk, W.w, W.h, fx, fz, 0) * 255 - 128) / 4; o.trail = W.trailAt(x, z); o.size = bil4(W.mk, W.w, W.h, fx, fz, 2);
  const nz = bil4(W.nrm, W.w, W.h, fx, fz, 2), bed = sstep(.30, .62, o.wash + (nz - .5) * .16), gap = 1 - sstep(10, 30, o.trail), wd = 1.5 + 28 * gap; o.bed = bed; o.gap = gap; o.nz = nz; o.sod = sstep(.40, .50, o.grass + (nz - .5) * .2);
  o.h = o.h0 + e * (-(.35 + 2 * o.size) * bed + W.lift * sstep(-wd, wd, o.sd) + .7 * o.sod); o.rough = 0;
  if (lod > 0 && e > 0) { const nx = bil4(W.nrm, W.w, W.h, fx, fz, 0) * 2.00787 - 1.00787, nzz = bil4(W.nrm, W.w, W.h, fx, fz, 1) * 2.00787 - 1.00787, ny = Math.sqrt(Math.max(1 - nx * nx - nzz * nzz, .04)), gx = -nx / ny, gz = -nzz / ny;
    const rough = sstep(.36, .70, Math.hypot(gx, gz)) * (1 - o.sod) * (1 - bed) * sstep(4, 14, o.trail) * e; o.rough = rough;
    if (rough > 0) { const tq = o.h0 / LAY + (nz - .5) * .7, fq = tq - Math.floor(tq); flutes(x, z, gx, gz, _fl); o.h += rough * (LAY * LEDGE * (sstep(.3, .7, fq) - fq) + FL1 * (_fl.f1 - .7) + FL2 * (_fl.f2 - .7)); } }
  if (lod > 1) o.h += ((vnoise(x * 2.3, z * 2.3) - .5) * .09 + (vnoise(x * 7.1, z * 7.1) - .5) * .035) * (1 - .7 * o.grass * e);
  return o;
};
W.ground = (x, z, lod = 2) => W.spot(x, z, lod).h;
W.wob = (x, z) => bil4(W.nrm, W.w, W.h, (x + W.hx) / W.cell - .5, (z + W.hz) / W.cell - .5, 2);     /* the slow wobble that keeps edges from being ruled lines */
/* how steep the walked-on ground is at a spot, in degrees, and which way is downhill */
W.steep = (x, z, o, d = 1.5) => { const a = W.ground(x + d, z, 1), b = W.ground(x - d, z, 1), c = W.ground(x, z + d, 1), e = W.ground(x, z - d, 1), gx = (a - b) / (2 * d), gz = (c - e) / (2 * d); if (o) { o.gx = gx; o.gz = gz; } return Math.atan(Math.hypot(gx, gz)) / DEG; };

/* ---------- the shader text for the same things ---------- */
const GLSL = {};
BL.glsl = () => {
  const f = n => (+n).toFixed(1);
  GLSL.noise = `
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash12(i), hash12(i + vec2(1., 0.)), f.x), mix(hash12(i + vec2(0., 1.)), hash12(i + vec2(1., 1.)), f.x), f.y); }`;
  GLSL.where = `
const vec2 HALF = vec2(${f(W.hx)}, ${f(W.hz)});
float edgeIn(vec2 p){ return clamp(min(HALF.x - abs(p.x), HALF.y - abs(p.y)) / 256., 0., 1.); }
vec2 muv(vec2 p){ return (p + HALF) / (2. * HALF); }`;
  /* ledges and gullies, the same sums as flutes() and W.spot above */
  GLSL.rough = `
const float LAY = ${f(LAY)}, LEDGE = ${LEDGE}, FL1 = ${FL1}, FL2 = ${FL2};
float ridge(float s){ float v = abs(fract(s) - .5) * 2.; return v * (2. - v); }
float warpA(vec2 p){ return .55 * sin(.047 * p.x + .029 * p.y) + .35 * sin(.083 * p.y - .051 * p.x + 1.7); }
vec2 flutes(vec2 p, vec2 g0){ float f = mod(atan(g0.x, -g0.y + 1e-6) / .39269908, 8.), k = floor(f), w = f - k; w = w * w * (3. - 2. * w); float a0 = k * .39269908, a1 = mod(k + 1., 8.) * .39269908;
  float s0 = dot(p, vec2(cos(a0), sin(a0))), s1 = dot(p, vec2(cos(a1), sin(a1))), wa = warpA(p), wb = warpA(p.yx * 1.9 + 31.) + .37;
  return vec2(mix(ridge(s0 / 7.3 + wa), ridge(s1 / 7.3 + wa), w), mix(ridge(s0 / 2.7 + wb), ridge(s1 / 2.7 + wb), w)); }`;
  { const B = W.trail_box; GLSL.trail = `
uniform sampler2D tTrail;
float trailD(vec2 p){ vec2 u = (p - vec2(${f(B.x0)}, ${f(B.z0)})) / vec2(${f(B.w)}, ${f(B.h)}); return u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1. ? 63.75 : textureLod(tTrail, u, 0.).r * 31.875; }`; }
  GLSL.ground = GLSL.noise + GLSL.where + GLSL.rough + GLSL.trail + `
uniform highp sampler2D tH; uniform highp sampler2D tF; uniform sampler2D tCover; uniform sampler2D tMarks; uniform sampler2D tNormal;
float bil(highp sampler2D t, vec2 f, vec2 mx){ vec2 i = floor(f), u = f - i; ivec2 a = ivec2(clamp(i, vec2(0.), mx)), b = ivec2(clamp(i + 1., vec2(0.), mx));
  return mix(mix(texelFetch(t, a, 0).r, texelFetch(t, ivec2(b.x, a.y), 0).r, u.x), mix(texelFetch(t, ivec2(a.x, b.y), 0).r, texelFetch(t, b, 0).r, u.x), u.y); }
float rawH(vec2 p, float e){ float hf = bil(tF, (p + ${f(W.fx)}) / ${f(W.far_cell)} - .5, vec2(${f(W.far_w - 1)}, ${f(W.far_h - 1)})); if (e <= 0.) return hf; return mix(hf, bil(tH, (p + HALF) / ${f(W.cell)} - .5, vec2(${f(W.w - 1)}, ${f(W.h - 1)})), e); }
/* the ground as walked on, d metres from the eye: far off it keeps only what the far land shows. h0 comes back as the measured height */
float groundH(vec2 p, float d, out float h0){ float e = edgeIn(p); h0 = rawH(p, e); vec2 uv = muv(p); vec3 cov = textureLod(tCover, uv, 0.).rgb, mk = textureLod(tMarks, uv, 0.).rgb, nt = textureLod(tNormal, uv, 0.).rgb;
  float nz = nt.b, bed = smoothstep(.30, .62, cov.g + (nz - .5) * .16), trail = trailD(p), gap = 1. - smoothstep(10., 30., trail), wd = 1.5 + 28. * gap, sod = smoothstep(.40, .50, cov.r + (nz - .5) * .2);
  float h = h0 + e * (-(.35 + 2. * mk.b) * bed + ${f(W.lift)} * smoothstep(-wd, wd, (mk.r * 255. - 128.) * .25) + .7 * sod), geo = (1. - smoothstep(70., 130., d)) * e;
  if (geo > 0.){ vec2 n = nt.rg * 2.00787 - 1.00787, g0 = -n / sqrt(max(1. - dot(n, n), .04)); float rough = smoothstep(.36, .70, length(g0)) * (1. - sod) * (1. - bed) * smoothstep(4., 14., trail) * geo;
    if (rough > 0.){ float tq = h0 / LAY + (nz - .5) * .7, fq = fract(tq); vec2 fl = flutes(p, g0); h += rough * (LAY * LEDGE * (smoothstep(.3, .7, fq) - fq) + FL1 * (fl.x - .7) + FL2 * (fl.y - .7) * (1. - smoothstep(26., 48., d))); } }
  float det = 1. - smoothstep(18., 45., d); if (det > 0.) h += det * ((vnoise(p * 2.3) - .5) * .09 + (vnoise(p * 7.1) - .5) * .035) * (1. - .7 * cov.r * e); return h; }`;
  /* near you, the shadows of plants and things are first drawn from straight above into a small map (40_plants.js). The ground, the grass
     and the plants themselves all read it, so a blade of grass in a juniper's shadow is in shadow too */
  GLSL.mask = `
uniform sampler2D tMask; uniform vec4 uMask;
float plantShade(vec2 p){ vec2 d = vec2(p.x - uMask.x, uMask.y - p.y) / uMask.z; float m = max(abs(d.x), abs(d.y)); if (m >= 1. || uMask.w < .5) return 0.; return textureLod(tMask, d * .5 + .5, 0.).r * (1. - smoothstep(.86, .98, m)); }
float maskEdge(vec2 p){ vec2 d = vec2(p.x - uMask.x, uMask.y - p.y) / uMask.z; return uMask.w < .5 ? 1. : smoothstep(.86, .98, max(abs(d.x), abs(d.y))); }`;
  /* light, haze and the way every picture leaves the shader */
  GLSL.light = `
uniform vec3 uSun, uSunCol, uSkyCol, uGndCol, uHaze, uGlow, uCamP; uniform float uSunEl, uHazeK, uExpo, uLogFC; uniform sampler2D tHorizon; uniform vec4 uHzA, uHzB;
/* is the sun (or the moon) above the land's own horizon at this spot: 1 lit, 0 in the shadow of a hill */
float sunOver(vec2 p){ vec2 uv = clamp(muv(p), vec2(.002), vec2(.998)); float hz = mix(texture2D(tHorizon, (uHzA.xy + uv) * .25).r, texture2D(tHorizon, (uHzB.xy + uv) * .25).r, uHzA.z) * 63.75;
  return mix(1., smoothstep(hz - .8, hz + 1., uSunEl), edgeIn(p)); }
vec3 lightOn(vec3 alb, vec3 n, float lit){ float d = max(dot(n, uSun), 0.); return alb * (uSunCol * d * lit + mix(uGndCol, uSkyCol, n.y * .5 + .5)); }
vec3 leave(vec3 col, vec3 P){ vec3 v = P - uCamP; float d = length(v), f = 1. - exp(-d * uHazeK); vec3 hz = uHaze + uGlow * pow(max(dot(v / max(d, .001), uSun), 0.), 6.);
  col = mix(col, hz, f); col = 1. - exp(-col * uExpo); return pow(col, vec3(.4545)); }`;
};

/* ---------- Sun, moon and sky: the full 24 hours, and the clock that can be turned by hand ---------- */
const V3 = THREE.Vector3;
const U = BL.u = {};                                     /* uniforms every material shares */
const uni = (k, v) => (U[k] = { value: v });
const sky = BL.sky = { hours: 18.9, doy: 140, year: new Date().getFullYear(), rate: 30, paused: false, sunEl: 0, sunAz: 0, moonEl: 0, phase: 0, cloud: .52, shownAt: -9 };   /* rate: game seconds to the real second; 30 makes a day last 48 minutes */

/* where the sun stands: day of the year, hours on the local clock, place. The clock is Mountain time, an hour ahead in summer */
const tzOf = doy => doy >= 69 && doy < 307 ? -6 : -7;
function heaven(doy, hours, lat, lon, tz, lag, decK) {
  const g = 2 * Math.PI / 365 * (doy - 1 + (hours - 12) / 24), c = Math.cos, s = Math.sin;
  const eqt = 229.18 * (.000075 + .001868 * c(g) - .032077 * s(g) - .014615 * c(2 * g) - .040849 * s(2 * g));
  const dec = (.006918 - .399912 * c(g) + .070257 * s(g) - .006758 * c(2 * g) + .000907 * s(2 * g) - .002697 * c(3 * g) + .00148 * s(3 * g)) * decK;
  const ha = ((hours * 60 + eqt + 4 * lon - 60 * tz) / 4 - 180) * DEG - lag, la = lat * DEG;
  const el = Math.asin(clamp(s(la) * s(dec) + c(la) * c(dec) * c(ha), -1, 1)), az = Math.atan2(s(ha), c(ha) * s(la) - Math.tan(dec) * c(la)) + Math.PI;
  return { el: el / DEG, az: (az + 2 * Math.PI) % (2 * Math.PI) };
}
const dirOf = (o, v) => v.set(Math.sin(o.az) * Math.cos(o.el * DEG), Math.sin(o.el * DEG), -Math.cos(o.az) * Math.cos(o.el * DEG));
const sunDir = new V3(), moonDir = new V3(), zen = new V3(), hor = new V3(), tmpC = new V3();
const dayZ = lin(84, 135, 208), dayH = lin(188, 208, 228), nightZ = new V3(.0012, .002, .006), nightH = new V3(.004, .006, .012), warm = lin(246, 150, 84);
let skyMesh, skyU;

BL.initSky = (scene) => {
  for (const k of ['uSun', 'uSunCol', 'uSkyCol', 'uGndCol', 'uHaze', 'uGlow', 'uCamP']) uni(k, new V3());
  uni('uSunEl', 0); uni('uHazeK', 4.2e-5); uni('uExpo', 1); uni('uLogFC', 1 / Math.log2(BL.far + 1)); uni('uHzA', new THREE.Vector4()); uni('uHzB', new THREE.Vector4()); uni('uT', 0); uni('uSeason', .8);
  for (const k in W.tex) uni(k, W.tex[k]);
  skyU = { uZen: { value: zen }, uHor: { value: hor }, uSunDir: { value: sunDir }, uSunC: { value: new V3() }, uMoonDir: { value: moonDir }, uMoonC: { value: new V3() }, uNight: { value: 0 }, uCloud: { value: sky.cloud }, uWind: { value: new THREE.Vector2() },
    uCloudLit: { value: new V3() }, uCloudDark: { value: new V3() }, uStar: { value: new THREE.Matrix3() }, uHaze: U.uHaze, uExpo: { value: 1 }, uLand: U.uExpo, uT: U.uT };
  skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, depthFunc: THREE.LessEqualDepth,
    vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = (projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.)).xyww; }`,
    fragmentShader: `precision highp float; varying vec3 vD; uniform vec3 uZen, uHor, uSunDir, uSunC, uMoonDir, uMoonC, uCloudLit, uCloudDark, uHaze; uniform float uNight, uCloud, uExpo, uLand, uT; uniform vec2 uWind; uniform mat3 uStar;` + GLSL.noise + `
float hash13(vec3 p3){ p3 = fract(p3 * .1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * vnoise(p); p = p * 2.03 + vec2(17.3, 9.1); a *= .5; } return s; }
void main(){ vec3 d = normalize(vD); float up = max(d.y, 0.); vec3 c = mix(uHor, uZen, pow(up, .42));
  float sd = max(dot(d, uSunDir), 0.); c += uSunC * (pow(sd, 8.) * .035 + pow(sd, 80.) * .09 + pow(sd, 1200.) * .7 + smoothstep(.99989, .99996, sd) * 24.);
  if (uNight > .01 && d.y > -.03){ vec3 q = uStar * d * 150., i = floor(q); float h = hash13(i); if (h > .996){ vec3 f = q - i - .5; c += vec3(.85, .92, 1.) * uNight * (.7 + .3 * sin(uT * 2.3 + h * 900.)) * smoothstep(.05, 0., dot(f, f)) * (h - .996) * 300.; } }
  c += uMoonC * smoothstep(.99988, .99994, dot(d, uMoonDir));
  if (d.y > .012){ vec2 uv = d.xz / (d.y + .12) * .6 + uWind; float n = fbm(uv), cv = smoothstep(uCloud, uCloud + .26, n); c = mix(c, mix(uCloudDark, uCloudLit, smoothstep(0., .45, n - uCloud)), cv * smoothstep(.012, .17, d.y) * .93); }
  c = 1. - exp(-c * uExpo); c = mix(1. - exp(-uHaze * uLand), c, smoothstep(-.025, .03, d.y)); gl_FragColor = vec4(pow(c, vec3(.4545)), 1.); }` }));
  skyMesh.frustumCulled = false; skyMesh.renderOrder = 900; scene.add(skyMesh); BL.skyStep(0);
};

/* turn the clock by hand: hours may be any number, the day rolls over with it */
const turn = h => { while (h >= 24) { h -= 24; sky.doy = sky.doy % 365 + 1; } while (h < 0) { h += 24; sky.doy = (sky.doy + 363) % 365 + 1; } sky.hours = h; };
BL.setTime = h => { turn(h); sky.shownAt = BL.now; };
BL.clock = () => { const h = Math.floor(sky.hours), m = Math.floor((sky.hours - h) * 60), d = new Date(Date.UTC(sky.year, 0, sky.doy)); return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' am' : ' pm') + '  ' + d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }); };

BL.skyStep = dt => {
  /* the clock runs slower through the golden hours and faster through the dead of night */
  if (!sky.paused && dt > 0) { const e = sky.sunEl, k = e < -14 ? 1.7 : Math.abs(e) < 9 ? .5 : 1; turn(sky.hours + dt * sky.rate * k / 3600); }
  const tz = tzOf(sky.doy), s = heaven(sky.doy, sky.hours, W.lat, W.lon, tz, 0, 1), days = (Date.UTC(sky.year, 0, sky.doy) + (sky.hours - tz) * 36e5 - Date.UTC(2000, 0, 6, 18, 14)) / 864e5, ph = fract(days / 29.530588853);
  const m = heaven(sky.doy, sky.hours, W.lat, W.lon, tz, ph * 2 * Math.PI, Math.cos(ph * 2 * Math.PI)), lit = (1 - Math.cos(ph * 2 * Math.PI)) / 2;
  sky.sunEl = s.el; sky.sunAz = s.az; sky.moonEl = m.el; sky.phase = ph; dirOf(s, sunDir); dirOf(m, moonDir);
  const e = s.el, day = sstep(-7, 6, e), low = sstep(16, 1, e) * sstep(-9, -1, e), am = 1 / (Math.sin(Math.max(e, 0) * DEG) + .15 * Math.pow(Math.max(e, 0) + 3.885, -1.253)), up = sstep(-1.5, .6, e);
  const sunC = tmpC.set(Math.exp(-.05 * am), Math.exp(-.085 * am), Math.exp(-.16 * am)).multiplyScalar(3.4 * up);
  zen.copy(nightZ).lerp(dayZ, day); hor.copy(nightH).lerp(dayH, day).lerp(warm, low * .55).multiplyScalar(1 - .25 * low);
  const moonUp = sstep(0, 8, m.el) * (1 - up), moonC = skyU.uMoonC.value.set(.9, .93, 1).multiplyScalar(.5 * (.25 + .75 * lit) * sstep(-2, 2, m.el));
  /* one light at a time: the sun while it is up, then the moon */
  if (up > 0) { U.uSun.value.copy(sunDir); U.uSunCol.value.copy(sunC); U.uSunEl.value = e; sky.lightAz = s.az; }
  else { U.uSun.value.copy(moonDir); U.uSunCol.value.set(.2, .26, .42).multiplyScalar(.075 * lit * moonUp); U.uSunEl.value = m.el; sky.lightAz = m.az; }
  /* what the shade is lit by: the sky, and the sunlit land throwing its own warm light back */
  { const b = Math.max(U.uSun.value.y, 0) * .22, c = U.uSunCol.value, k = U.uSkyCol.value.copy(zen).multiplyScalar(.2).addScaledVector(hor, .42).add(tmpC.set(.0035, .0045, .008)), g = U.uGndCol.value.copy(k).multiplyScalar(.4); k.x += c.x * b; k.y += c.y * b * .9; k.z += c.z * b * .75; g.x += c.x * b * 1.3; g.y += c.y * b * 1.12; g.z += c.z * b * .86; }
  U.uHaze.value.copy(hor).multiplyScalar(.92).add(tmpC.set(.003, .004, .007)); U.uGlow.value.copy(U.uSunCol.value).multiplyScalar(.1 + .25 * low); /* the eye opens as the light goes: wide at night, narrow at noon */
  U.uExpo.value = mix(7, clamp(1.5 / (U.uSunCol.value.y * Math.max(U.uSun.value.y, 0) + U.uSkyCol.value.y + .35), .4, 1.2), sstep(-10, 2, e));
  skyU.uSunC.value.copy(tmpC.set(Math.exp(-.05 * am), Math.exp(-.085 * am), Math.exp(-.16 * am)).multiplyScalar(3.4 * sstep(-6, -.3, e))); skyU.uNight.value = 1 - sstep(-11, -3, e);
  skyU.uCloudLit.value.copy(U.uSunCol.value).multiplyScalar(.5).addScaledVector(zen, .55).addScaledVector(hor, .35); skyU.uCloudDark.value.copy(zen).multiplyScalar(.45).addScaledVector(hor, .22).addScaledVector(U.uSunCol.value, .06);
  skyU.uExpo.value = mix(U.uExpo.value, 1, .75 * sstep(-6, 4, e)); skyU.uWind.value.set(BL.now * .0016 + sky.hours * .02, BL.now * .0007); skyU.uCloud.value = sky.cloud;
  { const ax = tmpC.set(0, Math.sin(W.lat * DEG), -Math.cos(W.lat * DEG)); skyU.uStar.value.setFromMatrix4(new THREE.Matrix4().makeRotationAxis(ax, (sky.hours / 24 + sky.doy / 365) * 2 * Math.PI)); }
  { const f = sky.lightAz / (2 * Math.PI) * 16, i0 = Math.floor(f) % 16, i1 = (i0 + 1) % 16; U.uHzA.value.set(i0 % 4, Math.floor(i0 / 4), f - Math.floor(f), 0); U.uHzB.value.set(i1 % 4, Math.floor(i1 / 4), 0, 0); }
  U.uT.value = BL.now;
};

/* ---------- The ground: fine rings that travel with you, and the far land built once ---------- */
const ground = BL.ground = { levels: [], far: [], tris: 0 };
/* height in feet, colour of the beds there. From the bottom: dark shale, the yellow mounds and their red top, grey-green clay, then the tan and cream banded walls (read off Damon's pictures) */
const STRATA = [[2480, 112, 106, 96], [2560, 146, 136, 114], [2600, 196, 164, 96], [2636, 174, 118, 90], [2668, 170, 168, 148], [2720, 186, 178, 156], [2750, 198, 180, 150], [2800, 188, 166, 136], [2850, 204, 184, 154],
  [2900, 184, 156, 128], [2950, 208, 190, 162], [3000, 214, 198, 172], [3050, 196, 174, 146], [3100, 220, 206, 182], [3180, 226, 216, 196], [3300, 232, 224, 208]];
function strataTex() {
  const a = new Uint8Array(256 * 4);
  for (let i = 0; i < 256; i++) { const ft = (70 + 230 * (i + .5) / 256 + W.base) * 3.28084; let k = 0; while (k < STRATA.length - 2 && STRATA[k + 1][0] < ft) k++; const A = STRATA[k], B = STRATA[k + 1], t = sstep(0, 1, clamp((ft - A[0]) / (B[0] - A[0]))); for (let c = 0; c < 3; c++) a[i * 4 + c] = Math.round(mix(A[c + 1], B[c + 1], t)); a[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(a, 256, 1, THREE.RGBAFormat, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t;
}

const groundFrag = () => `precision highp float;
varying vec3 vP; varying float vH0, vLogZ; uniform sampler2D tNormal, tCover, tMarks, tStrata; uniform vec4 uHole, uInner; uniform float uLift, uBias, uSeason, uGrassR, uTreeR;
uniform vec3 uClay, uGrassDry, uGrassGreen, uThatch, uSoil, uSilt, uMud, uTrail, uLitter, uWood, uCap, uBand;` + GLSL.noise + GLSL.where + GLSL.rough + GLSL.trail + GLSL.light + GLSL.mask + `
float dsm(float a, float b, float x){ float t = clamp((x - a) / (b - a), 0., 1.); return 6. * t * (1. - t) / (b - a); }
float crack(vec2 p){ vec2 i = floor(p), f = fract(p); float d1 = 9., d2 = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(float(x), float(y)); float d = length(g + vec2(hash12(i + g), hash12(i + g + 37.7)) - f); if (d < d1){ d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return d2 - d1; }
void main(){
  vec2 p = vP.xz; vec2 q = abs(p - uHole.xy); if (uHole.z > 0. && max(q.x, q.y) < uHole.z) discard; if (uInner.z > 0. && abs(p.x) < uInner.x && abs(p.y) < uInner.y) discard;
  float e = edgeIn(p), dist = distance(vP, uCamP); vec2 uv = muv(p), px = vec2(4. / (2. * HALF.x), 0.), pz = vec2(0., 4. / (2. * HALF.y));
  vec3 nt = texture2D(tNormal, uv).rgb, cov = texture2D(tCover, uv).rgb * e, mk = texture2D(tMarks, uv).rgb;
  vec3 n0 = vec3(nt.r * 2.00787 - 1.00787, 0., nt.g * 2.00787 - 1.00787); n0.y = sqrt(max(1. - n0.x * n0.x - n0.z * n0.z, .04));
  if (e < 1.){ vec3 ng = normalize(cross(dFdx(vP), dFdy(vP))); if (ng.y < 0.) ng = -ng; n0 = normalize(mix(ng, n0, e)); }
  vec2 g0 = -n0.xz / n0.y;
  /* the same wash beds, rim and grass benches as the height function, here as slopes and colours */
  float nz = nt.b, w = cov.g + (nz - .5) * .16, bed = smoothstep(.30, .62, w), D = .35 + 2. * mk.b, trail = trailD(p), gap = 1. - smoothstep(10., 30., trail), wd = 1.5 + 28. * gap, sd = (mk.r * 255. - 128.) * .25, gv = cov.r + (nz - .5) * .2, sod = smoothstep(.40, .50, gv);
  vec2 cE = texture2D(tCover, uv + px).rg, cW = texture2D(tCover, uv - px).rg, cS = texture2D(tCover, uv + pz).rg, cN = texture2D(tCover, uv - pz).rg;
  vec2 dWash = vec2(cE.g - cW.g, cS.g - cN.g) / 8., dGrass = vec2(cE.r - cW.r, cS.r - cN.r) / 8.;
  vec2 g = g0 + e * (-D * dsm(.30, .62, w) * dWash + .7 * dsm(.40, .50, gv) * dGrass + uLift * dsm(-wd, wd, sd) * g0 / max(length(g0), .03));
  /* hard beds that stand out as ledges, and gullies down every steep face: drawn in light and shade as far as the eye can tell them apart */
  float rough = smoothstep(.36, .70, length(g0)) * (1. - sod) * (1. - bed) * smoothstep(4., 14., trail) * e, tq = vH0 / LAY + (nz - .5) * .7, fq = fract(tq), lay = floor(tq);
  float far1 = 1. - smoothstep(1400., 3800., dist), far2 = 1. - smoothstep(110., 340., dist); vec2 fl = vec2(.7);
  if (rough > .001 && far1 > 0.){ fl = flutes(p, g0); vec2 fx = flutes(p + vec2(.3, 0.), g0), fz = flutes(p + vec2(0., .3), g0);
    g += rough * far1 * (LEDGE * (dsm(.3, .7, fq) - 1.) * g0 + (vec2(fx.x - fl.x, fz.x - fl.x) * FL1 + vec2(fx.y - fl.y, fz.y - fl.y) * FL2 * far2) / .3); }
  vec3 n = normalize(vec3(-g.x, 1., -g.y)); float sl = degrees(atan(length(g)));
  /* rock: the colour of its bed, and every bed a little its own; some carry a red-brown band */
  float se = vH0 + (vnoise(p * .012) - .5) * 9., farB = 1. - smoothstep(5000., 9500., dist), lh = hash12(vec2(lay, 3.7)), lh2 = hash12(vec2(lay, 9.1));
  vec3 rock = pow(texture2D(tStrata, vec2((se - 70.) / 230., .5)).rgb, vec3(2.2));
  rock = mix(rock, uBand, step(.70, lh) * .7 * smoothstep(0., .08, fq) * (1. - smoothstep(.40, .50, fq)) * farB); rock *= 1. + farB * ((lh2 - .5) * .22 - .10 * smoothstep(.86, .97, fract(tq * 3. + nz * 2.)));
  float st = smoothstep(13., 27., sl); vec3 bare = mix(mix(uClay, rock, .45), rock, st); bare *= mix(1., .82 + .26 * fl.x, rough * far1);
  /* grass: far off the ground carries its colour; where the blades themselves stand, last year's thatch shows between them */
  float gw = mix(.85, sod, e) * (1. - st), nearG = 1. - smoothstep(uGrassR * .55, uGrassR * .95, dist);
  vec3 gcol = mix(uGrassDry, uGrassGreen, clamp(uSeason * (.7 + .6 * vnoise(p * .017)), 0., 1.)) * (.82 + .36 * vnoise(p * .31)); vec3 alb = mix(bare, mix(gcol, mix(uThatch, gcol, .72), nearG), gw);
  /* washes: only the big ones lie bare; their banks show soil, their beds silt and, in the middle of a creek, mud */
  float big = smoothstep(.10, .34, mk.b), bank = smoothstep(.16, .30, w) * (1. - bed); alb = mix(alb, uSoil, bank * .7 * e * big);
  vec3 silt = mix(uSilt, uMud, smoothstep(.72, .95, w) * smoothstep(.45, .8, mk.b)) * (.9 + .2 * vnoise(p * 1.3)); alb = mix(alb, silt, bed * e * mix(.2, 1., big));
  float tr = (1. - smoothstep(.16, .5, trail + (vnoise(p * 1.9) - .5) * .22)) * e * (1. - smoothstep(150., 420., dist)); alb = mix(alb, uTrail, tr * .85);
  alb = mix(alb, uLitter, cov.b * .55); alb = mix(alb, uWood, cov.b * .85 * smoothstep(uTreeR * .7, uTreeR, dist));
  float cap = e * (1. - smoothstep(.9, 2.2, abs(sd))) * (1. - gap); alb = mix(alb, uCap * (.85 + .3 * vnoise(vec2(p.x + p.y, vP.y * 6.) * .7)), cap * .85);
  /* close to the nose: cracked clay in plates a hand wide, its popcorn crust, a lag of dark and pale pebbles, ripples in the silt */
  float nf = 1. - smoothstep(6., 15., dist);
  if (nf > 0.){ float dry = (1. - gw) * (1. - tr), clay = dry * (1. - bed * .5);
    alb *= mix(1., .62, (1. - smoothstep(.02, .075, crack(p * mix(9., 5., bed) + nz * 3.))) * nf * clay);
    vec2 u = mat2(.8, -.6, .6, .8) * p * 31., u2 = mat2(.6, .8, -.8, .6) * p * 53.; float b1 = vnoise(u) * .6 + vnoise(u2) * .4, bx = vnoise(u + vec2(.32, .24)) * .6 + vnoise(u2 + vec2(.3, -.4)) * .4, bz = vnoise(u + vec2(-.24, .32)) * .6 + vnoise(u2 + vec2(.4, .3)) * .4, m2 = vnoise(p * 3.1); n = normalize(n + vec3(b1 - bx, 0., b1 - bz) * .8 * nf * (dry * .8 + .2)); alb *= (1. + (b1 - .5) * .14 * nf) * (1. + (m2 - .5) * .16 * nf);
    vec2 ps = p * 15., pi = floor(ps); float ph = hash12(pi + 1.3); if (ph > .9){ vec2 pc = pi + .5 + (vec2(hash12(pi + 3.1), hash12(pi + 7.7)) - .5) * .5; float pr = .14 + .22 * hash12(pi + 11.3), pd = length((ps - pc) * vec2(1., .8 + .4 * hash12(pi + 2.2)));
      alb = mix(alb, mix(vec3(.085, .075, .065), vec3(.5, .46, .40), step(.55, hash12(pi + 5.5))) * (.8 + .4 * hash12(pi + 8.8)), (1. - smoothstep(pr * .75, pr, pd)) * nf * dry * smoothstep(.9, .93, ph)); }
    float rip = sin(dot(p, vec2(5.1, 3.3)) + 2.5 * vnoise(p * .8)); n = normalize(n + vec3(.12, 0., .08) * rip * bed * nf * e); }
  vec3 col = lightOn(alb, n, sunOver(p) * (1. - plantShade(p))); gl_FragColor = vec4(leave(col, vP), 1.); gl_FragDepth = log2(vLogZ) * uLogFC + uBias; }`;

const ringVert = () => `uniform float uCell, uN; uniform vec2 uOrigin; uniform vec3 uCamP; uniform float uLogFC; varying vec3 vP; varying float vH0, vLogZ;` + GLSL.ground + `
void main(){ vec2 g = position.xz; float d = max(abs(g.x), abs(g.y)), k = clamp((d - (uN * .5 - 12.)) / 8., 0., 1.);
  vec2 p = uOrigin + (g - fract(g * .5) * 2. * k) * uCell;                 /* near the rim of a ring the odd points slide onto the coarser ring's points */
  float y = groundH(p, distance(p, uCamP.xz), vH0); vP = vec3(p.x, y, p.y); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); vLogZ = 1. + gl_Position.w; }`;
const farVert = `attribute float aH0; varying vec3 vP; varying float vH0, vLogZ; void main(){ vP = position; vH0 = aH0; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); vLogZ = 1. + gl_Position.w; }`;

BL.initGround = async (scene, say) => {
  const T = BL.tier, N = T.n, G = new THREE.BufferGeometry(), n1 = N + 1, pos = new Float32Array(n1 * n1 * 3), idx = new Uint32Array(N * N * 6);
  for (let j = 0, k = 0; j <= N; j++) for (let i = 0; i <= N; i++) { pos[k++] = i - N / 2; pos[k++] = 0; pos[k++] = j - N / 2; }
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * n1 + i, b = a + 1, c = a + n1, d = c + 1; if ((i + j) & 1) { idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d; } else { idx[k++] = a; idx[k++] = c; idx[k++] = d; idx[k++] = a; idx[k++] = d; idx[k++] = b; } }
  G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setIndex(new THREE.BufferAttribute(idx, 1));
  Object.assign(U, { tStrata: { value: strataTex() }, uClay: { value: lin(200, 188, 164) }, uGrassDry: { value: lin(170, 152, 106) }, uGrassGreen: { value: lin(108, 120, 72) }, uThatch: { value: lin(126, 118, 82) }, uSoil: { value: lin(120, 98, 74) }, uSilt: { value: lin(192, 172, 142) }, uMud: { value: lin(150, 124, 96) },
    uTrail: { value: lin(164, 146, 118) }, uLitter: { value: lin(70, 66, 50) }, uWood: { value: lin(44, 58, 42) }, uCap: { value: lin(222, 214, 196) }, uBand: { value: lin(160, 104, 82) }, uLift: { value: W.lift }, uGrassR: { value: T.grassR }, uTreeR: { value: T.treeRange } });
  const frag = groundFrag(), mat = (vs, own) => new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, own), vertexShader: vs, fragmentShader: frag });
  const rv = ringVert();
  for (let L = 0; L < T.levels; L++) { const cell = .0625 * Math.pow(2, L), own = { uCell: { value: cell }, uN: { value: N }, uOrigin: { value: new THREE.Vector2() }, uHole: { value: new THREE.Vector4() }, uInner: { value: new THREE.Vector4() }, uBias: { value: L * 1.5e-6 } };
    const m = new THREE.Mesh(G, mat(rv, own)); m.frustumCulled = false; m.renderOrder = L; scene.add(m); ground.levels.push({ m, cell, own, R: N / 2 * cell }); ground.tris += N * N * 2; }
  /* the far land, once: the map's own ground on a coarser lattice, and the country round it */
  const hole = ground.hole = { value: new THREE.Vector4() };
  const build = async (step, x0, z0, nx, nz, ch, inner, bias, skip) => {
    for (let cj = 0; cj < nz; cj += ch) { for (let ci = 0; ci < nx; ci += ch) {
      const w = Math.min(ch, nx - ci), h = Math.min(ch, nz - cj); if (skip && skip(x0 + ci * step, z0 + cj * step, w * step, h * step)) continue;
      const P = new Float32Array((w + 1) * (h + 1) * 3), H0 = new Float32Array((w + 1) * (h + 1)), I = new Uint32Array(w * h * 6); let k = 0, q = 0;
      for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { const x = x0 + (ci + i) * step, z = z0 + (cj + j) * step, o = W.spot(x, z, 0); P[k++] = x; P[k++] = o.h; P[k++] = z; H0[q++] = o.h0; }
      k = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + 1, c = a + w + 1, d = c + 1; if ((ci + i + cj + j) & 1) { I[k++] = a; I[k++] = c; I[k++] = b; I[k++] = b; I[k++] = c; I[k++] = d; } else { I[k++] = a; I[k++] = c; I[k++] = d; I[k++] = a; I[k++] = d; I[k++] = b; } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aH0', new THREE.BufferAttribute(H0, 1)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat(farVert, { uHole: hole, uInner: { value: inner }, uBias: { value: bias } })); m.renderOrder = 20; m.matrixAutoUpdate = false; scene.add(m); ground.far.push(m); ground.tris += w * h * 2; }
      await BL.breath(); }
  };
  say('The far walls'); await build(T.far, -W.hx, -W.hz, 2 * W.hx / T.far, 2 * W.hz / T.far, 64, new THREE.Vector4(), 14e-6);
  say('The country beyond'); await build(T.ring, -W.fx, -W.fx, 2 * W.fx / T.ring, 2 * W.fx / T.ring, 50, new THREE.Vector4(W.hx - 96, W.hz - 96, 1, 0), 20e-6, (x, z, w, h) => x >= -W.hx + 160 && x + w <= W.hx - 160 && z >= -W.hz + 160 && z + h <= W.hz - 160);
};

/* each frame: the rings follow the eyes; every ring leaves a hole for the finer one inside it */
BL.groundStep = cam => {
  let prev = null;
  for (const l of ground.levels) { const s2 = l.cell * 2, o = l.own.uOrigin.value.set(Math.round(cam.x / s2) * s2, Math.round(cam.z / s2) * s2);
    if (prev) l.own.uHole.value.set(prev.own.uOrigin.value.x, prev.own.uOrigin.value.y, prev.R - 1.5 * l.cell, 0); prev = l; }
  ground.hole.value.set(prev.own.uOrigin.value.x, prev.own.uOrigin.value.y, prev.R - 1.5 * BL.tier.far, 0);
};

/* ---------- What grows: junipers, sagebrush, grass. Each is one shape drawn many times, and each throws a real shadow that grows long at low sun ---------- */
const plants = BL.plants = { sets: [], tris: 0 };
/* the small map of plant shadows round you, drawn from straight above each frame: R metres to each side */
const mask = BL.mask = { R: 26, size: 1024, on: true, scene: new THREE.Scene(), cam: new THREE.Camera(), rt: new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, stencilBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }) };
mask.rt.texture.colorSpace = THREE.NoColorSpace; U.tMask = { value: mask.rt.texture }; U.uMask = { value: new THREE.Vector4(0, 0, mask.R, 0) };
const hash2i = (i, j, s) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 362437) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

/* a ball of 20 faces, or 80 when split once, with shared corners */
function icosa(detail) {
  const t = (1 + Math.sqrt(5)) / 2, P = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => { const l = Math.hypot(...v); return v.map(c => c / l); });
  let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let d = 0; d < detail; d++) { const mid = {}, m = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (mid[k] === undefined) { const v = [0, 1, 2].map(c => P[a][c] + P[b][c]), l = Math.hypot(...v); mid[k] = P.push(v.map(c => c / l)) - 1; } return mid[k]; }; const G = [];
    for (const [a, b, c] of F) { const ab = m(a, b), bc = m(b, c), ca = m(c, a); G.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); } F = G; }
  return { P, F };
}
/* shapes are put together from parts: each part a list of points with its own colours */
function shape(parts) {
  const pos = [], nor = [], col = [], idx = []; let base = 0;
  for (const p of parts) { for (let i = 0; i < p.P.length; i++) { pos.push(...p.P[i]); nor.push(...p.N[i]); col.push(...p.C[i]); } for (const f of p.F) idx.push(f[0] + base, f[1] + base, f[2] + base); base += p.P.length; }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.userData.tris = idx.length / 3; return g;
}
function blob(detail, cx, cy, cz, rx, ry, rz, rough, top, bottom, seed) {
  const b = icosa(detail), P = [], N = [], C = [];
  for (const v of b.P) { const k = 1 + rough * (hash12(v[0] * 9.1 + seed, v[1] * 7.3 + v[2] * 5.7) - .5) * 2, x = v[0] * rx * k, y = v[1] * ry * k, z = v[2] * rz * k, l = Math.hypot(x / rx / rx, y / ry / ry, z / rz / rz) || 1, t = clamp(v[1] * .5 + .5 + (hash12(v[2] * 3.3, v[0] * 4.1 + seed) - .5) * .3);
    P.push([cx + x, cy + y, cz + z]); N.push([x / rx / rx / l, y / ry / ry / l, z / rz / rz / l]); C.push([mix(bottom.x, top.x, t), mix(bottom.y, top.y, t), mix(bottom.z, top.z, t)]); }
  return { P, N, C, F: b.F };
}
function trunk(h, r0, r1, c) { const P = [], N = [], C = [], F = [], n = 6; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI + k * .5, r = k ? r1 : r0; P.push([Math.cos(a) * r + k * .05, k * h, Math.sin(a) * r]); N.push([Math.cos(a), .2, Math.sin(a)]); C.push([c.x * (.8 + .4 * k), c.y * (.8 + .4 * k), c.z * (.8 + .4 * k)]); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push([i, n + i, j], [j, n + i, n + j]); } return { P, N, C, F }; }

/* every plant stands on the ground as the ground is drawn that far from the eye. uCut: shown only between these two distances */
const plantHead = () => `attribute vec4 aI; attribute vec3 color; uniform float uRange, uKeep, uRad; uniform vec2 uCut; varying vec3 vC, vN, vP; varying float vLit, vLogZ, vA;` + GLSL.ground + GLSL.light + GLSL.mask + `
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
bool kept(){ return fract(aI.w * 91.7) <= uKeep; }                           /* when the machine cannot keep up, a share of the plants is left out, evenly */
vec3 place(){ float d = distance(aI.xy, uCamP.xz), k = aI.z * step(uCut.x, d) * (1. - step(uCut.y, d)) * (1. - smoothstep(.88, 1., d / uRange)); if (k <= 0. || !kept()) return vec3(aI.x, -9000., aI.y); vec3 q = position * k; q.xz = rot(aI.w * 6.2832) * q.xz; float h0; return vec3(aI.x + q.x, groundH(aI.xy, d, h0) + q.y, aI.y + q.z); }`;
const plantVert = () => plantHead() + `
void main(){ vP = place(); vec3 n = normal; n.xz = rot(aI.w * 6.2832) * n.xz; vN = n; vC = color * (.8 + .4 * fract(aI.w * 7.31)); vLit = sunOver(aI.xy) * (1. - plantShade(aI.xy + normalize(uSun.xz + vec2(1e-4)) * uRad * aI.z)); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); vLogZ = 1. + gl_Position.w; }`;
/* leaves: a darker and a lighter grain, and a ragged outline where the surface turns away from the eye */
const plantFrag = () => `precision highp float; varying vec3 vC, vN, vP; varying float vLit, vLogZ; uniform float uRag, uGrain, uGloss;` + GLSL.noise + GLSL.where + GLSL.light + `
void main(){ vec3 n = normalize(vN), v = normalize(vP - uCamP); float f = vnoise(vP.xz * 5.3 + vP.y * 3.7), f2 = vnoise(vP.xz * 15. + vP.y * 11.);
  if (uRag > 0. && f2 < (.42 - abs(dot(n, v))) * 2.2 * uRag) discard;
  vec3 alb = vC * mix(1., .5 + .9 * f * (.6 + .8 * f2), uGrain); n = normalize(n + vec3(0., .3 * uGrain, 0.));
  vec3 col = lightOn(alb, n, vLit) + alb * uSunCol * vLit * .18 * uGrain * pow(max(dot(v, uSun), 0.), 3.) + uSunCol * vLit * uGloss * .5 * pow(max(dot(reflect(v, n), uSun), 0.), 48.); gl_FragColor = vec4(leave(col, vP), 1.); gl_FragDepth = log2(vLogZ) * uLogFC; }`;
/* the shadow: every point of the shape slides along the light until it meets the ground. Each spot of ground is darkened once, however many shadows cross there */
const shadeVert = () => plantHead() + `
uniform float uReach, uInMask;
void main(){ float h0, t = 0., far = distance(aI.xy, uCamP.xz);
  if (uSun.y < .012 || far > uReach || !kept()){ gl_Position = vec4(2., 2., 2., 1.); vA = 0.; vLogZ = 1.; return; }
  vec3 P = place(), Q = P;
  for (int i = 0; i < 3; i++){ Q = P - uSun * t; t += (Q.y - groundH(Q.xz, distance(Q.xz, uCamP.xz), h0)) / uSun.y; }
  float lim = 26. * aI.z + 6.; t = clamp(t, 0., lim); Q = P - uSun * t; Q.y = groundH(Q.xz, distance(Q.xz, uCamP.xz), h0) + .012;
  vA = (1. - smoothstep(.55, 1., t / lim)) * sunOver(Q.xz) * smoothstep(.012, .05, uSun.y) * (1. - smoothstep(.8, 1., far / uReach)) * mix(1., maskEdge(Q.xz), uInMask); vP = Q; gl_Position = projectionMatrix * viewMatrix * vec4(Q, 1.); vLogZ = 1. + gl_Position.w; }`;
const shadeFrag = `precision highp float; varying float vA, vLogZ; uniform vec3 uShade; uniform float uLogFC; void main(){ if (vA < .02) discard; gl_FragColor = vec4(1. - vA * uShade, 1.); gl_FragDepth = log2(vLogZ * .9990) * uLogFC; }`;
/* the same shadow drawn from straight above into the small map: where several cross, the darkest counts */
const maskVert = () => plantHead() + `
uniform float uReach;
void main(){ float h0, t = 0., far = distance(aI.xy, uCamP.xz), lim = 26. * aI.z + 6.;
  if (uSun.y < .012 || far > min(uReach, uMask.z * 1.5 + lim) || !kept()){ gl_Position = vec4(2., 2., 2., 1.); vA = 0.; return; }
  vec3 P = place(), Q = P; for (int i = 0; i < 3; i++){ Q = P - uSun * t; t += (Q.y - groundH(Q.xz, distance(Q.xz, uCamP.xz), h0)) / uSun.y; }
  t = clamp(t, 0., lim); Q = P - uSun * t; vA = (1. - smoothstep(.55, 1., t / lim)) * smoothstep(.012, .05, uSun.y) * (1. - smoothstep(.8, 1., far / uReach));
  gl_Position = vec4((Q.x - uMask.x) / uMask.z, (uMask.y - Q.z) / uMask.z, 0., 1.); }`;
const maskFrag = `precision highp float; varying float vA; void main(){ gl_FragColor = vec4(vA, 0., 0., 1.); }`;
/* grass: a tuft of blades, each bent its own way and swaying; some green, some last year's straw */
const grassVert = () => `attribute vec4 aI; attribute vec3 color; uniform float uRange, uKeep, uSeason, uT; uniform vec3 uGrassDry, uGrassGreen; varying vec3 vC, vP; varying float vLit, vLogZ;` + GLSL.ground + GLSL.light + GLSL.mask + `
void main(){ if (fract(aI.w * 91.7) > uKeep){ gl_Position = vec4(2., 2., 2., 1.); vLogZ = 1.; return; } float h0, d = distance(aI.xy, uCamP.xz), a = aI.w * 6.2832 + color.b * 6.2832, k = aI.z * (.55 + .9 * color.g) * (1. - smoothstep(.7, 1., d / uRange)) * smoothstep(.16, .5, d), t = position.y, c = cos(a), s = sin(a);
  vec3 q = vec3(position.x * .011 * (1. - .7 * t) * (.6 + aI.z), t * k, .025 + color.r * t * t * .36 * k); q.xz = mat2(c, -s, s, c) * q.xz;
  float sway = sin(uT * 1.6 + aI.x * .9 + aI.y * .7 + color.g * 6.) * .5 + sin(uT * 2.7 + aI.x * 2.1 + color.b * 9.) * .25; q.x += sway * .06 * t * t * k; q.z += sway * .035 * t * t * k;
  vP = vec3(aI.x + q.x, groundH(aI.xy, d, h0) - .015 + q.y, aI.y + q.z); float straw = step(.62 - .3 * (1. - uSeason), fract(color.g * 7.7 + aI.w * 3.1));
  vec3 tip = mix(mix(uGrassDry, uGrassGreen, uSeason) * 1.25, uGrassDry * 1.35, straw), root = mix(uGrassGreen * .45, uGrassDry * .5, straw);
  vC = mix(root, tip, t) * (.8 + .4 * fract(aI.w * 13.7)); vLit = sunOver(aI.xy) * (1. - plantShade(aI.xy)); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); vLogZ = 1. + gl_Position.w; }`;
const grassFrag = () => `precision highp float; varying vec3 vC, vP; varying float vLit, vLogZ;` + GLSL.where + GLSL.light + `
void main(){ vec3 v = normalize(vP - uCamP); vec3 col = vC * (uSunCol * vLit * (.34 + .3 * uSun.y + .7 * pow(max(dot(v, uSun), 0.), 3.)) + uSkyCol * .8 + uGndCol * .3); gl_FragColor = vec4(leave(col, vP), 1.); gl_FragDepth = log2(vLogZ) * uLogFC; }`;

function scatter(o) {
  const arr = new Float32Array(o.max * 4), attr = new THREE.InstancedBufferAttribute(arr, 4); attr.setUsage(THREE.DynamicDrawUsage); o.geo.setAttribute('aI', attr); o.geo.instanceCount = 0;
  const own = { uRange: { value: o.range }, uReach: { value: o.reach || o.range }, uCut: { value: new THREE.Vector2(o.cut ? o.cut[0] : 0, o.cut ? o.cut[1] : 1e9) }, uKeep: { value: 1 }, uRad: { value: o.rad || .5 }, uInMask: { value: o.shadeOnly ? 0 : 1 }, uRag: { value: o.rag || 0 }, uGrain: { value: o.grain === undefined ? 1 : o.grain }, uGloss: { value: o.gloss || 0 } };
  if (!o.shadeOnly) { const m = new THREE.Mesh(o.geo, new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, own), vertexShader: o.grass ? grassVert() : plantVert(), fragmentShader: o.grass ? grassFrag() : plantFrag(), side: o.grass ? THREE.DoubleSide : THREE.FrontSide })); m.frustumCulled = false; m.renderOrder = 40; BL.scene.add(m); o.m = m; }
  const s = Object.assign(o, { arr, attr, own, reach0: own.uReach.value, at: new V3(1e9, 0, 0), back: new Float32Array(o.max * 4), job: null, count: 0 });
  if (!o.grass && o.reach !== 0) { const sh = new THREE.Mesh(o.geo, new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, own), vertexShader: shadeVert(), fragmentShader: shadeFrag, side: THREE.FrontSide, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
      stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilFuncMask: 0xff, stencilWriteMask: 0xff, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.IncrementStencilOp }));
    sh.frustumCulled = false; sh.renderOrder = 30; BL.scene.add(sh); s.sh = sh;
    if (!o.shadeOnly) { const mm = new THREE.Mesh(o.geo, new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, own), vertexShader: maskVert(), fragmentShader: maskFrag, side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); mm.frustumCulled = false; mask.scene.add(mm); } }
  if (!o.fixed) plants.sets.push(s); return s;
}
/* choose where things stand round a centre. It is the same choice every time for the same ground, and it is made a little each frame */
function* choose(s, cx, cz) {
  const c = s.cell, R = s.range, r0 = s.inner || 0, A = s.back, i0 = Math.floor((cx - R) / c), i1 = Math.floor((cx + R) / c), j0 = Math.floor((cz - R) / c), j1 = Math.floor((cz + R) / c); let n = 0, done = 0;
  for (let j = j0; j <= j1 && n < s.max; j++) for (let i = i0; i <= i1 && n < s.max; i++) {
    const x = (i + hash2i(i, j, s.salt)) * c, z = (j + hash2i(i, j, s.salt + 1)) * c, d2 = (x - cx) * (x - cx) + (z - cz) * (z - cz);
    if (d2 <= R * R && d2 >= r0 * r0) { const h = hash2i(i, j, s.salt + 2), size = s.pick(x, z, h); if (size > 0) { A[n * 4] = x; A[n * 4 + 1] = z; A[n * 4 + 2] = size; A[n * 4 + 3] = hash2i(i, j, s.salt + 3); n++; } }
    if (++done % s.batch === 0) yield; }
  s.arr.set(A.subarray(0, n * 4)); s.attr.needsUpdate = true; s.geo.instanceCount = n; s.count = n; s.at.set(cx, 0, cz);
}
const cov = (x, z, ch) => bil4(W.cov, W.w, W.h, (x + W.hx) / W.cell - .5, (z + W.hz) / W.cell - .5, ch), inMap = (x, z) => Math.abs(x) < W.hx - 20 && Math.abs(z) < W.hz - 20;

BL.initPlants = () => {
  const T = BL.tier, jt = lin(64, 80, 52), jb = lin(22, 32, 22), tk = lin(96, 84, 70), st = lin(128, 140, 112), sb = lin(58, 66, 52), D = T.id === 'high' ? 1 : 0; U.uShade = { value: new V3(.5, .5, .5) };
  /* a Rocky Mountain juniper: leaves down to the ground, a cone of rounded masses */
  const junNear = shape([trunk(.34, .06, .04, tk), blob(D, 0, .30, 0, .44, .30, .42, .22, jt, jb, 1), blob(D, .15, .50, .06, .33, .30, .31, .22, jt, jb, 2), blob(0, -.15, .46, -.10, .31, .28, .33, .22, jt, jb, 3), blob(0, .02, .52, .19, .27, .26, .25, .2, jt, jb, 4), blob(0, 0, .76, 0, .25, .26, .24, .2, jt, jb, 5), blob(0, .03, .95, -.02, .14, .17, .14, .18, jt, jb, 6)]);
  const junFar = shape([blob(0, 0, .52, 0, .42, .52, .40, .14, jt, jb, 7)]);
  const sage = shape([blob(0, 0, .22, 0, .34, .26, .32, .3, st, sb, 8), blob(0, .3, .17, .12, .26, .2, .24, .3, st, sb, 9), blob(0, -.27, .18, -.12, .25, .21, .26, .3, st, sb, 10), blob(0, .05, .16, -.3, .22, .18, .2, .3, st, sb, 12), blob(0, -.1, .15, .28, .2, .17, .2, .3, st, sb, 13)]);
  /* a tuft: eight blades. In colour: red how far the blade leans, green its own chance, blue which way it faces */
  const blade = [], nB = T.id === 'low' ? 5 : 8; for (let b = 0; b < nB; b++) { const lean = .3 + .7 * hash12(b, 3), r = hash12(b, 9); for (const [x, y] of [[-1, 0], [1, 0], [-.8, .5], [.8, .5], [0, 1]]) blade.push({ P: [x, y, 0], C: [lean, r, b / nB + r * .1] }); }
  const gp = { P: blade.map(v => v.P), N: blade.map(() => [0, 1, 0]), C: blade.map(v => v.C), F: [] }; for (let b = 0; b < nB; b++) { const o = b * 5; gp.F.push([o, o + 1, o + 2], [o + 1, o + 3, o + 2], [o + 2, o + 3, o + 4]); }
  const jun = (x, z, h) => inMap(x, z) && h < cov(x, z, 2) * .95 ? 2.1 + 2.6 * fract(h * 97.3) : 0;
  scatter({ geo: junNear, max: 1200, range: 86, cell: 4.6, salt: 11, batch: 500, redo: 9, pick: jun, reach: 86, cut: [0, 70], rag: 1 });
  scatter({ geo: junFar, kind: 'far', max: T.trees, range: T.treeRange, inner: 36, cell: 4.6, salt: 11, batch: 4000, redo: 30, pick: jun, reach: T.treeShade, cut: [70, 1e9] });
  scatter({ geo: sage, kind: 'sage', max: T.sage, range: 95, cell: 2.7, salt: 23, batch: 1500, redo: 9, reach: 70, rag: 1, pick: (x, z, h) => { if (!inMap(x, z)) return 0; const g = cov(x, z, 0), w = cov(x, z, 1), j = cov(x, z, 2), p = (.10 * g + .05 * (1 - g) + .5 * sstep(.04, .2, w) * (1 - sstep(.3, .5, w))) * (1 - j) * (1 - sstep(.45, .6, w)) * (.3 + 1.4 * vnoise(x * .021, z * .021)); return h < p ? .45 + .7 * fract(h * 53.1) : 0; } });
  scatter({ geo: shape([gp]), grass: true, max: T.grass, range: T.grassR, cell: .31, salt: 37, batch: 4000, redo: 1.1, pick: (x, z, h) => { if (!inMap(x, z) || W.trailAt(x, z) < .5) return 0; const g = cov(x, z, 0), w = cov(x, z, 1), nz = W.wob(x, z), p = sstep(.40, .50, g + (nz - .5) * .2) * (1 - sstep(.25, .5, w + (nz - .5) * .16) * sstep(.1, .34, bil4(W.mk, W.w, W.h, (x + W.hx) / W.cell - .5, (z + W.hz) / W.cell - .5, 2))) * (.5 + .55 * vnoise(x * .9, z * .9)); return h < p ? .24 + .34 * fract(h * 71.7) : 0; } });
  /* your own shadow: a hare's, with its ears and its antlers */
  { const k = lin(40, 40, 40), b = (cx, cy, cz, rx, ry, rz, i) => blob(0, cx, cy, cz, rx, ry, rz, 0, k, k, 20 + i), parts = [b(0, .13, .03, .075, .085, .17, 0), b(0, .12, .14, .085, .095, .10, 1), b(0, .235, -.15, .05, .055, .07, 2), b(0, .13, .26, .03, .03, .03, 3)];
    for (const s of [-1, 1]) parts.push(b(s * .034, .385, -.115, .016, .12, .03, 4), b(s * .06, .35, -.17, .009, .085, .013, 5), b(s * .088, .39, -.21, .007, .045, .013, 6), b(s * .046, .42, -.145, .007, .04, .01, 7), b(s * .074, .44, -.178, .006, .036, .009, 8));
    plants.self = scatter({ geo: shape(parts), max: 1, range: 1e6, reach: 1e6, shadeOnly: true, fixed: true }); }
  for (const s of plants.sets) plants.tris += s.geo.userData.tris * s.max;
};
/* drawing less, in three steps, for a machine that cannot keep up: thinner grass and brush, fewer far trees, shorter and then no plant shadows */
BL.shed = n => { plants.shedN = n; for (const s of plants.sets) { const k = s.grass ? [1, .6, .35, .15][n] : s.kind === 'sage' ? [1, .7, .45, .3][n] : s.kind === 'far' ? [1, .8, .6, .45][n] : 1; s.own.uKeep.value = k; s.own.uReach.value = s.reach0 * [1, .6, .35, 0][n]; } };
/* the nearest thing of one kind (by its salt) to where you stand: for looking at them in tests */
BL.nearest = (salt, R = 1500) => { const s = plants.sets.find(s => s.salt === salt); if (!s) return null; const c = s.cell, cx = BL.me.x, cz = BL.me.z; let best = null, bd = 1e18;
  for (let j = Math.floor((cz - R) / c); j <= (cz + R) / c; j++) for (let i = Math.floor((cx - R) / c); i <= (cx + R) / c; i++) { const x = (i + hash2i(i, j, s.salt)) * c, z = (j + hash2i(i, j, s.salt + 1)) * c, d = (x - cx) * (x - cx) + (z - cz) * (z - cz); if (d < bd && s.pick(x, z, hash2i(i, j, s.salt + 2)) > 0) { bd = d; best = [x, z]; } } return best; };
/* draws the small shadow map for this frame. It is centred on whole steps of its own grain, so it does not shimmer as you move */
BL.maskStep = (r, cam, back) => { const on = mask.on && U.uSun.value.y > .012, g = 2 * mask.R / mask.size; U.uMask.value.set(Math.round(cam.x / g) * g, Math.round(cam.z / g) * g, mask.R, on ? 1 : 0); if (!on) return;
  const xr = r.xr.enabled; r.xr.enabled = false; r.setRenderTarget(mask.rt); r.setClearColor(0x000000, 1); r.clear(); r.render(mask.scene, mask.cam); r.setRenderTarget(back); r.setClearColor(0x0b0a09, 1); r.xr.enabled = xr; };
BL.plantStep = (cam, all) => {
  for (const s of plants.sets) {
    if (!s.job && Math.hypot(cam.x - s.at.x, cam.z - s.at.z) > s.redo) s.job = choose(s, cam.x, cam.z);
    if (s.job) { let r = s.job.next(); while (all && !r.done) r = s.job.next(); if (r.done) s.job = null; }
  }
  /* how dark a shadow is: what the light itself gave that spot, against what the sky still gives it */
  { const L = U.uSunCol.value, A = U.uSkyCol.value, e = Math.max(U.uSun.value.y, 0) * .92; U.uShade.value.set(L.x * e / (L.x * e + A.x + 1e-5), L.y * e / (L.y * e + A.y + 1e-5), L.z * e / (L.z * e + A.z + 1e-5)); }
  { const s = plants.self, on = BL.me.size === 'hare' && !BL.q.get('noself'); s.geo.instanceCount = on ? 1 : 0; if (on) { s.arr[0] = BL.me.x; s.arr[1] = BL.me.z; s.arr[2] = BL.me.S * BL.head.H / .30; s.arr[3] = (BL.me.yaw + BL.head.yaw) / (2 * Math.PI); s.attr.needsUpdate = true; } }
};

/* ---------- Things that are just out there: skulls, bones, shells, agates, fossils, a horseshoe, and bison. Nothing to do with them but see them.
   Each is put together from rounded lumps and turned shapes, stands where its kind would lie, and is the same at the same spot every visit ---------- */
function turn3(part, ax, ay, az, tx = 0, ty = 0, tz = 0) {        /* turn a part about its own middle (x, then y, then z), then move it */
  const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az), R = v => { let [x, y, z] = v, t = y * cx - z * sx; z = y * sx + z * cx; y = t; t = x * cy + z * sy; z = -x * sy + z * cy; x = t; t = x * cz - y * sz; y = x * sz + y * cz; x = t; return [x, y, z]; };
  part.P = part.P.map(v => { const r = R(v); return [r[0] + tx, r[1] + ty, r[2] + tz]; }); part.N = part.N.map(R); return part;
}
/* a shape turned on a lathe round the y axis. prof: [radius, height] from the bottom up. col(i, a): colour of ring i at angle a */
function lathe(prof, n, col) {
  const P = [], N = [], C = [], F = [], m = prof.length;
  for (let i = 0; i < m; i++) { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(m - 1, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; for (let j = 0; j < n; j++) { const t = j / n * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), k = col(i, t); P.push([prof[i][0] * c, prof[i][1], prof[i][0] * s]); N.push([c * dy / l, -dr / l, s * dy / l]); C.push([k.x, k.y, k.z]); } }
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; F.push([a, c, b], [b, c, d]); } return { P, N, C, F };
}
const paint = (part, fn) => { part.C = part.P.map((v, i) => { const c = fn(v, i); return [c.x, c.y, c.z]; }); return part; };
const shade = (c, k) => new V3(c.x * k, c.y * k, c.z * k);

BL.initThings = async () => {
  const bone = lin(228, 218, 198), boneLo = lin(168, 154, 132), dark = lin(52, 44, 36), rust = lin(126, 76, 46), rustLo = lin(74, 46, 32), clay = lin(200, 188, 164), horn = lin(128, 104, 76), hornLo = lin(70, 56, 42), fos = lin(156, 132, 106), fosLo = lin(104, 88, 70);
  const b = (d, cx, cy, cz, rx, ry, rz, top, bot, seed, rough = .12) => blob(d, cx, cy, cz, rx, ry, rz, rough, top, bot, seed);
  /* where a thing may lie: s.g grass, s.w wash, s.big how big the wash, s.j juniper, s.sl slope in degrees, s.ft feet above the sea */
  const S = {}, O = {}, site = (x, z) => { if (!inMap(x, z)) return null; const o = W.spot(x, z, 0, O), fx = (x + W.hx) / W.cell - .5, fz = (z + W.hz) / W.cell - .5, nx = bil4(W.nrm, W.w, W.h, fx, fz, 0) * 2.00787 - 1.00787, nz = bil4(W.nrm, W.w, W.h, fx, fz, 1) * 2.00787 - 1.00787;
    S.g = o.grass; S.w = o.wash; S.big = o.size; S.j = o.jun; S.sl = Math.asin(Math.min(1, Math.hypot(nx, nz))) / DEG; S.ft = (o.h0 + W.base) * 3.28084; S.trail = o.trail; S.sd = o.sd; return S; };
  const flat = s => s.sl < 7 && s.w < .25 && s.trail > 3 && Math.abs(s.sd) > 6, bare = s => 1 - sstep(.15, .5, s.g), size = h => .85 + .3 * fract(h * 61.3);
  const put = (geo, o) => { const inner = o.pick, most = o.most === undefined ? .13 : o.most; o.pick = (x, z, h) => h > most ? 0 : inner(x, z, h); return scatter(Object.assign({ geo, max: 400, range: 70, reach: 45, batch: 3000, redo: 8, grain: .22 }, o)); };   /* most: no square is likelier than this to hold one, so the ground is looked at only where the square's own number is below it */

  /* a bison's skull, bleached: the long face, the horn cores, the dark of the eyes */
  { const p = [b(1, 0, .09, .02, .125, .085, .19, bone, boneLo, 31), b(0, 0, .06, -.23, .07, .05, .13, bone, boneLo, 32), b(0, 0, .035, -.34, .05, .035, .05, boneLo, boneLo, 33)];
    for (const s of [-1, 1]) p.push(b(0, s * .15, .125, .09, .06, .036, .042, bone, boneLo, 34), b(0, s * .235, .16, .09, .045, .04, .036, bone, boneLo, 35), b(0, s * .295, .225, .08, .026, .055, .026, boneLo, bone, 36), b(0, s * .088, .10, -.055, .032, .03, .04, dark, dark, 37, 0));
    put(shape(p.map(q => turn3(q, .08, 0, .12, 0, -.012, 0))), { cell: 70, salt: 101, pick: (x, z, h) => { const s = site(x, z); return s && flat(s) && h < .05 * bare(s) + .016 + .05 * sstep(.05, .25, s.w) ? size(h) : 0; } }); }
  /* a bighorn ram's skull with both curls of horn */
  { const p = [b(1, 0, .13, 0, .08, .075, .13, bone, boneLo, 41), b(0, 0, .10, -.16, .045, .04, .09, bone, boneLo, 42)];
    for (const s of [-1, 1]) { for (let k = 0; k < 11; k++) { const f = k / 10, a = f * 1.45 * Math.PI, r = mix(.046, .011, f); p.push(b(0, s * (.085 + .075 * f), .15 + .125 * Math.cos(a), .02 + .125 * Math.sin(a), r, r, r * 1.25, k % 2 ? horn : hornLo, hornLo, 43 + k, .1)); } p.push(b(0, s * .055, .14, -.06, .022, .022, .028, dark, dark, 55, 0)); }
    put(shape(p.map(q => turn3(q, -.1, 0, -.18))), { cell: 105, salt: 103, pick: (x, z, h) => { const s = site(x, z); return s && s.trail > 3 && s.sl > 5 && s.sl < 15 && s.w < .2 && h < .06 * bare(s) ? size(h) : 0; } }); }
  /* a bison's backbone on stony ground, a few ribs still by it */
  { const p = []; for (let k = 0; k < 11; k++) { const z = (k - 5) * .086, w = 1 - Math.abs(k - 5) * .05; p.push(b(0, .006 * Math.sin(k * 1.7), .034, z, .032 * w, .03 * w, .036, bone, boneLo, 60 + k), b(0, .01 * Math.sin(k * 1.7), .085 * w, z, .008, .05 * w, .02, bone, boneLo, 75 + k)); }
    for (const [k, s, len] of [[2, 1, 6], [4, -1, 7], [5, 1, 7], [7, -1, 6], [8, 1, 5]]) for (let i = 1; i <= len; i++) { const f = i / len; p.push(b(0, s * (.03 + .26 * f), .02 + .028 * Math.sin(f * 3.1), (k - 5) * .086 + .11 * f * f, .026, .011, .013, bone, boneLo, 90 + k * 9 + i, .05)); }
    put(shape(p), { cell: 95, salt: 105, pick: (x, z, h) => { const s = site(x, z); return s && flat(s) && h < .045 * bare(s) + .008 ? size(h) : 0; } }); }
  /* an old artillery shell, nose down in the ground, rusted through its paint; the band near its base has gone green */
  { const verd = lin(96, 124, 104), body = lathe([[.0, 0], [.047, 0], [.0525, .012], [.0525, .045], [.056, .05], [.056, .068], [.0525, .073], [.0525, .25], [.049, .30], [.041, .35], [.029, .395], [.014, .425], [0, .432]], 12, (i, a) => i === 4 || i === 5 ? verd : shade(hash12(i * 3.1, Math.floor(a * 2)) > .5 ? rust : rustLo, .8 + .5 * hash12(i * 7.7, a * 5)));
    put(shape([turn3(body, 2.25, 0, .2, 0, .19, 0)]), { cell: 120, salt: 107, pick: (x, z, h) => { const s = site(x, z); return s && flat(s) && h < .05 ? .9 + .7 * fract(h * 91.7) : 0; } }); }
  /* a horseshoe, rusted thin */
  { const p = []; for (let k = 0; k <= 12; k++) { const a = (k / 12 - .5) * 1.5 * Math.PI, r = .058; p.push(turn3(b(0, 0, 0, 0, .0105, .0055, .017, rust, rustLo, 120 + k, .2), 0, -a, 0, Math.sin(a) * r * .9, .006, -Math.cos(a) * r)); }
    put(shape(p.map(q => turn3(q, .1, 0, .05))), { cell: 130, salt: 109, range: 40, reach: 20, pick: (x, z, h) => { const s = site(x, z); return s && flat(s) && h < .05 ? 1 : 0; } }); }
  /* Fairburn agates: banded stones, each on the little foot of clay the rain has left under it */
  { const cols = [lin(150, 58, 40), lin(214, 132, 64), lin(238, 228, 212), lin(62, 40, 34), lin(206, 150, 128), lin(176, 84, 52), lin(240, 214, 170)];
    const stone = seed => paint(b(2, 0, .058, 0, .042, .03, .036, bone, bone, seed, .2), v => { const d = Math.hypot(v[0] - .02, (v[1] - .05) * 1.4, v[2] + .012) * 46 + 2.2 * hash12(v[0] * 40 + seed, v[2] * 40); return cols[Math.floor(d + seed) % cols.length]; });
    const foot = lathe([[.034, -.02], [.03, .0], [.022, .022], [.02, .034]], 8, () => clay);
    for (const [seed, salt] of [[1, 111], [4, 113]]) put(shape([stone(seed), foot]), { cell: 8, salt, max: 300, range: 34, reach: 16, gloss: .7, grain: .05, pick: (x, z, h) => { const s = site(x, z); return s && s.sl < 9 && s.trail > 1.5 && h < .03 * bare(s) * (1 - sstep(.5, .8, s.w)) + .05 * sstep(.25, .45, s.w) * sstep(.2, .4, s.big) * (1 - sstep(.7, .9, s.w)) ? .7 + 1.1 * fract(h * 77.1) : 0; } }); }
  /* a fossil turtle: the dome of its shell, in plates, weathering out of the clay */
  { const dome = paint(b(2, 0, .012, 0, .17, .085, .21, fos, fosLo, 131, .05), v => { const u = v[0] * 17, w = v[2] * 15 + (Math.floor(u) % 2) * .5, seam = Math.min(Math.abs(u - Math.round(u)), Math.abs(w - Math.round(w))); return shade(v[1] > .05 ? fos : fosLo, seam < .09 ? .5 : .9 + .2 * hash12(Math.round(u), Math.round(w))); });
    put(shape([turn3(dome, .12, 0, -.1)]), { cell: 62, salt: 115, pick: (x, z, h) => { const s = site(x, z); return s && s.trail > 3 && s.sl > 2 && s.sl < 15 && s.w < .2 && s.ft < 2930 && h < .055 * bare(s) ? .7 + .6 * fract(h * 37.9) : 0; } }); }
  /* a piece of jaw with its teeth still in it */
  { const p = [], en = lin(64, 50, 44), tip = lin(196, 190, 180); for (let k = 0; k < 8; k++) { const a = (k / 7 - .5) * .9, x = Math.sin(a) * .16, z = (1 - Math.cos(a)) * .16; p.push(b(0, x, .022, z, .026, .02, .02, fos, fosLo, 140 + k)); if (k > 0 && k < 7) p.push(b(0, x, .05, z - .004, .012, .016, .012, tip, en, 150 + k, .2)); }
    put(shape(p.map(q => turn3(q, 0, .4, .08))), { cell: 75, salt: 117, range: 45, reach: 20, pick: (x, z, h) => { const s = site(x, z); return s && s.trail > 3 && s.sl > 2 && s.sl < 15 && s.w < .2 && s.ft < 2930 && h < .05 * bare(s) ? .8 + .6 * fract(h * 53.3) : 0; } }); }
  await BL.breath();
  /* bison: a few herds on the grass and a bull here and there by himself. They stand and graze; for now they do not move */
  { const top = lin(92, 66, 46), lo = lin(40, 30, 24), hd = lin(52, 38, 30), hn = lin(44, 40, 36), herd = (x, z) => { const ci = Math.floor(x / 800), cj = Math.floor(z / 800); if (hash2i(ci, cj, 301) > .42) return 9; const hx = (ci + .25 + .5 * hash2i(ci, cj, 302)) * 800, hz = (cj + .25 + .5 * hash2i(ci, cj, 303)) * 800; return Math.hypot(x - hx, z - hz) / 75; };
    const bison = up => { const hy = up ? 1.22 : .60, hz = up ? -1.30 : -1.26, p = [b(1, 0, 1.05, .25, .42, .50, .95, top, lo, 201, .1), b(1, 0, 1.40, -.45, .40, .54, .56, top, lo, 202, .12), b(0, 0, 1.0, 1.05, .36, .42, .42, top, lo, 203, .1), b(0, 0, (1.15 + hy) / 2, -.98, .30, .40, .40, hd, lo, 204, .12), b(1, 0, hy, hz, .24, .29, .35, hd, lo, 205, .1), b(0, 0, hy - .26, hz + .04, .10, .17, .14, lo, lo, 206, .2), b(0, 0, .82, 1.50, .03, .30, .03, lo, lo, 207, .1)];
      for (const s of [-1, 1]) p.push(b(0, s * .29, hy + .16, hz + .08, .05, .08, .05, hn, hn, 208, .05), b(0, s * .345, hy + .27, hz + .08, .03, .075, .03, hn, hn, 209, .05), b(0, s * .2, .40, -.42, .085, .42, .10, lo, lo, 210, .08), b(0, s * .2, .40, .95, .085, .42, .11, lo, lo, 211, .08)); return shape(p); };
    const pick = (salt, lone) => (x, z, h) => { const d = herd(x, z); if (h >= (d < 1 ? .2 * (1 - d * .7) : lone)) return 0; const s = site(x, z); return s && s.g >= .8 && s.sl <= 5 && s.w <= .2 && s.trail >= 12 ? .86 + .3 * fract(h * 23.7) : 0; };
    put(bison(false), { most: 1, rad: 1.9, cell: 17, salt: 131, max: 500, range: BL.tier.treeRange, reach: 200, batch: 6000, redo: 30, grain: .6, rag: .35, pick: pick(131, .0007) });
    put(bison(true), { most: 1, rad: 1.9, cell: 23, salt: 133, max: 300, range: BL.tier.treeRange, reach: 200, batch: 6000, redo: 30, grain: .6, rag: .35, pick: pick(133, .0006) }); }
};

/* ---------- You, the jackalope: the head, the feet, and what the ground allows ---------- */
const M4 = THREE.Matrix4, Q4 = THREE.Quaternion, UPY = new V3(0, 1, 0);
/* eye: how high the eyes are carried. tall: on the hind legs. v: creeping, loping, running, in metres a second */
const SIZES = { hare: { eye: .30, tall: .62, v: [1.6, 6, 12], name: 'A jackalope: eyes a foot above the ground' }, person: { eye: 1.7, tall: 1.7, v: [1.6, 5, 11], name: 'On two legs, as tall as a person' }, giant: { eye: 70, tall: 200, v: [45, 140, 340], name: 'High over the land' } };
const me = BL.me = { x: 0, z: 0, y: 0, yaw: 0, size: 'hare', S: .19, vx: 0, vz: 0, speed: 0, blocked: 0, onTrail: false, steep: 0, place: 0, walked: 0, veil: 0, tunnel: 0, comfort: true };
const head = BL.head = { p: new V3(0, 1.6, 0), q: new Q4(), last: new V3(0, 1.6, 0), yaw: 0, H: 1.6, body: 0 };      /* the head in the player's own room, in metres, as the seat sees it */
const seat = { o: new V3(), yaw: 0, ready: false }, xrToRig = new M4(), flat = BL.flat = { yaw: 0, pitch: -.04 };
const rig = BL.rig = new THREE.Group(), cam = BL.cam = new THREE.PerspectiveCamera(72, 1.6, .02, 30000); rig.add(cam); rig.matrixAutoUpdate = false;
const eyeP = BL.eye = new V3();                                                    /* where the eyes are in the world */
const inp = BL.inp = { mx: 0, mz: 0, run: false, slow: false, stand: false, time: 0, hit: {} }, EDGE = 330;
const _a = new V3(), _q = new Q4(), _m = new M4(), _s = new V3(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _o = {}, _g = {};
const yawOf = q => { _a.set(0, 0, -1).applyQuaternion(q); return Math.atan2(-_a.x, -_a.z); };
try { me.comfort = localStorage.getItem('bl:comfort') !== '0'; } catch (e) { }

/* a shell close round the head: darkness between two places, blinders while the ground rushes by */
const shell = new THREE.Mesh(new THREE.SphereGeometry(.16, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: { uV: { value: 0 }, uB: { value: 0 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'precision highp float; varying vec3 vD; uniform float uV, uB; void main(){ float c = -normalize(vD).z, e = 1. - smoothstep(.50, .80, c); gl_FragColor = vec4(0., 0., 0., max(uV, e * uB)); }' }));
shell.renderOrder = 2000; shell.frustumCulled = false; shell.visible = false; rig.add(shell);

BL.setSize = (id, now) => { if (!SIZES[id]) return; me.size = id; if (now) me.S = SIZES[id].eye / head.H; try { localStorage.setItem('bl:size', id); } catch (e) { } };
/* stand somewhere at once. yaw in degrees, 0 looks north, 90 west */
BL.goTo = (x, z, yawDeg) => { me.x = clamp(x, -W.hx + EDGE, W.hx - EDGE); me.z = clamp(z, -W.hz + EDGE, W.hz - EDGE); me.vx = me.vz = 0; me.y = W.ground(me.x, me.z, 1); if (yawDeg !== undefined) { me.yaw = yawDeg * DEG - head.yaw; } BL.jumped = true; };
BL.goPlace = i => { const P = W.places, n = P.length; me.place = ((i % n) + n) % n; const p = P[me.place]; me.veil = 1; BL.goTo(p.x, p.z, p.yaw); BL.say(p.name, 3.5); };

/* the seat: where the head was, and which way it looked, when the headset was put on */
BL.recentre = (p, q) => { const y = yawOf(q); seat.yaw = y; seat.o.set(p.x, 0, p.z); _q.setFromAxisAngle(UPY, y); _m.compose(seat.o, _q, _s.set(1, 1, 1)); xrToRig.copy(_m).invert(); head.H = clamp(p.y > .5 ? p.y : 1.6, 1.0, 2.0); seat.ready = true; head.last.set(0, p.y, 0); head.body = 0; me.S = SIZES[me.size].eye / head.H; };
BL.unseat = () => { seat.ready = false; }; BL.seated = () => seat.ready;

/* one small step, by the rules: steeper ground than W.climb is not climbed, only come down or crossed level; a trail always goes through */
function tryStep(dx, dz) {
  let nx = clamp(me.x + dx, -W.hx + EDGE, W.hx - EDGE), nz = clamp(me.z + dz, -W.hz + EDGE, W.hz - EDGE);
  if (me.size === 'giant' || BL.ghost) { me.x = nx; me.z = nz; return true; }
  const o = W.spot(nx, nz, 1, _o); me.onTrail = o.trail < W.trailWide;
  if (!me.onTrail) { const st = W.steep(nx, nz, _g); me.steep = st;
    if (st > W.climb) { const h0 = W.ground(me.x, me.z, 1);
      if (o.h > h0 + .002) {                                         /* uphill: slide along the hillside instead, if that does not climb either */
        const gl = Math.hypot(_g.gx, _g.gz) || 1, tx = -_g.gz / gl, tz = _g.gx / gl, d = dx * tx + dz * tz; nx = clamp(me.x + tx * d, -W.hx + EDGE, W.hx - EDGE); nz = clamp(me.z + tz * d, -W.hz + EDGE, W.hz - EDGE);
        if (Math.abs(d) < 1e-4 || (W.ground(nx, nz, 1) > h0 + .002 && W.steep(nx, nz) > W.climb)) { if (me.blocked <= 0) BL.buzz && BL.buzz(.25, 30); me.blocked = .3; return false; } } } }
  me.walked += Math.hypot(nx - me.x, nz - me.z); me.x = nx; me.z = nz; return true;
}

BL.tryStep = tryStep;
BL.playerStep = (dt, xrHead) => {
  const sz = SIZES[me.size];
  /* the head */
  if (xrHead) { head.p.copy(xrHead.p).applyMatrix4(xrToRig); head.q.copy(_q.setFromAxisAngle(UPY, -seat.yaw)).multiply(xrHead.q); }
  else if (!BL.xr) { head.H = 1.6; head.p.set(0, 1.6, 0); head.q.setFromEuler(_e.set(flat.pitch, flat.yaw, 0)); }
  head.yaw = yawOf(head.q);
  const want = (inp.stand ? sz.tall : sz.eye) / head.H; me.S = dt > 0 ? me.S + (want - me.S) * (1 - Math.exp(-dt * (me.size === 'giant' || me.S > 3 ? 2.2 : 7))) : want; const S = me.S;
  /* a step taken in the room is a step in the world */
  { const c = Math.cos(me.yaw), s = Math.sin(me.yaw), ax = (head.p.x - head.last.x) * S, az = (head.p.z - head.last.z) * S; if (Math.abs(ax) + Math.abs(az) < 2) { me.x += ax * c + az * s; me.z += -ax * s + az * c; } head.last.copy(head.p); }
  /* turning, in sixths of a half turn, about the place where the head is */
  if (inp.hit.turnL) me.yaw += Math.PI / 6; if (inp.hit.turnR) me.yaw -= Math.PI / 6;
  /* walking goes where the head looks */
  const yt = me.yaw + head.yaw, fx = -Math.sin(yt), fz = -Math.cos(yt), rx = Math.cos(yt), rz = -Math.sin(yt), mag = Math.min(1, Math.hypot(inp.mx, inp.mz));
  const v = mag < .01 ? 0 : inp.run ? sz.v[2] : inp.slow || mag < .6 ? mix(0, sz.v[0], Math.min(1, mag / .6)) : mix(sz.v[0], sz.v[1], (mag - .6) / .4);
  const k = dt > 0 ? 1 - Math.exp(-dt * 9) : 1, tx = mag < .01 ? 0 : (rx * inp.mx + fx * -inp.mz) / mag * v, tz = mag < .01 ? 0 : (rz * inp.mx + fz * -inp.mz) / mag * v; me.vx += (tx - me.vx) * k; me.vz += (tz - me.vz) * k;
  const dx = me.vx * dt, dz = me.vz * dt, dist = Math.hypot(dx, dz); me.blocked -= dt;
  if (dist > 1e-5) { const n = me.size === 'giant' ? 1 : Math.max(1, Math.ceil(dist / .25)); for (let i = 0; i < n; i++) if (!tryStep(dx / n, dz / n)) { me.vx *= .2; me.vz *= .2; break; } }
  me.speed = Math.hypot(me.vx, me.vz);
  /* the feet follow the ground, a little ahead of it so a bank is met rising, and never let the eyes under it */
  const eyeH = head.p.y * S; let g;
  if (me.size === 'giant' || S > 6) { g = W.ground(me.x, me.z, 0); for (let i = 0; i < 8; i++) g = Math.max(g, W.ground(me.x + Math.cos(i * .785) * eyeH * 1.5, me.z + Math.sin(i * .785) * eyeH * 1.5, 0) - eyeH * .5); }
  else g = Math.max(W.ground(me.x, me.z, 1), W.ground(me.x + me.vx * .05, me.z + me.vz * .05, 1), W.ground(me.x + me.vx * .1, me.z + me.vz * .1, 1));
  if (BL.jumped || dt <= 0) { me.y = g; BL.jumped = false; } else me.y += (g - me.y) * (1 - Math.exp(-dt * (g > me.y ? 14 : 5) * (S > 6 ? .25 : 1)));
  me.y = Math.max(me.y, W.ground(me.x, me.z, 2) + Math.min(.11, .4 * sz.eye) - eyeH);
  /* the room is set into the world so that the head stands over that spot */
  { const c = Math.cos(me.yaw), s = Math.sin(me.yaw), hx = head.p.x * S, hz = head.p.z * S; rig.position.set(me.x - (hx * c + hz * s), me.y, me.z - (-hx * s + hz * c)); rig.quaternion.setFromAxisAngle(UPY, me.yaw); rig.updateMatrix(); rig.matrixWorld.copy(rig.matrix); rig.matrixWorldNeedsUpdate = true; }
  eyeP.set(me.x, me.y + eyeH, me.z);
  /* the shell: dark between two places, blinders while the ground rushes by */
  me.veil = Math.max(0, me.veil - dt * 1.6); const fast = me.comfort && BL.xr && me.size !== 'giant' ? clamp((me.speed / S - 9) / 40) * .85 : 0; me.tunnel += (fast - me.tunnel) * (dt > 0 ? 1 - Math.exp(-dt * 5) : 1);
  const u = shell.material.uniforms; u.uV.value = Math.min(1, me.veil * 1.4); u.uB.value = me.tunnel; shell.visible = u.uV.value > .004 || me.tunnel > .02; shell.position.copy(head.p).multiplyScalar(S); shell.quaternion.copy(head.q); shell.scale.setScalar(S);
  { let d = head.yaw - head.body; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > .6) head.body += (d - Math.sign(d) * .6) * (dt > 0 ? 1 - Math.exp(-dt * 6) : 1); }
  { const n = clamp(.1 * S, .012, 2); if (Math.abs(cam.near - n) > n * .12) { cam.near = n; cam.updateProjectionMatrix(); } }
};
/* the eyes: in a headset each eye's own place is moved from the room into the world; on a screen there is one eye */
BL.eyes = () => { const S = me.S, r = BL.renderer;
  if (r.xr.isPresenting) { for (const c of r.xr.getCamera().cameras) { c.matrix.premultiply(xrToRig); const e = c.matrix.elements; e[12] *= S; e[13] *= S; e[14] *= S; } }
  else { cam.position.copy(head.p).multiplyScalar(S); cam.quaternion.copy(head.q); cam.updateMatrix(); } };

/* ---------- keys, mouse, fingers, and the two controllers ---------- */
const keys = {}, was = [{}, {}]; let dragging = false, touchN = 0, tLast = null;
const KEYHIT = { KeyQ: 'turnL', KeyE: 'turnR', KeyP: 'pause', KeyG: 'size', KeyN: 'nums', KeyR: 'rec', KeyM: 'music', KeyB: 'next', KeyV: 'comfort', KeyH: 'help' };
addEventListener('keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return; keys[e.code] = true; if (KEYHIT[e.code]) inp.hit[KEYHIT[e.code]] = true; if (/^Digit[1-9]$/.test(e.code)) inp.hit.place = +e.code.slice(5); if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
BL.bindLook = cv => {
  cv.addEventListener('mousedown', () => { dragging = true; }); addEventListener('mouseup', () => { dragging = false; });
  addEventListener('mousemove', e => { if (BL.xr || !(document.pointerLockElement === cv || dragging)) return; flat.yaw -= e.movementX * .0023; flat.pitch = clamp(flat.pitch - e.movementY * .0023, -1.45, 1.45); });
  cv.addEventListener('touchstart', e => { touchN = e.touches.length; tLast = e.touches[0]; e.preventDefault(); }, { passive: false });
  cv.addEventListener('touchmove', e => { const t = e.touches[0]; if (tLast && e.touches.length === 1) { flat.yaw -= (t.clientX - tLast.clientX) * .005; flat.pitch = clamp(flat.pitch - (t.clientY - tLast.clientY) * .005, -1.45, 1.45); } tLast = t; touchN = e.touches.length; e.preventDefault(); }, { passive: false });
  const end = e => { touchN = e.touches.length; tLast = e.touches[0] || null; }; cv.addEventListener('touchend', end); cv.addEventListener('touchcancel', end);
};
BL.buzz = (a, ms) => { const s = BL.xr; if (!s) return; for (const src of s.inputSources) { const h = src.gamepad && src.gamepad.hapticActuators && src.gamepad.hapticActuators[0]; if (h && h.pulse) h.pulse(a, ms).catch(() => { }); } };
const dead = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84;
BL.input = () => {
  const k = keys; inp.mx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0); inp.mz = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0); if (touchN >= 2) inp.mz = -1;
  inp.run = !!(k.ShiftLeft || k.ShiftRight); inp.slow = !!k.KeyC; inp.stand = !!k.Space; inp.time = (k.BracketRight ? 1 : 0) - (k.BracketLeft ? 1 : 0);
  const s = BL.xr; if (!s) return;
  for (const src of s.inputSources) { const gp = src.gamepad; if (!gp || src.targetRayMode !== 'tracked-pointer') continue; const right = src.handedness !== 'left', w = was[right ? 1 : 0];
    const ax = gp.axes.length > 3 ? [gp.axes[2], gp.axes[3]] : [gp.axes[0] || 0, gp.axes[1] || 0], b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), hit = i => { const d = b(i), h = d && !w[i]; w[i] = d; return h; };
    if (!right) { inp.mx = dead(ax[0]); inp.mz = dead(ax[1]); if (hit(3)) inp.hit.nums = true; if (hit(4)) inp.hit.pause = true; if (hit(5)) inp.hit.size = true; if (hit(0)) inp.hit.rec = true; if (b(1)) inp.slow = true; }
    else { const x = ax[0], y = ax[1]; if (Math.abs(x) > .65 && Math.abs(x) > Math.abs(y)) { if (!w.turned) { inp.hit[x < 0 ? 'turnL' : 'turnR'] = true; w.turned = true; BL.buzz(.2, 14); } } else if (Math.abs(x) < .3) w.turned = false;
      inp.time = Math.abs(y) > .35 && Math.abs(y) > Math.abs(x) ? -dead(y) : 0; if (b(0)) inp.run = true; if (b(4)) inp.stand = true; if (hit(5)) inp.hit.next = true; if (hit(3)) inp.hit.music = true; }
  }
};

/* ---------- What the machine really does: the numbers, one recorded minute, and the small sign that speaks ----------
   Left stick pressed (N on a keyboard): the numbers. Left trigger there (R): record one minute. The last recordings stand on the front page. */
const meter = BL.meter = { on: false, ring: new Float32Array(240), i: 0, n: 0, cpu: 0, show: 0, rate: 72, rec: null, log: [], frames: 0, last: 0, win: [], mark: 0, wait: 6, bad: 0, good: 0, view: 1, flatR: 1, shed: 0, pace: 0, locked: false, kind: '', before: 0, chipWas: 0, noHelp: 0, noView: false, noShed: false, need: 15, upAt: -1e9, upKind: '', avoid: '' };
try { meter.log = JSON.parse(localStorage.getItem('bl:log') || '[]'); } catch (e) { }
const pct = (a, p) => a.length ? a[Math.min(a.length - 1, a.length * p | 0)] : 0;
function meterSum(list) { const a = Float32Array.from(list).sort(), s = a.reduce((x, y) => x + y, 0), step = 1000 / meter.rate; let miss = 0; for (const v of a) miss += Math.max(0, Math.round(v / step) - 1); return { fps: a.length ? 1000 * a.length / s : 0, p95: pct(a, .95), worst: a.length ? a[a.length - 1] : 0, miss: a.length ? 100 * miss / (a.length + miss) : 0 }; }
/* the graphics chip's own clock, where the browser lets a page read it: every seventh frame is timed */
const chip = BL.chip = { ext: undefined, q: null, wait: [], ms: 0 };
BL.chipOn = () => { const gl = BL.gl; if (chip.ext === undefined) chip.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') || null; if (!chip.ext || BL.frameN % 7 || chip.wait.length > 3) return; chip.q = gl.createQuery(); gl.beginQuery(chip.ext.TIME_ELAPSED_EXT, chip.q); };
BL.chipOff = () => { if (!chip.q) return; BL.gl.endQuery(chip.ext.TIME_ELAPSED_EXT); chip.wait.push(chip.q); chip.q = null; };
const chipRead = () => { const gl = BL.gl; while (chip.wait.length && gl.getQueryParameter(chip.wait[0], gl.QUERY_RESULT_AVAILABLE)) { const q = chip.wait.shift(), bad = gl.getParameter(chip.ext.GPU_DISJOINT_EXT), ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); if (bad || !(ms > .05 && ms < 400)) continue; chip.ms += (ms - chip.ms) * (chip.ms ? .15 : 1); if (meter.rec) meter.rec.gpu.push(ms); } };
/* When frames are missed, less is drawn for a while: first each eye's picture a little smaller, the gentlest way to keep the motion smooth,
   then fewer plants. What was taken away comes back after half a minute without a miss; if the misses then return, it goes again and the
   next wait is twice as long.
   A desk machine that drives a headset over a link can miss frames though drawing is not late. So there nothing is taken away while the
   graphics chip says it has time to spare; a kind of less that twice running did not bring the misses down is given back; and when neither
   kind helps, the misses come from somewhere else and the full picture is left alone. */
const VIEWS = [1, .88, .76, .66, .56];
BL.sharpen = pose => { const want = VIEWS[meter.view - 1] || 1; if (want === 1 && !meter.shrunk) return; meter.shrunk = want < 1; for (const v of pose.views) v.requestViewportScale && v.requestViewportScale(want); };
/* one step less of a kind, and one step back */
const lessOf = k => { if (k === 'view' && !meter.noView && meter.view < VIEWS.length) { meter.view++; return k; } if (k === 'shed' && !meter.noShed && meter.shed < 3) { BL.setShed(meter.shed + 1); return k; } return ''; };
const moreOf = k => { if (k === 'view' && meter.view > 1) { meter.view--; return k; } if (k === 'shed' && meter.shed > 0) { BL.setShed(meter.shed - 1); return k; } return ''; };
BL.stats = (dt, xf) => {
  if (chip.ext) chipRead(); const now = performance.now(), gap = meter.last ? now - meter.last : 0; meter.last = now; meter.cpu += ((now - (BL.t0 || now)) - meter.cpu) * .05; if (gap <= 0 || gap > 1000) return;
  const s = BL.xr; meter.rate = s ? s.frameRate || meter.pace || 72 : 60; meter.ring[meter.i] = gap; meter.i = (meter.i + 1) % meter.ring.length; meter.n = Math.min(meter.n + 1, meter.ring.length); meter.frames++; const inf = BL.renderer.info.render;
  if (meter.rec) { const r = meter.rec; r.g.push(gap); r.cpu += now - BL.t0; r.calls = Math.max(r.calls, inf.calls); r.tris = Math.max(r.tris, inf.triangles); if (now - r.t > 60000) BL.recordEnd(); }
  /* the governor looks at two seconds at a time */
  meter.win.push(gap); if (now - meter.mark < 2000) return;
  /* a headset that does not say how fast it runs: its pace is read off its usual frame, and the quickest pace seen is kept.
     No headset runs under sixty a second, so a steady pace under fifty is a link that runs at half pace */
  if (s && !s.frameRate && meter.win.length > 40) { const g = Float32Array.from(meter.win).sort(), hz = 1000 / g[g.length >> 1], full = hz < 50 ? hz * 2 : hz; meter.pace = Math.max(meter.pace, [60, 72, 80, 90, 120].reduce((a, b) => Math.abs(b - full) < Math.abs(a - full) ? b : a)); meter.rate = meter.pace; }
  const q = meterSum(meter.win); meter.win = []; meter.mark = now; if (BL.q.get('fix')) return;
  if (s) { if (meter.locked) return; if (meter.wait > 0) { meter.wait -= 2; return; }
    /* the chip's clock is trusted on a desk machine only: a headset's own chip draws in tiles, later than its clock is read */
    const budget = 1000 / meter.rate, desk = !BL.own, spare = desk && chip.ms > 0 && chip.ms < budget * .55, quick = spare && chip.ms < budget * .4 && meter.need <= 15;
    if (q.miss > 8 && !spare) { meter.good = 0; if (++meter.bad < 2) return; meter.bad = 0; meter.wait = 4;
      /* misses right after something was given back: it is taken away again, and given back less readily next time */
      if (now - meter.upAt < 30000) { meter.upAt = -1e9; meter.need = Math.min(240, meter.need * 2); meter.avoid = meter.upKind; meter.kind = ''; if (meter.upKind === 'view') meter.view++; else BL.setShed(meter.shed + 1); return; }
      /* on a desk machine: did the last step help, by the misses or by the chip's clock? Two of a kind that did not are given back, and that kind is not tried again */
      if (desk && meter.kind && q.miss > meter.before * .7 && !(chip.ms > 0 && chip.ms < meter.chipWas * .93)) { if (++meter.noHelp >= 2) { meter.noHelp = 0; moreOf(meter.kind); moreOf(meter.kind); if (meter.kind === 'view') meter.noView = true; else meter.noShed = true; } } else meter.noHelp = 0;
      if (meter.noView && meter.noShed) { meter.locked = true; meter.kind = ''; BL.say('Frames are missed, but drawing less did not help. The full picture stays', 6); return; }
      const kind = lessOf('view') || lessOf('shed'); if (kind !== meter.kind) meter.noHelp = 0; meter.kind = kind; meter.before = q.miss; meter.chipWas = chip.ms; }
    else { meter.bad = 0; meter.kind = '';
      /* plants come back before sharpness, unless bringing plants back is what failed last time */
      if ((meter.view > 1 || meter.shed > 0) && (quick ? ++meter.good >= 2 : q.miss < 1 && ++meter.good >= meter.need && (!desk || !chip.ms || chip.ms < budget * .45))) { meter.good = 0; meter.wait = 4; meter.upAt = now; const first = meter.avoid === 'shed' ? 'view' : 'shed'; meter.upKind = moreOf(first) || moreOf(first === 'shed' ? 'view' : 'shed'); } } }
  else { const ms = 1000 / Math.max(1, q.fps), r0 = meter.flatR; if (ms > 26 && !(!BL.own && chip.ms > 0 && chip.ms < 9)) { if (r0 > .46) meter.flatR = Math.max(.45, r0 * .85); else if (ms > 40 && meter.shed < 3 && !document.hidden) BL.setShed(meter.shed + 1); } else if (ms < 14 && r0 < 1) meter.flatR = Math.min(1, r0 * 1.1); if (meter.flatR !== r0) BL.size(); }
};
/* how much is left out is kept for the next visit on the same machine */
BL.setShed = n => { meter.shed = n; BL.shed(n); try { localStorage.setItem('bl:shed', JSON.stringify({ tier: BL.tier.id, n })); } catch (e) { } if (n) BL.say('This machine is working hard: drawing fewer plants', 4); };
BL.record = () => { meter.rec = { t: performance.now(), g: [], gpu: [], cpu: 0, calls: 0, tris: 0 }; BL.say('Recording one minute', 3); };
BL.recordEnd = () => { const r = meter.rec, q = meterSum(r.g); meter.rec = null; const L = BL.renderer.xr.getBaseLayer && BL.renderer.xr.getBaseLayer(), dbg = BL.gl.getExtension('WEBGL_debug_renderer_info');
  const o = { build: BL.stamp, when: new Date().toISOString().slice(0, 16), where: BL.xr ? 'headset' : 'screen', way: BL.way, rate: meter.rate, fps: +q.fps.toFixed(1), p95: +q.p95.toFixed(1), worst: +q.worst.toFixed(1), missed: +q.miss.toFixed(2), cpu: +(r.cpu / Math.max(1, r.g.length)).toFixed(2), calls: r.calls, tris: r.tris, tier: BL.tier.id, view: VIEWS[meter.view - 1], shed: meter.shed, size: me.size,
    gpu: r.gpu.length ? +(r.gpu.reduce((x, y) => x + y, 0) / r.gpu.length).toFixed(1) : null, gpu95: r.gpu.length ? +pct(Float32Array.from(r.gpu).sort(), .95).toFixed(1) : null, eye: L ? (L.framebufferWidth || L.textureWidth || 0) + 'x' + (L.framebufferHeight || L.textureHeight || 0) : BL.renderer.domElement.width + 'x' + BL.renderer.domElement.height,
    card: dbg ? String(BL.gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)).slice(0, 80) : '', ua: navigator.userAgent.replace(/^.*?\((.*?)\).*?(OculusBrowser\/[\d.]+)?.*$/, '$1 $2').slice(0, 90) };
  meter.log.unshift(o); meter.log.length = Math.min(meter.log.length, 6); try { localStorage.setItem('bl:log', JSON.stringify(meter.log)); } catch (e) { } BL.pageLog && BL.pageLog(); BL.buzz(.6, 120); BL.say(`One minute: ${o.fps} of ${o.rate} a second, ${o.missed} % missed`, 6); };
BL.numbers = () => { const inf = { calls: BL.drawn.calls, triangles: BL.drawn.tris }, q = meterSum(Array.from(meter.ring.subarray(0, meter.n))), rec = meter.rec, last = meter.log[0];
  return [`${q.fps.toFixed(0)} of ${meter.rate} frames a second`, `Missed ${q.miss.toFixed(1)} %, slowest ${q.worst.toFixed(1)} ms`, `Processor ${meter.cpu.toFixed(1)} ms, graphics chip ${chip.ms ? chip.ms.toFixed(1) + ' ms' : 'not told'}`, `${inf.calls} draw calls, ${Math.round(inf.triangles / 1000)} k triangles`,
    `Quality ${BL.tier.id}` + (meter.shed ? `, plants thinned ${meter.shed} of 3` : '') + (BL.xr ? `, picture ${Math.round((VIEWS[meter.view - 1] || 1) * 100)} %, ${BL.way} way` : `, picture ${Math.round(meter.flatR * 100)} %`), `${BL.clock()}, sun ${sky.sunEl.toFixed(0)}\u00b0, ${Math.round((me.y + W.base) * 3.28084)} ft` + (me.onTrail ? ', on the trail' : ''),
    rec ? `Recording: ${Math.max(0, 60 - (performance.now() - rec.t) / 1000 | 0)}` : last ? `Last minute: ${last.fps} a second, ${last.missed} % missed` : BL.xr ? 'Left trigger: record one minute' : 'R: record one minute', 'build ' + BL.stamp]; };

/* ---------- the sign: one line that fades, or the numbers. In a headset it hangs before the chest; on a screen it is part of the page ---------- */
const sign = { text: '', until: -1, drawn: '', at: 0, a: 0, cv: document.createElement('canvas') }; sign.cv.width = 1024; sign.cv.height = 512; sign.g = sign.cv.getContext('2d');
sign.tex = new THREE.CanvasTexture(sign.cv); sign.tex.colorSpace = THREE.NoColorSpace; sign.tex.minFilter = THREE.LinearFilter; sign.tex.generateMipmaps = false;
sign.mesh = new THREE.Mesh(new THREE.PlaneGeometry(.84, .42), new THREE.MeshBasicMaterial({ map: sign.tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, opacity: 0 })); sign.mesh.renderOrder = 1990; sign.mesh.frustumCulled = false; sign.mesh.visible = false; rig.add(sign.mesh);
BL.say = (text, secs = 2.5) => { sign.text = text; sign.until = BL.now + secs; };
/* a long line is folded, so its letters stay large enough to read in a headset */
const fold = (t, n = 40) => { const out = []; let l = ''; for (const w of t.split(' ')) { if (l && (l + ' ' + w).length > n) { out.push(l); l = w; } else l = l ? l + ' ' + w : w; } if (l) out.push(l); return out; };
function signDraw(lines, list) { const g = sign.g, Wd = 1024, Hd = 512, many = !!list, fs = many ? 38 : 50, lh = fs * 1.42, bh = lines.length * lh + 44; g.clearRect(0, 0, Wd, Hd); g.font = `${fs}px Georgia, "Times New Roman", serif`; g.textBaseline = 'middle';
  let bw = 0; for (const l of lines) bw = Math.max(bw, g.measureText(l).width); bw = Math.min(Wd - 16, bw + 72); const x0 = (Wd - bw) / 2, y0 = (Hd - bh) / 2;
  g.fillStyle = 'rgba(24,19,14,.82)'; g.beginPath(); g.roundRect ? g.roundRect(x0, y0, bw, bh, 26) : g.rect(x0, y0, bw, bh); g.fill(); g.strokeStyle = 'rgba(214,190,140,.55)'; g.lineWidth = 3; g.stroke();
  lines.forEach((l, i) => { g.fillStyle = i === 0 || !many ? '#f6ead0' : '#dccba6'; g.textAlign = many ? 'left' : 'center'; g.fillText(l, many ? x0 + 36 : Wd / 2, y0 + 22 + lh * (i + .5), bw - 60); }); sign.tex.needsUpdate = true; }
BL.signStep = dt => {
  const on = meter.on || BL.now < sign.until, key = !on ? '' : meter.on ? 'n' + Math.floor(BL.now * 2) : sign.text; sign.a += ((on ? 1 : 0) - sign.a) * (dt > 0 ? 1 - Math.exp(-dt * 8) : 1);
  const lines = !on ? null : meter.on ? BL.numbers() : fold(sign.text);
  if (BL.xr) { const m = sign.mesh, S = me.S; m.visible = sign.a > .02; m.material.opacity = sign.a; if (m.visible) { if (lines && key !== sign.drawn && BL.now - sign.at > .1) { signDraw(lines, meter.on); sign.drawn = key; sign.at = BL.now; }
      const yw = head.body, c = Math.cos(yw), s = Math.sin(yw), x = meter.on ? .46 : 0, y = meter.on ? -.16 : -.2, z = meter.on ? -1.05 : -1.25; m.position.set((head.p.x + x * c + z * s) * S, (head.p.y + y) * S, (head.p.z - x * s + z * c) * S); m.rotation.set(-.12, yw, 0, 'YXZ'); m.scale.setScalar(S); } }
  else { sign.mesh.visible = false; if (BL.hud && key !== sign.shown) { sign.shown = key; BL.hud(lines); } }
};

/* ---------- The page before the headset, and a PC's own screen while it is on ---------- */
{ const $$ = i => document.getElementById(i), cv = $$('c'), vr = $$('vr'), look = $$('look'), note = $$('note'), hud = $$('hud'), MUS = document.body.dataset; let can = null, going = false, bad = '', tuneOn = true, actx = null, vol = null, srcN = null, busy = false;
  try { tuneOn = localStorage.getItem('bl:music') !== '0'; } catch (e) { }
  const touch = 'ontouchstart' in window && !/Windows|Macintosh|X11/i.test(navigator.userAgent), lock = () => { vr.disabled = going || !BL.ready; look.disabled = !BL.ready; };
  /* the music starts with the first press of a button, as browsers ask, and M (or the right stick pressed) turns it off and on */
  /* The piece is a round. The file holds half a second before it and after it, so the loop can be cut exactly and no gap is heard */
  BL.tune = async () => { if (!MUS.music) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!actx) { actx = new AC(); vol = actx.createGain(); vol.gain.value = 0; vol.connect(actx.destination); } if (actx.state === 'suspended') actx.resume().catch(() => { });
    if (!srcN && !busy && tuneOn) { busy = true; try { const buf = await actx.decodeAudioData(await (await fetch(MUS.music)).arrayBuffer()), s = actx.createBufferSource(), lead = +MUS.lead; s.buffer = buf; s.loop = true; s.loopStart = lead; s.loopEnd = lead + (+MUS.loop); s.connect(vol); s.start(0, lead); srcN = s; } catch (e) { console.warn('music', e); } busy = false; }
    vol.gain.setTargetAtTime(tuneOn ? .85 : 0, actx.currentTime, .5); };
  BL.music = () => { tuneOn = !tuneOn; try { localStorage.setItem('bl:music', tuneOn ? '1' : '0'); } catch (e) { } if (MUS.music) { BL.tune(); BL.say(tuneOn ? 'Music on' : 'Music off', 2.5); } else BL.say('This build has no music yet', 3); };
  const go = async () => { bad = ''; going = true; lock(); BL.tune(); try { await BL.enter(); } catch (e) { bad = 'The headset did not start: ' + (e && e.message || e); console.error(e); } going = false; BL.pageStep(); };
  vr.onclick = go;
  look.onclick = () => { document.body.classList.add('look'); cv.focus(); if (!touch && cv.requestPointerLock) cv.requestPointerLock(); BL.tune(); };
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && !BL.xr && !touch) document.body.classList.remove('look'); });
  const ask = async () => { if (!navigator.xr) return false; const v = await navigator.xr.isSessionSupported('immersive-vr').catch(() => false); vr.hidden = !v; return v; };
  BL.hud = lines => { hud.textContent = lines ? lines.join('\n') : ''; hud.hidden = !lines; };
  BL.pageStep = () => { lock(); if (BL.dead) { note.textContent = BL.dead; vr.hidden = look.hidden = true; return; } if (bad) { note.textContent = bad; return; }
    note.textContent = !BL.ready ? (BL.loading || 'Reading the map') + ' ...' : can ? 'The land is ready. Put the headset on, then press Enter VR.' : can === false ? 'The land is ready. No headset was found: link one to this PC and load the page again, or look around on this screen.' : 'The land is ready.'; };
  BL.pageLog = () => { const e = $$('log'), l = meter.log.slice(0, 3); e.hidden = !l.length && !BL.faults.length; e.textContent = BL.faults.slice(0, 3).map(s => 'Error in ' + s + ', build ' + BL.stamp).concat(l.map(o => `${o.when} ${o.where}: ${o.fps} of ${o.rate} fps, ${o.missed} % missed, slowest ${o.worst} ms, processor ${o.cpu} ms, chip ${o.gpu ? o.gpu + ' to ' + o.gpu95 + ' ms' : 'not told'}, ${o.calls} calls, ${Math.round(o.tris / 1000)}k triangles, ${o.tier}${o.shed ? ', plants thinned ' + o.shed + ' of 3' : ''}, picture ${Math.round((o.view || 1) * 100)} %, eye ${o.eye}, ${o.way || 'screen'}, ${o.card}, build ${o.build}`)).join('  |  '); }; BL.pageLog();
  /* a PC's own screen while the headset is on */
  $$('leave').onclick = () => { if (BL.xr) BL.xr.end().catch(() => { }); }; let at = 0, n0 = 0;
  const away = () => { if (!BL.xr) { at = 0; return; } const now = performance.now(), n = BL.heads, wait = now - BL.since; $$('how').textContent = BL.faults.length ? 'Something went wrong. Error in ' + BL.faults[0] : n ? 'It gets ' + (at && now > at ? Math.round((n - n0) * 1000 / (now - at)) + ' pictures a second.' : 'its pictures.') : wait < 8000 ? 'Waiting for the headset to look.' : 'The headset has not asked for a picture yet. Put it on. If it says that the page is not responding, press Leave VR and start again.'; at = now; n0 = n; };
  setInterval(away, 1000); BL.page = ev => { document.body.classList.toggle('in', ev === 'entered'); if (ev === 'entered') { at = 0; away(); BL.say('The left stick moves you where you look. The right stick turns you, and turns the clock', 10); } BL.pageStep(); };
  ask().then(v => { can = v; BL.pageStep(); }); if (navigator.xr) navigator.xr.addEventListener('devicechange', () => ask().then(v => { can = v; BL.pageStep(); })); setInterval(BL.pageStep, 500); }

/* ---------- The engine: one renderer, the headset, the loop, the start ---------- */
BL.stamp = 'bb8b961e'; BL.far = 30000; BL.drawn = { calls: 0, tris: 0 }; BL.heads = 0; BL.xr = null; BL.way = ''; BL.since = 0; BL.ghost = !!BL.q.get('ghost');
/* What each machine is asked to carry. ?q=low|mid|high forces one, ?scale= sets the sharpness in a headset */
BL.pickTier = () => {
  const ua = navigator.userAgent, quest = /Quest|OculusBrowser|Pico|Wolvic/i.test(ua), phone = /Android|iPhone|iPad/i.test(ua) && !quest, id = BL.q.get('q') || (quest ? 'mid' : phone ? 'low' : 'high');
  const t = { low: { n: 48, levels: 9, far: 32, ring: 128, trees: 5000, treeRange: 700, treeShade: 120, sage: 900, grass: 3000, grassR: 10, scale: 1, fov: 1, ratio: 1 },
    mid: { n: 64, levels: 9, far: 32, ring: 128, trees: 11000, treeRange: 1000, treeShade: 200, sage: 2200, grass: 6500, grassR: 13, scale: 1.1, fov: .6, ratio: 1 },
    high: { n: 96, levels: 9, far: 32, ring: 64, trees: 26000, treeRange: 1200, treeShade: 420, sage: 4200, grass: 20000, grassR: 20, scale: 1, fov: 0, ratio: 1.5 } }[id] || {}; t.id = id; if (BL.q.get('scale')) t.scale = +BL.q.get('scale'); return t;
};
BL.init = canvas => {
  BL.tier = BL.pickTier();
  const r = BL.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: true, alpha: false, preserveDrawingBuffer: !!BL.q.get('shots') }); BL.gl = r.getContext();
  r.setClearColor(0x0b0a09, 1); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.xr.enabled = true; r.xr.setReferenceSpaceType('local-floor'); r.xr.setFramebufferScaleFactor(BL.tier.scale); r.info.autoReset = false; r.sortObjects = true;
  BL.size(); addEventListener('resize', BL.size); r.setAnimationLoop(BL.loop);
};
BL.size = () => { if (BL.xr) return; const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, BL.tier.ratio) * meter.flatR; BL.renderer.setPixelRatio(d); BL.renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };

/* ---------- the headset ----------
   How the pictures travel to the headset. A headset's own browser has a newer and faster way, the projection layer. Chrome and Edge
   on a PC offer it as well, but what is drawn there never arrives: the headset stays dark and says "This page isn't responding"
   (Chromium bugs 470685252 and 579302690), and Three.js takes the newer way wherever it is offered. So a PC is given the classic
   layer, which every browser carries. So is a headset whose last visit brought no picture. ?way=classic or ?way=layer forces one. */
BL.own = /Quest|OculusBrowser|Pico|Wolvic|Android/i.test(navigator.userAgent);
BL.pickWay = s => { const q = BL.q.get('way'); if (q) return q; let bad = false; try { bad = localStorage.getItem('bl:classic') === BL.stamp; } catch (e) { } return BL.own && !bad && (!s || !s.enabledFeatures || [...s.enabledFeatures].includes('layers')) ? 'layer' : 'classic'; };
/* Three.js looks at one thing only, whether the session has a list of layers. For the classic way it is not shown any */
const asClassic = s => Object.defineProperty(s, 'renderState', { configurable: true, get() { const r = Reflect.get(Object.getPrototypeOf(s), 'renderState', s); return { layers: undefined, baseLayer: r.baseLayer, depthNear: r.depthNear, depthFar: r.depthFar }; } });
BL.enter = async () => {
  const r = BL.renderer, s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['bounded-floor', ...(BL.pickWay() === 'layer' ? ['layers'] : [])] });
  BL.xr = s; BL.way = BL.pickWay(s); BL.heads = 0; BL.since = performance.now(); BL.unseat(); r.xr.setFramebufferScaleFactor(BL.tier.scale);
  try { if (BL.way === 'classic') asClassic(s); await r.xr.setSession(s); } catch (e) { BL.xr = null; s.end().catch(() => { }); throw e; } finally { delete s.renderState; }
  /* the page's own picture is as large as both eyes now and nobody sees it: its memory goes back until the headset comes off */
  { const L = r.xr.getBaseLayer(), cv = r.domElement; if (L && (L.textureWidth || L.framebuffer)) cv.width = cv.height = 16; }
  r.xr.setFoveation(BL.tier.fov); meter.view = 1; meter.wait = 6; meter.bad = meter.good = meter.noHelp = 0; meter.locked = meter.noView = meter.noShed = false; meter.kind = meter.upKind = meter.avoid = ''; meter.need = 15; meter.upAt = -1e9; meter.pace = 0; meter.n = meter.i = 0;
  { const rs = r.xr.getReferenceSpace(); if (rs && rs.addEventListener) rs.addEventListener('reset', () => BL.unseat()); }
  if (s.updateTargetFrameRate && s.supportedFrameRates && [...s.supportedFrameRates].includes(72)) s.updateTargetFrameRate(+BL.q.get('hz') || 72).catch(() => { });
  me.yaw += flat.yaw; flat.yaw = 0; flat.pitch = 0;
  s.addEventListener('end', () => { if (BL.way === 'layer' && !BL.heads && performance.now() - BL.since > 5000) { try { localStorage.setItem('bl:classic', BL.stamp); } catch (e) { } } me.yaw += head.yaw; BL.xr = null; BL.unseat(); BL.size(); BL.keep(); BL.page && BL.page('left'); });
  BL.page && BL.page('entered'); return s;
};

/* ---------- what the keys and buttons ask for ---------- */
BL.commands = dt => { const h = inp.hit;
  if (inp.time) { BL.setTime(sky.hours + inp.time * dt * 2.2); BL.say(BL.clock(), 2.2); }
  if (h.pause) { sky.paused = !sky.paused; BL.say((sky.paused ? 'Time stands still: ' : 'Time runs again: ') + BL.clock(), 3); }
  if (h.size) { const ids = Object.keys(SIZES); BL.setSize(ids[(ids.indexOf(me.size) + 1) % ids.length]); BL.say(SIZES[me.size].name, 3.5); }
  if (h.place) BL.goPlace(h.place - 1); if (h.next) BL.goPlace(me.place + 1);
  if (h.nums) meter.on = !meter.on; if (h.rec && (meter.on || !BL.xr) && !meter.rec) BL.record();
  if (h.music && BL.music) BL.music(); if (h.comfort) { me.comfort = !me.comfort; try { localStorage.setItem('bl:comfort', me.comfort ? '1' : '0'); } catch (e) { } BL.say(me.comfort ? 'Blinders while running: on' : 'Blinders while running: off', 3); }
};
/* where you were is kept, so the next visit goes on from there */
BL.keep = () => { try { localStorage.setItem('bl:at', JSON.stringify({ v: 1, x: +me.x.toFixed(1), z: +me.z.toFixed(1), yaw: +((me.yaw + head.yaw) / DEG).toFixed(1), hours: +sky.hours.toFixed(3), doy: sky.doy, paused: sky.paused, size: me.size, walked: Math.round(me.walked) })); } catch (e) { } };

/* ---------- the loop ---------- */
let lastT = 0, keptAt = 0; const hp = new V3(), hq = new Q4();
BL.loop = (t, xf) => { const dt = Math.min(Math.max((t - lastT) / 1000, 0), .1); lastT = t; if (!BL.ready || BL.hold) return; try { BL.tick(dt, xf); } catch (e) { BL.fault('frame', e); BL.mend(); } };
/* Three.js asks for the next frame after this one has come back, so an error in here would stop the headset for good. It is noted and the next frame has another try. */
BL.fault = (where, e) => { const s = where + ': ' + String(e && e.message || e).trim().slice(0, 300); if (BL.faults.includes(s)) return; BL.faults.push(s); console.error(where, e); BL.pageLog && BL.pageLog(); };
BL.mend = () => { BL.renderer.xr.enabled = true; chip.q = null; BL.mask.on = BL.faults.length < 3 && BL.mask.on; };
BL.tick = (dt, xf = null) => {
  const r = BL.renderer; BL.t0 = performance.now(); BL.frameN++; BL.now += dt; r.info.reset(); let xh = null; const eyeRT = r.getRenderTarget();
  if (xf) { const pose = xf.getViewerPose(r.xr.getReferenceSpace()); if (pose) { BL.heads++; BL.sharpen(pose); _m.fromArray(pose.transform.matrix).decompose(hp, hq, _s); if (!BL.seated()) BL.recentre(hp, hq); xh = { p: hp, q: hq }; } }
  BL.input(); BL.commands(dt); BL.playerStep(dt, xh); BL.skyStep(dt); U.uCamP.value.copy(eyeP);
  BL.groundStep(eyeP); BL.plantStep(eyeP); if (BL.thingStep) BL.thingStep(dt); BL.signStep(dt);
  /* the small map of plant shadows is drawn before the eyes, never between them */
  BL.maskStep(r, eyeP, eyeRT);
  BL.eyes(); BL.chipOn(); r.render(BL.scene, cam); BL.chipOff(); BL.drawn.calls = r.info.render.calls; BL.drawn.tris = r.info.render.triangles;
  BL.stats(dt, xf); inp.hit = {}; if (BL.now - keptAt > 5) { keptAt = BL.now; BL.keep(); }
};

/* ---------- start ---------- */
(async () => {
  const cv = document.getElementById('c'), say = t => { BL.loading = t; BL.pageStep && BL.pageStep(); };
  try { BL.init(cv); } catch (e) { console.error(e); BL.dead = 'This browser cannot draw 3D (WebGL 2). Open the page in Chrome or Edge on a PC with its graphics acceleration on, or in the Quest browser.'; BL.pageStep && BL.pageStep(); return; }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); BL.dead = 'The graphics chip ran out of memory or was reset. Please load the page again.'; });
  try {
    say('Reading the map'); await BL.loadWorld(say); BL.glsl(); const scene = BL.scene = new THREE.Scene(); scene.add(rig); BL.initSky(scene);
    say('Raising the ground'); await BL.initGround(scene, say); say('Planting'); await BL.breath(); BL.initPlants(); if (BL.initThings) { say('Leaving things to find'); await BL.breath(); await BL.initThings(scene); }
    /* where and when: the address line, or where you last were, or the foot of the green trail on a May evening */
    const q = BL.q; let at = null; try { at = JSON.parse(localStorage.getItem('bl:at') || 'null'); } catch (e) { } if (q.get('fresh') || q.get('place') || q.get('at')) at = null;
    try { const s = q.get('size') || (at && at.size) || localStorage.getItem('bl:size'); if (s) BL.setSize(s, true); } catch (e) { } me.S = SIZES[me.size].eye / head.H;
    if (q.get('t')) sky.hours = +q.get('t'); else if (at) { sky.hours = at.hours; sky.doy = at.doy; sky.paused = !!at.paused; } if (q.get('day')) sky.doy = +q.get('day'); if (q.get('rate')) sky.rate = +q.get('rate'); if (q.get('cloud')) sky.cloud = +q.get('cloud');
    if (q.get('at')) { const a = q.get('at').split(',').map(Number); BL.goTo(a[0], a[1], a[2] || 0); } else if (at && at.v === 1) { BL.goTo(at.x, at.z, at.yaw); me.walked = at.walked || 0; } else { const i = (+q.get('place') || 1) - 1, p = W.places[i] || W.places[0]; me.place = i; BL.goTo(p.x, p.z, p.yaw); }
    if (q.get('yaw')) me.yaw = +q.get('yaw') * DEG; if (q.get('pitch')) flat.pitch = +q.get('pitch') * DEG;
    try { const o = JSON.parse(localStorage.getItem('bl:shed') || 'null'); if (o && o.tier === BL.tier.id && o.n > 0 && !q.get('fresh')) { meter.shed = Math.min(3, o.n | 0); BL.shed(meter.shed); } } catch (e) { } if (q.get('shed')) { meter.shed = +q.get('shed'); BL.shed(meter.shed); }
    BL.mask.on = BL.tier.id !== 'low' && q.get('mask') !== '0';
    BL.bindLook(cv); BL.playerStep(0, null); BL.skyStep(0); U.uCamP.value.copy(eyeP); BL.groundStep(eyeP); BL.plantStep(eyeP, true);
    say('Warming up'); await BL.breath(); BL.eyes(); r_compile();
  } catch (e) { console.error(e); BL.dead = 'The map could not be opened: ' + (e && e.message || e); BL.pageStep && BL.pageStep(); return; }
  BL.loading = ''; BL.ready = true; if (BL.q.get('hold')) BL.hold = true; BL.pageStep && BL.pageStep();
})();
function r_compile() { try { BL.renderer.compile(BL.scene, cam); } catch (e) { BL.fault('warm-up', e); } }
addEventListener('pagehide', () => { if (BL.ready) BL.keep(); });

})();
