// ---------------------------------------------------------------------------
// Tiles. Each theme bakes a small tile set procedurally; a daily pack only
// has to name the theme and a palette.
// ---------------------------------------------------------------------------
const TILE = 16;

function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0);
}
function R(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); }

const TILES = {};

function speckle(g, r, cols, n) {
  for (let i = 0; i < n; i++) {
    R(g, (r() * TILE) | 0, (r() * TILE) | 0, 1 + ((r() * 2) | 0), 1, cols[(r() * cols.length) | 0]);
  }
}

function buildTiles() {
  // ---- street: snow over frozen ground -------------------------------------
  (function () {
    const set = { top: [], fill: [], plat: null, hazard: [] };
    for (let v = 0; v < 3; v++) {
      const r = rng(100 + v);
      const f = makeCanvas(TILE, TILE), fg = f.getContext('2d');
      R(fg, 0, 0, TILE, TILE, '#23233a');
      speckle(fg, r, ['#2f2f4a', '#1b1b2e', '#2a2a44'], 14);
      set.fill.push(f);
      const t = makeCanvas(TILE, TILE), tg = t.getContext('2d');
      tg.drawImage(f, 0, 0);
      for (let x = 0; x < TILE; x++) {
        const hgt = 4 + ((r() * 3) | 0);
        R(tg, x, 0, 1, hgt, '#eef3ff');
        R(tg, x, hgt, 1, 1, '#b9c6ea');
        if (r() < 0.25) R(tg, x, hgt + 1, 1, 1, '#8794c4');
      }
      R(tg, 0, 0, TILE, 1, '#ffffff');
      set.top.push(t);
    }
    const p = makeCanvas(TILE, TILE), pg = p.getContext('2d');
    R(pg, 0, 0, TILE, 2, '#eef3ff'); R(pg, 0, 2, TILE, 1, '#b9c6ea');
    R(pg, 0, 3, TILE, 3, '#4a4f6a'); R(pg, 0, 6, TILE, 1, '#2a2d42');
    R(pg, 3, 4, 1, 1, '#8a90b0'); R(pg, 11, 4, 1, 1, '#8a90b0');
    R(pg, 7, 7, 2, 2, '#2a2d42');
    set.plat = p;
    for (let fr = 0; fr < 2; fr++) {
      const h = makeCanvas(TILE, TILE), hg = h.getContext('2d');
      for (let i = 0; i < 3; i++) {
        const cx = 2 + i * 5;
        for (let y = 0; y < 9; y++) {
          const w = Math.max(1, Math.round((y + 1) * 0.5));
          R(hg, cx - ((w / 2) | 0) + 1, 7 + y, w, 1, y < 2 + fr ? '#ffffff' : (y < 6 ? '#bfe6ff' : '#7fb6e8'));
        }
      }
      set.hazard.push(h);
    }
    TILES.street = set;
  })();

  // ---- lab: steel floor, hazard stripe, goo ---------------------------------
  (function () {
    const set = { top: [], fill: [], plat: null, hazard: [] };
    for (let v = 0; v < 3; v++) {
      const r = rng(200 + v);
      const f = makeCanvas(TILE, TILE), fg = f.getContext('2d');
      R(fg, 0, 0, TILE, TILE, '#2b383f');
      R(fg, 0, 0, TILE, 1, '#22303a'); R(fg, 0, 0, 1, TILE, '#22303a');
      R(fg, 2, 2, 1, 1, '#4f626b'); R(fg, 13, 13, 1, 1, '#4f626b');
      speckle(fg, r, ['#313f47', '#26323a'], 6);
      set.fill.push(f);
      const t = makeCanvas(TILE, TILE), tg = t.getContext('2d');
      tg.drawImage(f, 0, 0);
      R(tg, 0, 0, TILE, 1, '#dfe7ea'); R(tg, 0, 1, TILE, 1, '#9fb0b8');
      for (let x = 0; x < TILE; x++) {
        for (let y = 2; y < 5; y++) {
          R(tg, x, y, 1, 1, (((x + y + v * 3) >> 2) & 1) ? '#f2c230' : '#1d1d24');
        }
      }
      R(tg, 0, 5, TILE, 1, '#1a242a');
      set.top.push(t);
    }
    const p = makeCanvas(TILE, TILE), pg = p.getContext('2d');
    R(pg, 0, 0, TILE, 1, '#dfe7ea'); R(pg, 0, 1, TILE, 2, '#90a4ae');
    for (let x = 1; x < TILE; x += 4) R(pg, x, 1, 2, 1, '#37474f');
    R(pg, 0, 3, TILE, 1, '#37474f'); R(pg, 7, 4, 2, 3, '#37474f');
    set.plat = p;
    for (let fr = 0; fr < 2; fr++) {
      const h = makeCanvas(TILE, TILE), hg = h.getContext('2d');
      R(hg, 0, 6, TILE, 10, '#3f9b3a');
      for (let x = 0; x < TILE; x++) {
        const wob = ((x + fr * 4) % 8) < 4 ? 0 : 1;
        R(hg, x, 5 + wob, 1, 2, '#7ed957');
        if (((x + fr * 3) % 7) === 0) R(hg, x, 4 + wob, 1, 1, '#d2ffab');
      }
      R(hg, 3 + fr * 6, 10, 2, 2, '#7ed957'); R(hg, 11 - fr * 5, 12, 1, 1, '#d2ffab');
      set.hazard.push(h);
    }
    TILES.lab = set;
  })();

  // ---- feed: dark interface blocks with a neon edge -------------------------
  (function () {
    const set = { top: [], fill: [], plat: null, hazard: [] };
    for (let v = 0; v < 3; v++) {
      const r = rng(300 + v);
      const f = makeCanvas(TILE, TILE), fg = f.getContext('2d');
      R(fg, 0, 0, TILE, TILE, '#100e1f');
      for (let y = 3; y < TILE; y += 4) R(fg, 2, y, 4 + ((r() * 9) | 0), 1, '#221f3d');
      set.fill.push(f);
      const t = makeCanvas(TILE, TILE), tg = t.getContext('2d');
      tg.drawImage(f, 0, 0);
      R(tg, 0, 0, TILE, 1, '#9af1ff'); R(tg, 0, 1, TILE, 1, '#4de3ff');
      R(tg, 0, 2, TILE, 1, '#1e6f8a'); R(tg, 0, 3, TILE, 1, '#14304a');
      set.top.push(t);
    }
    const p = makeCanvas(TILE, TILE), pg = p.getContext('2d');
    R(pg, 0, 0, TILE, 1, '#ffb3d6'); R(pg, 0, 1, TILE, 2, '#ff4d9a'); R(pg, 0, 3, TILE, 1, '#7a1f4a');
    set.plat = p;
    for (let fr = 0; fr < 2; fr++) {
      const r = rng(350 + fr);
      const h = makeCanvas(TILE, TILE), hg = h.getContext('2d');
      for (let y = 7; y < TILE; y++) {
        for (let x = 0; x < TILE; x++) {
          const q = r();
          R(hg, x, y, 1, 1, q < 0.4 ? '#ff3b3b' : (q < 0.7 ? '#ffffff' : '#20101a'));
        }
      }
      set.hazard.push(h);
    }
    TILES.feed = set;
  })();

  // ---- office: carpet over dark wood (boss room) ----------------------------
  (function () {
    const set = { top: [], fill: [], plat: null, hazard: TILES.feed.hazard };
    for (let v = 0; v < 3; v++) {
      const f = makeCanvas(TILE, TILE), fg = f.getContext('2d');
      R(fg, 0, 0, TILE, TILE, '#2a1a1c');
      R(fg, 0, 5 + v * 3, TILE, 1, '#3a2426');
      set.fill.push(f);
      const t = makeCanvas(TILE, TILE), tg = t.getContext('2d');
      tg.drawImage(f, 0, 0);
      R(tg, 0, 0, TILE, 5, '#7a2a3a'); R(tg, 0, 0, TILE, 1, '#a8485a');
      for (let x = v; x < TILE; x += 4) R(tg, x, 2, 2, 1, '#c98a3a');
      R(tg, 0, 5, TILE, 1, '#3d1520');
      set.top.push(t);
    }
    const p = makeCanvas(TILE, TILE), pg = p.getContext('2d');
    R(pg, 0, 0, TILE, 1, '#e0b070'); R(pg, 0, 1, TILE, 3, '#9a6b3a'); R(pg, 0, 4, TILE, 1, '#5a3a1c');
    set.plat = p;
    TILES.office = set;
  })();

  // ---- farm: frosted dirt, corn stubble, hay bales -------------------------
  (function () {
    const set = { top: [], fill: [], plat: null, hazard: [] };
    for (let v = 0; v < 3; v++) {
      const r = rng(400 + v);
      const f = makeCanvas(TILE, TILE), fg = f.getContext('2d');
      R(fg, 0, 0, TILE, TILE, '#2a2018');
      speckle(fg, r, ['#352a20', '#1f1712', '#3a2d22'], 14);
      set.fill.push(f);
      const t = makeCanvas(TILE, TILE), tg = t.getContext('2d');
      tg.drawImage(f, 0, 0);
      R(tg, 0, 0, TILE, 5, '#5a4430');
      for (let x = 0; x < TILE; x++) {
        R(tg, x, 0, 1, 1 + ((r() * 2) | 0), '#dfe7f2');
        if (r() < 0.35) R(tg, x, 2, 1, 1, '#a9b6c8');
      }
      R(tg, 0, 5, TILE, 1, '#3a2c20');
      for (let k = 0; k < 3; k++) {                     // stubs of cut corn
        const sx = 2 + k * 5 + ((r() * 2) | 0);
        R(tg, sx, 1, 1, 3, '#c9a35a'); R(tg, sx, 1, 1, 1, '#f0d890');
      }
      set.top.push(t);
    }
    const p = makeCanvas(TILE, TILE), pg = p.getContext('2d');
    R(pg, 0, 0, TILE, 7, '#d8b45a'); R(pg, 0, 0, TILE, 1, '#f0d890');
    for (let x = 1; x < TILE; x += 3) R(pg, x, 2, 1, 4, '#a8852f');
    R(pg, 0, 3, TILE, 1, '#6b4a2a'); R(pg, 0, 7, TILE, 1, '#7a5a20');
    set.plat = p;
    for (let fr = 0; fr < 2; fr++) {                   // sharp frozen stalks
      const h = makeCanvas(TILE, TILE), hg = h.getContext('2d');
      for (let i = 0; i < 4; i++) {
        const cx = 1 + i * 4, ht = 6 + ((i + fr) % 2) * 2;
        R(hg, cx, 16 - ht, 2, ht, '#c9a35a'); R(hg, cx, 16 - ht, 1, ht, '#f0d890');
        R(hg, cx, 16 - ht - 1, 1, 1, fr ? '#ffffff' : '#dfe7f2');
      }
      set.hazard.push(h);
    }
    TILES.farm = set;
  })();

  // ---- moon: gray regolith, little craters, spikes of frozen water ---------
  (function () {
    const set = { top: [], fill: [], plat: null, hazard: [] };
    for (let v = 0; v < 3; v++) {
      const r = rng(700 + v);
      const f = makeCanvas(TILE, TILE), fg = f.getContext('2d');
      R(fg, 0, 0, TILE, TILE, '#3a3d48');
      speckle(fg, r, ['#2e3039', '#454955', '#50545f'], 16);
      set.fill.push(f);
      const t = makeCanvas(TILE, TILE), tg = t.getContext('2d');
      tg.drawImage(f, 0, 0);
      R(tg, 0, 0, TILE, 4, '#8a909d'); R(tg, 0, 0, TILE, 1, '#c9ced8');
      for (let x = 0; x < TILE; x++) if (r() < 0.3) R(tg, x, 1, 1, 1, '#aab0bc');
      const cx = 3 + ((r() * 9) | 0);                    // a small crater on the surface
      R(tg, cx, 1, 4, 1, '#5f6472'); R(tg, cx + 1, 2, 2, 1, '#4a4e5a'); R(tg, cx + 4, 1, 1, 1, '#d8dce4');
      R(tg, 0, 4, TILE, 1, '#2a2c35');
      set.top.push(t);
    }
    const p = makeCanvas(TILE, TILE), pg = p.getContext('2d');
    R(pg, 0, 0, TILE, 6, '#6b707d'); R(pg, 0, 0, TILE, 1, '#b9bfcb');
    for (let x = 2; x < TILE; x += 5) R(pg, x, 2, 2, 2, '#55596a');
    R(pg, 0, 6, TILE, 1, '#2a2c35');
    set.plat = p;
    for (let fr = 0; fr < 2; fr++) {                   // spikes of frozen water
      const h = makeCanvas(TILE, TILE), hg = h.getContext('2d');
      for (let i = 0; i < 4; i++) {
        const cx = 1 + i * 4, ht = 6 + ((i + fr) % 2) * 3;
        R(hg, cx, 16 - ht, 2, ht, '#9fe8ff'); R(hg, cx, 16 - ht, 1, ht, '#d8f6ff');
        R(hg, cx, 16 - ht - 1, 1, 1, '#ffffff');
      }
      set.hazard.push(h);
    }
    TILES.moon = set;
  })();

  // ---- plant: concrete apron, steel grate, mitigation foam -------------------
  (function () {
    const set = { top: [], fill: [], plat: null, hazard: [] };
    for (let v = 0; v < 3; v++) {
      const r = rng(500 + v);
      const f = makeCanvas(TILE, TILE), fg = f.getContext('2d');
      R(fg, 0, 0, TILE, TILE, '#34363a');
      speckle(fg, r, ['#3d4044', '#2b2d30', '#45474a'], 12);
      R(fg, 0, 15, TILE, 1, '#26282b');
      set.fill.push(f);
      const t = makeCanvas(TILE, TILE), tg = t.getContext('2d');
      tg.drawImage(f, 0, 0);
      R(tg, 0, 0, TILE, 1, '#d8d6cc'); R(tg, 0, 1, TILE, 3, '#a7a59a');
      speckle(tg, r, ['#8a887e', '#c4c2b8'], 6);
      R(tg, 0, 4, TILE, 1, '#5b5d58');
      if (v === 1) R(tg, 7, 1, 1, 3, '#6f6d64');
      set.top.push(t);
    }
    const p = makeCanvas(TILE, TILE), pg = p.getContext('2d');
    R(pg, 0, 0, TILE, 1, '#c8ccb0'); R(pg, 0, 1, TILE, 2, '#6f7a50');
    for (let x = 1; x < TILE; x += 3) R(pg, x, 1, 1, 2, '#3f4628');
    R(pg, 0, 3, TILE, 1, '#3f4628'); R(pg, 3, 4, 1, 3, '#3f4628'); R(pg, 12, 4, 1, 3, '#3f4628');
    set.plat = p;
    for (let fr = 0; fr < 2; fr++) {
      const r = rng(550 + fr);
      const h = makeCanvas(TILE, TILE), hg = h.getContext('2d');
      R(hg, 0, 10, TILE, 6, '#cfe3f0');
      for (let i = 0; i < 9; i++) {
        const bx = (r() * 14) | 0, by = 5 + ((r() * 7) | 0), rad = 1 + ((r() * 2) | 0);
        R(hg, bx, by, rad + 2, rad + 2, '#eef7fb'); R(hg, bx, by, 1, 1, '#ffffff'); R(hg, bx + rad + 1, by + rad + 1, 1, 1, '#9fc0d6');
      }
      R(hg, 0, 15, TILE, 1, '#9fc0d6');
      set.hazard.push(h);
    }
    TILES.plant = set;
  })();

  // ---- docket: ruled paper over the dark --------------------------------------
  (function () {
    const set = { top: [], fill: [], plat: null, hazard: TILES.feed.hazard };
    for (let v = 0; v < 3; v++) {
      const r = rng(600 + v);
      const f = makeCanvas(TILE, TILE), fg = f.getContext('2d');
      R(fg, 0, 0, TILE, TILE, '#14162a');
      for (let y = 3; y < TILE; y += 4) R(fg, 2, y, 4 + ((r() * 9) | 0), 1, '#20243e');
      set.fill.push(f);
      const t = makeCanvas(TILE, TILE), tg = t.getContext('2d');
      tg.drawImage(f, 0, 0);
      R(tg, 0, 0, TILE, 5, '#ece6d2'); R(tg, 0, 2, TILE, 1, '#b9c6e0'); R(tg, 0, 4, TILE, 1, '#b9b3a0');
      if (v === 0) R(tg, 3, 0, 1, 5, '#e07070');
      R(tg, 0, 5, TILE, 1, '#3a3450');
      set.top.push(t);
    }
    const p = makeCanvas(TILE, TILE), pg = p.getContext('2d');
    R(pg, 0, 0, TILE, 1, '#f0dca0'); R(pg, 0, 1, TILE, 3, '#d9b870'); R(pg, 0, 4, TILE, 1, '#8a6a30');
    R(pg, 2, 2, 5, 1, '#8a6a30');
    set.plat = p;
    TILES.docket = set;
  })();

  // ---- bunker: concrete floor with spilled sand (boss room) -------------------
  (function () {
    const set = { top: [], fill: [], plat: null, hazard: TILES.plant.hazard };
    for (let v = 0; v < 3; v++) {
      const r = rng(700 + v);
      const f = makeCanvas(TILE, TILE), fg = f.getContext('2d');
      R(fg, 0, 0, TILE, TILE, '#2b2a28');
      speckle(fg, r, ['#33312e', '#232220'], 10);
      set.fill.push(f);
      const t = makeCanvas(TILE, TILE), tg = t.getContext('2d');
      tg.drawImage(f, 0, 0);
      R(tg, 0, 0, TILE, 4, '#8a8270'); R(tg, 0, 0, TILE, 1, '#b8ae94');
      for (let x = 0; x < TILE; x++) if (r() < 0.45) R(tg, x, 0, 1, 1 + ((r() * 2) | 0), '#d8bf86');
      R(tg, 0, 4, TILE, 1, '#1f1e1c');
      set.top.push(t);
    }
    const p = makeCanvas(TILE, TILE), pg = p.getContext('2d');
    R(pg, 1, 0, 6, 5, '#b99a5e'); R(pg, 9, 0, 6, 5, '#b99a5e');
    R(pg, 1, 0, 6, 1, '#d8bf86'); R(pg, 9, 0, 6, 1, '#d8bf86');
    R(pg, 0, 5, TILE, 1, '#6a5430');
    set.plat = p;
    TILES.bunker = set;
  })();

  // ---- closed: packed snow over concrete, steel walkways, black ice ------------
  (function () {
    const set = { top: [], fill: [], plat: TILES.plant.plat, hazard: [] };
    for (let v = 0; v < 3; v++) {
      const r = rng(800 + v);
      const f = makeCanvas(TILE, TILE), fg = f.getContext('2d');
      R(fg, 0, 0, TILE, TILE, '#2a2d34');
      speckle(fg, r, ['#33363e', '#22252b', '#3a3e47'], 12);
      R(fg, 0, 15, TILE, 1, '#1e2126');
      set.fill.push(f);
      const t = makeCanvas(TILE, TILE), tg = t.getContext('2d');
      tg.drawImage(f, 0, 0);
      R(tg, 0, 0, TILE, 2, '#eef3f8'); R(tg, 0, 2, TILE, 2, '#c4d0de');
      for (let x = 0; x < TILE; x++) if (r() < 0.4) R(tg, x, 4, 1, 1, '#c4d0de');
      R(tg, 0, 5, TILE, 1, '#4a4f58');
      set.top.push(t);
    }
    for (let fr = 0; fr < 2; fr++) {
      const r = rng(850 + fr);
      const h = makeCanvas(TILE, TILE), hg = h.getContext('2d');
      R(hg, 0, 9, TILE, 7, '#0e2238'); R(hg, 0, 9, TILE, 1, '#7fb6e8');
      for (let i = 0; i < 5; i++) R(hg, (r() * 14) | 0, 10 + ((r() * 5) | 0), 2, 1, '#2f6bb0');
      R(hg, 2 + fr * 5, 9, 3, 1, '#eef7fb');
      set.hazard.push(h);
    }
    TILES.closed = set;
  })();

  // ---- servers: raised floor panels, a grated catwalk, live cable pits ---------
  (function () {
    const set = { top: [], fill: [], plat: null, hazard: [] };
    for (let v = 0; v < 3; v++) {
      const r = rng(900 + v);
      const f = makeCanvas(TILE, TILE), fg = f.getContext('2d');
      R(fg, 0, 0, TILE, TILE, '#1d232e');
      R(fg, 0, 7, TILE, 1, '#151a23'); R(fg, 7, 0, 1, TILE, '#151a23');
      for (let y = 2; y < TILE; y += 4) for (let x = 2; x < TILE; x += 4) if (r() < 0.8) R(fg, x, y, 1, 1, '#29313f');
      set.fill.push(f);
      const t = makeCanvas(TILE, TILE), tg = t.getContext('2d');
      tg.drawImage(f, 0, 0);
      R(tg, 0, 0, TILE, 1, '#cfdbe6'); R(tg, 0, 1, TILE, 1, '#8295a8');
      R(tg, 0, 2, TILE, 1, '#2fb8b2'); R(tg, 0, 3, TILE, 1, '#12171f');
      if (v === 1) R(tg, 3, 2, 2, 1, '#9af1e8');
      set.top.push(t);
    }
    const p = makeCanvas(TILE, TILE), pg = p.getContext('2d');
    R(pg, 0, 0, TILE, 1, '#c3ced9'); R(pg, 0, 1, TILE, 2, '#66778a');
    for (let x = 1; x < TILE; x += 3) R(pg, x, 1, 1, 2, '#2a3240');
    R(pg, 0, 3, TILE, 1, '#1a2029'); R(pg, 3, 4, 1, 3, '#2a3240'); R(pg, 12, 4, 1, 3, '#2a3240');
    set.plat = p;
    for (let fr = 0; fr < 2; fr++) {
      const r = rng(950 + fr);
      const h = makeCanvas(TILE, TILE), hg = h.getContext('2d');
      R(hg, 0, 8, TILE, 8, '#100b10');
      for (let x = 0; x < TILE; x++) R(hg, x, 9 + ((x + fr * 3) % 5 < 2 ? 1 : 0), 1, 1, '#3a2f36');
      for (let x = 0; x < TILE; x++) R(hg, x, 12 + ((x + fr) % 6 < 3 ? 0 : 1), 1, 1, '#2c3a4a');
      for (let i = 0; i < 4; i++) {
        const sx = (r() * 15) | 0, sy = 7 + ((r() * 4) | 0);
        R(hg, sx, sy, 1, 1, i % 2 ? '#fff2c0' : '#ffb347');
      }
      set.hazard.push(h);
    }
    TILES.servers = set;
  })();
}

// Render the static part of a level (solids + one-way platforms) once.
function renderLevelLayer(level, theme) {
  const set = TILES[theme];
  const c = makeCanvas(level.w * TILE, level.h * TILE);
  const g = c.getContext('2d');
  for (let y = 0; y < level.h; y++) {
    for (let x = 0; x < level.w; x++) {
      const t = level.tiles[y * level.w + x];
      if (t === 1) {
        const above = y > 0 ? level.tiles[(y - 1) * level.w + x] : 0;
        const v = hash2(x, y) % 3;
        g.drawImage(above === 1 ? set.fill[v] : set.top[v], x * TILE, y * TILE);
      } else if (t === 2) {
        g.drawImage(set.plat, x * TILE, y * TILE);
      }
    }
  }
  // a little depth: shade the air under ledges and darken block sides that face open air
  const solidAt = (x, y) => x >= 0 && x < level.w && y >= 0 && y < level.h && level.tiles[y * level.w + x] === 1;
  g.fillStyle = '#000000';
  for (let y = 0; y < level.h; y++) {
    for (let x = 0; x < level.w; x++) {
      const t = level.tiles[y * level.w + x];
      if (t === 1) {
        g.globalAlpha = 0.28;
        if (!solidAt(x - 1, y) && x > 0) g.fillRect(x * TILE, y * TILE + 2, 1, TILE - 2);
        if (!solidAt(x + 1, y) && x < level.w - 1) g.fillRect(x * TILE + TILE - 1, y * TILE + 2, 1, TILE - 2);
        g.globalAlpha = 1;
      } else {
        // under a solid ledge the shadow sits in the tile below; under a platform, just under its plank
        const up = y > 0 ? level.tiles[(y - 1) * level.w + x] : 0;
        const depth = t === 2 ? 3 : (t === 0 && up === 1 ? 5 : 0), y0 = y * TILE + (t === 2 ? 7 : 0);
        g.globalAlpha = 0.45;
        for (let k = 0; k < depth; k++) {
          for (let px = 0; px < TILE; px++) {
            if ((depth - k) * 3 > BAYER[(px & 3) + (((y0 + k) & 3) << 2)]) g.fillRect(x * TILE + px, y0 + k, 1, 1);
          }
        }
        g.globalAlpha = 1;
      }
    }
  }
  // bottomless pits fade to black so they never read as safe ground
  for (let x = 0; x < level.w; x++) {
    if (level.tiles[(level.h - 1) * level.w + x] !== 0 || level.tiles[(level.h - 2) * level.w + x] === 1) continue;
    for (let y = 126; y < VH; y++) {
      const k = (y - 124) / 30;
      for (let px = 0; px < TILE; px++) {
        if (k * 16 > BAYER[(px & 3) + ((y & 3) << 2)]) R(g, x * TILE + px, y, 1, 1, '#05040c');
      }
    }
  }
  return c;
}

