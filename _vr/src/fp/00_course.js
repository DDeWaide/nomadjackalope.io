/* ---------- The sleigh's way through the air, without corners ----------
   The flat game keeps the course as 1500 points and takes its direction from the nearest one, so the direction jumps by about a
   degree every fourth frame. Its camera follows softly and hides that. Someone who sits on the bench gets every jump in his eyes.
   So here the same curve is worked out where it is needed: same place, same length, no corners. */
{
  const P0 = { x: 0, y: 0, z: 0 }, P1 = { x: 0, y: 0, z: 0 }, half = 5.5 / course.N * TAU;
  const spot = (a, o) => { const r = 125 + 14 * Math.sin(6 * a + .4); o.x = Math.cos(a) * r; o.z = Math.sin(a) * r; o.y = 10.6 + Math.sin(3 * a) + .6 * Math.sin(5 * a + 1); return o; };
  course.at = function (s, o) {
    const L = this.L, n = this.N, P = this.P; s = (s % L + L) % L; let i = Math.min(n - 1, s / L * n | 0); while (i > 0 && P[i].s > s) i--; while (i < n - 1 && P[i + 1].s < s) i++;
    /* how far along the curve: the length of the way between two points changes from one to the next, so it is evened out over three of them */
    const d0 = P[i + 1].s - P[i].s, t = (s - P[i].s) / (d0 || 1), dm = i ? P[i].s - P[i - 1].s : d0, dp = i < n - 1 ? P[i + 2].s - P[i + 1].s : d0, v0 = 2 * d0 / (dm + d0), v1 = 2 * d0 / (d0 + dp), t2 = t * t, t3 = t2 * t;
    const u = v0 * (t3 - 2 * t2 + t) + (3 * t2 - 2 * t3) + v1 * (t3 - t2), a = (i + u) / n * TAU;
    o = o || {}; spot(a, o); spot(a + half, P1); spot(a - half, P0); const q = Math.hypot(P1.x - P0.x, P1.z - P0.z) || 1; o.tx = (P1.x - P0.x) / q; o.tz = (P1.z - P0.z) / q; o.rx = -o.tz; o.rz = o.tx; return o;
  };
  /* the hills of air: same place, same height, but he is lifted and set down without a push */
  hump = s => { const u = ((s / segL()) % 1 + 1) % 1, q = (u > .5 ? u - .74 : u + .26) / .29; if (q <= 0 || q >= 1) return 0; const x = q < .5 ? q * 2 : 2 - q * 2; return 9 * x * x * x * (x * (x * 6 - 15) + 10); };
}
/* The way has an edge on both sides. The flat game stops the sleigh dead there, and whoever sits in it feels the wall. Here the reins give way before it */
const vkSoftEdge = x => x * F.lat > 0 ? x * Math.pow(Math.min(1, Math.max(0, (TUNE.latMax - Math.abs(F.lat)) / 6)), 1.5) : x;
