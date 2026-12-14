"""The heart of each capital: `keep` (a compact castle, levels 1-5) and `palace` (levels 6-7).

The client shows the town layers L1..Ln plus one of these two, so both sit on the ground at the
centre: the keep within radius 2.6, the palace within radius 4.2 with its gatehouse toward +z.
"""
import math

from common import col, polar
from parts import (DARK, GOLD, LEAF, WOOD, WOOD_DARK, arch_points, bush, column, cypress, door, flag,
                   merlons, palm, stairs, stones, tower_round, tower_square, wall, window)
from kingdoms import (K_GREEN, K_ROCK, K_STONE, K_STONE2, M_BLUE, M_BRICK, M_BRICK2, M_BRICK3, P_BLUE, P_SAND,
                      P_SAND2, P_TURQ, T_PLASTER, T_RED, T_STONE, T_STONE2, T_TILE, _blue_gate, _buttress_wall, _crag,
                      _iwan, _persian_dome)

WATER = col("#35b4d8")
MARBLE = col("#f3ecdd")
GRASS = col("#55a23c")
ROOF_RED = col("#c4432f")
LEAD = col("#5f7b9c")

# warm sandstone for the Zagros palace, brighter than the town around it
K_HONEY, K_HONEY2 = col("#dcbc8c"), col("#bd9764")
K_BAND, K_DOME = col("#a34d35"), col("#1f9d5c")

M_GOLD = col("#f4bd35")
M_TEAL = col("#178f86")


# =========================================================================
# shared pieces
# =========================================================================

def _chamfer(a, i):
    """Square of half-side `a` with cut corners (straight sides 2i long); starts front-right, ends front-left."""
    return [(i, a), (a, i), (a, -i), (i, -a), (-i, -a), (-a, -i), (-a, i), (-i, a)]


def _prism(b, pts, y, h, color, taper=1.0, mat="paint", jitter=0.04):
    """Solid slab over a polygon footprint given as (x, z) points."""
    n = len(pts)
    v = [(x, y, z) for x, z in pts] + [(x * taper, y + h, z * taper) for x, z in pts]
    f = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))]
    f += [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    b.mesh(v, f, color, mat, False, jitter)


def _perimeter(b, y, a, i, h, color, gate_half, tower, stepped=False, band=None, thick=0.28):
    """Eight-sided curtain wall, open in the middle of the front for a gatehouse."""
    pts = _chamfer(a, i)
    with b.at(0, y, 0):
        for k in range(7):
            wall(b, pts[k], pts[k + 1], h, color, thick=thick, stepped=stepped, band=band)
        wall(b, pts[7], (-gate_half, a), h, color, thick=thick, stepped=stepped, band=band)
        wall(b, (gate_half, a), pts[0], h, color, thick=thick, stepped=stepped, band=band)
    for x, z in pts:
        tower(x, z)


def _lawn(b, x, y, z, w, d, edge=None, flowers=0, colors=("#e0394f", "#ffd23f", "#ffffff")):
    if edge:
        b.box(x, y, z, w + 0.12, 0.07, d + 0.12, edge)
    b.box(x, y, z, w, 0.09, d, GRASS, jitter=0.08)
    for _ in range(flowers):
        b.box(x + b.rng.uniform(-w / 2 + 0.06, w / 2 - 0.06), y + 0.07, z + b.rng.uniform(-d / 2 + 0.06, d / 2 - 0.06),
              0.075, 0.07, 0.075, col(b.rng.choice(colors)), ry=b.rng.uniform(0, 90))


def _pool(b, x, y, z, w, d, rim, h=0.14, rw=0.1):
    b.box(x, y, z, w, h * 0.65, d, WATER, mat="water", jitter=0.02)
    for side in (-1, 1):
        b.box(x, y, z + side * (d + rw) / 2, w + rw * 2, h, rw, rim)
        b.box(x + side * (w + rw) / 2, y, z, rw, h, d, rim)


def _fountain(b, x, y, z, r, rim):
    b.cyl(x, y, z, r, 0.15, rim, seg=8, smooth=False, ry=22.5)
    b.cyl(x, y + 0.13, z, r * 0.82, 0.035, WATER, seg=8, mat="water", smooth=False, ry=22.5)
    b.cyl(x, y + 0.15, z, r * 0.13, 0.3, MARBLE, seg=6)
    b.cyl(x, y + 0.43, z, r * 0.22, 0.07, MARBLE, seg=8, r_top=r * 0.4)
    b.cone(x, y + 0.5, z, r * 0.11, 0.3, col("#c9f2ff"), seg=6, mat="water")


def _tree(b, x, y, z, s=1.0, color=None):
    b.cyl(x, y, z, 0.055 * s, 0.26 * s, WOOD_DARK, seg=5)
    b.ball(x, y + 0.46 * s, z, 0.26 * s, 0.28 * s, 0.26 * s, color or LEAF, seg=8, rings=5, jitter=0.12)


def _banner(b, x, y, z, w, h, color, ry=0):
    """Swallow-tailed cloth hung flat on a wall; (x, y, z) is the middle of its lower edge."""
    with b.at(x, y, z, ry):
        b.extrude([(-w / 2, 0), (0, h * 0.16), (w / 2, 0), (w / 2, h), (-w / 2, h)], 0.035, color)
        b.box(0, h - 0.02, 0, w * 1.35, 0.06, 0.08, GOLD, mat="metal")
        s = w * 0.2
        b.extrude([(0, h * 0.62 - s * 1.4), (s, h * 0.62), (0, h * 0.62 + s * 1.4), (-s, h * 0.62)], 0.02, GOLD,
                  z=0.025, mat="metal")


def _finial(b, x, y, z, s=1.0):
    b.cyl(x, y - 0.02, z, 0.028 * s, 0.34 * s, GOLD, seg=5, mat="metal")
    b.ball(x, y + 0.2 * s, z, 0.07 * s, 0.07 * s, 0.07 * s, GOLD, seg=8, rings=6, mat="metal")
    b.cone(x, y + 0.3 * s, z, 0.035 * s, 0.2 * s, GOLD, seg=5, mat="metal")


def _window_ring(b, x, y, z, radius, n, w, h, offset=0.0, frame=None):
    for k in range(n):
        a = offset + k * 360 / n
        px, pz = polar(a, radius)
        window(b, x + px, y, z + pz, ry=a, w=w, h=h, frame=frame)


def _dome_on_drum(b, x, y, z, r, drum, height, wall_color, dome_color, rim=GOLD, windows=8, bulge=0.08,
                  mat="glaze", seg=16, finial=True):
    """Octagonal drum, a bright rim and a dome with a gilded tip; returns the top of the dome."""
    b.cyl(x, y, z, r * 1.02, drum, wall_color, seg=8, smooth=False, ry=22.5)
    if windows:
        _window_ring(b, x, y + drum * 0.12, z, r * 0.95, windows, r * 0.2, drum * 0.62)
    b.cyl(x, y + drum, z, r * 1.1, 0.08, rim, seg=seg, mat="metal" if rim == GOLD else "glaze")
    b.dome(x, y + drum + 0.08, z, r, height, dome_color, seg=seg, rings=7, mat=mat, bulge=bulge)
    top = y + drum + 0.08 + height
    if finial:
        _finial(b, x, top, z, max(0.6, min(1.4, r * 1.7)))
    return top


def _rail(b, x0, x1, y, z, color, step=0.24, h=0.2):
    n = max(1, int((x1 - x0) / step))
    for k in range(n + 1):
        b.box(x0 + k * (x1 - x0) / n, y, z, 0.035, h, 0.035, color)
    b.box((x0 + x1) / 2, y + h, z, x1 - x0 + 0.06, 0.045, 0.06, color)


# =========================================================================
# Türk Devleti - Seljuk castle, then a Topkapı-like palace
# =========================================================================

def turk_keep(b, mark):
    y = 0.16
    _prism(b, _chamfer(1.74, 1.3), -0.2, y + 0.2, T_STONE2)
    a = 1.5
    with b.at(0, y, 0):
        for p0, p1 in (((a, a), (a, -a)), ((a, -a), (-a, -a)), ((-a, -a), (-a, a)), ((-a, a), (-0.5, a)),
                       ((0.5, a), (a, a))):
            wall(b, p0, p1, 0.86, T_STONE, thick=0.24)
    for sx in (-1, 1):
        for sz in (-1, 1):
            tower_round(b, sx * a, sz * a, 0.3, 1.5, T_STONE, roof="cone", roof_color=ROOF_RED, y=y)
        tower_round(b, sx * 0.52, a, 0.22, 1.4, T_STONE2, roof="cone", roof_color=LEAD, y=y, slits=False, band=T_TILE)
    # gate
    b.box(0, y + 0.82, a, 0.66, 0.34, 0.3, T_STONE)
    merlons(b, 0, y + 1.16, a, 0.62, T_STONE, size=0.1, h=0.12)
    b.extrude(arch_points(0.66, 0.9, pointed=0.5), 0.05, T_TILE, y=y, z=a + 0.08, mat="glaze")
    b.extrude(arch_points(0.5, 0.78, pointed=0.5), 0.05, DARK, y=y, z=a + 0.11)

    # the great tower
    cz = -0.12
    b.box(0, y, cz, 1.55, 0.62, 1.55, T_STONE2, taper=0.93)
    b.box(0, y, cz, 1.16, 2.8, 1.16, T_STONE, taper=0.92)
    with b.at(0, y + 0.6, cz):
        stones(b, 1.0, 2.1, 0.55, T_STONE, 16)
    for wy in (1.95, 2.4):
        for sx in (-1, 1):
            window(b, sx * 0.27, y + wy - 0.1, cz + 0.548, w=0.14, h=0.3, frame=T_STONE2)
            window(b, sx * 0.548, y + wy - 0.1, cz, ry=sx * 90, w=0.14, h=0.3, frame=T_STONE2)
    _banner(b, 0, y + 0.95, cz + 0.6, 0.46, 1.05, T_RED)
    top = y + 2.8
    b.box(0, top, cz, 1.34, 0.16, 1.34, T_STONE2)
    for side in (-1, 1):
        merlons(b, 0, top + 0.16, cz + side * 0.6, 1.2, T_STONE, size=0.13, h=0.17)
        merlons(b, side * 0.6, top + 0.16, cz, 1.2, T_STONE, ry=90, size=0.13, h=0.17)
        for side_z in (-1, 1):
            bx, bz = side * 0.63, cz + side_z * 0.63
            b.cyl(bx, top - 0.26, bz, 0.09, 0.2, T_STONE2, seg=8, r_top=0.19)
            b.cyl(bx, top - 0.06, bz, 0.18, 0.5, T_STONE, seg=8)
            b.cone(bx, top + 0.44, bz, 0.24, 0.46, ROOF_RED, seg=8, smooth=False)
            _finial(b, bx, top + 0.88, bz, 0.5)
    b.cyl(0, top + 0.16, cz, 0.45, 0.5, T_PLASTER, seg=8, smooth=False, ry=22.5)
    _window_ring(b, 0, top + 0.26, cz, 0.42, 4, 0.14, 0.26, frame=T_TILE)
    b.cyl(0, top + 0.66, cz, 0.58, 0.08, T_STONE2, seg=8, ry=22.5, smooth=False)
    b.cone(0, top + 0.74, cz, 0.55, 1.1, LEAD, seg=8, smooth=False)
    flag(mark, "flag", 0, top + 1.72, cz, 0.8, b)

    # barracks, stores and a well inside the yard
    b.box(-1.04, y, -0.15, 0.48, 0.55, 1.3, T_PLASTER)
    b.hip_roof(-1.04, y + 0.55, -0.15, 1.3, 0.34, 0.48, ROOF_RED, ry=90, ridge=0.7)
    for pz in (-0.5, 0.2):
        door(b, -0.79, y, pz, ry=90, w=0.18, h=0.32)
    b.cyl(1.02, y, -0.4, 0.2, 0.26, T_STONE2, seg=8)
    b.cyl(1.02, y + 0.25, -0.4, 0.15, 0.02, WATER, seg=8, mat="water")
    for bx, bz, s in ((1.02, 0.35, 0.24), (0.84, 0.55, 0.18), (1.08, 0.66, 0.2)):
        b.box(bx, y, bz, s, s, s, col("#b88443"), ry=b.rng.uniform(0, 40))


def turk_palace(b, mark):
    y = 0.18
    _prism(b, _chamfer(3.38, 2.3), -0.2, y + 0.2, T_STONE2)
    _prism(b, _chamfer(3.2, 2.15), y, 0.025, col("#d9caa8"))

    def tower(x, z):
        tower_round(b, x, z, 0.29, 1.3, T_PLASTER, roof="dome", roof_color=LEAD, y=y, slits=False, band=T_TILE)

    _perimeter(b, y, 3.05, 1.9, 0.95, T_STONE, 0.7, tower)

    # ---- Gate of Salutation: two pointed towers around an arched gate ----
    gz = 3.08
    for sx in (-1, 1):
        tower_round(b, sx * 0.82, gz, 0.37, 2.25, T_PLASTER, roof="cone", roof_color=LEAD, y=y, band=T_TILE)
        _banner(b, sx * 0.82, y + 0.72, gz + 0.4, 0.28, 0.86, T_RED)
    b.box(0, y, gz, 1.04, 1.62, 0.5, T_STONE)
    b.box(0, y + 1.36, gz, 1.08, 0.12, 0.55, GOLD, mat="metal")
    merlons(b, 0, y + 1.62, gz + 0.18, 1.0, T_STONE, size=0.11, h=0.15)
    merlons(b, 0, y + 1.62, gz - 0.18, 1.0, T_STONE, size=0.11, h=0.15)
    b.extrude(arch_points(0.84, 1.3, pointed=0.5), 0.05, T_TILE, y=y, z=gz + 0.25, mat="glaze")
    b.extrude(arch_points(0.64, 1.14, pointed=0.5), 0.05, MARBLE, y=y, z=gz + 0.268)
    b.extrude(arch_points(0.54, 1.02, pointed=0.5), 0.05, DARK, y=y, z=gz + 0.286)
    for sx in (-1, 1):
        b.box(sx * 0.25, y, gz + 0.36, 0.07, 0.7, 0.25, WOOD, ry=sx * 24)

    # ---- the palace itself, across the back of the court ----
    cz = -1.75
    b.box(0, y, cz, 3.95, 0.28, 1.95, T_STONE2)
    stairs(b, 0, -0.42, 0, 1.15, 0.28, 0.36, MARBLE, y=y, steps=3)
    base = y + 0.28
    b.box(0, base, cz - 0.15, 3.7, 0.82, 1.35, T_STONE)
    for k in range(10):
        px = -1.8 + k * 0.4
        column(b, px, -0.93, 0.82, MARBLE, y=base, r=0.05, capital=GOLD)
        if k < 9 and abs(px + 0.2) > 0.7:
            b.extrude(arch_points(0.26, 0.6, pointed=0.5), 0.05, DARK, x=px + 0.2, y=base, z=-1.215)
    b.box(0, base + 0.82, cz, 3.92, 0.11, 1.86, T_STONE2)
    upper = base + 0.93
    b.box(0, upper, cz - 0.15, 3.72, 0.72, 1.4, T_PLASTER)
    for sx in (-1, 1):
        for px in (0.95, 1.62):
            window(b, sx * px, upper + 0.2, -1.2, w=0.17, h=0.4, frame=T_TILE)
        # timber oriel bay
        b.box(sx * 1.29, upper + 0.02, -1.12, 0.36, 0.64, 0.26, col("#a8572f"))
        window(b, sx * 1.29, upper + 0.16, -0.98, w=0.18, h=0.36, frame=MARBLE)
        for dz in (-2.0, -1.55):
            window(b, sx * 1.86, upper + 0.2, dz, ry=sx * 90, w=0.17, h=0.4, frame=T_TILE)
    _rail(b, -1.88, -0.8, base + 0.93, -0.86, WOOD_DARK)
    _rail(b, 0.8, 1.88, base + 0.93, -0.86, WOOD_DARK)
    b.hip_roof(0, upper + 0.72, cz - 0.15, 3.76, 0.58, 1.42, ROOF_RED, ridge=0.82, eave=0.2)
    b.box(0, upper + 0.69, cz - 0.15, 3.8, 0.05, 1.46, GOLD, mat="metal")
    for sx in (-1, 1):
        _dome_on_drum(b, sx * 1.3, upper + 0.95, cz - 0.15, 0.4, 0.42, 0.42, T_PLASTER, LEAD, windows=4)

    # throne pavilion with the golden dome
    pz = -1.45
    front = pz + 0.6
    b.box(0, base, pz, 1.52, 2.25, 1.2, T_PLASTER)
    for sx in (-1, 1):
        b.cyl(sx * 0.76, base, front, 0.085, 2.3, T_STONE, seg=8)
        _finial(b, sx * 0.76, base + 2.45, front, 0.7)
    b.extrude(arch_points(1.2, 1.95, pointed=0.5), 0.04, T_TILE, y=base, z=front + 0.012, mat="glaze")
    b.extrude(arch_points(0.98, 1.77, pointed=0.5), 0.04, GOLD, y=base, z=front + 0.026, mat="metal")
    b.extrude(arch_points(0.86, 1.65, pointed=0.5), 0.04, T_PLASTER, y=base, z=front + 0.04)
    door(b, 0, base, front + 0.025, w=0.42, h=0.72, frame=T_TILE)
    window(b, 0, base + 0.95, front + 0.05, w=0.24, h=0.42, frame=T_TILE)
    for k in range(7):
        b.box(-0.6 + k * 0.2, base + 2.03, front + 0.01, 0.11, 0.11, 0.04, T_TILE, mat="glaze")
    b.box(0, base + 2.25, pz, 1.68, 0.13, 1.36, GOLD, mat="metal")
    merlons(b, 0, base + 2.38, front + 0.03, 1.62, T_STONE, size=0.1, h=0.13)
    _dome_on_drum(b, 0, base + 2.38, pz, 0.68, 0.4, 0.78, T_STONE, M_GOLD, rim=T_TILE, bulge=0.1, seg=20)

    # ---- Tower of Justice ----
    with b.at(-2.46, y, -1.2):
        b.box(0, 0, 0, 0.82, 0.55, 0.82, T_STONE2, taper=0.94)
        b.box(0, 0, 0, 0.68, 3.65, 0.68, T_STONE, taper=0.9)
        for wy in (1.2, 2.1, 3.0):
            window(b, 0, wy, 0.335 - wy * 0.009, w=0.15, h=0.34, frame=T_STONE2)
        b.box(0, 2.62, 0, 0.7, 0.09, 0.7, T_TILE, mat="glaze")
        b.box(0, 3.65, 0, 0.9, 0.13, 0.9, T_STONE2)
        _rail(b, -0.42, 0.42, 3.78, 0.42, MARBLE, step=0.21, h=0.17)
        b.box(0, 3.78, 0, 0.56, 0.66, 0.56, T_PLASTER)
        for a in (0, 90, 180, 270):
            px, pz2 = polar(a, 0.285)
            window(b, px, 3.9, pz2, ry=a, w=0.22, h=0.44, frame=T_TILE)
        b.box(0, 4.44, 0, 0.86, 0.1, 0.86, GOLD, mat="metal")
        b.cone(0, 4.54, 0, 0.56, 1.3, LEAD, seg=8, smooth=False)
    flag(mark, "flag", -2.46, y + 5.7, -1.2, 0.85, b)

    # ---- imperial kitchens (left) and a tiled kiosk (right) ----
    b.box(-2.56, y, 0.72, 0.6, 0.66, 1.75, T_STONE)
    b.box(-2.56, y + 0.66, 0.72, 0.68, 0.08, 1.83, T_STONE2)
    for k in range(3):
        kz = 0.14 + k * 0.58
        b.dome(-2.56, y + 0.74, kz, 0.27, 0.3, LEAD, seg=12, rings=5)
        b.cyl(-2.56, y + 0.98, kz, 0.05, 0.3, T_STONE, seg=6)
        b.cone(-2.56, y + 1.27, kz, 0.085, 0.16, LEAD, seg=6, smooth=False)
        door(b, -2.25, y, kz, ry=90, w=0.2, h=0.38)
    with b.at(2.52, y, -1.15):
        b.cyl(0, 0, 0, 0.52, 0.22, T_STONE2, seg=8, smooth=False, ry=22.5)
        b.cyl(0, 0.22, 0, 0.38, 0.85, T_PLASTER, seg=8, smooth=False, ry=22.5)
        _window_ring(b, 0, 0.4, 0, 0.36, 8, 0.14, 0.36, frame=T_TILE)
        for k in range(8):
            px, pz2 = polar(22.5 + k * 45, 0.5)
            b.box(px, 0.22, pz2, 0.05, 0.84, 0.05, MARBLE)
        b.cone(0, 1.04, 0, 0.72, 0.34, ROOF_RED, seg=8, smooth=False)
        _dome_on_drum(b, 0, 1.2, 0, 0.34, 0.22, 0.4, T_PLASTER, T_TILE, windows=0)
    b.box(2.6, y, 0.78, 0.5, 0.55, 1.6, T_PLASTER)
    b.hip_roof(2.6, y + 0.55, 0.78, 1.6, 0.34, 0.5, ROOF_RED, ry=90, ridge=0.75)
    for k in range(4):
        window(b, 2.34, y + 0.12, 0.18 + k * 0.4, ry=-90, w=0.14, h=0.3, frame=T_TILE)

    # ---- the garden court ----
    b.box(0, y + 0.02, 1.15, 0.64, 0.035, 3.75, MARBLE)
    b.box(0, y + 0.02, 1.15, 4.3, 0.03, 0.42, MARBLE)
    for sx in (-1, 1):
        _lawn(b, sx * 1.28, y + 0.02, 0.22, 1.5, 0.98, edge=MARBLE, flowers=22)
        _lawn(b, sx * 1.14, y + 0.02, 1.98, 1.28, 0.94, edge=MARBLE, flowers=22)
        for px, pz2 in ((0.55, -0.12), (1.95, -0.12), (0.55, 2.32), (1.68, 2.32)):
            cypress(b, sx * px, pz2, y=y, s=0.66)
        _tree(b, sx * 1.35, y + 0.05, 0.3, 1.05, col("#d9728f") if sx < 0 else col("#4c8a34"))
        _tree(b, sx * 1.12, y + 0.05, 1.95, 0.95, col("#4c8a34") if sx < 0 else col("#d9728f"))
    _fountain(b, 0, y + 0.03, 1.14, 0.5, T_STONE)
    flag(mark, "flag", -0.82, y + 3.55, gz, 0.6, b)
    flag(mark, "flag", 0.82, y + 3.55, gz, 0.6, b)


# =========================================================================
# Kürdistan Krallığı - a crag stronghold, then a terraced sandstone palace
# =========================================================================

def kurd_keep(b, mark):
    stone = col("#cdb28c")
    _prism(b, _chamfer(1.74, 1.12), -0.2, 0.7, K_ROCK, taper=0.94, jitter=0.12)
    for ang, rad, r, h in ((38, 1.96, 0.34, 0.42), (100, 1.88, 0.42, 0.55), (142, 1.98, 0.3, 0.34),
                           (218, 1.94, 0.38, 0.5), (262, 1.9, 0.34, 0.36), (318, 1.98, 0.33, 0.46)):
        px, pz = polar(ang, rad)
        _crag(b, px, pz, r, h, K_ROCK, y=-0.05, seg=8)
    y = 0.53
    _prism(b, _chamfer(1.6, 1.04), 0.48, 0.07, K_STONE2)
    a = 1.24
    with b.at(0, y, 0):
        for p0, p1 in (((a, a), (a, -a)), ((a, -a), (-a, -a)), ((-a, -a), (-a, a)), ((-a, a), (-0.42, a)),
                       ((0.42, a), (a, a))):
            wall(b, p0, p1, 0.72, stone, thick=0.24)
    tower_square(b, -a, a, 0.56, 1.35, stone, roof="hip", roof_color=K_DOME, y=y, taper=0.9)
    for sx, sz, h in ((1, -1, 1.6), (-1, -1, 1.45)):
        tower_square(b, sx * a, sz * a, 0.56, h, stone, y=y, taper=0.9)
    tower_round(b, a, a, 0.34, 1.45, stone, roof="cone", roof_color=K_DOME, y=y, band=K_GREEN)
    # gate and the steps up the rock
    b.box(0, y + 0.68, a, 0.88, 0.32, 0.34, K_STONE2)
    merlons(b, 0, y + 1.0, a, 0.84, stone, size=0.12, h=0.15)
    for sx in (-1, 1):
        b.box(sx * 0.39, y, a, 0.14, 0.7, 0.34, K_STONE2)
    b.extrude(arch_points(0.62, 0.72, pointed=0.3), 0.05, DARK, y=y, z=a - 0.02)
    stairs(b, 0, 2.38, 0, 0.78, y, 0.72, K_STONE2, steps=5)

    # the tower house
    cz = -0.18
    b.box(0, y, cz, 1.3, 0.3, 1.3, K_STONE2, taper=0.96)
    b.box(0, y, cz, 1.12, 2.35, 1.12, stone, taper=0.9)
    with b.at(0, y + 0.3, cz):
        stones(b, 0.95, 1.9, 0.53, stone, 26)
    for sx in (-1, 1):
        window(b, sx * 0.28, y + 1.62, cz + 0.525, w=0.16, h=0.34, frame=WOOD)
        window(b, sx * 0.528, y + 1.62, cz, ry=sx * 90, w=0.16, h=0.34, frame=WOOD)
    door(b, 0, y, cz + 0.56, w=0.34, h=0.56, frame=WOOD)
    _banner(b, 0, y + 0.72, cz + 0.555, 0.42, 0.95, K_GREEN)
    top = y + 2.35
    # timber fighting gallery
    for a_ in (0, 90, 180, 270):
        with b.at(0, 0, cz, a_):
            for px in (-0.4, 0.0, 0.4):
                b.limb((px, top - 0.4, 0.5), (px, top, 0.72), 0.035, 0.035, WOOD_DARK, seg=4)
            b.box(0, top + 0.02, 0.66, 1.24, 0.34, 0.08, WOOD)
            for px in (-0.36, 0.0, 0.36):
                b.box(px, top + 0.1, 0.71, 0.1, 0.18, 0.02, DARK)
    b.box(0, top - 0.02, cz, 1.4, 0.08, 1.4, WOOD_DARK)
    b.box(0, top + 0.34, cz, 1.5, 0.12, 1.5, K_STONE2)
    for side in (-1, 1):
        merlons(b, 0, top + 0.46, cz + side * 0.66, 1.42, stone, size=0.15, h=0.2)
        merlons(b, side * 0.66, top + 0.46, cz, 1.2, stone, ry=90, size=0.15, h=0.2)
    b.box(0, top + 0.46, cz, 0.72, 0.42, 0.72, K_HONEY2)
    for a_ in (0, 90, 270):
        px, pz = polar(a_, 0.365)
        window(b, px, top + 0.52, cz + pz, ry=a_, w=0.16, h=0.28, frame=WOOD)
    b.hip_roof(0, top + 0.88, cz, 0.74, 0.55, 0.74, K_DOME, ridge=0.0, eave=0.1)
    flag(mark, "flag", 0, top + 1.34, cz, 0.85, b)
    flag(mark, "flag", a, y + 1.6, -a, 0.6, b)

    # a flat-roofed stone house in the yard
    b.box(-0.82, y, 0.18, 0.46, 0.46, 0.72, K_HONEY2)
    b.box(-0.82, y + 0.46, 0.18, 0.54, 0.08, 0.8, K_STONE2)
    door(b, -0.59, y, 0.18, ry=90, w=0.18, h=0.32)
    b.box(-0.82, y + 0.54, 0.02, 0.32, 0.03, 0.36, col("#c23b35"))
    for bx, bz, s in ((0.86, 0.2, 0.22), (0.9, 0.48, 0.18), (0.78, -0.55, 0.24)):
        b.box(bx, y, bz, s, s, s, col("#a9713f"), ry=b.rng.uniform(0, 40))


def _zagros_tower(b, x, z, r, h, y, dome=True, slits=True):
    """Octagonal sandstone tower under a green dome."""
    b.cyl(x, y, z, r * 1.14, h * 0.16, K_STONE2, seg=8, r_top=r * 1.02, smooth=False, ry=22.5)
    b.cyl(x, y, z, r, h, K_HONEY, seg=8, smooth=False, ry=22.5)
    b.cyl(x, y + h * 0.42, z, r * 1.05, 0.08, K_BAND, seg=8, smooth=False, ry=22.5)
    b.cyl(x, y + h * 0.74, z, r * 1.05, 0.08, K_BAND, seg=8, smooth=False, ry=22.5)
    if slits:
        for a in (0, 90, -90):
            px, pz = polar(a, r * 0.93)
            window(b, x + px, y + h * 0.5, z + pz, ry=a, w=r * 0.3, h=r * 0.8)
    b.cyl(x, y + h - 0.04, z, r, 0.14, K_STONE2, seg=8, r_top=r * 1.22, smooth=False, ry=22.5)
    b.cyl(x, y + h + 0.1, z, r * 1.22, 0.08, K_HONEY, seg=8, smooth=False, ry=22.5)
    top = y + h + 0.18
    for k in range(8):
        px, pz = polar(k * 45, r * 1.04)
        b.box(x + px, top, z + pz, r * 0.34, 0.14, r * 0.24, K_HONEY, ry=k * 45)
    if dome:
        return _dome_on_drum(b, x, top, z, r * 0.88, 0.16, r * 1.3, K_HONEY2, K_DOME, windows=0, bulge=0.14, seg=14)
    return top


def kurd_palace(b, mark):
    y = 0.46
    _prism(b, _chamfer(3.4, 2.14), -0.2, y + 0.18, K_ROCK, taper=0.97, jitter=0.12)
    _prism(b, _chamfer(3.3, 2.08), y - 0.08, 0.11, K_STONE2)
    _prism(b, _chamfer(3.12, 1.96), y + 0.02, 0.025, col("#cbb48e"))
    with b.at(0, 0.02, 0):
        for sx in (-1, 1):
            with b.at(sx * 1.45, 0, 0):
                stones(b, 1.25, y - 0.1, 3.32, K_STONE, 12)
    for ang, rad, r, h in ((45, 3.82, 0.28, 0.45), (78, 3.6, 0.32, 0.52), (135, 3.82, 0.26, 0.4), (180, 3.45, 0.34, 0.48),
                           (222, 3.82, 0.28, 0.5), (282, 3.6, 0.34, 0.4), (316, 3.82, 0.27, 0.48)):
        px, pz = polar(ang, rad)
        _crag(b, px, pz, r, h, K_ROCK, y=-0.05, seg=7)
    y += 0.04

    def tower(x, z):
        _zagros_tower(b, x, z, 0.29, 1.2, y, slits=False)

    _perimeter(b, y, 3.0, 1.85, 0.82, K_HONEY, 0.9, tower)

    # ---- the carved gate ----
    gz = 3.0
    for sx in (-1, 1):
        _zagros_tower(b, sx * 1.1, gz, 0.3, 1.75, y)
        _banner(b, sx * 1.1, y + 0.4, gz + 0.32, 0.28, 0.82, K_GREEN)
    b.box(0, y, gz, 1.62, 1.82, 0.52, K_HONEY)
    b.box(0, y + 1.82, gz, 1.76, 0.13, 0.64, K_BAND)
    b.box(0, y + 1.95, gz, 1.2, 0.22, 0.46, K_HONEY)
    b.box(0, y + 2.17, gz, 0.64, 0.2, 0.4, K_HONEY)
    _finial(b, 0, y + 2.37, gz, 1.1)
    for sx in (-1, 1):
        _finial(b, sx * 0.74, y + 1.95, gz, 0.65)
    front = gz + 0.26
    b.extrude(arch_points(1.32, 1.7, pointed=0.6), 0.04, K_BAND, y=y, z=front + 0.012)
    b.extrude(arch_points(1.1, 1.55, pointed=0.6), 0.04, GOLD, y=y, z=front + 0.027, mat="metal")
    b.extrude(arch_points(0.96, 1.44, pointed=0.6), 0.04, K_HONEY2, y=y, z=front + 0.042)
    b.extrude(arch_points(0.64, 1.08, pointed=0.5), 0.04, DARK, y=y, z=front + 0.056)
    for sx in (-1, 1):
        b.box(sx * 0.29, y, front + 0.12, 0.07, 0.66, 0.29, WOOD, ry=sx * 24)
        b.cyl(sx * 0.75, y, front, 0.07, 1.82, K_HONEY2, seg=8)
    stairs(b, 0, 4.1, 0, 1.16, y, 0.76, K_STONE, steps=6)
    for sx in (-1, 1):
        b.box(sx * 0.66, -0.05, 3.72, 0.16, 0.42, 0.7, K_STONE2)

    # ---- three terraces of the palace ----
    cz = -1.92
    b.box(0, y, cz, 4.0, 0.98, 1.45, K_HONEY)
    b.box(0, y + 0.72, cz, 4.03, 0.09, 1.48, K_BAND)
    for k in range(7):
        px = -1.62 + k * 0.54
        if k != 3:
            b.extrude(arch_points(0.4, 0.66, pointed=0.5), 0.04, K_HONEY2, x=px, y=y, z=cz + 0.735)
            window(b, px, y + 0.07, cz + 0.745, w=0.24, h=0.5)
        column(b, px - 0.27, cz + 0.84, 0.72, K_HONEY, y=y, r=0.055, capital=GOLD)
    column(b, 1.89, cz + 0.84, 0.72, K_HONEY, y=y, r=0.055, capital=GOLD)
    door(b, 0, y, cz + 0.74, w=0.4, h=0.66, frame=K_BAND)
    for sx in (-1, 1):
        for dz in (-0.35, 0.3):
            window(b, sx * 2.0, y + 0.18, cz + dz, ry=sx * 90, w=0.2, h=0.42, frame=K_BAND)
    b.box(0, y + 0.98, cz, 4.16, 0.12, 1.62, K_STONE2)
    for sx in (-1, 1):
        merlons(b, sx * 1.76, y + 1.1, cz + 0.72, 0.6, K_HONEY, size=0.13, h=0.16)
    second = y + 1.1
    b.box(0, second, cz - 0.1, 2.85, 0.9, 1.22, K_HONEY)
    for px in (-1.15, -0.72, 0.72, 1.15):
        window(b, px, second + 0.2, cz + 0.52, w=0.2, h=0.46, frame=WOOD)
    # the timber balcony
    b.box(0, second + 0.04, cz + 0.66, 1.22, 0.07, 0.4, WOOD)
    for px in (-0.56, -0.19, 0.19, 0.56):
        b.box(px, second + 0.1, cz + 0.82, 0.05, 0.62, 0.05, WOOD_DARK)
    _rail(b, -0.58, 0.58, second + 0.11, cz + 0.83, WOOD_DARK, step=0.19, h=0.18)
    b.box(0, second + 0.72, cz + 0.68, 1.36, 0.08, 0.48, K_DOME)
    for px in (-0.34, 0.0, 0.34):
        window(b, px, second + 0.14, cz + 0.52, w=0.2, h=0.46, frame=K_BAND)
    b.box(0, second + 0.9, cz - 0.1, 3.0, 0.11, 1.36, K_BAND)
    third = second + 1.01
    for sx in (-1, 1):
        merlons(b, sx * 1.12, third, cz + 0.52, 0.7, K_HONEY, size=0.13, h=0.16)
        _dome_on_drum(b, sx * 1.02, third, cz - 0.16, 0.34, 0.24, 0.38, K_HONEY2, K_DOME, windows=0)
    b.box(0, third, cz - 0.05, 1.22, 0.62, 1.05, K_HONEY)
    for px in (-0.34, 0.0, 0.34):
        window(b, px, third + 0.1, cz + 0.48, w=0.2, h=0.4, frame=K_BAND)
    b.box(0, third + 0.62, cz - 0.05, 1.36, 0.1, 1.18, GOLD, mat="metal")
    top = _dome_on_drum(b, 0, third + 0.72, cz - 0.05, 0.62, 0.34, 0.86, K_HONEY, K_DOME, bulge=0.14, seg=20)
    for k in range(8):  # gilded studs round the great dome
        px, pz = polar(k * 45 + 22.5, 0.65)
        b.box(px, third + 0.72 + 0.34 + 0.26, cz - 0.05 + pz, 0.06, 0.16, 0.05, GOLD, ry=k * 45 + 22.5, mat="metal")
    flag(mark, "flag", 0, top + 0.42, cz - 0.05, 0.85, b)

    # two square watch towers frame the terraces
    for sx in (-1, 1):
        tx, tz, th = sx * 2.34, -1.45, 2.95
        b.box(tx, y, tz, 0.74, th * 0.14, 0.74, K_STONE2, taper=0.94)
        b.box(tx, y, tz, 0.64, th, 0.64, K_HONEY, taper=0.9)
        for k in (0.4, 0.72):
            b.box(tx, y + th * k, tz, 0.66, 0.08, 0.66, K_BAND)
        for k in (0.52, 0.82):
            window(b, tx, y + th * k, tz + 0.305, w=0.16, h=0.34, frame=K_BAND)
        b.box(tx, y + th, tz, 0.82, 0.13, 0.82, K_STONE2)
        for side in (-1, 1):
            merlons(b, tx, y + th + 0.13, tz + side * 0.34, 0.78, K_HONEY, size=0.13, h=0.16)
            merlons(b, tx + side * 0.34, y + th + 0.13, tz, 0.54, K_HONEY, ry=90, size=0.13, h=0.16)
        b.box(tx, y + th + 0.13, tz, 0.42, 0.38, 0.42, K_HONEY2)
        b.hip_roof(tx, y + th + 0.51, tz, 0.48, 0.66, 0.48, K_DOME, ridge=0.0, eave=0.11)
        flag(mark, "flag", tx, y + th + 1.14, tz, 0.7, b)

    # ---- side galleries ----
    for sx in (-1, 1):
        b.box(sx * 2.56, y, 0.55, 0.52, 0.62, 1.85, K_HONEY)
        b.box(sx * 2.56, y + 0.62, 0.55, 0.64, 0.1, 1.97, K_DOME)
        b.box(sx * 2.56, y + 0.72, 0.55, 0.5, 0.06, 1.83, K_STONE2)
        for k in range(4):
            b.extrude(arch_points(0.3, 0.46, pointed=0.5), 0.04, DARK, x=sx * 2.29, y=y, z=-0.12 + k * 0.45, ry=sx * 90)

    # ---- court: kilim carpets to the door, two pools and walnut trees ----
    b.box(0, y, 0.9, 0.72, 0.035, 3.75, col("#b23a34"))
    for k in range(9):
        zz = -0.76 + k * 0.42
        b.box(0, y + 0.03, zz, 0.5, 0.012, 0.16, col(("#e3a93a", "#f0e2c0", "#1f8a55")[k % 3]), ry=0)
        b.box(0, y + 0.038, zz, 0.17, 0.012, 0.17, col("#7c2530"), ry=45)
    for sx in (-1, 1):
        _lawn(b, sx * 1.34, y, 0.0, 1.5, 1.14, edge=K_HONEY, flowers=14)
        _lawn(b, sx * 1.2, y, 2.04, 1.24, 0.82, edge=K_HONEY, flowers=12)
        _pool(b, sx * 1.34, y, 1.08, 1.05, 0.5, K_HONEY)
        for px, pz, s in ((0.95, -0.2, 1.15), (1.8, 0.1, 1.3), (1.25, 2.05, 1.05), (1.68, 1.98, 0.8)):
            _tree(b, sx * px, y + 0.06, pz, s, col("#3f8136") if px > 1.4 else col("#59973a"))


# =========================================================================
# Irak Krallığı - a brick fort, then a palace of gardens, blue glaze and gold
# =========================================================================

def irak_keep(b, mark):
    y = 0.16
    _prism(b, _chamfer(1.68, 1.24), -0.2, y + 0.2, M_BRICK2)
    a = 1.36
    with b.at(0, y, 0):
        for p0, p1 in (((a, a), (a, -a)), ((a, -a), (-a, -a)), ((-a, -a), (-a, a)), ((-a, a), (-0.52, a)),
                       ((0.52, a), (a, a))):
            wall(b, p0, p1, 0.86, M_BRICK, thick=0.26, stepped=True, band=M_BLUE)
    for sx in (-1, 1):
        for sz in (-1, 1):
            tower_square(b, sx * a, sz * a, 0.6, 1.45, M_BRICK, y=y, stepped=True, band=M_BLUE)
    with b.at(0, y, a, s=0.6):
        _blue_gate(b, 0, w=2.15, h=1.95, depth=0.7)

    # a stepped great tower, a small cousin of the ziggurats
    cz = -0.16
    level = y
    for k, (w, h) in enumerate(((1.68, 0.92), (1.26, 0.9), (0.92, 0.84))):
        color = M_BRICK if k != 1 else M_BRICK3
        b.box(0, level, cz, w, h, w, color, taper=0.93)
        with b.at(0, level, cz):
            _buttress_wall(b, 0, w * 0.475, w * 0.86, h * 0.86, M_BRICK2)
            for side in (-1, 1):
                _buttress_wall(b, side * w * 0.475, 0, w * 0.86, h * 0.86, M_BRICK2, ry=90)
        window(b, 0, level + h * 0.26, cz + w * 0.49 + 0.04, w=0.18, h=0.42, frame=M_BLUE)
        level += h
        b.box(0, level - 0.06, cz, w * 1.06, 0.12, w * 1.06, M_BLUE, mat="glaze")
        for side in (-1, 1):
            merlons(b, 0, level + 0.06, cz + side * w * 0.47, w * 0.98, M_BRICK3, stepped=True, size=0.1, h=0.11)
            merlons(b, side * w * 0.47, level + 0.06, cz, w * 0.82, M_BRICK3, ry=90, stepped=True, size=0.1, h=0.11)
    level += 0.06
    b.box(0, level, cz, 0.58, 0.5, 0.58, M_BLUE, mat="glaze")
    for a_ in (0, 90, 270):
        px, pz = polar(a_, 0.295)
        window(b, px, level + 0.08, cz + pz, ry=a_, w=0.16, h=0.3, frame=col("#e8e2d0"))
    b.box(0, level + 0.5, cz, 0.7, 0.09, 0.7, GOLD, mat="metal")
    b.dome(0, level + 0.59, cz, 0.3, 0.38, M_GOLD, seg=14, rings=6, mat="glaze", bulge=0.1)
    _finial(b, 0, level + 0.97, cz, 0.7)
    flag(mark, "flag", 0, level + 1.0, cz, 0.85, b)
    flag(mark, "flag", -a, y + 1.65, a, 0.6, b)
    flag(mark, "flag", a, y + 1.65, a, 0.6, b)
    for sx in (-1, 1):
        palm(b, sx * 1.02, 0.62, y=y, s=0.56)
    for px, pz in ((-1.0, -0.55), (-0.94, -0.25), (1.02, -0.4)):
        b.cyl(px, y, pz, 0.11, 0.3, col("#b5683a"), seg=8, r_top=0.065)


def _hanging_edge(b, x0, x1, y, z, n, drop=0.36):
    """Shrubs along a terrace lip with vines spilling over it."""
    for k in range(n):
        px = x0 + (k + 0.5) * (x1 - x0) / n
        b.dome(px, y - 0.02, z - 0.1, b.rng.uniform(0.11, 0.16), b.rng.uniform(0.16, 0.26),
               col(b.rng.choice(("#4f8f32", "#3f7a2e", "#69a83c"))), seg=7, rings=3, mat="paint")
        if k % 2 == 0:
            hang = b.rng.uniform(drop * 0.6, drop)
            b.box(px, y - hang, z + 0.03, 0.09, hang + 0.04, 0.035, col("#4f8f32"))


def irak_palace(b, mark):
    y = 0.18
    _prism(b, _chamfer(3.38, 2.3), -0.2, y + 0.2, M_BRICK2)
    _prism(b, _chamfer(3.2, 2.15), y, 0.025, col("#dcb77c"))

    def tower(x, z):
        tower_square(b, x, z, 0.54, 1.3, M_BRICK, y=y, ry=math.degrees(math.atan2(x, z)), roof="dome",
                     roof_color=M_BLUE, band=M_BLUE)

    _perimeter(b, y, 3.02, 1.9, 0.98, M_BRICK, 1.12, tower, stepped=True, band=M_BLUE)

    # ---- the blue glazed gate, between two taller towers ----
    gz = 3.05
    with b.at(0, y, gz, s=0.82):
        _blue_gate(b, 0, w=2.15, h=1.95, depth=0.72)
    for sx in (-1, 1):
        b.box(sx * 0.635, y + 1.88, gz, 0.4, 0.22, 0.4, M_BRICK3)
        b.box(sx * 0.635, y + 2.1, gz, 0.5, 0.08, 0.5, GOLD, mat="metal")
        b.dome(sx * 0.635, y + 2.18, gz, 0.21, 0.28, M_GOLD, seg=12, rings=5, mat="glaze", bulge=0.12)
        _finial(b, sx * 0.635, y + 2.46, gz, 0.55)
        flag(mark, "flag", sx * 0.95, y + 1.9, gz - 0.2, 0.55, b)

    # ---- hanging-garden palace across the back ----
    cz = -1.85
    b.box(0, y, cz, 4.1, 1.05, 1.66, M_BRICK, taper=0.98)
    _buttress_wall(b, 0, cz + 0.79, 4.0, 1.0, M_BRICK3)
    for px in (-1.66, -1.13, 1.13, 1.66):
        b.extrude(arch_points(0.36, 0.72, pointed=0.3), 0.06, M_BLUE, x=px, y=y + 0.05, z=cz + 0.885, mat="glaze")
        window(b, px, y + 0.1, cz + 0.91, w=0.22, h=0.56)
    for sx in (-1, 1):
        for dz in (-0.45, 0.25):
            window(b, sx * 2.04, y + 0.28, cz + dz, ry=sx * 90, w=0.22, h=0.5, frame=M_BLUE)
    first = y + 1.05
    b.box(0, first, cz, 4.18, 0.11, 1.74, M_BLUE, mat="glaze")
    first += 0.11
    for sx in (-1, 1):
        b.box(sx * 1.28, first, cz + 0.62, 1.36, 0.06, 0.4, col("#3f6d2b"))
        _hanging_edge(b, sx * 1.28 - 0.66, sx * 1.28 + 0.66, first + 0.04, cz + 0.86, 8)
        _dome_on_drum(b, sx * 1.62, first, cz - 0.24, 0.36, 0.34, 0.44, M_BRICK3, M_BLUE, windows=4)
    b.box(0, first, cz - 0.18, 2.6, 0.9, 1.22, M_BRICK3, taper=0.97)
    for px in (-1.02, -0.62, 0.62, 1.02):
        window(b, px, first + 0.2, cz + 0.43, w=0.2, h=0.46, frame=M_BLUE)
    second = first + 0.9
    b.box(0, second, cz - 0.18, 2.68, 0.11, 1.3, M_BLUE, mat="glaze")
    second += 0.11
    for sx in (-1, 1):
        _hanging_edge(b, sx * 0.95 - 0.36, sx * 0.95 + 0.36, second, cz + 0.47, 5, drop=0.3)
        for dz in (-0.5, -0.1):
            bush(b, sx * 1.08, cz + dz, y=second, s=0.85, color=col("#4f8f32"))

    # the audience hall: a tall glazed niche under the golden dome
    pz = -1.72
    front = pz + 0.56
    b.box(0, first, pz, 1.34, 1.95, 1.12, M_BRICK3, taper=0.97)
    for sx in (-1, 1):
        b.box(sx * 0.68, first, front - 0.06, 0.2, 2.08, 0.2, M_BLUE, mat="glaze")
        _finial(b, sx * 0.68, first + 2.2, front - 0.06, 0.7)
    b.box(0, first, front - 0.01, 0.96, 1.82, 0.05, M_BLUE, mat="glaze")
    b.extrude(arch_points(0.78, 1.62, pointed=0.5), 0.04, GOLD, y=first, z=front + 0.022, mat="metal")
    b.extrude(arch_points(0.66, 1.5, pointed=0.5), 0.04, M_TEAL, y=first, z=front + 0.038, mat="glaze")
    door(b, 0, first, front + 0.025, w=0.36, h=0.7, frame=col("#e8e2d0"))
    window(b, 0, first + 0.86, front + 0.055, w=0.22, h=0.4, frame=GOLD)
    crown = first + 1.95
    b.box(0, crown, pz, 1.48, 0.13, 1.26, GOLD, mat="metal")
    merlons(b, 0, crown + 0.13, front + 0.02, 1.42, M_BRICK3, stepped=True, size=0.11, h=0.12)
    top = _dome_on_drum(b, 0, crown + 0.13, pz - 0.04, 0.66, 0.42, 0.84, M_BRICK, M_GOLD, rim=M_BLUE, bulge=0.12, seg=20)
    flag(mark, "flag", 0, top + 0.4, pz - 0.04, 0.85, b)
    stairs(b, 0, -0.3, 0, 0.92, 1.16, 0.72, M_BRICK3, y=y, steps=8)

    # ---- the garden court: a long pool between palms ----
    b.box(0, y + 0.015, 1.3, 1.34, 0.035, 2.75, col("#e8d5a8"))
    _pool(b, 0, y + 0.02, 1.28, 0.72, 2.0, M_BLUE, h=0.15, rw=0.12)
    _fountain(b, 0, y + 0.03, 1.28, 0.27, M_BLUE)
    for sx in (-1, 1):
        _lawn(b, sx * 1.38, y + 0.02, 0.32, 1.26, 1.2, edge=M_BRICK3, flowers=16, colors=("#f4a62a", "#ffffff", "#d9486a"))
        _lawn(b, sx * 1.22, y + 0.02, 1.9, 0.95, 1.1, edge=M_BRICK3, flowers=12, colors=("#f4a62a", "#ffffff", "#d9486a"))
        palm(b, sx * 1.0, 0.2, y=y, s=0.68)
        palm(b, sx * 1.08, 1.92, y=y, s=0.62)
        for px, pz2 in ((1.75, 0.6), (1.58, 1.45)):
            _tree(b, sx * px, y + 0.06, pz2, 0.95, col("#3f7a2e"))
        # side pavilions
        b.box(sx * 2.52, y, 0.34, 0.62, 0.68, 1.5, M_BRICK)
        b.box(sx * 2.52, y + 0.68, 0.34, 0.7, 0.1, 1.58, M_BLUE, mat="glaze")
        for k in range(3):
            window(b, sx * 2.205, y + 0.14, -0.14 + k * 0.48, ry=sx * -90, w=0.18, h=0.38, frame=M_BLUE)
        _dome_on_drum(b, sx * 2.52, y + 0.78, 0.34, 0.3, 0.2, 0.34, M_BRICK3, M_TEAL, windows=0)
        for dz in (-0.27, 0.95):
            bush(b, sx * 2.52, dz, y=y + 0.78, s=0.75, color=col("#4f8f32"))


# =========================================================================
# İran İmparatorluğu - an adobe citadel, then a palace of columns and turquoise domes
# =========================================================================

def iran_keep(b, mark):
    y = 0.16
    _prism(b, _chamfer(1.72, 1.28), -0.2, y + 0.2, P_SAND2)
    a = 1.44
    with b.at(0, y, 0):
        for p0, p1 in (((a, a), (a, -a)), ((a, -a), (-a, -a)), ((-a, -a), (-a, a)), ((-a, a), (-0.48, a)),
                       ((0.48, a), (a, a))):
            wall(b, p0, p1, 0.88, P_SAND, thick=0.26, band=P_BLUE)
    for sx in (-1, 1):
        for sz in (-1, 1):
            tower_round(b, sx * a, sz * a, 0.33, 1.4, P_SAND, roof="flat", y=y, band=P_BLUE)
    with b.at(0, y, 0):
        _iwan(b, a, w=1.0, h=1.4, depth=0.36)

    cz = -0.14
    b.box(0, y, cz, 1.4, 1.35, 1.4, P_SAND, taper=0.93)
    for a_ in (0, 90, 270):
        px, pz = polar(a_, 0.67)
        b.extrude(arch_points(0.62, 1.0, pointed=0.75), 0.05, P_TURQ, x=px, y=y + 0.2, z=cz + pz, ry=a_, mat="glaze")
        qx, qz = polar(a_, 0.695)
        window(b, qx, y + 0.3, cz + qz, ry=a_, w=0.3, h=0.62)
    b.box(0, y + 1.35, cz, 1.46, 0.13, 1.46, P_BLUE, mat="glaze")
    for side in (-1, 1):
        merlons(b, 0, y + 1.48, cz + side * 0.62, 1.34, P_SAND, size=0.13, h=0.16)
        merlons(b, side * 0.62, y + 1.48, cz, 1.1, P_SAND, ry=90, size=0.13, h=0.16)
    shaft = y + 1.48
    b.cyl(0, shaft, cz, 0.55, 1.35, P_SAND, seg=8, r_top=0.5, smooth=False, ry=22.5)
    _window_ring(b, 0, shaft + 0.55, cz, 0.485, 8, 0.15, 0.4, frame=P_BLUE)
    b.cyl(0, shaft + 1.08, cz, 0.54, 0.16, P_BLUE, seg=8, mat="glaze", smooth=False, ry=22.5)
    b.cyl(0, shaft + 1.35, cz, 0.62, 0.11, P_SAND2, seg=8, smooth=False, ry=22.5)
    _persian_dome(b, 0, shaft + 1.46, cz, 0.56, drum=0.28)
    flag(mark, "flag", 0, shaft + 2.62, cz, 0.85, b)
    flag(mark, "flag", -a, y + 1.6, a, 0.6, b)
    flag(mark, "flag", a, y + 1.6, a, 0.6, b)
    for sx in (-1, 1):
        cypress(b, sx * 0.98, 0.78, y=y, s=0.8)
        cypress(b, sx * 1.02, -0.3, y=y, s=0.95)
    b.box(0, y, 0.98, 0.5, 0.03, 0.8, MARBLE)


def _talar(b, x0, x1, z0, z1, y, h, n):
    """Hall of slender columns carrying a flat painted roof."""
    for z in (z0, z1):
        for k in range(n):
            x = x0 + k * (x1 - x0) / (n - 1)
            b.box(x, y, z, 0.17, 0.1, 0.17, P_SAND2)
            b.cyl(x, y + 0.1, z, 0.06, h - 0.28, MARBLE, seg=8, r_top=0.048)
            b.cyl(x, y + h - 0.18, z, 0.055, 0.1, GOLD, seg=8, r_top=0.1, mat="metal")
            b.box(x, y + h - 0.08, z, 0.22, 0.08, 0.22, MARBLE)
    w, d = x1 - x0 + 0.34, z1 - z0 + 0.34
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    b.box(cx, y + h, cz, w, 0.14, d, P_SAND2)
    b.box(cx, y + h + 0.14, cz, w + 0.12, 0.1, d + 0.12, P_TURQ, mat="glaze")
    b.box(cx, y + h + 0.035, cz + d / 2 + 0.012, w, 0.05, 0.02, GOLD, mat="metal")
    for k in range(int(w / 0.19)):
        b.box(cx - w / 2 + 0.1 + k * 0.19, y + h + 0.24, cz + d / 2 - 0.02, 0.09, 0.13, 0.07, MARBLE)
    return y + h + 0.24


def iran_palace(b, mark):
    y = 0.18
    _prism(b, _chamfer(3.38, 2.3), -0.2, y + 0.2, MARBLE)
    _prism(b, _chamfer(3.39, 2.31), y - 0.12, 0.07, P_TURQ, mat="glaze")
    _prism(b, _chamfer(3.2, 2.15), y, 0.025, col("#e8d2a6"))

    def tower(x, z):
        tower_round(b, x, z, 0.28, 1.28, P_SAND, roof="dome", roof_color=P_TURQ, y=y, slits=False, band=P_BLUE)

    _perimeter(b, y, 3.05, 1.9, 0.95, P_SAND, 0.84, tower, band=P_BLUE)

    # ---- gate pavilion: a tiled portal with a columned balcony on top, two gilded towers ----
    gz = 3.05
    with b.at(0, y, 0):
        _iwan(b, gz, w=1.48, h=1.42, depth=0.54)
    b.extrude(arch_points(0.62, 0.8, pointed=0.75), 0.05, DARK, y=y, z=gz + 0.32)
    _talar(b, -0.56, 0.56, gz - 0.14, gz + 0.16, y + 1.55, 0.6, 4)
    for sx in (-1, 1):
        tower_round(b, sx * 0.99, gz, 0.26, 1.68, P_SAND, roof="dome", roof_color=M_GOLD, y=y, slits=False,
                    band=P_TURQ)
        flag(mark, "flag", sx * 0.99, y + 2.5, gz, 0.55, b)

    # ---- the palace: a columned talar before a tall domed hall ----
    b.box(0, y, -1.65, 4.05, 0.3, 2.1, MARBLE)
    for k in range(16):
        b.box(-1.875 + k * 0.25, y + 0.06, -0.585, 0.11, 0.2, 0.03, P_SAND2)
    stairs(b, 0, -0.22, 0, 1.3, 0.3, 0.38, MARBLE, y=y, steps=3)
    base = y + 0.3
    b.box(0, base, -2.05, 3.86, 1.45, 1.15, P_SAND)
    for px in (-1.55, -0.95, 0.95, 1.55):
        b.extrude(arch_points(0.46, 1.06, pointed=0.75), 0.04, P_TURQ, x=px, y=base, z=-1.465, mat="glaze")
        window(b, px, base + 0.12, -1.445, w=0.24, h=0.66)
    b.extrude(arch_points(0.9, 1.34, pointed=0.75), 0.04, P_BLUE, y=base, z=-1.465, mat="glaze")
    door(b, 0, base, -1.455, w=0.52, h=0.98, frame=GOLD)
    for sx in (-1, 1):
        for dz in (-2.35, -1.8):
            window(b, sx * 1.93, base + 0.4, dz, ry=sx * 90, w=0.2, h=0.56, frame=P_BLUE)
    _talar(b, -1.62, 1.62, -1.18, -0.76, base, 1.34, 8)
    b.box(0, base + 1.45, -2.05, 3.98, 0.13, 1.27, P_BLUE, mat="glaze")
    roof = base + 1.58
    for k in range(20):
        b.box(-1.9 + k * 0.2, roof, -2.64, 0.1, 0.14, 0.07, MARBLE)
    # side wings with their own turquoise domes
    for sx in (-1, 1):
        _persian_dome(b, sx * 1.42, roof, -2.0, 0.43, drum=0.3)
    # the high pavilion under the great dome
    b.box(0, roof, -1.95, 1.62, 0.82, 1.2, P_SAND)
    for px in (-0.5, 0.0, 0.5):
        b.extrude(arch_points(0.38, 0.66, pointed=0.75), 0.04, P_BLUE, x=px, y=roof, z=-1.34, mat="glaze")
        window(b, px, roof + 0.08, -1.32, w=0.2, h=0.46)
    b.box(0, roof + 0.82, -1.95, 1.74, 0.12, 1.32, GOLD, mat="metal")
    _persian_dome(b, 0, roof + 0.94, -1.95, 0.86, drum=0.46)
    flag(mark, "flag", 0, roof + 0.94 + 0.46 + 0.86 * 1.2 + 0.4, -1.95, 0.85, b)

    # ---- side arcades ----
    for sx in (-1, 1):
        b.box(sx * 2.58, y, 0.32, 0.5, 0.74, 2.2, P_SAND)
        b.box(sx * 2.58, y + 0.74, 0.32, 0.6, 0.09, 2.3, P_TURQ, mat="glaze")
        for k in range(4):
            zz = -0.5 + k * 0.55
            b.extrude(arch_points(0.38, 0.58, pointed=0.75), 0.04, P_BLUE, x=sx * 2.32, y=y, z=zz, ry=sx * 90, mat="glaze")
            b.extrude(arch_points(0.27, 0.49, pointed=0.75), 0.04, DARK, x=sx * 2.3, y=y, z=zz, ry=sx * 90)
        for dz in (-0.3, 0.9):
            b.cyl(sx * 2.58, y + 0.83, dz, 0.2, 0.1, P_SAND, seg=10)
            b.dome(sx * 2.58, y + 0.93, dz, 0.19, 0.22, P_TURQ, seg=10, rings=5, bulge=0.15)

    # ---- chahar bagh: a long mirror pool, cross channel and four beds ----
    b.box(0, y + 0.015, 1.25, 1.2, 0.035, 2.9, MARBLE)
    b.box(0, y + 0.015, 1.3, 4.3, 0.03, 0.46, MARBLE)
    b.box(0, y + 0.03, 1.3, 4.2, 0.035, 0.18, WATER, mat="water")
    _pool(b, 0, y + 0.02, 1.25, 0.78, 2.3, P_TURQ, h=0.15, rw=0.11)
    _fountain(b, 0, y + 0.03, 1.3, 0.26, MARBLE)
    flowers = ("#c22f58", "#ffffff", "#ff8fa8")
    for sx in (-1, 1):
        _lawn(b, sx * 1.36, y + 0.02, 0.38, 1.38, 1.14, edge=P_TURQ, flowers=20, colors=flowers)
        _lawn(b, sx * 1.2, y + 0.02, 2.08, 1.06, 0.76, edge=P_TURQ, flowers=12, colors=flowers)
        for px, pz in ((0.8, -0.04), (0.8, 0.82), (0.82, 2.02), (1.5, 2.28)):
            cypress(b, sx * px, pz, y=y, s=0.74)
        _tree(b, sx * 1.55, y + 0.06, 0.38, 1.05, col("#e58aa0"))
        _tree(b, sx * 1.3, y + 0.06, 1.98, 0.8, col("#4c8a34"))


CITADELS = {
    "turk": (turk_keep, turk_palace),
    "kurdistan": (kurd_keep, kurd_palace),
    "irak": (irak_keep, irak_palace),
    "iran": (iran_keep, iran_palace),
}
