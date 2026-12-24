// ---------------------------------------------------------------------------
// Sound: recorded music, effects, room tone and voices on WebAudio. The files are
// listed in the manifest (10_songs.js, written by audio/build_audio.py) and fetched
// when first wanted. Nothing in here may throw or hold a scene up: when a file or
// the whole audio system is missing, the game plays on in silence.
//
//   playSong(name, onEnd)          cross-fades. ident, clear and crawl play once, then call onEnd
//   stopSong(tape)                 fades out; stopSong(true) winds down like a dying tape deck
//   sfx(name, {vol, rate, pan})    one effect. Loops (belt, radio, scan, alarm, lift_run): call it again
//                                  and again while it should sound; it fades by itself when you stop.
//                                  sfxStop(name) ends one at once
//   say(id), sayStop()             a voice line of this episode; the music steps back for it
//   ambience(name | null)          room tone, and how much the place echoes
//   needAudio(names)               fetch ahead: songs by name, 'amb_lab', 'vo_ep6', 'sfx'
//   Sound.rate, Sound.lowpass(on)  the tape speed; the muffled pause screen
// ---------------------------------------------------------------------------
const Sound = {
  ctx: null, muted: false, silent: null,                       // silent: the empty looping clip that keeps an iPhone listening
  master: null, music: null, amb: null, sfx: null, ui: null, vox: null,        // busses
  duck: null, punch: null, filter: null, wet: null, hall: null, irs: null,
  song: null, songName: '', speed: 1, low: false, ambName: null, bed: null, voice: null, shift: {},
  get rate() { return this.speed; },
  set rate(v) {                                                // glides, so the tape speeds up instead of jumping
    if (!(v > 0) || v === this.speed) return;
    this.speed = v;
    const s = this.song;
    if (s && s.src && this.ctx) { try { s.src.playbackRate.setTargetAtTime(v, this.ctx.currentTime, 0.11); } catch (err) { /* keep the old speed */ } }
  },
  lowpass(on) {
    on = !!on;
    if (on === this.low) return;
    this.low = on;
    if (!this.filter) return;
    const t = this.ctx.currentTime;
    this.filter.frequency.setTargetAtTime(on ? 380 : 20000, t, on ? 0.07 : 0.16);
    this.filter.Q.setTargetAtTime(on ? 1.1 : 0.0001, t, 0.1);
  },
};
const AU_LEVEL = { master: 0.92, music: 0.95, amb: 1, sfx: 1.3, vox: 1.25 };
const AU_KEEP = 3;                          // long tracks kept decoded (one is about 15 MB of memory)
// Scenes may ask for a mood that shares its tune with another, or use a name from the first engine.
const AU_OLD = { select: 'desk', results: 'wall', title: 'ident', board: 'wall', street: 'ep1', lab: 'ep1', farm: 'ep2', plant: 'ep2', docket: 'desk', deduce: 'desk', market: 'feed', breach: 'servers', boss2: 'boss' };

function iosLike() {
  const ua = navigator.userAgent || '';
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}
function silentWavUrl() {                         // half a second of nothing, as a tiny WAV
  const rate = 8000, n = 4000;
  const buf = new ArrayBuffer(44 + n), v = new DataView(buf);
  const w = (o, str) => { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate, true);
  v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
  const u8 = new Uint8Array(buf);
  for (let i = 0; i < n; i++) u8[44 + i] = 128;
  let bin = '';
  for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
  return 'data:audio/wav;base64,' + btoa(bin);
}
// iPhones mute web audio while the ring switch is on silent. Ask for a media-style
// audio session; where that is not offered, a looping silent clip does the same job.
function wantPlayback() {
  // Inside an embedded page the audio-session request can be quietly ignored, so on
  // iPhones the silent clip always runs too. Without it the ring switch mutes the game.
  try {
    if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback';
  } catch (err) { /* the clip covers it */ }
  if (!iosLike() || Sound.muted) return;
  try {
    if (!Sound.silent) {
      const el = new Audio(silentWavUrl());
      el.loop = true; el.preload = 'auto'; el.volume = 1; el.setAttribute('playsinline', ''); el.setAttribute('x-webkit-airplay', 'deny');
      try { el.disableRemotePlayback = true; } catch (err) { /* older browsers */ }
      Sound.silent = el;
    }
    if (Sound.silent.paused) { const p = Sound.silent.play(); if (p && p.catch) p.catch(() => {}); }
  } catch (err) { /* nothing more to try */ }
}

function buildAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    Sound.ctx = new AC();
    auGraph(Sound.ctx, Sound.ctx.destination);
    Sound.ctx.onstatechange = auWake;
    // A hidden tab goes quiet, music included, and picks up where it left off.
    document.addEventListener('visibilitychange', () => {
      const c = Sound.ctx;
      try {
        const p = document.hidden ? (c.state === 'running' ? c.suspend() : null) : c.resume();
        if (p && p.catch) p.catch(() => {});
      } catch (err) { /* the next tap wakes it */ }
    });
  } catch (err) { Sound.ctx = null; return; }
  auWake();
}
// Safe to call on every tap and key press: it builds the sound system once, then keeps
// trying to wake it until the browser lets it run (it can also be put back to
// sleep by a phone call or a tab switch).
function audioInit() {
  wantPlayback();
  if (!Sound.ctx) buildAudio();
  const ctx = Sound.ctx;
  if (!ctx || ctx.state === 'running') return;
  try {
    if (ctx.state === 'interrupted' || ctx.state === 'suspended') { /* a phone call or the lock screen paused it */ }
    const p = ctx.resume();
    if (p && p.catch) p.catch(() => {});
    const b = ctx.createBuffer(1, 1, ctx.sampleRate), src = ctx.createBufferSource();
    src.buffer = b; src.connect(ctx.destination); src.start(0);     // older iPhones only wake for a sound started inside the tap
  } catch (err) { /* try again on the next tap */ }
}
function soundLive() { return !!(Sound.ctx && Sound.ctx.state === 'running'); }
function setMuted(m) {
  Sound.muted = m;
  if (Sound.master) Sound.master.gain.value = m ? 0 : AU_LEVEL.master;
  if (m && Sound.silent) Sound.silent.pause();
}

// ---- the mixing desk ---------------------------------------------------------
function auGain(ctx, v, to) { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
function auSquash(ctx, thr, ratio, knee, att, rel, extra, to) {
  const c = ctx.createDynamicsCompressor();
  c.threshold.value = thr; c.ratio.value = ratio; c.knee.value = knee; c.attack.value = att; c.release.value = rel;
  c.connect(auGain(ctx, Math.pow(10, -extra / 20), to));       // browsers add make-up gain of their own (extra, measured): take it out again
  return c;
}
// The echo of a room, grown from noise: one small tiled room, one long hall.
function auImpulse(ctx, secs, bright) {
  const n = Math.round(ctx.sampleRate * secs), ir = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let s = ch ? 48271 : 16807, y = 0;
    for (let i = 0; i < n; i++) {
      s = (s * 16807) % 2147483647;
      const k = i / n;
      y += (s / 1073741823.5 - 1 - y) * (bright * (1 - k) + 0.05);          // the tail grows darker as it dies
      d[i] = y * Math.pow(1 - k, 3.2) * Math.min(1, i / 90);
    }
    [0.0071, 0.0113, 0.0179, 0.0263, 0.0397].forEach((t, j) => { const i = Math.round((t + ch * 0.0013) * secs * ctx.sampleRate); d[i] += (j % 2 ? -0.5 : 0.6) / (j + 1); });
  }
  return ir;
}
// music + room tone -> pause filter -> gentle glue -> limiter -> master.   effects and voices -> limiter.   effects -> echo.
function auGraph(ctx, out) {
  Sound.master = auGain(ctx, Sound.muted ? 0 : AU_LEVEL.master, out);
  const lim = auSquash(ctx, -2.5, 20, 0, 0.002, 0.09, 1.43, Sound.master);
  const cut = ctx.createBiquadFilter(); cut.type = 'highpass'; cut.frequency.value = 26; cut.connect(lim);
  const glue = auSquash(ctx, -18, 1.9, 14, 0.02, 0.24, 2.95, cut);
  Sound.filter = ctx.createBiquadFilter(); Sound.filter.type = 'lowpass'; Sound.filter.frequency.value = Sound.low ? 380 : 20000; Sound.filter.Q.value = 0.0001;
  Sound.filter.connect(glue);
  Sound.punch = auGain(ctx, 1, Sound.filter);                  // steps back for big effects
  Sound.duck = auGain(ctx, 1, Sound.punch);                    // steps back for voices
  Sound.music = auGain(ctx, AU_LEVEL.music, Sound.duck);
  Sound.amb = auGain(ctx, AU_LEVEL.amb, Sound.duck);
  Sound.vox = auGain(ctx, AU_LEVEL.vox, cut);
  Sound.sfx = auGain(ctx, AU_LEVEL.sfx, cut);                  // things in the world: they echo
  Sound.ui = auGain(ctx, AU_LEVEL.sfx, cut);                   // menus and text: they do not
  Sound.irs = [auImpulse(ctx, 0.55, 0.5), auImpulse(ctx, 1.7, 0.32)];
  Sound.hall = ctx.createConvolver(); Sound.hall.buffer = Sound.irs[0]; Sound.hall.connect(cut);
  Sound.wet = auGain(ctx, 0, Sound.hall);
  Sound.sfx.connect(Sound.wet);
  auRoom(Sound.ambName);
}
function auRoom(name) {                                        // how much, and which, echo belongs to a place
  if (!Sound.wet) return;
  const a = name && AMB[name], room = (a && a.room) || [0.05, 0], t = Sound.ctx.currentTime;
  if (Sound.hall.buffer !== Sound.irs[room[1]]) Sound.hall.buffer = Sound.irs[room[1]];
  Sound.wet.gain.setTargetAtTime(room[0], t, 0.08);
}
function auDip(node, to, hold) {                               // step back, then return
  const t = Sound.ctx.currentTime;
  node.gain.cancelScheduledValues(t);
  node.gain.setTargetAtTime(to, t, 0.035);
  node.gain.setTargetAtTime(1, t + hold, 0.22);
}

// ---- files -------------------------------------------------------------------
const auBank = {};                          // file -> { raw: promise of bytes, buf: decoded, wait, used, lost }
let auClock = 0;                            // counts uses, so the track unheard for longest goes first
function auUrl(file) {
  if (location.protocol === 'file:') return '';                // a page opened from disk may not fetch
  return typeof assetUrl === 'function' ? assetUrl(file) : file;
}
function auFetch(file) {                                       // ask for the bytes; works before the first tap
  const b = auBank[file] || (auBank[file] = { raw: null, buf: null, wait: null, used: 0, lost: 0 });
  if (b.buf || b.raw || Date.now() - b.lost < 8000) return b;
  const url = auUrl(file);
  if (!url || typeof fetch !== 'function') { b.lost = Date.now(); return b; }
  b.raw = fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
    .catch(() => { b.raw = null; b.lost = Date.now(); return null; });
  return b;
}
function auDecode(bytes) {                                     // older Safari only knows the callback form
  return new Promise((ok, no) => { const p = Sound.ctx.decodeAudioData(bytes, ok, no); if (p && p.catch) p.catch(no); });
}
function auGet(file) {                                         // a promise of the decoded sound, or of null
  const b = auFetch(file);
  b.used = ++auClock;
  if (b.buf || !Sound.ctx) return Promise.resolve(b.buf);
  if (!b.wait) {
    if (!b.raw) return Promise.resolve(null);                  // failed a moment ago: not again yet
    b.wait = Promise.resolve(b.raw).then((a) => (a ? auDecode(a) : null)).catch(() => null).then((buf) => {
      b.wait = null; b.raw = null; b.buf = buf;
      if (!buf) b.lost = Date.now(); else auTrim();
      return buf;
    });
  }
  return b.wait;
}
function auTrim() {                                            // forget the long tracks nobody has heard for longest, and other episodes' voices
  const mine = auLines();
  Object.keys(VOICE).forEach((k) => { const b = auBank[VOICE[k].f]; if (b && VOICE[k] !== mine) b.buf = null; });
  const long = Object.keys(SONGS).map((k) => SONGS[k]).filter((s) => s.d > 8 && auBank[s.f] && auBank[s.f].buf);
  const on = Sound.song && Sound.song.def, age = (s) => (s === on ? Infinity : auBank[s.f].used);           // the one that plays always stays
  long.sort((a, b) => (age(b) > age(a) ? 1 : -1)).slice(AU_KEEP).forEach((s) => { auBank[s.f].buf = null; });
}
function auFile(n) {
  if (n === 'sfx') return SFX.file || '';
  const s = SONGS[n] || SONGS[n.replace(/^mus_/, '')] || AMB[n.replace(/^amb_/, '')] || VOICE[n.replace(/^vo_/, '')] || SONGS[AU_OLD[n]];
  return (s && s.f) || '';
}
function needAudio(names) {
  (Array.isArray(names) ? names : [names]).forEach((n) => {
    const f = n ? auFile(String(n)) : '';
    if (f) { if (Sound.ctx) auGet(f); else auFetch(f); }
  });
}
// The sound system is up, or up again: fetch the small files and start whatever the scene has already asked for.
function auWake() {
  if (!Sound.ctx) return;
  needAudio(['sfx', 'ident', 'clear']);
  if (Sound.song && !Sound.song.src && !Sound.song.asked) auStart(Sound.song);
  if (Sound.ambName && !Sound.bed) auBed();
  auLateGo();
}

// ---- music -------------------------------------------------------------------
const auOn = [];                                               // every song that still makes a sound, fading ones too
function playSong(name, onEnd) {
  if (Sound.songName === name && Sound.song) return;
  const def = SONGS[name] || SONGS[AU_OLD[name]] || null;
  if (!def && !onEnd) return;
  Sound.lowpass(false);
  if (Sound.song) { clearTimeout(Sound.song.timer); Sound.song.end = null; }
  const s = { name: name, def: def, end: onEnd || null, src: null, g: null, timer: 0, asked: false, gone: false, tries: 0 };
  Sound.song = s; Sound.songName = name; Sound.speed = 1;
  // A sting always reports back, even when it could not be heard.
  if (onEnd || (def && !def.loop)) s.timer = setTimeout(() => auDone(s), ((def ? def.d : 1.5) + 1.2) * 1000);
  if (Sound.ctx) auStart(s); else if (def) auFetch(def.f);
}
function auStart(s) {
  s.asked = true;
  if (!s.def) { auClear(s, 0.4); return; }
  const slow = setTimeout(() => { if (Sound.song === s) auClear(s, 0.8); }, 2500);      // the old song may bridge a short load, no more
  auGet(s.def.f).then((buf) => {
    clearTimeout(slow);
    s.asked = false;
    if (Sound.song !== s || s.src) return;
    const was = auOn.length > 0;
    auClear(s, 0.4);
    if (!buf) { if (s.def.loop && s.tries++ < 4) setTimeout(() => { if (Sound.song === s && !s.src && !s.asked) auStart(s); }, 9000); return; }      // a bad line: try again in a while
    try {
      const ctx = Sound.ctx, d = s.def, t = ctx.currentTime + 0.012, src = ctx.createBufferSource(), g = auGain(ctx, 0, Sound.music);
      src.buffer = buf; src.playbackRate.value = Sound.speed;
      if (d.loop) { src.loop = true; src.loopStart = d.w; src.loopEnd = d.w + d.d; }
      src.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(d.v === undefined ? 1 : d.v, t, was ? 0.11 : 0.006);
      src.onended = () => { try { g.disconnect(); } catch (err) { /* already gone */ } const i = auOn.indexOf(s); if (i >= 0) auOn.splice(i, 1); auDone(s); };
      src.start(t, d.s);
      s.src = src; s.g = g; auOn.push(s);
      if (s.timer) { clearTimeout(s.timer); s.timer = setTimeout(() => auDone(s), (d.d / Math.min(1, Sound.speed) + 1.2) * 1000); }
    } catch (err) { /* silence */ }
  });
}
function auDone(s) {                                           // a one-shot is over: once, and only if nothing replaced it
  clearTimeout(s.timer);
  if (Sound.song !== s || (s.def && s.def.loop && s.src && !s.gone)) return;
  const cb = s.end;
  s.end = null; Sound.song = null; Sound.songName = '';
  auFade(s, 0.2);
  if (cb) cb();
}
function auFade(s, secs, tape) {
  if (s.gone || !s.src) return;
  s.gone = true;
  try {
    const t = Sound.ctx.currentTime;
    s.g.gain.cancelScheduledValues(t);
    if (tape) { s.src.playbackRate.cancelScheduledValues(t); s.src.playbackRate.setTargetAtTime(0.02, t, secs * 0.36); s.g.gain.setTargetAtTime(0, t + secs * 0.45, secs * 0.2); }
    else s.g.gain.setTargetAtTime(0, t, secs * 0.3);
    s.src.stop(t + secs * 1.9);
  } catch (err) { /* it will end by itself */ }
}
function auClear(keep, secs, tape) { auOn.slice().forEach((s) => { if (s !== keep) auFade(s, secs, tape); }); }
function stopSong(tape) {
  if (Sound.song) { clearTimeout(Sound.song.timer); Sound.song.end = null; }
  Sound.song = null; Sound.songName = '';
  auClear(null, tape ? 1.1 : 0.4, !!tape);
}

// ---- effects -----------------------------------------------------------------
const auTurn = {}, auLast = {}, auLoops = {};
const auNow = [];                                              // every clip that still sounds, with the time it ends
// How many clips sound right now. Goes by the clock: a browser may tidy a finished clip away without ever saying that it ended.
function auLive(now) {
  for (let i = auNow.length - 1; i >= 0; i--) if (auNow[i].end < now) auNow.splice(i, 1);
  return auNow.length;
}
let auLate = null, auSweep = 0;
// Decoders pad an mp3 by up to 50 ms. Every sprite opens with a click at a known time, so the padding can be measured.
function auShift(file, mark) {
  if (Sound.shift[file] !== undefined) return Sound.shift[file];
  const buf = auBank[file].buf, d = buf.getChannelData(0), n = Math.min(d.length, Math.round(buf.sampleRate * 0.4));
  let top = 0, at = -1;
  for (let i = 0; i < n; i++) { const a = Math.abs(d[i]); if (a > top) { top = a; at = i; } }
  const s = mark && at >= 0 ? at / buf.sampleRate - mark : 0;
  return (Sound.shift[file] = Math.abs(s) < 0.09 ? s : 0);
}
function auClip(file, mark, t, len, bus, vol, rate, pan) {     // plays one piece of a sprite
  const ctx = Sound.ctx, src = ctx.createBufferSource(), g = auGain(ctx, vol);
  src.buffer = auBank[file].buf; src.playbackRate.value = rate;
  src.connect(g);
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-0.85, Math.min(0.85, pan)); g.connect(p); p.connect(bus); } else g.connect(bus);
  const clip = { src: src, g: g, end: len > 0 ? ctx.currentTime + len / rate + 0.1 : Infinity };
  auNow.push(clip);
  src.onended = () => { clip.end = 0; try { g.disconnect(); } catch (err) { /* gone */ } };
  if (len > 0) src.start(0, t + auShift(file, mark), len);
  return clip;
}
function sfx(name, o) {
  const ctx = Sound.ctx, key = name, c = SFX.clips && SFX.clips[key];
  if (!c || !ctx || Sound.muted) return null;
  const bank = auBank[SFX.file];
  if (!bank || !bank.buf || ctx.state !== 'running') {
    if (c.ui) auLate = { name: name, o: o, t: Date.now() };
    if (!bank || !(bank.buf || bank.wait)) auGet(SFX.file);
    return null;
  }
  try {
    const now = ctx.currentTime, vol = c.v * (o && o.vol !== undefined ? o.vol : 1), pan = (o && o.pan) || 0;
    if (c.loop) return auLoop(key, c, vol, (o && o.rate) || 1, pan, now, (o && o.hold) || c.hold || 0.3);
    if (now - (auLast[key] === undefined ? -9 : auLast[key]) < (c.gap || 0.035)) return null;      // three at once would only be louder
    if (auLive(now) > 26 && c.v < 0.5) return null;
    const n = c.t.length, was = auTurn[key], late = now - (auLast[key] === undefined ? -9 : auLast[key]) > 5;
    // takes come shuffled, never the same one twice; a sequence (the notes of his tune) goes in order and starts over after a pause
    const k = auTurn[key] = n < 2 ? 0 : (c.seq ? (was === undefined || late ? 0 : (was + 1) % n) : (was === undefined ? Math.random() * n | 0 : (was + 1 + (Math.random() * (n - 1) | 0)) % n));
    auLast[key] = now;
    let rate = ((o && o.rate) || 1) * (1 + (Math.random() * 2 - 1) * (c.j === undefined ? 0.03 : c.j));
    // anything with a pitch follows the key of the song and the speed of the tape, so pickups are always in tune
    if (c.key && Sound.song && Sound.song.src) rate *= Math.pow(2, (Sound.song.def.k || 0) / 12) * Sound.speed;
    if (c.dip) auDip(Sound.punch, c.dip[0], c.dip[1]);
    return auClip(SFX.file, SFX.mark, c.t[k][0], c.t[k][1], c.ui ? Sound.ui : Sound.sfx, vol, rate, pan);
  } catch (err) { return null; }
}
function auLoop(key, c, vol, rate, pan, now, hold) {
  let l = auLoops[key];
  if (l) l.until = now + hold;
  else {
    l = auLoops[key] = auClip(SFX.file, SFX.mark, 0, 0, c.ui ? Sound.ui : Sound.sfx, 0, rate, pan || 0.001);
    const t = c.t[0][0] + auShift(SFX.file, SFX.mark);
    l.src.loop = true; l.src.loopStart = t; l.src.loopEnd = t + c.t[0][1]; l.src.start(0, t + (c.whole ? 0 : Math.random() * c.t[0][1]));
    l.vol = -1; l.rate = rate; l.until = now + Math.max(hold, c.once || 0);
    if (!auSweep) auSweep = setInterval(auSweepUp, 110);
  }
  if (Math.abs(vol - l.vol) > 0.01) { l.vol = vol; l.g.gain.setTargetAtTime(vol, now, 0.05); }
  if (Math.abs(rate - l.rate) > 0.004) { l.rate = rate; l.src.playbackRate.setTargetAtTime(rate, now, 0.05); }
  return l;
}
function sfxStop(key) {
  const l = auLoops[key];
  if (!l) return;
  delete auLoops[key];
  try { const t = l.end = Sound.ctx.currentTime + 0.5; l.g.gain.setTargetAtTime(0, t - 0.5, 0.06); l.src.stop(t); } catch (err) { /* gone */ }
}
function auSweepUp() {                                         // loops nobody asks for any more fade away
  const now = Sound.ctx.currentTime;
  Object.keys(auLoops).forEach((k) => { if (now > auLoops[k].until) sfxStop(k); });
  if (!Object.keys(auLoops).length) { clearInterval(auSweep); auSweep = 0; }
}
function auLateGo() {                                          // the very first tap makes its click as soon as it can
  const l = auLate;
  if (!l || !soundLive() || !auBank[SFX.file] || !auBank[SFX.file].buf) { if (l && SFX.file) auGet(SFX.file).then((b) => { if (b && soundLive() && auLate) auLateGo(); }); return; }
  auLate = null;
  if (Date.now() - l.t < 600) sfx(l.name, l.o);
}

// ---- voices ------------------------------------------------------------------
function auLines() { return (typeof EPISODE !== 'undefined' && EPISODE && VOICE['ep' + EPISODE.number]) || null; }
function say(id) {                                             // returns how long the line lasts, or 0 when it cannot be heard
  const v = auLines(), l = v && v.lines && v.lines[id];
  if (!l || !Sound.ctx || Sound.muted) return 0;
  if (!auBank[v.f] || !auBank[v.f].buf) { auGet(v.f); return 0; }
  if (Sound.ctx.state !== 'running') return 0;
  try {
    sayStop();
    const c = auClip(v.f, v.mark, l[0], l[1], Sound.vox, l[2] === undefined ? 1 : l[2], 1, 0);
    c.g.connect(Sound.wet);
    c.until = Sound.ctx.currentTime + l[1];
    Sound.voice = c;
    auDip(Sound.duck, 0.45, l[1]);
    return l[1];
  } catch (err) { return 0; }
}
function sayStop() {
  const c = Sound.voice;
  Sound.voice = null;
  if (!c || Sound.ctx.currentTime > c.until) return;
  try { const t = Sound.ctx.currentTime; c.g.gain.setTargetAtTime(0, t, 0.025); c.src.stop(t + 0.2); auDip(Sound.duck, 0.7, 0.05); } catch (err) { /* over already */ }
}

// ---- room tone ---------------------------------------------------------------
function ambience(name) {
  const key = name ? String(name).replace(/^amb_/, '') : null;
  if (key === Sound.ambName) return;
  Sound.ambName = key;
  if (!Sound.ctx) { if (key && AMB[key]) auFetch(AMB[key].f); return; }
  auRoom(key);
  if (Sound.bed) {
    const b = Sound.bed, t = Sound.ctx.currentTime;
    Sound.bed = null;
    try { b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(0, t, 0.25); b.src.forEach((s) => s.stop(t + 1.6)); } catch (err) { /* gone */ }
  }
  auBed();
}
// One mono loop played twice, half a loop apart and spread left and right, sounds wide and costs half the download.
function auBed() {
  const key = Sound.ambName, a = key && AMB[key];
  if (!a) return;
  auGet(a.f).then((buf) => {
    if (!buf || Sound.ambName !== key || Sound.bed) return;
    try {
      const ctx = Sound.ctx, t = ctx.currentTime, g = auGain(ctx, 0, Sound.amb), bed = { g: g, src: [] };
      [-0.75, 0.75].forEach((pan, i) => {
        const s = ctx.createBufferSource(), side = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        s.buffer = buf; s.loop = true; s.loopStart = a.w; s.loopEnd = a.w + a.d;
        if (side) { side.pan.value = pan; s.connect(side); side.connect(g); } else s.connect(g);
        s.start(t, a.s + (i ? a.d / 2 : 0));
        bed.src.push(s);
      });
      bed.src[0].onended = () => { try { g.disconnect(); } catch (err) { /* gone */ } };
      g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(a.v, t, 0.35);
      Sound.bed = bed;
    } catch (err) { /* silence */ }
  });
}

function compileSong(def) { return def; }                      // the old note player: songs are recordings now
