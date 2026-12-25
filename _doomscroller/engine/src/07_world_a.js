// ---------------------------------------------------------------------------
// World simulation, part A: state, tiles, player. The whole simulation is
// deterministic plain data so a test bot can clone it and plan ahead.
// Positions are bottom-centre of each hitbox.
// ---------------------------------------------------------------------------
const PHYS = { g: 980, holdG: 220, holdT: 0.2, cut: 0.45, jumpV: 180, run: 104, maxFall: 420, coyote: 0.1, buffer: 0.12, dt: 1 / 60 };
const PW = 10, PH = 20;                       // player hitbox
const TOSS = { vx: 200, vy: -130, g: 620 };   // how a printout flies; a level may bring its own (stage.toss, with a `look` from SHOT_LOOKS)

// Events tell the scene what to show and play: [name, x, y, detail]. Planning copies of a state stay silent.
//   jump, land {v, on}, step {on}, spring, hurt {dir, by}, die {by}, fall, respawn, toss, thud, box n, boxheal, crumble, score text
//   stomp {type, combo, dir}, hit {type, dir, by}, poof {type, dir, by}, spray {dir, type}, drop, clue i, cocoa i, frenzy i, frenzyEnd,
//   checkpoint i, thought {text, face, i}, exit, tick, deflect, dizzy, bubble, summon, bossjump, quake, bosshit, bossdown
function emit(st, name, x, y, extra) { if (!st.sim) st.ev.push([name, x, y, extra]); }

// Each enemy type is a skin on one of five behaviours: walker, floater, suit, drone, hopper.
const ENEMY_KIND = { marmot: 'marmot', pheasant: 'marmot', minirover: 'marmot', robodog: 'marmot', cart: 'marmot', bag: 'marmot',
  germ: 'germ', dust: 'germ', orb: 'germ', pplane: 'germ',
  suit: 'suit', hazmat: 'suit', guard: 'suit', drone: 'drone',
  flea: 'hopper', kernel: 'hopper', rock: 'hopper', can: 'hopper', peas: 'hopper' };
function makeEnemy(type, x, y) {
  const kind = ENEMY_KIND[type];
  if (kind === 'marmot') return { type: type, kind: kind, x: x, y: y, w: 14, h: 9, hp: 1, dir: -1, flash: 0 };
  if (kind === 'germ') return { type: type, kind: kind, x: x, y: y - 6, ox: x, oy: y - 6, ph: (x * 0.37) % 6.28, w: 12, h: 12, hp: 1, flash: 0, life: -1 };
  if (kind === 'suit') return { type: type, kind: kind, x: x, y: y, w: 12, h: 18, hp: 2, dir: -1, cd: 1.0, wind: 0, flash: 0 };
  if (kind === 'hopper') return { type: type, kind: kind, x: x, y: y, w: 12, h: 9, hp: 1, dir: -1, vx: 0, vy: 0, air: false,
    cd: 0.5 + ((x * 0.13) % 0.9), flash: 0 };
  if (kind === 'drone') return { type: type, kind: kind, x: x, y: y - 4, ox: x, oy: y - 4, w: 16, h: 8, hp: 1, dir: 1, cd: 0.8, flash: 0 };
  throw new Error('unknown enemy ' + type);
}

// How a boss is built. coat and corn are plain walkers. Another look can bring its own body, moves and picture:
//   BOSS_LOOKS.door = { x, y, w, h, targets: [160, 204], attacks: ['bubbles', ...],
//     step(lv, st, inp, dt, bossDef),          instead of stepBoss (which it may still call)
//     draw(g, st, cam, scene), light(st, cam, scene), glow(g, st, cam, scene), down(g, st, cam, scene, t), assets: [...], downFor: seconds }
// Everything is optional; what is missing falls back to the coat's.
const BOSS_LOOKS = { coat: {}, corn: {} };
function bossLook(def) { return (def && BOSS_LOOKS[def.look]) || BOSS_LOOKS.coat; }

function newState(lv, hero, bossDef) {
  const st = {
    t: 0, sim: false, ev: [],
    p: { x: lv.start.x, y: lv.start.y, vx: 0, vy: 0, face: 1, ground: false, coyote: 0, buf: 0,
      hp: hero.hp, maxHp: hero.hp, inv: 0, frenzy: 0, stun: 0, tossCd: 0, tossT: 0, dead: 0,
      safeX: lv.start.x, safeY: lv.start.y, pj: false, pt: false, jumping: false, runT: 0, ride: -1, stepT: 0 },
    speed: hero.speed, tossCdMax: hero.tossCd,
    ents: [], shots: [], taken: [], cp: -1, van: {}, thought: 0,
    clues: 0, kos: 0, deaths: 0, hits: 0, done: false, boss: null,
    score: 0, combo: 0, boxes: {}, nbox: 0, spr: [], x: {},
  };
  lv.springs.forEach(() => st.spr.push(0));
  lv.spawns.forEach((s) => st.ents.push(makeEnemy(s.type, s.x, s.y)));
  lv.pickups.forEach(() => st.taken.push(false));
  if (bossDef) {
    const L = bossLook(bossDef), x = L.x === undefined ? 196 : L.x;
    st.boss = { x: x, y: L.y || 128, w: L.w || 26, h: L.h || 52, hp: bossDef.hp, maxHp: bossDef.hp, state: 'intro', t: 0, seq: 0,
      n: 0, vy: 0, air: false, inv: 0, flash: 0, target: x, taunt: 0 };
  }
  lv.rules.forEach((r) => { if (r.start) r.start(lv, st, hero); });
  return st;
}

function tileAt(lv, tx, ty) {
  if (tx < 0 || tx >= lv.w) return T_SOLID;
  if (ty < 0 || ty >= lv.h) return T_EMPTY;
  return lv.tiles[ty * lv.w + tx];
}
function vanishGone(st, lv, tx, ty) {
  const v = st.van[ty * lv.w + tx];
  return !!(v && v.ph === 2);
}
// Is the water in this column frozen? lv.zone[tx] = the thermostat it listens to, st.x.fr = seconds each one still holds.
function iceHolds(lv, st, tx) { const z = lv.zone && tx >= 0 && tx < lv.w ? lv.zone[tx] : -1; return z >= 0 && !!st.x.fr && st.x.fr[z] > 0; }
// Does the tile at (tx, ty) hold up something that was above its top edge?
function standable(lv, st, tx, ty) {
  const t = tileAt(lv, tx, ty);
  if (t === T_SOLID || t === T_ONEWAY || t === T_BOX || t === T_PUDDLE) return true;       // wheels and paws do not mind wet feet
  if (t === T_ICE) return iceHolds(lv, st, tx);
  if (t === T_VANISH) return !vanishGone(st, lv, tx, ty);
  return false;
}

function addScore(st, n, x, y, label) {
  st.score += n;
  emit(st, 'score', x, y, label || String(n));
}
const STOMP_PTS = [100, 200, 400, 800, 1600];
// Hit a box from below: the first hit pays out, later hits just thud.
function bumpBox(lv, st, tx, ty) {
  const k = ty * lv.w + tx, cx = tx * TILE + 8, top = ty * TILE;
  if (st.boxes[k]) { emit(st, 'thud', cx, top + TILE); return; }
  st.boxes[k] = { t: 0.2 };
  const p = st.p;
  if (lv.boxes[k] === '!') {
    if (p.hp < p.maxHp) { p.hp++; emit(st, 'boxheal', cx, top); addScore(st, 100, cx, top - 6, '+1 HEART'); }
    else addScore(st, 1000, cx, top - 6);
    emit(st, 'box', cx, top, -1);
  } else {
    st.nbox++; st.score += 200;
    emit(st, 'box', cx, top, st.nbox);
  }
  for (let i = 0; i < st.ents.length; i++) {      // whoever stood on it goes flying
    const e = st.ents[i];
    if (!e.gone && (e.kind === 'marmot' || e.kind === 'suit' || e.kind === 'hopper') &&
        Math.abs(e.x - cx) < 14 && Math.abs(e.y - top) < 3) { damageEnemy(st, e, 9, 'box', p.face); addScore(st, 200, e.x, e.y - 14); }
  }
}

function hurtPlayer(lv, st, n, srcX, by) {
  const p = st.p;
  if (p.inv > 0 || p.frenzy > 0 || p.dead > 0 || st.done) return false;
  p.hp -= n; st.hits++;
  if (p.hp <= 0) {
    p.hp = 0; p.dead = 1.0; st.deaths++;
    emit(st, 'die', p.x, p.y, st.sim ? null : { by: by, dir: p.x < srcX ? -1 : 1 });
    return true;
  }
  p.inv = 1.4; p.stun = 0.22; p.jumping = false;
  p.vx = (p.x < srcX ? -1 : 1) * 110; p.vy = -170; p.ground = false;
  emit(st, 'hurt', p.x, p.y, st.sim ? null : { by: by, dir: p.x < srcX ? -1 : 1 });
  return true;
}

function respawnPlayer(lv, st) {
  const p = st.p;
  const at = st.cp >= 0 ? lv.checkpoints[st.cp] : lv.start;
  p.x = at.x; p.y = at.y; p.vx = 0; p.vy = 0; p.hp = p.maxHp; p.inv = 1.6; p.dead = 0; p.stun = 0;
  p.safeX = at.x; p.safeY = at.y; p.frenzy = 0; p.ride = -1; st.combo = 0;
  st.van = {}; st.shots = [];
  for (let i = 0; i < lv.rules.length; i++) if (lv.rules[i].moved) lv.rules[i].moved(lv, st, 'respawn');
  emit(st, 'respawn', p.x, p.y);
}

function stepPlayer(lv, st, inp, dt) {
  const p = st.p;
  const Q = lv.phys || PHYS, SK = Math.sqrt(Q.g / PHYS.g);   // low gravity: higher, floatier jumps
  if (p.dead > 0) {
    p.dead -= dt;
    if (p.dead <= 0) respawnPlayer(lv, st);
    return;
  }
  const jp = inp.j && !p.pj, tp = inp.t && !p.pt;
  p.pj = !!inp.j; p.pt = !!inp.t;
  if (p.inv > 0) p.inv -= dt;
  if (p.frenzy > 0) { p.frenzy -= dt; if (p.frenzy <= 0) emit(st, 'frenzyEnd', p.x, p.y); }
  if (p.tossCd > 0) p.tossCd -= dt;
  if (p.tossT > 0) p.tossT -= dt;

  const sp = PHYS.run * st.speed * (p.frenzy > 0 ? 1.15 : 1);
  const want = st.done ? 0 : (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
  if (p.stun > 0) p.stun -= dt;
  else if (want) {
    p.vx += want * (p.ground ? 900 : 620) * dt;
    if (Math.abs(p.vx) > sp) p.vx = sp * Math.sign(p.vx);
    p.face = want;
  } else {
    const f = (p.ground ? 1100 : 320) * dt;
    p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f;
  }
  if (p.ground && Math.abs(p.vx) > 10) p.runT += dt; else if (p.ground) p.runT = 0;

  if (jp) p.buf = PHYS.buffer; else if (p.buf > 0) p.buf -= dt;
  if (p.ground) p.coyote = PHYS.coyote; else if (p.coyote > 0) p.coyote -= dt;
  if (p.buf > 0 && p.coyote > 0 && !st.done) {
    p.vy = -Q.jumpV; p.ground = false; p.coyote = 0; p.buf = 0; p.jumping = true; p.hold = 0;
    emit(st, 'jump', p.x, p.y);
  }
  // Holding A keeps the rise going (lighter gravity) for a moment; letting go cuts it.
  // A quick tap is a hop of about one tile, a full hold reaches the old full height.
  let grav = Q.g;
  if (p.jumping) {
    if (!inp.j) { if (p.vy < 0) p.vy *= Q.cut; p.jumping = false; }
    else if (p.hold < Q.holdT) { p.hold += dt; grav = Q.holdG; }
  }
  if (p.vy >= 0) p.jumping = false;
  p.vy = Math.min(p.vy + grav * dt, Q.maxFall);

  // --- horizontal move against solids ---
  let nx = p.x + p.vx * dt;
  const ty0 = Math.floor((p.y - PH) / TILE), ty1 = Math.floor((p.y - 0.01) / TILE);
  if (p.vx > 0) {
    const tx = Math.floor((nx + PW / 2) / TILE);
    for (let ty = ty0; ty <= ty1; ty++) {
      if (solidT(tileAt(lv, tx, ty))) { nx = tx * TILE - PW / 2 - 0.01; p.vx = 0; break; }
    }
  } else if (p.vx < 0) {
    const tx = Math.floor((nx - PW / 2) / TILE);
    for (let ty = ty0; ty <= ty1; ty++) {
      if (solidT(tileAt(lv, tx, ty))) { nx = (tx + 1) * TILE + PW / 2 + 0.01; p.vx = 0; break; }
    }
  }
  p.x = nx;

  // --- vertical move ---
  const prevY = p.y;
  let ny = p.y + p.vy * dt;
  const tx0 = Math.floor((p.x - PW / 2) / TILE), tx1 = Math.floor((p.x + PW / 2 - 0.01) / TILE);
  const wasGround = p.ground, fallV = p.vy;
  p.ground = false; p.ride = -1;
  let on = T_EMPTY;                                 // what he stands on: footsteps and dust depend on it
  if (p.vy >= 0) {
    const ty = Math.floor(ny / TILE);
    for (let tx = tx0; tx <= tx1; tx++) {
      const t = tileAt(lv, tx, ty);
      let land = false;
      if (solidT(t)) land = true;
      else if ((t === T_ONEWAY || t === T_VANISH || ((t === T_PUDDLE || t === T_ICE) && iceHolds(lv, st, tx))) && prevY <= ty * TILE + 0.01) {
        land = t !== T_VANISH || !vanishGone(st, lv, tx, ty);
        if (land && t === T_VANISH) {
          const k = ty * lv.w + tx;
          if (!st.van[k]) { st.van[k] = { ph: 1, t: 0.45 }; emit(st, 'crumble', tx * TILE + 8, ty * TILE); }
        }
      }
      if (land) { ny = ty * TILE; p.vy = 0; p.ground = true; on = t; }
    }
    if (!p.ground) {                                // lifts carry whoever lands on them
      for (let i = 0; i < lv.movers.length; i++) {
        const m = lv.movers[i], a = moverAt(m, st.t - dt), q = moverAt(m, st.t);
        if (Math.abs(p.x - (q[0] + MOVER_W / 2)) < MOVER_W / 2 + PW / 2 - 2 && prevY <= a[1] + 0.5 && ny >= q[1]) {
          ny = q[1]; p.vy = 0; p.ground = true; p.ride = i; break;
        }
      }
    }
  } else {
    const ty = Math.floor((ny - PH) / TILE);
    let hit = false, bt = -1;
    for (let tx = tx0; tx <= tx1; tx++) {
      const t = tileAt(lv, tx, ty);
      if (solidT(t)) {
        hit = true;
        if (t === T_BOX && (bt < 0 || Math.abs(tx * TILE + 8 - p.x) < Math.abs(bt * TILE + 8 - p.x))) bt = tx;
      }
    }
    if (hit) { ny = (ty + 1) * TILE + PH; p.vy = 0; p.jumping = false; if (bt >= 0) bumpBox(lv, st, bt, ty); }
  }
  p.y = ny;
  if (p.ground) {
    st.combo = 0;
    if (!wasGround && fallV > 150) emit(st, 'land', p.x, p.y, st.sim ? null : { v: fallV, on: on });
    if (Math.abs(p.vx) > 60) { p.stepT += dt; if (p.stepT > 0.2) { p.stepT = 0; emit(st, 'step', p.x - p.face * 4, p.y, on); } }
  }
  // springs: anything that drops or walks onto one gets thrown up; holding A throws higher
  for (let i = 0; i < lv.springs.length; i++) {
    const sp = lv.springs[i];
    if (p.vy >= 0 && Math.abs(p.x - sp.x) < 9 && p.y >= sp.y - 10 && p.y <= sp.y + 1) {
      p.vy = -(inp.j ? 410 : 320) * SK; p.jumping = false; p.ground = false; p.coyote = 0; p.ride = -1;
      st.spr[i] = 0.3;
      emit(st, 'spring', sp.x, sp.y - 8);
    }
  }

  // --- remember the last safe footing, handle pits and hazards ---
  const ctx = Math.floor(p.x / TILE), cty = Math.floor(p.y / TILE);
  if (p.ground && p.ride < 0 && tileAt(lv, ctx, cty) === T_SOLID && tileAt(lv, ctx - 1, cty) === T_SOLID &&
      tileAt(lv, ctx + 1, cty) === T_SOLID && tileAt(lv, ctx, cty - 1) !== T_HAZARD) {
    p.safeX = ctx * TILE + 8; p.safeY = cty * TILE;
  }
  if (p.y > lv.h * TILE + 28) {
    p.hp -= 1; st.hits++;
    if (p.hp <= 0) { p.hp = 0; p.dead = 1.0; st.deaths++; emit(st, 'die', p.x, lv.h * TILE, st.sim ? null : { by: 'pit', dir: p.face }); }
    else {
      p.x = p.safeX; p.y = p.safeY; p.vx = 0; p.vy = 0; p.inv = 1.6; p.stun = 0.3; p.ride = -1;
      for (let i = 0; i < lv.rules.length; i++) if (lv.rules[i].moved) lv.rules[i].moved(lv, st, 'fall');
      emit(st, 'fall', p.x, p.y);
    }
    return;
  }
  for (let ty = Math.floor((p.y - PH + 2) / TILE); ty <= Math.floor((p.y - 1) / TILE); ty++) {
    for (let tx = Math.floor((p.x - 3) / TILE); tx <= Math.floor((p.x + 3) / TILE); tx++) {
      const q = tileAt(lv, tx, ty);
      if ((q === T_HAZARD || (q === T_PUDDLE && !iceHolds(lv, st, tx))) && p.y > ty * TILE + (q === T_PUDDLE ? 4 : 8)) {
        hurtPlayer(lv, st, 1, tx * TILE + 8 + (p.vx >= 0 ? 6 : -6), q === T_PUDDLE ? 'puddle' : 'hazard');
      }
    }
  }

  // --- vents: a jet hurts only while it is on ---
  for (let i = 0; i < lv.vents.length; i++) {
    const v = lv.vents[i];
    if (Math.abs(p.x - v.x) < PW / 2 + 6 && p.y > v.y - VENT_H + 4 && p.y - PH < v.y && ventOn(v, st.t)) hurtPlayer(lv, st, 1, v.x + (p.vx >= 0 ? 6 : -6), 'vent');
  }

  // --- throw a printout ---
  if (tp && p.tossCd <= 0 && !st.done) {
    let n = 0;
    st.shots.forEach((s) => { if (s.type === 'paper') n++; });
    if (n < 3) {
      const T = lv.toss || TOSS;
      st.shots.push({ type: 'paper', x: p.x + p.face * 6, y: p.y - 13, vx: p.face * T.vx + p.vx * 0.25, vy: T.vy, life: 1.3, w: 6, h: 6, look: T.look });
      p.tossCd = st.tossCdMax; p.tossT = 0.18;
      emit(st, 'toss', p.x, p.y);
    }
  }
}

