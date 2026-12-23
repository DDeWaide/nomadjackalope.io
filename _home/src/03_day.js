/* 3. The day. He sets off at sunset, walks all night, and makes camp at dusk the next day. Each stop keeps its own hour (see 02_road.js). */
const HOURS = STOP.map(({ hour: h }) => ({ ...h, sky: h.sky.map(hex), cloud: h.cloud.map(hex), haze: hex(h.haze), sunC: hex(h.sunC), glow: hex(h.glow), milk: h.milk || 0, aurora: h.aurora || 0 }));
const Day = {
  now: null,
  at(s) {                               // s = where he is, counted in stops; each stop keeps its own hour, the change happens on the way
    const i = Math.min(Math.floor(s), HOURS.length - 2), t = step01(.18, .82, s - i), a = HOURS[i], b = HOURS[i + 1], m = (x, y) => Array.isArray(x) ? x.map((v, k) => m(v, y[k])) : mix(x, y, t), o = {};
    for (const k in a) o[k] = m(a[k], b[k]); 
    if (a.sun[3] !== b.sun[3]) { const lit = a.sun[3] ? a : b; o.sun = [lit.sun[0], mix(a.sun[1], b.sun[1], t), lit.sun[2], o.sun[3]]; o.sunC = lit.sunC; }
    return this.now = o;
  }
};
