await VR.pack('kn'); VR.choose('kn'); for (let i = 0; i < 60 && VR.mode !== 'play'; i++) await F(1);
const g = VR.games.kn, G = g.G, K = g.K, e = g.test.eval, out = []; const NOTE = async (tag, n = 6) => { let c = 0, t = 0, s = null, k = 0; for (let i = 0; i < n; i++) { await F(1); const r = VR.renderer.info.render; if (r.calls > c) { c = r.calls; t = r.triangles; s = VR.shadowInfo; } t = Math.max(t, r.triangles); } out.push([tag, 'calls', c, 'tris', t, 'shadow', JSON.stringify(s), 'foes', g.foes.length, 'loose', g.loose.length, 'world', g.VkWorld.tris].join(' ')); };
HEAD(0, 1.24, 0, 0, .62, -.92); VR.recentre && 0; await NOTE('start');
/* the fullest mob: eleven armed villagers round him beside the great tree, after some have fallen */
K.x = 1; K.z = 0; G.snap = 1; G.hp = 100; const near = e('near'); for (let k = 0; k < 500; k++) { const f = near(3.2)[0], i = { mx: 0, mz: 0, act: 0, act2: 0, actHeld: 0, pick: 0, ray: null }; if (f && k % 11 === 0) i.act = 1; G.hp = 100; g.input(i); g.step(1 / 30); }
const live = () => g.foes.filter(f => f.standing && f.kind !== 'lamp').length; for (let i = live(); i < 11; i++) { const a = i / 11 * 6.28; e(`new Foe(${JSON.stringify(['fork', 'torch', 'axe'][i % 3])}, ${K.x + Math.sin(a) * 3.4}, ${K.z + Math.cos(a) * 3})`); } g.input({ mx: 0, mz: 0, act: 1, act2: 0, actHeld: 0, pick: 0, ray: null }); g.step(1 / 30); G.hp = 100;
await NOTE('fight ' + live() + ' armed', 6); window.FIGHT = 1;
return out.join('\n') + '\nprograms ' + VR.renderer.info.programs.length + ' faults ' + (G.faults || 0) + ' eye ' + VR.eyeH + ' tier ' + VR.tier.id;
