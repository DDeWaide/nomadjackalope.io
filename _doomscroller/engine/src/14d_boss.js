// ---------------------------------------------------------------------------
// The tall figure in the coat (and its cousin in the seed cap): how each move
// looks, and the joke at the end. The fight itself is in 08_world_b.js.
// ---------------------------------------------------------------------------
const BOSS_HOLD = 0.55, BOSS_SHUDDER = 1.5;              // seconds after the last hit: it stands still, then something moves inside, then it falls
function bossSheet(def) { return 'boss_' + def.look; }
function bossRevealSheet(def) { return 'reveal_' + def.reveal; }
function newBossView() { return { shout: 0, land: 9, sq: 9, step: 0 }; }

const BO = { flip: false, flash: false, sx: 1, sy: 1, frame: undefined, a: 1 };
function drawBoss(g, st, def, B, cam, t) {
  const b = st.boss, x = Math.round(b.x * S - cam), y = Math.round(b.y * S), n = bossSheet(def), o = BO, phase = bossPhase(b);
  o.sx = o.sy = 1; o.frame = undefined; o.flash = b.flash > 0.1; o.a = 1; o.sil = undefined;
  g.globalAlpha = 0.9 - clamp((128 - b.y) / 60, 0, 0.6); g.drawImage(footShade(84), x - 42, 128 * S - 1); g.globalAlpha = 1;
  let anim = 'idle', at = t;
  if (b.inv > 0.42 && b.state !== 'dizzy') { anim = 'hurt'; at = 0; }
  else if (b.state === 'intro') { if (b.t < 0.5) o.sil = '#07060d'; }
  else if (b.state === 'idle') { if (Math.abs(b.x - b.target) > 1) { anim = 'walk'; at = b.x * 0.09; o.frame = Math.floor(mod(-b.x / 5.5, 4)); } }
  else if (b.state === 'bubbles' || b.state === 'germs') { anim = 'shout'; o.frame = B.shout > 0 ? 1 : 0; }
  else if (b.state === 'stomp') {
    if (b.air) { anim = 'jump'; const k = clamp(Math.abs(b.vy) / 260, 0, 1) * 0.08; o.sy = 1 + k; o.sx = 1 - k; }
    else { anim = 'stomp'; o.frame = b.n === 0 || B.land > 0.2 ? 0 : 1; if (b.n && B.land < 0.12) { o.sy = 0.84 + B.land * 1.3; o.sx = 2 - o.sy; } }      // a leg goes up: get ready
  } else if (b.state === 'dizzy') anim = 'dizzy';
  if (hasSheet(n)) drawSpr(g, n, anim, at, x, y, o);
  else {                                                 // stand-in: a tall coat with a black bar where the eyes should be
    R(g, x - 27, y - 105, 54, 105, '#0a0814'); R(g, x - 26, y - 88, 52, 88, o.flash ? '#ffffff' : '#a5814e'); R(g, x - 14, y - 104, 28, 18, '#c9a27c'); R(g, x - 20, y - 108, 40, 8, '#5a3f26'); R(g, x - 18, y - (b.state === 'dizzy' ? 84 : 100), 34, 7, '#07060c');
  }
  // the disguise is not holding: loose fur or silk, then somebody else's eyes between the buttons
  if (b.state !== 'intro' && phase > 0 && !o.flash && ((t * 2) | 0) % 3 === 0 && !REDUCED) { const k = mod(t * 2, 1), s = b.y < 128 ? 0 : 1; g.globalAlpha = (1 - k) * s; R(g, Math.round(x + 20 + k * 14), Math.round(y - 70 + k * 40), 3, 2, def.look === 'corn' ? '#f2dc7a' : '#8a5a32'); g.globalAlpha = 1; }
}

// How it ends. A beat of nothing. A shudder: something is moving in there. The coat goes down like a curtain.
// Dust. And there they sit.
function drawBossDown(g, st, def, B, cam, t) {
  const b = st.boss, k = b.t, x = Math.round(b.x * S - cam), y = 128 * S, n = bossSheet(def), rv = bossRevealSheet(def), o = BO;
  o.sx = o.sy = 1; o.frame = undefined; o.flash = false; o.a = 1; o.sil = undefined;
  g.drawImage(footShade(96), x - 48, y - 1);
  if (k < BOSS_SHUDDER) {
    const q = clamp((k - BOSS_HOLD) / (BOSS_SHUDDER - BOSS_HOLD), 0, 1), j = q > 0 && !REDUCED ? (((t * 34) | 0) % 2 ? 1 : -1) * (1 + Math.round(q * 3)) : 0;
    o.flash = k < 0.1;
    if (q > 0) { const w = Math.sin(k * 26) * 0.05 * q; o.sx = 1 + w; o.sy = 1 - w; }     // it bulges
    if (hasSheet(n)) drawSpr(g, n, 'hurt', 0, x + j, y, o); else R(g, x - 26 + j, y - 105, 52, 105, '#a5814e');
    return;
  }
  const f = k - BOSS_SHUDDER, len = Math.max(0.3, animLen(n, 'collapse') || 0.4);
  if (f < len) { if (hasSheet(n)) drawSpr(g, n, 'collapse', f, x, y, o); else R(g, x - 30, y - 60 + Math.round(f * 100), 60, Math.max(6, 60 - Math.round(f * 100)), '#a5814e'); return; }
  const h = f - len, pop = h < 0.16 ? 1 + (0.16 - h) * 1.6 : 1;                            // they pop up a little too large, then sit
  o.sy = pop; o.sx = 2 - pop;
  if (hasSheet(rv)) drawSpr(g, rv, 'idle', Math.max(0, h - 0.8), x, y, o);
  else for (let i = 0; i < 3; i++) R(g, x - 40 + i * 28, y - 22, 22, 22, '#a9774a');
}
function bossDownLen(def) { return BOSS_SHUDDER + Math.max(0.3, animLen(bossSheet(def), 'collapse') || 0.4); }          // when they are revealed
