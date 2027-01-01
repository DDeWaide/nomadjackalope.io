#!/usr/bin/env python3
"""Episode 010, level 2: the look `log` of the feed. Two pictures, made without one painting:

  feed_log      the records cellar, 480x320: an aisle between shelves that never end, archive boxes, and green-bar paper that
                runs out of them fold by fold. Built as a small solid model, lit by one amber lamp and by the green of the
                screen he is in, seen through a camera, then brought to real pixels and a small palette.
  thumbs_ep10   the pictures on the cards, drawn as shapes with light on them, and his plate in its foil.

Usage: ep10_feed.py [room] [icons] [--view DIR]       no name = both. Same numbers in, same pictures out.
The flag and the teeth of the fakes come from the sheet of episode 4 (thumbs_ep4).
"""
import json
import pathlib
import sys

import numba as nb
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "tools"))
import pixelize as px  # noqa: E402
from pixelize import hard_alpha, oklab, palette, save, shrink, snap  # noqa: E402

VIEW = pathlib.Path(sys.argv[sys.argv.index("--view") + 1]) if "--view" in sys.argv else None


def hx(s):
    s = s.lstrip("#")
    return np.array([int(s[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


# ==== the cellar =====================================================================================
# metres. The camera stands at (0, 0, 0) and looks along z; y points up. The aisle is 2 * HALF wide.
HALF, SHELF, PITCH, BAY = 1.22, 0.45, 0.40, 1.60
FOC, CX, CY = 236.0, 240.0, 158.0                      # px: one metre at one metre, and the point where everything ends
LAMP = (0.0, 1.10, 3.05)
# long falls of paper: side, shelf (its edge), z, width, length, turn towards us, how far it swings out
FALLS = np.array([
    [-1, 1, 1.86, .25, 1.30, 1.00, .09], [-1, 2, 2.96, .30, 1.60, .85, .15], [-1, 3, 4.45, .34, 1.7, .8, .1], [-1, 1, 5.6, .36, 1.5, .8, .1], [-1, -1, 2.42, .25, 1.2, .9, .06],
    [-1, 4, 7.2, .40, 2.6, .8, .1], [-1, 3, 2.30, .24, .50, 1.0, .03], [-1, 0, 3.72, .30, 1.3, .85, .1], [-1, -1, 1.30, .20, .9, 1.05, .02],
    [1, 2, 2.20, .27, 1.72, .95, .12], [1, 0, 1.52, .23, 1.02, 1.0, .05], [1, 1, 3.55, .32, 1.45, .85, .13], [1, 3, 3.05, .28, .80, .85, .05], [1, 0, 4.9, .34, 1.5, .8, .1],
    [1, 3, 6.3, .38, 2.4, .8, .1], [1, 4, 5.0, .34, 1.1, .8, .1], [1, -1, 2.75, .27, 1.3, .9, .08], [1, 3, 1.58, .20, .42, 1.0, .02]], np.float64)
PAGE = 0.170                                          # from one fold to the next


@nb.njit(cache=True)
def h1(a, b, c):
    n = (int(a) * 374761393 + int(b) * 668265263 + int(c) * 2147483647 + 12345) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 16)) * 2246822519) & 0xffffffff
    return ((n ^ (n >> 15)) & 0xffffff) / 16777216.0


@nb.njit(cache=True)
def box(x, y, z, a, b, c, r):
    qx, qy, qz = abs(x) - a + r, abs(y) - b + r, abs(z) - c + r
    o = np.sqrt(max(qx, 0.) ** 2 + max(qy, 0.) ** 2 + max(qz, 0.) ** 2)
    return o + min(max(qx, max(qy, qz)), 0.) - r


@nb.njit(cache=True)
def tri(u):                                            # folds: 0..1..0, a little round at the crease
    f = u - np.floor(u)
    return abs(f * 2 - 1)


@nb.njit(cache=True)
def world(x, y, z, F, out):
    """Distance to the nearest thing; out = what it is, and where on it we are."""
    side = -1 if x < 0 else 1
    d, m, u, v, k0 = 9.0, 0, 0.0, 0.0, 0.0
    w = abs(x) - HALF                                 # how deep in the shelf
    s = np.floor(y / SHELF)
    yy = y - s * SHELF                                # above the board below
    # boards and their lips
    for j in (0, 1):
        q = box(w - .26, yy - j * SHELF, 0., .26, .013, 99., .002)
        if q < d:
            d, m, u, v = q, 1, z, w
        q = box(w - .006, yy - j * SHELF + .012, 0., .007, .026, 99., .002)
        if q < d:
            d, m, u, v = q, 2, z, yy - j * SHELF
    # posts
    b = np.floor(z / BAY + .5)
    zz = z - b * BAY
    q = min(box(w - .008, 0., zz, .010, 99., .026, .002), box(w - .03, 0., zz - .024, .03, 99., .004, .001))
    if q < d:
        d, m, u, v = q, 3, zz, y
    q = box(w - .5, 0., zz, .02, 99., .026, .002)
    if q < d:
        d, m, u, v = q, 3, zz, y
    # what stands on the boards
    i0 = np.floor(z / PITCH)
    for i in (i0 - 1, i0, i0 + 1):
        r = h1(i * 3 + 1, s * 7 + 5, side + 9)
        r2, r3, r4 = h1(i, s * 5, side + 31), h1(i * 5, s, side + 57), h1(i, s * 3 + 2, side + 77)
        zc = (i + .5) * PITCH + (r3 - .5) * .05
        near_post = abs(zc - np.floor(zc / BAY + .5) * BAY) < .1
        if r < .07 or near_post and r2 < .4:
            continue                                  # a gap, and it is black in there
        back = .035 + r2 * r2 * .16
        turn = (r4 - .5) * .16
        lz, lx = z - zc, w - back - .2
        lz, lx = lz * np.cos(turn) - lx * np.sin(turn), lz * np.sin(turn) + lx * np.cos(turn)
        if r > .80:                                    # a stack of printouts instead of a box
            hh = .07 + r3 * .20
            q = box(lx + .02, yy - .013 - hh, lz, .19, hh, .172, .004) + .0035 * np.sin(yy * 210.) * (1 if abs(yy) < .6 else 0)
            if q < d:
                d, m, u, v, k0 = q, 5, lz, yy, r2
            continue
        hh = .135 + r3 * .045
        a = .165 + r4 * .02
        q = box(lx, yy - .013 - hh, lz, .19, hh, a, .006)
        ty = yy - .013 - hh * 2 + .035
        lid = box(lx, ty, lz, .197, .040, a + .007, .006)
        if lid < q:
            q = lid
        # the hole to grip it by
        gy, gz = yy - .013 - hh * 1.18, max(abs(lz) - .032, 0.)
        g = np.sqrt(gy * gy + gz * gz) - .015
        q = max(q, -max(g, lx + .165 - .0))if lx < -.12 else q
        if q < d:
            d, m, u, v, k0 = q, 4, lz, (yy - .013) / (hh * 2), r + r2 * 10
    # paper that ran out
    if w > -1.0:
        for n in range(F.shape[0]):
            f = F[n]
            if f[0] != side or abs(z - f[2]) > .8:
                continue
            top = f[1] * SHELF + .015
            t = top - y                                # how far down
            if t < -.35 or t > f[4] + .35:
                continue
            c, sn = np.cos(f[5]), np.sin(f[5])
            swing = -.07 - f[6] * np.sin(min(1., t / f[4]) * 2.6) - .02
            ox, oz = w - swing, z - f[2]
            p, nrm = oz * c - ox * sn, oz * sn + ox * c   # along its width, and out of it
            fold = tri(t / PAGE * .5 + .25)
            amp = .062 * min(1., .35 + t * 1.2)
            q = max(abs(nrm - (fold - .5) * amp * 2) * .74 - .0035, max(abs(p) - f[3] / 2, max(-t, t - f[4])))
            if q < d:
                d, m, u, v, k0 = q, 6, p / f[3], t, n
        # its first fold lies on the board
    # the lamp: a tin shade, its cable, a bulb
    lx, ly, lz = x - LAMP[0], y - LAMP[1], z - LAMP[2]
    rr = np.sqrt(lx * lx + lz * lz)
    if rr < 1.2:
        t = min(max((ly + .02) / .17, 0.), 1.)
        q = max(abs(rr - (.21 - .17 * t)) * .75 - .006, max(-(ly + .02), ly - .15))
        if q < d:
            d, m, u, v = q, 7, rr, ly
        q = max(rr - .009, .14 - ly)
        if q < d:
            d, m, u, v = q, 8, rr, ly
        q = np.sqrt(rr * rr + (ly + .015) ** 2) - .046
        if q < d:
            d, m, u, v = q, 9, rr, ly
    out[0], out[1], out[2], out[3] = m, u, v, k0
    return d


@nb.njit(cache=True)
def march(ox, oy, oz, dx, dy, dz, F, far, out):
    t = .02
    for _ in range(170):
        q = world(ox + dx * t, oy + dy * t, oz + dz * t, F, out)
        if q < .0009 * (1 + t * .35):
            return t
        t += q * .82
        if t > far:
            break
    return -1.


@nb.njit(parallel=True, cache=True)
def render(W, H, k, F):
    """k rays to a pixel's side. Returns light, not yet colour graded."""
    img = np.zeros((H * k, W * k, 3))
    for j in nb.prange(H * k):
        out, o2 = np.zeros(4), np.zeros(4)
        n = np.zeros(3)
        for i in range(W * k):
            dx, dy, dz = ((i + .5) / k - CX) / FOC, -((j + .5) / k - CY) / FOC, 1.0
            ln = np.sqrt(dx * dx + dy * dy + 1)
            dx, dy, dz = dx / ln, dy / ln, dz / ln
            t = march(0., 0., 0., dx, dy, dz, F, 17., out)
            fog = 0.
            c0 = c1 = c2 = 0.
            if t > 0:
                m, u, v, k0 = int(out[0]), out[1], out[2], out[3]
                x, y, z = dx * t, dy * t, dz * t
                e = .0012 * (1 + t * .4)
                for a in range(3):
                    n[a] = world(x + (e if a == 0 else 0), y + (e if a == 1 else 0), z + (e if a == 2 else 0), F, o2) - world(x - (e if a == 0 else 0), y - (e if a == 1 else 0), z - (e if a == 2 else 0), F, o2)
                nl = np.sqrt(n[0] ** 2 + n[1] ** 2 + n[2] ** 2) + 1e-12
                nx, ny, nz = n[0] / nl, n[1] / nl, n[2] / nl
                r, g, b, gloss, glow = .3, .3, .3, 0., 0.
                gr = h1(np.floor(x * 260), np.floor(y * 260), np.floor(z * 260))
                if m == 1 or m == 2:                   # steel boards, painted once
                    r, g, b, gloss = .17, .27, .25, .25
                    if h1(np.floor(z * 70), np.floor(y * 90), 3) > .82:
                        r, g, b = .24, .20, .15
                elif m == 3:
                    r, g, b, gloss = .16, .28, .26, .3
                    if abs((v * 12.5) % 1. - .5) < .22 and abs(u) < .007:
                        r = g = b = .01                # the holes a shelf is hung in
                elif m == 4:                           # a box: cardboard, its lid, a paper label
                    q = k0 % 1.0
                    warm = .85 + .3 * h1(np.floor(k0 * 977), 3, 8)
                    r, g, b = .44 * warm, .385 * warm, .27 * warm
                    wob = .93 + .07 * np.sin(y * 260. + gr * 2)
                    r, g, b = r * wob, g * wob, b * wob
                    if abs(nx) > .6:
                        if abs(u) < .075 and .20 < v < .44 and q > .22:
                            r, g, b = .70, .74, .62
                            if .25 < v < .40 and int(v * 42) % 2 == 0 and abs(u) < .055 and h1(np.floor(u * 90), int(v * 42), np.floor(k0 * 99)) > .25:
                                r, g, b = .22, .28, .25
                        if v > .985:
                            r, g, b = r * .8, g * .8, b * .8
                    if .765 < v < .80:
                        r, g, b = r * .4, g * .4, b * .4        # the shadow under the lid
                elif m == 5:                           # printouts on a pile, seen from the edge
                    s = h1(np.floor(v * 190), 5, np.floor(k0 * 999))
                    r, g, b = .60 + .2 * s, .68 + .18 * s, .56 + .2 * s
                    if ny > .6 and (np.floor(u / .035)) % 2 == 0:
                        r, g, b = .38, .62, .44
                elif m == 6:                           # green-bar paper
                    r, g, b = .92, .93, .84
                    bar = v / (PAGE / 5)
                    if int(np.floor(bar)) % 2 == 0:
                        r, g, b = .30, .66, .40
                    a = abs(u) * 2
                    f = v / PAGE - np.floor(v / PAGE)
                    if a > .86:
                        r, g, b = .78, .84, .72
                        if abs((v * 42) % 1. - .5) < .24 and .90 < a < .97:
                            r = g = b = .03
                    elif abs(a - .85) < .012:
                        r, g, b = r * .7, g * .7, b * .7
                    elif f > .06 and f < .94:          # lines of type, short and long
                        lin = np.floor(v / (PAGE / 10))
                        if h1(lin, np.floor(k0) * 7, 4) > .12 and (u + .40) < .3 + .5 * h1(lin, np.floor(k0), 9) and h1(np.floor(u * 26), lin, 11) > .22 and (v / (PAGE / 10)) % 1. > .45:
                            r, g, b = r * .34, g * .38, b * .36
                    if f < .03 or f > .97:
                        r, g, b = r * .72, g * .74, b * .72
                elif m == 7:
                    r, g, b, gloss = .10, .30, .24, .8
                    if ny < -.2 or (nx * x + nz * (z - LAMP[2])) < 0:
                        r, g, b, glow = .9, .62, .30, .62
                elif m == 8:
                    r = g = b = .05
                elif m == 9:
                    r, g, b, glow = 1., .84, .52, 5.
                # the lamp
                lx, ly, lz = LAMP[0] - x, LAMP[1] - .07 - y, LAMP[2] - z
                ld = np.sqrt(lx * lx + ly * ly + lz * lz)
                lx, ly, lz = lx / ld, ly / ld, lz / ld
                dif = max(0., nx * lx + ny * ly + nz * lz)
                if m == 6:
                    dif = max(dif, .55 * max(0., -(nx * lx + ny * ly + nz * lz)))      # it shines through paper
                key = 0.
                if dif > 0:
                    o = world(x + nx * .01, y + ny * .01, z + nz * .01, F, o2)
                    st, ts, vis = .03, 0., 1.
                    ts = .012
                    for _ in range(60):
                        o = world(x + nx * .006 + lx * ts, y + ny * .006 + ly * ts, z + nz * .006 + lz * ts, F, o2)
                        if o < .0008:
                            vis = 0.
                            break
                        vis = min(vis, 11. * o / ts)
                        ts += max(o * .85, .006)
                        if ts > ld - .30:
                            break
                    cone = max(0., min(1., (ly + .16) / .30))          # the shade keeps it from everything above
                    key = dif * vis * (.12 + .88 * cone) * 2.0 / (.28 + ld * ld * 1.12)
                # the screen he is in: green, from where we stand, a little below
                gx, gy, gz = 0. - x, -.75 - y, .1 - z
                gd = np.sqrt(gx * gx + gy * gy + gz * gz)
                gx, gy, gz = gx / gd, gy / gd, gz / gd
                fil = max(0., nx * gx + ny * gy + nz * gz) * .62 / (.9 + gd * gd * .75)
                # how much of the open air it sees
                ao, w8 = 1., 1.
                for a in range(1, 5):
                    h_ = .022 * a * a * .6 + .01
                    ao -= w8 * max(0., h_ - world(x + nx * h_, y + ny * h_, z + nz * h_, F, o2)) / h_ * .30
                    w8 *= .8
                ao = max(.06, ao)
                sky = (.5 + .5 * ny) * .03 + .016
                hxx, hy, hz = lx - dx, ly - dy, lz - dz
                hn = np.sqrt(hxx * hxx + hy * hy + hz * hz)
                sp = gloss * max(0., (nx * hxx + ny * hy + nz * hz) / hn) ** 28 * key * 1.6
                c0 = r * (key * 1.00 + fil * .20 * ao + sky * .30 * ao + glow) + sp
                c1 = g * (key * .60 + fil * .68 * ao + sky * .80 * ao + glow * .82) + sp * .62
                c2 = b * (key * .25 + fil * .42 * ao + sky * .75 * ao + glow * .55) + sp * .28
                fog = 1 - np.exp(-(max(0., t - 1.2) * .27) ** 1.35)
            else:
                fog, t = 1., 17.
            # dust: petrol green, and warm where the lamp stands in it
            q = max(0., LAMP[0] * dx + (LAMP[1] - .1) * dy + LAMP[2] * dz)
            q = min(q, t)
            ex, ey, ez = LAMP[0] - dx * q, LAMP[1] - .1 - dy * q, LAMP[2] - dz * q
            near = ex * ex + ey * ey + ez * ez
            below = max(0., min(1., .5 + ey * 2.2))
            air = .0055 / (.02 + near) * (.12 + .88 * below) + .012 / (.4 + near) * below
            f0, f1, f2 = .0016, .0068, .0070
            img[j, i, 0] = c0 * (1 - fog) + f0 * fog + air * .95
            img[j, i, 1] = c1 * (1 - fog) + f1 * fog + air * .56
            img[j, i, 2] = c2 * (1 - fog) + f2 * fog + air * .22
    return img


def srgb(c):
    c = np.clip(c, 0, None)
    return np.where(c <= .0031308, c * 12.92, 1.055 * np.power(np.maximum(c, 1e-9), 1 / 2.4) - .055)


def tone(im, gain=1.0):
    c = im * gain
    c = c * (1 + c / 6.) / (1 + c)
    return np.clip(srgb(c), 0, 1).astype(np.float32)


# loose sheets in the air: middle x, y, width, height, lean, how light, bend
LOOSE = [(214, 96, 11, 14, .5, .55, 2), (268, 128, 9, 12, -.6, .42, -2), (232, 176, 10, 13, .25, .34, 2), (262, 214, 14, 18, -.35, .52, 3), (206, 238, 12, 15, .7, .38, -2), (246, 272, 9, 11, -.2, .30, 1),
         (190, 142, 8, 10, -.8, .34, 1), (290, 178, 9, 12, .9, .36, 2)]


def sheet_in_air(im, x, y, w, h, lean, light, bend):
    c, s = np.cos(lean), np.sin(lean)
    yy, xx = np.mgrid[:im.shape[0], :im.shape[1]].astype(np.float32) + .5
    u, v = (xx - x) * c + (yy - y) * s, -(xx - x) * s + (yy - y) * c
    u = u - bend * np.sin((v / h + .5) * np.pi)
    ins = (np.abs(u) < w / 2) & (np.abs(v) < h / 2)
    bar = (np.floor((v + h / 2) / 2.0).astype(int) % 2) == 0
    shade = light * (.72 + .5 * (v / h + .5) * (1 if bend > 0 else -1) + (.3 if bend < 0 else 0))
    col = np.where(bar[..., None], hx("#4c8a5c"), hx("#cfdcc0")) * np.clip(shade, .12, 1)[..., None]
    im[ins, :3] = col[ins]


def room():
    k = 4
    lit = render(480, 320, k, FALLS)
    im = tone(lit, .84)
    if VIEW:
        Image.fromarray((im * 255).astype(np.uint8)).resize((1440, 960), Image.LANCZOS).save(VIEW / "room_raw.png")
    im = shrink(np.dstack([im, np.ones(im.shape[:2], np.float32)]).astype(np.float32), 480, 320, .55)
    for q in LOOSE:
        sheet_in_air(im, *q)
    yy, xx = np.mgrid[:320, :480].astype(np.float32)
    calm = np.clip(1 - np.abs(xx - 240) / 74, 0, 1) * np.clip((yy - 90) / 60, 0, 1)          # quiet in the middle, where most of the cards come down
    im[..., :3] *= (1 - .30 * calm)[..., None]
    im[..., :3] *= (1 - .55 * np.clip((yy - 236) / 84, 0, 1))[..., None]                       # and dark towards the glass he stands on
    im[..., :3] *= (.80 + .20 * np.clip(np.hypot((xx - 240) / 330, (yy - 150) / 260) * -1.4 + 1.9, 0, 1))[..., None]
    im = snap(im, palette([im], 72), .30)
    im = tidy(im)
    leds = lights(im)
    save(im, "feed_log")
    (px.OUT / "feed_log.json").write_text(json.dumps({"type": "scene", "leds": leds}, separators=(",", ":")), encoding="utf-8")
    print("  mean light", round(float(im[..., :3].mean()), 3), " middle", round(float(im[60:300, 150:330, :3].mean()), 3), " lights", len(leds))
    if VIEW:
        px.view(px.OUT / "feed_log.png", VIEW / "room.png", 3)


def tidy(im):
    """Lone pixels that hardly differ from their neighbours join them."""
    rgb = np.round(im[..., :3] * 255).astype(np.int64)
    key = (rgb[..., 0] << 16) | (rgb[..., 1] << 8) | rgb[..., 2]
    lab, out = oklab(im[..., :3]), im.copy()
    P = lambda a, dy, dx: np.roll(a, (-dy, -dx), (0, 1))  # noqa: E731
    off = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]
    same = sum((P(key, *o) == key).astype(int) for o in off)
    n = [P(key, *o) for o in off]
    cnt = np.stack([sum((a == b).astype(int) for b in n) for a in n])
    best = cnt.argmax(0)
    for q, o in enumerate(off):
        m = (same < 2) & (best == q) & (cnt.max(0) >= 3) & (np.linalg.norm(P(lab, *o) - lab, axis=-1) < .05)
        out[m, :3] = P(im[..., :3], *o)[m]
    return out


def lights(im):
    """Little green lights on the posts: a humidity gauge every few metres. The engine puts one out now and then."""
    leds = []
    for side in (-1, 1):
        for b in range(1, 6):
            for s in (-1, 0, 1, 2):
                if h1(b * 3, s + 5, side + 4) < .45:
                    continue
                z, y = b * BAY, s * SHELF + .30
                x, yy = CX + side * (HALF - .004) * FOC / z, CY - y * FOC / z
                w, h = (3, 2) if z < 2.2 else ((2, 2) if z < 4 else (2, 1))
                x, yy = int(round(x - w / 2)), int(round(yy))
                dx, dy = (x + 1 - CX) / FOC, -(yy + .5 - CY) / FOC
                ln = np.sqrt(dx * dx + dy * dy + 1)
                out = np.zeros(4)
                march(0., 0., 0., dx / ln, dy / ln, 1 / ln, FALLS, 17., out)
                if 2 < x < 476 and 46 < yy < 280 and out[0] == 3:                                # only where the post can be seen
                    f = 1.0 if z < 4 else .72
                    im[yy:yy + h, x:x + w, :3] = hx("#7dffb0") * f
                    for dy, dx in ((-1, 0), (h, 0), (0, -1), (0, w)):
                        for q in range(w if dx == 0 else h):
                            Y, X = yy + dy + (q if dx else 0), x + dx + (0 if dx else q)
                            if 0 <= X < 480:
                                im[Y, X, :3] = im[Y, X, :3] * .6 + hx("#1f7a52") * .4 * f
                    leds.append([x, yy, w, h, "#7dffb0"])
    return leds


# ==== the pictures on the cards ======================================================================
# Each is a small solid, two units high, turned a little, lit from the upper left, then brought to 36 real pixels.
ICONS = {   # name: number, yaw, pitch, width and height of the view in units, height in px
    "lens": (1, .25, .15, 1.0, 36), "keys": (2, .35, .85, 1.0, 26), "ask": (3, .35, .1, 1.0, 36), "zero": (4, .35, .08, 1.0, 36), "one": (5, .4, .08, 1.0, 36), "plate": (6, .12, .1, 1.0, 24),
    "mug": (7, .25, .38, 1.0, 32), "eye": (8, .0, .0, 1.0, 28), "pile": (9, .6, .5, 1.0, 34), "stamp": (10, .4, .35, 1.0, 36), "slipper": (11, .45, .62, 1.0, 26), "hat": (12, .2, .1, 1.0, 36),
    "dish": (13, .75, -.12, 1.0, 36), "moon": (14, .0, .0, 1.0, 34), "robe": (15, .1, .0, 1.0, 36), "heart": (16, .25, .1, 1.0, 33), "bulb": (17, .0, .1, 1.0, 36), "radio": (18, .3, .15, 1.0, 34),
    "abacus": (19, .22, .12, 1.0, 34), "clock": (20, .22, .08, 1.0, 36), "foil": (21, .5, .45, 1.0, 30), "lock": (22, .4, .1, 1.0, 36), "duck": (23, -.35, .15, 1.0, 34), "binocs": (24, .35, -.5, 1.0, 32),
    "gavel": (25, .5, .4, 1.0, 34), "folder": (26, .22, .15, 1.0, 32)}


@nb.njit(cache=True)
def smin(a, b, k):
    h = max(k - abs(a - b), 0.) / k
    return min(a, b) - h * h * k * .25


@nb.njit(cache=True)
def sph(x, y, z, r):
    return np.sqrt(x * x + y * y + z * z) - r


@nb.njit(cache=True)
def ell(x, y, z, a, b, c):
    k0 = np.sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2)
    k1 = np.sqrt((x / a / a) ** 2 + (y / b / b) ** 2 + (z / c / c) ** 2) + 1e-9
    return k0 * (k0 - 1) / k1


@nb.njit(cache=True)
def cap(x, y, z, ax, ay, az, bx, by, bz, r):
    bx, by, bz = bx - ax, by - ay, bz - az
    x, y, z = x - ax, y - ay, z - az
    h = min(1., max(0., (x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz)))
    return np.sqrt((x - bx * h) ** 2 + (y - by * h) ** 2 + (z - bz * h) ** 2) - r


@nb.njit(cache=True)
def cyl(r2d, h, r, hh, k):                              # r2d: distance from the axis, h: along it
    a, b = r2d - r + k, abs(h) - hh + k
    return min(max(a, b), 0.) + np.sqrt(max(a, 0.) ** 2 + max(b, 0.) ** 2) - k


@nb.njit(cache=True)
def torus(x, y, z, R, r):                               # lies in the xy plane
    q = np.sqrt(x * x + y * y) - R
    return np.sqrt(q * q + z * z) - r


@nb.njit(cache=True)
def crumple(x, y, k, seed):
    """Foil: flat facets that meet in sharp creases. Height, about -1..1."""
    tot, amp = 0., 1.
    for o in range(3):
        u, v = x * k, y * k
        a, b = np.floor(u), np.floor(v)
        d1, h1_ = 9., 0.
        w = 0.
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                cx, cy = a + i + h1(a + i, b + j, seed + o), b + j + h1(a + i, b + j, seed + 50 + o)
                gx, gy = h1(a + i, b + j, seed + 90 + o) - .5, h1(a + i, b + j, seed + 130 + o) - .5
                d = (u - cx) ** 2 + (v - cy) ** 2
                if d < d1:
                    d1, h1_ = d, (u - cx) * gx + (v - cy) * gy + (h1(a + i, b + j, seed + 170 + o) - .5) * .5
        tot += amp * h1_
        amp *= .5
        k *= 2.1
    return tot


@nb.njit(cache=True)
def creases(x, y, seed):
    """Foil that was crumpled and smoothed out again: straight folds in every direction. Height, about -1..1."""
    tot = 0.
    for i in range(9):
        a, k = h1(i, seed, 1) * 3.1416, (.55 + h1(i, seed, 2) * 1.5) * (1 + i * .16)
        u, v = x * np.cos(a) + y * np.sin(a), -x * np.sin(a) + y * np.cos(a)
        band = np.floor(v * (.5 + .5 * h1(i, seed, 3)) + h1(i, seed, 4) * 9)
        u += (tri(v * .43 + i * .3) - .5) * .5
        tot += (tri(u * k + h1(i, seed, 5)) - .5) / (k + .7) * (.65 + .35 * tri(v * .37 + band * 0. + i))
    return tot


@nb.njit(cache=True)
def put(out, d, best, m, u, v):
    if d < best:
        out[0], out[1], out[2] = m, u, v
        return d
    return best


@nb.njit(cache=True)
def plate2(x, y, z, a, b):                              # a rounded plate standing in the xy plane
    qx, qy = abs(x) - a + .09, abs(y) - b + .09
    d2 = np.sqrt(max(qx, 0.) ** 2 + max(qy, 0.) ** 2) + min(max(qx, qy), 0.) - .09
    return d2


@nb.njit(cache=True)
def icon(n, x, y, z, out):
    d = 9.
    if n == 1:                                          # a magnifying glass
        X, Y = x + .24, y - .26
        d = put(out, torus(X, Y, z, .56, .085), d, 2, 0, 0)
        d = put(out, ell(X, Y, z, .54, .54, .10), d, 1, X, Y)
        d = put(out, cap(x, y, z, .24, -.24, 0, .36, -.36, 0, .10), d, 3, 0, 0)
        d = put(out, cap(x, y, z, .40, -.40, 0, .80, -.82, 0, .13), d, 4, (x - y), 0)
    elif n == 2:                                        # a keyboard
        d = put(out, box(x, y, z, 1.18, .10, .62, .06), d, 5, 0, 0)
        for r in range(4):
            zz = z + .40 - r * .265
            if r == 3 and abs(x) < .56:
                d = put(out, box(x, y - .15, zz, .50, .07, .10, .04), d, 6, 9, r)
                continue
            k = np.floor((x + .02 * r) / .235 + .5)
            for q in (k - 1, k, k + 1):
                if abs(q) > 4.4 or r == 3 and abs(q) < 3:
                    continue
                red = 7 if (r == 0 and q == -4) else 6
                d = put(out, box(x + .02 * r - q * .235, y - .15, zz, .095, .07, .10, .035), d, red, q, r)
    elif n == 3:                                        # a question mark
        Y = y - .42
        q = np.sqrt(x * x + Y * Y) - .42
        if x < -.02 and Y < .02:
            q = min(np.sqrt((x + .42) ** 2 + Y * Y), 9.)
        else:
            q = abs(q)
        if x < 0 and Y < 0:
            q = min(q, np.sqrt(x * x + (Y + .42) ** 2))
        s = max(abs(x) - .0, max(y - .0, -.36 - y))
        s = np.sqrt(x * x + max(0., max(y - .0, -.34 - y)) ** 2)
        q = min(q, s)
        e = np.sqrt(max(q - .10, 0.) ** 2 + max(abs(z) - .10, 0.) ** 2) - .07
        d = put(out, e, d, 8, 0, 0)
        d = put(out, sph(x, y + .80, z, .185), d, 8, 0, 0)
    elif n == 4:                                        # nought
        Y = max(abs(y) - .38, 0.)
        q = abs(np.sqrt((x * 1.0) ** 2 + Y * Y) - .42)
        d = put(out, np.sqrt(max(q - .10, 0.) ** 2 + max(abs(z) - .12, 0.) ** 2) - .08, d, 8, 0, 0)
    elif n == 5:                                        # one
        q = min(np.sqrt(x * x + max(abs(y) - .74, 0.) ** 2), np.sqrt((max(abs(x) - .30, 0.)) ** 2 + (y + .78) ** 2))
        h = min(1., max(0., ((x + .34) * .34 + (y - .42) * .32) / (.34 * .34 + .32 * .32)))
        q = min(q, np.sqrt((x + .34 - .34 * h) ** 2 + (y - .42 - .32 * h) ** 2))
        d = put(out, np.sqrt(max(q - .10, 0.) ** 2 + max(abs(z) - .12, 0.) ** 2) - .08, d, 8, 0, 0)
    elif n == 6:                                        # a plate with nothing on it
        p = plate2(x, y, z, 1.45, .78)
        rim = .035 * (1 if -.13 < p < -.05 else 0)
        em = 0.
        for q in range(6):
            cx = -.95 + q * .38 + (.0 if q < 3 else .0)
            if q != 3 and abs(x - cx) < .12 and abs(y + .10) < .30:
                em = .03
        d = put(out, max(p, abs(z) - .05 - rim - em) * .8, d, 9, x, y)
    elif n == 7:                                        # a mug
        r = np.sqrt((x + .12) ** 2 + z * z)
        body = cyl(r, y + .12, .62, .74, .06)
        body = max(body, -cyl(r, y - .20, .53, .60, .04))
        d = put(out, body, d, 10, x, y)
        d = put(out, cyl(r, y - .34, .54, .10, .01), d, 11, r, 0)
        d = put(out, max(torus((x - .52) * 1.0, y + .12, z, .34, .085), -(r - .58)), d, 10, x, y)
    elif n == 8:                                        # an eye that does not blink
        ball = sph(x, y, z, .80)
        d = put(out, ball, d, 12, x, y)
        Y = abs(y)
        lid = max(sph(x, y, z, .90), -(Y - .54 + x * x * .62))
        lid = max(lid, -.45 - z)
        d = put(out, lid * .8, d, 13, x, y)
    elif n == 9:                                        # a pile of printouts, folded
        off = .035 * abs(((y * 6.2) % 1.) * 2 - 1)
        d = put(out, box(x, y + .12, z, .82 - off, .46, .62, .01) * .8, d, 14, x, y)
        t = tri(x * .9 + .3)
        d = put(out, box(x - .05, y - .40 - .16 * t, z, .80, .012, .60, .005) * .7, d, 15, x, z)
    elif n == 10:                                       # a rubber stamp
        d = put(out, box(x, y + .62, z, .66, .13, .44, .05), d, 4, x * 2, 0)
        d = put(out, box(x, y + .82, z, .62, .08, .40, .02), d, 16, 0, 0)
        r = np.sqrt(x * x + z * z)
        q = smin(cyl(r, y + .30, .15, .32, .05), sph(x, (y - .36) * .92, z, .40), .22)
        d = put(out, q * .85, d, 17, 0, y)
    elif n == 11:                                       # a slipper
        w = .40 + .10 * np.cos((x + .3) * 1.6)
        q = np.sqrt((max(abs(x) - .78, 0.)) ** 2 + z * z) - w
        d = put(out, max(q, abs(y + .50) - .10) * .9, d, 18, 0, 0)
        d = put(out, max(q + .04, abs(y + .39) - .02) * .9, d, 47, 0, 0)
        up = max(ell(x + .52, y + .46, z, .80, .60, .56), -(y + .42))
        up = max(up, x - .06 - z * z * .5 + (y + .42) * .5)
        up = max(up, -ell(x + .40, y + .50, z, .72, .50, .44)) if x > -.3 else up
        d = put(out, up * .7, d, 19, x, z)
        d = put(out, abs(np.sqrt((x + .02 - z * z * .4 + (y + .42) * .42) ** 2 + min(0., 0.) ** 2)) + max(0., abs(ell(x + .52, y + .46, z, .80, .60, .56)) - .05) - .05, d, 20, 0, 0)
        d = put(out, sph(x + .62, y - .16, z, .17) + .03 * np.sin(x * 40) * np.sin(y * 40) * np.sin(z * 40), d, 20, 0, 0)
    elif n == 12:                                       # the hat
        bend = .16 * max(0., y + .1) ** 2
        X = x - bend
        r = np.sqrt(X * X + z * z)
        an = np.arctan2(z, X)
        c = crumple(an * 1.1, y * 1.2, 1.7, 7) * .09
        t = (1.0 - y) / 1.9
        q = max((r - .05 - .70 * t ** 1.15 - c) * .62, max(y - .98, -.80 - y))
        d = put(out, q, d, 21, an, y)
        rim = np.sqrt((r - .80 - c) ** 2 + ((y + .80 + .05 * np.sin(an * 5)) * 1.6) ** 2) - .13
        d = put(out, rim * .6, d, 21, an, y)
    elif n == 13:                                       # a dish on its foot
        Y, Z = (y - .22) * .92 - z * .39, (y - .22) * .39 + z * .92
        r = np.sqrt(x * x + Y * Y)
        sh = Z - .34 * r * r + .30
        q = max(abs(sh) - .035, r - .84) * .72
        d = put(out, q, d, 22, r, 0)
        d = put(out, sph(x, Y, Z - .38, .10), d, 3, 0, 0)
        for a in range(3):
            an = a * 2.094 + 1.57
            d = put(out, cap(x, Y, Z, .78 * np.cos(an), .78 * np.sin(an), -.08, 0, 0, .38, .026), d, 2, 0, 0)
        d = put(out, cap(x, y, z, 0, .1, -.32, 0, -.86, -.30, .075), d, 2, 0, 0)
        d = put(out, box(x, y + .90, z + .25, .40, .06, .32, .03), d, 2, 0, 0)
    elif n == 14:                                       # the moon
        q = sph(x, y, z, .95)
        for a, b, r in ((-.35, .35, .22), (.25, .05, .16), (-.10, -.42, .26), (.42, .50, .13), (-.62, -.12, .12), (.45, -.45, .17), (.05, .68, .10)):
            dd = np.sqrt((x - a) ** 2 + (y - b) ** 2)
            if z > 0:
                q += .05 * max(0., 1 - (dd / r) ** 2) - .03 * np.exp(-((dd - r) / .035) ** 2)
        d = put(out, q * .85, d, 23, x, y)
    elif n == 15:                                       # his bathrobe
        w = .40 + .16 * max(0., .35 - y) + .02 * np.sin(x * 16) * max(0., -y)
        body = box(x, y + .08, z, w, .88, .15 + .02 * np.sin(x * 14), .12)
        d = put(out, body * .8, d, 24, x, y)
        s = -1 if x < 0 else 1
        d = put(out, cap(abs(x), y, z, .34, .66, 0, .70, -.18, .02, .17), d, 24, 5, y)
        d = put(out, torus(abs(x) - .73, (y + .27) * 1., z, .02, .165), d, 25, 0, 0)
        for q in (-1, 1):
            d = put(out, cap(x, y, z, q * .24, .86, .10, -.02 + q * .02, .02, .19, .075), d, 25, 0, 0)
        d = put(out, box(x, y + .10, z, w + .025, .07, .185, .04), d, 26, 0, 0)
        d = put(out, cap(x, y, z, .08, -.12, .20, .16, -.62, .19, .05), d, 26, 0, 0)
        d = put(out, cap(x, y, z, .03, -.12, .20, -.05, -.50, .19, .05), d, 26, 0, 0)
    elif n == 16:                                       # a heart
        X, Y, Z = abs(x) * .98, y * .98 + .10, z
        yy = Y - X * np.sqrt(max(0., (1.72 - X) / 1.9)) * .78
        q = np.sqrt(X * X + yy * yy + Z * Z * 2.2) - .80
        d = put(out, q * .55, d, 27, x, y)
    elif n == 17:                                       # a bulb
        r = np.sqrt(x * x + z * z)
        g = smin(sph(x, y - .30, z, .62), cyl(r, y + .36, .27, .22, .05), .30)
        d = put(out, g, d, 28, x, y)
        d = put(out, cyl(r, y + .72, .27 + .025 * np.sin(y * 42), .17, .04) * .8, d, 3, 0, 0)
        d = put(out, cyl(r, y + .93, .13, .07, .03), d, 5, 0, 0)
    elif n == 18:                                       # a small radio that hums
        d = put(out, box(x, y + .28, z, .96, .60, .28, .10), d, 29, 0, 0)
        r = np.sqrt((x + .40) ** 2 + (y + .28) ** 2)
        d = put(out, max(max(r - .40, z - .31), -z), d, 30, x + .40, y + .28)
        d = put(out, box(x - .46, y + .04, z - .27, .32, .13, .04, .02), d, 31, x, 0)
        d = put(out, cyl(np.sqrt((x - .46) ** 2 + (y + .54) ** 2), z - .30, .15, .08, .03), d, 3, 0, 0)
        d = put(out, cap(x, y, z, .74, .30, -.1, .42, .96, -.1, .030), d, 2, 0, 0)
        d = put(out, sph(x - .42, y - .96, z + .1, .055), d, 7, 0, 0)
    elif n == 19:                                       # an abacus: he counts
        q = max(plate2(x, y, z, .98, .92), -(plate2(x, y, z, .82, .76)))
        d = put(out, max(q, abs(z) - .10), d, 4, x + y, 0)
        for r in range(4):
            Y = y - .54 + r * .36
            d = put(out, cyl(np.sqrt(Y * Y + z * z), x, .024, .86, .01), d, 2, 0, 0)
            for k in range(5):
                left = (2, 4, 1, 3)[r]
                X = x + (.70 - k * .17 if k < left else -.70 + (4 - k) * .17)
                d = put(out, ell(X, Y, z, .082, .155, .155), d, 32 + r, 0, 0)
    elif n == 20:                                       # an alarm clock
        r = np.sqrt(x * x + (y + .10) ** 2)
        d = put(out, cyl(r, z, .70, .20, .07), d, 7, 0, 0)
        d = put(out, cyl(r, z - .20, .58, .025, .01), d, 36, x, y + .10)
        for q in (-1, 1):
            X, Y = x - q * .46, y - .66
            d = put(out, max(sph(X, Y, z, .27), -((X * q * .5 + Y * .86))), d, 3, 0, 0)
            d = put(out, cap(x, y, z, q * .42, -.62, 0, q * .60, -.92, 0, .075), d, 2, 0, 0)
        d = put(out, cap(x, y, z, 0, .60, 0, 0, .84, 0, .04), d, 2, 0, 0)
        d = put(out, box(x, y - .88, z, .10, .07, .07, .03), d, 2, 0, 0)
    elif n == 21:                                       # a roll of foil
        r = np.sqrt((y - .25) ** 2 + z * z)
        d = put(out, max(cyl(r, x, .36, 1.02, .02), -(r - .13)), d, 37, x, np.arctan2(z, y - .25))
        d = put(out, max(cyl(r, x, .15, 1.06, .01), -(r - .115)), d, 38, 0, 0)
        c = crumple(x, z, 1.4, 3) * .10
        d = put(out, max(abs(y + .12 + .20 * max(0., z - .2) - c) - .012, max(abs(x) - .98 + c, max(-z, z - 1.25))) * .5, d, 21, x, z)
        d = put(out, max(max(abs(r - .36) - .012, abs(x) - .98), max(-z, y - .25)), d, 21, x, z)
    elif n == 22:                                       # a padlock
        d = put(out, box(x, y + .38, z, .66, .54, .26, .10), d, 3, 0, 0)
        d = put(out, max(torus(x, max(y - .32, 0.), z, .42, .11), -.1 - y), d, 2, 0, 0)
        kh = min(np.sqrt(x * x + (y + .28) ** 2) - .12, max(abs(x) - .05, max(y + .28, -.62 - y)))
        d = put(out, max(kh, abs(z - .26) - .02), d, 39, 0, 0)
    elif n == 23:                                       # a rubber duck
        b = smin(ell(x - .10, y + .42, z, .92, .52, .60), ell(x - .78, y + .12, z, .34, .34, .32), .30)
        b = smin(b, sph(x + .38, y - .42, z, .47), .22)
        d = put(out, b * .9, d, 40, 0, 0)
        d = put(out, ell(x + .90, y - .32, z, .30, .11, .20), d, 41, 0, y)
        d = put(out, sph(x + .60, y - .55, abs(z) - .30, .085), d, 39, 0, 0)
        d = put(out, ell(x - .16, y + .30, abs(z) - .56, .46, .26, .13), d, 40, 0, 0)
    elif n == 24:                                       # binoculars
        for q in (-1, 1):
            X = x - q * .46
            r = np.sqrt(X * X + z * z)
            d = put(out, cyl(r, y + .35, .42, .50, .05), d, 5, 0, 0)
            d = put(out, cyl(r, y - .40, .29, .40, .05), d, 5, 0, 0)
            d = put(out, cyl(r, y - .82, .34, .10, .04), d, 39, 0, 0)
            d = put(out, cyl(r, y + .82, .45, .07, .02), d, 2, 0, 0)
            d = put(out, cyl(r, y + .86, .37, .06, .02), d, 1, X, z)
        d = put(out, cap(x, y, z, 0, .35, 0, 0, -.30, 0, .13), d, 2, 0, 0)
        d = put(out, box(x, y + .05, z, .40, .09, .10, .04), d, 5, 0, 0)
    elif n == 25:                                       # a gavel: because she said so
        X, Y = x * .77 + y * .64, -x * .64 + y * .77
        d = put(out, cyl(np.sqrt((Y - .30) ** 2 + z * z), X, .30, .52, .05), d, 17, X, Y)
        for q in (-1, 1):
            d = put(out, cyl(np.sqrt((Y - .30) ** 2 + z * z), X - q * .34, .325, .05, .02), d, 3, 0, 0)
        d = put(out, cap(X, Y, z, 0, .20, 0, 0, -.92, 0, .085), d, 17, X, Y)
        d = put(out, sph(X, Y + .95, z, .13), d, 17, X, Y)
    elif n == 26:                                       # a case file
        d = put(out, max(box(x, y + .06, z + .08, .98, .72, .03, .02), -9.), d, 42, x, y)
        d = put(out, box(x + .52, y - .72, z + .08, .36, .16, .03, .03), d, 42, x, y)
        d = put(out, box(x - .04, y - .06, z - .02, .84, .68, .03, .01), d, 43, x, y)
        s = (y + .72) * .16
        d = put(out, box(x, y + .16, z - .10 - s, .98, .62, .025, .02) * .95, d, 42, x, y)
        d = put(out, box(x - .10, y + .12, z - .13 - s, .42, .17, .02, .01) * .95, d, 44, x - .10, y + .12)
    elif n >= 90:                                       # his plate, in foil. One corner has come open
        p = plate2(x, y, z, 1.62, .86)
        em = 0.
        if n == 91 or True:
            for q in range(7):
                cx = -1.17 + q * .39
                if q != 3 and abs(x - cx) < .13 and abs(y + .08) < .32:
                    em = .035
        d = put(out, max(p, abs(z) - .05 - em - (.035 if -.13 < p < -.05 else 0.)) * .8, d, 9, x, y)
        c = creases(x + 3, y + 3, 5) * 1.5
        tear = (x - 1.06) * .60 + (y - .34) * .80 + .07 * np.sin(x * 13) + .045 * np.sin(y * 31 + 1) + c * .05       # > 0: open
        near = max(0., 1 - abs(tear) / .20)             # towards the tear the foil lifts and curls back
        press = em * .9 * (1 if tear < -.1 else 0)      # what is stamped into the plate shows through
        q = max(max(p - .05 - c * .05, abs(z) - max(.115 + press, .17 + c * .14 + press * .5) - .10 * near * near), tear)
        d = put(out, q * .5, d, 46, x, y)
        t = .06 + .02 * np.sin(x * 9 + y * 5)
        rr = np.sqrt((tear + t) ** 2 + (z - .32 - c * .1) ** 2)
        d = put(out, max(abs(rr - t) - .014, p - .02) * .55, d, 46, x, y)
    return d


COL = np.zeros((50, 5))                                # what each stuff looks like: colour, gloss, how much it mirrors


def stuff(i, col, gloss=.2, mirror=0.):
    COL[i, :3] = np.power(hx(col), 2.2)
    COL[i, 3:] = gloss, mirror


for _i, _q in {1: ("#a9d8d2", 1.0, .35), 2: ("#aab4b8", .8, .5), 3: ("#d9a441", .9, .45), 4: ("#9a6236", .4), 5: ("#3a4246", .5), 6: ("#d9dccb", .3), 7: ("#cf3b36", .6), 8: ("#e9e6d2", .5), 9: ("#dfe6e6", .5, .1),
               10: ("#e8e4d6", .7), 11: ("#3a1f12", .9), 12: ("#efeee4", .9), 13: ("#5f8f76", .3), 14: ("#e6e8d6", .1), 15: ("#e6e8d6", .1), 16: ("#c23a3a", .2), 17: ("#b0703a", .7), 18: ("#e6dcc4", .1), 19: ("#6b86c9", .1),
               20: ("#f0ead8", .0), 21: ("#cfd6da", 1.0, .9), 22: ("#d6dad4", .6, .15), 23: ("#e9e2bd", .05), 24: ("#4f74bd", .08), 25: ("#86a6de", .08), 26: ("#cf4a4a", .1), 27: ("#ea3f63", 1.), 28: ("#ffe07a", 1.),
               29: ("#c9563f", .5), 30: ("#3b3331", .2), 31: ("#ffd98a", .3), 32: ("#d14b45", .8), 33: ("#e0b23c", .8), 34: ("#4c9a63", .8), 35: ("#4d7fc4", .8), 36: ("#f1eedd", .4), 37: ("#c4ccd1", 1., .8), 38: ("#b98a58", .1),
               39: ("#15181b", .8), 40: ("#f2c033", .7), 41: ("#e8772e", .6), 42: ("#d2a861", .15), 43: ("#eef0e2", .1), 44: ("#eef0e2", .1), 45: ("#b9c2c7", 1., .8), 46: ("#e4eaee", 1.0, .62), 47: ("#f0ead8", .0)}.items():
    stuff(_i, *_q)


@nb.njit(cache=True)
def paint(m, u, v, c):
    """Marks on the stuff: grain, a pupil, the green bars."""
    if m == 4 or m == 17:
        k = .86 + .14 * np.sin(u * 9 + np.sin(v * 7) * 1.2)
        c *= k
    elif m == 9:
        if v > .46:
            c[0], c[1], c[2] = .16, .30, .62
        elif v > .30:
            t = (v - .30) / .16
            c[0], c[1], c[2] = .74 * (1 - t) + .16 * t, .80 * (1 - t) + .30 * t, .82 * (1 - t) + .62 * t
        if (abs(abs(u) - .92) < .09 and abs(v - .60) < .07) or (abs(abs(u) - .92) < .09 and abs(v + .62) < .06):
            c *= .12
        if abs(v + .09) < .31:
            for q in range(7):
                cx = -1.17 + q * .39
                cx2 = -.95 + q * .38
                if q != 3 and (abs(u - cx) < .10):
                    c[0], c[1], c[2] = .05, .09, .22
                    break
    elif m == 10:
        if -.62 < v < -.42:
            c[0], c[1], c[2] = .14, .42, .26
    elif m == 12:
        r = np.sqrt(u * u + v * v)
        if r < .13:
            c[0] = c[1] = c[2] = .008
        elif r < .34:
            k = .75 + .35 * np.sin(np.arctan2(v, u) * 13) + (.5 if r < .2 else 0.)
            c[0], c[1], c[2] = .10 * k, .48 * k, .22 * k
        elif r < .38:
            c[0], c[1], c[2] = .03, .12, .07
        elif r > .60 and h1(np.floor(np.arctan2(v, u) * 7), 2, 5) > .6 and abs(np.sin(np.arctan2(v, u) * 21 + r * 9)) < .22:
            c[0], c[1], c[2] = .70, .20, .18
    elif m == 14:
        if (v * 6.2) % 1. > .82 or (v * 6.2) % 1. < .06:
            c *= .42
    elif m == 15:
        if np.floor((v + 2) / .15) % 2 == 0:
            c[0], c[1], c[2] = .22, .58, .32
        elif abs(u) < .6 and h1(np.floor(u * 16), np.floor((v + 2) / .15), 2) > .4:
            c *= .55
        if abs(u) > .70 and (v * 7) % 1. < .45:
            c *= .15
    elif m == 19:
        if (u * 4.2) % 1. < .16 or (v * 4.2) % 1. < .16:
            c[0], c[1], c[2] = c[0] * .55, c[1] * .5, c[2] * .62
    elif m == 24:
        if u < 4 and abs(u) < .02 and v < -.15:
            c *= .4
    elif m == 28:
        r = np.sqrt(u * u + (v - .30) ** 2)
        if abs(abs(u) - .13) < .025 and -.35 < v < .25 or abs(v - .25 - .05 * np.sin(u * 60)) < .03 and abs(u) < .15:
            c[0], c[1], c[2] = .95, .42, .06
        else:
            c *= .75 + .5 * max(0., 1 - r * 1.3)
    elif m == 30:
        r = np.sqrt(u * u + v * v)
        c *= 2.6 if (r * 9) % 1. < .42 else .6
    elif m == 31:
        if abs(u - .52) < .02:
            c[0], c[1], c[2] = .7, .05, .04
        elif (u * 16) % 1. < .22:
            c *= .3
    elif m == 36:
        r, a = np.sqrt(u * u + v * v), np.arctan2(u, v)
        if (abs(u) < .03 and 0 < v < .42) or (abs(v) < .03 and 0 < u < .29) or r < .06:         # three o'clock
            c[0] = c[1] = c[2] = .02
        elif r > .44 and r < .53 and abs(((a / 1.5708) + .5) % 1. - .5) < .09:
            c[0] = c[1] = c[2] = .05
    elif m == 41:
        if abs(v - .32) < .018:
            c *= .4
    elif m == 44:
        if abs(u) < .34 and (abs(v - .06) < .025 or abs(v + .04) < .025 and u < .1):
            c *= .2


@nb.njit(cache=True)
def env(x, y, z):
    """A room for shiny things to stand in: a window, a dark floor, a green screen."""
    v = .10 + .35 * max(0., y)
    if y > .25 and abs(x + .45) < .34:
        v += 1.5
    if y > .05 and .35 < x < .52:
        v += .7
    if y < -.15:
        v *= .45
    return v


@nb.njit(parallel=True, cache=True)
def shoot(n, W, H, k, sx, sy, yaw, pit, C):
    """sx, sy: half the width and height of the view in units."""
    img = np.zeros((H * k, W * k, 4))
    cy, s_, cp, sp = np.cos(yaw), np.sin(yaw), np.cos(pit), np.sin(pit)

    for j in nb.prange(H * k):
        out, o2, g, c = np.zeros(4), np.zeros(4), np.zeros(3), np.zeros(3)

        def at(X, Y, Z):
            Y, Z = Y * cp + Z * sp, -Y * sp + Z * cp
            return X * cy - Z * s_, Y, X * s_ + Z * cy
        for i in range(W * k):
            X, Y, t, hit = ((i + .5) / (W * k) * 2 - 1) * sx, (1 - (j + .5) / (H * k) * 2) * sy, 3.2, False
            for _ in range(130):
                a, b, e = at(X, Y, t)
                q = icon(n, a, b, e, out)
                if q < .0025:
                    hit = True
                    break
                t -= q * .8
                if t < -3.2:
                    break
            if not hit:
                continue
            m = int(out[0])
            E = .006
            for q in range(3):
                a, b, e = at(X + (E if q == 0 else 0), Y + (E if q == 1 else 0), t + (E if q == 2 else 0))
                p1 = icon(n, a, b, e, o2)
                a, b, e = at(X - (E if q == 0 else 0), Y - (E if q == 1 else 0), t - (E if q == 2 else 0))
                g[q] = p1 - icon(n, a, b, e, o2)
            L = np.sqrt(g[0] ** 2 + g[1] ** 2 + g[2] ** 2) + 1e-12
            nx, ny, nz = g[0] / L, g[1] / L, g[2] / L
            c[0], c[1], c[2] = C[m, 0], C[m, 1], C[m, 2]
            paint(m, out[1], out[2], c)
            lx, ly, lz = -.50, .66, .56
            dif = max(0., nx * lx + ny * ly + nz * lz)
            ts, vis = .04, 1.
            for _ in range(34):
                a, b, e = at(X + nx * .02 + lx * ts, Y + ny * .02 + ly * ts, t + nz * .02 + lz * ts)
                o = icon(n, a, b, e, o2)
                if o < .002:
                    vis = 0.
                    break
                vis = min(vis, 8 * o / ts)
                ts += max(.02, o * .8)
                if ts > 2.4:
                    break
            ao, w8 = 1., 1.
            for q in range(1, 5):
                h = .055 * q
                a, b, e = at(X + nx * h, Y + ny * h, t + nz * h)
                ao -= w8 * max(0., h - icon(n, a, b, e, o2)) / h * .28
                w8 *= .8
            ao = max(.15, ao)
            rz = 2 * nz * nz - 1
            rx, ry = 2 * nz * nx, 2 * nz * ny
            spec = C[m, 3] * max(0., rx * lx + ry * ly + rz * lz) ** 26 * (.3 + .7 * vis)
            amb = (.20 + .13 * ny) * ao
            rim = max(0., 1 - nz) ** 3 * .30 * max(0., nx * .8 + .2) * ao
            f = dif * vis * 1.18 + amb
            mi = C[m, 4]
            e = env(rx, ry, rz) * (.35 + .65 * ao)
            if m == 46:                                 # creased foil: each facet picks up another part of the room
                w = .5 + .5 * np.sin(rx * 5.2 + ry * 6.4 + .8)
                e = (.10 + .56 * w * w + .25 * max(0., ry) + (.62 if rx * -.5 + ry * .7 > .50 else 0.)) * (.4 + .6 * ao) * (.75 + .25 * vis)
            for q in range(3):
                img[j, i, q] = c[q] * (f * (1 - mi) + mi * e) + spec * .9 + rim * (.4, .8, .6)[q]
            if m == 28:
                for q in range(3):
                    img[j, i, q] = max(img[j, i, q], c[q] * .95)
            img[j, i, 3] = 1.
    return img


def picture(n, yaw, pit, W, H, sx, sy, colours=18, k=7, thr=.5, gain=1.12):
    """One solid, brought to W x H real pixels, cut to its outline."""
    a = shoot(n, W, H, k, sx, sy, yaw, pit, COL)
    im = np.dstack([tone_icon(a[..., :3] * gain), a[..., 3]]).astype(np.float32)
    im = shrink(im, W, H, .7)
    im = hard_alpha(im, thr)
    im = snap(im, palette([im], colours), 0.0)
    im = hard_alpha(im, .5)
    im = px.outline(im, "14100f")
    a = im[..., 3] > .5
    ys, xs = np.where(a)
    return im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def tone_icon(c):
    c = np.clip(c, 0, None)
    return np.clip(srgb(np.where(c < .75, c, .75 + (c - .75) / (1 + (c - .75) * 2.2))), 0, 1)


def steam(im):
    """Two threads of it over the mug."""
    h, w = im.shape[:2]
    out = np.zeros((h + 5, w, 4), np.float32)
    out[5:] = im
    for x0, ph in ((w * .30, 0.), (w * .50, 1.7)):
        for y in range(0, 11):
            x = int(round(x0 + np.sin(y * .8 + ph) * 1.5))
            if out[y, x, 3] < .5 or y > 5:
                out[y, x, :3], out[y, x, 3] = hx("#dfe8dc" if y > 3 else "#a9b8ac"), 1
    return out


def icons():
    old = Image.open(px.OUT / "thumbs_ep4.png").convert("RGBA")
    meta = json.loads((px.OUT / "thumbs_ep4.json").read_text())["parts"]
    parts = {}
    for name in ("grin_big", "flag", "flag_s", "grin", "cat", "soup"):                                  # shared with episode 4
        x, y, w, h, ax, ay = meta[name]
        parts[name] = (np.asarray(old.crop((x, y, x + w, y + h)), np.float32) / 255., ax, ay)
    big = picture(91, .10, .10, 236, 132, 1.86, 1.86 * 132 / 236, 40, 4, gain=1.0)
    parts["plate_big"] = (big, big.shape[1] // 2, big.shape[0] // 2)
    mid = picture(91, .10, .10, 90, 50, 1.86, 1.86 * 50 / 90, 26, 6, gain=1.0)
    parts["plate_foil"] = (mid, mid.shape[1] // 2, mid.shape[0] // 2)
    for name, (n, yaw, pit, _, hh) in ICONS.items():
        view = 1.35 if n in (2,) else (1.62 if n == 6 else 1.30)
        side = 72
        im = picture(n, yaw, pit, side, side, view * 1.0, view * 1.0, k=6)                          # first a look at how large it comes out
        ph, pw = im.shape[0] - 2, im.shape[1] - 2
        s = min((hh - 2) / ph, 36 / pw)
        q = max(8, int(round(side * s)))
        im = picture(n, yaw, pit, q, q, view, view, k=max(6, 260 // q))
        if name == "mug":
            im = steam(im)
        parts[name] = (im, im.shape[1] // 2, im.shape[0] // 2)
    # one sheet, shelf by shelf
    order = ["grin_big", "plate_big", "plate_foil", "flag", "flag_s", "grin", "cat", "soup"] + sorted(ICONS)
    W, x, y, row, pos = 400, 0, 0, 0, {}
    for n in order:
        h, w = parts[n][0].shape[:2]
        if x + w > W:
            x, y, row = 0, y + row + 1, 0
        pos[n] = (x, y)
        x, row = x + w + 1, max(row, h)
    out = np.zeros((y + row, W, 4), np.float32)
    J = {}
    for n in order:
        im, ax, ay = parts[n]
        h, w = im.shape[:2]
        a, b = pos[n]
        out[b:b + h, a:a + w] = im
        J[n] = [a, b, w, h, int(ax), int(ay)]
    save(out, "thumbs_ep10", {"type": "parts", "parts": J})
    if VIEW:
        px.view(px.OUT / "thumbs_ep10.png", VIEW / "icons.png", 3, "5a5a6e")


if __name__ == "__main__":
    todo = [a for a in sys.argv[1:] if a in ("room", "icons")] or ["room", "icons"]
    if "room" in todo:
        room()
    if "icons" in todo:
        icons()
