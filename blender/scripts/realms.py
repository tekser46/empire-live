"""The six northern and western states, and the Arabs: Rus, Lehistan, Alman, Fransa, İngiliz, Arap.

Same layout as the capitals in kingdoms.py (layers L1..L7 around a central `keep` or `palace`),
built from one description of each state's materials plus its own great hall, monument, wonder,
castle and palace. Coordinates are the game's: +z faces the camera.
"""
import math
from dataclasses import dataclass

from citadels import (MARBLE, _banner, _chamfer, _dome_on_drum, _finial, _fountain, _lawn, _perimeter, _pool, _prism,
                      _rail, _tree, _window_ring)
from common import TAU, col, polar
from kingdoms import _chimney, _city_walls, _free, _great_hall, _houses, _lift, _plaza
from parts import (DARK, GOLD, LEAF, LEAF_DARK, WOOD, WOOD_DARK, arch_points, bush, campfire, column, cypress, door,
                   flag, merlons, palm, stairs, stall, tent, tower_round, tower_square, wall, window)

WHITE = col("#efe9dd")


def pine(b, x, z, s=1.0, y=0.0):
    with b.at(x, y, z, 0, s):
        b.cyl(0, 0, 0, 0.07, 0.3, WOOD_DARK, seg=6)
        for i, (r, h) in enumerate(((0.42, 0.55), (0.33, 0.5), (0.23, 0.44))):
            b.cone(0, 0.24 + i * 0.3, 0, r, h, col("#2c5a3c"), seg=8, smooth=False)


def oak(b, x, z, s=1.0, y=0.0):
    _tree(b, x, y, z, 1.5 * s, col("#4d8a35"))


@dataclass
class Realm:
    style: str  # house style in parts.house
    paving: tuple
    wall: tuple
    trim: tuple
    roof: tuple
    team: tuple
    tower: str  # "round" or "square" wall towers
    cap: str  # their roof: "cone", "flat" or "dome"
    trees: tuple
    band: tuple = None
    height: float = 1.35


RUS = Realm("rus", col("#a89a86"), col("#a8443a"), WHITE, col("#2f6e52"), col("#2f9fd6"), "round", "cone", (pine, pine))
LEHISTAN = Realm("lehistan", col("#ab9880"), col("#b25c42"), WHITE, col("#9a3b2e"), col("#e2557f"), "round", "cone",
                 (pine, oak))
ALMAN = Realm("alman", col("#9d9486"), col("#a99f8f"), col("#877d6d"), col("#46566e"), col("#6d7480"), "round", "cone",
              (pine, oak), height=1.5)
FRANSA = Realm("fransa", col("#b7ab93"), col("#e0d4b8"), col("#c4b597"), col("#3d5173"), col("#3b4fd1"), "round", "cone",
               (cypress, oak))
INGILIZ = Realm("ingiliz", col("#a69a82"), col("#c2ab82"), col("#a68d66"), col("#6b7178"), col("#14a39a"), "square",
                "flat", (oak, oak))
ARAP = Realm("arap", col("#cbb58c"), col("#d9c096"), col("#8a3f33"), col("#3f8b62"), col("#c9b13a"), "square", "flat",
             (palm, cypress), band=col("#3a3431"), height=1.25)


# =========================================================================
# shapes the older capitals do not have
# =========================================================================

def lathe(b, x, y, z, profile, color, seg=14, mat="paint"):
    """Surface of revolution from (radius, height) pairs, bottom to top; a last radius of 0 closes it."""
    verts, faces = [], []
    for radius, height in profile:
        for i in range(seg):
            a = i / seg * TAU
            verts.append((math.cos(a) * radius, height, math.sin(a) * radius))
    for j in range(len(profile) - 1):
        for i in range(seg):
            n = (i + 1) % seg
            faces.append((j * seg + i, (j + 1) * seg + i, (j + 1) * seg + n, j * seg + n))
    faces.append(tuple(range(seg)))
    with b.at(x, y, z):
        b.mesh(verts, faces, color, mat, True, 0.05)


def onion(b, x, y, z, r, color, drum=None, drum_h=0.3):
    """Onion dome on a drum; returns the height of its tip."""
    if drum:
        b.cyl(x, y, z, r * 0.72, drum_h, drum, seg=10)
        _window_ring(b, x, y + drum_h * 0.15, z, r * 0.7, 6, r * 0.22, drum_h * 0.6)
        y += drum_h
    profile = [(0.74, 0), (1.04, 0.28), (1.12, 0.6), (0.94, 0.98), (0.56, 1.32), (0.22, 1.62), (0.07, 1.95), (0.03, 2.1)]
    lathe(b, x, y, z, [(p * r, h * r) for p, h in profile], color, mat="glaze")
    _finial(b, x, y + 2.1 * r, z, max(0.45, r * 1.5))
    return y + 2.4 * r


def spire(b, x, y, z, r, h, color, seg=8, finial=True):
    b.cyl(x, y, z, r * 1.12, 0.07, tuple(c * 0.75 for c in color), seg=seg, smooth=False)
    b.cone(x, y + 0.07, z, r, h, color, seg=seg, smooth=False)
    if finial:
        _finial(b, x, y + h + 0.05, z, max(0.45, min(1.1, r * 1.6)))


def steep_roof(b, x, y, z, w, h, d, color, ry=0.0, ridge=0.82):
    b.hip_roof(x, y, z, w, h, d, color, ry=ry, ridge=ridge, eave=0.1)
    with b.at(x, y, z, ry):
        b.box(0, h - 0.03, 0, w * ridge + 0.05, 0.07, 0.07, GOLD, mat="metal")


def lancet(b, x, y, z, w=0.22, h=0.6, ry=0.0, frame=WHITE):
    """Tall pointed church window."""
    b.extrude(arch_points(w * 1.35, h * 1.08, pointed=0.8), 0.04, frame, x=x, y=y - h * 0.04, z=z, ry=ry)
    with b.at(x, y, z, ry):
        b.extrude(arch_points(w, h, pointed=0.8), 0.06, col("#27476b"), mat="glaze")
        b.box(0, 0, 0.035, 0.025, h * 0.8, 0.012, frame)


def rose(b, x, y, z, r, frame=WHITE):
    ring = [(math.cos(i / 16 * TAU) * r, math.sin(i / 16 * TAU) * r) for i in range(16)]
    b.extrude(ring, 0.05, frame, x=x, y=y, z=z)
    b.extrude([(u * 0.78, v * 0.78) for u, v in ring], 0.05, col("#31508a"), x=x, y=y, z=z + 0.02, mat="glaze")
    for i in range(4):
        with b.at(x, y, z + 0.05):
            a = i * math.pi / 4
            du, dv = math.cos(a) * r * 0.76, math.sin(a) * r * 0.76
            b.extrude([(-du - dv * 0.04, -dv + du * 0.04), (du - dv * 0.04, dv + du * 0.04),
                       (du + dv * 0.04, dv - du * 0.04), (-du + dv * 0.04, -dv - du * 0.04)], 0.02, frame)


def clock(b, x, y, z, r, ry=0.0):
    ring = [(math.cos(i / 12 * TAU) * r, math.sin(i / 12 * TAU) * r) for i in range(12)]
    with b.at(x, y, z, ry):
        b.extrude(ring, 0.05, GOLD, mat="metal")
        b.extrude([(u * 0.8, v * 0.8) for u, v in ring], 0.05, WHITE, z=0.02)
        b.box(0, -0.02, 0.055, 0.03, r * 0.6, 0.01, DARK)
        b.box(r * 0.2, -0.015, 0.055, r * 0.45, 0.03, 0.01, DARK)


def nave(b, x, z, w, h, d, stone, roof, roof_h, ry=0.0, windows=5, buttress=True, y=0.0):
    """A long church or hall along x, with tall windows and buttresses on the side facing +z."""
    with b.at(x, y, z, ry):
        b.box(0, 0, 0, w, h, d, stone)
        b.box(0, h, 0, w + 0.1, 0.09, d + 0.1, tuple(c * 0.86 for c in stone))
        steep_roof(b, 0, h + 0.09, 0, w, roof_h, d, roof, ridge=0.9)
        step = w / windows
        for i in range(windows):
            px = -w / 2 + (i + 0.5) * step
            lancet(b, px, h * 0.22, d / 2 + 0.01, w=min(0.24, step * 0.42), h=h * 0.62)
            if buttress:
                b.box(px - step / 2, 0, d / 2 + 0.08, 0.11, h * 0.82, 0.18, stone, taper=0.7)
        if buttress:
            b.box(w / 2, 0, d / 2 + 0.08, 0.11, h * 0.82, 0.18, stone, taper=0.7)


def church_tower(b, x, z, w, h, stone, roof, spire_h, clocked=False, y=0.0, pinnacles=True):
    with b.at(x, y, z):
        b.box(0, 0, 0, w * 1.12, h * 0.1, w * 1.12, tuple(c * 0.85 for c in stone), taper=0.95)
        b.box(0, 0, 0, w, h, w, stone, taper=0.94)
        for level in (0.34, 0.66, 1.0):
            b.box(0, h * level - 0.05, 0, w * 1.07, 0.09, w * 1.07, tuple(c * 1.1 for c in stone))
        lancet(b, 0, h * 0.1, w / 2 + 0.005, w=w * 0.26, h=h * 0.2)
        lancet(b, 0, h * 0.71, w / 2 - 0.02, w=w * 0.3, h=h * 0.22)
        for side in (-90, 90):
            px, pz = polar(side, w / 2 - 0.02)
            lancet(b, px, h * 0.71, pz, w=w * 0.3, h=h * 0.22, ry=side)
        if clocked:
            clock(b, 0, h * 0.54, w / 2 - 0.01, w * 0.26)
        if pinnacles:
            for sx in (-1, 1):
                for sz in (-1, 1):
                    spire(b, sx * w * 0.44, h + 0.04, sz * w * 0.44, w * 0.11, w * 0.45, stone, seg=4, finial=False)
        if spire_h:
            spire(b, 0, h + 0.04, 0, w * 0.52, spire_h, roof)
        else:
            for a in (0, 90, 180, 270):
                px, pz = polar(a, w * 0.47)
                merlons(b, px, h + 0.04, pz, w * 0.9, stone, ry=a, size=0.12, h=0.14)


def ablaq(b, x, y, z, w, h, d, light, dark=col("#3a3431"), courses=8):
    """Masonry in alternating light and dark courses."""
    for i in range(courses):
        b.box(x, y + i * h / courses, z, w, h / courses, d, light if i % 2 else dark)


# =========================================================================
# the town, level by level
# =========================================================================

def l1(r):
    def build(b, mark):
        _plaza(b, r.paving, 3.7)
        for angle, radius in ((-66, 5.3), (-94, 5.25), (76, 5.3)):
            x, z = polar(angle, radius)
            if _free(b, x, z, 0.6):
                tent(b, x, z, -x * 8, r.team)
        _houses(b, r.style, ((60, 5.6), (90, 5.45), (-128, 5.5)))
        campfire(b, mark, "smoke", -5.6, 3.0)
    return build


def l2(r):
    def build(b, mark):
        _houses(b, r.style, ((-20, 7.2), (24, 7.1), (78, 6.8), (-78, 6.9), (-150, 6.8), (-112, 6.8), (50, 7.0)))
        x, z = polar(16, 4.9)
        b.cyl(x, 0, z, 0.36, 0.38, r.trim, seg=10)
        b.cyl(x, 0.36, z, 0.28, 0.03, col("#2a86a8"), seg=10, mat="water")
        for side in (-1, 1):
            b.box(x + side * 0.34, 0.3, z, 0.07, 0.65, 0.07, WOOD_DARK)
        b.hip_roof(x, 0.95, z, 0.9, 0.28, 0.6, r.roof)
        for i in range(10):
            a, radius = b.rng.uniform(0, 360), b.rng.uniform(6.0, 7.6)
            if abs(((a + 180) % 360) - 180) > 14:
                s = b.rng.uniform(0.7, 1.0)
                if _free(b, *polar(a, radius), 0.35):
                    r.trees[i % 2](b, *polar(a, radius), s=s)
        _chimney(b, mark, (78, -78), 6.8, 1.6)
    return build


def l3(r):
    def build(b, mark):
        x, z = polar(-38, 5.5)
        with b.at(x, 0, z, -38):  # market hall with stalls before it
            b.box(0, 0, -0.35, 3.0, 0.95, 1.3, r.wall)
            b.box(0, 0.95, -0.35, 3.12, 0.1, 1.42, r.trim)
            if r.style == "arap":
                for i in range(3):
                    _dome_on_drum(b, -1.0 + i, 1.05, -0.35, 0.4, 0.14, 0.34, r.wall, r.roof, windows=0)
            else:
                steep_roof(b, 0, 1.05, -0.35, 3.0, 0.75, 1.34, r.roof)
            for i in range(5):
                b.extrude(arch_points(0.42, 0.66, pointed=0.5), 0.07, DARK, x=-1.16 + i * 0.58, z=0.31)
            stall(b, -0.95, 1.15, 0, r.team)
            stall(b, 0.55, 1.2, -4, r.roof)
        _houses(b, r.style, ((98, 6.9), (-98, 6.9), (150, 6.8)))
    return build


def l4(r):
    def build(b, mark):
        roof = None if r.cap == "flat" else r.roof
        _city_walls(b, mark, r.wall, r.cap, roof, style=r.tower, band=r.band, h=r.height)
    return build


# =========================================================================
# Rus - log town, red kremlin, onion domes
# =========================================================================

DOMES = (col("#2f7fbf"), col("#3f9f62"), col("#c9432f"), col("#e2a92f"))
GILT = col("#f4bd35")


def rus_hall(b, mark):
    with _great_hall(b, mark) as hall_mark:
        b.box(0, 0, 0, 6.0, 0.4, 2.5, WHITE, taper=0.97)
        b.box(0, 0.4, -0.1, 5.4, 1.6, 1.9, RUS.wall)
        for i in range(9):
            px = -2.4 + i * 0.6
            window(b, px, 1.1, 0.86, w=0.2, h=0.46, frame=WHITE)
            b.box(px + 0.3, 0.4, 0.88, 0.08, 1.6, 0.06, WHITE)
        for px in (-1.85, 0, 1.85):
            steep_roof(b, px, 2.0, -0.1, 1.7, 1.15 if px == 0 else 0.85, 2.05, RUS.roof, ridge=0.25)
        onion(b, 0, 3.05, -0.1, 0.4, GILT, drum=WHITE)
        for px in (-2.8, 2.8):
            flag(hall_mark, "flag", px, 2.0, 0.9, 0.9, b)


def rus_monument(b, mark):
    x, z = polar(37, 6.0)
    with b.at(x, 0, z, -20):  # the white bell tower under a golden dome
        b.box(0, 0, 0, 2.0, 0.22, 2.0, RUS.trim)
        b.cyl(0, 0.22, 0, 0.68, 1.5, WHITE, seg=8, smooth=False, ry=22.5)
        b.cyl(0, 1.72, 0, 0.76, 0.12, RUS.wall, seg=8, smooth=False, ry=22.5)
        b.cyl(0, 1.84, 0, 0.5, 1.2, WHITE, seg=8, smooth=False, ry=22.5)
        for a in (0, 90, 180, 270):
            px, pz = polar(a, 0.47)
            lancet(b, px, 2.05, pz, w=0.22, h=0.6, ry=a)
        b.cyl(0, 3.04, 0, 0.58, 0.1, GILT, seg=12, mat="metal")
        onion(b, 0, 3.14, 0, 0.44, GILT, drum=WHITE, drum_h=0.45)


def rus_wonder(b, mark):
    x, z = polar(130, 5.95)
    with b.at(x, 0, z, 40, 0.92):  # a cluster of painted domes round one tent spire
        b.box(0, 0, 0, 3.1, 0.3, 3.1, WHITE)
        b.box(0, 0.3, 0, 2.3, 0.9, 2.3, RUS.wall)
        for i in range(8):
            a = i * 45
            px, pz = polar(a, 1.12)
            height = 1.5 if i % 2 == 0 else 1.05
            b.cyl(px, 0.3, pz, 0.3, height, RUS.wall if i % 2 == 0 else WHITE, seg=8, smooth=False)
            b.cyl(px, 0.3 + height, pz, 0.36, 0.08, WHITE, seg=8, smooth=False)
            onion(b, px, 0.38 + height, pz, 0.3, DOMES[(i // 2 + i) % 4])
        b.cyl(0, 1.2, 0, 0.55, 1.3, RUS.wall, seg=8, smooth=False)
        b.cyl(0, 2.5, 0, 0.66, 0.1, WHITE, seg=8, smooth=False)
        b.cone(0, 2.6, 0, 0.56, 1.7, WHITE, seg=8, smooth=False)
        onion(b, 0, 4.15, 0, 0.24, GILT)


def rus_keep(b, mark):
    y = 0.16
    _prism(b, _chamfer(1.74, 1.3), -0.2, y + 0.2, WHITE)
    a = 1.5
    with b.at(0, y, 0):
        for p0, p1 in (((a, a), (a, -a)), ((a, -a), (-a, -a)), ((-a, -a), (-a, a)), ((-a, a), (-0.45, a)),
                       ((0.45, a), (a, a))):
            wall(b, p0, p1, 0.86, RUS.wall, thick=0.24)
    for sx in (-1, 1):
        for sz in (-1, 1):
            tower_round(b, sx * a, sz * a, 0.3, 1.35, RUS.wall, roof="cone", roof_color=RUS.roof, y=y, band=WHITE)
    tower_square(b, 0, a, 0.8, 1.4, RUS.wall, roof="hip", roof_color=RUS.roof, y=y, taper=1.0)
    door(b, 0, y, a + 0.41, w=0.4, h=0.66, frame=WHITE)
    # the white church of the citadel
    b.box(0, y, -0.25, 1.5, 1.8, 1.4, WHITE)
    for px in (-0.45, 0, 0.45):
        lancet(b, px, y + 0.55, 0.46, w=0.18, h=0.75, frame=RUS.wall)
        b.extrude(arch_points(0.5, 0.36, pointed=0.3), 0.06, WHITE, x=px, y=y + 1.76, z=0.43)
    b.box(0, y + 1.8, -0.25, 1.58, 0.1, 1.48, col("#cfc7b6"))
    top = onion(b, 0, y + 1.9, -0.25, 0.44, GILT, drum=WHITE, drum_h=0.55)
    for sx in (-1, 1):
        for sz in (-1, 1):
            onion(b, sx * 0.55, y + 1.9, -0.25 + sz * 0.5, 0.2, DOMES[0], drum=WHITE, drum_h=0.24)
    flag(mark, "flag", 0, top - 0.3, -0.25, 0.7, b)


def rus_palace(b, mark):
    y = 0.18
    _prism(b, _chamfer(3.38, 2.3), -0.2, y + 0.2, WHITE)
    _prism(b, _chamfer(3.2, 2.15), y, 0.025, col("#cfc3ae"))

    def tower(x, z):
        tower_round(b, x, z, 0.3, 1.45, RUS.wall, roof="cone", roof_color=RUS.roof, y=y, slits=False, band=WHITE)

    _perimeter(b, y, 3.05, 1.9, 0.95, RUS.wall, 0.7, tower)
    # the Saviour's gate
    gz = 3.08
    b.box(0, y, gz, 1.35, 1.9, 0.62, RUS.wall)
    b.extrude(arch_points(0.7, 1.15, pointed=0.5), 0.06, WHITE, y=y, z=gz + 0.31)
    b.extrude(arch_points(0.54, 1.02, pointed=0.5), 0.06, DARK, y=y, z=gz + 0.33)
    b.box(0, y + 1.9, gz, 1.45, 0.12, 0.72, WHITE)
    b.box(0, y + 2.02, gz, 0.86, 0.8, 0.5, RUS.wall)
    clock(b, 0, y + 2.42, gz + 0.27, 0.3)
    b.box(0, y + 2.82, gz, 0.94, 0.09, 0.58, WHITE)
    spire(b, 0, y + 2.9, gz, 0.46, 1.5, RUS.roof)
    for sx in (-1, 1):
        flag(mark, "flag", sx * 0.82, y + 2.0, gz, 0.6, b)
    # the cathedral of five domes
    cz = -1.55
    b.box(0, y, cz, 2.3, 0.22, 2.0, col("#d8cfbd"))
    stairs(b, 0, cz + 1.4, 0, 1.0, 0.22, 0.4, MARBLE, y=y, steps=3)
    base = y + 0.22
    b.box(0, base, cz, 2.0, 2.1, 1.7, WHITE)
    for px in (-0.66, 0, 0.66):
        lancet(b, px, base + 0.7, cz + 0.86, w=0.2, h=0.9, frame=RUS.wall)
        b.extrude(arch_points(0.68, 0.46, pointed=0.3), 0.07, WHITE, x=px, y=base + 2.06, z=cz + 0.82)
    door(b, 0, base, cz + 0.86, w=0.4, h=0.62, frame=GILT)
    b.box(0, base + 2.1, cz, 2.1, 0.12, 1.8, col("#cfc7b6"))
    top = onion(b, 0, base + 2.2, cz, 0.56, GILT, drum=WHITE, drum_h=0.8)
    for sx in (-1, 1):
        for sz in (-1, 1):
            onion(b, sx * 0.72, base + 2.2, cz + sz * 0.6, 0.27, GILT, drum=WHITE, drum_h=0.38)
    flag(mark, "flag", 0, top - 0.2, cz, 0.8, b)
    # tsar's terem on the left, barracks on the right
    for sx, tall in ((-1, 1.5), (1, 1.0)):
        b.box(sx * 2.3, y, 0.2, 0.9, tall, 2.2, RUS.wall if sx < 0 else WHITE)
        b.box(sx * 2.3, y + tall, 0.2, 1.0, 0.08, 2.3, WHITE)
        for k in range(3):
            steep_roof(b, sx * 2.3, y + tall + 0.08, -0.5 + k * 0.7, 0.66, 0.75, 0.95, RUS.roof, ridge=0.2)
        for k in range(5):
            window(b, sx * 1.84, y + tall * 0.45, -0.6 + k * 0.4, ry=-sx * 90, w=0.18, h=0.34, frame=WHITE)
    onion(b, -2.3, y + 2.35, 0.2, 0.22, DOMES[3])
    for sx in (-1, 1):
        _lawn(b, sx * 1.1, y + 0.02, 1.5, 1.1, 1.3, edge=WHITE, flowers=18)
        pine(b, sx * 1.35, 1.9, s=0.9, y=y)
        pine(b, sx * 0.85, 1.15, s=0.7, y=y)


# =========================================================================
# Lehistan - whitewashed villages, brick walls, copper helmets
# =========================================================================

COPPER = col("#4f9a84")


def helmet(b, x, y, z, r, color=COPPER):
    """Baroque tower cap: bell, lantern and needle."""
    lathe(b, x, y, z, [(r * 1.2, 0), (r * 0.95, r * 0.35), (r * 1.0, r * 0.75), (r * 0.55, r * 1.2), (r * 0.3, r * 1.35)],
          color, mat="glaze")
    b.cyl(x, y + r * 1.35, z, r * 0.32, r * 0.55, WHITE, seg=8)
    lathe(b, x, y + r * 1.9, z, [(r * 0.45, 0), (r * 0.36, r * 0.25), (r * 0.08, r * 0.7), (r * 0.03, r * 1.0)], color,
          mat="glaze")
    _finial(b, x, y + r * 2.9, z, max(0.45, r * 1.4))
    return y + r * 3.3


def brick_tower(b, x, z, r, h, y=0.0):
    b.cyl(x, y, z, r * 1.12, h * 0.14, tuple(c * 0.85 for c in LEHISTAN.wall), seg=10, r_top=r)
    b.cyl(x, y, z, r, h, LEHISTAN.wall, seg=10, smooth=False)
    b.cyl(x, y + h, z, r * 1.14, 0.12, WHITE, seg=10)
    _window_ring(b, x, y + h * 0.66, z, r * 0.97, 5, r * 0.3, h * 0.16, frame=WHITE)
    return helmet(b, x, y + h + 0.12, z, r)


def arcade(b, x, z, w, y, h, n, stone, ry=0.0):
    with b.at(x, y, z, ry):
        step = w / n
        for i in range(n):
            px = -w / 2 + (i + 0.5) * step
            b.extrude(arch_points(step * 0.74, h * 0.9, pointed=0.15), 0.06, DARK, x=px)
            column(b, px - step / 2, 0.06, h, stone, r=0.05)
        column(b, w / 2, 0.06, h, stone, r=0.05)
        b.box(0, h - 0.04, 0.05, w + 0.14, 0.12, 0.16, stone)


def lehistan_hall(b, mark):
    with _great_hall(b, mark) as hall_mark:  # the cloth hall with its crested parapet
        b.box(0, 0, 0, 6.2, 0.3, 2.4, col("#cfc3ac"))
        b.box(0, 0.3, -0.15, 5.6, 1.9, 1.7, col("#e6d3ae"))
        arcade(b, 0, 0.72, 5.6, 0.3, 0.9, 9, WHITE)
        for i in range(9):
            window(b, -2.45 + i * 0.61, 1.45, 0.72, w=0.2, h=0.38, frame=LEHISTAN.wall)
        b.box(0, 2.2, -0.15, 5.8, 0.14, 1.9, LEHISTAN.wall)
        for i in range(12):
            px = -2.65 + i * 0.48
            b.extrude([(-0.16, 0), (-0.16, 0.24), (-0.08, 0.24), (0, 0.46), (0.08, 0.24), (0.16, 0.24), (0.16, 0)], 0.1,
                      col("#e6d3ae"), x=px, y=2.34, z=0.72)
        steep_roof(b, 0, 2.34, -0.2, 5.4, 0.6, 1.5, LEHISTAN.roof)
        for px in (-2.7, 2.7):
            b.box(px, 0.3, 0.6, 0.6, 2.5, 0.6, col("#e6d3ae"))
            helmet(b, px, 2.8, 0.6, 0.3)
            flag(hall_mark, "flag", px, 4.0, 0.6, 0.8, b)


def lehistan_monument(b, mark):
    x, z = polar(37, 6.0)
    with b.at(x, 0, z, -20):  # town hall tower with its clock
        b.box(0, 0, 0, 2.0, 0.22, 2.0, col("#cfc3ac"))
        b.box(0, 0.22, 0, 1.0, 2.9, 1.0, LEHISTAN.wall, taper=0.92)
        for level in (1.1, 2.2, 3.05):
            b.box(0, level, 0, 1.08, 0.1, 1.08, WHITE)
        door(b, 0, 0.22, 0.5, w=0.36, h=0.6, frame=WHITE)
        window(b, 0, 1.45, 0.49, w=0.24, h=0.46, frame=WHITE)
        clock(b, 0, 2.66, 0.49, 0.28)
        helmet(b, 0, 3.15, 0, 0.52)


def lehistan_wonder(b, mark):
    x, z = polar(130, 5.95)
    with b.at(x, 0, z, 40, 0.92):  # cathedral with a golden-domed chapel
        b.box(0, 0, 0, 3.3, 0.22, 2.8, col("#cfc3ac"))
        nave(b, -0.1, -0.35, 2.5, 1.5, 1.1, LEHISTAN.wall, LEHISTAN.roof, 0.95, windows=4, y=0.22)
        brick_tower(b, -1.35, 0.55, 0.36, 2.7, y=0.22)
        brick_tower(b, 1.3, -0.95, 0.3, 2.1, y=0.22)
        b.box(0.75, 0.22, 0.6, 1.0, 1.15, 0.9, col("#d8c7a2"))
        column(b, 0.35, 1.08, 1.1, WHITE, y=0.22, r=0.07)
        column(b, 1.15, 1.08, 1.1, WHITE, y=0.22, r=0.07)
        door(b, 0.75, 0.22, 1.06, w=0.36, h=0.6, frame=WHITE)
        _dome_on_drum(b, 0.75, 1.37, 0.6, 0.48, 0.34, 0.5, col("#d8c7a2"), GILT, mat="metal")


def lehistan_keep(b, mark):
    y = 0.16
    _prism(b, _chamfer(1.74, 1.3), -0.2, y + 0.2, col("#a89478"))
    a = 1.5
    with b.at(0, y, 0):
        for p0, p1 in (((a, a), (a, -a)), ((a, -a), (-a, -a)), ((-a, -a), (-a, a)), ((-a, a), (-0.45, a)),
                       ((0.45, a), (a, a))):
            wall(b, p0, p1, 0.8, LEHISTAN.wall, thick=0.24)
    for sx in (-1, 1):
        tower_round(b, sx * a, a, 0.3, 1.3, LEHISTAN.wall, roof="cone", roof_color=LEHISTAN.roof, y=y, band=WHITE)
        tower_round(b, sx * a, -a, 0.3, 1.3, LEHISTAN.wall, roof="cone", roof_color=LEHISTAN.roof, y=y, band=WHITE)
    door(b, 0, y, a + 0.02, w=0.5, h=0.7, frame=WHITE)
    b.box(0.25, y, -0.45, 2.1, 1.55, 1.2, col("#e6d3ae"))
    arcade(b, 0.25, 0.19, 2.0, y, 0.65, 4, WHITE)
    for k in range(4):
        window(b, -0.5 + k * 0.5, y + 0.95, 0.17, w=0.2, h=0.36, frame=LEHISTAN.wall)
    steep_roof(b, 0.25, y + 1.55, -0.45, 2.1, 0.95, 1.2, LEHISTAN.roof, ridge=0.6)
    top = brick_tower(b, -0.95, -0.55, 0.48, 3.0, y=y)
    flag(mark, "flag", -0.95, top - 0.35, -0.55, 0.75, b)
    flag(mark, "flag", 1.5, y + 2.0, a, 0.5, b)


def lehistan_palace(b, mark):
    y = 0.18
    wing = col("#e6d3ae")
    _prism(b, _chamfer(3.38, 2.3), -0.2, y + 0.2, col("#a89478"))
    _prism(b, _chamfer(3.2, 2.15), y, 0.025, col("#cdbb96"))

    def tower(x, z):
        tower_round(b, x, z, 0.3, 1.2, LEHISTAN.wall, roof="cone", roof_color=LEHISTAN.roof, y=y, slits=False, band=WHITE)

    _perimeter(b, y, 3.05, 1.9, 0.85, LEHISTAN.wall, 0.7, tower)
    gz = 3.08
    for sx in (-1, 1):
        brick_tower(b, sx * 0.85, gz, 0.36, 1.8, y=y)
    b.box(0, y, gz, 1.0, 1.4, 0.5, LEHISTAN.wall)
    b.extrude(arch_points(0.66, 1.05, pointed=0.3), 0.05, DARK, y=y, z=gz + 0.26)
    steep_roof(b, 0, y + 1.4, gz, 1.1, 0.5, 0.6, LEHISTAN.roof)
    # arcaded wings round the court
    for x, z, w, d, ry in ((0, -2.0, 4.2, 1.1, 0), (-2.35, -0.3, 2.3, 0.85, 90), (2.35, -0.3, 2.3, 0.85, -90)):
        with b.at(x, y, z, ry):
            b.box(0, 0, 0, w, 1.75, d, wing)
            arcade(b, 0, d / 2 + 0.02, w - 0.2, 0, 0.72, int(w / 0.5), WHITE)
            arcade(b, 0, d / 2 + 0.02, w - 0.2, 0.8, 0.66, int(w / 0.5), WHITE)
            b.box(0, 1.75, 0, w + 0.14, 0.1, d + 0.14, LEHISTAN.wall)
            steep_roof(b, 0, 1.85, 0, w, 0.85, d, LEHISTAN.roof)
    top = brick_tower(b, -2.25, -2.0, 0.55, 3.3, y=y)
    brick_tower(b, 2.25, -2.0, 0.44, 2.7, y=y)
    flag(mark, "flag", -2.25, top - 0.4, -2.0, 0.85, b)
    b.box(0, y, -2.0, 1.5, 2.4, 1.3, wing)
    door(b, 0, y, -1.33, w=0.5, h=0.85, frame=GILT)
    lancet(b, 0, y + 1.3, -1.34, w=0.34, h=0.8, frame=LEHISTAN.wall)
    _dome_on_drum(b, 0, y + 2.4, -2.0, 0.7, 0.45, 0.7, wing, GILT, mat="metal")
    b.box(0, y + 0.02, 1.0, 0.7, 0.035, 3.6, MARBLE)
    for sx in (-1, 1):
        _lawn(b, sx * 1.05, y + 0.02, 0.75, 1.15, 1.25, edge=MARBLE, flowers=20)
        _lawn(b, sx * 1.05, y + 0.02, 2.15, 1.15, 0.9, edge=MARBLE, flowers=14)
        oak(b, sx * 1.1, 2.1, s=0.7, y=y)
        flag(mark, "flag", sx * 0.85, y + 3.2, gz, 0.55, b)
    _fountain(b, 0, y + 0.03, 0.9, 0.45, col("#b9a98c"))


# =========================================================================
# Alman - half-timbered towns, slate spires, Gothic stone
# =========================================================================

SLATE = ALMAN.roof
PALE = col("#d9d3c6")


def stepped_gable(b, x, y, z, w, h, stone, ry=0.0):
    half = w / 2
    profile = [(-half, 0)]
    for i in range(4):
        profile += [(-half + i * w / 9, (i + 1) * h / 5), (-half + (i + 1) * w / 9, (i + 1) * h / 5)]
    profile += [(-w / 18, h), (w / 18, h)]
    for i in range(3, -1, -1):
        profile += [(half - (i + 1) * w / 9, (i + 1) * h / 5), (half - i * w / 9, (i + 1) * h / 5)]
    profile.append((half, 0))
    b.extrude(profile, 0.12, stone, x=x, y=y, z=z, ry=ry)


def slate_tower(b, x, z, r, h, color, y=0.0, finial=True):
    b.cyl(x, y, z, r, h, color, seg=12)
    b.cyl(x, y + h, z, r * 1.16, 0.12, ALMAN.trim, seg=12)
    _window_ring(b, x, y + h * 0.68, z, r * 0.97, 5, r * 0.28, h * 0.15)
    spire(b, x, y + h + 0.12, z, r * 1.2, r * 3.4, SLATE, seg=12, finial=finial)
    return y + h + 0.12 + r * 3.4


def alman_hall(b, mark):
    with _great_hall(b, mark) as hall_mark:  # the Gothic town hall
        b.box(0, 0, 0, 6.0, 0.3, 2.4, ALMAN.trim)
        b.box(0, 0.3, -0.15, 5.2, 1.8, 1.8, ALMAN.wall)
        arcade(b, 0, 0.77, 5.2, 0.3, 0.75, 8, PALE)
        for i in range(8):
            lancet(b, -2.27 + i * 0.65, 1.2, 0.77, w=0.2, h=0.66)
        steep_roof(b, 0, 2.1, -0.15, 5.2, 1.15, 1.8, SLATE, ridge=0.96)
        for px in (-1.9, 0, 1.9):
            stepped_gable(b, px, 2.1, 0.74, 1.1, 1.3, ALMAN.wall)
            lancet(b, px, 2.3, 0.82, w=0.22, h=0.55)
        for px in (-2.7, 2.7):
            top = slate_tower(b, px, 0.55, 0.3, 2.5, ALMAN.wall)
            flag(hall_mark, "flag", px, top - 0.3, 0.55, 0.7, b)


def alman_monument(b, mark):
    x, z = polar(37, 6.0)
    with b.at(x, 0, z, -20):  # a single tall spire
        b.box(0, 0, 0, 2.0, 0.22, 2.0, ALMAN.trim)
        church_tower(b, 0, 0, 0.95, 2.9, ALMAN.wall, SLATE, 2.2, clocked=True, y=0.22)


def alman_wonder(b, mark):
    x, z = polar(130, 5.95)
    with b.at(x, 0, z, 40, 0.92):  # the cathedral of the twin spires
        b.box(0, 0, 0, 3.0, 0.22, 3.0, ALMAN.trim)
        nave(b, 0, -0.55, 2.3, 1.9, 1.15, ALMAN.wall, SLATE, 1.1, ry=90, windows=4, y=0.22)
        nave(b, 0, -0.55, 2.2, 1.5, 0.8, ALMAN.wall, SLATE, 0.8, windows=4, y=0.22)
        for sx in (-1, 1):
            church_tower(b, sx * 0.55, 0.85, 0.72, 2.9, ALMAN.wall, SLATE, 2.3, y=0.22)
        b.box(0, 0.22, 0.95, 0.5, 2.1, 0.4, ALMAN.wall)
        stepped_gable(b, 0, 2.32, 1.14, 0.55, 0.7, ALMAN.wall)
        rose(b, 0, 1.55, 1.18, 0.26)
        door(b, 0, 0.22, 1.16, w=0.34, h=0.66, frame=PALE)
        spire(b, 0, 3.2, -0.55, 0.16, 1.1, SLATE)


def alman_keep(b, mark):
    y = 0.16
    _prism(b, _chamfer(1.74, 1.3), -0.2, y + 0.3, col("#7d756a"))
    a = 1.5
    with b.at(0, y, 0):
        for p0, p1 in (((a, a), (a, -a)), ((a, -a), (-a, -a)), ((-a, -a), (-a, a)), ((-a, a), (-0.45, a)),
                       ((0.45, a), (a, a))):
            wall(b, p0, p1, 0.95, ALMAN.wall, thick=0.26)
    for sx, sz in ((-1, 1), (1, 1), (1, -1)):
        slate_tower(b, sx * a, sz * a, 0.3, 1.45, ALMAN.wall, y=y)
    b.box(0, y + 0.85, a, 0.9, 0.4, 0.36, ALMAN.wall)
    merlons(b, 0, y + 1.25, a, 0.86, ALMAN.wall, size=0.12, h=0.14)
    door(b, 0, y, a, w=0.56, h=0.82, frame=PALE)
    # the bergfried and the hall beside it
    b.box(-0.75, y, -0.55, 1.05, 3.1, 1.05, ALMAN.wall, taper=0.94)
    for wy in (1.5, 2.3):
        window(b, -0.75, y + wy, -0.03, w=0.18, h=0.36, frame=PALE)
    b.box(-0.75, y + 3.1, -0.55, 1.2, 0.18, 1.2, ALMAN.trim)
    spire(b, -0.75, y + 3.28, -0.55, 0.78, 1.5, SLATE, seg=4)
    b.box(0.55, y, -0.45, 1.55, 1.35, 1.1, col("#e7ddc8"))
    for px in (0.0, 0.55, 1.1):
        b.box(px, y, 0.11, 0.06, 1.35, 0.04, WOOD_DARK)
        window(b, px + 0.27, y + 0.75, 0.11, w=0.18, h=0.3, frame=WOOD_DARK)
    b.box(0.55, y + 0.65, 0.11, 1.58, 0.07, 0.04, WOOD_DARK)
    steep_roof(b, 0.55, y + 1.35, -0.45, 1.6, 0.85, 1.15, col("#a63d2f"), ridge=0.7)
    flag(mark, "flag", -0.75, y + 4.75, -0.55, 0.75, b)
    flag(mark, "flag", 1.5, y + 2.9, a, 0.5, b)


def alman_palace(b, mark):
    y = 0.18
    _prism(b, _chamfer(3.38, 2.3), -0.2, y + 0.2, col("#7d756a"))
    _prism(b, _chamfer(3.2, 2.15), y, 0.025, col("#c2b8a4"))

    def tower(x, z):
        slate_tower(b, x, z, 0.29, 1.35, ALMAN.wall, y=y)

    _perimeter(b, y, 3.05, 1.9, 0.95, ALMAN.wall, 0.7, tower)
    gz = 3.08
    for sx in (-1, 1):
        slate_tower(b, sx * 0.86, gz, 0.38, 2.2, PALE, y=y)
        _banner(b, sx * 0.86, y + 0.7, gz + 0.42, 0.28, 0.86, ALMAN.team)
        flag(mark, "flag", sx * 0.86, y + 3.55, gz, 0.55, b)
    b.box(0, y, gz, 1.05, 1.55, 0.52, PALE)
    b.extrude(arch_points(0.7, 1.15, pointed=0.6), 0.05, DARK, y=y, z=gz + 0.27)
    stepped_gable(b, 0, y + 1.55, gz + 0.14, 1.0, 0.75, PALE)
    # the white palace at the back
    cz = -1.75
    b.box(0, y, cz, 4.1, 0.35, 1.9, ALMAN.trim)
    stairs(b, 0, -0.5, 0, 1.1, 0.35, 0.42, MARBLE, y=y, steps=4)
    base = y + 0.35
    b.box(0, base, cz - 0.1, 3.8, 1.9, 1.3, PALE)
    for k in range(10):
        px = -1.7 + k * 0.378
        lancet(b, px, base + 0.25, cz + 0.56, w=0.16, h=0.56)
        lancet(b, px, base + 1.1, cz + 0.56, w=0.16, h=0.56)
    b.box(0, base + 1.9, cz - 0.1, 3.95, 0.12, 1.45, ALMAN.trim)
    steep_roof(b, 0, base + 2.02, cz - 0.1, 3.8, 1.2, 1.32, SLATE, ridge=0.9)
    for px in (-1.15, 1.15):
        stepped_gable(b, px, base + 1.9, cz + 0.6, 0.9, 1.1, PALE)
        lancet(b, px, base + 2.15, cz + 0.68, w=0.18, h=0.46)
    slate_tower(b, -2.05, cz + 0.35, 0.4, 3.0, PALE, y=y)
    top = slate_tower(b, 2.0, cz - 0.25, 0.52, 3.9, PALE, y=y)
    for sx in (-1, 1):
        slate_tower(b, sx * 0.55, cz + 0.6, 0.17, 2.9, PALE, y=y, finial=False)
    b.box(0, base, cz + 0.45, 0.85, 2.5, 0.45, PALE)
    door(b, 0, base, cz + 0.68, w=0.44, h=0.8, frame=ALMAN.trim)
    rose(b, 0, base + 1.6, cz + 0.69, 0.26)
    spire(b, 0, base + 2.5, cz + 0.45, 0.62, 1.4, SLATE, seg=4)
    flag(mark, "flag", 2.0, top - 0.3, cz - 0.25, 0.85, b)
    b.box(0, y + 0.02, 1.1, 0.7, 0.035, 3.6, MARBLE)
    for sx in (-1, 1):
        _lawn(b, sx * 1.3, y + 0.02, 0.35, 1.5, 1.1, edge=PALE, flowers=18)
        _lawn(b, sx * 1.2, y + 0.02, 2.0, 1.3, 0.95, edge=PALE, flowers=14)
        for px, pz in ((0.62, 0.0), (1.95, 0.0), (0.62, 2.3)):
            pine(b, sx * px, pz, s=0.7, y=y)
    _fountain(b, 0, y + 0.03, 1.1, 0.48, ALMAN.trim)


# =========================================================================
# Fransa - pale limestone, blue slate, many chimneys
# =========================================================================

BLUE = FRANSA.roof
CREAM = FRANSA.wall


def chimney(b, x, y, z, h=0.5):
    b.box(x, y, z, 0.16, h, 0.2, CREAM)
    b.box(x, y + h, z, 0.21, 0.07, 0.25, FRANSA.trim)
    b.box(x, y + h * 0.55, z, 0.19, 0.05, 0.23, col("#a8564a"))


def dormer(b, x, y, z, ry=0.0):
    with b.at(x, y, z, ry):
        b.box(0, 0, 0, 0.3, 0.32, 0.24, CREAM)
        window(b, 0, 0.05, 0.12, w=0.13, h=0.2, frame=WHITE)
        spire(b, 0, 0.32, 0, 0.24, 0.34, BLUE, seg=4, finial=False)


def chateau_tower(b, x, z, r, h, y=0.0, finial=True):
    b.cyl(x, y, z, r * 1.08, h * 0.12, FRANSA.trim, seg=14)
    b.cyl(x, y, z, r, h, CREAM, seg=14)
    for level in (0.36, 0.68):
        b.cyl(x, y + h * level, z, r * 1.04, 0.06, FRANSA.trim, seg=14)
        _window_ring(b, x, y + h * level + 0.14, z, r * 0.97, 6, r * 0.26, h * 0.17, frame=WHITE)
    b.cyl(x, y + h, z, r * 1.16, 0.12, FRANSA.trim, seg=14)
    spire(b, x, y + h + 0.12, z, r * 1.18, r * 2.9, BLUE, seg=14, finial=finial)
    return y + h + 0.12 + r * 2.9


def fransa_hall(b, mark):
    with _great_hall(b, mark) as hall_mark:
        b.box(0, 0, 0, 6.2, 0.32, 2.4, FRANSA.trim)
        b.box(0, 0.32, -0.15, 5.2, 1.7, 1.7, CREAM)
        for i in range(9):
            px = -2.35 + i * 0.59
            window(b, px, 0.62, 0.72, w=0.22, h=0.46, frame=WHITE)
            window(b, px, 1.35, 0.72, w=0.22, h=0.4, frame=WHITE)
        b.box(0, 2.02, -0.15, 5.35, 0.1, 1.85, FRANSA.trim)
        steep_roof(b, 0, 2.12, -0.15, 5.2, 1.15, 1.7, BLUE, ridge=0.86)
        for px in (-1.6, -0.55, 0.55, 1.6):
            dormer(b, px, 2.2, 0.52)
            chimney(b, px + 0.5, 2.75, -0.45)
        for px in (-2.75, 2.75):
            top = chateau_tower(b, px, 0.45, 0.42, 2.45)
            flag(hall_mark, "flag", px, top - 0.3, 0.45, 0.7, b)
        door(b, 0, 0.32, 0.72, w=0.55, h=0.9, frame=FRANSA.trim)


def fransa_monument(b, mark):
    x, z = polar(37, 6.0)
    with b.at(x, 0, z, -20):  # a triumphal arch
        b.box(0, 0, 0, 2.6, 0.2, 1.5, FRANSA.trim)
        for sx in (-1, 1):
            b.box(sx * 0.78, 0.2, 0, 0.62, 1.9, 0.9, CREAM)
            b.box(sx * 0.78, 0.45, 0.46, 0.36, 0.8, 0.05, FRANSA.trim)
            column(b, sx * 1.04, 0.52, 1.6, WHITE, y=0.2, r=0.07)
            column(b, sx * 0.52, 0.52, 1.6, WHITE, y=0.2, r=0.07)
        b.box(0, 1.55, 0, 0.96, 0.55, 0.9, CREAM)
        b.extrude([(-0.48, 0), (-0.48, 0.3), (0.48, 0.3), (0.48, 0)] + [(math.cos(i / 8 * math.pi) * 0.47,
                  -math.sin(i / 8 * math.pi) * 0.001 + math.sin(i / 8 * math.pi) * 0.24) for i in range(1, 8)],
                  0.86, CREAM, y=1.3)
        b.box(0, 2.1, 0, 2.4, 0.18, 1.05, FRANSA.trim)
        b.box(0, 2.28, 0, 2.2, 0.55, 0.9, CREAM)
        b.box(0, 2.83, 0, 2.35, 0.12, 1.02, FRANSA.trim)
        for sx in (-1, 0, 1):
            _finial(b, sx * 0.8, 2.97, 0, 1.0)


def fransa_wonder(b, mark):
    x, z = polar(130, 5.95)
    with b.at(x, 0, z, 40, 0.92):  # Our Lady: two square towers, a rose window, a slender flèche
        b.box(0, 0, 0, 3.0, 0.22, 3.0, FRANSA.trim)
        nave(b, 0, -0.6, 2.2, 1.8, 1.2, CREAM, BLUE, 0.95, ry=90, windows=4, y=0.22)
        for sx in (-1, 1):
            church_tower(b, sx * 0.62, 0.8, 0.74, 3.0, CREAM, BLUE, 0, y=0.22, pinnacles=False)
        b.box(0, 0.22, 0.82, 0.56, 2.2, 0.56, CREAM)
        rose(b, 0, 1.6, 1.12, 0.3)
        for px in (-0.62, 0, 0.62):
            b.extrude(arch_points(0.36, 0.72, pointed=0.6), 0.05, FRANSA.trim, x=px, y=0.22, z=1.17)
            b.extrude(arch_points(0.24, 0.6, pointed=0.6), 0.05, DARK, x=px, y=0.22, z=1.19)
        spire(b, 0, 2.95, -0.55, 0.17, 1.5, BLUE)


def fransa_keep(b, mark):
    y = 0.16
    _prism(b, _chamfer(1.74, 1.3), -0.2, y + 0.2, FRANSA.trim)
    a = 1.45
    with b.at(0, y, 0):
        for p0, p1 in (((a, a), (a, -a)), ((a, -a), (-a, -a)), ((-a, -a), (-a, a)), ((-a, a), (-0.45, a)),
                       ((0.45, a), (a, a))):
            wall(b, p0, p1, 0.8, CREAM, thick=0.22)
    for sx in (-1, 1):
        for sz in (-1, 1):
            chateau_tower(b, sx * a, sz * a, 0.34, 1.5, y=y)
    door(b, 0, y, a + 0.02, w=0.56, h=0.74, frame=FRANSA.trim)
    b.box(0, y, -0.35, 1.9, 1.75, 1.3, CREAM)
    for px in (-0.6, 0, 0.6):
        window(b, px, y + 0.5, 0.31, w=0.24, h=0.42, frame=WHITE)
        window(b, px, y + 1.15, 0.31, w=0.24, h=0.4, frame=WHITE)
    b.box(0, y + 1.75, -0.35, 2.02, 0.1, 1.42, FRANSA.trim)
    steep_roof(b, 0, y + 1.85, -0.35, 1.9, 1.2, 1.3, BLUE, ridge=0.55)
    for px in (-0.45, 0.45):
        dormer(b, px, y + 1.92, 0.14)
        chimney(b, px * 1.6, y + 2.3, -0.6)
    flag(mark, "flag", 0, y + 3.1, -0.35, 0.75, b)


def fransa_palace(b, mark):
    y = 0.18
    _prism(b, _chamfer(3.38, 2.3), -0.2, y + 0.2, FRANSA.trim)
    _prism(b, _chamfer(3.2, 2.15), y, 0.025, col("#d6cab0"))

    def tower(x, z):
        chateau_tower(b, x, z, 0.3, 1.0, y=y, finial=False)

    _perimeter(b, y, 3.05, 1.9, 0.7, CREAM, 0.75, tower, thick=0.22)
    gz = 3.08
    for sx in (-1, 1):
        chateau_tower(b, sx * 0.9, gz, 0.34, 1.5, y=y)
        _banner(b, sx * 0.9, y + 0.55, gz + 0.38, 0.26, 0.76, FRANSA.team)
        flag(mark, "flag", sx * 0.9, y + 2.55, gz, 0.55, b)
    # the great château: a square keep between four drums, a forest of roofs above
    cz = -1.55
    b.box(0, y, cz, 4.4, 0.25, 2.2, FRANSA.trim)
    stairs(b, 0, -0.2, 0, 1.2, 0.25, 0.32, MARBLE, y=y, steps=3)
    base = y + 0.25
    for x, w in ((-1.55, 1.2), (1.55, 1.2)):
        b.box(x, base, cz - 0.1, w, 1.4, 1.15, CREAM)
        steep_roof(b, x, base + 1.4, cz - 0.1, w, 0.85, 1.15, BLUE, ridge=0.7)
        for px in (-0.3, 0.3):
            window(b, x + px, base + 0.25, cz + 0.49, w=0.2, h=0.4, frame=WHITE)
            window(b, x + px, base + 0.85, cz + 0.49, w=0.2, h=0.36, frame=WHITE)
            dormer(b, x + px, base + 1.46, cz + 0.4)
    b.box(0, base, cz, 2.0, 2.15, 1.6, CREAM)
    for level in (0.72, 1.44, 2.15):
        b.box(0, base + level, cz, 2.12, 0.09, 1.72, FRANSA.trim)
    for px in (-0.55, 0, 0.55):
        window(b, px, base + 0.92, cz + 0.81, w=0.22, h=0.44, frame=WHITE)
        window(b, px, base + 1.62, cz + 0.81, w=0.22, h=0.4, frame=WHITE)
    door(b, 0, base, cz + 0.81, w=0.5, h=0.66, frame=FRANSA.trim)
    for sx in (-1, 1):
        chateau_tower(b, sx * 1.05, cz + 0.72, 0.36, 2.45, y=base)
        chateau_tower(b, sx * 2.25, cz - 0.1, 0.42, 1.65, y=base)
    steep_roof(b, 0, base + 2.24, cz - 0.1, 1.9, 1.25, 1.4, BLUE, ridge=0.45)
    for px, pz in ((-0.7, 0.35), (0.7, 0.35), (-0.55, -0.5), (0.55, -0.5)):
        chimney(b, px, base + 2.5, cz + pz, 0.95)
    # the lantern tower at the summit
    b.cyl(0, base + 3.35, cz - 0.1, 0.3, 0.55, CREAM, seg=8)
    _window_ring(b, 0, base + 3.45, cz - 0.1, 0.29, 8, 0.1, 0.32)
    spire(b, 0, base + 3.9, cz - 0.1, 0.36, 0.9, BLUE)
    flag(mark, "flag", 0, base + 5.0, cz - 0.1, 0.85, b)
    # parterre gardens
    b.box(0, y + 0.02, 1.35, 0.6, 0.035, 3.3, MARBLE)
    b.box(0, y + 0.02, 1.35, 4.4, 0.03, 0.4, MARBLE)
    for sx in (-1, 1):
        _lawn(b, sx * 1.3, y + 0.02, 0.62, 1.5, 0.86, edge=MARBLE, flowers=30, colors=("#3b4fd1", "#ffffff", "#e0394f"))
        _lawn(b, sx * 1.16, y + 0.02, 2.06, 1.3, 0.8, edge=MARBLE, flowers=24, colors=("#ffd23f", "#ffffff"))
        for px, pz in ((0.56, 0.24), (2.0, 0.24), (0.56, 2.44), (1.76, 2.44)):
            cypress(b, sx * px, pz, y=y, s=0.55)
    _fountain(b, 0, y + 0.03, 1.35, 0.55, FRANSA.trim)


# =========================================================================
# İngiliz - honey stone, battlements, the clock tower
# =========================================================================

HONEY = INGILIZ.wall
DRESSED = INGILIZ.trim


def keep_block(b, x, z, w, h, d, y=0.0, stone=HONEY, turrets=True):
    """Norman stonework: pilaster strips, round-headed windows and a crenellated top."""
    with b.at(x, y, z):
        b.box(0, 0, 0, w * 1.08, 0.2, d * 1.08, DRESSED, taper=0.95)
        b.box(0, 0, 0, w, h, d, stone)
        for px in (-w / 2, -w / 6, w / 6, w / 2):
            b.box(px, 0, d / 2, 0.11, h, 0.07, DRESSED)
        for level in (0.34, 0.66):
            for px in (-w / 3, 0, w / 3):
                window(b, px, h * level, d / 2 + 0.01, w=0.15, h=0.3, frame=DRESSED)
        b.box(0, h, 0, w + 0.14, 0.14, d + 0.14, DRESSED)
        for a, side in ((0, w), (180, w), (90, d), (270, d)):
            px, pz = polar(a, (d if a in (0, 180) else w) / 2 + 0.02)
            merlons(b, px, h + 0.14, pz, side, stone, ry=a, size=0.13, h=0.17)
        if turrets:
            for sx in (-1, 1):
                for sz in (-1, 1):
                    px, pz = sx * w / 2, sz * d / 2
                    b.box(px, 0, pz, 0.3, h + 0.55, 0.3, stone)
                    b.box(px, h + 0.55, pz, 0.38, 0.1, 0.38, DRESSED)
                    spire(b, px, h + 0.65, pz, 0.2, 0.45, INGILIZ.roof, seg=8)


def ingiliz_hall(b, mark):
    with _great_hall(b, mark) as hall_mark:
        b.box(0, 0, 0, 6.2, 0.3, 2.4, DRESSED)
        nave(b, 0, -0.15, 4.6, 1.7, 1.6, HONEY, INGILIZ.roof, 1.05, windows=7, y=0.3)
        for px in (-2.65, 2.65):
            tower_square(b, px, 0.3, 0.85, 2.6, HONEY, roof="flat", y=0.3, taper=0.96)
            flag(hall_mark, "flag", px, 3.1, 0.3, 0.8, b)
        door(b, 0, 0.3, 0.66, w=0.6, h=0.95, frame=DRESSED)


def ingiliz_monument(b, mark):
    x, z = polar(37, 6.0)
    with b.at(x, 0, z, -20):  # the great clock tower
        b.box(0, 0, 0, 1.9, 0.22, 1.9, DRESSED)
        b.box(0, 0.22, 0, 0.86, 2.6, 0.86, HONEY)
        for sx in (-1, 1):
            for sz in (-1, 1):
                b.box(sx * 0.43, 0.22, sz * 0.43, 0.13, 2.6, 0.13, DRESSED)
        for i in range(4):
            window(b, 0, 0.6 + i * 0.55, 0.435, w=0.22, h=0.34, frame=DRESSED)
        b.box(0, 2.82, 0, 1.06, 0.85, 1.06, DRESSED)
        clock(b, 0, 3.25, 0.54, 0.34)
        for a in (-90, 90):
            px, pz = polar(a, 0.54)
            clock(b, px, 3.25, pz, 0.34, ry=a)
        b.box(0, 3.67, 0, 1.16, 0.12, 1.16, GOLD, mat="metal")
        b.box(0, 3.79, 0, 0.66, 0.45, 0.66, HONEY)
        for px in (-0.18, 0.18):
            lancet(b, px, 3.82, 0.33, w=0.14, h=0.32, frame=GOLD)
        spire(b, 0, 4.24, 0, 0.55, 1.35, INGILIZ.roof, seg=4)


def ingiliz_wonder(b, mark):
    x, z = polar(130, 5.95)
    with b.at(x, 0, z, 40, 0.92):  # the abbey with its west towers and flying buttresses
        b.box(0, 0, 0, 3.2, 0.22, 3.0, DRESSED)
        nave(b, 0, -0.5, 2.4, 1.9, 1.0, HONEY, INGILIZ.roof, 0.8, ry=90, windows=5, buttress=False, y=0.22)
        for sx in (-1, 1):
            church_tower(b, sx * 0.56, 0.85, 0.66, 3.1, HONEY, INGILIZ.roof, 0, y=0.22)
            b.box(sx * 1.05, 0.22, -0.5, 0.3, 1.0, 2.2, HONEY)
            for k in range(4):
                pz = -1.4 + k * 0.6
                spire(b, sx * 1.05, 1.22, pz, 0.1, 0.35, HONEY, seg=4, finial=False)
                b.limb((sx * 1.02, 1.3, pz), (sx * 0.52, 1.85, pz), 0.045, 0.045, DRESSED, seg=5)
        b.box(0, 0.22, 0.85, 0.48, 2.0, 0.5, HONEY)
        rose(b, 0, 1.65, 1.13, 0.22)
        door(b, 0, 0.22, 1.11, w=0.34, h=0.7, frame=DRESSED)


def ingiliz_keep(b, mark):
    y = 0.16
    _prism(b, _chamfer(1.74, 1.3), -0.2, y + 0.2, col("#8f8672"))
    a = 1.55
    with b.at(0, y, 0):
        for p0, p1 in (((a, a), (a, -a)), ((a, -a), (-a, -a)), ((-a, -a), (-a, a)), ((-a, a), (-0.45, a)),
                       ((0.45, a), (a, a))):
            wall(b, p0, p1, 0.7, HONEY, thick=0.22)
    for sx in (-1, 1):
        for sz in (-1, 1):
            tower_square(b, sx * a, sz * a, 0.5, 1.05, HONEY, roof="flat", y=y)
    door(b, 0, y, a + 0.02, w=0.56, h=0.66, frame=DRESSED)
    keep_block(b, 0, -0.3, 1.7, 2.35, 1.5, y=y, stone=col("#d8cbae"))
    door(b, 0, y, 0.48, w=0.36, h=0.6, frame=DRESSED)
    flag(mark, "flag", 0, y + 3.0, -0.3, 0.85, b)


def ingiliz_palace(b, mark):
    y = 0.18
    _prism(b, _chamfer(3.38, 2.3), -0.2, y + 0.2, col("#8f8672"))
    _prism(b, _chamfer(3.2, 2.15), y, 0.025, col("#c7b995"))

    def tower(x, z):
        tower_round(b, x, z, 0.34, 1.35, HONEY, roof="flat", y=y, slits=False, band=DRESSED)

    _perimeter(b, y, 3.05, 1.9, 0.95, HONEY, 0.7, tower)
    gz = 3.08
    for sx in (-1, 1):
        tower_round(b, sx * 0.85, gz, 0.45, 2.0, HONEY, roof="flat", y=y, band=DRESSED)
        _banner(b, sx * 0.85, y + 0.7, gz + 0.48, 0.3, 0.86, INGILIZ.team)
        flag(mark, "flag", sx * 0.85, y + 2.4, gz, 0.6, b)
    b.box(0, y, gz, 1.05, 1.6, 0.55, HONEY)
    merlons(b, 0, y + 1.6, gz + 0.2, 1.0, HONEY, size=0.12, h=0.16)
    b.extrude(arch_points(0.7, 1.15, pointed=0.4), 0.05, DARK, y=y, z=gz + 0.29)
    # the round tower on its mound, halls either side
    b.cyl(0, y, -1.65, 1.5, 0.55, col("#6f9a45"), seg=20, r_top=1.15)
    stairs(b, 0, -0.15, 0, 0.6, 0.55, 0.55, DRESSED, y=y, steps=6)
    base = y + 0.55
    b.cyl(0, base, -1.65, 0.95, 2.3, HONEY, seg=18)
    for level in (0.75, 1.55):
        _window_ring(b, 0, base + level, -1.65, 0.93, 8, 0.16, 0.34, frame=DRESSED)
    b.cyl(0, base + 2.3, -1.65, 1.08, 0.18, DRESSED, seg=18)
    for i in range(16):
        px, pz = polar(i * 22.5, 1.02)
        b.box(px, base + 2.48, -1.65 + pz, 0.2, 0.22, 0.18, HONEY, ry=i * 22.5)
    b.cyl(0, base + 2.48, -1.65, 0.45, 0.7, HONEY, seg=10)
    spire(b, 0, base + 3.18, -1.65, 0.52, 0.9, INGILIZ.roof, seg=10)
    flag(mark, "flag", 0, base + 4.3, -1.65, 0.9, b)
    for sx in (-1, 1):
        nave(b, sx * 2.05, -1.5, 1.6, 1.25, 0.95, HONEY, INGILIZ.roof, 0.6, windows=4, y=y)
        keep_block(b, sx * 2.45, 0.35, 0.9, 1.5, 1.3, y=y, turrets=False)
    b.box(0, y + 0.02, 1.4, 0.7, 0.035, 3.1, col("#d9cdae"))
    for sx in (-1, 1):
        _lawn(b, sx * 1.15, y + 0.02, 0.8, 1.4, 1.2, flowers=10, colors=("#ffffff", "#e0394f"))
        _lawn(b, sx * 1.1, y + 0.02, 2.2, 1.3, 0.85, flowers=8, colors=("#ffffff",))
        oak(b, sx * 1.35, 0.8, s=0.8, y=y)


# =========================================================================
# Arap (Emevî) - striped stone, green domes, courtyards and water
# =========================================================================

SAND = ARAP.wall
RED = ARAP.trim
GREEN = ARAP.roof
NIGHT = col("#3a3431")


def minaret(b, x, z, w, h, y=0.0):
    """The square Damascene minaret."""
    with b.at(x, y, z):
        b.box(0, 0, 0, w * 1.2, 0.18, w * 1.2, col("#b9a178"))
        b.box(0, 0, 0, w, h, w, SAND, taper=0.95)
        for level in (0.3, 0.55):
            b.box(0, h * level, 0, w * 1.02, 0.09, w * 1.02, NIGHT)
            b.box(0, h * level + 0.09, 0, w * 1.02, 0.05, w * 1.02, RED)
        for px in (-w * 0.18, w * 0.18):
            lancet(b, px, h * 0.68, w / 2 - 0.02, w=w * 0.2, h=h * 0.14, frame=NIGHT)
        b.box(0, h, 0, w * 1.45, 0.12, w * 1.45, col("#b9a178"))
        for side in (-1, 1):
            _rail(b, -w * 0.68, w * 0.68, h + 0.12, side * w * 0.68, WOOD_DARK, step=0.16, h=0.16)
        b.cyl(0, h + 0.12, 0, w * 0.38, w * 0.9, SAND, seg=8, smooth=False)
        b.dome(0, h + 0.12 + w * 0.9, 0, w * 0.42, w * 0.55, GREEN, seg=12, rings=5, bulge=0.12, finial=GOLD)
    return y + h + w * 1.8


def arap_hall(b, mark):
    with _great_hall(b, mark) as hall_mark:  # the audience hall with its arcade
        b.box(0, 0, 0, 6.2, 0.3, 2.6, col("#b9a178"))
        b.box(0, 0.3, -0.2, 5.6, 1.8, 1.8, SAND)
        ablaq(b, -2.55, 0.3, 0.72, 0.5, 1.8, 0.1, SAND, NIGHT, 10)
        ablaq(b, 2.55, 0.3, 0.72, 0.5, 1.8, 0.1, SAND, NIGHT, 10)
        arcade(b, 0, 0.74, 4.5, 0.3, 1.0, 7, MARBLE)
        for i in range(7):
            window(b, -1.92 + i * 0.64, 1.55, 0.72, w=0.22, h=0.34, frame=GREEN)
        b.box(0, 2.1, -0.2, 5.8, 0.14, 2.0, RED)
        merlons(b, 0, 2.24, 0.78, 5.7, SAND, size=0.16, h=0.2, stepped=True)
        _dome_on_drum(b, 0, 2.24, -0.25, 0.9, 0.45, 0.85, SAND, GREEN)
        for px in (-2.0, 2.0):
            _dome_on_drum(b, px, 2.24, -0.25, 0.46, 0.25, 0.42, SAND, col("#cfd4d8"), windows=0)
        for px in (-2.85, 2.85):
            flag(hall_mark, "flag", px, 2.2, 0.8, 0.9, b)


def arap_monument(b, mark):
    x, z = polar(37, 6.0)
    with b.at(x, 0, z, -20):
        b.box(0, 0, 0, 2.0, 0.2, 2.0, col("#b9a178"))
        minaret(b, 0, 0, 0.82, 2.9, y=0.2)
        for side in (-1, 1):
            palm(b, side * 0.95, 0.75, y=0.2, s=0.8)


def arap_wonder(b, mark):
    x, z = polar(130, 5.95)
    with b.at(x, 0, z, 40, 0.92):  # the great mosque: court, prayer hall and three minarets
        b.box(0, 0, 0, 3.4, 0.2, 3.2, MARBLE)
        for side in (-1, 1):
            b.box(side * 1.55, 0.2, 0.35, 0.22, 0.9, 2.4, SAND)
            arcade(b, side * 1.43, 0.35, 2.3, 0.2, 0.72, 5, MARBLE, ry=-side * 90)
        b.box(0, 0.2, -0.85, 3.2, 1.35, 1.2, SAND)
        arcade(b, 0, -0.23, 3.0, 0.2, 0.75, 7, MARBLE)
        steep_roof(b, 0, 1.55, -0.85, 3.2, 0.55, 1.2, col("#8b949c"), ridge=0.95)
        b.box(0, 0.2, -0.45, 0.95, 2.05, 0.55, SAND)
        b.extrude(arch_points(0.7, 0.9, pointed=0.3), 0.05, GOLD, y=1.1, z=-0.17, mat="metal")
        b.extrude([(-0.55, 0), (0.55, 0), (0, 0.4)], 0.6, col("#8b949c"), y=2.25, z=-0.45)
        _dome_on_drum(b, 0, 1.9, -1.05, 0.55, 0.55, 0.6, SAND, GREEN)
        _fountain(b, 0, 0.2, 0.75, 0.38, col("#b9a178"))
        minaret(b, -1.5, -1.35, 0.42, 2.9, y=0.2)
        minaret(b, 1.5, -1.35, 0.42, 2.6, y=0.2)
        minaret(b, 1.5, 1.45, 0.4, 2.2, y=0.2)


def arap_keep(b, mark):
    y = 0.16
    _prism(b, _chamfer(1.74, 1.3), -0.2, y + 0.2, col("#b9a178"))
    a = 1.5
    with b.at(0, y, 0):
        for p0, p1 in (((a, a), (a, -a)), ((a, -a), (-a, -a)), ((-a, -a), (-a, a)), ((-a, a), (-0.45, a)),
                       ((0.45, a), (a, a))):
            wall(b, p0, p1, 0.95, SAND, thick=0.26, stepped=True)
    for x, z in ((-a, -a), (a, -a), (-a, a), (a, a), (0, -a), (-a, 0), (a, 0), (-0.55, a), (0.55, a)):
        tower_round(b, x, z, 0.27, 1.05, SAND, roof="flat", y=y, slits=False, band=RED)
    ablaq(b, 0, y + 0.82, a, 0.72, 0.4, 0.34, SAND, NIGHT, 4)
    b.extrude(arch_points(0.66, 0.82, pointed=0.3), 0.05, DARK, y=y, z=a + 0.12)
    b.box(0, y, -0.35, 1.8, 1.25, 1.35, SAND)
    arcade(b, 0, 0.34, 1.7, y, 0.72, 3, MARBLE)
    b.box(0, y + 1.25, -0.35, 1.92, 0.12, 1.47, RED)
    merlons(b, 0, y + 1.37, 0.33, 1.8, SAND, size=0.13, h=0.16, stepped=True)
    top = _dome_on_drum(b, 0, y + 1.37, -0.45, 0.66, 0.45, 0.72, SAND, GREEN)
    flag(mark, "flag", 0, top + 0.2, -0.45, 0.75, b)
    for sx in (-1, 1):
        palm(b, sx * 1.05, 0.7, y=y, s=0.75)


def arap_palace(b, mark):
    y = 0.18
    _prism(b, _chamfer(3.38, 2.3), -0.2, y + 0.2, col("#b9a178"))
    _prism(b, _chamfer(3.2, 2.15), y, 0.025, col("#ddcba3"))

    def tower(x, z):
        tower_round(b, x, z, 0.3, 1.2, SAND, roof="dome", roof_color=GREEN, y=y, slits=False, band=RED)

    _perimeter(b, y, 3.05, 1.9, 0.95, SAND, 0.7, tower, stepped=True, band=NIGHT)
    gz = 3.08
    for sx in (-1, 1):
        tower_round(b, sx * 0.84, gz, 0.4, 1.9, SAND, roof="dome", roof_color=GREEN, y=y, band=RED)
        _banner(b, sx * 0.84, y + 0.6, gz + 0.43, 0.28, 0.86, ARAP.team)
    ablaq(b, 0, y, gz, 1.05, 1.65, 0.5, SAND, NIGHT, 10)
    b.extrude(arch_points(0.74, 1.2, pointed=0.35), 0.05, RED, y=y, z=gz + 0.26)
    b.extrude(arch_points(0.56, 1.06, pointed=0.35), 0.05, DARK, y=y, z=gz + 0.29)
    merlons(b, 0, y + 1.65, gz + 0.16, 1.05, SAND, size=0.12, h=0.18, stepped=True)
    # the palace of the green dome
    cz = -1.7
    b.box(0, y, cz, 4.3, 0.26, 2.0, col("#b9a178"))
    stairs(b, 0, -0.4, 0, 1.2, 0.26, 0.34, MARBLE, y=y, steps=3)
    base = y + 0.26
    for x in (-1.5, 1.5):
        b.box(x, base, cz - 0.1, 1.3, 1.3, 1.3, SAND)
        arcade(b, x, cz + 0.57, 1.25, base, 0.78, 3, MARBLE)
        b.box(x, base + 1.3, cz - 0.1, 1.42, 0.1, 1.42, RED)
        merlons(b, x, base + 1.4, cz + 0.56, 1.3, SAND, size=0.13, h=0.17, stepped=True)
        _dome_on_drum(b, x, base + 1.4, cz - 0.1, 0.44, 0.24, 0.42, SAND, col("#cfd4d8"), windows=4)
    b.box(0, base, cz, 1.8, 2.3, 1.6, SAND)
    ablaq(b, -0.72, base, cz + 0.8, 0.3, 2.3, 0.08, SAND, NIGHT, 12)
    ablaq(b, 0.72, base, cz + 0.8, 0.3, 2.3, 0.08, SAND, NIGHT, 12)
    b.extrude(arch_points(1.05, 1.85, pointed=0.35), 0.04, col("#1f7a6a"), y=base, z=cz + 0.81, mat="glaze")
    b.extrude(arch_points(0.8, 1.6, pointed=0.35), 0.04, GOLD, y=base, z=cz + 0.83, mat="metal")
    b.extrude(arch_points(0.66, 1.46, pointed=0.35), 0.04, DARK, y=base, z=cz + 0.85)
    # the latticed balcony over the door
    b.box(0, base + 1.55, cz + 0.95, 0.8, 0.5, 0.28, WOOD)
    for k in range(6):
        b.box(-0.33 + k * 0.132, base + 1.6, cz + 1.1, 0.035, 0.4, 0.02, WOOD_DARK)
    b.box(0, base + 2.05, cz + 0.95, 0.94, 0.08, 0.38, GREEN)
    b.box(0, base + 2.3, cz, 1.94, 0.14, 1.74, RED)
    merlons(b, 0, base + 2.44, cz + 0.82, 1.82, SAND, size=0.14, h=0.19, stepped=True)
    top = _dome_on_drum(b, 0, base + 2.44, cz, 0.92, 0.6, 1.15, SAND, GREEN, bulge=0.12, seg=22)
    flag(mark, "flag", 0, top + 0.25, cz, 0.85, b)
    minaret(b, -2.45, -0.9, 0.5, 3.1, y=y)
    minaret(b, 2.45, -0.9, 0.5, 2.7, y=y)
    # the court of waters
    b.box(0, y + 0.02, 1.25, 4.4, 0.03, 0.4, MARBLE)
    _pool(b, 0, y + 0.02, 1.25, 0.5, 2.6, MARBLE)
    _fountain(b, 0, y + 0.06, 1.25, 0.36, col("#b9a178"))
    for sx in (-1, 1):
        _lawn(b, sx * 1.3, y + 0.02, 0.5, 1.4, 0.82, edge=GREEN, flowers=16)
        _lawn(b, sx * 1.16, y + 0.02, 2.02, 1.2, 0.84, edge=GREEN, flowers=14)
        for px, pz in ((0.72, 0.5), (1.85, 0.5), (0.72, 2.05), (1.6, 2.05)):
            palm(b, sx * px, pz, y=y, s=0.7)


# =========================================================================

def _town(realm, hall, monument, wonder):
    return [l1(realm), l2(realm), l3(realm), l4(realm), hall, monument, wonder]


BUILDERS = {
    "rus": _town(RUS, rus_hall, rus_monument, rus_wonder),
    "lehistan": _town(LEHISTAN, lehistan_hall, lehistan_monument, lehistan_wonder),
    "alman": _town(ALMAN, alman_hall, alman_monument, alman_wonder),
    "fransa": _town(FRANSA, fransa_hall, fransa_monument, fransa_wonder),
    "ingiliz": _town(INGILIZ, ingiliz_hall, ingiliz_monument, ingiliz_wonder),
    "arap": _town(ARAP, arap_hall, arap_monument, arap_wonder),
}

CITADELS = {
    "rus": (rus_keep, rus_palace),
    "lehistan": (lehistan_keep, lehistan_palace),
    "alman": (alman_keep, alman_palace),
    "fransa": (fransa_keep, fransa_palace),
    "ingiliz": (ingiliz_keep, ingiliz_palace),
    "arap": (arap_keep, arap_palace),
}
