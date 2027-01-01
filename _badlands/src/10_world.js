/* ---------- The world's data, and the one height function that the picture and the feet share ---------- */
const BL = window.BL = { q: new URLSearchParams(location.search), ready: false, hold: false, now: 0, frameN: 0, faults: [], stages: [], steps: [], shed: () => { } };
/* ?fresh=1 (tests) and ?tour=1 (68_tour.js): this visit has a book, a place and an hour of its own, in memory only, and what the player has kept stays as it is */
BL.apart = !!(BL.q.get('fresh') || BL.q.get('tour'));
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const fr = Math.fround, fract = x => x - Math.floor(x), DEG = Math.PI / 180;
const lin = (r, g, b) => new THREE.Vector3(Math.pow(r / 255, 2.2), Math.pow(g / 255, 2.2), Math.pow(b / 255, 2.2));   /* a colour picked by eye, as the light sees it */
const W = BL.world = {};
/* a headset with no PC behind it draws with a chip that has about a twentieth of what a desk machine's has. For it there are fewer and plainer things, and plainer shaders */
const SOLO = (BL.q.get('q') || (/Quest|OculusBrowser|Pico|Wolvic/i.test(navigator.userAgent) ? 'solo' : '')) === 'solo';
/* ?speedtest: the headset measures what each part costs, see 86_probe.js. It keeps nothing of the visit */
BL.probe = SOLO && BL.q.get('speedtest') !== null; if (BL.probe) for (const k of ['fresh', 'fix']) BL.q.set(k, '1');
const PR = BL.PR = BL.probe ? { on: false, i: -1, t0: 0, gaps: [], page: 0, last: 0, rows: [], groups: null, still: false, side: false, lay: false, turn: false, size: 0, rim: 0, laid: 0, place: -1, done: false, limit: 150, ground: 0 } : null; if (PR) { let s = 7; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }     /* the same animals in the same places every time */
BL.breath = () => new Promise(r => setTimeout(r, 0));          /* long preparations pause here, or a headset's browser says the page is not responding */

/* a file the land needs. Where there is no internet it waits for it: the page and the waiting place say so (BL.cut), and the loading goes on by itself. A file the site does not have is an
   error at once. quietly: for sounds, which nobody waits for */
BL.cut = 0;
BL.get = async (url, how, quietly) => { let told = 0; try { for (let n = 0; ; n++) { let r = null; try { r = await fetch(url); if (r.ok) return await r[how](); } catch (e) { if (!(e instanceof TypeError)) throw e; r = null; } if (r && r.status < 500 && r.status !== 408 && r.status !== 429) throw new Error(url + ' ' + r.status); if (!told && !quietly) { told = 1; BL.cut++; }
  await new Promise(ok => { const go = () => { clearTimeout(t); removeEventListener('online', go); ok(); }, t = setTimeout(go, Math.min(6000, 700 * 2 ** n)); addEventListener('online', go); }); } } finally { BL.cut -= told; } };
let unpacking = Promise.resolve();     /* a headset unpacks one picture after the other: eight at once take three copies of each */
const unpack = async url => {
  const f = await BL.get(url, 'blob'), one = async () => {
    const b = await createImageBitmap(f, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = b.width; c.height = b.height;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); const d = x.getImageData(0, 0, b.width, b.height); if (b.close) b.close(); c.width = c.height = 1; return d; };
  if (!BL.own) return one(); const q = unpacking.then(one, one); unpacking = q.then(() => BL.breath(), () => { }); return q; };
function pixels(url) { return unpack(url); }
/* long sums in short helpings: f does the rows from a to b, and every 20 ms the browser gets a turn */
const slowly = async (n, step, f) => { let t = performance.now(); for (let i = 0; i < n; i += step) { f(i, Math.min(n, i + step)); if (performance.now() - t > 20) { await BL.breath(); t = performance.now(); } } };
/* the page's own copy of a picture that lies on the chip and never changes */
const letGo = t => { t.onUpdate = () => { t.onUpdate = null; t.mipmaps = []; t.image = { width: t.image.width, height: t.image.height, data: null }; }; return t; };
BL.pixels = pixels;
function dataTex(arr, w, h, fmt, type, linear, mips) {
  const t = new THREE.DataTexture(arr, w, h, fmt, type); t.magFilter = linear ? THREE.LinearFilter : THREE.NearestFilter; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : t.magFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = !!mips; t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
const bytes = d => new Uint8Array(d.data.buffer, d.data.byteOffset, d.data.length);
const grey = async d => { const n = d.width * d.height, a = new Uint8Array(n), s = d.data; await slowly(n, 65536, (i, e) => { for (; i < e; i++) a[i] = s[i * 4]; }); return a; };
async function heights(d, step) { const n = d.width * d.height, a = new Float32Array(n), s = d.data; await slowly(n, 65536, (i, e) => { for (; i < e; i++) a[i] = (s[i * 4] * 256 + s[i * 4 + 1]) * step; }); return a; }

/* the measured heights four times (or twice) finer by cubic sums, the same as up() in bake/05_erode.py, plus what the weather changed (px, one byte a spot; WORN says what each means in metres) */
const WORN = new Float32Array(256); for (let v = 0; v < 256; v++) { const q = (v - 128) / 14; WORN[v] = Math.sign(q) * q * q; }
const CUB = s => [((-.5 * s + 1) * s - .5) * s, (1.5 * s - 2.5) * s * s + 1, ((-1.5 * s + 2) * s + .5) * s, (.5 * s - .5) * s * s];
async function fineUp(H, w, h, F, px) {
  const nx = w * F, nz = h * F, G = new Float32Array(nx * nz), K = [], O = [], rows = new Map();
  for (let s = 0; s < F; s++) { let u = (s + .5) / F - .5, o = 0; if (u < 0) { u += 1; o = -1; } K.push(CUB(u)); O.push(o); }
  const row = j => { j = clamp(j, 0, h - 1); let r = rows.get(j); if (r) return r; r = new Float32Array(nx); const b = j * w; for (let i = 0; i < w; i++) for (let s = 0; s < F; s++) { const k = K[s], a = i + O[s]; r[i * F + s] = k[0] * H[b + clamp(a - 1, 0, w - 1)] + k[1] * H[b + clamp(a, 0, w - 1)] + k[2] * H[b + clamp(a + 1, 0, w - 1)] + k[3] * H[b + clamp(a + 2, 0, w - 1)]; } rows.set(j, r); if (rows.size > 6) rows.delete(rows.keys().next().value); return r; };
  await slowly(h, 8, (j0, j1) => { for (let j = j0; j < j1; j++) for (let s = 0; s < F; s++) { const k = K[s], a = j + O[s], r0 = row(a - 1), r1 = row(a), r2 = row(a + 1), r3 = row(a + 2), b = (j * F + s) * nx; for (let i = 0; i < nx; i++) G[b + i] = k[0] * r0[i] + k[1] * r1[i] + k[2] * r2[i] + k[3] * r3[i]; if (px) for (let i = 0; i < nx; i++) G[b + i] += WORN[px[b + i]]; } });
  return G;
}
/* what the weather changed, on a 2 m grid, in eight strips from north to south: a headset cannot have a picture this large unpacked in one piece */
async function wornStrips(V) { const n = 8, w = W.w * 4, h = W.h * 4, a = new Uint8Array(w * h); await Promise.all([...Array(n)].map(async (_, k) => { const d = await pixels(`data/fine-${k}.webp` + V), s = d.data, at = k * h / n * w; await slowly(d.width * d.height, 65536, (i, e) => { for (; i < e; i++) a[at + i] = s[i * 4]; }); })); return a; }
/* which way the worn ground leans, on a 4 m grid: the runnels follow it. q: the heights on that grid; it is used up */
async function leanOf(q) {
  const lw = W.w * 2, lh = W.h * 2, t = new Float32Array(lw * lh), out = new Uint8Array(lw * lh * 2);
  await slowly(lh, 32, (j0, j1) => { for (let j = j0; j < j1; j++) for (let i = 0, b = j * lw; i < lw; i++) t[b + i] = .25 * q[b + Math.max(0, i - 1)] + .5 * q[b + i] + .25 * q[b + Math.min(lw - 1, i + 1)]; });
  await slowly(lh, 32, (j0, j1) => { for (let j = j0; j < j1; j++) { const b = j * lw, u = Math.max(0, j - 1) * lw, d = Math.min(lh - 1, j + 1) * lw; for (let i = 0; i < lw; i++) q[b + i] = .25 * t[u + i] + .5 * t[b + i] + .25 * t[d + i]; } });
  await slowly(lh, 32, (j0, j1) => { for (let j = j0; j < j1; j++) { const b = j * lw, u = Math.max(0, j - 1) * lw, d = Math.min(lh - 1, j + 1) * lw; for (let i = 0; i < lw; i++) { const gx = (q[b + Math.min(lw - 1, i + 1)] - q[b + Math.max(0, i - 1)]) / 8, gz = (q[d + i] - q[u + i]) / 8, l = 127 / Math.sqrt(1 + gx * gx + gz * gz); out[(b + i) * 2] = Math.round(128 - gx * l); out[(b + i) * 2 + 1] = Math.round(128 - gz * l); } } });
  return out;
}

const BED0 = 60, BEDD = .25, BEDN = 1024;
BL.loadWorld = async (say) => {
  const V = '?v=' + BL.stamp, D = 'data/', F = BL.tier.fine, slim = W.slim = F === 4 && SOLO;
  Object.assign(W, await BL.get(D + 'world.json' + V, 'json')); W.hx = W.w * W.cell / 2; W.hz = W.h * W.cell / 2; W.fx = W.far_w * W.far_cell / 2; W.rimY = W.rim - W.base;
  await say('Unrolling the map'); const [hi, fa, fi] = await Promise.all([pixels(D + 'height.png' + V), pixels(D + 'far.png' + V), F === 4 ? wornStrips(V) : pixels(D + 'fine4.webp' + V).then(grey)]);
  W.H = await heights(hi, W.step); W.F = await heights(fa, W.step); W.GC = W.cell / F; W.gw = W.w * F; W.gh = W.h * F; W.lw = W.w * 2; W.lh = W.h * 2; await BL.breath();
  /* The worn land. A PC writes all of it down, 4 bytes for each spot of 2 m (94 MB, on the page and on the card). A headset keeps the measured heights and the one byte a spot, and adds the
     two up wherever somebody asks: the same land in a quarter of the room */
  if (slim) { W.fi = fi; const q = await fineUp(W.H, W.w, W.h, 2, null), gw = W.gw; await slowly(W.lh, 32, (j0, j1) => { for (let j = j0; j < j1; j++) for (let i = 0; i < W.lw; i++) { const k = 2 * j * gw + 2 * i; q[j * W.lw + i] += (WORN[fi[k]] + WORN[fi[k + 1]] + WORN[fi[k + gw]] + WORN[fi[k + gw + 1]]) * .25; } }); W.L = await leanOf(q); }
  else { W.G = await fineUp(W.H, W.w, W.h, F, fi); await BL.breath(); const G = W.G, gw = W.gw, q = F === 2 ? G.slice() : new Float32Array(W.lw * W.lh); if (F === 4) await slowly(W.lh, 32, (j0, j1) => { for (let j = j0; j < j1; j++) for (let i = 0; i < W.lw; i++) { const k = 2 * j * gw + 2 * i; q[j * W.lw + i] = (G[k] + G[k + 1] + G[k + gw] + G[k + gw + 1]) * .25; } }); W.L = await leanOf(q); }
  await BL.breath();
  await say('Reading what grows there'); const [co, ma, op, fl, tp, be, so, ba, wa] = await Promise.all(['cover.png', 'marks.png', 'open.webp', 'stony.webp', 'trail.png', 'beds.png', F === 4 && !slim ? 'sod.webp' : 'sod4.webp', 'bank.webp', 'water.png'].map(f => pixels(D + f + V)));
  W.cov = bytes(co); W.mk = bytes(ma); W.wa = bytes(wa); W.tr = await grey(tp); const og = new Uint8Array(op.width * op.height * 2); await slowly(op.width * op.height, 65536, (i, e) => { for (; i < e; i++) { og[i * 2] = op.data[i * 4]; og[i * 2 + 1] = fl.data[i * 4]; } }); W.og = og; W.sod = await grey(so); W.sw = so.width; W.sh = so.height;
  { const n = W.w * W.h, b = ba.data; for (let i = 0; i < n; i++) { W.mk[i * 4 + 1] = b[i * 4]; W.cov[i * 4 + 3] = b[(n + i) * 4]; } }     /* how high the sod stands, and where a creek has cut its bank steep: they travel in two sheets that had room */
  /* the beds: colour, and from their hardness the small steps a slope takes where a hard one comes out */
  { const n = BEDN, c = new Uint8Array(n * 4), hd = new Float32Array(n), run = (a, r) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0, k = 0; for (let j = Math.max(0, i - r); j <= Math.min(n - 1, i + r); j++) { s += a[j]; k++; } o[i] = s / k; } return o; }; for (let i = 0; i < n; i++) { hd[i] = be.data[(n + i) * 4] / 255; c[i * 4] = be.data[i * 4]; c[i * 4 + 1] = be.data[i * 4 + 1]; c[i * 4 + 2] = be.data[i * 4 + 2]; c[i * 4 + 3] = be.data[(n + i) * 4]; }
    const av = run(hd, 9), s = new Float32Array(n); let a = 0; for (let i = 0; i < n; i++) s[i] = a += clamp((hd[i] - av[i]) * 1.5, -.85, 1.6) * BEDD; const m = run(s, 10); for (let i = 0; i < n; i++) s[i] = clamp(s[i] - m[i], -.5, .5); W.steps = s; W.hard = hd;
    W.tex = { tBeds: dataTex(c, n, 1, THREE.RGBAFormat, THREE.UnsignedByteType, true, true), tSteps: dataTex(s, n, 1, THREE.RedFormat, THREE.FloatType) }; }
  BL.layTowns(); await BL.breath();
  Object.assign(W.tex, slim ? { tHc: dataTex(W.H, W.w, W.h, THREE.RedFormat, THREE.FloatType), tFi: dataTex(W.fi, W.gw, W.gh, THREE.RedFormat, THREE.UnsignedByteType) } : { tG: dataTex(W.G, W.gw, W.gh, THREE.RedFormat, THREE.FloatType, true) }, { tF: dataTex(W.F, W.far_w, W.far_h, THREE.RedFormat, THREE.FloatType, true), tLean: dataTex(W.L, W.lw, W.lh, THREE.RGFormat, THREE.UnsignedByteType, true), tOpen: dataTex(og, op.width, op.height, THREE.RGFormat, THREE.UnsignedByteType, true), tSod: dataTex(W.sod, W.sw, W.sh, THREE.RedFormat, THREE.UnsignedByteType, true),
    tCover: dataTex(W.cov, W.w, W.h, THREE.RGBAFormat, THREE.UnsignedByteType, true, true), tMarks: dataTex(W.mk, W.w, W.h, THREE.RGBAFormat, THREE.UnsignedByteType, true, true), tTrail: dataTex(W.tr, tp.width, tp.height, THREE.RedFormat, THREE.UnsignedByteType, true, true), tWater: dataTex(W.wa, W.w, W.h, THREE.RGBAFormat, THREE.UnsignedByteType) });
  await BL.breath();
};

/* where the towns are: flat, grassy, dry ground, well apart; the first of them close to where one sets out */
W.towns = []; BL.layTowns = () => { const cv = (x, z, c) => bil4(W.cov, W.w, W.h, (x + W.hx) / W.cell - .5, (z + W.hz) / W.cell - .5, c), H = (x, z) => bil(W.H, W.w, W.h, (x + W.hx) / W.cell - .5, (z + W.hz) / W.cell - .5), good = (x, z, R) => { if (Math.abs(x) > W.hx - 500 || Math.abs(z) > W.hz - 500) return 0; let s = 1; const h = H(x, z); for (let a = 0; a < 10; a++) for (const r of [R * .4, R * .9]) { const X = x + Math.cos(a * .628) * r, Z = z + Math.sin(a * .628) * r; if (cv(X, Z, 0) < .55 || cv(X, Z, 1) > .25 || cv(X, Z, 2) > .2) s -= .07; s -= Math.min(.12, Math.abs(H(X, Z) - h) / r * .9); } return s; };
  const p1 = W.start || [0, 0], want = [[p1[0], p1[1], 60, 190, 42], [628, 2628, 40, 260, 80]]; for (let k = 0; k < 11; k++) want.push([(fract(k * .7548 + .31) - .5) * (2 * W.hx - 1400), (fract(k * .5698 + .67) - .5) * (2 * W.hz - 1400), 0, 620, 38 + 46 * fract(k * .381)]);
  for (const [x, z, r0, r1, R] of want) { let best = 0, b = null; for (let i = 0; i < 260; i++) { const a = i * 2.39996, r = r0 + (r1 - r0) * Math.sqrt(i / 260), X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, q = good(X, Z, R) - .12 * i / 260; if (q > best && W.towns.every(t => Math.hypot(t.x - X, t.z - Z) > t.R + R + 260)) { best = q; b = [X, Z]; } } if (best > .55) W.towns.push({ x: b[0], z: b[1], R, k: W.towns.length }); }
  for (const t of W.towns) { const n = Math.ceil((t.R + 24) / W.cell), ci = Math.round((t.x + W.hx) / W.cell - .5), cj = Math.round((t.z + W.hz) / W.cell - .5); for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) { if (i < 0 || j < 0 || i >= W.w || j >= W.h) continue; const x = (i + .5) * W.cell - W.hx, z = (j + .5) * W.cell - W.hz, a = Math.atan2(z - t.z, x - t.x), r = Math.hypot(x - t.x, z - t.z) / (t.R * (1 + .22 * Math.sin(a * 2 + t.k) + .12 * Math.sin(a * 5 + t.k * 3))), v = 1 - sstep(.72, 1.12, r), o = (j * W.w + i) * 4 + 3; W.mk[o] = Math.min(W.mk[o], Math.round(255 * (1 - v * (1 - .9 * cv(x, z, 1))))); } } };

/* the same small noise on the page and in the shaders */
const K1 = fr(.1031), K33 = fr(33.33);      /* sums in single precision, step for step as a graphics chip does them: or the two would not agree */
function hash12(x, y) { let a = fr(fr(x) * K1); a = fr(a - Math.floor(a)); let b = fr(fr(y) * K1); b = fr(b - Math.floor(b)); const d = fr(fr(fr(a * fr(b + K33)) + fr(b * fr(a + K33))) + fr(a * fr(a + K33))), X = fr(a + d), P = fr(fr(X + fr(b + d)) * X); return P - Math.floor(P); }
function vnoise(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(hash12(i, j), hash12(i + 1, j), u), mix(hash12(i, j + 1), hash12(i + 1, j + 1), u), v); }
function bil(A, w, h, fx, fy) { const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, i0 = clamp(i, 0, w - 1), i1 = clamp(i + 1, 0, w - 1), j0 = clamp(j, 0, h - 1) * w, j1 = clamp(j + 1, 0, h - 1) * w; return mix(mix(A[j0 + i0], A[j0 + i1], u), mix(A[j1 + i0], A[j1 + i1], u), v); }
function bilN(A, w, h, fx, fy, n, ch) { const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, i0 = clamp(i, 0, w - 1) * n + ch, i1 = clamp(i + 1, 0, w - 1) * n + ch, j0 = clamp(j, 0, h - 1) * w * n, j1 = clamp(j + 1, 0, h - 1) * w * n; return mix(mix(A[j0 + i0], A[j0 + i1], u), mix(A[j1 + i0], A[j1 + i1], u), v) / 255; }
const bil4 = (A, w, h, fx, fy, ch) => bilN(A, w, h, fx, fy, 4, ch);
const cubT = (A, T, w, h, fx, fy) => { const i = Math.floor(fx), j = Math.floor(fy), a = CUB(fx - i), b = CUB(fy - j); let s = 0; for (let n = 0; n < 4; n++) { const r = clamp(j + n - 1, 0, h - 1) * w; let t = 0; for (let m = 0; m < 4; m++) t += a[m] * T[A[r + clamp(i + m - 1, 0, w - 1)]]; s += b[n] * t; } return s; };     /* the same through a list of what each number means */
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
/* the green trail and those of Deer Haven lie on two sheets, one above the other in one picture */
W.trailAt = (x, z) => { for (const B of W.trail_boxes) { const u = x - B.x0 - .5, v = z - B.z0 - .5; if (u >= -.5 && v >= -.5 && u <= B.w - .5 && v <= B.h - .5) return bil(W.tr, W.trail_sheet[0], W.trail_sheet[1], u, clamp(v, 0, B.h - 1) + B.v) / 4 * .5; } return 63.75; };
W.wob = (x, z) => vnoise(x * .043, z * .043) * .65 + vnoise(x * .117 + 9, z * .117) * .35;     /* the slow wobble that keeps edges from being ruled lines */
W.bend = (x, z) => (vnoise(x * .012, z * .012) - .5) * 9;                                        /* how far the beds of rock are bent up or down here */
const stepAt = y => { const f = clamp((y - BED0) / BEDD - .5, 0, BEDN - 2), i = Math.floor(f); return mix(W.steps[i], W.steps[i + 1], f - i); };
/* A bank, from its foot (t 0) to the sod on top (1). Plain ones are a steep step. Where a bed of cobbles runs through (b 1) the clay above it has been washed back:
   a wall, a shoulder of stones as wide as a hare is long, and a wall again */
const bankUp = (t, b) => { const a = t * t * (3 - 2 * t); return b <= 0 ? a : mix(a, .40 * Math.min(t / .24, 1) + .15 * clamp((t - .24) / .38) + .45 * clamp((t - .62) / .38), b); };
/* metres to the edge of the sod, more than nothing on it: the map's own line, frayed */
W.sodAt = (x, z) => (bilN(W.sod, W.sw, W.sh, (x + W.hx) / (2 * W.hx) * W.sw - .5, (z + W.hz) / (2 * W.hz) * W.sh - .5, 1, 0) * 255 - 128) / 20 + (vnoise(x * .21 + 9, z * .21 + 9) - .5) * 2.4 + (vnoise(x * .67 + 3, z * .67 + 3) - .5) * 1.1 + (vnoise(x * 2.1, z * 2.1) - .5) * .35;
W.stonyAt = (x, z) => bilN(W.og, W.lw, W.lh, (x + W.hx) / 4 - .5, (z + W.hz) / 4 - .5, 2, 1);
W.worn = (x, z) => W.slim ? cub(W.H, W.w, W.h, (x + W.hx) / W.cell - .5, (z + W.hz) / W.cell - .5) + cubT(W.fi, WORN, W.gw, W.gh, (x + W.hx) / W.GC - .5, (z + W.hz) / W.GC - .5) : cub(W.G, W.gw, W.gh, (x + W.hx) / W.GC - .5, (z + W.hz) / W.GC - .5);
/* everything known about one spot. o is filled and returned: h0 the worn ground, h the ground as walked on, and the cover and marks.
   lod 0: the ground as the far land shows it. 1: with ledges and runnels, as the feet meet it. 2: with the smallest things too, as the eye sees it close by */
const _spot = {};
/* prairie dog towns: a mound to most squares of 7.5 m, each a low ring of dug earth with a hole in the middle. o.mound: 1 on the dug earth, falling to 0 round it */
const MC = 7.5; W.moundAt = (i, j) => { const h = hash12(i + 131, j + 57), a = hash12(i + 71, j + 13), b = hash12(i + 17, j + 91); return h > .74 ? null : { x: (i + .2 + .6 * a) * MC, z: (j + .2 + .6 * b) * MC, R: .75 + .65 * fract(h * 7.3), H: .15 + .24 * fract(h * 13.7) }; };
W.townAt = (x, z) => 1 - bil4(W.mk, W.w, W.h, (x + W.hx) / W.cell - .5, (z + W.hz) / W.cell - .5, 3);
/* how high the water of the nearest creek stands at a spot, 0 where there is none (bake/12_water.py), and in W.tide how much higher it stands when the creek runs. It is level, but for the little that a creek falls:
   what lies lower than it is under water, and there the ground one sees and walks on is the water itself. o.pool says how deep: .5 at the shore, 1 from a hand's length down, 0 from a hand's length above it */
W.tide = 0; W.waterAt = (x, z) => { const u = (x + W.hx) / W.cell - .5, v = (z + W.hz) / W.cell - .5, i = Math.floor(u), j = Math.floor(v); W.tide = 0; if (i < 0 || j < 0 || i >= W.w - 1 || j >= W.h - 1) return 0; const A = W.wa, k = (j * W.w + i) * 4, m = k + W.w * 4, a = A[k] * 256 + A[k + 1], b = A[k + 4] * 256 + A[k + 5], c = A[m] * 256 + A[m + 1], d = A[m + 4] * 256 + A[m + 5]; if (!a || !b || !c || !d) return 0; const f = u - i, g = v - j; W.tide = mix(mix(A[k + 2], A[k + 6], f), mix(A[m + 2], A[m + 6], f), g) * .004; return mix(mix(a, b, f), mix(c, d, f), g) * .005; };
/* how high the running creek stands at a spot; far below everything where it does not reach */
W.flood = (x, z) => { const f = U.uFlood ? U.uFlood.value : 0, w = f < .02 ? 0 : W.waterAt(x, z); return w > 0 && W.tide > .02 ? w + W.tide * f : -1e9; };
/* tx, if given: as on a sheet of ground whose dots are that wide, without what is finer (see land() below) */
W.spot = (x, z, lod = 2, o = _spot, tx = 0) => {
  const e = clamp(Math.min(W.hx - Math.abs(x), W.hz - Math.abs(z)) / 256), hf = e >= 1 ? 0 : bil(W.F, W.far_w, W.far_h, (x + W.fx) / W.far_cell - .5, (z + W.fx) / W.far_cell - .5);
  const fx = (x + W.hx) / W.cell - .5, fz = (z + W.hz) / W.cell - .5; o.e = e; o.h0 = e <= 0 ? hf : mix(hf, W.worn(x, z), e);
  o.grass = bil4(W.cov, W.w, W.h, fx, fz, 0); o.wash = bil4(W.cov, W.w, W.h, fx, fz, 1); o.jun = bil4(W.cov, W.w, W.h, fx, fz, 2);
  o.sd = (bil4(W.mk, W.w, W.h, fx, fz, 0) * 255 - 128) / 4; o.trail = W.trailAt(x, z); o.size = bil4(W.mk, W.w, W.h, fx, fz, 2);
  const nz = W.wob(x, z), cut = bil4(W.cov, W.w, W.h, fx, fz, 3), hw = Math.max(mix(.16, .045, cut), tx * .11), tb = clamp((.46 + hw - o.wash - (nz - .5) * .16) / (2 * hw)), bed = 1 - tb * tb * (3 - 2 * tb), gap = 1 - sstep(10, 30, o.trail), wd = 1.5 + 28 * gap, H = bil4(W.mk, W.w, W.h, fx, fz, 1) * 3.984, s = W.sodAt(x, z), Wd = Math.max(.25 + .9 * H, 1.5 * tx), t = clamp(s / Wd + .5), cb = sstep(.38, .50, vnoise(x * .019 + 31, z * .019 + 31));
  o.bed = bed; o.gap = gap; o.nz = nz; o.cut = cut; o.tb = tb; o.H = H; o.s = s; o.t = t; o.wd = Wd; o.band = cb * sstep(.34, .60, H); o.bandB = cb * cut * sstep(.12, .34, o.size); o.sod = sstep(.86, 1, t); o.pool = 0;
  o.town = 1 - bil4(W.mk, W.w, W.h, fx, fz, 3); o.mound = 0; o.dug = 0; if (o.town > .02) { const m = W.moundAt(Math.floor(x / MC), Math.floor(z / MC)), t = sstep(.25, .5, o.town); if (m) { const r = Math.hypot(x - m.x, z - m.z); o.mound = t * sstep(m.R * 1.35, m.R * .6, r); o.dug = t * (m.H * sstep(m.R, m.R * .16, r) - (m.H + .42) * sstep(.13, .075, r)); } }
  o.h = o.dug + o.h0 + e * (-(.35 + 2 * o.size) * (1 - bankUp(tb, o.bandB)) + W.lift * sstep(-wd, wd, o.sd) + H * bankUp(t, o.band)); o.rough = 0;
  if (lod > 0 && e > 0 && tx < 1.8) { const lx = (x + W.hx) / 4 - .5, lz = (z + W.hz) / 4 - .5, nx = bilN(W.L, W.lw, W.lh, lx, lz, 2, 0) * 2.00787 - 1.00787, nn = bilN(W.L, W.lw, W.lh, lx, lz, 2, 1) * 2.00787 - 1.00787, ny = Math.sqrt(Math.max(1 - nx * nx - nn * nn, .04)); let gx = -nx / ny, gz = -nn / ny; const sl = Math.hypot(gx, gz);
    const rough = sstep(.30, .62, sl) * (1 - o.sod) * (1 - bed) * sstep(4, 14, o.trail) * e; o.rough = rough;
    if (rough > .002) { let a = stepAt(o.h0 + W.bend(x, z)); for (let k = 0; k < (lod > 1 ? 3 : 2); k++) { const fade = tx ? sstep(2, 4.5, RL[k] / tx) : 1; if (fade <= 0) break; const l = Math.hypot(gx, gz) + 1e-6, dx = -gz / l, dz = gx / l, r = rill(x, z, dx, dz, RL[k], 7 + k * 13); a += fade * RA[k] * (r.h - .64); gx += dx * r.s * RA[k]; gz += dz * r.s * RA[k]; } o.h += rough * a; } }
  if (lod > 1) o.h += ((vnoise(x * 2.3, z * 2.3) - .5) * .09 * (tx ? sstep(2, 4, .43 / tx) : 1) + (vnoise(x * 7.1, z * 7.1) - .5) * .035 * (tx ? sstep(2, 4, .14 / tx) : 1)) * (1 - .6 * o.sod * e);
  const wl = W.waterAt(x, z) - (1 - e) * 12; if (wl > 0) { o.pool = clamp(.5 + (wl - o.h) * 3); if (wl > o.h) o.h = wl; }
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
float bendAt(vec2 p){ return (vnoise(p * .012) - .5) * 9.; }
/* where the grass stands tall and gold, and how green the rest is. n1 and n2: the two slow noises the ground has at hand anyway */
float tallAt(vec2 p){ return smoothstep(.50, .68, vnoise(p * .045 + 60.)); }
float greenIn(vec2 p, float n1, float n2){ return clamp(n1 * 1.30 - .20 + (n2 - .5) * .55, 0., 1.) * (1. - .62 * tallAt(p)); }`;
  /* x: how high the water of the nearest creek stands at p, nothing where there is none; y: how much higher when the creek runs. As W.waterAt; toward the edge of the map it sinks into its bed */
  GLSL.water = `
uniform highp sampler2D tWater;
vec2 waterAt(vec2 p){ vec2 f = (p + HALF) / ${f(W.cell)} - .5, i = floor(f); ivec2 q = ivec2(i); if (q.x < 0 || q.y < 0 || q.x >= ${W.w - 1} || q.y >= ${W.h - 1}) return vec2(0.); f -= i;
  vec3 a = floor(texelFetch(tWater, q, 0).rgb * 255. + .5), b = floor(texelFetch(tWater, q + ivec2(1, 0), 0).rgb * 255. + .5), c = floor(texelFetch(tWater, q + ivec2(0, 1), 0).rgb * 255. + .5), d = floor(texelFetch(tWater, q + 1, 0).rgb * 255. + .5); vec4 h = vec4(a.r, b.r, c.r, d.r) * 256. + vec4(a.g, b.g, c.g, d.g); if (min(min(h.x, h.y), min(h.z, h.w)) < .5) return vec2(0.);
  return vec2(mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y) * .005 - (1. - edgeIn(p)) * 12., mix(mix(a.b, b.b, f.x), mix(c.b, d.b, f.x), f.y) * .004); }`;
  /* W.spot in full, for drawing the sheets of ground. tx is how wide one dot of the sheet is: what is finer than that is left out */
  GLSL.land = GLSL.noise + GLSL.where + GLSL.water + `
${W.slim ? 'uniform highp sampler2D tHc; uniform highp sampler2D tFi;' : 'uniform highp sampler2D tG;'} uniform highp sampler2D tF; uniform highp sampler2D tSteps; uniform sampler2D tCover; uniform sampler2D tMarks; uniform sampler2D tLean; uniform sampler2D tTrail; uniform sampler2D tSod;
float trailD(vec2 p){ vec2 u;${W.trail_boxes.map(B => ` u = p - vec2(${f(B.x0)}, ${f(B.z0)}); if (u.x >= 0. && u.y >= 0. && u.x <= ${f(B.w)} && u.y <= ${f(B.h)}) return textureLod(tTrail, vec2(u.x, clamp(u.y, .5, ${f(B.h - .5)}) + ${f(B.v)}) / vec2(${f(W.trail_sheet[0])}, ${f(W.trail_sheet[1])}), 0.).r * 31.875;`).join('')} return 63.75; }
float bilF(vec2 f){ vec2 mx = vec2(${f(W.far_w - 1)}, ${f(W.far_h - 1)}), i = floor(f), u = f - i; ivec2 a = ivec2(clamp(i, vec2(0.), mx)), b = ivec2(clamp(i + 1., vec2(0.), mx));
  return mix(mix(texelFetch(tF, a, 0).r, texelFetch(tF, ivec2(b.x, a.y), 0).r, u.x), mix(texelFetch(tF, ivec2(a.x, b.y), 0).r, texelFetch(tF, b, 0).r, u.x), u.y); }
vec4 cw(float s){ return vec4(((-.5 * s + 1.) * s - .5) * s, (1.5 * s - 2.5) * s * s + 1., ((-1.5 * s + 2.) * s + .5) * s, (.5 * s - .5) * s * s); }
${W.slim ? `float cubH(vec2 f){ vec2 i = floor(f), u = f - i; vec4 a = cw(u.x), b = cw(u.y); ivec2 q = ivec2(i), mx = ivec2(${W.w - 1}, ${W.h - 1}); float s = 0.; for (int n = 0; n < 4; n++){ float t = 0.; for (int m = 0; m < 4; m++) t += a[m] * texelFetch(tHc, clamp(q + ivec2(m - 1, n - 1), ivec2(0), mx), 0).r; s += b[n] * t; } return s; }
float byteAt(ivec2 q){ float v = (floor(texelFetch(tFi, clamp(q, ivec2(0), ivec2(${W.gw - 1}, ${W.gh - 1})), 0).r * 255. + .5) - 128.) / 14.; return v * abs(v); }
/* seen from far off (tx over 3) the four bytes round a spot are simply added up */
float wornAt(vec2 p, float tx){ vec2 f = (p + HALF) / ${f(W.GC)} - .5, i = floor(f), u = f - i; ivec2 q = ivec2(i); float s = 0.; if (tx > 3.) s = .25 * (byteAt(q) + byteAt(q + ivec2(1, 0)) + byteAt(q + ivec2(0, 1)) + byteAt(q + 1)); else { vec4 a = cw(u.x), b = cw(u.y); for (int n = 0; n < 4; n++){ float t = 0.; for (int m = 0; m < 4; m++) t += a[m] * byteAt(q + ivec2(m - 1, n - 1)); s += b[n] * t; } } return s + cubH((p + HALF) / ${f(W.cell)} - .5); }` : `float cubG(vec2 f){ vec2 i = floor(f), u = f - i; vec4 a = cw(u.x), b = cw(u.y); ivec2 q = ivec2(i), mx = ivec2(${W.gw - 1}, ${W.gh - 1}); float s = 0.; for (int n = 0; n < 4; n++){ float t = 0.; for (int m = 0; m < 4; m++) t += a[m] * texelFetch(tG, clamp(q + ivec2(m - 1, n - 1), ivec2(0), mx), 0).r; s += b[n] * t; } return s; }
float wornAt(vec2 p, float tx){ return cubG((p + HALF) / ${f(W.GC)} - .5); }`}
float stepAt(float y){ float f = clamp((y - ${f(BED0)}) / ${BEDD} - .5, 0., ${f(BEDN - 2)}), i = floor(f); return mix(texelFetch(tSteps, ivec2(int(i), 0), 0).r, texelFetch(tSteps, ivec2(int(i) + 1, 0), 0).r, f - i); }
vec2 rill(vec2 p, vec2 d, float lam, float seed){ float cs = lam * 1.6, k = 6.2831853 * 1.6; vec2 q = p / cs, i = floor(q), s = vec2(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 a = i + vec2(float(x), float(y)), u = q - (a + .5 + (vec2(hash12(a + vec2(seed, 0.)), hash12(a + vec2(0., seed))) - .5) * .8); float w = 1. - dot(u, u) / 1.21; if (w <= 0.) continue; w *= w; float f = dot(u, d) * k + hash12(vec2(a.y, a.x + seed)) * 6.2831853; s += w * vec2(cos(f), sin(f)); }
  float l = length(s) + 1e-6, c = s.x / l, m = smoothstep(.02, .25, l); return vec2(mix(.64, sqrt(max(0., .5 - .5 * c)), m), .5 * (s.y < 0. ? -1. : 1.) * sqrt(max(0., .5 + .5 * c)) * 6.2831853 / lam * m); }
struct Land { float town, mound, h, h0, e, sod, bed, rough, nz, trail, gap, sd, size, jun, grass, wash, pool, s, t, wd, H, tb, cut, band, bandB; };
float bankUp(float t, float b){ return mix(t * t * (3. - 2. * t), .40 * min(t / .24, 1.) + .15 * clamp((t - .24) / .38, 0., 1.) + .45 * clamp((t - .62) / .38, 0., 1.), b); }
float sodAt(vec2 p, vec2 uv){ return (textureLod(tSod, uv, 0.).r * 255. - 128.) / 20. + (vnoise(p * .21 + 9.) - .5) * 2.4 + (vnoise(p * .67 + 3.) - .5) * 1.1 + (vnoise(p * 2.1) - .5) * .35; }
Land land(vec2 p, float tx){ Land o; o.e = edgeIn(p); float hf = o.e >= 1. ? 0. : bilF((p + ${f(W.fx)}) / ${f(W.far_cell)} - .5); o.h0 = o.e <= 0. ? hf : mix(hf, wornAt(p, tx), o.e);
  vec2 uv = muv(p); vec4 cov = textureLod(tCover, uv, 0.); vec4 mk = textureLod(tMarks, uv, 0.); o.grass = cov.r; o.wash = cov.g; o.jun = cov.b; o.sd = (mk.r * 255. - 128.) * .25; o.size = mk.b; o.trail = trailD(p);
  o.nz = vnoise(p * .043) * .65 + vnoise(p * .117 + vec2(9., 0.)) * .35; o.cut = cov.a; float hw = max(mix(.16, .045, o.cut), tx * .11); o.tb = clamp((.46 + hw - o.wash - (o.nz - .5) * .16) / (2. * hw), 0., 1.); o.bed = 1. - o.tb * o.tb * (3. - 2. * o.tb); o.gap = 1. - smoothstep(10., 30., o.trail); float wd = 1.5 + 28. * o.gap;
  o.H = mk.g * 3.984; o.s = sodAt(p, uv); o.wd = max(.25 + .9 * o.H, 1.5 * tx); o.t = clamp(o.s / o.wd + .5, 0., 1.); float cb = smoothstep(.38, .50, vnoise(p * .019 + 31.)); o.band = cb * smoothstep(.34, .60, o.H); o.bandB = cb * o.cut * smoothstep(.12, .34, o.size); o.sod = smoothstep(.86, 1., o.t); o.pool = 0.;
  o.town = 1. - mk.a; o.mound = 0.; float dug = 0.; if (o.town > .02){ vec2 i = floor(p / 7.5); float m = hash12(i + vec2(131., 57.)); if (m <= .74){ float r = distance(p, (i + .2 + .6 * vec2(hash12(i + vec2(71., 13.)), hash12(i + vec2(17., 91.)))) * 7.5), R = .75 + .65 * fract(m * 7.3), H = .15 + .24 * fract(m * 13.7), t = smoothstep(.25, .5, o.town); o.mound = t * smoothstep(R * 1.35, R * .6, r); dug = t * (H * smoothstep(R, R * .16, r) - (H + .42) * smoothstep(.13, .075, r) * smoothstep(.12, .05, tx)); } }
  o.h = dug + o.h0 + o.e * (-(.35 + 2. * o.size) * (1. - bankUp(o.tb, o.bandB)) + ${f(W.lift)} * smoothstep(-wd, wd, o.sd) + o.H * bankUp(o.t, o.band));
  vec2 n = textureLod(tLean, uv, 0.).rg * 2.00787 - 1.00787, gr = -n / sqrt(max(1. - dot(n, n), .04)); o.rough = smoothstep(.30, .62, length(gr)) * (1. - o.sod) * (1. - o.bed) * smoothstep(4., 14., o.trail) * o.e;
  if (o.rough > .002 && tx < 1.8){ float a = stepAt(o.h0 + bendAt(p)); float L[3] = float[3](${RL.map(g)}), A[3] = float[3](${RA.map(g)}); for (int k = 0; k < 3; k++){ float fade = smoothstep(2., 4.5, L[k] / tx); if (fade <= 0.) break; vec2 d = vec2(-gr.y, gr.x) / (length(gr) + 1e-6), r = rill(p, d, L[k], 7. + float(k) * 13.); a += fade * A[k] * (r.x - .64); gr += d * r.y * A[k]; } o.h += o.rough * a; }
  o.h += ((vnoise(p * 2.3) - .5) * .09 * smoothstep(2., 4., .43 / tx) + (vnoise(p * 7.1) - .5) * .035 * smoothstep(2., 4., .14 / tx)) * (1. - .6 * o.sod * o.e); float wl = waterAt(p).x; if (wl > 0.){ o.pool = clamp(.5 + (wl - o.h) * 3., 0., 1.); o.h = max(o.h, wl); } return o; }`;
};
