#!/usr/bin/env python3
"""The lost tapes, small things: four enemies (en_cart, en_peas, en_bag, en_pplane) and the parts of two tricks
(rule_thaw, rule_cams). One painted sheet (gen/a4/sheet1.png) gives shapes, colours and light; everything the eye reads
first at this size (ribs, wheels, paws, round peas, faces, the thermostat's face) is set on the real pixels here.
Run:  python3 lost_a4.py [name ...] [--view]        --view writes enlarged previews beside the painting
"""
import pathlib
import sys

from cast_lib import *  # noqa: F403
from cast_enemies import px, rgb
from pixelize import grade

SRC = pathlib.Path("/home/claude/work/gen/a4/sheet1.png")
_im = []


def src():
    if not _im:
        _im.append(load(SRC))
    return _im[0]


def grab(x0, y0, x1, y1, pad=80, thr=0.5):
    """One painted object, cut by its box, with empty room around it. Its box starts at (pad, pad)."""
    im = src()
    H, W = im.shape[:2]
    out = np.zeros((y1 - y0 + 2 * pad, x1 - x0 + 2 * pad, 4), np.float32)
    a0, b0, a1, b1 = max(0, x0 - 3), max(0, y0 - 3), min(W, x1 + 3), min(H, y1 + 3)
    out[b0 - y0 + pad:b1 - y0 + pad, a0 - x0 + pad:a1 - x0 + pad] = im[b0:b1, a0:a1]
    return solid(out, thr), pad


def show(frames, name, scale, cols):
    if "--view" in sys.argv:
        (SRC.parent / "prev").mkdir(exist_ok=True)
        view_frames(frames, SRC.parent / "prev" / f"{name}.png", scale, cols)


def fill(im, x, y, w, h, c):
    im[y:y + h, x:x + w] = rgb(c)


def dots(im, x, y, rows, pal):
    """Letters to pixels, laid over what is there. '.' leaves the pixel alone, '_' clears it."""
    for j, r in enumerate(rows):
        for i, c in enumerate(r):
            if c == "_":
                im[y + j, x + i] = 0
            elif c != ".":
                px(im, x + i, y + j, pal[c])


def parts_sheet(name, parts, extra=None, width=176):
    """parts: {name: (image, ax, ay)} -> one sheet, one free pixel between the parts."""
    pos, x, y, rowh = {}, 0, 0, 0
    for n, (im, ax, ay) in parts.items():
        h, w = im.shape[:2]
        if x + w > width:
            x, y, rowh = 0, y + rowh + 1, 0
        pos[n] = [x, y, w, h, ax, ay]
        x, rowh = x + w + 1, max(rowh, h)
    W, H = max(p[0] + p[2] for p in pos.values()), max(p[1] + p[3] for p in pos.values())
    out = np.zeros((H, W, 4), np.float32)
    for n, (im, _, _) in parts.items():
        p = pos[n]
        out[p[1]:p[1] + p[3], p[0]:p[0] + p[2]] = im
    meta = {"type": "parts", "parts": pos}
    meta.update(extra or {})
    save(out, name, meta)


# ------------------------------------------------------------------ rule_thaw: thermostat, cable, icicle
TW, TH, TX = 34, 50, 17                                                  # cell of the thermostat; its post stands on the lower edge
DISPLAY = (6, 7, 22, 16)                                                 # the empty display inside that cell
SCALE = ["2f6bff", "3f9dff", "7fdcff", "dff4ff", "ffe9b0", "ffb347", "ff7a2e", "ff3b4e"]


def thermo_base(box, cx, by):
    """The painted thermostat at its real size, its post six pixels shorter."""
    g, p = grab(*box)
    q = place(g, p + cx - box[0], p + by - box[1], 0.183, (TW, TH + 8), (TX, TH + 8), 0.6)
    q = grade(q, 0.92, 1.1)
    return np.concatenate([q[2:38], q[44:]])                              # rows of the shaft taken out


def thermo_face(g, cold):
    """Clean edges, a flat dark display and a blue to red scale with a slider: it has to read as a thermostat, not as a screen."""
    dx, dy, dw, dh = DISPLAY
    edge, lit, body, low, shade_ = ("4c5d7a", "eaf7ff", "b4c2d2", "93a4b8", "71839c") if cold else ("45465a", "fbf6e8", "cdc8bb", "b1aba0", "88827e")
    g[31:33, :13] = 0                                                     # what is left of the painted box under the clean one
    g[31:33, 21:] = 0
    fill(g, 3, 3, 28, 28, body)
    fill(g, 4, 25, 26, 5, low)
    fill(g, 3, 3, 28, 1, edge)
    fill(g, 3, 30, 28, 1, "1d1e2c")
    fill(g, 3, 3, 1, 28, edge)
    fill(g, 30, 3, 1, 28, "7fc4e8" if cold else "7d9fb8")
    fill(g, 4, 4, 26, 1, lit)
    fill(g, 29, 4, 1, 22, lit)
    fill(g, 29, 26, 1, 3, body)
    fill(g, 4, 5, 1, 25, shade_)
    fill(g, 4, 29, 26, 1, shade_)
    for x, y in ((3, 3), (30, 3), (3, 30), (30, 30)):
        g[y, x] = 0
    for x, y in ((4, 4), (29, 4), (4, 29), (29, 29)):
        px(g, x, y, edge)
    fill(g, dx - 1, dy - 1, dw + 2, dh + 1, "2a2a3a")                      # the recess of the glass, lit along its lower and right edge
    fill(g, dx - 1, dy + dh, dw + 2, 1, lit)
    fill(g, dx + dw, dy, 1, dh, shade_)
    fill(g, dx, dy, dw, dh, "0b0b14")
    for i in range(5):                                                   # a breath of light on the glass
        px(g, dx + dw - 6 + i, dy, "1c2030")
        px(g, dx + dw - 1, dy + i, "1c2030")
    fill(g, 8, 25, 18, 4, "3a3a4a")
    for i in range(16):
        px(g, 9 + i, 26, SCALE[i // 2])
        px(g, 9 + i, 27, SCALE[i // 2])
    g[27, 9:25, :3] *= 0.74                                              # its lower half in the shade
    fill(g, 8, 29, 18, 1, "dcd6c8" if not cold else "d6e6f4")
    n = 11 if cold else 20                                               # the slider: near the cold end or near the hot end
    fill(g, n - 1, 25, 4, 4, "14121f")
    fill(g, n, 25, 2, 4, "ffffff")
    fill(g, n, 28, 2, 1, "a9b4c4")


ICE = ["f4fdff", "cfeaf6", "9fcfe8", "6ea4c8", "4a7fa8"]


def drips(g, y, cols):
    """Small icicles under an edge: {x: length}."""
    for x, n in cols.items():
        for i in range(n):
            px(g, x, y + i, ICE[min(4, 1 + int(i / max(1, n - 1) * 3))])


RUBBER = ["0b0d12", "171b22", "262d36", "3a4550", "566572", "8497a6"]
COPPER = ["6e2f16", "a84f22", "de7a36", "ffb765", "fff0c0"]


def spline(pts, n=24):
    """A smooth line through the points (Catmull-Rom)."""
    P = [np.array(q, float) for q in [pts[0]] + list(pts) + [pts[-1]]]
    out = []
    for i in range(1, len(P) - 2):
        for k in range(n):
            t = k / n
            out.append(0.5 * ((2 * P[i]) + (P[i + 1] - P[i - 1]) * t + (2 * P[i - 1] - 5 * P[i] + 4 * P[i + 1] - P[i + 2]) * t * t + (3 * P[i] - P[i - 1] - 3 * P[i + 1] + P[i + 2]) * t ** 3))
    return np.array(out + [P[-2]])


def tube(g, line_, r, ramp, light=(0.45, -0.9)):
    """A round cable along a line, shaded across its width."""
    H, W = g.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W] + 0.5
    d2 = (xx[..., None] - line_[:, 0]) ** 2 + (yy[..., None] - line_[:, 1]) ** 2
    k = d2.argmin(-1)
    d = np.sqrt(d2.min(-1))
    nx, ny = (xx - line_[k, 0]) / r, (yy - line_[k, 1]) / r
    v = nx * light[0] + ny * light[1]
    idx = np.clip(np.round((v * 0.5 + 0.5) * (len(ramp) - 1)), 0, len(ramp) - 1).astype(int)
    for y, x in zip(*np.where(d <= r)):
        px(g, x, y, ramp[idx[y, x]])


def cable():
    """The torn end of a live cable. It comes up out of the water on the left, sags and lifts its bare copper.
    The straight lower edge is the water line: whatever lies below it is under water."""
    g = np.zeros((17, 46, 4), np.float32)
    tube(g, spline([(1, 21), (4, 13.5), (11, 11), (20, 14.5), (27, 13), (33, 7.5)]), 3.1, RUBBER)
    for st, k in (([(33, 5), (32, 2), (30, 0)], 1), ([(34, 5), (35, 2), (37, 0)], 2), ([(35, 6), (38, 4), (41, 1)], 2), ([(35, 7), (39, 6), (43, 5), (45, 6)], 2), ([(35, 8), (39, 9), (42, 9)], 1), ([(34, 9), (37, 11), (39, 13)], 1)):
        n = len(st) - 1                                                  # single strands, spread like the hairs of a torn rope
        for i in range(n):
            x0, y0, x1, y1 = *st[i], *st[i + 1]
            m = max(abs(x1 - x0), abs(y1 - y0))
            for j in range(m + 1):
                t = (i + j / m) / n
                px(g, x0 + (x1 - x0) * j / m, y0 + (y1 - y0) * j / m, COPPER[min(3, int(t * 3) + k - 1)])
        px(g, *st[-1], COPPER[4 if k == 2 else 3])
    for x, y, c in ((32, 4, "566572"), (33, 4, "8497a6"), (34, 6, "3a4550"), (35, 9, "262d36"), (34, 10, "171b22"), (33, 11, "0b0d12"), (34, 7, COPPER[0]), (34, 8, COPPER[0]), (33, 6, COPPER[0]), (35, 7, COPPER[1])):
        px(g, x, y, c)                                                   # the torn sleeve, and copper deep inside
    return g


def icicle(k, w, tip):
    """The painted cone without its rim, hanging from a rough root of frost, drawn out to a sharp tip."""
    g, p = grab(1460, 684, 1567, 976)
    g[:p + 20] = 0
    q = place(g, p + 107 / 2 + 3, p + 20, k, (w, 40), (w / 2, 0), 0.6, 0.38)
    q = snap_all([q], 9)[0][0]
    a = q[..., 3] > 0.5
    y = int(np.where(a.any(1))[0].max())
    x = int(np.where(a[y])[0].min())
    q[y, x + 1:] = 0
    for i in range(tip):
        px(q, x, y + i, ICE[min(4, 2 + i)])
    ys = np.where(a[0])[0]
    for i, c in ((-1, ICE[3]), (len(ys), ICE[4])):                       # the root is a little wider than the ice
        px(q, ys[0] + i, 0, c)
    for x in ys[1:-1]:
        px(q, x, 0, ICE[0 if x % 3 else 1])
    a = q[..., 3] > 0.5
    return q[:int(np.where(a.any(1))[0].max()) + 1]


def thaw():
    warm = snap_all([thermo_base((119, 689, 272, 977), 195.5, 977)], 24)[0][0]
    ice = snap_all([thermo_base((455, 665, 640, 985), 549.5, 977)], 24)[0][0]
    a = warm.copy()
    thermo_face(a, False)
    b = warm.copy()
    b[..., :3] = np.clip(b[..., :3] * np.array([0.82, 0.96, 1.12]), 0, 1)
    thermo_face(b, True)
    L = oklab(ice[..., :3])[..., 0]
    yy, xx = np.mgrid[0:TH, 0:TW]
    dx, dy, dw, dh = DISPLAY
    frost = (ice[..., 3] > 0.5) & ((ice[..., 2] - ice[..., 0] > 0.07) & (L > 0.42) | (L > 0.90) & (yy < 8))
    frost &= (yy <= dy + 1) | (yy > 37) | ((yy < 18) & ((xx < dx) | (xx >= dx + dw)))       # the digits need their room
    b[frost] = ice[frost]
    drips(b, 31, {4: 2, 5: 4, 6: 3, 7: 7, 8: 5, 9: 2, 10: 3, 23: 2, 24: 4, 25: 3, 26: 6, 27: 4, 28: 2, 29: 3})
    c, i1, i2 = cable(), icicle(0.1, 12, 4), icicle(0.066, 9, 3)
    # two tiles of post for a thermostat that hangs higher: its foot becomes the coupling on top of this one
    stands = [np.concatenate([np.tile(q[36:43, 7:27], (4, 1, 1))[:26], f[44:50, 7:27]]) for q, f in ((a, a), (b, b))]
    for q in stands:
        q[:26, :5] = 0                                                    # the shaft only, no tips of icicles
        q[:26, 15:] = 0
        q[:2, :, :3] *= 0.62                                              # the shadow of the coupling
    parts = {"thermo": (a, TX, TH), "thermo_on": (b, TX, TH), "cable": (c, c.shape[1] // 2, c.shape[0]),
             "icicle": (i1, 6, 0), "icicle_b": (i2, 4, 0), "stand": (stands[0], 10, 32), "stand_on": (stands[1], 10, 32)}
    parts_sheet("rule_thaw", parts, {
        "display": [dx - TX, dy - TH, dw, dh],                            # from the anchor of thermo and thermo_on: the foot of the post
        "rects": {"display": [dx, dy, dw, dh]},                           # the same, from the top left corner of the part
        "spark": [40 - c.shape[1] // 2, 5 - c.shape[0]]})                 # from the anchor of the cable: where its copper ends


# ------------------------------------------------------------------ rule_cams: bracket, camera, taped camera, roll, strip
CW, CH, HX, HY = 36, 17, 2, 7                                            # cell of the camera and its hinge: it turns about this point
LENS = (31, 7)                                                           # middle of the glass; level with the hinge, so rot 0 looks exactly right
TAPE = ["2c3442", "57637a", "8b98ad", "b9c5d4", "e4edf6", "ffffff"]


def stretch(g, ky):
    """Taller, but not longer: at this size the painted housing would be a pencil."""
    h = round(g.shape[0] * ky)
    m = np.stack([np.asarray(Image.fromarray((g[..., i] * (g[..., 3] if i < 3 else 1)).astype(np.float32)).resize((g.shape[1], h), Image.BILINEAR)) for i in range(4)], -1)
    m[..., :3] = np.where(m[..., 3:] > 0.01, m[..., :3] / np.maximum(m[..., 3:], 1e-3), 0)
    return solid(np.clip(m, 0, 1).astype(np.float32), 0.5)


def camera():
    x0, y0, x1, y1 = 2181, 758, 2707, 925
    g, p = grab(x0, y0, x1, y1)
    k = 1.28
    q = grade(place(stretch(g, k), p + 14, (p + 82) * k, 0.0655, (CW, CH), (HX - 1, HY + 0.5), 0.6), 0.9, 1.15)
    q = snap_all([q], 20)[0][0]
    cx, cy = LENS
    yy, xx = np.mgrid[0:CH, 0:CW]
    d = np.hypot((xx - cx) / 4.1, (yy - cy - 0.6) / 6.6)                    # a clean barrel ring and round glass in it
    a = q[..., 3] > 0.5
    for y, x in zip(*np.where((d <= 1) & a & (yy > 1))):
        e = (x - cx) * 0.5 - (y - cy) * 0.35
        px(q, x, y, "5d6b80" if d[y, x] > 0.78 and e > 1.2 else ("1a1c28" if d[y, x] > 0.55 else "0b0b16"))
    for x, y, c in ((cx - 1, cy - 2, "24345f"), (cx, cy - 3, "24345f"), (cx, cy - 2, "3f62a8"), (cx + 1, cy - 2, "24345f"), (cx - 1, cy - 1, "3f62a8"), (cx, cy - 1, "9cc4ff"), (cx - 1, cy, "24345f"),
                    (cx, cy + 2, "1b2546"), (cx + 1, cy + 1, "1b2546"), (cx + 1, cy + 2, "33406e")):
        px(q, x, y, c)
    return q


def taped(q):
    """The same camera, blind: two strips of silver tape crossed over the glass."""
    q = q.copy()

    def strip(x0, y0, x1, y1, r, shade_):
        yy, xx = np.mgrid[0:CH, 0:CW]
        L = np.hypot(x1 - x0, y1 - y0)
        u = ((xx - x0) * (x1 - x0) + (yy - y0) * (y1 - y0)) / L
        v = ((xx - x0) * (y1 - y0) - (yy - y0) * (x1 - x0)) / L            # > 0 on the upper side of the strip
        for y, x in zip(*np.where((np.abs(v) <= r + 1) & (u >= -1) & (u <= L + 1))):
            rag = ((x * 7 + y * 5) % 3) * 0.5                             # torn ends
            if u[y, x] < rag - 0.5 or u[y, x] > L + 0.5 - rag:
                continue
            if abs(v[y, x]) > r:
                if q[y, x, 3] > 0.5:
                    px(q, x, y, TAPE[0])                                  # it throws a thin shadow
                continue
            t = 3 + (v[y, x] > r - 1.2) - (v[y, x] < -r + 1.0) - shade_ + (int(u[y, x]) % 6 == 3)
            px(q, x, y, TAPE[int(np.clip(t, 1, 5))])
    strip(23, 13, 34, 2.5, 2.1, 1)
    strip(23, 2, 34, 13, 2.1, 0)
    return q


def edge_dark(im, c="12141d", k=0.55):
    """The lower and left edge a step into the dark, so that a bright small thing sits on a bright room too."""
    a = im[..., 3] > 0.5
    dn, lt = np.zeros_like(a), np.zeros_like(a)
    dn[:-1], lt[:, 1:] = a[1:], a[:, :-1]
    out = im.copy()
    e = a & (~dn | ~lt)
    out[e, :3] = out[e, :3] * (1 - k) + rgb(c)[:3] * k
    return out


def rod(h=32):
    """Conduit with a coupling. Repeats every 32 px: from the ceiling down to the bracket."""
    g = np.zeros((h, 8, 4), np.float32)
    for x, c in enumerate(("1b1e29", "39414f", "79879a", "a9b8c8", "566274", "1b1e29")):
        fill(g, x + 1, 0, 1, h, c)
    for x, c in enumerate(("151721", "39414f", "6f7d90", "b4c3d3", "dbe8f4", "79879a", "39414f", "151721")):
        fill(g, x, 13, 1, 5, c)
    g[17, :, :3] *= 0.6
    fill(g, 1, 18, 6, 1, "12141d")
    return g


def cams():
    cam = camera()
    tap = taped(cam)
    g, p = grab(3514, 704, 3745, 932)
    m = grade(place(g, p + 3632 - 3514, p + 3, 0.078, (20, 20), (10, 1), 0.6), 0.9, 1.1)
    m = snap_all([m], 16)[0][0][1:19, 1:19]                                 # the ball of the joint is drawn over the end of the camera
    g, p = grab(89, 1040, 371, 1234)
    roll = grade(place(g, p + 141, p + 97, 0.064, (18, 14), (9, 7), 0.8), 0.80, 1.2)
    roll = snap_all([roll], 16)[0][0]
    for y in range(3, 11):                                                # daylight through the core would be one stray column
        for x in range(5, 12):
            if roll[y, x, 3] < 0.5:
                px(roll, x, y, "1d130c")
    roll = rim(edge_dark(roll), "e9f6ff", 0.4)
    g, p = grab(496, 1100, 854, 1189)
    st = grade(place(g, p + 179, p + 45, 0.064, (22, 6), (11, 3), 0.9), 0.80, 1.1, 1.06)
    st = snap_all([st], 10)[0][0]
    for x, y in ((0, 1), (0, 3), (0, 4), (21, 0), (21, 2), (21, 5), (20, 2)):      # torn, not cut
        st[y, x] = 0
    st = edge_dark(st, "2c3442")
    ball = (9, 13)                                                       # middle of the ball in the bracket
    parts = {"cam": (cam, HX, HY), "cam_taped": (tap, HX, HY), "mount": (m, *ball), "tape_roll": (roll, 8, 7), "strip": (st, 11, 3), "rod": (rod(), 4, 32)}
    lens = [LENS[0] - HX, LENS[1] - HY]
    parts_sheet("rule_cams", parts, {
        "hinge": {"cam": [HX, HY], "cam_taped": [HX, HY], "mount": list(ball)},       # inside each part; it is also the anchor, so all three go to the same point
        "lens": {"cam": lens, "cam_taped": lens, "r": 4},                 # from the hinge, camera looking right (rot 0). rot pi / 2 = straight down
        "top": -ball[1]})                                                # from the hinge up to the plate of the bracket
    show([cam, tap], "cam1", 20, 2)


# ------------------------------------------------------------------ en_cart: cell 56x44, feet on 28,40
WC, WA = (56, 44), (28, 40)
AMBER = ["7a2f10", "c4611a", "ffa726", "ffd966", "fff6cf"]


def lay(dst, im, dy):
    """Copy a layer over dst, each column moved by its own whole number of pixels: the body rocks, its lines stay crisp."""
    H, W = im.shape[:2]
    for x in range(W):
        d = int(dy(x))
        for y in range(H):
            if im[y, x, 3] > 0.5 and 0 <= y + d < H:
                dst[y + d, x] = im[y, x]


RUB = {"k": "0b0c13", "d": "1d212c", "e": "59667c", "E": "8fa3b8", "m": "8492a5", "M": "5b687b", "h": "eef4f9", "H": "a9b6c5", "n": "161923"}
WHEEL = ["..kkee..", ".kddddE.", "kddmmdde", "kdmhHMde", "kdmHHMdk", "kddMMddk", ".kddddk.", "..kkkk.."]
RING = [(3, 2), (5, 3), (4, 5), (2, 4)]                                  # a notch in the hub goes round these, a quarter turn per frame
TWIST = ["...kke.", "..kddE.", "..kdmde", ".kdmhde", ".kdmMdk", "kddMdk.", "kdddk..", ".kkk..."]


def castor(q, near=True):
    """A rubber wheel, 8x8, a quarter turn further with every step q."""
    g = np.zeros((8, 8, 4), np.float32)
    dots(g, 0, 0, WHEEL, RUB)
    px(g, *RING[q % 4], RUB["n"])
    if not near:
        g[..., :3] *= 0.55
    return g


def twisted(side):
    """The same wheel off course: narrow, leaning, dragging its edge. side: 1 = top to the right."""
    g = np.zeros((8, 7, 4), np.float32)
    dots(g, 0, 0, TWIST, RUB)
    return g if side > 0 else g[:, ::-1]


def stamp_at(dst, im, x, y):
    h, w = im.shape[:2]
    for j in range(h):
        for i in range(w):
            if im[j, i, 3] > 0.5 and 0 <= y + j < dst.shape[0] and 0 <= x + i < dst.shape[1]:
                dst[y + j, x + i] = im[j, i]


def cart_body():
    """Basket and handle. The wires are ribs: bright on the lit side, dark between, and nothing inside."""
    g = np.zeros((44, 56, 4), np.float32)
    near = lambda x: 14 + (x - 14) // 5                                  # upper rim of the side we see
    far = lambda x: 11 + (x - 17) // 5
    keel = {x: (30 if x < 31 else (29 if x < 37 else (28 if x < 39 else (27 if x < 41 else 26)))) for x in range(19, 43)}
    for x in range(15, 43):                                              # the hollow
        y1 = keel.get(x, 30)
        lim = 14 + (x - 14) * 16 / 5 if x < 19 else 99
        for y in range(far(x) if x >= 17 else near(x), int(min(y1, lim)) + 1):
            px(g, x, y, "0f1019")
    for i in range(6):                                                   # ribs of the far side, only just there
        xt, xb = 19.6 + i * 4.6, 22.6 + i * 3.4
        for y in range(15, 30):
            t = (y - 14) / 16
            x = int(round(xt + (xb - xt) * t + 0.9 * np.sin(np.pi * t)))
            if g[y, x, 3] > 0.5 and y > near(x) + 1 and y < keel.get(x, 0):
                px(g, x, y, "2a3041")
    for x in range(17, 46):                                              # far rim
        px(g, x, far(x), "7f8c9e" if (x - 17) % 5 else "a9b6c6")
        px(g, x, far(x) + 1, "363d4c")
    for i in range(6):                                                   # near ribs
        xt, xb = 18.4 + i * 4.6, 21.2 + i * 3.45
        for y in range(15, 31):
            t = (y - 14) / 16
            x = int(round(xt + (xb - xt) * t + 1.5 * np.sin(np.pi * t)))
            if y <= near(x) or y > keel.get(x, 0):
                continue
            px(g, x - 1, y, "566376")
            px(g, x, y, "e3ebf2" if t < 0.42 else ("c0ccd8" if t < 0.72 else "97a5b6"))
    for y in range(14, 31):                                              # back post
        x = 14 + (y - 14) * 5 // 16
        px(g, x, y, "77859a")
        px(g, x + 1, y, "c5d0dc")
    for x, y in keel.items():                                            # keel, bent up into the chin
        px(g, x, y, "b3bfcd" if x < 38 else "d5dfe9")
        px(g, x, y + 1, "4a5465")
    for x in range(14, 43):                                              # near rim
        px(g, x, near(x), "f4f8fb")
        px(g, x, near(x) + 1, "8f9cae")
    for x, y in ((22, 16), (23, 16), (34, 18), (16, 21), (17, 24), (27, 30), (28, 30), (36, 29), (31, 14)):      # rust
        px(g, x, y, "a8623c")
    dots(g, 39, 15, ["...kkkk..", "..kSSSss.", ".kKKsKKSk", "kKKAKKKak", "kKAWWKaWk", "kKAWWKaak", "kKKAAKOOk", "ksKKKsKk.", "kwKwKwKk.", "kKwKwKwk.", ".kssssk..", "..kkkk..."],
         {"k": "1a1d29", "s": "76849a", "S": "dbe5ee", "K": "1b1e2a", "A": AMBER[2], "a": AMBER[2], "W": AMBER[4], "O": AMBER[1], "w": "f4f8fb"})
    dots(g, 6, 7, [".rr......", "rRRrr....", "rLLRRrr..", ".rRRRRrs.", "..drRRdSs", "...dddmSs", "......mSs", ".......mS"],
         {"r": "b3202f", "R": "e8364a", "L": "ff8d93", "d": "6e1220", "s": "98a5b6", "S": "e6eef6", "m": "77859a"})
    for x, y in ((11, 7), (12, 7), (12, 8), (13, 8), (14, 9)):              # the far end of the grip
        px(g, x, y, "8f1826" if y == 7 else "5a0f1a")
    for x, y in ((15, 9), (15, 10), (16, 10), (16, 11)):
        px(g, x, y, "4d5869")
    return g


def en_cart():
    """Four frames: straight, twisted one way, hopping, twisted the other way. The front wheel does what every cart's front wheel does."""
    body = cart_body()
    out = []
    for i in range(4):
        g = np.zeros((44, 56, 4), np.float32)
        nose = (0, 1, -1, 0)[i]                                          # the front end shakes with the bad wheel
        tail = (0, 0, 0, -1)[i]
        side = (0, 1, 0, -1)[i]
        stamp_at(g, castor(i + 1, near=False), 18, 31)
        for x in range(17, 43):                                          # the low frame
            y = 31 + (nose if x > 33 else 0)
            px(g, x, y, "b9c5d2" if x % 9 else "a8623c")
            px(g, x, y + 1, "66748a")
            px(g, x, y + 2, "252a37")
        for y in range(28, 33):                                          # and the one post that carries the basket
            for k, c in enumerate(("566376", "c5d0dc", "77859a")):
                px(g, 18 + k, y, c)
        lay(g, body, lambda x: -2 + (nose if x > 31 else (tail if x < 24 else 0)))
        stamp_at(g, castor(i), 12, 32)
        stamp_at(g, twisted(side) if side else castor(i + 1), 37 + (side < 0) if side else 37, 32 - (i == 2) * 2)
        for y in range(32, 36):                                          # forks
            px(g, 16, y, "dbe5ee" if y < 35 else "ffffff")
            px(g, 17, y, "66748a")
        for k in range(4):
            x, y = 41 - side * (k > 1), 32 + k + min(0, nose) * 2 + max(0, nose)
            px(g, x, y, "dbe5ee" if k < 3 else "ffffff")
            px(g, x + 1, y, "66748a")
        if side:                                                         # and squeaks
            for x, y in ((47, 33), (48, 32), (48, 36), (49, 36)) if side > 0 else ((35, 34), (34, 33), (34, 37), (33, 37)):
                px(g, x, y, "ffe9a0")
        out.append(g)
    out = [rim(g, "9fe4ff", 0.38) for g in out]
    show(out, "cart8", 8, 4)
    show(out, "cart3", 3, 4)
    write("en_cart", {"walk": (out, 10, True)}, WC, WA, 4)


# ------------------------------------------------------------------ en_bag: cell 60x48, feet on 25,44
BC, BA = (60, 48), (25, 44)
INKY = {"k": "0c0d15", "d": "1b1e2a", "g": "2f3646", "G": "566378", "H": "93a5ba", "A": AMBER[2], "a": AMBER[1], "W": AMBER[4], "Y": AMBER[3], "s": "77859a", "S": "dbe5ee", "m": "4a5466"}
GRIP = ["...kkkkkk...", "..kgGGHHGk..", ".kgggGGgkkk.", "kdgggggkAAAk", "kddgggkAYWWk", "kdddggkAYWWk", ".kdddgkaAAAk", "..kkddkkaak.", "....kkkkkk.."]
TAG = {"k": "2a1d1a", "c": "efe2c4", "C": "fff8e2", "e": "b79c74", "R": "e8364a", "r": "a8202f", "o": "3a2a26", "b": "8f8472"}
TAGS = {0: ["..kk..", ".kccC.", "kccoCk", "ecccCk", "eRRRRk", "ecccCk", "ebbbCk", "ecccCk", "ebbcCk", "ecccck", ".eeee."],
        1: ["..kk...", ".kccC..", "kccoCk.", "ecccCk.", "eRRRRk.", ".ecccCk", ".ebbbCk", ".ecccCk", ".ebbcCk", ".ecccck", "..eeee."],
        -1: ["...kk..", "..kccC.", ".kccoCk", ".ecccCk", ".eRRRRk", "ecccCk.", "ebbbCk.", "ecccCk.", "ebbcCk.", "ecccck..", ".eeee..."]}


REDS = ["2b0915", "5a1127", "8b1b37", "b92a4b", "dd4b6c", "f7909f"]
SHELL = [3, 5, 4, 3, 1, 4, 3, 2, 0, 4, 3, 2, 1, 3, 2, 1]                  # one tone per row: grooves, a seam in the middle, darker below


def bag_shell():
    """The hard shell, 29x16 at 11,20, with the corners, latches and seam of the painting, a carrying handle and a sticker from somewhere warm."""
    g = np.zeros((48, 60, 4), np.float32)
    x0, y0, w, h = 11, 20, 29, 16
    for y in range(h):
        for x in range(w):
            cx, cy = min(x, w - 1 - x), min(y, h - 1 - y)
            if cx + cy < 1:
                continue
            t = SHELL[y]
            if x < 2:
                t -= 1
            if x > w - 4 and y not in (4, 8, 12):
                t += 1
            if x == w - 1 or x == 0:
                t = 1 if x == 0 else 3
            px(g, x0 + x, y0 + y, REDS[int(np.clip(t, 0, 5))])
    for fx, fy in ((0, 0), (1, 0), (0, 1), (1, 1)):                       # corner caps
        for j, r in enumerate([".kggG", "kgGg.", "gGg..", "gg...", "G...."]):
            for i, c in enumerate(r):
                if c != ".":
                    X, Y = x0 + (w - 1 - i if fx else i), y0 + (h - 1 - j if fy else j)
                    if g[Y, X, 3] > 0.5:
                        px(g, X, Y, INKY["G" if (c == "G" and not fy) else ("g" if c != "k" else "d")])
    for x in (6, 20):                                                    # latches
        dots(g, x0 + x, y0 + 6, ["YYo", "ALo", "kkk", "AYo", ".o."], {"Y": "ffe08a", "A": "d99a35", "L": "fff3c4", "o": "8a5520", "k": "2b0915"})
    dots(g, x0 + 11, y0 + 1, [".ccc.", "cbbyc", "cbyyc", "cgggc", ".ccc."], {"c": "f3ead2", "b": "3fb9d8", "y": "ffd35a", "g": "2f8f6a"})
    dots(g, x0 + 9, y0 - 3, ["..kGHHGk..", ".kgkkkkgk.", ".kd....dk."], INKY)
    return g


PAW = ["..kkk..", ".kdddE.", "kdmHmde", "kdHhMde", "kdmMMdk", ".kdddk.", "..kkk.."]
STRIDE = [(4, 0), (0, 0), (-4, 0), (0, 3)]                                # one paw over the four frames: reach, stand, push, lift


def en_bag():
    """It has learned to walk without him. Paws in diagonal pairs, the handle for a neck, the tag for a tongue."""
    shell = bag_shell()
    out = []
    for i in range(4):
        g = np.zeros((48, 60, 4), np.float32)
        bob = (0, -1, 0, -1)[i]
        hx, hy = ((0, 0), (1, 0), (1, 1), (0, 1))[i]                      # the head comes after the body
        sw = (-1, 0, 1, 0)[i]                                             # and the tag after the head
        for hip, ph, near in ((20, 2, False), (36, 0, False), (15, 0, True), (31, 2, True)):
            dx, up = STRIDE[(i + ph) % 4]
            leg = np.zeros((48, 60, 4), np.float32)
            for y in range(34, 41):                                      # the strut leans after the paw
                x = hip + int(round(dx * np.clip((y - 35) / 5, 0, 1)))
                for k, c in enumerate(("0c0d15", "566378", "2f3646", "0c0d15")):
                    px(leg, x - 1 + k, y + bob if y < 37 else y - up, c)
            w = np.zeros((7, 7, 4), np.float32)
            dots(w, 0, 0, PAW, RUB)
            stamp_at(leg, w, hip + dx - 3, 37 - up)
            if not near:
                leg[..., :3] *= 0.55
            stamp_at(g, leg, 0, 0)
        nx, ny = 36 + hx, 3 + bob + hy                                    # neck: two steel tubes, thinner after the collar
        for x0, x1, c in ((33, nx + 2, ("3a4354", "93a5ba")), (37, nx + 6, ("566378", "dbe5ee"))):
            y0, y1 = 21 + bob, ny + 7
            for y in range(y1, y0 + 1):
                t = (y0 - y) / max(1, y0 - y1)
                x = int(round(x0 + (x1 - x0) * t))
                px(g, x, y, c[0])
                px(g, x + 1, y, c[1])
                if abs(t - 0.45) < 0.09:
                    px(g, x - 1, y, "0c0d15")
                    px(g, x + 2, y, "93a5ba")
        stamp_at(g, shell, 0, bob)
        dots(g, 32, 19 + bob, ["kGHk", "kggk"], INKY)                        # the sockets the tubes come out of
        dots(g, 36, 19 + bob, ["kGHk", "kggk"], INKY)
        for k in range(4):                                               # the strap
            px(g, nx + 9 + (sw if k > 1 else 0) * (k > 2), ny + 8 + k, "0c0d15" if k % 2 else "3a4354")
        t = TAGS[sw]
        dots(g, nx + 7 - (sw < 0), ny + 11, t, TAG)
        dots(g, nx, ny, GRIP, INKY)
        out.append(g)
    out = [rim(g, "9fe4ff", 0.34) for g in out]
    show(out, "bag8", 8, 4)
    show(out, "bag3", 3, 4)
    write("en_bag", {"walk": (out, 10, True)}, BC, BA, 4)


# ------------------------------------------------------------------ en_peas: cell 48x48, feet on 24,44
PC, PA = (48, 48), (24, 44)
PEAS = [  # box in the painting, middle, ground, tilt of the bag, stretch, the two eyes (left upper corner)
    ((95, 378, 325, 619), 210, 619, 0, 1.0), ((520, 479, 787, 615), 653, 615, 0, 1.22),
    ((1010, 379, 1307, 641), 1130, 641, -7, 1.0), ((1485, 344, 1819, 648), 1650, 648, 27, 1.0)]
PEA = ["0f3517", "1d6a2a", "3a9a2c", "64c43a", "9fe85a", "efffc8"]
PEAPX = [".233.", "13453", "13443", "12333", ".122."]
EYE = {"W": "fffbe0", "Y": "ffd45e", "o": "c9822a", "P": "1a0f08", "k": "0b2210"}
EYES = {  # left and right eye for a level bag, and for the one that tumbles
    0: (["kkk...", "kWWkk.", "kWWWPk", ".kYWPk", "..kkk."], ["...kkk", ".kkWWk", "kPWWWk", "kPWYk.", ".kkk.."]),
    1: (["kkk..", "kWWk.", "kWWWk", ".kWPk", ".kYPk", "..kk."], [".kkkkk", "kWWWWk", "kPPWk.", ".kkk.."])}
LOOSE = [".34.", "2354", "1233", ".12."]


def pea_window(g, mask, tilt, du=0.0, dv=0.0):
    """Fills the window with round peas, row upon row, the lower ones in front. The rows turn with the bag."""
    ys, xs = np.where(mask)
    cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    c, s_ = np.cos(np.radians(tilt)), np.sin(np.radians(tilt))
    g[mask] = rgb(PEA[0])
    for j in range(-6, 7):
        for i in range(-6, 7):
            u, v = i * 5 + (2.5 if j % 2 else 0) + du, j * 4 + dv
            x0, y0 = int(np.floor(cx + u * c - v * s_ + 0.5)) - 2, int(np.floor(cy + u * s_ + v * c + 0.5)) - 2
            for b_, r in enumerate(PEAPX):
                for a_, q in enumerate(r):
                    X, Y = x0 + a_, y0 + b_
                    if q != "." and 0 <= X < g.shape[1] and 0 <= Y < g.shape[0] and mask[Y, X]:
                        px(g, X, Y, PEA[int(q)])
    up = mask & ~np.roll(mask, 1, 0)
    for y, x in zip(*np.where(up)):                                       # the shade under the fold
        px(g, x, y, "0c2a13")


def pea(g, x, y):
    for j, r in enumerate(LOOSE):
        for i, c in enumerate(r):
            if c != ".":
                px(g, x + i, y + j, PEA[int(c)])


def en_peas():
    raw = []
    for box_, cx, by, tilt, k in PEAS:
        g, p = grab(*box_)
        lab, n = ndi.label(g[..., 3] > 0.5, np.ones((3, 3)))               # the bag only: painted loose peas are fog at this size
        size = ndi.sum(g[..., 3] > 0.5, lab, range(1, n + 1))
        keep = np.isin(lab, [i + 1 for i in range(n) if size[i] > 900])
        green = (g[..., 1] > g[..., 2] + 0.12) & (np.mgrid[0:g.shape[0], 0:g.shape[1]][0] < p + 60) & (k == 1.0) & (cx > 1000)
        g[~keep | green] = 0
        g = stretch(g, k) if k != 1 else g
        raw.append(place(g, p + cx - box_[0], (p + by - box_[1]) * k, 0.118, PC, PA, 0.7))
    fr = snap_all([grade(f, 0.84, 1.10) for f in raw], 28)[0]
    out = []
    for i, f in enumerate(fr):
        g = lone_edges(f)
        a = g[..., 3] > 0.5
        m = a & (g[..., 1] > g[..., 2] + 0.02) & (g[..., 1] < 0.95) | a & (g[..., 0] > g[..., 2] + 0.08)
        m = ndi.binary_closing(m, np.ones((3, 3)), iterations=3) & a
        lab, n = ndi.label(m)
        m = lab == 1 + int(np.argmax(ndi.sum(m, lab, range(1, n + 1))))
        m = ndi.binary_opening(m, np.ones((2, 2)))
        lab, n = ndi.label(g[..., 3] > 0.5, np.ones((3, 3)))               # what is left of the painter's loose peas: flecks, and green on the seam
        if n > 1:
            g[(lab > 0) & (lab != 1 + int(np.argmax(ndi.sum(g[..., 3] > 0.5, lab, range(1, n + 1)))))] = 0
        a = g[..., 3] > 0.5
        stain = a & ~ndi.binary_dilation(m) & (g[..., 1] > g[..., 2] - 0.01)
        near_ = ndi.distance_transform_edt(stain | ~a | m, return_distances=False, return_indices=True)
        g[stain] = g[near_[0], near_[1]][stain]
        pea_window(g, m, PEAS[i][3], 0, 1)
        k, (lx, ly), (rx, ry) = ((0, (16, 27), (26, 27)), (0, (15, 35), (28, 35)), (0, (19, 25), (29, 26)), (1, (18, 23), (27, 28)))[i]
        dots(g, lx, ly, EYES[k][0], EYE)
        dots(g, rx, ry, EYES[k][1], EYE)
        for x, y in ((), (), ((27, 8), (34, 11), (10, 20)), ((26, 7), (33, 10), (20, 3), (31, 2)))[i]:
            pea(g, x, y)
        out.append(g)
    out = [rim(g, "9fe4ff", 0.34) for g in out]
    show(out, "peas8", 9, 4)
    show(out, "peas3", 3, 4)
    write("en_peas", {"sit": (out[:2], 4, True), "hop": (out[2:], 8, False)}, PC, PA, 4)


# ------------------------------------------------------------------ en_pplane: cell 48x48, anchor 24,40 (it hangs in the air, 12 px over it)
FC, FA = (48, 48), (24, 40)
NOSE, CREASE, NEAR, FAR = (21, 0, 0), (-17, 0, 0), (-20, 2.5, 13), (-20, 2.5, -13)
CHIN = 7.2
JAW, KEEL = (12, -CHIN, 0), (-14, -12.5, 0)                              # more chin than a real one: there is a grin on it
PAPERS = {"far": ["8f8a84", "cbc6b9", "f1ede2"], "near": ["9c978d", "e9e5d9", "fdfbf4"], "keel": ["474654", "787785", "a1a0ab"]}      # not white: the shader's bloom does the rest
BAND = {"far": "2c55ab", "near": "3f7be6", "keel": "1e3364"}
MARK_ = {"R": "e8283f", "r": "8c1424", "W": "ffffff", "Y": "ffe27a", "k": "1b1014"}


def en_pplane():
    """A dart folded from a boarding pass: four planes of paper, turned in space, lit flat. Stripe, bars and tear line follow the folds."""
    out = []
    for k8 in range(8):                                                  # one slow rock: level, nose up, level, nose down
        ph = k8 * np.pi / 4
        pitch, roll = 13 * np.sin(ph), 2.5 + 5.5 * np.cos(ph - 0.9)
        cp, sp, cr, sr = [f(np.radians(v)) for v in (pitch, roll) for f in (np.cos, np.sin)]
        ce, se = np.cos(np.radians(34)), np.sin(np.radians(34))

        def pr(v):
            x, y, z = v
            y, z = y * cr - z * sr, y * sr + z * cr                       # bank: the near wing goes down
            x, y = x * cp - y * sp, x * sp + y * cp                       # nose up
            return np.array([24 + x, 27 - y * ce + z * se])
        g = np.zeros((48, 48, 4), np.float32)
        n = 8

        def poly(pts):
            im = Image.new("L", (48 * n, 48 * n), 0)
            ImageDraw.Draw(im).polygon([tuple(pr(v) * n) for v in pts], fill=255)
            return np.asarray(im.resize((48, 48), Image.BOX)) >= 128

        def on(tip, u, t):                                                # u: from the tail (0) to the nose (1), t: from the crease (0) to the edge (1)
            q = np.array(CREASE, float) * (1 - t) + np.array(tip, float) * t
            return q * (1 - u) + np.array(NOSE, float) * u

        def ln(p0, p1, c, mask=None, step=1):
            p0, p1 = pr(p0), pr(p1)
            m = int(max(abs(p1 - p0).max(), 1) * 3)
            seen = []
            for k in range(m + 1):
                q = p0 + (p1 - p0) * k / m
                X, Y = int(np.floor(q[0])), int(np.floor(q[1]))
                if (X, Y) not in seen:
                    seen.append((X, Y))
            for k, (X, Y) in enumerate(seen):
                if k % step == 0 and 0 <= X < 48 and 0 <= Y < 48 and (mask is None or mask[Y, X]):
                    px(g, X, Y, c)
        for name, tip, pts in (("keel", KEEL, (NOSE, JAW, KEEL, CREASE)), ("far", FAR, (NOSE, FAR, CREASE)), ("near", NEAR, (NOSE, NEAR, CREASE))):
            m = poly(pts)
            lo, mid, hi = PAPERS[name]
            g[m] = rgb(mid)
            g[poly((on(tip, 0.33, 0), on(tip, 0.33, 1.05), on(tip, 0.45, 1.05), on(tip, 0.45, 0))) & m] = rgb(BAND[name])
            if name == "keel":
                ln(KEEL, JAW, hi, m)
                ln(on(tip, 0.0, 0.03), on(tip, 0.0, 1), lo, m)
                continue
            if name == "far":
                ln(on(tip, 0, 1), NOSE, hi, m)                             # the lit edge
                ln(on(tip, 0.07, 0.46), on(tip, 0.25, 0.46), "a9a498", m)  # one line of print, too small to be a word
            else:
                for u in (0.05, 0.13, 0.21):                              # bar code
                    ln(on(tip, u, 0.12), on(tip, u, 0.92), "1b1a26", m)
                ln(CREASE, NOSE, "b8b3a6", m)
        # the face, in his red marker: a wide grin along the chin, one eye over it
        seen = set()
        for x in np.arange(18.5, 4.5, -0.25):
            low = -CHIN * (21 - x) / 9 if x > 12 else -CHIN - (12 - x) * 0.2
            top, bot = low * 0.40, low * 0.86
            if x < 7.5:                                                   # the corner of the mouth goes up
                top, bot = low * 0.26, low * 0.26 - 0.9
            q0, q1 = np.floor(pr((x, top, 0))).astype(int), np.floor(pr((x, bot, 0))).astype(int)
            X = int(q0[0])
            if X in seen:
                continue
            seen.add(X)
            for Y in range(int(q0[1]), int(q1[1]) + 1):
                if not (0 <= X < 48 and 0 <= Y < 48) or g[Y, X, 3] < 0.5:
                    continue
                inner = int(q0[1]) < Y < int(q1[1]) or (Y == q1[1] and q1[1] - q0[1] == 1)
                px(g, X, Y, MARK_[("W" if X % 2 else "r") if inner else "R"])
        X, Y = np.floor(pr((8.8, 0.6, 0))).astype(int)
        for j, r in enumerate(["RR...", ".RRR.", ".RYkR", "..RR."]):
            for i, c in enumerate(r):
                if c != "." and g[Y - 2 + j, X - 2 + i, 3] > 0.5:         # drawn on the paper, not beside it
                    px(g, X - 2 + i, Y - 2 + j, MARK_[c])
        out.append(g)
    out = [rim(edge_dark(g, "3b3a4c", 0.5), "9fe4ff", 0.26) for g in out]      # paper on a bright wall needs a lower edge
    show(out, "plane8", 10, 4)
    show(out, "plane3", 3, 8)
    write("en_pplane", {"float": (out, 7, True)}, FC, FA, 8)


ALL = {"en_cart": en_cart, "en_bag": en_bag, "en_peas": en_peas, "en_pplane": en_pplane, "rule_thaw": thaw, "rule_cams": cams}
if __name__ == "__main__":
    for n in [a for a in sys.argv[1:] if a in ALL] or ALL:
        ALL[n]()
