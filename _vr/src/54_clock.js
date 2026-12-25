/* ---------- Does the sound really run? ----------
   Each game has a sound clock of its own (an AudioContext). It stands still in the pause and while the chest is closed. When "run" and "stop"
   come in the same moment, and the games' own quit() does just that when it is called from the pause, Chrome says "running" and stands still for
   good: whoever closed the chest and opened it again had a night without a sound. So the two are kept apart here. And twice a second somebody
   looks whether the clock moves when it should, and winds it up again when it does not: after a headset that slept, or a loudspeaker that changed. */
{
  const done = new Set(), nothing = () => { }, part = g => {
    if (!g || !g.quit || done.has(g)) return; done.add(g); const q0 = g.quit;
    g.quit = function (...a) { const c = g.Snd && g.Snd.ctx; if (c) c.resume = () => Promise.resolve(); try { return q0.apply(g, a); } finally { if (c) delete c.resume; } };
  };
  const choose0 = VR.choose; VR.choose = id => { part(VR.games[id]); return choose0(id); };
  const was = {}, C = VR.clock = { wound: 0 }; let next = 0;
  C.look = now => {
    if (now < next) return; next = now + 500;
    for (const id in VR.games) {
      const g = VR.games[id], c = g.Snd && g.Snd.ctx; if (!c || c.state === 'closed' || c.startRendering) continue; /* a tape (test/ears.py) has its own clock */ const w = was[id] || (was[id] = { at: -1, still: 0, wait: 0, n: 0 }), moves = c.currentTime - w.at > .02, want = VR.cur === g && (VR.mode === 'play' || VR.mode === 'opening') && VR.snd; w.at = c.currentTime;
      if (!want) { w.still = w.n = 0; if (moves && VR.cur !== g && c.state === 'running') c.suspend().catch(nothing); continue; } if (moves) { w.still = w.n = 0; continue; }
      if (++w.still < 3 || now < w.wait) continue; w.still = 0; w.wait = now + Math.min(20000, 1500 * ++w.n); C.wound++; c.suspend().catch(nothing).then(() => c.resume()).catch(nothing);
    }
  };
  const hear0 = VR.hear; VR.hear = (...a) => { const r = hear0(...a); C.look(performance.now()); return r; };
}
