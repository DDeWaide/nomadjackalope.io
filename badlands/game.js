/* built by _badlands/build.py from _badlands/src. Do not edit */
(() => {
'use strict';
/* ---------- The world's data, and the one height function that the picture and the feet share ---------- */
const BL = window.BL = { q: new URLSearchParams(location.search), ready: false, hold: false, now: 0, frameN: 0, faults: [], stages: [], steps: [], shed: () => { } };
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
BL.pixels = pixels;
function dataTex(arr, w, h, fmt, type, linear, mips) {
  const t = new THREE.DataTexture(arr, w, h, fmt, type); t.magFilter = linear ? THREE.LinearFilter : THREE.NearestFilter; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : t.magFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = !!mips; t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
const bytes = d => new Uint8Array(d.data.buffer, d.data.byteOffset, d.data.length);
const grey = d => { const n = d.width * d.height, a = new Uint8Array(n), s = d.data; for (let i = 0; i < n; i++) a[i] = s[i * 4]; return a; };
function heights(d, step) { const n = d.width * d.height, a = new Float32Array(n), s = d.data; for (let i = 0; i < n; i++) a[i] = (s[i * 4] * 256 + s[i * 4 + 1]) * step; return a; }

/* the measured heights four times (or twice) finer by cubic sums, the same as up() in bake/05_erode.py, plus what the weather changed */
const CUB = s => [((-.5 * s + 1) * s - .5) * s, (1.5 * s - 2.5) * s * s + 1, ((-1.5 * s + 2) * s + .5) * s, (.5 * s - .5) * s * s];
function fineUp(H, w, h, F, px) {
  const nx = w * F, nz = h * F, G = new Float32Array(nx * nz), dec = new Float32Array(256), K = [], O = [], rows = new Map(); for (let v = 0; v < 256; v++) { const q = (v - 128) / 14; dec[v] = Math.sign(q) * q * q; }
  for (let s = 0; s < F; s++) { let u = (s + .5) / F - .5, o = 0; if (u < 0) { u += 1; o = -1; } K.push(CUB(u)); O.push(o); }
  const row = j => { j = clamp(j, 0, h - 1); let r = rows.get(j); if (r) return r; r = new Float32Array(nx); const b = j * w; for (let i = 0; i < w; i++) for (let s = 0; s < F; s++) { const k = K[s], a = i + O[s]; r[i * F + s] = k[0] * H[b + clamp(a - 1, 0, w - 1)] + k[1] * H[b + clamp(a, 0, w - 1)] + k[2] * H[b + clamp(a + 1, 0, w - 1)] + k[3] * H[b + clamp(a + 2, 0, w - 1)]; } rows.set(j, r); if (rows.size > 6) rows.delete(rows.keys().next().value); return r; };
  for (let j = 0; j < h; j++) for (let s = 0; s < F; s++) { const k = K[s], a = j + O[s], r0 = row(a - 1), r1 = row(a), r2 = row(a + 1), r3 = row(a + 2), b = (j * F + s) * nx; for (let i = 0; i < nx; i++) G[b + i] = k[0] * r0[i] + k[1] * r1[i] + k[2] * r2[i] + k[3] * r3[i] + dec[px[(b + i) * 4]]; }
  return G;
}
/* which way the worn ground leans, on a 4 m grid: the runnels follow it */
function leanOf(G, gw, gh, F) {
  const lw = W.w * 2, lh = W.h * 2, q = new Float32Array(lw * lh), t = new Float32Array(lw * lh), out = new Uint8Array(lw * lh * 2);
  if (F === 4) { for (let j = 0; j < lh; j++) for (let i = 0; i < lw; i++) { const k = 2 * j * gw + 2 * i; q[j * lw + i] = (G[k] + G[k + 1] + G[k + gw] + G[k + gw + 1]) * .25; } } else q.set(G);
  for (let j = 0; j < lh; j++) for (let i = 0, b = j * lw; i < lw; i++) t[b + i] = .25 * q[b + Math.max(0, i - 1)] + .5 * q[b + i] + .25 * q[b + Math.min(lw - 1, i + 1)];
  for (let j = 0; j < lh; j++) { const b = j * lw, u = Math.max(0, j - 1) * lw, d = Math.min(lh - 1, j + 1) * lw; for (let i = 0; i < lw; i++) q[b + i] = .25 * t[u + i] + .5 * t[b + i] + .25 * t[d + i]; }
  for (let j = 0; j < lh; j++) { const b = j * lw, u = Math.max(0, j - 1) * lw, d = Math.min(lh - 1, j + 1) * lw; for (let i = 0; i < lw; i++) { const gx = (q[b + Math.min(lw - 1, i + 1)] - q[b + Math.max(0, i - 1)]) / 8, gz = (q[d + i] - q[u + i]) / 8, l = 127 / Math.sqrt(1 + gx * gx + gz * gz); out[(b + i) * 2] = Math.round(128 - gx * l); out[(b + i) * 2 + 1] = Math.round(128 - gz * l); } }
  return out;
}

const BED0 = 60, BEDD = .25, BEDN = 1024;
BL.loadWorld = async (say) => {
  const V = '?v=' + BL.stamp, D = 'data/', F = BL.tier.fine;
  Object.assign(W, await (await fetch(D + 'world.json' + V)).json()); W.hx = W.w * W.cell / 2; W.hz = W.h * W.cell / 2; W.fx = W.far_w * W.far_cell / 2; W.rimY = W.rim - W.base;
  say('the ground'); const [hi, fa, fi] = await Promise.all([pixels(D + 'height.png' + V), pixels(D + 'far.png' + V), pixels(D + (F === 4 ? 'fine.webp' : 'fine4.webp') + V)]);
  W.H = heights(hi, W.step); W.F = heights(fa, W.step); W.GC = W.cell / F; W.gw = W.w * F; W.gh = W.h * F; await BL.breath(); W.G = fineUp(W.H, W.w, W.h, F, fi.data); await BL.breath();
  W.lw = W.w * 2; W.lh = W.h * 2; W.L = leanOf(W.G, W.gw, W.gh, F); await BL.breath();
  say('what grows on it'); const [co, ma, op, fl, tp, be] = await Promise.all(['cover.png', 'marks.png', 'open.webp', 'flow.webp', 'trail.png', 'beds.png'].map(f => pixels(D + f + V)));
  W.cov = bytes(co); W.mk = bytes(ma); W.tr = grey(tp); const og = new Uint8Array(op.width * op.height * 2); for (let i = 0; i < op.width * op.height; i++) { og[i * 2] = op.data[i * 4]; og[i * 2 + 1] = fl.data[i * 4]; }
  /* the beds: colour, and from their hardness the small steps a slope takes where a hard one comes out */
  { const n = BEDN, c = new Uint8Array(n * 4), hd = new Float32Array(n), run = (a, r) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0, k = 0; for (let j = Math.max(0, i - r); j <= Math.min(n - 1, i + r); j++) { s += a[j]; k++; } o[i] = s / k; } return o; }; for (let i = 0; i < n; i++) { hd[i] = be.data[(n + i) * 4] / 255; c[i * 4] = be.data[i * 4]; c[i * 4 + 1] = be.data[i * 4 + 1]; c[i * 4 + 2] = be.data[i * 4 + 2]; c[i * 4 + 3] = be.data[(n + i) * 4]; }
    const av = run(hd, 9), s = new Float32Array(n); let a = 0; for (let i = 0; i < n; i++) s[i] = a += clamp((hd[i] - av[i]) * 1.5, -.85, 1.6) * BEDD; const m = run(s, 10); for (let i = 0; i < n; i++) s[i] = clamp(s[i] - m[i], -.5, .5); W.steps = s; W.hard = hd;
    W.tex = { tBeds: dataTex(c, n, 1, THREE.RGBAFormat, THREE.UnsignedByteType, true, true), tSteps: dataTex(s, n, 1, THREE.RedFormat, THREE.FloatType) }; }
  Object.assign(W.tex, { tG: dataTex(W.G, W.gw, W.gh, THREE.RedFormat, THREE.FloatType, true), tF: dataTex(W.F, W.far_w, W.far_h, THREE.RedFormat, THREE.FloatType, true), tLean: dataTex(W.L, W.lw, W.lh, THREE.RGFormat, THREE.UnsignedByteType, true), tOpen: dataTex(og, op.width, op.height, THREE.RGFormat, THREE.UnsignedByteType, true),
    tCover: dataTex(W.cov, W.w, W.h, THREE.RGBAFormat, THREE.UnsignedByteType, true, true), tMarks: dataTex(W.mk, W.w, W.h, THREE.RGBAFormat, THREE.UnsignedByteType, true, true), tTrail: dataTex(W.tr, tp.width, tp.height, THREE.RedFormat, THREE.UnsignedByteType, true, true) });
  await BL.breath();
};

/* the same small noise on the page and in the shaders */
const K1 = fr(.1031), K33 = fr(33.33);      /* sums in single precision, step for step as a graphics chip does them: or the two would not agree */
function hash12(x, y) { let a = fr(fr(x) * K1); a = fr(a - Math.floor(a)); let b = fr(fr(y) * K1); b = fr(b - Math.floor(b)); const d = fr(fr(fr(a * fr(b + K33)) + fr(b * fr(a + K33))) + fr(a * fr(a + K33))), X = fr(a + d), P = fr(fr(X + fr(b + d)) * X); return P - Math.floor(P); }
function vnoise(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(hash12(i, j), hash12(i + 1, j), u), mix(hash12(i, j + 1), hash12(i + 1, j + 1), u), v); }
function bil(A, w, h, fx, fy) { const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, i0 = clamp(i, 0, w - 1), i1 = clamp(i + 1, 0, w - 1), j0 = clamp(j, 0, h - 1) * w, j1 = clamp(j + 1, 0, h - 1) * w; return mix(mix(A[j0 + i0], A[j0 + i1], u), mix(A[j1 + i0], A[j1 + i1], u), v); }
function bilN(A, w, h, fx, fy, n, ch) { const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, i0 = clamp(i, 0, w - 1) * n + ch, i1 = clamp(i + 1, 0, w - 1) * n + ch, j0 = clamp(j, 0, h - 1) * w * n, j1 = clamp(j + 1, 0, h - 1) * w * n; return mix(mix(A[j0 + i0], A[j0 + i1], u), mix(A[j1 + i0], A[j1 + i1], u), v) / 255; }
const bil4 = (A, w, h, fx, fy, ch) => bilN(A, w, h, fx, fy, 4, ch);
function cub(A, w, h, fx, fy) { const i = Math.floor(fx), j = Math.floor(fy), a = CUB(fx - i), b = CUB(fy - j); let s = 0; for (let n = 0; n < 4; n++) { const r = clamp(j + n - 1, 0, h - 1) * w; let t = 0; for (let m = 0; m < 4; m++) t += a[m] * A[r + clamp(i + m - 1, 0, w - 1)]; s += b[n] * t; } return s; }

/* Runnels: the small gullies that rain cuts straight down every bare slope. Round each spot stand nine little wave makers, their waves
   running along the slope; added up they give stripes that keep to the fall of the land and join where they must. The stripe's height is
   round on the back and sharp at the bottom. Each finer set leans into the sides of the one before, so it branches. */
const RL = [3.6, 1.35, .5], RA = [.52, .18, .055], _rl = { h: 0, s: 0 };
function rill(x, z, dx, dz, lam, seed) {
  const cs = lam * 1.6, qx = x / cs, qz = z / cs, ix = Math.floor(qx), iz = Math.floor(qz), k = 6.2831853 / lam * cs; let sx = 0, sy = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = ix + i, b = iz + j, ux = qx - (a + .5 + (hash12(a + seed, b) - .5) * .8), uz = qz - (b + .5 + (hash12(a, b + seed) - .5) * .8); let w = 1 - (ux * ux + uz * uz) / 1.21; if (w <= 0) continue; w *= w; const p = (ux * dx + uz * dz) * k + hash12(b, a + seed) * 6.2831853; sx += w * Math.cos(p); sy += w * Math.sin(p); }
  const l = Math.hypot(sx, sy) + 1e-6, c = sx / l, m = sstep(.02, .25, l); _rl.h = mix(.64, Math.sqrt(Math.max(0, .5 - .5 * c)), m); _rl.s = .5 * (sy < 0 ? -1 : 1) * Math.sqrt(Math.max(0, .5 + .5 * c)) * 6.2831853 / lam * m; return _rl;
}
/* metres to the nearest marked trail (63.75 when there is none near), and how near counts as being on it */
W.trailWide = 1.5;
W.trailAt = (x, z) => { const B = W.trail_box, u = x - B.x0 - .5, v = z - B.z0 - .5; if (u < -.5 || v < -.5 || u > B.w - .5 || v > B.h - .5) return 63.75; return bil(W.tr, B.w, B.h, u, v) / 4 * .5; };
W.wob = (x, z) => vnoise(x * .043, z * .043) * .65 + vnoise(x * .117 + 9, z * .117) * .35;     /* the slow wobble that keeps edges from being ruled lines */
W.bend = (x, z) => (vnoise(x * .012, z * .012) - .5) * 9;                                        /* how far the beds of rock are bent up or down here */
const stepAt = y => { const f = clamp((y - BED0) / BEDD - .5, 0, BEDN - 2), i = Math.floor(f); return mix(W.steps[i], W.steps[i + 1], f - i); };
/* everything known about one spot. o is filled and returned: h0 the worn ground, h the ground as walked on, and the cover and marks.
   lod 0: the ground as the far land shows it. 1: with ledges and runnels, as the feet meet it. 2: with the smallest things too, as the eye sees it close by */
const _spot = {};
W.spot = (x, z, lod = 2, o = _spot) => {
  const e = clamp(Math.min(W.hx - Math.abs(x), W.hz - Math.abs(z)) / 256), hf = e >= 1 ? 0 : bil(W.F, W.far_w, W.far_h, (x + W.fx) / W.far_cell - .5, (z + W.fx) / W.far_cell - .5);
  const fx = (x + W.hx) / W.cell - .5, fz = (z + W.hz) / W.cell - .5; o.e = e; o.h0 = e <= 0 ? hf : mix(hf, cub(W.G, W.gw, W.gh, (x + W.hx) / W.GC - .5, (z + W.hz) / W.GC - .5), e);
  o.grass = bil4(W.cov, W.w, W.h, fx, fz, 0); o.wash = bil4(W.cov, W.w, W.h, fx, fz, 1); o.jun = bil4(W.cov, W.w, W.h, fx, fz, 2);
  o.sd = (bil4(W.mk, W.w, W.h, fx, fz, 0) * 255 - 128) / 4; o.trail = W.trailAt(x, z); o.size = bil4(W.mk, W.w, W.h, fx, fz, 2);
  const nz = W.wob(x, z), bed = sstep(.30, .62, o.wash + (nz - .5) * .16), gap = 1 - sstep(10, 30, o.trail), wd = 1.5 + 28 * gap; o.bed = bed; o.gap = gap; o.nz = nz; o.sod = sstep(.43, .49, o.grass + (nz - .5) * .2 + (vnoise(x * .9, z * .9) - .5) * .06); o.pool = sstep(.80, .92, o.wash) * sstep(.45, .65, o.size);
  o.h = o.h0 + e * (-(.35 + 2 * o.size) * bed - .3 * o.pool + W.lift * sstep(-wd, wd, o.sd) + .5 * o.sod); o.rough = 0;
  if (lod > 0 && e > 0) { const lx = (x + W.hx) / 4 - .5, lz = (z + W.hz) / 4 - .5, nx = bilN(W.L, W.lw, W.lh, lx, lz, 2, 0) * 2.00787 - 1.00787, nn = bilN(W.L, W.lw, W.lh, lx, lz, 2, 1) * 2.00787 - 1.00787, ny = Math.sqrt(Math.max(1 - nx * nx - nn * nn, .04)); let gx = -nx / ny, gz = -nn / ny; const sl = Math.hypot(gx, gz);
    const rough = sstep(.30, .62, sl) * (1 - o.sod) * (1 - bed) * sstep(4, 14, o.trail) * e; o.rough = rough;
    if (rough > .002) { let a = stepAt(o.h0 + W.bend(x, z)); for (let k = 0; k < (lod > 1 ? 3 : 2); k++) { const l = Math.hypot(gx, gz) + 1e-6, dx = -gz / l, dz = gx / l, r = rill(x, z, dx, dz, RL[k], 7 + k * 13); a += RA[k] * (r.h - .64); gx += dx * r.s * RA[k]; gz += dz * r.s * RA[k]; } o.h += rough * a; } }
  if (lod > 1) o.h += ((vnoise(x * 2.3, z * 2.3) - .5) * .09 + (vnoise(x * 7.1, z * 7.1) - .5) * .035) * (1 - .6 * o.sod * e) * (1 - o.pool);
  return o;
};
W.ground = (x, z, lod = 2) => W.spot(x, z, lod).h;
/* how steep the walked-on ground is at a spot, in degrees, and which way is downhill */
W.steep = (x, z, o, d = 1.5) => { const a = W.ground(x + d, z, 1), b = W.ground(x - d, z, 1), c = W.ground(x, z + d, 1), e = W.ground(x, z - d, 1), gx = (a - b) / (2 * d), gz = (c - e) / (2 * d); if (o) { o.gx = gx; o.gz = gz; } return Math.atan(Math.hypot(gx, gz)) / DEG; };

/* ---------- the shader text for the same things ---------- */
const GLSL = {};
BL.glsl = () => {
  const f = n => (+n).toFixed(1), g = n => (+n).toFixed(5);
  GLSL.noise = `
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash12(i), hash12(i + vec2(1., 0.)), f.x), mix(hash12(i + vec2(0., 1.)), hash12(i + vec2(1., 1.)), f.x), f.y); }`;
  GLSL.where = `
const vec2 HALF = vec2(${f(W.hx)}, ${f(W.hz)});
float edgeIn(vec2 p){ return clamp(min(HALF.x - abs(p.x), HALF.y - abs(p.y)) / 256., 0., 1.); }
vec2 muv(vec2 p){ return (p + HALF) / (2. * HALF); }
float bendAt(vec2 p){ return (vnoise(p * .012) - .5) * 9.; }`;
  /* W.spot in full, for drawing the sheets of ground. tx is how wide one dot of the sheet is: what is finer than that is left out */
  const B = W.trail_box; GLSL.land = GLSL.noise + GLSL.where + `
uniform highp sampler2D tG; uniform highp sampler2D tF; uniform highp sampler2D tSteps; uniform sampler2D tCover; uniform sampler2D tMarks; uniform sampler2D tLean; uniform sampler2D tTrail;
float trailD(vec2 p){ vec2 u = (p - vec2(${f(B.x0)}, ${f(B.z0)})) / vec2(${f(B.w)}, ${f(B.h)}); return u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1. ? 63.75 : textureLod(tTrail, u, 0.).r * 31.875; }
float bilF(vec2 f){ vec2 mx = vec2(${f(W.far_w - 1)}, ${f(W.far_h - 1)}), i = floor(f), u = f - i; ivec2 a = ivec2(clamp(i, vec2(0.), mx)), b = ivec2(clamp(i + 1., vec2(0.), mx));
  return mix(mix(texelFetch(tF, a, 0).r, texelFetch(tF, ivec2(b.x, a.y), 0).r, u.x), mix(texelFetch(tF, ivec2(a.x, b.y), 0).r, texelFetch(tF, b, 0).r, u.x), u.y); }
vec4 cw(float s){ return vec4(((-.5 * s + 1.) * s - .5) * s, (1.5 * s - 2.5) * s * s + 1., ((-1.5 * s + 2.) * s + .5) * s, (.5 * s - .5) * s * s); }
float cubG(vec2 f){ vec2 i = floor(f), u = f - i; vec4 a = cw(u.x), b = cw(u.y); ivec2 q = ivec2(i), mx = ivec2(${W.gw - 1}, ${W.gh - 1}); float s = 0.; for (int n = 0; n < 4; n++){ float t = 0.; for (int m = 0; m < 4; m++) t += a[m] * texelFetch(tG, clamp(q + ivec2(m - 1, n - 1), ivec2(0), mx), 0).r; s += b[n] * t; } return s; }
float stepAt(float y){ float f = clamp((y - ${f(BED0)}) / ${BEDD} - .5, 0., ${f(BEDN - 2)}), i = floor(f); return mix(texelFetch(tSteps, ivec2(int(i), 0), 0).r, texelFetch(tSteps, ivec2(int(i) + 1, 0), 0).r, f - i); }
vec2 rill(vec2 p, vec2 d, float lam, float seed){ float cs = lam * 1.6, k = 6.2831853 * 1.6; vec2 q = p / cs, i = floor(q), s = vec2(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 a = i + vec2(float(x), float(y)), u = q - (a + .5 + (vec2(hash12(a + vec2(seed, 0.)), hash12(a + vec2(0., seed))) - .5) * .8); float w = 1. - dot(u, u) / 1.21; if (w <= 0.) continue; w *= w; float f = dot(u, d) * k + hash12(vec2(a.y, a.x + seed)) * 6.2831853; s += w * vec2(cos(f), sin(f)); }
  float l = length(s) + 1e-6, c = s.x / l, m = smoothstep(.02, .25, l); return vec2(mix(.64, sqrt(max(0., .5 - .5 * c)), m), .5 * (s.y < 0. ? -1. : 1.) * sqrt(max(0., .5 + .5 * c)) * 6.2831853 / lam * m); }
struct Land { float h, h0, e, sod, bed, rough, nz, trail, gap, sd, size, jun, grass, wash, pool; };
Land land(vec2 p, float tx){ Land o; o.e = edgeIn(p); float hf = o.e >= 1. ? 0. : bilF((p + ${f(W.fx)}) / ${f(W.far_cell)} - .5); o.h0 = o.e <= 0. ? hf : mix(hf, cubG((p + HALF) / ${f(W.GC)} - .5), o.e);
  vec2 uv = muv(p); vec3 cov = textureLod(tCover, uv, 0.).rgb, mk = textureLod(tMarks, uv, 0.).rgb; o.grass = cov.r; o.wash = cov.g; o.jun = cov.b; o.sd = (mk.r * 255. - 128.) * .25; o.size = mk.b; o.trail = trailD(p);
  o.nz = vnoise(p * .043) * .65 + vnoise(p * .117 + vec2(9., 0.)) * .35; o.bed = smoothstep(.30, .62, o.wash + (o.nz - .5) * .16); o.gap = 1. - smoothstep(10., 30., o.trail); float wd = 1.5 + 28. * o.gap; o.sod = smoothstep(.43, .49, o.grass + (o.nz - .5) * .2 + (vnoise(p * .9) - .5) * .06); o.pool = smoothstep(.80, .92, o.wash) * smoothstep(.45, .65, o.size);
  o.h = o.h0 + o.e * (-(.35 + 2. * o.size) * o.bed - .3 * o.pool + ${f(W.lift)} * smoothstep(-wd, wd, o.sd) + .5 * o.sod);
  vec2 n = textureLod(tLean, uv, 0.).rg * 2.00787 - 1.00787, gr = -n / sqrt(max(1. - dot(n, n), .04)); o.rough = smoothstep(.30, .62, length(gr)) * (1. - o.sod) * (1. - o.bed) * smoothstep(4., 14., o.trail) * o.e;
  if (o.rough > .002 && tx < 1.8){ float a = stepAt(o.h0 + bendAt(p)); float L[3] = float[3](${RL.map(g)}), A[3] = float[3](${RA.map(g)}); for (int k = 0; k < 3; k++){ float fade = smoothstep(2., 4.5, L[k] / tx); if (fade <= 0.) break; vec2 d = vec2(-gr.y, gr.x) / (length(gr) + 1e-6), r = rill(p, d, L[k], 7. + float(k) * 13.); a += fade * A[k] * (r.x - .64); gr += d * r.y * A[k]; } o.h += o.rough * a; }
  o.h += ((vnoise(p * 2.3) - .5) * .09 * smoothstep(2., 4., .43 / tx) + (vnoise(p * 7.1) - .5) * .035 * smoothstep(2., 4., .14 / tx)) * (1. - .6 * o.sod * o.e) * (1. - o.pool); return o; }`;
};

/* ---------- The press: small pictures drawn by the graphics chip itself, before the eyes get theirs.
   Sheets of ground, the hills' shadows, the sky's colours and the clouds are all made this way. Plain WebGL, so it can draw into
   layers and slices; Three.js is told to forget what it knew when the press is done ---------- */
const press = BL.press = { on: false };
press.init = () => { const gl = BL.gl; gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear'); press.an = gl.getExtension('EXT_texture_filter_anisotropic'); press.vao = gl.createVertexArray(); };
press.head = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler3D;\nin vec2 vUv;\n';
press.program = (frag) => { const gl = BL.gl, mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('press: ' + gl.getShaderInfoLog(o) + '\n' + s.split('\n').slice(0, 4).join('\n')); return o; };
  const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, '#version 300 es\nout vec2 vUv; void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }')); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, press.head + frag)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('press: ' + gl.getProgramInfoLog(p));
  const u = []; let unit = 0; gl.useProgram(p); for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i), n = a.name.replace(/\[0\]$/, ''), l = gl.getUniformLocation(p, a.name), tex = a.type === gl.SAMPLER_2D || a.type === gl.SAMPLER_3D || a.type === gl.SAMPLER_2D_ARRAY; if (tex) gl.uniform1i(l, unit); u.push({ n, l, t: a.type, size: a.size, unit: tex ? unit++ : -1, k: a.type === gl.SAMPLER_3D ? gl.TEXTURE_3D : a.type === gl.SAMPLER_2D_ARRAY ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D }); }
  return { p, u }; };
/* a picture on the chip. d: how many layers (0 a plain one), three: 3D. mips: how many halves to keep room for */
press.texture = o => { const gl = BL.gl, k = o.three ? gl.TEXTURE_3D : o.d ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, t = gl.createTexture(), lv = o.mips ? Math.floor(Math.log2(Math.max(o.w, o.h))) + 1 : 1; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(k, t); if (o.d) gl.texStorage3D(k, lv, gl[o.f], o.w, o.h, o.d); else gl.texStorage2D(k, lv, gl[o.f], o.w, o.h);
  const wr = o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE, near = o.near ? gl.NEAREST : gl.LINEAR; gl.texParameteri(k, gl.TEXTURE_WRAP_S, o.repeatX ? gl.REPEAT : wr); gl.texParameteri(k, gl.TEXTURE_WRAP_T, wr); if (o.three) gl.texParameteri(k, gl.TEXTURE_WRAP_R, wr); gl.texParameteri(k, gl.TEXTURE_MAG_FILTER, near); gl.texParameteri(k, gl.TEXTURE_MIN_FILTER, o.mips ? gl.LINEAR_MIPMAP_LINEAR : near); if (o.mips && o.an && press.an) gl.texParameterf(k, press.an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(o.an, gl.getParameter(press.an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  const T = o.d ? new THREE.DataArrayTexture(null, 1, 1, 1) : new THREE.Texture(), q = BL.renderer.properties.get(T); q.__webglTexture = t; q.__webglInit = true; T.colorSpace = THREE.NoColorSpace; return { gl: t, k, w: o.w, h: o.h, d: o.d || 0, T, f: o.f }; };
/* where a pass draws to: up to two pictures (or one layer of each) at once */
press.target = (tex, layer = 0) => { const gl = BL.gl, fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); tex.forEach((t, i) => { if (t.d) gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, t.gl, 0, layer); else gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t.gl, 0); }); gl.drawBuffers(tex.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
  const s = gl.checkFramebufferStatus(gl.FRAMEBUFFER); if (s !== gl.FRAMEBUFFER_COMPLETE) throw new Error('press: this graphics chip cannot draw into ' + tex.map(t => t.f).join('+')); return { fb, w: tex[0].w, h: tex[0].h }; };
press.begin = () => { if (press.on) return; press.on = true; const gl = BL.gl; gl.bindVertexArray(press.vao); for (const c of [gl.DEPTH_TEST, gl.BLEND, gl.CULL_FACE, gl.STENCIL_TEST, gl.SCISSOR_TEST, gl.SAMPLE_ALPHA_TO_COVERAGE, gl.POLYGON_OFFSET_FILL]) gl.disable(c); gl.colorMask(true, true, true, true); };
const num = v => typeof v === 'number' || typeof v === 'boolean';
press.run = (P, to, vals, sc) => { const gl = BL.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb); gl.viewport(0, 0, to.w, to.h); if (sc) { gl.enable(gl.SCISSOR_TEST); gl.scissor(sc[0], sc[1], sc[2], sc[3]); } else gl.disable(gl.SCISSOR_TEST); gl.useProgram(P.p);
  for (const u of P.u) { let v = vals ? vals[u.n] : undefined; if (v === undefined) { v = U[u.n]; if (v) v = v.value; } if (v === undefined || v === null) throw new Error('press: nothing given for ' + u.n);
    if (u.unit >= 0) { let t = v.gl; if (!t) { let q = BL.renderer.properties.get(v); if (!q.__webglTexture) { BL.renderer.initTexture(v); q = BL.renderer.properties.get(v); gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb); gl.useProgram(P.p); } t = q.__webglTexture; } gl.activeTexture(gl.TEXTURE0 + u.unit); gl.bindTexture(u.k, t); continue; }
    switch (u.t) { case gl.FLOAT: num(v) ? gl.uniform1f(u.l, v) : gl.uniform1fv(u.l, v); break; case gl.INT: case gl.BOOL: gl.uniform1i(u.l, v); break; case gl.FLOAT_VEC2: v.isVector2 ? gl.uniform2f(u.l, v.x, v.y) : gl.uniform2fv(u.l, v); break; case gl.FLOAT_VEC3: v.isVector3 ? gl.uniform3f(u.l, v.x, v.y, v.z) : gl.uniform3fv(u.l, v); break; case gl.FLOAT_VEC4: v.isVector4 ? gl.uniform4f(u.l, v.x, v.y, v.z, v.w) : gl.uniform4fv(u.l, v); break; case gl.FLOAT_MAT3: gl.uniformMatrix3fv(u.l, false, v.elements || v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.l, false, v.elements || v); break; default: throw new Error('press: ' + u.n); } }
  gl.drawArrays(gl.TRIANGLES, 0, 3); };
press.mips = t => { const gl = BL.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(t.k, t.gl); gl.generateMipmap(t.k); };
/* the same for heights, which a chip may refuse to halve by itself: each half is drawn from the one before */
press.halve = t => { const gl = BL.gl, P = press.half = press.half || press.program('uniform sampler2D tS; uniform float uL; out vec4 o; void main(){ ivec2 i = ivec2(gl_FragCoord.xy) * 2, m = textureSize(tS, int(uL)) - 1; o = .25 * (texelFetch(tS, min(i, m), int(uL)) + texelFetch(tS, min(i + ivec2(1, 0), m), int(uL)) + texelFetch(tS, min(i + ivec2(0, 1), m), int(uL)) + texelFetch(tS, min(i + 1, m), int(uL))); }'), n = Math.floor(Math.log2(Math.max(t.w, t.h))), fb = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0);
  for (let l = 1; l <= n; l++) { gl.bindTexture(t.k, t.gl); gl.texParameteri(t.k, gl.TEXTURE_BASE_LEVEL, l - 1); gl.texParameteri(t.k, gl.TEXTURE_MAX_LEVEL, l - 1); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t.k, t.gl, l); press.run(P, { fb, w: Math.max(1, t.w >> l), h: Math.max(1, t.h >> l) }, { tS: t, uL: 0 }); }
  gl.bindTexture(t.k, t.gl); gl.texParameteri(t.k, gl.TEXTURE_BASE_LEVEL, 0); gl.texParameteri(t.k, gl.TEXTURE_MAX_LEVEL, 1000); gl.deleteFramebuffer(fb); };
/* back to Three.js, and to whatever was being drawn to before */
press.end = (back = null) => { if (!press.on) return; press.on = false; const gl = BL.gl; gl.disable(gl.SCISSOR_TEST); gl.bindVertexArray(null); BL.renderer.resetState(); BL.renderer.setRenderTarget(back); };

/* ---------- Sun, moon, air and stars: the full 24 hours, and the clock that can be turned by hand ----------
   The colours are not painted. Sunlight and moonlight are sent through 100 km of air, dust and ozone, as they are in life; blue noon,
   gold evening, the dark band of the Earth's own shadow after sunset all come out of the same sums. */
const V3 = THREE.Vector3;
const U = BL.u = {};                                     /* uniforms every material shares */
const uni = (k, v) => (U[k] = { value: v });
const sky = BL.sky = { hours: 18.9, doy: 140, year: new Date().getFullYear(), rate: 30, paused: false, sunEl: 0, sunAz: 0, moonEl: 0, phase: 0, cloud: .42, storm: 0, flash: 0, rush: 0, dim: 1, shownAt: -9 };   /* rate: game seconds to the real second; 30 makes a day last 48 minutes */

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
const sunDir = sky.sun = new V3(), moonDir = sky.moon = new V3(), tmpC = new V3();

/* ---------- the air, in kilometres ---------- */
const air = BL.air = { Rg: 6360, Rt: 6460, eye: .86, br: [5.802e-3, 13.558e-3, 33.1e-3], bm: 2.6e-3, be: 2.95e-3, bo: [.65e-3, 1.881e-3, .085e-3], TW: 256, TH: 32, MW: 48, MH: 12 };
const airAt = h => [Math.exp(-h / 8), Math.exp(-h / 1.2), Math.max(0, 1 - Math.abs(h - 25) / 15)];
const elT = t => Math.sign(t) * t * t * 90, tEl = e => Math.sign(e) * Math.sqrt(Math.abs(e) / 90);           /* fine steps near the horizon, wide ones above */
const hitTop = (r, mu) => -r * mu + Math.sqrt(Math.max(0, r * r * (mu * mu - 1) + air.Rt * air.Rt)), hitsGround = (r, mu) => mu < 0 && r * r * (mu * mu - 1) + air.Rg * air.Rg >= 0;
air.make = () => {
  const { TW, TH, MW, MH, Rg } = air, T = air.T = new Float32Array(TW * TH * 4), M = air.M = new Float32Array(MW * MH * 4);
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) { const h = 100 * Math.pow(j / (TH - 1), 2), r = Rg + h + .001, mu = Math.sin(elT(-.47 + 1.47 * i / (TW - 1)) * DEG), k = (j * TW + i) * 4; T[k + 3] = 1; if (hitsGround(r, mu)) continue; const L = hitTop(r, mu), n = 48; let a = 0, b = 0, c = 0, p = 0; for (let s = 0; s < n; s++) { const q = Math.pow((s + 1) / n, 2) * L, t = (p + q) / 2, d = airAt(Math.sqrt(r * r + t * t + 2 * r * t * mu) - Rg); a += d[0] * (q - p); b += d[1] * (q - p); c += d[2] * (q - p); p = q; } for (let s = 0; s < 3; s++) T[k + s] = Math.exp(-(air.br[s] * a + air.be * b + air.bo[s] * c)); }
  /* light that has bounced more than once, taken as even from all sides */
  const N = 32, dirs = []; for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, a = i * 2.39996323, r = Math.sqrt(1 - y * y); dirs.push([r * Math.cos(a), y, r * Math.sin(a)]); } const tr = [0, 0, 0], one = [0, 0, 0], fms = [0, 0, 0];
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) { const h = 100 * Math.pow((j + .02) / (MH - 1), 2), r = Rg + h + .001, ms = Math.sin(elT(-.47 + 1.47 * i / (MW - 1)) * DEG), sx = Math.sqrt(1 - ms * ms); one[0] = one[1] = one[2] = fms[0] = fms[1] = fms[2] = 0;
    for (const d of dirs) { const gr = hitsGround(r, d[1]), L = gr ? -r * d[1] - Math.sqrt(Math.max(0, r * r * (d[1] * d[1] - 1) + Rg * Rg)) : hitTop(r, d[1]), n = 14, V = [1, 1, 1]; let p = 0; for (let s = 0; s < n; s++) { const q = Math.pow((s + 1) / n, 1.6) * L, t = (p + q) / 2, dt = q - p; p = q; const x = d[0] * t, y = r + d[1] * t, z = d[2] * t, l = Math.sqrt(x * x + y * y + z * z), D = airAt(l - Rg); air.trans(l - Rg, (x * sx + y * ms) / l, tr); for (let c = 0; c < 3; c++) { const sc = air.br[c] * D[0] + air.bm * D[1], ex = air.br[c] * D[0] + air.be * D[1] + air.bo[c] * D[2] + 1e-9, a = Math.exp(-ex * dt), g = (1 - a) / ex * V[c]; one[c] += sc * tr[c] * g / (4 * Math.PI) / N; fms[c] += sc * g / N; V[c] *= a; } }
      if (gr) { const x = d[0] * L, y = r + d[1] * L, z = d[2] * L, l = Math.sqrt(x * x + y * y + z * z), m = (x * sx + y * ms) / l; if (m > 0) { air.trans(.01, m, tr); for (let c = 0; c < 3; c++) one[c] += V[c] * tr[c] * m * [.24, .21, .16][c] / Math.PI / N; } } }
    const k = (j * MW + i) * 4; for (let c = 0; c < 3; c++) M[k + c] = one[c] / (1 - Math.min(.95, fms[c])); M[k + 3] = 1; }
};
const pick4 = (A, w, h, u, v, o) => { const x = clamp(u) * (w - 1), y = clamp(v) * (h - 1), i = Math.min(w - 2, x | 0), j = Math.min(h - 2, y | 0), a = x - i, b = y - j, k = (j * w + i) * 4, q = w * 4; for (let c = 0; c < 3; c++) o[c] = (A[k + c] * (1 - a) + A[k + 4 + c] * a) * (1 - b) + (A[k + q + c] * (1 - a) + A[k + q + 4 + c] * a) * b; return o; };
const airU = mu => (tEl(Math.asin(clamp(mu, -1, 1)) / DEG) + .47) / 1.47;
air.trans = (h, mu, o) => pick4(air.T, air.TW, air.TH, airU(mu), Math.sqrt(Math.max(0, h) / 100), o); air.multi = (h, mu, o) => pick4(air.M, air.MW, air.MH, airU(mu), Math.sqrt(Math.max(0, h) / 100), o);
/* the sky's light from one direction, for the lights list: sums of L.d (direction) and L.c (strength) */
const _t3 = [0, 0, 0], _m3 = [0, 0, 0];
air.look = (d, lights, out, n = 12) => { const r0 = air.Rg + air.eye, L = hitTop(r0, d.y), V = [1, 1, 1]; let p = 0; out[0] = out[1] = out[2] = 0;
  for (let s = 0; s < n; s++) { const q = Math.pow((s + 1) / n, 2) * L, t = (p + q) / 2, dt = q - p; p = q; const x = d.x * t, y = r0 + d.y * t, z = d.z * t, l = Math.sqrt(x * x + y * y + z * z), h = l - air.Rg, D = airAt(h), S = [0, 0, 0];
    for (const g of lights) { const mu = (x * g.d.x + y * g.d.y + z * g.d.z) / l, nu = d.x * g.d.x + d.y * g.d.y + d.z * g.d.z, pr = .0596831 * (1 + nu * nu), pm = .0795775 * (1 - .6084) / Math.pow(1.6084 - 1.56 * nu, 1.5); air.trans(h, mu, _t3); air.multi(h, mu, _m3); for (let c = 0; c < 3; c++) S[c] += g.c[c] * ((air.br[c] * D[0] * pr + air.bm * D[1] * pm) * _t3[c] + (air.br[c] * D[0] + air.bm * D[1]) * _m3[c]); }
    for (let c = 0; c < 3; c++) { const ex = air.br[c] * D[0] + air.be * D[1] + air.bo[c] * D[2] + 1e-9, a = Math.exp(-ex * dt); out[c] += S[c] * (1 - a) / ex * V[c]; V[c] *= a; } } return out; };

/* ---------- light, haze and the way every picture leaves the shader ---------- */
GLSL.air = () => `
uniform vec3 uSun, uSunCol, uCamP; uniform vec3 uAmb[4]; uniform float uExpo, uLogFC, uHaze, uFlash; uniform sampler2D tSkyV;
vec2 skyUV(vec3 d){ return vec2(atan(d.x, -d.z) / 6.2831853 + .5, sqrt(clamp((asin(clamp(d.y, -1., 1.)) * 57.29578 + 5.) / 95., 0., 1.))); }
vec3 skyAt(vec3 d){ return textureLod(tSkyV, skyUV(d), 0.).rgb; }
/* what the shade is lit by: the whole sky, and the sunlit land throwing its own light back */
vec3 ambOn(vec3 n){ return max(uAmb[0] + uAmb[1] * n.x + uAmb[2] * n.y + uAmb[3] * n.z, uAmb[0] * .18) + uFlash * vec3(.55, .62, .85) * (.6 + .4 * n.y); }
vec3 film(vec3 c){ c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081); return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.); }
vec3 out8(vec3 c){ c = pow(film(c * uExpo), vec3(.4545)); return c + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; }
/* distance: the air takes some of the light and gives its own. Far land goes blue by day and gold toward a low sun */
vec3 leave(vec3 col, vec3 P){ vec3 v = P - uCamP; float d = length(v); vec3 T = exp(-d * uHaze * vec3(.75, 1., 1.45)); vec3 h = v / max(d, .001); h.y = max(h.y, 0.) * .5 + .012; return out8(col * T + skyAt(normalize(h)) * (1. - T)); }`;
GLSL.eye = `
vec4 toScreen(vec3 P){ vec4 c = projectionMatrix * viewMatrix * vec4(P, 1.); c.z = (log2(max(1e-6, 1. + c.w)) * uLogFC * 2. - 1.) * c.w; return c; }`;     /* depth in even steps of distance, from the nose to the horizon */

let skyMesh, skyU, starPts, viewP;
BL.initSky = async (scene) => {
  for (const k of ['uSun', 'uSunCol', 'uCamP', 'uSunD', 'uMoonD', 'uSunI', 'uMoonI']) uni(k, new V3()); uni('uAmb', [new V3(), new V3(), new V3(), new V3()]);
  uni('uHaze', 2.3e-5); uni('uExpo', 1); uni('uLogFC', 1 / Math.log2(BL.far + 1)); uni('uT', 0); uni('uSeason', .8); uni('uFlash', 0); uni('uNight', 0); uni('uStar', new THREE.Matrix3());
  for (const k in W.tex) uni(k, W.tex[k]);
  air.make(); await BL.breath(); const ft = (a, w, h) => dataTex(a, w, h, THREE.RGBAFormat, THREE.FloatType, true); uni('tAirT', ft(air.T, air.TW, air.TH)); uni('tAirM', ft(air.M, air.MW, air.MH));
  sky.view = press.texture({ w: 256, h: 160, f: 'RGBA16F', repeatX: true }); sky.viewTo = press.target([sky.view]); uni('tSkyV', sky.view.T);
  viewP = press.program(`uniform sampler2D tAirT, tAirM; uniform vec3 uSunD, uMoonD, uSunI, uMoonI; uniform float uNight; out vec4 o; const float Rg = ${air.Rg}., Rt = ${air.Rt}.;
float au(float mu){ float e = asin(clamp(mu, -1., 1.)) * 57.29578; return (sign(e) * sqrt(abs(e) / 90.) + .47) / 1.47; }
vec3 pic(sampler2D t, float h, float mu, vec2 n){ return textureLod(t, (vec2(clamp(au(mu), 0., 1.), sqrt(clamp(h / 100., 0., 1.))) * (n - 1.) + .5) / n, 0.).rgb; }
void main(){ float az = (vUv.x - .5) * 6.2831853, el = radians(max(-4.9, vUv.y * vUv.y * 95. - 5.)); vec3 d = vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el)); d = normalize(vec3(d.x, max(d.y, .002), d.z)); float r0 = Rg + ${air.eye}, L = -r0 * d.y + sqrt(r0 * r0 * (d.y * d.y - 1.) + Rt * Rt), p = 0.; vec3 S = vec3(0.), V = vec3(1.); const vec3 br = vec3(${air.br}), bo = vec3(${air.bo}); const float bm = ${air.bm}, be = ${air.be};
  for (int i = 0; i < 32; i++){ float q = pow(float(i + 1) / 32., 2.) * L, t = (p + q) * .5, dt = q - p; p = q; vec3 P = vec3(0., r0, 0.) + d * t; float l = length(P), h = l - Rg; vec3 u = P / l, D = vec3(exp(-h / 8.), exp(-h / 1.2), max(0., 1. - abs(h - 25.) / 15.)), sc = br * D.x + bm * D.y, ex = br * D.x + be * D.y + bo * D.z + 1e-9, s = vec3(0.);
    for (int k = 0; k < 2; k++){ vec3 g = k == 0 ? uSunD : uMoonD, I = k == 0 ? uSunI : uMoonI; float mu = dot(u, g), nu = dot(d, g); s += I * ((br * D.x * .0596831 * (1. + nu * nu) + bm * D.y * .0795775 * .3916 / pow(1.6084 - 1.56 * nu, 1.5)) * pic(tAirT, h, mu, vec2(${air.TW}., ${air.TH}.)) + sc * pic(tAirM, h, mu, vec2(${air.MW}., ${air.MH}.))); }
    vec3 a = exp(-ex * dt); S += s * (1. - a) / ex * V; V *= a; }
  o = vec4(S + vec3(.00030, .00046, .00074) * uNight * (1.4 - .5 * d.y), 1.); }`);
  await BL.initClouds(); await BL.initStars(scene);
  skyU = Object.assign({}, U, { tMilk: { value: sky.milk }, uDiscs: { value: new THREE.Vector4() } });
  skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, depthFunc: THREE.LessEqualDepth,
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 c = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = c.xyww; }`,
    fragmentShader: `precision highp float; varying vec3 vD; uniform vec3 uSunD, uMoonD, uSunI, uMoonI; uniform sampler2D tMilk; uniform mat3 uStar; uniform float uNight, uT; uniform vec4 uDiscs;` + GLSL.noise + GLSL.air() + GLSL.clouds + `
void main(){ vec3 d = normalize(vD); vec3 c = skyAt(vec3(d.x, max(d.y, .0), d.z)); float sd = dot(d, uSunD), up = smoothstep(-.02, .03, d.y);
  if (uNight > .01){ vec3 q = d * uStar; vec2 g = vec2(atan(q.y, q.x) / 6.2831853 + .5, .5 - asin(clamp(q.z, -1., 1.)) / 3.14159265); vec3 m = textureLod(tMilk, g, 0.).rgb; c += m * m * vec3(.0052, .0054, .0062) * uNight * smoothstep(0., .25, d.y); }
  /* the discs, and the glow of dust round the sun */
  float a = acos(clamp(sd, -1., 1.)); vec3 sc = uSunI * uDiscs.x; c += sc * (.0016 * exp(-a * 9.) + .006 * exp(-a * 38.) + .02 * exp(-a * 160.)) * up; float r = a / .0050; if (r < 1.) c += sc * 34. * pow(1. - r * r * .8, .42) * smoothstep(1., .93, r) * up;
  { vec3 e = d - uMoonD * dot(d, uMoonD); float am = length(e) / .0062; if (am < 1.25 && dot(d, uMoonD) > 0.){ vec3 x = normalize(cross(vec3(0., 1., 0.), uMoonD)), y = cross(uMoonD, x); vec2 s = vec2(dot(e, x), dot(e, y)) / .0062; float z = sqrt(max(0., 1. - dot(s, s))); vec3 n = x * s.x + y * s.y - uMoonD * z; vec2 k = s * 2.3 + 11.; float sea = smoothstep(.42, .62, vnoise(k) * .6 + vnoise(k * 2.1) * .3 + vnoise(k * 5.) * .1) * smoothstep(1., .55, length(s - vec2(-.18, .12))); float lt = smoothstep(-.03, .25, dot(n, uSunD)) + .012; c = mix(c, c * .25 + vec3(1., .97, .90) * uDiscs.y * lt * (.95 - .42 * sea) * (.75 + .25 * z), smoothstep(1., .94, am) * up); }
    c += vec3(.8, .88, 1.) * uDiscs.z * exp(-acos(clamp(dot(d, uMoonD), -1., 1.)) * 14.) * up; }
  c = withClouds(c, d); c += uFlash * vec3(.30, .34, .48) * (.4 + .6 * vnoise(d.xz * 3. + uT)); gl_FragColor = vec4(out8(c), 1.); }` }));
  skyMesh.frustumCulled = false; skyMesh.renderOrder = 900; scene.add(skyMesh); BL.skyStep(0);
};

/* the stars themselves: 8,400 of them from the Yale Bright Star Catalog, each in its own place, brightness and tint */
BL.initStars = async scene => {
  const V = '?v=' + BL.stamp, b = await (await fetch('data/stars.bin' + V)).arrayBuffer(), n = b.byteLength / 8, d = new DataView(b), P = new Float32Array(n * 3), C = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const ra = d.getUint16(i * 8, true) / 65536 * 2 * Math.PI, de = d.getInt16(i * 8 + 2, true) / 32767 * Math.PI / 2, mg = d.getInt16(i * 8 + 4, true) / 1000, bv = d.getInt16(i * 8 + 6, true) / 1000; P[i * 3] = Math.cos(de) * Math.cos(ra); P[i * 3 + 1] = Math.cos(de) * Math.sin(ra); P[i * 3 + 2] = Math.sin(de); const t = clamp((bv + .3) / 1.9); C[i * 4] = mix(.62, 1.15, t); C[i * 4 + 1] = mix(.78, .86, t); C[i * 4 + 2] = mix(1.25, .5, t); C[i * 4 + 3] = mg; }
  sky.milk = await new Promise((ok, no) => new THREE.TextureLoader().load('data/milkyway.webp' + V, t => { t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; ok(t); }, undefined, no));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aC', new THREE.BufferAttribute(C, 4));
  starPts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, { uPx: { value: 1 } }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthFunc: THREE.LessEqualDepth,
    vertexShader: `attribute vec4 aC; uniform mat3 uStar; uniform float uT, uNight, uPx, uExpo; varying vec3 vC;` + GLSL.clouds + `
void main(){ vec3 d = uStar * position; float m = aC.w, b = pow(10., -.4 * (m - 1.2)), h = max(d.y, 0.); float tw = 1. + (.10 + .5 * exp(-h * 5.)) * sin(uT * (5. + 4. * fract(m * 77.)) + m * 900.); b *= tw * exp(-.22 / (h + .06)) * uNight; vec4 cl = cloudAt(d); b *= cl.a * step(.0, d.y);
  float s = 1.25 + 1.5 * clamp(pow(b, .45), 0., 2.2); gl_PointSize = s * uPx * 2.; vC = aC.rgb * min(b, 14.) / (s * s) * uExpo * .0125; vec4 c = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(d, 1.); gl_Position = b < .0004 ? vec4(2., 2., 2., 1.) : c.xyww; }`,
    fragmentShader: `precision highp float; varying vec3 vC; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; gl_FragColor = vec4(pow(vC * exp(-r * 4.5) * 3., vec3(.4545)), 1.); }` }));
  starPts.frustumCulled = false; starPts.renderOrder = 910; scene.add(starPts); BL.starPts = starPts;
};

/* turn the clock by hand: hours may be any number, the day rolls over with it */
const turn = h => { while (h >= 24) { h -= 24; sky.doy = sky.doy % 365 + 1; } while (h < 0) { h += 24; sky.doy = (sky.doy + 363) % 365 + 1; } sky.hours = h; };
BL.setTime = h => { turn(h); sky.shownAt = BL.now; sky.rush = .5; };
BL.clock = () => { const h = Math.floor(sky.hours), m = Math.floor((sky.hours - h) * 60), d = new Date(Date.UTC(sky.year, 0, sky.doy)); return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' am' : ' pm') + '  ' + d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }); };

/* directions the shade's light is gathered from */
const ROUND = []; for (let i = 0; i < 14; i++) { const y = .04 + .94 * (i + .5) / 14, a = i * 2.39996323, r = Math.sqrt(1 - y * y); ROUND.push({ d: new V3(r * Math.cos(a), y, r * Math.sin(a)), c: [0, 0, 0], at: -1 }); }
const sunL = { d: sunDir, c: [0, 0, 0] }, moonL = { d: moonDir, c: [0, 0, 0] }, LUM = c => c[0] * .2126 + c[1] * .7152 + c[2] * .0722; let roundAt = 0;
BL.skyStep = dt => {
  /* the clock runs slower through the golden hours and faster through the dead of night */
  if (!sky.paused && dt > 0) { const e = sky.sunEl, k = e < -14 ? 1.7 : Math.abs(e) < 9 ? .5 : 1; turn(sky.hours + dt * sky.rate * k / 3600); }
  sky.rush = Math.max(0, sky.rush - dt); const tz = tzOf(sky.doy), s = heaven(sky.doy, sky.hours, W.lat, W.lon, tz, 0, 1), jd = (Date.UTC(sky.year, 0, sky.doy) + (sky.hours - tz) * 36e5) / 864e5, ph = fract((jd - Date.UTC(2000, 0, 6, 18, 14) / 864e5) / 29.530588853);
  const m = heaven(sky.doy, sky.hours, W.lat, W.lon, tz, ph * 2 * Math.PI, Math.cos(ph * 2 * Math.PI)), lit = (1 - Math.cos(ph * 2 * Math.PI)) / 2;
  sky.sunEl = s.el; sky.sunAz = s.az; sky.moonEl = m.el; sky.phase = ph; dirOf(s, sunDir); dirOf(m, moonDir);
  /* strengths at the top of the air. The moon is drawn many times stronger than life, or a screen could not show its light */
  const I = 20 * sky.dim, mi = .0105 * Math.pow(lit, 1.6) * sstep(-3, 3, m.el); sunL.c = [I, I * .97, I * .93]; moonL.c = [mi * .80, mi * .90, mi * 1.12]; U.uSunD.value.copy(sunDir); U.uMoonD.value.copy(moonDir); U.uSunI.value.set(...sunL.c); U.uMoonI.value.set(...moonL.c);
  const over = sstep(.25, 1, sky.storm), night = U.uNight.value = 1 - sstep(-14, -4, s.el), tr = air.trans(air.eye, sunDir.y + .0025, [0, 0, 0]), up = sstep(-.9, .3, s.el), tm = air.trans(air.eye, moonDir.y, [0, 0, 0]);
  const sc = tmpC.set(sunL.c[0] * tr[0], sunL.c[1] * tr[1], sunL.c[2] * tr[2]).multiplyScalar(up * (1 - .93 * over) / Math.PI);
  /* one light at a time: the sun while it is up, then the moon */
  if (up > 0) { U.uSun.value.copy(sunDir); U.uSunCol.value.copy(sc); sky.lightEl = s.el; } else { U.uSun.value.copy(moonDir); U.uSunCol.value.set(moonL.c[0] * tm[0], moonL.c[1] * tm[1], moonL.c[2] * tm[2]).multiplyScalar(sstep(0, 5, m.el) * (1 - .95 * over) / Math.PI); sky.lightEl = m.el; } sky.byMoon = up <= 0;
  /* the shade's light: a few of the directions are looked at anew each frame, all of them when time jumps */
  const all = dt <= 0 || sky.rush > 0, n = all ? ROUND.length : 2; for (let k = 0; k < n; k++) { const r = ROUND[roundAt = (roundAt + 1) % ROUND.length]; air.look(r.d, [sunL, moonL], r.c); }
  { const A = U.uAmb.value, w = 2 * Math.PI / ROUND.length / Math.PI, cv = 1 - .35 * sky.cloud; for (const v of A) v.set(0, 0, 0); let sk = [0, 0, 0]; for (const r of ROUND) { const g = LUM(r.c), c = r.c.map(v => mix(v, g * 1.02, .22 + .6 * over) * (1 + .25 * sky.cloud) * (1 - .45 * over)); for (let i = 0; i < 3; i++) { const q = 'xyz'[i]; A[0][q] += c[i] * w * .25; A[1][q] += c[i] * w * .5 * r.d.x; A[2][q] += c[i] * w * .5 * r.d.y; A[3][q] += c[i] * w * .5 * r.d.z; sk[i] += c[i] * w * r.d.y; } }
    const fl = [.00062 * night, .00080 * night, .00118 * night], L = U.uSunCol.value, sy = Math.max(U.uSun.value.y, 0), al = [.30, .255, .19]; for (let i = 0; i < 3; i++) { const q = 'xyz'[i]; A[0][q] += fl[i]; A[2][q] += fl[i] * .5; const g = al[i] * (L[q] * sy * .85 + sk[i]); A[0][q] += g * .5; A[2][q] -= g * .5; } sky.skyE = LUM(sk); }
  /* the eye opens as the light goes: wide at night, narrow at noon, and never quite all the way */
  { const L = U.uSunCol.value, y = .32 * (LUM([L.x, L.y, L.z]) * Math.max(U.uSun.value.y, .30) + sky.skyE) + .00055, want = .36 / Math.pow(y, .86) * mix(1, .62, sstep(-3, -12, s.el)); sky.expo = dt <= 0 || !sky.expo ? want : sky.expo * Math.pow(want / sky.expo, 1 - Math.exp(-dt * (sky.rush > 0 ? 9 : 2.5))); U.uExpo.value = sky.expo; }
  if (skyU) { skyU.uDiscs.value.set(1 - .97 * over, .16 * (.35 + .65 * lit) * (1 - .97 * over) / Math.max(.02, U.uExpo.value * .022), .0022 * lit * (1 - over) * sstep(-3, 6, m.el) * night, 0); }
  sky.flash = Math.max(0, sky.flash - dt * 5 * (sky.flash > .3 ? 1.6 : 1)); U.uFlash.value = sky.flash * sky.flash * .5 / Math.max(.05, U.uExpo.value);
  /* the turning of the stars: true sidereal time for this place */
  { const D = jd + 2440587.5 - 2451545, L = ((18.697374558 + 24.06570982441908 * D) % 24) / 24 * 2 * Math.PI + W.lon * DEG, sl = Math.sin(L), cl = Math.cos(L), sp = Math.sin(W.lat * DEG), cp = Math.cos(W.lat * DEG); U.uStar.value.set(-sl, cl, 0, cp * cl, cp * sl, sp, sp * cl, sp * sl, -cp); }
  U.uT.value = BL.now; if (starPts) { starPts.visible = night > .02; starPts.material.uniforms.uPx.value = BL.xr ? 1.15 : BL.renderer.getPixelRatio() * .9; }
};
/* the sky's own picture, drawn anew each frame */
BL.skyPress = () => press.run(viewP, sky.viewTo, null);

/* ---------- Clouds: real bodies of vapour, marched through one small square of sky at a time.
   The whole dome is drawn anew about once a second and the old dome melts into the new one. They throw their shadows on the land ---------- */
GLSL.clouds = `
uniform sampler2D tDomeA, tDomeB; uniform float uDomeMix; uniform highp sampler3D tPuff; uniform vec4 uCirrus; uniform vec3 uCirrusC; uniform vec2 uWind;
vec2 domeUV(vec3 d){ d /= abs(d.x) + abs(d.y) + abs(d.z); return vec2(d.x + d.z, d.x - d.z) * .5 + .5; }
vec4 cloudAt(vec3 d){ vec2 u = domeUV(vec3(d.x, max(d.y, .0004), d.z)); return mix(textureLod(tDomeA, u, 0.), textureLod(tDomeB, u, 0.), uDomeMix); }
vec3 withClouds(vec3 c, vec3 d){ if (d.y <= 0.) return c; vec2 q = d.xz / (d.y + .10); mat2 r = mat2(.82, -.57, .57, .82); vec2 s = r * q * vec2(.10, .032) + uWind * .006; float a = textureLod(tPuff, vec3(s, uCirrus.z), 0.).r, b = textureLod(tPuff, vec3(s * 3.1 + a * .12, uCirrus.z + .31), 0.).g, k = textureLod(tPuff, vec3(q * .021 + uWind * .002, .77), 0.).r, w = smoothstep(uCirrus.x, uCirrus.x + .30, a * .62 + b * .20 + k * .34) * smoothstep(.0, .22, d.y) * uCirrus.y;
  c = mix(c, uCirrusC * (.7 + .6 * b), w); vec4 l = mix(vec4(0., 0., 0., 1.), cloudAt(d), smoothstep(.006, .045, d.y)); return c * l.a + l.rgb; }`;
const puffs = BL.puffs = { tile: 0, wind: [0, 0], live: false };
BL.initClouds = async () => {
  const T = BL.tier, N = T.puff, gl = BL.gl, P = +BL.q.get('dome') || T.dome; puffs.n = P;
  const nz = press.program(`uniform float uZ; out vec4 o; vec3 h33(vec3 p, float n){ p = mod(p, n); p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float wor(vec3 p, float n){ p *= n; vec3 i = floor(p), f = p - i; float d = 9.; for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec3 g = vec3(float(x), float(y), float(z)), r = g + h33(i + g, n) - f; d = min(d, dot(r, r)); } return 1. - min(1., sqrt(d)); }
float per(vec3 p, float n){ p *= n; vec3 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6. - 15.) + 10.); float s = 0.; for (int k = 0; k < 8; k++){ vec3 g = vec3(float(k & 1), float((k >> 1) & 1), float(k >> 2)), w = mix(1. - u, u, g); s += w.x * w.y * w.z * dot(h33(i + g + 71., n) * 2. - 1., f - g); } return s; }
void main(){ vec3 p = vec3(vUv, uZ); float a = (per(p, 4.) + .5 * per(p, 8.) + .25 * per(p, 16.)) * .62 + .5, w1 = wor(p, 4.), w2 = wor(p, 8.), w3 = wor(p, 16.), w4 = wor(p, 28.); float b = w1 * .62 + w2 * .26 + w3 * .12; o = vec4(clamp((a - (1. - b) * .55) / (1. - (1. - b) * .55), 0., 1.) * .75 + b * .25, w2 * .65 + w3 * .25 + w4 * .1, w3 * .7 + w4 * .3, w4); }`);
  const t = puffs.tex = press.texture({ w: N, h: N, d: N, three: true, f: 'RGBA8', repeat: true }); press.begin(); const fb = gl.createFramebuffer(); for (let z = 0; z < N; z++) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t.gl, 0, z); press.run(nz, { fb, w: N, h: N }, { uZ: (z + .5) / N }); if (z % 16 === 15) { press.end(); await BL.breath(); press.begin(); } } press.end();
  puffs.dome = [0, 1, 2].map(() => { const x = press.texture({ w: P, h: P, f: 'RGBA16F' }); return { x, to: press.target([x]) }; }); puffs.veil = press.texture({ w: 512, h: 512, f: 'R8' }); puffs.veilTo = press.target([puffs.veil]);
  uni('tPuff', t.T); uni('tDomeA', puffs.dome[0].x.T); uni('tDomeB', puffs.dome[1].x.T); uni('uDomeMix', 0); uni('uCirrus', new THREE.Vector4(.52, .8, .2, 0)); uni('uCirrusC', new V3()); uni('uWind', new THREE.Vector2()); uni('tVeil', puffs.veil.T); uni('uVeil', new THREE.Vector4(0, 0, 1 / 24000, 0)); uni('uCloud', new THREE.Vector4(.4, 0, 1.9, 3.6)); uni('uClSun', new V3()); uni('uClAmb', new V3()); uni('uClDir', new V3());
  const body = `uniform highp sampler3D tPuff; uniform vec4 uCloud; uniform vec2 uWind;
float puff(vec3 p, bool fine){ float h = (p.y - uCloud.z) / (uCloud.w - uCloud.z); if (h <= 0. || h >= 1.) return 0.; vec3 q = vec3(p.x + uWind.x, p.y, p.z + uWind.y); vec4 g = textureLod(tPuff, vec3(q.xz * .021, .37), 0.); float c = clamp(uCloud.x + (g.r - .52) * 1.5 + (g.g - .4) * .35, 0., 1.); if (c < .04) return 0.;
  float tall = mix(.30 + .55 * c, 1., uCloud.y), f = smoothstep(0., .07, h) * (1. - smoothstep(tall * .45, tall, h)); vec4 n = textureLod(tPuff, q * vec3(.155, .19, .155), 0.); float d = (n.r * .72 + n.g * .28) * 1.22 * f - (1. - c) * .92; if (d <= 0.) return 0.; d = min(1., d / (.18 + .35 * c));
  if (fine){ vec4 e = textureLod(tPuff, q * .71 + .3, 0.), e2 = textureLod(tPuff, q * 2.3, 0.); float r = e.g * .55 + e.b * .27 + e2.b * .18; d = clamp(d - (1. - d) * .62 * mix(1. - r, r, clamp(h * 5., 0., 1.)), 0., 1.); } return d; }`;
  puffs.dp = press.program(`uniform sampler2D tSkyV; uniform vec3 uClSun, uClAmb, uClDir; uniform float uHaze; out vec4 o;` + body + `
vec2 skyUV(vec3 d){ return vec2(atan(d.x, -d.z) / 6.2831853 + .5, sqrt(clamp((asin(clamp(d.y, -1., 1.)) * 57.29578 + 5.) / 95., 0., 1.))); }
float hg(float c, float g){ return .0795775 * (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5); }
void main(){ vec2 p = vUv * 2. - 1., q = vec2(p.x + p.y, p.x - p.y) * .5; vec3 d = vec3(q.x, 1. - abs(q.x) - abs(q.y), q.y); if (d.y < .0){ o = vec4(0., 0., 0., 1.); return; } d = normalize(d); const float r0 = 6360.86; float b = -r0 * d.y, s = r0 * r0 * (d.y * d.y - 1.), a0 = b + sqrt(s + pow(r0 + uCloud.z, 2.)), a1 = min(b + sqrt(s + pow(r0 + uCloud.w, 2.)), a0 + 16.);
  if (a0 > 90.){ o = vec4(0., 0., 0., 1.); return; } const int N = 46; float dt = (a1 - a0) / float(N), t = a0 + dt * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), T = 1., tm = 0., tw = 0.; vec3 C = vec3(0.); float cs = dot(d, uClDir);
  for (int i = 0; i < N && T > .02; i++, t += dt){ vec3 P = d * t; P.y = length(vec3(0., r0, 0.) + d * t) - r0; float n = puff(P, t < 34.); if (n <= .002) continue; float sg = n * mix(20., 26., uCloud.y), u = 0., st = .05; vec3 L = P; for (int k = 0; k < 5; k++){ L += uClDir * st; u += puff(L, k < 1) * st; st *= 1.75; } u *= 20.;
    float h = clamp((P.y - uCloud.z) / (uCloud.w - uCloud.z), 0., 1.), e = 0., a = 1., w = 1., g = 1.; for (int k = 0; k < 4; k++){ e += w * exp(-u * a) * mix(hg(cs, -.22 * g), hg(cs, .80 * g), .68); a *= .34; w *= .56; g *= .55; }
    vec3 S = (uClSun * e * (1. - .55 * exp(-sg * .22)) * 3.7 + uClAmb * (.30 + .70 * h)) * sg; float x = exp(-sg * dt); C += T * (S - S * x) / sg; tm += T * (1. - x) * t; tw += T * (1. - x); T *= x; }
  if (tw > 0.){ float f = exp(-tm / tw * uHaze * 900. * vec3(1.).x); vec3 k = textureLod(tSkyV, skyUV(vec3(d.x, max(d.y, .01), d.z)), 0.).rgb; C = mix(k * (1. - T), C, f); } o = vec4(C, T); }`);
  puffs.vp = press.program(`uniform vec3 uSun; uniform vec4 uVeil; out vec4 o;` + body + `
void main(){ vec2 g = ((vUv - .5) / uVeil.z + uVeil.xy) / 1000.; vec3 d = normalize(vec3(uSun.x, max(uSun.y, .14), uSun.z)); float a = uCloud.z / d.y, b = (uCloud.w - uCloud.z) / d.y, s = 0.; for (int i = 0; i < 10; i++) s += puff(vec3(g.x, 0., g.y) + d * (a + b * (float(i) + .5) / 10.), false); o = vec4(.10 + .90 * exp(-s * b * .85)); }`);
};
BL.cloudStep = (dt, all) => {
  const s = sky.storm, L = [sunL, moonL][sky.byMoon ? 1 : 0], tr = air.trans(3.0, L.d.y + .01, [0, 0, 0]), hi = air.trans(9.5, sunDir.y + .02, [0, 0, 0]), A = U.uAmb.value, P = puffs.n, k = P / 8, over = 1 - .75 * s; puffs.wind[0] += dt * (.010 + .03 * s); puffs.wind[1] += dt * .004; U.uWind.value.set(puffs.wind[0], puffs.wind[1]);
  /* the weather wanders a little by itself through the day and from day to day */
  { const h = sky.doy * 24 + sky.hours, w = vnoise(h * .21, 3.3) * .6 + vnoise(h * .063, 8.1) * .4, hot = sstep(10, 15, sky.hours) * sstep(20.5, 17.5, sky.hours); sky.cover = clamp(sky.cloud + (w - .5) * .50 + .05 * hot + .6 * s, 0, 1); U.uCloud.value.set(sky.cover, s, mix(1.9, 1.15, s), mix(3.7, 6.8, s)); U.uCirrus.value.set(.66 - .26 * vnoise(h * .047, 5.5), .85 * (1 - s), fract(h * .0021), 0); }
  U.uClDir.value.copy(L.d); U.uClSun.value.set(L.c[0] * tr[0], L.c[1] * tr[1], L.c[2] * tr[2]).multiplyScalar(over * sstep(-4, 1, sky.byMoon ? sky.moonEl : sky.sunEl)); { const a = A[0], u = A[2]; U.uClAmb.value.set(a.x + u.x * .5, a.y + u.y * .5, a.z + u.z * .5).multiplyScalar(.85 * mix(1, .45, s)); }
  { const c = U.uCirrusC.value, a = U.uAmb.value[0]; c.set(sunL.c[0] * hi[0], sunL.c[1] * hi[1], sunL.c[2] * hi[2]).multiplyScalar(.075 * sstep(-7, -1, sky.sunEl)); c.x += a.x * .8; c.y += a.y * .8; c.z += a.z * .85; }
  const n = all ? 64 : sky.rush > 0 ? 10 : 1; for (let i = 0; i < n; i++) { const t = puffs.tile, x = (t % 8) * k, y = (t >> 3) * k; press.run(puffs.dp, puffs.dome[2].to, null, all ? null : [x, y, k, k]); if (all) { puffs.tile = 63; i = 64; } if (++puffs.tile === 64) { puffs.tile = 0; const d = puffs.dome; [d[0], d[1], d[2]] = [d[1], d[2], d[0]]; if (all) { press.run(puffs.dp, d[0].to, null); } U.tDomeA.value = d[0].x.T; U.tDomeB.value = d[1].x.T; } }
  U.uDomeMix.value = all ? 1 : puffs.tile / 64; { const v = U.uVeil.value; if (all || BL.frameN % 6 === 0) { v.x = Math.round(eyeP.x / 500) * 500; v.y = Math.round(eyeP.z / 500) * 500; v.w = .96 * sstep(.02, .10, U.uSun.value.y); press.run(puffs.vp, puffs.veilTo, null); } }
};

/* ---------- Shadows. Three kinds, one after another: a hill's (over the whole map, long and soft at its far end), a cloud's, and that of
   everything that stands on the ground, from a blade of grass by your nose to a juniper most of a kilometre off ---------- */
GLSL.shade = `
precision highp sampler2DShadow; uniform highp sampler2D tHill; uniform sampler2D tVeil; uniform vec4 uVeil; uniform highp sampler2DShadow tCast; uniform mat4 uCastM[4]; uniform vec4 uCastT; uniform float uCastOn;
/* tHill: how high the shadow of the land stands over each spot, and how far off the hill is that throws it */
uniform vec4 uLocal;     /* when a light stands over the land instead of the sun: where (x, z), its reach squared, and whether */
float hillLit(vec3 P){ if (uLocal.w > .5){ vec2 q = P.xz - uLocal.xy; float f = uLocal.z / (uLocal.z + dot(q, q)); return f * f; } vec2 s = textureLod(tHill, (P.xz + HALF) / (2. * HALF), 0.).rg; float w = .30 + .0085 * s.g; return mix(1., smoothstep(-w, w, P.y - s.r + .1), edgeIn(P.xz)); }
float veilLit(vec3 P){ if (uLocal.w > .5) return 1.; vec2 q = (P.xz - uSun.xz / max(uSun.y, .14) * (P.y - 120.) - uVeil.xy) * uVeil.z + .5; return mix(1., textureLod(tVeil, q, 0.).r, uVeil.w); }
float castTap(int k, vec3 q, vec2 o){ vec2 u = (clamp(q.xy + o, -.994, .994) * .5 + .5) * .5 + vec2(float(k & 1), float(k >> 1)) * .5; return textureGrad(tCast, vec3(u, q.z), vec2(0.), vec2(0.)); }     /* with the slopes given as nothing: Direct3D allows this one everywhere, a plain look-up only in pixels */
float castIn(int k, vec3 P, vec3 n){ vec3 q = (uCastM[k] * vec4(P + n * uCastT[k] * 1.6, 1.)).xyz; const float t = 4. / CASTPX * 1.15; q.z -= .00006; return (castTap(k, q, vec2(0.)) * 2. + castTap(k, q, vec2(t, t * .4)) + castTap(k, q, vec2(-t * .4, t)) + castTap(k, q, vec2(-t, -t * .4)) + castTap(k, q, vec2(t * .4, -t))) / 6.; }
float castFar(int k, vec3 P){ vec3 q = (uCastM[k] * vec4(P, 1.)).xyz; return q.z < 1. ? max(abs(q.x), abs(q.y)) : 9.; }
float castLit(vec3 P, vec3 n){ float a = 1.; if (uCastOn > .5){ int k = 4; float m = 9.; for (int i = 3; i >= 0; i--){ float f = castFar(i, P); if (f < .97){ k = i; m = f; } } if (k < 4){ a = castIn(k, P, n); if (k == 3) a = mix(a, 1., smoothstep(.80, .97, m)); else if (m > .86) a = mix(a, castIn(k + 1, P, n), (m - .86) / .11); } } return a; }
float sunLit(vec3 P, vec3 n){ float a = hillLit(P); if (a > .003) a *= veilLit(P) * castLit(P, n); return a; }`;
/* light on a surface: the sun or the moon, and the shade's own light. open: how much of the sky the spot can see */
uni('uLocal', new THREE.Vector4()); uni('uVisit', 0); uni('uGlowP', new THREE.Vector4(0, 0, 0, 1)); uni('uGlowC', new V3()); uni('uBeam', new THREE.Vector4(0, 0, 1, 0)); uni('uBeamC', new V3()); uni('uOrbs', [0, 1, 2, 3].map(() => new THREE.Vector4(0, -999, 0, .01))); uni('uOrbC', [0, 1, 2, 3].map(() => new V3())); uni('uSong', new THREE.Vector4()); uni('uPress', new THREE.Vector4(0, 0, 1, 0)); uni('uWash', new THREE.Vector4()); uni('uLift', new THREE.Vector4(0, 0, 1, 0));
/* the light of the visitors: the great stone's own, its beam with rings running outward, four small lights that go about, and the ring of a song */
GLSL.glow = `
uniform vec4 uGlowP, uBeam, uOrbs[4], uSong; uniform vec3 uGlowC, uBeamC, uOrbC[4]; uniform float uVisit;
vec3 glowOn(vec3 P, vec3 n){ vec3 s = vec3(0.); if (uVisit > .5){ vec3 l = uGlowP.xyz - P; float d = dot(l, l); s = uGlowC * uGlowP.w / (uGlowP.w + d) * (.35 + .65 * max(dot(n, l) / sqrt(d + .01), 0.)); float r = distance(P.xz, uBeam.xy); s += uBeamC * smoothstep(uBeam.z, uBeam.z * .84, r) * (.35 + .65 * max(n.y, 0.)) * (.72 + .28 * sin(r * 5. - uBeam.w * 4.));
  for (int i = 0; i < 4; i++){ l = uOrbs[i].xyz - P; d = dot(l, l); s += uOrbC[i] * uOrbs[i].w / (uOrbs[i].w + d) * (.22 + .78 * max(dot(n, l) / sqrt(d + .0001), 0.)); } if (uSong.w > .001){ float q = distance(P.xz, uSong.xy) - uSong.z; s += vec3(1., .72, .34) * uSong.w * exp(-q * q * (q > 0. ? 9. : .8)); } } return s; }`;
GLSL.lamp = GLSL.glow + `
vec3 lampOn(vec3 alb, vec3 n, float lit, float open){ return alb * (uSunCol * max(dot(n, uSun), 0.) * lit + ambOn(n) * open + glowOn(vP, n)); }`;
const hills = BL.hills = { k: 0 }, casts = BL.casts = { on: true, scene: new THREE.Scene(), R: [6, 30, 150, 800], cam: [0, 1, 2, 3].map(k => { const c = new THREE.Camera(); c.layers.set(k); return c; }), n: 0 };
BL.initShade = () => {
  const T = BL.tier, w = W.lw / T.hill, h = W.lh / T.hill; hills.c = 4 * T.hill; hills.K = Math.ceil(Math.log2(4200 / hills.c)); hills.t = [0, 1, 2].map(() => { const x = press.texture({ w, h, f: 'RG32F' }); return { x, to: press.target([x]) }; }); uni('tHill', hills.t[2].x.T);
  hills.a = press.program(`uniform sampler2D tFarH; uniform vec4 uD; uniform float uL; out vec4 o; void main(){ float d = uD.w * 1.5; vec2 s = uD.xy * uD.w / vec2(${(2 * W.hx).toFixed(1)}, ${(2 * W.hz).toFixed(1)}); float a = textureLod(tFarH, vUv + s * 1.5, uL).r - uD.z * d, b = textureLod(tFarH, vUv + s * 2.2, uL).r - uD.z * uD.w * 2.2; o = vec4(max(a, b), d, 0., 1.); }`);
  hills.b = press.program(`uniform sampler2D tS; uniform vec4 uD; out vec4 o; void main(){ vec2 s = uD.xy * uD.w / vec2(${(2 * W.hx).toFixed(1)}, ${(2 * W.hz).toFixed(1)}), a = textureLod(tS, vUv, 0.).rg, q = vUv + s, b = textureLod(tS, q, 0.).rg; b.r -= uD.z * uD.w; b.g += uD.w; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) b.r = -999.; o = vec4(b.r > a.r ? b : a, 0., 1.); }`);
  const A = casts.px = T.cast * 2; GLSL.shade = GLSL.shade.replace(/CASTPX/g, A.toFixed(1)); const rt = casts.rt = new THREE.WebGLRenderTarget(A, A, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, format: THREE.RedFormat, type: THREE.UnsignedByteType, stencilBuffer: false }); const D = rt.depthTexture = new THREE.DepthTexture(A, A, THREE.UnsignedIntType); D.compareFunction = THREE.LessEqualCompare; D.minFilter = D.magFilter = THREE.LinearFilter;
  rt.scissorTest = true; uni('tCast', D); uni('uCastM', [0, 1, 2, 3].map(() => new THREE.Matrix4())); uni('uCastT', new THREE.Vector4()); uni('uCastOn', 0); uni('uCastV', new THREE.Matrix4()); uni('uCastK', 0); casts.on = T.cast > 0 && BL.q.get('mask') !== '0'; if (T.id === 'low') casts.R = [4, 16, 80, 400];
};
/* the hills' shadow heights: each pass doubles how far toward the light it has looked. One pass a frame; the finished sheet is swapped in */
BL.hillStep = all => { const s = U.uSun.value; do { if (hills.k === 0) { const h = Math.hypot(s.x, s.z) + 1e-5; hills.d = [s.x / h, s.z / h, Math.max(s.y, .003) / h]; } const d = hills.d, c = hills.c, k = hills.k;
  if (k === 0) press.run(hills.a, hills.t[0].to, { uD: [d[0], d[1], d[2], c], uL: Math.log2(c / W.GC) }); else press.run(hills.b, hills.t[k & 1].to, { tS: hills.t[1 - (k & 1)].x, uD: [d[0], d[1], d[2], c * Math.pow(2, k - 1)] });
  if (++hills.k > hills.K) { const f = (hills.K & 1), t = hills.t; [t[f], t[2]] = [t[2], t[f]]; U.tHill.value = t[2].x.T; hills.k = 0; if (all) return; } } while (all); };
/* depth pictures from the light's side: four squares of one sheet, each wider than the last */
const _r = new V3(), _u2 = new V3(), cq = [[0, 0], [1, 0], [0, 1], [1, 1]];
BL.castStep = (r, cam, back, all) => {
  const on = casts.on && U.uSun.value.y > .012 && U.uSunCol.value.y > 1e-5; U.uCastOn.value = on ? 1 : 0; if (!on && casts.made) return; casts.made = true;     /* drawn once even in the dark: a sheet that was never drawn cannot be read at all */
  const L = U.uSun.value, A = casts.px / 2, xr = r.xr.enabled, ac = r.autoClear; _r.set(L.z, 0, -L.x).normalize(); _u2.crossVectors(L, _r).normalize();
  r.xr.enabled = false; r.autoClear = false; const big = BL.me.S > 3 ? 1 : 0;
  for (let k = 0; k < 4; k++) { if (!all && (k === 2 && BL.frameN % 2 || k === 3 && BL.frameN % 6 !== 1)) continue; if (big && k < 2 && !all) continue; const R = casts.R[k], t = 2 * R / A, a = Math.round(cam.dot(_r) / t) * t, b = Math.round(cam.dot(_u2) / t) * t, D = k < 3 ? 420 : 1500, c = cam.dot(L);
    const m = U.uCastM.value[k].set(_r.x / R, _r.y / R, _r.z / R, -a / R, _u2.x / R, _u2.y / R, _u2.z / R, -b / R, -L.x / (2 * D), -L.y / (2 * D), -L.z / (2 * D), .5 + c / (2 * D), 0, 0, 0, 1); U.uCastV.value.copy(m); U.uCastK.value = k; U.uCastT.value.setComponent(k, t);
    casts.rt.viewport.set(cq[k][0] * A, cq[k][1] * A, A, A); casts.rt.scissor.copy(casts.rt.viewport); r.setRenderTarget(casts.rt); r.clear(false, true, false); r.render(casts.scene, casts.cam[k]); }
  r.setRenderTarget(back); r.autoClear = ac; r.xr.enabled = xr; };
/* the vertex end of a thing that throws a shadow */
GLSL.cast = `
uniform mat4 uCastV; uniform float uCastK; vec4 toCast(vec3 P){ vec3 q = (uCastV * vec4(P, 1.)).xyz; return vec4(q.xy, clamp(q.z, 0., 1.) * 2. - 1., 1.); }`;
/* a mesh that is drawn for the light only. ks: in which of the four squares */
BL.caster = (geo, vert, frag, uniforms, ks, side) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: frag || 'void main(){ gl_FragColor = vec4(1.); }', side: side === undefined ? THREE.DoubleSide : side, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 2 })); m.frustumCulled = false; m.layers.disableAll(); for (const k of ks) m.layers.enable(k); casts.scene.add(m); return m; };

/* ---------- The ground. Three square sheets lie round you, each five times wider and coarser than the last. On each the chip has drawn how
   high the land stands there, which way it faces, how open it is, and what it is made of. They are drawn anew, a strip a frame, as you move
   on. Rings of small triangles take their height from the sheets; the picture of the ground is laid on from eight surfaces ---------- */
const ground = BL.ground = { rings: [], tris: 0 }, sheets = BL.sheets = { W: [51.2, 256, 1280], lv: [] };
GLSL.near = () => `
uniform highp sampler2DArray tNearH; uniform vec4 uSheet[3]; uniform vec3 uReach; uniform highp sampler2D tFarH; uniform highp sampler2D tF;
float sheetH(int k, vec2 p){ vec4 s = uSheet[k]; return textureLod(tNearH, vec3((p - s.xy) * s.z + .5, s.w), 0.).r; }
float farH(vec2 p, float d){ float e = edgeIn(p), a = 0., b = 0.; if (e > 0.) a = textureLod(tFarH, muv(p), clamp(log2(max(d, 1.) / 500.), 0., 5.)).r; if (e < 1.) b = textureLod(tF, (p + ${W.fx.toFixed(1)}) / ${(2 * W.fx).toFixed(1)}, 0.).r; return mix(b, a, e); }
/* the ground's height at p, for an eye d metres away */
float groundAt(vec2 p, float d){ int k = d < uReach.x ? 0 : d < uReach.y ? 1 : d < uReach.z ? 2 : 3; float a; if (k == 3) a = farH(p, d); else { a = sheetH(k, p); float r = uReach[k], t = smoothstep(r * .84, r, d); if (t > 0.) a = mix(a, k == 2 ? farH(p, d) : sheetH(k + 1, p), t); } return a; }`;
GLSL.mine = `
uniform highp sampler2DArray tNearN, tNearM; uniform sampler2D tFarN, tFarM;
void sheetAt(int k, vec2 p, vec2 dx, vec2 dz, out vec4 N, out vec4 M){ vec4 s = uSheet[k]; vec3 u = vec3((p - s.xy) * s.z + .5, s.w); N = textureGrad(tNearN, u, dx * s.z, dz * s.z); M = textureGrad(tNearM, u, dx * s.z, dz * s.z); }
void farAt(vec2 p, vec2 dx, vec2 dz, out vec4 N, out vec4 M){ vec2 q = 2. * HALF; N = textureGrad(tFarN, muv(p), dx / q, dz / q); M = textureGrad(tFarM, muv(p), dx / q, dz / q); }
/* what the ground is at p: N holds its lean (r, g), how open it is (b), how wet (a). M: grass, silt, gravel, juniper litter */
void groundIs(vec2 p, float d, vec2 dx, vec2 dz, out vec4 N, out vec4 M){ vec4 n = vec4(0.), m = vec4(0.); int k = d < uReach.x ? 0 : d < uReach.y ? 1 : d < uReach.z ? 2 : 3; if (k == 3) farAt(p, dx, dz, N, M); else { sheetAt(k, p, dx, dz, N, M); float r = uReach[k], t = smoothstep(r * .84, r, d); if (t > 0.){ if (k < 2) sheetAt(k + 1, p, dx, dz, n, m); else farAt(p, dx, dz, n, m); N = mix(N, n, t); M = mix(M, m, t); } } }`;
/* what is written on a sheet: first the height, then from the heights round it the rest */
const isOf = `
void isWhat(vec2 p, float tx, vec2 gr, float open, out vec4 N, out vec4 M){ Land o = land(p, tx); float tn = length(gr); vec3 n = normalize(vec3(-gr.x, 1., -gr.y)); float a = vnoise(p * .083), b = vnoise(p * .37 + 5.), c = vnoise(p * 1.7), q = a * .5 + b * .32 + c * .18;
  float path = (1. - smoothstep(.16, .62, o.trail + (vnoise(p * 1.9) - .5) * .25)) * o.e; float sod = o.sod * (1. - smoothstep(.55, .95, tn)) * (1. - .92 * path) * mix(1., smoothstep(.20, .42, q + .10 * o.grass), .8);
  float big = smoothstep(.08, .34, o.size), silt = max(o.bed * mix(.25, 1., big), path * .8); float lag = smoothstep(.44, .60, b * .55 + a * .30 + c * .15) * (1. - smoothstep(.55, .95, tn)) * (1. - silt * .75) * (1. - path); lag = max(lag, o.bed * big * smoothstep(.52, .66, b * .6 + c * .4) * .9);
  float duff = smoothstep(.34, .92, o.jun + (q - .5) * .75) * (1. - o.bed) * (1. - path); N = vec4(n.x * .5 + .5, n.z * .5 + .5, open, o.pool); M = vec4(sod, silt, lag, duff); }`;
BL.initGround = async (scene, say) => {
  const T = BL.tier, gl = BL.gl, n = T.sheet; for (let k = 0; k < 3; k++) sheets.lv.push({ k, w: sheets.W[k], cur: 0, x: 0, z: 0, job: null, ok: false });
  /* ---- the whole map once, for everything far off */
  say('Looking at the far land'); const fh = press.texture({ w: W.gw, h: W.gh, f: 'R32F', mips: true }), fn = press.texture({ w: W.gw, h: W.gh, f: 'RGBA8', mips: true, an: 16 }), fm = press.texture({ w: W.lw, h: W.lh, f: 'RGBA8', mips: true, an: 8 }), full = `vec2 p = (vUv - .5) * 2. * HALF;`, L = GLSL.land;
  press.begin(); const strip = async (P, to, vals) => { const c = Math.ceil(to.h / 8); for (let i = 0; i < 8; i++) { press.begin(); press.run(P, to, vals, [0, i * c, to.w, c]); press.end(); await BL.breath(); } press.begin(); };
  await strip(press.program(L + `out vec4 o; void main(){ ${full} o = vec4(land(p, ${W.GC.toFixed(1)}).h, 0., 0., 1.); }`), press.target([fh]), null); press.halve(fh); uni('tFarH', fh.T);
  const lean = `ivec2 i = ivec2(gl_FragCoord.xy), m = textureSize(tFarH, 0) - 1; float s = 1. / ${(2 * W.GC).toFixed(1)}; vec2 g = vec2(texelFetch(tFarH, clamp(i + ivec2(1, 0), ivec2(0), m), 0).r - texelFetch(tFarH, clamp(i - ivec2(1, 0), ivec2(0), m), 0).r, texelFetch(tFarH, clamp(i + ivec2(0, 1), ivec2(0), m), 0).r - texelFetch(tFarH, clamp(i - ivec2(0, 1), ivec2(0), m), 0).r) * s;`;
  await strip(press.program(GLSL.noise + GLSL.where + `uniform sampler2D tFarH, tOpen, tMarks, tCover; out vec4 o; void main(){ ${lean} vec3 n = normalize(vec3(-g.x, 1., -g.y)); vec4 c = textureLod(tCover, vUv, 0.); float pool = smoothstep(.80, .92, c.g) * smoothstep(.45, .65, textureLod(tMarks, vUv, 0.).b); o = vec4(n.x * .5 + .5, n.z * .5 + .5, textureLod(tOpen, vUv, 0.).r, pool); }`), press.target([fn]), null); press.mips(fn); uni('tFarN', fn.T);
  await strip(press.program(L + isOf + `uniform sampler2D tFarN; out vec4 o; void main(){ ${full} vec4 q = textureLod(tFarN, vUv, 0.); vec2 k = q.rg * 2. - 1.; vec4 N, M; isWhat(p, 4., -k / sqrt(max(1. - dot(k, k), .04)), 1., N, M); o = M; }`), press.target([fm]), null); press.mips(fm); uni('tFarM', fm.T); press.end();
  /* ---- the sheets: two of each, one to look at and one to draw on */
  sheets.H = press.texture({ w: n, h: n, d: 6, f: 'R32F' }); sheets.N = press.texture({ w: n, h: n, d: 6, f: 'RGBA8', mips: true, an: 16 }); sheets.M = press.texture({ w: n, h: n, d: 6, f: 'RGBA8', mips: true, an: 8 });
  for (const l of sheets.lv) { l.toH = [0, 1].map(c => press.target([sheets.H], l.k * 2 + c)); l.toN = [0, 1].map(c => press.target([sheets.N, sheets.M], l.k * 2 + c)); }
  sheets.pH = press.program(L + `uniform vec4 uAt; out vec4 o; void main(){ o = vec4(land(uAt.xy + (vUv - .5) * uAt.z, uAt.z / ${n}.).h, 0., 0., 1.); }`);
  sheets.pN = press.program(L + isOf + `uniform vec4 uAt; uniform sampler2DArray tNearH; uniform sampler2D tOpen; layout(location = 0) out vec4 oN; layout(location = 1) out vec4 oM; float H(ivec2 i){ return texelFetch(tNearH, ivec3(clamp(i, ivec2(0), ivec2(${n - 1})), int(uAt.w)), 0).r; }
void main(){ ivec2 i = ivec2(gl_FragCoord.xy); float tx = uAt.z / ${n}., h = H(i); vec2 p = uAt.xy + (vUv - .5) * uAt.z, g = vec2(H(i + ivec2(1, 0)) - H(i - ivec2(1, 0)), H(i + ivec2(0, 1)) - H(i - ivec2(0, 1))) / (2. * tx); float s = 0.;
  for (int a = 0; a < 8; a++){ float f = float(a) * .7853982 + .3; vec2 d = vec2(cos(f), sin(f)); float m = 0.; for (int r = 1; r < 6; r++){ float l = exp2(float(r) * .9); vec2 q = d * l; m = max(m, (H(i + ivec2(round(q))) - h) / (length(round(q)) * tx)); } s += m / sqrt(1. + m * m); }
  float open = clamp(1. - s / 8. * 1.05, 0., 1.) * mix(1., textureLod(tOpen, muv(p), 0.).r, .8); isWhat(p, tx, g, open, oN, oM); }`);
  uni('tNearH', sheets.H.T); uni('tNearN', sheets.N.T); uni('tNearM', sheets.M.T); uni('uSheet', [0, 1, 2].map(() => new THREE.Vector4())); uni('uReach', new V3(17, 96, 480));
  /* ---- the eight surfaces */
  say('Laying the ground'); const V = '?v=' + BL.stamp, [me, sk, re] = await Promise.all([fetch('data/surfaces.json' + V).then(r => r.json()), pixels('data/skin.webp' + V), pixels('data/relief.webp' + V)]), S = 1024, s2 = T.skin, f = S / s2, tk = press.texture({ w: s2, h: s2, d: 8, f: 'RGBA8', repeat: true, mips: true, an: 16 }), tr = press.texture({ w: s2, h: s2, d: 8, f: 'RGBA8', repeat: true, mips: true, an: 16 });
  const mean = [], sz = []; for (let k = 0; k < 8; k++) { const nm = me.order[k], q = me[nm], A = new Uint8Array(s2 * s2 * 4), B = new Uint8Array(s2 * s2 * 4), h = new Float32Array(s2 * s2), o0 = k * S * S * 4, up = q.deep / (q.size / s2) / 255; sz.push(q.size); mean.push(new V3(...q.mean));
    for (let j = 0; j < s2; j++) for (let i = 0; i < s2; i++) { const a = j * s2 + i; let r = 0, g = 0, b = 0, e = 0; for (let y = 0; y < f; y++) for (let x = 0; x < f; x++) { const c = o0 + ((j * f + y) * S + i * f + x) * 4; r += sk.data[c]; g += sk.data[c + 1]; b += sk.data[c + 2]; e += re.data[c]; } const d = f * f; A[a * 4] = r / d; A[a * 4 + 1] = g / d; A[a * 4 + 2] = b / d; A[a * 4 + 3] = e / d; h[a] = e / d; }
    const R = 5, t = new Float32Array(s2 * s2), bl = new Float32Array(s2 * s2), M = s2 - 1; for (let j = 0; j < s2; j++) { let s = 0; for (let i = -R; i <= R; i++) s += h[j * s2 + (i & M)]; for (let i = 0; i < s2; i++) { t[j * s2 + i] = s; s += h[j * s2 + ((i + R + 1) & M)] - h[j * s2 + ((i - R) & M)]; } } for (let i = 0; i < s2; i++) { let s = 0; for (let j = -R; j <= R; j++) s += t[(j & M) * s2 + i]; for (let j = 0; j < s2; j++) { bl[j * s2 + i] = s / ((2 * R + 1) * (2 * R + 1)); s += t[((j + R + 1) & M) * s2 + i] - t[((j - R) & M) * s2 + i]; } }
    const own = nm === 'thatch' || nm === 'duff' ? 255 : 0, g1 = me.crust.mean.map(v => Math.pow(v, .4545) * 255); for (let j = 0; j < s2; j++) for (let i = 0; i < s2; i++) { const a = j * s2 + i, dx = (h[j * s2 + ((i + 1) & M)] - h[j * s2 + ((i - 1) & M)]) * .5 * up, dy = (h[((j + 1) & M) * s2 + i] - h[((j - 1) & M) * s2 + i]) * .5 * up, l = 127 / Math.sqrt(1 + dx * dx + dy * dy); B[a * 4] = 128 - dx * l; B[a * 4 + 1] = 128 - dy * l; B[a * 4 + 2] = clamp(255 - (bl[a] - h[a]) * up * 255 * 1.1, 60, 255); let w = own; if (nm === 'gravel') { const r = A[a * 4] / g1[0], g = A[a * 4 + 1] / g1[1], b = A[a * 4 + 2] / g1[2], m = (r + g + b) / 3; w = 255 * clamp(Math.max(Math.abs(r - b) * 4 - .35, (.70 - m) * 4, (m - 1.12) * 5) * 1.1); } B[a * 4 + 3] = w; }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(tk.k, tk.gl); gl.texSubImage3D(tk.k, 0, 0, 0, k, s2, s2, 1, gl.RGBA, gl.UNSIGNED_BYTE, A); gl.bindTexture(tr.k, tr.gl); gl.texSubImage3D(tr.k, 0, 0, 0, k, s2, s2, 1, gl.RGBA, gl.UNSIGNED_BYTE, B); await BL.breath(); }
  press.mips(tk); press.mips(tr); BL.renderer.resetState(); uni('tSkin', tk.T); uni('tRelief', tr.T); uni('uWide', sz); uni('uMean', mean);
  Object.assign(U, { uClay: { value: lin(206, 193, 168) }, uGrassDry: { value: lin(178, 156, 104) }, uGrassGreen: { value: lin(104, 116, 62) }, uSilt: { value: lin(205, 190, 164) }, uMud: { value: lin(150, 124, 96) }, uWood: { value: lin(46, 58, 40) }, uBlades: { value: T.blades }, uTreeR: { value: T.treeRange } });
  /* ---- the rings */
  const N = T.n, n1 = N + 1, pos = new Float32Array(n1 * n1 * 3); for (let j = 0, k = 0; j <= N; j++) for (let i = 0; i <= N; i++) { pos[k++] = i - N / 2; pos[k++] = 0; pos[k++] = j - N / 2; } const pa = new THREE.BufferAttribute(pos, 3), a0 = N / 4 + 2, a1 = 3 * N / 4 - 2;
  const quad = (qx, qz, hole) => { const I = []; for (let j = qz * N / 2; j < (qz + 1) * N / 2; j++) for (let i = qx * N / 2; i < (qx + 1) * N / 2; i++) { if (hole && i >= a0 && i < a1 && j >= a0 && j < a1) continue; const a = j * n1 + i, b = a + 1, c = a + n1, d = c + 1; if ((i + j) & 1) I.push(a, c, b, b, c, d); else I.push(a, c, d, a, d, b); } return new THREE.BufferAttribute(new Uint32Array(I), 1); };
  const ix = [0, 1].map(h => [0, 1, 2, 3].map(q => quad(q & 1, q >> 1, h))), vs = `uniform float uCell, uN; uniform vec2 uOrigin; varying vec3 vP; uniform vec3 uCamP; uniform float uLogFC;` + GLSL.noise + GLSL.where + GLSL.near() + GLSL.eye + `
void main(){ vec2 g = position.xz; float d = max(abs(g.x), abs(g.y)), k = clamp((d - (uN * .5 - uN * .14)) / (uN * .1), 0., 1.); vec2 p = uOrigin + (g - fract(g * .5) * 2. * k) * uCell; vP = vec3(p.x, groundAt(p, distance(p, uCamP.xz)), p.y); gl_Position = toScreen(vP); }`, fs = groundFrag();
  for (let L = 0; L < T.levels; L++) { const cell = T.cell * Math.pow(2, L), own = { uCell: { value: cell }, uN: { value: N }, uOrigin: { value: new THREE.Vector2() }, uHole: { value: new THREE.Vector4() } }, mat = new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, own), vertexShader: vs, fragmentShader: fs }), ms = [];
    for (let q = 0; q < 4; q++) { const G = new THREE.BufferGeometry(); G.setAttribute('position', pa); G.setIndex(ix[L ? 1 : 0][q]); G.boundingSphere = new THREE.Sphere(new V3(), 1); const m = new THREE.Mesh(G, mat); m.renderOrder = 100 + L; m.matrixAutoUpdate = false; scene.add(m); ms.push(m); ground.tris += G.index.count / 3; } ground.rings.push({ ms, cell, own, R: N / 2 * cell }); }
};
const groundFrag = () => `precision highp float; precision highp sampler2DArray; varying vec3 vP; uniform vec4 uHole; uniform highp sampler2DArray tSkin, tRelief; uniform sampler2D tBeds, tDomeA; uniform float uWide[8]; uniform vec3 uMean[8]; uniform float uSeason, uBlades, uTreeR, uT; uniform vec3 uClay, uGrassDry, uGrassGreen, uSilt, uMud, uWood;` + GLSL.noise + GLSL.where + GLSL.near() + GLSL.mine + GLSL.air() + GLSL.shade + GLSL.lamp + pressIn + `
struct Mat { vec3 c; vec2 s; float ao, h; };
vec2 gX, gZ;
/* one surface at p (metres). Two squares of it, shifted by a slow number v, melt into each other, so no eye finds the repeat */
Mat tile(int k, vec2 p, vec2 dx, vec2 dz, float v, vec3 tint){ float z = 1. / uWide[k], f = fract(v), i = floor(v); vec2 u = p * z, oa = fract(sin(vec2(3.1, 7.7) * (i + float(k) * 5.))), ob = fract(sin(vec2(3.1, 7.7) * (i + 1. + float(k) * 5.))); dx *= z; dz *= z; vec4 a = textureGrad(tSkin, vec3(u + oa, float(k)), dx, dz), b = textureGrad(tSkin, vec3(u + ob, float(k)), dx, dz); float w = smoothstep(.25, .75, f - .1 * dot(a - b, vec4(1.))); a = mix(a, b, w); vec4 r = mix(textureGrad(tRelief, vec3(u + oa, float(k)), dx, dz), textureGrad(tRelief, vec3(u + ob, float(k)), dx, dz), w);
  vec2 n = r.rg * 2.00787 - 1.00787; Mat m; m.c = a.rgb * a.rgb * (a.rgb * .3 + .7); m.c = mix(m.c / uMean[k] * tint, m.c, r.a); m.s = -n / sqrt(max(1. - dot(n, n), .05)); m.ao = r.b; m.h = a.a; return m; }
void put(inout Mat a, Mat b, float w){ float t = smoothstep(0., 1., clamp(w * 1.7 - .35 + (b.h - a.h) * 6. * w * (1. - w), 0., 1.)); a.c = mix(a.c, b.c, t); a.s = mix(a.s, b.s, t); a.ao = mix(a.ao, b.ao, t); a.h = mix(a.h, b.h, t); }
/* the small shadows the ground throws on itself: a walk toward the light over the sheet's own heights */
float selfLit(vec3 P, int k, float t0){ float s = 1., t = t0; for (int i = 0; i < 9; i++){ vec3 q = P + uSun * t; s = min(s, .5 + 34. * (q.y - sheetH(k, q.xz)) / t); if (s <= 0.) break; t *= 1.62; } return smoothstep(0., 1., s); }
void main(){ vec2 p = vP.xz, q = abs(p - uHole.xy); gX = dFdx(p); gZ = dFdy(p); vec2 gY = vec2(dFdx(vP.y), dFdy(vP.y)); vec3 dn = cross(dFdx(vP), dFdy(vP)); float fy = abs(gY.x) + abs(gY.y); if (uHole.z > 0. && max(q.x, q.y) < uHole.z) discard; vec3 v = vP - uCamP; float dist = length(v), d2 = distance(p, uCamP.xz), e = edgeIn(p); v /= dist; vec4 N, M; groundIs(p, d2, gX, gZ, N, M);
  vec3 n = vec3(N.r * 2.00787 - 1.00787, 0., N.g * 2.00787 - 1.00787); n.y = sqrt(max(1. - n.x * n.x - n.z * n.z, .02)); n = normalize(n); if (e < 1.){ if (dn.y < 0.) dn = -dn; n = normalize(mix(normalize(dn), n, e)); M = mix(vec4(.92, 0., .1, 0.), M, e); N.ba = mix(vec2(1., 0.), N.ba, e); } float flat_ = pressed(p);
  float tn = length(n.xz) / n.y, open = N.b; vec3 n0 = n;
  /* the beds of rock, level but for a slow bend; what washes out of one stains the next */
  float n1 = vnoise(p * .021), n2 = vnoise(p * .33 + 3.), n3 = vnoise(p * 2.1), yb = vP.y + bendAt(p) + (n3 - .5) * .22, lod = clamp(log2(max(fy, .001) / ${BEDD}) + .3, 0., 7.); vec4 bed = textureLod(tBeds, vec2((yb - ${BED0.toFixed(1)}) / ${(BEDD * BEDN).toFixed(1)}, .5), lod), up = textureLod(tBeds, vec2((yb + 1.1 + 2.2 * n2 - ${BED0.toFixed(1)}) / ${(BEDD * BEDN).toFixed(1)}, .5), max(lod, 2.));
  vec3 rock = pow(mix(bed.rgb, up.rgb, .16 + .30 * n2), vec3(2.2)); float st = smoothstep(.40, .78, tn), hard = smoothstep(.55, .85, bed.a); vec3 soil = mix(uClay, rock, .46) * (.90 + .2 * n1), silt = mix(uSilt, soil, .25) * (.93 + .14 * n2);
  vec3 gcol = (1. + .55 * flat_) * mix(uGrassDry, uGrassGreen, clamp(uSeason * (.42 + .55 * n1 + .42 * n2), 0., 1.)) * (.80 + .22 * n2 + .22 * n3); vec3 alb, nf = n; float ao = 1., own = 1. - smoothstep(150., 230., dist);
  if (own > 0.){ float sl = vnoise(p * .23) * 6.; Mat m = tile(0, p, gX, gZ, sl, soil);
    float mud = M.g * smoothstep(.40, .56, vnoise(p * .13 + 7.)) * (1. - N.a); if (M.g > .02) put(m, tile(3, p, gX, gZ, sl + 1.3, silt), M.g); if (mud > .02) put(m, tile(1, p, gX, gZ, sl + 2.1, silt * .93), mud); if (M.b > .02) put(m, tile(2, p, gX, gZ, sl + 3.7, soil), M.b); { float w = hard * smoothstep(.16, .34, tn) * (1. - st) * (1. - M.r); if (w > .02) put(m, tile(6, p, gX, gZ, sl, rock * 1.12), w); }
    if (M.a > .02) put(m, tile(7, p, gX, gZ, sl + 4.4, vec3(1.)), M.a * .95); if (M.r > .02){ float far = smoothstep(uBlades * .45, uBlades * .95, dist); Mat t = tile(4, p, gX, gZ, sl + 5.2, vec3(1.)); t.c = mix(t.c * mix(vec3(1.), gcol / vec3(.36, .27, .13), .30) * .86, gcol * (.72 + .56 * t.h) * (.80 + .5 * t.c.g / .22 * .4), far); t.ao = mix(t.ao, 1., far * .5); put(m, t, M.r); }
    nf = normalize(vec3(n.x / n.y - m.s.x, 1., n.z / n.y - m.s.y)); alb = m.c; ao = m.ao;
    if (st > .01){ vec3 a = n * n; a.x = pow(a.x / (a.x + a.z + 1e-4), 3.); a.z = pow(1. - n.x * n.x / (n.x * n.x + n.z * n.z + 1e-4), 3.); float wx = a.x / (a.x + a.z), yy = -vP.y - (n1 + n2) * .7; vec2 dy = -gY; vec3 c = vec3(0.), b = vec3(0.); float o = 0.; vec3 tint = rock * (.94 + .12 * n2);
      if (wx > .03){ Mat w = tile(5, vec2(p.y, yy), vec2(gX.y, dy.x), vec2(gZ.y, dy.y), sl, tint); c += w.c * wx; b += vec3(0., -w.s.y, w.s.x) * wx; o += w.ao * wx; } if (wx < .97){ Mat w = tile(5, vec2(p.x, yy), vec2(gX.x, dy.x), vec2(gZ.x, dy.y), sl + 9., tint); c += w.c * (1. - wx); b += vec3(w.s.x, -w.s.y, 0.) * (1. - wx); o += w.ao * (1. - wx); }
      b -= n * dot(b, n); nf = normalize(mix(nf, normalize(n - b), st)); alb = mix(alb, c, st); ao = mix(ao, o, st); } }
  if (own < 1.){ vec3 a = mix(mix(soil, silt, M.g), rock * (.93 + .10 * n2), st); a = mix(a, a * vec3(.80, .78, .76), M.b * .55 * (1. - st)); a = mix(a, gcol, M.r); a = mix(a, mix(vec3(.15, .11, .075), uWood, smoothstep(uTreeR * .6, uTreeR * .9, dist)), M.a * mix(.5, .85, smoothstep(uTreeR * .6, uTreeR * .9, dist))); alb = own > 0. ? mix(a, alb, own) : a; nf = own > 0. ? normalize(mix(n, nf, own)) : n; ao = mix(1., ao, own); }
  float wet = 0., glos = 0.; if (N.a > .01){ float w = N.a + (vnoise(p * .45) - .5) * .55 + (n3 - .5) * .12; wet = smoothstep(.30, .52, w); float damp = smoothstep(.02, .40, w); alb = mix(alb, uMud * .55, damp * .75); if (wet > 0.){ vec2 r = vec2(vnoise(p * 9. + uT * .7) - .5, vnoise(p * 9. - uT * .6 + 40.) - .5) * .03; nf = normalize(mix(nf, vec3(r.x, 1., r.y), wet)); alb = mix(alb, uMud * .72, wet); ao = mix(ao, 1., wet); } glos = max(damp * .25, wet); }
  open *= mix(ao, 1., .15); float near = 1. - smoothstep(uBlades * .3, uBlades * .8, dist); open *= 1. - .42 * M.r * near; alb *= mix(vec3(1.), vec3(.86, .82, .80), (1. - N.b) * .5);
  float lit = sunLit(vP, n0); if (lit > .002 && d2 < uReach.y * .8 && wet < 1.) lit *= mix(1., selfLit(vP + n0 * .02, d2 < uReach.x * .8 ? 0 : 1, d2 < uReach.x * .8 ? .06 : .35), 1. - smoothstep(uReach.y * .6, uReach.y * .8, d2));
  vec3 c = lampOn(alb, nf, lit, open); c *= 1. + .30 * lit * exp(-acos(clamp(dot(-v, uSun), -1., 1.)) * 7.);
  if (glos > .01){ vec3 r = reflect(v, nf); r.y = abs(r.y); float f = .02 + .98 * pow(1. - max(dot(-v, nf), 0.), 5.); vec3 k = skyAt(r); vec2 u = r.xz / (abs(r.x) + r.y + abs(r.z)); vec4 l = textureLod(tDomeA, vec2(u.x + u.y, u.x - u.y) * .5 + .5, 0.); k = k * l.a + l.rgb; c = mix(c, c * (1. - f * wet) + k * f * open, glos) + uSunCol * lit * glos * pow(max(dot(r, uSun), 0.), 900.) * 60. * wet; }
  gl_FragColor = vec4(leave(c, vP), 1.); }`;
/* the sheets follow you. A new one is begun when you have moved a sixteenth of its width; the finest first */
BL.sheetStep = (cam, all) => { const n = BL.tier.sheet, giant = BL.me.size === 'giant', rows = all ? n : Math.ceil(n / (BL.me.speed > 7 ? 5 : 8));
  for (const l of sheets.lv) { const sn = l.w / n * 8, ahead = all ? 0 : .22; if (giant && l.k < 2 && !all) continue; if (!l.job && (all || !l.ok || Math.max(Math.abs(cam.x - l.x), Math.abs(cam.z - l.z)) > l.w * .055)) l.job = { x: Math.round((cam.x + BL.me.vx * ahead) / sn) * sn, z: Math.round((cam.z + BL.me.vz * ahead) / sn) * sn, row: 0, two: false }; }
  let left = all ? 99 : 1; for (const l of sheets.lv) { const j = l.job; if (!j || left <= 0) continue; const b = 1 - l.cur; do { const h = Math.min(rows, n - j.row); press.run(j.two ? sheets.pN : sheets.pH, j.two ? l.toN[b] : l.toH[b], { uAt: [j.x, j.z, l.w, l.k * 2 + b], tNearH: sheets.H }, [0, j.row, n, h]); j.row += h; if (j.row >= n) { if (j.two) { press.mips(sheets.N); press.mips(sheets.M); l.cur = b; l.x = j.x; l.z = j.z; l.ok = true; l.job = null; break; } j.two = true; j.row = 0; } } while (all); left--; }
  const R = [17, 96, 480]; for (const l of sheets.lv) { U.uSheet.value[l.k].set(l.x, l.z, 1 / l.w, l.k * 2 + l.cur); const off = Math.max(Math.abs(cam.x - l.x), Math.abs(cam.z - l.z)), r = Math.min(R[l.k], l.w / 2 - off - l.w / n * 3); U.uReach.value.setComponent(l.k, r < R[l.k] * .4 ? 0 : r); } { const r = U.uReach.value; if (r.y <= 0) r.x = 0; if (r.z <= 0) r.x = r.y = 0; if (r.x >= r.y * .84) r.x = r.y * .8; } };
/* each frame: the rings follow the eyes; every ring leaves a hole for the finer one inside it */
BL.groundStep = cam => { let prev = null; for (const l of ground.rings) { const s2 = l.cell * 2, o = l.own.uOrigin.value.set(Math.round(cam.x / s2) * s2, Math.round(cam.z / s2) * s2), R = l.R; if (prev) l.own.uHole.value.set(prev.own.uOrigin.value.x, prev.own.uOrigin.value.y, prev.R - 1.5 * l.cell, 0); prev = l; for (let q = 0; q < 4; q++) { const s = l.ms[q].geometry.boundingSphere; s.center.set(o.x + (q & 1 ? .5 : -.5) * R, cam.y - Math.min(60, R * .3), o.y + (q >> 1 ? .5 : -.5) * R); s.radius = R * .72 + Math.min(320, 4 + R * 1.1); } } };

/* ---------- What grows: junipers with their branches and sprigs, dead wood, sagebrush. The same plant stands at the same spot on every visit ---------- */
const plants = BL.plants = { sets: [], kinds: 6 };
const hash2i = (i, j, s) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 362437) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const cov = (x, z, ch) => bil4(W.cov, W.w, W.h, (x + W.hx) / W.cell - .5, (z + W.hz) / W.cell - .5, ch), inMap = (x, z) => Math.abs(x) < W.hx - 20 && Math.abs(z) < W.hz - 20;

/* ---------- shapes, put together point by point. u: where on the leaf sheet, how open, and 0 for leaf or 1 for bark. w: how much the wind moves it ---------- */
class Shape { constructor() { this.p = []; this.n = []; this.u = []; this.w = []; this.i = []; }
  v(x, y, z, a, b, c, u, v, o, k, w) { this.p.push(x, y, z); this.n.push(a, b, c); this.u.push(u, v, o, k); this.w.push(w); return this.w.length - 1; }
  geo(extra) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(this.u, 4)); g.setAttribute('aW', new THREE.Float32BufferAttribute(this.w, 1)); g.setIndex(this.i); g.userData.tris = this.i.length / 3; return g; }
  /* a limb: rings of points along a path [x, y, z, radius] */
  limb(path, sides, wind0, wind1, open) { const m = path.length; let base = this.w.length, len = 0; for (let k = 0; k < m; k++) { const a = path[Math.max(0, k - 1)], b = path[Math.min(m - 1, k + 1)], c = path[k]; let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; let ux = -dz, uz = dx, ul = Math.hypot(ux, uz); if (ul < .05) { ux = 1; uz = 0; ul = 1; } ux /= ul; uz /= ul; const vx = -dy * uz, vy = dx * uz - dz * ux, vz = dy * ux; if (k) len += Math.hypot(c[0] - path[k - 1][0], c[1] - path[k - 1][1], c[2] - path[k - 1][2]);
      for (let s = 0; s <= sides; s++) { const t = s / sides * 2 * Math.PI, cs = Math.cos(t), sn = Math.sin(t), nx = ux * cs + vx * sn, ny = vy * sn, nz = uz * cs + vz * sn, r = c[3] * (1 + (sides > 5 ? .16 * Math.sin(t * 3 + len * 9) : 0)); this.v(c[0] + nx * r, c[1] + ny * r, c[2] + nz * r, nx, ny, nz, s / sides * 6, len, open(c), 1, mix(wind0, wind1, k / (m - 1))); } }
    for (let k = 0; k < m - 1; k++) for (let s = 0; s < sides; s++) { const a = base + k * (sides + 1) + s, b = a + 1, c = a + sides + 1, d = c + 1; this.i.push(a, c, b, b, c, d); } }
  /* a sprig card: from its foot at b, along s, w wide. nf gives each corner's facing, of how open it is */
  card(b, s, r, size, wide, cell, nf, of, wind) { const cx = (cell % 4) / 4, cy = (cell >> 2) / 2, k = []; let f = cross(r, s); if (f[0] * b[0] + f[2] * b[2] + f[1] * .15 < 0) f = f.map(q => -q); for (const [i, j] of [[-.5, 0], [.5, 0], [-.5, 1], [.5, 1]]) { const x = b[0] + r[0] * i * wide + s[0] * j * size, y = b[1] + r[1] * i * wide + s[1] * j * size, z = b[2] + r[2] * i * wide + s[2] * j * size, n = nf(x, y, z, f), o = of(x, y, z); k.push(this.v(x, y, z, n[0], n[1], n[2], cx + (i + .5) / 4, cy + (1 - j) / 2, o, 0, wind * (.4 + .6 * j))); } this.i.push(k[0], k[1], k[2], k[2], k[1], k[3]); } }
const unit = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* A Rocky Mountain juniper one unit high. form: w how wide, b how much bare trunk, cone 1 a spire, 0 a round old crown, stems, s how far the sprays stand apart */
function juniper(seed, form) {
  const R = dice(seed), near = new Shape(), mid = new Shape(), rs = () => R() * 2 - 1, ball = () => { let v; do v = [rs(), rs(), rs()]; while (v[0] * v[0] + v[1] * v[1] + v[2] * v[2] > 1); return v; };
  const env = (y, a) => { const t = clamp((y - form.b) / (1 - form.b)), c = Math.pow(1 - t, .72) * 1.12 * sstep(-.06, .14, t), o = Math.sqrt(Math.max(0, 1 - Math.pow((t - .46) / .56, 2))); return form.w * mix(o, c, form.cone) * (1 + .20 * Math.sin(a * 2 + seed + y * 5) * .6 + .14 * Math.sin(a * 5 + seed * 2 - y * 9)); };
  const stems = []; for (let k = 0; k < form.stems; k++) { const a = k / form.stems * 6.283 + R(), ln = form.stems > 1 ? .10 + .16 * R() : .03, pth = [], top = .80 + .12 * R(); let x = Math.cos(a) * .012 * form.stems, z = Math.sin(a) * .012 * form.stems; for (let i = 0; i <= 9; i++) { const t = i / 9; pth.push([x, t * top, z, (form.thick || .026) * (i === 0 ? 1.75 : 1) * Math.pow(1 - t * .93, .8)]); x += (Math.cos(a) * ln + rs() * .05) / 9 * (1 + t); z += (Math.sin(a) * ln + rs() * .05) / 9 * (1 + t); } stems.push(pth); }
  const openAt = (x, y, z) => { const r = Math.hypot(x, z), e = env(y, Math.atan2(z, x)) + .02; return clamp(.16 + .88 * Math.pow(clamp(r / e, 0, 1.05), 1.5) + .20 * sstep(.75, 1, y)) * mix(.62, 1, sstep(form.b, form.b + .5, y)); }, dark = c => clamp(openAt(c[0], c[1], c[2]) + .12);
  for (const p of stems) { near.limb(p, 9, 0, .3, dark); mid.limb(p.filter((_, i) => i % 3 === 0), 4, 0, .3, dark); }
  /* roots that show */
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + R(), l = .05 + .07 * R(), c = Math.cos(a), s = Math.sin(a), b = (form.thick || .026) * form.stems * .5 + .012; near.limb([[c * b * .4, .035, s * b * .4, .014], [c * (b + l * .4), .010, s * (b + l * .4), .011], [c * (b + l), -.012, s * (b + l), .004]], 5, 0, 0, () => .7); }
  const cl = []; for (let t = 0; t < 5000 && cl.length < form.n; t++) { const y = form.b + (1 - form.b) * Math.pow(R(), form.cone ? 1.25 : .95), a = R() * 6.283, e = env(y, a), r = e * Math.sqrt(mix(.12, 1, R())); if (e < .015) continue; const c = [Math.cos(a) * r, y, Math.sin(a) * r]; if (cl.every(q => (q[0] - c[0]) ** 2 + ((q[1] - c[1]) * .8) ** 2 + (q[2] - c[2]) ** 2 > form.s * form.s)) cl.push(c); }
  for (const c of cl) { const y0 = Math.max(form.b * .6 + .03, c[1] - .10 - .5 * Math.hypot(c[0], c[2])), st = stems[Math.floor(R() * stems.length)], f = clamp(y0 / .86) * 9, i = Math.min(8, f | 0), u = f - i, q = [0, 1, 2].map(k => mix(st[i][k], st[i + 1][k], u)); near.limb([[q[0], q[1], q[2], .0095], [mix(q[0], c[0], .45), mix(q[1], c[1], .30), mix(q[2], c[2], .45), .0065], [mix(q[0], c[0], .8), mix(q[1], c[1], .68), mix(q[2], c[2], .8), .0040], [c[0], c[1] + .02, c[2], .0015]], 4, .15, .7, dark);
    const o = unit(c[0], .25 * (c[1] - .3), c[2]), rim = Math.hypot(c[0], c[2]) / (env(c[1], Math.atan2(c[2], c[0])) + .01), nf = (x, y, z, f) => unit((x - c[0]) * 8 + o[0] * .9 + x * 1.2 + f[0] * .55, (y - c[1]) * 8 + o[1] + .24 + f[1] * .55, (z - c[2]) * 8 + o[2] * .9 + z * 1.2 + f[2] * .55), of = (x, y, z) => openAt(x, y, z) * mix(.55, 1, sstep(-.07, .06, y - c[1]));
    const put = (S, m, sz) => { for (let k = 0; k < m; k++) { const b = ball(), s = unit(o[0] * .75 + b[0] * .8, .42 + b[1] * .6, o[2] * .75 + b[2] * .8), g = ball(), r = unit(...cross(s, unit(g[0], g[1], g[2] + .01))), z = sz * mix(.78, 1.2, R()), j = b.map(v => v * .035), cell = form.bare || (rim < .5 && c[1] < form.b + .3 && R() < .22) ? 4 : Math.floor(R() * 4); S.card([c[0] + j[0] - s[0] * z * .42, c[1] + j[1] - s[1] * z * .42, c[2] + j[2] - s[2] * z * .42], s, r, z, z * .92, cell, nf, of, .8); } };
    if (form.bare) { put(near, 2, form.z); put(mid, 1, form.z * 1.2); } else { put(near, form.m, form.z); put(mid, 3, form.z * 1.65); } }
  return { near: near.geo(), mid: mid.geo() };
}
/* sagebrush: many stems from one foot, silver leaves, a skirt of dead ones below */
function brush(seed, cells, n, up) { const R = dice(seed), S = new Shape(), rs = () => R() * 2 - 1; for (let k = 0; k < n; k++) { const a = k * 2.39996 + R(), t = Math.sqrt((k + .5) / n), s = unit(Math.cos(a) * t * 1.05, up + (1 - t) * .8 + rs() * .1, Math.sin(a) * t * 1.05), g = unit(rs(), rs(), rs() + .01), r = unit(...cross(s, g)), z = (.62 + .38 * (1 - t) + rs() * .12), b = [Math.cos(a) * t * .10, -.02, Math.sin(a) * t * .10]; S.card(b, s, r, z, z * .95, cells[Math.floor(R() * cells.length)], (x, y, z) => unit(x * 1.3, y * .9 + .35, z * 1.3), (x, y, z) => clamp(.22 + .75 * y + .45 * Math.hypot(x, z)), .7); }
  for (let k = 0; k < 5; k++) { const a = R() * 6.283, c = Math.cos(a), s = Math.sin(a); S.limb([[0, -.03, 0, .022], [c * .10, .07, s * .10, .016], [c * .24, .22 + .1 * R(), s * .24, .006]], 4, 0, .3, () => .4); } return S.geo(); }

/* ---------- how a plant is drawn ---------- */
const plantIn = `attribute vec4 aI, aU; attribute float aW; uniform vec4 uCut; uniform float uKeep, uSink; uniform vec3 uGust; uniform float uT;
bool gone(float d){ return fract(aI.w * 91.7) > uKeep || d > uCut.w || d < uCut.x; }
vec3 turned(vec3 v){ float a = aI.w * 6.2831853, c = cos(a), s = sin(a); return vec3(c * v.x + s * v.z, v.y, c * v.z - s * v.x); }
vec3 stood(float d){ vec3 q = turned(position) * aI.z; float g = sin(uT * 1.1 + aI.x * .11 + aI.y * .07) * .5 + .5, f = sin(uT * 5.3 + dot(position, vec3(31., 17., 23.)) + aI.x) * .35; q.xz += uGust.xy * (g + f * .4) * uGust.z * aW * position.y * aI.z * .085; q.y += f * uGust.z * aW * aI.z * .006; return vec3(aI.x, groundAt(aI.xy, d) - uSink * aI.z, aI.y) + q; }`;
const leafVert = () => `uniform vec3 uCamP, uSun; uniform float uLogFC; varying vec3 vP, vN; varying vec4 vU; varying float vF, vS, vH;` + GLSL.noise + GLSL.where + GLSL.near() + plantIn + GLSL.eye + GLSL.shade + `
void main(){ float d = distance(aI.xy, uCamP.xz); if (gone(d)){ gl_Position = vec4(2., 2., 2., 1.); return; } vF = smoothstep(uCut.x, uCut.y, d) * (1. - smoothstep(uCut.z, uCut.w, d)); vP = stood(d); vN = turned(normal); vU = aU; vH = aI.w; vS = hillLit(vP) * veilLit(vP); gl_Position = toScreen(vP); }`;
/* leaves let some light through; with the sun behind them they glow */
GLSL.leafy = GLSL.glow + `
vec3 leafOn(vec3 alb, vec3 n, vec3 v, float lit, float open, float thin){ float a = dot(n, uSun), w = max(0., (a + .28) / 1.28), b = pow(max(dot(v, uSun), 0.), 5.) * .85 + max(-a, 0.) * .22; return alb * (uSunCol * lit * (w + b * thin * vec3(1.15, 1.2, .55)) + ambOn(n) * open + glowOn(vP, n) * (.6 + .4 * open)); }`;
const leafFrag = () => `precision highp float; varying vec3 vP, vN; varying vec4 vU; varying float vF, vS, vH; uniform sampler2D tLeaf; uniform vec3 uTint;` + GLSL.noise + GLSL.where + GLSL.air() + GLSL.shade + GLSL.leafy + `
void main(){ vec3 v = normalize(vP - uCamP), n = normalize(vN), alb; float a = 1., thin = 0., open = vU.z; if (vU.w < .5){ vec4 t = texture2D(tLeaf, vU.xy); a = clamp((t.a - .42) / max(fwidth(t.a), .004) + .5, 0., 1.); alb = t.rgb * t.rgb * (t.rgb * .3 + .7) * mix(vec3(1.), uTint, fract(vH * 7.3)) * (.84 + .32 * fract(vH * 3.7)); thin = .75; }
  else { float s = vU.x + sin(vU.y * 9. + vU.x * 2.) * .25, f = vnoise(vec2(s * 5., vU.y * 11.)) * .6 + vnoise(vec2(s * 13., vU.y * 26.)) * .4; alb = mix(vec3(.10, .070, .052), vec3(.40, .335, .275), smoothstep(.25, .8, f)); n = normalize(n + vec3(f - .5) * .6); }
  a *= vF; if (a < .04) discard; float lit = vS > .003 ? vS * castLit(vP, n) : 0.; gl_FragColor = vec4(leave(leafOn(alb, n, v, lit, open, thin), vP), a); }`;
const leafCast = () => GLSL.cast + `uniform vec3 uCamP; varying vec4 vU;` + GLSL.noise + GLSL.where + GLSL.near() + plantIn + `void main(){ float d = distance(aI.xy, uCamP.xz); if (fract(aI.w * 91.7) > uKeep || d > uCut.w){ gl_Position = vec4(2., 2., 2., 1.); return; } vU = aU; gl_Position = toCast(stood(d)); }`;
const leafCastFrag = `precision highp float; varying vec4 vU; uniform sampler2D tLeaf; void main(){ if (vU.w < .5 && texture2D(tLeaf, vU.xy).a < .42) discard; gl_FragColor = vec4(1.); }`;

/* the same shape with a list of places of its own; the points are kept once */
const share = g => { const q = new THREE.InstancedBufferGeometry(); for (const k in g.attributes) if (k !== 'aI' && k !== 'aC') q.setAttribute(k, g.attributes[k]); q.setIndex(g.index); return q; };
/* is something r wide at x, z inside what the eyes can take in */
const view = BL.view = { f: new V3(0, 0, -1), wide: .30, eh: .3 };
const seen = (x, z, r) => { const dx = x - eyeP.x, dz = z - eyeP.z, t = Math.hypot(dx, dz, view.eh) + 1e-3; return t < r * 1.6 || (dx * view.f.x - view.eh * view.f.y + dz * view.f.z) / t > view.wide - r * 1.15 / t; };
/* one kind of thing scattered over the land. kinds: its shapes; pick(x, z, h): its size there, or 0; which: what shape a chance number means */
function scatter(o) {
  const own = { uCut: { value: new THREE.Vector4(...(o.cut || [-2, -1, o.range * .9, o.range])) }, uKeep: { value: 1 }, uSink: { value: o.sink || 0 }, ...(o.own || {}) }; o.uni = Object.assign({}, U, own); o.owned = own;
  o.kinds = o.geos.map(g => { const arr = new Float32Array(o.max * 4), at = new THREE.InstancedBufferAttribute(arr, 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aI', at); g.instanceCount = 0; const k = { g, arr, at, back: new Float32Array(o.max * 4), n: 0, gc: g, ac: at }; if (o.cull) { k.all = new Float32Array(o.max * 4); k.gc = share(g); k.ac = new THREE.InstancedBufferAttribute(k.all, 4); k.ac.setUsage(THREE.DynamicDrawUsage); k.gc.setAttribute('aI', k.ac); k.gc.instanceCount = 0; } return k; });
  if (o.vert) { const mt = new THREE.ShaderMaterial(Object.assign({ uniforms: o.uni, vertexShader: o.vert, fragmentShader: o.frag, side: THREE.DoubleSide }, o.opt)); for (const k of o.kinds) { const m = new THREE.Mesh(k.g, mt); m.frustumCulled = false; m.renderOrder = o.order || 40; BL.scene.add(m); } }
  if (o.cast) for (const k of o.kinds) BL.caster(k.gc, o.cast.vert, o.cast.frag, o.uni, o.cast.ks, o.cast.side);
  Object.assign(o, { at: new V3(1e9, 0, 0), job: null }); plants.sets.push(o); return o;
}
/* choose where things stand round a centre. It is the same choice every time for the same ground, and it is made a little each frame */
function* choose(s, cx, cz) {
  const c = s.cell, R = s.range + (s.redo || 0), i0 = Math.floor((cx - R) / c), i1 = Math.floor((cx + R) / c), j0 = Math.floor((cz - R) / c), j1 = Math.floor((cz + R) / c), K = s.kinds; let done = 0; for (const k of K) k.n = 0;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = (i + hash2i(i, j, s.salt)) * c, z = (j + hash2i(i, j, s.salt + 1)) * c, d2 = (x - cx) * (x - cx) + (z - cz) * (z - cz);
    if (d2 <= R * R) { const h = hash2i(i, j, s.salt + 2), size = s.pick(x, z, h); if (size > 0) { const r = hash2i(i, j, s.salt + 3), k = K[K.length > 1 ? (s.which ? s.which(r, size, x, z) : Math.floor(fract(r * 13.7) * K.length)) : 0]; if (k.n < s.max) { const b = k.back, n = k.n++ * 4; b[n] = x; b[n + 1] = z; b[n + 2] = size; b[n + 3] = r; } } }
    if (++done % s.batch === 0) yield; }
  for (const k of K) { k.ac.array.set(k.back.subarray(0, k.n * 4)); k.ac.needsUpdate = true; k.gc.instanceCount = k.live = k.n; } s.at.set(cx, 0, cz);
}
/* the leaf sheet, with halves that keep as much leaf as the whole: or far trees would go bald */
async function leafTex() { const V = '?v=' + BL.stamp, [c, m] = await Promise.all([pixels('data/leaf.webp' + V), pixels('data/leafmap.webp' + V)]), n = c.width * c.height; let w = c.width, h = c.height, a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const s = .5 + .5 * m.data[i * 4 + 2] / 255; a[i * 4] = c.data[i * 4] * s; a[i * 4 + 1] = c.data[i * 4 + 1] * s; a[i * 4 + 2] = c.data[i * 4 + 2] * s; a[i * 4 + 3] = m.data[i * 4]; }
  const full = q => { let k = 0; for (let i = 3; i < q.length; i += 4) if (q[i] > 107) k++; return k / (q.length / 4); }, want = full(a), mips = [{ data: a, width: w, height: h }]; let g = a;
  while (w > 1 || h > 1) { const w2 = Math.max(1, w >> 1), h2 = Math.max(1, h >> 1), b = new Uint8Array(w2 * h2 * 4), sx = w > 1 ? 1 : 0, sy = h > 1 ? w : 0; for (let j = 0; j < h2; j++) for (let i = 0; i < w2; i++) { const p = (j * (h > 1 ? 2 : 1) * w + i * (w > 1 ? 2 : 1)), q = [p, p + sx, p + sy, p + sx + sy], o = (j * w2 + i) * 4; for (let k = 0; k < 4; k++) b[o + k] = (g[q[0] * 4 + k] + g[q[1] * 4 + k] + g[q[2] * 4 + k] + g[q[3] * 4 + k] + 2) >> 2; } g = b; const d = new Uint8Array(b); if (w2 > 8) { let lo = .5, hi = 4; for (let t = 0; t < 9; t++) { const k = (lo + hi) / 2; let q = 0; for (let i = 3; i < b.length; i += 4) if (b[i] * k > 107) q++; if (q / (b.length / 4) < want) lo = k; else hi = k; } for (let i = 3; i < d.length; i += 4) d[i] = Math.min(255, d[i] * lo); } mips.push({ data: d, width: w2, height: h2 }); w = w2; h = h2; }
  const t = new THREE.DataTexture(a, c.width, c.height, THREE.RGBAFormat, THREE.UnsignedByteType); t.mipmaps = mips; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; }

/* far trees: each kind is drawn once from eight sides into a sheet, and then stands as a single picture turned to you */
function farTrees(geos) {
  const c = BL.tier.id === 'high' ? 256 : 128, r = BL.renderer, mk = () => new THREE.WebGLRenderTarget(c * 8, c * 8, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 }), A = mk(), B = mk(), sc = new THREE.Scene(), cm = new THREE.OrthographicCamera(-.62, .62, 1.18, -.06, -3, 3);
  const mt = frag => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { tLeaf: U.tLeaf }, vertexShader: 'attribute vec4 aU; varying vec4 vU; varying vec3 vN; void main(){ vU = aU; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: 'precision highp float; varying vec4 vU; varying vec3 vN; uniform sampler2D tLeaf; void main(){ vec4 t = vU.w < .5 ? texture2D(tLeaf, vU.xy) : vec4(.42, .37, .33, 1.); if (t.a < .42) discard; ' + frag + ' }' });
  const m1 = mt('gl_FragColor = vec4(t.rgb, 1.);'), m2 = mt('gl_FragColor = vec4(normalize(vN) * .5 + .5, vU.z);'), g0 = geos.map(g => { const q = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'aU']) q.setAttribute(k, g.getAttribute(k)); q.setIndex(g.getIndex()); return q; }), ac = r.autoClear, xr = r.xr.enabled; r.xr.enabled = false; r.autoClear = false;
  for (const [rt, m, cl, al] of [[A, m1, 0x2c3420, 0], [B, m2, 0x80c080, 0]]) { rt.scissorTest = true; rt.scissor.set(0, 0, c * 8, c * 8); r.setRenderTarget(rt); r.setClearColor(cl, al); r.clear(); g0.forEach((g, v) => { const e = new THREE.Mesh(g, m); e.frustumCulled = false; sc.add(e); for (let a = 0; a < 8; a++) { const t = a * Math.PI / 4; cm.position.set(Math.sin(t), 0, Math.cos(t)); cm.lookAt(0, 0, 0); cm.updateMatrixWorld(); rt.viewport.set(a * c, v * c, c, c); rt.scissor.copy(rt.viewport); r.setRenderTarget(rt); r.render(sc, cm); } sc.remove(e); }); }
  r.setRenderTarget(null); r.setClearColor(0x0b0a09, 1); r.autoClear = ac; r.xr.enabled = xr; U.tFarTree = { value: A.texture }; U.tFarTreeN = { value: B.texture };
  const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-.62, -.06, 0, .62, -.06, 0, -.62, 1.18, 0, .62, 1.18, 0], 3)); q.setIndex([0, 1, 2, 2, 1, 3]); return q;
}
const farIn = `attribute vec4 aI; uniform vec4 uCut; uniform float uKeep; varying vec2 vQ; varying float vF, vS, vH, vA; varying vec3 vP; uniform vec3 uCamP; uniform float uKinds;
vec3 billboard(vec2 to, float d){ float a = atan(to.x, to.y), r = aI.w * 6.2831853, f = floor((a - r) / .78539816 + .5); vec2 g = normalize(to), s = vec2(g.y, -g.x); float k = floor(fract(aI.w * 13.7) * uKinds); vQ = vec2((position.x / 1.24 + .5 + mod(f, 8.)) / 8., ((position.y + .06) / 1.24 + k) / 8.); return vec3(aI.x, groundAt(aI.xy, d) - .02 * aI.z, aI.y) + vec3(s.x * position.x, position.y, s.y * position.x) * aI.z; }`;
const farVert = () => 'uniform float uLogFC;' + GLSL.noise + GLSL.where + GLSL.near() + GLSL.eye + farIn + `uniform vec3 uSun;` + GLSL.shade + `
void main(){ vec2 to = uCamP.xz - aI.xy; float d = length(to); vF = smoothstep(uCut.x, uCut.y, d) * (1. - smoothstep(uCut.z, uCut.w, d)); if (vF <= 0. || fract(aI.w * 91.7) > uKeep){ gl_Position = vec4(2., 2., 2., 1.); return; } vP = billboard(to, d); vA = aI.w * 6.2831853; vH = aI.w; vS = hillLit(vP) * veilLit(vP); gl_Position = toScreen(vP); }`;
const farFrag = () => `precision highp float; varying vec2 vQ; varying float vF, vS, vH, vA; varying vec3 vP; uniform sampler2D tFarTree, tFarTreeN; uniform vec3 uTint;` + GLSL.air() + GLSL.leafy + `
void main(){ vec4 t = texture2D(tFarTree, vQ); float a = clamp((t.a - .40) / max(fwidth(t.a), .01) + .5, 0., 1.) * vF; if (a < .04) discard; vec4 q = texture2D(tFarTreeN, vQ); vec3 m = q.rgb * 2. - 1.; float c = cos(vA), s = sin(vA); vec3 n = normalize(vec3(c * m.x + s * m.z, m.y, c * m.z - s * m.x)); vec3 alb = t.rgb * t.rgb * (t.rgb * .3 + .7) * mix(vec3(1.), uTint, fract(vH * 7.3)) * (.84 + .32 * fract(vH * 3.7)); gl_FragColor = vec4(leave(leafOn(alb, n, normalize(vP - uCamP), vS * mix(.55, 1., q.a), q.a * .95, .5), vP), a); }`;
const farCast = () => GLSL.noise + GLSL.where + GLSL.near() + farIn + GLSL.cast + `uniform vec3 uSun; void main(){ float d = distance(aI.xy, uCamP.xz); if (d > 900. || fract(aI.w * 91.7) > uKeep){ gl_Position = vec4(2., 2., 2., 1.); return; } vF = vS = vH = vA = 0.; vP = billboard(uSun.xz + 1e-4, d); gl_Position = toCast(vP); }`;

BL.stages.push(['Growing the junipers', async () => {
  const T = BL.tier, high = T.id === 'high'; uni('tLeaf', await leafTex()); uni('uTint', new V3(1.10, 1.03, .80)); uni('uGust', new V3(.8, .6, .6)); uni('uKinds', 6);
  const m = high ? 13 : T.id === 'mid' ? 7 : 5, n = high ? 150 : 90, F = [{ w: .30, b: .02, cone: 1, stems: 1, s: .072 }, { w: .40, b: .03, cone: .75, stems: 2, s: .080 }, { w: .50, b: .05, cone: .35, stems: 2, s: .088 }, { w: .56, b: .17, cone: 0, stems: 2, s: .092, thick: .034 }, { w: .46, b: .10, cone: .15, stems: 3, s: .086 }, { w: .42, b: .16, cone: .2, stems: 2, s: .11, bare: true }].map((f, i) => juniper(40 + i * 7, Object.assign({ n: f.bare ? 70 : n, m, z: high ? .135 : .17 }, f)));
  /* where they grow: the map says how thick, a slow wave says how old */
  const which = r => { const k = fract(r * 13.7) * 6; return k | 0; }, jun = (x, z, h) => { if (!inMap(x, z)) return 0; const j = cov(x, z, 2); return h < j * .95 && W.trailAt(x, z) > 1.6 ? (fract(h * 41.9) < .82 - .3 * j ? 1 : .62) * mix(2.3, 5.4, Math.pow(fract(h * 97.3), 1.35)) : 0; };
  const J = { cell: 4.6, salt: 11, pick: jun, which: r => { const k = which(r); return k === 5 && fract(r * 57.1) > .35 ? 1 : k; } }, near = high ? 46 : 26, far = high ? 150 : 70; J.which = which; const mt = { side: THREE.DoubleSide, alphaToCoverage: true };
  scatter(Object.assign({}, J, { geos: F.map(f => f.near), cull: 1, max: 160, range: near + 4, redo: 6, batch: 400, cut: [-2, -1, near - 5, near], sink: .012, vert: leafVert(), frag: leafFrag(), opt: mt, order: 20, cast: { vert: leafCast(), frag: leafCastFrag, ks: [0, 1] } }));
  scatter(Object.assign({}, J, { geos: F.map(f => f.mid), cull: 1, max: high ? 1200 : 420, range: far + 8, redo: 14, batch: 1200, cut: [near - 5, near, far - 12, far], sink: .012, vert: leafVert(), frag: leafFrag(), opt: mt, order: 24, cast: { vert: leafCast(), frag: leafCastFrag, ks: [2] } }));
  scatter(Object.assign({}, J, { geos: [farTrees(F.map(f => f.near))], which: null, cull: 1, max: T.trees, range: T.treeRange, redo: 60, batch: 5000, cut: [far - 12, far, T.treeRange * .86, T.treeRange], vert: farVert(), frag: farFrag(), opt: mt, order: 28, kind: 'far', cast: { vert: farCast(), frag: 'precision highp float; varying vec2 vQ; uniform sampler2D tFarTree; void main(){ if (texture2D(tFarTree, vQ).a < .45) discard; gl_FragColor = vec4(1.); }', ks: [3] } }));
  const sageAt = (x, z, h) => { if (!inMap(x, z) || W.trailAt(x, z) < 1) return 0; const g = cov(x, z, 0), w = cov(x, z, 1), j = cov(x, z, 2), p = (.14 * g + .07 * (1 - g) + .55 * sstep(.04, .2, w) * (1 - sstep(.3, .5, w))) * (1 - j * .8) * (1 - sstep(.45, .6, w)) * (.2 + 1.6 * vnoise(x * .021, z * .021)); return h < p ? .42 + .85 * fract(h * 53.1) : 0; };
  scatter({ geos: [brush(5, [5, 6], high ? 34 : 18, .55), brush(6, [6, 5, 5], high ? 40 : 20, .35), brush(7, [7, 7, 7, 6], high ? 30 : 16, .7)], which: r => fract(r * 13.7) < .46 ? 0 : fract(r * 13.7) < .9 ? 1 : 2, max: 1400, range: high ? 120 : 60, redo: 9, batch: 1500, cell: 2.4, salt: 23, pick: sageAt, sink: 0, kind: 'sage', own: { uTint: { value: new V3(1.02, 1.0, .94) } }, vert: leafVert(), frag: leafFrag(), opt: mt, order: 30, cast: { vert: leafCast(), frag: leafCastFrag, ks: high ? [0, 1, 2] : [0, 1] } });
}]);
/* drawing less, in three steps, for a machine that cannot keep up */
BL.shed = n => { plants.shedN = n; for (const s of plants.sets) s.owned.uKeep.value = s.kind === 'grass' ? [1, .6, .35, .2][n] : s.kind === 'sage' ? [1, .7, .45, .3][n] : s.kind === 'far' ? [1, .8, .6, .45][n] : 1; if (U.uThin) U.uThin.value = [1, .6, .35, .2][n]; };
/* the nearest thing of one kind (by its salt) to where you stand: for looking at them in tests */
BL.nearest = (salt, R = 1500) => { const s = plants.sets.find(s => s.salt === salt); if (!s) return null; const c = s.cell, cx = BL.me.x, cz = BL.me.z; let best = null, bd = 1e18; for (let j = Math.floor((cz - R) / c); j <= (cz + R) / c; j++) for (let i = Math.floor((cx - R) / c); i <= (cx + R) / c; i++) { const x = (i + hash2i(i, j, s.salt)) * c, z = (j + hash2i(i, j, s.salt + 1)) * c, d = (x - cx) * (x - cx) + (z - cz) * (z - cz); if (d < bd && s.pick(x, z, hash2i(i, j, s.salt + 2)) > 0) { bd = d; best = [x, z]; } } return best; };
BL.steps.push((dt, all) => { for (const s of plants.sets) { if (!s.job && Math.hypot(eyeP.x - s.at.x, eyeP.z - s.at.z) > s.redo * .9) s.job = choose(s, eyeP.x, eyeP.z); if (s.job) { let r = s.job.next(); while ((all || BL.anew) && !r.done) r = s.job.next(); if (r.done) s.job = null; } if (s.cull) for (const k of s.kinds) { const A = k.all, B = k.arr, n = k.live || 0, lo = s.owned.uCut.value.x - 6, hi = s.owned.uCut.value.w + 6; let m = 0; for (let i = 0; i < n; i++) { const a = i * 4, x = A[a], z = A[a + 1], d = Math.hypot(x - eyeP.x, z - eyeP.z); if (d < lo || d > hi || !seen(x, z, A[a + 2] * s.cull)) continue; const b = m++ * 4; B[b] = x; B[b + 1] = z; B[b + 2] = A[a + 2]; B[b + 3] = A[a + 3]; } k.at.needsUpdate = true; k.g.instanceCount = m; } }
  { const g = U.uGust.value, t = BL.now; g.z = (.35 + .75 * vnoise(t * .11, 2.2) + .5 * vnoise(t * .37, 7.7)) * (1 + 2.2 * sky.storm); } });

/* ---------- Grass, blade by blade, laid out in squares of a metre; stones the same way; and the flowers, cactus and yucca among them ---------- */
const lawns = BL.lawns = [];
/* a square of things. The page only says which squares are in sight; where each blade stands and how tall it is, the chip works out */
function lawn(o) { const at = new THREE.InstancedBufferAttribute(new Float32Array(o.max * 3), 3); at.setUsage(THREE.DynamicDrawUsage); o.geo.setAttribute('aC', at); o.geo.instanceCount = 0; o.at = at; const uni = Object.assign({}, U, { uRing: { value: new THREE.Vector4(...o.ring) } }), m = new THREE.Mesh(o.geo, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: o.vert, fragmentShader: o.frag, side: o.side === undefined ? THREE.DoubleSide : o.side })); m.frustumCulled = false; m.renderOrder = o.order; BL.scene.add(m);
  if (o.cast) { const g = share(o.geo), a2 = new THREE.InstancedBufferAttribute(new Float32Array(420 * 3), 3); a2.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aC', a2); g.instanceCount = 0; o.g2 = g; o.a2 = a2; BL.caster(g, o.cast, null, uni, [0]); } lawns.push(o); return o; }
/* what stands in every square: aB where (0 to 1), a chance number for its tuft and one of its own; aT side, height along the blade, which way it leans */
function bladeGeo(tufts, each, segs, wide, seed) { const R = dice(seed), B = [], T = [], I = []; for (let t = 0; t < tufts; t++) { const cx = R(), cz = R(), rt = R(), rad = (.012 + .040 * R() * R()) / wide; for (let b = 0; b < each; b++) { const a = R() * 6.283, r = Math.sqrt(R()) * rad, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, own = R(), base = T.length / 3; for (let k = 0; k <= segs; k++) { const y = k / segs; for (const s of k === segs ? [0] : [-1, 1]) { B.push(x, z, rt, own); T.push(s, y, fract(a / 6.283 + (R() - .5) * .02)); } } for (let k = 0; k < segs - 1; k++) { const p = base + k * 2; I.push(p, p + 1, p + 2, p + 2, p + 1, p + 3); } const p = base + (segs - 1) * 2; I.push(p, p + 1, p + 2); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 4)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 3)); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(T.length), 3)); g.setIndex(I); return g; }
const squareIn = (wide) => `attribute vec3 aC; attribute vec4 aB; uniform vec4 uRing; uniform float uThin, uT; uniform vec3 uCamP, uGust; uniform highp sampler2DArray tNearN, tNearM;
/* the square's own turn, so no two neighbours are alike */
vec2 spot(out float h){ h = hash12(aC.xy * .73 + 5.1); int r = int(h * 8.); vec2 q = aB.xy; if ((r & 1) == 1) q.x = 1. - q.x; if ((r & 2) == 2) q.y = 1. - q.y; if ((r & 4) == 4) q = q.yx; return aC.xy + q * ${wide.toFixed(1)}; }
void soil(vec2 p, float d, out vec4 N, out vec4 M){ int k = d < uReach.x * .9 ? 0 : 1; vec4 s = uSheet[k]; vec3 u = vec3((p - s.xy) * s.z + .5, s.w); N = textureLod(tNearN, u, 0.); M = textureLod(tNearM, u, 1.); }`;
/* where the grass lies flat, in the outline of a cut agate; and how the air under the great stone lays it over */
const pressIn = `uniform vec4 uPress, uWash;
float pressed(vec2 p){ if (uPress.w <= 0.) return 0.; vec2 q = (p - uPress.xy) / uPress.z; float r = length(q); if (r > 1.) return 0.; float s = abs(fract(atan(q.y, q.x) / 6.2831853 * 7.) - .5) * 2., k = r * (1.04 - .16 * pow(s, .55) * smoothstep(.08, .5, r)); return uPress.w * smoothstep(.30, .42, abs(fract(k * 4.5) - .5) * 2.) * smoothstep(1., .93, r); }`;
const bladeVert = (wide, cast) => `precision highp sampler2DArray; uniform float uLogFC; uniform float uSeason; uniform vec3 uSun; varying vec3 vP, vC, vL;` + GLSL.noise + GLSL.where + GLSL.near() + squareIn(wide) + (cast ? GLSL.cast : GLSL.eye + GLSL.shade + GLSL.glow + `uniform vec3 uSunCol; uniform vec3 uAmb[4];`) + `
attribute vec3 aT;` + pressIn + `
void main(){ float h; vec2 p = spot(h); float d = distance(p, uCamP.xz); gl_Position = vec4(2., 2., 2., 1.); float ring = smoothstep(uRing.x, uRing.y, d) * (1. - smoothstep(uRing.z, uRing.w, d)); if (ring <= 0.) return; vec4 N, M; soil(p, d, N, M); vec2 ln = N.rg * 2. - 1.; float flat_ = 1. - smoothstep(.35, .75, length(ln));
  float n1 = vnoise(p * .19 + 3.), n2 = vnoise(p * .9), bare = .10 * smoothstep(.45, .75, n1) * flat_ * (1. - M.a) * (1. - M.g); float dens = max(M.r * (.50 + .65 * n2), bare); if (fract(aB.w * 7.31 + aB.z * 3.1) > uThin || aB.z > dens) return;
  /* three habits: a curly mat, a leafy bunch, and stalks that carry seed */
  float r1 = fract(aB.w * 91.7), r2 = fract(aB.w * 37.3 + h), k = fract(aB.z * 57.1 + h * 3.), kind = k < .56 - .3 * n1 ? 0. : k < .92 ? 1. : 2.; if (kind < 1.5 && r1 > .93 && k > .3) kind = 2.;
  float tall = kind < .5 ? mix(.045, .115, r1) : kind < 1.5 ? mix(.12, .27, r1) * (.75 + .5 * n1) : mix(.30, .54, r2), lean = kind < .5 ? mix(.45, 1.1, r2) : kind < 1.5 ? mix(.18, .75, r2) : mix(.05, .32, r2); tall *= ring * smoothstep(.16, .42, d) * mix(1., .72, smoothstep(.6, 1., M.a)); float w = (kind < 1.5 ? mix(.0007, .0015, r2) : .00055), t = aT.y;
  float a = (aT.z + h) * 6.2831853, near_ = smoothstep(14., 2., d); { float g = pressed(p); if (g > 0.){ vec2 o = p - uPress.xy; a = mix(a, atan(o.y, o.x) + 1.35, g); lean = mix(lean, 2.6, g); tall *= 1. - .35 * g; } } vec2 dir = vec2(cos(a), sin(a)); vec3 q = vec3(dir.x * lean * tall * t * t, tall * t * (1. - .32 * lean * t), dir.y * lean * tall * t * t);
  float gust = sin(dot(p, uGust.xy) * .85 - uT * 2.1 + n1 * 5.) * .5 + .5; gust = gust * gust * uGust.z; q.xz += uGust.xy * (gust * .55 + .10 * sin(uT * 4.7 + aB.w * 40.) * uGust.z) * t * t * tall * (kind > 1.5 ? .55 : .8); q.y -= gust * .10 * t * t * tall;
  if (uWash.w > 0.){ vec2 o = p - uWash.xy; float r = length(o); q.xz += o / (r + .1) * uWash.w * (.55 + .45 * sin(r * 1.7 - uT * 7. + r2 * 2.)) / (1. + r * r / (uWash.z * uWash.z)) * t * t * tall; q.y *= 1. - .3 * min(uWash.w, 1.) * t; }
  float shape = kind > 1.5 ? (t > .70 ? 1.8 + 2.6 * sin(min(1., (t - .70) / .30) * 3.1416) : 1.) : (1. - pow(t, 1.8) * .85); w = max(w * shape, d * .00036 * shape); float g = groundAt(p, d); vec3 to = normalize(vec3(uCamP.x - p.x, 0., uCamP.z - p.y)), own = vec3(-dir.y, 0., dir.x), sd = normalize(mix(own, vec3(to.z, 0., -to.x) * (dot(own, vec3(to.z, 0., -to.x)) < 0. ? -1. : 1.), .55)); vP = vec3(p.x, g - .006, p.y) + q + sd * aT.x * w;
  ${cast ? 'gl_Position = toCast(vP); }' : `
  float dry = step(.30 + .55 * uSeason * (.35 + .9 * n2) * (kind > 1.5 ? .4 : 1.), fract(aB.z * 13.3 + r1 * .8)); vec3 gr = mix(vec3(.085, .135, .034), vec3(.155, .190, .072), r2), st = mix(vec3(.50, .40, .21), vec3(.36, .27, .14), r2), c = mix(gr, st, dry); if (kind > 1.5 && t > .7) c = mix(vec3(.60, .47, .25), vec3(.44, .28, .16), r1); vC = c * mix(.42, 1.22, t) * (.82 + .36 * r1);
  vec3 f = normalize(vec3(dir.x, .9, dir.y)), v = normalize(vP - uCamP); float lit = sunLit(vP + vec3(0., .012, 0.), vec3(0., 1., 0.)), thru = pow(max(dot(v, uSun), 0.), 4.); float open = mix(.30, 1., smoothstep(0., .75, t)) * mix(1., .72, M.r);
  vL = uSunCol * lit * (.42 * max(dot(f, uSun), 0.) + .30 * uSun.y + .16 + thru * vec3(1.05, 1.0, .55) * 1.1) + max(uAmb[0] + uAmb[2] * .75, vec3(0.)) * open + glowOn(vP, vec3(0., 1., 0.)) * (.35 + .65 * open); gl_Position = toScreen(vP); }`}`;
const bladeFrag = () => `precision highp float; varying vec3 vP, vC, vL;` + GLSL.air() + `void main(){ gl_FragColor = vec4(leave(vC * vL, vP), 1.); }`;

/* stones by the square: worn, flattened, each its own colour. Where the ground carries gravel they lie close, elsewhere one here and there */
function stoneGeo(n, fine, seed) { const R = dice(seed), P = [], N = [], B = [], I = [], b = icosa(fine); for (let k = 0; k < n; k++) { const u = R(), v = R(), a = R(), c = R(), base = P.length / 3, s = [1, .55 + .3 * R(), .62 + .36 * R()], sd = R() * 90; for (const q of b.P) { const l = 1 + .26 * (vnoise(q[0] * 1.7 + sd, q[1] * 1.7 + q[2] * 1.3 + sd) - .5) + .10 * (vnoise(q[0] * 4 + sd, q[2] * 4 - q[1] * 3 + sd) - .5); P.push(q[0] * s[0] * l, q[1] * s[1] * l, q[2] * s[2] * l); N.push(...unit(q[0] / s[0], q[1] / s[1], q[2] / s[2])); B.push(u, v, a, c); } for (const f of b.F) I.push(base + f[0], base + f[1], base + f[2]); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 4)); g.setIndex(I); return g; }
function icosa(detail) {
  const t = (1 + Math.sqrt(5)) / 2, P = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => { const l = Math.hypot(...v); return v.map(c => c / l); });
  let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let d = 0; d < detail; d++) { const mid = {}, m = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (mid[k] === undefined) { const v = [0, 1, 2].map(c => P[a][c] + P[b][c]), l = Math.hypot(...v); mid[k] = P.push(v.map(c => c / l)) - 1; } return mid[k]; }; const G = []; for (const [a, b, c] of F) { const ab = m(a, b), bc = m(b, c), ca = m(c, a); G.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); } F = G; }
  return { P, F };
}
const stoneVert = (cast) => `precision highp sampler2DArray; uniform float uLogFC; uniform vec3 uSun; varying vec3 vP, vN, vC; varying float vS, vK;` + GLSL.noise + GLSL.where + GLSL.near() + squareIn(1) + (cast ? GLSL.cast : GLSL.eye + GLSL.shade) + `
uniform vec4 uLift;
void main(){ float h; vec2 p = spot(h); float d = distance(p, uCamP.xz); gl_Position = vec4(2., 2., 2., 1.); float ring = smoothstep(uRing.x, uRing.y, d) * (1. - smoothstep(uRing.z, uRing.w, d)); if (ring <= 0.) return; vec4 N, M; soil(p, d, N, M); float a = fract(aB.z * 17.3 + h), b = fract(aB.w * 31.7 + h * 5.), steep = 1. - smoothstep(.5, .85, length(N.rg * 2. - 1.)); float dens = max(M.b * .95, .035 + .05 * vnoise(p * .4)) * steep * (1. - .85 * M.r) * (1. - .7 * M.a) * (1. - N.a); if (b > dens) return;
  float r = mix(.0045, .017, pow(a, 2.2)); if (a > .93) r = mix(.02, .055, (a - .93) / .07); r *= ring; float t = (aB.w + h) * 6.2831853, c = cos(t), s = sin(t); mat2 m = mat2(c, -s, s, c); vec3 q = position * r; float up = 0.; if (uLift.w > 0.){ float o = distance(p, uLift.xy); up = uLift.w * smoothstep(uLift.z, uLift.z * .5, o) * (.15 + a) * (1. + .25 * sin(uT * (.7 + b) + b * 40.)) * step(.15, fract(a * 7.3)); float w = min(up * 9., 1.) * uT * (.5 + b); q = vec3(q.x, q.y * cos(w) - q.z * sin(w), q.y * sin(w) + q.z * cos(w)); } q.xz = m * q.xz; vN = normal; vN.xz = m * vN.xz; vP = vec3(p.x, groundAt(p, d) + r * .20 + up, p.y) + q;
  float k = fract(aB.z * 73.1 + aB.w * 11. + h * 7.); vC = k < .22 ? vec3(.035, .031, .030) : k < .36 ? vec3(.10, .058, .040) : k < .47 ? vec3(.24, .10, .055) : k < .60 ? vec3(.42, .30, .19) : k < .76 ? vec3(.27, .245, .22) : k < .90 ? vec3(.58, .52, .43) : vec3(.55, .36, .14); vC *= .75 + .5 * a; vK = k; ${cast ? 'gl_Position = toCast(vP); }' : 'vS = sunLit(vP + vN * r * .4, vN); gl_Position = toScreen(vP); }'}`;
const stoneFrag = () => `precision highp float; varying vec3 vP, vN, vC; varying float vS, vK;` + GLSL.noise + GLSL.air() + GLSL.lamp + `
void main(){ vec3 n = normalize(vN), v = normalize(vP - uCamP); vec2 q = vP.xz * 190. + vP.y * 120.; float f = vnoise(q) * .6 + vnoise(q * 2.7) * .4; vec3 a = vC * (.72 + .56 * f); if (vK > .9 || (vK > .36 && vK < .42)) a = mix(a, a * 1.8 + .05, smoothstep(.45, .55, fract((vP.x + vP.y * 1.7 + vP.z * .6) * 150. + f * 2.))); n = normalize(n + vec3(f - .5) * .35); vec3 c = lampOn(a, n, vS, .55 + .45 * n.y) + uSunCol * vS * pow(max(dot(reflect(v, n), uSun), 0.), 40.) * .10; gl_FragColor = vec4(leave(c, vP), 1.); }`;

/* ---------- small plants with colours of their own ---------- */
class Bloom extends Shape { constructor() { super(); this.c = []; }
  dot(x, y, z, n, c, thin, w) { this.p.push(x, y, z); this.n.push(...n); this.u.push(c[0], c[1], c[2], thin); this.w.push(w); return this.w.length - 1; }
  /* a petal or a leaf: from b outward along angle a, rising by up, curling back by curl; len and wide; colours at its foot and tip */
  petal(b, a, len, wide, up, curl, c0, c1, thin, wind, fold = 0, m = 4) { const ca = Math.cos(a), sa = Math.sin(a), g = []; for (let i = 0; i <= m; i++) { const t = i / m, r = len * Math.cos(up) * t + curl * len * .5 * t * t, y = len * Math.sin(up) * t - curl * len * .45 * t * t, w = wide * Math.sin(Math.PI * Math.min(.94, .10 + .80 * Math.pow(t, .8))) * .5; for (const s of [-1, 0, 1]) { const c = [0, 1, 2].map(k => mix(c0[k], c1[k], t)), dy = Math.sin(up) - curl * .9 * t, dr = Math.cos(up) + curl * t, nn = unit(-dy * ca + s * fold * sa * .8, dr, -dy * sa - s * fold * ca * .8); g.push(this.dot(b[0] + ca * r - sa * w * s, b[1] + y + Math.abs(s) * w * fold, b[2] + sa * r + ca * w * s, nn, c, thin, wind * (.7 + .3 * t))); } } for (let i = 0; i < m; i++) for (let s = 0; s < 2; s++) { const k = i * 3 + s; this.i.push(g[k], g[k + 1], g[k + 3], g[k + 3], g[k + 1], g[k + 4]); } }
  stem(p, c, w0, w1, sides = 4) { const base = this.w.length, m = p.length; p.forEach((q, k) => { for (let s = 0; s < sides; s++) { const t = s / sides * 6.283; this.dot(q[0] + Math.cos(t) * q[3], q[1], q[2] + Math.sin(t) * q[3], [Math.cos(t), .1, Math.sin(t)], c, .3, mix(w0, w1, k / (m - 1))); } }); for (let k = 0; k < m - 1; k++) for (let s = 0; s < sides; s++) { const a = base + k * sides + s, b = base + k * sides + (s + 1) % sides; this.i.push(a, a + sides, b, b, a + sides, b + sides); } }
  ball(x, y, z, r, c, fine = 0, sy = 1, thin = 0, w = .8) { const b = icosa(fine), base = this.w.length; for (const q of b.P) this.dot(x + q[0] * r, y + q[1] * r * sy, z + q[2] * r, q, c.map(v => v * (.8 + .4 * fract(q[0] * 7.7 + q[1] * 3.1 + q[2] * 5.3))), thin, w); for (const f of b.F) this.i.push(base + f[0], base + f[1], base + f[2]); } }
const L3 = (r, g, b) => { const v = lin(r, g, b); return [v.x, v.y, v.z]; };
const bloomVert = () => `uniform vec3 uCamP, uSun; uniform float uLogFC; varying vec3 vP, vN; varying vec4 vU; varying float vF, vS;` + GLSL.noise + GLSL.where + GLSL.near() + plantIn + GLSL.eye + GLSL.shade + `
void main(){ float d = distance(aI.xy, uCamP.xz); if (gone(d)){ gl_Position = vec4(2., 2., 2., 1.); return; } vF = 1. - smoothstep(uCut.z, uCut.w, d); vP = stood(d); vP.y -= (1. - vF) * .3 * aI.z; vN = turned(normal); vU = aU; vU.rgb *= .86 + .28 * fract(aI.w * 5.1); vS = hillLit(vP) * veilLit(vP); gl_Position = toScreen(vP); }`;
const bloomFrag = () => `precision highp float; varying vec3 vP, vN; varying vec4 vU; varying float vF, vS;` + GLSL.noise + GLSL.where + GLSL.air() + GLSL.shade + GLSL.leafy + `
void main(){ vec3 v = normalize(vP - uCamP), n = normalize(vN); if (dot(n, v) > 0. && vU.w > .35) n = -n; float f = vnoise(vP.xz * 260. + vP.y * 170.); float lit = vS > .003 ? vS * castLit(vP + vec3(0., .004, 0.), n) : 0.; gl_FragColor = vec4(leave(leafOn(vU.rgb * (.86 + .28 * f), n, v, lit, .5 + .5 * n.y * .6 + .2, vU.w), vP), 1.); }`;
const bloomCast = () => GLSL.cast + `uniform vec3 uCamP;` + GLSL.noise + GLSL.where + GLSL.near() + plantIn + `void main(){ float d = distance(aI.xy, uCamP.xz); if (fract(aI.w * 91.7) > uKeep || d > uCut.w){ gl_Position = vec4(2., 2., 2., 1.); return; } gl_Position = toCast(stood(d)); }`;
function garden() { const G = {}, R = dice(77), rs = () => R() * 2 - 1, grn = L3(96, 116, 62), gry = L3(134, 146, 116), each = (n, spread, f) => [1, .45, 1.9].map((m, j) => { const S = new Bloom(), c = j === 1 ? 1 + Math.floor(R() * 1.99) : Math.max(1, Math.round(n * m * (.8 + .4 * R()))); let bx = 0, bz = 0; for (let k = 0; k < c; k++) { if (R() < .4) { const a = R() * 6.283, r = spread * (.3 + 1.6 * R()) * Math.sqrt(m); bx = Math.cos(a) * r; bz = Math.sin(a) * r; } const a = R() * 6.283, r = R() * spread * .7; f(S, bx + Math.cos(a) * r, bz + Math.sin(a) * r, k); } return S.geo(); });     /* one or two, a few, or a whole patch, in knots and stragglers */
  const up = (S, x, z, h, c, w = .0016) => { const lx = rs() * .16 * h, lz = rs() * .16 * h; S.stem([[x, -.01, z, w * 1.3], [x + lx * .4, h * .5, z + lz * .4, w], [x + lx, h, z + lz, w * .8]], c, 0, 1); return [x + lx, h, z + lz]; };
  /* sego lily: three broad white petals, gold at the heart with a dark brow */
  G.lily = each(5, .22, (S, x, z) => { const t = up(S, x, z, .16 + .12 * R(), grn), a = R() * 6.283; for (let k = 0; k < 3; k++) { S.petal(t, a + k * 2.094, .034, .036, .85, .42, L3(236, 214, 96), L3(252, 249, 240), .8, 1, .18, 5); S.petal(t, a + k * 2.094 + 1.047, .030, .009, .5, .3, grn, L3(214, 222, 186), .6, 1); S.petal([t[0], t[1] + .0015, t[2]], a + k * 2.094, .013, .012, .95, .2, L3(120, 40, 44), L3(222, 176, 60), .4, 1); } for (let k = 0; k < 6; k++) { const b = a + k * 1.047; S.ball(t[0] + Math.cos(b) * .005, t[1] + .008, t[2] + Math.sin(b) * .005, .0021, L3(226, 184, 62), 0, 2); } for (let k = 0; k < 3; k++) S.petal([x, 0, z], R() * 6.283, .13, .004, 1.1, .9, grn, gry, .6, .5); });
  /* scarlet globemallow: small orange cups up a woolly stem */
  G.mallow = each(4, .20, (S, x, z) => { const h = .14 + .13 * R(), t = up(S, x, z, h, gry, .002); for (let k = 0; k < 7; k++) { const f = .45 + .55 * k / 6, a = k * 2.4 + R(), b = [mix(x, t[0], f) + Math.cos(a) * .010, h * f, mix(z, t[2], f) + Math.sin(a) * .010]; if (k > 1) for (let j = 0; j < 5; j++) S.petal(b, a + j * 1.2566, .0125, .0125, .55, .15, L3(168, 52, 30), L3(236, 96, 50), .8, 1, .1, 3); } for (let k = 0; k < 9; k++) { const f = .1 + .5 * R(), a = R() * 6.283; for (const o of [-.5, 0, .5]) S.petal([mix(x, t[0], f), h * f, mix(z, t[2], f)], a + o, .028, .009, .3, .5, gry, L3(156, 166, 130), .5, .6, .1, 3); } });
  /* purple locoweed: spikes of pea flowers over silver leaves */
  G.loco = each(4, .16, (S, x, z) => { const h = .13 + .08 * R(), t = up(S, x, z, h, gry, .002); for (let k = 0; k < 18; k++) { const f = .52 + .50 * k / 17, a = k * 2.4, b = [mix(x, t[0], f), h * f, mix(z, t[2], f)]; S.petal(b, a, .017 * (1.15 - .5 * k / 17), .008, .5, -.5, L3(150, 60, 140), L3(214, 92, 190), .7, 1, .3, 3); S.petal(b, a + .3, .011, .006, .1, .1, L3(190, 120, 180), L3(226, 150, 206), .7, 1, .3, 3); } for (let k = 0; k < 8; k++) { const a = R() * 6.283; for (let j = 1; j < 6; j++) for (const s of [-1, 1]) S.petal([x + Math.cos(a) * j * .016, .012 + j * .012 - j * j * .0012, z + Math.sin(a) * j * .016], a + s * 1.1, .015, .006, .35, .2, gry, L3(160, 170, 142), .5, .5, .1, 2); } });
  /* yellow daisies in a low cushion */
  G.gold = each(9, .15, (S, x, z) => { const t = up(S, x, z, .05 + .08 * R(), grn, .0011), a = R() * 6.283; for (let k = 0; k < 10; k++) S.petal(t, a + k * .6283, .012, .0045, .15, .25, L3(222, 160, 30), L3(250, 208, 58), .7, 1, .1, 2); S.ball(t[0], t[1] + .001, t[2], .0042, L3(196, 130, 34), 0, .6); for (let k = 0; k < 4; k++) S.petal([x, 0, z], R() * 6.283, .05, .005, .8, .5, grn, gry, .5, .4, .1, 3); });
  /* blue flax on hair-thin stems */
  G.flax = each(7, .20, (S, x, z) => { const t = up(S, x, z, .20 + .14 * R(), grn, .0009), a = R() * 6.283; for (let k = 0; k < 5; k++) S.petal(t, a + k * 1.2566, .0145, .0135, .35, .35, L3(214, 224, 240), L3(104, 140, 220), .85, 1, .1, 3); S.ball(t[0], t[1] + .002, t[2], .0022, L3(238, 226, 140), 0); for (let k = 0; k < 9; k++) { const f = R() * .85; S.petal([mix(x, t[0], f), t[1] * f, mix(z, t[2], f)], R() * 6.283, .017, .0022, 1, .1, grn, grn, .5, f, 0, 2); } });
  /* prickly pear: pads on pads, spines of straw, a yellow flower where the light is good */
  const pear = (blooms, many = 8) => { const S = new Bloom(), pads = []; const pad = (x, y, z, a, tilt, l) => { const ca = Math.cos(a), sa = Math.sin(a), ux = [ca * Math.sin(tilt), Math.cos(tilt), sa * Math.sin(tilt)], sd = [-sa, 0, ca], nn = [ca * Math.cos(tilt), -Math.sin(tilt), sa * Math.cos(tilt)], b = icosa(2), base = S.w.length, w = l * .40, th = l * .10, c0 = L3(84, 104, 62), c1 = L3(124, 134, 84), at = (u, v, q) => [x + ux[0] * (v * l * .5 + l * .48) + sd[0] * u * w + nn[0] * q * th, y + ux[1] * (v * l * .5 + l * .48) + sd[1] * u * w + nn[1] * q * th, z + ux[2] * (v * l * .5 + l * .48) + sd[2] * u * w + nn[2] * q * th]; for (const q of b.P) { const k = 1 + .10 * q[1], p = at(q[0] * k, q[1], q[2]), m = unit(sd[0] * q[0] * .4 + ux[0] * q[1] * .3 + nn[0] * q[2] * 1.6, sd[1] * q[0] * .4 + ux[1] * q[1] * .3 + nn[1] * q[2] * 1.6, sd[2] * q[0] * .4 + ux[2] * q[1] * .3 + nn[2] * q[2] * 1.6), e = .5 + .5 * q[1]; S.dot(...p, m, [0, 1, 2].map(j => mix(c0[j], c1[j], e) * (.85 + .3 * R())), .12, .04); } for (const f of b.F) S.i.push(base + f[0], base + f[1], base + f[2]);
      for (const q of [-1, 1]) for (let i = 0; i < 13; i++) { const u = rs() * .78, v = rs() * .82; if (u * u + v * v > .85) continue; const o = at(u, v, q * Math.sqrt(1 - u * u - v * v)); for (let j = 0; j < 4; j++) { const d = unit(nn[0] * q + rs() * .8, nn[1] * q + rs() * .8 + .1, nn[2] * q + rs() * .8), ln = l * (.12 + .16 * R()), k = S.w.length, e = unit(...cross(d, [.3, .9, .2])), c = L3(224, 206, 166), c2 = L3(170, 122, 78); S.dot(o[0] - e[0] * .0006, o[1] - e[1] * .0006, o[2] - e[2] * .0006, d, c2, .5, .04); S.dot(o[0] + e[0] * .0006, o[1] + e[1] * .0006, o[2] + e[2] * .0006, d, c2, .5, .04); S.dot(o[0] + d[0] * ln, o[1] + d[1] * ln, o[2] + d[2] * ln, d, c, .5, .04); S.i.push(k, k + 1, k + 2); } }
      const top = at(0, 1.02, 0); pads.push([top, a, tilt, l, at]); return top; };
    for (let k = 0; k < many; k++) { const a = R() * 6.283, r = (.05 + .20 * Math.sqrt(R())) * Math.sqrt(many / 8), l = .10 + .05 * R(), t = .10 + .55 * R(), top = pad(Math.cos(a) * r, -.012, Math.sin(a) * r, a + rs() * .6, t, l); if (R() < .7) pad(top[0], top[1] - .008, top[2], a + rs() * 1.3, clamp(t + rs() * .5, 0, 1.1), l * (.72 + .2 * R())); }
    if (blooms) for (const p of pads) { if (R() < .35) continue; const o = p[4](rs() * .3, .98, 0), a = R() * 6.283; for (const [n, l, w, u, c] of [[7, .034, .026, .55, 0], [6, .028, .022, .95, 1]]) for (let k = 0; k < n; k++) S.petal(o, a + k * 6.283 / n + c * .4, l, w, u, .3, L3(226, 160, 60), L3(248, 226, 104), .85, .05, .2, 4); for (let k = 0; k < 14; k++) { const b = R() * 6.283, r = .008 * Math.sqrt(R()); S.ball(o[0] + Math.cos(b) * r, o[1] + .010 + R() * .004, o[2] + Math.sin(b) * r, .0016, L3(214, 120, 40), 0, 2.2); } } return S.geo(); };
  G.pear = [pear(false), pear(true), pear(false, 3), pear(true, 17)];
  /* yucca: a ball of green bayonets, some with last year's stalk or this year's bells */
  const yucca = stalk => { const S = new Bloom(); for (let k = 0; k < 74; k++) { const t = (k + .5) / 74, a = k * 2.39996, u = mix(1.45, .08, t), l = .30 + .12 * R(), c = R() < .12 ? L3(186, 168, 124) : L3(118, 134, 96); S.petal([Math.cos(a) * .018, .02 + .03 * (1 - t), Math.sin(a) * .018], a + rs() * .1, l, .015, u, .10 * t, c.map(v => v * .7), c, .2, .12, .5, 3); } if (stalk) { S.stem([[0, 0, 0, .009], [.01, .4, .01, .007], [.03, .82, .02, .004]], L3(150, 150, 104), .1, .6, 6); for (let k = 0; k < 26; k++) { const f = .36 + .62 * k / 25, a = k * 2.4, b = [f * .03 + Math.cos(a) * .022, f * .82 + .012, f * .02 + Math.sin(a) * .022]; for (let j = 0; j < 6; j++) S.petal(b, a + j * 1.047, .030, .017, -.9, -.5, L3(214, 220, 186), L3(244, 242, 220), .7, .5, .3, 3); } } return S.geo(); };
  G.yucca = yucca(false); G.yuccaBell = yucca(true); return G; }

BL.stages.push(['Sowing the grass', async () => {
  const T = BL.tier, high = T.id === 'high', b = T.blades, q = T.grass, bf = bladeFrag(); uni('uThin', 1); const n = k => Math.max(4, Math.round(k * (.4 + .6 * q)));
  lawn({ geo: bladeGeo(n(40), n(13), 4, 1, 3), wide: 1, R: 8.5, max: 330, ring: [-2, -1, 7, 8.5], vert: bladeVert(1), frag: bf, order: 30, cast: high ? bladeVert(1, true) : null });
  lawn({ geo: bladeGeo(n(40), n(6), 2, 1, 4), wide: 1, R: b * .5, max: 1500, ring: [7, 8.5, b * .5 - 2.5, b * .5], vert: bladeVert(1), frag: bf, order: 31 });
  lawn({ geo: bladeGeo(n(92), n(3), 1, 2, 5), wide: 2, R: b, max: 1500, ring: [b * .5 - 2.5, b * .5, b * .78, b], vert: bladeVert(2), frag: bf, order: 32 }); await BL.breath();
  lawn({ geo: stoneGeo(n(46), 1, 6), wide: 1, R: 7, max: 260, ring: [-2, -1, 5.6, 7], vert: stoneVert(), frag: stoneFrag(), order: 33, side: THREE.FrontSide, cast: high ? stoneVert(true) : null });
  lawn({ geo: stoneGeo(n(40), 0, 6), wide: 1, R: high ? 20 : 12, max: 1300, ring: [5.6, 7, high ? 15 : 9, high ? 20 : 12], vert: stoneVert(), frag: stoneFrag(), order: 34, side: THREE.FrontSide }); await BL.breath();
  const G = garden(), low = (x, z) => W.trailAt(x, z) < .7 || cov(x, z, 1) > .3, bl = { vert: bloomVert(), frag: bloomFrag(), order: 35, batch: 1500, redo: 5, cast: { vert: bloomCast(), ks: [0, 1] }, own: {} };
  plants.flowers = scatter(Object.assign({}, bl, { geos: [G.lily, G.mallow, G.loco, G.gold, G.flax].flat(), cell: 1.35, salt: 201, max: 420, range: high ? 34 : 18, pick: (x, z, h) => { if (h > .30 || !inMap(x, z) || low(x, z)) return 0; const g = cov(x, z, 0), f = sstep(.42, .72, vnoise(x * .045 + 40, z * .045)); return h < (.03 + .27 * f) * sstep(.10, .5, g + .12) ? .85 + .5 * fract(h * 61.7) : 0; }, which: (r, s, x, z) => { const w = vnoise(x * .021 + 9, z * .021 + 3) * 5.6 - .3 + (fract(r * 31.7) - .5) * 1.1; return clamp(Math.floor(w), 0, 4) * 3 + [0, 0, 1, 1, 1, 2][Math.floor(fract(r * 71.3) * 6)]; } }));
  scatter(Object.assign({}, bl, { geos: [...G.pear, G.yucca, G.yuccaBell], cell: 3.1, salt: 211, max: 300, range: high ? 70 : 32, redo: 8, pick: (x, z, h) => { if (h > .16 || !inMap(x, z) || low(x, z)) return 0; const g = cov(x, z, 0), f = sstep(.40, .70, vnoise(x * .06 + 7, z * .06 + 70)); return h < .16 * f * (.35 + .65 * sstep(.15, .5, g)) ? .85 + .75 * fract(h * 77.7) : 0; }, which: (r, s, x, z) => { const y = vnoise(x * .03 + 80, z * .03) > .56; return y ? 4 + (fract(r * 19.3) < .45 ? 1 : 0) : [0, 1, 2, 2, 3][Math.floor(fract(r * 19.3) * 5)]; }, cast: { vert: bloomCast(), ks: [0, 1, 2] } }));
}]);
/* which squares are in sight */
BL.steps.unshift(() => { const f = view.f.set(0, 0, -1).applyQuaternion(head.q).applyAxisAngle(UPY, me.yaw), ex = eyeP.x, ez = eyeP.z, eh = view.eh = Math.max(.1, eyeP.y - me.y), big = me.S > 6; view.wide = BL.xr ? .30 : Math.cos(Math.atan(Math.tan(cam.fov * DEG / 2) * Math.hypot(1, cam.aspect))) - .04;
  { const e = 1 - Math.abs(sky.doy - 160) / 62; if (plants.flowers) plants.flowers.owned.uKeep.value = clamp(e * 3); U.uSeason.value = clamp(1.25 - Math.abs(sky.doy - 158) / 70, .05, 1); }
  for (const l of lawns) { const w = l.wide, R = l.R, A = l.at.array, i0 = Math.floor((ex - R) / w), i1 = Math.floor((ex + R) / w), j0 = Math.floor((ez - R) / w), j1 = Math.floor((ez + R) / w), r0 = l.ring[0] - w * 1.5, B = l.a2 && l.a2.array; let n = 0, m = 0; if (!big) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = (i + .5) * w - ex, z = (j + .5) * w - ez, d = Math.hypot(x, z); if (d > R + w * .72 || d < r0) continue; const X = i * w, Z = j * w; if (B && d < 6.6 && m < 420) { B[m * 3] = X; B[m * 3 + 1] = Z; m++; } const t = Math.hypot(d, eh), c = (x * f.x - eh * f.y + z * f.z) / t; if (c < view.wide - w * 1.1 / t || n >= l.max) continue; A[n * 3] = X; A[n * 3 + 1] = Z; n++; }
    l.at.needsUpdate = true; l.geo.instanceCount = n; if (B) { l.a2.needsUpdate = true; l.g2.instanceCount = m; } } });

/* ---------- What is heard. All of it is recorded; each sound comes from where its maker stands ---------- */
const ear = BL.ear = { ctx: null, bus: null, list: null, buf: {}, on: {}, beds: {}, want: [] };
/* the page wakes the sound with the first press of a button, as browsers ask */
BL.wakeEar = async ctx => { if (ear.ctx) return; ear.ctx = ctx; const c = ear.cap = ctx.createDynamicsCompressor(); c.threshold.value = -9; c.ratio.value = 6; c.connect(ctx.destination); ear.bus = ctx.createGain(); ear.bus.gain.value = .9; ear.bus.connect(c); try { ear.list = await (await fetch('audio/sounds.json?v=' + BL.stamp)).json(); } catch (e) { console.warn('sounds', e); } for (const w of ear.want.splice(0)) BL.play(...w); };
const fetchSound = n => ear.buf[n] = ear.buf[n] || (async () => ear.ctx.decodeAudioData(await (await fetch('audio/' + n + '.mp3?v=' + BL.stamp)).arrayBuffer()))().catch(e => { console.warn('sound', n, e); return null; });
BL.soon = (...n) => { if (ear.list) n.forEach(k => ear.list[k] && fetchSound(k)); };
/* at: what makes the sound (something with a position, or a place), or nothing for a sound that is all round. near: how close it is at full strength, in metres. id: to change or end it later */
BL.play = async (n, o = {}) => { if (!ear.ctx) { if (o.id) ear.want.push([n, o]); return null; } if (!ear.list || !ear.list[n]) return null; const id = o.id, slot = id ? (ear.on[id] = { n, g: null, end: false, level: o.gain === undefined ? 1 : o.gain }) : null, b = await fetchSound(n); if (!b || (slot && slot.end)) return null;
  const c = ear.ctx, s = c.createBufferSource(), g = c.createGain(), inf = ear.list[n]; s.buffer = b; s.playbackRate.value = o.rate || 1; g.gain.value = slot ? slot.level : o.gain === undefined ? 1 : o.gain; s.connect(g); let p = null;
  if (o.at) { const q = o.at.position || o.at; p = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = o.near || 6; p.rolloffFactor = o.fall || 1; p.maxDistance = 20000; p.positionX.value = q.x; p.positionY.value = q.y; p.positionZ.value = q.z; const far = Math.hypot(q.x - eyeP.x, q.z - eyeP.z); if (far > 60) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = clamp(14000 * Math.exp(-far / 700), 500, 14000); g.connect(f); f.connect(p); } else g.connect(p); p.connect(ear.bus); } else g.connect(ear.bus);
  const lag = o.lag && o.at ? Math.hypot((o.at.position || o.at).x - eyeP.x, (o.at.position || o.at).z - eyeP.z) / 340 : 0; if (o.loop && inf.loop) { s.loop = true; s.loopStart = inf.lead; s.loopEnd = inf.lead + inf.loop; s.start(0, inf.lead + (o.from || 0) * inf.loop); } else s.start(c.currentTime + (o.wait || 0) + lag);
  const h = slot || {}; Object.assign(h, { s, g, p, at: o.at, group: o.group }); s.onended = () => { h.done = true; if (id && ear.on[id] === h) delete ear.on[id]; }; if (!id) (ear.loose = (ear.loose || []).filter(q => !q.done)).push(h); return h; };
BL.level = (id, v, t = .4) => { const h = ear.on[id]; if (!h) return; h.level = v; if (h.g) h.g.gain.setTargetAtTime(v, ear.ctx.currentTime, t); };
BL.quiet = (group, t = 1.2) => { for (const h of [...Object.values(ear.on), ...(ear.loose || [])]) if (h.group === group) { h.end = true; if (h.g) { h.g.gain.setTargetAtTime(0, ear.ctx.currentTime, t / 3); try { h.s.stop(ear.ctx.currentTime + t * 1.6); } catch (e) { } } } };
/* the beds: wind, rain, crickets, birds, flies. Each is as loud as the hour and the weather make it */
const bed = (id, n, v, rate = 1) => { if (v > .004 && !ear.on[id] && !ear.beds[id]) { ear.beds[id] = 1; BL.play(n, { id, loop: true, gain: 0, rate, from: Math.random() }).then(() => { delete ear.beds[id]; }); } BL.level(id, v, .7); };
let heardAt = 0; const _f = new V3(), _up = new V3();
BL.steps.push(dt => { const c = ear.ctx; if (!c || !ear.list || c.state !== 'running') return; const L = c.listener; _q.setFromAxisAngle(UPY, me.yaw).multiply(head.q); _f.set(0, 0, -1).applyQuaternion(_q); _up.set(0, 1, 0).applyQuaternion(_q);
  if (L.positionX) { L.positionX.value = eyeP.x; L.positionY.value = eyeP.y; L.positionZ.value = eyeP.z; L.forwardX.value = _f.x; L.forwardY.value = _f.y; L.forwardZ.value = _f.z; L.upX.value = _up.x; L.upY.value = _up.y; L.upZ.value = _up.z; } else { L.setPosition(eyeP.x, eyeP.y, eyeP.z); L.setOrientation(_f.x, _f.y, _f.z, _up.x, _up.y, _up.z); }
  for (const h of Object.values(ear.on)) if (h.p && h.at) { const q = h.at.position || h.at; h.p.positionX.value = q.x; h.p.positionY.value = q.y; h.p.positionZ.value = q.z; }
  if (BL.now - heardAt < .25) return; heardAt = BL.now; const hush = 1 - (BL.hushed || 0), hi = sstep(20, 200, eyeP.y - me.y), g = U.uGust.value.z, el = sky.sunEl, warm = sstep(70, 130, sky.doy) * (1 - sstep(275, 310, sky.doy)), dry = 1 - sky.storm, grass = clamp(cov(me.x, me.z, 0)), tree = clamp(cov(me.x, me.z, 2) * 2);
  bed('wind', 'wind', (.10 + .34 * clamp(g * .7) + .3 * hi + .5 * sky.storm) * hush, .92); bed('gust', 'gust', (.02 + .30 * clamp(g - .7) + .45 * sky.storm + .2 * clamp(me.speed / 14)) * hush, 1.05); bed('crickets', 'crickets', .22 * warm * sstep(3, -5, el) * (1 - .8 * sstep(-14, -22, el)) * (.3 + .7 * grass) * dry * (1 - hi) * hush, .96);
  bed('birds', 'birds', .30 * warm * sstep(-7, 1, el) * (1 - .55 * sstep(18, 40, el)) * (.35 + .65 * Math.max(grass, tree)) * dry * (1 - hi) * hush); bed('rain', 'rain', .55 * sstep(.45, .9, sky.storm) * (1 - hi * .6)); });
/* your own feet: a hare lands softly, in bounds as long as it is quick */
let hopAt = 0; BL.scuff = (g = .5, rate = 1) => { BL.play('step' + (1 + Math.floor(Math.random() * 4)), { gain: g * (.7 + .5 * Math.random()), rate: rate * (.86 + .3 * Math.random()) }); };
BL.steps.push(() => { if (me.size === 'giant' || me.speed < .4) { hopAt = me.walked; return; } const n = me.size === 'person' ? .85 : clamp(me.speed * .30, .45, 2.6); if (me.walked - hopAt > n) { hopAt = me.walked; BL.scuff(me.size === 'person' ? .55 : .22 + .02 * me.speed, me.size === 'person' ? .8 : 1.35); } });

/* ---------- The lights. Walk to the middle of the table, at any hour, and wait. The wind drops, pebbles leave the ground, the day runs out,
   and what comes over the basin comes for you. It is told in acts; each knows only how long it has been going on ---------- */
const visit = BL.visit = { on: false, seg: 0, s: 0, away: true, last: -1e9, seen: 0, yaw: 0, orbs: [], main: 0, tide: 0, notes: [], sung: false, near: 0 };
/* hush: the wind drops. night: the day runs out. lights: far off, one by one. dance: they come down to you. stone: what they belong to. call: five notes, one of them strange.
   wait: for your answer. answer: the same five, as they should be. chord: they have learned it. lift: you are borne up. go: they leave. white. dawn: the hours that are missing */
const ACTS = [['hush', 8], ['night', 20], ['lights', 25], ['dance', 27], ['stone', 30], ['call', 11.5], ['wait', 14], ['answer', 9], ['chord', 17], ['lift', 38], ['go', 11], ['white', 4], ['dawn', 60]], ACT = Object.fromEntries(ACTS.map((a, i) => [a[0], i]));
const far01 = n => visit.seg > ACT[n] ? 1 : visit.seg < ACT[n] ? 0 : clamp(visit.s / ACTS[ACT[n]][1]), soft = t => t * t * (3 - 2 * t), into = (n, a, b) => visit.seg > ACT[n] ? 1 : visit.seg < ACT[n] ? 0 : sstep(a, b, visit.s), acting = n => visit.on && visit.seg === ACT[n];
const NOTE = 1.45, STONE = { R: 34, H: 5.2, hover: 25 };
const mark = BL.markAt = { x: 0, y: 0, z: 0 };

/* the great stone: an agate as wide as the table's neck. Its underside is cut and polished, and lit from inside, so one looks down into its bands */
const agateIn = `
vec3 dye(float k){ float h = hash12(vec2(floor(k) + 31., 3.7)); return h < .24 ? vec3(.80, .035, .010) : h < .42 ? vec3(1.05, .20, .045) : h < .54 ? vec3(1.05, .58, .22) : h < .70 ? vec3(1.05, .36, .025) : h < .78 ? vec3(.12, .025, .018) : h < .89 ? vec3(1.1, .90, .66) : vec3(1.1, .34, .26); }
/* the bands follow an outline like a holly leaf's, as in the agates of this country */
float band(vec2 q){ float r = length(q), s = abs(fract(atan(q.y, q.x) / 6.2831853 * 7. + .22 * vnoise(q * 1.7 + 3.)) - .5) * 2.; return r * (1.05 - .17 * pow(s, .5) * smoothstep(.10, .55, r)) + .11 * (vnoise(q * 2.6 + 4.) - .5) + .030 * (vnoise(q * 7.3) - .5); }
vec3 bands(float k, float n){ float b = k * n, w = fwidth(b), f = fract(b); vec3 c = mix(dye(b - 1.), dye(b), smoothstep(0., max(.07, min(w, 1.)), f)); c *= .62 + .38 * smoothstep(0., .16, f) * smoothstep(1., .84, f); return mix(c, vec3(.62, .27, .12), smoothstep(.45, 1.5, w)); }`;
const stoneFragm = () => `precision highp float; varying vec3 vP, vL; uniform float uT, uPow, uIris, uTurn; uniform vec4 uNote[6]; uniform float uWake;` + GLSL.noise + GLSL.air() + agateIn + `
float druse(vec2 q, vec3 v, out float g){ vec2 i = floor(q), best = vec2(9.); vec2 id = vec2(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 a = i + vec2(float(x), float(y)); vec2 c = a + vec2(hash12(a), hash12(a + 19.)); float d = dot(c - q, c - q); if (d < best.x){ best.y = best.x; best.x = d; id = a; } else if (d < best.y) best.y = d; } g = hash12(id + 7.); vec3 n = normalize(vec3(hash12(id + 3.) - .5, .55, hash12(id + 5.) - .5)); return pow(abs(dot(n, v)), 6.) * smoothstep(0., .05, best.y - best.x); }
void main(){ vec3 v = normalize(vP - uCamP), n = normalize(vec3(vL.x * .16, vL.y, vL.z * .16)); float ex = 1. / uExpo; float c = cos(uTurn), s = sin(uTurn); vec2 q = vL.xz; float r = length(q); vec3 E;
  if (vL.y < .02){ vec3 lv = vec3(c * v.x - s * v.z, v.y, s * v.x + c * v.z); vec2 dq = lv.xz / max(lv.y, .16) / ${STONE.R.toFixed(1)}; float T = 1.; E = vec3(0.);
    for (int i = 0; i < 5; i++){ float z = float(i) * (1.1 + .5 * float(i)); vec2 p = q + dq * z; float k = band(p), wake = smoothstep(uWake * 1.25, uWake * 1.25 - .22, k), lum = .125 + .06 * sin(k * 9. - uT * .55 + float(i)); for (int j = 0; j < 6; j++){ float d = (k - uNote[j].x) / (.045 + .05 * uNote[j].x); lum += uNote[j].y * exp(-d * d); }
      float a = .30 + .16 * hash12(vec2(floor(k * 17.), float(i))); E += T * a * bands(k, 17.) * lum * wake * mix(1., .62, float(i) / 4.); T *= 1. - a; }
    /* the heart: hollow, lined with crystals, and the light comes through it */
    float e = r + .012 * vnoise(vec2(atan(q.y, q.x) * 6., 1.)), eye = smoothstep(.185, .150, e); if (eye > 0.){ float g, d = druse((q + dq * 2.2) * 62., v, g), core = smoothstep(.16 * uIris + .01, .06 * uIris, length(q + dq * 5.)); vec3 k = vec3(.34, .22, .15) * (.12 + .5 * g) * uIris + vec3(1., .82, .56) * d * (.25 + .7 * uIris) + vec3(1., .86, .60) * core * 3.2 * uIris; E = mix(E, k, eye * uWake); }
    /* and a string of small lights round the rim */
    float a = atan(q.y, q.x) / 6.2831853 * 54., f = (fract(a) - .5) * r * 6.2831853 / 54., ro = r - .955; E += vec3(1., .74, .42) * exp(-(f * f + ro * ro) * 26000.) * 5. * uWake * (.55 + .45 * sin(floor(a) * .7 - uT * 1.6)); E *= uPow; }
  else { float k = band(q * .9); E = bands(k, 11.) * .010 * uPow; }
  vec3 h = reflect(v, n); h.y = abs(h.y); float f = .03 + .5 * pow(1. - abs(dot(v, n)), 4.); gl_FragColor = vec4(leave(E * ex + skyAt(h) * f * .7, vP), 1.); }`;
/* the beam: how far each line of sight runs through it, worked out exactly, so it is right from inside as well */
const beamFrag = () => `precision highp float; varying vec3 vP; uniform vec4 uShaft; uniform float uTop, uStr, uT;` + GLSL.noise + GLSL.air() + `
void main(){ vec3 v = normalize(vP - uCamP); vec2 o = uCamP.xz - uShaft.xz, d = v.xz; float a = dot(d, d) + 1e-6, b = dot(o, d), R = uShaft.w, c = dot(o, o) - R * R, h = b * b - a * c; if (h <= 0.) discard; h = sqrt(h); float t0 = max(0., (-b - h) / a), t1 = (-b + h) / a; if (abs(v.y) > 1e-4){ float ya = (uShaft.y - uCamP.y) / v.y, yb = (uTop - uCamP.y) / v.y; t0 = max(t0, min(ya, yb)); t1 = min(t1, max(ya, yb)); } float L = t1 - t0; if (L <= 0.) discard;
  float s = 0.; for (int i = 0; i < 6; i++){ float t = t0 + L * (float(i) + .5) / 6.; vec3 p = uCamP + v * t; float r = length(p.xz - uShaft.xz) / R, an = atan(p.z - uShaft.z, p.x - uShaft.x); s += (1. - r * r * r * r) * (.55 + .45 * exp(-r * r * 3.)) * (.55 + .9 * vnoise(vec2(an * 3. + p.y * .25 - uT * .3, p.y * .55 - uT * .9 + r * 3.))) * mix(.75, 1.5, clamp((p.y - uShaft.y) / (uTop - uShaft.y), 0., 1.)); }
  float g = (1. - exp(-L * .040)) * s / 6. * uStr * mix(.10, .34, smoothstep(R * .6, R * 2.2, length(o))); gl_FragColor = vec4(pow(film(vec3(1., .80, .54) * g), vec3(.4545)), 1.); }`;
/* a small light: a pebble that glows, and the glow round it */
const orbVert = () => `attribute vec4 aO, aK; varying vec2 vQ; varying vec4 vK; uniform vec3 uCamP; uniform float uLogFC;` + GLSL.eye + `void main(){ vQ = position.xy; vK = aK; if (aK.w < .002){ gl_Position = vec4(2., 2., 2., 1.); return; } float d = distance(aO.xyz, uCamP), s = max(aO.w, d * .0011) * 7.; vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), u = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); gl_Position = toScreen(aO.xyz + (r * position.x + u * position.y) * s); }`;
const orbFrag = () => `precision highp float; varying vec2 vQ; varying vec4 vK;` + GLSL.noise + agateIn + `void main(){ float r = length(vQ); if (r > 1.) discard; float c = r * 7.; vec3 g = vK.rgb * (.020 / (r * r + .004) - .020 / 1.004) * 1.15; if (c < 1.15){ float z = sqrt(max(0., 1. - c * c)); vec3 b = bands(band(vQ * 7. * (1.35 - .35 * z) + vK.gb * 9.) , 9.); g = mix(g, b * (1.1 + .9 * z) + vK.rgb * .6, smoothstep(1.15, .95, c)); } g *= vK.w * smoothstep(1., .6, r); gl_FragColor = vec4(pow(clamp(g / (g + .75) * 1.45, 0., 1.), vec3(.4545)), 1.); }`;
const N_ORB = 34, orbK = [L3(255, 190, 110), L3(255, 120, 70), L3(255, 226, 190), L3(255, 96, 84), L3(180, 210, 255), L3(255, 160, 70)];

BL.stages.push(['Listening', async scene => {
  Object.assign(mark, { x: W.stage[0], z: W.stage[1] }); mark.y = W.ground(mark.x, mark.z, 1);
  const dim = () => ({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  { const u = visit.u = { uPow: { value: 0 }, uIris: { value: 0 }, uTurn: { value: 0 }, uWake: { value: 0 }, uNote: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4()) } }, m = visit.stone = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 40), new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, u), vertexShader: `varying vec3 vP, vL; uniform float uLogFC;` + GLSL.eye + `void main(){ vL = position; vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = toScreen(vP); }`, fragmentShader: stoneFragm() })); m.frustumCulled = false; m.visible = false; m.renderOrder = 60; scene.add(m); }
  { const u = visit.b = { uShaft: { value: new THREE.Vector4(mark.x, mark.y, mark.z, 3) }, uTop: { value: 30 }, uStr: { value: 0 } }, m = visit.beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, false), new THREE.ShaderMaterial(Object.assign({ uniforms: Object.assign({}, U, u), side: THREE.BackSide, depthTest: false, vertexShader: `varying vec3 vP; uniform float uLogFC;` + GLSL.eye + `void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = toScreen(vP); gl_Position.z = 0.; }`, fragmentShader: beamFrag() }, dim()))); m.frustumCulled = false; m.visible = false; m.renderOrder = 1200; scene.add(m); }
  { const R = dice(91), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); const mk = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N_ORB * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; visit.aO = mk('aO'); visit.aK = mk('aK'); g.instanceCount = N_ORB; const m = visit.swarm = new THREE.Mesh(g, new THREE.ShaderMaterial(Object.assign({ uniforms: Object.assign({}, U), vertexShader: orbVert(), fragmentShader: orbFrag() }, dim()))); m.frustumCulled = false; m.visible = false; m.renderOrder = 1190; scene.add(m);
    for (let i = 0; i < N_ORB; i++) visit.orbs.push({ i, a: R(), b: R(), c: R(), d: R(), r: i === 0 ? .07 : i < 6 ? .035 + .008 * i : mix(.10, .24, R()), k: i < 2 ? orbK[i === 0 ? 0 : 5] : orbK[Math.floor(R() * orbK.length)], p: new V3(0, -99, 0), w: 0, slot: i / N_ORB * 6.283 }); }
  /* what the beam carries up: dust, seeds and small stones */
  { const R = dice(17), n = 900, a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = R(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aM', new THREE.BufferAttribute(a, 4)); const m = visit.motes = new THREE.Points(g, new THREE.ShaderMaterial(Object.assign({ uniforms: Object.assign({}, U, visit.b, { uPx: { value: 900 } }), vertexShader: `attribute vec4 aM; uniform vec4 uShaft; uniform float uTop, uStr, uT, uPx, uLogFC; uniform vec3 uCamP; varying float vA;` + GLSL.eye + `void main(){ float y = fract(aM.x + uT * mix(.018, .06, aM.y)), a = aM.z * 6.2831853 + uT * mix(-.5, .7, aM.w) + y * 5., r = uShaft.w * sqrt(aM.w) * (.95 - .4 * y); vec3 P = vec3(uShaft.x + cos(a) * r, mix(uShaft.y, uTop, y * y * .8 + y * .2), uShaft.z + sin(a) * r); float d = distance(P, uCamP); vA = uStr * smoothstep(0., .05, y) * smoothstep(1., .8, y) * (.4 + .6 * sin(uT * 3. * aM.y + aM.z * 50.)) * smoothstep(.12, .3, d); gl_PointSize = clamp(uPx * mix(.004, .012, aM.y * aM.y) / d, 1.2, 12.); gl_Position = vA < .01 ? vec4(2., 2., 2., 1.) : toScreen(P); }`, fragmentShader: `precision highp float; varying float vA; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; gl_FragColor = vec4(vec3(1., .90, .70) * (1. - r) * min(vA, 1.), 1.); }` }, dim()))); m.frustumCulled = false; m.visible = false; m.renderOrder = 1210; scene.add(m); }
}]);

/* a note: a ring of light that runs out through the bands, or over the ground from the one who sang it */
visit.note = (who, k, strong = 1) => { visit.notes.unshift({ t: BL.now, who, k, strong }); visit.notes.length = Math.min(visit.notes.length, 6); if (who === 'you') { visit.song = { t: BL.now, x: me.x, z: me.z, s: strong }; BL.buzz && BL.buzz(.35, 90); } else BL.buzz && BL.buzz(.2 * strong, 160); };
visit.begin = (at = 0) => { if (visit.on) return; Object.assign(visit, { on: true, seg: 0, s: 0, notes: [], song: null, sung: false, was: { cloud: sky.cloud, paused: sky.paused, storm: sky.storm }, h0: sky.hours, cue: {} }); };
visit.end = () => { if (!visit.on) return; Object.assign(visit, { on: false, last: BL.now, away: false }); if (visit.was) { sky.paused = visit.was.paused; sky.cloud = visit.was.cloud; } me.up = 0; me.white = 0; BL.hushed = 0; BL.quiet && BL.quiet('visit'); };
/* for tests: to a place in the story at once */
visit.jump = (name, s = 0) => { if (!visit.on) { BL.goTo(W.stage[0], W.stage[1], 38); visit.begin(); mark.x = me.x + 1.1; mark.z = me.z - 1.3; mark.y = me.y; } visit.yaw = me.yaw + head.yaw; visit.seg = ACT[name]; visit.s = s; if (visit.seg >= ACT.night) BL.setTime(visit.seg >= ACT.dawn ? 4.75 : .4); sky.expo = 0; if (visit.seg > ACT.night) sky.cloud = .06; };
const once = (k, f) => { if (!visit.cue[k]) { visit.cue[k] = 1; f(); } }, cueNotes = (who, t0 = .3) => { const n = Math.floor((visit.s - t0) / NOTE); if (n >= 0 && n < 5) once(who + visit.seg + n, () => visit.note(who, n, n === 4 ? 1.2 : 1)); };
const play = (n, o) => BL.play && BL.play(n, Object.assign({ group: 'visit' }, o)), _v = new V3(), _w = new V3();

/* where a small light is: over the far basin, then in a wide ring, then about you, then in the great stone's rim */
function orbAt(o, t, out) {
  const y0 = visit.yaw, spread = (o.a - .5) * 1.5, dir = y0 + spread, d0 = mix(1500, 4200, o.b), fx = -Math.sin(dir), fz = -Math.cos(dir), delay = o.i / N_ORB, rise = soft(clamp((into('lights', 0, 25) * 25 - 1 - delay * 13) / 7)), come = soft(clamp((into('lights', 0, 25) * 25 - 13 - o.c * 5 + into('dance', 0, 27) * 27) / 11));
  _v.set(mark.x + fx * d0 + Math.sin(t * .21 + o.c * 9) * 60, mark.y + mix(-140, mix(30, 300, o.c), rise) + Math.sin(t * .5 + o.d * 9) * 12, mark.z + fz * d0 + Math.cos(t * .17 + o.d * 7) * 60);
  const a = o.a * 6.283 + t * mix(.10, .24, o.b) * (o.d > .5 ? 1 : -1), R = mix(14, 46, o.b), h = mix(3, 20, o.c); _w.set(mark.x + Math.cos(a) * R, mark.y + h + Math.sin(t * .9 + o.d * 20) * 1.4, mark.z + Math.sin(a) * R); out.lerpVectors(_v, _w, come); out.y += Math.sin(come * Math.PI) * 60 * (o.d - .3);
  /* six of them come right down */
  if (o.i < 6) { const k = into('dance', 2 + o.i * 1.3, 8 + o.i * 1.3) * (1 - into('stone', 6 + o.i * 1.5, 13 + o.i * 1.5)); if (k > 0) { const s = Math.max(.5, me.S * 2.2), rr = (o.i === 1 ? 1.1 : 2.2 + o.i * .9) * s + (o.i === 1 ? 1.2 * (1 - into('dance', 11, 15)) : 0), nose = o.i === 1 ? into('dance', 11, 15) * (1 - into('dance', 21, 24)) : 0, b = mix(t * (.55 + .12 * o.i) * (o.i & 1 ? -1 : 1) + o.i, 0, 0), yw = me.yaw + head.yaw; _w.set(me.x + Math.cos(b) * rr, eyeP.y + (.25 + .35 * Math.sin(t * 1.3 + o.i * 2)) * s, me.z + Math.sin(b) * rr); if (nose > 0) _w.lerp(_v.set(eyeP.x - Math.sin(yw) * .95 * s, eyeP.y + .04 * s * Math.sin(t * 2), eyeP.z - Math.cos(yw) * .95 * s), soft(nose)); _w.y = Math.max(_w.y, W.ground(_w.x, _w.z, 0) + .12); out.lerp(_w, soft(k)); } }
  const dock = into('stone', 14 + o.i * .3, 21 + o.i * .3); if (dock > 0) { const b = o.slot + visit.turn; _w.set(visit.sx + Math.cos(b) * STONE.R * 1.02, visit.sy, visit.sz + Math.sin(b) * STONE.R * 1.02); out.lerp(_w, soft(dock)); }
  return out; }

BL.steps.push(dt => {
  const u = visit.u, b = visit.b, t = BL.now, near = Math.min(Math.hypot(me.x - W.stage[0], me.z - W.stage[1]), Math.hypot(me.x - W.mark[0], me.z - W.mark[1])); visit.near = near;
  if (!visit.on) { mark.x = W.stage[0]; mark.z = W.stage[1]; } else if (visit.seg < ACT.stone || (acting('stone') && visit.s < 9)) { const k = dt > 0 ? 1 - Math.exp(-dt * .8) : 1; mark.x += (me.x - mark.x) * k; mark.z += (me.z - mark.z) * k; mark.y = W.ground(mark.x, mark.z, 1); } const D = Math.hypot(me.x - mark.x, me.z - mark.z);     /* it comes to where you are */
  if (near > 220) visit.away = true; if (!visit.on && near < 62 && me.size !== 'giant' && (visit.away || t - visit.last > 420) && BL.ready && !BL.q.get('novisit')) visit.begin();
  if (visit.on && (D > 260 || me.size === 'giant') && visit.seg < ACT.white) { visit.end(); visit.away = true; }
  const E = U.uExpo.value, hide = (o, v) => { if (o.visible !== v) o.visible = v; }; let main = 0;
  if (!visit.on) {
    U.uVisit.value = 0; U.uLocal.value.w = 0; U.uWash.value.w = 0; U.uLift.value.w = 0; hide(visit.stone, false); hide(visit.beam, false); hide(visit.motes, false); if (U.uPress.value.w > 0 && t - visit.last > 900) U.uPress.value.w = Math.max(0, U.uPress.value.w - dt * .02); if (me.white > 0) me.white = Math.max(0, me.white - dt * .4);
    /* on most nights a few of them wait above the table, where they can be seen from the whole basin */
    const wait = sstep(-7, -13, sky.sunEl) * sstep(110, 260, D) * (visit.last > 0 && t - visit.last < 120 ? 0 : 1); hide(visit.swarm, wait > .01); if (wait > .01) { visit.orbs.forEach((o, i) => { const k = i < 5 ? wait * sstep(.35, .7, vnoise(t * .05 + i * 7, i * 3.1)) : 0, a = t * .06 * (o.d > .5 ? 1 : -1) + o.a * 6.3; put(o, mark.x + Math.cos(a) * 60 * o.b, mark.y + 25 + 50 * o.c + 6 * Math.sin(t * .4 + i), mark.z + Math.sin(a) * 60 * o.b, .9, k * .8); }); flush(); } return; }

  /* ---- the acts */
  visit.s += dt; const A = ACTS[visit.seg]; let len = A[1]; if (acting('night') && visit.dark0) len = 3; if (acting('wait') && (inp.stand || inp.run || visit.sung)) len = 0;
  if (acting('hush')) once('hush', () => { visit.dark0 = sky.sunEl < -13; BL.soon && BL.soon('orb', 'call', 'answer', 'chord', 'rise', 'go'); play('hum', { loop: true, gain: 0, id: 'hum' }); });
  if (acting('lights')) once('lights', () => { visit.yaw = me.yaw + head.yaw; });
  if (acting('dance')) for (let i = 0; i < 6; i++) if (visit.s > 5 + i * 2.6) once('orb' + i, () => play('orb', { at: visit.orbs[i].p, near: 1.2 * Math.max(.5, me.S * 2), gain: .8, rate: [.841, .749, .667, .530, .5, 1][i] }));
  if (acting('call')) { once('call', () => play('call', { at: visit.stone, gain: 1.5 })); cueNotes('they'); } if (acting('wait')) once('say', () => BL.say(BL.xr ? 'Press A to sing it back' : 'Press Space to sing it back', 5));
  if (acting('answer')) { once('ans', () => play('answer', { gain: .9 })); cueNotes('you'); } if (acting('chord')) { once('chord', () => play('chord', { at: visit.stone, gain: 1.6 })); cueNotes('they'); if (visit.s > 7.6) for (let k = 0; k < 6; k++) if (visit.s > 7.6 + k * .42) once('gl' + k, () => visit.note('they', k, 1.5)); }
  if (acting('lift')) once('lift', () => play('rise', { gain: .8 })); if (acting('go')) once('go', () => play('go', { at: visit.stone, gain: 1.5 }));
  if (acting('dawn')) once('dawn', () => { BL.setTime(4.75); sky.expo = 0; sky.paused = visit.was.paused; sky.cloud = Math.max(.3, visit.was.cloud); BL.anew = true; BL.say(BL.clock().split('  ')[0] + '. Some hours are missing', 7); BL.find && setTimeout(() => BL.find('lights'), 9000); });
  if (visit.s >= len) { visit.s = visit.s >= len + 5 ? 0 : Math.max(0, visit.s - Math.max(len, visit.s > len + .5 ? visit.s : len)); visit.seg++; if (visit.seg >= ACTS.length) { visit.seen++; visit.end(); return; } }

  /* ---- the hour: the day is let out like a thread */
  sky.paused = visit.seg < ACT.dawn; if (acting('night') && !visit.dark0) { const k = soft(far01('night')), h1 = visit.h0 < 3 ? .4 : 24.4; if (dt > 0) { turnTo(mix(visit.h0, h1, k)); } } if (visit.seg <= ACT.white) sky.cloud = mix(visit.was.cloud, .06, Math.max(into('hush', 2, 8) * .3, into('night', 0, 16)));
  const calm = into('hush', 0, 5) * (1 - into('dawn', 2, 12)); BL.hushed = calm; U.uGust.value.z *= 1 - .93 * calm;

  /* ---- the great stone: it comes from where you look, without a sound but one */
  const k = soft(clamp(into('stone', 0, 24) * 1)), kk = visit.seg > ACT.stone ? 1 : clamp(visit.s / 24) * (visit.seg === ACT.stone ? 1 : 0), dd = 5200 * Math.pow(1 - kk, 2.6), gone = acting('go') ? visit.s : visit.seg > ACT.go ? 99 : 0, lift = into('lift', 3, 15) * (1 - into('lift', 26, 36)), up2 = Math.max(0, gone - 6);
  visit.sx = mark.x - Math.sin(visit.yaw) * dd; visit.sz = mark.z - Math.cos(visit.yaw) * dd; visit.sy = mark.y + STONE.hover + STONE.H + 330 * Math.pow(1 - kk, 1.5) + 14 * soft(clamp(gone / 6)) + 26 * Math.pow(up2, 3.4) - 1.5 * lift + .35 * Math.sin(t * .5); visit.turn = (visit.turn || 0) + dt * (.035 + .25 * soft(clamp(gone / 6))); const inSky = visit.seg >= ACT.stone && visit.seg < ACT.white;
  hide(visit.stone, inSky); if (inSky) { const s = 1 - .985 * sstep(1.5, 5, up2); visit.stone.position.set(visit.sx, visit.sy, visit.sz); visit.stone.scale.set(STONE.R * s, STONE.H * s, STONE.R * s); visit.stone.rotation.y = visit.turn; u.uTurn.value = visit.turn; }
  const wake = u.uWake.value = into('stone', 15, 29), iris = u.uIris.value = into('stone', 25, 30) * (1 - into('go', 0, 3)), pw = u.uPow.value = wake * (1 + .5 * sstep(0, 3, up2)); for (let i = 0; i < 6; i++) { const n = visit.notes[i], q = u.uNote.value[i]; if (n && n.who === 'they') { const a = t - n.t; q.set(.10 + a * .52, 1.15 * n.strong * Math.exp(-a * 1.1) * sstep(0, .10, a), n.k, 0); } else q.set(9, 0, 0, 0); }
  const beat = visit.notes.length && visit.notes[0].who === 'they' ? Math.exp(-(t - visit.notes[0].t) * 1.3) * sstep(0, .08, t - visit.notes[0].t) * visit.notes[0].strong : 0;

  /* ---- its light on everything: one main light that throws shadows, first the leading small one, then the stone's heart */
  const o0 = visit.orbs[0], lead = into('dance', 1, 7) * (1 - into('stone', 5, 12)), heart = into('stone', 24, 30) * (1 - into('go', 1, 6)); U.uVisit.value = 1; U.uSunCol.value.multiplyScalar(1 - into('night', 8, 20) * (1 - into('dawn', 0, .1)));
  for (const o of visit.orbs) { if (visit.seg < ACT.lights || visit.seg > ACT.go) { o.w = 0; continue; } orbAt(o, t, o.p); const lit = Math.min(1, soft(clamp((into('lights', 0, 25) * 25 - 1 - o.i / N_ORB * 13) / 3))); o.w = lit * (.75 + .25 * Math.sin(t * 2.2 + o.a * 30)) * (1 + 1.2 * beat) * (gone > 6 ? 1 - sstep(0, 3, up2) : 1); }
  if (lead > .001) { main = lead; _v.copy(o0.p).sub(eyeP); const d = _v.length(); U.uSun.value.copy(_v).normalize(); U.uSun.value.y = Math.max(U.uSun.value.y, .10); U.uSun.value.normalize(); U.uLocal.value.set(o0.p.x, o0.p.z, 90, 1); U.uSunCol.value.set(1, .70, .40).multiplyScalar(1.15 / E * lead * (.8 + .2 * Math.sin(t * 2.2 + o0.a * 30))); }
  else if (heart > .001) { main = heart; U.uSun.value.set(visit.sx - eyeP.x, Math.max(6, visit.sy - STONE.H - eyeP.y), visit.sz - eyeP.z).normalize(); U.uLocal.value.set(visit.sx, visit.sz, 1900, 1); U.uSunCol.value.set(1, .80, .56).multiplyScalar(.95 / E * heart * (1 + .7 * beat)); } else { U.uLocal.value.w = 0; if (visit.seg >= ACT.lights && visit.seg < ACT.dawn) U.uSunCol.value.set(0, 0, 0); }
  U.uGlowP.value.set(visit.sx, visit.sy - STONE.H, visit.sz, 900); U.uGlowC.value.set(1, .46, .20).multiplyScalar((.16 + .5 * beat) * pw / E * (inSky ? 1 : 0));
  const wide = 5.2, open = iris * (1 - into('go', 0, 2.5)); U.uBeam.value.set(mark.x, mark.z, wide, t); U.uBeamC.value.set(1, .82, .58).multiplyScalar(.55 * open / E); b.uShaft.value.set(mark.x, mark.y - .3, mark.z, wide); b.uTop.value = visit.sy - STONE.H * .9; b.uStr.value = open; hide(visit.beam, open > .01); hide(visit.motes, open > .01); if (open > .01) { visit.beam.position.set(mark.x, (mark.y + b.uTop.value) / 2, mark.z); visit.beam.scale.set(wide * 1.05, b.uTop.value - mark.y + 3, wide * 1.05); visit.motes.material.uniforms.uPx.value = BL.xr ? 1100 : BL.renderer.domElement.height * .7; }
  { const near = visit.orbs.filter(o => o.w > .01).sort((p, q) => p.p.distanceToSquared(eyeP) - q.p.distanceToSquared(eyeP)); for (let i = 0; i < 4; i++) { const o = near[i], q = U.uOrbs.value[i], c = U.uOrbC.value[i]; if (o) { q.set(o.p.x, o.p.y, o.p.z, .5); c.set(o.k[0], o.k[1], o.k[2]).multiplyScalar(2.6 * o.w / E * (1 - into('stone', 12, 20))); } else { q.set(0, -999, 0, .01); c.set(0, 0, 0); } } }
  { const g = visit.song, a = g ? t - g.t : 9; if (g && a < 3.5) U.uSong.value.set(g.x, g.z, a * 9, 1.6 * g.s * Math.exp(-a * 1.0) / E); else U.uSong.value.w = 0; }
  hide(visit.swarm, visit.seg >= ACT.lights && visit.seg <= ACT.go); if (visit.swarm.visible) { for (const o of visit.orbs) put(o, o.p.x, o.p.y, o.p.z, o.r, o.w); flush(); }

  /* ---- the ground under it, and you */
  const heavy = into('hush', 2, 8) * .05 + into('stone', 8, 24) * .10 + into('chord', 6, 12) * .25 + lift * .8; U.uLift.value.set(mark.x, mark.z, 34, heavy * (1 - into('go', 0, 1.2))); U.uWash.value.set(mark.x, mark.z, 40, .10 * calm + .9 * into('stone', 12, 24) * (1 - into('go', 3, 8))); U.uPress.value.set(mark.x, mark.z, 24, Math.max(U.uPress.value.w, into('stone', 18, 30)));
  me.up = lift * 11 * (D < wide * 2.2 ? 1 : 0) + (visit.carry || 0); if (lift > 0 && lift < 1) BL.buzz && BL.frameN % 20 === 0 && BL.buzz(.06, 60);
  me.white = Math.max(into('go', 9.2, 11) , visit.seg === ACT.white ? 1 : 0) * (visit.seg >= ACT.dawn ? 0 : 1); if (visit.seg === ACT.dawn) me.white = 1 - sstep(.3, 5, visit.s);
  visit.main = main; if (BL.level) BL.level('hum', .55 * into('hush', 0, 8) * (1 - .5 * into('lights', 0, 10)) * (1 - into('dance', 0, 8)) + .95 * into('stone', 2, 26) * (1 - into('go', 5, 9)));
});
const turnTo = h => { const d = sky.doy; if (h >= 24 && visit.h0 < 24 && sky.hours > 12) turn(h); else if (h < 24) sky.hours = h; else sky.hours = h - 24; sky.rush = .3; };
const put = (o, x, y, z, r, w) => { const i = o.i * 4, a = visit.aO.array, k = visit.aK.array; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = r; k[i] = o.k[0]; k[i + 1] = o.k[1]; k[i + 2] = o.k[2]; k[i + 3] = w; }, flush = () => { visit.aO.needsUpdate = visit.aK.needsUpdate = true; };

/* ---------- You, the jackalope: the head, the feet, and what the ground allows ---------- */
const M4 = THREE.Matrix4, Q4 = THREE.Quaternion, UPY = new V3(0, 1, 0);
/* eye: how high the eyes are carried. tall: on the hind legs. v: creeping, loping, running, in metres a second */
const SIZES = { hare: { eye: .30, tall: .62, v: [1.6, 6, 12], name: 'A jackalope: eyes a foot above the ground' }, person: { eye: 1.7, tall: 1.7, v: [1.6, 5, 11], name: 'On two legs, as tall as a person' }, giant: { eye: 70, tall: 200, v: [45, 140, 340], name: 'High over the land' } };
const me = BL.me = { x: 0, z: 0, y: 0, yaw: 0, size: 'hare', S: .19, vx: 0, vz: 0, speed: 0, blocked: 0, onTrail: false, steep: 0, place: 0, walked: 0, veil: 0, tunnel: 0, comfort: true, up: 0, white: 0 };
const head = BL.head = { p: new V3(0, 1.6, 0), q: new Q4(), last: new V3(0, 1.6, 0), yaw: 0, H: 1.6, body: 0 };      /* the head in the player's own room, in metres, as the seat sees it */
const seat = { o: new V3(), yaw: 0, ready: false }, xrToRig = new M4(), flat = BL.flat = { yaw: 0, pitch: -.04 };
const rig = BL.rig = new THREE.Group(), cam = BL.cam = new THREE.PerspectiveCamera(72, 1.6, .02, 30000); rig.add(cam); rig.matrixAutoUpdate = false;
const eyeP = BL.eye = new V3();                                                    /* where the eyes are in the world */
const inp = BL.inp = { mx: 0, mz: 0, run: false, slow: false, stand: false, time: 0, hit: {} }, EDGE = 330;
const _a = new V3(), _q = new Q4(), _m = new M4(), _s = new V3(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _o = {}, _g = {};
const yawOf = q => { _a.set(0, 0, -1).applyQuaternion(q); return Math.atan2(-_a.x, -_a.z); };
try { me.comfort = localStorage.getItem('bl:comfort') !== '0'; } catch (e) { }

/* a shell close round the head: darkness between two places, blinders while the ground rushes by */
const shell = new THREE.Mesh(new THREE.SphereGeometry(.16, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: { uV: { value: 0 }, uB: { value: 0 }, uW: { value: 0 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'precision highp float; varying vec3 vD; uniform float uV, uB, uW; void main(){ float c = -normalize(vD).z, e = 1. - smoothstep(.50, .80, c); gl_FragColor = vec4(vec3(1., .96, .88) * step(.001, uW), max(uW, max(uV, e * uB))); }' }));
shell.renderOrder = 2000; shell.frustumCulled = false; shell.visible = false; rig.add(shell);

BL.setSize = (id, now) => { if (!SIZES[id]) return; me.size = id; if (now) me.S = SIZES[id].eye / head.H; try { if (!BL.q.get('fresh')) localStorage.setItem('bl:size', id); } catch (e) { } };
/* stand somewhere at once. yaw in degrees, 0 looks north, 90 west */
BL.goTo = (x, z, yawDeg) => { me.x = clamp(x, -W.hx + EDGE, W.hx - EDGE); me.z = clamp(z, -W.hz + EDGE, W.hz - EDGE); me.vx = me.vz = 0; me.y = W.ground(me.x, me.z, 1); if (yawDeg !== undefined) { me.yaw = yawDeg * DEG - head.yaw; } BL.jumped = BL.anew = true; };
BL.goPlace = i => { const P = W.places, n = P.length; me.place = ((i % n) + n) % n; const p = P[me.place]; me.veil = 1; BL.goTo(p.x, p.z, p.yaw); BL.say(p.name, 3.5); };

/* the seat: where the head was, and which way it looked, when the headset was put on */
BL.recentre = (p, q) => { const y = yawOf(q); seat.yaw = y; seat.o.set(p.x, 0, p.z); _q.setFromAxisAngle(UPY, y); _m.compose(seat.o, _q, _s.set(1, 1, 1)); xrToRig.copy(_m).invert(); head.H = clamp(p.y > .5 ? p.y : 1.6, 1.0, 2.0); seat.ready = true; head.last.set(0, p.y, 0); head.body = 0; me.S = SIZES[me.size].eye / head.H; };
BL.unseat = () => { seat.ready = false; }; BL.seated = () => seat.ready;

/* one small step. Nothing stops a jackalope, but the steeper the ground, the slower it goes: on a wall it is a scramble, hand over hand. A trail always goes easily */
function tryStep(dx, dz) {
  const l = Math.hypot(dx, dz); let k = 1; if (l < 1e-7) return true;
  if (me.size !== 'giant' && !BL.ghost) { const o = W.spot(me.x, me.z, 1, _o); me.onTrail = o.trail < W.trailWide; const g = (W.ground(me.x + dx / l * .8, me.z + dz / l * .8, 1) - o.h) / .8, a = Math.atan(g) / DEG; me.steep = a; if (!me.onTrail) k = a > 15 ? Math.max(.045, Math.exp((15 - a) / 19)) : a < -25 ? Math.max(.22, Math.exp((a + 25) / 34)) : 1; if (a > 42 && !me.onTrail) { me.scramble = (me.scramble || 0) + l * k * g; if ((me.dug = (me.dug || 0) + l * k * g) > .35) { me.dug = 0; BL.buzz && BL.buzz(.22, 26); BL.scuff && BL.scuff(.9); } } else if (a < 20) me.scramble = Math.max(0, (me.scramble || 0) - l * .3); }
  const nx = clamp(me.x + dx * k, -W.hx + EDGE, W.hx - EDGE), nz = clamp(me.z + dz * k, -W.hz + EDGE, W.hz - EDGE); me.slow = k; me.walked += Math.hypot(nx - me.x, nz - me.z); me.x = nx; me.z = nz; return true;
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
  { const c = Math.cos(me.yaw), s = Math.sin(me.yaw), hx = head.p.x * S, hz = head.p.z * S; rig.position.set(me.x - (hx * c + hz * s), me.y + me.up, me.z - (-hx * s + hz * c)); rig.quaternion.setFromAxisAngle(UPY, me.yaw); rig.updateMatrix(); rig.matrixWorld.copy(rig.matrix); rig.matrixWorldNeedsUpdate = true; }
  eyeP.set(me.x, me.y + me.up + eyeH, me.z);
  /* the shell: dark between two places, blinders while the ground rushes by */
  me.veil = Math.max(0, me.veil - dt * 1.6); const fast = me.comfort && BL.xr && me.size !== 'giant' ? clamp((me.speed / S - 9) / 40) * .85 : 0; me.tunnel += (fast - me.tunnel) * (dt > 0 ? 1 - Math.exp(-dt * 5) : 1);
  const u = shell.material.uniforms; u.uV.value = Math.min(1, me.veil * 1.4); u.uB.value = me.tunnel; u.uW.value = me.white; shell.visible = u.uV.value > .004 || me.tunnel > .02 || me.white > .001; shell.position.copy(head.p).multiplyScalar(S); shell.quaternion.copy(head.q); shell.scale.setScalar(S);
  { let d = head.yaw - head.body; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > .6) head.body += (d - Math.sign(d) * .6) * (dt > 0 ? 1 - Math.exp(-dt * 6) : 1); }
  { const n = clamp(.1 * S, .012, 2); if (Math.abs(cam.near - n) > n * .12) { cam.near = n; cam.updateProjectionMatrix(); } }
};
/* the eyes: in a headset each eye's own place is moved from the room into the world; on a screen there is one eye */
BL.eyes = () => { const S = me.S, r = BL.renderer;
  if (r.xr.isPresenting) { for (const c of r.xr.getCamera().cameras) { c.matrix.premultiply(xrToRig); const e = c.matrix.elements; e[12] *= S; e[13] *= S; e[14] *= S; } }
  else { cam.position.copy(head.p).multiplyScalar(S); cam.quaternion.copy(head.q); cam.updateMatrix(); } };

/* ---------- keys, mouse, fingers, and the two controllers ---------- */
const keys = {}, was = [{}, {}]; let dragging = false, touchN = 0, tLast = null;
const KEYHIT = { KeyQ: 'turnL', KeyE: 'turnR', KeyP: 'pause', KeyG: 'size', KeyN: 'nums', KeyR: 'rec', KeyM: 'music', KeyB: 'next', KeyV: 'comfort', KeyH: 'help', KeyL: 'book' };
addEventListener('keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return; keys[e.code] = true; if (KEYHIT[e.code]) inp.hit[KEYHIT[e.code]] = true; if (BL.book && BL.book.open && (e.code === 'ArrowRight' || e.code === 'ArrowLeft')) { inp.hit[e.code === 'ArrowRight' ? 'pageR' : 'pageL'] = true; keys[e.code] = false; } if (/^Digit[1-9]$/.test(e.code)) inp.hit.place = +e.code.slice(5); if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); });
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
    if (!right) { inp.mx = dead(ax[0]); inp.mz = dead(ax[1]); if (BL.book && BL.book.open) { if (Math.abs(ax[0]) > .6) { if (!w.leaf) { inp.hit[ax[0] > 0 ? 'pageR' : 'pageL'] = true; w.leaf = true; } } else if (Math.abs(ax[0]) < .3) w.leaf = false; inp.mx = inp.mz = 0; } if (hit(3)) inp.hit.nums = true; if (hit(4)) inp.hit.pause = true; if (hit(5)) inp.hit.size = true; if (hit(0)) inp.hit.rec = true; if (b(1)) inp.slow = true; }
    else { const x = ax[0], y = ax[1]; if (Math.abs(x) > .65 && Math.abs(x) > Math.abs(y)) { if (!w.turned) { inp.hit[x < 0 ? 'turnL' : 'turnR'] = true; w.turned = true; BL.buzz(.2, 14); } } else if (Math.abs(x) < .3) w.turned = false;
      inp.time = Math.abs(y) > .35 && Math.abs(y) > Math.abs(x) ? -dead(y) : 0; if (b(0)) inp.run = true; if (b(4)) inp.stand = true; if (hit(5)) inp.hit.next = true; if (hit(3)) inp.hit.music = true; }
  }
};

/* ---------- The field book: what you have come across since you set out. L on a keyboard, the left trigger in a headset ----------
   what: seen (alive), found (lying there), met (something that happened), been (a place). Each has a line for the book, and a hint for as long as it is missing */
const BOOK = { bison: ['seen', 'Bison', 'The herd walks its own roads from grass to water. Give it room.', 'Big, brown, and usually in company'], calf: ['seen', 'Red dogs', 'Bison calves are born orange in April and May, and turn brown by fall.', 'Orange, and close to its mother'], bull: ['met', 'The rut', 'In July and August the bulls bellow, wallow and shove. It carries for miles.', 'Bulls, in late July'],
  coyote: ['seen', 'Coyote', 'It trots with its hind feet in the prints of its front feet.', 'Listen at dusk'], song: ['met', 'Coyotes singing', 'Two of them can sound like ten.', 'The hour after sunset'], lion: ['seen', 'Mountain lion', 'You saw it. It saw you a good while before.', 'Look up at the rims, morning and evening'], porcupine: ['seen', 'Porcupine', 'It eats the bark of junipers, at night, and hurries for nobody.', 'Juniper woods, after dark'],
  pdog: ['seen', 'Prairie dogs', 'A town is a hundred burrows and a lookout on every mound.', 'Short grass, many mounds'], alarm: ['met', 'Town alarm', 'One bark, and the town is empty.', 'Go too near a mound, or wait for an eagle'], ram: ['seen', 'Bighorn sheep', 'They stand where nothing should be able to stand.', 'The steep walls'], prong: ['seen', 'Pronghorn', 'Nothing on this continent runs faster over distance.', 'Open prairie'], kin: ['seen', 'Another jackalope', 'So you are not the only one.', 'They are shy, and like the edges of the day'],
  eagle: ['seen', 'Golden eagle', 'Its shadow reaches you first.', 'Look for a shadow that moves'], vulture: ['seen', 'Turkey vulture', 'It rocks on raised wings and hardly ever beats them.', 'Over the walls on warm days'], lark: ['seen', 'Meadowlark', 'Yellow below, a black V on the breast.', 'Follow the song'], bluebird: ['seen', 'Mountain bluebird', 'The male is the color of the sky it sits in front of.', 'Junipers by day'], owl: ['seen', 'Burrowing owl', 'It lives in holes that prairie dogs dug.', 'Prairie dog towns'], magpie: ['seen', 'Magpie', 'Where a magpie is, something has died or is about to.', 'Black, white, and a long tail'],
  rattler: ['seen', 'Prairie rattlesnake', 'It told you first. That was kind.', 'Warm stones. Listen'], butterfly: ['seen', 'Butterflies', 'They come to damp clay for the salt.', 'Wet mud and flowers'],
  agate: ['found', 'Fairburn agate', 'Bands folded like a holly leaf. The state gem, and hard to find.', 'Among the gravels'], skull: ['found', 'Bison skull', 'The horn cores last longest.', 'Pale, on bare clay'], ramskull: ['found', 'Bighorn skull', 'Each ridge on the horn is a winter.', 'Below the walls'], bones: ['found', 'Backbone', 'Laid out as it fell.', 'Stony ground'], turtle: ['found', 'Fossil turtle', 'Thirty million years ago this was warm and wet.', 'Bones the color of the clay'], jaw: ['found', 'Fossil jaw', 'An oreodont: something like a sheep, something like a pig. Millions lived here.', 'Teeth in the clay'],
  shell: ['found', 'Old artillery shell', 'This was a gunnery range from 1942. Look, and leave it lie.', 'Rust where there should be none'], shoe: ['found', 'Horseshoe', 'Somebody walked home.', 'Near the old fence'], house: ['found', 'Sod house', 'Three walls, a stove pipe and a hundred winters.', 'Straight lines on the prairie'],
  trail: ['been', 'The green trail', 'The good way up.', 'The green line on the map'], table: ['been', 'The table', 'A piece of the old prairie, left standing.', 'Where the trail goes'], climb: ['been', 'The hard way up', 'There is a trail, you know.', 'Straight up a wall'], creek: ['been', 'The creek', 'Gray as milk, and all there is to drink.', 'Follow the cottonwoods, or a bison'],
  first: ['met', 'First light', 'Pink before gold, and gold before anything else.', 'Be up before the sun'], stars: ['met', 'The Milky Way', 'Dark enough here to see it.', 'A clear night, no moon'], storm: ['met', 'Thunderstorm', 'You smell it before you hear it.', 'Wait for weather'], bolt: ['met', 'Lightning on the table', 'And there you all were, watching.', 'A night storm, up high'], song2: ['met', 'The singing', 'They sang, and something in the dark sang back.', 'A small fire at dusk'], lights: ['met', 'The lights', 'Some hours are missing.', 'Walk to the middle of the table, and wait'], sunup: ['met', 'Sunrise from the table', 'The whole basin at once.', 'Stay up there till morning'] };
const book = BL.book = { got: {}, open: false, page: 0, from: Date.now(), n: Object.keys(BOOK).length }; try { const s = JSON.parse(sessionStorage.getItem('bl:book') || 'null'); if (s && s.got && !BL.q.get('fresh')) { book.got = s.got; book.from = s.from; } } catch (e) { }
/* something is found. It is said once, quietly, and written down */
BL.find = (id, quiet) => { const b = BOOK[id]; if (!b || book.got[id] || !BL.ready) return false; book.got[id] = { t: Date.now(), clock: BL.clock().split('  ')[0], x: Math.round(me.x), z: Math.round(me.z) }; try { if (!BL.q.get('fresh')) sessionStorage.setItem('bl:book', JSON.stringify({ got: book.got, from: book.from })); } catch (e) { } if (!quiet) BL.say(b[1] + '  \u00b7  ' + Object.keys(book.got).length + ' of ' + book.n, 4); BL.buzz && BL.buzz(.25, 60); book.drawn = ''; return true; };
/* is a thing looked at: near enough, and close to the middle of the view for a moment */
const gaze = {}; BL.look = (id, x, y, z, within, dt, wide = .86) => { if (book.got[id]) return; const dx = x - eyeP.x, dy = y - eyeP.y, dz = z - eyeP.z, d = Math.hypot(dx, dy, dz); if (d > within) { gaze[id] = 0; return; } _v.set(0, 0, -1).applyQuaternion(head.q).applyAxisAngle(UPY, me.yaw); if ((dx * _v.x + dy * _v.y + dz * _v.z) / (d + 1e-6) > wide) { gaze[id] = (gaze[id] || 0) + dt; if (gaze[id] > .7) BL.find(id); } };

/* ---------- the book itself: a page that is held up in front of you ---------- */
{ const W2 = 1024, H2 = 1180, cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = W2; cv.height = H2; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(.80, .80 * H2 / W2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); mesh.renderOrder = 1995; mesh.frustumCulled = false; mesh.visible = false; rig.add(mesh); book.mesh = mesh; const el = document.getElementById('book'); if (el) el.appendChild(cv);
  const KIND = [['seen', 'Seen'], ['found', 'Found'], ['met', 'Lived through'], ['been', 'Been']], ink = '#3a2a1b', faint = 'rgba(58,42,27,.46)', R = dice(3);
  const wrap = (t, w) => { const o = []; let l = ''; for (const k of t.split(' ')) { const q = l ? l + ' ' + k : k; if (g.measureText(q).width > w && l) { o.push(l); l = k; } else l = q; } if (l) o.push(l); return o; };
  const paper = document.createElement('canvas'); paper.width = W2; paper.height = H2; { const p = paper.getContext('2d'); p.fillStyle = '#efe3c6'; p.beginPath(); p.roundRect ? p.roundRect(8, 8, W2 - 16, H2 - 16, 18) : p.rect(8, 8, W2 - 16, H2 - 16); p.fill(); p.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 900; i++) { p.fillStyle = R() < .5 ? 'rgba(120,88,48,.05)' : 'rgba(255,250,232,.09)'; const r = 2 + 50 * R() * R(); p.beginPath(); p.ellipse(R() * W2, R() * H2, r, r * (.4 + R()), R() * 3, 0, 7); p.fill(); } const e = p.createLinearGradient(0, 0, 60, 0); e.addColorStop(0, 'rgba(70,44,20,.40)'); e.addColorStop(1, 'rgba(70,44,20,0)'); p.fillStyle = e; p.fillRect(0, 0, 60, H2); p.strokeStyle = 'rgba(94,64,30,.20)'; p.lineWidth = 2; for (let y = 196; y < H2 - 60; y += 44) { p.beginPath(); p.moveTo(56, y); p.lineTo(W2 - 44, y); p.stroke(); } }
  const pages = () => { const P = []; for (const [k, t] of KIND) { const L = Object.entries(BOOK).filter(e => e[1][0] === k), per = 9; for (let i = 0; i < L.length; i += per) P.push({ t, L: L.slice(i, i + per), i: i / per, n: Math.ceil(L.length / per), all: L }); } return P; };
  book.draw = () => { const P = pages(), pg = P[book.page = ((book.page % P.length) + P.length) % P.length], got = Object.keys(book.got).length, key = book.page + ':' + got; if (key === book.drawn) return; book.drawn = key; g.clearRect(0, 0, W2, H2); g.drawImage(paper, 0, 0); g.textBaseline = 'alphabetic'; g.fillStyle = ink; g.textAlign = 'left'; g.font = '700 58px Georgia, serif'; g.fillText(pg.t, 74, 104); g.font = 'italic 32px Georgia, serif'; g.textAlign = 'right'; g.fillText(`${pg.all.filter(e => book.got[e[0]]).length} of ${pg.all.length}`, W2 - 60, 84); g.fillStyle = faint; g.fillText(`in all ${got} of ${book.n}`, W2 - 60, 122); g.textAlign = 'left'; let y = 186;
    for (const [id, b] of pg.L) { const f = book.got[id]; if (f) { g.fillStyle = ink; g.font = '700 36px Georgia, serif'; g.fillText(b[1], 74, y); const w = g.measureText(b[1]).width; g.font = 'italic 27px Georgia, serif'; g.fillStyle = faint; g.fillText(f.clock, 74 + w + 22, y); g.fillStyle = ink; g.font = '29px Georgia, serif'; for (const l of wrap(b[2], W2 - 150).slice(0, 2)) { y += 38; g.fillText(l, 74, y); } y += 62; } else { g.fillStyle = faint; g.font = '36px Georgia, serif'; g.fillText('. . . . .', 74, y); g.font = 'italic 29px Georgia, serif'; g.fillText(b[3], 200, y); y += 74; } }
    g.fillStyle = faint; g.font = 'italic 27px Georgia, serif'; g.textAlign = 'center'; g.fillText(`${book.page + 1} / ${P.length}      ` + (BL.xr ? 'left stick turns the page, left trigger closes the book' : 'arrow keys turn the page, L closes the book'), W2 / 2, H2 - 40); tex.needsUpdate = true; };
  BL.steps.push(dt => { const h = inp.hit; if (h.book || (h.rec && BL.xr && !meter.on)) { book.open = !book.open; if (el) el.hidden = !book.open || !!BL.xr; } if (book.open) { if (h.pageR) book.page++; if (h.pageL) book.page--; book.draw(); if (el) el.hidden = !!BL.xr; } const s = book.a = (book.a || 0) + ((book.open ? 1 : 0) - (book.a || 0)) * (dt > 0 ? 1 - Math.exp(-dt * 9) : 1); mesh.visible = !!BL.xr && s > .02; if (mesh.visible) { const S = me.S, yw = head.body, c = Math.cos(yw), q = Math.sin(yw), x = -.10, z = -.95; mesh.material.opacity = s; mesh.position.set((head.p.x + x * c + z * q) * S, (head.p.y - .20 - .10 * (1 - s)) * S, (head.p.z - x * q + z * c) * S); mesh.rotation.set(-.26, yw, 0, 'YXZ'); mesh.scale.setScalar(S); } });
  /* places, and what the sky does */
  let slow = 0; BL.steps.push(dt => { slow += dt; if (slow < .5 || me.size === 'giant') return; const d = slow; slow = 0; if (me.onTrail && me.walked > 40) BL.find('trail'); const t = Math.hypot(me.x - W.stage[0], me.z - W.stage[1]); if (t < 90) BL.find('table'); if ((me.scramble || 0) > 14) BL.find('climb'); if (cov(me.x, me.z, 1) > .7 && Math.hypot(me.x - W.places[2].x, me.z - W.places[2].z) < 260) BL.find('creek'); _v.set(0, 0, -1).applyQuaternion(head.q).applyAxisAngle(UPY, me.yaw); const e = sky.sunEl, east = _v.dot(sunDir) > .8; if (sky.hours < 12 && e > -7 && e < 1 && east) { book.l1 = (book.l1 || 0) + d; if (book.l1 > 5) BL.find('first'); if (t < 260 && e > -.9) BL.find('sunup'); } if (e < -15 && _v.y > .3 && sky.cloud < .5 && sky.moonEl < 4) { book.l2 = (book.l2 || 0) + d; if (book.l2 > 5) BL.find('stars'); } if (sky.storm > .75) BL.find('storm'); }); }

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
BL.setShed = n => { meter.shed = n; BL.shed(n); try { if (!BL.q.get('fresh')) localStorage.setItem('bl:shed', JSON.stringify({ tier: BL.tier.id, n })); } catch (e) { } if (n) BL.say('This machine is working hard: drawing fewer plants', 4); };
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
  BL.tune = async () => { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!actx) { actx = new AC(); vol = actx.createGain(); vol.gain.value = 0; vol.connect(actx.destination); } if (actx.state === 'suspended') actx.resume().catch(() => { }); BL.wakeEar && BL.wakeEar(actx);
    if (!srcN && !busy && tuneOn && MUS.music) { busy = true; try { const buf = await actx.decodeAudioData(await (await fetch(MUS.music)).arrayBuffer()), s = actx.createBufferSource(), lead = +MUS.lead; s.buffer = buf; s.loop = true; s.loopStart = lead; s.loopEnd = lead + (+MUS.loop); s.connect(vol); s.start(0, lead); srcN = s; } catch (e) { console.warn('music', e); } busy = false; }
    BL.tuneLevel(); };
  /* it steps back while the visitors sing */
  BL.tuneLevel = () => { if (vol) vol.gain.setTargetAtTime(tuneOn ? .85 * (1 - (BL.hushed || 0)) : 0, actx.currentTime, 1.2); }; setInterval(() => BL.tuneLevel(), 700);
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
BL.stamp = '4ff1c9f3'; BL.far = 40000; BL.stages = BL.stages || []; BL.drawn = { calls: 0, tris: 0 }; BL.heads = 0; BL.xr = null; BL.way = ''; BL.since = 0; BL.ghost = !!BL.q.get('ghost');
/* What each machine is asked to carry. ?q=low|mid|high forces one, ?scale= sets the sharpness in a headset */
BL.pickTier = () => {
  const ua = navigator.userAgent, quest = /Quest|OculusBrowser|Pico|Wolvic/i.test(ua), phone = /Android|iPhone|iPad/i.test(ua) && !quest, id = BL.q.get('q') || (quest ? 'mid' : phone ? 'low' : 'high');
  const t = { low: { fine: 2, sheet: 512, n: 64, cell: .125, levels: 12, skin: 512, puff: 48, dome: 512, hill: 4, cast: 1024, blades: 14, grass: .25, trees: 4000, treeRange: 900, scale: 1, fov: 1, ratio: 1 },
    mid: { fine: 2, sheet: 1024, n: 96, cell: .125, levels: 12, skin: 1024, puff: 64, dome: 1024, hill: 2, cast: 1024, blades: 20, grass: .45, trees: 11000, treeRange: 1200, scale: 1, fov: .6, ratio: 1 },
    high: { fine: 4, sheet: 2048, n: 256, cell: .0625, levels: 13, skin: 1024, puff: 96, dome: 2048, hill: 1, cast: 2048, blades: 38, grass: 1, trees: 26000, treeRange: 2600, scale: 1, fov: 0, ratio: 1.5 } }[id] || {}; t.id = id; if (BL.q.get('scale')) t.scale = +BL.q.get('scale'); return t;
};
BL.init = canvas => {
  BL.tier = BL.pickTier();
  const r = BL.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false, alpha: false, preserveDrawingBuffer: !!BL.q.get('shots') }); BL.gl = r.getContext();
  r.setClearColor(0x0b0a09, 1); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.xr.enabled = true; r.xr.setReferenceSpaceType('local-floor'); r.xr.setFramebufferScaleFactor(BL.tier.scale); r.info.autoReset = false; r.sortObjects = true;
  press.init(); BL.size(); addEventListener('resize', BL.size); r.setAnimationLoop(BL.loop);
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
  if (h.nums) meter.on = !meter.on; if (h.rec && meter.on && !meter.rec) BL.record();
  if (h.music && BL.music) BL.music(); if (h.comfort) { me.comfort = !me.comfort; try { localStorage.setItem('bl:comfort', me.comfort ? '1' : '0'); } catch (e) { } BL.say(me.comfort ? 'Blinders while running: on' : 'Blinders while running: off', 3); }
};
/* where you were is kept, so the next visit goes on from there */
BL.keep = () => { if (BL.q.get('fresh')) return; try { localStorage.setItem('bl:at', JSON.stringify({ v: 1, x: +me.x.toFixed(1), z: +me.z.toFixed(1), yaw: +((me.yaw + head.yaw) / DEG).toFixed(1), hours: +sky.hours.toFixed(3), doy: sky.doy, paused: sky.paused, size: me.size, walked: Math.round(me.walked) })); } catch (e) { } };

/* ---------- the loop ---------- */
let lastT = 0, keptAt = 0; const hp = new V3(), hq = new Q4();
BL.loop = (t, xf) => { const dt = Math.min(Math.max((t - lastT) / 1000, 0), .1); lastT = t; if (!BL.ready || BL.hold) return; try { BL.tick(dt, xf); } catch (e) { BL.fault('frame', e); BL.mend(); } };
/* Three.js asks for the next frame after this one has come back, so an error in here would stop the headset for good. It is noted and the next frame has another try. */
BL.fault = (where, e) => { const s = where + ': ' + String(e && e.message || e).trim().slice(0, 300); if (BL.faults.includes(s)) return; BL.faults.push(s); console.error(where, e); BL.pageLog && BL.pageLog(); };
BL.mend = () => { press.on = false; BL.renderer.resetState(); BL.renderer.xr.enabled = true; chip.q = null; casts.on = BL.faults.length < 3 && casts.on; };
BL.tick = (dt, xf = null) => {
  const r = BL.renderer; BL.t0 = performance.now(); BL.frameN++; BL.now += dt; r.info.reset(); let xh = null; const eyeRT = r.getRenderTarget();
  if (xf) { const pose = xf.getViewerPose(r.xr.getReferenceSpace()); if (pose) { BL.heads++; BL.sharpen(pose); _m.fromArray(pose.transform.matrix).decompose(hp, hq, _s); if (!BL.seated()) BL.recentre(hp, hq); xh = { p: hp, q: hq }; } }
  BL.input(); BL.commands(dt); BL.playerStep(dt, xh); BL.skyStep(dt); U.uCamP.value.copy(eyeP);
  BL.groundStep(eyeP); for (const f of BL.steps) f(dt); BL.signStep(dt);
  /* what the chip draws for itself comes before the eyes, never between them */
  const anew = BL.anew; BL.anew = false; press.begin(); BL.skyPress(); BL.hillStep(anew || sky.rush > 0); BL.cloudStep(dt, false); BL.sheetStep(eyeP, anew); press.end(eyeRT); BL.castStep(r, eyeP, eyeRT, anew);
  BL.eyes(); BL.chipOn(); r.render(BL.scene, cam); BL.chipOff(); BL.drawn.calls = r.info.render.calls; BL.drawn.tris = r.info.render.triangles;
  BL.stats(dt, xf); inp.hit = {}; if (BL.now - keptAt > 5) { keptAt = BL.now; BL.keep(); }
};

/* ---------- start ---------- */
(async () => {
  const cv = document.getElementById('c'), say = t => { BL.loading = t; BL.pageStep && BL.pageStep(); };
  try { BL.init(cv); } catch (e) { console.error(e); BL.dead = 'This browser cannot draw 3D (WebGL 2). Open the page in Chrome or Edge on a PC with its graphics acceleration on, or in the Quest browser.'; BL.pageStep && BL.pageStep(); return; }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); BL.dead = 'The graphics chip ran out of memory or was reset. Please load the page again.'; });
  try {
    say('Reading the map'); await BL.loadWorld(say); BL.glsl(); const scene = BL.scene = new THREE.Scene(); scene.add(rig); say('Lighting the sky'); await BL.breath(); await BL.initSky(scene); BL.initShade();
    say('Raising the ground'); await BL.initGround(scene, say); for (const [t, f] of BL.stages) { say(t); await BL.breath(); await f(scene); }
    /* where and when: the address line, or where you last were, or the foot of the green trail on a May evening */
    const q = BL.q; let at = null; try { at = JSON.parse(localStorage.getItem('bl:at') || 'null'); } catch (e) { } if (q.get('fresh') || q.get('place') || q.get('at')) at = null;
    try { const s = q.get('size') || (at && at.size) || (q.get('fresh') ? 'hare' : localStorage.getItem('bl:size')); if (s) BL.setSize(s, true); } catch (e) { } me.S = SIZES[me.size].eye / head.H;
    if (q.get('t')) sky.hours = +q.get('t'); else if (at) { sky.hours = at.hours; sky.doy = at.doy; sky.paused = !!at.paused; } if (q.get('day')) sky.doy = +q.get('day'); if (q.get('rate')) sky.rate = +q.get('rate'); if (q.get('cloud')) sky.cloud = +q.get('cloud');
    if (q.get('at')) { const a = q.get('at').split(',').map(Number); BL.goTo(a[0], a[1], a[2] || 0); } else if (at && at.v === 1) { BL.goTo(at.x, at.z, at.yaw); me.walked = at.walked || 0; } else { const i = (+q.get('place') || 1) - 1, p = W.places[i] || W.places[0]; me.place = i; BL.goTo(p.x, p.z, p.yaw); }
    if (q.get('yaw')) me.yaw = +q.get('yaw') * DEG; if (q.get('pitch')) flat.pitch = +q.get('pitch') * DEG;
    try { const o = JSON.parse(localStorage.getItem('bl:shed') || 'null'); if (o && o.tier === BL.tier.id && o.n > 0 && !q.get('fresh')) { meter.shed = Math.min(3, o.n | 0); BL.shed(meter.shed); } } catch (e) { } if (q.get('shed')) { meter.shed = +q.get('shed'); BL.shed(meter.shed); }
    BL.bindLook(cv); BL.playerStep(0, null); BL.skyStep(0); U.uCamP.value.copy(eyeP); BL.groundStep(eyeP); BL.settle();
    say('Warming up'); await BL.breath(); BL.eyes(); r_compile();
  } catch (e) { console.error(e); BL.dead = 'The map could not be opened: ' + (e && e.message || e); BL.pageStep && BL.pageStep(); return; }
  BL.loading = ''; BL.ready = true; if (BL.q.get('hold')) BL.hold = true; BL.pageStep && BL.pageStep();
})();
function r_compile() { try { BL.renderer.compile(BL.scene, cam); } catch (e) { BL.fault('warm-up', e); } }
addEventListener('pagehide', () => { if (BL.ready) BL.keep(); });
/* everything round you made ready at once: at the start, and whenever a test asks */
BL.settle = () => { for (const f of BL.steps) f(0, true); press.begin(); BL.skyPress(); BL.hillStep(true); BL.cloudStep(0, true); BL.sheetStep(eyeP, true); press.end(null); BL.castStep(BL.renderer, eyeP, null, true); BL.anew = false; };

})();
