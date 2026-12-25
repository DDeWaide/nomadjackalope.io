/* ---------- What falls off: baubles and bulbs on the ground ----------
   Where a tree or a string comes down, its baubles and bulbs fly and stay lying in the snow. The flat game's were balls with a dozen corners, and the
   bulbs flat spots of colour that shone on without a wire. On a PC they are round, with a cap or a socket, and a torn string is dark: coloured glass
   that catches the light of the lamps. How many there are, how they fly and how long they lie stays as it was. */
{
  const X = VkTrim, GOLD = 0xe0b45c, G = { k: METAL }, cone_ = (a, b, h, n) => new T.CylinderGeometry(a, b, h, n, 1);
  const make = (name, c) => part((B, a) => {
    if (name === 'bauble') { a(new T.SphereGeometry(.09, 12, 8), [c, 1.15], 0, 0, 0, 0, 0, 0, 1, 1, 1, G); a(cone_(.019, .027, .036, 6), GOLD, 0, .098, 0, 0, 0, 0, 1, 1, 1, G); return; }
    /* an egg, slimmer toward its socket. Glass is dark where one looks into the socket and brightest at the tip */
    const g = new T.SphereGeometry(.07, 9, 6), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i) / .07, k = 1 - .30 * Math.max(0, y) ** 2; P.setXYZ(i, P.getX(i) * k, y * .0875, P.getZ(i) * k); }
    a(g, c, 0, 0, 0, 0, 0, 0, 1, 1, 1, { k: METAL, shade: (x, y) => .16 + .62 * clamp((.06 - y) / .14) }); a(cone_(.022, .033, .055, 6), 0x2a2622, 0, .100, 0, 0, 0, 0, 1, 1, 1, G); a(new T.CylinderGeometry(.004, .004, .10, 3, 1, true), 0x17120f, .022, .165, 0, 0, 0, -.5, 1, 1, 1, G); });
  const c0 = chunk; chunk = (name, c) => { const id = name + '|' + (c || 0);
    if (!CHUNK[id] && (name === 'bauble' || name === 'bulb') && X.rich()) { const g = CHUNK[id] = make(name, c), a = g.attributes, r = { n: a.position.count, p: a.position.array, q: a.normal.array, c: a.color.array, k: a.aK.array, i: g.index.array }; /* the copies that are drawn, in the air and at rest: these very corners */ VkLight.set(g.uuid + .045, r); VkLean.set(g.uuid, r); }
    return c0(name, c); };
  /* when the great tree falls, all six strings tear at once: the heaps have room for a hundred and forty bulbs and for all that lies there already */
  const of0 = VkRest.of; VkRest.of = function (p) { if (this.heaps.has(p) || !X.rich()) return of0.call(this, p); const v = p === village, h = new VkHeap(v ? 60000 : 26000, v ? 150000 : 48000, 'rest', { still: 1 }); h.list = []; h.at = []; this.heaps.set(p, h); return h; };
  const st0 = VkLoose.step; VkLoose.step = function () { const h = this.heap; if (h && !h.wide && X.rich()) { h.m.removeFromParent(); h.g.dispose(); this.heap = new VkHeap(42000, 100000, 'debris', { cast: 1 }); this.heap.wide = 1; } return st0.call(this); };
}
