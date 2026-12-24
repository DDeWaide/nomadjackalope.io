#!/usr/bin/env python3
"""scene_basement and scene_basement_mom: one painting with two halves (door shut, door open).

The painter drew the door lower and everything a few pixels to the left in the open version. Here both are
brought to one geometry, so the engine can cut from one to the other and only the light, the door and Mom change:
- open version: pulled into register with scenes_basement_flow.npy (a coarse grid of sideways shifts, measured
  once with optical flow; --measure makes it again and needs OpenCV); door and stairs get one plain shift.
- shut version: the door is drawn down to the open door's sill and the upper steps are moved to match."""
import sys

import numpy as np

import scenes_lib as L
import pixelize as px

FLOW = L.HERE / "scenes_basement_flow.npy"
STEP = 14
X, Y = L.grid()


def measure(a, b):
    import cv2

    def edge(im):
        g = np.log1p(cv2.GaussianBlur((im[..., :3] @ np.array([0.3, 0.59, 0.11], np.float32)) * 255, (0, 0), 1.6))
        m = cv2.magnitude(cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1))
        return np.clip(m / (cv2.GaussianBlur(m, (0, 0), 40) + 0.15) * 70, 0, 255).astype(np.uint8)
    ea, eb = edge(a), edge(b)
    h, w = ea.shape
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    dis.setFinestScale(1); dis.setPatchSize(16); dis.setPatchStride(4); dis.setVariationalRefinementIterations(10)
    f0 = np.zeros((h, w, 2), np.float32)
    f0[..., 0] = -3 - 15 * np.linspace(0, 1, w)[None, :]
    f = dis.calc(ea, eb, f0)
    c = cv2.GaussianBlur((ea.astype(np.float32) / 255) ** 1.5, (0, 0), 6) + 1e-3
    fx = cv2.GaussianBlur(cv2.medianBlur(f[..., 0], 5) * c, (0, 0), 9) / cv2.GaussianBlur(c, (0, 0), 9)
    np.save(FLOW, fx[::STEP, ::STEP].astype(np.float16))


def shift(x, y):
    """Sideways shift from the shut painting to the open one at painting position x, y."""
    g = np.load(FLOW).astype(np.float32)
    gx, gy = np.clip(x / STEP, 0, g.shape[1] - 1.001), np.clip(y / STEP, 0, g.shape[0] - 1.001)
    i, j = gx.astype(int), gy.astype(int)
    u, v = gx - i, gy - j
    room = (g[j, i] * (1 - u) + g[j, i + 1] * u) * (1 - v) + (g[j + 1, i] * (1 - u) + g[j + 1, i + 1] * u) * v
    stairs = np.interp(x, [1300, 1690, 1815], [-22, -22, -3])
    edge = np.interp(y, [0, 470, 560, 760, 790, 885, 890, 1280], [1236, 1236, 1441, 1441, 1511, 1511, 1602, 1602])
    k = L.ramp(x, edge - 8, edge + 8)
    return room * (1 - k) + stairs * k


def shut_door(a):
    """Redraw the shut version's door, sill and upper steps on the open version's lines."""
    h, w = a.shape[:2]
    out = a.copy()
    rows = np.interp(np.arange(h), [0, 430, 454, 512, 562, 563, 633, h], [0, 311, 335, 408, 481, 552, 633, h]).round().astype(int)
    rail = np.interp(np.arange(h), [0, 190, 335, 480, 625, 705], [1378, 1378, 1380, 1446, 1516, 1551]).astype(int)
    for y in range(0, 633):
        x0, x1 = rail[y], 1742 if y < 454 else 1810
        out[y, x0:x1] = a[rows[y], x0:x1]
    # the knob keeps its shape
    out[150:232, 1645:1688] = out[60:142, 1645:1688]
    out[170:214, 1645:1688] = a[118:162, 1645:1688]
    # head of the door frame, which the shut painting cuts off
    case = a[60:260, 1417:1433].mean((0, 1))
    out[0:12, 1416:1712] = case * 0.95
    out[12:15, 1437:1690] = case * 1.7
    out[15:19, 1437:1690] *= 0.35
    out[..., 3] = 1
    return out


def build():
    a, b = L.halves(L.raw("duo_basement_a"))
    if "--measure" in sys.argv or not FLOW.exists():
        measure(a, b)
    a = shut_door(a)
    kx, ky = a.shape[1] / 480, a.shape[0] / 320
    shut = L.sharpen(L.remap(a, lambda x, y: (x * kx, y * ky), ss=8), 0.45)
    door = L.sharpen(L.remap(b, lambda x, y: (x * kx + shift(x * kx, y * ky), y * ky), ss=8), 0.45)

    # string back to string red; the lowest quarter stays calm for dialogue
    wall = (1 - L.ramp(X, 286, 306)) * (1 - L.ramp(Y, 150, 190))
    man = L.ramp(X, 112, 124) * (1 - L.ramp(X, 184, 190)) * L.ramp(Y, 92, 100)
    calm = 1 - 0.55 * L.ramp(Y, 236, 262)
    out = []
    for im, g in ((shut, 0.90), (door, 0.95)):
        im = L.boost(im, 0.42, width=0.5, chroma=0.045, light=1.45, sat=1.5, mask=wall * (1 - man), top=0.60)
        im = L.curve(L.mul(im, calm), black=0.018, gamma=g, sat=1.06)
        out.append(im)
    # one shared set of colours, so nothing flickers but the light
    focus = (X > 30) & (X < 316) & (Y > 90) & (Y < 262)
    m = [px.palette([np.dstack([i[..., :3], f.astype(np.float32)]) for i in out], n) for f, n in ((focus, 84), (~focus, 92))]
    done = []
    for im in out:
        front = px.snap(im, m[0], 0)
        back = L.tidy(px.snap(im, np.concatenate([m[1], m[0]]), 0.15))
        pic = np.where(focus[..., None], front, back).astype(np.float32)
        ink = "#0b0a14"
        done.append(L.dots(pic, [(170, 146, ink), (171, 146, ink), (170, 147, ink), (171, 147, ink), (170, 148, ink), (171, 148, ink)]))   # his pupil

    def r(x0, y0, x1, y1):
        return [x0 / kx, y0 / ky, (x1 - x0) / kx, (y1 - y0) / ky]
    rects = {"text": [12, 252, 456, 60], "screen": r(812, 492, 975, 782), "door": r(1442, 16, 1677, 452), "door_leaf": r(1442, 16, 1677, 452),
             "gap": r(1443, 435, 1676, 454), "mug": r(995, 805, 1096, 892), "lamp": r(1356, 560, 1437, 750), "radio": r(1205, 630, 1351, 748),
             "hat": r(516, 371, 728, 557), "eye": r(650, 568, 692, 615)}
    quad = {"screen": [(828 / kx, 520 / ky), (977 / kx, 492 / ky), (959 / kx, 781 / ky), (812 / kx, 777 / ky)]}
    L.save_scene(done[0], "scene_basement", rects, quad)
    rects = {k: v for k, v in rects.items() if k != "gap"}
    rects["door_leaf"] = r(1677, 0, 1790, 446)
    rects["mom"] = r(1467, 84, 1677, 454)
    L.save_scene(done[1], "scene_basement_mom", rects, quad)


if __name__ == "__main__":
    build()
