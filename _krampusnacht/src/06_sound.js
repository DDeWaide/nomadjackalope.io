/* ---------- 6. Sound: recorded voices, blows, fire and music ---------- */
const Snd = {
  on: true, ctx: null, raw: null, buf: null, mus: {}, last: {}, turn: {}, live: 0,
  async load() { // decoded before the first tap, so the night starts with sound
    const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!O) return; const dec = async (src, ch, hz = 32000) => { const r = await fetch(src + VER); if (!r.ok) throw new Error(src); const a = await r.arrayBuffer(); return new Promise((ok, no) => { const p = new O(ch, 1, hz).decodeAudioData(a, ok, no); if (p && p.catch) p.catch(no); }); };
    try { this.map = await (await fetch('sfx.json' + VER)).json(); this.buf = await dec('sfx.mp3', 1); this.beds(); this.mus.calm = await dec('calm.mp3', 2, PHONE ? 24000 : 32000); this.mus.fight = await dec('fight.mp3', 2, PHONE ? 24000 : 32000); this.music(); } catch (e) { console.warn('sound', e); }
  },
  start() { // called from every tap and key press, because phones suspend audio freely
    if (!this.ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { } this.ctx = new A({ latencyHint: 'interactive' }); this.build(); this.keepAlive(); this.beds(); this.music(); }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => { }); if (this.tag && this.tag.paused && this.on) this.tag.play().catch(() => { });
  },
  keepAlive() { // a silent looping clip keeps an iPhone playing with its ring switch off
    const n = 4000, b = new Uint8Array(44 + n), w = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); }, d = new DataView(b.buffer); w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); b.fill(128, 44); let s = ''; for (const x of b) s += String.fromCharCode(x); this.tag = new Audio('data:audio/wav;base64,' + btoa(s)); this.tag.loop = true; this.tag.setAttribute('playsinline', '');
  },
  gain(v, to) { const g = this.ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; },
  build() {
    const c = this.ctx, lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 9; lim.attack.value = .003; lim.release.value = .16; lim.connect(c.destination); const low = c.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 190; low.gain.value = 3.5; low.connect(lim); const hi = c.createBiquadFilter(); hi.type = 'highshelf'; hi.frequency.value = 6500; hi.gain.value = -2; hi.connect(low);
    this.out = this.gain(1, hi); this.fx = this.gain(.95, this.out); this.bed = this.gain(.8, this.out); this.song = this.gain(.85, this.out);
    const rl = c.sampleRate * 2.2, ir = c.createBuffer(2, rl, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < rl; i++) { const t = i / rl; y += (Math.random() * 2 - 1 - y) * mix(.5, .08, t); d[i] = y * Math.pow(1 - t, 3); } } const rv = c.createConvolver(); rv.buffer = ir; rv.connect(this.gain(.7, this.out)); this.wet = this.gain(1, rv);
  },
  beds() { if (!this.ctx || !this.buf || this.fire) return; for (const k of ['fire', 'wind', 'mob']) { const [t, d] = this.map.loops[k], s = this.ctx.createBufferSource(); s.buffer = this.buf; s.loop = true; s.loopStart = t; s.loopEnd = t + d; const g = this[k] = this.gain(0, this.bed); s.connect(g); s.start(0, t + Math.random() * d * .5); } },
  music() { if (!this.ctx) return; for (const k of ['calm', 'fight']) if (this.mus[k] && !this['m_' + k]) { const [t, d] = this.map.music[k], s = this.ctx.createBufferSource(); s.buffer = this.mus[k]; s.loop = true; s.loopStart = t; s.loopEnd = t + d; const g = this['m_' + k] = this.gain(0, this.song); s.connect(g); s.start(0, t); } },
  mute(v) { this.on = !v; if (this.ctx) this.out.gain.setTargetAtTime(v ? 0 : 1, this.ctx.currentTime, .05); if (this.tag) v ? this.tag.pause() : this.tag.play().catch(() => { }); },
  // one recording. i: which take (otherwise they take turns), r: speed, x: where it is on the ground
  clip(name, o = {}) {
    if (!this.ctx || !this.buf || !this.on || this.ctx.state !== 'running') return 0; const a = this.map.clips[name]; if (!a) return 0; const n = this.ctx.currentTime; if (o.gap && n - (this.last[name] || 0) < o.gap) return 0; this.last[name] = n; if (this.live > 26 && !o.must) return 0;
    let i = o.i; if (i === undefined) { i = (this.turn[name] = ((this.turn[name] === undefined ? Math.random() * a.length | 0 : this.turn[name] + 1 + (Math.random() * Math.max(1, a.length - 1) | 0))) % a.length); } const [t, d] = a[i % a.length], s = this.ctx.createBufferSource(), r = (o.r || 1) * MR(.97, 1.03), at = n + (o.delay || 0), g = this.gain(o.v === undefined ? 1 : o.v); s.buffer = this.buf; s.playbackRate.value = r; s.connect(g); let e = g; if (this.ctx.createStereoPanner && o.x !== undefined) { const p = this.ctx.createStereoPanner(); p.pan.value = clamp((o.x - cam.x) / 9, -.75, .75); g.connect(p); e = p; } e.connect(this.fx); if (o.wet) { const w = this.gain(o.wet, this.wet); e.connect(w); } const len = Math.min(d, o.max || 99); if (o.max && o.max < d) { g.gain.setValueAtTime(g.gain.value, at + len / r - .12); g.gain.linearRampToValueAtTime(0, at + len / r); } s.start(at, t, len); this.live++; s.onended = () => { this.live--; g.disconnect(); }; return d / r;
  },
  /* Each villager keeps one voice: man or woman, old or young, one of four takes, a little higher or lower. */
  cry(f, how) {
    if (!f || !f.vox) return; const n = this.ctx ? this.ctx.currentTime : 0; if (n < (f.hush || 0)) return; const s = f.f ? 'f_' : 'm_', o = { i: f.vox.i, r: f.vox.r, x: f.x, wet: .28, v: 1.1 }; let d = 0;
    if (how === 'long') d = this.clip(s + (f.vox.old ? 'old' : 'long'), { ...o, v: 1.3, must: 1 }); else if (how === 'die') d = this.clip(s + 'die', { ...o, i: f.vox.i + 1, v: 1.2, gap: .07 }); else if (how === 'short') d = this.clip(s + 'short', { ...o, gap: .05 }); else if (how === 'yell') d = this.clip(s + 'yell', { ...o, v: .7, gap: .5 }); if (d) { f.hush = n + d * (how === 'die' ? .35 : .55); }
  },
  play(k, o = {}) {
    const v = o.v === undefined ? 1 : o.v, c = (n, q) => this.clip(n, { ...q, x: o.x });
    switch (k) {
      case 'step': if (o.wood) c('hoof', { v: .5 * v, wet: .12 }); else { c('snow', { v: .7 * v }); c('hoof', { v: .1 * v, r: .8 }); } break;
      case 'chain': c('chain', { v: .3 * v, gap: .25, max: o.n === 2 ? .5 : 1.2 }); break;
      case 'swing': c('swing', { v: .7 * v, r: .92, delay: o.delay }); break; case 'whip': c('whip', { v: .75 * v, delay: o.delay, wet: .15 }); break; case 'lash': c('lash', { v: .95 * v, delay: o.delay, wet: .15 }); break;
      case 'flesh': c('slash', { v: .75 * v, gap: .05 }); c('splat', { v: .7 * v, gap: .04 }); c('slam', { v: .4 * v, gap: .06, r: .9 }); break; case 'rip': c('rip', { v: 1 * v, gap: .06, wet: .12 }); c('splat', { v: .7, delay: .1 }); break; case 'bite': c('bite', { v: 1.05, wet: .12 }); c('splat', { v: .8, delay: .05 }); break;
      case 'thud': c('slam', { v: .7 * v, gap: .06 }); break; case 'stomp': c('stomp', { v: 1.15 * v, wet: .2, must: 1 }); c('slam', { v: .8 * v, r: .75 }); break; case 'smash': c('smash', { v: .8 * v, gap: .1, wet: .15 }); break;
      case 'knock': c('knock', { v: .8 * v, gap: .05 }) || c('slam', { v: .6 * v, gap: .05, r: 1.15 }); break; case 'crack': c('crack', { v: .85 * v, gap: .05, wet: .1 }) || c('smash', { v: .6 * v, gap: .06, r: 1.2, max: .7 }); break; case 'crump': c('crump', { v: 1 * v, gap: .05 }) || (c('snow', { v: 1.2 * v }), c('slam', { v: .5 * v, r: .7 })); break; case 'stone': c('stone', { v: .95 * v, gap: .1, wet: .1 }) || (c('stomp', { v: .5 * v, r: 1.3 }), c('smash', { v: .6 * v, r: .7 })); break;
      case 'glass': c('glass', { v: .8 * v, gap: .06, wet: .15 }) || c('smash', { v: .6 * v, gap: .06, r: 1.5, max: .5 }); break; case 'tinkle': c('tinkle', { v: .75 * v, gap: .15, wet: .2 }) || c('chain', { v: .4 * v, gap: .2, r: 1.4, max: .6 }); break; case 'timber': c('timber', { v: 1.2 * v, wet: .25, must: 1 }) || c('door', { v: 1, r: .6 }); break;
      case 'growl': c('growl', { v: .85 * v, gap: .8, wet: .2, r: .94, max: o.long ? 9 : 1.8 }); break; case 'roar': c('roar', { v: 1.25 * v, wet: .35, r: .95, must: 1 }); break; case 'grunt': c('grunt', { v: .7 * v, gap: .3, r: .92 }); break;
      case 'squeal': c('kid', { i: o.i, r: o.r, v: .68 * v, delay: o.delay, wet: .25, must: 1 }); break; case 'mmph': c('sack', { i: o.i, r: o.r, v: .75, must: 1 }); break;
      case 'hurt': c('jab', { v: .8 * v }); c('grunt', { v: .5 * v, gap: .5, r: .9 }); break; case 'door': c('door', { v: .9, wet: .15 }); break;
      case 'bell': for (let i = 0; i < (o.n || 1); i++) c('bell', { v: .95, delay: i * 2.1, wet: .3, must: 1 }); break; case 'win': this.play('roar'); this.play('bell', { n: 1 }); break; case 'lose': this.play('growl', { long: 1 }); break;
    }
  },
  tick(dt, { room, fireNear, mob, title }) {
    if (!this.ctx || this.ctx.state !== 'running') return; const n = this.ctx.currentTime; if (n < (this.tk || 0)) return; this.tk = n + .12; const to = (g, v, k = .6) => g && g.gain.setTargetAtTime(v, n, k); to(this.wind, room ? .1 : .34); to(this.fire, .12 + fireNear * (room ? .75 : .85)); to(this.mob, Math.min(.42, mob * .07)); const h = this.heat = damp(this.heat || 0, mob > 1 ? 1 : mob ? .55 : 0, mob ? 3 : .5, .12); to(this.m_calm, mix(1, .0, h) * (title ? 1 : .85), .5); to(this.m_fight, h * .95, .4); to(this.song, G.slow > 0 ? .5 : .85, .15);
  }
};
