"""A look of its own for every state: palace, frontier castle and the troops' kits.

The game gets them from `palace` (the capital's GLB), `castles` (buildings.glb) and `troops`
(characters.glb) at the end of this file; cultures_render.py draws the sheets in docs/tasarim/.
Same conventions as citadels.py and props.py: game coordinates (+z faces the camera), a palace stays
within radius 4.2, a castle within the 2.3-square footprint of props.b_castle, and a troop kit is
legs, head, headgear and weapon around a body the game tints in the state's colour.
"""
import math

from mathutils import Vector

from kingdoms import _crag  # first: kingdoms pulls in citadels and realms in the order they need
from citadels import (MARBLE, _banner, _chamfer, _dome_on_drum, _finial, _fountain, _lawn, _pool, _prism, _rail,
                      _tree, _window_ring)
from common import TAU, Builder, col, marker, polar
from parts import (DARK, GOLD, WOOD, WOOD_DARK, arch_points, column, cypress, door, merlons, palm, stairs, stones,
                   window)
from props import BLADE, BOOT, BRONZE, HAND, IRON, LEATHER, SKIN, _horse
from realms import church_tower, clock, helmet as cupola, lathe, lancet, nave, onion, spire

WATER = col("#35b4d8")
GLOW = col("#ffb95e")
DIRT = col("#b7986a")
WHITE = col("#f1ece0")
STEEL = col("#aab3be")
BLACK = col("#2b2a2e")


class _Coarse(Builder):
    """A builder that caps how finely round shapes are cut; subclasses give the caps by size."""

    def caps(self, size):
        raise NotImplementedError

    def ball(self, x, y, z, rx, ry, rz, color, seg=10, rings=7, mat="paint", jitter=0.03):
        around, up, _ = self.caps(max(rx, ry, rz))
        super().ball(x, y, z, rx, ry, rz, color, min(seg, around), min(rings, up), mat, jitter)

    def cyl(self, x, y, z, r, h, color, seg=14, r_top=None, mat="paint", smooth=True, jitter=0.05, ry=0.0):
        super().cyl(x, y, z, r, h, color, min(seg, self.caps(r)[2]), r_top, mat, smooth, jitter, ry)

    def limb(self, p0, p1, r0, r1, color, seg=8, mat="paint", jitter=0.03):
        super().limb(p0, p1, r0, r1, color, min(seg, self.caps(max(r0, r1))[2]), mat, jitter)

    def dome(self, x, y, z, r, h, color, seg=22, rings=8, mat="glaze", bulge=0.0, finial=None):
        around, up, sides = self.caps(r)
        super().dome(x, y, z, r, h, color, min(seg, sides), min(rings, up), mat, bulge, finial)


class Figure(_Coarse):
    """Troops are drawn by the hundred: a few hundred triangles each, like the kits in props.py."""

    def caps(self, size):
        """(segments of a ball, rings of a ball, sides of a tube or dome)"""
        if size < 0.024:
            return 4, 2, 3
        if size < 0.056:
            return 5, 3, 5
        return (7, 4, 7) if size < 0.085 else (7, 4, 10)


class Frontier(_Coarse):
    """A state can hold thirty frontier castles, so they are cut coarser than the palaces."""

    def caps(self, size):
        if size < 0.045:
            return 4, 2, 4
        if size < 0.12:
            return 6, 4, 6
        return 8, 5, 10

    def extrude(self, profile, depth, color, *args, **kwargs):
        # arches (parts.arch_points: eleven points on two jambs) keep every other point of the curve
        if len(profile) == 11 and profile[0][1] == profile[1][1] == 0 and profile[-1][0] == profile[0][0]:
            profile = [profile[i] for i in (0, 1, 2, 4, 6, 8, 10)]
        super().extrude(profile, depth, color, *args, **kwargs)


def shade(c, k):
    return tuple(min(1.0, v * k) for v in c)


def pad(b, w, d, color, y=0.0):
    b.box(0, y - 0.3, 0, w, 0.38, d, color, taper=0.95)


def panel(b, x, y, z, w, h, color, ry=0.0, mat="paint", depth=0.04):
    b.extrude([(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)], depth, color, x=x, y=y, z=z, ry=ry, mat=mat)


def arch(b, x, y, z, w, h, color=DARK, ry=0.0, pointed=0.45, mat="paint", depth=0.04, steps=4):
    b.extrude(arch_points(w, h, pointed=pointed, steps=steps), depth, color, x=x, y=y, z=z, ry=ry, mat=mat)


def horseshoe(w, h, steps=10):
    """The arch of the Umayyads: more than half a circle over narrower jambs."""
    r = w * 0.58
    half = w * 0.45
    centre = h - r
    a0 = -math.acos(half / r)
    pts = [(-half, 0), (half, 0)]
    for i in range(steps + 1):
        a = a0 + (math.pi - 2 * a0) * i / steps
        pts.append((math.cos(a) * r, centre + math.sin(a) * r))
    return pts


def shoe(b, x, y, z, w, h, color=DARK, ry=0.0, depth=0.04):
    b.extrude(horseshoe(w, h), depth, color, x=x, y=y, z=z, ry=ry)


def shoe_ablaq(b, x, y, z, w, h, red, light, ry=0.0):
    """Horseshoe gate framed in alternating red and pale wedge stones."""
    with b.at(x, y, z, ry):
        r = w * 0.58
        centre = h - r
        a0 = -math.acos(w * 0.45 / r)
        n, outer = 11, r + w * 0.2
        for i in range(n):
            a1 = a0 + (math.pi - 2 * a0) * i / n
            a2 = a0 + (math.pi - 2 * a0) * (i + 1) / n
            stone = [(math.cos(a) * d, max(0.0, centre + math.sin(a) * d)) for a, d in ((a1, r), (a1, outer), (a2, outer),
                                                                                    (a2, r))]
            b.extrude(stone, 0.07, red if i % 2 == 0 else light)
        shoe(b, 0, 0, 0.0, w, h, DARK)


def curtain(b, p0, p1, y, h, color, cap, thick=0.17, crenel=True, stepped=False, size=0.1):
    """Cheap curtain wall between two (x, z) points."""
    dx, dz = p1[0] - p0[0], p1[1] - p0[1]
    length = math.hypot(dx, dz)
    ry = math.degrees(math.atan2(-dz, dx))
    with b.at((p0[0] + p1[0]) / 2, y, (p0[1] + p1[1]) / 2, ry):
        b.box(0, 0, 0, length, h, thick, color)
        b.box(0, h, 0, length, 0.05, thick * 1.35, cap)
        if crenel:
            merlons(b, 0, h + 0.05, thick * 0.4, length - 0.1, color, size=size, h=size * 1.1, stepped=stepped)


def cloth(b, x, y, z, color, s=1.0):
    """A pole with a flying pennant. Built for the game (`b.flags` is a list) the pennant is left out and
    its place noted: the game hangs the state's waving flag there."""
    b.cyl(x, y, z, 0.025 * s, 1.0 * s, col("#8a8f96"), seg=6, mat="metal")
    flags = getattr(b, "flags", None)
    if flags is None:
        b.extrude([(0, 0), (0.62 * s, 0.1 * s), (0.4 * s, 0.2 * s), (0.62 * s, 0.32 * s), (0, 0.4 * s)], 0.02, color,
                  x=x, y=y + 0.58 * s, z=z)
    else:
        top = b.stack[-1] @ Vector((x, y + s, z))
        flags.append((top.x, top.y, top.z, 0.7 * s))
    b.ball(x, y + 1.02 * s, z, 0.05 * s, 0.05 * s, 0.05 * s, GOLD, seg=8, rings=4, mat="metal")


def slits(b, x, y, z, n, step, ry=0.0, w=0.08, h=0.18):
    with b.at(x, y, z, ry):
        for i in range(n):
            b.box((i - (n - 1) / 2) * step, 0, 0, w, h, 0.03, GLOW, mat="glow")


# =========================================================================
# TÜRK - octagonal Seljuk castle; a palace of towers and lead domes
# =========================================================================

T_STONE, T_STONE2 = col("#d9c49a"), col("#b39b70")
T_TILE, T_LEAD, T_RED = col("#1795ad"), col("#5b7690"), col("#c4343c")
T_CREAM = col("#f0e7d0")


def turk_castle(b):
    pad(b, 2.35, 2.35, DIRT)
    y = 0.08
    pts = [polar(22.5 + 45 * k, 1.1) for k in range(8)]
    for k in range(7):
        curtain(b, pts[k + 1], pts[k], y, 0.56, T_STONE, T_STONE2)
    for k in (1, 3, 4, 6):
        x, z = pts[k]
        b.cyl(x, y, z, 0.21, 0.86, T_STONE, seg=10)
        b.cyl(x, y + 0.6, z, 0.22, 0.09, T_TILE, seg=10, mat="glaze")
        b.cyl(x, y + 0.86, z, 0.25, 0.09, T_STONE2, seg=10)
        b.cone(x, y + 0.95, z, 0.26, 0.56, T_LEAD, seg=10, smooth=False)
        _finial(b, x, y + 1.53, z, 0.45)
    # the monumental portal
    gz = 1.02
    b.box(0, y, gz, 0.88, 1.25, 0.24, T_STONE)
    b.box(0, y + 1.25, gz, 0.98, 0.09, 0.32, T_STONE2)
    panel(b, 0, y, gz + 0.13, 0.7, 1.14, T_TILE, mat="glaze")
    for w, h, c, dz in ((0.56, 1.02, T_CREAM, 0.15), (0.44, 0.86, T_STONE2, 0.165), (0.32, 0.7, T_CREAM, 0.18),
                        (0.24, 0.52, DARK, 0.195)):
        arch(b, 0, y, gz + dz, w, h, c, pointed=0.55)
    for sx in (-1, 1):
        x = sx * 0.56
        b.cyl(x, y, gz, 0.14, 1.28, T_STONE2, seg=8, smooth=False)
        b.cone(x, y + 1.28, gz, 0.18, 0.34, T_LEAD, seg=8, smooth=False)
    # the great octagonal tomb-tower in the middle
    b.box(0, y, -0.14, 0.92, 0.72, 0.92, T_STONE2, taper=0.94)
    b.cyl(0, y + 0.72, -0.14, 0.5, 0.82, T_STONE, seg=8, smooth=False, ry=22.5)
    for a in (0, 90, -90, 180):
        px, pz = polar(a, 0.47)
        arch(b, px, y + 0.86, -0.14 + pz, 0.2, 0.52, T_TILE, ry=a)
        arch(b, px * 1.04, y + 0.9, -0.14 + pz * 1.04, 0.1, 0.38, DARK, ry=a)
    b.cyl(0, y + 1.54, -0.14, 0.6, 0.11, T_TILE, seg=8, smooth=False, ry=22.5, mat="glaze")
    b.cone(0, y + 1.65, -0.14, 0.58, 0.98, T_TILE, seg=8, smooth=False, mat="glaze")
    cloth(b, 0, y + 2.45, -0.14, T_RED, 0.7)


def turk_palace(b):
    pad(b, 6.7, 6.1, T_STONE2)
    b.box(0, 0.08, -0.2, 6.2, 0.36, 5.4, T_STONE, taper=0.97)
    y = 0.44
    stairs(b, 0, 3.05, 0, 1.5, y - 0.08, 0.55, MARBLE, y=0.08, steps=4)

    # Gate of Salutation
    gz = 2.35
    for sx in (-1, 1):
        x = sx * 0.92
        b.cyl(x, y, gz, 0.46, 0.3, T_STONE2, seg=8, smooth=False, ry=22.5)
        b.cyl(x, y, gz, 0.4, 2.5, T_CREAM, seg=8, smooth=False, ry=22.5)
        b.cyl(x, y + 1.9, gz, 0.43, 0.13, T_TILE, seg=8, smooth=False, ry=22.5, mat="glaze")
        _window_ring(b, x, y + 2.14, gz, 0.37, 8, 0.11, 0.24, frame=T_STONE2)
        b.cyl(x, y + 2.5, gz, 0.54, 0.1, T_STONE2, seg=8, smooth=False, ry=22.5)
        b.cone(x, y + 2.6, gz, 0.52, 1.35, T_LEAD, seg=8, smooth=False)
        _finial(b, x, y + 4.0, gz, 0.9)
        curtain(b, (sx * 1.25, gz), (sx * 2.95, gz), y, 0.85, T_STONE, T_STONE2, thick=0.28, size=0.13)
    b.box(0, y, gz, 1.2, 1.9, 0.55, T_STONE)
    b.box(0, y + 1.9, gz, 1.32, 0.12, 0.66, GOLD, mat="metal")
    merlons(b, 0, y + 2.02, gz + 0.22, 1.2, T_STONE, size=0.12, h=0.17)
    panel(b, 0, y, gz + 0.29, 0.98, 1.74, T_TILE, mat="glaze")
    arch(b, 0, y, gz + 0.31, 0.78, 1.55, MARBLE, pointed=0.55, steps=8)
    arch(b, 0, y, gz + 0.33, 0.6, 1.3, DARK, pointed=0.55, steps=8)

    # the hall of the sultan: colonnade, two eaved storeys, the great lead dome
    cz = -1.0
    b.box(0, y, cz, 3.5, 0.3, 2.3, T_STONE2)
    y1 = y + 0.3
    b.box(0, y1, cz - 0.2, 3.0, 1.35, 1.6, T_CREAM)
    for i in range(8):
        px = -1.55 + i * 3.1 / 7
        column(b, px, cz + 0.95, 1.33, MARBLE, y=y1, r=0.06, capital=GOLD)
    for i in range(7):
        px = -1.33 + i * 3.1 / 7
        arch(b, px, y1, cz + 0.62, 0.3, 0.9, T_TILE, pointed=0.6)
        arch(b, px, y1, cz + 0.64, 0.19, 0.76, DARK, pointed=0.6)
    b.hip_roof(0, y1 + 1.35, cz, 3.45, 0.55, 2.2, T_LEAD, ridge=0.75, eave=0.28)
    b.box(0, y1 + 1.33, cz, 4.0, 0.06, 2.75, GOLD, mat="metal")
    b.box(0, y1 + 1.55, cz - 0.15, 2.2, 1.05, 1.55, T_CREAM)
    for i in range(5):
        arch(b, -0.82 + i * 0.41, y1 + 1.85, cz + 0.63, 0.24, 0.6, T_TILE, pointed=0.6)
        arch(b, -0.82 + i * 0.41, y1 + 1.91, cz + 0.65, 0.13, 0.44, GLOW, pointed=0.6, mat="glow")
    b.hip_roof(0, y1 + 2.6, cz - 0.15, 2.4, 0.45, 1.75, T_LEAD, ridge=0.6, eave=0.26)
    b.box(0, y1 + 2.58, cz - 0.15, 2.92, 0.05, 2.27, GOLD, mat="metal")
    _dome_on_drum(b, 0, y1 + 2.82, cz - 0.15, 0.95, 0.66, 1.12, T_STONE, T_LEAD, rim=T_TILE, bulge=0.12, seg=20,
                  windows=8)
    for sx in (-1, 1):
        _dome_on_drum(b, sx * 1.36, y1 + 1.62, cz + 0.45, 0.36, 0.34, 0.44, T_CREAM, T_LEAD, windows=4, seg=12)

    # the Tower of Justice: far the tallest thing on the map
    x, z = -2.3, -1.75
    b.box(x, y, z, 1.35, 0.85, 1.35, T_STONE2, taper=0.93)
    b.box(x, y, z, 1.02, 4.2, 1.02, T_STONE, taper=0.92)
    for wy in (1.45, 2.45, 3.45):
        window(b, x, y + wy, z + 0.515 - wy * 0.009, w=0.22, h=0.46, frame=T_STONE2)
    for wy in (1.15, 4.0):
        b.box(x, y + wy, z, 1.07 - wy * 0.015, 0.11, 1.07 - wy * 0.015, T_TILE, mat="glaze")
    b.box(x, y + 4.2, z, 1.3, 0.16, 1.3, T_STONE2)
    _rail(b, x - 0.62, x + 0.62, y + 4.36, z + 0.62, MARBLE, step=0.2, h=0.2)
    # the belvedere: an open loggia under very wide eaves
    b.box(x, y + 4.36, z, 0.82, 0.95, 0.82, T_CREAM)
    for a in (0, 90, -90):
        px, pz = polar(a, 0.415)
        for off in (-0.2, 0.2):
            du, dv = (off, 0.0) if a == 0 else (0.0, off)
            arch(b, x + px + du, y + 4.5, z + pz + dv, 0.27, 0.66, T_TILE, ry=a, pointed=0.6)
            arch(b, x + px * 1.04 + du, y + 4.54, z + pz * 1.04 + dv, 0.17, 0.54, GLOW, ry=a, pointed=0.6, mat="glow")
    b.box(x, y + 5.31, z, 1.72, 0.07, 1.72, GOLD, mat="metal")
    b.hip_roof(x, y + 5.38, z, 1.45, 0.5, 1.45, T_LEAD, ridge=0.35, eave=0.16)
    b.cyl(x, y + 5.72, z, 0.34, 0.62, T_CREAM, seg=8, smooth=False, ry=22.5)
    _window_ring(b, x, y + 5.86, z, 0.31, 8, 0.13, 0.34, frame=T_TILE)
    b.cyl(x, y + 6.34, z, 0.52, 0.09, GOLD, seg=8, smooth=False, ry=22.5, mat="metal")
    b.cone(x, y + 6.43, z, 0.48, 1.3, T_LEAD, seg=8, smooth=False)
    _finial(b, x, y + 7.78, z, 1.1)
    cloth(b, x, y + 8.05, z, T_RED, 0.6)
    # the Tiled Pavilion on the other side: arcade, wide eaves, low dome
    x, z = 2.3, -1.6
    b.box(x, y, z, 1.45, 0.28, 1.45, T_STONE2)
    b.box(x, y + 0.28, z, 1.1, 1.75, 1.1, T_TILE, mat="glaze")
    for a in (0, 90, -90):
        px, pz = polar(a, 0.555)
        for off in (-0.3, 0.0, 0.3):
            du, dv = (off, 0.0) if a == 0 else (0.0, off)
            for yy, c in ((0.36, DARK), (1.3, GLOW)):
                arch(b, x + px + du, y + yy, z + pz + dv, 0.24, 0.62, T_CREAM, ry=a, pointed=0.6)
                arch(b, x + px * 1.035 + du, y + yy + 0.03, z + pz * 1.035 + dv, 0.14, 0.5, c, ry=a, pointed=0.6,
                     mat="glow" if c == GLOW else "paint")
    b.box(x, y + 2.03, z, 1.9, 0.07, 1.9, GOLD, mat="metal")
    b.hip_roof(x, y + 2.1, z, 1.6, 0.42, 1.6, T_LEAD, ridge=0.45, eave=0.16)
    _dome_on_drum(b, x, y + 2.38, z, 0.46, 0.34, 0.55, T_CREAM, T_LEAD, rim=T_TILE, windows=8, seg=14)

    # the kitchens' domes and chimneys, and the cypress court
    for sx in (-1, 1):
        x = sx * 2.55
        b.box(x, y, 0.55, 0.72, 0.72, 1.9, T_STONE)
        b.box(x, y + 0.72, 0.55, 0.8, 0.08, 1.98, T_STONE2)
        for k in range(3):
            z = -0.08 + k * 0.63
            b.dome(x, y + 0.8, z, 0.3, 0.32, T_LEAD, seg=12, rings=5)
            b.cyl(x, y + 1.06, z, 0.06, 0.4, T_STONE, seg=6)
            b.cone(x, y + 1.45, z, 0.1, 0.22, T_LEAD, seg=6, smooth=False)
        _lawn(b, sx * 1.35, y + 0.02, 1.35, 1.3, 1.1, edge=MARBLE, flowers=14)
        for pz in (0.85, 1.85):
            cypress(b, sx * 0.62, pz, y=y, s=0.7)
    _fountain(b, 0, y + 0.02, 1.25, 0.42, T_STONE)


# =========================================================================
# KÜRT - a walled mound city; a mountain palace in banded stone
# =========================================================================

K_EARTH, K_ROCK = col("#a7844f"), col("#8b7864")
K_HONEY, K_HONEY2 = col("#dbb67c"), col("#b88f58")
K_BAND, K_GREEN = col("#9c4430"), col("#1f8a52")


def kurd_castle(b):
    pad(b, 2.35, 2.35, DIRT)
    b.cyl(0, 0.04, 0, 1.3, 0.74, K_EARTH, seg=18, r_top=0.98, smooth=False, jitter=0.12)
    for a, r in ((40, 1.16), (135, 1.2), (230, 1.14), (305, 1.18)):
        px, pz = polar(a, r)
        _crag(b, px, pz, 0.17, 0.3, K_ROCK, y=0.04, seg=7)
    y = 0.78
    b.cyl(0, y - 0.02, 0, 0.98, 0.05, K_HONEY2, seg=18, smooth=False)
    # a ring of tall house fronts forms the wall of the mound
    n = 13
    for i in range(1, n):
        a = i * 360 / n
        h = 0.44 + (0.2 if i % 3 == 0 else 0.07 * (i % 2))
        x, z = polar(a, 0.86)
        c = K_HONEY if i % 2 else K_HONEY2
        with b.at(x, y, z, a):
            b.box(0, 0, 0, 0.42, h, 0.24, c)
            b.box(0, h, 0, 0.46, 0.06, 0.28, shade(c, 0.8))
            merlons(b, 0, h + 0.06, 0.1, 0.4, c, n=3, size=0.07, h=0.07)
            for sx in (-1, 1):
                arch(b, sx * 0.1, h - 0.27, 0.125, 0.09, 0.19, GLOW, mat="glow")
                b.box(sx * 0.1, 0.06, 0.122, 0.04, 0.12, 0.02, DARK)
    # gatehouse and the long stair up the mound
    b.box(0, y, 0.92, 0.5, 0.82, 0.3, K_HONEY)
    b.box(0, y + 0.82, 0.92, 0.58, 0.07, 0.36, K_HONEY2)
    merlons(b, 0, y + 0.89, 1.04, 0.54, K_HONEY, size=0.09, h=0.11)
    arch(b, 0, y, 1.08, 0.3, 0.54, K_BAND)
    arch(b, 0, y, 1.1, 0.21, 0.45, DARK)
    stairs(b, 0, 1.56, 0, 0.42, y, 0.5, K_HONEY2, steps=6)
    # the lord's tower house with its timber gallery
    b.box(0, y, -0.1, 0.64, 1.18, 0.64, K_HONEY, taper=0.9)
    slits(b, 0, y + 0.66, 0.205, 2, 0.2, h=0.2)
    top = y + 1.18
    b.box(0, top - 0.04, -0.1, 0.84, 0.07, 0.84, WOOD_DARK)
    b.box(0, top + 0.03, -0.1, 0.78, 0.24, 0.78, WOOD)
    for px in (-0.22, 0.0, 0.22):
        b.box(px, top + 0.08, 0.3, 0.09, 0.14, 0.02, DARK)
    b.hip_roof(0, top + 0.27, -0.1, 0.82, 0.48, 0.82, K_GREEN, ridge=0.0, eave=0.08)
    cloth(b, 0, top + 0.7, -0.1, K_GREEN, 0.7)


def _banded(b, x, y, z, w, h, d, courses=6):
    for i in range(courses):
        b.box(x, y + i * h / courses, z, w, h / courses, d, K_BAND if i % 3 == 2 else K_HONEY)


def _kurd_tower(b, x, z, r, h, y, dome_h, color=K_GREEN):
    b.cyl(x, y, z, r * 1.14, h * 0.12, K_HONEY2, seg=8, smooth=False, ry=22.5)
    b.cyl(x, y, z, r, h, K_HONEY, seg=8, smooth=False, ry=22.5)
    for k in (0.3, 0.55, 0.8):
        b.cyl(x, y + h * k, z, r * 1.05, 0.11, K_BAND, seg=8, smooth=False, ry=22.5)
    _window_ring(b, x, y + h * 0.64, z, r * 0.93, 8, r * 0.3, h * 0.11, frame=K_HONEY2)
    b.cyl(x, y + h, z, r * 1.28, 0.11, K_HONEY2, seg=8, smooth=False, ry=22.5)
    for k in range(8):
        px, pz = polar(k * 45, r * 1.14)
        b.box(x + px, y + h + 0.11, z + pz, r * 0.34, 0.16, r * 0.24, K_HONEY, ry=k * 45)
    return _dome_on_drum(b, x, y + h + 0.11, z, r * 0.85, 0.26, dome_h, K_HONEY2, color, windows=0, bulge=0.16, seg=14)


def kurd_palace(b):
    pad(b, 6.7, 6.0, DIRT)
    _prism(b, _chamfer(3.15, 2.2), 0.06, 0.95, K_ROCK, taper=0.92, jitter=0.14)
    for a, rad, r, h in ((45, 3.55, 0.55, 0.85), (100, 3.0, 0.5, 0.7), (140, 3.5, 0.48, 0.6), (228, 3.5, 0.6, 0.95),
                         (262, 3.0, 0.45, 0.62), (315, 3.55, 0.52, 0.8)):
        px, pz = polar(a, rad)
        _crag(b, px, pz, r, h, K_ROCK, y=0.0, seg=8)
    y = 1.0
    _prism(b, _chamfer(2.95, 2.05), y - 0.06, 0.12, K_HONEY2)
    stairs(b, 0, 3.6, 0, 1.2, y + 0.04, 1.2, K_HONEY2, steps=8)
    # the carved portal
    gz = 2.3
    b.box(0, y, gz, 1.5, 2.45, 0.55, K_HONEY)
    b.box(0, y + 2.45, gz, 1.66, 0.14, 0.66, K_HONEY2)
    b.hip_roof(0, y + 2.59, gz, 1.55, 0.3, 0.6, K_GREEN, ridge=0.55, eave=0.08)
    for w, h, c, dz in ((1.2, 2.18, K_BAND, 0.29), (0.98, 1.92, K_HONEY2, 0.31), (0.76, 1.66, K_HONEY, 0.33),
                        (0.54, 1.34, DARK, 0.35)):
        arch(b, 0, y, gz + dz, w, h, c, pointed=0.6, steps=8)
    for sx in (-1, 1):
        column(b, sx * 0.68, gz + 0.34, 2.25, K_HONEY2, y=y, r=0.08, capital=K_BAND)
    # banded halls on both sides of the court
    for sx in (-1, 1):
        x = sx * 1.85
        _banded(b, x, y, 1.75, 1.9, 1.3, 0.8)
        b.box(x, y + 1.3, 1.75, 2.0, 0.09, 0.9, K_HONEY2)
        merlons(b, x, y + 1.39, 2.13, 1.9, K_HONEY, size=0.12, h=0.15)
        for k in range(4):
            arch(b, x - 0.69 + k * 0.46, y + 0.62, 2.16, 0.22, 0.48, GLOW, mat="glow", pointed=0.6)
            b.box(x - 0.69 + k * 0.46, y + 0.55, 2.17, 0.28, 0.06, 0.06, K_HONEY2)
        _banded(b, sx * 2.45, y, 0.1, 0.75, 1.15, 2.5, courses=5)
        b.box(sx * 2.45, y + 1.15, 0.1, 0.85, 0.09, 2.6, K_HONEY2)
    # the audience hall under its great ribbed dome
    cz = -0.85
    _banded(b, -0.35, y, cz, 2.5, 2.05, 1.9, courses=9)
    b.box(-0.35, y + 2.05, cz, 2.66, 0.12, 2.06, K_HONEY2)
    for sx in (-1, 0, 1):
        arch(b, -0.35 + sx * 0.75, y + 0.95, cz + 0.97, 0.36, 0.82, K_HONEY2, pointed=0.6)
        arch(b, -0.35 + sx * 0.75, y + 1.0, cz + 0.99, 0.23, 0.68, GLOW, pointed=0.6, mat="glow")
    door(b, -0.35, y, cz + 0.97, w=0.44, h=0.78, frame=K_BAND)
    _dome_on_drum(b, -0.35, y + 2.17, cz, 0.98, 0.72, 1.2, K_HONEY, K_GREEN, rim=K_BAND, bulge=0.16, seg=18)
    for sx in (-1, 1):
        _dome_on_drum(b, -0.35 + sx * 0.95, y + 2.17, cz + 0.62, 0.28, 0.2, 0.4, K_HONEY, K_GREEN, windows=0, seg=10)
    # the soaring banded tower and the tower house
    _kurd_tower(b, 1.62, -1.35, 0.46, 4.3, y, 0.75)
    cloth(b, 1.62, y + 5.95, -1.35, K_GREEN, 0.55)
    b.box(-2.3, y, -1.55, 0.95, 3.0, 0.95, K_HONEY, taper=0.9)
    slits(b, -2.3, y + 1.9, -1.1, 2, 0.3, w=0.14, h=0.32)
    b.box(-2.3, y + 3.0, -1.55, 1.18, 0.1, 1.18, WOOD_DARK)
    b.box(-2.3, y + 3.1, -1.55, 1.08, 0.38, 1.08, WOOD)
    for px in (-0.3, 0.0, 0.3):
        b.box(-2.3 + px, y + 3.18, -1.0, 0.13, 0.22, 0.02, DARK)
    b.hip_roof(-2.3, y + 3.48, -1.55, 1.12, 0.85, 1.12, K_GREEN, ridge=0.0, eave=0.1)
    cloth(b, -2.3, y + 4.25, -1.55, K_GREEN, 0.55)


# =========================================================================
# İRAN - mud-brick citadel with a wind tower; a columned talar and a turquoise dome
# =========================================================================

I_MUD, I_MUD2 = col("#d8b27c"), col("#b58c5c")
I_TURQ, I_BLUE = col("#12a6b8"), col("#1e5ca6")


def iran_castle(b):
    pad(b, 2.35, 2.35, I_MUD2)
    y, a = 0.08, 0.92
    for p0, p1 in (((a, -a), (a, a)), ((-a, -a), (a, -a)), ((-a, a), (-a, -a)), ((a, a), (0.42, a)),
                   ((-0.42, a), (-a, a))):
        curtain(b, p0, p1, y, 0.66, I_MUD, I_MUD2, thick=0.26, stepped=True, size=0.11)
    for x, z, r, h in ((-a, -a, 0.3, 1.0), (a, -a, 0.3, 1.0), (-a, a, 0.3, 1.0), (a, a, 0.3, 1.0), (-a, 0, 0.2, 0.86),
                       (a, 0, 0.2, 0.86), (0, -a, 0.2, 0.86), (-0.34, a + 0.04, 0.22, 1.08), (0.34, a + 0.04, 0.22, 1.08)):
        b.cyl(x, y, z, r * 1.08, h, I_MUD, seg=10, r_top=r * 0.8)
        b.cyl(x, y + h, z, r * 0.92, 0.07, I_MUD2, seg=10)
        b.cyl(x, y + h - 0.17, z, r * 0.9, 0.08, I_TURQ, seg=10, mat="glaze")
        for k in range(5):
            px, pz = polar(k * 72, r * 0.66)
            b.cone(x + px, y + h + 0.07, z + pz, 0.06, 0.15, I_MUD, seg=4, smooth=False)
    b.box(0, y + 0.66, a, 0.46, 0.28, 0.22, I_MUD)
    panel(b, 0, y + 0.72, a + 0.12, 0.42, 0.14, I_TURQ, mat="glaze")
    arch(b, 0, y, a + 0.06, 0.4, 0.66, DARK, pointed=0.6)
    # the stepped citadel and the wind tower
    b.box(0, y, -0.2, 1.06, 0.92, 0.9, I_MUD, taper=0.88)
    for px in (-0.27, 0.0, 0.27):
        arch(b, px, y + 0.42, 0.22, 0.15, 0.32, I_MUD2)
        arch(b, px, y + 0.45, 0.235, 0.07, 0.24, DARK)
    b.box(-0.12, y + 0.92, -0.26, 0.66, 0.4, 0.6, I_MUD, taper=0.92)
    b.box(0.22, y + 0.92, -0.22, 0.34, 1.05, 0.34, I_MUD)
    for a_ in (0, 90, 180, 270):
        px, pz = polar(a_, 0.172)
        with b.at(0.22 + px, y + 1.45, -0.22 + pz, a_):
            for sx in (-0.08, 0.0, 0.08):
                b.box(sx, 0, 0, 0.045, 0.44, 0.012, DARK)
    b.box(0.22, y + 1.97, -0.22, 0.44, 0.09, 0.44, I_MUD2)
    _dome_on_drum(b, -0.22, y + 1.32, -0.26, 0.27, 0.18, 0.36, I_MUD, I_TURQ, rim=I_BLUE, windows=0, bulge=0.22, seg=12)
    cloth(b, 0.22, y + 2.06, -0.22, col("#8c3fc0"), 0.65)


def iran_palace(b):
    pad(b, 6.7, 6.1, I_MUD2)
    b.box(0, 0.08, -0.25, 6.3, 0.34, 5.3, I_MUD, taper=0.97)
    y = 0.42
    # the long mirror pool
    _pool(b, 0, y, 1.75, 1.05, 1.9, MARBLE)
    for sx in (-1, 1):
        _lawn(b, sx * 1.35, y + 0.01, 1.75, 1.0, 1.7, edge=MARBLE, flowers=16, colors=("#e0394f", "#ff8fb0", "#ffffff"))
        for pz in (1.05, 1.75, 2.45):
            cypress(b, sx * 2.15, pz, y=y, s=0.8)
    # the talar: a flat roof on tall slender columns
    tz = 0.25
    b.box(0, y, tz, 3.6, 0.3, 1.3, MARBLE)
    stairs(b, 0, tz + 0.95, 0, 0.9, 0.3, 0.3, MARBLE, y=y, steps=3)
    for i in range(6):
        for dz in (-0.42, 0.45):
            px = -1.55 + i * 0.62
            b.cyl(px, y + 0.3, tz + dz, 0.075, 0.14, I_MUD2, seg=8)
            b.cyl(px, y + 0.44, tz + dz, 0.055, 1.72, col("#8a3b2c"), seg=8, r_top=0.043)
            b.cyl(px, y + 2.16, tz + dz, 0.05, 0.14, GOLD, seg=8, r_top=0.12, mat="metal")
    top = y + 2.3
    b.box(0, top, tz, 3.85, 0.14, 1.55, col("#8a3b2c"))
    b.box(0, top + 0.14, tz, 3.95, 0.1, 1.65, I_TURQ, mat="glaze")
    b.box(0, top + 0.24, tz, 3.7, 0.14, 1.4, I_MUD)
    b.box(0, top + 0.38, tz, 3.35, 0.03, 1.1, I_TURQ, mat="glaze")
    b.box(0, top + 0.39, tz, 3.0, 0.035, 0.78, I_MUD2)
    for k in range(5):
        b.box(-1.2 + k * 0.6, top + 0.42, tz, 0.3, 0.03, 0.3, I_BLUE, ry=45, mat="glaze")
    for sx in (-1, 1):
        for sz in (-1, 1):
            _finial(b, sx * 1.78, top + 0.38, tz + sz * 0.64, 0.55)
    for k in range(17):
        b.box(-1.76 + k * 0.22, top - 0.07, tz + 0.76, 0.1, 0.08, 0.05, GOLD, mat="metal")
    # the great iwan behind
    iz = -0.95
    b.box(0, y, iz, 2.5, 4.3, 0.75, I_MUD)
    b.box(0, y + 4.3, iz, 2.66, 0.14, 0.9, I_BLUE, mat="glaze")
    merlons(b, 0, y + 4.44, iz + 0.3, 2.5, I_TURQ, size=0.12, h=0.16, stepped=True)
    panel(b, 0, y, iz + 0.39, 2.22, 4.08, I_TURQ, mat="glaze")
    panel(b, 0, y, iz + 0.41, 1.96, 3.9, I_MUD)
    for w, h, c, dz in ((1.74, 3.7, I_BLUE, 0.43), (1.42, 3.36, I_TURQ, 0.45), (1.1, 3.0, I_BLUE, 0.47),
                        (0.72, 2.2, DARK, 0.49)):
        arch(b, 0, y, iz + dz, w, h, c, pointed=0.6, steps=8, mat="glaze" if c != DARK else "paint")
    # two tiled minarets-like towers (goldasteh)
    for sx in (-1, 1):
        x = sx * 1.55
        b.box(x, y, iz, 0.55, 1.2, 0.55, I_MUD)
        b.cyl(x, y + 1.2, iz, 0.22, 4.0, I_MUD, seg=12, r_top=0.19)
        for k in range(6):
            b.cyl(x, y + 1.55 + k * 0.6, iz, 0.228 - k * 0.004, 0.2, I_TURQ if k % 2 else I_BLUE, seg=12, mat="glaze")
        b.cyl(x, y + 5.2, iz, 0.2, 0.16, I_BLUE, seg=12, r_top=0.36, mat="glaze")
        b.cyl(x, y + 5.36, iz, 0.36, 0.08, I_MUD, seg=12)
        _dome_on_drum(b, x, y + 5.44, iz, 0.2, 0.42, 0.42, I_MUD, I_TURQ, rim=I_BLUE, windows=4, bulge=0.3, seg=12)
    # the double-shelled bulbous dome
    dz = -2.05
    b.box(0, y, dz, 2.7, 2.7, 1.55, I_MUD)
    b.cyl(0, y + 2.7, dz, 0.98, 1.95, I_MUD, seg=16)
    b.cyl(0, y + 3.95, dz, 1.0, 0.55, I_BLUE, seg=16, mat="glaze")
    _window_ring(b, 0, y + 4.02, dz, 0.98, 12, 0.18, 0.4, frame=I_TURQ)
    lathe(b, 0, y + 4.65, dz, [(1.0, 0), (1.2, 0.3), (1.24, 0.68), (1.06, 1.12), (0.66, 1.52), (0.26, 1.78), (0.05, 1.98),
                               (0.0, 2.04)], I_TURQ, seg=22, mat="glaze")
    b.cyl(0, y + 4.6, dz, 1.06, 0.09, GOLD, seg=20, mat="metal")
    _finial(b, 0, y + 6.68, dz, 1.2)
    # arcaded wings
    for sx in (-1, 1):
        x = sx * 2.55
        b.box(x, y, -1.15, 1.05, 1.9, 1.7, I_MUD)
        b.box(x, y + 1.9, -1.15, 1.15, 0.1, 1.8, I_MUD2)
        for row in (0, 1):
            for px in (-0.26, 0.26):
                arch(b, x + px, y + 0.08 + row * 0.92, -0.29, 0.36, 0.74, I_TURQ if row else I_MUD2, pointed=0.6)
                arch(b, x + px, y + 0.1 + row * 0.92, -0.27, 0.24, 0.6, DARK, pointed=0.6)
    cloth(b, -2.55, y + 2.0, -1.15, col("#8c3fc0"), 0.9)
    cloth(b, 2.55, y + 2.0, -1.15, col("#8c3fc0"), 0.9)


# =========================================================================
# IRAK - the round city and its spiral tower
# =========================================================================

Q_BRICK, Q_BRICK2 = col("#c8854b"), col("#a2643a")
Q_GREEN, Q_BLUE = col("#1c9a70"), col("#2357ab")
Q_PALE = col("#e2bd85")


def irak_castle(b):
    b.cyl(0, -0.3, 0, 1.18, 0.38, DIRT, seg=20, r_top=1.14, smooth=False)
    y, r = 0.08, 0.98
    n = 16
    pts = [polar(i * 360 / n + 360 / n / 2, r) for i in range(n)]
    for i in range(n - 1):
        curtain(b, pts[i + 1], pts[i], y, 0.6, Q_BRICK, Q_BRICK2, thick=0.2, size=0.08)
    for i in range(1, 8):
        x, z = polar(i * 45, r + 0.04)
        b.cyl(x, y, z, 0.17, 0.84, Q_BRICK, seg=10, r_top=0.15)
        b.cyl(x, y + 0.56, z, 0.172, 0.06, Q_PALE, seg=10)
        b.cyl(x, y + 0.84, z, 0.19, 0.07, Q_BRICK2, seg=10)
        b.dome(x, y + 0.91, z, 0.14, 0.13, Q_PALE, seg=10, rings=4, mat="paint")
    # the gate in its blue frame
    gz = 1.0
    b.box(0, y, gz, 0.66, 1.12, 0.24, Q_BRICK)
    panel(b, 0, y, gz + 0.13, 0.56, 1.02, Q_BLUE, mat="glaze")
    arch(b, 0, y, gz + 0.15, 0.42, 0.88, Q_PALE, pointed=0.7)
    arch(b, 0, y, gz + 0.17, 0.3, 0.74, DARK, pointed=0.7)
    merlons(b, 0, y + 1.12, gz + 0.06, 0.64, Q_BRICK, size=0.1, h=0.12, stepped=True)
    # little houses ringing the palace of the green dome
    for i in range(1, 9):
        x, z = polar(i * 40, 0.66)
        b.box(x, y, z, 0.26, 0.34 + 0.06 * (i % 2), 0.22, Q_PALE if i % 2 else Q_BRICK, ry=i * 40)
    b.box(0, y, -0.08, 0.68, 0.92, 0.68, Q_PALE, taper=0.95)
    for a in (0, 90, -90, 180):
        px, pz = polar(a, 0.335)
        arch(b, px, y + 0.44, -0.08 + pz, 0.22, 0.42, Q_BLUE, ry=a, pointed=0.6)
    b.box(0, y + 0.92, -0.08, 0.76, 0.08, 0.76, Q_BRICK2)
    _dome_on_drum(b, 0, y + 1.0, -0.08, 0.38, 0.36, 0.64, Q_PALE, Q_GREEN, rim=GOLD, bulge=0.16, seg=16)
    cloth(b, 0.3, y + 1.0, -0.34, col("#e39433"), 0.85)
    for x, z in ((-1.08, 0.5), (1.1, 0.4)):
        palm(b, x, z, y=y, s=0.55)


def irak_palace(b):
    pad(b, 6.7, 6.1, Q_BRICK2)
    b.box(0, 0.08, -0.25, 6.3, 0.34, 5.3, Q_PALE, taper=0.97)
    y = 0.42
    # the spiral tower
    sx, sz = -2.05, -1.0
    b.box(sx, y, sz, 2.15, 0.34, 2.15, Q_BRICK)
    base = y + 0.34
    height, turns, steps = 5.6, 4.6, 150
    b.cyl(sx, base, sz, 0.82, height, Q_BRICK, seg=18, r_top=0.34, smooth=False)
    for i in range(steps):
        t = i / steps
        a = t * turns * 360
        radius = 0.9 - 0.52 * t
        px, pz = polar(a, radius)
        width = TAU * radius * turns / steps * 1.5
        b.box(sx + px, base + t * height - 0.12, sz + pz, width, 0.16, 0.3, Q_PALE, ry=a, jitter=0.03)
        b.box(sx + px * 1.1, base + t * height + 0.04, sz + pz * 1.1, width, 0.08, 0.06, Q_BRICK2, ry=a)
    top = base + height
    b.cyl(sx, top, sz, 0.42, 0.62, Q_PALE, seg=10, smooth=False)
    for k in range(6):
        px, pz = polar(k * 60, 0.41)
        arch(b, sx + px, top + 0.08, sz + pz, 0.14, 0.42, DARK, ry=k * 60)
    b.cyl(sx, top + 0.62, sz, 0.48, 0.08, Q_BRICK, seg=10)
    b.dome(sx, top + 0.7, sz, 0.34, 0.4, Q_GREEN, seg=12, rings=5, finial=GOLD)
    # the great vaulted front
    fz = 0.15
    cx = 0.95
    b.box(cx, y, fz, 2.1, 3.35, 0.8, Q_BRICK)
    b.box(cx, y + 3.35, fz, 2.24, 0.13, 0.92, Q_PALE)
    merlons(b, cx, y + 3.48, fz + 0.3, 2.1, Q_BRICK, size=0.13, h=0.18, stepped=True)
    panel(b, cx, y, fz + 0.41, 1.86, 3.18, Q_PALE)
    for w, h, c, dz in ((1.62, 3.02, Q_BLUE, 0.43), (1.42, 2.82, Q_PALE, 0.45), (1.2, 2.6, Q_BRICK2, 0.47),
                        (0.8, 2.0, DARK, 0.49)):
        arch(b, cx, y, fz + dz, w, h, c, pointed=0.6, steps=8)
    for side in (-1, 1):
        x = cx + side * 1.6
        b.box(x, y, fz - 0.05, 1.1, 2.3, 0.7, Q_BRICK)
        b.box(x, y + 2.3, fz - 0.05, 1.18, 0.09, 0.8, Q_PALE)
        merlons(b, x, y + 2.39, fz + 0.22, 1.1, Q_BRICK, size=0.11, h=0.15, stepped=True)
        for row in range(3):
            for k in range(3):
                arch(b, x - 0.33 + k * 0.33, y + 0.12 + row * 0.72, fz + 0.31, 0.2, 0.56, Q_PALE, pointed=0.7)
                arch(b, x - 0.33 + k * 0.33, y + 0.14 + row * 0.72, fz + 0.33, 0.11, 0.44, DARK, pointed=0.7)
    # the green dome, high over everything behind the front
    dz = -1.4
    b.box(cx, y, dz, 2.6, 3.0, 2.0, Q_PALE)
    b.box(cx, y + 3.0, dz, 2.72, 0.1, 2.12, Q_BRICK2)
    _dome_on_drum(b, cx, y + 3.1, dz, 1.12, 0.95, 1.55, Q_PALE, Q_GREEN, rim=Q_BLUE, bulge=0.18, seg=22, windows=8)
    for side in (-1, 1):
        for zz in (-0.75, 0.75):
            _dome_on_drum(b, cx + side * 1.0, y + 3.1, dz + zz, 0.24, 0.3, 0.32, Q_PALE, Q_GREEN, windows=0, seg=10)
    # a stretch of the round wall before the court
    arc = [polar(a, 3.0) for a in range(-66, 67, 12)]
    for i in range(len(arc) - 1):
        a = -66 + i * 12
        if -18 < a + 6 < 18:
            continue
        curtain(b, arc[i], arc[i + 1], y, 0.5, Q_BRICK, Q_BRICK2, thick=0.22, size=0.1)
    for a in (-66, -42, -18, 18, 42, 66):
        x, z = polar(a, 3.02)
        b.cyl(x, y, z, 0.2, 0.82, Q_BRICK, seg=10, r_top=0.17)
        b.dome(x, y + 0.82, z, 0.19, 0.18, Q_PALE, seg=10, rings=4, mat="paint")
    for x, z, s in ((-1.35, 2.05, 0.9), (-2.45, 1.35, 0.8), (2.6, 1.45, 0.9), (2.95, 0.1, 0.75)):
        palm(b, x, z, y=y, s=s)
    cloth(b, cx - 1.6, y + 2.4, fz, col("#e39433"), 0.9)
    cloth(b, cx + 1.6, y + 2.4, fz, col("#e39433"), 0.9)


# =========================================================================
# EMEVÎ - a square desert castle with round buttresses; gold dome and square towers
# =========================================================================

A_CREAM, A_CREAM2 = col("#e8d6ae"), col("#c4a878")
A_RED, A_GOLD, A_GREEN = col("#9d3b2c"), col("#e8b23a"), col("#2f8a5c")


def arap_castle(b):
    pad(b, 2.35, 2.35, col("#d8bd8c"))
    y, a = 0.08, 0.93
    for p0, p1 in (((a, -a), (a, a)), ((-a, -a), (a, -a)), ((-a, a), (-a, -a)), ((a, a), (0.4, a)),
                   ((-0.4, a), (-a, a))):
        curtain(b, p0, p1, y, 0.86, A_CREAM, A_CREAM2, thick=0.2, stepped=True, size=0.1)
    for x, z, r in ((-a, -a, 0.29), (a, -a, 0.29), (-a, a, 0.29), (a, a, 0.29), (-a, 0, 0.17), (a, 0, 0.17),
                    (0, -a, 0.17), (-0.38, a, 0.2), (0.38, a, 0.2)):
        b.cyl(x, y, z, r, 1.02, A_CREAM, seg=12)
        b.cyl(x, y + 1.02, z, r * 1.08, 0.08, A_CREAM2, seg=12)
        for k in range(4):
            px, pz = polar(k * 90, r * 0.84)
            b.box(x + px, y + 1.1, z + pz, r * 0.8, 0.07, 0.07, A_CREAM, ry=k * 90)
            b.box(x + px, y + 1.17, z + pz, r * 0.4, 0.06, 0.07, A_CREAM, ry=k * 90)
        b.cyl(x, y + 0.62, z, r * 1.03, 0.07, A_RED, seg=12)
    b.box(0, y + 0.62, a, 0.46, 0.46, 0.22, A_CREAM)
    b.box(0, y + 1.08, a, 0.54, 0.07, 0.28, A_CREAM2)
    shoe_ablaq(b, 0, y, a + 0.13, 0.42, 0.68, A_RED, A_CREAM)
    for px in (-0.12, 0.0, 0.12):
        shoe(b, px, y + 0.82, a + 0.12, 0.09, 0.19, DARK)
    # inner ranges with flat roofs and an arcade on the back wall of the court
    for x in (-0.6, 0.6):
        b.box(x, y, -0.05, 0.36, 0.56, 1.2, A_CREAM2)
        b.box(x, y + 0.56, -0.05, 0.42, 0.05, 1.26, A_CREAM)
    for k in range(3):
        shoe(b, -0.28 + k * 0.28, y, -0.8, 0.22, 0.46, DARK)
    b.box(0, y, -0.62, 0.52, 1.55, 0.4, A_CREAM)
    for px in (-0.12, 0.12):
        shoe(b, px, y + 1.14, -0.4, 0.13, 0.27, DARK)
    b.box(0, y + 1.55, -0.62, 0.62, 0.08, 0.5, A_CREAM2)
    _dome_on_drum(b, 0, y + 1.63, -0.62, 0.2, 0.14, 0.26, A_CREAM, A_GOLD, rim=A_GREEN, windows=0, seg=12, mat="metal")
    palm(b, 0.1, 0.3, y=y, s=0.62)
    cloth(b, -0.93, y + 1.2, -0.93, A_GREEN, 0.75)


def arap_palace(b):
    pad(b, 6.7, 6.1, A_CREAM2)
    b.box(0, 0.08, -0.25, 6.3, 0.34, 5.3, A_CREAM, taper=0.97)
    y = 0.42
    # gate
    gz = 2.3
    b.box(0, y, gz, 1.35, 1.75, 0.55, A_CREAM)
    b.box(0, y + 1.75, gz, 1.48, 0.1, 0.66, A_RED)
    merlons(b, 0, y + 1.85, gz + 0.22, 1.35, A_CREAM, size=0.12, h=0.17, stepped=True)
    shoe_ablaq(b, 0, y, gz + 0.3, 0.8, 1.3, A_RED, WHITE)
    for sx in (-1, 1):
        b.cyl(sx * 0.76, y, gz, 0.28, 2.05, A_CREAM, seg=12)
        b.cyl(sx * 0.76, y + 1.35, gz, 0.29, 0.1, A_RED, seg=12)
        b.dome(sx * 0.76, y + 2.05, gz, 0.3, 0.3, A_GOLD, seg=12, rings=5, mat="metal", finial=GOLD)
        # arcaded court walls
        for k in range(4):
            x = sx * (1.3 + k * 0.45)
            column(b, x - sx * 0.22, gz, 0.72, MARBLE, y=y, r=0.055, capital=A_GOLD)
            b.box(x, y + 0.72, gz, 0.46, 0.38, 0.22, A_CREAM)
            shoe(b, x, y + 0.56, gz + 0.12, 0.36, 0.38, A_RED)
            shoe(b, x, y + 0.56, gz + 0.135, 0.26, 0.3, DARK)
        column(b, sx * 2.88, gz, 0.72, MARBLE, y=y, r=0.055, capital=A_GOLD)
        b.box(sx * 1.97, y + 1.1, gz, 1.95, 0.08, 0.3, A_CREAM2)
    # the audience basilica with its three gilded gables
    cz = -0.7
    b.box(0, y, cz, 3.9, 2.15, 1.9, A_CREAM)
    for k in range(7):
        x = -1.62 + k * 0.54
        column(b, x - 0.27, cz + 1.02, 0.85, MARBLE, y=y, r=0.05, capital=A_GOLD)
        shoe(b, x, y, cz + 0.96, 0.42, 0.95, A_RED)
        shoe(b, x, y, cz + 0.975, 0.3, 0.82, DARK)
        shoe(b, x, y + 1.3, cz + 0.96, 0.3, 0.55, A_GREEN)
        shoe(b, x, y + 1.35, cz + 0.975, 0.18, 0.42, GLOW)
    column(b, 1.89, cz + 1.02, 0.85, MARBLE, y=y, r=0.05, capital=A_GOLD)
    b.box(0, y + 1.08, cz + 0.97, 3.92, 0.1, 0.08, A_RED)
    b.box(0, y + 2.15, cz, 4.04, 0.11, 2.02, A_CREAM2)
    for x, w, h in ((-1.35, 1.1, 0.62), (0.0, 1.5, 0.98), (1.35, 1.1, 0.62)):
        b.extrude([(-w / 2, 0), (w / 2, 0), (0, h)], 0.3, A_CREAM, x=x, y=y + 2.26, z=cz + 0.82)
        b.extrude([(-w / 2 * 0.74, 0.08), (w / 2 * 0.74, 0.08), (0, h * 0.82)], 0.02, A_GOLD, x=x, y=y + 2.26,
                  z=cz + 0.98, mat="metal")
        _finial(b, x, y + 2.26 + h, cz + 0.82, 0.6)
    b.hip_roof(0, y + 2.26, cz - 0.25, 3.9, 0.55, 1.45, A_GREEN, ridge=0.86, eave=0.06)
    # the golden dome on its octagon
    b.cyl(0, y + 2.26, cz - 0.4, 1.12, 1.35, A_CREAM, seg=8, smooth=False, ry=22.5)
    b.cyl(0, y + 3.25, cz - 0.4, 1.16, 0.22, A_GREEN, seg=8, smooth=False, ry=22.5, mat="glaze")
    for a in (0, 45, -45, 90, -90):
        px, pz = polar(a, 1.04)
        shoe(b, px, y + 2.62, cz - 0.4 + pz, 0.34, 0.55, GLOW, ry=a)
    _dome_on_drum(b, 0, y + 3.61, cz - 0.4, 1.02, 0.26, 1.5, A_CREAM, A_GOLD, rim=A_RED, windows=0, bulge=0.12, seg=22,
                  mat="metal")
    # the square towers of Damascus
    for sx in (-1, 1):
        x, z = sx * 2.55, -1.9
        b.box(x, y, z, 0.92, 4.5, 0.92, A_CREAM, taper=0.96)
        for h in (1.5, 3.0):
            b.box(x, y + h, z, 0.99, 0.1, 0.99, A_RED)
        slits(b, x, y + 2.1, z + 0.46, 2, 0.26, w=0.1, h=0.34)
        for px in (-0.2, 0.2):
            shoe(b, x + px, y + 3.4, z + 0.45, 0.28, 0.66, DARK)
        b.box(x, y + 4.5, z, 1.14, 0.14, 1.14, A_CREAM2)
        for a in (0, 90, 180, 270):
            px, pz = polar(a, 0.5)
            merlons(b, x + px, y + 4.64, z + pz, 1.04, A_CREAM, ry=a, size=0.11, h=0.15, stepped=True)
        b.box(x, y + 4.64, z, 0.6, 0.66, 0.6, A_CREAM)
        for a in (0, 90, -90):
            px, pz = polar(a, 0.3)
            shoe(b, x + px, y + 4.72, z + pz, 0.26, 0.48, DARK, ry=a)
        b.box(x, y + 5.3, z, 0.72, 0.09, 0.72, A_RED)
        _dome_on_drum(b, x, y + 5.39, z, 0.34, 0.14, 0.52, A_CREAM, A_GOLD, rim=A_GREEN, windows=0, seg=14, mat="metal")
        cloth(b, sx * 2.55, y + 6.1, z, A_GREEN, 0.55)
    _fountain(b, 0, y, 1.35, 0.45, A_CREAM2)
    for x, z in ((-2.3, 1.3), (-1.3, 1.45), (1.3, 1.45), (2.3, 1.3)):
        palm(b, x, z, y=y, s=0.85)


# =========================================================================
# RUS - red kremlin with green tent roofs; a terem palace of painted onion domes
# =========================================================================

R_BRICK, R_BRICK2 = col("#ac3b31"), col("#80291f")
R_GREEN, R_BLUE = col("#22724c"), col("#2668b0")


def _swallow(b, p0, p1, y):
    """The kremlin's forked merlons."""
    dx, dz = p1[0] - p0[0], p1[1] - p0[1]
    length = math.hypot(dx, dz)
    n = max(2, int(length / 0.24))
    ry = math.degrees(math.atan2(-dz, dx))
    with b.at((p0[0] + p1[0]) / 2, y, (p0[1] + p1[1]) / 2, ry):
        for i in range(n):
            x = -length / 2 + (i + 0.5) * length / n
            b.extrude([(-0.075, 0), (0.075, 0), (0.075, 0.2), (0.04, 0.2), (0, 0.11), (-0.04, 0.2), (-0.075, 0.2)],
                      0.15, R_BRICK, x=x)


def _tent_tower(b, x, z, w, h, tent_h, y):
    b.box(x, y, z, w * 1.14, h * 0.16, w * 1.14, R_BRICK2, taper=0.94)
    b.box(x, y, z, w, h, w, R_BRICK)
    b.box(x, y + h, z, w * 1.18, 0.09, w * 1.18, WHITE)
    for a in (0, 90, -90):
        px, pz = polar(a, w / 2 + 0.005)
        arch(b, x + px, y + h * 0.56, z + pz, w * 0.32, h * 0.32, WHITE, ry=a)
        arch(b, x + px * 1.03, y + h * 0.6, z + pz * 1.03, w * 0.18, h * 0.24, DARK, ry=a)
    b.cyl(x, y + h + 0.09, z, w * 0.42, h * 0.22, R_BRICK, seg=8, smooth=False, ry=22.5)
    top = y + h + 0.09 + h * 0.22
    b.cyl(x, top, z, w * 0.56, 0.06, WHITE, seg=8, smooth=False, ry=22.5)
    b.cone(x, top + 0.06, z, w * 0.52, tent_h, R_GREEN, seg=8, smooth=False, mat="glaze")
    b.ball(x, top + tent_h + 0.1, z, w * 0.1, w * 0.1, w * 0.1, GOLD, seg=8, rings=4, mat="metal")
    b.cone(x, top + tent_h + 0.14, z, w * 0.04, w * 0.38, GOLD, seg=6, mat="metal")


def _onion(b, x, y, z, r, c1, c2, drum_h, style="stripe"):
    """An onion dome in two paints: straight or twisted ribs, or gilded."""
    b.cyl(x, y, z, r * 0.72, drum_h, R_BRICK, seg=10)
    b.cyl(x, y + drum_h - 0.07, z, r * 0.84, 0.09, WHITE, seg=10)
    _window_ring(b, x, y + drum_h * 0.18, z, r * 0.7, 6, r * 0.22, drum_h * 0.55, frame=WHITE)
    y += drum_h
    profile = [(0.74, 0), (1.04, 0.28), (1.14, 0.62), (0.94, 1.0), (0.56, 1.34), (0.22, 1.64), (0.07, 1.96), (0.0, 2.1)]
    seg = 16
    for i in range(seg):
        for j in range(len(profile) - 1):
            (p0, h0), (p1, h1) = profile[j], profile[j + 1]
            twist0 = twist1 = 0.0
            if style == "twist":
                twist0, twist1 = h0 * 1.3, h1 * 1.3
            a0, a1 = i / seg * TAU + twist0, (i + 1) / seg * TAU + twist0
            b0, b1 = i / seg * TAU + twist1, (i + 1) / seg * TAU + twist1
            verts = [(x + math.cos(a0) * p0 * r, y + h0 * r, z + math.sin(a0) * p0 * r),
                     (x + math.cos(b0) * p1 * r, y + h1 * r, z + math.sin(b0) * p1 * r),
                     (x + math.cos(b1) * p1 * r, y + h1 * r, z + math.sin(b1) * p1 * r),
                     (x + math.cos(a1) * p0 * r, y + h0 * r, z + math.sin(a1) * p0 * r)]
            if style == "check":
                color = c1 if (i + j) % 2 else c2
            else:
                color = c1 if i % 2 else c2
            b.mesh(verts, [(0, 1, 2, 3)], color, "metal" if color == GOLD else "glaze", True, 0.02)
    _finial(b, x, y + 2.1 * r, z, max(0.5, r * 1.6))
    return y + 2.4 * r


def _kokoshnik(b, x, y, z, w, color, trim=WHITE, ry=0.0):
    """The keel-shaped gable."""
    half = w / 2
    pts = [(-half, 0), (half, 0), (half * 0.96, half * 0.42), (half * 0.68, half * 0.8), (half * 0.24, half * 1.0),
           (0, half * 1.34), (-half * 0.24, half * 1.0), (-half * 0.68, half * 0.8), (-half * 0.96, half * 0.42)]
    b.extrude(pts, 0.1, trim, x=x, y=y, z=z, ry=ry)
    with b.at(x, y, z, ry):
        b.extrude([(u * 0.72, v * 0.72 + 0.02) for u, v in pts], 0.02, color, z=0.06)


def rus_castle(b):
    pad(b, 2.35, 2.35, DIRT)
    y, a = 0.08, 0.92
    for p0, p1 in (((a, a), (a, -a)), ((a, -a), (-a, -a)), ((-a, -a), (-a, a)), ((-a, a), (-0.3, a)),
                   ((0.3, a), (a, a))):
        curtain(b, p0, p1, y, 0.62, R_BRICK, WHITE, thick=0.2, crenel=False)
        _swallow(b, p0, p1, y + 0.66)
    for sx in (-1, 1):
        for sz in (-1, 1):
            _tent_tower(b, sx * a, sz * a, 0.38, 0.92, 0.72, y)
    _tent_tower(b, 0, a, 0.54, 1.18, 1.0, y)
    arch(b, 0, y, a + 0.3, 0.4, 0.62, WHITE)
    arch(b, 0, y, a + 0.32, 0.28, 0.52, DARK)
    # the white chapel-like hall with its golden onion
    b.box(0, y, -0.22, 0.68, 0.98, 0.62, WHITE)
    for px in (-0.22, 0.0, 0.22):
        _kokoshnik(b, px, y + 0.98, 0.09, 0.22, R_BLUE)
        lancet(b, px, y + 0.5, 0.1, w=0.09, h=0.34)
    b.box(0, y + 0.98, -0.22, 0.6, 0.14, 0.54, R_GREEN)
    onion(b, 0, y + 1.12, -0.22, 0.25, GOLD, drum=WHITE, drum_h=0.36)


def rus_palace(b):
    pad(b, 6.7, 6.1, col("#bda98a"))
    b.box(0, 0.08, -0.2, 6.2, 0.5, 5.0, WHITE, taper=0.97)
    for k in range(13):
        arch(b, -2.88 + k * 0.48, 0.14, 2.3, 0.28, 0.34, DARK)
    y = 0.58
    stairs(b, 0, 2.98, 0, 1.0, y - 0.08, 0.68, R_BRICK, y=0.08, steps=5)
    # three tiers of the terem, each under painted roofs
    tiers = ((4.4, 1.45, 2.5, R_BRICK), (3.2, 1.15, 1.9, WHITE), (2.0, 0.95, 1.4, R_BRICK))
    base = y
    for level, (w, h, d, c) in enumerate(tiers):
        b.box(0, base, -0.35, w, h, d, c)
        b.box(0, base + h, -0.35, w + 0.16, 0.12, d + 0.16, WHITE if c != WHITE else R_GREEN)
        n = int(w / 0.5)
        for k in range(n):
            px = -w / 2 + (k + 0.5) * w / n
            lancet(b, px, base + h * 0.24, -0.35 + d / 2 + 0.01, w=0.17, h=h * 0.56)
        for k in range(n):
            px = -w / 2 + (k + 0.5) * w / n
            _kokoshnik(b, px, base + h + 0.12, -0.35 + d / 2 - 0.02, w / n * 0.9, R_GREEN if level % 2 else R_BLUE)
        base += h + 0.12
    # porch with a tent roof
    for sx in (-1, 1):
        b.box(sx * 0.55, y, 1.85, 0.2, 1.0, 0.2, WHITE)
        b.box(sx * 0.55, y, 1.15, 0.2, 1.0, 0.2, WHITE)
    b.box(0, y + 1.0, 1.5, 1.36, 0.14, 1.0, R_BRICK)
    b.hip_roof(0, y + 1.14, 1.5, 1.3, 0.95, 0.95, R_GREEN, ridge=0.0, eave=0.1)
    _finial(b, 0, y + 2.1, 1.5, 0.8)
    # the central tent tower, gold onion on top
    b.cyl(0, base, -0.35, 0.68, 0.85, WHITE, seg=8, smooth=False, ry=22.5)
    _window_ring(b, 0, base + 0.2, -0.35, 0.64, 8, 0.18, 0.46, frame=R_BRICK)
    for k in range(8):
        px, pz = polar(k * 45, 0.64)
        _kokoshnik(b, px, base + 0.85, -0.35 + pz, 0.45, R_BRICK, ry=k * 45)
    b.cone(0, base + 0.9, -0.35, 0.72, 1.75, R_GREEN, seg=8, smooth=False, mat="glaze")
    for k in range(8):
        a = math.radians(k * 45 + 22.5)
        b.limb((math.sin(a) * 0.7, base + 0.95, -0.35 + math.cos(a) * 0.7), (0, base + 2.66, -0.35), 0.03, 0.01, GOLD,
               seg=4, mat="metal")
    _onion(b, 0, base + 2.4, -0.35, 0.3, GOLD, GOLD, 0.34)
    # four painted domes around it, no two alike
    _onion(b, -1.65, y + 1.55, 0.35, 0.44, R_BLUE, WHITE, 0.95, "twist")
    _onion(b, 1.65, y + 1.55, 0.35, 0.44, R_GREEN, GOLD, 0.95, "check")
    _onion(b, -1.3, y + 2.7, -0.9, 0.5, R_BRICK, WHITE, 0.95, "stripe")
    _onion(b, 1.3, y + 2.7, -0.9, 0.5, R_GREEN, WHITE, 0.95, "twist")
    for sx in (-1, 1):
        _tent_tower(b, sx * 2.65, 1.35, 0.7, 1.7, 1.35, y)
        _tent_tower(b, sx * 2.65, -2.0, 0.66, 2.7, 1.6, y)
        cloth(b, sx * 2.65, y + 5.1, -2.0, col("#2f9fd6"), 0.55)


# =========================================================================
# LEHİSTAN - Renaissance crests and copper baroque helms over red brick
# =========================================================================

L_BRICK, L_STONE = col("#b4553a"), col("#ece2cc")
L_COPPER, L_ROOF = col("#57a487"), col("#8d352a")


def _attic(b, x, y, z, w, ry=0.0):
    """The Polish attic: a blind arcade crowned with volutes and obelisks."""
    with b.at(x, y, z, ry):
        b.box(0, 0, 0, w, 0.3, 0.1, L_STONE)
        n = max(2, int(w / 0.34))
        step = w / n
        for i in range(n):
            px = -w / 2 + (i + 0.5) * step
            arch(b, px, 0.04, 0.052, step * 0.56, 0.22, L_BRICK)
            b.extrude([(-step * 0.42, 0), (step * 0.42, 0), (step * 0.28, 0.09), (step * 0.09, 0.11), (0, 0.22),
                       (-step * 0.09, 0.11), (-step * 0.28, 0.09)], 0.09, L_STONE, x=px, y=0.3)
        for i in range(n + 1):
            px = -w / 2 + i * step
            b.box(px, 0, 0.02, 0.05, 0.34, 0.1, L_STONE)
            b.cone(px, 0.34, 0.02, 0.035, 0.22, L_STONE, seg=4, smooth=False)


def _quoins(b, x, y, z, w, h, d):
    for sx in (-1, 1):
        for sz in (-1, 1):
            for i in range(int(h / 0.16)):
                s = 0.14 if i % 2 else 0.09
                b.box(x + sx * (w / 2 - s / 2 + 0.012), y + i * 0.16, z + sz * (d / 2 - s / 2 + 0.012), s, 0.12, s, L_STONE)


def lehistan_castle(b):
    pad(b, 2.35, 2.35, DIRT)
    y, a = 0.08, 0.9
    for p0, p1 in (((a, a), (a, -a)), ((a, -a), (-a, -a)), ((-a, -a), (-a, a)), ((-a, a), (-0.34, a)),
                   ((0.34, a), (a, a))):
        curtain(b, p0, p1, y, 0.58, L_BRICK, L_STONE, size=0.1)
    for sx in (-1, 1):
        x = sx * a
        b.cyl(x, y, a, 0.29, 0.95, L_BRICK, seg=8, smooth=False, ry=22.5)
        b.cyl(x, y + 0.95, a, 0.33, 0.1, L_STONE, seg=8, smooth=False, ry=22.5)
        _window_ring(b, x, y + 0.62, a, 0.27, 8, 0.08, 0.18, frame=L_STONE)
        cupola(b, x, y + 1.05, a, 0.25, L_COPPER)
        b.box(sx * a, y, -a, 0.46, 0.9, 0.46, L_BRICK)
        _quoins(b, sx * a, y, -a, 0.46, 0.9, 0.46)
        b.hip_roof(sx * a, y + 0.9, -a, 0.5, 0.46, 0.5, L_ROOF, ridge=0.0, eave=0.06)
    b.box(0, y, a, 0.62, 0.9, 0.26, L_STONE)
    arch(b, 0, y, a + 0.14, 0.42, 0.66, L_BRICK)
    arch(b, 0, y, a + 0.16, 0.3, 0.56, DARK)
    _attic(b, 0, y + 0.9, a + 0.04, 0.66)
    # the great house
    b.box(0, y, -0.4, 1.12, 1.18, 0.72, L_BRICK)
    _quoins(b, 0, y, -0.4, 1.12, 1.18, 0.72)
    for k in range(3):
        for yy in (0.34, 0.76):
            b.box(-0.32 + k * 0.32, y + yy - 0.03, -0.035, 0.2, 0.3, 0.03, L_STONE)
            window(b, -0.32 + k * 0.32, y + yy, -0.03, w=0.11, h=0.22)
    _attic(b, 0, y + 1.18, -0.06, 1.16)
    _attic(b, -0.54, y + 1.18, -0.42, 0.66, ry=-90)
    _attic(b, 0.54, y + 1.18, -0.42, 0.66, ry=90)
    b.hip_roof(0, y + 1.2, -0.46, 1.0, 0.52, 0.56, L_ROOF, ridge=0.6, eave=0.0)
    cloth(b, 0, y + 1.6, -0.46, col("#e2557f"), 0.8)


def lehistan_palace(b):
    pad(b, 6.7, 6.1, col("#b9a789"))
    b.box(0, 0.08, -0.25, 6.3, 0.34, 5.3, L_STONE, taper=0.97)
    y = 0.42

    def arcades(x, z, w, levels, ry=0.0):
        with b.at(x, y, z, ry):
            n = max(2, int(w / 0.44))
            step = w / n
            for level in range(levels):
                base = level * 0.82
                b.box(0, base + 0.74, 0.1, w + 0.06, 0.09, 0.34, L_STONE)
                for i in range(n):
                    px = -w / 2 + (i + 0.5) * step
                    arch(b, px, base, 0.01, step * 0.72, 0.72, DARK, pointed=0.1)
                for i in range(n + 1):
                    column(b, -w / 2 + i * step, 0.2, 0.74, L_STONE, y=base, r=0.045)

    # back wing with three storeys of open galleries
    bz = -1.5
    b.box(0, y, bz - 0.25, 4.3, 2.6, 0.95, L_BRICK)
    _quoins(b, 0, y, bz - 0.25, 4.3, 2.6, 0.95)
    arcades(0, bz + 0.24, 3.9, 3)
    b.box(0, y + 2.6, bz - 0.25, 4.45, 0.11, 1.12, L_STONE)
    _attic(b, 0, y + 2.71, bz + 0.26, 4.4)
    b.hip_roof(0, y + 2.71, bz - 0.3, 4.2, 1.15, 0.9, L_ROOF, ridge=0.9, eave=0.04)
    for sx in (-1, 1):
        x = sx * 2.15
        b.box(x, y, -0.05, 0.95, 1.75, 2.0, L_BRICK)
        _quoins(b, x, y, -0.05, 0.95, 1.75, 2.0)
        arcades(x - sx * 0.49, -0.05, 1.8, 2, ry=-sx * 90)
        for yy in (0.3, 1.1):
            for px in (-0.2, 0.2):
                window(b, x + px, y + yy, 0.97, w=0.16, h=0.32, frame=L_STONE)
        b.box(x, y + 1.75, -0.05, 1.08, 0.1, 2.12, L_STONE)
        _attic(b, x, y + 1.85, 0.98, 1.06)
        b.hip_roof(x, y + 1.85, -0.1, 0.9, 0.8, 1.9, L_ROOF, ridge=0.0, eave=0.02)
    # two cathedral-like towers with copper helms
    for x, z, w, h, r in ((-2.35, -1.85, 0.98, 4.6, 0.55), (2.35, -1.85, 0.86, 3.7, 0.48)):
        b.box(x, y, z, w, h, w, L_BRICK)
        _quoins(b, x, y, z, w, h, w)
        for k in (0.5, 0.76):
            b.box(x, y + h * k, z, w + 0.08, 0.09, w + 0.08, L_STONE)
        lancet(b, x, y + h * 0.56, z + w / 2 + 0.005, w=w * 0.24, h=h * 0.16)
        clock(b, x, y + h * 0.88, z + w / 2 + 0.01, w * 0.24)
        b.box(x, y + h, z, w * 1.16, 0.13, w * 1.16, L_STONE)
        top = cupola(b, x, y + h + 0.13, z, r, L_COPPER)
        cloth(b, x, top - 0.1, z, col("#e2557f"), 0.45)
    # the golden-domed chapel
    b.box(1.15, y, 0.6, 0.95, 1.2, 0.95, L_STONE)
    for k in (-0.24, 0.24):
        arch(b, 1.15 + k, y + 0.2, 1.085, 0.26, 0.78, L_BRICK)
    b.box(1.15, y + 1.2, 0.6, 1.08, 0.12, 1.08, L_BRICK)
    b.cyl(1.15, y + 1.32, 0.6, 0.42, 0.42, L_STONE, seg=8, smooth=False, ry=22.5)
    _window_ring(b, 1.15, y + 1.4, 0.6, 0.39, 8, 0.13, 0.26, frame=L_STONE)
    cupola(b, 1.15, y + 1.74, 0.6, 0.4, GOLD)
    # gate
    gz = 2.3
    b.box(0, y, gz, 1.2, 1.35, 0.45, L_STONE)
    arch(b, 0, y, gz + 0.23, 0.72, 1.06, L_BRICK)
    arch(b, 0, y, gz + 0.25, 0.54, 0.92, DARK)
    b.box(0, y + 1.35, gz, 1.32, 0.1, 0.56, L_BRICK)
    _attic(b, 0, y + 1.45, gz + 0.1, 1.28)
    for sx in (-1, 1):
        curtain(b, (sx * 0.6, gz), (sx * 2.9, gz), y, 0.6, L_BRICK, L_STONE, thick=0.24, size=0.12)
        b.cyl(sx * 2.95, y, gz, 0.33, 1.05, L_BRICK, seg=8, smooth=False, ry=22.5)
        cupola(b, sx * 2.95, y + 1.05, gz, 0.3, L_COPPER)
    _lawn(b, -0.95, y + 0.01, 1.0, 1.1, 1.1, edge=L_STONE, flowers=18, colors=("#e2557f", "#ffffff", "#ffd23f"))
    _fountain(b, 0, y, 0.55, 0.32, L_STONE)


# =========================================================================
# ALMAN - a rock castle with a slender keep and timber framing; a fairytale palace of spires
# =========================================================================

G_STONE, G_WHITE = col("#a59b8b"), col("#e9e4d8")
G_SLATE, G_ROOF, G_ROCK = col("#33465f"), col("#a5402c"), col("#7c736a")
G_TIMBER, G_PLASTER = col("#47301d"), col("#f0e7d1")


def _timber_house(b, x, y, z, w, h, d, roof_h, ry=0.0):
    """Half-timbering under a steep red roof; the gable faces local +x."""
    with b.at(x, y, z, ry):
        b.box(0, 0, 0, w, h, d, G_PLASTER)
        for level in (0.0, h * 0.5, h - 0.05):
            b.box(0, level, 0, w + 0.02, 0.05, d + 0.02, G_TIMBER)
        n = max(3, int(w / 0.22))
        for i in range(n + 1):
            px = -w / 2 + i * w / n
            b.box(px, 0, d / 2 + 0.005, 0.045, h, 0.02, G_TIMBER)
        for i in range(n):
            px = -w / 2 + (i + 0.5) * w / n
            if i % 2:
                b.box(px, h * 0.62, d / 2 + 0.008, 0.09, h * 0.26, 0.02, GLOW, mat="glow")
            else:
                b.limb((px - w / n * 0.42, 0.05, d / 2 + 0.01), (px + w / n * 0.42, h * 0.48, d / 2 + 0.01), 0.018,
                       0.018, G_TIMBER, seg=4)
        b.gable(0, h, 0, w + 0.14, roof_h, d + 0.16, G_ROOF)
        for side in (-1, 1):
            b.extrude([(-d / 2 + 0.04, 0), (d / 2 - 0.04, 0), (0, roof_h - 0.08)], 0.03, G_PLASTER,
                      x=side * (w / 2 + 0.07), y=h, ry=90)


def _spike(b, x, y, z, r, h, roof=G_SLATE, color=G_WHITE, turrets=False):
    """Slender white round tower with a needle roof; returns the tip."""
    b.cyl(x, y, z, r, h, color, seg=12)
    b.cyl(x, y + h, z, r * 1.22, 0.11, G_STONE, seg=12)
    for k in range(8):
        px, pz = polar(k * 45, r * 1.14)
        b.box(x + px, y + h + 0.11, z + pz, r * 0.26, r * 0.34, r * 0.18, color, ry=k * 45)
    _window_ring(b, x, y + h * 0.72, z, r * 0.95, 6, r * 0.28, h * 0.11, frame=G_STONE)
    _window_ring(b, x, y + h * 0.44, z, r * 0.95, 4, r * 0.24, h * 0.09, offset=45, frame=G_STONE)
    b.cyl(x, y + h + 0.11, z, r * 0.92, r * 0.7, color, seg=12)
    base = y + h + 0.11 + r * 0.7
    b.cone(x, base, z, r * 1.16, r * 4.2, roof, seg=12, mat="glaze")
    _finial(b, x, base + r * 4.2, z, max(0.45, r * 1.6))
    if turrets:
        for a in (45, -45):
            px, pz = polar(a, r * 1.12)
            b.cyl(x + px, y + h - 0.45, z + pz, r * 0.24, 0.72, color, seg=8)
            b.cone(x + px, y + h + 0.27, z + pz, r * 0.32, r * 1.2, roof, seg=8)
    return base + r * 4.2


def alman_castle(b):
    pad(b, 2.35, 2.35, col("#8f9560"))
    _crag(b, 0, -0.05, 0.98, 0.55, G_ROCK, y=0.0, seg=11)
    y = 0.55
    b.cyl(0, y - 0.04, -0.05, 0.98, 0.07, G_STONE, seg=11, smooth=False)
    pts = [(-0.34, 0.84), (-0.82, 0.42), (-0.82, -0.55), (-0.2, -0.9), (0.66, -0.66), (0.86, 0.3), (0.34, 0.84)]
    for i in range(len(pts) - 1):
        curtain(b, pts[i], pts[i + 1], y, 0.38, G_STONE, shade(G_STONE, 0.8), thick=0.14, size=0.09)
    # stepped-gable gatehouse
    b.box(0, y, 0.84, 0.62, 0.62, 0.28, G_STONE)
    b.extrude([(-0.34, 0), (0.34, 0), (0.34, 0.12), (0.23, 0.12), (0.23, 0.26), (0.12, 0.26), (0.12, 0.42), (-0.12, 0.42),
               (-0.12, 0.26), (-0.23, 0.26), (-0.23, 0.12), (-0.34, 0.12)], 0.14, G_STONE, x=0, y=y + 0.62, z=0.9)
    arch(b, 0, y, 0.99, 0.32, 0.48, DARK)
    stairs(b, 0, 1.3, 0, 0.36, y, 0.34, G_STONE, steps=5)
    # the slender keep and the timbered hall
    b.cyl(-0.34, y, -0.34, 0.3, 1.85, G_WHITE, seg=12, r_top=0.27)
    _window_ring(b, -0.34, y + 1.05, -0.34, 0.28, 4, 0.09, 0.2, frame=G_STONE)
    b.cyl(-0.34, y + 1.85, -0.34, 0.28, 0.14, G_STONE, seg=12, r_top=0.37)
    b.cyl(-0.34, y + 1.99, -0.34, 0.37, 0.22, G_WHITE, seg=12)
    b.cone(-0.34, y + 2.21, -0.34, 0.42, 0.92, G_ROOF, seg=12, mat="glaze")
    cloth(b, -0.34, y + 3.05, -0.34, col("#4a4f5c"), 0.45)
    _timber_house(b, 0.34, y, -0.12, 0.72, 0.66, 0.62, 0.62, ry=-90)
    _timber_house(b, -0.3, y, 0.3, 0.6, 0.42, 0.34, 0.3)


def alman_palace(b):
    pad(b, 6.7, 6.0, col("#868f58"))
    _crag(b, 0, -0.55, 2.55, 1.15, G_ROCK, y=0.0, seg=15)
    for x, z, r, h in ((-2.5, 0.9, 0.55, 0.75), (2.55, 0.75, 0.6, 0.85), (-2.6, -1.5, 0.5, 0.7), (2.4, -1.7, 0.55, 0.7)):
        _crag(b, x, z, r, h, G_ROCK, y=0.0, seg=8)
    y = 1.12
    b.box(0, y - 0.1, -0.5, 4.3, 0.2, 2.9, G_STONE)
    stairs(b, 0.55, 3.0, 0, 0.85, y + 0.1, 1.75, G_STONE, steps=9)
    # the tall white palas
    b.box(0.1, y, -0.75, 2.75, 2.55, 1.25, G_WHITE)
    for row in range(3):
        for k in range(8):
            x = -1.05 + k * 0.33
            arch(b, x, y + 0.34 + row * 0.72, -0.115, 0.2, 0.46, G_STONE, pointed=0.1)
            arch(b, x, y + 0.37 + row * 0.72, -0.098, 0.12, 0.38, GLOW, pointed=0.1, mat="glow")
    b.box(0.1, y + 2.55, -0.75, 2.88, 0.1, 1.38, G_STONE)
    b.gable(0.1, y + 2.65, -0.75, 2.86, 1.35, 1.36, G_SLATE)
    for x in (-0.6, 0.8):
        b.box(x, y + 2.65, -0.18, 0.46, 0.5, 0.2, G_WHITE)
        b.extrude([(-0.27, 0), (0.27, 0), (0, 0.55)], 0.24, G_SLATE, x=x, y=y + 3.15, z=-0.18)
        window(b, x, y + 2.75, -0.075, w=0.16, h=0.3, frame=G_STONE)
    # the towers, no two of one height
    _spike(b, -1.45, -1.1, 0.5, 4.3, roof=G_SLATE, turrets=True) if False else None
    _spike(b, -1.55, y, -0.85, 0.45, 4.25, turrets=True)
    _spike(b, 1.72, y, -0.35, 0.34, 3.35)
    _spike(b, 1.55, y, -1.55, 0.28, 4.4)
    _spike(b, -0.55, y, -1.5, 0.23, 4.7)
    _spike(b, -2.05, y, 0.35, 0.26, 1.9)
    _spike(b, 0.75, y + 2.6, -1.0, 0.16, 0.9)
    # red gatehouse
    gz = 1.0
    b.box(0.55, y, gz, 1.3, 1.25, 0.6, G_ROOF)
    b.extrude([(-0.68, 0), (0.68, 0), (0.68, 0.14), (0.46, 0.14), (0.46, 0.32), (0.22, 0.32), (0.22, 0.52), (-0.22, 0.52),
               (-0.22, 0.32), (-0.46, 0.32), (-0.46, 0.14), (-0.68, 0.14)], 0.2, G_WHITE, x=0.55, y=y + 1.25, z=gz + 0.22)
    arch(b, 0.55, y, gz + 0.31, 0.66, 0.96, G_WHITE, pointed=0.2)
    arch(b, 0.55, y, gz + 0.33, 0.5, 0.84, DARK, pointed=0.2)
    for sx in (-1, 1):
        _spike(b, 0.55 + sx * 0.76, y, gz + 0.1, 0.2, 1.55)
    _timber_house(b, -1.15, y, 0.85, 1.15, 0.7, 0.6, 0.66)
    for sx in (-1, 1):
        b.cyl(sx * 2.0, y - 0.1, -1.55, 0.1, 0.4, WOOD_DARK, seg=6)
        b.cone(sx * 2.0, y + 0.1, -1.55, 0.36, 0.9, col("#2c5a3c"), seg=8, smooth=False)


# =========================================================================
# FRANSIZ - pepper-pot towers in a moat; a château forested with chimneys and dormers
# =========================================================================

F_STONE, F_TRIM = col("#ece0c4"), col("#c8b794")
F_SLATE = col("#31497a")


def _pepper(b, x, z, r, h, roof_h, y, windows=5):
    """Round tower, stone machicolation and the tall pointed slate hat; `windows` round the drum."""
    b.cyl(x, y, z, r * 1.14, h * 0.14, F_TRIM, seg=14, r_top=r)
    b.cyl(x, y, z, r, h, F_STONE, seg=14)
    b.cyl(x, y + h * 0.5, z, r * 1.04, 0.05, F_TRIM, seg=14)
    _window_ring(b, x, y + h * 0.58, z, r * 0.96, windows, r * 0.26, h * 0.18, frame=WHITE)
    b.cyl(x, y + h - 0.1, z, r * 1.02, 0.14, F_TRIM, seg=14, r_top=r * 1.22)
    b.cyl(x, y + h + 0.04, z, r * 1.22, 0.14, F_STONE, seg=14)
    for k in range(7):
        px, pz = polar(k * 360 / 7, r * 1.2)
        b.box(x + px, y + h - 0.02, z + pz, r * 0.14, 0.12, r * 0.12, DARK, ry=k * 360 / 7)
    b.cone(x, y + h + 0.18, z, r * 1.28, roof_h, F_SLATE, seg=14, mat="glaze")
    _finial(b, x, y + h + 0.18 + roof_h, z, max(0.45, r * 1.5))
    return y + h + 0.18 + roof_h


def _dormer(b, x, y, z, s=1.0, ry=0.0):
    with b.at(x, y, z, ry, s):
        b.box(0, 0, 0, 0.28, 0.3, 0.2, F_STONE)
        window(b, 0, 0.04, 0.1, w=0.12, h=0.2, frame=WHITE)
        b.extrude([(-0.19, 0), (0.19, 0), (0, 0.32)], 0.22, F_STONE, y=0.3)
        _finial(b, 0, 0.62, 0, 0.4)


def _stack(b, x, y, z, h):
    b.box(x, y, z, 0.17, h, 0.22, F_STONE)
    b.box(x, y + h * 0.66, z, 0.2, 0.05, 0.25, col("#a95a48"))
    b.box(x, y + h, z, 0.23, 0.08, 0.28, F_TRIM)


def fransa_castle(b):
    pad(b, 2.35, 2.35, col("#96a05c"))
    b.cyl(0, 0.08, 0, 1.3, 0.02, WATER, seg=22, mat="water", smooth=False)
    b.box(0, 0.02, -0.04, 1.8, 0.16, 1.72, F_TRIM)
    y, a = 0.18, 0.74
    for p0, p1 in (((a, 0.7), (a, -a)), ((a, -a), (-a, -a)), ((-a, -a), (-a, 0.7)), ((-a, 0.7), (-0.26, 0.7)),
                   ((0.26, 0.7), (a, 0.7))):
        curtain(b, p0, p1, y, 0.6, F_STONE, F_TRIM, size=0.09)
    _pepper(b, -a, -a, 0.26, 1.15, 0.95, y, windows=3)
    _pepper(b, a, -a, 0.26, 1.15, 0.95, y, windows=3)
    _pepper(b, -a, 0.7, 0.22, 0.9, 0.78, y, windows=3)
    _pepper(b, a, 0.7, 0.22, 0.9, 0.78, y, windows=3)
    for sx in (-1, 1):
        _pepper(b, sx * 0.27, 0.74, 0.14, 0.9, 0.55, y, windows=0)
    arch(b, 0, y, 0.79, 0.3, 0.5, DARK)
    b.box(0, y + 0.55, 0.72, 0.34, 0.24, 0.16, F_STONE)
    b.box(0, 0.12, 1.1, 0.36, 0.05, 0.62, WOOD)
    for sx in (-1, 1):
        b.limb((sx * 0.16, y + 0.56, 0.78), (sx * 0.17, 0.17, 1.34), 0.01, 0.01, col("#565a60"), seg=4, mat="metal")
    b.box(0, y, -0.34, 0.92, 0.9, 0.52, F_STONE)
    for k in range(3):
        window(b, -0.28 + k * 0.28, y + 0.46, -0.075, w=0.13, h=0.26, frame=WHITE)
    b.hip_roof(0, y + 0.9, -0.34, 0.94, 0.66, 0.54, F_SLATE, ridge=0.68, eave=0.05)
    _dormer(b, 0, y + 0.92, -0.12, 0.66)
    for sx in (-1, 1):
        _stack(b, sx * 0.34, y + 1.1, -0.38, 0.55)
    cloth(b, 0, y + 1.5, -0.34, col("#3b4fd1"), 0.7)


def fransa_palace(b):
    pad(b, 6.7, 6.1, col("#9aa45e"))
    b.box(0, 0.09, 0, 6.6, 0.02, 6.0, WATER, mat="water")
    b.box(0, 0.06, -0.3, 5.8, 0.34, 4.6, F_TRIM, taper=0.98)
    y = 0.4
    b.box(0, 0.3, 2.45, 0.9, 0.1, 1.2, F_STONE)
    # parterres
    for sx in (-1, 1):
        _lawn(b, sx * 1.15, y + 0.01, 1.35, 1.5, 0.85, edge=F_STONE, flowers=20, colors=("#3b4fd1", "#ffffff", "#e0394f"))
        for px in (0.35, 1.95):
            b.cone(sx * px, y + 0.06, 1.35, 0.14, 0.5, col("#2c6a3a"), seg=8, smooth=False)
    # main block
    cz = -0.85
    b.box(0, y, cz, 3.5, 2.3, 1.9, F_STONE)
    for level in (0.76, 1.52, 2.3):
        b.box(0, y + level, cz, 3.62, 0.09, 2.02, F_TRIM)
    for row in range(3):
        for k in range(8):
            x = -1.47 + k * 0.42
            window(b, x, y + 0.2 + row * 0.76, cz + 0.96, w=0.18, h=0.38, frame=WHITE)
    for k in range(9):
        b.box(-1.68 + k * 0.42, y, cz + 0.97, 0.07, 2.3, 0.06, F_TRIM)
    door(b, 0, y, cz + 0.99, w=0.44, h=0.66, frame=F_TRIM)
    b.hip_roof(0, y + 2.39, cz, 3.45, 1.45, 1.85, F_SLATE, ridge=0.72, eave=0.02)
    for x in (-1.15, -0.45, 0.45, 1.15):
        _dormer(b, x, y + 2.39, cz + 0.86, 1.1 if abs(x) < 0.6 else 0.9)
    for x, z, h in ((-1.45, -1.2, 1.9), (-0.85, -0.55, 1.6), (0.85, -0.55, 1.6), (1.45, -1.2, 1.9), (-0.55, -1.35, 2.1),
                    (0.55, -1.35, 2.1)):
        _stack(b, x, y + 2.6, z, h)
    # four huge corner towers
    for sx in (-1, 1):
        _pepper(b, sx * 2.05, cz + 0.85, 0.6, 2.55, 2.0, y)
        _pepper(b, sx * 2.05, cz - 0.95, 0.66, 3.0, 2.3, y)
    # the central lantern
    b.cyl(0, y + 2.4, cz, 0.6, 2.0, F_STONE, seg=8, smooth=False, ry=22.5)
    for a in (0, 45, -45, 90, -90):
        px, pz = polar(a, 0.56)
        arch(b, px, y + 3.2, cz + pz, 0.26, 0.92, GLOW, ry=a, mat="glow", pointed=0.1)
    b.cyl(0, y + 4.4, cz, 0.72, 0.12, F_TRIM, seg=8, smooth=False, ry=22.5)
    for k in range(8):
        px, pz = polar(k * 45 + 22.5, 0.68)
        _finial(b, px, y + 4.55, cz + pz, 0.55)
    b.cone(0, y + 4.52, cz, 0.62, 0.75, F_SLATE, seg=8, smooth=False, mat="glaze")
    b.cyl(0, y + 5.0, cz, 0.24, 0.65, F_STONE, seg=8)
    _window_ring(b, 0, y + 5.1, cz, 0.22, 6, 0.09, 0.38)
    b.cone(0, y + 5.65, cz, 0.32, 1.2, F_SLATE, seg=8, smooth=False, mat="glaze")
    _finial(b, 0, y + 6.88, cz, 1.0)
    for sx in (-1, 1):
        cloth(b, sx * 2.05, y + 5.55, cz - 0.95, col("#3b4fd1"), 0.5)


# =========================================================================
# İNGİLİZ - a white square keep with four turrets; a Gothic hall, round tower and clock tower
# =========================================================================

E_STONE, E_TRIM = col("#dcd5c2"), col("#b4ab95")
E_HONEY, E_LEAD = col("#c8ab78"), col("#63707d")


def _turret(b, x, z, w, h, y, color=E_STONE, cap=True):
    b.box(x, y, z, w, h, w, color)
    b.box(x, y + h, z, w * 1.2, 0.09, w * 1.2, E_TRIM)
    for a in (0, 90, 180, 270):
        px, pz = polar(a, w * 0.5)
        merlons(b, x + px, y + h + 0.09, z + pz, w * 1.16, color, ry=a, n=3, size=w * 0.22, h=w * 0.32)
    if cap:
        lathe(b, x, y + h + 0.09, z, [(w * 0.42, 0), (w * 0.46, w * 0.25), (w * 0.3, w * 0.55), (w * 0.07, w * 0.8),
                                      (0, w * 0.86)], E_LEAD, seg=10)
        b.cyl(x, y + h + 0.09 + w * 0.8, z, 0.012, w * 0.8, col("#8a8f96"), seg=5, mat="metal")
        b.extrude([(0, 0), (w * 0.55, w * 0.12), (0, w * 0.24)], 0.015, GOLD, x=x, y=y + h + 0.09 + w * 1.3, z=z,
                  mat="metal")


def ingiliz_castle(b):
    pad(b, 2.35, 2.35, col("#8f9c5a"))
    y, a = 0.08, 0.95
    for p0, p1 in (((a, a), (a, -a)), ((a, -a), (-a, -a)), ((-a, -a), (-a, a)), ((-a, a), (-0.3, a)),
                   ((0.3, a), (a, a))):
        curtain(b, p0, p1, y, 0.46, E_HONEY, E_TRIM, thick=0.19, size=0.11)
    for sx in (-1, 1):
        for sz in (-1, 1):
            _turret(b, sx * a, sz * a, 0.33, 0.66, y, color=E_HONEY, cap=False)
        _turret(b, sx * 0.3, a, 0.24, 0.78, y, color=E_HONEY, cap=False)
    arch(b, 0, y, a + 0.06, 0.32, 0.5, DARK, pointed=0.2)
    b.box(0, y + 0.52, a, 0.36, 0.14, 0.14, E_HONEY)
    # the great keep
    cz = -0.14
    b.box(0, y, cz, 1.32, 0.26, 1.18, E_TRIM, taper=0.95)
    b.box(0, y, cz, 1.16, 1.72, 1.02, E_STONE)
    for k in (-0.3, 0.0, 0.3):
        b.box(k, y, cz + 0.52, 0.09, 1.72, 0.05, E_TRIM)
    for yy in (0.62, 1.16):
        for k in (-0.15, 0.15):
            arch(b, k, y + yy, cz + 0.515, 0.13, 0.3, DARK, pointed=0.1)
    b.box(0, y + 1.72, cz, 1.26, 0.09, 1.12, E_TRIM)
    for side in (-1, 1):
        merlons(b, 0, y + 1.81, cz + side * 0.5, 0.8, E_STONE, size=0.13, h=0.16)
        merlons(b, side * 0.57, y + 1.81, cz, 0.7, E_STONE, ry=90, size=0.13, h=0.16)
        for sz in (-1, 1):
            _turret(b, side * 0.56, cz + sz * 0.49, 0.3, 2.22, y)
    _banner(b, 0, y + 0.82, cz + 0.57, 0.34, 0.74, col("#b5322c"))
    cloth(b, 0, y + 1.8, cz, col("#14a39a"), 0.95)


def ingiliz_palace(b):
    pad(b, 6.7, 6.1, col("#8f9c5a"))
    b.box(0, 0.08, -0.25, 6.3, 0.34, 5.3, E_TRIM, taper=0.97)
    y = 0.42
    # the round tower on its mound
    mx, mz = -2.05, -1.0
    b.cyl(mx, y, mz, 1.3, 0.85, col("#6f8f42"), seg=20, r_top=0.98, smooth=False, jitter=0.1)
    b.cyl(mx, y + 0.85, mz, 0.95, 2.6, E_STONE, seg=18)
    for k in range(12):
        px, pz = polar(k * 30, 0.95)
        b.box(mx + px, y + 0.85, mz + pz, 0.16, 2.6, 0.09, E_TRIM, ry=k * 30)
    _window_ring(b, mx, y + 1.5, mz, 0.93, 8, 0.15, 0.36, offset=15, frame=E_TRIM)
    _window_ring(b, mx, y + 2.5, mz, 0.93, 8, 0.15, 0.36, offset=15, frame=E_TRIM)
    b.cyl(mx, y + 3.45, mz, 1.06, 0.18, E_TRIM, seg=18)
    for k in range(14):
        px, pz = polar(k * 360 / 14, 0.98)
        b.box(mx + px, y + 3.63, mz + pz, 0.24, 0.28, 0.14, E_STONE, ry=k * 360 / 14)
    cloth(b, mx, y + 3.6, mz, col("#14a39a"), 1.35)
    # the Gothic great hall
    nave(b, 0.45, -0.85, 2.6, 1.9, 1.25, E_HONEY, E_LEAD, 1.25, windows=6, y=y)
    for k in range(7):
        x = 0.45 - 1.3 + k * 2.6 / 6
        spire(b, x, y + 1.99, -0.22, 0.07, 0.52, E_HONEY, seg=4, finial=False)
    nave(b, 0.45, -2.15, 2.4, 2.5, 0.8, E_STONE, E_LEAD, 0.95, windows=5, buttress=False, y=y)
    # the clock tower
    church_tower(b, 2.45, -1.1, 1.0, 4.7, E_HONEY, E_LEAD, 1.75, clocked=True, y=y)
    clock(b, 2.45, y + 4.7 * 0.54, -0.6, 0.36)
    for a in (-90, 90):
        px, pz = polar(a, 0.5)
        clock(b, 2.45 + px, y + 4.7 * 0.54, -1.1 + pz, 0.34, ry=a)
    # gatehouse with twin turrets
    gz = 2.3
    b.box(0, y, gz, 0.95, 1.45, 0.55, E_HONEY)
    arch(b, 0, y, gz + 0.29, 0.62, 0.98, E_TRIM, pointed=0.3)
    arch(b, 0, y, gz + 0.31, 0.48, 0.86, DARK, pointed=0.3)
    merlons(b, 0, y + 1.45, gz + 0.22, 0.95, E_HONEY, size=0.12, h=0.17)
    _banner(b, 0, y + 1.04, gz + 0.3, 0.3, 0.42, col("#b5322c"))
    for sx in (-1, 1):
        _turret(b, sx * 0.68, gz, 0.48, 2.05, y, color=E_HONEY)
        for yy in (0.5, 1.2):
            arch(b, sx * 0.68, y + yy, gz + 0.245, 0.12, 0.36, DARK)
        curtain(b, (sx * 0.9, gz), (sx * 2.75, gz), y, 0.6, E_HONEY, E_TRIM, thick=0.24, size=0.13)
        _turret(b, sx * 2.9, gz, 0.46, 1.1, y, color=E_HONEY, cap=False)
    for sx in (-1, 1):
        _lawn(b, sx * 1.35, y + 0.01, 1.15, 1.7, 1.25, edge=E_STONE, flowers=10, colors=("#e0394f", "#ffffff"))
        _tree(b, sx * 1.35, y + 0.05, 1.15, 1.05, col("#3f7a2e"))


# =========================================================================
# troops: the kit of each people (the tinted body is added by the game)
# =========================================================================

def _boots(b, color=BOOT):
    for side in (-1, 1):
        b.box(side * 0.048, 0, 0.0, 0.06, 0.15, 0.07, color)


def _head(b, y=0.0, z=0.0):
    b.ball(0, y + 0.425, z, 0.066, 0.07, 0.066, SKIN, seg=8, rings=6)


def _mustache(b, color, y=0.0):
    for side in (-1, 1):
        b.box(side * 0.025, y + 0.39, 0.063, 0.04, 0.016, 0.012, color)


def _skirt(b, color, hem=None, y=0.0, low=0.03, r=0.13):
    """A long coat under the belt."""
    b.cyl(0, y + low, 0, r, 0.19 - low, color, seg=9, r_top=0.098)
    if hem:
        b.cyl(0, y + low, 0, r * 1.02, 0.022, hem, seg=9)


def _sash(b, color, y=0.0):
    b.cyl(0, y + 0.165, 0, 0.11, 0.042, color, seg=9)


def _round_shield(b, color, boss=GOLD, r=0.115, y=0.0, x=-0.155, rim=None, studs=0):
    b.limb((x, y + 0.23, 0.085), (x, y + 0.23, 0.105), r, r, color, seg=14)
    if rim:
        for k in range(14):
            a = k / 14 * TAU
            b.ball(x + math.cos(a) * r * 0.9, y + 0.23 + math.sin(a) * r * 0.9, 0.108, 0.013, 0.013, 0.008, rim, seg=5,
                   rings=3, mat="metal")
    b.ball(x, y + 0.23, 0.11, r * 0.28, r * 0.28, r * 0.2, boss, seg=8, rings=5, mat="metal")
    for k in range(studs):
        a = k / studs * TAU + TAU / 8
        b.ball(x + math.cos(a) * r * 0.55, y + 0.23 + math.sin(a) * r * 0.55, 0.11, 0.018, 0.018, 0.012, boss, seg=6,
               rings=4, mat="metal")


def _shape_shield(b, pts, color, x=-0.155, y=0.0, z=0.1):
    b.extrude(pts, 0.025, color, x=x, y=y + 0.22, z=z)


HEATER = [(-0.095, 0.11), (0.095, 0.11), (0.095, 0.0), (0.06, -0.08), (0.0, -0.14), (-0.06, -0.08), (-0.095, 0.0)]
DROP = [(-0.02, -0.19), (0.02, -0.19), (0.085, -0.03), (0.095, 0.06), (0.065, 0.12), (0.0, 0.14), (-0.065, 0.12),
        (-0.095, 0.06), (-0.085, -0.03)]


def _oval(w, h, n=8):
    """A pointed oval, half-width w and half-height h."""
    right = [(w * math.sin(math.pi * i / n), -h * math.cos(math.pi * i / n)) for i in range(n + 1)]
    return right + [(-u, v) for u, v in reversed(right[1:-1])]


def _blade(b, curve, length=0.36, color=BLADE, width=0.02, y=0.0, hilt=GOLD):
    """A sword in the right hand; `curve` bends it back the way a sabre or scimitar runs."""
    x, hy, z = HAND[0], HAND[1] + y, HAND[2]
    pts = []
    for i in range(6):
        t = i / 5
        pts.append((x + 0.045 * t, hy + length * t, z + 0.06 * t + curve * math.sin(t * math.pi * 0.62) * 0.22
                    - curve * 0.16 * t * t))
    for i in range(5):
        w = width * (1.0 + (0.5 if curve and i >= 3 else 0.0)) * (1 - i * 0.09)
        b.limb(pts[i], pts[i + 1], w, w * (0.9 if i < 4 else 0.2), color, seg=4, mat="metal")
    b.limb((x - 0.045, hy + 0.012, z), (x + 0.055, hy + 0.02, z + 0.012), 0.013, 0.013, hilt, seg=5, mat="metal")


def _bow(b, color, height=0.45, recurve=True, y=0.0, x=-0.145):
    base = y + 0.04
    if recurve:
        shape = [(0.0, -0.02), (0.08, 0.06), (0.25, 0.17), (0.42, 0.12), (0.5, 0.11), (0.58, 0.12), (0.75, 0.17),
                 (0.92, 0.06), (1.0, -0.02)]
    else:
        shape = [(0.0, 0.0), (0.15, 0.09), (0.33, 0.14), (0.5, 0.155), (0.67, 0.14), (0.85, 0.09), (1.0, 0.0)]
    arc = [(x, base + t * height, d * 0.9 + 0.03) for t, d in shape]
    for i in range(len(arc) - 1):
        b.limb(arc[i], arc[i + 1], 0.014, 0.014, color, seg=4)
    b.limb(arc[0], arc[-1], 0.003, 0.003, WHITE, seg=3)


def _quiver(b, color=LEATHER, fletch=col("#c8443a"), y=-0.07):
    b.limb((0.05, y + 0.16, -0.12), (-0.05, y + 0.4, -0.13), 0.04, 0.045, color, seg=7)
    for i in range(4):
        x = -0.065 + i * 0.017
        b.limb((x, y + 0.4, -0.13), (x - 0.035, y + 0.5, -0.135), 0.004, 0.004, WOOD, seg=3)
        b.cone(x - 0.035, y + 0.49, -0.135, 0.015, 0.04, fletch, seg=4)


def _lance(b, pennant=None, pennant2=None, length=0.95, y=0.0, x=0.15, tip=BLADE, shaft=WOOD):
    foot = (x, y + 0.02, 0.17)
    head = (x, y + length, -0.03)
    b.limb(foot, head, 0.012, 0.012, shaft, seg=5)
    b.cone(head[0], head[1], head[2], 0.028, 0.11, tip, seg=4, mat="metal")
    if pennant:
        top = y + length - 0.06
        b.extrude([(0, 0), (0.24, 0.02), (0.15, 0.06), (0.24, 0.11), (0, 0.13)], 0.012, pennant, x=x, y=top - 0.11,
                  z=-0.02, ry=90)
    if pennant2:
        b.extrude([(0, 0), (0.22, 0.02), (0.15, 0.055), (0, 0.06)], 0.015, pennant2, x=x, y=y + length - 0.17, z=-0.02,
                  ry=90)


def _aventail(b, y=0.0, color=IRON):
    """Mail hanging from the helmet round the back and sides; the face stays open."""
    for k in range(9):
        deg = 70 + k * 27.5
        px, pz = polar(deg, 0.082)
        b.box(px, y + 0.35, pz - 0.008, 0.044, 0.118, 0.016, color, ry=deg, taper=0.86, mat="metal")
    b.box(0, y + 0.328, 0.07, 0.11, 0.04, 0.016, color, mat="metal")


def _turban(b, color, y=0.0, r=0.094, tail=False, stripe=None):
    b.ball(0, y + 0.478, -0.004, r, r * 0.62, r, color, seg=10, rings=6)
    b.ball(0, y + 0.515, -0.012, r * 0.66, r * 0.4, r * 0.66, color, seg=8, rings=5)
    if stripe:
        for k in range(8):
            deg = k * 45
            px, pz = polar(deg, r * 0.93)
            b.box(px, y + (0.466 if k % 2 else 0.49), pz - 0.004, 0.028, 0.022, 0.014, stripe, ry=deg)
    if tail:
        b.limb((0.03, y + 0.47, -0.08), (0.055, y + 0.28, -0.14), 0.035, 0.016, color, seg=5)


def turk_foot(b):
    """Janissary: the tall white felt cap with its hanging flap, kilij and round shield."""
    _boots(b, col("#b23a2e"))
    _head(b)
    _mustache(b, col("#2a1c12"))
    b.cyl(0, 0.465, 0, 0.07, 0.03, GOLD, seg=10, mat="metal")
    b.cyl(0, 0.49, 0, 0.058, 0.2, WHITE, seg=10, r_top=0.07)
    b.limb((0, 0.675, -0.005), (-0.09, 0.71, -0.07), 0.064, 0.05, WHITE, seg=8)
    b.limb((-0.09, 0.71, -0.07), (-0.165, 0.52, -0.09), 0.05, 0.028, WHITE, seg=8)
    b.box(0, 0.51, 0.063, 0.022, 0.09, 0.012, GOLD, mat="metal")
    _skirt(b, T_RED, GOLD, low=0.08)
    _sash(b, T_CREAM)
    for k, (rr, c) in enumerate(((0.122, T_RED), (0.094, GOLD), (0.076, T_RED), (0.048, GOLD), (0.032, T_RED))):
        b.limb((-0.158, 0.23, 0.086 + k * 0.006), (-0.158, 0.23, 0.098 + k * 0.006), rr, rr, c, seg=16)
    b.ball(-0.158, 0.23, 0.126, 0.02, 0.02, 0.018, GOLD, seg=8, rings=5, mat="metal")
    _blade(b, 1.0)


def turk_archer(b):
    """Turban wound round a red cap, the short recurved bow."""
    _boots(b, col("#d9a441"))
    _head(b)
    _mustache(b, col("#2a1c12"))
    b.cone(0, 0.49, 0, 0.062, 0.15, T_RED, seg=8, smooth=False)
    _turban(b, WHITE, r=0.092)
    _skirt(b, T_TILE, GOLD, low=0.07)
    _sash(b, T_RED)
    _bow(b, col("#5a3320"), height=0.4)
    _quiver(b, T_RED, WHITE)


def turk_horse(b):
    """Sipahi: spiked conical helmet, mail, and the lance with a red horse-tail."""
    _horse(b, col("#7a4a26"))
    b.box(0, 0.5, -0.02, 0.29, 0.06, 0.3, T_RED)
    b.box(0, 0.49, -0.02, 0.3, 0.014, 0.31, GOLD, mat="metal")
    for side in (-1, 1):
        b.limb((side * 0.09, 0.58, 0), (side * 0.16, 0.36, 0.08), 0.037, 0.03, T_RED, seg=6)
    _head(b, 0.42)
    _aventail(b, 0.42)
    b.dome(0, 0.865, 0, 0.076, 0.07, STEEL, seg=10, rings=4, mat="metal")
    b.cone(0, 0.92, 0, 0.042, 0.13, STEEL, seg=8, mat="metal")
    b.cyl(0, 0.86, 0, 0.08, 0.02, GOLD, seg=10, mat="metal")
    _round_shield(b, col("#8e8a6a"), r=0.1, y=0.45, x=-0.17)
    _lance(b, length=1.34, y=0.02)
    for k in range(7):
        a = k / 7 * TAU
        b.limb((0.15, 1.24, -0.012), (0.15 + math.sin(a) * 0.055, 1.07, -0.012 + math.cos(a) * 0.055), 0.022, 0.006,
               T_RED, seg=4)
    b.ball(0.15, 1.27, -0.014, 0.03, 0.03, 0.03, GOLD, seg=7, rings=5, mat="metal")


def _baggy(b, color, y=0.0):
    """Wide şalwar trousers, tight at the ankle."""
    for side in (-1, 1):
        b.ball(side * 0.062, y + 0.105, 0, 0.064, 0.082, 0.066, color, seg=8, rings=6)
        b.box(side * 0.055, y, 0.01, 0.055, 0.05, 0.085, col("#e3d7bd"))


def _pushi(b, y=0.0):
    """The wound headcloth with its checks and fringe."""
    cloth_c = col("#27262a")
    _turban(b, cloth_c, y=y, r=0.102, stripe=WHITE)
    for i, (x, drop) in enumerate(((-0.085, 0.13), (-0.066, 0.17), (0.085, 0.09))):
        b.limb((x, y + 0.47, -0.03), (x * 1.3, y + 0.47 - drop, -0.02), 0.014, 0.005, WHITE if i % 2 else cloth_c, seg=4)


def kurd_foot(b):
    """Mountain warrior: fringed headcloth, baggy trousers, wide sash with a curved dagger."""
    _baggy(b, col("#5d5647"))
    _head(b)
    _mustache(b, col("#1c130c"))
    _pushi(b)
    for k, c in enumerate(("#f0c030", "#c23b35")):
        b.cyl(0, 0.14 + k * 0.035, 0, 0.115, 0.037, col(c), seg=9)
    b.limb((-0.02, 0.19, 0.11), (0.03, 0.17, 0.12), 0.018, 0.018, BRONZE, seg=5, mat="metal")
    b.limb((0.03, 0.17, 0.12), (0.065, 0.13, 0.12), 0.015, 0.012, col("#e8dfc8"), seg=4)
    b.limb((0.065, 0.13, 0.12), (0.066, 0.09, 0.118), 0.012, 0.003, col("#e8dfc8"), seg=4)
    _round_shield(b, col("#6e4a2b"), boss=BRONZE, r=0.09, studs=4)
    _blade(b, 0.7, length=0.33)


def kurd_archer(b):
    """Open dark vest over the tunic, long bow of the hills."""
    _baggy(b, col("#7a6a48"))
    _head(b)
    _mustache(b, col("#1c130c"))
    _pushi(b)
    _sash(b, col("#c23b35"))
    for side in (-1, 1):
        b.box(side * 0.064, 0.18, 0.07, 0.055, 0.17, 0.035, col("#3b2a1c"))
    b.box(0, 0.19, -0.082, 0.17, 0.16, 0.025, col("#3b2a1c"))
    _bow(b, col("#4a2f1b"), height=0.52, recurve=False)
    _quiver(b, col("#3b2a1c"), K_GREEN)


def kurd_horse(b):
    """Rider on a black horse, fringed blanket, green-pennoned spear."""
    _horse(b, col("#2e2823"))
    b.box(0, 0.5, -0.02, 0.29, 0.065, 0.34, col("#c23b35"))
    for k in range(9):
        for side in (-1, 1):
            b.box(side * 0.146, 0.455, -0.17 + k * 0.0375, 0.008, 0.05, 0.014, col("#f0c030") if k % 2 else K_GREEN)
    for side in (-1, 1):
        b.ball(side * 0.11, 0.53, 0.04, 0.062, 0.09, 0.07, col("#5d5647"), seg=8, rings=6)
        b.limb((side * 0.13, 0.48, 0.05), (side * 0.16, 0.35, 0.08), 0.032, 0.028, col("#e3d7bd"), seg=6)
    _head(b, 0.42)
    _mustache(b, col("#1c130c"), 0.42)
    _pushi(b, 0.42)
    _round_shield(b, col("#6e4a2b"), boss=BRONZE, r=0.09, y=0.45, x=-0.17, rim=BRONZE)
    _lance(b, K_GREEN, col("#f0c030"), length=1.3, y=0.02)


def _haydari(b, y=0.0):
    """The tall red Safavid cap wound with a white turban."""
    _turban(b, WHITE, y=y, r=0.098)
    b.cyl(0, y + 0.53, -0.01, 0.038, 0.13, col("#c42b2b"), seg=8, r_top=0.024, smooth=False)
    b.cyl(0, y + 0.66, -0.01, 0.024, 0.07, col("#c42b2b"), seg=8, r_top=0.008, smooth=False)
    b.ball(0, y + 0.74, -0.01, 0.014, 0.014, 0.014, GOLD, seg=6, rings=4, mat="metal")


def _four_mirrors(b, y=0.0):
    """Char-aina: the Persian cuirass of polished plates."""
    b.cyl(0, y + 0.2, 0, 0.101, 0.115, STEEL, seg=8, r_top=0.092, smooth=False, mat="metal")
    b.limb((0, y + 0.258, 0.092), (0, y + 0.258, 0.108), 0.047, 0.047, GOLD, seg=12, mat="metal")


def iran_foot(b):
    """The red-capped guard: scale cuirass, deep curved shamshir, shield of four bosses."""
    _boots(b, col("#6a2f8f"))
    _head(b)
    _mustache(b, col("#20140c"))
    _haydari(b)
    _skirt(b, I_BLUE, GOLD, low=0.06)
    _four_mirrors(b)
    _sash(b, col("#c42b2b"))
    _round_shield(b, I_TURQ, boss=GOLD, r=0.112)
    for dx in (-1, 1):
        for dy in (-1, 1):
            b.ball(-0.155 + dx * 0.052, 0.23 + dy * 0.052, 0.108, 0.033, 0.033, 0.02, GOLD, seg=8, rings=5, mat="metal")
    _blade(b, 1.6, length=0.34)


def iran_archer(b):
    """Striped turban with an egret plume, long robe, great recurved bow."""
    _boots(b, col("#c9962f"))
    _head(b)
    _mustache(b, col("#20140c"))
    _turban(b, col("#8c3fc0"), r=0.098, stripe=GOLD)
    b.limb((0, 0.53, 0.07), (0.015, 0.68, 0.05), 0.012, 0.004, WHITE, seg=4)
    b.ball(0, 0.515, 0.088, 0.018, 0.022, 0.012, GOLD, seg=6, rings=4, mat="metal")
    _skirt(b, col("#b5482f"), GOLD, low=0.02, r=0.138)
    _sash(b, I_TURQ)
    _bow(b, col("#7a3a20"), height=0.48)
    _quiver(b, I_BLUE, WHITE)


def iran_horse(b):
    """Armoured rider: gilded helmet with two plumes on a horse in turquoise barding."""
    _horse(b, col("#5b3a22"))
    b.ball(0, 0.445, -0.01, 0.148, 0.135, 0.28, I_TURQ, seg=12, rings=8)
    b.box(0, 0.24, -0.02, 0.285, 0.2, 0.45, I_BLUE, taper=0.9)
    b.box(0, 0.235, -0.02, 0.29, 0.028, 0.46, GOLD, mat="metal")
    b.limb((0, 0.5, 0.21), (0, 0.66, 0.33), 0.092, 0.062, I_TURQ, seg=8)
    b.box(0, 0.64, 0.42, 0.06, 0.07, 0.11, GOLD, mat="metal")
    for side in (-1, 1):
        b.limb((side * 0.1, 0.59, 0), (side * 0.175, 0.36, 0.09), 0.04, 0.03, STEEL, seg=6, mat="metal")
    _head(b, 0.42)
    _aventail(b, 0.42)
    b.dome(0, 0.868, 0, 0.082, 0.1, GOLD, seg=12, rings=5, mat="metal")
    b.cone(0, 0.955, 0, 0.018, 0.1, GOLD, seg=6, mat="metal")
    for side in (-1, 1):
        b.limb((side * 0.045, 0.93, 0.045), (side * 0.085, 1.08, 0.0), 0.02, 0.006, WHITE, seg=5)
    _round_shield(b, col("#2a2a32"), r=0.095, y=0.45, x=-0.172, studs=4)
    _lance(b, col("#8c3fc0"), GOLD, length=1.3, y=0.02)


def irak_foot(b):
    """Abbasid guard: the tall tapering cap, indigo coat, mace and starred shield."""
    indigo = col("#27376e")
    _boots(b)
    _head(b)
    b.ball(0, 0.37, 0.035, 0.048, 0.055, 0.035, col("#2a1c12"), seg=8, rings=5)
    b.cyl(0, 0.49, 0, 0.066, 0.22, indigo, seg=10, r_top=0.022)
    b.ball(0, 0.715, 0, 0.022, 0.022, 0.022, GOLD, seg=6, rings=4, mat="metal")
    _turban(b, col("#e3b447"), r=0.09, tail=True)
    _skirt(b, indigo, GOLD, low=0.02, r=0.135)
    _sash(b, col("#e3b447"))
    _shape_shield(b, _oval(0.098, 0.175), GOLD, x=-0.16, z=0.08)
    _shape_shield(b, _oval(0.08, 0.153), indigo, x=-0.16, z=0.092)
    b.ball(-0.16, 0.22, 0.122, 0.022, 0.022, 0.018, GOLD, seg=8, rings=5, mat="metal")
    for k in range(2):
        pts = [(math.sin(math.radians(k * 45 + i * 90)) * 0.072, math.cos(math.radians(k * 45 + i * 90)) * 0.072)
               for i in range(4)]
        b.extrude(pts, 0.008, GOLD, x=-0.16, y=0.22, z=0.11, mat="metal")
    x, y, z = HAND
    b.limb((x, y - 0.04, z), (x + 0.05, y + 0.27, z + 0.08), 0.017, 0.017, WOOD_DARK, seg=5)
    b.ball(x + 0.055, y + 0.32, z + 0.09, 0.055, 0.066, 0.055, BRONZE, seg=8, rings=6, mat="metal")
    b.cone(x + 0.058, y + 0.37, z + 0.1, 0.022, 0.06, BRONZE, seg=6, mat="metal")


def irak_archer(b):
    """A great round turban and short cloak; bow of Baghdad."""
    _boots(b, col("#8a4a22"))
    _head(b)
    b.ball(0, 0.37, 0.035, 0.048, 0.055, 0.035, col("#2a1c12"), seg=8, rings=5)
    _turban(b, col("#f4efe2"), r=0.122, stripe=Q_BLUE, tail=True)
    b.ball(0, 0.555, -0.01, 0.026, 0.03, 0.026, col("#e39433"), seg=7, rings=5)
    _skirt(b, Q_GREEN, GOLD, low=0.04)
    b.extrude([(-0.11, 0.34), (0.11, 0.34), (0.15, 0.06), (-0.15, 0.06)], 0.018, col("#c8642a"), z=-0.115)
    _bow(b, col("#2c1d12"), height=0.44)
    _quiver(b, Q_BRICK2, Q_GREEN)


def irak_horse(b):
    """A white Arabian, the rider's helmet wound in a turban, teal and gold pennon."""
    _horse(b, col("#d9d2c4"))
    b.limb((0, 0.5, -0.25), (0, 0.66, -0.34), 0.045, 0.03, col("#f0ead9"), seg=6)
    b.limb((0, 0.66, -0.34), (0, 0.5, -0.43), 0.03, 0.01, col("#f0ead9"), seg=5)
    b.box(0, 0.5, -0.02, 0.29, 0.065, 0.32, col("#17807a"))
    b.box(0, 0.49, -0.02, 0.3, 0.014, 0.33, GOLD, mat="metal")
    for side in (-1, 1):
        b.ball(side * 0.12, 0.45, -0.14, 0.02, 0.045, 0.02, GOLD, seg=6, rings=4, mat="metal")
        b.limb((side * 0.09, 0.58, 0), (side * 0.16, 0.36, 0.08), 0.037, 0.03, col("#27376e"), seg=6)
    _head(b, 0.42)
    _aventail(b, 0.42)
    _turban(b, col("#e3b447"), y=0.42, r=0.092, tail=True)
    b.cone(0, 0.945, -0.01, 0.038, 0.12, STEEL, seg=8, mat="metal")
    _shape_shield(b, _oval(0.082, 0.145), GOLD, x=-0.172, y=0.45, z=0.08)
    _shape_shield(b, _oval(0.066, 0.125), col("#27376e"), x=-0.172, y=0.45, z=0.092)
    b.ball(-0.172, 0.67, 0.12, 0.02, 0.02, 0.016, GOLD, seg=8, rings=5, mat="metal")
    _lance(b, col("#17807a"), col("#e3b447"), length=1.3, y=0.02)


def arap_foot(b):
    """White turban with a tail over the helmet, long white robe, straight sword, leather shield."""
    _boots(b)
    _head(b)
    b.ball(0, 0.37, 0.035, 0.05, 0.055, 0.035, col("#241810"), seg=8, rings=5)
    b.cone(0, 0.53, -0.005, 0.04, 0.12, GOLD, seg=8, mat="metal")
    _turban(b, WHITE, r=0.1, tail=True)
    _skirt(b, WHITE, A_GREEN, low=0.02, r=0.14)
    b.limb((-0.075, 0.34, 0.075), (0.085, 0.18, 0.09), 0.015, 0.015, A_RED, seg=4)
    _round_shield(b, col("#c49457"), boss=col("#8a6a3a"), r=0.12)
    for k in (-1, 0, 1):
        b.limb((-0.155 + k * 0.05, 0.12, 0.1), (-0.155 + k * 0.065, 0.05, 0.1), 0.01, 0.003, A_RED, seg=3)
    _blade(b, 0.0, length=0.38, width=0.022)


def _keffiyeh(b, y=0.0):
    head = col("#f3ead6")
    b.dome(0, y + 0.44, -0.006, 0.09, 0.075, head, seg=10, rings=5, mat="paint")
    b.extrude([(-0.09, 0.47), (0.09, 0.47), (0.135, 0.28), (-0.135, 0.28)], 0.03, head, y=y, z=-0.07)
    for side in (-1, 1):
        b.limb((side * 0.078, y + 0.47, 0.0), (side * 0.105, y + 0.31, 0.02), 0.026, 0.018, head, seg=5)
    b.cyl(0, y + 0.474, -0.006, 0.093, 0.022, col("#1e1c1c"), seg=10)


def arap_archer(b):
    """The headcloth with its black cord and the long desert robe."""
    _boots(b, col("#9a6a3a"))
    _head(b)
    b.ball(0, 0.37, 0.035, 0.048, 0.05, 0.033, col("#241810"), seg=8, rings=5)
    _keffiyeh(b)
    _skirt(b, col("#cdb27c"), A_RED, low=0.02, r=0.138)
    _sash(b, A_RED)
    _bow(b, col("#5a3a1e"), height=0.46, recurve=False)
    _quiver(b, col("#8a3f2c"), A_GREEN)


def arap_horse(b):
    """Camel rider: the one mount of its kind (the rider sits higher than on a horse)."""
    hide = col("#c4924f")
    b.ball(0, 0.5, 0, 0.14, 0.15, 0.29, hide)
    b.ball(0, 0.64, -0.02, 0.092, 0.12, 0.13, hide)
    b.limb((0, 0.5, 0.23), (0, 0.53, 0.38), 0.07, 0.05, hide)
    b.limb((0, 0.52, 0.37), (0, 0.84, 0.46), 0.05, 0.037, hide)
    b.limb((0, 0.85, 0.43), (0, 0.82, 0.59), 0.052, 0.03, hide)
    for side in (-1, 1):
        b.cone(side * 0.03, 0.88, 0.44, 0.016, 0.06, hide, seg=5)
        b.ball(side * 0.04, 0.865, 0.5, 0.01, 0.01, 0.01, BLACK, seg=5, rings=3)
        for zz, lean in ((0.19, 0.03), (-0.19, -0.03)):
            b.limb((side * 0.09, 0.43, zz), (side * 0.095, 0.0, zz + lean), 0.04, 0.022, hide, seg=6)
    b.limb((0, 0.53, -0.28), (0, 0.3, -0.34), 0.022, 0.012, col("#8a6238"), seg=5)
    b.box(0, 0.72, -0.02, 0.22, 0.05, 0.25, A_GREEN)
    for side in (-1, 1):
        b.extrude([(-0.14, 0), (0.14, 0), (0.1, 0.28), (-0.1, 0.28)], 0.014, A_GREEN, x=side * 0.14, y=0.45, z=-0.02, ry=90)
        b.extrude([(-0.14, 0), (0.14, 0), (0.135, 0.03), (-0.135, 0.03)], 0.02, A_GOLD, x=side * 0.146, y=0.45, z=-0.02,
                  ry=90, mat="metal")
        for k in (-1, 0, 1):
            b.limb((side * 0.152, 0.45, -0.02 + k * 0.09), (side * 0.155, 0.36, -0.02 + k * 0.09), 0.016, 0.004, A_RED, seg=4)
        b.limb((side * 0.09, 0.78, 0), (side * 0.155, 0.6, 0.09), 0.035, 0.028, WHITE, seg=6)
    _head(b, 0.62)
    b.ball(0, 0.99, 0.035, 0.05, 0.052, 0.033, col("#241810"), seg=8, rings=5)
    _keffiyeh(b, 0.62)
    _lance(b, A_GREEN, A_GOLD, length=1.5, y=0.1, x=0.17)


def _fur(b, y, r=0.09, h=0.045, color=col("#4d3320")):
    b.cyl(0, y, 0, r, h, color, seg=10, smooth=False, jitter=0.18)


def rus_foot(b):
    """Strelets: fur-brimmed tall cap, long coat, cartridge belt and the crescent-bladed bardiche."""
    coat = col("#a82f2a")
    _boots(b, col("#d8a53a"))
    _head(b)
    b.ball(0, 0.365, 0.03, 0.058, 0.066, 0.045, col("#8a5428"), seg=8, rings=5)
    b.dome(0, 0.48, 0, 0.074, 0.13, coat, seg=10, rings=5, mat="paint")
    _fur(b, 0.462, r=0.093)
    _skirt(b, coat, GOLD, low=0.02, r=0.138)
    b.limb((-0.085, 0.36, 0.085), (0.085, 0.19, 0.098), 0.014, 0.014, LEATHER, seg=4)
    for k in range(5):
        t = (k + 0.5) / 5
        b.cyl(-0.085 + t * 0.17, 0.3 - t * 0.17, 0.107, 0.013, 0.05, col("#e8d9a8"), seg=6)
    b.limb((0.16, 0.0, 0.06), (0.16, 0.82, 0.06), 0.015, 0.015, WOOD_DARK, seg=6)
    b.extrude([(0.0, 0.46), (0.07, 0.5), (0.125, 0.6), (0.13, 0.72), (0.09, 0.84), (0.0, 0.9), (0.055, 0.8),
               (0.065, 0.7), (0.045, 0.6), (0.0, 0.58)], 0.018, BLADE, x=0.16, z=0.06, mat="metal")


def rus_archer(b):
    """Great round fur hat and a warm coat."""
    _boots(b)
    _head(b)
    b.ball(0, 0.368, 0.03, 0.055, 0.062, 0.043, col("#a86a30"), seg=8, rings=5)
    b.ball(0, 0.505, -0.006, 0.105, 0.072, 0.105, col("#5a3c24"), seg=10, rings=7, jitter=0.16)
    b.dome(0, 0.555, -0.006, 0.055, 0.045, col("#2668b0"), seg=8, rings=4, mat="paint")
    _skirt(b, col("#2f5c46"), col("#e8dcc0"), low=0.03, r=0.135)
    _sash(b, col("#c33b32"))
    _bow(b, col("#4a2f1b"), height=0.5)
    _quiver(b, col("#7d1f26"), WHITE)


def rus_horse(b):
    """Bogatyr: tall pointed helmet with mail, almond shield of red and gold, on a dun horse."""
    _horse(b, col("#9a7448"))
    b.box(0, 0.5, -0.02, 0.29, 0.065, 0.3, col("#a8262a"))
    for side in (-1, 1):
        b.limb((side * 0.09, 0.58, 0), (side * 0.16, 0.36, 0.08), 0.04, 0.032, col("#5a3c24"), seg=6)
    _head(b, 0.42)
    b.ball(0, 0.785, 0.035, 0.056, 0.064, 0.042, col("#c08a44"), seg=8, rings=5)
    _aventail(b, 0.42)
    lathe(b, 0, 0.855, 0, [(0.086, 0), (0.08, 0.06), (0.048, 0.13), (0.014, 0.2), (0.006, 0.25)], STEEL, seg=12,
          mat="metal")
    b.cyl(0, 0.86, 0, 0.09, 0.022, GOLD, seg=10, mat="metal")
    b.cone(0, 1.1, 0, 0.012, 0.07, GOLD, seg=5, mat="metal")
    _shape_shield(b, DROP, col("#b32b28"), x=-0.175, y=0.45)
    b.extrude([(u * 0.3, v * 0.6) for u, v in DROP], 0.012, GOLD, x=-0.175, y=0.67, z=0.116, mat="metal")
    _lance(b, col("#b32b28"), length=1.3, y=0.02)


def _rogatywka(b, color, y=0.0):
    _fur(b, y + 0.468, r=0.08, h=0.04)
    with b.at(0, y + 0.508, -0.004, 45):
        b.box(0, 0, 0, 0.1, 0.075, 0.1, color, taper=1.28)


def lehistan_foot(b):
    """Four-cornered cap, long crimson coat, gilt sash and the curved karabela."""
    coat = col("#b32446")
    _boots(b, col("#d8a53a"))
    _head(b)
    _mustache(b, col("#5a3418"))
    for side in (-1, 1):
        b.limb((side * 0.04, 0.39, 0.06), (side * 0.06, 0.35, 0.055), 0.009, 0.003, col("#5a3418"), seg=4)
    _rogatywka(b, coat)
    b.limb((0.06, 0.52, 0.02), (0.07, 0.67, -0.02), 0.012, 0.004, WHITE, seg=4)
    _skirt(b, coat, WHITE, low=0.02, r=0.138)
    _sash(b, GOLD)
    for k in range(3):
        b.ball(0, 0.25 + k * 0.035, 0.092, 0.012, 0.012, 0.008, GOLD, seg=5, rings=3, mat="metal")
    _blade(b, 0.9, length=0.37)


def lehistan_archer(b):
    """Tall fur cap with a heron's feather."""
    _boots(b)
    _head(b)
    _mustache(b, col("#5a3418"))
    b.cyl(0, 0.462, -0.004, 0.077, 0.13, col("#43301e"), seg=10, r_top=0.088, smooth=False, jitter=0.18)
    b.dome(0, 0.59, -0.004, 0.075, 0.035, col("#e2557f"), seg=8, rings=3, mat="paint")
    b.limb((0.03, 0.56, 0.07), (0.055, 0.76, 0.04), 0.016, 0.004, WHITE, seg=4)
    b.ball(0.028, 0.545, 0.082, 0.016, 0.02, 0.012, GOLD, seg=6, rings=4, mat="metal")
    _skirt(b, col("#2f6f8c"), GOLD, low=0.03)
    _sash(b, col("#e2557f"))
    _bow(b, col("#5a3320"), height=0.45)
    _quiver(b, col("#b32446"), WHITE)


def lehistan_horse(b):
    """Winged hussar: feathered wings, silver plate, lobster-tail helmet and a very long red-white lance."""
    _horse(b, col("#6d3f22"))
    b.box(0, 0.5, -0.04, 0.295, 0.068, 0.34, col("#e2b15e"))
    for k, (dx, dz) in enumerate(((-0.11, -0.16), (-0.04, -0.09), (0.08, -0.15), (-0.09, 0.03), (0.06, -0.03), (0.1, 0.08),
                                  (0.0, -0.17), (-0.02, 0.09))):
        b.ball(dx, 0.571, dz, 0.022, 0.008, 0.028, col("#3a2416"), seg=6, rings=4)
    for side in (-1, 1):
        b.extrude([(-0.15, 0), (0.13, 0.03), (0.0, 0.14), (-0.13, 0.13)], 0.012, col("#e2b15e"), x=side * 0.146, y=0.39,
                  z=-0.05, ry=90)
        b.limb((side * 0.09, 0.58, 0), (side * 0.16, 0.36, 0.08), 0.04, 0.032, STEEL, seg=6, mat="metal")
    _head(b, 0.42)
    _mustache(b, col("#5a3418"), 0.42)
    b.dome(0, 0.865, 0, 0.08, 0.085, STEEL, seg=10, rings=5, mat="metal")
    b.cone(0, 0.935, 0, 0.018, 0.075, GOLD, seg=5, mat="metal")
    b.box(0, 0.8, 0.072, 0.014, 0.09, 0.012, STEEL, mat="metal")
    for k in range(3):
        b.box(0, 0.855 - k * 0.028, -0.072 - k * 0.012, 0.12 + k * 0.012, 0.03, 0.025, STEEL, mat="metal")
    b.ball(0, 0.69, 0.065, 0.082, 0.095, 0.045, STEEL, seg=10, rings=7, mat="metal")
    b.cyl(0, 0.59, 0, 0.104, 0.035, GOLD, seg=9, mat="metal")
    for side in (-1, 1):
        b.ball(side * 0.1, 0.75, 0, 0.048, 0.038, 0.052, STEEL, seg=8, rings=5, mat="metal")
    # the wings: a curved frame behind each shoulder, feathers along it
    for side in (-1, 1):
        frame = [(side * 0.07, 0.62, -0.12), (side * 0.13, 0.9, -0.22), (side * 0.16, 1.15, -0.24), (side * 0.17, 1.36, -0.16),
                 (side * 0.17, 1.47, -0.04)]
        for i in range(len(frame) - 1):
            b.limb(frame[i], frame[i + 1], 0.02, 0.016, col("#7a1f26"), seg=5)
        for i in range(12):
            t = i / 11 * 3.95
            k = min(3, int(t))
            f = t - k
            p = [frame[k][j] + (frame[k + 1][j] - frame[k][j]) * f for j in range(3)]
            lean = math.radians(-22 + 92 * i / 11)  # from backwards to almost upright
            du, dv = math.cos(lean), math.sin(lean)
            length, half = 0.23, 0.044
            leaf = [(0.0, 0.0), (du * length * 0.4 + dv * half, dv * length * 0.4 - du * half), (du * length, dv * length),
                    (du * length * 0.55 - dv * half, dv * length * 0.55 + du * half)]
            b.extrude(leaf, 0.016, WHITE if i % 3 else col("#cfc6b0"), x=p[0] + side * 0.004 * (i % 2), y=p[1], z=p[2],
                      ry=90)
    _lance(b, None, None, length=1.62, y=0.02, shaft=col("#d9b04a"))
    for yy, c in ((1.47, col("#d42b36")), (1.385, WHITE)):
        b.extrude([(0, 0), (0.42, 0.01), (0.3, 0.045), (0, 0.085)], 0.012, c, x=0.15, y=yy, z=-0.02, ry=90)


def alman_foot(b):
    """Landsknecht: slashed puffed sleeves, broad plumed beret, two-handed sword on the shoulder."""
    gold, dark = col("#e5b232"), col("#2c2c31")
    for side in (-1, 1):
        b.box(side * 0.048, 0, 0, 0.06, 0.05, 0.085, BLACK)
        b.box(side * 0.048, 0.05, 0, 0.052, 0.11, 0.062, gold if side < 0 else dark)
        b.ball(side * 0.052, 0.155, 0, 0.052, 0.042, 0.055, dark if side < 0 else gold, seg=8, rings=5)
        for k, c in enumerate((gold, dark, gold)):
            b.ball(side * (0.1 + k * 0.012), 0.33 - k * 0.028, 0.012 * k, 0.052 - k * 0.006, 0.028,
                   0.052 - k * 0.006, c, seg=8, rings=5)
    _head(b)
    b.ball(0, 0.37, 0.035, 0.05, 0.056, 0.036, col("#b5702c"), seg=8, rings=5)
    with b.at(0.012, 0.49, -0.005):
        b.ball(0, 0, 0, 0.125, 0.03, 0.12, col("#a9302a"), seg=12, rings=5)
        b.ball(0, 0.028, 0, 0.065, 0.026, 0.065, dark, seg=8, rings=4)
    for k, (dx, dy, dz, c) in enumerate(((-0.15, 0.11, -0.07, WHITE), (-0.19, 0.05, -0.02, gold), (-0.1, 0.16, -0.09, WHITE),
                                         (-0.17, 0.0, -0.08, col("#a9302a")))):
        b.limb((-0.05, 0.515, -0.02), (-0.05 + dx * 0.55, 0.515 + dy, -0.02 + dz), 0.014, 0.012, c, seg=4)
        b.ball(-0.05 + dx * 0.55, 0.515 + dy, -0.02 + dz, 0.032, 0.022, 0.03, c, seg=6, rings=4)
    # the zweihander: blade up and back over the right shoulder
    x, y, z = HAND
    b.limb((x - 0.005, y - 0.05, z + 0.08), (x, y + 0.07, z - 0.01), 0.016, 0.016, LEATHER, seg=6)
    b.limb((x, y + 0.07, z - 0.01), (x - 0.04, y + 0.62, z - 0.39), 0.028, 0.012, BLADE, seg=4, mat="metal")
    b.limb((x - 0.085, y + 0.065, z - 0.012), (x + 0.085, y + 0.075, z - 0.008), 0.013, 0.013, IRON, seg=5, mat="metal")
    for side in (-1, 1):
        b.ball(x + side * 0.085, y + 0.07, z - 0.01, 0.02, 0.02, 0.02, IRON, seg=6, rings=4, mat="metal")


def _crossbow(b, y=0.0):
    b.limb((0.11, y + 0.24, -0.02), (0.02, y + 0.27, 0.3), 0.022, 0.018, WOOD_DARK, seg=6)
    tips = [(-0.14, y + 0.27, 0.22), (-0.07, y + 0.275, 0.275), (0.02, y + 0.278, 0.295), (0.11, y + 0.275, 0.275),
            (0.18, y + 0.27, 0.22)]
    for i in range(len(tips) - 1):
        b.limb(tips[i], tips[i + 1], 0.013, 0.013, IRON, seg=4, mat="metal")
    b.limb(tips[0], (0.05, y + 0.28, 0.18), 0.003, 0.003, WHITE, seg=3)
    b.limb((0.05, y + 0.28, 0.18), tips[-1], 0.003, 0.003, WHITE, seg=3)
    b.limb((0.04, y + 0.29, 0.14), (0.015, y + 0.29, 0.36), 0.006, 0.006, WOOD, seg=3)
    b.cone(0.012, y + 0.28, 0.36, 0.014, 0.035, IRON, seg=4, mat="metal")


def alman_archer(b):
    """Crossbowman in the long-tailed sallet."""
    _boots(b, BLACK)
    _head(b)
    b.dome(0, 0.438, -0.004, 0.092, 0.09, STEEL, seg=12, rings=5, mat="metal")
    b.cyl(0, 0.43, -0.004, 0.096, 0.02, STEEL, seg=12, mat="metal")
    b.box(0, 0.455, 0.078, 0.13, 0.016, 0.02, BLACK)
    b.limb((0, 0.455, -0.07), (0, 0.375, -0.175), 0.058, 0.008, STEEL, seg=6, mat="metal")
    b.cone(0, 0.525, -0.004, 0.02, 0.03, STEEL, seg=6, mat="metal")
    _skirt(b, col("#e5b232"), BLACK, low=0.07)
    _sash(b, BLACK)
    _crossbow(b)
    _quiver(b, BLACK, col("#e5b232"))


def alman_horse(b):
    """Knight in the great helm with a pair of horns, black-and-gold caparison."""
    gold = col("#e5b232")
    _horse(b, col("#3a302a"))
    for side in (-1, 1):
        for i in range(5):
            for j in range(2):
                b.box(side * 0.142, 0.25 + j * 0.13, -0.21 + i * 0.105, 0.016, 0.13, 0.105, gold if (i + j) % 2 else BLACK)
    for i in range(3):
        b.box((i - 1) * 0.095, 0.5, -0.02, 0.095, 0.06, 0.42, gold if i % 2 else BLACK)
    for side in (-1, 1):
        b.limb((side * 0.09, 0.59, 0), (side * 0.175, 0.36, 0.09), 0.042, 0.032, STEEL, seg=6, mat="metal")
    b.cyl(0, 0.775, 0, 0.076, 0.155, STEEL, seg=10, mat="metal")
    b.cyl(0, 0.93, 0, 0.076, 0.022, STEEL, seg=10, r_top=0.045, mat="metal")
    b.box(0, 0.862, 0.072, 0.11, 0.018, 0.014, BLACK)
    b.box(0, 0.795, 0.074, 0.016, 0.1, 0.012, GOLD, mat="metal")
    for side in (-1, 1):
        horn = [(side * 0.06, 0.91, 0), (side * 0.15, 0.95, 0), (side * 0.185, 1.03, -0.01), (side * 0.165, 1.12, -0.02)]
        for i in range(3):
            b.limb(horn[i], horn[i + 1], 0.028 - i * 0.008, 0.02 - i * 0.008 if i < 2 else 0.003, WHITE, seg=6)
    b.limb((0, 0.95, -0.02), (0, 1.02, -0.13), 0.024, 0.008, col("#a9302a"), seg=5)
    _shape_shield(b, HEATER, gold, x=-0.175, y=0.46)
    b.extrude([(-0.095, -0.0), (0.095, 0.075), (0.095, 0.11), (-0.095, 0.035)], 0.012, BLACK, x=-0.175, y=0.68, z=0.116)
    _lance(b, BLACK, gold, length=1.3, y=0.02)


def _fleur(b, x, y, z, s=1.0):
    b.extrude([(0, 0.04 * s), (0.012 * s, 0.012 * s), (0, -0.04 * s), (-0.012 * s, 0.012 * s)], 0.008, GOLD, x=x, y=y, z=z,
              mat="metal")
    for side in (-1, 1):
        b.extrude([(0, -0.006 * s), (side * 0.03 * s, 0.02 * s), (side * 0.034 * s, -0.004 * s),
                   (side * 0.016 * s, -0.012 * s)], 0.008, GOLD, x=x, y=y, z=z, mat="metal")
    b.box(x, y - 0.018 * s, z, 0.044 * s, 0.01 * s, 0.01, GOLD, mat="metal")


def fransa_foot(b):
    """Man-at-arms: pointed-visored bascinet, blue shield with the three golden lilies."""
    blue = col("#24409c")
    for side in (-1, 1):
        b.box(side * 0.048, 0, 0, 0.058, 0.15, 0.07, STEEL, mat="metal")
    _head(b)
    b.dome(0, 0.42, -0.008, 0.088, 0.14, STEEL, seg=12, rings=6, mat="metal")
    b.limb((0, 0.425, 0.05), (0, 0.415, 0.155), 0.056, 0.006, STEEL, seg=8, mat="metal")
    b.box(0, 0.452, 0.076, 0.09, 0.014, 0.014, BLACK)
    _aventail(b)
    _skirt(b, blue, GOLD, low=0.08, r=0.125)
    _fleur(b, 0, 0.27, 0.1, 1.2)
    _shape_shield(b, HEATER, blue)
    for dx, dy in ((-0.045, 0.06), (0.045, 0.06), (0.0, -0.04)):
        _fleur(b, -0.155 + dx, 0.22 + dy, 0.118)
    _blade(b, 0.0, length=0.37)


def fransa_archer(b):
    """Arbalétrier: the tall standing pavise and the crossbow."""
    blue = col("#24409c")
    _boots(b)
    _head(b)
    b.dome(0, 0.445, -0.01, 0.084, 0.075, col("#a8332c"), seg=10, rings=5, mat="paint")
    b.limb((0.04, 0.5, -0.04), (0.09, 0.46, -0.12), 0.032, 0.012, col("#a8332c"), seg=5)
    _skirt(b, col("#e8dcc0"), blue, low=0.07)
    _sash(b, LEATHER)
    _crossbow(b)
    with b.at(-0.2, 0.0, 0.07, 28):
        b.extrude([(-0.1, 0), (0.1, 0), (0.1, 0.38), (0.06, 0.43), (-0.06, 0.43), (-0.1, 0.38)], 0.028, blue)
        b.box(0, 0.0, 0.018, 0.028, 0.42, 0.016, GOLD, mat="metal")
        _fleur(b, -0.05, 0.27, 0.022, 1.1)
        _fleur(b, 0.05, 0.14, 0.022, 1.1)
    _quiver(b, LEATHER, WHITE)


def _caparison(b, color, trim, neck=True):
    """The long cloth that covers a knight's horse."""
    b.ball(0, 0.445, -0.02, 0.146, 0.13, 0.285, color, seg=12, rings=8)
    for side in (-1, 1):
        b.extrude([(-0.27, 0.0), (-0.2, 0.05), (-0.13, 0.0), (-0.06, 0.05), (0.01, 0.0), (0.08, 0.05), (0.15, 0.0),
                   (0.24, 0.05), (0.24, 0.27), (-0.27, 0.27)], 0.016, color, x=side * 0.142, y=0.19, z=-0.01, ry=90)
        b.box(side * 0.146, 0.27, -0.02, 0.018, 0.026, 0.5, trim, mat="metal")
    b.box(0, 0.22, -0.29, 0.28, 0.24, 0.016, color)
    b.box(0, 0.22, 0.25, 0.28, 0.24, 0.016, color)
    if neck:
        b.limb((0, 0.46, 0.2), (0, 0.66, 0.335), 0.096, 0.063, color, seg=8)
        b.limb((0, 0.68, 0.32), (0, 0.61, 0.45), 0.066, 0.042, color, seg=8)


def fransa_horse(b):
    """Knight with a plumed helm on a horse draped in blue and gold."""
    blue = col("#24409c")
    _horse(b, col("#b9b2a4"))
    _caparison(b, blue, GOLD)
    for side in (-1, 1):
        for dz in (-0.15, 0.03, 0.17):
            with b.at(side * 0.156, 0.35, dz - 0.02, side * 90):
                _fleur(b, 0, 0, 0, 1.1)
        b.limb((side * 0.09, 0.59, 0), (side * 0.175, 0.36, 0.09), 0.042, 0.032, STEEL, seg=6, mat="metal")
    _head(b, 0.42)
    b.dome(0, 0.83, -0.006, 0.086, 0.13, STEEL, seg=12, rings=6, mat="metal")
    b.limb((0, 0.845, 0.055), (0, 0.835, 0.14), 0.05, 0.008, STEEL, seg=8, mat="metal")
    b.box(0, 0.872, 0.076, 0.09, 0.014, 0.014, BLACK)
    b.cyl(0, 0.775, -0.008, 0.09, 0.07, STEEL, seg=10, r_top=0.08, mat="metal")
    for i, (dy, dz, c) in enumerate(((1.0, -0.02, WHITE), (1.05, -0.08, col("#c8323c")), (1.02, -0.15, col("#c8323c")),
                                     (0.95, -0.19, WHITE))):
        b.ball(0, dy, dz, 0.026, 0.038, 0.05, c, seg=7, rings=5)
    _shape_shield(b, HEATER, blue, x=-0.178, y=0.46)
    for dx, dy in ((-0.045, 0.06), (0.045, 0.06), (0.0, -0.04)):
        _fleur(b, -0.178 + dx, 0.68 + dy, 0.118)
    _lance(b, blue, WHITE, length=1.3, y=0.02)


def _kettle(b, y=0.0):
    b.dome(0, y + 0.462, 0, 0.078, 0.085, STEEL, seg=10, rings=5, mat="metal")
    b.cyl(0, y + 0.452, 0, 0.128, 0.018, STEEL, seg=14, r_top=0.085, mat="metal")


def ingiliz_foot(b):
    """Billman: broad-brimmed iron hat, red-and-white quarters, the hooked bill."""
    red = col("#bb2e28")
    _boots(b)
    _head(b)
    b.ball(0, 0.37, 0.033, 0.048, 0.052, 0.034, col("#a8682c"), seg=8, rings=5)
    _kettle(b)
    _skirt(b, WHITE, red, low=0.08)
    b.box(0, 0.18, 0.096, 0.03, 0.17, 0.012, red)
    b.box(0, 0.27, 0.097, 0.12, 0.03, 0.012, red)
    _shape_shield(b, HEATER, WHITE)
    b.extrude([(-0.095, 0.11), (0, 0.11), (0, 0.0), (-0.095, 0.0)], 0.01, red, x=-0.155, y=0.22, z=0.115)
    b.extrude([(0, 0.0), (0.095, 0.0), (0.06, -0.08), (0.0, -0.14)], 0.01, red, x=-0.155, y=0.22, z=0.115)
    b.limb((0.16, 0.0, 0.05), (0.16, 0.72, 0.05), 0.014, 0.014, WOOD, seg=6)
    b.extrude([(-0.018, 0.0), (0.03, 0.02), (0.06, 0.1), (0.1, 0.13), (0.105, 0.19), (0.07, 0.17), (0.04, 0.2),
               (0.018, 0.2), (0.006, 0.31), (-0.014, 0.2), (-0.07, 0.15), (-0.018, 0.12)], 0.016, BLADE, x=0.16, y=0.68,
              z=0.05, mat="metal")


def ingiliz_archer(b):
    """Longbowman: the bow taller than the man, hood with a tail, arrows stuck ready in the ground."""
    hood = col("#3f6b32")
    _boots(b, col("#7a5232"))
    _head(b)
    b.dome(0, 0.43, -0.014, 0.088, 0.105, hood, seg=10, rings=5, mat="paint")
    b.cyl(0, 0.35, -0.012, 0.11, 0.07, hood, seg=10, r_top=0.075)
    b.limb((0, 0.52, -0.05), (0, 0.45, -0.17), 0.032, 0.012, hood, seg=5)
    b.limb((0, 0.45, -0.17), (0, 0.3, -0.18), 0.012, 0.005, hood, seg=4)
    _skirt(b, col("#8a6a3a"), None, low=0.08)
    _sash(b, BOOT)
    _bow(b, col("#b9822f"), height=0.84, recurve=False, x=-0.155)
    _quiver(b, col("#7a5232"), WHITE)
    for i, (x, z) in enumerate(((0.13, 0.19), (0.19, 0.14), (0.21, 0.23), (0.14, 0.27))):
        b.limb((x, 0.0, z), (x + 0.015, 0.25, z - 0.012), 0.005, 0.005, WOOD, seg=3)
        b.cone(x + 0.014, 0.22, z - 0.011, 0.018, 0.055, WHITE, seg=4)


def ingiliz_horse(b):
    """Knight under a flat-topped great helm, scarlet horse cloth, the red cross on his pennon."""
    red = col("#bb2e28")
    _horse(b, col("#4f3526"))
    _caparison(b, red, GOLD)
    for side in (-1, 1):
        for dz in (-0.14, 0.12):
            b.box(side * 0.153, 0.31, dz - 0.02, 0.012, 0.11, 0.03, GOLD, mat="metal")
            b.box(side * 0.153, 0.35, dz - 0.02, 0.012, 0.03, 0.1, GOLD, mat="metal")
        b.limb((side * 0.09, 0.59, 0), (side * 0.175, 0.36, 0.09), 0.042, 0.032, STEEL, seg=6, mat="metal")
    b.cyl(0, 0.775, 0, 0.08, 0.16, STEEL, seg=10, r_top=0.084, mat="metal")
    b.cyl(0, 0.935, 0, 0.088, 0.016, GOLD, seg=10, mat="metal")
    b.box(0, 0.868, 0.077, 0.12, 0.018, 0.014, BLACK)
    b.box(0, 0.795, 0.078, 0.016, 0.13, 0.014, GOLD, mat="metal")
    b.limb((0, 0.95, 0.0), (0, 1.07, -0.05), 0.03, 0.012, red, seg=6)
    b.ball(0, 1.09, -0.06, 0.035, 0.035, 0.035, GOLD, seg=8, rings=5, mat="metal")
    _shape_shield(b, HEATER, WHITE, x=-0.178, y=0.46)
    b.box(-0.178, 0.55, 0.115, 0.032, 0.235, 0.012, red)
    b.box(-0.178, 0.69, 0.116, 0.19, 0.032, 0.012, red)
    _lance(b, None, None, length=1.3, y=0.02)
    b.extrude([(0, 0), (0.3, 0.02), (0.2, 0.065), (0.3, 0.11), (0, 0.13)], 0.01, WHITE, x=0.15, y=1.13, z=-0.02, ry=90)
    b.extrude([(0, 0.05), (0.19, 0.056), (0.19, 0.082), (0, 0.082)], 0.018, red, x=0.15, y=1.13, z=-0.02, ry=90)
    b.extrude([(0.05, 0.0), (0.085, 0.002), (0.085, 0.128), (0.05, 0.13)], 0.018, red, x=0.15, y=1.13, z=-0.02, ry=90)


# =========================================================================
# the ten states
# =========================================================================

# id -> (label, state colour, palace, castle, foot, archer, horse, rider's rise)
CULTURES = {
    "turk": ("Türk", "#d4404b", turk_palace, turk_castle, turk_foot, turk_archer, turk_horse, 0.42),
    "kurdistan": ("Kürt", "#35b36b", kurd_palace, kurd_castle, kurd_foot, kurd_archer, kurd_horse, 0.42),
    "iran": ("İran", "#9157cc", iran_palace, iran_castle, iran_foot, iran_archer, iran_horse, 0.42),
    "irak": ("Irak", "#e39433", irak_palace, irak_castle, irak_foot, irak_archer, irak_horse, 0.42),
    "arap": ("Emevî", "#c9b13a", arap_palace, arap_castle, arap_foot, arap_archer, arap_horse, 0.62),
    "rus": ("Rus", "#2f9fd6", rus_palace, rus_castle, rus_foot, rus_archer, rus_horse, 0.42),
    "lehistan": ("Lehistan", "#e2557f", lehistan_palace, lehistan_castle, lehistan_foot, lehistan_archer, lehistan_horse, 0.42),
    "alman": ("Alman", "#6d7480", alman_palace, alman_castle, alman_foot, alman_archer, alman_horse, 0.42),
    "fransa": ("Fransız", "#3b4fd1", fransa_palace, fransa_castle, fransa_foot, fransa_archer, fransa_horse, 0.42),
    "ingiliz": ("İngiliz", "#14a39a", ingiliz_palace, ingiliz_castle, ingiliz_foot, ingiliz_archer, ingiliz_horse, 0.42),
}


# =========================================================================
# for the game
# =========================================================================

def _seed(kingdom):
    """The seed of the preview sheets, so the game shows exactly what was drawn."""
    return 11 + list(CULTURES).index(kingdom)


def palace(kingdom):
    """(seed, build) for the `palace` node of the kingdom's GLB."""
    def build(b, mark):
        b.flags = []
        CULTURES[kingdom][2](b)
        for x, y, z, size in b.flags:
            mark("flag", x, y, z, 0.0, size)
    return _seed(kingdom), build


def castles():
    """`castle_<id>` for buildings.glb, each with the marker its flag hangs from."""
    out = []
    for key, entry in CULTURES.items():
        b = Frontier(_seed(key))
        b.flags = []
        entry[3](b)
        pole = max(b.flags, key=lambda f: f[1]) if b.flags else None
        if pole:
            x, y, z, size = pole
            top = max(v.co.y for v in b.bm.verts)
            if y < top - 0.2 and math.hypot(x, z) < 0.6:  # it would fly behind the roof: lengthen the pole
                b.cyl(x, y, z, 0.022, top + 0.3 - y, col("#8a8f96"), seg=5, mat="metal")
                pole = (x, top + 0.3, z, size)
        obj = b.finalize(f"castle_{key}", subdivide=1.3)
        if pole:
            x, y, z, size = pole
        else:  # no pole drawn: the flag flies from the highest point (Blender's axes: x, -z, y)
            top = max((v.co for v in obj.data.vertices), key=lambda v: v.z)
            x, y, z, size = top.x, top.z, -top.y, 0.5
        marker(f"flag_castle_{key}", x, y, z, size=size).parent = obj
        out.append(obj)
    return out


def troops():
    """`foot_<id>`, `archer_<id>`, `horse_<id>` for characters.glb: all of a man but the body the game tints."""
    out = []
    for key, entry in CULTURES.items():
        for name, kit in zip(("foot", "archer", "horse"), entry[4:7]):
            b = Figure(_seed(key))
            kit(b)
            out.append(b.finalize(f"{name}_{key}", subdivide=0, ao_strength=0.4))
    return out
