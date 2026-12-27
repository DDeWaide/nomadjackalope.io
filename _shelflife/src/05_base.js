/* ---------- Ground floor: names everybody shares. Runs in a browser and in node (the tests load the logic files without a page) ---------- */
const SL = (typeof globalThis !== 'undefined' ? globalThis : window).SL = { faults: [], version: 1 };
const { min, max, abs, floor, ceil, round, sin, cos, atan2, sqrt, PI, exp, pow, hypot, sign } = Math, TAU = PI * 2;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
/* repeatable chance: RND(seed)() gives 0..1 */
const RND = s => { s = (s * 2654435761) >>> 0 || 1; return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const hash = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647 - 4711); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
/* a small post office: SL.on('rain', fn), SL.tell('rain', data) */
SL.ears = {}; SL.on = (k, f) => { (SL.ears[k] = SL.ears[k] || []).push(f); }; SL.tell = (k, d) => { const L = SL.ears[k]; if (L) for (const f of L) { try { f(d); } catch (e) { SL.fault(e, k); } } };
SL.fault = (e, where = '') => { const t = (where ? where + ': ' : '') + String(e && e.message || e); if (SL.faults.length < 40 && !SL.faults.includes(t)) { SL.faults.push(t); if (typeof console !== 'undefined') console.error(t, e && e.stack || ''); } };
/* a number out of a thing's name, for flicker and spread */
const unum = I => { const v = parseInt(String(I.u).replace(/\D/g, ''), 10); return isFinite(v) ? v % 997 : 1; };
