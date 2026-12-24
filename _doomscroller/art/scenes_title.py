#!/usr/bin/env python3
"""scene_title: the basement at 3 a.m. The painting sits 20 px lower in the frame than it was painted, on the
same 3:1 pixel grid, and its ceiling is continued upwards. That leaves the upper third to the logo."""
import numpy as np

import scenes_lib as L

S, OX, OY = 1.0, 0.0, 60.0        # scale and offset of the painting inside a 1440x960 frame (keep OY a multiple of 3)
VX, VY = 700.0, 575.0             # where the ceiling joists meet, to continue them upwards
SW, SH = 1440, 960


def place(X, Y):
    """Final px -> painting px. Above the painting the ceiling joists are continued."""
    x, y = (X * 3 - OX) / S, (Y * 3 - OY) / S
    up = np.minimum(y, 0)
    yy = np.where(y < 0, 14 - np.abs((-up) % 28 - 14), y)
    x = np.where(y < 0, VX + (x - VX) * (VY - yy) / (VY - up), x)
    return np.clip(x, 0, SW - 1), yy


def at(x, y):
    """Painting px -> final px."""
    return (x * S + OX) / 3, (y * S + OY) / 3


def box(x0, y0, x1, y1):
    a, b = at(x0, y0), at(x1, y1)
    return [a[0], a[1], b[0] - a[0], b[1] - a[1]]


def build():
    im = L.remap(L.raw("title_a"), place)
    X, Y = L.grid()
    im = L.sharpen(im, 0.5)

    # the string on the wall is the game's own colour: bring it back up to string red
    wall = L.ramp(X, 40, 62) * (1 - L.ramp(X, 306, 330)) * L.ramp(Y, 90, 98) * (1 - L.ramp(Y, 186, 200))
    face = L.ramp(X, 196, 206) * (1 - L.ramp(X, 244, 252)) * L.ramp(Y, 122, 132)
    im = L.boost(im, 0.42, width=0.55, chroma=0.045, light=1.5, sat=1.7, mask=wall * (1 - face), top=0.62)

    # corners and ceiling sink away; the bottom strip is calm for one line of text
    k = 1 - 0.55 * (1 - L.ramp(Y, 6, 92))
    k = k * (1 - 0.35 * (1 - L.ramp(X, 0, 14))) * (1 - 0.40 * L.ramp(X, 452, 480))
    k = k * (1 - 0.40 * L.ramp(Y, 284, 310))
    k = k * (1 + 0.28 * np.clip(1 - np.hypot((X - 180) / 150, (Y - 142) / 62), 0, 1))       # the evidence reads
    im = L.mul(im, k)

    im = L.curve(im, black=0.018, gamma=0.97, sat=1.08)
    # the man, his desk and the screen keep their own colours
    focus = (X > 118) & (X < 340) & (Y > 122) & (Y < 284)
    im = L.finish_focus(im, focus, n=60, n_focus=72, dither=0.18)
    ink = "#0b0a14"
    im = L.dots(im, [(232, 162, ink), (233, 162, ink), (232, 163, ink), (233, 163, ink), (232, 164, "#9ff8e6")])      # his pupil
    gap = box(1220, 288, 1336, 300)
    L.save_scene(im, "scene_title", {
        "logo": [72, 4, 336, 80],
        "prompt": [60, 287, 360, 26],
        "screen": box(757, 370, 850, 527),
        "window": box(45, 163, 197, 284),
        "door": gap, "gap": gap, "door_leaf": box(1220, 116, 1342, 288),     # door = the lit gap; door_leaf = the whole door
        "mug": box(857, 533, 911, 578), "lamp": box(1098, 391, 1146, 522), "radio": box(992, 430, 1094, 503),
        "hat": box(621, 317, 723, 414), "eye": [229, 160, 6, 6],
    }, quads={"screen": [at(766, 382), at(849, 371), at(844, 519), at(757, 526)]})
    return im


if __name__ == "__main__":
    build()
