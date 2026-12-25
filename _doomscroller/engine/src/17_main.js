// ---------------------------------------------------------------------------
// Boot, input wiring, main loop.
// ---------------------------------------------------------------------------
const KEYMAP = {
  ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r',
  ArrowUp: 'j', KeyW: 'j', Space: 'j', KeyZ: 'j', KeyK: 'j',
  KeyX: 't', KeyJ: 't', ShiftLeft: 't', ShiftRight: 't',
  Enter: 'start', KeyP: 'start', Escape: 'start',
};

function tick(dt) {
  G.t += dt;
  if (G.fade > 0) G.fade = Math.max(0, G.fade - dt);
  if (G.shake.t > 0) G.shake.t = Math.max(0, G.shake.t - dt);
  if (G.flash.t > 0) G.flash.t = Math.max(0, G.flash.t - dt);
  Post.step(dt);
  pollInput();
  if (G.scene) G.scene.update(dt);
  G.tap = null;
}
let keyEls = null;
function syncKeys() {
  if (!keyEls) return;
  keyEls.pad.classList.toggle('is-left', G.inp.l);
  keyEls.pad.classList.toggle('is-right', G.inp.r);
  keyEls.a.classList.toggle('is-down', G.inp.j);
  keyEls.b.classList.toggle('is-down', G.inp.t);
  keyEls.start.classList.toggle('is-down', G.inp.start);
  refreshSound();
}
// The sound key always says what is really happening, so silence is never a mystery.
function soundLabel() { return Sound.muted ? 'Sound off' : (soundLive() ? 'Sound on' : 'Tap for sound'); }
function refreshSound() {
  const b = keyEls && keyEls.mute;
  if (!b) return;
  const t = soundLabel();
  if (b.textContent !== t) { b.textContent = t; b.setAttribute('aria-pressed', String(t === 'Sound on')); }
}
function render() {
  syncKeys();
  const g = G.ctx;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (G.scene) G.scene.draw(g);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const f = G.flash;
  if (f.t > 0) dim(g, f.a * (f.t / f.d), f.c);
  if (G.fade > 0) dim(g, Math.min(1, G.fade / G.fadeD), '#05040a');       // every scene change cuts in from black
  Post.present(G.buf);
}

function wireInput(root) {
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') { audioInit(); toggleMute(); return; }
    const k = KEYMAP[e.code];
    if (!k) return;
    const tg = e.target, tag = tg && tg.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'Enter' && (tag === 'A' || tag === 'SUMMARY' || (tag === 'BUTTON' && !tg.hasAttribute('data-btn')))) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    audioInit();
    if (!e.repeat) keyDown(k);
    e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    const k = KEYMAP[e.code];
    if (k) { keyUp(k); e.preventDefault(); }
  });
  window.addEventListener('blur', () => { G.held.l = G.held.r = G.held.j = G.held.t = G.held.start = false; });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && G.scene && G.scene.st && !G.scene.st.done) G.paused = true;       // levels keep their state in st
    if (document.hidden && Sound.silent) Sound.silent.pause();
  });

  // browsers only unlock sound on a completed tap, click or key press
  ['pointerup', 'touchend', 'mouseup', 'click'].forEach((type) => window.addEventListener(type, audioInit, { passive: true, capture: true }));

  // on-screen buttons
  root.querySelectorAll('[data-btn]').forEach((el) => {
    const k = el.getAttribute('data-btn');
    const down = (e) => {
      e.preventDefault(); audioInit(); keyDown(k);
      if (el.setPointerCapture && e.pointerId !== undefined) { try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } }
    };
    const up = (e) => { e.preventDefault(); keyUp(k); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  // the d-pad is one surface so a thumb can slide between left and right
  const pad = root.querySelector('[data-pad]');
  if (pad) {
    const set = (e) => {
      const r = pad.getBoundingClientRect();
      const left = e.clientX < r.left + r.width / 2;
      G.held.l = left; G.held.r = !left;
      if (left) G.queued.l = true; else G.queued.r = true;
    };
    const clear = (e) => {
      if (e) e.preventDefault();
      G.held.l = false; G.held.r = false;
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault(); audioInit();
      try { pad.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      set(e);
    });
    pad.addEventListener('pointermove', (e) => { if (pad.hasPointerCapture && pad.hasPointerCapture(e.pointerId)) set(e); });
    pad.addEventListener('pointerup', clear);
    pad.addEventListener('pointercancel', clear);
    pad.addEventListener('lostpointercapture', clear);
    pad.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  // tapping the screen itself is "A" in menus
  G.canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault(); audioInit();
    const r = G.canvas.getBoundingClientRect();
    G.tap = { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  });
  const mute = root.querySelector('[data-act="mute"]');
  if (mute) {
    let wake = null;                                    // decided on press, before the tap itself wakes the sound
    mute.addEventListener('pointerdown', () => { wake = !soundLive() && !Sound.muted; });
    mute.addEventListener('click', () => {
      const justWake = wake === null ? (!soundLive() && !Sound.muted) : wake;
      wake = null;
      audioInit();
      if (!justWake) toggleMute();
      if (!Sound.muted) setTimeout(() => sfx('select'), 160);
      refreshSound();
    });
  }
}
function toggleMute() {
  setMuted(!Sound.muted);
  if (!Sound.muted) audioInit();
  refreshSound();
}

function boot() {
  const root = document.getElementById('ds-root');
  G.buf = makeCanvas(W, H);
  G.ctx = G.buf.getContext('2d', { alpha: false });
  G.canvas = Post.init(document.getElementById('ds-screen'));
  useEpisode(EPISODE);
  renderEpisodeList(); wireEpisodeList(); fetchRatings();
  G.hero = EPISODE.heroes[0];
  G.run = newRun();
  wireInput(root);
  keyEls = { pad: root.querySelector('[data-pad]'), a: document.getElementById('ds-a'), b: document.getElementById('ds-b'), start: document.getElementById('ds-start'), mute: document.getElementById('ds-mute') };

  window.__dsDone = function (text) {
    const wrap = document.getElementById('ds-share'), out = document.getElementById('ds-share-text');
    if (wrap && out) { out.value = text; wrap.hidden = false; }
  };
  const copy = document.getElementById('ds-copy');
  if (copy) {
    copy.addEventListener('click', () => {
      const out = document.getElementById('ds-share-text');
      const ok = () => { copy.textContent = 'Copied'; };
      const fallback = () => { out.focus(); out.select(); copy.textContent = 'Selected. Copy it.'; };
      try { navigator.clipboard.writeText(out.value).then(ok, fallback); } catch (err) { fallback(); }
    });
  }

  setScene('title', TitleScene);
  render();

  // test hooks: drive the game deterministically without the frame clock
  window.__ds = {
    G: G, get EPISODE() { return EPISODE; }, EPISODES: EPISODES, useEpisode: useEpisode, CHUNKS: CHUNKS, SONGS: SONGS, PHYS: PHYS, THEMES: THEMES,
    MANIFEST: MANIFEST, Assets: Assets, LEVEL_MODES: LEVEL_MODES, RULES: RULES, Post: Post, FX: FX,
    tick: tick, render: render, setScene: setScene, buildLevel: buildLevel, newState: newState, stepWorld: stepWorld,
    makeLevelScene: makeLevelScene, EndingScene: EndingScene, levelCount: levelCount, isBossLevel: isBossLevel, levelDef: levelDef, levelMode: levelMode, levelAssets: levelAssets, HOOKS: HOOKS,
    ratingFor: ratingFor, submitRating: submitRating, fetchRatings: fetchRatings, uncoverFact: uncoverFact, foundCount: foundCount, newRun: newRun,
    txtW: txtW, wrapTxt: wrapTxt,
    advance(sec, step) { const s = step || 1 / 60; for (let t = 0; t < sec; t += s) tick(s); render(); },
    audioInit: audioInit, playSong: playSong, stopSong: stopSong, sfx: sfx, Sound: Sound, soundLive: soundLive,
  };
  if (window.__DS_MANUAL) return;

  let last = performance.now();
  function frame(now) {
    const ms = now - last, dt = Math.min(0.05, ms / 1000);
    last = now;
    tick(dt); render(); Post.pace(ms);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
