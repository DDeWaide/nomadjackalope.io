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
