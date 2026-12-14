"""Instanced assets: constructible buildings, vegetation, people, caravans, ships and the royal lion."""
import math

from common import TAU, Builder, clear_scene, col, export, marker, polar
from parts import (DARK, GOLD, LEAF, LEAF_DARK, WOOD, WOOD_DARK, arch_points, bush, column, cypress, door, house, merlons, palm, stall, stones, tent, tower_round, tower_square, wall, window)

STONE = col("#a99c88")
STONE_D = col("#847766")
SOIL = col("#8a6036")
DIRT = col("#b7986a")
WHEAT = col("#e3bb45")
CROP = col("#5f9a32")
SKIN = col("#c78f68")
CLOTH = col("#f2f2f2")


def _one(name, build, seed, subdivide=0.7, ao=True, **kw):
    b = Builder(seed)
    build(b)
    return b.finalize(name, subdivide=subdivide, ao=ao, **kw)


# ---- constructible buildings (footprint about 2 x 2) ----------------------

def _pad(b, w=2.0, d=2.0, color=DIRT):
    b.box(0, -0.25, 0, w, 0.29, d, color, taper=0.96)


def b_house(style):
    def build(b):
        _pad(b, 1.9, 1.7)
        house(b, 0, -0.05, 0, style, y=0.04, s=1.12)
        for x in (-0.82, 0.8):
            bush(b, x, 0.62, y=0.04, s=0.7)
    return build


def b_farm(b):
    _pad(b, 2.3, 2.3, SOIL)
    for i in range(9):
        z = -0.95 + i * 0.235
        if z < -0.35:
            x0, x1 = -0.2, 1.0
        else:
            x0, x1 = -1.0, 1.0
        green = i % 3 != 0
        b.box((x0 + x1) / 2, 0.04, z, x1 - x0, 0.05, 0.11, SOIL)
        n = int((x1 - x0) / 0.13)
        for k in range(n):
            x = x0 + (k + 0.5) * (x1 - x0) / n
            if green:
                b.cone(x, 0.07, z, 0.065, b.rng.uniform(0.12, 0.2), CROP, seg=5, smooth=False)
            else:
                b.box(x, 0.07, z, 0.07, b.rng.uniform(0.16, 0.24), 0.07, WHEAT, taper=1.3)
    b.box(-0.65, 0.04, -0.7, 0.62, 0.42, 0.55, col("#d9c49a"))
    b.hip_roof(-0.65, 0.46, -0.7, 0.72, 0.3, 0.65, col("#a94b30"), ridge=0.5)
    door(b, -0.65, 0.04, -0.42, w=0.17, h=0.28)
    b.dome(-0.12, 0.04, -0.82, 0.2, 0.34, WHEAT, seg=9, rings=4, mat="paint")
    for i in range(11):
        t = -1.1 + i * 0.22
        for x, z in ((t, 1.12), (t, -1.12), (1.12, t), (-1.12, t)):
            b.box(x, 0.0, z, 0.04, 0.22, 0.04, WOOD)
    for y in (0.11, 0.18):
        for x, z, w, d in ((0, 1.12, 2.24, 0.02), (0, -1.12, 2.24, 0.02), (1.12, 0, 0.02, 2.24), (-1.12, 0, 0.02, 2.24)):
            b.box(x, y, z, w, 0.025, d, WOOD)


def b_lumber(b):
    _pad(b)
    for x in (-0.75, -0.05):
        for z, h in ((-0.6, 0.75), (0.1, 0.55)):
            b.box(x, 0.04, z, 0.07, h, 0.07, WOOD_DARK)
    with b.at(-0.4, 0, -0.25):
        b.gable(0, 0.62, 0, 0.95, 0.34, 1.0, col("#8a3f27"), ry=90)
    b.box(-0.4, 0.04, -0.62, 0.7, 0.5, 0.06, WOOD)
    for row, n in enumerate((4, 3, 2)):
        for i in range(n):
            x, y = 0.28 + i * 0.17 + row * 0.085, 0.11 + row * 0.14
            b.limb((x, y, -0.6), (x, y, 0.25), 0.08, 0.08, col("#8a5a30"))
            b.limb((x, y, 0.25), (x, y, 0.265), 0.06, 0.06, col("#d8ab6e"))
    for x, z in ((-0.6, 0.6), (-0.15, 0.75), (0.55, 0.65)):
        b.cyl(x, 0.04, z, 0.11, 0.16, col("#7a5230"), seg=9)
        b.cyl(x, 0.2, z, 0.085, 0.01, col("#d8ab6e"), seg=9)
    b.limb((-0.15, 0.2, 0.75), (-0.05, 0.45, 0.72), 0.02, 0.02, WOOD)
    b.box(-0.02, 0.4, 0.72, 0.14, 0.08, 0.04, col("#9aa0a8"), mat="metal")


def b_quarry(b):
    _pad(b, 2.1, 2.0, col("#c3b49a"))
    for i, (x, z, w, h) in enumerate(((-0.55, -0.55, 0.9, 0.62), (0.15, -0.65, 0.7, 0.42), (-0.7, 0.05, 0.55, 0.3))):
        b.box(x, 0.04, z, w, h, w * 0.75, STONE if i != 1 else STONE_D, ry=i * 13, taper=0.82)
        stones(b, w * 0.8, h, z + w * 0.34, STONE, 5)
    for x, z in ((0.5, 0.45), (0.78, 0.45), (0.64, 0.45), (0.2, 0.7), (-0.25, 0.55)):
        y = 0.04 + (0.2 if (x, z) == (0.64, 0.45) else 0.0)
        b.box(x, y, z, 0.24, 0.19, 0.22, col("#d6cbb6"), ry=b.rng.uniform(-8, 8))
    b.limb((0.62, 0.04, -0.3), (0.62, 1.1, -0.3), 0.05, 0.04, WOOD)
    b.limb((0.62, 1.05, -0.3), (0.1, 1.28, 0.05), 0.035, 0.025, WOOD)
    b.limb((0.62, 0.55, -0.3), (0.32, 1.17, -0.1), 0.02, 0.02, WOOD_DARK)
    b.limb((0.1, 1.28, 0.05), (0.1, 0.62, 0.05), 0.008, 0.008, DARK, seg=4)
    b.box(0.1, 0.42, 0.05, 0.24, 0.19, 0.22, col("#d6cbb6"))


def b_mine(b):
    _pad(b, 2.1, 2.0, col("#8d7a63"))
    for x, z, rx, h in ((0, -0.45, 0.95, 0.85), (-0.55, -0.2, 0.55, 0.55), (0.6, -0.3, 0.5, 0.45)):
        b.dome(x, 0.0, z, rx, h, col("#6f6357"), seg=9, rings=4, mat="paint")
    for x in (-0.3, 0.3):
        b.box(x, 0.04, 0.42, 0.11, 0.6, 0.14, WOOD)
    b.box(0, 0.64, 0.42, 0.82, 0.13, 0.16, WOOD_DARK)
    b.box(0, 0.04, 0.36, 0.5, 0.6, 0.08, DARK)
    for x in (-0.12, 0.12):
        b.box(x, 0.04, 0.78, 0.03, 0.025, 0.7, col("#7b8188"), mat="metal")
    for i in range(5):
        b.box(0, 0.035, 0.5 + i * 0.14, 0.36, 0.02, 0.05, WOOD_DARK)
    b.box(0, 0.12, 0.85, 0.34, 0.2, 0.3, col("#5d4a3a"), taper=1.2)
    for i in range(8):
        b.ball(b.rng.uniform(-0.12, 0.12), 0.34, 0.85 + b.rng.uniform(-0.1, 0.1), 0.06, 0.05, 0.06,
               col("#4b5662"), seg=6, rings=4, mat="metal")
    for x in (-0.17, 0.17):
        for z in (0.76, 0.95):
            b.limb((x - 0.02, 0.1, z), (x + 0.02, 0.1, z), 0.06, 0.06, DARK)
    b.cone(0.42, 0.55, 0.5, 0.05, 0.11, col("#ffb63b"), seg=6, mat="glow")


def b_market(b):
    _pad(b, 2.3, 2.1, col("#cdb48a"))
    stall(b, -0.58, -0.45, 14, col("#c23b35"), y=0.04)
    stall(b, 0.55, -0.55, -16, col("#2b6fb5"), y=0.04)
    with b.at(0.05, 0.04, 0.3):
        b.cyl(0, 0, 0, 0.06, 1.1, WOOD_DARK, seg=6)
        for i in range(10):
            a, c = polar(i * 36, 0.62), polar((i + 1) * 36, 0.62)
            color = col("#e0a52f") if i % 2 else col("#f4ead2")
            b.mesh([(a[0], 0.72, a[1]), (c[0], 0.72, c[1]), (0, 1.12, 0)], [(0, 1, 2)], color)
            b.mesh([(a[0], 0.72, a[1]), (c[0], 0.72, c[1]), (c[0], 0.64, c[1]), (a[0], 0.64, a[1])], [(0, 1, 2, 3)], color)
        b.dome(0, 1.1, 0, 0.07, 0.09, GOLD, seg=8, rings=3, mat="metal")
    for x, z in ((-0.75, 0.55), (-0.55, 0.75), (0.8, 0.4), (0.7, 0.7), (-0.68, 0.62)):
        b.box(x, 0.04 + (0.19 if x == -0.68 else 0), z, 0.19, 0.19, 0.19, col("#b88443"), ry=b.rng.uniform(0, 40))
    for x, z in ((0.4, 0.85), (0.2, 0.9), (-0.15, 0.8)):
        b.cyl(x, 0.04, z, 0.09, 0.22, col("#a9632f"), seg=9, r_top=0.055)


def b_tower(b):
    _pad(b, 1.5, 1.5, STONE_D)
    b.box(0, 0.04, 0, 0.95, 1.8, 0.95, STONE, taper=0.82)
    stones(b, 0.75, 1.7, 0.45, STONE, 22)
    b.box(0, 1.84, 0, 1.1, 0.12, 1.1, STONE_D)
    for a in (0, 90, 180, 270):
        x, z = polar(a, 0.5)
        merlons(b, x, 1.96, z, 1.08, STONE, ry=a, size=0.13, h=0.17)
    window(b, 0, 1.2, 0.41, w=0.15, h=0.34)
    door(b, 0, 0.04, 0.48, w=0.28, h=0.48, frame=WOOD)
    for x in (-0.3, 0.3):
        for z in (-0.3, 0.3):
            b.box(x, 1.96, z, 0.06, 0.55, 0.06, WOOD_DARK)
    b.hip_roof(0, 2.51, 0, 0.85, 0.5, 0.85, col("#7d3a2c"), ridge=0.0)
    b.cone(0, 1.96, 0, 0.1, 0.24, col("#ff9a2b"), seg=6, mat="glow")


def b_academy(b):
    _pad(b, 2.2, 2.0, col("#d9ccb0"))
    b.box(0, 0.04, -0.2, 1.6, 0.14, 1.25, col("#e9dfc8"))
    b.box(0, 0.18, -0.35, 1.35, 0.85, 0.85, col("#eadbb8"))
    for i in range(5):
        column(b, -0.66 + i * 0.33, 0.27, 0.86, col("#f4ecd8"), y=0.18, r=0.055, capital=GOLD)
    b.box(0, 1.03, -0.1, 1.55, 0.12, 1.15, col("#d9c49a"))
    b.gable(0, 1.15, 0.2, 1.55, 0.3, 0.55, col("#3a6c9c"))
    b.cyl(0, 1.15, -0.4, 0.42, 0.22, col("#eadbb8"), seg=12)
    for i in range(6):
        x, z = polar(i * 60, 0.42)
        window(b, x, 1.18, -0.4 + z, ry=i * 60, w=0.09, h=0.16)
    b.dome(0, 1.37, -0.4, 0.42, 0.44, col("#2f7fb8"), finial=GOLD)
    door(b, 0, 0.18, 0.09, w=0.3, h=0.5, frame=col("#2f7fb8"))


def b_scaffold(b):
    for x in (-0.85, 0.85):
        for z in (-0.85, 0.85):
            b.limb((x, 0, z), (x, 1.35, z), 0.035, 0.03, WOOD)
    for y in (0.45, 0.95):
        for x0, z0, x1, z1 in ((-0.85, 0.85, 0.85, 0.85), (0.85, 0.85, 0.85, -0.85), (0.85, -0.85, -0.85, -0.85),
                               (-0.85, -0.85, -0.85, 0.85)):
            b.limb((x0, y, z0), (x1, y, z1), 0.022, 0.022, WOOD_DARK, seg=6)
        b.box(0, y + 0.02, 0.85, 1.75, 0.035, 0.22, col("#b98a4f"))
    b.limb((-0.85, 0, 0.86), (0.0, 0.95, 0.86), 0.018, 0.018, WOOD, seg=5)
    b.limb((0.85, 0, 0.86), (0.0, 0.95, 0.86), 0.018, 0.018, WOOD, seg=5)
    b.box(0.45, 0, 1.05, 0.3, 0.16, 0.2, col("#c9a06a"))


def b_garrison(b):
    """A frontier fort: curtain wall, four towers, gatehouse, barracks and drill yard."""
    wood = col("#b98a4f")
    b.box(0, -0.3, 0, 3.6, 0.34, 3.6, DIRT, taper=0.94)
    r = 1.45
    for x0, z0, x1, z1 in ((-r, -r, r, -r), (r, -r, r, r), (-r, r, -r, -r)):
        wall(b, (x0, z0), (x1, z1), 0.62, STONE, thick=0.24, detail=False)
    wall(b, (r, r), (0.42, r), 0.62, STONE, thick=0.24, detail=False)
    wall(b, (-0.42, r), (-r, r), 0.62, STONE, thick=0.24, detail=False)
    for x in (-r, r):
        for z in (-r, r):
            tower_round(b, x, z, 0.3, 1.0, STONE, roof="flat", slits=False)
    for x in (-0.46, 0.46):
        tower_square(b, x, r, 0.34, 0.98, STONE_D)
    b.box(0, 0.72, r, 0.62, 0.18, 0.3, STONE_D)
    door(b, 0, 0.04, r - 0.05, w=0.52, h=0.62)
    # barracks
    b.box(-0.45, 0.04, -0.75, 1.25, 0.6, 0.62, col("#d9c49a"))
    b.hip_roof(-0.45, 0.64, -0.75, 1.4, 0.34, 0.76, col("#8f4330"), ridge=0.7)
    door(b, -0.45, 0.04, -0.43, w=0.2, h=0.34)
    for x, z in ((0.7, -0.65), (0.75, 0.3)):
        tent(b, x, z, 20, col("#b4553d"), y=0.04, s=0.62)
    # weapon rack and crates
    for i in range(5):
        b.limb((-0.95 + i * 0.12, 0.04, 0.35), (-0.95 + i * 0.12, 0.62, 0.25), 0.016, 0.012, WOOD_DARK, seg=5)
    b.box(-0.73, 0.34, 0.3, 0.62, 0.05, 0.05, wood)
    b.box(-0.8, 0.04, 0.85, 0.3, 0.26, 0.3, wood)
    b.box(-0.45, 0.04, 0.95, 0.22, 0.2, 0.22, wood, ry=25)
    b.cyl(0.0, 0.04, 0.0, 0.03, 1.55, col("#8a8f96"), seg=6, mat="metal")


# ---- the frontier: a castle with its market, caravanserai and tents ---------
# Instanced in numbers, so these are built lean: castle < 3000 triangles, bazaar < 1500,
# caravanserai < 2000 and one tent < 150.

CASTLE_D = col("#9d8c74")
SAND = col("#dcbd8b")
SAND_D = col("#b48d5b")
CANVAS = col("#f3e8cc")
CANVAS_D = col("#d5bd8e")
PENNANT = col("#d8432f")



def _arch(b, x, y, z, w, h, color=DARK, ry=0.0, mat="paint", pointed=0.45, depth=0.04):
    """A cheap pointed arch panel (half the triangles of parts.arch_points' default)."""
    b.extrude(arch_points(w, h, pointed=pointed, steps=4), depth, color, x=x, y=y, z=z, ry=ry, mat=mat)


def _slit(b, x, y, z, ry=0.0, w=0.09, h=0.16):
    b.box(x, y, z, w, h, 0.03, col("#ffb95e"), ry=ry, mat="glow")


def b_bazaar(b):
    """A small open market: four stalls with striped awnings over their goods."""
    b.box(0, -0.25, 0, 1.96, 0.28, 1.34, col("#cdb48a"), taper=0.96)
    y = 0.03
    stripes = ("#cf3a30", "#2f74c0", "#e8a11f", "#2f8f5b")
    goods = ("#e0562f", "#f0bd39", "#73a53a", "#93509f", "#c8323c", "#e9e0c6")
    for k, (x, z, ry) in enumerate(((-0.5, -0.33, 8), (0.48, -0.35, -7), (-0.52, 0.32, -10), (0.52, 0.31, 11))):
        stripe = col(stripes[k])
        with b.at(x, y, z, ry):
            for px in (-0.33, 0.33):
                for pz, ph in ((-0.21, 0.64), (0.19, 0.49)):
                    b.box(px, 0, pz, 0.045, ph, 0.045, WOOD_DARK)
            for i in range(5):
                color = stripe if i % 2 == 0 else CANVAS
                with b.at(-0.3 + i * 0.15, 0, 0, -90):
                    b.extrude([(-0.26, 0.65), (0.11, 0.53), (0.11, 0.56), (-0.26, 0.68)], 0.15, color)
                b.box(-0.3 + i * 0.15, 0.475, 0.112, 0.13, 0.065, 0.016, color)
            b.box(0, 0, 0.13, 0.66, 0.2, 0.24, WOOD)
            for i in range(6):
                px, pz = -0.23 + (i % 3) * 0.23, 0.08 if i < 3 else 0.19
                b.dome(px, 0.2, pz, 0.09, 0.09, col(goods[(k * 2 + i) % len(goods)]), seg=5, rings=2, mat="paint")
    for x, z, s in ((0.02, -0.5, 0.15), (0.0, -0.31, 0.11), (-0.04, 0.54, 0.13)):
        b.box(x, y, z, s, s, s, col("#b88443"), ry=b.rng.uniform(0, 45))
    for x, z in ((0.03, 0.02), (0.14, 0.14), (-0.1, 0.16)):
        b.cyl(x, y, z, 0.065, 0.16, col("#b5683a"), seg=6, r_top=0.035)
    b.box(0.9, y, 0.02, 0.1, 0.15, 0.2, col("#d9c49a"), taper=0.7)


def _pack_camel(b, x, y, z, ry, load, s=1.0):
    """A camel of about 150 triangles."""
    hide, leg = col("#c9974f"), col("#a5773c")
    with b.at(x, y, z, ry, s):
        b.ball(0, 0.29, 0, 0.085, 0.095, 0.17, hide, seg=7, rings=5)
        b.ball(0, 0.38, -0.01, 0.052, 0.08, 0.075, hide, seg=6, rings=4)
        b.limb((0, 0.3, 0.14), (0, 0.45, 0.25), 0.04, 0.026, hide, seg=4)
        b.limb((0, 0.46, 0.23), (0, 0.435, 0.34), 0.033, 0.018, hide, seg=4)
        for side in (-1, 1):
            for pz in (-0.11, 0.11):
                b.limb((side * 0.055, 0.25, pz), (side * 0.06, 0.0, pz * 1.1), 0.024, 0.015, leg, seg=3)
            b.box(side * 0.098, 0.25, -0.02, 0.06, 0.11, 0.15, col(load))


def b_caravanserai(b):
    """Courtyard inn: four wings, a tall arched gate, camels and bales."""
    b.box(0, -0.3, 0, 2.16, 0.35, 2.16, col("#cbab7c"), taper=0.96)
    y, h = 0.05, 0.48

    def wing(x, z, w, d, height):
        b.box(x, y, z, w, height, d, SAND)
        b.box(x, y + height, z, w + 0.04, 0.06, d + 0.04, SAND_D)

    wing(0, -0.82, 1.96, 0.34, 0.6)
    for side in (-1, 1):
        wing(side * 0.81, 0, 0.34, 1.28, h)
        wing(side * 0.66, 0.81, 0.64, 0.34, h)
        for sz in (-1, 1):
            x, z = side * 0.81, sz * 0.81
            height = 0.6 if sz < 0 else h
            b.cyl(x, y + height + 0.05, z, 0.16, 0.08, SAND, seg=8, smooth=False)
            b.dome(x, y + height + 0.13, z, 0.16, 0.18, col("#2a93a8"), seg=8, rings=3, bulge=0.1)
        # arcades facing into the court, and windows outside
        for k in range(3):
            _arch(b, side * 0.635, y, -0.4 + k * 0.4, 0.24, 0.34, ry=-side * 90)
            _slit(b, side * 0.985, y + 0.24, -0.4 + k * 0.4, ry=90)
        _slit(b, side * 0.66, y + 0.22, 0.985)
    for k in range(5):
        _arch(b, -0.5 + k * 0.25, y, -0.645, 0.19, 0.38, SAND_D)
        _arch(b, -0.5 + k * 0.25, y, -0.625, 0.13, 0.33, DARK)

    # the gate: a tall portal with the way through cut out of it
    opening = arch_points(0.36, 0.66, pointed=0.5, steps=4)
    outline = [(-0.36, 0), (-0.36, 0.96), (0.36, 0.96), (0.36, 0)] + opening[1:] + opening[:1]
    b.extrude(outline, 0.34, SAND, y=y, z=0.84)
    b.box(0, y + 0.96, 0.84, 0.8, 0.08, 0.4, SAND_D)
    merlons(b, 0, y + 1.04, 0.96, 0.76, SAND, size=0.1, h=0.11)
    b.box(0, y + 0.77, 1.015, 0.62, 0.09, 0.02, col("#2a93a8"), mat="glaze")
    b.box(0, y, 0.72, 0.36, 0.6, 0.03, DARK)

    # the court
    b.box(0, y, -0.02, 1.26, 0.015, 1.28, col("#e4cda0"))
    _pack_camel(b, -0.3, y + 0.015, -0.2, 62, "#9c352c", s=1.2)
    _pack_camel(b, 0.3, y + 0.015, -0.06, -48, "#2c6a86", s=1.2)
    for x, z, s, lift in ((0.4, 0.3, 0.17, 0.0), (0.24, 0.42, 0.14, 0.0), (0.4, 0.3, 0.12, 0.17), (-0.46, -0.42, 0.16, 0.0)):
        b.box(x, y + 0.015 + lift, z, s, s, s, col("#c89a5e" if lift == 0 else "#a9713f"), ry=b.rng.uniform(0, 40))
    b.cyl(-0.12, y, 0.4, 0.11, 0.12, CASTLE_D, seg=8, smooth=False)
    b.cyl(-0.12, y + 0.12, 0.4, 0.085, 0.01, col("#35b4d8"), seg=8, mat="water", smooth=False)


def _shell(b, verts, faces, colors):
    """One connected skin with a colour per face (a tent's striped canvas)."""
    b.mesh(verts, faces, colors[0], jitter=0.02)
    b.bm.faces.ensure_lookup_table()
    for face, color in zip(b.bm.faces[-len(faces):], colors):
        for loop in face.loops:
            loop[b.col] = (*color, 1.0)


def b_tent(b):
    """One round army tent with a pennant; light canvas, so it also takes a tint well."""
    seg = 8
    ring = [(math.cos((i + 0.5) / seg * TAU), math.sin((i + 0.5) / seg * TAU)) for i in range(seg)]
    verts = []
    for radius, y in ((0.35, -0.04), (0.33, 0.28), (0.43, 0.2), (0.43, 0.265)):
        verts += [(c * radius, y, s * radius) for c, s in ring]
    verts.append((0, 0.66, 0))
    apex = len(verts) - 1
    faces, colors = [], []
    for i in range(seg):
        j = (i + 1) % seg
        stripe = CANVAS if i % 2 else CANVAS_D
        faces.append((i, i + seg, j + seg, j))  # wall
        colors.append(stripe)
        faces.append((i + seg, i + 2 * seg, j + 2 * seg, j + seg))  # under the eave
        colors.append(CANVAS_D)
        faces.append((i + 2 * seg, i + 3 * seg, j + 3 * seg, j + 2 * seg))  # valance
        colors.append(PENNANT)
        faces.append((i + 3 * seg, apex, j + 3 * seg))  # roof
        colors.append(stripe)
    _shell(b, verts, faces, colors)
    front = 0.33 * math.cos(math.pi / seg)
    b.box(0, -0.02, front - 0.006, 0.16, 0.25, 0.04, DARK)
    b.limb((0, 0.62, 0), (0, 0.98, 0), 0.016, 0.012, WOOD_DARK, seg=3)
    b.extrude([(0.012, 0.82), (0.25, 0.9), (0.012, 0.98)], 0.015, PENNANT)


def b_bridge(b):
    """One unit long along x (the client stretches it); deck top at y = 0."""
    profile = [(-0.5, -0.9), (-0.5, -0.04), (-0.25, 0.04), (0, 0.08), (0.25, 0.04), (0.5, -0.04), (0.5, -0.9),
               (0.36, -0.9), (0.34, -0.45), (0.2, -0.24), (0, -0.16), (-0.2, -0.24), (-0.34, -0.45), (-0.36, -0.9)]
    b.extrude(profile, 1.2, STONE)
    for side in (-1, 1):
        for i in range(9):
            x = -0.48 + i * 0.12
            y = 0.08 - abs(x) * 0.24
            b.box(x, y - 0.02, side * 0.56, 0.085, 0.17, 0.12, STONE_D)
    for i in range(10):
        x = -0.45 + i * 0.1
        b.box(x, 0.07 - abs(x) * 0.24, 0, 0.085, 0.015, 0.95, col("#c2b196"))


def b_port(b):
    """Harbour: the pier runs toward +z, into the water."""
    b.box(0, -0.6, -0.5, 2.6, 0.75, 1.0, STONE)
    for i in range(14):
        z = 0.08 + i * 0.2
        b.box(0, 0.08, z, 0.85, 0.06, 0.17, col("#a8763f"))
    for z in (0.15, 0.9, 1.7, 2.6):
        for x in (-0.42, 0.42):
            b.cyl(x, -0.6, z, 0.06, 0.9, WOOD_DARK, seg=7)
    b.box(-0.7, 0.15, -0.55, 0.85, 0.6, 0.65, col("#d8c096"))
    b.gable(-0.7, 0.75, -0.55, 0.95, 0.32, 0.75, col("#9c4a32"))
    door(b, -0.7, 0.15, -0.21, w=0.26, h=0.38)
    for x, z in ((0.55, -0.5), (0.8, -0.35), (0.62, -0.25), (0.25, 0.3)):
        b.box(x, 0.15, z, 0.2, 0.2, 0.2, col("#b88443"), ry=b.rng.uniform(0, 45))
    b.limb((0.95, 0.15, -0.75), (0.95, 1.25, -0.75), 0.045, 0.035, WOOD)
    b.limb((0.95, 1.2, -0.75), (0.95, 1.0, -0.05), 0.03, 0.025, WOOD)


# ---- vegetation -----------------------------------------------------------

def n_pine(b):
    b.cyl(0, -0.1, 0, 0.09, 0.45, col("#5b3d24"), seg=6)
    for i, (r, y, h) in enumerate(((0.52, 0.25, 0.68), (0.41, 0.6, 0.62), (0.29, 0.95, 0.55))):
        b.cone(0, y, 0, r, h, col(("#245233", "#2b5e39", "#346a40")[i]), seg=9, smooth=False)


def n_oak(b):
    b.cyl(0, -0.1, 0, 0.09, 0.52, col("#6a4a2c"), seg=6)
    for x, y, z, r, c in ((0, 0.78, 0, 0.42, "#4d7e31"), (0.26, 0.62, 0.1, 0.27, "#40702b"),
                          (-0.24, 0.66, -0.12, 0.29, "#588c36"), (0.02, 1.06, 0.06, 0.26, "#63973c")):
        b.ball(x, y, z, r, r * 0.85, r, col(c), seg=8, rings=6, jitter=0.12)


def n_palm(b):
    palm(b, 0, 0)


def n_cypress(b):
    cypress(b, 0, 0)


def n_bush(b):
    bush(b, 0, 0, color=col("#6b8a3a"))


def n_rock(b):
    for x, z, r, h in ((0, 0, 0.36, 0.42), (0.28, 0.12, 0.22, 0.24), (-0.22, -0.16, 0.2, 0.2)):
        b.dome(x, -0.08, z, r, h, col("#8c7b68"), seg=6, rings=3, mat="paint")


# ---- people, animals, vehicles -------------------------------------------

def c_citizen_body(b):
    b.cyl(0, 0.09, 0, 0.11, 0.24, CLOTH, seg=8, r_top=0.065)
    for side in (-1, 1):
        b.limb((side * 0.075, 0.3, 0), (side * 0.13, 0.17, 0.02), 0.028, 0.022, CLOTH, seg=6)


def c_citizen_head(b):
    for side in (-1, 1):
        b.box(side * 0.045, 0, 0, 0.05, 0.1, 0.06, col("#4a3524"))
        b.ball(side * 0.135, 0.155, 0.025, 0.024, 0.024, 0.024, SKIN, seg=6, rings=4)
    b.ball(0, 0.39, 0, 0.065, 0.07, 0.065, SKIN, seg=8, rings=6)
    b.ball(0, 0.445, -0.008, 0.078, 0.045, 0.078, col("#e8dcc4"), seg=8, rings=5)


def c_soldier_body(b):
    b.cyl(0, 0.14, 0, 0.1, 0.22, CLOTH, seg=8, r_top=0.082)
    b.limb((-0.09, 0.32, 0), (-0.14, 0.2, 0.06), 0.03, 0.025, CLOTH, seg=6)
    b.limb((-0.145, 0.22, 0.07), (-0.15, 0.22, 0.09), 0.105, 0.105, CLOTH, seg=10)


def c_soldier_head(b):
    for side in (-1, 1):
        b.box(side * 0.048, 0, 0, 0.06, 0.15, 0.07, col("#4a3524"))
    b.ball(0, 0.425, 0, 0.066, 0.07, 0.066, SKIN, seg=8, rings=6)
    b.dome(0, 0.445, 0, 0.076, 0.085, col("#b9c0c9"), seg=8, rings=4, mat="metal")
    b.cone(0, 0.52, 0, 0.02, 0.07, col("#b9c0c9"), seg=6, mat="metal")
    b.limb((0.09, 0.32, 0), (0.15, 0.22, 0.04), 0.028, 0.022, col("#8a8f96"), seg=6)
    b.limb((0.155, 0.02, 0.05), (0.155, 0.72, 0.05), 0.012, 0.012, WOOD, seg=5)
    b.cone(0.155, 0.72, 0.05, 0.03, 0.11, col("#d5dae0"), seg=6, mat="metal")
    b.limb((-0.152, 0.22, 0.09), (-0.152, 0.22, 0.105), 0.03, 0.02, GOLD, seg=8, mat="metal")


def _horse(b, color, x=0.0, z=0.0):
    dark = tuple(c * 0.45 for c in color)
    b.ball(x, 0.42, z, 0.13, 0.14, 0.27, color)
    b.limb((x, 0.45, z + 0.19), (x, 0.66, z + 0.34), 0.085, 0.052, color)
    b.limb((x, 0.67, z + 0.31), (x, 0.6, z + 0.47), 0.062, 0.036, color)
    b.limb((x, 0.68, z + 0.29), (x, 0.52, z + 0.2), 0.035, 0.02, dark)
    for side in (-1, 1):
        b.cone(x + side * 0.035, 0.71, z + 0.33, 0.018, 0.07, dark, seg=5)
        for zz, lean in ((0.17, 0.04), (-0.17, -0.03)):
            b.limb((x + side * 0.08, 0.36, z + zz), (x + side * 0.085, 0.0, z + zz + lean), 0.042, 0.024, color, seg=6)
    b.limb((x, 0.48, z - 0.25), (x, 0.2, z - 0.36), 0.04, 0.015, dark)


def c_camel(b):
    hide = col("#c29052")
    b.ball(0, 0.52, 0, 0.14, 0.16, 0.3, hide)
    b.ball(0, 0.68, -0.02, 0.09, 0.12, 0.13, hide)
    b.limb((0, 0.52, 0.24), (0, 0.55, 0.38), 0.07, 0.05, hide)
    b.limb((0, 0.54, 0.37), (0, 0.84, 0.45), 0.05, 0.038, hide)
    b.limb((0, 0.85, 0.42), (0, 0.82, 0.58), 0.052, 0.03, hide)
    for side in (-1, 1):
        b.cone(side * 0.03, 0.88, 0.43, 0.016, 0.06, hide, seg=5)
        for zz, lean in ((0.19, 0.03), (-0.19, -0.03)):
            b.limb((side * 0.09, 0.45, zz), (side * 0.095, 0.0, zz + lean), 0.04, 0.022, hide, seg=6)
        b.box(side * 0.17, 0.45, -0.05, 0.1, 0.19, 0.26, col("#8e3b2e" if side < 0 else "#2c6a86"))
        b.limb((side * 0.17, 0.67, -0.19), (side * 0.17, 0.67, 0.1), 0.045, 0.045, col("#e3d3ab"))
    b.box(0, 0.79, -0.02, 0.2, 0.035, 0.24, col("#b8352f"))
    b.limb((0, 0.55, -0.28), (0, 0.3, -0.34), 0.022, 0.012, col("#8a6238"), seg=5)


def c_cart(b):
    _horse(b, col("#7b4a2a"), z=0.42)
    b.box(0, 0.27, -0.28, 0.42, 0.06, 0.55, WOOD)
    for side in (-1, 1):
        b.box(side * 0.2, 0.33, -0.28, 0.035, 0.14, 0.55, col("#a5713c"))
        b.limb((side * 0.23, 0.2, -0.3), (side * 0.28, 0.2, -0.3), 0.2, 0.2, col("#4a2f1b"), seg=12)
        b.limb((side * 0.28, 0.2, -0.3), (side * 0.3, 0.2, -0.3), 0.055, 0.055, col("#c9962f"), seg=8, mat="metal")
        b.limb((side * 0.15, 0.3, 0.0), (side * 0.13, 0.42, 0.42), 0.015, 0.015, WOOD_DARK, seg=5)
    for x, z, c in ((-0.09, -0.4, "#d9b36a"), (0.09, -0.34, "#b5542f"), (-0.04, -0.17, "#e8d9b0"), (0.08, -0.14, "#4f7a32")):
        b.ball(x, 0.42, z, 0.09, 0.09, 0.09, col(c), seg=7, rings=5)


def c_rider(b):
    _horse(b, col("#4f3526"))
    b.box(0, 0.53, 0, 0.29, 0.03, 0.26, col("#a8332c"))
    b.cyl(0, 0.55, 0, 0.085, 0.24, CLOTH, seg=8, r_top=0.062)
    b.ball(0, 0.85, 0, 0.062, 0.066, 0.062, SKIN, seg=8, rings=6)
    b.dome(0, 0.87, 0, 0.072, 0.08, col("#b9c0c9"), seg=8, rings=4, mat="metal")
    for side in (-1, 1):
        b.limb((side * 0.09, 0.58, 0), (side * 0.16, 0.36, 0.08), 0.035, 0.028, col("#4a3524"), seg=6)
        b.limb((side * 0.07, 0.76, 0), (side * 0.11, 0.64, 0.1), 0.025, 0.02, CLOTH, seg=6)
    b.limb((0.13, 0.45, 0.1), (0.13, 1.25, 0.0), 0.012, 0.012, WOOD, seg=5)
    b.cone(0.13, 1.25, 0.0, 0.028, 0.1, col("#d5dae0"), seg=6, mat="metal")


# ---- army kits ------------------------------------------------------------
# A figure on screen is a tinted body (soldier_body or tunic) plus one untinted kit
# (legs, head, headgear and weapon), so every unit type shares the same two bodies.

IRON = col("#b9c0c9")
BLADE = col("#dfe5ec")
BRONZE = col("#b8873a")
BOOT = col("#4a3524")
LEATHER = col("#7a5232")
HAND = (0.155, 0.22, 0.05)


def c_tunic(b):
    """A body without a shield, for archers, gunners, drivers and riders."""
    b.cyl(0, 0.14, 0, 0.1, 0.22, CLOTH, seg=8, r_top=0.082)
    for side in (-1, 1):
        b.limb((side * 0.09, 0.32, 0), (side * 0.14, 0.21, 0.05), 0.03, 0.025, CLOTH, seg=6)


def _man(b, legs=True, y=0.0, z=0.0):
    if legs:
        for side in (-1, 1):
            b.box(side * 0.048, y, z, 0.06, 0.15, 0.07, BOOT)
    b.ball(0, y + 0.425, z, 0.066, 0.07, 0.066, SKIN, seg=8, rings=6)


def _helmet(b, color=IRON, y=0.0, spike=True, z=0.0):
    b.dome(0, y + 0.445, z, 0.076, 0.085, color, seg=8, rings=4, mat="metal")
    if spike:
        b.cone(0, y + 0.52, z, 0.02, 0.07, color, seg=6, mat="metal")


def _boss(b, color=GOLD):
    b.limb((-0.152, 0.22, 0.09), (-0.152, 0.22, 0.105), 0.03, 0.02, color, seg=8, mat="metal")


def _sword(b, hilt=GOLD, blade=BLADE):
    x, y, z = HAND
    b.limb((x, y, z), (x + 0.04, y + 0.34, z + 0.14), 0.018, 0.008, blade, seg=4, mat="metal")
    b.limb((x - 0.04, y + 0.02, z), (x + 0.05, y + 0.03, z + 0.01), 0.012, 0.012, hilt, seg=5, mat="metal")


def c_kit_soldier(b):
    _man(b)
    _helmet(b)
    _boss(b)
    _sword(b)


def c_kit_spearman(b):
    _man(b)
    _helmet(b, BRONZE)
    _boss(b, IRON)
    b.limb((0.155, 0.02, 0.0), (0.155, 1.02, 0.2), 0.012, 0.012, WOOD, seg=5)
    b.cone(0.155, 1.02, 0.2, 0.038, 0.16, BLADE, seg=4, mat="metal")


def c_kit_archer(b):
    _man(b)
    hood = col("#5d6b3a")
    b.dome(0, 0.435, -0.012, 0.08, 0.09, hood, seg=8, rings=4, mat="paint")
    b.cone(0, 0.5, -0.04, 0.035, 0.08, hood, seg=6)
    # bow in the left hand, strung, with a quiver on the back
    arc = [(-0.14, 0.03, 0.02), (-0.14, 0.11, 0.13), (-0.14, 0.24, 0.17), (-0.14, 0.37, 0.13), (-0.14, 0.45, 0.02)]
    for i in range(len(arc) - 1):
        b.limb(arc[i], arc[i + 1], 0.013, 0.013, LEATHER, seg=4)
    b.limb(arc[0], arc[-1], 0.003, 0.003, col("#efe9da"), seg=3)
    b.limb((0.05, 0.16, -0.12), (-0.05, 0.4, -0.13), 0.038, 0.042, LEATHER, seg=6)
    for i in range(3):
        x = -0.06 + i * 0.018
        b.limb((x, 0.4, -0.13), (x - 0.03, 0.49, -0.135), 0.004, 0.004, WOOD, seg=3)
        b.cone(x - 0.03, 0.48, -0.135, 0.014, 0.035, col("#c8443a"), seg=4)


def c_kit_mace(b):
    _man(b)
    _helmet(b, col("#8d949d"), spike=False)
    b.box(0, 0.4, 0.066, 0.016, 0.07, 0.016, col("#8d949d"), mat="metal")
    _boss(b, IRON)
    x, y, z = HAND
    b.limb((x, y - 0.04, z), (x + 0.05, y + 0.28, z + 0.08), 0.017, 0.017, WOOD_DARK, seg=5)
    b.ball(x + 0.055, y + 0.33, z + 0.09, 0.062, 0.062, 0.062, col("#5b626c"), seg=7, rings=5, mat="metal")
    for dx, dy, dz in ((0.09, 0, 0), (-0.09, 0, 0), (0, 0.09, 0), (0, 0, 0.09), (0, 0, -0.09)):
        b.limb((x + 0.055, y + 0.33, z + 0.09), (x + 0.055 + dx, y + 0.33 + dy, z + 0.09 + dz), 0.018, 0.002, IRON, seg=4, mat="metal")


def c_kit_musketeer(b):
    _man(b)
    felt = col("#efe6d2")
    b.cyl(0, 0.46, 0, 0.062, 0.1, felt, seg=8, r_top=0.05)
    b.limb((0, 0.55, 0), (0, 0.52, -0.14), 0.05, 0.022, felt, seg=6)
    b.cyl(0, 0.455, 0, 0.068, 0.022, GOLD, seg=8, mat="metal")
    b.limb((0.13, 0.19, -0.1), (0.13, 0.27, 0.1), 0.03, 0.02, WOOD_DARK, seg=5)
    b.limb((0.13, 0.27, 0.08), (0.13, 0.36, 0.48), 0.014, 0.012, col("#3c4046"), seg=6, mat="metal")
    b.cyl(-0.04, 0.3, -0.1, 0.022, 0.05, LEATHER, seg=6)


def c_kit_gunner(b):
    _man(b)
    b.dome(0, 0.445, 0, 0.078, 0.06, col("#8e3b2e"), seg=8, rings=4, mat="paint")
    b.limb((0.15, 0.04, 0.05), (0.15, 0.66, 0.12), 0.011, 0.011, WOOD, seg=5)
    b.cyl(0.15, 0.64, 0.118, 0.035, 0.07, col("#3a3a3a"), seg=7)


def c_kit_guard(b):
    _man(b)
    _helmet(b, GOLD, spike=False)
    b.limb((0, 0.52, 0), (0, 0.66, -0.07), 0.022, 0.008, col("#c33b32"), seg=6)
    _boss(b)
    for side in (-1, 1):
        b.ball(side * 0.095, 0.33, 0, 0.045, 0.035, 0.05, GOLD, seg=7, rings=5, mat="metal")
    b.limb((0.155, 0.02, 0.05), (0.155, 0.84, 0.05), 0.013, 0.013, WOOD_DARK, seg=5)
    b.cone(0.155, 0.84, 0.05, 0.026, 0.14, BLADE, seg=4, mat="metal")
    b.limb((0.155, 0.76, 0.05), (0.155, 0.76, 0.16), 0.05, 0.008, BLADE, seg=4, mat="metal")


def c_kit_elite(b):
    _man(b)
    _helmet(b, GOLD)
    for i, (dy, dz) in enumerate(((0.62, -0.02), (0.68, -0.08), (0.66, -0.14))):
        b.ball(0, dy, dz, 0.022, 0.04, 0.035, col("#f6f2e8"), seg=6, rings=4)
    _boss(b)
    for side in (-1, 1):
        b.ball(side * 0.095, 0.33, 0, 0.05, 0.04, 0.055, GOLD, seg=7, rings=5, mat="metal")
    b.box(0, 0.1, -0.105, 0.19, 0.25, 0.015, col("#a8262a"), taper=0.75)
    _sword(b, blade=col("#ffe7a3"))


def c_mount(b):
    """Light cavalry: horse, saddle cloth and the rider's legs, head and lance."""
    _horse(b, col("#6b4429"))
    b.box(0, 0.53, 0, 0.29, 0.03, 0.26, col("#a8332c"))
    for side in (-1, 1):
        b.limb((side * 0.09, 0.58, 0), (side * 0.16, 0.36, 0.08), 0.035, 0.028, BOOT, seg=6)
    _man(b, legs=False, y=0.42)
    _helmet(b, y=0.42)
    b.limb((0.15, 0.42, 0.14), (0.14, 1.28, 0.0), 0.012, 0.012, WOOD, seg=5)
    b.cone(0.14, 1.28, 0.0, 0.028, 0.1, BLADE, seg=4, mat="metal")
    b.box(0.14, 1.14, -0.07, 0.012, 0.09, 0.13, col("#d8a93a"))


def c_mount_heavy(b):
    """Armoured cavalry: barded horse and a lord in full harness."""
    steel = col("#98a1ad")
    _horse(b, col("#2f2620"))
    b.ball(0, 0.45, 0.02, 0.152, 0.14, 0.29, steel, seg=10, rings=7, mat="metal")
    b.box(0, 0.22, 0.02, 0.3, 0.2, 0.46, col("#7d1f26"), taper=0.85)
    b.box(0, 0.22, 0.02, 0.305, 0.03, 0.47, GOLD, mat="metal")
    b.limb((0, 0.5, 0.2), (0, 0.67, 0.33), 0.093, 0.062, steel, seg=8, mat="metal")
    b.limb((0, 0.69, 0.35), (0, 0.62, 0.48), 0.066, 0.04, steel, seg=8, mat="metal")
    b.cone(0, 0.72, 0.38, 0.018, 0.1, GOLD, seg=5, mat="metal")
    for side in (-1, 1):
        b.limb((side * 0.1, 0.6, 0), (side * 0.175, 0.36, 0.09), 0.042, 0.032, steel, seg=6, mat="metal")
        b.ball(side * 0.1, 0.75, 0, 0.05, 0.04, 0.055, GOLD, seg=7, rings=5, mat="metal")
    _man(b, legs=False, y=0.42)
    _helmet(b, steel, y=0.42)
    b.limb((0, 0.94, 0), (0, 1.06, -0.09), 0.025, 0.008, col("#c33b32"), seg=6)
    b.limb((0.16, 0.52, -0.2), (0.15, 0.82, 0.72), 0.022, 0.012, WOOD_DARK, seg=6)
    b.cone(0.15, 0.82, 0.72, 0.03, 0.1, BLADE, seg=4, mat="metal")


def c_chariot(b):
    """Two horses and a two-wheeled war car; the driver's body is added by the game."""
    for x in (-0.17, 0.17):
        _horse(b, col("#5a3a24" if x < 0 else "#83603c"), x=x, z=0.46)
        b.box(x, 0.54, 0.46, 0.15, 0.03, 0.2, col("#a8332c"))
    b.limb((0, 0.26, -0.08), (0, 0.46, 0.66), 0.022, 0.018, WOOD_DARK, seg=6)
    b.limb((-0.24, 0.52, 0.62), (0.24, 0.52, 0.62), 0.016, 0.016, WOOD, seg=5)
    b.box(0, 0.22, -0.24, 0.46, 0.05, 0.4, WOOD)
    b.box(0, 0.27, -0.05, 0.46, 0.2, 0.04, col("#8e3b2e"))
    b.box(0, 0.47, -0.05, 0.48, 0.025, 0.055, GOLD, mat="metal")
    for side in (-1, 1):
        b.box(side * 0.22, 0.27, -0.2, 0.035, 0.14, 0.3, col("#a5713c"))
        x = side * 0.29
        b.limb((x, 0.24, -0.27), (x + side * 0.035, 0.24, -0.27), 0.24, 0.24, col("#4a2f1b"), seg=12)
        b.limb((x + side * 0.035, 0.24, -0.27), (x + side * 0.042, 0.24, -0.27), 0.19, 0.19, col("#a5713c"), seg=12)
        for k in range(3):
            a = k * TAU / 6
            dy, dz = math.sin(a) * 0.19, math.cos(a) * 0.19
            b.limb((x + side * 0.046, 0.24 - dy, -0.27 - dz), (x + side * 0.046, 0.24 + dy, -0.27 + dz), 0.014, 0.014, WOOD_DARK, seg=4)
        b.limb((x + side * 0.04, 0.24, -0.27), (x + side * 0.2, 0.24, -0.27), 0.035, 0.002, BLADE, seg=5, mat="metal")
    for i, x in enumerate((-0.17, 0.17)):
        b.limb((x, 0.27, -0.42), (x * 1.3, 0.78, -0.5), 0.01, 0.01, WOOD, seg=4)
        b.cone(x * 1.3, 0.78, -0.5, 0.025, 0.09, BLADE, seg=4, mat="metal")
    for side in (-1, 1):
        b.box(side * 0.05, 0.27, -0.23, 0.06, 0.09, 0.07, BOOT)
    _man(b, legs=False, y=0.18, z=-0.23)
    _helmet(b, BRONZE, y=0.18, z=-0.23)


def c_cannon(b):
    """A bronze siege gun on its carriage; the muzzle points to +z."""
    b.limb((0, 0.3, -0.16), (0, 0.38, 0.5), 0.098, 0.066, BRONZE, seg=12, mat="metal")
    b.limb((0, 0.375, 0.46), (0, 0.385, 0.54), 0.085, 0.085, BRONZE, seg=12, mat="metal")
    b.ball(0, 0.295, -0.18, 0.07, 0.07, 0.07, BRONZE, seg=8, rings=6, mat="metal")
    b.limb((0, 0.386, 0.541), (0, 0.386, 0.545), 0.045, 0.045, col("#17130f"), seg=10)
    for z in (0.02, 0.24):
        b.limb((0, 0.32 + z * 0.12, z), (0, 0.323 + z * 0.12, z + 0.03), 0.1, 0.1, col("#8a6228"), seg=12, mat="metal")
    b.box(0, 0.17, 0.02, 0.26, 0.09, 0.34, WOOD)
    b.limb((0, 0.2, -0.08), (0, 0.03, -0.52), 0.05, 0.035, WOOD_DARK, seg=6)
    for side in (-1, 1):
        b.limb((side * 0.15, 0.2, 0.04), (side * 0.2, 0.2, 0.04), 0.2, 0.2, col("#4a2f1b"), seg=14)
        b.limb((side * 0.2, 0.2, 0.04), (side * 0.207, 0.2, 0.04), 0.155, 0.155, col("#a5713c"), seg=14)
        b.limb((side * 0.205, 0.2, 0.04), (side * 0.225, 0.2, 0.04), 0.045, 0.045, col("#3c4046"), seg=8, mat="metal")
    for x, z in ((0.3, -0.2), (0.36, -0.27), (0.27, -0.29)):
        b.ball(x, 0.045, z, 0.045, 0.045, 0.045, col("#2a2a2e"), seg=8, rings=6, mat="metal")


def c_ship(b):
    hull = col("#7a4a25")
    v = []
    deck = [(-0.34, -0.85), (-0.4, -0.2), (-0.36, 0.4), (0.0, 1.05), (0.36, 0.4), (0.4, -0.2), (0.34, -0.85)]
    keel = [(x * 0.45, z * 0.82) for x, z in deck]
    v = [(x, 0.3, z) for x, z in deck] + [(x, -0.08, z) for x, z in keel]
    n = len(deck)
    f = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))]
    f += [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    b.mesh(v, f, hull, "paint", False, 0.05)
    for i in range(n):
        x0, z0 = deck[i]
        x1, z1 = deck[(i + 1) % n]
        b.limb((x0, 0.33, z0), (x1, 0.33, z1), 0.035, 0.035, col("#c9952f"), seg=6)
    b.box(0, 0.3, -0.6, 0.48, 0.24, 0.38, col("#8f5a2e"))
    b.box(0, 0.54, -0.6, 0.54, 0.05, 0.44, col("#a8332c"))
    b.limb((0, 0.3, 0.05), (0, 1.65, 0.05), 0.03, 0.022, WOOD_DARK)
    b.limb((-0.55, 1.45, 0.08), (0.55, 1.45, 0.08), 0.02, 0.02, WOOD_DARK, seg=6)
    for i in range(6):  # billowing striped sail
        y0, y1 = 0.62 + i * 0.138, 0.62 + (i + 1) * 0.138
        z0, z1 = 0.1 + math.sin(i / 6 * math.pi) * 0.22, 0.1 + math.sin((i + 1) / 6 * math.pi) * 0.22
        color = col("#f2e8cf") if i % 2 else col("#d9c7a0")
        b.mesh([(-0.52, y0, z0), (0.52, y0, z0), (0.52, y1, z1), (-0.52, y1, z1)], [(0, 1, 2, 3)], color)
    b.cone(0, 1.65, 0.05, 0.02, 0.16, col("#c23b35"), seg=4)


def _paint(b, first, color):
    """Recolour one face of the mesh just drawn: a skin that is one piece (so that all of it faces
    outwards) may still wear several colours."""
    b.bm.faces.ensure_lookup_table()
    for loop in b.bm.faces[first].loops:
        loop[b.col] = (*color, 1.0)


def c_warship(b):
    """The hull of a war galley; its sail is a model of its own, so that it can wear a state's colour.
    War.tsx draws up to 200 of these: hull and sail together stay under 1200 triangles."""
    tar, plank, gilt = col("#3b281c"), col("#96562a"), col("#d9a63a")
    rail, inner, deck = col("#c08f4a"), col("#5d341d"), col("#b98c56")
    bronze, crimson, ivory = col("#c4923e"), col("#8e2620"), col("#eee6d2")
    # stations from stern to stem: (z, half beam at the rail, height of the rail, depth of the keel)
    hull = [(-1.0, 0.22, 0.52, 0.04), (-0.8, 0.36, 0.42, -0.08), (-0.45, 0.44, 0.33, -0.11),
            (0.05, 0.46, 0.30, -0.11), (0.5, 0.41, 0.32, -0.10), (0.85, 0.25, 0.38, -0.08), (1.14, 0.035, 0.47, 0.0)]
    rings = []
    for z, w, top, keel in hull:
        side = [(w * 0.6, keel + 0.025), (w * 0.9, 0.07), (w * 0.985, 0.15), (w, top)]
        lip = [(max(w - 0.055, 0.012), top), (max(w - 0.065, 0.01), top - 0.085)]
        right = [(x, y, z) for x, y in side + lip]
        left = [(-x, y, z) for x, y, z in reversed(right)]
        rings.append([(0.0, keel, z)] + right + left)
    n = len(rings[0])
    verts = [p for ring in rings for p in ring]
    faces = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i)
             for j in range(len(rings) - 1) for i in range(n)]
    faces += [tuple(range(n)), tuple(range((len(rings) - 1) * n, len(rings) * n))]
    start = len(b.bm.faces)
    b.mesh(verts, faces, plank, "paint", False, 0.04)
    #: round the section: bottom, tarred side, gilded wale, planking, rail, inner bulwark, deck, and back
    band = (tar, tar, gilt, plank, rail, inner, deck, inner, rail, plank, gilt, tar, tar)
    for j in range(len(rings) - 1):
        for i in range(n):
            if band[i] is not plank:
                shade = 1.0 + 0.09 * ((j % 2) * 2 - 1) if band[i] is deck else 1.0
                _paint(b, start + j * n + i, tuple(c * shade for c in band[i]))

    # the bronze ram and its two cheeks
    b.limb((0, 0.05, 0.86), (0, 0.035, 1.55), 0.078, 0.012, bronze, seg=6, mat="metal")
    for side in (-1, 1):
        b.limb((side * 0.06, 0.09, 0.94), (side * 0.012, 0.05, 1.34), 0.032, 0.006, bronze, seg=4, mat="metal")
    # the stem curls back over the bow, the stern post fans up high
    for p, q, r0, r1 in (((0, 0.36, 1.1), (0, 0.66, 1.26), 0.048, 0.036), ((0, 0.66, 1.26), (0, 0.8, 1.17), 0.036, 0.022)):
        b.limb(p, q, r0, r1, tar, seg=5)
    b.ball(0, 0.81, 1.16, 0.038, 0.038, 0.038, gilt, seg=5, rings=3, mat="metal")
    for p, q, r0, r1 in (((0, 0.4, -0.97), (0, 0.76, -1.15), 0.062, 0.046), ((0, 0.76, -1.15), (0, 1.02, -1.13), 0.046, 0.032),
                         ((0, 1.02, -1.13), (0, 1.1, -0.98), 0.032, 0.016)):
        b.limb(p, q, r0, r1, tar, seg=5)
    for y, z in ((1.0, -1.25), (0.84, -1.3)):
        b.limb((0, 0.72, -1.12), (0, y, z), 0.028, 0.008, gilt, seg=4)
    # the watching eyes
    for side in (-1, 1):
        with b.at(side * 0.268, 0.245, 0.8, side * 64):
            for pts, color, z in (([(-0.085, 0), (-0.035, -0.04), (0.035, -0.04), (0.085, 0), (0.035, 0.04),
                                    (-0.035, 0.04)], ivory, 0.022),
                                  ([(-0.028, -0.028), (0.028, -0.028), (0.028, 0.028), (-0.028, 0.028)], tar, 0.038)):
                k = len(pts)
                v = [(u, w, z) for u, w in pts] + [(u, w, z - 0.03) for u, w in pts]
                f = [tuple(range(k))] + [(i, i + k, (i + 1) % k + k, (i + 1) % k) for i in range(k)]
                b.mesh(v, f, color, "paint", False, 0.0)

    # the captain's deck at the stern under a crimson awning
    b.box(0, 0.26, -0.7, 0.5, 0.24, 0.44, col("#8f5a2e"))
    b.box(0, 0.5, -0.7, 0.62, 0.055, 0.54, rail)
    for x in (-0.25, 0.25):
        for z in (-0.9, -0.5):
            b.box(x, 0.555, z, 0.035, 0.3, 0.035, tar)
    b.gable(0, 0.84, -0.7, 0.54, 0.17, 0.66, crimson, ry=90)
    b.box(0, 0.995, -0.7, 0.04, 0.035, 0.57, gilt, mat="metal")
    b.ball(0, 1.07, -0.99, 0.045, 0.055, 0.045, col("#ffc766"), seg=5, rings=3, mat="glow")  # the lantern
    # the fighting platform at the bow
    b.box(0, 0.3, 0.72, 0.36, 0.14, 0.26, col("#8f5a2e"))
    b.box(0, 0.44, 0.72, 0.42, 0.035, 0.3, rail)
    for x in (-0.18, 0.18):
        b.box(x, 0.475, 0.82, 0.06, 0.08, 0.06, crimson)

    beam = lambda z: next(w0 + (w1 - w0) * (z - z0) / (z1 - z0)
                          for (z0, w0, _, _), (z1, w1, _, _) in zip(hull, hull[1:]) if z0 <= z <= z1)
    for side in (-1, 1):
        for i in range(6):  # a bank of oars with their blades at the water
            z = -0.4 + i * 0.18
            grip = (side * beam(z) * 0.93, 0.14, z)
            neck = (side * 0.74, 0.025, z - 0.1)
            b.limb(grip, neck, 0.016, 0.016, col("#a5713c"), seg=3)
            b.limb(neck, (side * 0.9, -0.03, z - 0.135), 0.018, 0.046, col("#c9a46a"), seg=4)
        for i in range(4):  # quartered shields hung along the rail
            z = -0.3 + i * 0.22
            face, other = (crimson, gilt) if i % 2 else (bronze, ivory)
            start = len(b.bm.faces)
            with b.at(side * (beam(z) + 0.006), 0.285, z, side * 90):
                pts = [(math.cos(k / 6 * TAU) * 0.092, math.sin(k / 6 * TAU) * 0.092) for k in range(6)]
                v = [(u, w, 0.0) for u, w in pts] + [(0, 0, 0.045)]
                b.mesh(v, [(k, (k + 1) % 6, 6) for k in range(6)] + [tuple(range(6))], face, "paint", False, 0.03)
            for k in (0, 2, 4):
                _paint(b, start + k, other)
        # steering oars
        b.limb((side * 0.27, 0.46, -0.84), (side * 0.43, 0.08, -1.03), 0.018, 0.018, col("#a5713c"), seg=3)
        b.limb((side * 0.43, 0.08, -1.03), (side * 0.49, -0.07, -1.1), 0.022, 0.055, col("#c9a46a"), seg=4)

    # mast, yard, fighting top and the two stays
    b.limb((0, 0.2, 0.05), (0, 1.86, 0.05), 0.038, 0.022, WOOD_DARK, seg=6)
    b.limb((-0.68, 1.63, 0.075), (0.68, 1.63, 0.075), 0.022, 0.022, WOOD_DARK, seg=4)
    b.cyl(0, 1.68, 0.05, 0.05, 0.07, gilt, seg=6, r_top=0.075, mat="metal")
    for end in ((0, 0.72, 1.24), (0, 1.0, -1.13)):
        b.limb((0, 1.82, 0.05), end, 0.006, 0.006, tar, seg=3)


def c_warsail(b):
    """A billowing sail in broad stripes with a lozenge at its heart, and a forked pennant: white and grey
    only, tinted on screen with the state's colour. Sail and pennant are closed skins, seen from both sides."""
    dim, mark = col("#9a9a9a"), col("#565656")
    xs = (-0.62, -0.38, -0.14, 0.0, 0.14, 0.38, 0.62)
    stripes = (CLOTH, dim, CLOTH, CLOTH, dim, CLOTH)
    rows, cols = 4, len(xs) - 1

    def at(i, j, back):
        x, t = xs[i], j / rows
        z = 0.1 + math.sin(t * math.pi) * (0.27 + 0.05 * (1 - (x / 0.62) ** 2))
        return (x, 0.62 + t * 1.0, z - (0.008 if back else 0.0))

    count = (cols + 1) * (rows + 1)
    verts = [at(i, j, back) for back in (False, True) for j in range(rows + 1) for i in range(cols + 1)]
    idx = lambda i, j, back=0: back * count + j * (cols + 1) + i
    faces, colors = [], []
    #: the four middle cells are cut across, and the inner halves make the lozenge
    lozenge = {(2, 1): 2, (3, 1): 3, (3, 2): 0, (2, 2): 1}
    for back in (0, 1):
        for j in range(rows):
            for i in range(cols):
                q = [idx(i, j, back), idx(i + 1, j, back), idx(i + 1, j + 1, back), idx(i, j + 1, back)]
                if (i, j) in lozenge:
                    k = lozenge[(i, j)]  # the corner of the cell at the heart of the sail
                    faces += [(q[(k + 1) % 4], q[k], q[(k - 1) % 4]), (q[(k + 1) % 4], q[(k + 2) % 4], q[(k - 1) % 4])]
                    colors += [mark, stripes[i]]
                else:
                    faces.append(tuple(q))
                    colors.append(stripes[i])
    edge = ([(i, 0) for i in range(cols + 1)] + [(cols, j) for j in range(1, rows + 1)]
            + [(i, rows) for i in range(cols - 1, -1, -1)] + [(0, j) for j in range(rows - 1, 0, -1)])
    for (i0, j0), (i1, j1) in zip(edge, edge[1:] + edge[:1]):
        faces.append((idx(i0, j0), idx(i1, j1), idx(i1, j1, 1), idx(i0, j0, 1)))
        colors.append(dim)
    start = len(b.bm.faces)
    b.mesh(verts, faces, CLOTH, "paint", False, 0.01)
    for k, color in enumerate(colors):
        if color is not CLOTH:
            _paint(b, start + k, color)
    # the pennant, flying aft from the masthead (drawn in the y/z plane: ry turns x into -z)
    b.extrude([(-0.05, 1.77), (0.56, 1.72), (0.4, 1.81), (0.6, 1.9), (-0.05, 1.89)], 0.008, CLOTH, ry=90, jitter=0.0)


# ---- royal lion (gift effect) --------------------------------------------

def e_lion(b):
    g, g2, g3 = col("#f4bd3a"), col("#d8951f"), col("#ffd86b")

    def ball(*a, c=g, **kw):
        b.ball(*a, c, seg=16, rings=12, mat="metal", **kw)

    def limb(p0, p1, r0, r1, c=g):
        b.limb(p0, p1, r0, r1, c, seg=12, mat="metal")

    ball(0, 1.02, -0.45, 0.46, 0.46, 0.66)
    ball(0, 1.12, 0.2, 0.55, 0.57, 0.52)
    ball(0, 1.0, -0.86, 0.45, 0.45, 0.42)
    limb((0, 1.28, 0.35), (0, 1.72, 0.66), 0.38, 0.3)
    for side in (-1, 1):
        limb((side * 0.3, 1.05, 0.45), (side * 0.33, 0.55, 0.6), 0.21, 0.13)
        limb((side * 0.33, 0.55, 0.6), (side * 0.33, 0.1, 0.66), 0.13, 0.11)
        ball(side * 0.33, 0.1, 0.76, 0.16, 0.11, 0.21)
        ball(side * 0.34, 0.86, -0.85, 0.22, 0.32, 0.3)
        limb((side * 0.36, 0.72, -0.82), (side * 0.38, 0.4, -1.08), 0.16, 0.1)
        limb((side * 0.38, 0.4, -1.08), (side * 0.38, 0.1, -0.86), 0.1, 0.09)
        ball(side * 0.38, 0.09, -0.78, 0.14, 0.09, 0.2)
        ball(side * 0.27, 2.22, 0.66, 0.11, 0.13, 0.08, c=g2)
    ball(0, 1.88, 0.82, 0.32, 0.31, 0.31)
    ball(0, 1.76, 1.11, 0.19, 0.15, 0.19, c=g3)
    ball(0, 1.83, 1.28, 0.07, 0.055, 0.05, c=col("#6b3f10"))
    ball(0, 1.61, 1.04, 0.13, 0.08, 0.16, c=g3)
    for side in (-1, 1):
        ball(side * 0.14, 1.98, 1.08, 0.045, 0.05, 0.03, c=col("#2a1503"))
    rng = b.rng
    for ring, (z, r, n, length) in enumerate(((0.74, 0.34, 18, 0.34), (0.56, 0.42, 20, 0.42), (0.38, 0.42, 18, 0.46))):
        for i in range(n):
            a = (i + ring * 0.5) / n * TAU
            cy = 1.86 - ring * 0.12
            p0 = (math.cos(a) * r * 0.8, cy + math.sin(a) * r * 0.8, z)
            out = r + length * rng.uniform(0.55, 0.95)
            p1 = (math.cos(a) * out, cy + math.sin(a) * out - 0.1, z - length * 0.6)
            limb(p0, p1, 0.12, 0.015, g2 if (i + ring) % 2 else col("#b87512"))
    tail = [(0, 1.1, -1.2), (0, 0.86, -1.55), (0.12, 0.92, -1.85), (0.3, 1.25, -1.95), (0.36, 1.55, -1.82)]
    for i in range(len(tail) - 1):
        limb(tail[i], tail[i + 1], 0.085 - i * 0.01, 0.075 - i * 0.01)
    ball(0.37, 1.65, -1.76, 0.12, 0.17, 0.12, c=g2)
    # crown
    b.cyl(0, 2.17, 0.84, 0.19, 0.11, g3, seg=14, r_top=0.22, mat="metal")
    for i in range(7):
        x, z = polar(i * 360 / 7, 0.2)
        b.cone(x, 2.27, 0.84 + z, 0.055, 0.17, g3, seg=6, mat="metal")
        b.ball(x, 2.45, 0.84 + z, 0.028, 0.028, 0.028, col("#e8364a"), seg=8, rings=6, mat="glaze")


def build_all(preview=None):
    groups = {
        ("buildings", "buildings"): [(f"house_{k}", b_house(k)) for k in ("turk", "kurdistan", "irak", "iran", "rus", "lehistan", "alman",
                                                             "fransa", "ingiliz", "arap")]
        + [("farm", b_farm), ("lumber", b_lumber), ("quarry", b_quarry), ("mine", b_mine), ("market", b_market),
           ("tower", b_tower), ("academy", b_academy), ("scaffold", b_scaffold), ("bridge", b_bridge), ("port", b_port),
           ("garrison", b_garrison), ("bazaar", b_bazaar), ("caravanserai", b_caravanserai),
           ("tent", b_tent)],
        ("nature", "terrain"): [("pine", n_pine), ("oak", n_oak), ("palm", n_palm), ("cypress", n_cypress),
                                ("bush", n_bush), ("rock", n_rock)],
        ("characters", "characters"): [("citizen_body", c_citizen_body), ("citizen_head", c_citizen_head),
                                       ("soldier_body", c_soldier_body), ("soldier_head", c_soldier_head),
                                       ("camel", c_camel), ("cart", c_cart), ("rider", c_rider), ("ship", c_ship),
                                       ("warship", c_warship), ("warsail", c_warsail),
                                       ("tunic", c_tunic), ("mount", c_mount), ("mount_heavy", c_mount_heavy),
                                       ("chariot", c_chariot), ("cannon", c_cannon)]
        + [(f"kit_{k}", globals()[f"c_kit_{k}"]) for k in ("soldier", "spearman", "archer", "mace", "musketeer", "gunner", "guard", "elite")],
        ("effects", "effects"): [("lion", e_lion)],
    }
    # the frontier set is instanced widely: split its faces less, and keep the tent canvas light
    tuned = {"bazaar": {"subdivide": 0}, "caravanserai": {"subdivide": 1.3},
             "tent": {"subdivide": 0, "ao_strength": 0.25}}
    for (name, folder), items in groups.items():
        clear_scene()
        flat = folder in ("characters", "terrain")
        objects = []
        for i, (n, fn) in enumerate(items):
            options = {"subdivide": 0 if flat else 0.7, "ao": n != "lion", "ground": n not in ("bridge", "port")}
            options.update(tuned.get(n, {}))
            objects.append(_one(n, fn, 31 + i, **options))
        # every state's own frontier castle and soldiers
        import cultures
        if folder == "buildings":
            objects += cultures.castles()
        elif folder == "characters":
            objects += cultures.troops()
        export(name, folder)
        if preview:
            # spread the pieces out on a grid for the contact sheet (not saved)
            cols = max(1, math.ceil(math.sqrt(len(objects))))
            gap = 3.2 if folder == "buildings" else 1.6
            for i, o in enumerate(objects):
                o.location = ((i % cols - (cols - 1) / 2) * gap, -(i // cols - (cols - 1) / 2) * gap, 0)
            preview(name)
