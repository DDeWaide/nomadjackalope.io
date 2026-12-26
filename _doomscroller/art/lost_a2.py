#!/usr/bin/env python3
"""The place `gate` (episode 009, level 1): an airport terminal on the night every plane was stopped.

Turns four paintings into bg_gate_far, bg_gate_mid, fg_gate, tiles_gate and props_gate (SPEC.md, section 2).
The paintings are not in the repo: they lie in GEN and in the ElevenLabs flow 6itEwJpdR17ZXVRCvYaq as nodes
  g_far     menwj0tQrGeKV0iCWcGy   the apron, seen straight through the glass
  g_mid     Uvf2TIdpQhv2rWymFhAq   escalator, gate, check-in, carousel, departure board, sign box
  g_ground  BAqe74UbNJPBySmYzxxE   floor cross-section, counter ledge, luggage, torn floor
  g_props   seQp83QdAdFtoMqlPHUa   fifteen things people left behind
  g_blocks  YoCXzENibaOkYxlQ0vIN   what the crowd rule makes solid: plane, jet bridge, seats, rope, cases, belt
What is straight and repeats (window ribs, columns, ceiling, the toothed drum) is drawn here, pixel by pixel.

Usage: lost_a2.py [far] [mid] [fg] [tiles] [props]        nothing named = all of them
"""
import json
import os
import pathlib
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "tools"))
import pixelize as px  # noqa: E402
from pixelize import from_oklab, grade, hard_alpha, load, oklab, palette, shrink, snap  # noqa: E402

GEN = pathlib.Path(os.environ.get("DS_GEN_A2", "/home/claude/work/gen/a2"))
SEE = pathlib.Path(os.environ.get("DS_SEE_A2", "/tmp/ds_a2_see"))              # previews to look at
SEE.mkdir(parents=True, exist_ok=True)

GLASS = 219                      # screen row where the glass ends on a steel ledge
FLOOR = 226                      # where the polished floor begins
GROUND = 256                     # the row he walks on
FAR_W, MID_W, FG_W = 900, 1980, 1500          # widths of the loops; the theme file needs the first two
SQUEEZE = 3.7                    # how much flatter things look in the floor


# ---- small helpers --------------------------------------------------------------------------
def hx(s):
    return np.array([int(s.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def blank(w, h):
    return np.zeros((h, w, 4), np.float32)


def flip(im):
    return im[:, ::-1].copy()


def pieces(im, thr=0.3, min_area=700, join=5):
    """Separate cut-outs on a transparent sheet: [(box, picture)], from left to right."""
    m = im[..., 3] > thr
    lab, _ = ndi.label(ndi.binary_dilation(m, iterations=join))
    out = []
    for k, sl in enumerate(ndi.find_objects(lab), 1):
        mine = (lab[sl] == k) & m[sl]
        if mine.sum() < min_area:
            continue
        ys, xs = np.where(mine)
        y0, y1, x0, x1 = sl[0].start + ys.min(), sl[0].start + ys.max() + 1, sl[1].start + xs.min(), sl[1].start + xs.max() + 1
        c = im[y0:y1, x0:x1].copy()
        c[..., 3] *= lab[y0:y1, x0:x1] == k
        out.append(((int(x0), int(y0), int(x1), int(y1)), c))
    return sorted(out, key=lambda q: q[0][0])


def paste(dst, im, x, y, wrap=False, a=1.0):
    """Alpha-over, top left at x, y. With wrap the picture runs on around the right edge."""
    H, W = dst.shape[:2]
    h, w = im.shape[:2]
    x, y = int(round(x)), int(round(y))
    y0, y1 = max(0, y), min(H, y + h)
    if y1 <= y0:
        return dst
    cols = np.arange(x, x + w)
    ok = np.ones(w, bool) if wrap else (cols >= 0) & (cols < W)
    cx = cols[ok] % W
    s = im[y0 - y:y1 - y][:, ok]
    block = dst[y0:y1]
    d = block[:, cx]
    sa = s[..., 3:] * a
    oa = sa + d[..., 3:] * (1 - sa)
    rgb = (s[..., :3] * sa + d[..., :3] * d[..., 3:] * (1 - sa)) / np.maximum(oa, 1e-4)
    block[:, cx] = np.dstack([rgb, oa])
    return dst


def fit_h(im, h, sharpen=0.55, w=None):
    return shrink(im, w or max(1, round(im.shape[1] * h / im.shape[0])), h, sharpen)


def clean(im, tol=0.055, rounds=2, need=2):
    """Tighten the clusters of a palette-snapped picture: a pixel almost like its surroundings joins them. Lights stay."""
    out = im.copy()
    off = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    for _ in range(rounds):
        rgb = np.round(out[..., :3] * 255).astype(np.int64)
        key = np.where(out[..., 3] > 0.5, (rgb[..., 0] << 16) | (rgb[..., 1] << 8) | rgb[..., 2], -1)
        lab = oklab(out[..., :3])
        h, w = key.shape
        kp, lp, rp = np.pad(key, 1, mode="edge"), np.pad(lab, ((1, 1), (1, 1), (0, 0)), mode="edge"), np.pad(out[..., :3], ((1, 1), (1, 1), (0, 0)), mode="edge")
        cutout = lambda p, dy, dx: p[1 + dy:1 + dy + h, 1 + dx:1 + dx + w]
        nb = np.stack([cutout(kp, *o) for o in off])
        cnt = np.where(nb < 0, -1, np.stack([(nb == nb[k][None]).sum(0) for k in range(8)]))
        best = cnt.argmax(0)
        yy, xx = np.mgrid[:h, :w]
        cl, cr = np.stack([cutout(lp, *o) for o in off])[best, yy, xx], np.stack([cutout(rp, *o) for o in off])[best, yy, xx]
        fix = (key >= 0) & ((nb == key[None]).sum(0) < need) & (cnt.max(0) >= 3) & (np.linalg.norm(cl - lab, axis=-1) < tol)
        out[fix, :3] = cr[fix]
    return out


def finish(im, n=56, dither=0.0, tol=0.055, thr=None, pal=None):
    if thr is not None:
        im = hard_alpha(im, thr)
    im = snap(im, palette([im], n) if pal is None else pal, dither)
    if thr is not None:
        im = hard_alpha(im, 0.5)
    return clean(im, tol) if tol else im


def match_edges(im, strip=60, reach=420, soft=14):
    """Bend the colours near both ends toward each other, row by row, so the loop has no step in tone."""
    lab = oklab(im[..., :3]).astype(np.float64)
    w = lab.shape[1]
    d = ndi.gaussian_filter1d(np.median(lab[:, w - strip:], 1) - np.median(lab[:, :strip], 1), soft, axis=0, mode="nearest") / 2
    r = np.clip(1 - np.arange(w) / reach, 0, 1)
    r = r * r * (3 - 2 * r)
    lab += d[:, None] * r[None, :, None] - d[:, None] * r[::-1][None, :, None]
    out = im.copy()
    out[..., :3] = np.clip(from_oklab(lab), 0, 1)
    return out


def quilt_loop(im, overlap, feather=10):
    """Loop sideways: the last `overlap` columns lie over the first, cut where the two differ least."""
    h, w = im.shape[:2]
    head, tail = im[:, :overlap], im[:, w - overlap:]
    e = ((oklab(head[..., :3]) - oklab(tail[..., :3])) ** 2).sum(-1) + 0.5 * (head[..., 3] - tail[..., 3]) ** 2
    e = ndi.gaussian_filter(e, 2) + 1e-5
    e[:, :feather] += 1
    e[:, -feather:] += 1
    cost = e.copy()
    for y in range(1, h):
        p = cost[y - 1]
        cost[y] += np.minimum(np.minimum(np.r_[p[1:], 9e9], np.r_[9e9, p[:-1]]), p)
    path = np.zeros(h, int)
    path[-1] = cost[-1].argmin()
    for y in range(h - 2, -1, -1):
        lo, hi = max(0, path[y + 1] - 1), min(overlap, path[y + 1] + 2)
        path[y] = lo + cost[y, lo:hi].argmin()
    k = np.clip((np.arange(overlap)[None, :] - path[:, None]) / feather * 0.5 + 0.5, 0, 1)[..., None]      # 0 = tail, 1 = head
    pm = lambda q: np.dstack([q[..., :3] * q[..., 3:], q[..., 3:]])
    mix = pm(tail) * (1 - k) + pm(head) * k
    mix[..., :3] /= np.maximum(mix[..., 3:], 1e-4)
    out = im[:, :w - overlap].copy()
    out[:, :overlap] = mix
    return out


def save(im, name, meta=None):
    """An indexed PNG where that loses nothing (a third of the size), checked pixel by pixel."""
    a = (np.clip(im, 0, 1) * 255 + 0.5).astype(np.uint8)
    a[a[..., 3] == 0] = 0
    u, idx = np.unique(a.reshape(-1, 4), axis=0, return_inverse=True)
    p = px.OUT / f"{name}.png"
    if len(u) <= 256:
        q = Image.fromarray(idx.reshape(a.shape[:2]).astype(np.uint8), "P")
        q.putpalette(u[:, :3].tobytes())
        q.save(p, optimize=True, **({"transparency": bytes(u[:, 3])} if (u[:, 3] < 255).any() else {}))
        assert (np.asarray(Image.open(p).convert("RGBA")) == a).all(), name
    else:
        Image.fromarray(a, "RGBA").save(p, optimize=True)
    if meta is not None:
        (px.OUT / f"{name}.json").write_text(json.dumps(meta, indent=1), encoding="utf-8")
    print(f"{p.name}: {a.shape[1]}x{a.shape[0]}, {len(u)} colours, {p.stat().st_size:,} bytes")


def see(im, name, scale=1, bg="3a4a66", box=None):
    q = im if box is None else im[box[1]:box[3], box[0]:box[2]]
    b = np.ones(q.shape, np.float32)
    b[..., :3] = hx(bg)
    paste(b, q, 0, 0)
    i = Image.fromarray((np.clip(b[..., :3], 0, 1) * 255 + 0.5).astype(np.uint8))
    i.resize((i.width * scale, i.height * scale), Image.NEAREST).save(SEE / f"{name}.png")


# ---- far: the apron, and its mirror image in the polished floor --------------------------------
def far():
    im = load(GEN / "g_far.png")
    # the painter left a bright crack down the exact middle of the apron: cover it with tarmac from its left
    x0, x1, y0 = 944, 984, 372
    w = x1 - x0
    patch = im[y0:, x0 - w - 6:x1 - w - 6].copy()
    k = np.clip(np.minimum(np.arange(w), np.arange(w)[::-1]) / 8.0, 0, 1)[None, :, None]
    im[y0:, x0:x1] = im[y0:, x0:x1] * (1 - k) + patch * k
    im = quilt_loop(match_edges(im, 60, 300, 18), 1920 - FAR_W * 2, 10)
    im = shrink(im, FAR_W, 320, 0.5)
    im = grade(im, 0.9, 1.05)
    # the floor of the hall is a mirror: whatever stands behind the glass, upside down, squeezed, dim and a little broken up
    n = GROUND + 4 - FLOOR
    out = im.copy()
    for i in range(n):
        a = int(np.floor(GLASS + 3 - i * SQUEEZE))
        row = np.roll(im[a - 1:a + 2, :, :3].mean(0), int(round(1.2 * np.sin(i * 1.7))), axis=0)
        row = ndi.uniform_filter1d(row, 3, axis=0, mode="wrap")
        out[FLOOR + i, :, :3] = row * (1.02 - 0.012 * i) + hx("0a1322") * 0.1
    y = np.arange(FLOOR + n, 320)
    f = np.clip(1 - (y - FLOOR - n) / 22, 0, 1)[:, None, None] * 0.8
    out[y, :, :3] = out[FLOOR + n - 1, :, :3][None] * f + hx("05070d") * (1 - f)
    out[..., 3] = 1
    out = finish(out, 64, 0.16, 0.04)
    # the one floor of the tower where somebody is up: amber, whatever the palette made of it
    t = out[64:79, 606:648]
    lab = oklab(t[..., :3])
    warm = (lab[..., 1] > 0.02) & (lab[..., 2] > 0.01)
    for lo, col in ((0, "5a3414"), (0.42, "b06a20"), (0.6, "ffb347"), (0.78, "ffdc94")):
        t[warm & (lab[..., 0] >= lo), :3] = hx(col)
    t[lab[..., 0] > 0.8, :3] = hx("ffe9b8")
    save(out, "bg_gate_far")
    see(out, "far")
    see(np.concatenate([out[:, FAR_W - 300:], out[:, :300]], 1), "far_seam", 2)
    see(out, "far_tower", 6, box=(560, 40, 780, 200))
    band = oklab(out[96:GLASS, :, :3])[..., 0]
    print("  brightness of the band he runs in: %.3f, 95%% %.3f" % (band.mean(), np.percentile(band, 95)))


# ---- mid: the hall between him and the glass -----------------------------------------------------
STEEL = ["05080f", "0a101b", "111a2a", "1a273b", "26374f", "36506f", "4d719a", "7ba3cc"]          # from shadow to rim light


def px_(dst, x, y, col):
    if 0 <= y < dst.shape[0]:
        dst[y, x % dst.shape[1]] = [*hx(col), 1]


def lean(y):                     # the glass wall leans out over the apron: one pixel every five rows
    return (GLASS - y) // 5


def rib(dst, x, y0, y1, cols, bolts=0):
    """A window rib that leans with the wall. cols: palette steps from left to right."""
    for y in range(y0, y1):
        far_up = 1 if y < 74 else 0                                       # up under the ceiling the light from outside gets lost
        for i, c in enumerate(cols):
            px_(dst, x + lean(y) + i, y, STEEL[max(0, c - far_up)])
        if bolts and (y - y0) % bolts in (6, 7):
            px_(dst, x + lean(y) + 3, y, STEEL[5 if (y - y0) % bolts == 6 else 0])


def bar(dst, x0, x1, y, cols):
    for i, c in enumerate(cols):
        for x in range(x0, x1):
            px_(dst, x, y + i, STEEL[c])


def column(w, h, seed=1):
    """A round concrete column, lit along both edges by the glass behind it."""
    prof = np.interp((np.arange(w) + 0.5) / w, [0, 0.05, 0.12, 0.3, 0.6, 0.86, 0.95, 1], [5.6, 5.0, 3.7, 2.75, 1.7, 1.0, 2.3, 4.2])
    im = blank(w, h)
    r = np.random.default_rng(seed)
    n = lambda *sg: (lambda q: (q - q.mean()) / q.std())(ndi.gaussian_filter(r.random((h, w)), sg))
    up = np.interp(np.arange(h), [0, 60, h * 0.55, h - 40, h], [-0.7, 0, 0.35, 0, -0.35])[:, None]         # brightest where the fog glows outside
    lev = np.clip(np.floor(prof[None] + up + 0.1 * n(26, 0.8) + 0.5), 0, 7).astype(int)
    im[..., :3] = np.stack([hx(c) for c in STEEL])[lev]
    im[..., 3] = 1
    for y in range(26, h - 20, 58):                                       # casting joints
        im[y, :, :3] *= 0.45
        im[y + 1, :, :3] = np.minimum(im[y + 1, :, :3] * 1.35, 1)
    return im


def ring(w, h):
    """Steel collar at the head and the foot of a column."""
    c = column(w, h, 9)
    c[0, :, :3] = np.minimum(c[1, :, :3] * 1.9 + 0.03, 1)
    c[1:, :, :3] = np.minimum(c[1:, :, :3] * 1.25 + 0.01, 1)
    c[-1, :, :3] *= 0.35
    return c


def night(im, k=0.85, blue=0.12, low=0.75):
    """Push a painted piece into the dark hall: dimmer, bluer, darker toward its feet. Little lamps keep their light."""
    lab = oklab(im[..., :3])
    lit = np.clip((np.hypot(lab[..., 1], lab[..., 2]) - 0.1) / 0.05, 0, 1) * np.clip((lab[..., 0] - 0.45) / 0.1, 0, 1)
    h = im.shape[0]
    f = np.interp(np.arange(h), [h * 0.45, h], [1, low])[:, None, None]
    out = im.copy()
    c = im[..., :3] * k * f * (1 - blue) + hx("1c2f4a") * blue * f
    out[..., :3] = c * (1 - lit[..., None]) + im[..., :3] * lit[..., None]
    return out.astype(np.float32)


def mid():
    P = [q[1] for q in pieces(load(GEN / "g_mid.png"), join=3)]
    print("  pieces", [q.shape[1::-1] for q in P])
    esc, board, portal, checkin, sign, belt = P
    pr = [q[1] for q in pieces(load(GEN / "g_props.png"), join=4)]
    seat = max(pr, key=lambda q: q.shape[1] / q.shape[0])                 # the row of four seats is the widest thing on the sheet
    W = MID_W
    st = blank(W, 320)                                                    # what stands in the plane of the glass
    # ribs first: the glass runs behind everything
    n = 15
    for i in range(n):
        x = i * W // n
        rib(st, x, 38, GLASS, [6, 4, 3, 2, 1, 1, 0, 3], 30)
        rib(st, x + W // n // 2, 38, GLASS, [5, 2, 0])
    bar(st, 0, W, 88, [5, 2, 0])
    bar(st, 0, W, 151, [6, 2, 0])
    for i in range(n):                                                    # ribs run over the cross bars
        rib(st, i * W // n, 84, 156, [6, 4, 3, 2, 1, 1, 0, 3], 0)
    # ledge with an air grille, along the foot of the glass
    bar(st, 0, W, GLASS, [6, 3, 2, 2, 1, 0, 0])
    for x in range(0, W, 4):
        px_(st, x, GLASS + 2, STEEL[0]); px_(st, x + 1, GLASS + 2, STEEL[0]); px_(st, x, GLASS + 3, STEEL[0]); px_(st, x + 1, GLASS + 3, STEEL[0])
    # the wall with the gate in it
    rs = np.random.default_rng(13)
    def wall(x0, x1, y0, y1=GLASS + 7):
        for y in range(y0, y1):
            r, v = divmod(y - 38, 47)
            for x in range(x0, x1):
                k, u = divmod(x - x0, 58)
                c = 1 + ((k * 5 + r * 3) % 7 in (0, 3)) * (1 if (u + v) % 2 or v < 24 else 0)
                sheen = u + v * 0.6
                if 40 < sheen < 47 and (k + r) % 2:
                    c += 1
                if v == 0 or u == 0:
                    c = 0
                elif v == 1 or u == 1:
                    c = 3
                elif (u in (4, 54)) and (v in (5, 43)):                    # screws
                    c = 4
                px_(st, x, y, STEEL[c])
        bar(st, x0, x1, y1 - 5, [3, 1, 1, 0, 0])
    wall(372, 604, 38)
    # the upper floor nobody goes to: a slab on the right, black underneath
    SX0, SX1, SY = 1398, 1738, 128
    wall(1424, SX1, SY + 13)
    bar(st, SX0, SX1, SY, [6, 4, 3, 3, 2, 2, 2, 1, 1, 1, 1, 0, 0])
    for x in range(SX0 + 4, SX1, 22):                                      # rail: posts and a hand bar
        for y in range(SY - 21, SY):
            px_(st, x, y, STEEL[4]); px_(st, x + 1, y, STEEL[1])
    bar(st, SX0, SX1, SY - 23, [6, 3, 0])
    # ceiling
    bar(st, 0, W, 0, [0] * 28 + [1, 1, 2, 2, 1, 1, 2, 5, 1, 0, 0])
    for x in range(0, W, 66):
        for y in range(0, 28):
            px_(st, x, y, STEEL[1])
    lamps = list(range(33, W, 132))
    for x in lamps:                                                       # long dead lamps
        bar(st, x, x + 66, 14, [2, 3, 3, 1])
    cols = [20, 352, 622, 1082, 1746]
    for i, x in enumerate(cols):
        paste(st, column(30, FLOOR + 8 - 36, 3 + i), x - 15, 36, True)
        paste(st, ring(36, 7), x - 18, 36, True)
        paste(st, ring(36, 9), x - 18, FLOOR + 1, True)
    pic = st.copy()
    # the floor: everything above, upside down. Where the glass is, a hole: there the far layer shows its own mirror image
    n = GROUND - FLOOR
    for i in range(n):
        a = int(np.floor(GLASS + 3 - i * SQUEEZE))
        row = np.roll(st[a], int(round(1.2 * np.sin(i * 1.7))), axis=0)
        row[:, :3] = row[:, :3] * (0.8 - 0.012 * i) + hx("0a1322") * 0.08
        keep = st[FLOOR + i, :, 3] > 0.5                                  # the feet of the columns stand on it
        pic[FLOOR + i] = np.where(keep[:, None], st[FLOOR + i], row)
    # toward his feet the floor gives up its shine, in long level streaks like any polished stone
    y = np.arange(FLOOR, GROUND)
    d = np.interp(y - FLOOR, [0, 9, 20, 26, 29], [-0.1, 0.02, 0.4, 0.72, 1.05])[:, None]
    streak = ndi.uniform_filter1d(rs.random((GROUND - FLOOR, W)), 13, axis=1, mode="wrap")
    streak = np.argsort(np.argsort(streak, axis=1), axis=1) / W                # even odds in every row
    zone = pic[FLOOR:GROUND]
    zone[d > streak] = [*hx("0b121f"), 1]
    shine = (d > streak) & (streak > np.clip(d - 0.045, 0, 1)) & (d < 0.9)          # and each streak ends in a little light
    zone[shine] = [*hx("16233a"), 1]
    for yy, col in ((FLOOR + 5, "332c20"), (FLOOR + 14, "231f1b")):        # two brass lines let into the stone
        on = (rs.random(W) > 0.06) & (st[yy, :, 3] < 0.5) & (oklab(pic[yy, :, :3])[:, 0] < 0.36)
        pic[yy, on] = [*hx(col), 1]
    # things that stand on the floor or hang from the ceiling: [picture, x, foot row]
    q = lambda im, by, **kw: night(shrink(im, round(im.shape[1] / by), round(im.shape[0] / by), 0.55), **kw)
    e, g, c, b = q(esc, 2.0, k=0.92), q(portal, 2.5, k=0.95), q(checkin, 2.5, k=0.62), q(belt, 2.6, k=0.62)
    s4 = q(seat, 4.3, k=0.55, blue=0.2, low=0.6)
    things = [(g, 488 - g.shape[1] // 2, FLOOR + 3), (c, 1440, FLOOR + 8), (b, 1590, FLOOR + 9), (e, SX0 + 12 - e.shape[1], FLOOR + 18)]
    case = night(fit_h(prop_pictures()["suitcase"][0], 27, 0.6), k=0.5, blue=0.24, low=0.8)
    things.append((case, 856 - case.shape[1] // 2, FLOOR + 19))
    sw = s4.shape[1] - 3
    for x0, m in ((64, 3), (668, 2), (880, 2), (1780, 1), (1914, 1)):
        things += [(s4, x0 + i * sw, FLOOR + 17) for i in range(m)]
    left = q(prop_pictures()["coat"][0], 4.3, k=0.6, blue=0.18, low=0.65)     # somebody meant to come back for his coat
    things.append((left, 1866, FLOOR + 17))
    for im, x, foot in things:
        im = hard_alpha(im, 0.45)
        h, w = im.shape[:2]
        m = im[::-1][:, :, :].copy()                                      # its own mirror image under its feet, fading out in a pattern
        m = shrink(m, w, max(2, int(h / 1.7)), 0.0)[:GROUND - foot]
        m[..., :3] = m[..., :3] * 0.5 + hx("0a1322") * 0.12
        m[..., 3] = (m[..., 3] > 0.45) & (np.interp(np.arange(m.shape[0]), [0, 5, 20], [1, 0.8, 0])[:, None] > streak[foot - FLOOR:foot - FLOOR + m.shape[0]][:, np.arange(x, x + w) % W])
        paste(pic, m, x, foot, True)
    for im, x, foot in things:
        paste(pic, hard_alpha(im, 0.45), x, foot - im.shape[0], True)
    # hanging: the board of all departures, and two blank signs
    bd = board[board.shape[0] - 170:].copy()
    lab = oklab(bd[..., :3])
    hot = ndi.binary_dilation((lab[..., 2] > 0.035) & (lab[..., 0] > 0.2), iterations=5)       # its amber dots wander: the theme file draws them
    bd[hot, :3] = hx("0b0e13")
    bd = night(shrink(bd, 296, 57, 0.6), 1.05, 0.05, 1.0)
    BX, BY = 702, 54
    for x in (BX + 17, BX + 89, BX + 207, BX + 278):
        for y in range(38, BY):
            px_(pic, x, y, STEEL[4]); px_(pic, x + 1, y, STEEL[2]); px_(pic, x + 2, y, STEEL[0])
    paste(pic, hard_alpha(bd, 0.45), BX, BY, True)
    sg = night(shrink(sign[sign.shape[0] - 78:], 136, 22, 0.6), 1.15, 0.0, 1.0)
    for sx, sy in ((118, 64), (1838, 64)):
        for x in (sx + 10, sx + 124):
            for y in range(38, sy):
                px_(pic, x, y, STEEL[4]); px_(pic, x + 1, y, STEEL[1])
        paste(pic, hard_alpha(sg, 0.45), sx, sy, True)
    # under the floor: nothing worth seeing
    pic[GROUND:, :, 3] = 1
    pic[GROUND:, :, :3] = hx("070b14")[None, None] * np.interp(np.arange(320 - GROUND), [0, 40], [1.2, 0.35])[:, None, None]
    pic = finish(pic, 72, 0.0, 0.035, thr=0.5)
    # two little lights the palette is too small for: the carousel's lamp and the red one at the foot of the escalator
    z = pic[170:181, 1711:1724]
    lab = oklab(z[..., :3])
    hot = ndi.binary_opening(lab[..., 0] > 0.42, np.ones((2, 2)))
    for lo, col in ((0, "7a3f12"), (0.6, "d9781f"), (0.82, "ffc46a")):
        z[hot & (lab[..., 0] >= lo), :3] = hx(col)
    for x, y, col in ((1154, 237, "5a1418"), (1155, 237, "ff6a52"), (1156, 237, "ff4a3a"), (1157, 237, "8a1e1e"), (1155, 238, "e23a30"), (1156, 238, "b02424")):
        pic[y, x, :3] = hx(col)
    save(pic, "bg_gate_mid")
    see(pic, "mid_a", 1, "24405f", (0, 0, 990, 320)); see(pic, "mid_b", 1, "24405f", (990, 0, 1980, 320))
    on = pic[..., 3] > 0.5
    print("  brightness 96..256: %.3f, covers %.2f" % (oklab(pic[96:256, :, :3])[..., 0][on[96:256]].mean(), on[96:256].mean()))


# ---- tiles: brass, terrazzo, and the machinery under it ----------------------------------------
def poly(pts, w, h, ss):
    """Coverage 0..1 of a polygon on a w x h picture, sampled ss times finer."""
    from PIL import ImageDraw
    m = Image.new("L", (w * ss, h * ss))
    ImageDraw.Draw(m).polygon([(x * ss, y * ss) for x, y in pts], fill=255)
    return np.asarray(m, np.float32) / 255


def drum(fr):
    """One hazard frame, 32x48: a steel roller with teeth that turns toward us in a hole torn into the floor.
    Four frames make one row of teeth, so it rolls without end."""
    ss, w, h = 6, 32, 48
    big = blank(w * ss, h * ss)
    Y = ((np.arange(h * ss) + 0.5) / ss)[:, None] * np.ones((1, w * ss))
    yc, R, tall, step = 51.0, 20.0, 8.2, np.radians(34)
    def put(m, col):
        big[..., :3] = big[..., :3] * (1 - m[..., None]) + np.asarray(col, np.float32) * m[..., None]
        big[..., 3] = np.maximum(big[..., 3], m)
    def teeth(front):
        for i in range(-2, 5):
            for j, x in enumerate((5.6, 12.6, 19.5, 26.4)):
                th = (i + (fr + j / 4) / 4) * step - np.radians(20)
                if (th >= 0) != front or not np.radians(-42) < th < np.radians(92):
                    continue
                yb, yt = yc - R * np.cos(th) + (1.2 if front else 3), yc - (R + tall) * np.cos(th)
                if th > np.radians(62):
                    yt = yb - 2.2                                         # it points straight at us: only its tip shows
                k = 0.5 + 0.5 * max(0.0, np.cos(th))
                put(poly([(x - 3.1, yb), (x, yt), (x + 3.1, yb)], w, h, ss), hx("93a5ba") * k)
                put(poly([(x + 0.2, yb), (x, yt), (x + 3.1, yb)], w, h, ss), hx("46566c") * k)
                put(poly([(x - 3.1, yb), (x, yt), (x - 1.4, yb)], w, h, ss), hx("eef5ff") * k)
    teeth(False)
    t = np.clip((yc - Y) / R, 0, 1)                                        # 1 on the crest of the drum, 0 at its axle
    body = (Y > yc - R).astype(np.float32)
    c = hx("0d0f17")[None, None] * (0.7 + 0.8 * t[..., None] ** 3) + hx("7a1420")[None, None] * np.clip(0.62 - t, 0, 1)[..., None] * 1.1      # a red stop light burns inside
    c[(Y > yc - R) & (Y < yc - R + 1)] = hx("3b4a60")
    big[..., :3] = np.where(body[..., None] > 0, c, big[..., :3])
    big[..., 3] = np.maximum(big[..., 3], body)
    teeth(True)
    for x0 in (0, 30):                                                     # a flange at either end, so any number of rollers can stand in a row
        put(poly([(x0, 48), (x0, yc - R - 1), (x0 + 2, yc - R - 1), (x0 + 2, 48)], w, h, ss), hx("33425a"))
        put(poly([(x0, yc - R + 0.2), (x0, yc - R - 1), (x0 + 2, yc - R - 1), (x0 + 2, yc - R + 0.2)], w, h, ss), hx("9db2ca"))
    for pts, c in (([(0, 48), (0, 39), (2.6, 41), (4.4, 40), (6.4, 44.4), (8, 44), (10.4, 48)], "d9a94c"),        # what is left of the floor, bent up at the corners
                   ([(32, 48), (32, 39), (29.8, 40.4), (27.4, 43.6), (25.6, 43), (22.4, 48)], "9db2ca")):
        put(poly(pts, w, h, ss), hx("24344a"))
        for (ax, ay), (bx, by) in zip(pts[1:], pts[2:]):
            put(poly([(ax, ay), (bx, by), (bx, by + 1.5), (ax, ay + 1.5)], w, h, ss), hx(c))
    out = shrink(big, w, h, 0.25)
    return hard_alpha(out, 0.45)


def terrazzo(n):
    """256 x n of polished stone: few, clear chips instead of the painter's gravel."""
    r = np.random.default_rng(1960)
    im = blank(256, n)
    im[..., 3] = 1
    k = np.linspace(0, 1, n)[:, None, None]
    im[..., :3] = hx("2b3a50") * (1 - k) + hx("151e2b") * k
    chips = (["3d4d64"] * 9 + ["52647d"] * 7 + ["7788a0"] * 4 + ["a3b0c2"] * 2 + ["8f6d3c"] * 2 + ["c2954e", "121923", "121923", "121923", "121923"])
    for _ in range(250):
        x, y, c = int(r.integers(256)), int(r.integers(n)), hx(chips[r.integers(len(chips))])
        w, h = ((1, 1), (2, 1), (2, 1), (1, 2), (2, 2), (3, 1), (3, 2))[r.choice(7, p=[0.3, 0.2, 0.12, 0.12, 0.13, 0.08, 0.05])]
        for yy in range(y, min(n, y + h)):
            for xx in range(x, x + w):
                if not (w == 3 and h == 2 and (yy, xx) in ((y, x), (y + 1, x + 2))):         # no square corners
                    im[yy, xx % 256, :3] = c * (1 - 0.42 * yy / n)
    for x in (61, 189):                                                    # hair-thin steel joints between the slabs
        im[:, x, :3] *= 0.4
        im[:, x + 1, :3] = np.clip(im[:, x + 1, :3] * 1.1 + 0.05, 0, 1)
    return im


def tiles():
    g = load(GEN / "g_ground.png")
    def strip(y0, y1, n, x0, w, ov=100, sharpen=0.55, level=True):
        q = g[y0:y1, x0:x0 + w + ov].copy()
        q[..., 3] = 1
        return shrink(quilt_loop(match_edges(q, 30, w // 4, 3) if level else q, ov, 10), 256, n, sharpen)
    A, B, C = (300, 768), (398, 1150), (580, 738)                          # stone; ducts (one full turn of the painter's pattern); eight rollers
    top = blank(256, 48)
    top[16:19] = strip(66, 76, 3, *A)
    top[19:37] = terrazzo(18)
    top[37:42] = strip(133, 149, 5, *B)
    top[42:48] = strip(149, 164, 6, *B)
    top[19, :, :3] *= 0.4                                                  # the shadow under the brass
    top[37:42, :, :3] *= 0.62
    top[16, :, :3] = np.clip(top[16, :, :3] * 1.12 + 0.03, 0, 1)
    ducts, belt = strip(162, 250, 32, *B), strip(247, 343, 32, *C, ov=60, level=False)
    ducts[..., :3] = np.clip(ducts[..., :3] * 1.12, 0, 1)
    belt[..., :3] = np.clip(belt[..., :3] * 0.95, 0, 1)
    deep = flip(np.roll(ducts, 90, axis=1))
    deep[..., :3] *= np.linspace(0.5, 0.12, 32)[:, None, None]
    fill = np.concatenate([ducts, belt, deep], 0)
    fill[..., :3] = fill[..., :3] * 0.94 + hx("0a1322") * 0.1
    fill[..., 3] = 1
    # what people drop: a boarding pass, a lid
    for x, y, c in ((58, 15, "8c99ae"), (59, 15, "8c99ae"), (60, 15, "3f78bd"), (61, 15, "a3afc3"), (62, 15, "a3afc3"), (63, 15, "a3afc3"), (64, 15, "7f8ba0"), (65, 14, "7f8ba0"),
                    (226, 15, "39435a"), (227, 15, "56637e"), (228, 15, "56637e"), (229, 15, "39435a")):
        top[y, x] = [*hx(c), 1]
    P = [q[1] for q in pieces(g[360:], join=4)]
    print("  pieces", [q.shape[1::-1] for q in P])
    P = [q for q in P if q.shape[1] > 60]
    ledge, short, cases, burst = P[0], P[1], P[2], P[3]
    def counter(im, w):
        """The counter ledge at its final size: plate, panel and foot keep their own scale."""
        H = im.shape[0]
        a, b = int(H * 0.325), int(H * 0.895)
        c = np.concatenate([shrink(im[:a], w, 6, 0.6), shrink(im[a:b], w, 9, 0.6), shrink(im[b:], w, 2, 0.4)], 0)
        c[0, :, :3] = np.clip(c[1, :, :3] * 1.25 + 0.08, 0, 1)
        c[6, :, :3] *= 0.5
        c[..., :3] *= np.r_[np.ones(6), np.full(9, 1.25), np.full(2, 0.8)][:, None, None]
        return c
    row = blank(256, 32)
    L = counter(ledge, 160)
    for i, x in enumerate((0, 40, 88, 128)):
        paste(row, L[:, x:x + 32], i * 32, 8)
    paste(row, counter(short, 32), 128, 8)
    for x, c in ((75, "05070d"), (76, "05070d"), (77, "05070d"), (78, "ffb347"), (79, "05070d")):      # a little machine that still has power
        row[18, x, :3] = hx(c); row[19, x, :3] = hx(c if c != "ffb347" else "8a5a1e")
    paste(row, shrink(cases, 32, 19, 0.7), 160, 8)
    m = burst[:, int(burst.shape[1] * 0.09):int(burst.shape[1] * 0.94)]
    paste(row, shrink(m, 32, 23, 0.7), 192, 6)
    row[:, 160:224, :3] = np.clip(row[:, 160:224, :3] * 1.08, 0, 1)
    row = hard_alpha(row, 0.42)
    haz = np.concatenate([drum(f) for f in range(4)], 1)
    # exposed sides: a clean steel plate with a lit edge, then the dark of the block
    def side(right):
        f = blank(16, 32)
        cols = ["7e93ad", "3a4b63", "22304a", "17233a", "0a101a"]
        for x, c in enumerate(cols):
            f[:, x] = [*hx(c) * (1 if not right else (0.55 if x == 0 else 0.7)), 1]
        for y in (4, 20):
            f[y, 2, :3] = hx("93a9c4") * (0.6 if right else 1); f[y + 1, 2, :3] = hx("0a101a")
        f[15, :5, :3] *= 0.4
        return flip(f) if right else f
    sheet = blank(256, 224)
    sheet[:48], sheet[48:144], sheet[144:176], sheet[176:224, :128] = top, fill, row, haz
    sheet[192:224, 128:144], sheet[192:224, 144:160] = side(False), side(True)
    sheet = hard_alpha(sheet, 0.45)
    pal = np.concatenate([palette([sheet[:144]], 40), palette([sheet[144:176]], 30), palette([sheet[176:, :128]], 22), palette([sheet[176:, 128:]], 10)])
    out = snap(sheet, pal)
    out[:144] = clean(out[:144], 0.035)
    out = hard_alpha(out, 0.5)
    save(out, "tiles_gate")
    see(out, "tiles", 4)
    wide = np.concatenate([out[:144]] * 3, 1)[:, :640]
    lay = blank(640, 260)
    paste(lay, wide, 0, 0)
    X = 8
    for i in (0, 1, 2, 1, 3, -1, 4, -1, 5, 5, 6, -1):
        if i >= 0:
            paste(lay, out[144:176, i * 32:i * 32 + 32], X, 150)
        X += 32 if i >= 0 else 14
    X = 8
    for i in (0, 1, 2, 3, -1, 1, 2, 3, 0, -1, 2, 3, 0, 1, -1, 3, 0, 1, 2):
        if i >= 0:
            paste(lay, out[176:224, i * 32:i * 32 + 32], X, 200)
        X += 32 if i >= 0 else 14
    see(lay, "tiles_use", 3, "14202f")
    l = lambda a, b, c=0: float(oklab(out[a:b, :256 if not c else c, :3])[..., 0].mean())
    print("  rim %.3f body %.3f fill %.3f %.3f %.3f" % (l(16, 19), l(22, 48), l(48, 80), l(80, 112), l(112, 144)))
    lum = lambda a: float((oklab(out[a:a + 5, :, :3])[..., 0] ** 3).mean())
    print("  how much darker each row of fill ends than it begins:", [round(1 - (lum(48 + 32 * k + 27) / max(1e-5, lum(48 + 32 * k))) ** 0.45, 2) for k in range(3)])


# ---- props: what everybody left behind ------------------------------------------------------------
PROPS = [                                                                    # as painted, left to right: upper row, then lower row. Name, final height
    [("lightbox", 90), ("detector", 88), ("kiosk", 62), ("plant", 76), ("polisher", 47), ("tug", 56), ("trolleys", 41)],
    [("seats", 35), ("coat", 35), ("trolley", 37), ("ropes", 35), ("wheelchair", 38), ("bin", 35), ("suitcase", 33), ("cups", 10)],
]


ELSEWHERE = ("seats", "coat", "ropes", "suitcase")                             # these stand in the hall behind him or close to the lens, not beside him


def prop_pictures():
    im = load(GEN / "g_props.png")
    out = {}
    for half, names in zip((im[:405], im[405:]), PROPS):
        got = pieces(half, join=9, min_area=500)
        assert len(got) == len(names), (len(got), [g[0] for g in got])
        for (nm, h), (_, q) in zip(names, got):
            out[nm] = (q, h)
    return out


def blocks():
    """What the crowd rule (08g) makes solid, cut to the 32 px grid. Anchor of all of them: the top left corner of the first tile."""
    im = load(GEN / "g_blocks.png")
    P = [q for q in pieces(im, join=4, min_area=900)]
    cutout = lambda x0, x1, y0, y1: np.dstack([im[y0:y1, x0:x1, :3], im[y0:y1, x0:x1, 3:]]).copy()
    out = {}
    # the back of the plane: 14 tiles one can run on, tail and nose hang over
    (x0, y0, x1, y1), q = P[0]
    k = 1600 / 448
    z = shrink(q, round((x1 - x0) / k), round((y1 - y0) / k), 0.55)
    fin = np.arange(z.shape[0]) < round((214 - y0) / k)                    # the fin is only scenery: darker than the back he runs on
    z[fin, :150, :3] *= 0.62
    z[:, :, :3] *= np.interp(np.arange(z.shape[0]), [round((214 - y0) / k), z.shape[0] - 26, z.shape[0]], [1, 0.72, 0.2])[:, None, None]
    out["plane"] = (z, round((130 - x0) / k), round((215 - y0) / k))
    (x0, y0, x1, y1), q = P[1]
    out["bridge"] = (shrink(q, 128, 32, 0.6), 0, 0)
    # seats: two to a tile. A row of five tiles gets one more pair without a leg
    row = shrink(cutout(503, 967, 494, 593), 132, 33, 0.6)
    pair = cutout(620, 733, 494, 593)
    pair[72:, 100:] = 0
    pair = shrink(pair, 32, 33, 0.6)
    out["seats4"] = (row, 2, 0)
    out["seats5"] = (np.concatenate([row[:, :98], pair, row[:, 98:]], 1), 2, 0)
    out["rope"] = (shrink(P[3][1], 34, 33, 0.7), 1, 0)
    out["bags"] = (shrink(cutout(1299, 1398, 487, 593), 32, 34, 0.7), 0, 2)
    (x0, y0, x1, y1), q = P[5]
    w = 78                                                                 # five ridges of the belt are exactly one tile
    for nm, a in (("belt_l", 0), ("belt_m", 156), ("belt_r", x1 - x0 - w)):
        out[nm] = (shrink(q[:, a:a + w], 32, 32, 0.6), 0, 0)
    return out


PALM = [(15, 21, 5, 17), (15, 21, 9, 15), (15, 21, 10, 24), (15, 21, 14, 14), (15, 21, 20, 14), (15, 21, 23, 18), (15, 21, 22, 25)]          # its leaves: from the crown to the tip


def ad(sheet, box):
    """What hangs in the light box: a holiday, faded, with nobody in it. Without it the box looked like a door to somewhere."""
    x0, y0 = box[0] + 8, box[1] + 8
    w, h = 24, 69
    tubes = oklab(sheet[y0:y0 + h, x0:x0 + w, :3])[..., 0]
    tubes = 0.72 + 0.42 * (tubes - tubes.min()) / (np.ptp(tubes) + 1e-6)              # the lamps behind it are still to be seen
    bands = [(0, "1c5872"), (9, "2b7c8e"), (17, "5a9f9b"), (24, "b9a27c"), (29, "eba05c"), (35, "1d6c88"), (41, "17566f"), (47, "dceee8"), (49, "deb474"), (57, "c49158")]
    bay = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
    pic = np.zeros((h, w, 3), np.float32)
    for y in range(h):
        k = max(i for i, b in enumerate(bands) if b[0] <= y)
        for x in range(w):
            up = bands[k + 1][0] - y if k + 1 < len(bands) else 99
            pic[y, x] = hx(bands[k + 1][1] if k < 4 and up <= 4 and bay[y % 4, x % 4] > up / 4 else bands[k][1])
    for y in range(24, 35):                                                 # a low sun and its road on the water
        for x in range(w):
            d = np.hypot(x - 7.5, y - 32)
            if d < 6.6:
                pic[y, x] = hx("fff0c4" if d < 4.4 else "ffd68a")
    for y in range(35, 47):
        r = (6 - (y - 35) * 0.3) * (0.5 if y % 2 else 1)
        pic[y, max(0, int(8 - r)):int(8 + r)] = hx("ffc878")
    for t in np.linspace(0, 1, 60):                                         # a palm that leans out of the picture
        x, y = 19.5 - 5 * np.sin(t * 1.5), 62 - 41 * t
        pic[int(y), int(x):int(x) + (2 if t < 0.55 else 1)] = hx("2a2c34")
    for ax, ay, bx, by in PALM:
        for t in np.linspace(0, 1, 24):
            x, y = ax + (bx - ax) * t, ay + (by - ay) * t - 3.2 * np.sin(t * 3.1)
            for yy in (int(round(y)), int(round(y)) + (1 if 0.2 < t < 0.85 else 0)):
                if 0 <= int(round(x)) < w and 0 <= yy < h:
                    pic[yy, int(round(x))] = hx("1f3a34" if t < 0.6 else "2f5a48")
    for i in range(9):                                                      # one empty deck chair
        pic[60 - i, 3 + i // 2:6 + i // 2] = hx("d24a40" if i % 4 < 2 else "f0e4cc")
    pic[60:62, 3:12] = hx("d24a40")
    pic[61, 6:9] = hx("f0e4cc")
    for x, y in ((3, 62), (3, 63), (10, 62), (11, 63)):
        pic[y, x] = hx("4a3428")
    pic[0] *= 0.6
    pic[:, 0] *= 0.7
    pic[:, -1] *= 0.7
    sheet[y0:y0 + h, x0:x0 + w, :3] = np.round(np.clip(pic * 0.86 * np.round(tubes[..., None] * 8) / 8 + 0.03, 0, 1) * 31) / 31


def props():
    done, at = {}, {}
    for nm, (q, h) in prop_pictures().items():
        if nm in ELSEWHERE:
            continue
        z = fit_h(q, h, 0.6)
        if nm == "lightbox":                                                # an empty light box: tubes behind milky glass, not a white hole
            lab = oklab(z[..., :3])
            glass = (lab[..., 0] > 0.72) & (z[..., 3] > 0.5)
            ys, xs = np.where(glass)
            y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
            z[..., :3] *= 0.7                                               # the frame goes dark, the glass stays
            for y, x in zip(ys, xs):
                u, v = (x - x0) / (x1 - x0), (y - y0) / (y1 - y0)
                live, dead = max(0, 1 - abs(u - 0.29) * 3.2), max(0, 1 - abs(u - 0.75) * 6)
                k = 0.42 + 0.28 * (live > 0.62) + 0.15 * (0.2 < live <= 0.62) - 0.07 * (dead > 0.45)
                if min(v, 1 - v) < 0.035 or min(u, 1 - u) < 0.05:           # shade under the edge of the frame
                    k *= 0.6
                z[y, x, :3] = np.clip(np.array([0.84, 0.95, 1.12]) * k, 0, 1)
        elif nm == "tug":                                                   # white paint would outshine him
            z = grade(z, 1.15, 0.9, 0.78, (0.9, 0.96, 1.08))
        elif nm in ("polisher", "suitcase"):
            z = grade(z, 1.1, 0.85)
        done[nm] = hard_alpha(z, 0.45)
    pal = np.concatenate([palette(list(done.values()), 64), palette([done["lightbox"]], 8), palette([done["kiosk"]], 8)])
    B = {k: (hard_alpha(z, 0.45), ax, ay) for k, (z, ax, ay) in blocks().items()}
    palb = palette([v[0] for v in B.values()], 60)
    for k, (z, ax, ay) in B.items():
        done[k], at[k] = z, (ax, ay)
    W, x, y, shelf, meta = 528, 0, 0, 0, {}
    sheet = blank(W, 700)
    for nm in sorted(done, key=lambda k: -done[k].shape[0]):
        q = clean(hard_alpha(snap(done[nm], palb if nm in at else pal), 0.5), 0.045)
        h, w = q.shape[:2]
        if x + w > W:
            x, y, shelf = 0, y + shelf + 2, 0
        paste(sheet, q, x, y)
        ax, ay = at.get(nm, (w // 2, h))
        meta[nm] = [x, y, w, h, ax, ay]
        x += w + 2
        shelf = max(shelf, h)
    sheet = sheet[:y + shelf]
    ad(sheet, meta["lightbox"])
    order = [k for r in PROPS for k, _ in r if k not in ELSEWHERE] + list(at)
    save(sheet, "props_gate", {"type": "parts", "parts": {k: meta[k] for k in order}})
    see(sheet, "props", 3, "2b3a55")
    print("  ", {k: v[2:] for k, v in meta.items()})


# ---- fg: near things, out of the light -------------------------------------------------------------
def fg():
    P = {k: v[0] for k, v in prop_pictures().items()}
    sign = [q[1] for q in pieces(load(GEN / "g_mid.png"), join=3)][4]
    dst = blank(FG_W, 320)
    def low(nm, x, h, show, fl=False):                                      # its top `show` rows stick up into the picture
        q = fit_h(P[nm], h, 0.4)
        paste(dst, flip(q) if fl else q, x, 320 - show, True)
    low("seats", 150, 74, 44)
    low("suitcase", 470, 84, 40)
    for i in range(2):                                                      # two spans that share a post
        low("ropes", 640 + i * 113, 78, 46)
    low("plant", 1010, 160, 47, True)
    low("coat", 1190, 74, 42, True)
    low("trolleys", 1370, 84, 38)
    for x in (300, 1105):                                                   # the lower edge of a blank sign, close to the lens
        q = shrink(sign[sign.shape[0] - 78:], 216, 36, 0.4)
        paste(dst, q, x, 14 - 36 + 12, True)
    r = np.random.default_rng(4)
    for x0, x1, sag in ((560, 820, 26), (590, 800, 40), (1330, 1590, 30), (60, 250, 18)):            # slack cables out of an open ceiling
        for i in range((x1 - x0) * 3):
            k = i / ((x1 - x0) * 3)
            xx, yy = int(x0 + (x1 - x0) * k), int(-6 + 4 * sag * k * (1 - k) + 0.5)
            for d in (0, 1):
                px_(dst, xx, yy + d, "101722" if d == 0 else "05070c")
    im = dst.copy()
    lum = oklab(im[..., :3])[..., 0]
    im[..., :3] = hx("070b13") + hx("16202f") * np.clip((lum - 0.35) * 1.5, 0, 1)[..., None]
    im[60:270] = 0
    im = finish(im, 8, 0, 0.09, thr=0.5)
    save(im, "fg_gate")
    see(im, "fg", 1, "5a6a86")


def main():
    want = set(sys.argv[1:])
    for k, fn in (("far", far), ("mid", mid), ("fg", fg), ("tiles", tiles), ("props", props)):
        if not want or k in want:
            print(k)
            fn()


if __name__ == "__main__":
    main()
