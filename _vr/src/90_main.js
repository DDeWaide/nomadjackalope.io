/* ---------- Start ---------- */
VR.load = async id => { while (!VR_GAMES[id]) await new Promise(r => setTimeout(r, 30)); const g = VR.games[id] || VR.make(id); if (!g.load) throw new Error('not built yet'); if (!g.loaded) { await g.load(f => VR.onLoad && VR.onLoad(id, f * .8)); if (VR.q.get('warm') !== '0' && (!VR.hold || VR.q.get('warm'))) await VR.warmGame(g, f => VR.onLoad && VR.onLoad(id, .8 + .2 * f)); g.loaded = true; } return g; };
(async () => {
  VR.init(document.getElementById('c')); await VR.furnish(); VR.mode = 'doors'; VR.ready = true; if (VR.q.get('hold')) { VR.hold = true; return; }
  for (const f of ['700 20px "UnifrakturCook"', '20px "Fondamento"', '700 20px "Grenze Gotisch"', '20px "IM Fell English"', 'italic 20px "IM Fell English"', 'italic 20px "Fondamento"']) document.fonts.load(f).catch(() => { });
  const one = VR.q.get('game'); if (one) { await VR.pack(one); VR.choose(one); return; } await VR.pack('fp'); await VR.pack('kn');
})();
