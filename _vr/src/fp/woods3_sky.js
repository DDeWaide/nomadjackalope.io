/* ---------- The firs under the flight, with snow that lies on them ----------
   Village firs, groves, lit trees and the great tree by the lane were cards with white paint. Here each gets its boughs and cushions from
   17_firs.js, in the plainest kind that is still round from a few metres off. Same places, heights and tips; needles keep the painted needles of
   the game, snow is the snow of the roofs. The trees beside the houses, whose lamps hang on the old shape, stay. PC only (tier high). */
{
  const FIR = VR.firs, rich = () => VR.tier.id === 'high'; let where = 0; /* 1: the flat game builds its village, 2: fp/land2.js adds to it */
  { const b0 = buildVillage; buildVillage = function () { where = rich() ? 1 : 0; try { return b0(); } finally { where = 0; } }; }
  { const L = vkFirst.land, l0 = L.load; L.load = async function () { where = rich() ? 2 : 0; try { return await l0.call(L); } finally { where = 0; } }; }
  const fold = v => { v = Math.abs(v) % 2; return v > 1 ? 2 - v : v; };
  const put = (B, key, h, needles) => { const b = B.b[key] = { p: h.P.slice(), n: [], u: [], c: [], i: h.I.slice(), a: [] }; for (let i = 0; i < h.n; i++) { const x = h.N[i * 3], y = h.N[i * 3 + 1], z = h.N[i * 3 + 2]; if (needles) { const l = Math.hypot(x, .12, z) || 1, k = Math.min(1.5, h.C[i * 3 + 1] / .078); b.n.push(x / l, .12 / l, z / l); b.u.push(.57 + .38 * fold(h.U[i * 2] * 1.3), .04 + .92 * fold(h.U[i * 2 + 1] * .8)); b.c.push(k, k, k); } else { const k = cl_((h.C[i * 3 + 2] - .30) / .6); b.n.push(x, y, z); b.u.push(0, 0); b.c.push(k, k, k); } } }, cl_ = v => v < 0 ? 0 : v > 1 ? 1 : v;
  { const s0 = spruce; spruce = function (B, x, y, z, h, o = {}) { const tips = s0(B, x, y, z, h, o); if (!where || h === 6 || h === 3.1 || !B.b.fir) return tips; const great = h > 9, lit = h === 3.7;
      const t = FIR.tree({ h, w: o.w, low: o.low === undefined ? .13 : o.low, rows: great ? 24 : Math.max(9, o.tiers + 3), full: great ? 12 : 6, few: 3, lod: great ? 1 : 4, load: great ? 1 : 1.35, bare: .08, seed: Math.round(h * 31), tips: great || lit ? tips : null, raw: 1 });
      put(B, 'fir', t.N, 1); put(B, where === 1 ? 'vroof' : 'snow', t.W, 0); return tips; }; }
}
