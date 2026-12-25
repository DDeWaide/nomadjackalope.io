/* ---------- What one hears of the animals and of the camp: very quiet, made in code, each from its own place ----------
   VR.soundAt (49_ears.js) gives the place. Where that is not there, or the sound is off, there is no sound. Every sound is worked
   out once at the start as a short row of numbers; later it only has to be played. */
if (vkWi.on) {
  const W = vkWi, RT = 24000, PI2 = Math.PI * 2, q = W.q, S1 = Math.sin, ex = Math.exp, BANK = {};
  const buf = (sec, f) => { const n = Math.ceil(sec * RT), y = new Float32Array(n); f(y, n); let m = 1e-6; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(y[i])); const e = Math.min(240, n >> 3); for (let i = 0; i < n; i++) y[i] = y[i] / m * Math.min(1, (n - i) / e); return y; };
  /* noise in a band, added from sample a on, with the loudness env(t). hz may be a function of time */
  const hiss = (y, a, sec, hz, Q, env, k = 1) => { let l = 0, b = 0; const n = Math.min(y.length - a, sec * RT | 0), fn = typeof hz === 'function'; for (let i = 0; i < n; i++) { const t = i / RT, f = Math.min(.9, 2 * S1(Math.PI * (fn ? hz(t) : hz) / RT)), x = q(-1, 1), h = x - l - b / Q; b += f * h; l += f * b; y[a + i] += b * env(t) * k; } };
  /* a tone, sliding if hz slides */
  const tone_ = (y, a, sec, hz, env, k = 1, over = []) => { let p = q(PI2); const n = Math.min(y.length - a, sec * RT | 0), fn = typeof hz === 'function'; for (let i = 0; i < n; i++) { const t = i / RT; p += PI2 * (fn ? hz(t) : hz) / RT; let s = S1(p); for (let j = 0; j < over.length; j++) s += S1(p * (j + 2)) * over[j]; y[a + i] += s * env(t) * k; } };
  const hump_ = (a, b, d) => t => t < a ? t / a : t > d - b ? Math.max(0, (d - t) / b) : 1, at = s => s * RT | 0;
  /* [how loud it may get, metres from the ear up to which it is that loud, how many different ones, how it is made] */
  const MAKE = {
    /* a brown owl: one call, a pause, three short ones that run into a long trembling one */
    hoot: [.13, 5, 2, () => buf(3.1, y => { const h = (a, d, f, v, tr = 0) => tone_(y, at(a), d, t => f * (1 + .035 * S1(Math.min(1, t / d) * Math.PI) - .03 * t), t => hump_(.07, .16, d)(t) * (1 - tr * (.5 + .5 * S1(t * PI2 * 11))), v, [.10, .05]); h(0, .62, 392, .9); h(1.35, .16, 372, .45); h(1.62, .14, 378, .5); h(1.88, 1.05, 398, 1, .45); hiss(y, 0, 3.1, 700, 1.5, t => (t < .6 || t > 1.35 ? .02 : 0)); })],
    squeak: [.05, 1.6, 2, () => buf(.34, y => { for (const [a, d] of [[0, .09], [.17, .12]]) tone_(y, at(a), d, t => 5200 + 1900 * S1(t / d * Math.PI), hump_(.01, .04, d), 1, [.2]); })],
    /* the squirrel scolds: tchuk tchuk tchuk */
    chatter: [.10, 2.2, 3, () => buf(1.3, y => { let a = 0; for (let i = 0; i < 9; i++) { const f = q(1500, 1900); tone_(y, at(a), .05, t => f * (1 + 1.1 * ex(-t * 90)), t => Math.min(1, t * 500) * ex(-t * 75), .8, [.5, .35, .2]); hiss(y, at(a), .06, 2600, 2.2, t => Math.min(1, t * 700) * ex(-t * 60), .9); a += i > 5 ? .19 : q(.085, .12); } })],
    rustle: [.10, 1.8, 4, () => buf(.7, y => { for (let i = 0; i < 26; i++) { const a = q(.55) * q(), f = q(2200, 6200), v = q(.2, 1) * (1 - a), d = q(25, 90); hiss(y, at(a), .12, f, 1.3, t => Math.min(1, t * 900) * ex(-t * d), v); } })],
    gnaw: [.05, 1.3, 3, () => buf(.62, y => { let a = 0; while (a < .55) { hiss(y, at(a), .035, q(2700, 3900), 3, t => Math.min(1, t * 1500) * ex(-t * 130), q(.5, 1)); a += q(.055, .085); } })],
    claws: [.07, 1.8, 3, () => buf(.42, y => { let a = 0; while (a < .34) { hiss(y, at(a), .03, q(3000, 5600), 2.2, t => Math.min(1, t * 2000) * ex(-t * 170), q(.35, 1)); a += q(.018, .05); } })],
    pounce: [.16, 3, 1, () => buf(.8, y => { tone_(y, 0, .16, t => 95 * ex(-t * 5), t => Math.min(1, t * 200) * ex(-t * 26), 1); for (let i = 0; i < 34; i++) { const a = q(.5) * q(); hiss(y, at(a), .12, q(1700, 5200), 1.2, t => Math.min(1, t * 900) * ex(-t * 40), q(.2, .7) * (1 - a)); } })],
    kik: [.08, 4, 2, () => buf(.12, y => tone_(y, 0, .1, t => 1750 + 900 * ex(-t * 60) - 500 * t, t => Math.min(1, t * 600) * ex(-t * 42), 1, [.5, .3, .15]))],
    /* a beak on dry wood, faster and softer toward the end */
    drum: [.17, 5, 3, () => buf(1.0, y => { let a = 0, d = .056; const f = q(640, 820); for (let i = 0; i < 15 && a < .85; i++) { const v = (i < 3 ? .6 + .15 * i : 1) * (1 - i * .045); tone_(y, at(a), .09, f, t => ex(-t * 62), v, [.35]); tone_(y, at(a), .05, f * 2.63, t => ex(-t * 110), v * .5); hiss(y, at(a), .012, 3600, 1, t => ex(-t * 420), v * 1.2); a += d; d *= .985; } })],
    flit: [.05, 1.4, 3, () => buf(.55, y => { const f = q(23, 29); hiss(y, 0, .55, 1300, .8, t => Math.pow(.5 + .5 * S1(t * PI2 * f), 2) * hump_(.04, .3, .55)(t)); })],
    /* a chickadee: high and thin, then the hoarse dee dee dee */
    tsee: [.045, 3, 3, () => buf(1.05, y => { tone_(y, 0, .11, t => 7600 - 5200 * t, hump_(.02, .05, .11), .7); tone_(y, at(.15), .09, t => 6900 - 3000 * t, hump_(.02, .04, .09), .7); const n = 2 + (q(2.4) | 0); for (let i = 0; i < n; i++) { const a = at(.30 + i * .185); for (const [f, v] of [[3150, .5], [3560, 1], [3970, .7], [4380, .35]]) tone_(y, a, .145, f * (1 - i * .01), hump_(.012, .05, .145), v * .5); } })],
    slip: [.14, 4, 1, () => buf(1.1, y => { hiss(y, 0, 1.1, t => 500 + 900 * t, .7, t => Math.pow(t / 1.1, 1.4) * (.8 + .2 * S1(t * 60)), 1); })],
    thump: [.24, 4, 1, () => buf(.9, y => { tone_(y, 0, .3, t => 78 * ex(-t * 3), t => Math.min(1, t * 160) * ex(-t * 17), 1); hiss(y, 0, .9, t => 420 + 500 * ex(-t * 9), .7, t => Math.min(1, t * 120) * ex(-t * 7), 1.1); })],
    /* the lid of the kettle: iron on iron */
    lid: [.05, 2, 4, () => buf(.22, y => { const f = q(1450, 1750); for (const [r, v, d] of [[1, .7, 26], [1.51, 1, 34], [2.33, .6, 48], [3.62, .4, 70]]) tone_(y, 0, .22, f * r, t => ex(-t * d), v); hiss(y, 0, .01, 5000, 1, t => ex(-t * 500), 1.5); })],
    ember: [.14, 2.6, 2, () => buf(1.1, y => { tone_(y, 0, .1, t => 170 * ex(-t * 8), t => Math.min(1, t * 400) * ex(-t * 38), .6); for (let i = 0; i < 16; i++) { const a = Math.pow(q(), 1.7) * .95; hiss(y, at(a), .02, q(1600, 5600), 1.2, t => ex(-t * 260), q(.2, 1) * (1 - a * .6)); } })]
  };
  /* one kind after the other, so that the page can breathe between them */
  if (typeof AudioBuffer !== 'undefined') Object.keys(MAKE).forEach((k, i) => { W.sp['voice ' + k] = () => { W.seed(303 + i); const [v, ref, n, f] = MAKE[k]; BANK[k] = { v, ref, L: Array.from({ length: n }, () => { const y = f(), b = new AudioBuffer({ length: y.length, sampleRate: RT, numberOfChannels: 1 }); b.copyToChannel(y, 0); return b; }) }; }; });
  W.bank = BANK;
  /* the ones that fly or run take their sound along with them. v: 0 to 1 */
  W.voice = (kind, x, y, z, v) => { const B = BANK[kind]; if (!B || !VR.soundAt) return; const b = B.L[Math.random() * B.L.length | 0], r = .94 + Math.random() * .12, n = VR.soundAt(x, y, z, { v: 1, ref: B.ref * (VR.persp === 'god' ? 2.2 : 1), hold: b.duration / r + .1 }); if (!n || !n.context) return; const s = n.context.createBufferSource(), g = n.context.createGain(); s.buffer = b; s.playbackRate.value = r; g.gain.value = B.v * v; s.connect(g); g.connect(n); s.onended = () => g.disconnect(); s.start(); };
}
