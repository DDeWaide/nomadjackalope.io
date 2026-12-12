// ---------------------------------------------------------------------------
// Audio: a tiny chiptune synth and step sequencer on WebAudio. Songs are plain
// note data (see the song file), so a daily pack can ship its own jingle.
// ---------------------------------------------------------------------------
const Sound = {
  ctx: null, master: null, music: null, sfx: null, muted: false, noise: null, pulse25: null,
  song: null, step: 0, nextT: 0, rate: 1, timer: null, onEnd: null, songName: '', silent: null,
};

const NOTE_IDX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function noteFreq(n) {
  let i = 1, semi = NOTE_IDX[n[0]];
  if (n[1] === '#') { semi++; i++; } else if (n[1] === 'b') { semi--; i++; }
  const oct = parseInt(n.slice(i), 10);
  return 440 * Math.pow(2, (semi - 9) / 12 + (oct - 4));
}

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
    const ctx = new AC();
    Sound.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 6;
    Sound.master = ctx.createGain(); Sound.master.gain.value = Sound.muted ? 0 : 0.7;
    Sound.music = ctx.createGain(); Sound.music.gain.value = 0.85;
    Sound.sfx = ctx.createGain(); Sound.sfx.gain.value = 2.2;
    Sound.music.connect(Sound.master); Sound.sfx.connect(Sound.master);
    Sound.master.connect(comp); comp.connect(ctx.destination);
    const len = ctx.sampleRate;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let s = 12345;
    for (let i = 0; i < len; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 1073741823.5) - 1; }
    Sound.noise = buf;
    const N = 24, real = new Float32Array(N), imag = new Float32Array(N);
    for (let n = 1; n < N; n++) real[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * 0.25);
    Sound.pulse25 = ctx.createPeriodicWave(real, imag);
  } catch (err) { Sound.ctx = null; }
}
// Safe to call on every tap and key press: it builds the synth once, then keeps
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
  if (Sound.master) Sound.master.gain.value = m ? 0 : 0.7;
  if (m && Sound.silent) Sound.silent.pause();
}

// One enveloped oscillator note. f2 (optional) glides the pitch.
function tone(dest, wave, f, t, dur, vol, f2) {
  const ctx = Sound.ctx;
  const o = ctx.createOscillator(), g = ctx.createGain();
  if (wave === 'pulse') o.setPeriodicWave(Sound.pulse25); else o.type = wave;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.005);
  g.gain.setTargetAtTime(vol * 0.55, t + 0.02, 0.06);
  g.gain.setTargetAtTime(0.0001, t + dur, 0.015);
  o.connect(g); g.connect(dest);
  o.start(t); o.stop(t + dur + 0.12);
}
function noiseHit(dest, t, dur, vol, type, freq) {
  const ctx = Sound.ctx;
  const src = ctx.createBufferSource(), g = ctx.createGain(), flt = ctx.createBiquadFilter();
  src.buffer = Sound.noise; src.loop = true;
  flt.type = type || 'highpass'; flt.frequency.value = freq || 4000;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(flt); flt.connect(g); g.connect(dest);
  src.start(t, (t * 7.3) % 0.9); src.stop(t + dur + 0.02);
}

// ---- sequencer -------------------------------------------------------------
function compileSong(def) {
  const out = { bpm: def.bpm, loop: def.loop !== false, len: 0, tracks: {} };
  Object.keys(def.tracks).forEach((name) => {
    const toks = def.tracks[name].replace(/\|/g, ' ').trim().split(/\s+/);
    const ev = new Array(toks.length).fill(null);
    for (let i = 0; i < toks.length; i++) {
      const tk = toks[i];
      if (tk === '.' || tk === '-') continue;
      if (name === 'drums') { ev[i] = { d: tk }; continue; }
      let len = 1;
      while (i + len < toks.length && toks[i + len] === '.') len++;
      ev[i] = { f: noteFreq(tk), len: len };
    }
    out.tracks[name] = ev;
    if (toks.length > out.len) out.len = toks.length;
  });
  return out;
}
const compiledSongs = {};
function playSong(name, onEnd) {
  if (!SONGS[name]) return;
  if (Sound.songName === name && Sound.song) return;
  if (!compiledSongs[name]) compiledSongs[name] = compileSong(SONGS[name]);
  Sound.song = compiledSongs[name]; Sound.songName = name; Sound.step = 0; Sound.rate = 1;
  Sound.onEnd = onEnd || null;
  if (Sound.ctx) Sound.nextT = Sound.ctx.currentTime + 0.06;
  if (!Sound.timer) Sound.timer = setInterval(musicTick, 25);
}
function stopSong() { Sound.song = null; Sound.songName = ''; }

function musicTick() {
  const ctx = Sound.ctx, song = Sound.song;
  if (!ctx || !song || ctx.state !== 'running') return;
  if (Sound.nextT < ctx.currentTime - 0.3) Sound.nextT = ctx.currentTime + 0.05;
  while (Sound.nextT < ctx.currentTime + 0.14) {
    const stepDur = 60 / (song.bpm * Sound.rate) / 4;
    const i = Sound.step, t = Sound.nextT, tr = song.tracks;
    let e;
    if (tr.lead && (e = tr.lead[i])) tone(Sound.music, 'pulse', e.f, t, e.len * stepDur * 0.92, 0.1);
    if (tr.arp && (e = tr.arp[i])) tone(Sound.music, 'square', e.f, t, e.len * stepDur * 0.8, 0.04);
    if (tr.bass && (e = tr.bass[i])) { tone(Sound.music, 'triangle', e.f, t, e.len * stepDur * 0.95, 0.2); tone(Sound.music, 'square', e.f * 2, t, Math.min(e.len * stepDur * 0.6, 0.18), 0.018); }
    if (tr.drums && (e = tr.drums[i])) {
      if (e.d === 'k') { tone(Sound.music, 'sine', 150, t, 0.11, 0.42, 42); }
      else if (e.d === 's') { noiseHit(Sound.music, t, 0.12, 0.16, 'bandpass', 1900); tone(Sound.music, 'triangle', 190, t, 0.05, 0.1, 120); }
      else if (e.d === 'h') noiseHit(Sound.music, t, 0.035, 0.05, 'highpass', 7000);
    }
    Sound.nextT += stepDur;
    Sound.step++;
    if (Sound.step >= song.len) {
      if (song.loop) Sound.step = 0;
      else { const cb = Sound.onEnd; stopSong(); if (cb) cb(); return; }
    }
  }
}

// ---- sound effects ---------------------------------------------------------
function sfx(name) {
  const ctx = Sound.ctx;
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + 0.005, d = Sound.sfx;
  switch (name) {
    case 'jump': tone(d, 'square', 300, t, 0.12, 0.07, 640); break;
    case 'stomp': tone(d, 'square', 220, t, 0.1, 0.1, 90); noiseHit(d, t, 0.08, 0.12, 'lowpass', 900); break;
    case 'hurt': tone(d, 'sawtooth', 420, t, 0.24, 0.1, 110); noiseHit(d, t, 0.15, 0.1, 'lowpass', 1400); break;
    case 'die': [440, 370, 311, 233, 175].forEach((f, i) => tone(d, 'square', f, t + i * 0.09, 0.1, 0.09)); break;
    case 'fall': tone(d, 'square', 500, t, 0.3, 0.08, 90); break;
    case 'clue': tone(d, 'square', 1319, t, 0.05, 0.05); tone(d, 'square', 1976, t + 0.05, 0.09, 0.05); break;
    case 'cocoa': [523, 659, 784, 1047].forEach((f, i) => tone(d, 'triangle', f, t + i * 0.06, 0.09, 0.09)); break;
    case 'frenzy': [392, 494, 587, 784, 988, 1175].forEach((f, i) => tone(d, 'square', f, t + i * 0.045, 0.07, 0.07)); break;
    case 'toss': noiseHit(d, t, 0.07, 0.07, 'bandpass', 2600); tone(d, 'square', 720, t, 0.05, 0.03, 480); break;
    case 'poof': noiseHit(d, t, 0.16, 0.14, 'lowpass', 1200); tone(d, 'square', 160, t, 0.08, 0.05, 60); break;
    case 'hit': tone(d, 'square', 260, t, 0.06, 0.07, 180); break;
    case 'tick': noiseHit(d, t, 0.03, 0.05, 'highpass', 3000); break;
    case 'checkpoint': [784, 1047, 1319].forEach((f, i) => tone(d, 'square', f, t + i * 0.08, 0.12, 0.06)); break;
    case 'crumble': noiseHit(d, t, 0.2, 0.08, 'lowpass', 600); break;
    case 'drop': tone(d, 'square', 900, t, 0.16, 0.05, 280); break;
    case 'spray': noiseHit(d, t, 0.3, 0.09, 'bandpass', 3400); break;
    case 'bosshit': tone(d, 'square', 170, t, 0.16, 0.12, 70); noiseHit(d, t, 0.12, 0.14, 'lowpass', 1500); break;
    case 'bossjump': tone(d, 'square', 110, t, 0.2, 0.08, 240); break;
    case 'quake': tone(d, 'sine', 80, t, 0.4, 0.2, 36); noiseHit(d, t, 0.3, 0.1, 'lowpass', 400); break;
    case 'bubble': tone(d, 'square', 520, t, 0.08, 0.035, 400); break;
    case 'summon': [330, 311, 294, 277].forEach((f, i) => tone(d, 'sawtooth', f, t + i * 0.05, 0.07, 0.05)); break;
    case 'exit': [523, 659, 784, 1047].forEach((f, i) => tone(d, 'square', f, t + i * 0.08, 0.1, 0.07)); break;
    case 'select': tone(d, 'square', 660, t, 0.05, 0.06); tone(d, 'square', 990, t + 0.05, 0.08, 0.06); break;
    case 'move': tone(d, 'square', 520, t, 0.04, 0.05); break;
    case 'blip': tone(d, 'square', 880, t, 0.018, 0.028); break;
    case 'blipLow': tone(d, 'square', 440, t, 0.022, 0.03); break;
    case 'blipHead': tone(d, 'square', 620, t, 0.018, 0.028); break;
    case 'string': tone(d, 'sawtooth', 196, t, 0.25, 0.06, 392); break;
    case 'heart': tone(d, 'sine', 62, t, 0.1, 0.2, 40); tone(d, 'sine', 56, t + 0.16, 0.1, 0.15, 38); break;
    case 'glitch': for (let i = 0; i < 9; i++) tone(d, 'square', 200 + ((i * 733) % 1500), t + i * 0.035, 0.03, 0.05); break;
    case 'bump': tone(d, 'square', 130, t, 0.08, 0.1, 80); break;
    case 'box': tone(d, 'square', 988, t, 0.05, 0.06); tone(d, 'square', 1319, t + 0.06, 0.12, 0.06); break;
    case 'spring': tone(d, 'square', 180, t, 0.22, 0.08, 900); break;
    case 'combo': tone(d, 'square', 1568, t, 0.05, 0.05); tone(d, 'square', 2093, t + 0.05, 0.08, 0.05); break;
    case 'land': noiseHit(d, t, 0.05, 0.05, 'lowpass', 700); break;
    case 'geiger': noiseHit(d, t, 0.012, 0.07, 'highpass', 5200); break;
    case 'static': noiseHit(d, t, 0.04, 0.012, 'bandpass', 2400); break;
    case 'lockA': tone(d, 'sine', 620, t, 0.05, 0.03); break;
    case 'lockB': tone(d, 'sine', 930, t, 0.06, 0.035); break;
    case 'bossdown': [392, 330, 262, 196, 131].forEach((f, i) => tone(d, 'square', f, t + i * 0.12, 0.14, 0.09)); noiseHit(d, t, 0.7, 0.14, 'lowpass', 900); break;
    default: break;
  }
}

