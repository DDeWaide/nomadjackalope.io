/* 2. The day. One entry per stop: he sets off at sunset, walks all night, and makes camp at dusk the next day.
   sky: six colours from the top down to the horizon. light: what the sun or moon does to everything. far: how much haze covers the distance. */
const HOURS = [
  { sky: ['#070b33', '#122a80', '#4b36ad', '#b32f76', '#ff5a24', '#ffc93a'], light: [1.32, .84, .66], haze: '#e2562e', far: .22, near: .03, cloud: ['#ff7a2c', '#8a2a70', '#331a5c'], sun: [.5, -30, 37, 1], sunC: '#fffaa8', glow: '#c25a12', moon: 0, stars: .12, lamps: .5, cold: 0 },
  { sky: ['#040722', '#0a1442', '#13296a', '#23488e', '#3a68ac', '#6f97cc'], light: [.56, .72, 1.2], haze: '#33589c', far: .38, near: .05, cloud: ['#36558e', '#25407a', '#1a2e62'], sun: [.5, 40, 20, 0], sunC: '#ffffff', glow: '#000000', moon: 1, stars: .8, lamps: 1, cold: .46 },
  { sky: ['#02020c', '#05061a', '#0a0d2e', '#0f1842', '#152654', '#1f3a66'], light: [.36, .43, .80], haze: '#14264e', far: .42, near: .05, cloud: ['#14264e', '#101c40', '#0b1330'], sun: [.5, 40, 20, 0], sunC: '#ffffff', glow: '#000000', moon: 0, stars: 1, milk: 1, lamps: 1, cold: .58 },
  { sky: ['#0b1145', '#2a2a88', '#6d3c9e', '#c64a86', '#ff8658', '#ffd48a'], light: [.98, .70, .84], haze: '#b4557e', far: .34, near: .05, cloud: ['#ffa27a', '#b5548c', '#5b3a8e'], sun: [.80, 6, 26, 1], sunC: '#fff3c0', glow: '#8a3a22', moon: 0, stars: .22, lamps: .85, cold: .30 },
  { sky: ['#2a74b8', '#4f9acb', '#86bcd6', '#bcd8d4', '#e8e6c4', '#fff3c8'], light: [1.04, 1.05, .88], haze: '#cfdcb8', far: .46, near: .10, cloud: ['#d6dcd2', '#eef0e2', '#fffdf0'], sun: [.86, -96, 15, 1], sunC: '#fffdea', glow: '#5a5230', moon: 0, stars: 0, lamps: 0, cold: .08 },
  { sky: ['#155fc4', '#2f80de', '#5da3ee', '#92c6f6', '#c6e5fa', '#eef7f4'], light: [1.10, 1.08, 1.02], haze: '#bcdcee', far: .20, near: .03, cloud: ['#bcd4ec', '#e8f2fa', '#ffffff'], sun: [.9, -130, 13, 1], sunC: '#ffffff', glow: '#26323a', moon: 0, stars: 0, lamps: 0, cold: .02 },
  { sky: ['#0b4fb4', '#1f70d6', '#4796ea', '#7dbcf4', '#b2dcf8', '#e6f0e4'], light: [1.22, 1.14, 1.02], haze: '#d8d4c2', far: .20, near: .02, cloud: ['#c6d8ea', '#f0f5fa', '#ffffff'], sun: [.42, -140, 13, 1], sunC: '#ffffff', glow: '#34362a', moon: 0, stars: 0, lamps: 0, cold: 0 },
  { sky: ['#17459e', '#3a6cc0', '#7d97cc', '#c9b0a4', '#f4bf78', '#ffdb7c'], light: [1.32, 1.02, .76], haze: '#d8a468', far: .24, near: .03, cloud: ['#e8b084', '#f6d6a8', '#fff2d0'], sun: [.82, -66, 18, 1], sunC: '#fffbe0', glow: '#5a3c12', moon: 0, stars: 0, lamps: .45, cold: 0 },
  { sky: ['#142a86', '#3b46a8', '#85569e', '#d56a62', '#ff9a44', '#ffd056'], light: [1.36, .90, .64], haze: '#e0803e', far: .24, near: .03, cloud: ['#ff9c50', '#c2607a', '#6c4a94'], sun: [.72, -22, 27, 1], sunC: '#fff4a0', glow: '#a04c14', moon: 0, stars: .05, lamps: .85, cold: 0 },
  { sky: ['#05082a', '#0d1556', '#2c247a', '#6e2a78', '#bc3a4a', '#ff7a2a'], light: [.66, .52, .74], haze: '#6e3058', far: .30, near: .04, cloud: ['#c8443c', '#5a2468', '#231a50'], sun: [.5, 26, 30, .5], sunC: '#ffd070', glow: '#7a2c10', moon: 0, stars: .75, lamps: 1, cold: .45 }
].map(h => ({ ...h, sky: h.sky.map(hex), cloud: h.cloud.map(hex), haze: hex(h.haze), sunC: hex(h.sunC), glow: hex(h.glow), milk: h.milk || 0 }));
const Day = {
  now: null,
  at(s) {                               // s = where he is, 0 to 9; each stop keeps its own hour, the change happens on the way
    const i = Math.min(Math.floor(s), HOURS.length - 2), t = step01(.18, .82, s - i), a = HOURS[i], b = HOURS[i + 1], m = (x, y) => Array.isArray(x) ? x.map((v, k) => m(v, y[k])) : mix(x, y, t), o = {};
    for (const k in a) o[k] = m(a[k], b[k]); 
    if (a.sun[3] !== b.sun[3]) { const lit = a.sun[3] ? a : b; o.sun = [lit.sun[0], mix(a.sun[1], b.sun[1], t), lit.sun[2], o.sun[3]]; o.sunC = lit.sunC; }
    return this.now = o;
  }
};
