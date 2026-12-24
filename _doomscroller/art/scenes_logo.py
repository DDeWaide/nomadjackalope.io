#!/usr/bin/env python3
"""logo and logo_small: the painted wordmark shrunk to true pixels, with torn scan slices.
In a slice the letters slip sideways and the red and the cyan part of the light come apart."""
import numpy as np
from scipy import ndimage

import scenes_lib as L
import pixelize as px


def slip(im, y0, y1, dx, split):
    """Shift rows y0..y1 by dx px and pull red to the left, green and blue to the right by `split`."""
    out = im.copy()
    band = np.roll(im[y0:y1], dx, axis=1)
    r, gb = np.roll(band, -split, axis=1), np.roll(band, split, axis=1)
    a = np.maximum(np.maximum(band[..., 3], r[..., 3]), gb[..., 3])
    out[y0:y1, :, 0] = r[..., 0] * r[..., 3]
    out[y0:y1, :, 1:3] = gb[..., 1:3] * gb[..., 3:]
    out[y0:y1, :, 3] = a
    return out


RED, CYAN, INK = [(255, 59, 78), (95, 227, 255), (11, 10, 20)]


def make(name, w, slices, n, pad):
    im = px.trim(L.raw("logo_a"), 0.5)
    h = round(im.shape[0] * w / im.shape[1])
    im = px.hard_alpha(px.shrink(im, w, h, 0.5), 0.5)
    im = np.pad(im, ((0, 0), (pad, pad), (0, 0)))
    pal = px.palette([im], n)
    for s in slices:
        im = slip(im, *s)
    r, g = im[..., 0], im[..., 1:3].mean(-1)
    a = im[..., 3] > 0.5
    fr, fc = a & (r > 0.5) & (g < 0.28), a & (g > 0.5) & (r < 0.35)       # light that lost its other half
    for y0, y1, _, _ in slices:
        fr[y0:y1] |= a[y0:y1] & (r[y0:y1] - g[y0:y1] > 0.4)
        fc[y0:y1] |= a[y0:y1] & (g[y0:y1] - r[y0:y1] > 0.3)
    rows = np.zeros(len(im), bool)
    for y0, y1, _, _ in slices:
        rows[y0:y1] = True
    im = px.snap(im, pal, 0)
    for m, c in ((fr, RED), (fc, CYAN)):
        im[m & rows[:, None], :3] = np.array(c) / 255
    # drop crumbs that came loose at the sides
    lab, k = ndimage.label(a, np.ones((3, 3)))
    size = ndimage.sum(a, lab, range(1, k + 1))
    a &= np.isin(lab, 1 + np.flatnonzero(size > 60))
    im[..., 3] = a
    im[..., :3] = np.where(im[..., :3].max(-1, keepdims=True) < 0.10, np.array(INK) / 255, im[..., :3]) * a[..., None]
    k = w / 1427                                         # his eye, for blinking and glancing about
    def r(x0, y0, x1, y1):
        return [round((x0 - 8) * k + pad), round((y0 - 57) * k), round((x1 - x0) * k), round((y1 - y0) * k)]
    return L.save(im.astype(np.float32), name, {"type": "scene", "rects": {"eye": r(281, 126, 371, 318), "pupil": r(296, 188, 350, 244)}})


if __name__ == "__main__":
    make("logo", 328, [(18, 21, 3, 2), (21, 22, 6, 2), (44, 48, -3, 2), (66, 67, 4, 1)], 30, 4)
    make("logo_small", 196, [(11, 13, 2, 1), (26, 28, -2, 1)], 22, 2)
