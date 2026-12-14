"""Pieces shared by the seats of levels 1-5 (levels_east.py, levels_west.py).

Same conventions as cultures.py: game coordinates (+z faces the camera), ground at y=0. A seat grows from a
tent (level 1) to a royal residence (level 5); level 6 is the palace of cultures.py. Widths: about 3, 3.5,
4, 5 and 5.8 units (the palace is 6.7).
"""
import math

from mathutils import Vector

from kingdoms import _crag  # first: kingdoms pulls in citadels and realms in the order they need
from common import TAU, col, polar
from cultures import cloth, pad, shade
from parts import DARK, GOLD, WOOD, WOOD_DARK

ROPE = col("#c9b48a")
STONE_FIRE = col("#7c756c")
FLAME = col("#ff8a1e")


def sheet(b, pts, color, t=0.016):
    """A piece of cloth or the skin of a vault, given a little thickness so both of its sides are drawn."""
    p = [Vector(v) for v in pts]
    n = Vector((0, 0, 0))
    for i in range(1, len(p) - 1):
        n += (p[i] - p[0]).cross(p[i + 1] - p[0])
    n.normalize()
    k = len(p)
    verts = [tuple(v + n * t / 2) for v in p] + [tuple(v - n * t / 2) for v in p]
    faces = [tuple(range(k)), tuple(range(2 * k - 1, k - 1, -1))]
    faces += [(i, i + k, (i + 1) % k + k, (i + 1) % k) for i in range(k)]
    b.mesh(verts, faces, color)


def rug(b, x, z, w, d, field, border, y=0.085, ry=0.0):
    with b.at(x, y, z, ry):
        b.box(0, 0, 0, w, 0.015, d, border)
        b.box(0, 0.012, 0, w * 0.78, 0.008, d * 0.72, field)
        b.box(0, 0.018, 0, w * 0.28, 0.005, d * 0.32, border, ry=45)


def fire(b, x, z, y=0.08, pot=True):
    for i in range(7):
        px, pz = polar(i * 360 / 7, 0.19)
        b.box(x + px, y, z + pz, 0.1, 0.07, 0.1, STONE_FIRE, ry=i * 40)
    for i, (dx, dz, h) in enumerate(((0, 0, 0.28), (0.06, 0.03, 0.18), (-0.06, -0.02, 0.2))):
        b.cone(x + dx, y + 0.03, z + dz, 0.07, h, FLAME if i else col("#ffd257"), seg=6, mat="glow", smooth=False)
    if pot:
        for a in (0, 120, 240):
            px, pz = polar(a, 0.28)
            b.limb((x + px, y, z + pz), (x, y + 0.62, z), 0.016, 0.016, WOOD_DARK, seg=4)
        b.ball(x, y + 0.34, z, 0.12, 0.1, 0.12, col("#3a3a40"), seg=10, rings=6, mat="metal")


def rope(b, p0, p1):
    """A guy rope down to its peg."""
    b.limb(p0, p1, 0.008, 0.008, ROPE, seg=3)
    b.cyl(p1[0], p1[1] - 0.02, p1[2], 0.025, 0.12, WOOD_DARK, seg=5)


def jar(b, x, z, y=0.08, s=1.0, color=None):
    c = color or col("#b8703f")
    b.ball(x, y + 0.14 * s, z, 0.11 * s, 0.14 * s, 0.11 * s, c, seg=10, rings=6)
    b.cyl(x, y + 0.26 * s, z, 0.05 * s, 0.07 * s, shade(c, 0.8), seg=8)


def woodpile(b, x, z, y=0.08, ry=0.0):
    with b.at(x, y, z, ry):
        for row, n in enumerate((4, 3, 2)):
            for i in range(n):
                px = (i - (n - 1) / 2) * 0.11
                b.limb((px, 0.055 + row * 0.095, -0.22), (px, 0.055 + row * 0.095, 0.22), 0.052, 0.052, WOOD, seg=6)


def sheep(b, x, z, ry=0.0, y=0.08):
    with b.at(x, y, z, ry):
        b.ball(0, 0.2, 0, 0.12, 0.11, 0.17, col("#e9e4d6"), seg=8, rings=6, jitter=0.1)
        b.ball(0, 0.24, 0.18, 0.06, 0.065, 0.075, col("#35302b"), seg=8, rings=5)
        for px in (-0.06, 0.06):
            for pz in (-0.09, 0.09):
                b.limb((px, 0.12, pz), (px, 0.0, pz), 0.02, 0.016, col("#35302b"), seg=4)


def paling(b, pts, h, color=None, step=0.17, y=0.08, gap=None):
    """A stockade of sharpened logs through the points; `gap` is the index of the side left open in the middle."""
    color = color or WOOD
    for i in range(len(pts) - 1):
        (x0, z0), (x1, z1) = pts[i], pts[i + 1]
        length = math.hypot(x1 - x0, z1 - z0)
        n = max(1, int(length / step))
        for k in range(n):
            t = (k + 0.5) / n
            if gap == i and 0.33 < t < 0.67:
                continue
            x, z = x0 + (x1 - x0) * t, z0 + (z1 - z0) * t
            tall = h * (1.0 + 0.07 * ((k % 3) - 1))
            b.cyl(x, y, z, step * 0.46, tall, shade(color, 1.0 + 0.08 * (k % 2)), seg=6, smooth=False)
            b.cone(x, y + tall, z, step * 0.46, step * 0.9, shade(color, 0.8), seg=6, smooth=False)


def ring_pts(r, n, start=0.0):
    pts = [polar(start + i * 360 / n, r) for i in range(n)]
    return pts + pts[:1]


def mound(b, r, top, h, color=None, y=0.0):
    b.cyl(0, y, 0, r, h, color or col("#7f9348"), seg=22, r_top=top, smooth=False, jitter=0.1)


def banner_pole(b, x, z, h, color, y=0.08, s=0.7):
    """A standard: a tall pole with the state's pennant at the top."""
    b.cyl(x, y, z, 0.03, h, WOOD_DARK, seg=6)
    cloth(b, x, y + h - 0.45 * s, z, color, s)


def round_wall_tent(b, r, wall_h, roof_h, wall_a, wall_b, roof_a, roof_b, y=0.08, n=12, sx=1.0, sz=1.0):
    """A pavilion of `n` cloth panels: straight wall, conical roof, alternate panels in two colours."""
    def p(i, radius, height):
        a = i / n * TAU + TAU / n / 2
        return (math.sin(a) * radius * sx, y + height, math.cos(a) * radius * sz)

    for i in range(n):
        wall = wall_a if i % 2 else wall_b
        roof = roof_a if i % 2 else roof_b
        sheet(b, [p(i, r, 0), p(i + 1, r, 0), p(i + 1, r * 0.97, wall_h), p(i, r * 0.97, wall_h)], wall)
        sheet(b, [p(i, r * 1.08, wall_h), p(i + 1, r * 1.08, wall_h), (0, y + wall_h + roof_h, 0)], roof)
        # the scalloped valance
        a0, a1 = p(i, r * 1.08, wall_h), p(i + 1, r * 1.08, wall_h)
        mid = ((a0[0] + a1[0]) / 2, y + wall_h - 0.12, (a0[2] + a1[2]) / 2)
        sheet(b, [a0, mid, a1], roof_b if i % 2 else roof_a)
    b.cyl(0, y + wall_h + roof_h - 0.06, 0, 0.03, 0.28, WOOD_DARK, seg=6)
    b.ball(0, y + wall_h + roof_h + 0.26, 0, 0.07, 0.07, 0.07, GOLD, seg=8, rings=5, mat="metal")


def door_flap(b, x, z, w, h, color, y=0.08):
    """The dark opening of a tent with its two drawn-back flaps."""
    b.extrude([(-w / 2, 0), (w / 2, 0), (0, h)], 0.03, DARK, x=x, y=y, z=z)
    for side in (-1, 1):
        b.extrude([(side * w * 0.5, 0), (side * w * 0.82, 0), (side * w * 0.06, h * 0.96)], 0.035, color, x=x, y=y,
                  z=z + 0.02)
