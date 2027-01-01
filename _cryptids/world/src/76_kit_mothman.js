/* ---------- Mothman: he flies (75_move.js), his red stare holds whoever it rests on, he dives through walls, he puts out every lamp ----------
   What a kit is stands at the top of 75_move.js */
WD.kits.mothman = (() => { const P = () => WD.powers, say = (n, o) => WD.move.say(n, o);
  /* whoever it rests on for a moment cannot move */
  const RED = { color: [1, .014, .006], voice: 'stare', power: 1, glow: 1, far: 0, time: .3, meet(w, g) { if (w.state !== 'frozen') { say('stare_hit', { at: g, gain: .9 }); WD.rumble(.4, 90, 0); } WD.fear.freeze(w, 5); } };
  return { first(dt) { RED.far = 55 * WD.me.s; P().gaze(dt, WD.in.on.stare > 0, RED); },
    /* the second is the dive: it is a way to fly, so it stands with the flying in 75_move.js */ dive: true,
    last(dt, b) { if (b.hit) P().night(); }, busy: () => P().darkT >= 0 }; })();
