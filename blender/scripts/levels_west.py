"""Levels 1-5 of the Rus, Lehistan, Alman, Fransız and İngiliz seats (conventions in levels_common.py)."""
import math

from kingdoms import _crag  # first: kingdoms pulls in citadels and realms in the order they need
from citadels import _banner, _finial, _fountain, _lawn, _tree, _window_ring
from common import TAU, col, polar
from cultures import (DIRT, E_HONEY, E_LEAD, E_STONE, E_TRIM, F_SLATE, F_STONE, F_TRIM, G_PLASTER, G_ROCK, G_ROOF,
                      G_SLATE, G_STONE, G_TIMBER, G_WHITE, GLOW, L_BRICK, L_COPPER, L_ROOF, L_STONE, R_BLUE, R_BRICK,
                      R_BRICK2, R_GREEN, WATER, WHITE, _attic, _kokoshnik, _onion, _pepper, _quoins, _spike,
                      _tent_tower, _timber_house, _turret, arch, cloth, curtain, pad, panel, shade, slits)
from levels_common import (banner_pole, door_flap, fire, jar, mound, paling, ring_pts, rope, round_wall_tent, rug,
                           woodpile)
from parts import DARK, GOLD, WOOD, WOOD_DARK, column, door, merlons, stairs, window
from realms import church_tower, helmet as cupola, lancet, nave, oak, onion, pine, spire, stepped_gable

GRASS = col("#8f9c5a")
THATCH, THATCH2 = col("#c9a24f"), col("#a9853c")
LOG, LOG2 = col("#8a5a32"), col("#70482a")
CANVAS = col("#e3d5b5")


def _thatch_roof(b, x, y, z, w, h, d, ry=0.0, ridge=0.6, eave=0.16):
    b.hip_roof(x, y, z, w, h, d, THATCH, ry=ry, ridge=ridge, eave=eave)
    b.hip_roof(x, y + h * 0.32, z, w * 0.8, h * 0.7, d * 0.76, THATCH2, ry=ry, ridge=ridge, eave=eave * 0.6)
    b.box(x, y + h - 0.03, z, w * ridge + 0.1, 0.09, 0.1, WOOD_DARK, ry=ry)


def _fence(b, p0, p1, y=0.08, h=0.34):
    dx, dz = p1[0] - p0[0], p1[1] - p0[1]
    n = max(2, int(math.hypot(dx, dz) / 0.2))
    for k in range(n + 1):
        t = k / n
        b.box(p0[0] + dx * t, y, p0[1] + dz * t, 0.05, h, 0.05, LOG)
    for level in (h * 0.45, h * 0.82):
        b.limb((p0[0], y + level, p0[1]), (p1[0], y + level, p1[1]), 0.018, 0.018, LOG2, seg=4)


def _weapon_rack(b, x, z, y=0.08, shield=None, ry=0.0):
    with b.at(x, y, z, ry):
        for px in (-0.3, 0.3):
            b.box(px, 0, 0, 0.05, 0.55, 0.05, WOOD_DARK)
        b.limb((-0.34, 0.48, 0), (0.34, 0.48, 0), 0.022, 0.022, WOOD_DARK, seg=5)
        for k in range(4):
            px = -0.2 + k * 0.135
            b.limb((px, 0.0, 0.14), (px, 0.95, -0.04), 0.012, 0.012, WOOD, seg=4)
            b.cone(px, 0.94, -0.04, 0.03, 0.11, col("#b9c2cc"), seg=4, mat="metal")
        if shield:
            b.limb((0.0, 0.24, 0.1), (0.0, 0.24, 0.14), 0.17, 0.17, shield, seg=14)
            b.ball(0.0, 0.24, 0.15, 0.045, 0.045, 0.035, GOLD, seg=8, rings=5, mat="metal")


# =========================================================================
# RUS: tall shatyor tent - log izba - timber ostrog - walled posad with wooden church - white-stone court
# =========================================================================

def rus_1(b):
    pad(b, 3.2, 3.0, col("#8e9a5e"))
    red = col("#b3332f")
    with b.at(-0.15, 0, -0.3):
        round_wall_tent(b, 0.92, 0.45, 1.85, red, WHITE, red, WHITE, n=12)
        door_flap(b, 0, 0.93, 0.56, 0.7, col("#8f2420"))
        cloth(b, 0, 2.35, 0, col("#2f9fd6"), 0.7)
    fire(b, 0.95, 0.85)
    _weapon_rack(b, -1.15, 0.85, shield=red, ry=20)
    woodpile(b, 1.3, -0.35, ry=-25)
    rug(b, -0.15, 1.15, 0.7, 0.45, red, col("#e3b447"))
    for x, z, s in ((-1.3, -0.9, 0.62), (1.3, -1.05, 0.75), (1.45, 0.25, 0.45)):
        pine(b, x, z, s)
    banner_pole(b, 0.75, 1.15, 1.35, col("#2f9fd6"), s=0.55)


def _log_walls(b, x, y, z, w, d, rows, r=0.085):
    """Round logs laid one on another, ends crossing at the corners."""
    for row in range(rows):
        yy = y + r + row * r * 1.85
        c = LOG if row % 2 else LOG2
        for side in (-1, 1):
            b.limb((x - w / 2 - 0.1, yy, z + side * d / 2), (x + w / 2 + 0.1, yy, z + side * d / 2), r, r, c, seg=7)
            b.limb((x + side * w / 2, yy + r * 0.5, z - d / 2 - 0.1), (x + side * w / 2, yy + r * 0.5, z + d / 2 + 0.1), r,
                   r, c, seg=7)
    b.box(x, y, z, w - r, rows * r * 1.85, d - r, LOG2)
    return y + rows * r * 1.85 + r


def _nalichnik(b, x, y, z, w=0.2, h=0.3):
    """A window in its carved and painted frame."""
    b.box(x, y - 0.03, z, w + 0.12, h + 0.06, 0.03, WHITE)
    b.extrude([(-w / 2 - 0.08, 0), (w / 2 + 0.08, 0), (0, 0.12)], 0.035, R_BLUE, x=x, y=y + h + 0.03, z=z)
    b.box(x, y, z + 0.02, w, h, 0.012, GLOW, mat="glow")
    b.box(x, y, z + 0.03, 0.022, h, 0.008, WHITE)


def rus_2(b):
    pad(b, 3.8, 3.6, col("#8e9a5e"))
    y = 0.08
    top = _log_walls(b, -0.35, y, -0.4, 2.1, 1.45, 7)
    b.gable(-0.35, top - 0.05, -0.4, 2.45, 1.15, 1.9, col("#6d4a33"))
    for side in (-1, 1):
        b.extrude([(-0.72, 0), (0.72, 0), (0, 0.95)], 0.04, LOG, x=-0.35 + side * 1.12, y=top - 0.05, z=-0.4, ry=90)
        b.limb((-0.35 + side * 1.24, top - 0.02, 0.56), (-0.35 + side * 1.24, top + 1.14, -0.4), 0.035, 0.035, WHITE, seg=4)
        b.limb((-0.35 + side * 1.24, top - 0.02, -1.36), (-0.35 + side * 1.24, top + 1.14, -0.4), 0.035, 0.035, WHITE,
               seg=4)
    for k in (-0.95, -0.35, 0.25):
        _nalichnik(b, k, y + 0.42, 0.42)
    b.box(0.55, top + 0.5, -0.75, 0.24, 0.85, 0.24, col("#a9533f"))
    b.box(0.55, top + 1.35, -0.75, 0.3, 0.07, 0.3, WHITE)
    # the covered porch
    door(b, 1.0, y + 0.3, 0.36, w=0.34, h=0.62, frame=WHITE)
    b.box(1.05, y, 0.6, 0.7, 0.3, 0.5, LOG)
    stairs(b, 1.05, 1.15, 0, 0.55, 0.3, 0.32, LOG, y=y, steps=3)
    for px in (0.75, 1.35):
        b.box(px, y + 0.3, 0.8, 0.07, 0.7, 0.07, WHITE)
    b.gable(1.05, y + 1.0, 0.6, 0.8, 0.34, 0.6, col("#6d4a33"), ry=90)
    for p0, p1 in (((-1.75, 1.55), (0.55, 1.55)), ((1.55, 1.55), (1.75, 1.55)), ((1.75, 1.55), (1.75, -0.9)),
                   ((-1.75, 1.55), (-1.75, 0.45))):
        _fence(b, p0, p1)
    woodpile(b, -1.35, 0.9, ry=90)
    for x, z, s in ((-1.55, -1.25, 1.0), (1.5, -1.3, 0.85)):
        pine(b, x, z, s)
    jar(b, -0.55, 0.95, color=LOG2)
    banner_pole(b, -0.95, 1.2, 1.5, col("#2f9fd6"), s=0.6)


def _timber_tower(b, x, z, w, h, roof_h, y=0.08, roof=col("#5d4a3a")):
    """A square log tower with a jettied top and a tent roof."""
    rows = int(h / 0.16)
    for row in range(rows):
        b.box(x, y + row * h / rows, z, w, h / rows - 0.012, w, LOG if row % 2 else LOG2)
    b.box(x, y + h, z, w * 1.22, 0.08, w * 1.22, WOOD_DARK)
    b.box(x, y + h + 0.08, z, w * 1.1, 0.32, w * 1.1, LOG)
    for k in (-0.26, 0.0, 0.26):
        b.box(x + k * w, y + h + 0.14, z + w * 0.56, w * 0.12, 0.16, 0.02, DARK)
    b.hip_roof(x, y + h + 0.4, z, w * 1.2, roof_h, w * 1.2, roof, ridge=0.0, eave=0.1)
    _finial(b, x, y + h + 0.36 + roof_h, z, 0.55)
    return y + h + 0.4 + roof_h


def rus_3(b):
    pad(b, 4.3, 4.0, col("#8e9a5e"))
    y = 0.08
    a, d = 1.75, 1.6
    paling(b, [(a, d), (a, -d), (-a, -d), (-a, d), (a, d)], 0.82, color=LOG, gap=3)
    paling(b, [(-a, d), (-0.45, d)], 0.82, color=LOG)
    paling(b, [(0.45, d), (a, d)], 0.82, color=LOG)
    _timber_tower(b, 0, d, 0.78, 1.45, 1.05)
    arch(b, 0, y, d + 0.4, 0.42, 0.66, DARK, pointed=0.1)
    for sx in (-1, 1):
        _timber_tower(b, sx * a, -d, 0.55, 1.1, 0.7)
    # the chief's high log house
    top = _log_walls(b, -0.4, y, -0.5, 1.55, 1.15, 9)
    b.gable(-0.4, top - 0.05, -0.5, 1.85, 1.05, 1.55, R_GREEN)
    for k in (-0.75, -0.4, -0.05):
        _nalichnik(b, k, y + 0.85, 0.165, w=0.16, h=0.26)
    door(b, -0.4, y, 0.16, w=0.3, h=0.52, frame=WHITE)
    _kokoshnik(b, -0.4, top + 0.02, 0.2, 0.55, R_BLUE)
    cloth(b, -0.4, top + 0.85, -0.5, col("#2f9fd6"), 0.85)
    b.box(1.0, y, -0.25, 0.75, 0.6, 0.9, LOG2)
    b.gable(1.0, y + 0.6, -0.25, 0.9, 0.42, 1.0, col("#6d4a33"), ry=90)
    woodpile(b, 1.05, 0.75, ry=20)
    for x, z, s in ((-1.3, 0.75, 0.55), (-2.0, -0.4, 0.7), (2.0, 0.5, 0.7)):
        pine(b, x, z, s)


def rus_4(b):
    pad(b, 5.2, 4.8, col("#8e9a5e"))
    y = 0.42
    b.box(0, 0.06, -0.1, 4.9, 0.36, 4.5, col("#7d8a4a"), taper=0.88)
    a, d = 2.05, 1.85
    for p0, p1 in (((a, d), (a, -d)), ((a, -d), (-a, -d)), ((-a, -d), (-a, d)), ((-a, d), (-0.6, d)), ((0.6, d), (a, d))):
        paling(b, [p0, p1], 0.7, color=LOG, y=y)
        curtain(b, p0, p1, y + 0.55, 0.2, LOG2, WOOD_DARK, thick=0.3, crenel=False)
    for sx in (-1, 1):
        for sz in (-1, 1):
            _timber_tower(b, sx * a, sz * d, 0.66, 1.2, 0.95, y=y)
    _timber_tower(b, 0, d, 0.92, 1.55, 1.25, y=y, roof=R_GREEN)
    arch(b, 0, y, d + 0.47, 0.5, 0.78, DARK, pointed=0.1)
    stairs(b, 0, 2.55, 0, 0.8, y - 0.06, 0.45, LOG, y=0.06, steps=3)
    # the wooden church: stacked octagons under silver-shingled onions
    x, z = -0.75, -0.75
    b.box(x, y, z, 1.25, 1.05, 1.25, LOG)
    for k in range(4):
        _kokoshnik(b, x - 0.42 + k * 0.28, y + 1.05, z + 0.63, 0.27, LOG2, trim=col("#b9c0c8"))
    b.cyl(x, y + 1.05, z, 0.55, 0.62, LOG2, seg=8, smooth=False, ry=22.5)
    b.cyl(x, y + 1.67, z, 0.4, 0.45, LOG, seg=8, smooth=False, ry=22.5)
    onion(b, x, y + 2.12, z, 0.34, col("#aab4bf"), drum=LOG2, drum_h=0.28)
    for sx in (-1, 1):
        onion(b, x + sx * 0.5, y + 1.05, z + 0.45, 0.17, col("#aab4bf"), drum=LOG2, drum_h=0.3)
    lancet(b, x, y + 0.35, z + 0.63, w=0.2, h=0.5)
    # the boyar's terem
    top = _log_walls(b, 0.85, y, -0.65, 1.3, 1.05, 8)
    b.box(0.85, top - 0.06, -0.65, 1.05, 0.55, 0.85, LOG)
    for k in (0.6, 1.1):
        _nalichnik(b, k, top + 0.04, -0.215, w=0.14, h=0.24)
        _nalichnik(b, k, y + 0.55, -0.11, w=0.16, h=0.28)
    b.hip_roof(0.85, top + 0.49, -0.65, 1.15, 0.85, 0.95, R_GREEN, ridge=0.2, eave=0.14)
    cloth(b, 0.85, top + 1.25, -0.65, col("#2f9fd6"), 0.8)
    fire(b, 0.55, 0.65, y=y)
    woodpile(b, -1.2, 0.75, y=y, ry=80)


def rus_5(b):
    pad(b, 5.9, 5.4, col("#bda98a"))
    y = 0.34
    stone = col("#eee9dc")
    b.box(0, 0.06, -0.1, 5.6, 0.3, 5.0, col("#cfc7b4"), taper=0.96)
    a, d = 2.35, 2.05
    for p0, p1 in (((a, d), (a, -d)), ((a, -d), (-a, -d)), ((-a, -d), (-a, d)), ((-a, d), (-0.65, d)),
                   ((0.65, d), (a, d))):
        curtain(b, p0, p1, y, 0.82, stone, shade(stone, 0.85), thick=0.26, size=0.13)
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * a, sz * d
            b.cyl(x, y, z, 0.44, 1.35, stone, seg=10, smooth=False)
            b.cyl(x, y + 1.35, z, 0.52, 0.1, shade(stone, 0.85), seg=10, smooth=False)
            b.cone(x, y + 1.45, z, 0.5, 1.05, R_GREEN, seg=10, smooth=False)
            _finial(b, x, y + 2.47, z, 0.55)
    # gate tower
    b.box(0, y, d, 1.25, 1.75, 0.62, stone)
    arch(b, 0, y, d + 0.32, 0.66, 1.0, shade(stone, 0.82), pointed=0.15)
    arch(b, 0, y, d + 0.34, 0.5, 0.86, DARK, pointed=0.15)
    b.box(0, y + 1.75, d, 1.38, 0.1, 0.74, R_BRICK)
    b.hip_roof(0, y + 1.85, d, 1.2, 1.25, 0.62, R_GREEN, ridge=0.1, eave=0.1)
    _finial(b, 0, y + 3.08, d, 0.8)
    stairs(b, 0, 2.8, 0, 1.0, y - 0.06, 0.4, stone, y=0.06, steps=3)
    # the white cathedral with its golden helmet dome
    x, z = -0.8, -1.05
    b.box(x, y, z, 1.75, 2.15, 1.5, stone)
    for k in (-0.56, 0.0, 0.56):
        _kokoshnik(b, x + k, y + 2.15, z + 0.74, 0.55, stone, trim=shade(stone, 0.88))
        lancet(b, x + k, y + 1.15, z + 0.76, w=0.14, h=0.62)
    door(b, x, y, z + 0.77, w=0.4, h=0.72, frame=shade(stone, 0.85))
    onion(b, x, y + 2.3, z, 0.55, GOLD, drum=stone, drum_h=0.75)
    for sx in (-1, 1):
        onion(b, x + sx * 0.62, y + 2.15, z + 0.42, 0.24, GOLD, drum=stone, drum_h=0.45)
    # the prince's hall: two storeys, a high porch
    x = 1.15
    b.box(x, y, -0.8, 1.7, 1.6, 1.35, stone)
    b.box(x, y + 0.75, -0.8, 1.8, 0.09, 1.45, R_BRICK)
    for k in (-0.55, 0.0, 0.55):
        _nalichnik(b, x + k, y + 1.03, -0.11, w=0.18, h=0.34)
        arch(b, x + k, y + 0.14, -0.12, 0.24, 0.48, DARK, pointed=0.15)
    b.hip_roof(x, y + 1.6, -0.8, 1.75, 1.0, 1.4, R_GREEN, ridge=0.55, eave=0.12)
    cloth(b, x, y + 2.55, -0.8, col("#2f9fd6"), 0.95)
    _lawn(b, -1.35, y + 0.01, 0.85, 1.1, 1.0, edge=stone, flowers=10)
    for x, z in ((1.55, 1.0), (-1.95, 0.0), (1.95, 0.05)):
        pine(b, x, z, 0.75, y=y)


# =========================================================================
# LEHİSTAN: Sarmatian pavilion - thatched chata - ring stronghold - brick Gothic castle - Renaissance castle
# =========================================================================

L_CRIMSON = col("#b32446")


def lehistan_1(b):
    pad(b, 3.2, 3.0, col("#95a05e"))
    with b.at(-0.15, 0, -0.35):
        round_wall_tent(b, 0.9, 0.78, 0.82, L_CRIMSON, col("#c93a58"), L_CRIMSON, col("#8f1c38"), n=16, sx=1.45, sz=0.9)
        b.cyl(0, 0.82, 0, 0.92, 0.05, GOLD, seg=32, mat="metal")
        door_flap(b, 0, 0.82, 0.62, 0.68, GOLD)
        cloth(b, 0, 1.72, 0, col("#e2557f"), 0.6)
    b.box(-0.15, 0.95, 0.78, 1.2, 0.04, 0.55, GOLD, mat="metal")
    for side in (-1, 1):
        b.cyl(-0.15 + side * 0.55, 0.08, 1.02, 0.024, 0.9, WOOD_DARK, seg=6)
    rug(b, -0.15, 0.75, 1.0, 0.65, L_CRIMSON, GOLD)
    _weapon_rack(b, 1.3, 0.6, shield=L_CRIMSON, ry=-30)
    for x, z in ((-1.35, 0.85), (-1.15, 1.1)):
        b.cyl(x, 0.08, z, 0.13, 0.3, LOG, seg=10)
        b.cyl(x, 0.2, z, 0.135, 0.03, col("#5a5f66"), seg=10, mat="metal")
    fire(b, 0.75, 1.15)
    for x, z, s in ((-1.4, -0.95, 0.7), (1.45, -0.85, 0.6)):
        oak(b, x, z, s)


def _well_sweep(b, x, z, y=0.08):
    b.cyl(x, y, z, 0.2, 0.3, LOG, seg=8, smooth=False)
    b.cyl(x, y + 0.3, z, 0.16, 0.02, WATER, seg=8, mat="water")
    b.cyl(x - 0.45, y, z, 0.05, 0.95, LOG2, seg=6)
    b.limb((x - 0.85, y + 0.6, z), (x + 0.02, y + 1.5, z), 0.028, 0.02, LOG, seg=5)
    b.limb((x + 0.02, y + 1.5, z), (x, y + 0.5, z), 0.006, 0.006, DARK, seg=3)
    b.cyl(x, y + 0.42, z, 0.06, 0.1, WOOD_DARK, seg=8)
    b.box(x - 0.85, y + 0.52, z, 0.14, 0.14, 0.14, G_STONE)


def lehistan_2(b):
    pad(b, 3.8, 3.6, col("#95a05e"))
    y = 0.08
    wall = col("#f2eee2")
    b.box(-0.35, y, -0.45, 2.3, 0.82, 1.3, wall)
    b.box(-0.35, y, -0.45, 2.34, 0.16, 1.34, col("#3f6fb0"))
    for k in (-1.15, -0.65, 0.45):
        b.box(k, y + 0.28, 0.21, 0.32, 0.36, 0.03, col("#3f6fb0"))
        b.box(k, y + 0.32, 0.23, 0.22, 0.28, 0.012, GLOW, mat="glow")
        b.box(k, y + 0.32, 0.24, 0.022, 0.28, 0.006, wall)
    door(b, -0.1, y, 0.21, w=0.36, h=0.64, frame=col("#3f6fb0"))
    _thatch_roof(b, -0.35, y + 0.82, -0.45, 2.3, 1.15, 1.3)
    b.box(0.3, y + 1.55, -0.45, 0.22, 0.6, 0.22, col("#a9533f"))
    # the barn
    b.box(1.35, y, -0.15, 0.85, 0.62, 1.05, LOG)
    _thatch_roof(b, 1.35, y + 0.62, -0.15, 1.05, 0.68, 0.85, ry=90, ridge=0.5, eave=0.1)
    _well_sweep(b, 0.75, 1.0)
    for p0, p1 in (((-1.8, 1.5), (-0.5, 1.5)), ((0.0, 1.5), (1.8, 1.5)), ((-1.8, 1.5), (-1.8, -0.4)),
                   ((1.8, 1.5), (1.8, 0.45))):
        _fence(b, p0, p1)
    for k in range(5):
        x, z = -1.6 + k * 0.17, 0.62 + (k % 2) * 0.16
        h = 0.5 + 0.08 * (k % 3)
        b.limb((x, y, z), (x, y + h, z), 0.014, 0.012, col("#4f7a2c"), seg=4)
        b.ball(x, y + h + 0.04, z + 0.03, 0.08, 0.08, 0.035, col("#f2c21f"), seg=9, rings=4)
        b.ball(x, y + h + 0.04, z + 0.065, 0.032, 0.032, 0.015, col("#6a3f1a"), seg=7, rings=3)
    oak(b, -1.45, -1.3, 1.0)
    banner_pole(b, -0.95, 1.15, 1.45, col("#e2557f"), s=0.55)


def lehistan_3(b):
    pad(b, 4.3, 4.0, col("#95a05e"))
    b.cyl(0, 0.055, 0, 2.05, 0.03, WATER, seg=26, mat="water", smooth=False)
    mound(b, 1.85, 1.6, 0.55, color=col("#7a8a46"), y=0.06)
    y = 0.6
    b.cyl(0, y - 0.02, 0, 1.58, 0.03, DIRT, seg=22, smooth=False)
    pts = ring_pts(1.46, 18, start=10)
    for i in range(len(pts) - 1):
        if i in (17, 0):
            continue
        paling(b, [pts[i], pts[i + 1]], 0.55, color=LOG, y=y)
    _timber_tower(b, 0, 1.4, 0.7, 1.05, 0.75, y=y)
    arch(b, 0, y, 1.76, 0.36, 0.56, DARK, pointed=0.1)
    b.box(0, 0.45, 2.0, 0.55, 0.08, 0.7, LOG)
    for side in (-1, 1):
        _fence(b, (side * 0.27, 1.7), (side * 0.27, 2.32), y=0.5, h=0.22)
    # the prince's timber hall and watch tower
    top = _log_walls(b, -0.35, y, -0.3, 1.45, 0.95, 6)
    _thatch_roof(b, -0.35, top - 0.08, -0.3, 1.5, 0.85, 1.0)
    door(b, -0.35, y, 0.26, w=0.3, h=0.5, frame=L_CRIMSON)
    _timber_tower(b, 0.75, -0.65, 0.55, 1.85, 0.75, y=y, roof=L_ROOF)
    cloth(b, 0.75, y + 2.95, -0.65, col("#e2557f"), 0.7)
    for x, z, r in ((0.75, 0.55, 0.3), (-0.95, 0.65, 0.26)):
        b.cyl(x, y, z, r, 0.36, LOG2, seg=8, smooth=False)
        b.cone(x, y + 0.36, z, r * 1.25, 0.45, THATCH, seg=8, smooth=False)


def lehistan_4(b):
    pad(b, 5.1, 4.7, col("#95a05e"))
    y = 0.14
    b.box(0, 0.06, -0.1, 4.7, 0.1, 4.2, col("#a89a7e"))
    a, d = 2.05, 1.75
    for p0, p1 in (((a, d), (a, -d)), ((a, -d), (-a, -d)), ((-a, -d), (-a, d)), ((-a, d), (-0.65, d)),
                   ((0.65, d), (a, d))):
        curtain(b, p0, p1, y, 1.0, L_BRICK, L_STONE, thick=0.28, size=0.13)
    # the gatehouse under its stepped gable
    b.box(0, y, d, 1.3, 1.65, 0.6, L_BRICK)
    stepped_gable(b, 0, y + 1.65, d + 0.24, 1.3, 0.85, L_BRICK)
    arch(b, 0, y, d + 0.31, 0.66, 1.05, L_STONE, pointed=0.8)
    arch(b, 0, y, d + 0.33, 0.48, 0.9, DARK, pointed=0.8)
    for k in (-0.4, 0.4):
        arch(b, k, y + 1.15, d + 0.31, 0.16, 0.4, DARK, pointed=0.8)
    # the great house with its two gables
    b.box(-0.35, y, -0.85, 2.3, 1.95, 1.2, L_BRICK)
    for k in (-0.75, -0.25, 0.25, 0.75):
        arch(b, -0.35 + k, y + 0.95, -0.245, 0.22, 0.68, L_STONE, pointed=0.8)
        arch(b, -0.35 + k, y + 1.0, -0.23, 0.13, 0.56, GLOW, pointed=0.8, mat="glow")
    door(b, -0.35, y, -0.24, w=0.4, h=0.7, frame=L_STONE)
    b.gable(-0.35, y + 1.95, -0.85, 2.3, 0.85, 1.26, L_ROOF)
    for side in (-1, 1):
        stepped_gable(b, -0.35 + side * 1.17, y + 1.95, -0.85, 1.2, 0.95, L_BRICK, ry=90)
    # the corner tower with its pointed hat, and the square bastions
    b.cyl(1.55, y, -1.25, 0.55, 2.75, L_BRICK, seg=8, smooth=False, ry=22.5)
    for k in (1.3, 2.3):
        b.cyl(1.55, y + k, -1.25, 0.57, 0.08, L_STONE, seg=8, smooth=False, ry=22.5)
    _window_ring(b, 1.55, y + 2.35, -1.25, 0.52, 8, 0.12, 0.3, frame=L_STONE)
    b.cyl(1.55, y + 2.75, -1.25, 0.65, 0.12, L_STONE, seg=8, smooth=False, ry=22.5)
    b.cone(1.55, y + 2.87, -1.25, 0.66, 1.25, L_ROOF, seg=8, smooth=False)
    _finial(b, 1.55, y + 4.1, -1.25, 0.6)
    cloth(b, 1.55, y + 4.3, -1.25, col("#e2557f"), 0.6)
    for sx in (-1, 1):
        b.box(sx * a, y, d, 0.7, 1.3, 0.7, L_BRICK)
        b.hip_roof(sx * a, y + 1.3, d, 0.72, 0.72, 0.72, L_ROOF, ridge=0.0, eave=0.08)
    _well_sweep(b, 0.95, 0.55, y=y)
    woodpile(b, -1.5, 0.7, y=y, ry=90)


def lehistan_5(b):
    pad(b, 5.9, 5.4, col("#b9a789"))
    y = 0.34
    b.box(0, 0.06, -0.15, 5.4, 0.3, 4.6, L_STONE, taper=0.97)
    plaster = col("#e9d9b4")
    w = 1.9
    # the long house of three storeys with its attic crown
    b.box(0, y, -0.85, w * 2, 2.0, 1.45, plaster)
    for level in (0.68, 1.34, 2.0):
        b.box(0, y + level, -0.85, w * 2 + 0.1, 0.08, 1.55, L_STONE)
    for row in range(3):
        for k in range(9):
            window(b, -1.6 + k * 0.4, y + 0.16 + row * 0.66, -0.12, w=0.15, h=0.3, frame=L_STONE)
    _attic(b, 0, y + 2.08, -0.16, w * 2 - 0.5)
    b.hip_roof(0, y + 2.08, -0.9, w * 2 - 0.4, 0.75, 1.3, L_ROOF, ridge=0.8, eave=0.02)
    # four round corner towers under copper helms
    for sx in (-1, 1):
        for z, h in ((-0.15, 2.45), (-1.6, 2.75)):
            b.cyl(sx * w, y, z, 0.48, h, plaster, seg=14)
            for k in (0.68, 1.34, 2.0):
                b.cyl(sx * w, y + k, z, 0.5, 0.07, L_STONE, seg=14)
            _window_ring(b, sx * w, y + h - 0.42, z, 0.46, 6, 0.11, 0.26, frame=L_STONE)
            b.cyl(sx * w, y + h, z, 0.55, 0.1, L_STONE, seg=14)
            cupola(b, sx * w, y + h + 0.1, z, 0.46, L_COPPER)
    # the loggia stair and the low side ranges round the court
    for sx in (-1, 1):
        x = sx * 1.9
        b.box(x, y, 0.9, 0.75, 1.0, 1.55, plaster)
        b.box(x, y + 1.0, 0.9, 0.85, 0.08, 1.65, L_STONE)
        b.hip_roof(x, y + 1.08, 0.9, 0.7, 0.5, 1.5, L_ROOF, ridge=0.0, eave=0.05)
        for k in range(3):
            arch(b, x - sx * 0.385, y, 0.4 + k * 0.5, 0.36, 0.72, DARK, ry=90, pointed=0.1)
    stairs(b, 0, 0.55, 0, 0.9, 0.66, 0.65, L_STONE, y=y, steps=6)
    for side in (-1, 1):
        for k in range(3):
            column(b, side * 0.62 + side * k * 0.4, 0.0, 0.66, L_STONE, y=y, r=0.05, capital=L_STONE)
        b.box(side * 1.02, y + 0.66, 0.0, 0.98, 0.09, 0.34, L_STONE)
    # the gate tower
    gz = 2.0
    b.box(0, y, gz, 1.0, 1.55, 0.55, plaster)
    arch(b, 0, y, gz + 0.29, 0.6, 0.95, L_STONE, pointed=0.1)
    arch(b, 0, y, gz + 0.31, 0.46, 0.82, DARK, pointed=0.1)
    b.box(0, y + 1.55, gz, 1.12, 0.09, 0.66, L_STONE)
    cupola(b, 0, y + 1.64, gz, 0.42, L_COPPER)
    for sx in (-1, 1):
        curtain(b, (sx * 0.5, gz), (sx * 2.45, gz), y, 0.5, plaster, L_STONE, thick=0.2, size=0.1)
        cloth(b, sx * w, y + 3.6, -1.6, col("#e2557f"), 0.45)
    _fountain(b, 0, y, 1.3, 0.4, L_STONE)


# =========================================================================
# ALMAN: ridge tent - timber-framed farmstead - moated tower house - hill castle - imperial Pfalz
# =========================================================================

def alman_1(b):
    pad(b, 3.2, 3.0, col("#868f58"))
    canvas = col("#d9c79e")
    y = 0.08
    b.gable(-0.15, y, -0.4, 1.9, 1.25, 1.55, canvas, ry=90)
    for k, z in enumerate((-0.85, -0.4, 0.05)):
        for side in (-1, 1):
            b.limb((-0.15 + side * 0.79, y + 0.02, z), (-0.15, y + 1.262, z), 0.016, 0.016, col("#a8905e"), seg=4)
    for z in (0.57, -1.37):
        for side in (-1, 1):
            b.limb((-0.15 + side * 0.86, y, z), (-0.15 - side * 0.2, y + 1.56, z), 0.038, 0.03, WOOD_DARK, seg=5)
            b.ball(-0.15 - side * 0.22, y + 1.6, z, 0.06, 0.05, 0.05, WOOD_DARK, seg=6, rings=4)
    b.limb((-0.15, y + 1.3, -1.45), (-0.15, y + 1.3, 0.65), 0.03, 0.03, WOOD, seg=5)
    door_flap(b, -0.15, 0.58, 0.72, 0.86, col("#b49a68"))
    _weapon_rack(b, 1.2, 0.35, shield=col("#2b2a2e"), ry=-35)
    fire(b, -1.15, 0.8)
    woodpile(b, 1.3, -0.75, ry=15)
    for x, z, s in ((-1.4, -0.95, 0.75), (1.25, -1.2, 0.55)):
        pine(b, x, z, s)
    banner_pole(b, 0.7, 1.1, 1.65, col("#4a4f5c"), s=0.65)


def alman_2(b):
    pad(b, 3.8, 3.6, col("#868f58"))
    y = 0.08
    _timber_house(b, -0.5, y, -0.55, 2.0, 1.25, 1.2, 1.05)
    door(b, -0.85, y, 0.08, w=0.36, h=0.6, frame=G_TIMBER)
    _timber_house(b, 1.15, y, 0.15, 1.25, 0.78, 0.85, 0.68, ry=90)
    b.box(0.0, y + 1.9, -0.75, 0.22, 0.65, 0.22, col("#a9533f"))
    b.cyl(-1.05, y, 0.95, 0.32, 0.34, G_STONE, seg=12)
    b.cyl(-1.05, y + 0.34, 0.95, 0.25, 0.02, WATER, seg=12, mat="water")
    for side in (-1, 1):
        b.box(-1.05 + side * 0.28, y + 0.34, 0.95, 0.05, 0.55, 0.05, G_TIMBER)
    b.gable(-1.05, y + 0.89, 0.95, 0.75, 0.26, 0.45, G_ROOF)
    for p0, p1 in (((-1.8, 1.55), (-0.4, 1.55)), ((0.3, 1.55), (1.8, 1.55)), ((-1.8, 1.55), (-1.8, -0.3)),
                   ((1.8, 1.55), (1.8, 1.0))):
        _fence(b, p0, p1)
    woodpile(b, 0.15, 0.95, ry=90)
    oak(b, -1.45, -1.3, 0.95)
    pine(b, 1.45, -1.25, 0.9)
    banner_pole(b, 0.65, 1.25, 1.5, col("#4a4f5c"), s=0.55)


def alman_3(b):
    pad(b, 4.3, 4.0, col("#868f58"))
    b.cyl(0, 0.055, 0, 2.02, 0.03, WATER, seg=24, mat="water", smooth=False)
    y = 0.34
    b.cyl(0, 0.06, 0, 1.6, 0.28, G_ROCK, seg=18, r_top=1.5, smooth=False)
    pts = ring_pts(1.42, 12, start=15)
    for i in range(len(pts) - 1):
        if i == 11:
            continue
        curtain(b, pts[i], pts[i + 1], y, 0.42, G_STONE, shade(G_STONE, 0.82), thick=0.17, size=0.09)
    # the residential tower with its timber hoarding
    x, z = -0.15, -0.35
    b.box(x, y, z, 1.25, 2.15, 1.15, G_STONE, taper=0.96)
    for wy in (0.55, 1.3):
        for k in (-0.28, 0.28):
            arch(b, x + k, y + wy, z + 0.575 - wy * 0.012, 0.18, 0.36, DARK, pointed=0.1)
    door(b, x, y, z + 0.585, w=0.3, h=0.46, frame=G_WHITE)
    _timber_house(b, x, y + 2.15, z, 1.55, 0.55, 1.35, 0.95)
    cloth(b, x, y + 3.55, z, col("#4a4f5c"), 0.7)
    _timber_house(b, 0.85, y, 0.3, 0.7, 0.55, 0.55, 0.45, ry=90)
    # gate and drawbridge
    b.box(0.35, y, 1.4, 0.62, 0.85, 0.32, G_STONE)
    b.hip_roof(0.35, y + 0.85, 1.4, 0.66, 0.5, 0.36, G_ROOF, ridge=0.3, eave=0.07)
    arch(b, 0.35, y, 1.57, 0.34, 0.54, DARK, pointed=0.1)
    b.box(0.35, 0.25, 1.95, 0.45, 0.07, 0.75, WOOD)
    for side in (-1, 1):
        b.limb((0.35 + side * 0.2, y + 0.75, 1.55), (0.35 + side * 0.21, 0.3, 2.28), 0.01, 0.01, col("#565a60"), seg=4,
               mat="metal")
    for x, z, s in ((-2.0, 0.9, 0.75), (1.95, -0.9, 0.85), (-1.85, -1.2, 0.65)):
        pine(b, x, z, s)


def alman_4(b):
    pad(b, 5.1, 4.7, col("#868f58"))
    _crag(b, 0, -0.45, 2.1, 0.85, G_ROCK, y=0.0, seg=15)
    for x, z, r, h in ((-2.05, 0.7, 0.5, 0.55), (1.95, 0.75, 0.55, 0.65), (-1.8, -1.65, 0.5, 0.55)):
        _crag(b, x, z, r, h, G_ROCK, y=0.0, seg=8)
    y = 0.82
    pts = [(-0.45, 1.3), (-1.7, 0.6), (-1.75, -0.95), (-0.65, -1.85), (0.9, -1.75), (1.75, -0.7), (1.6, 0.7), (0.55, 1.3)]
    for i in range(len(pts) - 1):
        curtain(b, pts[i], pts[i + 1], y, 0.58, G_STONE, shade(G_STONE, 0.82), thick=0.2, size=0.11)
    for x, z in (pts[1], pts[5]):
        b.cyl(x, y - 0.2, z, 0.34, 1.15, G_STONE, seg=12)
        b.cone(x, y + 0.95, z, 0.42, 0.7, G_SLATE, seg=12)
    # the bergfried
    b.cyl(-0.75, y, -0.75, 0.46, 2.75, G_WHITE, seg=14, r_top=0.41)
    _window_ring(b, -0.75, y + 1.55, -0.75, 0.43, 4, 0.11, 0.26, frame=G_STONE)
    b.cyl(-0.75, y + 2.75, -0.75, 0.42, 0.16, G_STONE, seg=14, r_top=0.54)
    for k in range(8):
        px, pz = polar(k * 45, 0.49)
        b.box(-0.75 + px, y + 2.91, -0.75 + pz, 0.16, 0.2, 0.12, G_STONE, ry=k * 45)
    b.cone(-0.75, y + 2.91, -0.75, 0.42, 1.0, G_SLATE, seg=14, mat="glaze")
    cloth(b, -0.75, y + 3.85, -0.75, col("#4a4f5c"), 0.55)
    # the palas with its row of round-headed windows
    b.box(0.6, y, -0.7, 1.6, 1.35, 1.0, G_WHITE)
    for row in (0.32, 0.86):
        for k in range(5):
            arch(b, 0.0 + k * 0.3, y + row, -0.195, 0.19, 0.36, G_STONE, pointed=0.0)
            arch(b, 0.0 + k * 0.3, y + row + 0.03, -0.18, 0.12, 0.29, GLOW, pointed=0.0, mat="glow")
    b.gable(0.6, y + 1.35, -0.7, 1.76, 0.82, 1.12, G_ROOF)
    for side in (-1, 1):
        stepped_gable(b, 0.6 + side * 0.89, y + 1.35, -0.7, 1.05, 0.9, G_WHITE, ry=90)
    _timber_house(b, -0.55, y, 0.35, 0.85, 0.62, 0.6, 0.5)
    # gatehouse and the climbing way
    b.box(0.05, y - 0.05, 1.32, 0.75, 1.15, 0.45, G_STONE)
    b.hip_roof(0.05, y + 1.1, 1.32, 0.78, 0.7, 0.48, G_ROOF, ridge=0.25, eave=0.08)
    arch(b, 0.05, y - 0.05, 1.555, 0.42, 0.72, DARK, pointed=0.0)
    stairs(b, 0.05, 2.35, 0, 0.6, y - 0.05, 0.75, G_STONE, steps=7)
    for x, z, s in ((-2.25, -0.3, 0.8), (2.2, -0.2, 0.9), (2.0, -1.65, 0.75)):
        pine(b, x, z, s)


def alman_5(b):
    pad(b, 5.9, 5.4, col("#868f58"))
    y = 0.42
    stone = col("#c9bfa9")
    b.box(0, 0.06, -0.5, 5.4, 0.38, 3.6, stone, taper=0.97)
    stairs(b, 0, 2.15, 0, 1.9, y - 0.06, 0.85, stone, y=0.06, steps=6)
    # the imperial hall: a long range with great arcaded windows
    b.box(0, y, -0.95, 4.3, 2.0, 1.35, stone)
    for k in range(6):
        x = -1.85 + k * 0.74
        if k in (2, 3):
            continue
        for dx in (-0.17, 0.0, 0.17):
            arch(b, x + dx, y + 1.0, -0.265, 0.15, 0.62, DARK, pointed=0.0)
        arch(b, x, y + 0.98, -0.28, 0.62, 0.86, shade(stone, 0.84), pointed=0.0)
        arch(b, x, y + 0.16, -0.265, 0.34, 0.54, DARK, pointed=0.0)
    b.box(0, y + 0.82, -0.95, 4.42, 0.09, 1.47, shade(stone, 0.85))
    b.box(0, y + 2.0, -0.95, 4.45, 0.11, 1.5, shade(stone, 0.85))
    b.gable(0, y + 2.11, -0.95, 4.35, 1.1, 1.55, G_SLATE)
    # the great gabled centre
    b.box(0, y, -0.4, 1.3, 2.35, 0.4, col("#d6cdb8"))
    for dx in (-0.36, 0.0, 0.36):
        arch(b, dx, y + 1.15, -0.19, 0.3, 0.85 if dx == 0 else 0.68, DARK, pointed=0.0)
    arch(b, 0, y, -0.19, 0.56, 0.86, shade(stone, 0.78), pointed=0.0)
    arch(b, 0, y, -0.175, 0.4, 0.72, DARK, pointed=0.0)
    b.extrude([(-0.72, 0), (0.72, 0), (0, 1.05)], 0.34, col("#d6cdb8"), x=0, y=y + 2.35, z=-0.38)
    b.limb((0, y + 2.75, -0.22), (0, y + 2.75, -0.19), 0.2, 0.2, DARK, seg=16)
    b.ball(0, y + 2.75, -0.18, 0.07, 0.07, 0.03, GOLD, seg=10, rings=4, mat="metal")
    for side in (-1, 1):
        b.limb((side * 0.78, y + 2.36, -0.2), (0, y + 3.48, -0.2), 0.045, 0.045, G_SLATE, seg=4)
    _finial(b, 0, y + 3.45, -0.38, 0.75)
    # the end towers and the palace chapel
    for sx in (-1, 1):
        x = sx * 2.35
        b.box(x, y, -1.05, 0.8, 2.85, 0.8, stone)
        for wy in (1.0, 1.8):
            for k in (-0.14, 0.14):
                arch(b, x + k, y + wy, -0.645, 0.16, 0.42, DARK, pointed=0.0)
        b.hip_roof(x, y + 2.85, -1.05, 0.86, 1.05, 0.86, G_SLATE, ridge=0.0, eave=0.08)
        _finial(b, x, y + 3.88, -1.05, 0.55)
        cloth(b, x, y + 4.1, -1.05, col("#4a4f5c"), 0.45)
    cx, cz = 1.75, 0.55
    b.cyl(cx, y, cz, 0.62, 1.15, stone, seg=8, smooth=False, ry=22.5)
    _window_ring(b, cx, y + 0.45, cz, 0.58, 8, 0.15, 0.36, frame=shade(stone, 0.82))
    b.cyl(cx, y + 1.15, cz, 0.68, 0.09, shade(stone, 0.85), seg=8, smooth=False, ry=22.5)
    b.cone(cx, y + 1.24, cz, 0.68, 0.85, G_ROOF, seg=8, smooth=False)
    _finial(b, cx, y + 2.08, cz, 0.55)
    # the stable range and the lion on its column
    _timber_house(b, -1.85, y, 0.45, 1.25, 0.72, 0.75, 0.6, ry=90)
    b.box(-0.6, 0.06, 1.75, 0.36, 0.75, 0.36, stone)
    b.ball(-0.6, 0.93, 1.75, 0.13, 0.11, 0.19, col("#8a6a3a"), seg=9, rings=6, mat="metal")
    b.ball(-0.6, 1.05, 1.9, 0.1, 0.1, 0.09, col("#8a6a3a"), seg=9, rings=6, mat="metal")
    for x, z, s in ((-2.6, 1.6, 0.9), (2.65, 1.65, 0.85), (1.0, 2.2, 0.55)):
        pine(b, x, z, s)


# =========================================================================
# FRANSIZ: Frankish pavilion - thatched farm and dovecote - fortified manor - great round keep - towered castle
# =========================================================================

F_BLUE = col("#24409c")


def _gold_lily(b, x, y, z, s=1.0, ry=0.0):
    with b.at(x, y, z, ry):
        b.extrude([(0, 0.1 * s), (0.03 * s, 0.03 * s), (0, -0.09 * s), (-0.03 * s, 0.03 * s)], 0.012, GOLD, mat="metal")
        for side in (-1, 1):
            b.extrude([(0, -0.015 * s), (side * 0.07 * s, 0.05 * s), (side * 0.08 * s, -0.01 * s),
                       (side * 0.035 * s, -0.03 * s)], 0.012, GOLD, mat="metal")
        b.box(0, -0.045 * s, 0, 0.1 * s, 0.022 * s, 0.014, GOLD, mat="metal")


def fransa_1(b):
    pad(b, 3.2, 3.0, col("#96a05c"))
    with b.at(-0.15, 0, -0.35):
        round_wall_tent(b, 0.95, 0.9, 1.0, F_BLUE, col("#3453b8"), F_BLUE, col("#e8dcc0"), n=10)
        for k in (-3, -2, 2, 3):
            a = k * 36
            px, pz = polar(a, 0.93)
            _gold_lily(b, px, 0.56, pz, 1.2, ry=a)
        door_flap(b, 0, 0.93, 0.6, 0.78, GOLD)
        cloth(b, 0, 2.15, 0, col("#3b4fd1"), 0.7)
    _weapon_rack(b, 1.2, 0.55, shield=F_BLUE, ry=-30)
    for x, z in ((-1.3, 0.55), (-1.15, 0.85)):
        b.cyl(x, 0.08, z, 0.13, 0.3, LOG, seg=10)
        b.cyl(x, 0.2, z, 0.135, 0.03, col("#5a5f66"), seg=10, mat="metal")
    fire(b, 0.7, 1.1)
    rug(b, -0.15, 1.0, 0.8, 0.5, F_BLUE, GOLD)
    for x, z, s in ((-1.4, -0.95, 0.65), (1.4, -0.95, 0.6)):
        oak(b, x, z, s)
    banner_pole(b, -0.95, 1.15, 1.45, col("#3b4fd1"), s=0.55)


def _dovecote(b, x, z, y=0.08):
    b.cyl(x, y, z, 0.46, 1.45, F_STONE, seg=14)
    b.cyl(x, y + 1.0, z, 0.5, 0.07, F_TRIM, seg=14)
    for k in range(8):
        px, pz = polar(k * 45, 0.46)
        b.box(x + px, y + 1.18, z + pz, 0.07, 0.09, 0.02, DARK, ry=k * 45)
    b.cyl(x, y + 1.45, z, 0.52, 0.08, F_TRIM, seg=14)
    b.cone(x, y + 1.53, z, 0.56, 0.95, F_SLATE, seg=14)
    _finial(b, x, y + 2.46, z, 0.55)
    door(b, x, y, z + 0.45, w=0.22, h=0.38, frame=F_TRIM)


def fransa_2(b):
    pad(b, 3.8, 3.6, col("#96a05c"))
    y = 0.08
    wall = col("#d8c9a5")
    b.box(-0.45, y, -0.6, 2.0, 0.95, 1.2, wall)
    for k in (-1.15, -0.75, 0.15):
        window(b, k, y + 0.38, 0.005, w=0.18, h=0.32, frame=col("#3b4fd1"))
    door(b, -0.3, y, 0.005, w=0.36, h=0.66, frame=WOOD_DARK)
    b.gable(-0.45, y + 0.95, -0.6, 2.2, 1.3, 1.5, THATCH)
    for side in (-1, 1):
        b.extrude([(-0.6, 0), (0.6, 0), (0, 1.1)], 0.04, wall, x=-0.45 + side * 1.0, y=y + 0.95, z=-0.6, ry=90)
    b.box(0.2, y + 1.6, -0.75, 0.24, 0.95, 0.24, F_TRIM)
    _dovecote(b, 1.25, -0.45)
    # the vine rows and the cart
    for row in range(3):
        z = 0.62 + row * 0.36
        for k in range(5):
            x = -1.65 + k * 0.28
            b.box(x, y, z, 0.03, 0.34, 0.03, WOOD)
            b.ball(x, y + 0.27, z, 0.11, 0.09, 0.09, col("#4f7a2c"), seg=7, rings=5, jitter=0.14)
            if k % 2 == 0:
                b.ball(x + 0.03, y + 0.17, z + 0.07, 0.04, 0.055, 0.035, col("#5a2a6a"), seg=6, rings=4)
    b.box(0.85, y + 0.2, 0.95, 0.75, 0.22, 0.45, LOG)
    for side in (-1, 1):
        b.limb((0.72, y + 0.2, 0.95 + side * 0.25), (0.72, y + 0.2, 0.95 + side * 0.3), 0.2, 0.2, WOOD_DARK, seg=12)
    b.limb((1.2, y + 0.3, 0.95), (1.7, y + 0.1, 0.95), 0.025, 0.025, WOOD, seg=5)
    jar(b, 1.45, 0.4)
    oak(b, -1.5, -1.35, 0.95)
    banner_pole(b, 0.35, 1.35, 1.45, col("#3b4fd1"), s=0.55)


def fransa_3(b):
    pad(b, 4.3, 4.0, col("#96a05c"))
    y = 0.08
    a, d = 1.7, 1.55
    for p0, p1 in (((a, d), (a, -d)), ((a, -d), (-a, -d)), ((-a, -d), (-a, d)), ((-a, d), (-0.5, d)), ((0.5, d), (a, d))):
        curtain(b, p0, p1, y, 0.55, F_STONE, F_TRIM, thick=0.2, crenel=False)
    # the manor house under its tall slate roof
    b.box(-0.25, y, -0.55, 2.0, 1.45, 1.15, F_STONE)
    b.box(-0.25, y + 0.72, -0.55, 2.08, 0.08, 1.23, F_TRIM)
    for row in (0.2, 0.92):
        for k in (-0.62, 0.02, 0.6):
            window(b, -0.25 + k, y + row, 0.03, w=0.18, h=0.36, frame=WHITE)
    door(b, -0.55, y, 0.04, w=0.34, h=0.62, frame=F_TRIM)
    b.hip_roof(-0.25, y + 1.45, -0.55, 2.0, 1.2, 1.15, F_SLATE, ridge=0.62, eave=0.08)
    for k in (-0.55, 0.3):
        b.box(k, y + 1.7, 0.0, 0.3, 0.35, 0.2, F_STONE)
        window(b, k, y + 1.76, 0.11, w=0.12, h=0.2, frame=WHITE)
        b.extrude([(-0.2, 0), (0.2, 0), (0, 0.3)], 0.24, F_SLATE, x=k, y=y + 2.05, z=0.0)
    for k in (-0.95, 0.45):
        b.box(k, y + 2.05, -0.75, 0.2, 0.85, 0.24, F_STONE)
        b.box(k, y + 2.9, -0.75, 0.26, 0.07, 0.3, F_TRIM)
    _pepper(b, 1.05, -0.2, 0.46, 2.15, 1.35, y)
    cloth(b, -0.25, y + 2.6, -0.55, col("#3b4fd1"), 0.7)
    # gate and its two posts
    for side in (-1, 1):
        b.box(side * 0.5, y, d, 0.3, 0.92, 0.3, F_STONE)
        b.cone(side * 0.5, y + 0.92, d, 0.24, 0.32, F_SLATE, seg=8, smooth=False)
    b.box(0, y + 0.7, d, 0.75, 0.14, 0.2, F_TRIM)
    _dovecote(b, -1.25, 0.65)
    for sx in (-1, 1):
        _lawn(b, sx * 0.62 + 0.25, y + 0.01, 0.75, 0.75, 0.8, edge=F_STONE, flowers=12,
              colors=("#3b4fd1", "#ffffff", "#e0394f"))
    for x, z, s in ((-2.0, -0.9, 0.7), (2.0, 0.85, 0.75)):
        oak(b, x, z, s)


def fransa_4(b):
    pad(b, 5.1, 4.7, col("#96a05c"))
    y = 0.3
    b.cyl(0, 0.06, -0.1, 1.55, 0.04, WATER, seg=28, mat="water", smooth=False)
    # the great round keep in its own ditch
    b.cyl(0, 0.08, -0.35, 1.0, 0.22, F_TRIM, seg=20, smooth=False)
    b.cyl(0, y, -0.35, 0.82, 2.9, F_STONE, seg=20, r_top=0.78)
    b.cyl(0, y, -0.35, 0.95, 0.4, F_TRIM, seg=20, r_top=0.82)
    for wy, n in ((0.75, 4), (1.6, 6)):
        _window_ring(b, 0, y + wy, -0.35, 0.8, n, 0.13, 0.34, offset=30, frame=F_TRIM)
    b.cyl(0, y + 2.9, -0.35, 0.8, 0.18, F_TRIM, seg=20, r_top=0.95)
    b.cyl(0, y + 3.08, -0.35, 0.95, 0.22, F_STONE, seg=20)
    for k in range(14):
        px, pz = polar(k * 360 / 14, 0.9)
        b.box(px, y + 3.3, -0.35 + pz, 0.2, 0.2, 0.11, F_STONE, ry=k * 360 / 14)
    b.cone(0, y + 3.3, -0.35, 0.78, 1.25, F_SLATE, seg=20, mat="glaze")
    _finial(b, 0, y + 4.53, -0.35, 0.7)
    cloth(b, 0, y + 4.75, -0.35, col("#3b4fd1"), 0.55)
    # the outer square with its four little towers
    a, d = 2.15, 1.85
    for p0, p1 in (((a, d), (a, -d)), ((a, -d), (-a, -d)), ((-a, -d), (-a, d)), ((-a, d), (-0.55, d)),
                   ((0.55, d), (a, d))):
        curtain(b, p0, p1, 0.08, 0.95, F_STONE, F_TRIM, thick=0.24, size=0.12)
    for sx in (-1, 1):
        for sz in (-1, 1):
            _pepper(b, sx * a, sz * d, 0.36, 1.3, 0.9, 0.08, windows=4)
        _pepper(b, sx * 0.55, d, 0.24, 1.25, 0.7, 0.08, windows=0)
    arch(b, 0, 0.08, d + 0.08, 0.5, 0.78, DARK, pointed=0.3)
    b.box(0, 0.86, d, 0.62, 0.36, 0.26, F_STONE)
    _gold_lily(b, 0, 1.05, d + 0.14, 1.3)
    b.box(0, 0.3, 0.95, 0.5, 0.07, 0.75, WOOD)
    # lodgings against the walls
    for sx in (-1, 1):
        b.box(sx * 1.6, 0.08, -0.6, 0.7, 0.9, 1.6, F_STONE)
        b.hip_roof(sx * 1.6, 0.98, -0.6, 0.72, 0.62, 1.62, F_SLATE, ridge=0.0, eave=0.05)


def fransa_5(b):
    pad(b, 5.9, 5.4, col("#96a05c"))
    b.box(0, 0.085, -0.05, 5.7, 0.02, 5.1, WATER, mat="water")
    y = 0.34
    b.box(0, 0.06, -0.15, 4.95, 0.3, 4.3, F_TRIM, taper=0.98)
    a, d, cz = 2.15, 1.85, -0.15
    # four ranges of lodgings make the square
    for x, z, w, dp in ((0, cz - d, a * 2, 0.62), (-a, cz, 0.62, d * 2), (a, cz, 0.62, d * 2),
                        (-1.35, cz + d, 1.6, 0.5), (1.35, cz + d, 1.6, 0.5)):
        low = z > cz
        h = 1.15 if low else 1.6
        b.box(x, y, z, w, h, dp, F_STONE)
        b.box(x, y + h, z, w + 0.06, 0.09, dp + 0.06, F_TRIM)
        along_x = w >= dp
        b.hip_roof(x, y + h + 0.09, z, max(w, dp) - 0.1, 0.62, min(w, dp) - 0.04, F_SLATE, ry=0 if along_x else 90,
                   ridge=0.92, eave=0.03)
        if along_x:
            for k in range(int(w / 0.38)):
                px = x - w / 2 + 0.24 + k * 0.38
                window(b, px, y + 0.3, z + dp / 2 + 0.005, w=0.13, h=0.3, frame=WHITE)
    for sx in (-1, 1):
        _pepper(b, sx * a, cz + d, 0.46, 1.95, 1.45, y)
        _pepper(b, sx * a, cz - d, 0.5, 2.5, 1.7, y)
        _pepper(b, sx * a, cz, 0.34, 2.05, 1.15, y)
        _pepper(b, sx * 0.48, cz + d, 0.29, 1.75, 1.0, y, windows=3)
    _pepper(b, 0, cz - d, 0.4, 2.35, 1.4, y)
    # the great tower standing free in the court
    b.cyl(0, y, -0.55, 0.72, 2.75, F_STONE, seg=18)
    b.cyl(0, y + 1.3, -0.55, 0.75, 0.08, F_TRIM, seg=18)
    _window_ring(b, 0, y + 1.7, -0.55, 0.7, 8, 0.14, 0.36, frame=WHITE)
    b.cyl(0, y + 2.75, -0.55, 0.74, 0.14, F_TRIM, seg=18, r_top=0.88)
    b.cyl(0, y + 2.89, -0.55, 0.88, 0.16, F_STONE, seg=18)
    b.cone(0, y + 3.05, -0.55, 0.9, 1.9, F_SLATE, seg=18, mat="glaze")
    _finial(b, 0, y + 4.93, -0.55, 1.0)
    cloth(b, 0, y + 5.25, -0.55, col("#3b4fd1"), 0.6)
    arch(b, 0, y, cz + d + 0.03, 0.56, 0.92, DARK, pointed=0.3)
    b.box(0, y + 1.0, cz + d, 0.55, 0.3, 0.42, F_STONE)
    _gold_lily(b, 0, y + 1.16, cz + d + 0.22, 1.4)
    b.box(0, 0.26, 2.3, 0.6, 0.08, 1.0, F_STONE)
    for sx in (-1, 1):
        _lawn(b, sx * 0.9, y + 0.01, 0.55, 1.0, 0.95, edge=F_STONE, flowers=12, colors=("#3b4fd1", "#ffffff", "#e0394f"))


# =========================================================================
# İNGİLİZ: striped marquee - Saxon hall - motte and bailey - round shell keep - concentric castle
# =========================================================================

E_RED = col("#bb2e28")


def ingiliz_1(b):
    pad(b, 3.2, 3.0, col("#8f9c5a"))
    y, wall_h = 0.08, 0.72
    hw, hd = 1.05, 0.7
    with b.at(-0.15, 0, -0.45):
        n = 8
        for k in range(n):
            x0, x1 = -hw + k * 2 * hw / n, -hw + (k + 1) * 2 * hw / n
            c = E_RED if k % 2 else WHITE
            b.box((x0 + x1) / 2, y, hd, 2 * hw / n, wall_h, 0.03, c)
            b.box((x0 + x1) / 2, y, -hd, 2 * hw / n, wall_h, 0.03, c)
            b.extrude([(x0, 0.02), (x1, 0.02), ((x0 + x1) / 2, -0.12)], 0.03, WHITE if k % 2 else E_RED, x=0, y=y + wall_h,
                      z=hd + 0.04)
        for side in (-1, 1):
            b.box(side * hw, y, 0, 0.03, wall_h, hd * 2, WHITE)
            b.box(side * hw * 0.99, y, 0, 0.05, wall_h, hd * 0.6, E_RED)
        for side in (-1, 1):
            cx = side * hw * 0.5
            b.hip_roof(cx, y + wall_h, 0, hw * 0.95, 0.95, hd * 2, E_RED if side < 0 else WHITE, ridge=0.06, eave=0.06)
            b.cyl(cx, y + wall_h + 0.9, 0, 0.025, 0.34, WOOD_DARK, seg=5)
            b.ball(cx, y + wall_h + 1.27, 0, 0.055, 0.055, 0.055, GOLD, seg=8, rings=5, mat="metal")
        cloth(b, -hw * 0.5, y + wall_h + 1.0, 0, col("#14a39a"), 0.55)
        cloth(b, hw * 0.5, y + wall_h + 1.0, 0, E_RED, 0.55)
        door_flap(b, 0, hd + 0.03, 0.62, 0.66, E_RED, y=y)
    # the archery butt and arrows
    b.limb((1.35, 0.45, 0.62), (1.35, 0.45, 0.76), 0.3, 0.3, THATCH, seg=16)
    for r, c, dz in ((0.22, WHITE, 0.765), (0.15, E_RED, 0.772), (0.07, GOLD, 0.779)):
        b.limb((1.35, 0.45, 0.76), (1.35, 0.45, dz), r, r, c, seg=16)
    for side in (-1, 1):
        b.limb((1.35 + side * 0.24, 0.08, 0.9), (1.35, 0.5, 0.66), 0.02, 0.02, WOOD_DARK, seg=4)
    fire(b, -1.2, 0.75)
    woodpile(b, -0.1, 1.15, ry=90)
    oak(b, -1.45, -1.05, 0.65)
    jar(b, 0.65, 0.75, color=LOG)


def ingiliz_2(b):
    pad(b, 3.8, 3.6, col("#8f9c5a"))
    y = 0.08
    # the great hall of timber: bowed walls, a steep thatch, crossed gable boards
    cz = -0.55
    for k, (x, depth) in enumerate(zip((-1.02, -0.61, -0.2, 0.21, 0.62, 1.03), (1.05, 1.28, 1.4, 1.4, 1.28, 1.05))):
        b.box(x, y, cz, 0.41, 0.78, depth, LOG if k % 2 else LOG2)
        for side in (-1, 1):
            b.box(x - 0.2, y, cz + side * depth / 2, 0.075, 0.82, 0.09, WOOD_DARK)
    _thatch_roof(b, 0.0, y + 0.78, cz, 2.55, 1.3, 1.35, ridge=0.72, eave=0.18)
    for side in (-1, 1):
        x = side * 0.95
        for lean in (-1, 1):
            b.limb((x, y + 1.82, cz + lean * 0.24), (x, y + 2.42, cz - lean * 0.14), 0.035, 0.025, WOOD_DARK, seg=5)
    door(b, -0.2, y, cz + 0.71, w=0.4, h=0.66, frame=col("#c9962f"))
    b.gable(-0.2, y + 0.82, cz + 0.82, 0.8, 0.42, 0.5, THATCH2, ry=90)
    for x in (-0.82, 0.42):
        b.box(x, y + 0.34, cz + 0.72, 0.16, 0.2, 0.02, DARK)
    # the round byre and the hurdles
    b.cyl(1.35, y, 0.7, 0.45, 0.42, col("#b59a6c"), seg=12)
    b.cone(1.35, y + 0.42, 0.7, 0.57, 0.65, THATCH, seg=12, smooth=False)
    for p0, p1 in (((-1.8, 1.55), (-0.55, 1.55)), ((0.15, 1.55), (1.8, 1.55)), ((-1.8, 1.55), (-1.8, -0.2))):
        _fence(b, p0, p1)
    _weapon_rack(b, -1.2, 0.75, shield=E_RED, ry=20)
    fire(b, 0.35, 0.85)
    oak(b, -1.5, -1.35, 1.05)
    banner_pole(b, 0.75, 1.3, 1.55, col("#14a39a"), s=0.55)


def ingiliz_3(b):
    pad(b, 4.3, 4.0, col("#8f9c5a"))
    y = 0.08
    mx, mz = -0.55, -0.55
    # the motte with its wooden tower
    b.cyl(mx, y - 0.02, mz, 1.45, 1.1, col("#6f8f42"), seg=22, r_top=0.95, smooth=False, jitter=0.1)
    top = y + 1.08
    pts = ring_pts(0.88, 14, start=8)
    for i in range(len(pts) - 1):
        (x0, z0), (x1, z1) = pts[i], pts[i + 1]
        paling(b, [(mx + x0, mz + z0), (mx + x1, mz + z1)], 0.34, color=LOG, y=top, step=0.13)
    for px in (-0.3, 0.3):
        for pz in (-0.3, 0.3):
            b.box(mx + px, top, mz + pz, 0.09, 0.45, 0.09, WOOD_DARK)
    for row in range(7):
        b.box(mx, top + 0.45 + row * 0.16, mz, 0.82, 0.148, 0.82, LOG if row % 2 else LOG2)
    for k in (-0.2, 0.2):
        b.box(mx + k, top + 0.95, mz + 0.42, 0.11, 0.2, 0.02, DARK)
    b.box(mx, top + 1.57, mz, 1.0, 0.08, 1.0, WOOD_DARK)
    for side in (-1, 1):
        merlons(b, mx, top + 1.65, mz + side * 0.45, 0.95, LOG, size=0.11, h=0.18)
        merlons(b, mx + side * 0.45, top + 1.65, mz, 0.85, LOG, ry=90, size=0.11, h=0.18)
    cloth(b, mx, top + 1.65, mz, col("#14a39a"), 1.0)
    # the steps down and the palisaded yard
    stairs(b, 0.45, 0.72, 45, 0.34, 1.08, 1.05, LOG, y=y, steps=9)
    paling(b, [(0.55, -1.55), (1.95, -1.0), (1.95, 1.15), (0.95, 1.85), (-0.95, 1.85), (-1.85, 1.0)], 0.55, color=LOG,
           gap=2)
    for side in (-1, 1):
        b.box(side * 0.34, y, 1.85, 0.14, 0.95, 0.14, WOOD_DARK)
    b.box(0, y + 0.88, 1.85, 0.9, 0.12, 0.2, WOOD_DARK)
    top2 = _log_walls(b, 1.05, y, -0.05, 0.95, 0.75, 4)
    _thatch_roof(b, 1.05, top2 - 0.08, -0.05, 1.0, 0.65, 0.8)
    b.box(1.2, y, 0.95, 0.6, 0.42, 0.55, LOG2)
    b.gable(1.2, y + 0.42, 0.95, 0.72, 0.32, 0.66, THATCH2)
    fire(b, -0.2, 1.05)
    oak(b, -2.0, -1.4, 0.8)


def ingiliz_4(b):
    pad(b, 5.1, 4.7, col("#8f9c5a"))
    y = 0.08
    mz = -0.55
    b.cyl(0, y - 0.02, mz, 1.85, 0.95, col("#6f8f42"), seg=26, r_top=1.35, smooth=False, jitter=0.1)
    top = y + 0.93
    # the shell keep: a ring of stone with buildings leaning inside it
    n = 14
    pts = ring_pts(1.22, n, start=180 / n)
    for i in range(n):
        x0, z0 = pts[i]
        b.box(x0 * 1.04, top, mz + z0 * 1.04, 0.16, 1.05, 0.16, E_TRIM)
    for i in range(n):
        curtain(b, (pts[i + 1][0], pts[i + 1][1] + mz), (pts[i][0], pts[i][1] + mz), top, 1.05, E_STONE, E_TRIM, thick=0.24,
                size=0.12)
    for k in (-0.5, 0.0, 0.5):
        arch(b, k, top + 0.35, mz + 1.335, 0.16, 0.4, DARK, pointed=0.3)
    _turret(b, 0.0, mz - 0.75, 0.75, 1.95, top)
    b.hip_roof(-0.45, top + 0.8, mz + 0.05, 0.8, 0.45, 1.0, E_LEAD, ridge=0.4, eave=0.06)
    b.box(-0.45, top, mz + 0.05, 0.75, 0.8, 0.95, E_HONEY)
    cloth(b, 0.0, top + 2.5, mz - 0.75, col("#14a39a"), 0.85)
    # gatehouse below and the stair up the mound
    gz = 1.75
    b.box(0, y, gz, 0.9, 1.15, 0.45, E_HONEY)
    arch(b, 0, y, gz + 0.235, 0.5, 0.8, DARK, pointed=0.3)
    merlons(b, 0, y + 1.15, gz + 0.16, 0.9, E_HONEY, size=0.11, h=0.15)
    for side in (-1, 1):
        _turret(b, side * 0.55, gz, 0.4, 1.4, y, color=E_HONEY, cap=False)
        curtain(b, (side * 0.75, gz), (side * 2.15, 1.35), y, 0.62, E_HONEY, E_TRIM, thick=0.2, size=0.11)
        curtain(b, (side * 2.15, 1.35), (side * 2.15, -0.8), y, 0.62, E_HONEY, E_TRIM, thick=0.2, size=0.11)
        _turret(b, side * 2.15, 1.35, 0.42, 0.95, y, color=E_HONEY, cap=False)
    stairs(b, 0, 1.45, 0, 0.55, 0.9, 0.7, E_STONE, y=y, steps=8)
    for x, z, s in ((-2.25, -1.55, 0.85), (2.3, -1.5, 0.75)):
        oak(b, x, z, s)


def ingiliz_5(b):
    pad(b, 5.9, 5.4, col("#8f9c5a"))
    b.box(0, 0.085, -0.05, 5.7, 0.02, 5.1, WATER, mat="water")
    y = 0.2
    b.box(0, 0.06, -0.1, 5.0, 0.16, 4.4, col("#7f8c4c"), taper=0.98)
    # the low outer ring
    a, d = 2.35, 2.05
    for p0, p1 in (((a, d - 0.1), (a, -d)), ((a, -d), (-a, -d)), ((-a, -d), (-a, d - 0.1)), ((-a, d - 0.1), (-0.5, d)),
                   ((0.5, d), (a, d - 0.1))):
        curtain(b, p0, p1, y, 0.45, E_HONEY, E_TRIM, thick=0.19, size=0.1)
    for x, z in ((-a, d - 0.1), (a, d - 0.1), (-a, -d), (a, -d), (-a, 0), (a, 0), (0, -d)):
        b.cyl(x, y, z, 0.26, 0.68, E_HONEY, seg=12)
        b.cyl(x, y + 0.68, z, 0.29, 0.08, E_TRIM, seg=12)
    # the high inner ring with its drum towers
    ia, id_, cz = 1.45, 1.2, -0.25
    for p0, p1 in (((ia, cz + id_), (ia, cz - id_)), ((ia, cz - id_), (-ia, cz - id_)),
                   ((-ia, cz - id_), (-ia, cz + id_))):
        curtain(b, p0, p1, y, 1.35, E_STONE, E_TRIM, thick=0.28, size=0.13)
    curtain(b, (-ia, cz + id_), (-0.6, cz + id_), y, 1.35, E_STONE, E_TRIM, thick=0.28, size=0.13)
    curtain(b, (0.6, cz + id_), (ia, cz + id_), y, 1.35, E_STONE, E_TRIM, thick=0.28, size=0.13)

    def drum(x, z, r, h):
        b.cyl(x, y, z, r * 1.14, 0.22, E_TRIM, seg=16, r_top=r)
        b.cyl(x, y, z, r, h, E_STONE, seg=16)
        _window_ring(b, x, y + h * 0.62, z, r * 0.96, 6, r * 0.24, h * 0.14, frame=E_TRIM)
        b.cyl(x, y + h, z, r * 1.12, 0.14, E_TRIM, seg=16)
        for k in range(9):
            px, pz = polar(k * 40, r * 0.98)
            b.box(x + px, y + h + 0.14, z + pz, r * 0.4, 0.2, r * 0.22, E_STONE, ry=k * 40)

    for sx in (-1, 1):
        drum(sx * ia, cz + id_, 0.48, 2.25)
        drum(sx * ia, cz - id_, 0.52, 2.6)
        drum(sx * 0.52, cz + id_ + 0.12, 0.36, 2.45)
        cloth(b, sx * ia, y + 2.75, cz - id_, col("#14a39a"), 0.7)
    # the gatehouse between the twin towers, the hall and the royal tower
    b.box(0, y, cz + id_, 0.8, 1.95, 0.62, E_STONE)
    arch(b, 0, y, cz + id_ + 0.32, 0.52, 0.95, E_TRIM, pointed=0.3)
    arch(b, 0, y, cz + id_ + 0.34, 0.38, 0.82, DARK, pointed=0.3)
    merlons(b, 0, y + 1.95, cz + id_ + 0.24, 0.8, E_STONE, size=0.12, h=0.17)
    _banner(b, 0, y + 1.15, cz + id_ + 0.34, 0.3, 0.55, col("#b5322c"))
    nave(b, -0.45, cz - 0.55, 1.45, 1.35, 0.7, E_HONEY, E_LEAD, 0.75, windows=4, buttress=False, y=y)
    _turret(b, 0.8, cz - 0.6, 0.72, 3.1, y)
    cloth(b, 0.8, y + 4.05, cz - 0.6, col("#14a39a"), 0.85)
    curtain(b, (-0.45, d + 0.0), (-0.45, cz + id_), y, 0.4, E_HONEY, E_TRIM, thick=0.14, size=0.08)
    curtain(b, (0.45, d + 0.0), (0.45, cz + id_), y, 0.4, E_HONEY, E_TRIM, thick=0.14, size=0.08)
    b.box(0, 0.2, 2.45, 0.6, 0.08, 0.85, WOOD)


SEATS = {
    "rus": (rus_1, rus_2, rus_3, rus_4, rus_5),
    "lehistan": (lehistan_1, lehistan_2, lehistan_3, lehistan_4, lehistan_5),
    "alman": (alman_1, alman_2, alman_3, alman_4, alman_5),
    "fransa": (fransa_1, fransa_2, fransa_3, fransa_4, fransa_5),
    "ingiliz": (ingiliz_1, ingiliz_2, ingiliz_3, ingiliz_4, ingiliz_5),
}
