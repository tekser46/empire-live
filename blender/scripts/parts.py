"""Reusable architectural parts: walls, towers, arches, houses, tents, greenery."""
import math

from common import TAU, col, polar

DARK = col("#1d1712")
WINDOW = col("#3a2a18")
WOOD = col("#6b4526")
WOOD_DARK = col("#4a2f1b")
GOLD = col("#f2bd3c")
LEAF = col("#3f7a2e")
LEAF_DARK = col("#2c5a24")


def arch_points(w, h, pointed=0.35, steps=8):
    """Outline of an arched opening, anticlockwise from bottom-left."""
    hw = w / 2
    spring = h - hw * (1 + pointed)
    pts = [(-hw, 0), (hw, 0), (hw, spring)]
    for i in range(1, steps):
        t = i / steps
        if t < 0.5:
            a = t * math.pi
            pts.append((hw * math.cos(a), spring + hw * math.sin(a) * (1 + pointed * (t * 2) ** 2)))
        elif t == 0.5:
            pts.append((0, h))
        else:
            a = t * math.pi
            s = (1 - t) * 2
            pts.append((hw * math.cos(a), spring + hw * math.sin(a) * (1 + pointed * s ** 2)))
    pts.append((-hw, spring))
    return pts


def door(b, x, y, z, ry=0, w=0.5, h=0.75, frame=None, fill=None):
    with b.at(x, y, z, ry):
        if frame:
            b.extrude(arch_points(w * 1.4, h * 1.18), 0.06, frame, z=0.0)
        b.extrude(arch_points(w, h), 0.06, fill or DARK, z=0.03)


def window(b, x, y, z, ry=0, w=0.16, h=0.28, frame=None):
    with b.at(x, y, z, ry):
        if frame:
            b.extrude(arch_points(w * 1.6, h * 1.25), 0.04, frame, y=-h * 0.08)
        b.extrude(arch_points(w, h), 0.06, col("#ffb95e"), z=0.01, mat="glow")
        b.box(0, -0.04, 0.03, w * 1.35, 0.04, 0.08, frame or WOOD_DARK)


def merlons(b, x, y, z, w, color, n=None, size=0.16, h=0.2, ry=0, stepped=False):
    """Crenellations along the local x axis."""
    n = n or max(2, int(w / (size * 2)))
    with b.at(x, y, z, ry):
        for i in range(n):
            px = -w / 2 + (i + 0.5) * w / n
            b.box(px, 0, 0, size, h, size, color)
            if stepped:
                b.box(px, h, 0, size * 0.5, h * 0.55, size, color)


def stones(b, w, h, z, color, n, rng=None):
    """Scatter slightly protruding blocks over a wall face for masonry texture."""
    rng = rng or b.rng
    for _ in range(n):
        bw = rng.uniform(0.16, 0.34)
        k = rng.uniform(0.82, 1.14)
        b.box(rng.uniform(-w / 2 + bw / 2, w / 2 - bw / 2), rng.uniform(0.05, max(0.06, h - 0.16)), z,
              bw, rng.uniform(0.09, 0.14), 0.035, tuple(c * k for c in color))


def wall(b, p0, p1, h, color, thick=0.42, crenel=True, stepped=False, band=None, detail=True):
    """Curtain wall between two (x, z) points."""
    dx, dz = p1[0] - p0[0], p1[1] - p0[1]
    length = math.hypot(dx, dz)
    ry = math.degrees(math.atan2(-dz, dx))
    with b.at((p0[0] + p1[0]) / 2, 0, (p0[1] + p1[1]) / 2, ry):
        b.box(0, 0, 0, length, h * 0.16, thick * 1.35, tuple(c * 0.85 for c in color), taper=0.94)
        b.box(0, 0, 0, length, h, thick, color)
        b.box(0, h, 0, length, 0.08, thick * 1.2, tuple(c * 1.1 for c in color))
        if band:
            b.box(0, h * 0.7, 0, length + 0.01, 0.11, thick * 1.06, band, mat="glaze", jitter=0.12)
        if crenel:
            for side in (-1, 1):
                merlons(b, 0, h + 0.08, side * thick * 0.45, length, color, stepped=stepped, h=0.18, size=0.15)
        if detail:
            for side in (-1, 1):
                stones(b, length, h, side * thick / 2, color, int(length * h * 3))


def tower_round(b, x, z, r, h, color, roof="cone", roof_color=None, y=0.0, finial=GOLD, slits=True, band=None):
    with b.at(x, y, z):
        b.cyl(0, 0, 0, r * 1.18, h * 0.14, tuple(c * 0.86 for c in color), r_top=r * 1.02)
        b.cyl(0, 0, 0, r, h, color)
        b.cyl(0, h * 0.52, 0, r * 1.05, 0.08, tuple(c * 1.12 for c in color))
        if band:
            b.cyl(0, h * 0.78, 0, r * 1.04, 0.14, band, mat="glaze", jitter=0.1)
        b.cyl(0, h - 0.06, 0, r * 1.02, 0.14, color, r_top=r * 1.2)
        b.cyl(0, h + 0.08, 0, r * 1.2, 0.14, color)
        if slits:
            for a in (0, 75, -75, 180):
                sx, sz = polar(a, r * 1.0)
                window(b, sx, h * 0.6, sz, a, w=0.09, h=0.24)
        top = h + 0.22
        n = max(6, int(TAU * r * 1.1 / 0.3))
        if roof in ("flat", "cone_open"):
            for i in range(n):
                mx, mz = polar(i / n * 360, r * 1.1)
                b.box(mx, top, mz, 0.14, 0.2, 0.14, color, ry=i / n * 360)
        if roof == "cone":
            b.cyl(0, top, 0, r * 1.34, 0.07, tuple(c * 0.8 for c in roof_color))
            b.cone(0, top + 0.07, 0, r * 1.25, r * 2.2, roof_color)
            b.cyl(0, top + r * 2.15, 0, 0.03, 0.3, finial, seg=6, mat="metal")
            b.dome(0, top + r * 2.15 + 0.3, 0, 0.07, 0.07, finial, seg=8, rings=3, mat="metal")
        elif roof == "dome":
            b.cyl(0, top, 0, r * 1.02, 0.18, color)
            b.dome(0, top + 0.18, 0, r * 0.98, r * 1.15, roof_color, bulge=0.12, finial=finial)
        elif roof == "cone_open":
            for i in range(4):
                px, pz = polar(45 + i * 90, r * 0.7)
                b.box(px, top, pz, 0.08, 0.5, 0.08, WOOD_DARK)
            b.cone(0, top + 0.5, 0, r * 1.25, r * 1.2, roof_color, seg=10)
    return h + 0.22


def tower_square(b, x, z, w, h, color, roof="flat", roof_color=None, ry=0, y=0.0, stepped=False, band=None, taper=0.92):
    with b.at(x, y, z, ry):
        b.box(0, 0, 0, w * 1.16, h * 0.12, w * 1.16, tuple(c * 0.85 for c in color), taper=0.94)
        b.box(0, 0, 0, w, h, w, color, taper=taper)
        tw = w * taper
        b.box(0, h * 0.55, 0, w * (1 + (taper - 1) * 0.55) + 0.06, 0.08, w * (1 + (taper - 1) * 0.55) + 0.06,
              tuple(c * 1.12 for c in color))
        b.box(0, h, 0, tw * 1.18, 0.16, tw * 1.18, color)
        if band:
            b.box(0, h * 0.82, 0, tw * 1.05, 0.13, tw * 1.05, band, mat="glaze", jitter=0.12)
        for a in (0, 90, 180, 270):
            sx, sz = polar(a, (w * (1 + (taper - 1) * 0.66)) / 2)
            window(b, sx, h * 0.62, sz, a, w=0.11, h=0.26)
        if roof == "flat":
            for a in (0, 90, 180, 270):
                sx, sz = polar(a, tw * 0.52)
                merlons(b, sx, h + 0.16, sz, tw * 1.12, color, ry=a, stepped=stepped, size=0.14)
        elif roof == "hip":
            b.hip_roof(0, h + 0.16, 0, tw * 1.2, w * 0.7, tw * 1.2, roof_color, ridge=0.0)
            b.cyl(0, h + 0.16 + w * 0.68, 0, 0.03, 0.26, GOLD, seg=6, mat="metal")
        elif roof == "dome":
            b.cyl(0, h + 0.16, 0, tw * 0.46, 0.2, color, seg=8)
            b.dome(0, h + 0.36, 0, tw * 0.46, tw * 0.55, roof_color, bulge=0.1, finial=GOLD)
    return h + 0.2


def flag(marker_fn, name, x, y, z, size=1.0, b=None):
    """Pole (mesh) plus a marker the client hangs an animated cloth on."""
    if b is not None:
        b.cyl(x, y, z, 0.035 * size, 1.2 * size, col("#8a8f96"), seg=6, mat="metal")
        b.dome(x, y + 1.2 * size, z, 0.07 * size, 0.08 * size, GOLD, seg=8, rings=3, mat="metal")
    marker_fn(name, x, y + 1.15 * size, z, 0.0, size)


def house(b, x, z, ry, style, y=0.0, s=1.0):
    """A dwelling in each kingdom's vernacular."""
    rng = b.rng
    with b.at(x, y, z, ry, s):
        if style == "turk":
            stone, plaster, tile = col("#9b8c74"), col("#efe3c8"), col("#b5482f")
            b.box(0, 0, 0, 1.25, 0.42, 1.0, stone)
            stones(b, 1.25, 0.42, 0.5, stone, 7)
            b.box(0, 0.42, 0.06, 1.38, 0.55, 1.12, plaster)
            for px in (-0.69, -0.23, 0.23, 0.69):
                b.box(px * 0.98, 0.42, 0.63, 0.05, 0.55, 0.04, WOOD_DARK)
            b.box(0, 0.42, 0.63, 1.38, 0.05, 0.04, WOOD_DARK)
            b.hip_roof(0, 0.97, 0.06, 1.5, 0.5, 1.24, tile)
            b.box(0.38, 1.1, -0.2, 0.14, 0.42, 0.14, stone)
            door(b, -0.3, 0, 0.51, w=0.24, h=0.38, frame=WOOD)
            for px in (-0.45, 0.0, 0.45):
                window(b, px, 0.58, 0.63, w=0.14, h=0.24, frame=WOOD)
        elif style == "kurdistan":
            k = rng.uniform(0.9, 1.1)
            stone = tuple(c * k for c in col("#a08a70"))
            b.box(0, 0, 0, 1.3, 0.72, 0.95, stone, taper=0.96)
            stones(b, 1.25, 0.72, 0.47, stone, 16)
            b.box(0, 0.72, 0, 1.42, 0.12, 1.1, col("#8d7458"))
            for px in (-0.45, -0.15, 0.15, 0.45):
                b.cyl(px, 0.68, 0.45, 0.04, 0.001, WOOD_DARK, seg=6)
                b.box(px, 0.64, 0.56, 0.07, 0.07, 0.14, WOOD_DARK)
            if rng.random() < 0.55:
                b.box(-0.28, 0.84, -0.14, 0.7, 0.5, 0.62, stone, taper=0.96)
                b.box(-0.28, 1.34, -0.14, 0.82, 0.09, 0.74, col("#8d7458"))
                window(b, -0.28, 0.95, 0.19, frame=WOOD)
            door(b, 0.28, 0, 0.48, w=0.24, h=0.42, frame=WOOD)
            window(b, -0.3, 0.26, 0.49, frame=WOOD)
            b.box(0.32, 0.84, 0.12, 0.5, 0.05, 0.3, col("#c23b35"))
        elif style == "irak":
            k = rng.uniform(0.92, 1.08)
            brick = tuple(c * k for c in col("#c89a5e"))
            b.box(0, 0, 0, 1.2, 0.75, 1.0, brick, taper=0.95)
            b.box(0, 0.75, 0, 1.18, 0.1, 0.99, col("#d8ab6c"))
            for a, w in ((0, 1.14), (180, 1.14), (90, 0.95), (270, 0.95)):
                sx, sz = polar(a, 0.56 if a in (90, 270) else 0.46)
                merlons(b, sx, 0.85, sz, w, brick, ry=a, size=0.1, h=0.1, stepped=True)
            if rng.random() < 0.6:
                b.cyl(0.2, 0.85, -0.12, 0.3, 0.14, brick, seg=12)
                b.dome(0.2, 0.99, -0.12, 0.29, 0.28, col("#e0c28c"), mat="paint")
            door(b, -0.22, 0, 0.5, w=0.26, h=0.46, frame=col("#2457a8"))
            window(b, 0.28, 0.34, 0.49, frame=col("#8a6035"))
            stones(b, 1.14, 0.7, 0.49, brick, 9)
        elif style == "iran":
            wall_c = col("#e2c79a")
            b.box(0, 0, 0, 1.3, 0.72, 1.0, wall_c)
            b.box(0, 0.72, 0, 1.4, 0.1, 1.1, col("#cfae7c"))
            b.box(0, 0.62, 0.01, 1.32, 0.08, 1.0, col("#1e9aa8"), mat="glaze")
            b.cyl(-0.25, 0.82, 0, 0.33, 0.1, wall_c, seg=12)
            b.dome(-0.25, 0.92, 0, 0.32, 0.34, col("#d9bb8a"), mat="paint")
            if rng.random() < 0.6:
                b.box(0.4, 0.82, -0.2, 0.34, 0.85, 0.34, wall_c)
                for px in (-0.09, 0.0, 0.09):
                    b.box(0.4 + px, 1.28, -0.02, 0.05, 0.3, 0.02, DARK)
                b.box(0.4, 1.67, -0.2, 0.42, 0.07, 0.42, col("#cfae7c"))
            door(b, -0.2, 0, 0.51, w=0.28, h=0.52, frame=col("#1e7f95"))
            window(b, 0.34, 0.26, 0.5, frame=col("#1e9aa8"))
        elif style == "rus":
            k = rng.uniform(0.9, 1.1)
            log = tuple(c * k for c in col("#8a5a33"))
            for i in range(5):
                b.box(0, i * 0.15, 0, 1.24, 0.13, 0.98, log if i % 2 else tuple(c * 0.85 for c in log))
                for sx in (-1, 1):
                    b.box(sx * 0.66, i * 0.15 + 0.01, 0.49, 0.1, 0.11, 0.1, WOOD_DARK)
            b.gable(0, 0.75, 0, 1.42, 0.62, 1.2, col("#3f6e52" if rng.random() < 0.6 else "#7a3f2c"), ry=0)
            b.box(0, 1.34, 0, 1.46, 0.07, 0.07, WOOD)
            b.box(0.36, 1.0, -0.22, 0.15, 0.55, 0.15, col("#b7a893"))
            door(b, -0.3, 0, 0.5, w=0.24, h=0.44, frame=col("#efe9dd"))
            window(b, 0.3, 0.28, 0.5, w=0.2, h=0.26, frame=col("#efe9dd"))
        elif style == "lehistan":
            wall_c = col("#efe9dc")
            b.box(0, 0, 0, 1.28, 0.1, 1.0, col("#8d8172"))
            b.box(0, 0.1, 0, 1.22, 0.6, 0.94, wall_c)
            for px in (-0.61, 0.61):
                b.box(px, 0.1, 0.47, 0.07, 0.6, 0.05, WOOD_DARK)
            b.hip_roof(0, 0.7, 0, 1.4, 0.72, 1.14, col("#b8923f" if rng.random() < 0.55 else "#9a3b2e"), ridge=0.55)
            b.box(0.3, 1.0, -0.2, 0.14, 0.45, 0.14, col("#a8543c"))
            door(b, -0.26, 0.1, 0.48, w=0.24, h=0.4, frame=col("#2f6fae"))
            window(b, 0.3, 0.3, 0.48, w=0.2, h=0.22, frame=col("#2f6fae"))
        elif style == "alman":
            plaster = col("#efe6d2" if rng.random() < 0.7 else "#e9d9b0")
            b.box(0, 0, 0, 1.22, 0.3, 0.98, col("#8f877a"))
            b.box(0, 0.3, 0, 1.28, 0.72, 1.02, plaster)
            for px in (-0.63, -0.22, 0.22, 0.63):
                b.box(px, 0.3, 0.52, 0.06, 0.72, 0.03, WOOD_DARK)
            for h in (0.3, 0.66, 0.99):
                b.box(0, h, 0.52, 1.3, 0.05, 0.03, WOOD_DARK)
            for side in (-1, 1):
                with b.at(side * 0.43, 0.33, 0.525):
                    b.extrude([(-0.16, 0), (-0.11, 0), (0.16, 0.33), (0.11, 0.33)], 0.02, WOOD_DARK)
            b.hip_roof(0, 1.02, 0, 1.38, 0.82, 1.14, col("#a8432f" if rng.random() < 0.6 else "#4a5568"), ridge=0.62)
            door(b, -0.02, 0, 0.5, w=0.24, h=0.3, frame=WOOD)
            for px in (-0.42, 0.42):
                window(b, px, 0.72, 0.53, w=0.16, h=0.2, frame=WOOD)
        elif style == "fransa":
            stone = col("#e2d6ba")
            b.box(0, 0, 0, 1.3, 0.78, 0.96, stone)
            b.box(0, 0.78, 0, 1.36, 0.07, 1.02, col("#c4b597"))
            b.hip_roof(0, 0.85, 0, 1.34, 0.66, 1.0, col("#3d5173"), ridge=0.5)
            for px in (-0.5, 0.5):
                b.box(px, 1.05, -0.1, 0.14, 0.6, 0.18, stone)
            b.box(0, 0.92, 0.36, 0.26, 0.28, 0.22, stone)
            b.hip_roof(0, 1.2, 0.36, 0.26, 0.2, 0.22, col("#3d5173"), ridge=0.0)
            door(b, 0, 0, 0.49, w=0.24, h=0.44, frame=col("#8c5a3a"))
            for px in (-0.42, 0.42):
                window(b, px, 0.3, 0.49, w=0.17, h=0.3, frame=col("#f4efe4"))
        elif style == "ingiliz":
            k = rng.uniform(0.93, 1.07)
            honey = tuple(c * k for c in col("#c9a876"))
            b.box(0, 0, 0, 1.3, 0.68, 0.98, honey)
            stones(b, 1.24, 0.66, 0.49, honey, 10)
            thatch = rng.random() < 0.6
            b.hip_roof(0, 0.68, 0, 1.46, 0.68, 1.18, col("#b8923f" if thatch else "#5d646c"), ridge=0.6)
            b.box(-0.55, 0.75, -0.1, 0.17, 0.72, 0.22, honey)
            door(b, 0.22, 0, 0.5, w=0.24, h=0.42, frame=col("#14655c"))
            window(b, -0.28, 0.26, 0.5, w=0.3, h=0.24, frame=col("#f4efe4"))
        elif style == "arap":
            k = rng.uniform(0.94, 1.06)
            sand = tuple(c * k for c in col("#dcc595"))
            b.box(0, 0, 0, 1.24, 0.82, 1.0, sand)
            b.box(0, 0.36, 0, 1.26, 0.06, 1.02, col("#3a3431"))
            b.box(0, 0.82, 0, 1.3, 0.09, 1.06, col("#b9a178"))
            if rng.random() < 0.55:
                b.box(0.22, 0.91, -0.18, 0.66, 0.46, 0.56, sand)
                b.box(0.22, 1.37, -0.18, 0.72, 0.07, 0.62, col("#b9a178"))
                window(b, 0.22, 1.0, 0.11, frame=col("#3f8b62"))
            b.box(-0.28, 0.48, 0.56, 0.46, 0.28, 0.14, WOOD)
            b.box(-0.28, 0.76, 0.56, 0.54, 0.05, 0.2, col("#3f8b62"))
            door(b, 0.28, 0, 0.51, w=0.26, h=0.46, frame=col("#8a3f33"))
        else:  # misir
            brick = col("#d7b377")
            b.box(0, 0, 0, 1.25, 0.72, 1.0, brick, taper=0.9)
            b.box(0, 0.72, 0, 1.18, 0.07, 0.96, col("#c19a5c"))
            b.box(0, 0.66, 0, 1.16, 0.05, 0.93, col("#2a62b5"))
            if rng.random() < 0.6:
                b.box(0.24, 0.79, -0.18, 0.6, 0.42, 0.52, brick, taper=0.92)
                b.box(0.24, 1.21, -0.18, 0.58, 0.05, 0.5, col("#c19a5c"))
                window(b, 0.24, 0.88, 0.07, frame=col("#9d7640"))
            for px in (-0.45, -0.15):
                for pz in (0.05, 0.35):
                    b.box(px, 0.79, pz, 0.04, 0.36, 0.04, WOOD)
            b.box(-0.3, 1.15, 0.2, 0.46, 0.04, 0.46, col("#e9d6a6"))
            door(b, -0.15, 0, 0.49, w=0.26, h=0.45, frame=col("#8b5a2b"))
            window(b, 0.32, 0.3, 0.48, frame=col("#2a62b5"))


def tent(b, x, z, ry, color, y=0.0, s=1.0):
    with b.at(x, y, z, ry, s):
        cream = col("#e8dcc0")
        b.cyl(0, 0, 0, 0.55, 0.42, cream, seg=10, smooth=False)
        for i in range(0, 10, 2):
            px, pz = polar(i * 36 + 18, 0.53)
            b.box(px, 0, pz, 0.13, 0.42, 0.05, color, ry=i * 36 + 18)
        b.cone(0, 0.42, 0, 0.7, 0.52, color, seg=10, smooth=False)
        b.cyl(0, 0.9, 0, 0.025, 0.22, WOOD_DARK, seg=6)
        door(b, 0, 0, 0.55, w=0.22, h=0.34)


def campfire(b, marker_fn, name, x, z, y=0.0):
    with b.at(x, y, z):
        for i in range(7):
            px, pz = polar(i * 51, 0.2)
            b.box(px, 0, pz, 0.12, 0.08, 0.1, col("#77706a"), ry=i * 51)
        for i in range(3):
            with b.at(0, 0.04, 0, i * 60):
                b.box(0, 0, 0, 0.32, 0.06, 0.06, WOOD_DARK)
        b.cone(0, 0.08, 0, 0.09, 0.24, col("#ff8a1f"), seg=6, mat="glow", smooth=False)
    marker_fn(name, x, y + 0.35, z, 0.0, 0.7)


def palm(b, x, z, y=0.0, s=1.0):
    rng = b.rng
    with b.at(x, y, z, rng.uniform(0, 360), s):
        lean, height = 0.0, 0.0
        for i in range(6):
            b.cyl(lean, height, 0, 0.11 - i * 0.008, 0.27, col("#8a6238" if i % 2 else "#7a5430"), seg=7, r_top=0.085 - i * 0.006)
            height += 0.25
            lean += 0.014 * i
        for i in range(8):
            with b.at(lean, height + 0.02, 0, i * 45 + rng.uniform(-10, 10)):
                pts = [(0, 0), (0.34, 0.2), (0.7, 0.14), (1.0, -0.16), (0.66, 0.02), (0.32, 0.08)]
                b.extrude(pts, 0.2 if i % 2 else 0.16, LEAF if i % 2 else LEAF_DARK)
        for i in range(3):
            px, pz = polar(i * 120, 0.1)
            b.dome(lean + px, height - 0.12, pz, 0.07, 0.09, col("#b87b2a"), seg=8, rings=3, mat="paint")


def cypress(b, x, z, y=0.0, s=1.0):
    with b.at(x, y, z, 0, s):
        b.cyl(0, 0, 0, 0.08, 0.25, WOOD_DARK, seg=6)
        b.dome(0, 0.2, 0, 0.27, 1.5, col("#27573a"), seg=9, rings=6, mat="paint", bulge=0.25)


def bush(b, x, z, y=0.0, s=1.0, color=None):
    rng = b.rng
    for _ in range(3):
        b.dome(x + rng.uniform(-0.18, 0.18) * s, y - 0.02, z + rng.uniform(-0.18, 0.18) * s,
               rng.uniform(0.14, 0.24) * s, rng.uniform(0.18, 0.3) * s, color or LEAF, seg=8, rings=3, mat="paint")


def stall(b, x, z, ry, stripe, y=0.0):
    """Market stall with a striped awning and goods."""
    with b.at(x, y, z, ry):
        for px in (-0.45, 0.45):
            for pz, h in ((-0.3, 0.8), (0.3, 0.62)):
                b.box(px, 0, pz, 0.06, h, 0.06, WOOD_DARK)
        for i in range(6):
            color = stripe if i % 2 else col("#f1e7cf")
            px = -0.45 + i * 0.18
            with b.at(px, 0, 0, -90):
                b.extrude([(-0.34, 0.83), (0.36, 0.62), (0.36, 0.67), (-0.34, 0.88)], 0.18, color)
        b.box(0, 0, 0.12, 0.92, 0.3, 0.34, WOOD)
        for i in range(8):
            g = b.rng.choice(["#d9532f", "#e8b23a", "#6f9a37", "#8d4a9a"])
            b.dome(-0.38 + i * 0.11, 0.3, 0.12 + b.rng.uniform(-0.08, 0.08), 0.06, 0.07, col(g), seg=7, rings=3, mat="paint")
        b.cyl(0.62, 0, 0.2, 0.13, 0.3, col("#a9713f"), seg=9)


def column(b, x, z, h, color, y=0.0, r=0.14, capital=None):
    with b.at(x, y, z):
        b.box(0, 0, 0, r * 2.8, 0.1, r * 2.8, color)
        b.cyl(0, 0.1, 0, r, h - 0.3, color, r_top=r * 0.86, seg=12)
        b.cyl(0, h - 0.2, 0, r * 0.95, 0.12, capital or color, r_top=r * 1.5, seg=10)
        b.box(0, h - 0.08, 0, r * 3.0, 0.09, r * 3.0, color)


def stairs(b, x, z, ry, w, h, run, color, y=0.0, steps=6):
    """Flight climbing toward local -z, from z=0 up to height h at z=-run."""
    with b.at(x, y, z, ry):
        for i in range(steps):
            d = run / steps
            b.box(0, 0, -(i + 0.5) * d, w, h * (i + 1) / steps, d, color)
