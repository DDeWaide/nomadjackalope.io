/* Runs the set generators with every shape noted down: what it is, how big, which thing it belongs to.
   require('./record.js')(place) -> { prims, inst, things, meta } */
const path = require('path'), fs = require('fs'), GEN = '/home/claude/work-kn/krampus/v2/gen/';
module.exports = place => {
  require(GEN + 'lib.js'); const rec = { prims: [], inst: [], things: null, meta: null, curves: [] }; let cur = 0, after = 0, sem = [], room = -1; const want = place === 'village' ? -1 : +place.slice(4);
  const tag = (name, f) => (...a) => { const g = f(...a); g.userData = { fn: name, a }; return g; };
  for (const n of ['rbox', 'cyl', 'ball', 'cone', 'lathe', 'tube', 'snowPad', 'mound', 'plane3', 'prism', 'starGeo']) globalThis[n] = tag(n, globalThis[n]);
  for (const n of ['bauble', 'candle', 'garland', 'fairy', 'bow', 'wreath', 'firTree', 'lantern', 'gift', 'nutcracker', 'sprig']) { const f = globalThis[n]; globalThis[n] = (...a) => { sem.push(n); if (room === want && (n === 'garland' || n === 'wreath' || n === 'firTree')) rec.curves.push({ n, a: n === 'garland' ? { pts: a[2].map(p => p.clone()), o: a[3] || {} } : n === 'wreath' ? { p: [a[2], a[3], a[4]], r: a[5] || .3, snow: a[6] !== false } : { p: [a[1], a[2], a[3]], h: a[4], o: a[5] || {} }, top: a[0].top.clone(), id: cur, after, prim: rec.prims.length }); try { return f(...a); } finally { sem.pop(); } }; }
  const add0 = Batch.prototype.add; Batch.prototype.add = function (mat, geo, m, colour = 0xffffff, o = {}) {
    const M = m ? new T.Matrix4().multiplyMatrices(this.top, m) : this.top.clone(), b = this.b[mat], p0 = b ? b.p.length : 0, i0 = b ? b.i.length : 0, u = geo.userData || {}, q = { mat, fn: u.fn || geo.type, a: u.a, par: geo.parameters, M, colour, o, id: cur, after, sem: sem.join('/'), geo, room };
    if (room === want) { const P = geo.attributes.position; q.P = P.array.slice(0); q.I = geo.index ? geo.index.array.slice(0) : null; q.N = geo.attributes.normal ? geo.attributes.normal.array.slice(0) : null; q.UV = geo.attributes.uv ? geo.attributes.uv.array.slice(0) : null; }
    const r = add0.call(this, mat, geo, m, colour, o); const c = this.b[mat].c; q.c = [c[p0], c[p0 + 1], c[p0 + 2]]; q.geo = null; if (room === want) rec.prims.push(q); return r; };
  const pi0 = globalThis.pushInst; globalThis.pushInst = (kind, B, m, extra = 0) => { if (room === want) rec.inst.push({ kind, M: new T.Matrix4().multiplyMatrices(B.top, m), extra, id: cur, after, sem: sem.join('/'), prim: rec.prims.length }); return pi0(kind, B, m, extra); };
  const th0 = globalThis.thing; globalThis.thing = (S, k, x, z, fn, o) => th0(S, k, x, z, () => { cur = THINGS.length + 1; const r = fn(); cur = 0; return r; }, o);
  const bo0 = globalThis.bOnly; globalThis.bOnly = (S, fn) => bo0(S, () => { cur = THINGS.length; after = 1; fn(); cur = 0; after = 0; });
  const done = {}; globalThis.save = globalThis.saveSome = globalThis.saveLayers = globalThis.saveBroken = () => { }; globalThis.saveWhole = (name, S) => { if (room === want || (want < 0)) { rec.things = THINGS.map(t => ({ ...t, span: undefined })); rec.meta = S.meta; rec.S = S; } };
  const S30 = globalThis.Set3; globalThis.Set3 = class extends S30 { constructor() { super(); room++; if (want < 0) room = -1; } };
  if (place === 'village') { room = -1; require(GEN + 'village.js'); } else require(GEN + 'rooms.js');
  return rec;
};
if (require.main === module) { const r = module.exports(process.argv[2] || 'village'), c = {}; for (const q of r.prims) { const k = q.mat + ' ' + q.fn + (q.sem ? ' <' + q.sem + '>' : ''); const s = c[k] || (c[k] = [0, 0]); s[0]++; s[1] += (q.I ? q.I.length : q.P.length / 3) / 3; } console.log(r.prims.length, 'prims', r.inst.length, 'inst', r.things.length, 'things', r.curves.length, 'curves'); for (const [k, v] of Object.entries(c).sort((a, b) => b[1][1] - a[1][1]).slice(0, 90)) console.log(k.padEnd(52), v[0], Math.round(v[1])); const i = {}; for (const q of r.inst) i[q.kind + ' ' + q.sem + ' ' + (q.id ? 'thing' : 'set')] = (i[q.kind + ' ' + q.sem + ' ' + (q.id ? 'thing' : 'set')] || 0) + 1; console.log(i); }
