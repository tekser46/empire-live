"""The capitals. Each GLB holds seven stacked layers, L1..L7, one per civilisation level.

The same GLB carries `seat1`..`seat5` (levels_east.py, levels_west.py) and `palace` (cultures.py), one of
which stands in the middle: a tent at level 1, a royal residence at level 5 and only from level 6 the palace.
So nothing but ground paving comes within radius 4.3 of the centre in L1..L7.

Layout (game coordinates, +z faces the camera): market front-left, monument front-right,
great hall at the back, wonder back-right, city walls at radius 8.4.
"""
import math
from contextlib import contextmanager

from common import TAU, Builder, clear_scene, col, export, marker, polar
from parts import (DARK, GOLD, LEAF, LEAF_DARK, WOOD, WOOD_DARK, arch_points, bush, campfire, column,
                   cypress, door, flag, house, merlons, palm, stairs, stall, stones, tent, tower_round,
                   tower_square, wall, window)

WALL_R = 8.4
HALL_Z, HALL_S = -5.75, 0.72  # the great hall of level 5


@contextmanager
def _great_hall(b, mark):
    """Draw level 5 around its own origin; it is set, a little smaller, at the back of the city."""

    def placed(name, x, y, z, ry=0.0, size=1.0):
        mark(name, x * HALL_S, y * HALL_S, HALL_Z + z * HALL_S, ry, size * HALL_S)

    with b.at(0, 0, HALL_Z, s=HALL_S):
        yield placed


def _free(b, x, z, pad):
    """Whether a house, tent or tree may stand here: not where the capital's house of worship is (temples.py)."""
    test = getattr(b, "free", None)
    return test is None or test(x, z, pad)


def _chimney(b, mark, angles, radius, y):
    """Smoke over the first of these houses that was built."""
    angle = next((a for a in angles if _free(b, *polar(a, radius), 0.65)), angles[0])
    mark("smoke", *_lift(angle, radius, y), 0.0, 0.5)


def _node(node, seed, build, subdivide=0.9, free=None):
    """One top-level object of a kingdom GLB, with its flag and smoke markers as children."""
    b = Builder(seed)
    b.free = free
    markers = []

    def mark(name, x, y, z, ry=0.0, size=1.0):
        markers.append((f"{name}_{node}_{len(markers)}", x, y, z, ry, size))

    build(b, mark)
    obj = b.finalize(node, subdivide=subdivide)
    for name, x, y, z, ry, size in markers:
        m = marker(name, x, y, z, ry, size)
        m.parent = obj


#: how wide the seats of levels 1-5 are (levels_common.py): their state's flag stands just outside
SEAT_WIDTHS = (3.0, 3.5, 4.0, 5.0, 5.8)


def _seat(build, level):
    def run(b, mark):
        build(b)
        flag(mark, "flag", -SEAT_WIDTHS[level - 1] / 2 - 0.25, 0.0, 1.3, 1.1 + 0.1 * level, b)

    return run


def _plaza(b, color, r=3.7, border=None):
    b.cyl(0, -0.12, 0, r, 0.17, color, seg=36, smooth=False)
    for i in range(120):
        a, d = b.rng.uniform(0, 360), math.sqrt(b.rng.random()) * (r - 0.25)
        x, z = polar(a, d)
        k = b.rng.uniform(0.85, 1.15)
        b.box(x, 0.03, z, b.rng.uniform(0.18, 0.34), 0.035, b.rng.uniform(0.18, 0.3),
              tuple(c * k for c in color), ry=b.rng.uniform(0, 90))
    for i in range(14):
        b.box(b.rng.uniform(-0.45, 0.45), 0.04, r - 0.2 + i * 0.36, 0.42, 0.035, 0.28,
              border or color, ry=b.rng.uniform(-20, 20))


def _houses(b, style, spots, s=1.0):
    for angle, radius in spots:
        x, z = polar(angle, radius)
        # fronts face roughly toward the camera and the centre
        ry = -x * 7 + b.rng.uniform(-14, 14)
        size = s * b.rng.uniform(0.92, 1.08)
        if _free(b, x, z, 0.65):
            house(b, x, z, ry, style, s=size)


def _city_walls(b, mark, color, roof, roof_color, style="round", stepped=False, band=None, h=1.35, gate=None):
    """Nine-cornered enclosure; the front corner is replaced by a gatehouse facing the camera."""
    corners = [polar(i * 36, WALL_R) for i in range(1, 10)]
    for i in range(8):
        wall(b, corners[i], corners[i + 1], h, color, stepped=stepped, band=band)
    for x, z in corners:
        if style == "round":
            tower_round(b, x, z, 0.62, h + 0.75, color, roof=roof, roof_color=roof_color, band=band)
        else:
            tower_square(b, x, z, 1.15, h + 0.7, color, roof=roof, roof_color=roof_color,
                         ry=math.degrees(math.atan2(x, z)), stepped=stepped, band=band)
    (gate or _default_gate)(b, mark, corners[8], corners[0], color, roof, roof_color, style, band, stepped, h)


GATE_Z = 8.0


def _default_gate(b, mark, left, right, color, roof, roof_color, style, band, stepped, h):
    z = GATE_Z
    for side, corner in ((-1, left), (1, right)):
        wall(b, (side * 1.5, z), corner, h, color, stepped=stepped, band=band)
        if style == "round":
            tower_round(b, side * 1.5, z, 0.68, h + 1.3, color, roof=roof, roof_color=roof_color, band=band)
        else:
            tower_square(b, side * 1.5, z, 1.2, h + 1.25, color, roof=roof, roof_color=roof_color,
                         stepped=stepped, band=band)
    hw, ah = 0.62, 1.25
    opening = [(p[0], p[1]) for p in arch_points(hw * 2, ah)]
    # masonry around the archway, traced as one outline
    outline = [(-1.0, 0), (-1.0, h + 0.55), (1.0, h + 0.55), (1.0, 0)] + opening[1:2] + opening[2:] + opening[:1]
    b.extrude(outline, 0.75, color, z=z)
    merlons(b, 0, h + 0.55, z + 0.3, 1.9, color, stepped=stepped)
    merlons(b, 0, h + 0.55, z - 0.3, 1.9, color, stepped=stepped)
    if band:
        b.box(0, h + 0.18, z, 2.02, 0.18, 0.79, band, mat="glaze")
    b.box(-hw * 0.55, 0, z - 0.28, hw * 0.85, ah * 0.72, 0.07, WOOD, ry=25)
    b.box(hw * 0.55, 0, z - 0.28, hw * 0.85, ah * 0.72, 0.07, WOOD, ry=-25)
    for side in (-1, 1):
        flag(mark, "flag", side * 1.5, h + 1.3 + (1.55 if roof in ("cone", "dome") else 0.2), z, 0.75, b)


# =========================================================================
# Türk Devleti - Anatolian, Seljuk and Ottoman
# =========================================================================

T_STONE, T_STONE2, T_LEAD = col("#c9b693"), col("#a8927a"), col("#5d7288")
T_RED, T_TILE, T_PLASTER = col("#b32d38"), col("#1f7fa0"), col("#efe3c8")


def _seljuk_portal(b, z, w=1.9, h=2.6):
    """Monumental crown gate: tall frame with a stepped pointed niche."""
    b.box(0, 0, z, w, h, 0.5, T_STONE)
    b.box(0, h, z, w + 0.18, 0.16, 0.62, T_STONE2)
    merlons(b, 0, h + 0.16, z, w, T_STONE2, size=0.12, h=0.14)
    for i, (k, color) in enumerate(((0.78, T_STONE2), (0.66, T_TILE), (0.54, T_STONE), (0.42, DARK))):
        b.extrude(arch_points(w * k, h * (0.86 - i * 0.07), pointed=0.55), 0.05, color,
                  z=z + 0.26 + i * 0.018, mat="glaze" if color == T_TILE else "paint")
    for side in (-1, 1):
        b.cyl(side * (w / 2 - 0.09), 0, z + 0.26, 0.09, h * 0.95, T_STONE2, seg=8)
    for i in range(9):
        b.box(-w / 2 + 0.12 + i * (w - 0.24) / 8, h * 0.9, z + 0.26, 0.11, 0.11, 0.04, T_TILE, mat="glaze")


def turk_l1(b, mark):
    _plaza(b, col("#b9a889"), 3.7)
    for angle, r in ((-66, 5.3), (-94, 5.25), (76, 5.3)):
        x, z = polar(angle, r)
        if _free(b, x, z, 0.6):
            tent(b, x, z, -x * 8, T_RED)
    _houses(b, "turk", ((60, 5.6), (90, 5.45), (-128, 5.5)))
    campfire(b, mark, "smoke", -5.6, 3.0)


def turk_l2(b, mark):
    _houses(b, "turk", ((-20, 7.2), (24, 7.1), (78, 6.8), (-78, 6.9), (-150, 6.8), (-112, 6.8), (50, 7.0)))
    x, z = polar(16, 4.9)
    b.cyl(x, 0, z, 0.36, 0.38, T_STONE2, seg=10)
    b.cyl(x, 0.36, z, 0.28, 0.03, col("#2a86a8"), seg=10, mat="water")
    for side in (-1, 1):
        b.box(x + side * 0.34, 0.3, z, 0.07, 0.65, 0.07, WOOD_DARK)
    b.hip_roof(x, 0.95, z, 0.9, 0.28, 0.6, T_RED)
    for i in range(10):
        a, r = b.rng.uniform(0, 360), b.rng.uniform(6.0, 7.6)
        if abs(((a + 180) % 360) - 180) > 14:
            s = b.rng.uniform(0.7, 1.0)
            if _free(b, *polar(a, r), 0.25):
                cypress(b, *polar(a, r), s=s)
    _chimney(b, mark, (78, -78), 6.8, 1.6)


def _lift(angle, radius, y):
    x, z = polar(angle, radius)
    return x, y, z


def turk_l3(b, mark):
    x, z = polar(-38, 5.5)
    with b.at(x, 0, z, -38):  # bedesten: a covered bazaar under a row of small domes
        b.box(0, 0, -0.35, 3.0, 0.95, 1.4, T_STONE)
        b.box(0, 0.95, -0.35, 3.12, 0.1, 1.52, T_STONE2)
        for i in range(3):
            b.cyl(-1.0 + i, 1.05, -0.35, 0.44, 0.14, T_STONE, seg=8, smooth=False)
            b.dome(-1.0 + i, 1.19, -0.35, 0.42, 0.38, T_LEAD, finial=GOLD)
        for i in range(5):
            b.extrude(arch_points(0.42, 0.66, pointed=0.5), 0.07, DARK, x=-1.16 + i * 0.58, z=0.36)
            column(b, -1.45 + i * 0.58, 0.72, 0.78, T_STONE2, r=0.06)
        column(b, 1.45, 0.72, 0.78, T_STONE2, r=0.06)
        b.box(0, 0.76, 0.55, 3.15, 0.1, 0.5, col("#a84a33"))
        stall(b, -0.95, 1.25, 0, T_RED)
        stall(b, 0.55, 1.3, -4, col("#1f7fa0"))
    _houses(b, "turk", ((98, 6.9), (-98, 6.9), (150, 6.8)))


def turk_l4(b, mark):
    _city_walls(b, mark, T_STONE, "cone", T_LEAD, band=None, h=1.35)


def turk_l5(b, mark):
    with _great_hall(b, mark) as hall_mark:  # the divan hall, with a domed audience pavilion
        b.box(0, 0, 0, 6.2, 0.4, 2.6, T_STONE2, taper=0.97)
        b.box(0, 0.4, -0.1, 5.6, 1.7, 2.0, T_PLASTER)
        for i in range(9):
            px = -2.6 + i * 0.65
            column(b, px, 1.12, 1.05, T_STONE, y=0.4, r=0.07)
            window(b, px + 0.32 if i < 8 else px, 1.55, 0.92, w=0.2, h=0.4, frame=T_TILE)
        b.box(0, 1.45, 0.98, 5.7, 0.1, 0.5, T_STONE2)
        b.hip_roof(0, 2.1, -0.1, 5.9, 0.55, 2.25, col("#a8432f"), ridge=0.8, eave=0.2)
        for px, r in ((-1.8, 0.55), (1.8, 0.55)):
            b.cyl(px, 2.35, -0.1, r + 0.05, 0.3, T_PLASTER, seg=8, smooth=False)
            b.dome(px, 2.65, -0.1, r, r * 0.95, T_LEAD, finial=GOLD)
        b.box(0, 0.4, 0.55, 1.5, 2.3, 1.1, T_STONE)
        b.extrude(arch_points(1.0, 1.7, pointed=0.5), 0.05, T_TILE, y=0.4, z=1.11, mat="glaze")
        door(b, 0, 0.4, 1.12, w=0.6, h=1.25, frame=T_STONE2)
        b.box(0, 2.7, 0.55, 1.68, 0.14, 1.28, T_STONE2)
        b.cyl(0, 2.84, 0.4, 0.72, 0.38, T_PLASTER, seg=8, smooth=False)
        b.dome(0, 3.22, 0.4, 0.66, 0.72, T_LEAD, bulge=0.07, finial=GOLD)
        for px in (-2.8, 2.8):
            flag(hall_mark, "flag", px, 2.1, 0.9, 0.9, b)


def turk_l6(b, mark):
    x, z = polar(37, 6.0)
    with b.at(x, 0, z, -20):  # octagonal kümbet with a conical cap
        b.box(0, 0, 0, 2.2, 0.22, 2.2, T_STONE2)
        b.cyl(0, 0.22, 0, 0.82, 1.45, T_STONE, seg=8, smooth=False)
        for i in range(8):
            a = i * 45 + 22.5
            px, pz = polar(a, 0.77)
            b.extrude(arch_points(0.36, 0.95, pointed=0.6), 0.05, T_STONE2, x=px, y=0.4, z=pz, ry=a)
            if i % 2 == 0:
                window(b, *(_xyz(a, 0.79, 0.7)), ry=a, w=0.13, h=0.3)
        b.cyl(0, 1.67, 0, 0.92, 0.18, T_TILE, seg=8, mat="glaze", smooth=False)
        b.cone(0, 1.85, 0, 0.94, 1.45, T_LEAD, seg=8, smooth=False)
        b.cyl(0, 3.2, 0, 0.035, 0.4, GOLD, seg=6, mat="metal")
        b.dome(0, 3.6, 0, 0.1, 0.1, GOLD, seg=8, rings=3, mat="metal")
    for side in (-1, 1):
        column(b, x + side * 1.45, z + 0.8, 2.3, T_STONE, capital=GOLD)
        b.dome(x + side * 1.45, 2.3, z + 0.8, 0.2, 0.22, GOLD, seg=10, rings=4, mat="metal")


def _xyz(angle, radius, y):
    x, z = polar(angle, radius)
    return x, y, z


def turk_l7(b, mark):
    x, z = polar(130, 5.95)
    with b.at(x, 0, z, 40, 0.9):  # great domed hall with four slender towers
        b.box(0, 0, 0, 3.0, 0.3, 3.0, T_STONE2)
        b.box(0, 0.3, 0, 2.3, 1.5, 2.3, T_STONE)
        for a in (0, 90, 270):
            for off in (-0.65, 0, 0.65):
                px, pz = polar(a, 1.16)
                window(b, px + (off if a == 0 else 0), 0.85, pz + (off if a != 0 else 0), ry=a, w=0.24, h=0.6, frame=T_TILE)
        b.box(0, 1.8, 0, 2.45, 0.12, 2.45, T_STONE2)
        for px in (-0.85, 0.85):
            for pz in (-0.85, 0.85):
                b.dome(px, 1.92, pz, 0.36, 0.34, T_LEAD, finial=GOLD)
        b.cyl(0, 1.92, 0, 0.95, 0.55, T_STONE, seg=16, smooth=False)
        for i in range(12):
            wx, wz = polar(i * 30, 0.95)
            window(b, wx, 2.05, wz, ry=i * 30, w=0.13, h=0.28)
        b.dome(0, 2.47, 0, 1.02, 1.05, GOLD, bulge=0.07, mat="metal", finial=GOLD)
        for px in (-1.5, 1.5):
            for pz in (-1.5, 1.5):
                tower_round(b, px, pz, 0.19, 3.7, T_STONE, roof="cone", roof_color=T_LEAD, slits=False, band=T_TILE)


# =========================================================================
# Kürdistan Krallığı - Zagros stone strongholds and terraced villages
# =========================================================================

K_STONE, K_STONE2, K_ROCK = col("#ab947a"), col("#8a745e"), col("#7d6c5a")
K_GREEN, K_WOOD = col("#25824a"), col("#5a3a20")


def _crag(b, x, z, r, h, color, y=0.0, seg=11):
    """Irregular rocky outcrop with a flat top."""
    rng = b.rng
    levels = 4
    v, f = [], []
    for j in range(levels):
        t = j / (levels - 1)
        for i in range(seg):
            a = i / seg * TAU
            rr = r * (1.18 - 0.26 * t) * rng.uniform(0.86, 1.14)
            yy = h * t + (rng.uniform(-0.1, 0.1) * h if 0 < j < levels - 1 else 0)
            v.append((math.cos(a) * rr, yy, math.sin(a) * rr))
    for j in range(levels - 1):
        for i in range(seg):
            a, c = j * seg + i, j * seg + (i + 1) % seg
            f.append((a, a + seg, c + seg, c))
    f.append(tuple(range(seg)))
    f.append(tuple(reversed(range((levels - 1) * seg, levels * seg))))
    with b.at(x, y, z):
        b.mesh(v, f, color, "paint", False, 0.14)


def kurd_l1(b, mark):
    _plaza(b, col("#a5947e"), 3.7)
    for angle, r in ((-68, 5.25), (-94, 5.2)):
        x, z = polar(angle, r)
        if _free(b, x, z, 0.6):
            tent(b, x, z, -x * 8, K_GREEN)
    _houses(b, "kurdistan", ((60, 5.55), (90, 5.45), (-146, 5.5), (110, 5.45)))
    campfire(b, mark, "smoke", -5.6, 3.0)


def _terrace(b, angle, radius, width, levels=2):
    """Stepped stone platforms with a row of houses on each step."""
    x, z = polar(angle, radius)
    face = -x * 7
    if not _free(b, x, z, 1.1):
        return
    with b.at(x, 0, z, face):
        for lv in range(levels):
            h = 0.45 * (lv + 1)
            zz = -lv * 1.15
            b.box(0, 0, zz, width - lv * 0.5, h, 1.2, K_STONE2, taper=0.97)
            stones(b, width - lv * 0.55, h, zz + 0.59, K_STONE2, int(width * 7))
            n = max(1, int((width - lv * 0.5) / 1.15))
            for i in range(n):
                px = -(width - lv * 0.5) / 2 + (i + 0.5) * (width - lv * 0.5) / n
                house(b, px, zz - 0.08, b.rng.uniform(-6, 6), "kurdistan", y=h, s=0.72)


def kurd_l2(b, mark):
    east = 74 if _free(b, *polar(74, 6.7), 1.1) else 61  # the mosque takes the eastern side (temples.py)
    _terrace(b, east, 6.7, 3.0)
    _terrace(b, -74, 6.7, 3.0)
    _terrace(b, -128, 6.2, 2.6, 2)
    _houses(b, "kurdistan", ((-20, 7.2), (22, 7.1), (156, 6.8)))
    for _ in range(12):
        a, r = b.rng.uniform(0, 360), b.rng.uniform(6.2, 7.6)
        x, z = polar(a, r)
        if abs(((a + 180) % 360) - 180) > 16 and _free(b, x, z, 0.3):
            b.cyl(x, 0, z, 0.07, 0.3, K_WOOD, seg=6)
            b.dome(x, 0.24, z, 0.36, 0.55, col("#527d33"), seg=9, rings=4, mat="paint")
    _chimney(b, mark, (east, -74), 6.7, 2.0)


def kurd_l3(b, mark):
    x, z = polar(-38, 5.75)
    with b.at(x, 0, z, -38):
        b.box(0, 0, -0.6, 2.7, 0.3, 1.5, K_STONE2)
        for i in range(4):
            column(b, -1.15 + i * 0.767, -0.15, 1.15, K_STONE, y=0.3, r=0.09)
        b.box(0, 0.3, -1.1, 2.6, 1.1, 0.4, K_STONE)
        stones(b, 2.5, 1.0, -0.9, K_STONE, 22)
        b.box(0, 1.45, -0.55, 2.85, 0.14, 1.55, col("#8d7458"))
        for i in range(8):
            b.box(-1.2 + i * 0.34, 1.37, 0.15, 0.08, 0.08, 0.3, K_WOOD)
        for i in range(10):  # hanging kilims
            b.box(-1.2 + i * 0.27, 0.75, -0.87, 0.2, 0.62, 0.04,
                  col(("#c23b35", "#e0a52f", "#25824a", "#3a5ea8")[i % 4]))
        stall(b, -0.9, 0.75, 6, K_GREEN, y=0.0)
        stall(b, 0.6, 0.85, -6, col("#c23b35"))
    _houses(b, "kurdistan", ((100, 7.0), (-98, 6.9), (-152, 6.9)))


def kurd_l4(b, mark):
    _city_walls(b, mark, K_STONE, "flat", None, style="square", h=1.4)


def kurd_l5(b, mark):
    with _great_hall(b, mark) as hall_mark:
        _crag(b, -1.9, -0.2, 1.1, 0.8, K_ROCK)
        _crag(b, 1.9, -0.2, 1.1, 0.8, K_ROCK)
        for level, (w, d, h, y) in enumerate(((5.6, 2.3, 1.25, 0.0), (4.4, 1.8, 1.2, 1.25), (2.6, 1.3, 1.15, 2.45))):
            zz = -level * 0.25
            b.box(0, y, zz, w, h, d, K_STONE if level % 2 == 0 else K_STONE2, taper=0.97)
            b.box(0, y + h, zz, w + 0.14, 0.12, d + 0.14, K_STONE2)
            merlons(b, 0, y + h + 0.12, zz + d / 2, w, K_STONE, size=0.13, h=0.15)
            n = int(w / 0.7)
            for i in range(n):
                px = -w / 2 + (i + 0.5) * w / n
                b.extrude(arch_points(0.4, 0.82, pointed=0.3), 0.05, DARK, x=px, y=y + 0.18, z=zz + d / 2)
                window(b, px, y + 0.3, zz + d / 2 + 0.02, w=0.14, h=0.34)
        for side in (-1, 1):
            tower_round(b, side * 3.05, 0.15, 0.6, 3.3, K_STONE, roof="flat", band=K_GREEN)
            b.box(side * 1.6, 1.3, 1.02, 0.42, 1.0, 0.05, K_GREEN)
            b.box(side * 1.6, 1.62, 1.06, 0.2, 0.2, 0.04, GOLD, mat="metal")
            flag(hall_mark, "flag", side * 3.05, 3.5, 0.15, 0.9, b)


def _sun_disk(b, y, r, z=0.0):
    b.extrude([(math.cos(i / 24 * TAU) * r, math.sin(i / 24 * TAU) * r) for i in range(24)], 0.14, GOLD, y=y, z=z,
              mat="metal", jitter=0.02)
    for i in range(16):
        a = i / 16 * TAU
        c, s = math.cos(a), math.sin(a)
        p, q = (-s * 0.07, c * 0.07), (s * 0.07, -c * 0.07)
        b.extrude([(c * r * 1.08 + p[0], s * r * 1.08 + p[1]), (c * r * 1.6, s * r * 1.6),
                   (c * r * 1.08 + q[0], s * r * 1.08 + q[1])], 0.08, GOLD, y=y, z=z, mat="metal")


def kurd_l6(b, mark):
    x, z = polar(37, 5.93)
    with b.at(x, 0, z, -20):  # sun gate on a stepped platform
        for i, w in enumerate((2.6, 2.1, 1.7)):
            b.box(0, i * 0.2, 0, w, 0.2, w * 0.7, K_STONE2)
        for side in (-1, 1):
            b.box(side * 0.68, 0.6, 0, 0.34, 1.7, 0.42, K_STONE, taper=0.86)
            stones(b, 0.3, 1.5, 0.2, K_STONE, 8)
        b.box(0, 2.3, 0, 1.9, 0.26, 0.52, K_STONE2)
        _sun_disk(b, 3.2, 0.42)
    for side in (-1, 1):
        column(b, x + side * 1.5, z + 0.7, 1.7, K_STONE, capital=GOLD)


def kurd_l7(b, mark):
    x, z = polar(128, 6.0)
    with b.at(x, 0, z, -22, 0.9):  # the Tower of the Sun
        _crag(b, 0, 0, 1.5, 0.7, K_ROCK)
        y = 0.7
        for i, (r, h) in enumerate(((1.15, 1.5), (0.92, 1.35), (0.72, 1.2), (0.54, 1.0))):
            b.cyl(0, y, 0, r, h, K_STONE if i % 2 == 0 else K_STONE2, seg=10, r_top=r * 0.92, smooth=False)
            for k in range(5):
                a = k * 72 + i * 36
                px, pz = polar(a, r * 0.94)
                window(b, px, y + h * 0.35, pz, ry=a, w=0.16, h=0.42, frame=K_WOOD)
            y += h
            b.cyl(0, y - 0.04, 0, r * 1.08, 0.14, K_GREEN if i % 2 else K_STONE2, seg=10, smooth=False)
            for k in range(10):
                mx, mz = polar(k * 36, r * 1.0)
                b.box(mx, y + 0.1, mz, 0.11, 0.16, 0.11, K_STONE, ry=k * 36)
        _sun_disk(b, y + 1.0, 0.45)
        b.cyl(0, y, 0, 0.07, 0.6, GOLD, seg=8, mat="metal")


# =========================================================================
# Irak Krallığı - Mesopotamian brick, blue glaze, ziggurats and gardens
# =========================================================================

M_BRICK, M_BRICK2, M_BRICK3 = col("#cfa164"), col("#a97b46"), col("#e0bb80")
M_BLUE, M_AMBER, M_GREEN = col("#2153a6"), col("#d98a2b"), col("#4f8f32")


def _buttress_wall(b, x, z, w, h, color, ry=0):
    with b.at(x, 0, z, ry):
        n = max(2, int(w / 0.55))
        for i in range(n):
            b.box(-w / 2 + (i + 0.5) * w / n, 0, 0, w / n * 0.45, h, 0.12, color)


def _blue_gate(b, z, w=2.2, h=2.3, depth=0.85):
    """Glazed processional gate in the manner of Babylon."""
    for side in (-1, 1):
        b.box(side * w * 0.36, 0, z, w * 0.3, h * 1.18, depth, M_BLUE, mat="glaze")
        merlons(b, side * w * 0.36, h * 1.18, z, w * 0.32, M_BLUE, stepped=True, size=0.13, h=0.13)
        for row in range(4):
            for c in range(2):
                b.box(side * w * 0.36 + (c - 0.5) * 0.26, 0.25 + row * 0.55 + c * 0.14, z + depth / 2 + 0.01,
                      0.15, 0.13, 0.04, GOLD if (row + c) % 2 == 0 else col("#e8e2d0"), mat="glaze")
    opening = arch_points(w * 0.42, h * 0.74, pointed=0.0)
    outline = [(-w * 0.22, 0), (-w * 0.22, h * 0.98), (w * 0.22, h * 0.98), (w * 0.22, 0)] + opening[1:] + opening[:1]
    b.extrude(outline, depth * 0.7, M_BLUE, z=z, mat="glaze")
    merlons(b, 0, h * 0.98, z, w * 0.44, M_BLUE, stepped=True, size=0.12, h=0.12)
    b.box(0, h * 0.84, z, w * 0.46, 0.08, depth * 0.74, GOLD, mat="metal")
    b.box(0, 0, z - depth * 0.3, w * 0.4, h * 0.66, 0.06, DARK)


def irak_l1(b, mark):
    _plaza(b, col("#c3a072"), 3.7)
    for angle, r in ((-66, 5.3), (-94, 5.25)):
        x, z = polar(angle, r)
        if _free(b, x, z, 0.6):
            tent(b, x, z, -x * 8, M_AMBER)
    _houses(b, "irak", ((62, 5.6), (84, 5.45), (104, 5.45), (-130, 5.45)))
    for x in (-1.4, 1.4):  # an avenue of palms to the gate
        for z in (5.35, 6.75):
            palm(b, x, z, s=0.9)
    campfire(b, mark, "smoke", -5.6, 3.0)


def irak_l2(b, mark):
    _houses(b, "irak", ((-20, 7.2), (24, 7.0), (76, 6.8), (-76, 6.9), (-150, 6.8), (-112, 6.8), (50, 7.0), (-57, 7.2)))
    for _ in range(14):
        a, r = b.rng.uniform(0, 360), b.rng.uniform(5.8, 7.7)
        if abs(((a + 180) % 360) - 180) > 16:
            s = b.rng.uniform(0.75, 1.05)
            if _free(b, *polar(a, r), 0.45):
                palm(b, *polar(a, r), s=s)
    _chimney(b, mark, (76, -76), 6.8, 1.6)


def irak_l3(b, mark):
    x, z = polar(-38, 5.55)
    with b.at(x, 0, z, -38):
        for i in range(3):  # beehive granaries
            gx = -0.95 + i * 0.95
            b.cyl(gx, 0, -0.75, 0.42, 0.5, M_BRICK, seg=12)
            b.dome(gx, 0.5, -0.75, 0.42, 0.75, M_BRICK3, mat="paint")
            door(b, gx, 0, -0.34, w=0.2, h=0.32)
        stall(b, -0.85, 0.45, 5, M_AMBER)
        stall(b, 0.55, 0.55, -5, M_BLUE)
        stall(b, -0.2, 1.45, 0, col("#c23b35"))
        for i in range(7):
            b.cyl(1.35 + b.rng.uniform(-0.2, 0.2), 0, -0.1 + i * 0.16, 0.09, 0.2, col("#a9713f"), seg=8, r_top=0.05)
    _houses(b, "irak", ((99, 7.0), (-99, 6.9), (150, 6.8)))


def irak_l4(b, mark):
    def gate(b, mark, left, right, color, roof, roof_color, style, band, stepped, h):
        z = GATE_Z
        for side in (-1, 1):
            wall(b, (side * 1.6, z), left if side < 0 else right, h, color, stepped=True, band=band)
        _blue_gate(b, z, w=3.4, h=2.2, depth=0.95)
        for side in (-1, 1):
            flag(mark, "flag", side * 1.22, 2.7, z, 0.75, b)

    _city_walls(b, mark, M_BRICK, "flat", None, style="square", stepped=True, band=M_BLUE, h=1.35, gate=gate)


def irak_l5(b, mark):
    with _great_hall(b, mark) as hall_mark:
        b.box(0, 0, 0, 6.3, 0.55, 2.6, M_BRICK2, taper=0.97)
        b.box(0, 0.55, -0.15, 5.7, 1.5, 2.0, M_BRICK, taper=0.98)
        _buttress_wall(b, 0, 0.88, 5.5, 1.5, M_BRICK3)
        for i in range(7):
            window(b, -2.4 + i * 0.8, 1.0, 0.95, w=0.24, h=0.55, frame=M_BLUE)
        b.box(0, 2.05, -0.15, 5.85, 0.16, 2.15, M_BLUE, mat="glaze")
        merlons(b, 0, 2.21, 0.9, 5.8, M_BRICK3, stepped=True, size=0.13, h=0.13)
        for side in (-1, 1):
            b.box(side * 1.95, 2.2, -0.25, 1.5, 0.85, 1.4, M_BRICK3)
            b.cyl(side * 1.95, 3.05, -0.25, 0.55, 0.14, M_BRICK, seg=12)
            b.dome(side * 1.95, 3.19, -0.25, 0.52, 0.58, M_BLUE, finial=GOLD)
            for i in range(5):
                bush(b, side * (0.35 + i * 0.22), 0.55, y=2.2, s=0.8, color=M_GREEN)
        b.box(0, 2.2, -0.45, 1.7, 1.55, 1.3, M_BRICK3, taper=0.96)
        door(b, 0, 2.2, 0.22, w=0.7, h=1.2, frame=M_BLUE)
        b.box(0, 3.75, -0.45, 1.85, 0.14, 1.45, GOLD, mat="metal")
        merlons(b, 0, 3.89, 0.22, 1.75, M_BRICK3, stepped=True, size=0.13, h=0.14)
        flag(hall_mark, "flag", 0, 3.9, -0.45, 1.0, b)


def _ziggurat(b, tiers, shrine=True):
    y = 0.0
    for i, (w, h) in enumerate(tiers):
        color = M_BRICK2 if i % 2 == 0 else M_BRICK
        b.box(0, y, 0, w, h, w, color, taper=0.93)
        _buttress_wall(b, 0, w * 0.475, w * 0.88, h * 0.9, M_BRICK3)
        for side in (-1, 1):
            _buttress_wall(b, side * w * 0.475, 0, w * 0.88, h * 0.9, M_BRICK3, ry=90)
        y += h
        b.box(0, y - 0.05, 0, w * 0.98, 0.09, w * 0.98, M_BRICK3)
    if shrine:
        top = tiers[-1][0] * 0.55
        b.box(0, y, 0, top, 0.55, top, M_BLUE, mat="glaze")
        door(b, 0, y, top / 2, w=0.24, h=0.38, frame=col("#e8e2d0"))
        b.box(0, y + 0.55, 0, top * 1.14, 0.1, top * 1.14, GOLD, mat="metal")
        b.dome(0, y + 0.65, 0, top * 0.34, top * 0.4, GOLD, mat="metal", finial=GOLD)
    return y


def irak_l6(b, mark):
    x, z = polar(37, 5.83)
    with b.at(x, 0, z, 8, 0.85):
        _ziggurat(b, ((2.7, 0.75), (2.0, 0.65), (1.35, 0.55)))
        stairs(b, 0, 2.3, 0, 0.55, 1.4, 1.5, M_BRICK3, steps=10)


def irak_l7(b, mark):
    x, z = polar(128, 5.95)
    with b.at(x, 0, z, 38, 0.9):  # hanging gardens
        y = 0.0
        for i, (w, h) in enumerate(((3.3, 0.85), (2.5, 0.85), (1.7, 0.85), (1.0, 0.8))):
            zz = -i * 0.18
            b.box(0, y, zz, w, h, w * 0.8, M_BRICK if i % 2 == 0 else M_BRICK3)
            n = int(w / 0.5)
            for k in range(n):
                b.extrude(arch_points(0.28, h * 0.7, pointed=0.0), 0.05, DARK,
                          x=-w / 2 + (k + 0.5) * w / n, y=y + 0.06, z=zz + w * 0.4)
            y += h
            b.box(0, y, zz, w + 0.08, 0.1, w * 0.8 + 0.08, M_BRICK2)
            b.box(0, y + 0.1, zz, w - 0.15, 0.04, w * 0.8 - 0.15, col("#3f6d2b"))
            for k in range(int(w * 8)):
                px = b.rng.uniform(-w / 2 + 0.1, w / 2 - 0.1)
                pz = b.rng.choice((w * 0.4 - 0.08, w * 0.4 - 0.2, -w * 0.4 + 0.1))
                bush(b, px, zz + pz, y=y + 0.1, s=0.65, color=M_GREEN if k % 3 else LEAF_DARK)
                if k % 4 == 0:
                    b.box(px, y - 0.3, zz + w * 0.4 + 0.05, 0.08, 0.44, 0.05, LEAF)
        b.box(0.32, 0.1, 1.36, 0.22, 1.6, 0.04, col("#6fd3e8"), mat="water")
        b.dome(0, y + 0.1, -0.54, 0.36, 0.4, GOLD, mat="metal", finial=GOLD)


# =========================================================================
# İran İmparatorluğu - Persian iwans, turquoise domes, gardens
# =========================================================================

P_SAND, P_SAND2, P_WHITE = col("#e3c597"), col("#c09a68"), col("#f0e6cf")
P_TURQ, P_BLUE, P_CRIMSON = col("#17a7b8"), col("#1b5fa6"), col("#9a2f4a")


def _iwan(b, z, w=2.2, h=2.7, depth=0.6):
    """Tall tiled portal frame around a great pointed arch."""
    b.box(0, 0, z, w, h, depth, P_SAND)
    front = z + depth / 2
    for side in (-1, 1):
        b.box(side * (w / 2 - 0.09), 0, front + 0.02, 0.15, h, 0.05, P_BLUE, mat="glaze")
    b.box(0, h - 0.17, front + 0.02, w, 0.15, 0.05, P_BLUE, mat="glaze")
    for i in range(10):
        b.box(-w / 2 + 0.2 + i * (w - 0.4) / 9, h - 0.14, front + 0.055, 0.08, 0.08, 0.03, P_WHITE, mat="glaze")
    for i, (k, color, mat) in enumerate(((0.76, P_TURQ, "glaze"), (0.62, P_WHITE, "paint"), (0.54, DARK, "paint"))):
        b.extrude(arch_points(w * k, h * (0.86 - i * 0.05), pointed=0.75), 0.05, color, z=front + 0.012 * (i + 1), mat=mat)
    b.box(0, h, z, w + 0.12, 0.13, depth + 0.12, P_SAND2)
    for i in range(int(w / 0.18)):
        b.cone(-w / 2 + 0.1 + i * 0.18, h + 0.13, front - 0.03, 0.05, 0.17, P_TURQ, seg=4, mat="glaze", smooth=False)


def _persian_dome(b, x, y, z, r, color=None, drum=0.45):
    color = color or P_TURQ
    b.cyl(x, y, z, r * 0.93, drum, P_SAND, seg=16)
    b.cyl(x, y + drum * 0.55, z, r * 0.96, drum * 0.3, P_BLUE, seg=16, mat="glaze", jitter=0.15)
    for i in range(10):
        wx, wz = polar(i * 36, r * 0.92)
        window(b, x + wx, y + drum * 0.08, z + wz, ry=i * 36, w=r * 0.14, h=drum * 0.42)
    b.dome(x, y + drum, z, r, r * 1.2, color, bulge=0.2, seg=24, rings=10, finial=GOLD)
    for i in range(12):  # gilded ribs as small studs
        wx, wz = polar(i * 30, r * 1.06)
        b.box(x + wx, y + drum + r * 0.28, z + wz, 0.05, 0.1, 0.05, GOLD, ry=i * 30, mat="metal")


def iran_l1(b, mark):
    _plaza(b, col("#cdb389"), 3.7, border=col("#1e9aa8"))
    for angle, r in ((-66, 5.3), (-94, 5.25)):
        x, z = polar(angle, r)
        if _free(b, x, z, 0.6):
            tent(b, x, z, -x * 8, P_CRIMSON)
    _houses(b, "iran", ((62, 5.6), (84, 5.45), (104, 5.45), (-130, 5.45)))
    for x in (-1.15, 1.15):  # an avenue of cypresses to the gate
        for z in (4.95, 5.95, 6.95):
            cypress(b, x, z, s=0.95)
    campfire(b, mark, "smoke", -5.6, 3.0)


def iran_l2(b, mark):
    _houses(b, "iran", ((-20, 7.2), (24, 7.0), (76, 6.8), (-76, 6.9), (-150, 6.8), (-112, 6.8), (50, 7.0)))
    for _ in range(16):
        a, r = b.rng.uniform(0, 360), b.rng.uniform(6.0, 7.7)
        if abs(((a + 180) % 360) - 180) > 16:
            s = b.rng.uniform(0.7, 1.1)
            if _free(b, *polar(a, r), 0.25):
                cypress(b, *polar(a, r), s=s)
    _chimney(b, mark, (-76, 76), 6.9, 1.7)


def iran_l3(b, mark):
    x, z = polar(-38, 5.55)
    with b.at(x, 0, z, -38):  # vaulted bazaar
        b.box(0, 0, -0.4, 3.0, 0.9, 1.5, P_SAND)
        b.box(0, 0.9, -0.4, 3.12, 0.1, 1.62, P_SAND2)
        for i in range(3):
            b.dome(-1.0 + i, 1.0, -0.4, 0.5, 0.42, P_SAND if i != 1 else P_TURQ, mat="paint" if i != 1 else "glaze", finial=GOLD)
        for i in range(4):
            px = -1.08 + i * 0.72
            b.extrude(arch_points(0.56, 0.74, pointed=0.75), 0.05, P_TURQ, x=px, z=0.36, mat="glaze")
            b.extrude(arch_points(0.44, 0.66, pointed=0.75), 0.05, DARK, x=px, z=0.385)
        stall(b, -0.9, 1.0, 5, P_CRIMSON)
        stall(b, 0.65, 1.1, -5, P_BLUE)
    _houses(b, "iran", ((99, 7.0), (-99, 6.9), (150, 6.8)))


def iran_l4(b, mark):
    _city_walls(b, mark, P_SAND, "dome", P_TURQ, band=P_BLUE, h=1.35)


def iran_l5(b, mark):
    with _great_hall(b, mark) as hall_mark:  # apadana: a hypostyle audience hall on a raised terrace
        b.box(0, 0, 0, 6.3, 0.75, 2.7, P_WHITE, taper=0.97)
        for i in range(20):
            b.box(-2.9 + i * 0.305, 0.18, 1.36, 0.14, 0.42, 0.04, P_SAND2)
        stairs(b, -1.8, 2.15, 0, 1.1, 0.75, 0.8, P_WHITE)
        stairs(b, 1.8, 2.15, 0, 1.1, 0.75, 0.8, P_WHITE)
        b.box(0, 0.75, -0.7, 5.3, 1.75, 0.8, P_SAND)
        for i in range(5):
            door(b, -2.0 + i * 1.0, 0.75, -0.28, w=0.42, h=0.95, frame=P_BLUE)
        for i in range(10):
            px = -2.7 + i * 0.6
            column(b, px, 0.95, 1.9, P_WHITE, y=0.75, r=0.11, capital=GOLD)
            column(b, px, 0.2, 1.9, P_WHITE, y=0.75, r=0.11, capital=GOLD)
        b.box(0, 2.65, 0.05, 6.0, 0.18, 2.3, P_SAND2)
        b.box(0, 2.83, 0.05, 6.15, 0.1, 2.45, P_TURQ, mat="glaze")
        for i in range(28):
            b.box(-2.9 + i * 0.215, 2.93, 1.22, 0.1, 0.16, 0.08, P_WHITE)
        _persian_dome(b, 0, 2.93, -0.3, 0.75, drum=0.3)
        for px in (-2.8, 2.8):
            flag(hall_mark, "flag", px, 2.95, 0.9, 0.85, b)


def iran_l6(b, mark):
    x, z = polar(37, 5.75)
    with b.at(x, 0, z, 37, 0.82):  # chahar bagh: four-part garden with water channels
        b.box(0, -0.04, 0, 3.4, 0.1, 3.4, P_WHITE)
        for sx in (-1, 1):
            for sz in (-1, 1):
                b.box(sx * 0.87, 0.06, sz * 0.87, 1.35, 0.06, 1.35, col("#4f8a3c"))
                cypress(b, sx * 1.35, sz * 1.35, y=0.1, s=0.75)
                for i in range(9):
                    b.dome(sx * 0.87 + b.rng.uniform(-0.5, 0.5), 0.1, sz * 0.87 + b.rng.uniform(-0.5, 0.5), 0.08, 0.09,
                           col(b.rng.choice(("#d9486a", "#f2c43d", "#ffffff"))), seg=7, rings=3, mat="paint")
        b.box(0, 0.06, 0, 0.26, 0.04, 3.2, col("#4fc3dc"), mat="water")
        b.box(0, 0.06, 0, 3.2, 0.04, 0.26, col("#4fc3dc"), mat="water")
        b.cyl(0, 0.06, 0, 0.5, 0.16, P_BLUE, seg=8, mat="glaze", smooth=False)
        b.cyl(0, 0.2, 0, 0.4, 0.04, col("#6fd3e8"), seg=8, mat="water", smooth=False)
        b.cyl(0, 0.2, 0, 0.07, 0.4, P_WHITE, seg=8)
        b.cyl(0, 0.58, 0, 0.2, 0.06, P_WHITE, seg=10, r_top=0.24)
        b.cone(0, 0.62, 0, 0.07, 0.4, col("#bfefff"), seg=7, mat="water")


def iran_l7(b, mark):
    x, z = polar(128, 5.95)
    with b.at(x, 0, z, 38, 0.88):
        b.box(0, 0, 0, 3.2, 0.35, 3.0, P_WHITE)
        b.box(0, 0.35, -0.2, 2.5, 1.55, 2.3, P_SAND)
        for side in (-1, 1):
            for dz in (-0.7, 0.15):
                b.extrude(arch_points(0.55, 1.1, pointed=0.75), 0.05, P_TURQ, x=side * 1.26, y=0.5, z=dz, ry=side * 90, mat="glaze")
                window(b, side * 1.28, 0.62, dz, ry=side * 90, w=0.26, h=0.6)
        b.box(0, 1.9, -0.2, 2.65, 0.16, 2.45, P_BLUE, mat="glaze")
        _persian_dome(b, 0, 2.06, -0.3, 1.15, drum=0.6)
        _iwan(b, 1.05, w=1.8, h=2.6, depth=0.45)
        for side in (-1, 1):
            tower_round(b, side * 1.35, 1.2, 0.2, 3.8, P_SAND, roof="dome", roof_color=GOLD, band=P_TURQ, slits=False)


# =========================================================================
# Mısır Krallığı - pylons, temples, obelisks and pyramids on the Nile
# =========================================================================

E_SAND, E_SAND2, E_STONE = col("#e2c083"), col("#bd9354"), col("#f0d79c")
E_BLUE, E_RED, E_TEAL = col("#2456b0"), col("#b5472b"), col("#1f8f86")


def _pylon(b, z, w=1.5, h=2.6, gap=0.9):
    for side in (-1, 1):
        x = side * (gap / 2 + w / 2)
        b.box(x, 0, z, w, h, 0.95, E_SAND, taper=0.8)
        b.box(x, h, z, w * 0.84, 0.1, 0.84, E_BLUE, mat="glaze")
        b.box(x, h + 0.1, z, w * 0.9, 0.16, 0.9, E_STONE)
        for i in range(4):  # painted registers
            yy = 0.35 + i * 0.5
            depth = 0.95 * (1 - 0.2 * yy / h) / 2
            for k in range(5):
                b.box(x - 0.42 + k * 0.21, yy, z + depth + 0.005, 0.1, 0.24, 0.03,
                      (E_RED, E_BLUE, E_TEAL, E_SAND2)[(i + k) % 4])
    b.box(0, h * 0.6, z, gap + 0.2, 0.36, 0.7, E_STONE)
    b.box(0, h * 0.6 + 0.36, z, gap + 0.3, 0.1, 0.8, E_BLUE, mat="glaze")
    b.extrude([(-0.62, 0.05), (-0.1, 0.0), (0, 0.1), (0.1, 0.0), (0.62, 0.05), (0.2, 0.16), (-0.2, 0.16)], 0.04,
              GOLD, y=h * 0.6 + 0.08, z=z + 0.37, mat="metal")
    b.box(0, 0, z - 0.35, gap, h * 0.6, 0.08, DARK)


def _obelisk(b, x, z, h=3.2, y=0.0):
    with b.at(x, y, z):
        b.box(0, 0, 0, 0.62, 0.22, 0.62, E_SAND2)
        b.box(0, 0.22, 0, 0.36, h, 0.36, E_STONE, taper=0.68)
        for i in range(int(h * 3)):
            b.box(0, 0.45 + i * 0.28, 0.165 - i * 0.012, 0.11, 0.1, 0.02, E_SAND2)
        b.hip_roof(0, h + 0.22, 0, 0.25, 0.3, 0.25, GOLD, ridge=0.0, eave=0.0)


def _pyramid(b, x, z, size, h, cap=True, y=0.0):
    with b.at(x, y, z):
        n = max(8, int(h / 0.24))
        top = 0.8 if cap else 0.94
        for i in range(n):
            t = i / n
            if t >= top:
                break
            w = size * (1 - t)
            b.box(0, i * h / n, 0, w, h / n * 1.04, w, E_SAND if i % 2 == 0 else E_STONE, taper=1 - (1 / n) / max(0.05, 1 - t) * 0.45, jitter=0.07)
        t = math.ceil(top * n) / n
        w = size * (1 - t)
        if cap:
            b.hip_roof(0, h * t, 0, w * 1.04, h * (1 - t) * 1.04, w * 1.04, GOLD, ridge=0.0, eave=0.0)


def _sphinx(b, x, z, ry, s=1.0):
    with b.at(x, 0, z, ry, s):
        b.box(0, 0, 0, 0.62, 0.22, 1.35, E_SAND2)
        b.box(0, 0.22, -0.12, 0.42, 0.36, 0.86, E_SAND, taper=0.82)
        for side in (-1, 1):
            b.box(side * 0.15, 0.22, 0.46, 0.13, 0.11, 0.42, E_SAND)
            b.dome(side * 0.2, 0.22, -0.4, 0.17, 0.34, E_SAND, seg=10, rings=4, mat="paint")
        b.box(0, 0.45, 0.24, 0.26, 0.34, 0.22, E_SAND)
        b.box(0, 0.62, 0.22, 0.44, 0.34, 0.16, E_BLUE, taper=0.6)
        for i in range(4):
            b.box(0, 0.65 + i * 0.07, 0.305, 0.42 - i * 0.04, 0.025, 0.012, GOLD, mat="metal")
        b.dome(0, 0.7, 0.3, 0.12, 0.2, E_STONE, seg=10, rings=4, mat="paint")


def misir_l1(b, mark):
    _plaza(b, col("#d5b57c"), 3.7)
    b.box(0, 0, -0.4, 3.9, 0.3, 3.4, E_SAND2)
    for side in (-1, 1):
        b.box(side * 1.65, 0.3, -0.6, 0.45, 1.25, 2.7, E_SAND, taper=0.9)
    b.box(0, 0.3, -1.85, 3.6, 1.25, 0.45, E_SAND, taper=0.94)
    for i in range(4):
        for side in (-1, 1):
            column(b, side * 0.95, -1.35 + i * 0.6, 1.55, E_STONE, y=0.3, r=0.13, capital=E_TEAL if i % 2 else E_BLUE)
    for side in (-1, 1):
        b.box(side * 0.95, 1.85, -0.45, 0.5, 0.16, 2.3, E_SAND)
        b.box(side * 0.95, 2.01, -0.45, 0.56, 0.08, 2.36, E_BLUE, mat="glaze")
    b.box(0, 0.3, -1.25, 1.1, 1.9, 0.7, E_STONE, taper=0.9)
    door(b, 0, 0.3, -0.9, w=0.5, h=1.1, frame=E_BLUE)
    b.box(0, 2.2, -1.25, 1.1, 0.14, 0.72, GOLD, mat="metal")
    _pylon(b, 1.35, w=1.35, h=2.45, gap=0.95)
    for side in (-1, 1):
        _obelisk(b, side * 1.0, 2.5, h=2.2)
        flag(mark, "flag", side * 2.0, 0, 2.05, 2.5, b)
    _pyramid(b, -4.4, -4.4, 3.0, 2.3)
    for angle, r in ((-66, 5.3), (-98, 5.3)):
        x, z = polar(angle, r)
        tent(b, x, z, -x * 8, E_BLUE)
    _houses(b, "misir", ((56, 4.8), (92, 5.1), (-132, 5.0), (120, 5.2)))
    for x, z in ((-3.4, 3.0), (3.5, 2.8), (3.2, -2.6), (2.2, 4.3)):
        palm(b, x, z, s=1.15)
    campfire(b, mark, "smoke", -4.2, 4.2)


def misir_l2(b, mark):
    _houses(b, "misir", ((-26, 7.1), (24, 7.0), (76, 6.8), (-76, 6.9), (126, 6.9), (-116, 6.7), (50, 6.7), (-52, 7.2)))
    for _ in range(16):
        a, r = b.rng.uniform(0, 360), b.rng.uniform(5.8, 7.7)
        if abs(((a + 180) % 360) - 180) > 16 and not (200 < a < 250):
            palm(b, *polar(a, r), s=b.rng.uniform(0.75, 1.1))
    mark("smoke", *_lift(76, 6.8, 1.5), 0.0, 0.5)


def misir_l3(b, mark):
    x, z = polar(-38, 5.4)
    with b.at(x, 0, z, 18):
        for i in range(3):
            gx = -0.95 + i * 0.95
            b.cyl(gx, 0, -0.8, 0.4, 0.75, E_STONE, seg=12, r_top=0.33)
            b.dome(gx, 0.75, -0.8, 0.33, 0.35, E_SAND2, mat="paint")
            window(b, gx, 0.25, -0.43, w=0.14, h=0.24)
        stall(b, -0.85, 0.4, 5, E_BLUE)
        stall(b, 0.55, 0.5, -5, E_RED)
        stall(b, -0.15, 1.45, 0, E_TEAL)
        for i in range(8):
            b.cyl(1.35 + b.rng.uniform(-0.2, 0.2), 0, -0.2 + i * 0.17, 0.09, 0.24, col("#b5653a"), seg=8, r_top=0.05)
    _houses(b, "misir", ((99, 7.0), (-99, 6.9), (153, 6.5)))


def misir_l4(b, mark):
    def gate(b, mark, left, right, color, roof, roof_color, style, band, stepped, h):
        z = GATE_Z
        for side in (-1, 1):
            wall(b, (side * 2.2, z), left if side < 0 else right, h, color, crenel=False, band=band)
        _pylon(b, z, w=1.65, h=2.7, gap=1.2)
        for side in (-1, 1):
            flag(mark, "flag", side * 1.5, 2.95, z, 0.85, b)

    _city_walls(b, mark, E_SAND, "flat", None, style="square", band=E_BLUE, h=1.3, gate=gate)


def misir_l5(b, mark):
    z = -5.0
    with b.at(0, 0, z):  # hypostyle palace
        b.box(0, 0, 0, 6.0, 0.55, 2.7, E_SAND2, taper=0.96)
        stairs(b, 0, 2.1, 0, 1.4, 0.55, 0.75, E_STONE)
        b.box(0, 0.55, -0.6, 5.4, 1.9, 1.1, E_SAND, taper=0.95)
        for i in range(8):
            px = -2.45 + i * 0.7
            column(b, px, 0.75, 1.9, E_STONE, y=0.55, r=0.17, capital=E_TEAL if i % 2 else E_BLUE)
            b.cyl(px, 0.95, 0.75, 0.185, 0.1, E_RED, seg=12)
            b.cyl(px, 1.15, 0.75, 0.182, 0.07, E_BLUE, seg=12)
        b.box(0, 2.45, 0.1, 5.6, 0.3, 1.9, E_SAND)
        b.box(0, 2.75, 0.1, 5.8, 0.14, 2.1, E_BLUE, mat="glaze")
        b.box(0, 2.89, 0.1, 5.7, 0.1, 2.0, E_STONE)
        for i in range(16):
            b.box(-2.6 + i * 0.347, 2.52, 1.06, 0.14, 0.18, 0.04, (GOLD, E_RED, E_TEAL)[i % 3])
        b.box(0, 2.99, -0.3, 2.4, 0.85, 1.1, E_SAND, taper=0.92)
        for px in (-0.6, 0, 0.6):
            window(b, px, 3.15, 0.24, w=0.24, h=0.46, frame=E_BLUE)
        b.box(0, 3.84, -0.3, 2.5, 0.14, 1.2, GOLD, mat="metal")
    flag(mark, "flag", -2.7, 3.0, z + 0.9, 0.9, b)
    flag(mark, "flag", 2.7, 3.0, z + 0.9, 0.9, b)


def misir_l6(b, mark):
    x, z = polar(37, 5.6)
    with b.at(x, 0, z, -20):
        b.box(0, -0.04, 0, 3.0, 0.1, 3.0, E_STONE)
        _obelisk(b, 0, -0.5, h=4.2)
        for side in (-1, 1):
            for dz in (0.15, 1.15):
                _sphinx(b, side * 0.95, dz, -side * 90, s=0.8)


def misir_l7(b, mark):
    # the great pyramid rises over the first, smaller one
    _pyramid(b, -4.5, -4.5, 4.8, 4.2)
    _pyramid(b, 4.9, -3.9, 3.1, 2.6)


KINGDOM_BUILDERS = {
    "turk": [turk_l1, turk_l2, turk_l3, turk_l4, turk_l5, turk_l6, turk_l7],
    "kurdistan": [kurd_l1, kurd_l2, kurd_l3, kurd_l4, kurd_l5, kurd_l6, kurd_l7],
    "irak": [irak_l1, irak_l2, irak_l3, irak_l4, irak_l5, irak_l6, irak_l7],
    "iran": [iran_l1, iran_l2, iran_l3, iran_l4, iran_l5, iran_l6, iran_l7],
}


def build_kingdom(kingdom):
    import cultures  # imported late: these borrow this module's palette and parts
    import levels_east
    import levels_west
    import temples

    clear_scene()
    seed = list(KINGDOM_BUILDERS).index(kingdom) * 100 + 7

    def free(x, z, pad):
        return temples.clear(kingdom, x, z, pad)

    for i, fn in enumerate(KINGDOM_BUILDERS[kingdom]):
        _node(f"L{i + 1}", seed + i, fn, free=free)
    # the mosque or church: its name makes the game show it together with the level 2 layer
    _node("L2_temple", seed + 50, temples.layer(kingdom), subdivide=1.8)
    seats = {**levels_east.SEATS, **levels_west.SEATS}
    index = list(cultures.CULTURES).index(kingdom)
    for level, fn in enumerate(seats[kingdom], 1):
        _node(f"seat{level}", 31 + index * 7 + level, _seat(fn, level))  # the seeds of the approval sheets
    _node("palace", *cultures.palace(kingdom))  # every state has a palace of its own look
    export(kingdom, "kingdoms")


def build_all():
    for kingdom in KINGDOM_BUILDERS:
        build_kingdom(kingdom)


import realms  # noqa: E402 - the other states; it borrows the layers and helpers above

KINGDOM_BUILDERS.update(realms.BUILDERS)
