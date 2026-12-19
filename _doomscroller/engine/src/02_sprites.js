// ---------------------------------------------------------------------------
// Pixel art. Sprites are authored as text maps facing RIGHT and baked to
// canvases once. Heroes are one animated body rig with head + palette swaps,
// which is how a daily content pack would reskin them.
// ---------------------------------------------------------------------------
function bake(rows, legend) {
  let w = 0;
  rows.forEach((r) => { if (r.length > w) w = r.length; });
  const c = makeCanvas(w, rows.length);
  const g = c.getContext('2d');
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) {
      const col = legend[r[x]];
      if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
    }
  });
  return c;
}
function flipX(src) {
  const c = makeCanvas(src.width, src.height);
  const g = c.getContext('2d');
  g.translate(src.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0);
  return c;
}
function stack(parts, w) {
  let h = 0;
  parts.forEach((p) => { h += p.height; });
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  let y = 0;
  parts.forEach((p) => { g.drawImage(p, 0, y); y += p.height; });
  return c;
}
// White silhouette of a sprite, used for hit flashes.
function whiten(src) {
  const c = makeCanvas(src.width, src.height);
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
  return c;
}

// ---- hero rig --------------------------------------------------------------
const HEADS = {
  cap: [
    '................',
    '................',
    '....aAAAAA......',
    '...aAAAhAAA.....',
    '...aAAAAAAAaaa..',
    '...HSSSSSSS.....',
    '...HSEeSSEe.....',
    '...sSSSSSSS.....',
    '....sSmmmS......',
    '.....sSSS.......',
  ],
  foil: [
    '......ah........',
    '.....aAAh.......',
    '....aAAAAh......',
    '...aAAAhAAh.....',
    '..aaAAAAAAAa....',
    '...HSSSSSSS.....',
    '...HSEeSSEe.....',
    '...sSSSSSSS.....',
    '....sSSmmS......',
    '.....sSSS.......',
  ],
  fedora: [
    '................',
    '.....aAAAA......',
    '....aAAAAAA.....',
    '....aLLLLLL.....',
    '..aaAAAAAAAAA...',
    '...HSSSSSSS.....',
    '...HGGGSGGG.....',
    '...sSSSSSSS.....',
    '....smmmmm......',
    '.....sSSS.......',
  ],
  mask: [
    '................',
    '....aAAAAA......',
    '...aAAAAAAA.....',
    '...aAAAAAAAA....',
    '...aAGGAAGGA....',
    '...aAGEAAGEA....',
    '...aAAAAAAAA....',
    '....aAmmmmA.....',
    '....aAmMMmm.....',
    '.....aAmm.......',
  ],
};
const TORSO = {
  idle: [
    '....rRRLRR......',
    '...rRRRLRRR.....',
    '...rRRRLRRRr....',
    '..SrRRRLRRRrS...',
    '...bbbbbbbbOO...',
    '...rRRRRRRROO...',
    '...rRRRRRRR.....',
    '...rRRRRRRR.....',
  ],
  run: [
    '....rRRLRR......',
    '...rRRRLRRR.....',
    '..SrRRRLRRRrOO..',
    '...rRRRLRRRSOO..',
    '...bbbbbbbb.....',
    '...rRRRRRRR.....',
    '...rRRRRRRR.....',
    '...rRRRRRRR.....',
  ],
  toss: [
    '....rRRLRR..S...',
    '...rRRRLRRRrr...',
    '...rRRRLRRRr....',
    '..SrRRRLRRR.....',
    '...bbbbbbbb.....',
    '...rRRRRRRR.....',
    '...rRRRRRRR.....',
    '...rRRRRRRR.....',
  ],
};
const LEGS = {
  idle: [
    '...rRRRRRRR.....',
    '....PPp.PPp.....',
    '....PPp.PPp.....',
    '....PPp.PPp.....',
    '...WWWw.WWWw....',
    '...WWWW.WWWW....',
  ],
  runA: [
    '...rRRRRRRR.....',
    '...PPPp.PPPp....',
    '..PPp.....PPp...',
    '.PPp.......PPp..',
    'WWW........WWWw.',
    'WW..........WW..',
  ],
  runB: [
    '...rRRRRRRR.....',
    '....PPPPp.......',
    '....PPPPp.......',
    '.....PPPp.......',
    '....WWWWw.......',
    '....WWWWW.......',
  ],
  runC: [
    '...rRRRRRRR.....',
    '...PPPp.PPPp....',
    '..PPp....PPp....',
    '..PPp.....PPp...',
    '.WWW......WWWw..',
    '..........WWWW..',
  ],
  jump: [
    '...rRRRRRRR.....',
    '...PPPp.PPPp....',
    '..PPp...PPp.....',
    '..WWW...PPp.....',
    '..WW....WWWw....',
    '................',
  ],
  fall: [
    '...rRRRRRRR.....',
    '...PPp...PPp....',
    '...PPp...PPp....',
    '..PPp.....PPp...',
    '..WWW.....WWWw..',
    '................',
  ],
};

// frame name -> [torso, legs, bob]
const HERO_FRAMES = {
  idle0: ['idle', 'idle', 0], idle1: ['idle', 'idle', 1],
  run0: ['run', 'runA', 0], run1: ['run', 'runB', 1],
  run2: ['run', 'runC', 0], run3: ['run', 'runB', 1],
  jump: ['run', 'jump', 0], fall: ['idle', 'fall', 0],
  toss: ['toss', 'idle', 0], tossAir: ['toss', 'fall', 0],
};

function buildHero(def) {
  const L = def.legend;
  const head = bake(HEADS[def.head], Object.assign({}, L, def.headLegend || {}));
  const out = { r: {}, l: {}, white: {} };
  Object.keys(HERO_FRAMES).forEach((name) => {
    const f = HERO_FRAMES[name];
    const c = makeCanvas(16, 24);
    const g = c.getContext('2d');
    g.drawImage(bake(LEGS[f[1]], L), 0, 18);
    g.drawImage(bake(TORSO[f[0]], L), 0, 10 + f[2]);
    g.drawImage(head, 0, f[2]);
    out.r[name] = c;
    out.l[name] = flipX(c);
  });
  out.white.r = whiten(out.r.idle0);
  out.white.l = whiten(out.l.idle0);
  out.portrait = head;
  return out;
}

// ---- enemies ---------------------------------------------------------------
const MARMOT_L = { B: '#c9975a', b: '#9a6b3a', D: '#6e4a2a', K: '#16121c', T: '#fff6dc', N: '#e58f9a', F: '#3d2a1c' };
const MARMOT_WALK = [
  [
    '..........DD.D..',
    '....DDDDDDBBBBB.',
    '..DDDBBBBBBBKBBN',
    '.DDBBBBBBBBBBBBT',
    'DDBBBBBBBBBBBBB.',
    'DbBBBBBBBBBBBb..',
    'DbbBBBBBBBBBbb..',
    '.bbbBBBbbBBBb...',
    '..FF.FF..FF.FF..',
  ],
  [
    '..........DD.D..',
    '....DDDDDDBBBBB.',
    '..DDDBBBBBBBKBBN',
    '.DDBBBBBBBBBBBBT',
    'DDBBBBBBBBBBBBB.',
    'DbBBBBBBBBBBBb..',
    'DbbBBBBBBBBBbb..',
    '.bbbBBBbbBBBb...',
    '...FF.FF.FF.FF..',
  ],
];
const MARMOT_STAND = [
  '......DD.D......',
  '.....DBBBBB.....',
  '.....BBKBBBN....',
  '.....BBBBBBT....',
  '......BBBBB.....',
  '.....DBBBBBb....',
  '....DBBbbBBBb...',
  '....DBFbbFBBb...',
  '....DBBbbBBBb...',
  '....DBBbbBBBb...',
  '....DBBBBBBBb...',
  '.....BBBBBBb....',
  '.....FFF.FFF....',
];

const GERM_L = { G: '#7ed957', g: '#3f9b3a', l: '#d2ffab', K: '#16121c', W: '#ffffff' };
const GERM = [
  [
    '....g....g....',
    '.g..gGGGGg..g.',
    '..gGGGGGGGGg..',
    '.gGGlGGGGGGGg.',
    'gGGlGGGGGGGGGg',
    '.GGGWKGGWKGGG.',
    'gGGGWKGGWKGGGg',
    '.GGGGGGGGGGGG.',
    'gGGGGgggggGGGg',
    '.gGGGGGGGGGGg.',
    '..gGGGGGGGGg..',
    '.g..gGGGGg..g.',
    '....g....g....',
  ],
  [
    '..g........g..',
    '....gGGGGg....',
    'g.gGGGGGGGGg.g',
    '.gGGlGGGGGGGg.',
    '.GGlGGGGGGGGG.',
    'gGGGWKGGWKGGGg',
    '.GGGWKGGWKGGG.',
    'gGGGGGGGGGGGGg',
    '.GGGGgggggGGG.',
    '.gGGGGGGGGGGg.',
    'g.gGGGGGGGGg.g',
    '....gGGGGg....',
    '..g........g..',
  ],
];

const SUIT_L = { K: '#1c1b2a', k: '#3a3852', S: '#e8b98f', s: '#c48f68', G: '#0b0a12', W: '#f4f1e8', T: '#d13b3b', H: '#3b2a22', N: '#9aa3b2', B: '#0b0a12' };
const HAZMAT_L = { K: '#d8b520', k: '#9a7d12', S: '#22303a', s: '#18222a', G: '#7fd3ff', W: '#e8cf50', T: '#6b5a10', H: '#e8cf50', N: '#8e97a8', B: '#3a3f4a' };
// A four-engine jet, side on, nose to the right. Used as the needle on a signal level.
const PLANE_L = { W: '#d8dde6', w: '#8e97a8', K: '#3a3f4a' };
// a security patch: a shield with a check mark (feed icon 'shield')
const SHIELD_L = { B: '#2f6fb0', b: '#1d4a7a', W: '#e8f1fb', K: '#7ed957' };
const SHIELD = [
  '.bBBBBBBBBb.',
  'bBBBBBBBBBBb',
  'bBBBBBBBBKBb',
  'bBBBBBBBKKBb',
  'bBKBBBBKKBBb',
  'bBKKBBKKBBBb',
  '.bBKKKKBBBb.',
  '.bBBKKBBBBb.',
  '..bBBBBBBb..',
  '...bBBBBb...',
  '....bBBb....',
  '.....bb.....',
];
const PLANE = [
  'W..............',
  'WW.............',
  'WWWWWWWWWWWWW..',
  'wWWKWKWKWKWWWWW',
  '.wwwwWWWWwwww..',
  '......WWW......',
  '.......w.......',
];
const SUIT_BODY = [
  '....HHHHHH......',
  '...HHHHHHHH.....',
  '...HSSSSSSS.....',
  '...sGGGSGGG.....',
  '...sSSSSSSS.....',
  '....sSSSSS......',
  '....kKWTWKk.....',
  '...kKKWTWKKk....',
  '..kKKKWTWKKKk...',
  '..kKKKKTKKKKSNN.',
  '..kKKKKKKKKK.NN.',
  '..SkKKKKKKKK....',
  '...kKKKKKKK.....',
  '...kKKKKKKK.....',
];
const SUIT_LEGS = [
  ['...kKKk.KKk.....', '...kKKk.KKk.....', '...kKKk.KKk.....', '...BBBB.BBBB....'],
  ['...kKKk..KKk....', '..kKKk...KKk....', '..kKKk....KKk...', '..BBBB....BBBB..'],
];

const PHEASANT_L = { B: '#b5652a', b: '#7a3f1c', G: '#2f7a6a', g: '#1f4f48', K: '#16121c', R: '#d13b3b',
  Y: '#e8d8a0', W: '#f4f1e8', T: '#c9974a', t: '#7a5a2a', F: '#6b4a2a' };
const PHEASANT = [
  [
    '............GG..',
    '...........GGKR.',
    '...........gGGRY',
    '..........WWWg..',
    'Tt.......BBBBW..',
    'TtTt..BBBBbBBB..',
    '.tTtTBBBbBBBbB..',
    '...tTBBBBBBBB...',
    '......BbbBBB....',
    '.......F..F.....',
  ],
  [
    '............GG..',
    '...........GGKR.',
    '...........gGGRY',
    '..........WWWg..',
    'Tt.......BBBBW..',
    'TtTt..BBBBbBBB..',
    '.tTtTBBBbBBBbB..',
    '...tTBBBBBBBB...',
    '......BbbBBB....',
    '......F....F....',
  ],
];
const DUST_L = { D: '#9aa0ad', d: '#5f6472', L: '#d8dce4', W: '#ffffff', K: '#16121c' };
const DUST = [
  [
    '....d..d......',
    '..ddDDDDdd.d..',
    '.dDDLDDDDDDd..',
    'dDDLDDDDDDDDd.',
    'dDDDWKDDWKDDDd',
    '.DDDWKDDWKDDD.',
    'dDDDDDDDDDDDDd',
    '.DDDDdddddDDD.',
    'dDDDDDDDDDDDDd',
    '.dDDDDDDDDDDd.',
    '..dDDDDDDDDd..',
    '...d.dDDd.d...',
    '......d.......',
  ],
  [
    '..d......d....',
    '...dDDDDdd..d.',
    '.dDDLDDDDDDd..',
    '.DDLDDDDDDDDd.',
    'dDDDWKDDWKDDDd',
    'dDDDWKDDWKDDD.',
    '.DDDDDDDDDDDDd',
    'dDDDDdddddDDD.',
    '.DDDDDDDDDDDDd',
    'd.dDDDDDDDDd..',
    '...dDDDDDDDd.d',
    '..d.dDDDd.....',
    '.......d......',
  ],
];
const CORN_L = { Y: '#f2c230', y: '#c98f1c', K: '#16121c', g: '#5aa040', G: '#2f6b2a', S: '#e8d8a0' };
const CORN_STAND = [
  '....S.S.....',
  '.....gg.....',
  '....gYYg....',
  '...gYyYyg...',
  '..gYYYYYYg..',
  '..gYKYYKYg..',
  '..gYyYyYyg..',
  '..gYYYYYYg..',
  '..ggYyYygg..',
  '.ggggYYgggg.',
  'gGGg.gg.gGGg',
  'GG...GG...GG',
  '.....GG.....',
];
const DRONE_L = { D: '#6b7190', d: '#2e3144', R: '#e02f3f', r: '#ffb0b0', P: '#cfd3e6' };
const DRONE = [
  [
    'PPPPP......PPPPP',
    '..d..........d..',
    '..dDDDDDDDDDDd..',
    '...DDDDDDDDDD...',
    '...DDDdRRdDDD...',
    '...DDDdRrdDDD...',
    '....DDDddDDD....',
    '.....d....d.....',
  ],
  [
    '.PPP........PPP.',
    '..d..........d..',
    '..dDDDDDDDDDDd..',
    '...DDDDDDDDDD...',
    '...DDDdRRdDDD...',
    '...DDDdRrdDDD...',
    '....DDDddDDD....',
    '.....d....d.....',
  ],
];

// ---- hoppers: one jumping behaviour, two skins ----------------------------
const FLEA_L = { K: '#16121c', B: '#8a5a32', b: '#5a3a22', L: '#c98a5a', R: '#ff4d4d' };
const FLEA = [
  [
    '............',
    '............',
    '....KKKKK...',
    '..KKBBBBBK..',
    '.KBLLBBBBRK.',
    'KBLBBBBBBBK.',
    'KBBBBBBBBbK.',
    '.KbbbbbbbK..',
    'KK.KK.KK.KK.',
  ],
  [
    '....KKKKK...',
    '..KKBBBBBK..',
    '.KBLLBBBBRK.',
    'KBLBBBBBBBK.',
    'KBBBBBBBBbK.',
    '.KbbbbbbbK..',
    '..K..K..K...',
    '.K..K..K....',
    'K..K..K.....',
  ],
];
const KERNEL_L = { W: '#fff6dc', w: '#e8d8a0', Y: '#f2c230', y: '#c98f1c', K: '#16121c' };
const KERNEL = [
  [
    '....WWW.....',
    '..WWWWWWW...',
    '.WWWwWWWWW..',
    'WWWWWWKWKWW.',
    'WWwWWWKWKWw.',
    '.WWWWWWWWWW.',
    '.YYWWwWWYY..',
    '..YyYYYyY...',
    '...KK.KK....',
  ],
  [
    '...WWWWW....',
    '..WWWwWWW...',
    '.WWWWWKWKW..',
    '.WWWWWKWKW..',
    '.WWwWWWWWWW.',
    '..WWWWWWWW..',
    '..YYWWWYY...',
    '...YyYYy....',
    '...K...K....',
  ],
];

// ---- items -----------------------------------------------------------------
// ---- EP 003: moon rocks that hop, tiny three-wheeled rovers, ice ---------
const ROCK_L = { G: '#9aa0ad', g: '#5f6472', L: '#c9ced8', K: '#16121c', W: '#ffffff' };
const ROCK = [
  [
    '...GGGGG....',
    '..GLLGGGG...',
    '.GLGGGGGGg..',
    'GGGGGWKGWKg.',
    'GGgGGWKGWKg.',
    'GGGGGGGGGgg.',
    '.gGGGgGGGg..',
    '..ggggggg...',
    '...g...g....',
  ],
  [
    '...GGGGG....',
    '..GLLGGGG...',
    '.GLGGGWKGWK.',
    '.GGGGWKGWKg.',
    '.GGgGGGGGGg.',
    '..GGGGGGGg..',
    '..gGGgGGg...',
    '...gggggg...',
    '...g....g...',
  ],
];
const MINIROVER_L = { W: '#f4f1e8', w: '#b9b6aa', P: '#2f4f9a', p: '#4a6fd8', K: '#16121c', D: '#3a3f4a', R: '#e02f3f', Y: '#f2c230' };
const MINIROVER = [
  [
    '...........KK...',
    '...........KY...',
    '............K...',
    '..ppppppppppK...',
    '..PPPPPPPPPPP...',
    '.WWWWWWWWWWWWW..',
    '.WwWWWWWRRWWWW..',
    '.DKD..DKD.......',
    '.KDK..KDK....R..',
  ],
  [
    '...........KK...',
    '...........KY...',
    '............K...',
    '..ppppppppppK...',
    '..PPPPPPPPPPP...',
    '.WWWWWWWWWWWWW..',
    '.WwWWWWWRRWWWW..',
    '.KDK..KDK.......',
    '.DKD..DKD...R...',
  ],
];
const ICE = bakeLater([
  '...WW...',
  '..WCCW..',
  '.WCcCCW.',
  'WCCcCCCW',
  '.WCCcCW.',
  '..WCCW..',
  '...WW...',
  '........',
  '........',
], { W: '#ffffff', C: '#9fe8ff', c: '#4de3ff' });

const PIN = bakeLater([
  '..RRRR..',
  '.RrrRRR.',
  '.RRRRRR.',
  '..RRRR..',
  '..DDDD..',
  '.DDDDDD.',
  '...NN...',
  '...NN...',
  '...N....',
], { R: '#e02f3f', r: '#ff9a9a', D: '#8f1524', N: '#cfd3e6' });
const COCOA = bakeLater([
  '..s..s....',
  '...s..s...',
  '.WWWWWW...',
  '.WCCCCWWW.',
  '.WWWWWW.W.',
  '.WwWWWWWW.',
  '.WwWWWW...',
  '..WWWW....',
], { W: '#f4f1e8', w: '#c9c4b4', C: '#7a4a2a', s: '#cfd3e6' });
const YARN = bakeLater([
  '...RRRR...',
  '..RrRRrR..',
  '.RRrRRrRR.',
  '.RrRRrRRR.',
  '.RRRrRRrR.',
  '.RrRRrRRR.',
  '..RRrRRR..',
  '...RRRR.r.',
  '.......rr.',
], { R: '#e02f3f', r: '#ff8a8a' });
const PAPER = bakeLater([
  '.OOOO.',
  'OOoOOO',
  'OoOOoO',
  'OOOoOO',
  'OOoOOO',
  '.OOOO.',
], { O: '#f4f1e8', o: '#a9a79c' });
const HEART = bakeLater([
  '.RR.RR.',
  'RrRRRRR',
  'RRRRRRR',
  '.RRRRR.',
  '..RRR..',
  '...R...',
], { R: '#e02f3f', r: '#ffb0b0' });
const HEART_EMPTY = bakeLater([
  '.RR.RR.',
  'R..R..R',
  'R.....R',
  '.R...R.',
  '..R.R..',
  '...R...',
], { R: '#5a5670' });

function bakeLater(rows, legend) { return { rows: rows, legend: legend, img: null }; }

const SPR = {};
function buildSprites() {
  [PIN, COCOA, YARN, PAPER, HEART, HEART_EMPTY, ICE].forEach((s) => { s.img = bake(s.rows, s.legend); });
  SPR.ice = ICE.img;
  SPR.pin = PIN.img; SPR.cocoa = COCOA.img; SPR.yarn = YARN.img; SPR.paper = PAPER.img;
  SPR.heart = HEART.img; SPR.heartEmpty = HEART_EMPTY.img;

  const mw = MARMOT_WALK.map((f) => bake(f, MARMOT_L));
  const ms = bake(MARMOT_STAND, MARMOT_L);
  SPR.marmot = { r: mw, l: mw.map(flipX), standR: ms, standL: flipX(ms), white: whiten(mw[0]) };

  const gm = GERM.map((f) => bake(f, GERM_L));
  SPR.germ = { f: gm, white: whiten(gm[0]) };

  const su = SUIT_LEGS.map((legs) => bake(SUIT_BODY.concat(legs), SUIT_L));
  SPR.suit = { r: su, l: su.map(flipX), whiteR: whiten(su[0]), whiteL: whiten(flipX(su[0])) };
  // a hazmat skin on the same walk: yellow hood, dark faceplate, lit lenses
  const hz = SUIT_LEGS.map((legs) => bake(SUIT_BODY.concat(legs), HAZMAT_L));
  SPR.hazmat = { r: hz, l: hz.map(flipX), whiteR: whiten(hz[0]), whiteL: whiten(flipX(hz[0])) };
  SPR.plane = bake(PLANE, PLANE_L);
  SPR.shield = bake(SHIELD, SHIELD_L);

  const dr = DRONE.map((f) => bake(f, DRONE_L));
  SPR.drone = { f: dr, white: whiten(dr[0]) };

  const ph = PHEASANT.map((f) => bake(f, PHEASANT_L));
  SPR.pheasant = { r: ph, l: ph.map(flipX), white: whiten(ph[0]) };
  const du = DUST.map((f) => bake(f, DUST_L));
  SPR.dust = { f: du, white: whiten(du[0]) };
  [['flea', FLEA, FLEA_L], ['kernel', KERNEL, KERNEL_L], ['rock', ROCK, ROCK_L]].forEach((d) => {
    const fr = d[1].map((f) => bake(f, d[2]));
    SPR[d[0]] = { r: fr, l: fr.map(flipX), white: whiten(fr[0]) };
  });
  const mr = MINIROVER.map((f) => bake(f, MINIROVER_L));
  SPR.minirover = { r: mr, l: mr.map(flipX), white: whiten(mr[0]) };
  const co = bake(CORN_STAND, CORN_L);
  SPR.corn = { standR: co, standL: flipX(co) };
  SPR.reveal = { marmot: SPR.marmot.standL, corn: SPR.corn.standL };
}

