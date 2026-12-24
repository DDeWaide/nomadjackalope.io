/* ---------- 6. Sound: recorded voice, orchestra and effects, with bells he rings himself ---------- */
const CLIPS = {"voice":{"v0_0":[0.1,0.839],"v0_1":[1.059,3.012],"v0_2":[4.191,2.845],"v0_3":[7.156,3.452],"v0_4":[10.727,1.842],"v0_5":[12.69,2.429],"v0_6":[15.238,1.83],"v0_7":[17.188,2.176],"v0_8":[19.484,0.784],"v0_9":[20.388,1.266],"v0_10":[21.773,5.415],"v0_11":[27.309,1.509],"v1_0":[28.938,0.842],"v1_1":[29.899,3.501],"v1_2":[33.52,3.122],"v1_3":[36.762,3.007],"v1_4":[39.889,2.051],"v1_5":[42.059,3.314],"v1_6":[45.493,2.978],"v1_7":[48.591,2.949],"v1_8":[51.66,2.947],"v1_9":[54.727,2.683],"v2_0":[57.53,6.888],"v2_1":[64.538,5.21],"v2_2":[69.868,3.692],"v2_3":[73.679,4.133],"v2_4":[77.932,3.542],"v2_5":[81.594,2.876],"v2_6":[84.59,3.575],"v2_7":[88.285,5.152],"v2_8":[93.557,3.538],"v3_0":[97.214,4.55],"v3_1":[101.884,4.016],"v3_2":[106.02,2.991],"v3_3":[109.131,3.882],"v3_4":[113.133,3.662],"v3_5":[116.915,3.023],"v3_6":[120.058,3.188],"v3_7":[123.366,3.152],"v3_8":[126.638,2.965],"v3_9":[129.723,2.984],"vg_0":[132.827,0.58],"vg_1":[133.526,1.123],"vg_2":[134.769,2.495],"vg_3":[137.384,1.66],"vg_4":[139.164,1.725],"vg_5":[141.009,1.949],"v4_0":[143.079,2.568],"v4_1":[145.766,2.407],"v4_2":[148.293,1.796],"v4_3":[150.209,1.868],"v4_4":[152.197,2.039],"v4_5":[154.356,3.815],"v4_6":[158.292,2.905],"v4_7":[161.316,3.053],"v4_8":[164.489,3.695],"v4_9":[168.304,2.813],"v4_10":[171.237,2.986],"v4_11":[174.343,2.992],"v4_12":[177.455,3.52],"v4_13":[181.095,1.844],"v4_14":[183.059,2.485],"v4_15":[185.664,7.774]},"sfx":{"chop_0":[0.1,0.95],"chop_1":[1.17,0.95],"chop_2":[2.24,0.95],"chop_3":[3.31,1.036],"chop_4":[4.466,1.036],"chop_5":[5.621,1.036],"leaf_0":[6.777,0.46],"leaf_1":[7.357,0.46],"leaf_2":[7.937,0.46],"leaf_3":[8.517,0.46],"leaf_4":[9.097,0.46],"leaf_5":[9.677,0.46],"leaf_6":[10.257,0.46],"snow_0":[10.837,0.5],"snow_1":[11.457,0.5],"snow_2":[12.077,0.5],"snow_3":[12.697,0.5],"snow_4":[13.317,0.5],"snow_5":[13.937,0.5],"snow_6":[14.557,0.5],"bell_0":[15.177,0.85],"bell_1":[16.147,0.85],"bell_2":[17.117,0.85],"bell_3":[18.087,0.85],"bell_4":[19.057,0.85],"log_0":[20.027,0.5],"log_1":[20.647,0.5],"log_2":[21.267,0.34],"log_3":[21.727,0.34],"log_4":[22.187,0.34],"log_5":[22.647,0.34],"crack_0":[23.107,0.95],"crack_1":[24.177,0.95],"crack_2":[25.247,0.95],"fall_0":[26.317,3.18],"fall_1":[29.617,3.18],"pop_0":[32.917,1.68],"grunt_0":[34.717,1.4],"drop_0":[36.237,0.95],"thump_0":[37.307,0.5],"ding_0":[37.927,2.12],"squirrel_0":[40.167,0.85],"owl_0":[41.137,0.85],"got_0":[42.307,1.75],"gift_0":[44.537,1.09],"glass_0":[46.507,1.24],"chim_0":[48.167,1.966],"munch_0":[50.772,1.762],"shimmer_0":[52.654,2.387],"shimmer_1":[55.161,2.061],"bolt_0":[58.002,2.748],"rope_0":[61.231,0.825],"hammer_0":[62.176,2.532],"reward_0":[64.827,1.879],"reward_1":[66.826,1.594],"bonk_0":[68.541,0.471],"riser_0":[69.131,6.218],"church_0":[75.469,5.315],"stage_1":[80.905,3.829],"stage_2":[84.854,3.545],"stage_3":[88.519,3.667],"stage_4":[92.306,5.449]},"beds":{"autumn":[0.22,19.3],"winter":[20.12,17.3],"fire":[38.02,11.3],"wind":[49.92,11.3],"sled":[61.82,5.3],"sneak":[67.72,9.3]}};
/* His lines, in five clear stages: 0 a grumbling woodsman who never laughs, 1 merry, 2 maniacal, 3 the first ho ho hos, 4 Father Christmas. */
const LINES = {
  idle: [['v0_0', 'v0_1', 'v0_2', 'v0_3', 'v0_0'], ['v1_0', 'v1_2', 'v1_3', 'v1_8', 'v1_9'], ['v2_0', 'v2_1', 'v2_4', 'v2_7', 'v2_3'], ['v3_1', 'v3_2', 'v3_3', 'v3_0'], ['v4_0', 'v4_1', 'v4_2', 'v4_9', 'v4_14']],
  first: [['v0_5'], ['v1_4'], ['v2_6'], ['v3_6'], ['v4_2']],
  found: [['v0_4', 'v0_5', 'v0_0'], ['v1_4', 'v1_0'], ['v2_6', 'v2_0'], ['v3_6', 'v3_2'], ['v4_2', 'v4_3']],
  spy: [['v0_4'], ['v1_6'], ['v2_8', 'v2_2'], ['v3_8'], ['v4_0']],
  eat: [['v1_1'], ['v1_1', 'v1_8', 'v1_3', 'v1_2'], ['v2_2', 'v2_4', 'v2_1', 'v2_7'], ['v3_8', 'v3_3'], ['v4_0']],
  smell: [['v0_10']],
  timber: [['v0_6'], ['v1_5'], ['v2_5'], ['v3_5'], ['v4_7']],
  chain: [['v0_5'], ['v1_2'], ['v2_1', 'v2_7'], ['v3_3'], ['v4_9']],
  home: [['v0_9', 'v0_3'], ['v1_9', 'v1_0'], ['v2_6'], ['v3_2'], ['v4_3']],
  creep: [['v0_7'], ['v1_6'], ['v2_8', 'v2_3'], ['v3_9'], ['v4_12']],
  got: [['v0_8'], ['v1_7'], ['v2_6', 'v2_8'], ['v3_7'], ['v4_4']],
  lost: [['v0_11'], ['v0_11'], ['v2_3'], ['v3_0'], ['v4_9']],
  ride: [['v0_0'], ['v1_2'], ['v2_1'], ['v3_3'], ['v4_13']],
  // the moment he steps up a stage
  up1: [['v1_2']], up2: [['v2_0']], up3: [['v3_0']], up4: [['v4_5']], beard: [['v3_4']],
  fly: [['v4_6']], off: [['v4_7']], drop: [['v4_8', 'v4_11', 'v4_12']], bull: [['v4_10', 'v4_11', 'v4_2']], whee: [['v4_13', 'v4_7']], merry: [['v4_5']], last: [['v4_15']]
};
/* The music is seven old carols, arranged and recorded for the game (see _fliegenpilz/carols on the site's repo).
   end: where it loops, in seconds. ch: the chord from each moment on, so that every bell in the game can ring in tune with it. */
const CUES = [ // one for each stage, then the flight and the end
  { f: 'c0', g: 1.55, end: 65.455, name: 'O Tannenbaum', ch: '0.34:059 3.75:0269 4.43:27a 5.8:047a 7.16:059 11.93:0269 12.61:27a 13.98:047a 15.34:059 17.39:25a 18.07:059 18.75:047a 22.84:059 28.3:0269 28.98:27a 30.34:047a 31.7:059 36.48:0269 37.16:27a 38.52:047a 39.89:059 44.66:0269 45.34:27a 46.7:047a 48.07:059 50.11:25a 50.8:059 51.48:047a 55.57:059 61.02:0269 61.7:27a 63.07:047a 64.43:059' },
  { f: 'c1', g: 1.4, end: 65.455, name: 'Deck the Halls', ch: '0:059 2.73:047a 3.41:059 4.43:047a 4.77:059 8.18:047a 8.86:059 9.89:047a 10.23:059 10.91:047a 12.27:059 13.3:047 13.64:257b 13.98:047 14.32:257b 14.66:059 15:047 15.34:257b 15.68:047 16.36:059 19.09:25a 19.77:059 20.28:047a 20.45:059 20.8:047a 21.14:059 24.55:047a 25.23:059 26.25:047a 26.59:059 30:047a 30.68:059 31.7:047a 32.05:059 32.73:047a 34.09:059 35.11:047 35.45:257b 35.8:047 36.14:257b 36.48:059 36.82:047 37.16:257b 37.5:047 38.18:059 40.91:25a 41.59:059 42.1:047a 42.27:059 42.61:047a 42.95:059 46.36:047a 47.05:059 48.07:047a 48.41:059 51.82:047a 52.5:059 53.52:047a 53.86:059 54.55:047a 55.91:059 56.93:047 57.27:257b 57.61:047 57.95:257b 58.3:059 58.64:047 58.98:257b 59.32:047 60:059 62.73:25a 63.41:059 63.92:047a 64.09:059 64.43:047a 64.77:059' },
  { f: 'c2', g: 1.45, end: 63.297, name: 'Carol of the Bells', ch: '0:27a 9.89:37a 10.88:0269 11.87:27a 13.85:37a 14.84:0269 15.82:37a 16.81:25a 17.8:037 18.79:27a 19.78:37a 20.77:25a 21.76:037 22.75:27a 24.73:037 25.71:0269 26.7:27a 28.68:037 29.67:0269 30.66:27a 33.63:37a 34.62:0269 35.6:27a 37.58:37a 38.57:0269 39.56:37a 40.55:25a 41.54:037 42.53:27a 44.51:037 45.49:0269 46.48:27a 47.47:0269 51.43:27a 57.36:37a 58.35:0269 59.34:27a' },
  { f: 'c3', g: 1.4, end: 79.024, name: 'We Wish You a Merry Christmas', ch: '0.37:059 1.46:25a 2.56:257b 3.66:047 4.76:1479 5.85:259 6.95:25a 7.32:27a 7.68:047a 8.05:059 10.24:047 11.34:257b 12.44:047 13.54:059 14.63:047 15.73:25a 16.1:27a 16.46:047a 16.83:059 19.02:25a 20.12:257b 21.22:047 22.32:1479 23.41:259 24.51:25a 24.88:27a 25.24:047a 25.61:059 27.8:25a 28.9:257b 30:047 31.1:1479 32.2:259 33.29:25a 33.66:27a 34.02:047a 34.39:059 36.59:047 37.68:257b 38.78:047 39.88:059 40.98:047 42.07:25a 42.44:27a 42.8:047a 43.17:059 45.37:25a 46.46:257b 47.56:047 48.66:1479 49.76:259 50.85:25a 51.22:27a 51.59:047a 51.95:059 54.15:25a 55.24:257b 56.34:047 57.44:1479 58.54:259 59.63:25a 60:27a 60.37:047a 60.73:059 62.93:047 64.02:257b 65.12:047 66.22:059 67.32:047 68.41:25a 68.78:27a 69.15:047a 69.51:059 71.71:25a 72.8:257b 73.9:047 75:1479 76.1:259 77.2:25a 77.56:27a 77.93:047a 78.29:059' },
  { f: 'c4', g: 1.4, end: 75.294, name: 'Jingle Bells', ch: '0:27b 3.53:047 4.71:049 5.88:0269 8.24:27b 12.94:047 14.12:049 15.29:269 16.47:0269 17.65:27b 18.24:0269 18.82:27b 22.35:257b 23.53:047 24.71:27b 25.88:1479 27.06:0269 28.24:27b 31.76:257b 32.94:047 34.12:27b 35.29:0269 36.47:27b 41.18:047 42.35:049 43.53:0269 45.88:27b 50.59:047 51.76:049 52.94:269 54.12:0269 55.29:27b 55.88:0269 56.47:27b 60:257b 61.18:047 62.35:27b 63.53:1479 64.71:0269 65.88:27b 69.41:257b 70.59:047 71.76:27b 72.94:0269 74.12:27b' },
  { f: 'c5', g: 1.5, end: 114.127, name: 'Joy to the World, Angels We Have Heard on High, Jingle Bells', ch: '0:269 1.81:27b 2.07:269 2.59:1479 3.1:269 4.14:27b 5.17:149 6.21:269 13.45:1479 15.52:269 16.29:27b 16.55:269 17.33:47b 17.59:269 18.1:1479 18.62:269 22.5:27b 22.76:269 23.28:1479 23.79:269 24.83:27b 25.86:149 26.9:269 34.14:1479 36.21:269 36.98:27b 37.24:269 38.02:47b 38.28:269 38.79:1479 39.31:269 41.38:059 43.12:047a 43.99:059 45.29:047 45.73:059 47.03:047a 47.47:059 50.07:047a 50.94:059 52.25:047 52.68:059 53.99:047a 54.42:059 56.16:0269 57.03:27a 57.9:047a 58.77:059 59.64:25a 60.51:047 62.25:059 62.68:047 63.12:059 63.55:25a 63.99:059 64.86:047a 65.73:059 66.6:0269 67.47:27a 68.34:047a 69.21:059 70.07:25a 70.94:047 72.68:059 73.12:047 73.55:059 73.99:25a 74.42:059 75.29:047a 76.16:059 77.9:27b 81.3:257b 82.43:047 83.56:27b 84.69:1479 85.83:0269 86.96:27b 90.35:257b 91.49:047 92.62:27b 93.75:0269 94.88:27b 96.01:149 99.41:1479 100.54:269 101.67:149 102.81:369b 103.94:248b 105.07:149 108.47:1479 109.6:269 110.73:149 111.86:248b 113:149' },
  { f: 'c6', g: 1.5, end: 93.913, name: 'Silent Night', ch: '0:047 7.83:257b 11.74:047 15.65:059 19.57:047 23.48:059 27.39:047 31.3:257b 35.22:047 41.09:257b 43.04:047 54.78:257b 58.7:047 62.61:059 66.52:047 70.43:059 74.35:047 78.26:257b 82.17:047 88.04:257b 90:047' }
];
for (const q of CUES) q.ch = q.ch.split(' ').map(w => { const [t, p] = w.split(':'); return [+t, [...p].map(c => parseInt(c, 16))]; });
const Snd = {
  on: true, ctx: null, raw: {}, buf: {}, cur: -1, voices: [], recent: [], mouthV: 0, notes: { deck: 0, jingle: 0, joy: 0 }, began: 0,
  fetch(n) { return this.raw[n] || (this.raw[n] = fetch('a/' + ({ voice: 'voice3', sfx: 'sfx3', beds: 'beds3' }[n] || n) + '.mp3').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(() => null)); },
  preload() { for (const n of ['sfx', 'voice', 'c0', 'beds']) this.fetch(n); },
  async load(n) { if (this.buf[n] !== undefined || !this.ctx) return this.buf[n]; this.buf[n] = null; const a = await this.fetch(n); if (!a) { delete this.buf[n]; delete this.raw[n]; return; } try { this.buf[n] = await new Promise((ok, no) => { const p = this.ctx.decodeAudioData(a.slice(0), ok, no); if (p && p.catch) p.catch(no); }); } catch (e) { delete this.buf[n]; } delete this.raw[n]; return this.buf[n]; },
  start() { // called from every tap and key press, because phones suspend audio freely
    if (!this.ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { } this.ctx = new A(); this.build(); this.keepAlive(); }
    if (this.ctx.state !== 'running' && G.mode !== 'pause') this.ctx.resume().catch(() => { }); if (this.tag && this.tag.paused && this.on) this.tag.play().catch(() => { });
  },
  keepAlive() { // a silent looping clip keeps an iPhone playing with its ring switch off
    const n = 4000, b = new Uint8Array(44 + n), w = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); }, d = new DataView(b.buffer);
    w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); b.fill(128, 44);
    let s = ''; for (const x of b) s += String.fromCharCode(x); this.tag = new Audio('data:audio/wav;base64,' + btoa(s)); this.tag.loop = true; this.tag.setAttribute('playsinline', '');
  },
  link(...a) { for (let i = 1; i < a.length; i++) a[i - 1].connect(a[i]); return a[0]; },
  gain(v) { const n = this.ctx.createGain(); n.gain.value = v; return n; },
  build() {
    const c = this.ctx, g = v => this.gain(v), link = this.link, lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 9; lim.attack.value = .004; lim.release.value = .18;
    this.out = g(this.on ? .95 : 0); link(this.out, lim, c.destination); this.duck = g(1); this.mus = g(.86); link(this.mus, this.duck, this.out); this.fx = g(.8); this.fx.connect(this.out); this.bed = g(1); this.bed.connect(this.out); this.vox = g(1.25); this.vox.connect(this.out);
    this.an = c.createAnalyser(); this.an.fftSize = 512; this.wave = new Float32Array(512); this.vox.connect(this.an);
    // a hall for the bells and the voice, and echoes that grow with the trip
    const rl = c.sampleRate * 2.6 | 0, ir = c.createBuffer(2, rl, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < rl; i++) { const t = i / rl; y += (Math.random() * 2 - 1 - y) * mix(.6, .12, t); d[i] = y * Math.pow(1 - t, 2.8); } }
    const rev = c.createConvolver(); rev.buffer = ir; this.wet = g(1); link(this.wet, rev, g(.5), this.out); this.vw = g(.12); link(this.vox, this.vw, this.wet);
    const dl = c.createDelay(1), fb = g(.44), lp = c.createBiquadFilter(); dl.delayTime.value = .29; lp.type = 'lowpass'; lp.frequency.value = 2400; this.echo = g(0); link(this.echo, dl, lp, fb, dl); lp.connect(this.out); lp.connect(this.wet); this.vox.connect(this.echo); this.fx.connect(this.echo);
    this.wob = c.createOscillator(); this.wobG = g(0); this.wob.frequency.value = .31; this.wob.connect(this.wobG); this.wob.start(); this.beds = {};
    this.load('sfx').then(() => this.load('voice')).then(() => this.load('beds')).then(b => { if (b) for (const k in CLIPS.beds) { const s = c.createBufferSource(), a = g(0), [t, d] = CLIPS.beds[k]; s.buffer = b; s.loop = true; s.loopStart = t; s.loopEnd = t + d; link(s, a, this.bed); s.start(0, t); this.beds[k] = a; } }); this.load('c0').then(() => this.load('c1'));
  },
  mute(v) { this.on = !v; if (this.ctx) this.out.gain.setTargetAtTime(v ? 0 : .95, this.ctx.currentTime, .05); if (this.tag) v ? this.tag.pause() : this.tag.play().catch(() => { }); },
  live() { return this.ctx && this.on && this.ctx.state === 'running'; },

  /* one slice of a sprite. o: v level, rate, wet, delay, to */
  clip(bank, k, o = {}) { const b = this.buf[bank], m = CLIPS[bank][k]; if (!b || !m || !this.live()) return null; const c = this.ctx, s = c.createBufferSource(), a = this.gain(o.v === undefined ? 1 : o.v), t = c.currentTime + (o.delay || 0), r = o.rate || 1; s.buffer = b; s.playbackRate.value = r; if (this.pan && bank === 'sfx' && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = this.pan; this.link(s, a, p, this.fx); } else this.link(s, a, o.to || this.fx); if (o.wet) this.link(a, this.gain(o.wet), this.wet); s.start(t, m[0], m[1]); return { s, a, d: m[1] / r }; },
  any(k, o = {}) { const n = CLIPS.sfx[k + '_1'] ? Object.keys(CLIPS.sfx).filter(q => q.startsWith(k + '_')).length : 1; let i = Math.random() * n | 0; if (n > 1 && i === this['z' + k]) i = (i + 1) % n; this['z' + k] = i; return this.clip('sfx', k + '_' + i, { ...o, rate: (o.rate || 1) * MR(.94, 1.06) }); },

  /* He speaks one line at a time. force: 2 cuts in, 1 waits for nothing but a line already running. */
  say(kind, force = 0) {
    if (!this.live() || !this.buf.voice) return 0; const now = this.ctx.currentTime, st = stage(), A = LINES[kind];
    if (this.line && now < this.line.end) { if (force < 2) return 0; this.line.a.gain.setTargetAtTime(0, now, .03); } else if (!force && now < (this.quiet || 0)) return 0;
    const all = A[Math.min(st, A.length - 1)]; let L = all.filter(k => !this.recent.includes(k)); if (!L.length) { L = all; if (!force && L.length < 3) return 0; } const k = mpick(L); this.recent.push(k); if (this.recent.length > 5) this.recent.shift();
    const q = this.clip('voice', k, { to: this.vox, v: [1.35, 1.2, 1.12, 1.05, 1.05][st], rate: st === 2 ? MR(.97, 1.04) : 1 }); if (!q) return 0; this.line = { a: q.a, end: now + q.d }; this.quiet = now + q.d + (G.mode === 'fly' ? 2.2 : 3.6); this.duck.gain.setTargetAtTime(.58, now, .08); this.duck.gain.setTargetAtTime(1, now + q.d - .15, .45); return q.d;
  },
  mouth() { if (!this.an || !this.line || this.ctx.currentTime > this.line.end) return 0; this.an.getFloatTimeDomainData(this.wave); let s = 0; for (let i = 0; i < 512; i += 2) s += this.wave[i] * this.wave[i]; return clamp(Math.sqrt(s / 256) * 5.5); },

  /* a bell, on the next note up of the chord the orchestra is playing just then */
  ring(name, o = {}) {
    const q = CUES[this.cur < 0 ? 0 : this.cur], at = this.cur < 0 ? 0 : (this.ctx.currentTime + (o.delay || 0) - this.began) % q.end; let c = q.ch[0][1]; for (const [t, p] of q.ch) if (t <= at + .03) c = p; else break;
    const L = c.map(p => (p + 10) % 12).sort((a, b) => a - b), i = this.notes[name]++ % (L.length + 2); this.bell(L[i % L.length] + (i >= L.length ? 12 : 0), o);
  },
  bell(n, o = {}) { const hz = 293.66 * Math.pow(2, n / 12) * (o.oct === undefined ? 2 : o.oct); return this.clip('sfx', 'ding_0', { v: .55 * (o.v || 1), rate: hz / 1087, wet: .7, delay: o.delay }); },

  /* change cue. The two overlap, and a shimmer usually covers the join. */
  cue(i, fade = 2.6) {
    if (!this.ctx || this.cur === i) return; const q = CUES[i], b = this.buf[q.f]; if (!b) { this.load(q.f); return; } const t = this.ctx.currentTime; for (const v of this.voices) { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, fade / 3); v.s.stop(t + fade * 1.8); } this.voices = []; this.cur = i; this.play1(i, t + .02, fade * .35); if (CUES[i + 1]) this.load(CUES[i + 1].f); if (i > 1) for (const p of CUES.slice(0, i - 1)) if (p.f !== q.f && this.buf[p.f]) delete this.buf[p.f];
  },
  play1(i, at, fade) { // at: the moment it starts. A loop is set going a little early, so it lands on the beat
    const q = CUES[i], c = this.ctx, s = c.createBufferSource(), g = this.gain(0); s.buffer = this.buf[q.f]; if (s.detune) this.wobG.connect(s.detune); this.link(s, g, this.mus); g.gain.setValueAtTime(fade ? .0001 : q.g, at); if (fade) g.gain.linearRampToValueAtTime(q.g, at + fade); s.start(at); this.voices.push({ s, g }); if (this.voices.length > 2) this.voices.shift(); this.began = at; this.nextT = at + q.end;
  },

  last: {}, ok(k, gap) { const n = this.ctx.currentTime; if (n - (this.last[k] || -9) < gap) return false; this.last[k] = n; return true; },
  play(k, o = {}) { this.pan = o.x === undefined ? 0 : clamp((o.x - K.x) / 10, -.7, .7); this.sfx(k, o); this.pan = 0; },   // heard from where it happens
  sfx(k, o) {
    if (!this.live() || !this.buf.sfx) return; const v = o.v === undefined ? 1 : o.v, d = o.delay || 0;
    switch (k) {
      case 'step': { const s = o.snow || 0; if (s < .75) this.any('leaf', { v: .25 * v * (1 - s * .9) }); if (s > .2) this.any('snow', { v: .55 * v * Math.min(1, s * 1.3) }); break; }
      case 'splash': this.any('thump', { v: .3, rate: 1.8 }); this.any('leaf', { v: .3, rate: 1.4 }); break;
      case 'swing': this.clip('sfx', 'rope_0', { v: .3 * v, rate: 1.9 }); break;
      case 'chop': this.any('chop', { v: .95 * v, wet: .1 }); if (!(this.line && this.ctx.currentTime < this.line.end) && Math.random() < .62) this.clip('voice', mpick(['vg_0', 'vg_2', 'vg_3', 'vg_4']), { to: this.vox, v: .5, rate: MR(.95, 1.06) }); break;
      case 'crack': this.any('crack', { v: .75 * v, wet: .18 }); break;
      case 'creak': this.any('fall', { v: 1.05 * v, wet: .12, rate: 1 }); break;   // cut so the crash comes as it lands
      case 'crash': this.any('thump', { v: .8, rate: .55 }); this.any('leaf', { v: .5, rate: .6 }); break;
      case 'log': if (!this.ok(k, .045)) return; this.any('log', { v: .5 * v, rate: 1 + ((o.n || 0) % 8) * .035 }); break;
      case 'pop': this.clip('sfx', 'pop_0', { v: .8 * v, wet: .2, rate: o.rate || MR(.92, 1.12) }); break;
      case 'pick': this.clip('sfx', 'pop_0', { v: .5, rate: 1.7 }); break;
      case 'munch': if (o.i === 1) this.clip('sfx', 'munch_0', { v: .85 }); break;
      case 'shimmer': this.any('shimmer', { v: .75 * v, wet: .3 }); break;
      case 'bells': if (!this.ok(k, .09)) return; this.any('bell', { v: Math.min(.7, .22 + (o.n || 3) * .05) * v, delay: d }); break;
      case 'grunt': this.clip('sfx', 'grunt_0', { v: .4 * v, rate: MR(.9, 1.1) }); break;
      case 'snort': this.any('grunt', { v: .7, rate: 1.35 }); this.clip('sfx', 'bolt_0', { v: 1.25 }); break; case 'got': this.clip('sfx', 'got_0', { v: .8, wet: .1 }); break; case 'gift': this.clip('sfx', 'gift_0', { v: .85 }); break; case 'glass': this.clip('sfx', 'glass_0', { v: .8, wet: .3 }); break;
      case 'hooves': this.clip('sfx', 'bolt_0', { v: .55 * v, rate: 1.05, delay: d }); break;
      case 'rope': this.clip('sfx', 'rope_0', { v: .75 }); break;
      case 'hammer': this.clip('sfx', 'hammer_0', { v: .75, delay: d }); break;
      case 'born': this.any('reward', { v: .6, wet: .3 }); this.play('bells', { n: 6 }); break; case 'stage': this.clip('sfx', 'stage_' + o.i, { v: .95, wet: .25 }); for (const q of this.voices) q.g.gain.setTargetAtTime(0, this.ctx.currentTime, .3); this.hold = this.ctx.currentTime + 2.6; break;   // the old piece dies away, the swell plays alone, then the new one begins
      case 'find': this.any('reward', { v: .5, wet: .3, rate: 1.12 }); break;
      case 'drop': this.clip('sfx', 'drop_0', { v: .42, rate: MR(1.1, 1.35) }); break;
      case 'chime': this.clip('sfx', 'chim_0', { v: .7, wet: .15 }); for (let i = 0; i < 3; i++) this.ring('jingle', { v: 1.05, delay: .1 + i * .2 }); break;   // each chimney rings the next three notes of the carol
      case 'miss': this.any('thump', { v: .8 }); break;
      case 'clonk': this.clip('sfx', 'bonk_0', { v: 1 }); this.play('bells', { n: 8 }); break;
      case 'riser': this.clip('sfx', 'riser_0', { v: .95, delay: .3 }); break;
      case 'squirrel': this.clip('sfx', 'squirrel_0', { v: .3, rate: 1.1 }); break; case 'owl': this.clip('sfx', 'owl_0', { v: .22, wet: .4 }); break;
      case 'bigbell': this.clip('sfx', 'church_0', { v: .7 * v, wet: .2 }); break;
    }
  },
  /* the running mix. s: trip, fly, winter, fire, sled, title */
  tick(dt, s) {
    if (!this.live()) return; const t = this.ctx.currentTime, set = (p, v, k = .5) => p.setTargetAtTime(v, t, k), x = s.trip, B = this.beds;
    if (B.autumn) { set(B.autumn.gain, .32 * (1 - s.fly) * sstep(.55, .15, s.winter)); set(B.winter.gain, .4 * (1 - s.fly) * sstep(.2, .7, s.winter)); set(B.fire.gain, .55 * s.fire); set(B.wind.gain, s.fly * (.32 + (s.rush || 0) * .5), .25); set(B.sled.gain, .5 * (s.sled || 0), .08); }
    if (B.sneak) { set(B.sneak.gain, s.sneak ? .95 : 0, s.sneak ? .5 : .35); set(this.mus.gain, s.sneak ? .42 : .86, .5); } set(this.echo.gain, .05 + x * x * .26); this.wobG.gain.value = x * x * (s.fly ? 3 : 7) + (s.stage === 'play' && stage() === 2 ? 9 : 0);   // only the maniac hears it bend set(this.vw.gain, .1 + x * .25);
    const want = s.stage === 'fly' ? 5 : s.stage === 'end' ? 6 : s.stage === 'launch' ? -1 : s.stage === 'title' ? 0 : stage();
    if (want < 0) { this.load('c5'); this.load('c6'); if (this.cur >= 0 && this.cur < 5) { for (const v of this.voices) v.g.gain.setTargetAtTime(0, t, 1.2); this.voices = []; this.cur = -1; } } else if (want !== this.cur && t > (this.hold || 0)) this.cue(want, want >= 5 ? 1.2 : 1.8);
    if (this.cur >= 0 && t > this.nextT - .25 && t > (this.hold || 0)) this.play1(this.cur, Math.max(t + .005, this.nextT), 0);
    const m = this.mouth(); this.mouthV = m > this.mouthV ? m : Math.max(m, this.mouthV - dt * 7); if (s.fly < .5 && x < .5 && s.winter > .35) { this.owlT = (this.owlT || 20) - dt; if (this.owlT < 0) { this.owlT = MR(24, 50); this.play('owl'); } }
  }
};
