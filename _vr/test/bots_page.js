/* The test players of bots.py on a real card, in the page itself (much faster than in software). In the console of /vr/?hold=1&room=0 :
   const T_ = f => fetch('https://raw.githubusercontent.com/DDeWaide/nomadjackalope.io/vr/' + f).then(r => r.text()); eval(await T_('_vr/test/bots_page.js')); await BOT('kn', 'god');
   BOT(who, view): who = fp, rash, fly, kn, wreck; view = chest, god, first. What passing means stands at the top of bots.py. Not while somebody wears the headset. */
window.BOT = async (what, view = 'chest') => {
  VR.noSave = true; VR.hold = true; const get = f => fetch('https://raw.githubusercontent.com/DDeWaide/nomadjackalope.io/vr/' + f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.text(); });
  const B = { bot3: await get('_fliegenpilz/test/bot3.js'), pilot: await get('_fliegenpilz/test/pilot.js'), night: await get('_krampusnacht/test/bot.js'), wreck: /JS=r'''([\s\S]*?)'''/.exec(await get('_krampusnacht/test/wreck.py'))[1] };
  const id = /kn|wreck/.test(what) ? 'kn' : 'fp', nap = ms => new Promise(r => setTimeout(r, ms)); await VR.pack(id); VR.busy = false; if (VR.mode !== 'doors') { VR.setPersp('chest', true); for (let i = 0; i < 3; i++) VR.tick(.05); VR.toDoors(); for (let i = 0; i < 90 && VR.mode !== 'doors'; i++) VR.tick(.05); }
  VR.choose(id); for (let i = 0; i < 30; i++) VR.tick(.1); if (view !== 'chest') { VR.setPersp(view, true); for (let i = 0; i < 3; i++) VR.tick(.1); } await nap(1);
  const g = VR.cur, E = g.test.eval, S = n => { for (let i = 0; i < n; i++) g.step(.033); }; let looks = 0; const bad = [], win = g.env.args.window, t0 = performance.now(), n0 = VR.faults.length;
  const HOOK = n => `window.__n = 0; if (!window.__s0) { window.__s0 = step; step = dt => { window.__s0(dt); if (++window.__n % (window.__every || 60) === 0) window.__look(dt); }; } window.__every = ${n};`;
  win.__look = () => { try { const m = VR.mode; VR.mode = 'bot'; if (g.id === 'kn') E('vkDraw(.001)'); VR.tick(.001); VR.mode = m; looks++; if (![VR.S, seen.x, seen.y, seen.z].every(isFinite)) bad.push('NaN view'); } catch (e) { if (bad.length < 5) bad.push(String(e && e.stack || e).slice(0, 300)); } };
  let out; if (what === 'fp') { E(B.bot3); E(HOOK(60)); out = E('window.bot3(900)'); } else if (what === 'rash') { E(B.bot3); E(HOOK(60)); out = E('window.bot3(300, { rash: 1, deerfirst: 1 })'); }
  else if (what === 'fly') { E(B.pilot); g.test.win(1); g.test.trip(1); E('G.sled = G.parked = true; G.toys = 12; G.mush = 12; G.wood = 56; G.deer = 8;'); S(30); E('launch()'); E(HOOK(15)); E('for (let k = 0; k < 400 && G.mode === "launch"; k++) step(.033);'); const a = E('window.pilot(6000)'); E('for (let k = 0; k < 900 && G.mode !== "end"; k++) step(.033);'); out = [a, g.G.mode, g.hud().end]; }
  else if (what === 'kn') { E(B.night); E(HOOK(60)); out = E('window.playNight(.9)'); } else { E(HOOK(60)); out = JSON.parse(E(B.wreck)); }
  E('window.__every = 1e9;'); VR.setPersp('chest', true); return { what, view, out: JSON.stringify(out).slice(0, 700), looks, bad, faults: VR.faults.slice(n0).map(String), seconds: Math.round((performance.now() - t0) / 1000) };
};
