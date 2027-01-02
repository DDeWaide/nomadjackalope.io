/* ---------- What a street is made of: asked from public services when a place is chosen ---------- */
const WD = window.WD = { q: new URLSearchParams(location.search), notes: {} };
const PI = Math.PI, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const dice = seed => { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
WD.at = (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, '') ; WD.dir = WD.q.get('dir') || WD.at + 'world/';
const askFor = async (u, ms, kind, o) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(u, Object.assign({ signal: c.signal }, o)); if (!r.ok) throw new Error(u.slice(8, 60) + ' ' + r.status); return await r[kind](); } finally { clearTimeout(t); } };
/* the rest of this step is in 12_place_a.js ... 12_place_z.js: WD.anywhere(lat, lon, { half: 190, say }) */
