"""Levels 1-5 of the Türk, Kürt, Irak, İran and Emevî seats (conventions in levels_common.py)."""
import math

from kingdoms import _crag  # first: kingdoms pulls in citadels and realms in the order they need
from citadels import _dome_on_drum, _finial, _fountain, _lawn, _pool, _window_ring
from common import TAU, col, polar
from cultures import (A_CREAM, A_CREAM2, A_GOLD, A_GREEN, A_RED, DIRT, GLOW, I_BLUE, I_MUD, I_MUD2, I_TURQ, K_BAND,
                      K_EARTH, K_GREEN, K_HONEY, K_HONEY2, K_ROCK, Q_BLUE, Q_BRICK, Q_BRICK2, Q_GREEN, Q_PALE, T_CREAM,
                      T_LEAD, T_RED, T_STONE, T_STONE2, T_TILE, WATER, WHITE, _banded, _kurd_tower, arch, cloth,
                      curtain, pad, panel, shade, shoe, shoe_ablaq, slits)
from levels_common import (banner_pole, door_flap, fire, jar, rope, round_wall_tent, rug, sheep, sheet, woodpile)
from parts import DARK, GOLD, WOOD, WOOD_DARK, column, cypress, door, merlons, palm, stairs, window

FELT = col("#e6dcc4")
TILE_ROOF = col("#a8543a")


# =========================================================================
# TÜRK: yurt - timber-framed bey's house - beylik tower - Seljuk fortress - kiosk court
# =========================================================================

def _yurt(b, x, z, r, wall_h, band, y=0.08):
    b.cyl(x, y, z, r, wall_h, FELT, seg=18, r_top=r * 0.98)
    b.cyl(x, y + wall_h * 0.62, z, r * 1.015, wall_h * 0.16, band, seg=18)
    b.cyl(x, y + wall_h * 0.12, z, r * 1.012, 0.04, WOOD_DARK, seg=18)
    b.dome(x, y + wall_h, z, r * 1.05, r * 0.55, shade(FELT, 0.95), seg=18, rings=6, mat="paint")
    b.cyl(x, y + wall_h + r * 0.53, z, r * 0.2, 0.1, WOOD_DARK, seg=10)
    b.cone(x, y + wall_h + r * 0.62, z, r * 0.2, r * 0.2, band, seg=10, smooth=False)
    for k in range(10):
        px, pz = polar(k * 36 + 18, r * 1.06)
        b.limb((x + px, y + wall_h + 0.02, z + pz), (x + px * 0.2, y + wall_h + r * 0.58, z + pz * 0.2), 0.012, 0.012,
               band, seg=3)
    # the red door in its wooden frame
    b.box(x, y, z + r, r * 0.52, wall_h * 0.98, 0.07, WOOD)
    b.box(x, y, z + r + 0.04, r * 0.38, wall_h * 0.84, 0.03, T_RED)
    b.box(x, y + wall_h * 0.42, z + r + 0.062, r * 0.3, 0.03, 0.01, GOLD, mat="metal")


def _tug(b, x, z, h=2.0, y=0.08):
    """The horse-tail standard."""
    b.cyl(x, y, z, 0.028, h, WOOD_DARK, seg=6)
    for k in range(9):
        a = k / 9 * TAU
        b.limb((x, y + h - 0.02, z), (x + math.sin(a) * 0.13, y + h - 0.46, z + math.cos(a) * 0.13), 0.045, 0.008,
               T_RED if k % 2 else WHITE, seg=4)
    b.ball(x, y + h + 0.06, z, 0.07, 0.07, 0.07, GOLD, seg=8, rings=5, mat="metal")


def turk_1(b):
    pad(b, 3.2, 3.0, DIRT)
    _yurt(b, -0.1, -0.25, 1.05, 0.72, T_RED)
    rug(b, -0.1, 1.15, 0.85, 0.55, T_RED, T_CREAM)
    _tug(b, 1.15, 0.45, 1.9)
    fire(b, -1.1, 0.9)
    jar(b, 0.75, 0.75)
    woodpile(b, 1.25, -0.55, ry=35)
    cloth(b, -0.1, 1.45, -0.25, T_RED, 0.55)


def turk_2(b):
    pad(b, 3.7, 3.5, DIRT)
    y = 0.08
    b.box(0, y, -0.45, 2.3, 0.85, 1.45, T_STONE2)
    for k in (-0.78, 0.78):
        window(b, k, y + 0.28, 0.285, w=0.2, h=0.32, frame=WOOD_DARK)
    door(b, 0, y, 0.29, w=0.42, h=0.68, frame=WOOD_DARK)
    # the upper floor juts out over the lower one (the cumba)
    y1 = y + 0.85
    b.box(0, y1, -0.4, 2.6, 0.09, 1.75, WOOD_DARK)
    b.box(0, y1 + 0.09, -0.4, 2.5, 0.92, 1.65, T_CREAM)
    for k in range(7):
        b.box(-1.23 + k * 0.41, y1 + 0.09, 0.43, 0.07, 0.92, 0.05, WOOD_DARK)
    for k in range(6):
        px = -1.02 + k * 0.41
        b.box(px, y1 + 0.3, 0.435, 0.22, 0.42, 0.03, WOOD_DARK)
        b.box(px, y1 + 0.34, 0.455, 0.16, 0.34, 0.01, GLOW, mat="glow")
        b.box(px, y1 + 0.34, 0.465, 0.025, 0.34, 0.008, WOOD_DARK)
    for side in (-1, 1):
        b.limb((side * 1.1, y1 - 0.4, 0.28), (side * 1.18, y1, 0.42), 0.035, 0.035, WOOD_DARK, seg=5)
    b.hip_roof(0, y1 + 1.01, -0.4, 2.55, 0.66, 1.7, TILE_ROOF, ridge=0.55, eave=0.2)
    b.box(0.75, y1 + 1.2, -0.7, 0.18, 0.62, 0.18, T_STONE)
    # courtyard wall and gate
    for side in (-1, 1):
        curtain(b, (side * 0.45, 1.45), (side * 1.7, 1.45), y, 0.4, T_STONE, T_STONE2, thick=0.17, crenel=False)
        curtain(b, (side * 1.7, 1.45), (side * 1.7, -1.0), y, 0.4, T_STONE, T_STONE2, thick=0.17, crenel=False)
        b.box(side * 0.45, y, 1.45, 0.16, 0.72, 0.2, WOOD)
    b.gable(0, y + 0.72, 1.45, 1.18, 0.28, 0.42, TILE_ROOF)
    _tug(b, -1.3, 0.95, 1.7)
    jar(b, 1.3, 0.9)
    jar(b, 1.1, 1.1, s=0.75)
    cloth(b, 0, y1 + 1.6, -0.4, T_RED, 0.6)


def turk_3(b):
    pad(b, 4.2, 4.0, DIRT)
    y = 0.08
    for side in (-1, 1):
        curtain(b, (side * 0.55, 1.75), (side * 1.9, 1.75), y, 0.72, T_STONE, T_STONE2, thick=0.22, size=0.11)
        curtain(b, (side * 1.9, 1.75), (side * 1.9, -1.7), y, 0.72, T_STONE, T_STONE2, thick=0.22, size=0.11)
        b.cyl(side * 1.9, y, 1.75, 0.3, 1.05, T_STONE, seg=8, smooth=False)
        b.cone(side * 1.9, y + 1.05, 1.75, 0.36, 0.55, T_LEAD, seg=8, smooth=False)
    curtain(b, (-1.9, -1.7), (1.9, -1.7), y, 0.72, T_STONE, T_STONE2, thick=0.22, size=0.11)
    b.box(0, y, 1.75, 1.15, 1.15, 0.34, T_STONE2)
    arch(b, 0, y, 1.93, 0.6, 0.86, T_CREAM, pointed=0.6)
    arch(b, 0, y, 1.95, 0.42, 0.7, DARK, pointed=0.6)
    merlons(b, 0, y + 1.15, 1.86, 1.15, T_STONE, size=0.11, h=0.14)
    # the bey's tower with its timber top
    b.box(-0.45, y, -0.45, 1.45, 2.1, 1.45, T_STONE, taper=0.93)
    for wy in (0.55, 1.35):
        window(b, -0.45, y + wy, 0.245 - wy * 0.03, w=0.2, h=0.36, frame=T_STONE2)
    b.box(-0.45, y + 2.1, -0.45, 1.66, 0.09, 1.66, WOOD_DARK)
    b.box(-0.45, y + 2.19, -0.45, 1.5, 0.66, 1.5, T_CREAM)
    for k in range(4):
        b.box(-1.0 + k * 0.367, y + 2.3, 0.31, 0.2, 0.38, 0.02, GLOW, mat="glow")
    b.hip_roof(-0.45, y + 2.85, -0.45, 1.6, 0.85, 1.6, TILE_ROOF, ridge=0.1, eave=0.18)
    cloth(b, -0.45, y + 3.6, -0.45, T_RED, 0.75)
    # a small tomb with its pointed cap, and the stable
    b.cyl(1.15, y, -0.9, 0.44, 0.86, T_STONE, seg=8, smooth=False, ry=22.5)
    b.cyl(1.15, y + 0.86, -0.9, 0.5, 0.09, T_TILE, seg=8, smooth=False, ry=22.5, mat="glaze")
    b.cone(1.15, y + 0.95, -0.9, 0.5, 0.82, T_LEAD, seg=8, smooth=False)
    _finial(b, 1.15, y + 1.76, -0.9, 0.5)
    b.box(1.25, y, 0.6, 0.8, 0.58, 0.9, T_STONE2)
    b.gable(1.25, y + 0.58, 0.6, 0.95, 0.34, 1.02, TILE_ROOF, ry=90)
    _tug(b, 0.55, 1.2, 1.8)


def turk_4(b):
    pad(b, 5.2, 4.8, T_STONE2)
    y = 0.14
    b.box(0, 0.06, 0, 4.9, 0.1, 4.5, T_STONE2)
    a, d = 2.2, 1.95
    for p0, p1 in (((a, d), (a, -d)), ((a, -d), (-a, -d)), ((-a, -d), (-a, d)), ((-a, d), (-0.75, d)),
                   ((0.75, d), (a, d))):
        curtain(b, p0, p1, y, 0.95, T_STONE, T_STONE2, thick=0.3, size=0.13)
    for x, z in ((-a, d), (a, d), (-a, -d), (a, -d), (-a, 0), (a, 0), (0, -d)):
        r = 0.36 if x and z else 0.27
        b.cyl(x, y, z, r, 1.35, T_STONE, seg=12)
        b.cyl(x, y + 1.35, z, r * 1.14, 0.1, T_STONE2, seg=12)
        b.cone(x, y + 1.45, z, r * 1.1, r * 1.6, T_LEAD, seg=12)
    # the great carved portal
    b.box(0, y, d, 1.5, 2.15, 0.5, T_STONE)
    b.box(0, y + 2.15, d, 1.64, 0.14, 0.6, T_STONE2)
    for w, h, c, dz in ((1.28, 1.98, T_TILE, 0.26), (1.1, 1.82, T_CREAM, 0.28), (0.86, 1.56, T_STONE2, 0.3),
                        (0.66, 1.3, T_CREAM, 0.32), (0.46, 0.96, DARK, 0.34)):
        arch(b, 0, y, d + dz, w, h, c, pointed=0.65, steps=8)
    for side in (-1, 1):
        column(b, side * 0.66, d + 0.3, 1.9, T_STONE2, y=y, r=0.07, capital=T_TILE)
    # the arcaded hall and its two tombs
    b.box(0, y, -0.9, 2.3, 1.25, 1.35, T_CREAM)
    b.box(0, y + 1.25, -0.9, 2.45, 0.1, 1.5, T_STONE2)
    for k in range(5):
        arch(b, -0.86 + k * 0.43, y, -0.215, 0.32, 0.86, T_TILE, pointed=0.6)
        arch(b, -0.86 + k * 0.43, y, -0.2, 0.22, 0.74, DARK, pointed=0.6)
    _dome_on_drum(b, 0, y + 1.35, -0.9, 0.62, 0.45, 0.72, T_STONE, T_LEAD, rim=T_TILE, windows=8, seg=16)
    for side in (-1, 1):
        x = side * 1.45
        b.box(x, y, -0.5, 0.72, 0.6, 0.72, T_STONE2, taper=0.93)
        b.cyl(x, y + 0.6, -0.5, 0.36, 0.95, T_STONE, seg=8, smooth=False, ry=22.5)
        b.cyl(x, y + 1.55, -0.5, 0.43, 0.09, T_TILE, seg=8, smooth=False, ry=22.5, mat="glaze")
        b.cone(x, y + 1.64, -0.5, 0.42, 0.86, T_TILE, seg=8, smooth=False, mat="glaze")
        _finial(b, x, y + 2.48, -0.5, 0.5)
    _fountain(b, 0, y, 0.7, 0.34, T_STONE)
    for side in (-1, 1):
        cloth(b, side * a, y + 1.95, d, T_RED, 0.6)


def turk_5(b):
    pad(b, 5.9, 5.4, T_STONE2)
    y = 0.3
    b.box(0, 0.06, -0.1, 5.6, 0.26, 5.0, T_STONE, taper=0.97)
    stairs(b, 0, 2.75, 0, 1.2, y - 0.06, 0.4, T_STONE2, y=0.06, steps=3)
    for side in (-1, 1):
        curtain(b, (side * 0.7, 2.15), (side * 2.6, 2.15), y, 0.68, T_STONE, T_STONE2, thick=0.24, size=0.11)
        # the gate kiosks
        b.cyl(side * 0.66, y, 2.15, 0.3, 1.55, T_CREAM, seg=8, smooth=False, ry=22.5)
        b.cone(side * 0.66, y + 1.55, 2.15, 0.4, 0.8, T_LEAD, seg=8, smooth=False)
        _finial(b, side * 0.66, y + 2.32, 2.15, 0.55)
        # arcaded wings under rows of small domes
        x = side * 2.1
        b.box(x, y, -0.2, 1.05, 1.0, 3.0, T_CREAM)
        b.box(x, y + 1.0, -0.2, 1.16, 0.09, 3.1, T_STONE2)
        for k in range(4):
            z = -1.35 + k * 0.76
            b.dome(x, y + 1.09, z, 0.33, 0.34, T_LEAD, seg=12, rings=5)
            arch(b, x - side * 0.535, y, z, 0.42, 0.76, DARK, ry=90, pointed=0.6)
        _lawn(b, side * 0.95, y + 0.01, 0.9, 0.9, 1.3, edge=T_CREAM, flowers=12)
        cypress(b, side * 1.35, 1.75, y=y, s=0.7)
    b.box(0, y, 2.15, 1.0, 1.25, 0.42, T_STONE)
    b.box(0, y + 1.25, 2.15, 1.1, 0.1, 0.5, T_TILE, mat="glaze")
    arch(b, 0, y, 2.37, 0.68, 1.04, T_TILE, pointed=0.6)
    arch(b, 0, y, 2.39, 0.5, 0.88, DARK, pointed=0.6)
    # the World-Seeing Pavilion: a tall kiosk tower, and the hall beside it
    x, z = -0.55, -1.35
    b.box(x, y, z, 1.45, 0.75, 1.45, T_STONE2, taper=0.94)
    b.box(x, y + 0.75, z, 1.05, 1.9, 1.05, T_STONE, taper=0.95)
    for wy in (1.05, 1.95):
        window(b, x, y + wy, z + 0.525 - wy * 0.012, w=0.22, h=0.42, frame=T_TILE)
    b.box(x, y + 2.65, z, 1.6, 0.12, 1.6, WOOD_DARK)
    b.box(x, y + 2.77, z, 1.32, 0.82, 1.32, T_CREAM)
    for k in range(3):
        arch(b, x - 0.4 + k * 0.4, y + 2.85, z + 0.665, 0.3, 0.6, T_TILE, pointed=0.6)
        arch(b, x - 0.4 + k * 0.4, y + 2.89, z + 0.68, 0.2, 0.48, GLOW, pointed=0.6, mat="glow")
    b.box(x, y + 3.59, z, 1.75, 0.07, 1.75, GOLD, mat="metal")
    b.hip_roof(x, y + 3.66, z, 1.5, 0.75, 1.5, T_LEAD, ridge=0.2, eave=0.14)
    _finial(b, x, y + 4.38, z, 0.8)
    cloth(b, x, y + 4.6, z, T_RED, 0.55)
    b.box(0.85, y, -1.35, 1.35, 1.35, 1.35, T_CREAM)
    b.box(0.85, y + 1.35, -1.35, 1.48, 0.1, 1.48, T_TILE, mat="glaze")
    for k in (-0.38, 0.0, 0.38):
        arch(b, 0.85 + k, y + 0.3, -0.665, 0.28, 0.72, T_STONE2, pointed=0.6)
        arch(b, 0.85 + k, y + 0.34, -0.65, 0.18, 0.6, GLOW, pointed=0.6, mat="glow")
    _dome_on_drum(b, 0.85, y + 1.45, -1.35, 0.6, 0.4, 0.72, T_CREAM, T_LEAD, rim=T_TILE, windows=8, seg=16)
    _fountain(b, 0, y, 0.75, 0.46, T_STONE)


# =========================================================================
# KÜRT: black goat-hair tent - stone village house - mountain tower - rock castle - towered emirate palace
# =========================================================================

K_HAIR, K_HAIR2 = col("#2c2a29"), col("#3b3734")
K_REED = col("#c9a563")
K_DRY, K_DRY2 = col("#b09a7c"), col("#8f7c63")


def _black_tent(b, x, z, w, depth, peak, y=0.08, ry=0.0):
    """The reşmal: a long low roof of woven goat hair sagging between its poles, open to the front."""
    with b.at(x, y, z, ry):
        n = 8
        xs = [-w / 2 + i * w / n for i in range(n + 1)]
        high = [peak if i % 2 else peak * 0.82 for i in range(n + 1)]
        high[0] = high[n] = peak * 0.58
        front = [(xs[i], high[i] * 0.74, depth / 2) for i in range(n + 1)]
        ridge = [(xs[i], high[i], -depth * 0.04) for i in range(n + 1)]
        back = [(xs[i], peak * 0.3, -depth / 2) for i in range(n + 1)]
        for i in range(n):
            color = K_HAIR if i % 2 else K_HAIR2
            for a, c in ((front, ridge), (ridge, back)):
                sheet(b, [a[i], a[i + 1], c[i + 1], c[i]], color)
        # reed screens behind and at the ends
        b.box(0, 0, -depth / 2 + 0.03, w * 0.98, peak * 0.34, 0.03, K_REED)
        for side in (-1, 1):
            b.box(side * (w / 2 - 0.03), 0, -depth * 0.16, 0.03, peak * 0.44, depth * 0.62, K_REED)
        for k in range(22):
            b.box(-w * 0.47 + k * w * 0.94 / 21, 0.01, -depth / 2 + 0.05, 0.014, peak * 0.32, 0.01, WOOD_DARK)
        for i in range(0, n + 1, 2):
            b.cyl(xs[i], 0, depth / 2 - 0.02, 0.028, high[i] * 0.74, WOOD, seg=5)
            rope(b, (xs[i], high[i] * 0.74, depth / 2), (xs[i] * 1.08, 0.0, depth / 2 + 0.55))
        for side in (-1, 1):
            rope(b, (side * w / 2, peak * 0.56, 0.0), (side * (w / 2 + 0.45), 0.0, 0.0))
        # bedding rolls along the back
        for k, c in enumerate(("#c23b35", "#e3b447", "#2f7d52", "#c23b35", "#8a4a86")):
            b.limb((-w * 0.32 + k * w * 0.16, 0.12, -depth * 0.3), (-w * 0.2 + k * w * 0.16, 0.12, -depth * 0.3), 0.1, 0.1,
                   col(c), seg=8)
        rug(b, -w * 0.15, depth * 0.12, w * 0.45, depth * 0.45, col("#a92f2c"), col("#e3b447"), y=0.005)


def kurdistan_1(b):
    pad(b, 3.3, 3.1, col("#97a056"))
    _black_tent(b, -0.1, -0.45, 2.5, 1.45, 1.05)
    fire(b, 0.55, 0.85)
    jar(b, 1.15, 0.45)
    jar(b, 1.3, 0.65, s=0.75)
    for x, z, a in ((-1.15, 0.8, 60), (-1.45, 0.45, 140), (-0.75, 1.15, 20)):
        sheep(b, x, z, a)
    banner_pole(b, 1.35, -0.6, 1.8, K_GREEN, s=0.75)


def _dry_house(b, x, y, z, w, h, d, color):
    """Dry-stone walls under a flat earth roof whose beam ends stick out."""
    b.box(x, y, z, w, h, d, color, taper=0.97)
    for row in range(int(h / 0.2)):
        for k in range(int(w / 0.34)):
            if (row * 3 + k) % 4 == 0:
                b.box(x - w / 2 + 0.2 + k * 0.34, y + 0.06 + row * 0.2, z + d / 2 - 0.015, 0.26, 0.13, 0.05, K_DRY2)
    for k in range(int(w / 0.26)):
        px = x - w / 2 + 0.16 + k * 0.26
        b.limb((px, y + h - 0.07, z + d / 2 - 0.1), (px, y + h - 0.07, z + d / 2 + 0.14), 0.032, 0.032, WOOD_DARK, seg=5)
    b.box(x, y + h, z, w + 0.1, 0.1, d + 0.1, col("#9a7a52"))
    b.box(x, y + h + 0.1, z, w - 0.06, 0.03, d - 0.06, col("#ad8c60"))


def kurdistan_2(b):
    pad(b, 3.8, 3.6, col("#97a056"))
    y = 0.08
    _dry_house(b, -0.25, y, -0.35, 2.3, 1.0, 1.55, K_DRY)
    door(b, -0.55, y, 0.43, w=0.4, h=0.68, frame=WOOD)
    for k in (0.15, 0.6):
        window(b, k, y + 0.34, 0.43, w=0.18, h=0.3, frame=WOOD)
    _dry_house(b, -0.65, y + 1.13, -0.6, 1.3, 0.75, 1.0, col("#bca687"))
    for k in (-0.95, -0.35):
        window(b, k, y + 1.35, -0.095, w=0.18, h=0.3, frame=WOOD)
    _dry_house(b, 1.35, y, 0.1, 0.95, 0.72, 1.1, K_DRY2)
    stairs(b, 0.82, 1.05, 0, 0.34, 1.05, 0.62, K_DRY2, y=y, steps=6)
    # the clay oven and the drying rack
    b.dome(-1.35, y, 0.95, 0.3, 0.32, col("#b5704a"), seg=12, rings=5, mat="paint")
    b.box(-1.35, y + 0.02, 1.21, 0.16, 0.14, 0.08, DARK)
    for k, c in enumerate(("#c23b35", "#2f7d52", "#e3b447")):
        b.box(-0.55 + k * 0.3 + 0.55, y + 0.62, 1.55, 0.22, 0.32, 0.02, col(c))
    for side in (-1, 1):
        b.cyl(0.3 + side * 0.55, y, 1.55, 0.028, 1.0, WOOD, seg=5)
    b.limb((-0.25, y + 0.95, 1.55), (0.85, y + 0.95, 1.55), 0.016, 0.016, WOOD, seg=4)
    woodpile(b, 1.45, 1.2, ry=90)
    jar(b, -0.95, 1.3)
    banner_pole(b, -1.55, -1.1, 2.3, K_GREEN)


def kurdistan_3(b):
    pad(b, 4.2, 4.0, col("#97a056"))
    _crag(b, -0.35, -0.55, 1.15, 1.05, K_ROCK, y=0.0, seg=11)
    for x, z, r, h in ((-1.55, 0.35, 0.45, 0.5), (0.75, -1.2, 0.55, 0.65), (1.5, -0.3, 0.38, 0.42)):
        _crag(b, x, z, r, h, K_ROCK, y=0.0, seg=8)
    y = 1.0
    # the tall tapering tower with its timber gallery
    b.box(-0.35, y, -0.55, 1.2, 2.3, 1.2, K_DRY, taper=0.82)
    for wy, n in ((0.6, 1), (1.3, 2), (1.85, 2)):
        for k in range(n):
            b.box(-0.35 + (k - (n - 1) / 2) * 0.34, y + wy, -0.55 + 0.6 - wy * 0.045, 0.12, 0.3, 0.05, DARK)
    b.box(-0.35, y + 2.3, -0.55, 1.36, 0.09, 1.36, WOOD_DARK)
    b.box(-0.35, y + 2.39, -0.55, 1.22, 0.46, 1.22, WOOD)
    for k in (-0.34, 0.0, 0.34):
        b.box(-0.35 + k, y + 2.49, 0.07, 0.17, 0.24, 0.02, GLOW, mat="glow")
    b.hip_roof(-0.35, y + 2.85, -0.55, 1.3, 0.55, 1.3, K_GREEN, ridge=0.0, eave=0.1)
    cloth(b, -0.35, y + 3.32, -0.55, K_GREEN, 0.7)
    # the walled yard below the rock
    for p0, p1 in (((-1.9, 0.7), (-1.55, 1.75)), ((-1.55, 1.75), (-0.35, 1.75)), ((0.55, 1.75), (1.75, 1.6)),
                   ((1.75, 1.6), (1.95, 0.2))):
        curtain(b, p0, p1, 0.08, 0.62, K_HONEY, K_HONEY2, thick=0.22, size=0.1)
    b.box(0.1, 0.08, 1.75, 0.9, 0.95, 0.34, K_DRY)
    arch(b, 0.1, 0.08, 1.93, 0.42, 0.66, K_BAND)
    arch(b, 0.1, 0.08, 1.95, 0.3, 0.55, DARK)
    merlons(b, 0.1, 1.03, 1.86, 0.9, K_DRY, size=0.11, h=0.13)
    _dry_house(b, 1.05, 0.08, 0.55, 1.05, 0.75, 0.95, K_DRY2)
    door(b, 1.05, 0.08, 1.03, w=0.3, h=0.5, frame=WOOD)
    stairs(b, 0.05, 1.5, 0, 0.46, 0.92, 1.0, K_HONEY2, y=0.08, steps=7)


def kurdistan_4(b):
    pad(b, 5.1, 4.7, DIRT)
    _crag(b, 0, -0.45, 2.15, 1.25, K_ROCK, y=0.0, seg=15)
    for x, z, r, h in ((-2.05, 0.6, 0.55, 0.7), (2.0, 0.5, 0.6, 0.85), (-1.75, -1.7, 0.5, 0.65), (1.8, -1.6, 0.55, 0.7)):
        _crag(b, x, z, r, h, K_ROCK, y=0.0, seg=8)
    y = 1.18
    pts = [(-1.6, 0.75), (-1.85, -0.55), (-1.05, -1.7), (0.55, -1.85), (1.7, -1.0), (1.65, 0.6), (0.55, 1.05),
           (-0.55, 1.1)]
    for i in range(len(pts)):
        if i == 6:
            continue
        curtain(b, pts[i], pts[(i + 1) % len(pts)], y, 0.62, K_HONEY, K_HONEY2, thick=0.22, size=0.11)
    for i, (x, z) in enumerate(pts[:6]):
        h = 1.15 + 0.2 * (i % 2)
        b.cyl(x, y - 0.25, z, 0.32, h + 0.25, K_HONEY, seg=12, r_top=0.29)
        b.cyl(x, y + h, z, 0.37, 0.09, K_HONEY2, seg=12)
        for k in range(6):
            px, pz = polar(k * 60, 0.31)
            b.box(x + px, y + h + 0.09, z + pz, 0.13, 0.15, 0.09, K_HONEY, ry=k * 60)
        _window_ring(b, x, y + h * 0.6, z, 0.29, 6, 0.08, 0.2, frame=K_BAND)
    # gatehouse with its carved panel, reached by a long stair
    b.box(0, y - 0.1, 1.08, 1.15, 1.35, 0.55, K_HONEY)
    b.box(0, y + 1.25, 1.08, 1.28, 0.1, 0.66, K_BAND)
    merlons(b, 0, y + 1.35, 1.28, 1.15, K_HONEY, size=0.12, h=0.16)
    arch(b, 0, y - 0.1, 1.37, 0.66, 1.05, K_BAND, pointed=0.5)
    arch(b, 0, y - 0.1, 1.39, 0.46, 0.88, DARK, pointed=0.5)
    panel(b, 0, y + 0.98, 1.37, 0.5, 0.2, K_HONEY2)
    for side in (-1, 1):
        b.ball(side * 0.16, y + 1.07, 1.41, 0.08, 0.055, 0.02, K_BAND, seg=8, rings=5)
    stairs(b, 0, 2.45, 0, 0.6, y - 0.1, 1.05, K_HONEY2, steps=9)
    # the lord's hall and keep within
    _banded(b, 0.35, y, -0.65, 1.4, 1.25, 1.1)
    b.box(0.35, y + 1.25, -0.65, 1.52, 0.1, 1.22, K_HONEY2)
    for k in (-0.4, 0.0, 0.4):
        arch(b, 0.35 + k, y + 0.45, -0.09, 0.26, 0.52, GLOW, pointed=0.6, mat="glow")
    _dome_on_drum(b, 0.35, y + 1.35, -0.65, 0.5, 0.3, 0.6, K_HONEY, K_GREEN, rim=K_BAND, bulge=0.16, seg=14)
    b.box(-0.85, y, -0.7, 0.8, 2.25, 0.8, K_HONEY, taper=0.9)
    slits(b, -0.85, y + 1.5, -0.33, 2, 0.24, w=0.12, h=0.28)
    b.box(-0.85, y + 2.25, -0.7, 0.92, 0.09, 0.92, K_BAND)
    b.hip_roof(-0.85, y + 2.34, -0.7, 0.86, 0.62, 0.86, K_GREEN, ridge=0.0, eave=0.08)
    cloth(b, -0.85, y + 2.85, -0.7, K_GREEN, 0.75)


def kurdistan_5(b):
    pad(b, 5.9, 5.3, col("#97a056"))
    y = 0.34
    b.box(0, 0.06, -0.2, 5.3, 0.3, 4.3, K_HONEY2, taper=0.96)
    w, d, cz = 2.0, 1.5, -0.25
    # the two-storey block with an open arcade above
    _banded(b, 0, y, cz, w * 2, 1.35, d * 2, courses=7)
    b.box(0, y + 1.35, cz, w * 2 + 0.14, 0.11, d * 2 + 0.14, K_HONEY2)
    b.box(0, y + 1.46, cz - 0.12, w * 2 - 0.3, 1.05, d * 2 - 0.55, K_HONEY)
    for k in range(7):
        x = -1.5 + k * 0.5
        arch(b, x, y + 1.5, cz + 1.12, 0.36, 0.8, DARK, pointed=0.5)
        column(b, x - 0.25, cz + 1.42, 0.92, K_HONEY2, y=y + 1.46, r=0.05, capital=K_BAND)
        if k != 3:
            window(b, x, y + 0.42, cz + d + 0.005, w=0.16, h=0.36, frame=K_HONEY2)
    column(b, 1.75, cz + 1.42, 0.92, K_HONEY2, y=y + 1.46, r=0.05, capital=K_BAND)
    b.box(0, y + 2.38, cz + 0.05, w * 2 + 0.05, 0.13, d * 2 - 0.05, K_HONEY2)
    merlons(b, 0, y + 2.51, cz + 1.38, w * 2 - 0.7, K_HONEY, size=0.12, h=0.17)
    arch(b, 0, y, cz + d + 0.01, 0.82, 1.16, K_BAND, pointed=0.6, steps=8)
    arch(b, 0, y, cz + d + 0.03, 0.58, 0.96, DARK, pointed=0.6, steps=8)
    # four round towers at the corners
    for sx in (-1, 1):
        for sz, h in ((1, 3.0), (-1, 3.5)):
            _kurd_tower(b, sx * w, cz + sz * d, 0.5, h, y, 0.55)
            cloth(b, sx * w, y + h + 1.15, cz + sz * d, K_GREEN, 0.45)
    _dome_on_drum(b, 0, y + 2.51, cz - 0.2, 0.75, 0.45, 0.9, K_HONEY, K_GREEN, rim=K_BAND, bulge=0.16, seg=16)
    stairs(b, 0, 2.6, 0, 1.2, y - 0.06, 0.9, K_HONEY, y=0.06, steps=5)
    for sx in (-1, 1):
        _lawn(b, sx * 1.45, 0.09, 2.15, 1.2, 0.75, edge=K_HONEY, flowers=14)
        cypress(b, sx * 2.5, 1.95, y=0.08, s=0.75)


# =========================================================================
# IRAK: square tent - marsh mudhif - mud-brick fort - Zengid gate and cone - Abbasid iwan court
# =========================================================================

Q_CANVAS, Q_INDIGO = col("#eee6d2"), col("#2c4a86")
Q_REED, Q_REED2 = col("#c8a45c"), col("#a47f42")
Q_MUD = col("#c99a63")


def irak_1(b):
    pad(b, 3.2, 3.0, col("#d5b47c"))
    y = 0.08
    a, wall, top = 0.95, 0.68, 1.72
    corners = [(-a, -a), (a, -a), (a, a), (-a, a)]
    for i in range(4):
        (x0, z0), (x1, z1) = corners[i], corners[(i + 1) % 4]
        for k in range(5):
            t0, t1 = k / 5, (k + 1) / 5
            p0 = (x0 + (x1 - x0) * t0, z0 + (z1 - z0) * t0)
            p1 = (x0 + (x1 - x0) * t1, z0 + (z1 - z0) * t1)
            color = Q_INDIGO if k % 2 else Q_CANVAS
            sheet(b, [(p0[0], y, p0[1] - 0.3), (p1[0], y, p1[1] - 0.3), (p1[0], y + wall, p1[1] - 0.3),
                      (p0[0], y + wall, p0[1] - 0.3)], color)
            sheet(b, [(p0[0] * 1.14, y + wall, p0[1] * 1.14 - 0.3), (p1[0] * 1.14, y + wall, p1[1] * 1.14 - 0.3),
                      (0, y + top, -0.3)], color)
        b.box((x0 + x1) / 2 * 1.14, y + wall - 0.07, (z0 + z1) / 2 * 1.14 - 0.3, 0.06 if x0 == x1 else a * 2.3, 0.08,
              a * 2.3 if x0 == x1 else 0.06, GOLD, mat="metal")
    door_flap(b, 0, a - 0.28, 0.66, 0.66, Q_INDIGO)
    b.cyl(0, y + top - 0.05, -0.3, 0.03, 0.34, WOOD_DARK, seg=6)
    cloth(b, 0, y + top - 0.15, -0.3, col("#e39433"), 0.7)
    for side in (-1, 1):
        for z in (-1.25, 0.65):
            rope(b, (side * 1.08, y + wall, z), (side * 1.5, y, z + (0.2 if z > 0 else -0.2)))
    rug(b, 0, 1.15, 0.95, 0.55, Q_INDIGO, col("#e39433"))
    for x, z, s in ((-1.25, 0.95, 1.0), (-1.0, 1.15, 0.7), (1.2, 1.0, 0.85)):
        jar(b, x, z, s=s)
    palm(b, 1.3, -0.9, y=y, s=0.72)
    fire(b, -1.3, 0.25, pot=True)


def _mudhif(b, x, z, length, half, height, y=0.08):
    """The reed guest hall of the marshes: a long vault on arched reed columns, two bundled pillars at each end."""
    n = 10
    arc = [(math.cos(math.pi * i / n) * half, math.sin(math.pi * i / n) ** 0.75 * height) for i in range(n + 1)]
    with b.at(x, y, z):
        for i in range(n):
            sheet(b, [(arc[i][0], arc[i][1], -length / 2), (arc[i + 1][0], arc[i + 1][1], -length / 2),
                      (arc[i + 1][0], arc[i + 1][1], length / 2), (arc[i][0], arc[i][1], length / 2)],
                  Q_REED if i % 2 else shade(Q_REED, 0.9))
        for k in range(8):
            zz = -length / 2 + k * length / 7
            for i in range(n):
                b.limb((arc[i][0] * 1.02, arc[i][1] * 1.02, zz), (arc[i + 1][0] * 1.02, arc[i + 1][1] * 1.02, zz), 0.035,
                       0.035, Q_REED2, seg=5)
        for end in (-1, 1):
            zz = end * length / 2
            b.extrude([(u * 0.96, v * 0.96) for u, v in arc], 0.05, shade(Q_REED, 1.05), z=zz)
            for px in (-half * 0.98, -half * 0.5, half * 0.5, half * 0.98):
                tall = height * (1.12 if abs(px) > half * 0.7 else 1.22)
                b.cyl(px, 0, zz + end * 0.07, 0.085, tall, Q_REED2, seg=8, r_top=0.035)
                for band in (0.3, 0.6):
                    b.cyl(px, tall * band, zz + end * 0.07, 0.09 - band * 0.04, 0.05, WOOD_DARK, seg=8)
        arch(b, 0, 0, length / 2 + 0.035, half * 0.62, height * 0.62, DARK, pointed=0.3)
        for k in range(5):
            b.box(-half * 0.3 + k * half * 0.15, height * 0.68, length / 2 + 0.035, 0.03, height * 0.22, 0.02, DARK)


def irak_2(b):
    pad(b, 3.8, 3.6, col("#d5b47c"))
    b.box(1.35, 0.075, 0.35, 0.95, 0.02, 2.6, WATER, mat="water")
    _mudhif(b, -0.45, -0.35, 2.35, 0.95, 1.45)
    # the marsh boat
    b.ball(1.35, 0.16, 0.55, 0.19, 0.12, 0.72, col("#2e2620"), seg=10, rings=6)
    b.box(1.35, 0.23, 0.55, 0.22, 0.03, 0.8, col("#8a6a42"))
    for end in (-1, 1):
        b.limb((1.35, 0.2, 0.55 + end * 0.62), (1.35, 0.5, 0.55 + end * 0.86), 0.05, 0.012, col("#2e2620"), seg=5)
    for x, z in ((0.85, -1.2), (1.75, -0.9), (0.85, 1.55)):
        for k in range(6):
            b.limb((x + k * 0.05, 0.07, z + (k % 2) * 0.06), (x + k * 0.075 - 0.08, 0.55 + 0.06 * (k % 3), z), 0.012, 0.004,
                   col("#7f9a3f"), seg=3)
    palm(b, -1.6, 0.9, y=0.08, s=0.8)
    palm(b, -1.55, -1.25, y=0.08, s=0.95)
    jar(b, 0.35, 1.3)
    jar(b, 0.1, 1.45, s=0.7)
    banner_pole(b, -1.15, 1.35, 1.7, col("#e39433"))


def irak_3(b):
    pad(b, 4.2, 4.0, col("#d5b47c"))
    y = 0.08
    a = 1.6
    for p0, p1 in (((a, a), (a, -a)), ((a, -a), (-a, -a)), ((-a, -a), (-a, a)), ((-a, a), (-0.45, a)),
                   ((0.45, a), (a, a))):
        curtain(b, p0, p1, y, 0.95, Q_MUD, Q_BRICK2, thick=0.3, stepped=True, size=0.13)
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.cyl(sx * a, y, sz * a, 0.42, 1.25, Q_MUD, seg=10, r_top=0.33)
            b.cyl(sx * a, y + 1.25, sz * a, 0.37, 0.08, Q_BRICK2, seg=10)
            for k in range(5):
                px, pz = polar(k * 72, 0.28)
                b.cone(sx * a + px, y + 1.33, sz * a + pz, 0.08, 0.18, Q_MUD, seg=4, smooth=False)
    b.box(0, y, a, 1.0, 1.35, 0.42, Q_MUD)
    merlons(b, 0, y + 1.35, a + 0.12, 1.0, Q_MUD, size=0.11, h=0.15, stepped=True)
    arch(b, 0, y, a + 0.22, 0.56, 0.92, Q_PALE, pointed=0.6)
    arch(b, 0, y, a + 0.24, 0.4, 0.78, DARK, pointed=0.6)
    for k in range(5):
        b.box(-0.32 + k * 0.16, y + 1.08, a + 0.22, 0.07, 0.12, 0.02, DARK)
    # the chief's house: two storeys, carved wooden bay
    b.box(-0.35, y, -0.6, 1.8, 1.5, 1.2, Q_PALE)
    b.box(-0.35, y + 1.5, -0.6, 1.92, 0.1, 1.32, Q_BRICK2)
    merlons(b, -0.35, y + 1.6, -0.02, 1.8, Q_PALE, size=0.11, h=0.14, stepped=True)
    b.box(-0.35, y + 0.82, 0.08, 0.8, 0.52, 0.18, WOOD)
    for k in range(4):
        b.box(-0.65 + k * 0.2, y + 0.9, 0.175, 0.12, 0.36, 0.02, WOOD_DARK)
    door(b, -0.35, y, 0.01, w=0.34, h=0.62, frame=Q_BRICK2)
    for k in (-0.62, 0.62):
        arch(b, -0.35 + k, y + 0.3, 0.01, 0.24, 0.52, DARK, pointed=0.6)
    b.box(0.95, y, -0.75, 0.62, 2.05, 0.62, Q_MUD, taper=0.92)
    arch(b, 0.95, y + 1.45, -0.455, 0.2, 0.4, DARK, pointed=0.6)
    merlons(b, 0.95, y + 2.05, -0.55, 0.6, Q_MUD, size=0.1, h=0.13, stepped=True)
    cloth(b, 0.95, y + 2.05, -0.75, col("#e39433"), 0.85)
    palm(b, 0.95, 0.55, y=y, s=0.85)
    palm(b, -1.1, 0.75, y=y, s=0.65)


def _muqarnas_cone(b, x, y, z, r, h, color, alt):
    """The honeycomb spire of the Zengid tombs: rings of little pointed niches stepping up to a tip."""
    rows = 7
    for row in range(rows):
        rr = r * (1 - row / (rows + 0.6))
        yy = y + row * h / rows
        n = max(6, 12 - row)
        b.cyl(x, yy, z, rr * 0.86, h / rows, shade(color, 0.86), seg=n, smooth=False)
        for k in range(n):
            a = k * 360 / n + (row % 2) * 180 / n
            px, pz = polar(a, rr * 0.9)
            b.cone(x + px, yy, z + pz, rr * 0.26, h / rows * 1.5, alt if row % 2 else color, seg=4, smooth=False)
    b.ball(x, y + h + 0.08, z, 0.09, 0.12, 0.09, Q_GREEN, seg=8, rings=5, mat="glaze")
    _finial(b, x, y + h + 0.16, z, 0.55)


def irak_4(b):
    pad(b, 5.1, 4.7, col("#d5b47c"))
    y = 0.14
    b.box(0, 0.06, -0.15, 4.8, 0.1, 4.2, Q_BRICK2)
    a, d = 2.15, 1.8
    for p0, p1 in (((a, d), (a, -d)), ((a, -d), (-a, -d)), ((-a, -d), (-a, d)), ((-a, d), (-0.95, d)),
                   ((0.95, d), (a, d))):
        curtain(b, p0, p1, y, 0.9, Q_BRICK, Q_PALE, thick=0.3, stepped=True, size=0.13)
    for x, z in ((-a, d), (a, d), (-a, -d), (a, -d)):
        b.cyl(x, y, z, 0.4, 1.3, Q_BRICK, seg=14, r_top=0.35)
        b.cyl(x, y + 0.82, z, 0.39, 0.1, Q_PALE, seg=14)
        b.cyl(x, y + 1.3, z, 0.43, 0.1, Q_PALE, seg=14)
        b.dome(x, y + 1.4, z, 0.34, 0.3, Q_BRICK2, seg=12, rings=5, mat="paint")
    # the talisman gate between two drum towers
    for side in (-1, 1):
        b.cyl(side * 0.72, y, d, 0.46, 1.95, Q_BRICK, seg=16)
        for wy in (0.5, 1.25):
            b.cyl(side * 0.72, y + wy, d, 0.47, 0.09, Q_PALE, seg=16)
        b.cyl(side * 0.72, y + 1.95, d, 0.52, 0.11, Q_PALE, seg=16)
        for k in range(8):
            px, pz = polar(k * 45, 0.46)
            b.box(side * 0.72 + px, y + 2.06, d + pz, 0.16, 0.2, 0.11, Q_BRICK, ry=k * 45)
    b.box(0, y, d - 0.05, 0.8, 1.75, 0.45, Q_BRICK)
    arch(b, 0, y, d + 0.19, 0.64, 1.34, Q_BLUE, pointed=0.7)
    arch(b, 0, y, d + 0.21, 0.5, 1.2, Q_PALE, pointed=0.7)
    arch(b, 0, y, d + 0.23, 0.34, 0.98, DARK, pointed=0.7)
    merlons(b, 0, y + 1.75, d + 0.1, 0.8, Q_BRICK, size=0.1, h=0.13, stepped=True)
    # the shrine under its honeycomb spire, and the hall
    b.box(-0.75, y, -0.7, 1.35, 1.35, 1.35, Q_PALE)
    b.box(-0.75, y + 1.35, -0.7, 1.48, 0.12, 1.48, Q_BRICK2)
    arch(b, -0.75, y, -0.015, 0.6, 1.02, Q_BLUE, pointed=0.7)
    arch(b, -0.75, y, 0.0, 0.42, 0.86, DARK, pointed=0.7)
    b.cyl(-0.75, y + 1.47, -0.7, 0.66, 0.45, Q_PALE, seg=8, smooth=False, ry=22.5)
    _muqarnas_cone(b, -0.75, y + 1.92, -0.7, 0.62, 1.75, Q_PALE, col("#efd3a0"))
    b.box(0.95, y, -0.75, 1.45, 1.2, 1.15, Q_BRICK)
    b.box(0.95, y + 1.2, -0.75, 1.55, 0.1, 1.25, Q_PALE)
    for k in (-0.45, 0.0, 0.45):
        arch(b, 0.95 + k, y, -0.165, 0.32, 0.86, Q_PALE, pointed=0.7)
        arch(b, 0.95 + k, y, -0.15, 0.2, 0.72, DARK, pointed=0.7)
    for k in (-0.36, 0.36):
        b.dome(0.95 + k, y + 1.3, -0.75, 0.3, 0.32, Q_GREEN, seg=12, rings=5)
    palm(b, -1.55, 0.95, y=y, s=0.75)
    palm(b, 1.55, 0.8, y=y, s=0.85)
    for side in (-1, 1):
        cloth(b, side * 0.72, y + 2.15, d, col("#e39433"), 0.55)


def irak_5(b):
    pad(b, 5.9, 5.4, Q_BRICK2)
    y = 0.32
    b.box(0, 0.06, -0.15, 5.6, 0.28, 4.9, Q_PALE, taper=0.97)
    # the great iwan with its brick lattice
    b.box(0, y, -1.45, 2.3, 3.2, 1.0, Q_BRICK)
    b.box(0, y + 3.2, -1.45, 2.45, 0.13, 1.14, Q_PALE)
    merlons(b, 0, y + 3.33, -0.98, 2.3, Q_BRICK, size=0.13, h=0.18, stepped=True)
    panel(b, 0, y, -0.94, 2.06, 3.04, Q_PALE)
    for w, h, c, dz in ((1.72, 2.82, Q_BRICK2, -0.91), (1.46, 2.56, Q_PALE, -0.89), (1.2, 2.28, Q_BRICK, -0.87),
                        (0.86, 1.86, DARK, -0.85)):
        arch(b, 0, y, dz, w, h, c, pointed=0.65, steps=8)
    for row in range(4):
        for k in range(3):
            b.box(-0.2 + k * 0.2 + (row % 2) * 0.1 - 0.05, y + 1.92 + row * 0.13, -0.83, 0.08, 0.08, 0.02, Q_PALE, ry=0)
    for side in (-1, 1):
        for k in range(8):
            b.box(side * 0.99, y + 0.2 + k * 0.34, -0.92, 0.09, 0.2, 0.02, Q_BRICK2)
    # two-storey arcades around the court
    def wing(x, z, n, ry, step=0.5):
        with b.at(x, y, z, ry):
            w = n * step
            b.box(0, 0, 0, w, 1.75, 0.72, Q_BRICK)
            b.box(0, 0.9, 0.02, w + 0.04, 0.09, 0.78, Q_PALE)
            b.box(0, 1.75, 0, w + 0.08, 0.1, 0.84, Q_PALE)
            merlons(b, 0, 1.85, 0.3, w, Q_BRICK, size=0.1, h=0.14, stepped=True)
            for k in range(n):
                px = -w / 2 + (k + 0.5) * step
                for base in (0.02, 1.0):
                    arch(b, px, base, 0.365, step * 0.72, 0.68, Q_PALE, pointed=0.7)
                    arch(b, px, base, 0.38, step * 0.5, 0.56, DARK, pointed=0.7)

    wing(-1.95, -1.55, 3, 0)
    wing(1.95, -1.55, 3, 0)
    wing(-2.3, 0.15, 5, 90, 0.46)
    wing(2.3, 0.15, 5, -90, 0.46)
    for sx in (-1, 1):
        for x, z in ((sx * 2.65, -1.95), (sx * 2.45, 1.45)):
            b.cyl(x, y, z, 0.34, 2.35, Q_BRICK, seg=12, r_top=0.29)
            b.cyl(x, y + 1.7, z, 0.34, 0.1, Q_BLUE, seg=12, mat="glaze")
            b.cyl(x, y + 2.35, z, 0.38, 0.1, Q_PALE, seg=12)
            b.dome(x, y + 2.45, z, 0.3, 0.34, Q_PALE, seg=12, rings=5, mat="paint", finial=GOLD)
        cloth(b, sx * 1.15, y + 3.3, -1.45, col("#e39433"), 0.75)
        palm(b, sx * 1.35, 1.75, y=y, s=0.85)
        curtain(b, (sx * 0.6, 2.2), (sx * 2.45, 2.2), y, 0.45, Q_BRICK, Q_PALE, thick=0.22, stepped=True, size=0.09)
    _pool(b, 0, y, 0.55, 1.1, 1.5, Q_BLUE)


# =========================================================================
# İRAN: royal camp pavilion - domed village house - Sasanian iwan - citadel of four towers - columned gate tower
# =========================================================================

def iran_1(b):
    pad(b, 3.2, 3.0, col("#c8a06c"))
    cream = col("#f1e7cf")
    with b.at(0, 0, -0.3):
        round_wall_tent(b, 1.0, 0.82, 1.15, I_TURQ, cream, I_BLUE, I_TURQ, n=14)
        b.cyl(0, 0.62, 0, 1.01, 0.07, GOLD, seg=28, mat="metal")
        door_flap(b, 0, 1.0, 0.6, 0.72, I_BLUE)
        cloth(b, 0, 2.05, 0, col("#8c3fc0"), 0.7)
    # the porch awning
    b.box(0, 0.98, 1.12, 1.15, 0.04, 0.62, col("#8c3fc0"))
    for side in (-1, 1):
        b.cyl(side * 0.52, 0.08, 1.38, 0.024, 0.95, GOLD, seg=6, mat="metal")
        rope(b, (side * 0.55, 1.0, 1.4), (side * 0.95, 0.08, 1.6))
    rug(b, 0, 1.1, 1.0, 0.75, col("#a92f3f"), I_TURQ)
    for x, z, s in ((-1.3, 0.55, 0.85), (1.3, 0.4, 0.7)):
        jar(b, x, z, s=s, color=I_TURQ)
    cypress(b, -1.3, -0.95, y=0.08, s=0.7)
    cypress(b, 1.3, -0.95, y=0.08, s=0.7)
    fire(b, 1.2, 1.05)


def _domed_room(b, x, z, w, h, y=0.08, color=I_MUD):
    b.box(x, y, z, w, h, w, color)
    b.box(x, y + h, z, w * 1.04, 0.06, w * 1.04, I_MUD2)
    b.dome(x, y + h + 0.06, z, w * 0.43, w * 0.34, color, seg=14, rings=6, mat="paint")
    b.ball(x, y + h + 0.06 + w * 0.34, z, 0.045, 0.045, 0.045, I_TURQ, seg=8, rings=5, mat="glaze")


def iran_2(b):
    pad(b, 3.8, 3.6, col("#c8a06c"))
    y = 0.08
    _domed_room(b, -0.75, -0.75, 1.35, 0.95)
    _domed_room(b, 0.6, -0.85, 1.15, 0.85)
    _domed_room(b, -1.0, 0.55, 0.9, 0.7)
    for x, z in ((-0.75, -0.065), (0.6, -0.265)):
        arch(b, x, y, z, 0.42, 0.68, I_MUD2, pointed=0.65)
        arch(b, x, y, z + 0.015, 0.28, 0.56, DARK, pointed=0.65)
    # the wind catcher
    b.box(1.45, y, -0.45, 0.52, 2.15, 0.52, I_MUD)
    for a in (0, 90, 180, 270):
        px, pz = polar(a, 0.262)
        with b.at(1.45 + px, y + 1.45, -0.45 + pz, a):
            for sx in (-0.14, 0.0, 0.14):
                b.box(sx, 0, 0, 0.07, 0.58, 0.014, DARK)
    b.box(1.45, y + 2.15, -0.45, 0.62, 0.09, 0.62, I_MUD2)
    cloth(b, 1.45, y + 2.2, -0.45, col("#8c3fc0"), 0.65)
    # a walled court with its little pool
    for p0, p1 in (((-1.65, 0.1), (-1.65, 1.55)), ((-1.65, 1.55), (-0.3, 1.55)), ((0.4, 1.55), (1.65, 1.55)),
                   ((1.65, 1.55), (1.65, -0.15))):
        curtain(b, p0, p1, y, 0.42, I_MUD, I_MUD2, thick=0.18, crenel=False)
    _pool(b, 0.45, y, 0.65, 0.75, 0.95, I_TURQ)
    cypress(b, 1.3, 1.1, y=y, s=0.75)
    cypress(b, -0.35, 0.65, y=y, s=0.6)
    jar(b, -0.55, 1.2)


def iran_3(b):
    pad(b, 4.3, 4.0, col("#c8a06c"))
    stone, stone2 = col("#d9c096"), col("#b09368")
    y = 0.3
    b.box(0, 0.06, -0.1, 4.0, 0.26, 3.7, stone2, taper=0.96)
    stairs(b, 0, 2.15, 0, 1.3, y - 0.06, 0.4, stone, y=0.06, steps=3)
    # the great vaulted iwan
    b.box(0, y, -0.15, 1.85, 2.45, 1.65, stone)
    b.box(0, y + 2.45, -0.15, 2.0, 0.11, 1.8, stone2)
    for w, h, c, dz in ((1.52, 2.3, stone2, 0.685), (1.3, 2.14, stone, 0.705), (1.08, 1.98, DARK, 0.725)):
        arch(b, 0, y, dz, w, h, c, pointed=0.22, steps=10)
    merlons(b, 0, y + 2.56, 0.62, 1.85, stone, size=0.13, h=0.17, stepped=True)
    # wings with blind arches between engaged columns
    for side in (-1, 1):
        x = side * 1.45
        b.box(x, y, -0.25, 1.05, 1.5, 1.45, stone)
        b.box(x, y + 1.5, -0.25, 1.16, 0.09, 1.56, stone2)
        merlons(b, x, y + 1.59, 0.42, 1.05, stone, size=0.1, h=0.14, stepped=True)
        for k in (-0.25, 0.25):
            arch(b, x + k, y + 0.1, 0.485, 0.34, 1.02, stone2, pointed=0.2)
            arch(b, x + k, y + 0.12, 0.5, 0.2, 0.86, DARK, pointed=0.2)
        for k in (-0.5, 0.0, 0.5):
            column(b, x + k, 0.53, 1.36, stone2, y=y, r=0.045, capital=stone)
    # the domed throne room behind
    b.box(0, y, -1.45, 1.9, 2.2, 1.0, stone)
    b.cyl(0, y + 2.2, -1.4, 0.82, 0.55, stone, seg=16)
    _window_ring(b, 0, y + 2.3, -1.4, 0.8, 10, 0.14, 0.32, frame=stone2)
    b.dome(0, y + 2.75, -1.4, 0.86, 0.82, col("#e6cfa3"), seg=18, rings=8, mat="paint")
    _finial(b, 0, y + 3.56, -1.4, 0.8)
    for side in (-1, 1):
        cloth(b, side * 1.75, y + 1.6, -0.6, col("#8c3fc0"), 0.8)
        cypress(b, side * 1.6, 1.3, y=y, s=0.8)


def _diamond_tower(b, x, z, r, h, y):
    """A round tower with the diamond brickwork of Shiraz."""
    b.cyl(x, y, z, r, h, I_MUD, seg=16, r_top=r * 0.92)
    for row in range(int((h - 0.3) / 0.19)):
        rr = r * (1 - 0.08 * row * 0.19 / h)
        for k in range(10):
            px, pz = polar(k * 36 + (row % 2) * 18, rr * 0.985)
            b.box(x + px, y + 0.18 + row * 0.19, z + pz, 0.085, 0.085, 0.03, I_MUD2, ry=k * 36 + (row % 2) * 18)
    b.cyl(x, y + h - 0.2, z, r * 0.95, 0.12, I_TURQ, seg=16, mat="glaze")
    b.cyl(x, y + h, z, r * 1.02, 0.1, I_MUD2, seg=16)
    for k in range(10):
        px, pz = polar(k * 36, r * 0.9)
        b.box(x + px, y + h + 0.1, z + pz, 0.13, 0.16, 0.09, I_MUD, ry=k * 36)


def iran_4(b):
    pad(b, 5.2, 4.9, col("#c8a06c"))
    y = 0.14
    b.box(0, 0.06, -0.1, 4.9, 0.1, 4.5, I_MUD2)
    a, d = 1.95, 1.75
    for p0, p1 in (((a, d), (a, -d)), ((a, -d), (-a, -d)), ((-a, -d), (-a, d)), ((-a, d), (a, d))):
        curtain(b, p0, p1, y, 1.55, I_MUD, I_MUD2, thick=0.34, stepped=True, size=0.13)
    for sx in (-1, 1):
        _diamond_tower(b, sx * a, d, 0.55, 2.25, y)
        _diamond_tower(b, sx * a, -d, 0.55, 2.25, y)
    for k in range(4):
        x = (-1.15, -0.75, 0.75, 1.15)[k]
        arch(b, x, y + 0.55, d + 0.175, 0.24, 0.6, I_MUD2, pointed=0.65)
        arch(b, x, y + 0.58, d + 0.19, 0.13, 0.48, DARK, pointed=0.65)
    # the tiled entrance
    b.box(0, y, d, 1.0, 2.0, 0.55, I_MUD)
    b.box(0, y + 2.0, d, 1.1, 0.1, 0.66, I_BLUE, mat="glaze")
    panel(b, 0, y + 1.3, d + 0.29, 0.82, 0.58, I_TURQ, mat="glaze")
    for k, c in enumerate(("#f0c030", "#c23b35", "#f0c030")):
        b.ball(-0.2 + k * 0.2, y + 1.6, d + 0.32, 0.07, 0.09, 0.02, col(c), seg=8, rings=5)
    arch(b, 0, y, d + 0.29, 0.66, 1.2, I_BLUE, pointed=0.65)
    arch(b, 0, y, d + 0.31, 0.46, 1.02, DARK, pointed=0.65)
    # the court behind the walls
    b.box(0, y, -0.85, 2.3, 1.5, 0.9, I_MUD)
    for k in range(5):
        column(b, -0.9 + k * 0.45, -0.3, 1.9, col("#8a3b2c"), y=y, r=0.05, capital=GOLD)
    b.box(0, y + 1.9, -0.55, 2.4, 0.12, 0.85, I_TURQ, mat="glaze")
    b.box(0, y + 2.02, -0.55, 2.25, 0.1, 0.72, I_MUD)
    _dome_on_drum(b, 0, y + 1.5, -1.0, 0.55, 0.62, 0.85, I_MUD, I_TURQ, rim=I_BLUE, windows=8, bulge=0.22, seg=16)
    _pool(b, 0, y, 0.55, 0.8, 1.3, WHITE)
    for side in (-1, 1):
        cypress(b, side * 1.2, 0.75, y=y, s=1.0)
        cloth(b, side * a, y + 2.4, d, col("#8c3fc0"), 0.75)


def iran_5(b):
    pad(b, 5.9, 5.4, col("#c8a06c"))
    y = 0.32
    b.box(0, 0.06, -0.1, 5.6, 0.28, 5.0, I_MUD2, taper=0.97)
    brick = col("#d29a68")
    # low two-storey arcades of the royal square
    for side in (-1, 1):
        x = side * 1.95
        b.box(x, y, -0.55, 1.75, 1.5, 1.0, brick)
        b.box(x, y + 1.5, -0.55, 1.85, 0.11, 1.1, I_TURQ, mat="glaze")
        for row in (0, 1):
            for k in range(3):
                px = x - 0.54 + k * 0.54
                arch(b, px, y + 0.06 + row * 0.72, -0.035, 0.4, 0.62, I_MUD, pointed=0.65)
                arch(b, px, y + 0.08 + row * 0.72, -0.02, 0.28, 0.52, I_BLUE if row else DARK, pointed=0.65)
        _lawn(b, side * 1.75, y + 0.01, 1.2, 1.5, 1.3, edge=WHITE, flowers=14, colors=("#e0394f", "#ff8fb0", "#ffffff"))
        cypress(b, side * 2.55, 1.9, y=y, s=0.9)
        cypress(b, side * 0.95, 1.9, y=y, s=0.9)
    # the High Gate: tiered block with the columned terrace on top
    b.box(0, y, -0.5, 1.9, 1.9, 1.35, brick)
    for w, h, c, dz in ((1.04, 1.66, I_TURQ, 0.19), (0.86, 1.5, I_MUD, 0.21), (0.6, 1.2, DARK, 0.23)):
        arch(b, 0, y, dz, w, h, c, pointed=0.65, steps=8)
    for side in (-1, 1):
        for row in range(2):
            arch(b, side * 0.72, y + 0.15 + row * 0.82, 0.185, 0.3, 0.66, I_BLUE, pointed=0.65)
    b.box(0, y + 1.9, -0.5, 2.1, 0.12, 1.55, I_BLUE, mat="glaze")
    b.box(0, y + 2.02, -0.75, 1.75, 1.15, 0.85, brick)
    for k in (-0.55, 0.0, 0.55):
        arch(b, k, y + 2.15, -0.32, 0.34, 0.8, GLOW, pointed=0.65, mat="glow")
    for k in range(6):
        column(b, -0.86 + k * 0.344, 0.14, 1.35, col("#8a3b2c"), y=y + 2.02, r=0.045, capital=GOLD)
    b.box(0, y + 3.37, -0.45, 2.15, 0.12, 1.55, col("#8a3b2c"))
    b.box(0, y + 3.49, -0.45, 2.3, 0.08, 1.7, I_TURQ, mat="glaze")
    b.box(0, y + 3.57, -0.75, 1.3, 0.72, 0.8, brick)
    for k in (-0.35, 0.0, 0.35):
        arch(b, k, y + 3.66, -0.345, 0.22, 0.52, I_BLUE, pointed=0.65)
    b.hip_roof(0, y + 4.29, -0.75, 1.35, 0.4, 0.85, I_TURQ, ridge=0.5, eave=0.1)
    cloth(b, 0, y + 4.55, -0.75, col("#8c3fc0"), 0.8)
    _pool(b, 0, y, 1.45, 0.9, 1.3, WHITE)


# =========================================================================
# EMEVÎ: Bedouin tent - oasis house - market watch tower - desert bathhouse palace - great gate of the desert
# =========================================================================

A_BROWN, A_TAN = col("#5a4030"), col("#c9a877")
A_CLAY = col("#cf9e6a")


def _bayt(b, x, z, w, depth, y=0.08):
    """The house of hair: broad bands of brown and sand, two tall poles, the women's curtain across."""
    with b.at(x, y, z):
        n = 6
        xs = [-w / 2 + i * w / n for i in range(n + 1)]
        high = [0.62, 0.9, 1.22, 0.92, 1.22, 0.9, 0.62]
        front = [(xs[i], high[i] * 0.72, depth / 2) for i in range(n + 1)]
        ridge = [(xs[i], high[i], 0) for i in range(n + 1)]
        back = [(xs[i], high[i] * 0.2, -depth / 2 - 0.18) for i in range(n + 1)]
        bands = 4
        for i in range(n):
            for a, c in ((front, ridge), (ridge, back)):
                for s in range(bands):
                    def lerp(j, t):
                        return tuple(a[j][k] + (c[j][k] - a[j][k]) * t for k in range(3))
                    sheet(b, [lerp(i, s / bands), lerp(i + 1, s / bands), lerp(i + 1, (s + 1) / bands),
                              lerp(i, (s + 1) / bands)], A_BROWN if s % 2 else A_TAN)
        for side in (-1, 1):
            b.extrude([(-depth / 2, 0), (depth / 2, 0), (depth / 2, 0.44), (0, 0.62), (-depth / 2, 0.14)], 0.03, A_TAN,
                      x=side * w / 2, ry=side * -90)
        for i in range(1, n, 1):
            b.cyl(xs[i], 0, depth / 2 - 0.02, 0.022, high[i] * 0.72, WOOD, seg=5)
        for i in (0, 2, 4, 6):
            rope(b, (xs[i], high[i] * 0.72, depth / 2), (xs[i] * 1.12, 0.0, depth / 2 + 0.55))
        for side in (-1, 1):
            rope(b, (side * w / 2, 0.6, 0.0), (side * (w / 2 + 0.5), 0.0, 0.0))
        # the striped dividing curtain
        for k, c in enumerate(("#9d3b2c", "#f0e3c0", "#9d3b2c", "#2f8a5c", "#9d3b2c")):
            b.box(w * 0.1, 0.06 + k * 0.09, -depth * 0.02, 0.04, 0.09, depth * 0.7, col(c))
        rug(b, -w * 0.2, depth * 0.08, w * 0.42, depth * 0.55, col("#9d3b2c"), col("#e8b23a"), y=0.005)
        rug(b, w * 0.3, depth * 0.08, w * 0.3, depth * 0.55, col("#2f8a5c"), col("#e8b23a"), y=0.005)


def _camel(b, x, z, ry=0.0, y=0.08):
    """A camel kneeling at rest."""
    hide = col("#c4924f")
    with b.at(x, y, z, ry):
        b.ball(0, 0.22, 0, 0.18, 0.17, 0.34, hide)
        b.ball(0, 0.38, -0.02, 0.11, 0.14, 0.16, hide)
        b.limb((0, 0.26, 0.28), (0, 0.55, 0.45), 0.07, 0.045, hide)
        b.limb((0, 0.56, 0.42), (0, 0.54, 0.6), 0.058, 0.032, hide)
        for side in (-1, 1):
            b.limb((side * 0.16, 0.1, 0.12), (side * 0.19, 0.04, 0.4), 0.05, 0.03, hide, seg=6)
        b.box(0, 0.5, -0.02, 0.2, 0.05, 0.22, col("#2f8a5c"))


def arap_1(b):
    pad(b, 3.3, 3.1, col("#e0c48c"))
    _bayt(b, -0.15, -0.45, 2.5, 1.35)
    _camel(b, 1.15, 0.85, -35)
    fire(b, -0.55, 0.95)
    for x, z in ((-0.95, 0.9), (-0.85, 1.15)):
        b.cyl(x, 0.08, z, 0.06, 0.13, col("#b5873a"), seg=8, r_top=0.035, mat="metal")
        b.cone(x, 0.21, z, 0.035, 0.08, col("#b5873a"), seg=8, mat="metal")
    palm(b, -1.45, -0.6, y=0.08, s=0.75)
    banner_pole(b, 1.4, -0.55, 1.9, A_GREEN, s=0.75)


def _clay_house(b, x, z, w, h, d, y=0.08, color=A_CLAY):
    b.box(x, y, z, w, h, d, color, taper=0.97)
    b.box(x, y + h, z, w * 1.02, 0.07, d * 1.02, shade(color, 0.82))
    for side in (-1, 1):
        merlons(b, x, y + h + 0.07, z + side * d * 0.46, w * 0.94, color, size=0.09, h=0.12, stepped=True)
        merlons(b, x + side * w * 0.46, y + h + 0.07, z, d * 0.8, color, size=0.09, h=0.12, ry=90, stepped=True)
    for k in range(int(w / 0.3)):
        px = x - w / 2 + 0.18 + k * 0.3
        b.limb((px, y + h - 0.09, z + d / 2 - 0.1), (px, y + h - 0.09, z + d / 2 + 0.11), 0.028, 0.028, WOOD_DARK, seg=5)


def arap_2(b):
    pad(b, 3.8, 3.6, col("#e0c48c"))
    y = 0.08
    _clay_house(b, -0.55, -0.55, 1.85, 1.05, 1.4)
    _clay_house(b, 0.85, -0.8, 1.0, 1.55, 0.95, color=col("#d8a975"))
    shoe(b, -0.75, y, 0.16, 0.44, 0.72, DARK)
    shoe(b, -0.75, y, 0.14, 0.56, 0.84, A_CREAM)
    for x, yy, z in ((-0.05, 0.45, 0.16), (-1.25, 0.45, 0.16), (0.65, 0.95, -0.31), (1.05, 0.95, -0.31)):
        shoe(b, x, y + yy, z, 0.16, 0.3, DARK)
    # the well and the little channel
    b.cyl(0.75, y, 0.75, 0.36, 0.34, A_CREAM2, seg=12)
    b.cyl(0.75, y + 0.34, 0.75, 0.29, 0.02, WATER, seg=12, mat="water")
    for side in (-1, 1):
        b.cyl(0.75 + side * 0.34, y, 0.75, 0.035, 1.0, WOOD, seg=6)
    b.limb((0.38, y + 1.0, 0.75), (1.12, y + 1.0, 0.75), 0.03, 0.03, WOOD_DARK, seg=5)
    b.limb((0.75, y + 1.0, 0.75), (0.75, y + 0.52, 0.75), 0.006, 0.006, DARK, seg=3)
    b.cyl(0.75, y + 0.42, 0.75, 0.07, 0.11, WOOD, seg=8)
    b.box(0.75, y + 0.005, 1.35, 0.18, 0.02, 0.9, WATER, mat="water")
    for x, z, s in ((-1.6, 0.85, 0.95), (1.6, 0.25, 0.85), (-1.1, 1.35, 0.6), (1.55, 1.35, 0.75)):
        palm(b, x, z, y=y, s=s)
    jar(b, 0.0, 0.6)
    jar(b, 0.2, 0.8, s=0.75)
    banner_pole(b, -1.6, -1.15, 2.1, A_GREEN)


def _awning(b, x, z, color, y=0.08, ry=0.0):
    with b.at(x, y, z, ry):
        for side in (-1, 1):
            b.cyl(side * 0.36, 0, 0.3, 0.024, 0.62, WOOD, seg=5)
            b.cyl(side * 0.36, 0, -0.26, 0.024, 0.8, WOOD, seg=5)
        for k in range(5):
            px = -0.32 + k * 0.16
            sheet(b, [(px - 0.08, 0.82, -0.3), (px + 0.08, 0.82, -0.3), (px + 0.08, 0.6, 0.36), (px - 0.08, 0.6, 0.36)],
                  color if k % 2 else col("#f0e3c0"))
        b.box(0, 0.0, 0.05, 0.62, 0.3, 0.32, WOOD_DARK)
        for k in range(6):
            b.ball(-0.24 + k * 0.096, 0.34, 0.05 + (k % 2) * 0.07, 0.045, 0.045, 0.045,
                   col(("#d8632a", "#8fae3a", "#c23b35")[k % 3]), seg=7, rings=5)


def arap_3(b):
    pad(b, 4.2, 4.0, col("#e0c48c"))
    y = 0.08
    stone = A_CREAM
    b.box(0, y, -0.75, 1.55, 2.6, 1.55, stone, taper=0.95)
    b.box(0, y + 1.3, -0.75, 1.56, 0.11, 1.56, A_RED)
    for wy in (0.65, 1.75):
        for k in (-0.33, 0.33):
            shoe(b, k, y + wy, 0.005 - wy * 0.015, 0.22, 0.46, DARK)
    shoe_ablaq(b, 0, y, 0.035, 0.56, 0.62, A_RED, WHITE)
    b.box(0, y + 2.6, -0.75, 1.72, 0.12, 1.72, A_CREAM2)
    for a in (0, 90, 180, 270):
        px, pz = polar(a, 0.8)
        merlons(b, px, y + 2.72, -0.75 + pz, 1.6, stone, ry=a, size=0.12, h=0.18, stepped=True)
    _dome_on_drum(b, 0, y + 2.72, -0.75, 0.55, 0.3, 0.6, stone, A_GOLD, rim=A_GREEN, windows=8, seg=14, mat="metal")
    cloth(b, 0, y + 3.7, -0.75, A_GREEN, 0.65)
    # arcades and the market in front
    for side in (-1, 1):
        x = side * 1.4
        b.box(x, y, -0.95, 1.05, 1.0, 0.85, A_CLAY)
        b.box(x, y + 1.0, -0.95, 1.14, 0.09, 0.94, A_CREAM2)
        for k in (-0.25, 0.25):
            shoe(b, x + k, y, -0.52, 0.36, 0.72, A_RED)
            shoe(b, x + k, y, -0.505, 0.26, 0.62, DARK)
    _awning(b, -1.15, 0.55, col("#9d3b2c"), ry=12)
    _awning(b, 1.15, 0.55, col("#2f8a5c"), ry=-12)
    _awning(b, 0.0, 1.35, col("#e8b23a"))
    for x, z, s in ((-1.75, 1.45, 0.75), (1.75, 1.45, 0.75)):
        palm(b, x, z, y=y, s=s)
    _camel(b, -0.95, 1.55, 100)


def _vault(b, x, y, z, w, h, length, color):
    """A barrel vault running front to back."""
    n = 8
    arc = [(x + math.cos(math.pi * i / n) * w / 2, y + math.sin(math.pi * i / n) * h) for i in range(n + 1)]
    for i in range(n):
        sheet(b, [(arc[i][0], arc[i][1], z - length / 2), (arc[i + 1][0], arc[i + 1][1], z - length / 2),
                  (arc[i + 1][0], arc[i + 1][1], z + length / 2), (arc[i][0], arc[i][1], z + length / 2)], color)
    for end in (-1, 1):
        b.extrude([(u - x, v - y) for u, v in arc], 0.06, shade(color, 0.93), x=x, y=y, z=z + end * length / 2)


def arap_4(b):
    pad(b, 5.1, 4.7, col("#e0c48c"))
    y = 0.14
    stone = col("#e3caa0")
    b.box(0, 0.06, -0.1, 4.8, 0.1, 4.3, A_CREAM2)
    # the audience hall: three barrel vaults side by side
    for x, w, h in ((-1.15, 1.05, 0.52), (0.0, 1.2, 0.68), (1.15, 1.05, 0.52)):
        b.box(x, y, -0.55, w, 1.35, 2.0, stone)
        _vault(b, x, y + 1.35, -0.55, w, h, 2.0, shade(stone, 1.05))
        for k in (-0.2, 0.2) if x == 0 else (0.0,):
            shoe(b, x + k, y + 1.4, 0.48, 0.18, 0.3, DARK)
    shoe_ablaq(b, 0, y, 0.47, 0.56, 0.92, A_RED, A_CREAM)
    for side in (-1, 1):
        for k in (-0.24, 0.24):
            shoe(b, side * 1.15 + k, y + 0.45, 0.47, 0.22, 0.46, DARK)
    # the bath rooms: a small dome and a cross vault to the side
    b.box(2.0, y, -0.35, 0.7, 0.9, 0.95, stone)
    b.dome(2.0, y + 0.9, -0.35, 0.36, 0.42, shade(stone, 1.05), seg=12, rings=6, mat="paint")
    for k in range(6):
        px, pz = polar(k * 60, 0.24)
        b.ball(2.0 + px, y + 1.22, -0.35 + pz, 0.035, 0.035, 0.035, WATER, seg=6, rings=4, mat="glaze")
    b.box(-2.0, y, -0.9, 0.7, 0.75, 1.2, stone)
    _vault(b, -2.0, y + 0.75, -0.9, 0.7, 0.34, 1.2, shade(stone, 1.05))
    # the walled garden, the water wheel and palms
    for p0, p1 in (((-2.25, 0.6), (-2.25, 1.95)), ((-2.25, 1.95), (-0.55, 1.95)), ((0.55, 1.95), (2.25, 1.95)),
                   ((2.25, 1.95), (2.25, 0.45))):
        curtain(b, p0, p1, y, 0.45, stone, A_CREAM2, thick=0.2, stepped=True, size=0.09)
    for side in (-1, 1):
        b.box(side * 0.55, y, 1.95, 0.2, 0.82, 0.26, stone)
        b.dome(side * 0.55, y + 0.82, 1.95, 0.14, 0.14, A_GOLD, seg=10, rings=4, mat="metal")
    for k in range(10):
        a = k / 10 * TAU
        b.limb((-1.65, y + 0.55, 1.15), (-1.65 + math.cos(a) * 0.48, y + 0.55 + math.sin(a) * 0.48, 1.15), 0.018, 0.018,
               WOOD, seg=4)
        a2 = (k + 1) / 10 * TAU
        b.limb((-1.65 + math.cos(a) * 0.48, y + 0.55 + math.sin(a) * 0.48, 1.15),
               (-1.65 + math.cos(a2) * 0.48, y + 0.55 + math.sin(a2) * 0.48, 1.15), 0.022, 0.022, WOOD_DARK, seg=4)
    _pool(b, 0, y, 1.15, 1.1, 0.9, A_CREAM)
    for x, z, s in ((-0.95, 1.4, 0.8), (1.0, 1.4, 0.9), (1.75, 1.1, 0.75), (-1.95, -1.9, 0.9), (1.9, -1.8, 0.85)):
        palm(b, x, z, y=y, s=s)
    cloth(b, 0, y + 2.0, -1.4, A_GREEN, 0.95)


def arap_5(b):
    pad(b, 5.9, 5.4, col("#e0c48c"))
    y = 0.32
    stone, stucco = A_CREAM, col("#f0e1bd")
    b.box(0, 0.06, -0.1, 5.6, 0.28, 5.0, A_CREAM2, taper=0.97)
    a, d = 2.35, 2.0
    for p0, p1 in (((a, d), (a, -d)), ((a, -d), (-a, -d)), ((-a, -d), (-a, d)), ((-a, d), (-1.2, d)), ((1.2, d), (a, d))):
        curtain(b, p0, p1, y, 1.15, stone, A_CREAM2, thick=0.28, stepped=True, size=0.13)
    for x, z in ((-a, d), (a, d), (-a, -d), (a, -d), (-a, 0), (a, 0), (0, -d)):
        r = 0.4 if x and z else 0.26
        b.cyl(x, y, z, r, 1.45, stone, seg=14)
        b.cyl(x, y + 1.0, z, r * 1.03, 0.09, A_RED, seg=14)
        b.cyl(x, y + 1.45, z, r * 1.1, 0.1, A_CREAM2, seg=14)
        for k in range(6):
            px, pz = polar(k * 60, r * 0.92)
            b.box(x + px, y + 1.55, z + pz, r * 0.5, 0.1, 0.09, stone, ry=k * 60)
            b.box(x + px, y + 1.65, z + pz, r * 0.25, 0.09, 0.09, stone, ry=k * 60)
    # the great stucco gate between two half-round towers
    for side in (-1, 1):
        b.cyl(side * 0.95, y, d, 0.52, 2.35, stucco, seg=18)
        for row, c in enumerate((A_RED, A_GREEN, A_RED)):
            b.cyl(side * 0.95, y + 1.05 + row * 0.42, d, 0.53, 0.09, c, seg=18)
        for k in range(10):
            px, pz = polar(k * 36, 0.525)
            shoe(b, side * 0.95 + px, y + 1.6, d + pz, 0.14, 0.24, DARK, ry=k * 36)
        b.cyl(side * 0.95, y + 2.35, d, 0.58, 0.1, A_CREAM2, seg=18)
        b.dome(side * 0.95, y + 2.45, d, 0.46, 0.4, A_GOLD, seg=18, rings=6, mat="metal", finial=GOLD)
    b.box(0, y, d - 0.08, 0.95, 2.1, 0.5, stucco)
    for k in range(5):
        shoe(b, -0.34 + k * 0.17, y + 1.55, d + 0.19, 0.13, 0.3, A_GREEN)
    shoe_ablaq(b, 0, y, d + 0.19, 0.72, 1.3, A_RED, WHITE)
    merlons(b, 0, y + 2.1, d + 0.1, 0.95, stucco, size=0.11, h=0.16, stepped=True)
    stairs(b, 0, 2.75, 0, 1.1, y - 0.06, 0.45, stone, y=0.06, steps=3)
    # the arcaded court and the tall square tower
    for side in (-1, 1):
        x = side * 1.55
        b.box(x, y, -0.95, 1.2, 1.2, 1.55, stone)
        b.box(x, y + 1.2, -0.95, 1.3, 0.1, 1.65, A_RED)
        b.hip_roof(x, y + 1.3, -0.95, 1.15, 0.32, 1.5, A_GREEN, ridge=0.7, eave=0.04)
        for k in (-0.3, 0.3):
            shoe(b, x + k, y, -0.165, 0.44, 0.9, A_RED)
            shoe(b, x + k, y, -0.15, 0.32, 0.78, DARK)
        palm(b, side * 1.5, 0.95, y=y, s=0.95)
    b.box(0, y, -1.45, 0.95, 3.35, 0.95, stone, taper=0.95)
    for h in (1.6, 2.5):
        b.box(0, y + h, -1.45, 1.0, 0.09, 1.0, A_RED)
    for k in (-0.2, 0.2):
        shoe(b, k, y + 2.7, -0.985, 0.26, 0.52, DARK)
    b.box(0, y + 3.35, -1.45, 1.12, 0.12, 1.12, A_CREAM2)
    _dome_on_drum(b, 0, y + 3.47, -1.45, 0.48, 0.26, 0.66, stone, A_GOLD, rim=A_GREEN, windows=8, seg=16, mat="metal")
    cloth(b, 0, y + 4.35, -1.45, A_GREEN, 0.7)
    _fountain(b, 0, y, 0.45, 0.5, A_CREAM2)


SEATS = {
    "turk": (turk_1, turk_2, turk_3, turk_4, turk_5),
    "kurdistan": (kurdistan_1, kurdistan_2, kurdistan_3, kurdistan_4, kurdistan_5),
    "irak": (irak_1, irak_2, irak_3, irak_4, irak_5),
    "iran": (iran_1, iran_2, iran_3, iran_4, iran_5),
    "arap": (arap_1, arap_2, arap_3, arap_4, arap_5),
}
