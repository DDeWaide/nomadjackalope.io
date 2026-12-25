// ---------------------------------------------------------------------------
// Rule 'crowd' (Gate 13, episode 9): every ten seconds the crowd behind him doubles, and they are all him.
// They are a recording. Whatever he runs is taped, and the tape plays right behind him. While he gets on, it
// keeps its distance. When he stops, it stands still too and jerks closer, four jerks, `gap` seconds in all:
// then the first one has him (one hat), and the tape winds back 1.6 s. So: stopping is the danger, running is safe.
//
// The whole state is one Float32Array, st.x.crowd: a few numbers, then a ring of the last 512 units of his way.
// The way is kept by the place, not by the clock: for every 4 units of ground when he crossed it (seconds of
// running), how high he was and whether he was in the air. Standing about, hopping on the spot and running back
// are not on it. That is what makes them come by the shortest way.
//   events   heads n (it doubled, 2^n now), jerk k (4 = the last), himself, reads (one of them caught a printout)
// ---------------------------------------------------------------------------
const CROWD = { every: 10, col: 4, ring: 128, jerks: 4, touch: 0.078, back: 1.6, wind: 3.2, belt: 38, read: 1.5, draw: 13 };
// Places in the array: S where the first one is and HEAD where he is, both in seconds along the way; C0 and C1 the ends of the way
// in columns; EL since the last column; PX, PY him one step ago; BEAT until the next jerk; GO what is left of a jerk; BACK and READ
// timers; MODE 0 nobody, 1 playing, 2 standing, 3 winding back; X, Y the first one; K his column; GAP, LAG and what they were made
// for; NOM seconds a column takes at a run; SELF how often he has caught himself; WAY the ring, two numbers a column.
const CS = 0, CHEAD = 1, CC0 = 2, CC1 = 3, CEL = 4, CPX = 5, CPY = 6, CBEAT = 7, CGO = 8, CBACK = 9, CREAD = 10, CMODE = 11, CX = 12, CY = 13, CK = 14, CGAP = 15, CLAG = 16, CKEY = 17, CNOM = 18, CSELF = 19, CWAY = 20;
const CAIR = 1000;                                          // added to a height: he was in the air there
function crowdSlot(c) { return CWAY + ((c & (CROWD.ring - 1)) << 1); }
function crowdY(q, c) { const y = q[crowdSlot(c)]; return y > CAIR / 2 ? y - CAIR : y; }
function crowdT(q, c) { return q[crowdSlot(c) + 1]; }
function crowdHeads(st) { return Math.pow(2, Math.floor(st.t / CROWD.every + 1e-6)); }

// A new tape: flat ground to his left, him at its end.
function crowdBlank(q, x, y) {
  const c = Math.floor(x / CROWD.col), from = c - 100;
  for (let k = from; k <= c; k++) { const i = crowdSlot(k); q[i] = y; q[i + 1] = 10 + (k - from) * q[CNOM]; }
  q[CC0] = from; q[CC1] = c; q[CEL] = 0; q[CPX] = x; q[CPY] = y; q[CK] = c;
  crowdHead(q, x);
  q[CS] = q[CHEAD];
}
function crowdHead(q, x) { q[CHEAD] = crowdT(q, q[CC1]) + clamp(x / CROWD.col - q[CC1], 0, 1) * q[CNOM]; }
// Tape one step of him. A column takes as long as it took him, but no longer than a run or a clean jump would.
function crowdTape(q, p, dt) {
  const x0 = q[CPX], y0 = q[CPY], c = Math.floor(p.x / CROWD.col), nom = q[CNOM];
  let c1 = q[CC1];
  q[CEL] += dt;
  if (c > c1) {
    for (let k = c1 + 1; k <= c; k++) {
      const y = y0 + (p.y - y0) * clamp((k * CROWD.col - x0) / (p.x - x0), 0, 1), i = crowdSlot(k), rise = Math.abs(y - crowdY(q, k - 1));
      const t = crowdT(q, k - 1);
      q[i] = y + (p.ground ? 0 : CAIR); q[i + 1] = t + clamp(q[CEL], nom * 0.6, Math.max(nom * 1.3, rise / 240));
      q[CEL] = 0;
    }
    q[CC1] = c;
    if (q[CC0] < c - CROWD.ring + 2) q[CC0] = c - CROWD.ring + 2;
  } else if (c < c1) {
    if (c <= q[CC0]) { const s = q[CHEAD] - q[CS]; crowdBlank(q, p.x, p.y); q[CS] -= s; } else { q[CC1] = c; q[CEL] = nom; }
  }
  q[CPX] = p.x; q[CPY] = p.y;
  crowdHead(q, p.x);
}
// Where is somebody who is s seconds along the way? Fills CROWD_AT; near = a column to start looking from. Returns the column.
const CROWD_AT = { x: 0, y: 0, air: false, vy: 0 };
function crowdAt(q, s, near) {
  const A = CROWD_AT, c0 = q[CC0], c1 = q[CC1];
  let k = near < c0 ? c0 : (near > c1 ? c1 : near);
  while (k < c1 && crowdT(q, k + 1) <= s) k++;
  while (k > c0 && crowdT(q, k) > s) k--;
  const t = crowdT(q, k), y = crowdY(q, k), last = k >= c1;
  const n = last ? q[CNOM] : crowdT(q, k + 1) - t, f = clamp((s - t) / n, 0, 1), y1 = last ? q[CPY] : crowdY(q, k + 1);
  A.x = last ? Math.min(q[CPX], (k + f) * CROWD.col) : (k + f) * CROWD.col;
  if (s < t) A.x -= (t - s) * PHYS.run;                       // before the beginning of the tape: straight on to the left
  A.y = y + (y1 - y) * f; A.vy = (y1 - y) / n;
  A.air = q[crowdSlot(k)] > CAIR / 2 && (last || q[crowdSlot(k + 1)] > CAIR / 2);
  return k;
}
// The longer it goes on, the closer they run and the sooner they have him. Whoever gets caught a lot is given more time again:
// two doublings back for a life, less than one for a hat. The headcount itself never goes down.
function crowdPace(lv, st, q) {
  const n = Math.floor(st.t / CROWD.every + 1e-6), hot = lv.crowdHot && st.p.x > lv.crowdHot[0] && st.p.x < lv.crowdHot[1] ? 1 : 0, soft = 2 * st.deaths + Math.floor(q[CSELF] * 0.7), key = n * 200 + soft * 2 + hot;
  if (q[CKEY] === key) return;
  q[CKEY] = key;
  const k = Math.max(0, n - 1 - soft);
  q[CGAP] = 1.1 + 3.4 * Math.pow(0.74, k); q[CLAG] = 0.46 + 0.22 * Math.pow(0.8, k);
  if (hot) { q[CGAP] = Math.max(1, q[CGAP] * 0.72); q[CLAG] = 0.38; }
}

RULES.crowd = {
  build(lv, stage) {
    const hot = lv.chunks.lastIndexOf('last_call'), i = (stage.thoughts || []).findIndex((t) => t.on === 'seats');
    lv.belt = lv.belt || {}; lv.gate = lv.gate || [];
    if (hot >= 0) lv.crowdHot = [lv.starts[hot] * TILE + 16, lv.starts[hot + 1] * TILE];
    // What he thinks at the first seats is about the one behind him. So it waits, or comes early, until there is one.
    const k = lv.thoughts.findIndex((t) => t.i === i);
    if (k >= 0) lv.crowdLine = lv.thoughts.splice(k, 1)[0];
  },
  start(lv, st, hero) {
    const q = st.x.crowd = new Float32Array(CWAY + CROWD.ring * 2);
    q[CNOM] = CROWD.col / (PHYS.run * hero.speed); q[CKEY] = -1;
    crowdBlank(q, st.p.x, st.p.y); crowdPace(lv, st, q);
  },
  before(lv, st, inp, dt) {                                 // belts carry whoever stands on them
    const p = st.p;
    if (!p.ground || p.dead > 0 || p.ride >= 0) return;
    const b = lv.belt[Math.floor((p.y + 1) / TILE) * lv.w + Math.floor(p.x / TILE)];
    if (!b) return;
    const x = p.x + b * CROWD.belt * dt;
    if (!solidT(tileAt(lv, Math.floor((x + b * PW / 2) / TILE), Math.floor((p.y - 1) / TILE)))) p.x = x;
  },
  after(lv, st, inp, dt) {
    const q = st.x.crowd, p = st.p, n = Math.floor(st.t / CROWD.every + 1e-6), was = q[CHEAD];
    if (st.done) return;
    crowdTape(q, p, dt);
    crowdPace(lv, st, q);
    if (n > Math.floor((st.t - dt) / CROWD.every + 1e-6)) {
      emit(st, 'heads', p.x, p.y, n);
      if (n === 1) { q[CS] = q[CHEAD] - q[CLAG] - 0.9; q[CBEAT] = q[CGAP] / CROWD.jerks; }          // the first one comes in from the left
    }
    if (n < 1) return;
    this.safe(lv, st);
    const lag = q[CLAG], want = q[CHEAD] - lag, beat = q[CGAP] / CROWD.jerks, got = q[CHEAD] - was, runs = got >= 0.5 * dt;
    if (q[CBACK] > 0) {                                      // winding back, then for a moment nothing
      const d = Math.min(q[CBACK], dt * CROWD.wind);
      q[CBACK] -= d; q[CS] -= d; q[CMODE] = 3; q[CBEAT] = beat; q[CGO] = 0;
    } else if (q[CREAD] > 0) { q[CREAD] -= dt; q[CMODE] = 2; q[CBEAT] = beat; q[CGO] = 0; }
    else if (want > q[CS] + (runs ? 1e-4 : 0.02)) {          // he runs, or they still have to come up: the tape plays, a little faster when it is behind
      q[CS] = Math.min(want, q[CS] + dt * (1 + clamp((want - q[CS]) * 1.3, 0, 0.75))); q[CMODE] = 1; q[CBEAT] = beat; q[CGO] = 0;
    } else {
      q[CMODE] = 2;
      if (!runs && got > 0) q[CS] += got;                    // a moving walkway carries all of them
      if (q[CGO] > 0) { const d = Math.min(q[CGO], dt * 1.15); q[CS] += d; q[CGO] -= d; }
      if (!runs && p.inv <= 0 && p.stun <= 0 && (q[CBEAT] -= dt) <= 0) {      // he does not get on: closer
        q[CBEAT] += beat; q[CGO] += (lag - CROWD.touch) / CROWD.jerks;
        emit(st, 'jerk', q[CX], q[CY], Math.round(CROWD.jerks * (1 - (q[CHEAD] - q[CS] - q[CGO] - CROWD.touch) / (lag - CROWD.touch))));
      }
    }
    if (q[CS] > q[CHEAD]) q[CS] = q[CHEAD];
    q[CK] = crowdAt(q, q[CS], q[CK]); q[CX] = CROWD_AT.x; q[CY] = CROWD_AT.y;
    if (q[CMODE] !== 3 && p.dead <= 0 && overlap(p.x, p.y, PW, PH, q[CX], q[CY], 8, 18) && (p.frenzy > 0 || hurtPlayer(lv, st, 1, p.x - 6, 'himself'))) {
      q[CBACK] = CROWD.back; q[CREAD] = 0; q[CMODE] = 3; q[CSELF]++;
      emit(st, 'himself', q[CX], q[CY]);
    }
  },
  // The blocks this rule brings are safe ground as well: after a fall he should not start before the plane again.
  safe(lv, st) {
    const p = st.p, x = Math.floor(p.x / TILE), y = Math.floor(p.y / TILE);
    if (p.ground && p.ride < 0 && tileAt(lv, x, y) === T_BOX && solidT(tileAt(lv, x - 1, y)) && solidT(tileAt(lv, x + 1, y))) { p.safeX = x * TILE + 8; p.safeY = y * TILE; }
  },
  // He was put somewhere else. After a fall the tape is cut at that place, after a new start it is blank.
  moved(lv, st, why) {
    const q = st.x.crowd, p = st.p, c = Math.floor(p.x / CROWD.col), old = q[CHEAD] - q[CS];
    q[CREAD] = q[CGO] = 0; q[CMODE] = 3;
    if (why === 'fall' && c > q[CC0] + 60 && c <= q[CC1] && Math.abs(crowdY(q, c) - p.y) < 4) {
      const s = q[CS];
      q[CC1] = c; q[CPX] = p.x; q[CPY] = p.y; q[CEL] = 0; crowdHead(q, p.x);
      q[CS] = Math.min(s, q[CHEAD] - 0.25); q[CBACK] = CROWD.back;
      return;
    }
    crowdBlank(q, p.x, p.y);
    q[CS] = q[CHEAD] - Math.max(old, q[CLAG] + CROWD.back); q[CBACK] = why === 'fall' ? 0.6 : 1.5;
  },
  // A printout in the face of the first one: he stops to read it. Of course he does.
  shot(lv, st, s) {
    const q = st.x.crowd;
    if (st.t < CROWD.every || q[CMODE] === 3 || q[CREAD] > 0 || !overlap(s.x, s.y, 6, 6, q[CX], q[CY], 14, 22)) return false;
    q[CREAD] = CROWD.read;
    emit(st, 'reads', q[CX], q[CY]); addScore(st, 50, q[CX], q[CY] - 26);
    return true;
  },
};

// ---------------------------------------------------------------------------
// The picture. Every one of them is his own sheet, on his own way, a little later. They are painted on a layer of their
// own: the furthest first, each row dimmed and cooled before the next one comes in front. When the tape stands still or
// winds back, that layer is laid down in torn strips, as a worn cassette would show it.
// ---------------------------------------------------------------------------
const CROWD_GAP = [0, 0, 0.2, 0.13, 0.082, 0.074, 0.07, 0.066, 0.062];      // seconds between two of them, by doublings
const CROWD_MASS = [0, 0, 0, 0, 7, 12, 17, 20, 22];                          // heads behind them that are only a shape
const CROWD_SHIFT = [0, 36, 42, 50, 58, 64, 68, 70, 72];                    // px he is moved over, so that they have room
const CROWD_SORRY = ['EXCUSE ME.', 'SORRY, ME.', 'AFTER ME.', 'WAS I NEXT?'];
let CROWD_L = null;                                         // the layers: what they are, and the light on their edges
const CROWD_COLS = new Int32Array(40);                      // where on the tape each one was found last
function crowdLayers() {
  if (CROWD_L) return CROWD_L;
  const mk = () => { const c = makeCanvas(W, H), g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; };
  return (CROWD_L = { body: mk(), rim: mk() });
}
function crowdSpan(n) { return Math.max(crowdDrawn(n) * CROWD_GAP[Math.min(8, n + 1)], CROWD_MASS[Math.min(8, n)] * 0.046 + 0.12); }      // seconds from the first to the last
function crowdLaps(n) { return n > 4 ? 2 : 1; }               // how often that row goes through the door at the end
function crowdInto(q, s, n) { const k = s > q[CHEAD] ? Math.floor((s - q[CHEAD]) / crowdSpan(n)) + 1 : 0; return k && k < crowdLaps(n) ? s - k * crowdSpan(n) : s; }
function crowdDrawn(n) { return n < 1 ? 0 : Math.min(CROWD.draw + 1, Math.pow(2, n) - 1); }
function crowdBehind(i, n) {                                // seconds behind the first one; the order is never quite even
  const g = CROWD_GAP[Math.min(8, n + 1)];
  return i ? i * g + (hash01(i * 13 + 5) - 0.5) * g * 0.8 : 0;
}
// Number i of them now. When the crowd doubles, each new one steps out of one who was there before.
function crowdPlace(C, i) {
  const n = C.n, b = crowdBehind(i, n), k = C.nT / 0.7;
  if (k >= 1 || n < 2) return b;
  return lerp(crowdBehind(i % crowdDrawn(n - 1), n - 1), b, ease(k));
}
const CROWD_POSE = { anim: 'run', frame: 0, t: 0 };
function crowdPose(q, first, t) {                           // of whoever crowdAt was asked for last
  const A = CROWD_AT, P = CROWD_POSE;
  P.t = 0;
  if (first && q[CREAD] > 0) { P.anim = 'idle'; P.frame = undefined; P.t = t; }
  else if (A.air) { P.anim = A.vy < 40 ? 'jump' : 'fall'; P.frame = A.vy < 40 ? (A.vy < -70 ? 0 : 1) : (A.x >> 4) & 1; }
  else if (first && q[CMODE] === 2 && q[CHEAD] - q[CS] < q[CLAG] * 0.62) { P.anim = 'toss'; P.frame = 1; }          // he can nearly touch himself
  else { P.anim = 'run'; P.frame = mod(Math.floor(A.x * S / 14.5), 8); }
  return P;
}
const CO = { flip: false, a: 1, frame: undefined, sil: undefined };
function crowdPaint(scene, st, cam, t) {
  const L = crowdLayers(), C = scene.crowd, q = st.x.crowd, g = L.body.g, r = L.rim.g, name = heroArt(), n = C.n, count = crowdDrawn(n), go = C.go;
  C.x0 = 1e9; C.x1 = -1e9; C.y0 = 1e9; C.y1 = -1e9;
  if (!count || C.out > 0.999 || !hasSheet(name)) return false;
  const lead = q[CX] * S - cam;
  if (lead < -70 && !go) return false;                      // all of them are out of the picture
  g.globalCompositeOperation = r.globalCompositeOperation = 'source-over'; g.globalAlpha = r.globalAlpha = 1;
  g.clearRect(0, 0, W, H); r.clearRect(0, 0, W, H);
  const reach = (x, y) => { C.x0 = Math.min(C.x0, x - 34); C.x1 = Math.max(C.x1, x + 34); C.y0 = Math.min(C.y0, y - 64); C.y1 = Math.max(C.y1, y + 6); };
  const cool = (col, a) => { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; };
  const exit = scene.lv.exit ? scene.lv.exit.x : 1e9;
  // the mass: shapes, half a head taller, two glints where the glasses are
  const mass = CROWD_MASS[Math.min(8, n)];
  for (let j = mass - 1; j >= 0; j--) {
    const s0 = q[CS] + go - 0.1 - j * 0.046 - hash01(j * 7 + 2) * 0.04, s = go ? crowdInto(q, s0, n) : s0, k = 16 + j;
    CROWD_COLS[k] = crowdAt(q, s, CROWD_COLS[k]);
    const x = Math.round(CROWD_AT.x * S - cam), y = Math.round(CROWD_AT.y * S) - 8 - Math.round(hash01(j * 5 + 1) * 12);
    if (x < -44 || CROWD_AT.x > exit || (go && s > q[CHEAD])) continue;
    const P = crowdPose(q, false, t), dark = j % 2 ? '#070c18' : '#0d1528';
    CO.frame = P.frame; CO.sil = dark; CO.a = 1;
    drawSpr(g, name, P.anim, P.t, x, y, CO); reach(x, y);
    if (mod(t * 0.6 + j * 0.37, 2.4) > 0.09) { const c = q[CMODE] === 2 ? '#ff8b96' : '#8fc4ff'; R(g, x + 12, y - 45, 2, 1, c); R(g, x + 16, y - 45, 2, 1, c); }
  }
  // the three rows
  for (let row = 2; row >= 0; row--) {
    let any = false;
    for (let i = count - 1; i >= 0; i--) {
      if ((n < 3 ? 0 : (n < 4 ? i % 2 : i % 3)) !== row) continue;
      const s0 = q[CS] + go - crowdPlace(C, i), s = go ? crowdInto(q, s0, n) : s0;
      CROWD_COLS[i] = crowdAt(q, s, CROWD_COLS[i]);
      const x = Math.round(CROWD_AT.x * S - cam), y = Math.round(CROWD_AT.y * S) - row * 3, P = crowdPose(q, i === 0, t);
      if (x < -44 || CROWD_AT.x > exit || (go && s > q[CHEAD])) continue;
      const fresh = n > 1 && C.nT < 0.16 && i >= crowdDrawn(n - 1), lit = go && exit - CROWD_AT.x < 9;           // one step before the door he is only light
      CO.frame = P.frame; CO.sil = fresh || lit ? '#dcebff' : undefined; CO.a = 1;
      drawSpr(g, name, P.anim, P.t, x, y, CO); any = true; reach(x, y);
      if (row < 2) {                                        // its lit edge; whoever is in front of an edge covers it
        const m = Assets.meta(name), im = Assets.img(name), e = rimSheet(name, '#86c5ff', -1), f = animFrame(m, P.anim, P.t, P.frame), sx = (f % m.cols) * m.cell[0], sy = Math.floor(f / m.cols) * m.cell[1];
        r.globalCompositeOperation = 'destination-out'; r.globalAlpha = 1; r.drawImage(im, sx, sy, m.cell[0], m.cell[1], x - m.anchor[0], y - m.anchor[1], m.cell[0], m.cell[1]);
        r.globalCompositeOperation = 'source-over'; r.globalAlpha = (row ? 0.36 : 0.72) * clamp(1 - i * 0.05, 0.3, 1);
        if (e) r.drawImage(e, sx, sy, m.cell[0], m.cell[1], x - m.anchor[0], y - m.anchor[1], m.cell[0], m.cell[1]);
      }
    }
    if (any && row) cool('#0a1430', row === 2 ? 0.42 : 0.34);
  }
  // colder and darker, the further back
  if (C.x1 > C.x0) {
    const q0 = Math.max(0, C.x0), grad = g.createLinearGradient(Math.max(C.x1 - 30, q0 + 1), 0, Math.min(q0, C.x1 - 190), 0);
    grad.addColorStop(0, 'rgba(30,58,122,0.34)'); grad.addColorStop(0.28, 'rgba(18,36,82,0.52)'); grad.addColorStop(1, 'rgba(4,9,24,0.84)');
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = grad; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  }
  return C.x1 > C.x0;
}
// Lays a layer down: whole while the tape plays, in torn strips while it does not.
function crowdLay(g, src, C) {
  const a = REDUCED ? 0 : C.tear, x = Math.max(0, C.x0 - 20), w = Math.min(W, C.x1 + 20) - x;
  if (w <= 0) return;
  let y = Math.max(0, C.y0);
  const end = Math.min(H, C.y1);
  if (a < 0.6) { g.drawImage(src, x, y, w, end - y, x, y, w, end - y); return; }
  for (let i = 0; y < end; i++) {
    const h = Math.min(end - y, 5 + Math.floor(hash01(i * 7 + 1) * 13)), k = hash01(i * 31 + C.beat * 17), o = k < 0.45 ? Math.round((hash01(i * 11 + C.beat * 5) - 0.5) * 2 * a) : 0;
    g.drawImage(src, x, y, w, h, x + o, y, w, h);
    y += h;
  }
}

// ---- the board over his head: a split-flap counter ------------------------------------------------------------------
const FLAP_W = 18, FLAP_H = 26, FLAPS = {};
function flapCell(ch) {                                     // one plate with one character, painted once
  if (FLAPS[ch]) return FLAPS[ch];
  const c = makeCanvas(FLAP_W, FLAP_H), g = c.getContext('2d'), m = FLAP_H >> 1;
  R(g, 0, 0, FLAP_W, FLAP_H, '#05070d'); R(g, 1, 1, FLAP_W - 2, m - 1, '#232b3b'); R(g, 1, 1, FLAP_W - 2, 1, '#46536c'); R(g, 1, m + 1, FLAP_W - 2, m - 1, '#181e2b'); R(g, 1, m + 1, FLAP_W - 2, 1, '#2c3548');
  if (ch !== ' ') txt(g, ch, Math.floor(FLAP_W / 2) + 1, 3, 'head', '#ffe7b0', { align: 'c' });
  g.globalAlpha = 0.14; R(g, 1, m + 1, FLAP_W - 2, m, '#05070d'); g.globalAlpha = 1;       // the lower half lies in the shade of the upper one
  R(g, 0, m, FLAP_W, 1, '#05070d'); R(g, 0, m - 1, 1, 3, '#7d8aa4'); R(g, FLAP_W - 1, m - 1, 1, 3, '#7d8aa4');
  return (FLAPS[ch] = c);
}
function flapText(heads) { return heads >= 1048576 ? 'FULL' : String(heads); }
function flapTo(C, s, quick) {                              // turn the board to s: every cell runs through a few plates first, or goes straight there
  while (s.length < Math.max(2, C.cells.length)) s = ' ' + s;
  while (C.cells.length < s.length) C.cells.unshift({ a: ' ', b: ' ', k: 1, left: 0, to: ' ' });
  C.cells.forEach((q, i) => { if (q.to !== s[i]) { q.to = s[i]; q.left = quick ? 1 : 3 + (s.length - 1 - i) * 2; } });
}
function flapStep(C, dt) {
  let on = false;
  C.cells.forEach((q, i) => {
    if (q.k < 1) { q.k += dt / 0.06; on = true; }
    if (q.k >= 1) { q.k = 1; q.a = q.b; if (q.left > 0) { q.left--; q.k = 0; q.b = q.left ? '0123456789'[Math.floor(hash01(C.flips++ * 7 + i) * 10)] : q.to; } }
  });
  if (on && (C.clack -= dt) <= 0) { C.clack = 0.06; sfx('flap', { vol: 0.5 }); }
}
function flapDraw(g, q, x, y) {
  const m = (FLAP_H >> 1) + 1, a = flapCell(q.a), b = flapCell(q.b);
  if (q.k >= 1) { g.drawImage(b, x, y); return; }
  g.drawImage(b, 0, 0, FLAP_W, m, x, y, FLAP_W, m); g.drawImage(a, 0, m, FLAP_W, FLAP_H - m, x, y + m, FLAP_W, FLAP_H - m);
  if (q.k < 0.5) { const h = Math.max(1, Math.round(m * (1 - q.k * 2))); g.drawImage(a, 0, 0, FLAP_W, m, x, y + m - h, FLAP_W, h); }
  else { const h = Math.max(1, Math.round((FLAP_H - m) * (q.k * 2 - 1))); g.drawImage(b, 0, m, FLAP_W, FLAP_H - m, x, y + m, FLAP_W, h); }
}
function crowdBoard(g, C, st, t) {
  const q = st.x.crowd, lab = txtW('HEADCOUNT', 'ui', 1), w = lab + 8 + C.cells.length * (FLAP_W + 1) - 1, x = Math.round(W / 2 - w / 2), y = 24, hot = C.jerkT < 0.5 || C.touchT < 1;
  const near = q[CMODE] === 2 && C.n > 0 && !st.done ? clamp(CROWD.jerks * (1 - (q[CHEAD] - q[CS] - CROWD.touch) / (q[CLAG] - CROWD.touch)), 0, 4) : 0;
  R(g, x + 8, 0, 2, y - 4, '#0a0d15'); R(g, x + w - 10, 0, 2, y - 4, '#0a0d15'); R(g, x + 8, 0, 1, y - 4, '#3a465c'); R(g, x + w - 10, 0, 1, y - 4, '#3a465c');
  R(g, x - 7, y - 3, w + 14, FLAP_H + 7, '#05060b'); R(g, x - 6, y - 4, w + 12, FLAP_H + 9, '#05060b');
  R(g, x - 5, y - 3, w + 10, FLAP_H + 6, hot && ((t * 12) | 0) % 2 ? '#7d1424' : '#333f54'); R(g, x - 5, y - 3, w + 10, 1, '#6d7f9e'); R(g, x - 4, y - 2, w + 8, FLAP_H + 4, '#0b0e17');
  txt(g, 'HEADCOUNT', x, y + 4, 'ui', C.nT < 0.9 && ((t * 10) | 0) % 2 ? '#ffffff' : AMBER, { sp: 1 });
  for (let i = 0; i < 4; i++) {                             // four lamps: how many jerks he has left
    const on = near > i + 0.15, lx = x + i * 11;
    R(g, lx, y + 18, 8, 4, '#05070d'); R(g, lx + 1, y + 19, 6, 2, on ? (near > 2.6 && ((t * 9) | 0) % 2 ? '#ffffff' : RED) : '#2b2436');
  }
  for (let i = 0; i < C.cells.length; i++) flapDraw(g, C.cells[i], x + lab + 8 + i * (FLAP_W + 1), y);
}

// ---- the place: what the chunks of 06e_chunks_gate.js put there -----------------------------------------------------
// The dresser of the levels does not know these blocks. Whatever he has put behind one of them is taken away again.
function gateTidy(V, lv) {
  const gone = [];
  V.props.forEach((p, i) => { if (lv.gate.some((q) => q[3] === 7 && p.x - p.w / 2 < q[2] * TPX + 5 && p.x + p.w / 2 > q[1] * TPX - 5)) gone.push(i); });
  gone.forEach((i) => {
    const p = V.props[i], a = Math.floor(p.x - p.w / 2) - 2, w = Math.ceil(p.w) + 4;
    gateOnStrips(V, a, a + w, (g) => {
      g.clearRect(a, GROUND_Y - p.h - 2, w, p.h + 2);
      if (V.tiles) for (let tx = Math.floor(a / TPX); tx <= Math.floor((a + w) / TPX); tx++) { const x = Math.max(a, tx * TPX), e = Math.min(a + w, (tx + 1) * TPX); if (e > x) g.drawImage(V.tiles, mod(x, 256), 0, e - x, 16, x, GROUND_Y - 16, e - x, 16); }
    });
  });
  V.lights = V.lights.filter((l) => gone.indexOf((l.s - 3) / 7) < 0);
  V.props = V.props.filter((p, i) => gone.indexOf(i) < 0);
}
function gateOnStrips(V, a, b, fn) {                        // paint into the finished level, in world px
  for (let i = 0; i < V.strips.length; i++) {
    const o = i * STRIP_W - STRIP_PAD;
    if (b < o || a > o + V.strips[i].width) continue;
    const g = V.strips[i].getContext('2d');
    g.save(); g.setTransform(1, 0, 0, 1, -o, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; fn(g); g.restore();
  }
}
// The ropes run zigzag over the shining floor, from the posts he has to jump to a second row further back.
function gateMaze(V, x0) {
  const back = [1.2, 8.5, 15.5, 22.6], front = [5, 12, 19], pts = [];
  back.forEach((b, i) => { pts.push([x0 + b * TPX, 237, 211]); if (front[i] !== undefined) pts.push([x0 + (front[i] + 0.5) * TPX, 256, 227]); });
  gateOnStrips(V, x0, x0 + 26 * TPX, (g) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], n = Math.round((b[0] - a[0]) / 4);
      for (let k = 0; k <= n; k++) { const u = k / n, x = Math.round(lerp(a[0], b[0], u)), y = Math.round(lerp(a[2], b[2], u) + Math.sin(u * Math.PI) * 5); R(g, x, y, 4, 4, '#4f1420'); R(g, x, y, 4, 1, '#7c2130'); R(g, x, Math.round(lerp(a[1], b[1], u)) + 1, 4, 1, 'rgba(4,6,12,0.35)'); }
    }
    pts.forEach((q, i) => { if (i % 2) return; const x = Math.round(q[0]); R(g, x - 6, q[1], 13, 2, '#1b2434'); R(g, x - 4, q[1] - 1, 9, 1, '#33425a'); R(g, x - 1, q[2] - 2, 3, q[1] - q[2] + 2, '#2a3548'); R(g, x - 1, q[2] - 2, 1, q[1] - q[2] + 2, '#5f7596'); R(g, x - 2, q[2] - 3, 5, 2, '#6f86a8'); });
  });
}
// A moving walkway: ridges, a comb at both ends, amber arrows in the floor that run with it, and behind him the glass with its handrail.
function gateWalk(g, q, cam, t) {
  const x = q[1] * TPX - cam, w = (q[2] - q[1]) * TPX, a = Math.max(-8, x), b = Math.min(W + 8, x + w), s = REDUCED ? 0 : t * CROWD.belt * S, y = GROUND_Y;
  if (b <= a) return;
  g.globalAlpha = 0.13; R(g, a, 217, b - a, 29, '#9cc4ff'); g.globalAlpha = 0.1; for (let k = Math.floor(a / 96); k * 96 < b + 60; k++) { const gx = k * 96 - mod(cam, 96); if (gx > a && gx + 26 < b) for (let i = 0; i < 29; i += 2) R(g, gx + 14 - (i >> 1), 217 + i, 9, 2, '#e4f1ff'); }
  g.globalAlpha = 1;
  R(g, a, 246, b - a, 5, '#101725'); R(g, a, 246, b - a, 1, '#4a5c7c');
  for (let k = Math.ceil((a - x) / 64); x + k * 64 < b; k++) { R(g, x + k * 64, 217, 1, 29, '#4a5c7c'); }
  R(g, a - (a > -8 ? 5 : 0), 211, b - a + (b < W + 8 ? 5 : 0) + (a > -8 ? 5 : 0), 6, '#05070c'); R(g, a, 211, b - a, 1, '#56678a');
  for (let k = Math.floor((a - x - s) / 46); x + s + k * 46 < b; k++) { const gx = Math.round(x + s + k * 46); if (gx > a && gx + 9 < b) R(g, gx, 212, 9, 1, '#93a8cc'); }
  // the floor
  R(g, a, y, b - a, 11, '#0a0d15'); R(g, a, y, b - a, 1, '#c9dcff'); R(g, a, y + 10, b - a, 1, '#39465e');
  for (let k = Math.floor((a - x - s) / 6); x + s + k * 6 < b; k++) { const gx = Math.round(x + s + k * 6); if (gx > a && gx + 2 < b) R(g, gx, y + 2, 2, 7, '#1d2636'); }
  for (let k = Math.floor((a - x - s) / 52); x + s + k * 52 < b; k++) {
    const gx = Math.round(x + s + k * 52);
    if (gx < a + 4 || gx + 18 > b) continue;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { R(g, gx + j * 6 + i, y + 2 + i, 2, 1, '#ffb347'); R(g, gx + j * 6 + i, y + 8 - i, 2, 1, '#ffb347'); }
  }
  [x, x + w - 9].forEach((ex) => { if (ex > -10 && ex < W) { R(g, ex, y, 9, 11, '#c98f1e'); R(g, ex, y, 9, 1, '#ffe08a'); for (let i = 0; i < 9; i += 2) R(g, ex + i, y + 3, 1, 8, '#6d4a0c'); } });
}
const GATE_SIGNS = { queue: [[8.4, 'NO STOPPING']], last_call: [[4.6, 'LAST CALL'], [21, 'NO STOPPING']] };
function gateSign(g, s, cam, lit) {                         // hangs from the ceiling: black glass, amber letters, two arrows
  const w = txtW(s.text, 'body', 1) + 48, x = Math.round(s.x - cam - w / 2), y = 60;
  if (x > W || x + w < 0) return;
  if (!lit) {
    R(g, x + 10, 0, 2, y, '#0a0d15'); R(g, x + 10, 0, 1, y, '#33425a'); R(g, x + w - 12, 0, 2, y, '#0a0d15'); R(g, x + w - 12, 0, 1, y, '#33425a');
    R(g, x - 1, y - 1, w + 2, 27, '#05060b'); R(g, x, y, w, 25, '#34425a'); R(g, x + 1, y + 1, w - 2, 1, '#8093b5'); R(g, x + 2, y + 2, w - 4, 21, '#0a0c14'); R(g, x + 2, y + 2, w - 4, 1, '#1b2233');
    return;
  }
  const c = '#ffb52e';
  txt(g, s.text, x + 9, y + 5, 'body', c, { sp: 1 });
  for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { R(g, x + w - 28 + j * 9 + i, y + 7 + i, 3, 1, c); R(g, x + w - 28 + j * 9 + i, y + 17 - i, 3, 1, c); }
  glow(g, x + w / 2, y + 12, 64, '#ff9a2e', 0.16);
}

// ---- the hooks (see 15_scene_play.js) ----------------------------------------------------------------------------------
RULES.crowd.view = {
  assets: [],
  build(scene) {
    const lv = scene.lv, V = scene.V, own = scene.wantOff, C = scene.crowd = { n: 0, nT: 9, jerkT: 9, jerk: 0, touchT: 9, shift: 0, tear: 0, clock: 0, beat: 0, foot: 0, go: 0, out: 0, nth: 0, said: -1, told: 0, on: false,
      mur: 0, clack: 0, flips: 0, cells: [{ a: ' ', b: ' ', k: 1, left: 0, to: ' ' }, { a: '1', b: '1', k: 1, left: 0, to: '1' }], signs: [], high: {}, x0: 0, x1: -1, y0: 0, y1: 0 };
    scene.wantOff = function () { return own.call(this) + ((this.lookDir || 1) > 0 ? C.shift : 0); };         // he is moved over: they need the room
    scene.cardAt = () => (C.n ? 1.15 + 0.6 * crowdLaps(C.n) : 0.55);              // first they all follow him in, then the file card
    const lamps = scene.lampGlow;                            // a lamp somebody stands in front of does not shine through him
    scene.lampGlow = function (g, cam, t) {
      if (!C.on) { lamps.call(this, g, cam, t); return; }
      V.lights.forEach((l) => { const x = l.x - cam; l.own = l.p; if (x > C.x0 + 8 && x < C.x1 - 8 && l.y > C.y0) l.p *= 0.22; });
      lamps.call(this, g, cam, t); V.lights.forEach((l) => { l.p = l.own; });
    };
    gateTidy(V, lv);
    lv.gate.forEach((q) => { if (q[3] === 7) V.edges.push([q[1] * TPX, q[2] * TPX, q[3] * TPX, true, true, true]); });
    lv.chunks.forEach((c, i) => {
      if (c === 'queue') gateMaze(V, lv.starts[i] * TPX);
      (GATE_SIGNS[c] || []).forEach((s) => C.signs.push({ x: (lv.starts[i] + s[0]) * TPX, text: s[1] }));
    });
  },
  update(scene, dt) {
    const C = scene.crowd, st = scene.st, q = st.x.crowd, p = st.p, n = Math.floor(st.t / CROWD.every + 1e-6), far = q[CHEAD] - q[CS] - q[CLAG];
    if (!C) return;
    C.nT += dt; C.jerkT += dt; C.touchT += dt; C.clock += dt; C.beat = Math.floor(C.clock * 14);
    if (C.n !== n && !st.done) { C.n = n; C.nT = 0; flapTo(C, flapText(Math.pow(2, n))); }
    C.tear = q[CMODE] === 3 ? 11 : (C.nT < 0.3 && n > 1 ? 7 : (q[CMODE] === 2 && n > 0 && !st.done ? (C.jerkT < 0.14 ? 8 : 2.6) : 0));
    const near = n < 1 ? 0 : clamp(1.15 - far, 0, 1);
    if (!st.done) C.shift += (CROWD_SHIFT[Math.min(8, n)] * (0.35 + 0.65 * near) - C.shift) * Math.min(1, dt * 1.3);
    flapStep(C, dt);
    if (C.said > 0 && (C.said -= dt) <= 0 && scene.lv.crowdLine && p.dead <= 0) { const l = scene.lv.crowdLine; scene.say(l.text, l.face, 'l' + scene.i + 't' + l.i); }
    if (st.done) { this.pour(scene, C, dt); return; }
    if (n < 1 || p.dead > 0) return;
    // their feet, all of them at once: heard from the first one on, felt from the second doubling on
    const f = Math.floor(q[CX] * S / 14.5);
    if (f !== C.foot) {
      C.foot = f;
      if (q[CMODE] === 1 && (f & 3) === 1 && near > 0.2) {
        sfx('step_' + scene.surface, { vol: 0.3 + 0.35 * near, pan: -0.45, rate: 0.82 });
        if (n > 1) kick(0.45 + 0.3 * Math.min(6, n - 1), 0.12);
        if (n > 2 && !REDUCED) fx('dust', q[CX] * S - hash01(f) * 90, q[CY] * S - 1, { n: 1 + (n > 4 ? 1 : 0), pow: 0.7, dir: -1, col: SURFACE.tile.col });
      }
    }
    const c = SFX.clips && SFX.clips.crowd;                  // the murmur
    if (c && (C.mur -= dt) <= 0) { C.mur = c.loop ? 0 : Math.max(0.4, c.t[0][1] * 0.8); sfx('crowd', { vol: Math.min(1, 0.12 + n * 0.13) * (0.35 + 0.65 * near), pan: -0.4 }); }
  },
  // The way out is a link. He follows it, and then every single one of them does.
  pour(scene, C, dt) {
    const st = scene.st, q = st.x.crowd, A = scene.A, x = scene.lv.exit.x, k = clamp((scene.endT - 0.12) / 0.3, 0, 1);
    if (!C.n) return;
    if (!A.hide) { A.pose = 'run'; A.poseF = Math.floor(scene.endT * 14) % 8; A.poseT = 0; A.ox = (x - st.p.x) * S * k; if (k >= 1) { A.hide = true; flash('#9fc0ff', 0.2, 0.15); fx('ring', x * S, st.p.y * S - 30, { r: 40, col: '#9fc0ff' }); } }
    if (scene.endT < 0.3) return;
    C.go += dt * 1.6; C.tear = 0;
    const heads = Math.pow(2, C.n), wait = q[CHEAD] - q[CS] - 0.05, in1 = clamp((C.go - wait) / (crowdSpan(C.n) * crowdLaps(C.n) - 0.06), 0, 1), nth = Math.floor(in1 * 12);
    if (nth === C.nth) return;
    C.nth = nth; flapTo(C, flapText(Math.floor(heads * (1 - in1))), true); C.out = in1;
    if (nth) { fx('ring', x * S, st.p.y * S - 30, { r: 24 + (nth % 3) * 9, col: '#7fb0ff' }); fx('star', x * S, st.p.y * S - 26, { n: 3, col: ['#ffffff', '#9fc8ff'] }); kick(1.4, 0.1); sfx('step_' + scene.surface, { vol: 0.8, rate: 0.85 + in1 * 0.5 }); }
  },
  on(scene, e) {
    const C = scene.crowd, st = scene.st, q = st.x.crowd, x = e[1] * S, y = e[2] * S;
    if (!C) return false;
    switch (e[0]) {
      case 'heads':
        C.n = e[3]; C.nT = 0; C.jerk = 0; flapTo(C, flapText(Math.pow(2, C.n)));
        sfx('chime'); kick(1 + 0.5 * Math.min(6, C.n), 0.35);
        if (C.n === 1) C.said = 1.4;
        return true;
      case 'jerk':
        C.jerk = e[3]; C.jerkT = 0;
        if (x < scene.camX - 60) return true;
        sfx('land', { vol: 0.35 + 0.12 * C.jerk, pan: -0.4, rate: 0.72 }); sfx('step_' + scene.surface, { vol: 0.7, pan: -0.4, rate: 0.7 });
        kick(0.8 + 0.5 * C.jerk, 0.13); fx('dust', x, y - 1, { n: 2, dir: 1, pow: 0.7, col: SURFACE.tile.col });
        if (C.jerk > 1 && C.told < 2 && !scene.msg) { C.told++; scene.shout('KEEP MOVING.', RED, 1.2); }
        return true;
      case 'himself':
        C.touchT = 0; C.jerkT = 9;
        Post.glitch(1, 0.4); sfx('glitch', { vol: 1.2 });
        if (q[CSELF] > 1) Pops.pop(x, y - 64, CROWD_SORRY[q[CSELF] % CROWD_SORRY.length], '#a9cfff', 0); else scene.shout('I CAUGHT ME.', RED, 2, null, 'ONLY WHEN I STOP.');
        return true;
      case 'reads': sfx('page', { pan: -0.4 }); fx('paper', x, y - 34, { n: 3, pow: 0.4 }); Pops.pop(x, y - 60, 'HMM. GO ON.', PAPER, 0); return true;
      default: return false;
    }
  },
  tiles(g, lv, st, cam, t, scene) {
    const C = scene.crowd;
    C.signs.forEach((s) => gateSign(g, s, cam, false));
    for (let i = 0; i < lv.gate.length; i++) {
      const q = lv.gate[i], belt = q[0] === 'belt';
      if (q[1] * TPX - cam > W + 70 || q[2] * TPX - cam < -70) continue;
      if (belt && q[3] === GROUND_ROW) { gateWalk(g, q, cam, t); continue; }
      const dir = belt ? lv.belt[q[3] * lv.w + q[1]] : 0;
      let ok = false;
      if (typeof drawGateBlock === 'function') {             // painted by the artist of the gate (04_theme_gate.js), who thinks of belts on the floor
        if (belt && q[3] < 7) { g.save(); g.translate(0, (q[3] - 7) * TPX); ok = drawGateBlock(g, C.high[i] || (C.high[i] = ['belt', q[1], q[2], 7]), cam, t, dir); g.restore(); } else ok = drawGateBlock(g, q, cam, t, dir);
      }
      if (ok) continue;
      R(g, q[1] * TPX - cam, q[3] * TPX, (q[2] - q[1]) * TPX, belt ? 20 : TPX, '#3a4660'); R(g, q[1] * TPX - cam, q[3] * TPX, (q[2] - q[1]) * TPX, 3, '#c9dcff');
    }
  },
  mid(g, lv, st, cam, t, scene) {
    const C = scene.crowd, q = st.x.crowd;
    C.on = crowdPaint(scene, st, cam, t);
    if (!C.on) return;
    // the dark they bring along, and one long shadow under all of them
    const w = 440, pool = shade('crowdPool', w, 190, '#04050b', (u, v) => { const b = (1 - u) * w - 26; return Math.pow(clamp(b / 130, 0, 1), 0.9) * clamp((w - 26 - b) / 110, 0, 1) * clamp(Math.sin(Math.min(1, v * 1.25) * 1.5708) * 1.15, 0, 1) * (v > 0.9 ? (1 - v) * 10 : 1); });
    g.globalAlpha = clamp(0.25 + C.n * 0.12, 0, 0.9) * (1 - C.out); g.drawImage(pool, Math.round(C.x1 - w), 74); g.globalAlpha = 1;
    for (let i = Math.min(6, crowdDrawn(C.n)) - 1; i >= 0; i--) { crowdAt(q, C.go ? crowdInto(q, q[CS] + C.go - crowdPlace(C, i), C.n) : q[CS] - crowdPlace(C, i), CROWD_COLS[i]); if (!lv.exit || CROWD_AT.x < lv.exit.x) dropShade(g, lv, CROWD_AT.x, CROWD_AT.y, 30, cam); }
    crowdLay(g, CROWD_L.body.c, C);
  },
  light(L, lv, st, cam, t, scene) {
    const C = scene.crowd, q = st.x.crowd;
    if (st.p.dead <= 0 && C.n) Light.point(st.p.x * S - cam, st.p.y * S - 28, 120, '#ffcf96', 0.4);          // he is the warm one
    if (C.on) { const x = q[CX] * S - cam, y = q[CY] * S - 26; Light.point(x, y, 96, '#a9c6ff', 0.5); Light.point(x - 70, y - 4, 190, '#6f93e6', 0.3 + 0.05 * Math.min(6, C.n)); }
    for (let i = 0; i < C.signs.length; i++) Light.point(C.signs[i].x - cam, 72, 90, '#ffb347', 0.5);
    for (let i = 0; i < lv.gate.length; i++) { const b = lv.gate[i]; if (b[3] !== GROUND_ROW) continue; for (let x = b[1] * TPX + 40; x < b[2] * TPX; x += 120) Light.point(x - cam, GROUND_Y - 6, 110, '#ffcf8a', 0.42); }
  },
  glow(g, lv, st, cam, t, scene) {
    const C = scene.crowd, q = st.x.crowd;
    C.signs.forEach((s) => gateSign(g, s, cam, true));
    if (!C.on) return;
    crowdLay(g, CROWD_L.rim.c, C);
    if (C.tear > 1 && !REDUCED) for (let i = 0; i < 4; i++) {         // the noise a tape shows when it does not run
      const h = hash01(C.beat * 13 + i * 3), y = Math.round(lerp(C.y0 + 8, C.y1, h));
      let x = C.x0 + hash01(C.beat * 5 + i) * 40;
      while (x < C.x1) { const w = 2 + hash01(x * 3 + C.beat) * 16; g.globalAlpha = (C.tear > 4 ? 0.5 : 0.24) * hash01(x + C.beat * 3); R(g, Math.round(x), y, Math.round(w), i & 1 ? 1 : 2, '#dcebff'); x += w + 3 + hash01(x * 7) * 22; }
      g.globalAlpha = 1;
    }
  },
  hud(g, lv, st, cam, t, scene) {
    const C = scene.crowd;
    if (st.done && scene.endT > scene.cardAt()) return;
    if (C.nT < 0.22 && !REDUCED) hudZoom(g, W / 2, 34, 1 + (0.22 - C.nT) * 1.6, (a, b) => { g.translate(a - W / 2, b - 34); crowdBoard(g, C, st, t); }); else crowdBoard(g, C, st, t);
  },
};
