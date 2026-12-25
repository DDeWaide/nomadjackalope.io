/* 2. The road, stop by stop. This is the file to edit when a stop comes or goes.
   The order of the stops is the order of the <section class="stop"> blocks in index.html. Add, remove or move one there, build, and the road, the
   trail map and the weather follow. A stop without an entry here gets a plain stretch of desert.
   far, mid    what stands in the distance. low: how much of the far one is sunk below the horizon, 0 to 1. soil: what is underfoot; where it changes, the seam lies half way between the two stops
   scene       the big picture at the stop. birds, beams: birds in the sky, sunbeams through the trees
   hour        the light. sky: six colours from the top down to the horizon. light: what the sun or moon does to everything. far: how much haze covers the distance
   things      [where, what, how far behind the path in art pixels (below 0 = in front of him), 1 = only where there is room]
   close       [where, what]: dark shapes close to the eye, on a faster layer
   Where is counted from the stop, in stops: -.5 is half way back to the stop before, .5 half way on to the next. */
const ROAD = {
  'start': {
    far: 'mesa', mid: 'dune', soil: 'sand',
    hour: { sky: ['#070b33', '#122a80', '#4b36ad', '#b32f76', '#ff5a24', '#ffc93a'], light: [1.32, .84, .66], haze: '#e2562e', far: .22, near: .03, cloud: ['#ff7a2c', '#8a2a70', '#331a5c'], sun: [.5, -30, 37, 1], sunC: '#fffaa8', glow: '#c25a12', moon: 0, stars: .12, lamps: .5, cold: 0 },
    things: [[-.5, 'joshua', 36], [-.4, 'sage1', 12], [-.31, 'sag1', 34], [-.22, 'prickly', 16], [-.12, 'sage2', 38], [-.36, 'rock2', 4], [.09, 'agave', 32], 
      [.215, 'signpost', 14], [.26, 'rock1', 30], [.35, 'sag3', 38], [.3, 'barrel', 3], [.41, 'sage1', 12], [.15, 'skull', -9], [.47, 'dead', 28]],
    close: [[-.55, 'rock1'], [-.1, 'sage1'], [.42, 'prickly']]
  },
  'vr': {
    far: 'badl', mid: 'dune', soil: 'sand', scene: 'bison',
    hour: { sky: ['#060a30', '#0f1f66', '#2f2c94', '#7a3388', '#d85060', '#ffa060'], light: [1.12, .86, .92], haze: '#8a3f70', far: .13, near: .03, cloud: ['#f06e4e', '#74306e', '#26205c'], sun: [.5, 40, 30, 0], sunC: '#ffd070', glow: '#7a2c1c', moon: 0, stars: .42, lamps: .9, cold: .16 },
    things: [[-.46, 'sage1', 12], [-.4, 'bl_stem0', 38], [-.34, 'rock2', 6], [-.26, 'bl_stem1', 26], [-.2, 'sage2', 40], [-.36, 'skull', -9], [.27, 'bl_stem1', 34], [.33, 'bl_stem0', 40], [.38, 'sage1', 8], [.43, 'prickly', 20]],
    close: [[-.3, 'sage1'], [.34, 'rock1']]
  },
  'krampusnacht': {
    far: 'alps', low: .16, mid: 'pines', soil: 'snow',
    hour: { sky: ['#040722', '#0a1442', '#13296a', '#23488e', '#3a68ac', '#6f97cc'], light: [.56, .72, 1.2], haze: '#33589c', far: .38, near: .05, cloud: ['#36558e', '#25407a', '#1a2e62'], sun: [.5, 40, 20, 0], sunC: '#ffffff', glow: '#000000', moon: 1, stars: .8, lamps: 1, cold: .46 },
    things: [[-.46, 'rock2', 10], [-.43, 'snowrock', 26], [-.39, 'pine3', 36], [-.34, 'pine1', 40], [-.31, 'fence', 12], [-.24, 'pine2', 30], [-.075, 'lamp', 14], 
      [.13, 'snowman', 20], [.22, 'pine2', 42], [.3, 'krampus', 9], [.36, 'pine1', 38], [.41, 'snowrock', 8], [.44, 'pine4', 42], [.5, 'pine3', 24]],
    close: [[-.2, 'snowrock'], [.25, 'pine3']]
  },
  'fliegenpilz': {
    far: 'alps', low: .52, mid: 'pines', soil: 'snow', scene: 'woodsman',
    hour: { sky: ['#04082a', '#0a1a48', '#10356a', '#1a5580', '#2c7c90', '#5caea8'], light: [.62, .80, 1.04], haze: '#2a6684', far: .36, near: .05, cloud: ['#386c90', '#264e7a', '#182f5c'], sun: [.5, 40, 20, 0], sunC: '#ffffff', glow: '#000000', moon: 0, stars: .85, aurora: 1, lamps: 1, cold: .40 },
    things: [[-.46, 'pine1', 40], [-.41, 'snowrock', 22], [-.35, 'pine2', 34], [-.29, 'fp_agaric2', 14], [-.25, 'fp_agaric3', 6], [-.23, 'pine4', 42], [-.09, 'fp_agaric0', 34],
      [.30, 'fp_sleigh', 26, 1], [.315, 'fp_agaric1', 9], [.36, 'fp_agaric3', 3], [.34, 'pine3', 44], [.42, 'snowrock', 8], [.45, 'pine4', 42], [.5, 'pine3', 24]],
    close: [[-.3, 'snowrock'], [.31, 'pine3']]
  },
  'doomscroller': {
    far: 'mesa', mid: 'dune', soil: 'sand', scene: 'trailer',
    hour: { sky: ['#02020c', '#05061a', '#0a0d2e', '#0f1842', '#152654', '#1f3a66'], light: [.36, .43, .80], haze: '#14264e', far: .42, near: .05, cloud: ['#14264e', '#101c40', '#0b1330'], sun: [.5, 40, 20, 0], sunC: '#ffffff', glow: '#000000', moon: 0, stars: 1, milk: 1, lamps: 1, cold: .58 },
    things: [[-.44, 'rock2', 8], [-.4, 'dead', 32], [-.34, 'sage1', 10], [-.29, 'sag2', 38], [-.4, 'skull', -8], [.42, 'sag1', 40], [.36, 'rock1', 22], 
      [.47, 'sage2', 6]],
    close: [[-.3, 'rock1'], [.2, 'sage1']]
  },
  'pdoom': {
    far: 'mesa', mid: 'dune', soil: 'sand', scene: 'drivein',
    hour: { sky: ['#0b1145', '#2a2a88', '#6d3c9e', '#c64a86', '#ff8658', '#ffd48a'], light: [.98, .70, .84], haze: '#b4557e', far: .34, near: .05, cloud: ['#ffa27a', '#b5548c', '#5b3a8e'], sun: [.80, 6, 26, 1], sunC: '#fff3c0', glow: '#8a3a22', moon: 0, stars: .22, lamps: .85, cold: .30 },
    things: [[-.45, 'joshua', 34], [-.4, 'agave', 6], [-.33, 'prickly', 16], [-.27, 'sag2', 36], [.33, 'rock2', 10], [.4, 'sage1', 14], [.45, 'sag2', 36], 
      [.5, 'f_wood_blewit', 14]],
    close: [[-.3, 'agave'], [.2, 'rock2']]
  },
  'foraging-with-friends': {
    far: 'woods', mid: '', soil: 'forest', birds: 1, beams: 1,
    hour: { sky: ['#2a74b8', '#4f9acb', '#86bcd6', '#bcd8d4', '#e8e6c4', '#fff3c8'], light: [1.04, 1.05, .88], haze: '#cfdcb8', far: .46, near: .10, cloud: ['#d6dcd2', '#eef0e2', '#fffdf0'], sun: [.86, -96, 15, 1], sunC: '#fffdea', glow: '#5a5230', moon: 0, stars: 0, lamps: 0, cold: .08 },
    things: [[-.46, 'oak2', 38], [-.43, 'bush', 12], [-.36, 'birch2', 26], [-.3, 'log', 4], [-.23, 'oak1', 42], [-.28, 'f_mushrooms', 22], [-.38, 'f_porcini', 5], 
      [-.11, 'birch1', 34], [-.055, 'f_herb_ramps', 22, 1], [.07, 'f_mushrooms', 18], [.12, 'log', 9, 1], [.01, 'f_chanterelle', 4, 1], [.19, 'f_morel', 3], 
      [.16, 'birch2', 34], [.29, 'f_forest_friend', 9], [.26, 'oak2', 42], [.385, 'f_char_mushling', 14], [.36, 'birch1', 32], [.47, 'f_reishi', 6], 
      [.45, 'stump', 16, 1], [.5, 'oak1', 40]],
    close: [[-.3, 'bush'], [.15, 'f_herb_wild_garlic'], [.45, 'bush']]
  },
  'uh-oh-log': {
    far: 'farm', mid: '', soil: 'grass', scene: 'yard', birds: 1,
    hour: { sky: ['#155fc4', '#2f80de', '#5da3ee', '#92c6f6', '#c6e5fa', '#eef7f4'], light: [1.10, 1.08, 1.02], haze: '#bcdcee', far: .20, near: .03, cloud: ['#bcd4ec', '#e8f2fa', '#ffffff'], sun: [.9, -130, 13, 1], sunC: '#ffffff', glow: '#26323a', moon: 0, stars: 0, lamps: 0, cold: .02 },
    things: [[-.46, 'f_lions_mane', 8, 1], [-.38, 'f_fruit_black_raspberry', 6], [-.44, 'bush', 14], [-.34, 'oak2', 38], [-.3, 'bush', 6], [.4, 'oak1', 40], 
      [.44, 'bush', 10]],
    close: [[0, 'bush']]
  },
  'duereview': {
    far: 'mesa', mid: 'dune', soil: 'sand', scene: 'meter', birds: 1,
    hour: { sky: ['#0b4fb4', '#1f70d6', '#4796ea', '#7dbcf4', '#b2dcf8', '#e6f0e4'], light: [1.22, 1.14, 1.02], haze: '#d8d4c2', far: .20, near: .02, cloud: ['#c6d8ea', '#f0f5fa', '#ffffff'], sun: [.42, -140, 13, 1], sunC: '#ffffff', glow: '#34362a', moon: 0, stars: 0, lamps: 0, cold: 0 },
    things: [[-.49, 'birch2', 32], [-.42, 'sage2', 10], [-.36, 'rock2', 14], [-.32, 'pole', 42], [-.24, 'sag2', 34], [-.04, 'pole', 42], [.33, 'sage1', 8], 
      [.4, 'sag3', 36], [.27, 'pole', 42]],
    close: [[-.3, 'sage1'], [.2, 'rock1']]
  },
  'the-narrowing': {
    far: 'mesa', mid: 'dune', soil: 'sand', scene: 'board', birds: 1,
    hour: { sky: ['#17459e', '#3a6cc0', '#7d97cc', '#c9b0a4', '#f4bf78', '#ffdb7c'], light: [1.32, 1.02, .76], haze: '#d8a468', far: .24, near: .03, cloud: ['#e8b084', '#f6d6a8', '#fff2d0'], sun: [.82, -66, 18, 1], sunC: '#fffbe0', glow: '#5a3c12', moon: 0, stars: 0, lamps: .45, cold: 0 },
    things: [[-.44, 'pole', 42], [-.45, 'prickly', 14], [-.38, 'skull', -9], [-.34, 'rock1', 26], [-.25, 'sage2', 6], [.32, 'agave', 6], [.39, 'joshua', 36], 
      [.48, 'rock2', 12]],
    close: [[-.2, 'prickly'], [.3, 'sage1']]
  },
  'emojitap': {
    far: 'mesa', mid: 'dune', soil: 'sand', scene: 'site', birds: 1,
    hour: { sky: ['#142a86', '#3b46a8', '#85569e', '#d56a62', '#ff9a44', '#ffd056'], light: [1.36, .90, .64], haze: '#e0803e', far: .24, near: .03, cloud: ['#ff9c50', '#c2607a', '#6c4a94'], sun: [.72, -22, 27, 1], sunC: '#fff4a0', glow: '#a04c14', moon: 0, stars: .05, lamps: .85, cold: 0 },
    things: [[-.45, 'sag1', 38], [-.4, 'barrel', 4], [-.34, 'sage1', 14], [-.28, 'dead', 30], [.33, 'sage2', 8], [.4, 'sag2', 38], [.48, 'rock1', 26]],
    close: [[-.1, 'rock2'], [.5, 'agave']]
  },
  'camp': {
    far: 'mesa', mid: 'dune', soil: 'sand', scene: 'camp',
    hour: { sky: ['#05082a', '#0d1556', '#2c247a', '#6e2a78', '#bc3a4a', '#ff7a2a'], light: [.66, .52, .74], haze: '#6e3058', far: .30, near: .04, cloud: ['#c8443c', '#5a2468', '#231a50'], sun: [.5, 26, 30, .5], sunC: '#ffd070', glow: '#7a2c10', moon: 0, stars: .75, lamps: 1, cold: .45 },
    things: [[-.45, 'prickly', 10], [-.38, 'sag3', 40], [-.3, 'agave', 4], [.36, 'sag1', 38], [.44, 'rock2', 10], [.3, 'sage1', 34], [.55, 'joshua', 34]],
    close: [[.1, 'rock1'], [.5, 'sage1']]
  }
};
const ORDER = [...document.querySelectorAll('.stop')].map(e => e.id);
const PLAIN = { far: 'mesa', mid: 'dune', soil: 'sand', birds: 1, things: [[-.36, 'sag2', 36], [-.22, 'sage1', 12], [-.1, 'rock1', 26], [.12, 'prickly', 16], [.24, 'agave', 6], [.36, 'joshua', 36]], close: [[-.2, 'sage1'], [.3, 'rock2']] };
const STOP = ORDER.map((id, i) => ({ id, i, ...(ROAD[id] || PLAIN) })), STOPS = STOP.length, LAST = STOPS - 1;
STOP.forEach((q, i) => { q.snow = q.soil === 'snow'; if (!q.hour) q.hour = i ? STOP[i - 1].hour : ROAD.start.hour; });
const where = id => { const i = ORDER.indexOf(id); return i < 0 ? -9 : i; };
const spread = k => STOP.flatMap(q => (q[k] || []).map(([x, ...rest]) => [q.i + x, ...rest]));
const THINGS = spread('things'), CLOSE = spread('close'), SOIL = [[-9, STOP[0].soil], ...STOP.filter((q, i) => i && q.soil !== STOP[i - 1].soil).map(q => [q.i - .515, q.soil]), [99]];
// how much of something that belongs to some stops (snow, birds, sunbeams) shows at s: it comes in on the way to the first of them and goes after the last
const RUNS = {}, during = (k, s, a0, a1, b0, b1) => {
  const L = RUNS[k] || (RUNS[k] = STOP.filter(q => q[k]).reduce((r, q) => { const e = r[r.length - 1]; if (e && e[1] === q.i - 1) e[1] = q.i; else r.push([q.i, q.i]); return r; }, []));
  return L.reduce((m, [a, b]) => Math.max(m, step01(a + a0, a + a1, s) * (1 - step01(b + b0, b + b1, s))), 0);
};
