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
  G.ctx.imageSmoothingEnabled = false;
  G.ctx.globalAlpha = 1;
  if (G.scene) G.scene.draw(G.ctx);
  if (G.fade > 0) dim(G.ctx, Math.min(1, G.fade / 0.2));      // quick fade in on every scene change
}

function wireInput(root) {
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') { audioInit(); toggleMute(); return; }
    const k = KEYMAP[e.code];
    if (!k) return;
    const tg = e.target, tag = tg && tg.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'Enter' && (tag === 'A' || (tag === 'BUTTON' && !tg.hasAttribute('data-btn')))) return;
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
    if (document.hidden && ['play', 'feed', 'deduce', 'signal'].indexOf(G.sceneName) >= 0 && !G.scene.st.done) G.paused = true;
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
    G.tap = { x: ((e.clientX - r.left) / r.width) * VW, y: ((e.clientY - r.top) / r.height) * VH };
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
  G.canvas = document.getElementById('ds-screen');
  G.ctx = G.canvas.getContext('2d');
  buildSprites(); buildTiles(); buildBackgrounds();
  EPISODES.forEach((ep) => ep.heroes.forEach((h) => { if (!G.heroSprites[h.id]) G.heroSprites[h.id] = buildHero(h); }));
  useEpisode(EPISODE);
  renderEpisodeList(); wireEpisodeList(); fetchRatings();
  G.hero = EPISODE.heroes[0]; G.heroSpr = G.heroSprites[G.hero.id];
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
    G: G, get EPISODE() { return EPISODE; }, EPISODES: EPISODES, useEpisode: useEpisode, CHUNKS: CHUNKS, SONGS: SONGS, PHYS: PHYS,
    tick: tick, render: render, setScene: setScene, buildLevel: buildLevel, newState: newState, stepWorld: stepWorld,
    scenes: { TitleScene: TitleScene, BoardScene: BoardScene, IdentScene: IdentScene, ColdOpenScene: ColdOpenScene, CrawlScene: CrawlScene, SelectScene: SelectScene,
      StageIntroScene: StageIntroScene, PlayScene: PlayScene, FeedScene: FeedScene, DeduceScene: DeduceScene, SignalScene: SignalScene, EndingScene: EndingScene, RealityScene: RealityScene, ResultsScene: ResultsScene },
    newFeedState: newFeedState, stepFeed: stepFeed, newDeduceState: newDeduceState, dedAct: dedAct, makeLevelScene: makeLevelScene,
    newSignalState: newSignalState, stepSignal: stepSignal,
    boardEpisodes: boardEpisodes, boardLayout: boardLayout, ratingFor: ratingFor, submitRating: submitRating, fetchRatings: fetchRatings,
    playEpisode: playEpisode, uncoverFact: uncoverFact, foundCount: foundCount, newRun: newRun,
    advance(sec, step) { const s = step || 1 / 60; for (let t = 0; t < sec; t += s) tick(s); render(); },
    compileSong: compileSong, audioInit: audioInit, playSong: playSong, stopSong: stopSong, sfx: sfx, Sound: Sound, soundLive: soundLive,
  };
  if (window.__DS_MANUAL) return;

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    tick(dt); render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
