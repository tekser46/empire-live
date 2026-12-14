"""A house of worship for every capital: five mosques and five churches, each in its own manner.

kingdoms.py puts each one into its state's GLB as `L2_temple`, so the game shows it with the level 2 layer
(Kingdoms.tsx reads the level from the second letter of the name). Same conventions as the other scripts:
game coordinates, +z faces the camera, ground at y=0; each building is drawn around its own centre, keeps
within about 2.8 x 2.4 and stays under 1500 triangles.
"""
import math

from common import TAU, col, polar
from parts import DARK, GOLD

#: where each one stands: degrees round the city centre (0 = front, positive toward +x), distance, own turn.
#: Chosen per capital on the driest ground beside the seat: seas and rivers come close to several of them.
SPOTS = {
    "turk": (-127, 6.1, 27),
    "kurdistan": (90, 6.05, -18),
    "irak": (-141, 6.2, 25),
    "iran": (90, 6.05, -18),
    "arap": (90, 6.05, -18),
    "rus": (-127, 6.15, 25),
    "lehistan": (-122, 6.15, 27),
    "alman": (-127, 6.15, 25),
    "fransa": (90, 6.05, -18),
    "ingiliz": (-121, 6.1, 24),
}
#: half the width and depth of the ground a house of worship takes
HALF_W, HALF_D = 1.4, 1.18
#: the platform reaches this far below the town's level: the ground falls away behind several capitals
FOOT = 1.6
TOP = 0.14  # floor of the platform

GILT = col("#f4bd35")
WHITE = col("#efe9dd")
GLASS = col("#2b4d7c")
NIGHT = col("#241c16")


def clear(kingdom, x, z, pad):
    """Whether (x, z) is more than `pad` away from the ground of the kingdom's house of worship."""
    angle, radius, turn = SPOTS[kingdom]
    cx, cz = polar(angle, radius)
    a = math.radians(turn)
    u = (x - cx) * math.cos(a) - (z - cz) * math.sin(a)
    v = (x - cx) * math.sin(a) + (z - cz) * math.cos(a)
    return math.hypot(max(abs(u) - HALF_W, 0), max(abs(v) - HALF_D, 0)) > pad


def shade(c, k):
    return tuple(min(1.0, v * k) for v in c)


# =========================================================================
# shapes: cheap ones, the whole building has a budget of 1500 triangles
# =========================================================================

def base(b, w, d, color):
    b.box(0, -FOOT, 0, w, FOOT + TOP, d, color, taper=0.97)


def raised(b, pts, color, x=0.0, y=0.0, z=0.0, ry=0.0, depth=0.03, mat="paint", jitter=0.03):
    """A flat ornament standing `depth` proud of a wall: its face and its edges, nothing behind."""
    n = len(pts)
    v = [(u, w, depth) for u, w in pts] + [(u, w, 0) for u, w in pts]
    f = [tuple(range(n))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    with b.at(x, y, z, ry):
        b.mesh(v, f, color, mat, False, jitter)


def pointed(w, h):
    hw = w / 2
    return [(-hw, 0), (hw, 0), (hw, h - w * 0.62), (hw * 0.64, h - w * 0.24), (0, h), (-hw * 0.64, h - w * 0.24),
            (-hw, h - w * 0.62)]


def rounded(w, h, steps=4):
    hw = w / 2
    s = h - hw
    arc = [(hw * math.cos(i / steps * math.pi), s + hw * math.sin(i / steps * math.pi)) for i in range(steps + 1)]
    return [(-hw, 0), (hw, 0)] + arc


def disc(r, n):
    return [(math.cos(i / n * TAU) * r, math.sin(i / n * TAU) * r) for i in range(n)]


def lathe(b, x, y, z, profile, color, seg=10, mat="paint", smooth=True, ribs=0.0):
    """Surface of revolution from (radius, height) pairs; a last radius of 0 closes it to a point.
    `ribs` pulls every other meridian in, for the fluted domes."""
    closed = profile[-1][0] == 0
    rings = profile[:-1] if closed else profile
    v, f = [], []
    for radius, height in rings:
        for i in range(seg):
            a = i / seg * TAU
            r = radius * (1 - ribs * (i % 2))
            v.append((math.cos(a) * r, height, math.sin(a) * r))
    for j in range(len(rings) - 1):
        for i in range(seg):
            n = (i + 1) % seg
            f.append((j * seg + i, (j + 1) * seg + i, (j + 1) * seg + n, j * seg + n))
    top = (len(rings) - 1) * seg
    if closed:
        v.append((0, profile[-1][1], 0))
        f += [(top + i, len(v) - 1, top + (i + 1) % seg) for i in range(seg)]
    else:
        f.append(tuple(reversed(range(top, top + seg))))
    with b.at(x, y, z):
        b.mesh(v, f, color, mat, smooth, 0.02)


def spike(b, x, y, z, h=0.16, r=0.035, color=GILT):
    b.cone(x, y, z, r, h, color, seg=5, mat="metal", smooth=False)


def crescent(b, x, y, z, s=1.0):
    """A gilded stem with a crescent opening upwards."""
    b.box(x, y - 0.02, z, 0.032 * s, 0.17 * s, 0.032 * s, GILT, mat="metal")
    outer, inner, lift = 0.11 * s, 0.081 * s, 0.045 * s
    pts = [(math.cos(math.radians(a)) * outer, math.sin(math.radians(a)) * outer)
           for a in (130, 175, 225, 270, 315, 365, 410)]
    pts += [(math.cos(math.radians(a)) * inner, lift + math.sin(math.radians(a)) * inner)
            for a in (-10, -55, -90, -125, -170)]
    b.extrude(pts, 0.032 * s, GILT, x=x, y=y + 0.14 * s + outer, z=z, mat="metal")


def cross(b, x, y, z, s=1.0, orthodox=False):
    b.box(x, y - 0.02, z, 0.036 * s, 0.36 * s, 0.036 * s, GILT, mat="metal")
    b.box(x, y + 0.2 * s, z, 0.18 * s, 0.036 * s, 0.03 * s, GILT, mat="metal")
    if orthodox:
        b.box(x, y + 0.275 * s, z, 0.09 * s, 0.028 * s, 0.028 * s, GILT, mat="metal")
        raised(b, [(-0.065 * s, 0.03 * s), (0.065 * s, -0.012 * s), (0.065 * s, 0.014 * s), (-0.065 * s, 0.056 * s)],
               GILT, x=x, y=y + 0.07 * s, z=z - 0.014 * s, depth=0.028 * s, mat="metal")


def ridge_z(b, x, y, z, w, h, length, color):
    """A pitched roof whose ridge runs front to back; `w` across."""
    b.gable(x, y, z, length, h, w, color, ry=90)


def pediment(b, x, y, z, w, h, color):
    """The triangular wall that closes such a roof at the front; it stands above the eaves, so it has a back."""
    b.extrude([(-w / 2, 0), (w / 2, 0), (0, h)], 0.03, color, x=x, y=y, z=z + 0.015)


# =========================================================================
# mosques
# =========================================================================

def turk(b):
    """Ottoman: a lead dome stepping down to half domes, a domed portico and two pencil minarets."""
    stone, dim, lead, tile = col("#e0d2b0"), col("#b7a27c"), col("#5f7890"), col("#1d87a8")
    base(b, 2.72, 2.24, dim)
    z = -0.3
    b.box(0, TOP, z, 1.6, 0.96, 1.3, stone)
    b.box(0, 1.1, z, 1.7, 0.07, 1.4, dim)
    for sx in (-1, 1):  # weight turrets at the corners
        for sz in (-1, 1):
            b.cyl(sx * 0.73, 1.17, z + sz * 0.58, 0.1, 0.24, stone, seg=6, smooth=False)
            b.dome(sx * 0.73, 1.41, z + sz * 0.58, 0.12, 0.14, lead, seg=6, rings=3)
        b.dome(sx * 0.6, 1.17, z, 0.34, 0.3, lead, seg=10, rings=4)  # half domes against the drum
        for dz in (-0.3, 0.3):
            raised(b, rounded(0.2, 0.46, 3), NIGHT, x=sx * 0.8, y=0.46, z=z + dz, ry=sx * 90)
    b.cyl(0, 1.17, z, 0.62, 0.3, stone, seg=12, smooth=False)
    for a in (-60, -30, 0, 30, 60):
        px, pz = polar(a, 0.605)
        raised(b, rounded(0.11, 0.19, 3), NIGHT, x=px, y=1.21, z=z + pz, ry=a, depth=0.02)
    b.cyl(0, 1.47, z, 0.67, 0.06, dim, seg=12, smooth=False)
    b.dome(0, 1.53, z, 0.64, 0.58, lead, seg=14, rings=5, bulge=0.03)
    crescent(b, 0, 2.1, z, 1.1)
    # the portico of three little domes, and the tiled door behind it
    front = z + 0.65
    for px in (-0.75, -0.25, 0.25, 0.75):
        b.cyl(px, TOP, front + 0.45, 0.042, 0.6, WHITE, seg=5, smooth=False)
    b.box(0, 0.74, front + 0.24, 1.64, 0.13, 0.52, stone)
    for px in (-0.52, 0, 0.52):
        b.dome(px, 0.87, front + 0.24, 0.24, 0.21, lead, seg=8, rings=3)
    raised(b, pointed(0.44, 0.6), tile, y=TOP, z=front, depth=0.03, mat="glaze")
    raised(b, pointed(0.26, 0.48), NIGHT, y=TOP, z=front, depth=0.045)
    for sx in (-1, 1):
        x, mz = sx * 1.15, 0.12
        b.box(x, TOP, mz, 0.28, 0.5, 0.28, stone)
        b.cyl(x, 0.64, mz, 0.1, 1.72, stone, seg=8, r_top=0.09, smooth=False)
        b.cyl(x, 2.32, mz, 0.09, 0.13, dim, seg=8, r_top=0.19, smooth=False)
        b.cyl(x, 2.45, mz, 0.19, 0.09, stone, seg=8, smooth=False)
        b.cyl(x, 2.54, mz, 0.078, 0.52, stone, seg=8, smooth=False)
        b.cyl(x, 3.04, mz, 0.11, 0.06, dim, seg=8, smooth=False)
        b.cone(x, 3.1, mz, 0.105, 0.68, lead, seg=8, smooth=False)
        spike(b, x, 3.74, mz, 0.2, 0.03)


def kurdistan(b):
    """Artuqid stonework of the uplands: fluted stone domes and a square-footed minaret."""
    stone, course, pale, green = col("#c4a87e"), col("#8a735a"), col("#d8c096"), col("#25824a")
    base(b, 2.72, 2.2, course)
    x, z = -0.28, -0.22
    b.box(x, TOP, z, 1.96, 0.94, 1.32, stone)
    for y in (0.34, 0.72):  # the striped courses
        b.box(x, y, z, 1.98, 0.07, 1.34, course)
    b.box(x, 1.08, z, 2.06, 0.1, 1.42, course)
    for i in range(9):
        b.box(x - 0.92 + i * 0.23, 1.18, z + 0.66, 0.1, 0.11, 0.08, pale)
    for dx, r, seg in ((-0.14, 0.62, 20), (0.68, 0.27, 12)):
        b.cyl(x + dx, 1.18, z - 0.08, r, 0.24, stone, seg=8, smooth=False, ry=22.5)
        lathe(b, x + dx, 1.42, z - 0.08, [(p * r, h * r) for p, h in (
            (0.97, 0), (1.08, 0.28), (0.98, 0.62), (0.72, 0.94), (0.34, 1.18), (0, 1.3))],
            pale, seg=seg, smooth=False, ribs=0.11)
        crescent(b, x + dx, 1.42 + r * 1.28, z - 0.08, 0.9 if r > 0.4 else 0.7)
    front = z + 0.66
    b.box(x - 0.14, TOP, front + 0.02, 0.84, 1.3, 0.14, pale)  # the tall portal
    b.box(x - 0.14, 1.44, front + 0.02, 0.92, 0.09, 0.2, course)
    raised(b, pointed(0.62, 1.12), course, x=x - 0.14, y=TOP, z=front + 0.09, depth=0.02)
    raised(b, pointed(0.46, 0.94), NIGHT, x=x - 0.14, y=TOP, z=front + 0.09, depth=0.035)
    raised(b, pointed(0.28, 0.58), green, x=x - 0.14, y=TOP, z=front + 0.09, depth=0.048)
    for dx in (-0.8, -0.58, 0.46, 0.72):
        raised(b, pointed(0.13, 0.36), NIGHT, x=x + dx, y=0.46, z=front, depth=0.02)
    mx, mz = 1.05, 0.5
    b.box(mx, TOP, mz, 0.46, 1.5, 0.46, stone)
    for y in (0.62, 1.16):
        b.box(mx, y, mz, 0.5, 0.08, 0.5, course)
    raised(b, pointed(0.15, 0.3), NIGHT, x=mx, y=0.76, z=mz + 0.23)
    raised(b, pointed(0.13, 0.26), NIGHT, x=mx, y=1.28, z=mz + 0.23)
    b.box(mx, 1.64, mz, 0.54, 0.08, 0.54, pale)
    b.cyl(mx, 1.72, mz, 0.18, 0.98, stone, seg=8, smooth=False, ry=22.5)
    b.cyl(mx, 2.16, mz, 0.195, 0.08, green, seg=8, smooth=False, ry=22.5, mat="glaze")
    b.cyl(mx, 2.62, mz, 0.18, 0.14, course, seg=8, r_top=0.29, smooth=False, ry=22.5)
    b.cyl(mx, 2.76, mz, 0.29, 0.13, pale, seg=8, smooth=False, ry=22.5)
    b.cyl(mx, 2.89, mz, 0.13, 0.36, stone, seg=8, smooth=False, ry=22.5)
    for a in (0, 90, -90):
        px, pz = polar(a, 0.12)
        raised(b, pointed(0.08, 0.22), NIGHT, x=mx + px, y=2.93, z=mz + pz, ry=a, depth=0.012)
    lathe(b, mx, 3.25, mz, [(0.17, 0), (0.18, 0.07), (0.13, 0.17), (0, 0.27)], pale, seg=12, smooth=False, ribs=0.13)
    crescent(b, mx, 3.5, mz, 0.75)


def spiral(b, x, y, z, r0, r1, height, turns, color, ledge, phase=0.0, seg=12):
    """The winding minaret of Samarra: a ramp that climbs round a tapering core. One connected skin, so
    that all of it faces outwards."""
    n = int(turns * seg)
    radius = lambda i: r0 + (r1 - r0) * min(i, n) / n
    level = lambda i: height * max(0, min(i, n)) / n
    verts, index, faces = [], {}, []

    def at(i, r, h):
        a = phase - i / seg * TAU
        p = (math.cos(a) * r, h, math.sin(a) * r)
        key = tuple(round(v, 4) for v in p)
        if key not in index:
            index[key] = len(verts)
            verts.append(p)
        return index[key]

    def face(*corners):
        unique = list(dict.fromkeys(corners))
        if len(unique) > 2:
            faces.append(unique)

    treads = []
    for i in range(n):
        j = i + 1
        inner0 = radius(i + seg) if i + seg < n else 0.0
        inner1 = radius(j + seg) if j + seg < n else 0.0
        face(at(i, radius(i), level(i - seg)), at(j, radius(j), level(j - seg)), at(j, radius(j), level(j)),
             at(i, radius(i), level(i)))
        treads.append(len(faces))
        face(at(i, radius(i), level(i)), at(j, radius(j), level(j)), at(j, inner1, level(j)), at(i, inner0, level(i)))
    # where the ramp ends, the face of its last step
    face(at(n, 0, level(n - seg)), at(n, r1, level(n - seg)), at(n, r1, height), at(n, 0, height))
    with b.at(x, y, z):
        b.mesh(verts, faces, color, "paint", False, 0.05)
    b.bm.faces.ensure_lookup_table()
    for k in treads:  # the walk of the ramp is paler, so that the winding reads from afar
        for loop in b.bm.faces[k - len(faces)].loops:
            loop[b.col] = (*ledge, 1.0)


def irak(b):
    """Abbasid brick: a buttressed court, a blue-domed prayer hall and the spiral minaret."""
    brick, deep, pale, blue = col("#cfa164"), col("#a97b46"), col("#e6c488"), col("#2153a6")
    base(b, 2.78, 2.28, deep)
    cx = -0.42
    for x0, x1 in ((cx - 0.9, cx - 0.27), (cx + 0.27, cx + 0.9)):  # front wall, open at the gate
        b.box((x0 + x1) / 2, TOP, 0.96, x1 - x0, 0.54, 0.12, brick)
    for sx in (-1, 1):
        b.box(cx + sx * 0.9, TOP, 0.05, 0.12, 0.54, 1.84, brick)
        for pz in (-0.3, 0.34, 0.96):  # round buttresses
            b.cyl(cx + sx * 0.93, TOP, pz, 0.11, 0.64, pale, seg=7, smooth=False)
    b.box(cx, TOP, 0.98, 0.58, 0.88, 0.16, blue, mat="glaze")  # the glazed gate
    b.box(cx, 1.02, 0.98, 0.66, 0.08, 0.2, GOLD, mat="metal")
    raised(b, pointed(0.32, 0.64), NIGHT, x=cx, y=TOP, z=1.06, depth=0.015)
    hz = -0.68
    b.box(cx, TOP, hz, 1.82, 0.86, 0.7, brick)
    b.box(cx, 1.0, hz, 1.9, 0.11, 0.78, blue, mat="glaze")
    for dx in (-0.68, -0.34, 0, 0.34, 0.68):
        raised(b, pointed(0.22, 0.56), NIGHT, x=cx + dx, y=TOP, z=hz + 0.35, depth=0.02)
    for i in range(8):
        b.box(cx - 0.84 + i * 0.24, 1.11, hz + 0.34, 0.11, 0.12, 0.08, pale)
    b.box(cx, 1.11, hz - 0.02, 0.78, 0.26, 0.6, pale)
    b.cyl(cx, 1.37, hz - 0.02, 0.32, 0.22, brick, seg=8, smooth=False, ry=22.5)
    lathe(b, cx, 1.59, hz - 0.02, [(0.3, 0), (0.36, 0.14), (0.33, 0.32), (0.21, 0.48), (0.08, 0.56), (0, 0.62)],
          blue, seg=12, mat="glaze")
    crescent(b, cx, 2.2, hz - 0.02, 0.85)
    mx, mz = 0.95, 0.12
    b.box(mx, TOP, mz, 0.9, 0.3, 0.9, pale, taper=0.96)
    spiral(b, mx, TOP + 0.3, mz, 0.47, 0.18, 2.35, 2.5, brick, pale, phase=math.radians(120))
    top = TOP + 0.3 + 2.35
    b.cyl(mx, top - 1.0, mz, 0.13, 1.0, deep, seg=8, smooth=False)  # the core the last turn climbs round
    b.cyl(mx, top, mz, 0.16, 0.32, pale, seg=8, smooth=False)
    for a in (0, 90, -90):
        px, pz = polar(a, 0.15)
        raised(b, pointed(0.08, 0.2), NIGHT, x=mx + px, y=top + 0.05, z=mz + pz, ry=a, depth=0.012)
    b.cyl(mx, top + 0.32, mz, 0.19, 0.06, deep, seg=8, smooth=False)
    crescent(b, mx, top + 0.38, mz, 0.8)


def iran(b):
    """Persian: a tiled iwan between two slender minarets and a great turquoise dome."""
    sand, dim, turq, blue, white = col("#e3c597"), col("#bd9868"), col("#17a7b8"), col("#1b5fa6"), col("#f0e6cf")
    base(b, 2.66, 2.24, dim)
    z = -0.32
    b.box(0, TOP, z, 1.86, 0.92, 1.3, sand)
    b.box(0, 0.94, z, 1.9, 0.1, 1.34, turq, mat="glaze")
    b.box(0, 1.06, z, 1.96, 0.07, 1.4, dim)
    for sx in (-1, 1):
        for dz in (-0.33, 0.33):
            raised(b, pointed(0.36, 0.64), blue, x=sx * 0.93, y=0.22, z=z + dz, ry=sx * 90, mat="glaze")
            raised(b, pointed(0.22, 0.5), NIGHT, x=sx * 0.93, y=0.22, z=z + dz, ry=sx * 90, depth=0.045)
    b.cyl(0, 1.13, z - 0.06, 0.52, 0.42, sand, seg=12, smooth=False)
    b.cyl(0, 1.38, z - 0.06, 0.545, 0.14, blue, seg=12, smooth=False, mat="glaze")
    lathe(b, 0, 1.55, z - 0.06, [(0.5, 0), (0.67, 0.17), (0.71, 0.39), (0.63, 0.64), (0.43, 0.86), (0.19, 1.02),
                                 (0.06, 1.13), (0, 1.2)], turq, seg=16, mat="glaze")
    crescent(b, 0, 2.74, z - 0.06, 0.85)
    fz = 0.47
    b.box(0, TOP, fz, 1.04, 1.6, 0.3, sand)
    b.box(0, 1.74, fz, 1.12, 0.09, 0.38, blue, mat="glaze")
    for i in range(5):
        b.cone(-0.42 + i * 0.21, 1.83, fz + 0.1, 0.055, 0.14, turq, seg=4, mat="glaze", smooth=False)
    front = fz + 0.15
    raised(b, [(-0.46, 0), (0.46, 0), (0.46, 1.52), (-0.46, 1.52)], blue, y=TOP, z=front, depth=0.015, mat="glaze")
    raised(b, pointed(0.76, 1.4), white, y=TOP, z=front, depth=0.026)
    raised(b, pointed(0.66, 1.3), turq, y=TOP, z=front, depth=0.038, mat="glaze")
    raised(b, pointed(0.46, 1.04), blue, y=TOP, z=front, depth=0.05, mat="glaze")
    raised(b, pointed(0.3, 0.68), NIGHT, y=TOP, z=front, depth=0.062)
    for sx in (-1, 1):
        x = sx * 0.66
        b.cyl(x, TOP, fz, 0.115, 2.3, sand, seg=8, r_top=0.095, smooth=False)
        for y in (1.2, 1.95):
            b.cyl(x, y, fz, 0.122, 0.13, turq, seg=8, smooth=False, mat="glaze")
        b.cyl(x, 2.44, fz, 0.095, 0.11, blue, seg=8, r_top=0.18, smooth=False, mat="glaze")
        b.cyl(x, 2.55, fz, 0.18, 0.07, white, seg=8, smooth=False)
        b.cyl(x, 2.62, fz, 0.075, 0.3, sand, seg=8, smooth=False)
        lathe(b, x, 2.92, fz, [(0.09, 0), (0.13, 0.08), (0.1, 0.19), (0, 0.33)], turq, seg=8, mat="glaze")
        spike(b, x, 3.22, fz, 0.18, 0.028)


def arap(b):
    """Umayyad, after Damascus: a colonnaded court, a hall under three parallel roofs and a square minaret."""
    lime, dim, lead, gold, green = col("#e9ddc0"), col("#bfa980"), col("#64857c"), col("#d7a634"), col("#2f7a55")
    base(b, 2.8, 2.34, dim)
    hz = -0.62
    b.box(0, TOP, hz, 2.36, 0.72, 0.96, lime)
    for k in (-1, 0, 1):  # the three long roofs
        b.gable(0, 0.86, hz + k * 0.32, 2.4, 0.22, 0.32, lead)
    for dx in (-0.94, -0.68, -0.42, 0.42, 0.68, 0.94):
        raised(b, rounded(0.17, 0.46), NIGHT, x=dx, y=0.22, z=hz + 0.48, depth=0.02)
    # the transept across them, with its mosaic front, and the dome behind
    b.box(0, TOP, hz + 0.04, 0.68, 1.16, 1.02, lime)
    ridge_z(b, 0, 1.3, hz + 0.04, 0.74, 0.32, 1.06, lead)
    front = hz + 0.55
    pediment(b, 0, 1.3, front + 0.02, 0.72, 0.31, gold)
    raised(b, [(-0.31, 0), (0.31, 0), (0.31, 0.34), (-0.31, 0.34)], gold, y=0.92, z=front, depth=0.02, mat="metal")
    for dx in (-0.18, 0, 0.18):
        raised(b, rounded(0.12, 0.25, 3), green, x=dx, y=0.96, z=front, depth=0.035, mat="glaze")
    raised(b, rounded(0.4, 0.68), green, y=TOP, z=front, depth=0.025, mat="glaze")
    raised(b, rounded(0.28, 0.58), NIGHT, y=TOP, z=front, depth=0.04)
    b.cyl(0, 1.5, hz - 0.14, 0.27, 0.3, lime, seg=8, smooth=False, ry=22.5)
    b.dome(0, 1.8, hz - 0.14, 0.3, 0.3, lead, seg=10, rings=4)
    crescent(b, 0, 2.08, hz - 0.14, 0.85)
    # the court: paving, an arcade on three sides and the little treasury on its columns
    b.box(0, TOP, 0.45, 2.3, 0.025, 1.14, shade(lime, 0.9))
    for x in (-1.14, -0.82, -0.5, -0.22, 0.22, 0.5, 0.82, 1.14):
        b.cyl(x, TOP, 1.04, 0.045, 0.4, WHITE, seg=5, smooth=False)
    for sx in (-1, 1):
        for pz in (0.16, 0.6):
            b.cyl(sx * 1.14, TOP, pz, 0.045, 0.4, WHITE, seg=5, smooth=False)
        b.box(sx * 1.14, 0.54, 0.45, 0.14, 0.12, 1.3, lime)
        b.box(sx * 0.72, 0.54, 1.04, 0.98, 0.12, 0.14, lime)
    b.box(0, 0.62, 1.04, 0.52, 0.08, 0.16, gold, mat="metal")
    tx, tz = -0.62, 0.45
    for dx in (-0.11, 0.11):
        for dz in (-0.11, 0.11):
            b.box(tx + dx, TOP, tz + dz, 0.045, 0.27, 0.045, WHITE)
    b.cyl(tx, 0.41, tz, 0.21, 0.2, gold, seg=8, smooth=False, mat="metal")
    b.dome(tx, 0.61, tz, 0.2, 0.19, lead, seg=8, rings=3)
    mx, mz = 1.14, -0.1
    b.box(mx, TOP, mz, 0.44, 2.3, 0.44, lime, taper=0.96)
    for y in (1.02, 1.72):
        b.box(mx, y, mz, 0.48, 0.07, 0.48, dim)
    for y, h in ((1.28, 0.3), (1.98, 0.3)):
        for dx in (-0.09, 0.09):
            raised(b, rounded(0.1, h, 3), NIGHT, x=mx + dx, y=y, z=mz + 0.22, depth=0.015)
    b.box(mx, 2.44, mz, 0.56, 0.1, 0.56, dim)
    b.box(mx, 2.54, mz, 0.3, 0.52, 0.3, lime)
    for a in (0, 90, -90):
        px, pz = polar(a, 0.15)
        raised(b, rounded(0.14, 0.34, 3), NIGHT, x=mx + px, y=2.62, z=mz + pz, ry=a, depth=0.012)
    b.box(mx, 3.06, mz, 0.36, 0.07, 0.36, dim)
    b.dome(mx, 3.13, mz, 0.16, 0.22, lead, seg=8, rings=4, bulge=0.15)
    crescent(b, mx, 3.34, mz, 0.75)


# =========================================================================
# churches
# =========================================================================

ONION = ((0.72, 0), (1.04, 0.28), (1.13, 0.6), (0.95, 0.98), (0.55, 1.33), (0.2, 1.65), (0, 2.05))


def onion_on_drum(b, x, y, z, r, drum_h, color, seg=10, s=1.0, great=False):
    b.cyl(x, y, z, r * 0.74, drum_h, WHITE, seg=8 if great else 6, smooth=False, ry=22.5 if great else 0)
    raised(b, rounded(r * 0.32, drum_h * 0.66, 3), NIGHT, x=x, y=y + drum_h * 0.16, z=z + r * 0.66, depth=0.02)
    if great:
        b.cyl(x, y + drum_h, z, r * 0.82, 0.05, GILT, seg=8, smooth=False, mat="metal", ry=22.5)
        y += 0.05
    lathe(b, x, y + drum_h, z, [(p * r, h * r) for p, h in ONION], color, seg=seg, mat="glaze")
    cross(b, x, y + drum_h + 2.02 * r, z, s, orthodox=great)


def rus(b):
    """A white Russian church: a golden onion among four painted ones, kokoshniks and a tent-roofed belfry."""
    trim, green, blue, red = col("#c3b7a0"), col("#2f8a5a"), col("#2a70bd"), col("#a8443a")
    base(b, 2.64, 2.1, trim)
    x, z = 0.3, -0.18
    b.box(x, TOP, z, 1.4, 1.2, 1.26, WHITE)
    b.box(x, 0.3, z, 1.43, 0.06, 1.29, red)
    gable = lambda w, h: [(-w / 2, 0), (w / 2, 0), (w * 0.36, h * 0.68), (0, h), (-w * 0.36, h * 0.68)]
    for dx in (-0.46, 0, 0.46):  # kokoshniks over every wall
        b.extrude(gable(0.46, 0.34), 0.04, WHITE, x=x + dx, y=TOP + 1.2, z=z + 0.62)
        raised(b, gable(0.28, 0.22), red, x=x + dx, y=TOP + 1.22, z=z + 0.64, depth=0.012)
    for sx in (-1, 1):
        for dz in (-0.3, 0.3):
            b.extrude(gable(0.56, 0.36), 0.04, WHITE, x=x + sx * 0.69, y=TOP + 1.2, z=z + dz, ry=sx * 90)
    b.hip_roof(x, TOP + 1.2, z, 1.3, 0.34, 1.16, green, ridge=0.2)
    front = z + 0.63
    for dx in (-0.46, 0.46):
        raised(b, rounded(0.17, 0.5), NIGHT, x=x + dx, y=0.6, z=front, depth=0.02)
    raised(b, rounded(0.14, 0.4), NIGHT, x=x, y=0.84, z=front, depth=0.02)
    raised(b, rounded(0.44, 0.62), red, x=x, y=TOP, z=front, depth=0.03)
    raised(b, rounded(0.28, 0.52), NIGHT, x=x, y=TOP, z=front, depth=0.045)
    onion_on_drum(b, x, 1.62, z, 0.36, 0.48, GILT, seg=12, s=0.9, great=True)
    for sx, sz, c in ((-1, 1, blue), (1, 1, green), (-1, -1, green), (1, -1, blue)):
        onion_on_drum(b, x + sx * 0.49, 1.42, z + sz * 0.43, 0.19, 0.3, c, seg=8, s=0.6)
    bx, bz = -0.92, 0.3
    b.box(bx, TOP, bz, 0.58, 1.34, 0.58, WHITE)
    b.box(bx, 1.48, bz, 0.66, 0.08, 0.66, red)
    raised(b, rounded(0.16, 0.34), NIGHT, x=bx, y=0.86, z=bz + 0.29, depth=0.02)
    b.cyl(bx, 1.56, bz, 0.27, 0.46, WHITE, seg=8, smooth=False, ry=22.5)
    for a in (0, 90, -90):
        px, pz = polar(a, 0.25)
        raised(b, rounded(0.13, 0.32, 3), NIGHT, x=bx + px, y=1.62, z=bz + pz, ry=a, depth=0.012)
    b.cyl(bx, 2.02, bz, 0.34, 0.07, trim, seg=8, smooth=False, ry=22.5)
    b.cone(bx, 2.09, bz, 0.3, 0.92, green, seg=8, smooth=False)
    lathe(b, bx, 2.94, bz, [(p * 0.11, h * 0.11) for p, h in ONION], GILT, seg=8, mat="metal")
    cross(b, bx, 3.15, bz, 0.6, orthodox=True)


def lehistan(b):
    """Polish brick Gothic, after St Mary's of Krakow: a tall spired tower beside a shorter one with a copper cap."""
    brick, stone, tile, copper = col("#b4553d"), col("#e9e2d2"), col("#8e3529"), col("#4f9a84")
    base(b, 2.56, 2.12, col("#9d8e7c"))
    z = -0.3
    b.box(0.02, TOP, z, 1.06, 1.34, 1.34, brick)
    ridge_z(b, 0.02, 1.48, z, 1.18, 0.86, 1.34, tile)
    front = z + 0.67
    pediment(b, 0.02, 1.48, front + 0.02, 1.04, 0.78, brick)
    for dx, h in ((-0.34, 0.3), (-0.17, 0.56), (0, 0.9), (0.17, 0.56), (0.34, 0.3)):  # the pinnacled gable
        b.box(0.02 + dx, 1.48, front + 0.05, 0.05, h, 0.05, stone)
        b.cone(0.02 + dx, 1.48 + h, front + 0.05, 0.045, 0.14, stone, seg=4, smooth=False)
    b.box(0.02, 1.43, front + 0.02, 1.08, 0.07, 0.08, stone)
    raised(b, pointed(0.4, 0.66), GLASS, x=0.02, y=0.76, z=front, depth=0.025, mat="glaze")
    b.box(0.02, 0.76, front + 0.03, 0.03, 0.56, 0.02, stone)
    raised(b, pointed(0.44, 0.58), stone, x=0.02, y=TOP, z=front, depth=0.03)
    raised(b, pointed(0.29, 0.49), NIGHT, x=0.02, y=TOP, z=front, depth=0.045)
    for sx in (-1, 1):  # low aisles with their buttresses
        b.box(0.02 + sx * 0.72, TOP, z - 0.12, 0.38, 0.72, 1.04, brick)
        b.hip_roof(0.02 + sx * 0.72, 0.86, z - 0.12, 0.34, 0.3, 1.0, tile, ridge=0.0)
        for dz in (-0.42, -0.06, 0.3):
            b.box(0.02 + sx * 0.94, TOP, z + dz - 0.1, 0.1, 0.66, 0.1, brick, taper=0.7)
            raised(b, pointed(0.15, 0.4), GLASS, x=0.02 + sx * 0.91, y=0.34, z=z + dz + 0.08, ry=sx * 90, mat="glaze")
    fz = 0.36
    for x, w, h in ((-0.82, 0.58, 2.2), (0.86, 0.52, 1.82)):
        b.box(x, TOP, fz, w, h, w, brick)
        for y in (0.9, h - 0.34, h + TOP - 0.02):
            b.box(x, y, fz, w + 0.06, 0.07, w + 0.06, stone)
        raised(b, pointed(0.15, 0.4), GLASS, x=x, y=0.36, z=fz + w / 2, depth=0.02, mat="glaze")
        raised(b, pointed(0.17, 0.42), NIGHT, x=x, y=h - 0.72, z=fz + w / 2, depth=0.02)
        raised(b, rounded(0.14, 0.14, 4), stone, x=x, y=h - 0.19, z=fz + w / 2, depth=0.02)
    # the tall one: an octagon, a needle spire and its crown of little spikes
    b.cyl(-0.82, 2.39, fz, 0.29, 0.36, brick, seg=8, smooth=False, ry=22.5)
    b.cyl(-0.82, 2.75, fz, 0.33, 0.06, stone, seg=8, smooth=False, ry=22.5)
    b.cone(-0.82, 2.81, fz, 0.26, 1.12, shade(copper, 0.8), seg=8, smooth=False)
    for i in range(8):
        px, pz = polar(i * 45, 0.29)
        b.cone(-0.82 + px, 2.78, fz + pz, 0.04, 0.3, GILT, seg=4, mat="metal", smooth=False)
    cross(b, -0.82, 3.86, fz, 0.6)
    # the shorter one: a baroque cap with its lantern
    lathe(b, 0.86, 2.02, fz, [(0.34, 0), (0.26, 0.11), (0.29, 0.24), (0.17, 0.39), (0.09, 0.45)], copper, seg=10,
          mat="glaze")
    b.cyl(0.86, 2.47, fz, 0.1, 0.18, stone, seg=8, smooth=False)
    lathe(b, 0.86, 2.65, fz, [(0.14, 0), (0.11, 0.09), (0.03, 0.22), (0, 0.42)], copper, seg=8, mat="glaze")
    cross(b, 0.86, 3.03, fz, 0.55)


def rhenish_tower(b, x, y, z, w, h, gable_h, roof_h, stone, roof):
    """A square tower under a Rhenish helm: four gables, and roof slopes set on the diagonals between them."""
    b.box(x, y, z, w, h, w, stone)
    hw = w / 2 + 0.025
    top = y + h
    corners = [(hw, hw), (hw, -hw), (-hw, -hw), (-hw, hw)]
    peaks = [(hw, 0), (0, -hw), (-hw, 0), (0, hw)]  # the gable over the side that follows each corner
    verts = [(x + u, top, z + v) for u, v in corners]
    verts += [(x + u, top + gable_h, z + v) for u, v in peaks]
    verts.append((x, top + roof_h, z))
    for k in range(4):  # each gable a slab of its own, so that it cannot be turned inside out
        with b.at(x, top, z, k * 90):
            raised(b, [(-hw, 0), (hw, 0), (0, gable_h)], stone, z=hw - 0.02, depth=0.02)
    b.mesh(verts, [(i, 4 + i, 8, 4 + (i - 1) % 4) for i in range(4)], roof, "paint", False, 0.1)


def alman(b):
    """Rhenish Romanesque: two towers under rhombic helms, a round west apse and an octagonal crossing tower."""
    stone, trim, slate = col("#c9a78c"), col("#8e7462"), col("#465a75")
    base(b, 2.5, 2.18, col("#8f867a"))
    z = -0.3
    b.box(0, TOP, z, 1.02, 1.24, 1.36, stone)
    ridge_z(b, 0, 1.38, z, 1.14, 0.56, 1.36, slate)
    for sx in (-1, 1):  # aisles
        b.box(sx * 0.7, TOP, z - 0.16, 0.38, 0.68, 1.02, stone)
        b.hip_roof(sx * 0.7, 0.82, z - 0.16, 0.34, 0.26, 0.98, slate, ridge=0.0)
        for dz in (-0.42, -0.12, 0.18):
            raised(b, rounded(0.13, 0.34), NIGHT, x=sx * 0.89, y=0.34, z=z + dz, ry=sx * 90, depth=0.02)
            raised(b, rounded(0.12, 0.26), NIGHT, x=sx * 0.51, y=0.98, z=z + dz, ry=sx * 90, depth=0.02)
    b.cyl(0, 1.62, z - 0.22, 0.4, 0.58, stone, seg=8, smooth=False, ry=22.5)  # over the crossing
    b.cyl(0, 2.2, z - 0.22, 0.45, 0.06, trim, seg=8, smooth=False, ry=22.5)
    for a in (-45, 0, 45):
        px, pz = polar(a, 0.37)
        raised(b, rounded(0.14, 0.27), NIGHT, x=px, y=1.86, z=z - 0.22 + pz, ry=a, depth=0.02)
    b.cone(0, 2.26, z - 0.22, 0.46, 0.66, slate, seg=8, smooth=False)
    cross(b, 0, 2.9, z - 0.22, 0.65)
    fz = 0.38
    b.cyl(0, TOP, fz, 0.36, 0.9, stone, seg=12, smooth=False)  # the apse
    b.cyl(0, 0.72, fz, 0.385, 0.06, trim, seg=12, smooth=False)
    b.cyl(0, 1.04, fz, 0.4, 0.07, trim, seg=12, smooth=False)
    b.cone(0, 1.11, fz, 0.42, 0.44, slate, seg=12, smooth=False)
    for a in (-45, 0, 45):
        px, pz = polar(a, 0.355)
        raised(b, rounded(0.11, 0.3), NIGHT, x=px, y=0.34, z=fz + pz, ry=a, depth=0.02)
        raised(b, rounded(0.09, 0.19, 3), NIGHT, x=px, y=0.82, z=fz + pz, ry=a, depth=0.02)
    for sx in (-1, 1):
        x = sx * 0.76
        rhenish_tower(b, x, TOP, 0.34, 0.5, 2.0, 0.34, 0.94, stone, slate)
        for y in (0.78, 1.36, 1.86):
            b.box(x, y, 0.34, 0.55, 0.06, 0.55, trim)
        raised(b, rounded(0.13, 0.3), NIGHT, x=x, y=0.34, z=0.59, depth=0.02)
        for y in (0.98, 1.5):
            for dx in (-0.09, 0.09):
                raised(b, rounded(0.11, 0.26, 3), NIGHT, x=x + dx, y=y, z=0.59, depth=0.018)
        raised(b, disc(0.07, 8), trim, x=x, y=2.26, z=0.615, depth=0.02)
        cross(b, x, 3.06, 0.34, 0.5)


def fransa(b):
    """French Gothic: a twin-towered west front with its rose window, flying buttresses and a needle over the roof."""
    stone, trim, slate, glass = col("#e4d8ba"), col("#bcac8c"), col("#3d5173"), col("#31508a")
    base(b, 2.5, 2.2, col("#a89b83"))
    fz = 0.5
    b.box(0, TOP, fz, 1.66, 1.42, 0.46, stone)
    b.box(0, 0.94, fz, 1.72, 0.08, 0.52, trim)  # the gallery
    b.box(0, 1.56, fz, 1.72, 0.08, 0.52, trim)
    front = fz + 0.23
    for dx, w, h in ((-0.55, 0.38, 0.62), (0, 0.46, 0.76), (0.55, 0.38, 0.62)):  # three portals
        raised(b, pointed(w + 0.1, h + 0.08), trim, x=dx, y=TOP, z=front, depth=0.03)
        raised(b, pointed(w - 0.04, h - 0.04), stone, x=dx, y=TOP, z=front, depth=0.045)
        raised(b, pointed(w - 0.16, h - 0.15), NIGHT, x=dx, y=TOP, z=front, depth=0.06)
    raised(b, disc(0.27, 12), trim, y=1.28, z=front, depth=0.03)
    raised(b, disc(0.21, 12), glass, y=1.28, z=front, depth=0.045, mat="glaze")
    for k in range(4):
        a = k * math.pi / 4
        du, dv = math.cos(a) * 0.2, math.sin(a) * 0.2
        px, py = -math.sin(a) * 0.012, math.cos(a) * 0.012
        raised(b, [(-du - px, -dv - py), (du - px, dv - py), (du + px, dv + py), (-du + px, -dv + py)], stone,
               y=1.28, z=front, depth=0.056)
    for sx in (-1, 1):
        x = sx * 0.56
        raised(b, pointed(0.22, 0.42), glass, x=x, y=1.08, z=front, depth=0.02, mat="glaze")
        b.box(x, 1.64, fz, 0.52, 0.84, 0.44, stone)
        for dx in (-0.11, 0.11):
            raised(b, pointed(0.14, 0.56), NIGHT, x=x + dx, y=1.76, z=fz + 0.22, depth=0.02)
            raised(b, pointed(0.14, 0.56), NIGHT, x=x + sx * 0.26, y=1.76, z=fz + dx * 0.8, ry=sx * 90, depth=0.015)
        b.box(x, 2.48, fz, 0.6, 0.09, 0.52, trim)
        for px in (-0.25, 0.25):
            for pz in (-0.21, 0.21):
                b.cone(x + px, 2.57, fz + pz, 0.045, 0.26, stone, seg=4, smooth=False)
        for dx in (-0.09, 0.09):
            b.box(x + dx, 2.57, fz + 0.23, 0.05, 0.09, 0.04, stone)
    z = -0.42
    b.box(0, TOP, z, 0.9, 1.26, 1.38, stone)
    ridge_z(b, 0, 1.4, z + 0.06, 1.0, 0.6, 1.5, slate)
    pediment(b, 0, 1.62, front - 0.19, 0.6, 0.36, stone)
    for sx in (-1, 1):
        b.box(sx * 0.62, TOP, z - 0.06, 0.36, 0.56, 1.16, stone)
        b.box(sx * 0.62, 0.7, z - 0.06, 0.4, 0.07, 1.2, slate)
        for dz in (-0.52, -0.14, 0.24):
            b.box(sx * 0.87, TOP, z + dz, 0.13, 1.0, 0.11, stone, taper=0.75)
            b.cone(sx * 0.87, 1.14, z + dz, 0.07, 0.22, trim, seg=4, smooth=False)
            b.limb((sx * 0.86, 0.98, z + dz), (sx * 0.44, 1.3, z + dz), 0.032, 0.032, trim, seg=4)
            raised(b, pointed(0.15, 0.36), glass, x=sx * 0.45, y=0.82, z=z + dz + 0.19, ry=sx * 90, mat="glaze")
    b.cyl(0, 1.9, z - 0.12, 0.13, 0.28, trim, seg=8, smooth=False)
    b.cone(0, 2.18, z - 0.12, 0.13, 1.05, slate, seg=8, smooth=False)
    cross(b, 0, 3.2, z - 0.12, 0.6)


def ingiliz(b):
    """An English church in honey stone: a battlemented west tower, a long nave, a south porch and a churchyard."""
    stone, trim, slate, glass = col("#cbab76"), col("#a58b62"), col("#58606b"), col("#31508a")
    base(b, 2.76, 2.14, col("#6f8a44"))
    z = -0.28
    b.box(0.22, TOP, z, 1.5, 0.92, 0.94, stone)
    b.gable(0.22, 1.06, z, 1.56, 0.58, 1.06, slate)
    b.box(1.13, TOP, z, 0.4, 0.68, 0.72, stone)  # the chancel
    b.gable(1.14, 0.82, z, 0.44, 0.42, 0.82, slate)
    raised(b, pointed(0.3, 0.5), glass, x=1.33, y=0.24, z=z, ry=90, mat="glaze")
    front = z + 0.47
    for dx in (-0.16, 0.56, 0.82):
        raised(b, pointed(0.2, 0.52), trim, x=dx, y=0.36, z=front, depth=0.025)
        raised(b, pointed(0.13, 0.44), glass, x=dx, y=0.39, z=front, depth=0.04, mat="glaze")
    for dx in (0.02, 0.7, 0.95):
        b.box(dx, TOP, front + 0.04, 0.09, 0.78, 0.14, trim, taper=0.7)
    px = 0.33
    b.box(px, TOP, front + 0.22, 0.46, 0.5, 0.44, stone)  # the porch
    ridge_z(b, px, 0.64, front + 0.22, 0.56, 0.32, 0.5, slate)
    pediment(b, px, 0.64, front + 0.46, 0.5, 0.29, stone)
    raised(b, pointed(0.27, 0.46), NIGHT, x=px, y=TOP, z=front + 0.44, depth=0.02)
    tx = -0.86
    b.box(tx, TOP, z, 0.74, 2.3, 0.74, stone)
    for y in (1.02, 1.66, 2.38):
        b.box(tx, y, z, 0.82, 0.08, 0.82, trim)
    for dx in (-0.37, 0.37):  # corner buttresses
        b.box(tx + dx, TOP, z + 0.37, 0.12, 1.56, 0.12, trim, taper=0.6)
    raised(b, pointed(0.26, 0.56), trim, x=tx, y=0.3, z=z + 0.37, depth=0.02)
    raised(b, pointed(0.17, 0.48), glass, x=tx, y=0.33, z=z + 0.37, depth=0.035, mat="glaze")
    for dx in (-0.13, 0.13):
        raised(b, pointed(0.17, 0.46), NIGHT, x=tx + dx, y=1.82, z=z + 0.37, depth=0.02)
        raised(b, pointed(0.17, 0.46), NIGHT, x=tx - 0.37, y=1.82, z=z + dx, ry=-90, depth=0.015)
    raised(b, disc(0.12, 10), WHITE, x=tx, y=1.34, z=z + 0.37, depth=0.03)
    b.box(tx, 1.34, z + 0.41, 0.022, 0.08, 0.012, DARK)
    b.box(tx + 0.03, 1.33, z + 0.41, 0.07, 0.022, 0.012, DARK)
    for a in (0, 90, 180, 270):  # battlements
        ox, oz = polar(a, 0.36)
        for k in (-0.11, 0.11):
            b.box(tx + ox + (k if a in (0, 180) else 0), 2.46, z + oz + (k if a in (90, 270) else 0),
                  0.11, 0.17, 0.1, stone)
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.box(tx + sx * 0.35, 2.46, z + sz * 0.35, 0.12, 0.28, 0.12, trim)
            b.cone(tx + sx * 0.35, 2.74, z + sz * 0.35, 0.085, 0.3, stone, seg=4, smooth=False)
    b.cone(tx, 2.46, z, 0.28, 0.34, slate, seg=4, smooth=False)
    cross(b, tx, 2.82, z, 0.7)
    for gx, gz, lean in ((0.82, 0.68, 8), (1.1, 0.84, -12), (1.14, 0.46, 4), (-0.5, 0.78, -6), (-1.05, 0.7, 10)):
        b.box(gx, TOP - 0.02, gz, 0.13, 0.22, 0.05, col("#b9b6ac"), ry=lean, taper=0.8)
    b.ball(-1.15, 0.34, 0.45, 0.17, 0.26, 0.17, col("#2f5a2c"), seg=7, rings=5)  # a yew


BUILDERS = {"turk": turk, "kurdistan": kurdistan, "irak": irak, "iran": iran, "arap": arap, "rus": rus,
            "lehistan": lehistan, "alman": alman, "fransa": fransa, "ingiliz": ingiliz}


def layer(kingdom):
    """The builder kingdoms._node draws the `L2_temple` node with."""
    angle, radius, turn = SPOTS[kingdom]

    def build(b, mark):
        x, z = polar(angle, radius)
        with b.at(x, 0, z, turn):
            BUILDERS[kingdom](b)

    return build
