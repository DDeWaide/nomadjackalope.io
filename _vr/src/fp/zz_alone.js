/* ---------- What a headset on its own gets in place of the PC's large things ---------- */
if (VR.light()) {
  /* the light shapes of the forest (light.js), before anybody stands in it */
  vkFirst.ready = async () => { if (VkLite.list) return; let t0 = performance.now(); for (const _ of vkLiteMake()) if (performance.now() - t0 > 5) { await VR.breath(); t0 = performance.now(); } };
  vkFirst.lean = () => VR.leanPics(Object.values(TX));   /* painted once or loaded once, never again */
  /* On the way to the moon a PC climbs through a bank of mist (sky3_sea.js). Here the shell round his head turns white and blue for a
     moment (13_view.js), the scene changes behind it, and it opens again. Without it god mode jumped */
  const veil = () => G.mode !== 'moon' ? 0 : Mn.sh ? 1 - vkEase(.12, 1.7, Mn.t) : vkEase(3.5, 5.02, Mn.t), tint = k => { if (k > 0) VR.veilTint.set(.105, .150, .285); };
  { const g0 = vkFirst.god; vkFirst.god = (o, dt) => { g0(o, dt); const k = veil(); tint(k); if (k > 0) VR.view_.dim = Math.max(VR.view_.dim || 0, k); }; }
  { const P = vkFirst.by.moon, p0 = P.pose; P.pose = (o, dt) => { p0(o, dt); const k = veil(); tint(k); if (G.mode === 'moon') o.dim = k; }; }
}
