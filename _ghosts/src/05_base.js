/* ---------- The small things everything else stands on ---------- */
const GH = window.GH = { q: new URLSearchParams(location.search), stamp: '%STAMP%', faults: [], now: 0, frameN: 0, ready: false, loading: 'Trimming the wick', xr: null, heads: 0, steps: [], eyes: [], live: false };
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, V2 = THREE.Vector2, V4 = THREE.Vector4, E3 = THREE.Euler, PI = Math.PI, TAU = PI * 2, DEG = PI / 180, UP = new V3(0, 1, 0);
const { sin, cos, abs, min, max, floor, hypot, atan2, exp, sqrt, random, sign, round } = Math;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
const turnTo = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const rand = (a = 1, b) => b === undefined ? random() * a : a + random() * (b - a), pick = a => a[floor(random() * a.length)];
const wob = (t, s = 0) => sin(t * 1.31 + s) * .5 + sin(t * 2.17 + s * 1.7) * .3 + sin(t * .73 + s * 2.3) * .2;
const flat2 = (a, b) => hypot(a.x - b.x, a.z - b.z);
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _q = new Q4(), _q2 = new Q4(), _m = new M4(), _m2 = new M4();

/* a headset's own browser; a Quest 2 or Pro has a slower chip and no depth picture of the room */
GH.own = /Quest|OculusBrowser|Pico|Wolvic|Android/i.test(navigator.userAgent); GH.old = /Quest 2|Quest Pro/i.test(navigator.userAgent);
GH.browser = +(/OculusBrowser\/(\d+)/.exec(navigator.userAgent) || [])[1] || 0;

/* An error in one frame would stop a headset for good: it is noted, and the next frame has another try */
GH.fault = (where, e) => { const s = where + ': ' + String(e && e.message || e).trim().slice(0, 300); if (GH.faults.includes(s) || GH.faults.length > 30) return; GH.faults.push(s); console.error(where, e); GH.pageLog && GH.pageLog(); };

/* one part that fails must not take the picture with it: it is noted, and the others go on */
GH.safe = (name, f) => { try { return f(); } catch (e) { GH.fault(name, e); } };

/* what is kept from visit to visit stays in this browser */
GH.store = { get(k, d = null) { try { const v = localStorage.getItem('gh:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('gh:' + k, JSON.stringify(v)); } catch (e) { } } };
const SET = GH.set = Object.assign({ scare: 'spooky', dark: 1, hand: 'right', name: '', talk: 'off', words: true }, GH.store.get('set', {}));
for (const k in SET) if (GH.q.has(k)) { const v = GH.q.get(k); SET[k] = typeof SET[k] === 'number' ? +v : typeof SET[k] === 'boolean' ? v !== '0' : v; }
GH.keepSet = () => GH.store.set('set', SET);

/* Sums without an answer. A headset's own chip says "not a number" where a PC gives some number, and paints the point black: the root or the power of something below nought,
   the direction of nothing. So every shader gets these with an answer (learned with the earlier games on this site). ?sums=0 leaves them out */
const SUMS = ['float', 'vec2', 'vec3', 'vec4'].map(t => `${t} ghPow_(${t} a, ${t} b){ return pow(max(abs(a), ${t}(1e-30)), b); } ${t} ghRoot_(${t} a){ return sqrt(max(a, ${t}(0.))); } ${t} ghUnit_(${t} a){ return ${t === 'float' ? 'sign(a)' : 'a * inversesqrt(max(dot(a, a), 1e-30))'}; }`).join('\n') + '\n' + [['pow', 'ghPow_'], ['sqrt', 'ghRoot_'], ['normalize', 'ghUnit_']].map(([a, b]) => `#undef ${a}\n#define ${a} ${b}`).join('\n') + '\n';
GH.sums = t => { if (!/^\s*#version 300 es/.test(t) || !/\b(pow|sqrt|normalize)\s*\(/.test(t)) return t; let i = t.indexOf('\n') + 1; for (const m of t.matchAll(/^[ \t]*#extension[^\n]*\n/gm)) i = max(i, m.index + m[0].length); return t.slice(0, i) + 'precision highp float;\nprecision highp int;\n' + SUMS + t.slice(i); };
GH.safeSums = gl => { if (GH.q.get('sums') === '0') return; const src = gl.shaderSource.bind(gl); gl.shaderSource = (s, t) => src(s, GH.sums(t)); };

/* ---------- Files ---------- */
GH.file = async (u, kind = 'buf') => {
  const r = await fetch('data/' + u + '?v=' + GH.stamp); if (!r.ok) throw new Error(u + ' ' + r.status);
  if (kind === 'json') return r.json();
  if (kind === 'img') return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 2);
  return h[0] === 0x1f && h[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b;
};
const KIND = { f4: Float32Array, u2: Uint16Array, i2: Int16Array, u1: Uint8Array, i1: Int8Array, u4: Uint32Array };
/* the shapes that _ghosts/bake/pack.py writes: a JSON that says what lies where, and the plain numbers */
GH.shapes = async name => {
  const [j, b] = await Promise.all([GH.file(name + '.json', 'json'), GH.file(name + '.bin')]); const get = ([o, n, k]) => new KIND[k](b, o, n), out = { j, get, geo: {} };
  for (const n in j.meshes) {
    const m = j.meshes[n], g = new THREE.BufferGeometry(), q = get(m.pos), P = new Float32Array(m.n * 3);
    for (let i = 0; i < m.n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = m.lo[k] + q[i * 4 + k] / 65535 * m.size[k];
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(get(m.nor), 4, true)); if (m.uv) g.setAttribute('uv', new THREE.BufferAttribute(get(m.uv), 2, true));
    if (m.skin) { g.setAttribute('aB', new THREE.BufferAttribute(get(m.skin), 4)); g.setAttribute('aW', new THREE.BufferAttribute(get(m.share), 4, true)); }
    if (m.more) g.setAttribute('aM', new THREE.BufferAttribute(get(m.more), 4, true));
    g.setIndex(new THREE.BufferAttribute(get(m.idx), 1)); g.computeBoundingSphere(); out.geo[n] = g;
  }
  return out;
};
GH.pic = async (u, o = {}) => { const t = new THREE.Texture(await GH.file(u, 'img')); t.flipY = false; t.generateMipmaps = o.mips !== false; t.minFilter = o.mips === false ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; t.anisotropy = o.sharp || 1; t.wrapS = t.wrapT = o.tile ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t; };
GH.breath = () => new Promise(ok => setTimeout(ok, 0));
