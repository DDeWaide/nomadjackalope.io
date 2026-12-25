/* ---------- Start ---------- */
VR.load = async id => { while (!VR_GAMES[id]) await new Promise(r => setTimeout(r, 30)); const g = VR.games[id] || VR.make(id); if (!g.load) throw new Error('not built yet'); if (!g.loaded) { await g.load(f => VR.onLoad && VR.onLoad(id, f * .45)); if (VR.q.get('warm') !== '0' && (!VR.hold || VR.q.get('warm'))) await VR.warmGame(g, f => VR.onLoad && VR.onLoad(id, .45 + .55 * f)); else if (VR.light() && g.first && g.first.ready) await g.first.ready(); g.loaded = true; } return g; };
VR.busy = true;   /* the packing has the page to itself */
(async () => {
  try { VR.init(document.getElementById('c')); } catch (e) { console.error(e); VR.dead = 'This browser cannot draw 3D (WebGL 2). Open the page in the Quest browser, or in Chrome or Edge on a PC with its graphics acceleration on.'; return; }
  document.getElementById('c').addEventListener('webglcontextlost', e => { e.preventDefault(); VR.dead = 'The graphics chip ran out of memory or was reset. Please load the page again.'; });
  await VR.furnish(); VR.mode = 'doors'; VR.ready = true; if (VR.q.get('hold')) { VR.hold = true; return; }
  for (const f of ['700 20px "UnifrakturCook"', '20px "Fondamento"', '700 20px "Grenze Gotisch"', '20px "IM Fell English"', 'italic 20px "IM Fell English"', 'italic 20px "Fondamento"']) document.fonts.load(f).catch(() => { });
  const one = VR.q.get('game'); if (one) { await VR.pack(one); VR.busy = false; VR.choose(one); return; } await VR.packBoth(); VR.busy = false; VR.squeeze.done();
})();
