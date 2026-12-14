"""Procedural terrain inspired by Middle Eastern geography, generated from world.json.

Outputs assets/terrain/terrain.glb (vertex-coloured mesh), height.bin (float32 grid the
client and props use to sit on the ground), territory.bin (who owns each spot and how far
the border is) and terrain.json (trees, building slots, roads).
"""
import functools
import heapq
import json
import math
import os
import random

import bpy
import numpy as np
from mathutils import Vector, noise

from common import ASSETS, ROOT, clear_scene, export, material

with open(os.path.join(ROOT, "packages", "shared", "src", "world.json"), encoding="utf-8") as fh:
    WORLD = json.load(fh)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a + (b - a) * t


def fbm(x, z, scale, octaves=4, seed=0.0):
    flat = np.fromiter(
        (noise.fractal(Vector((px * scale + seed, pz * scale - seed, seed)), 1.0, 2.0, octaves)
         for px, pz in zip(x.ravel(), z.ravel())), float, x.size)
    return flat.reshape(x.shape)


def catmull(points, per=10):
    pts = [points[0]] + points + [points[-1]]
    out = []
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = (np.array(p, float) for p in pts[i - 1:i + 3])
        for k in range(per):
            t = k / per
            out.append(0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                              + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(np.array(points[-1], float))
    return out


def polyline_distance(x, z, pts):
    """Distance to a polyline, plus the normalised arc position of the closest point."""
    best = np.full(x.shape, 1e9)
    along = np.zeros(x.shape)
    lengths = [np.linalg.norm(b - a) for a, b in zip(pts, pts[1:])]
    total, run = sum(lengths), 0.0
    for (a, b), ln in zip(zip(pts, pts[1:]), lengths):
        ab = b - a
        t = np.clip(((x - a[0]) * ab[0] + (z - a[1]) * ab[1]) / max(1e-9, ab @ ab), 0, 1)
        d = np.hypot(x - a[0] - ab[0] * t, z - a[1] - ab[1] * t)
        closer = d < best
        best = np.where(closer, d, best)
        along = np.where(closer, (run + t * ln) / total, along)
        run += ln
    return best, along


def signed_distance(x, z, poly):
    pts = [np.array(p, float) for p in poly]
    dist, _ = polyline_distance(x, z, pts + [pts[0]])
    inside = np.zeros(x.shape, bool)
    for a, b in zip(pts, pts[1:] + pts[:1]):
        if a[1] == b[1]:
            continue
        cross = (a[1] > z) != (b[1] > z)
        xi = (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]
        inside ^= cross & (x < xi)
    return np.where(inside, -dist, dist)


def zone(x, z, spots, sharp=2):
    """Strength (0..1) of the strongest of some soft discs [x, z, radius]."""
    out = np.zeros(x.shape)
    for cx, cz, r in spots:
        out = np.maximum(out, np.exp(-(np.hypot(x - cx, z - cz) / r) ** sharp))
    return out


# the same order as KINGDOM_IDS in packages/shared: the ground is tinted by this number
KINGDOM_ORDER = ("turk", "kurdistan", "irak", "iran", "rus", "lehistan", "alman", "fransa", "ingiliz", "arap")


#: what stands on the map stands dry: a capital this far from its heart, a castle or a camp this far
TOWN_GROUND, POST_GROUND = 5.1, 1.45

#: straits the new land would close, dug again round the buildings: the Bosphorus, and one in the North Sea
STRAITS = [[(-30.3, -44.0), (-29.1, -40.6), (-29.2, -37.2), (-31.0, -34.6), (-31.1, -32.4), (-32.4, -30.2),
            (-34.4, -30.8), (-35.4, -32.4), (-37.8, -33.2), (-40.4, -34.4)],
           [(-59.4, -84.8), (-59.4, -88.0)]]


def meander(X, Z):
    return fbm(X, Z, 0.14, 3, 51.0) * 0.9, fbm(X, Z, 0.14, 3, 57.0) * 0.9


def buildings():
    """(centre, radius) of the ground a river keeps off: every capital and every castle site."""
    towns = [((c["x"], c["z"]), TOWN_GROUND + 0.1) for c in WORLD["capitals"].values()]
    return towns + [((x, z), POST_GROUND + 0.15) for x, z in WORLD["castleSites"]]


def way_round(start, end, rounds, beside, cell=0.25, margin=9.0):
    """The cheapest way from start to end that keeps off the buildings and stays near the old course."""
    lo = np.minimum(start, end) - margin
    nx, nz = (int(v) for v in (np.abs(end - start) + 2 * margin) / cell + 1)
    X, Z = np.meshgrid(lo[0] + np.arange(nx) * cell, lo[1] + np.arange(nz) * cell)
    under = np.zeros(X.shape)
    for c, need in rounds:
        d = np.hypot(X - c[0], Z - c[1])
        # never under the walls, and as far from the ground round them as the gaps allow
        under = np.maximum(under, np.maximum(np.clip((need + 0.2 - d) / 0.3, 0, 1) * 40, np.clip((need + 1.3 - d) / 1.3, 0, 1) * 6))
    off = np.full(X.shape, 1e9)
    for point in beside:
        off = np.minimum(off, np.hypot(X - point[0], Z - point[1]))
    price = (1 + under + 0.25 * off).tolist()
    first = tuple(int(v) for v in np.round((start - lo) / cell))
    last = tuple(int(v) for v in np.round((end - lo) / cell))
    best, back, queue = {first: 0.0}, {}, [(0.0, 0.0, first)]
    while queue:
        _, cost, node = heapq.heappop(queue)
        if node == last:
            break
        if cost > best[node]:
            continue
        for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            nxt = (node[0] + dx, node[1] + dz)
            if not (0 <= nxt[0] < nx and 0 <= nxt[1] < nz):
                continue
            step = cost + math.hypot(dx, dz) * price[nxt[1]][nxt[0]]
            if step < best.get(nxt, 1e18):
                best[nxt], back[nxt] = step, node
                heapq.heappush(queue, (step + math.hypot(last[0] - nxt[0], last[1] - nxt[1]), step, nxt))
    path, node = [], last
    while node != first:
        path.append(lo + np.array(node, float) * cell)
        node = back[node]
    path = np.array([start] + path[::-1][:-1] + [end])
    for _ in range(4):
        path[1:-1] = path[1:-1] * 0.5 + (path[:-2] + path[2:]) * 0.25
    return path


def drawn_aside(line, width):
    """A river's line led between the towns and castles it would run under: it winds, it is never cut."""
    fine = [line[0]]
    for a, b in zip(line, line[1:]):
        n = max(1, int(np.linalg.norm(b - a) / 0.3))
        fine += [a + (b - a) * k / n for k in range(1, n + 1)]
    q = np.array(fine)
    # work where the water is painted: the point that meanders onto q
    p = q.copy()
    for _ in range(4):
        p = q - np.stack(meander(p[:, 0], p[:, 1]), 1)
    rounds = [(np.array(c, float), r + width * 0.5) for c, r in buildings()]
    rounds = [(c, need) for c, need in rounds if np.min(np.hypot(*(p - c).T)) < need + 12]
    free = np.ones(len(p), bool)
    for c, need in rounds:
        free &= np.hypot(*(p - c).T) >= need
    if not free.any():
        return []  # a brook that lies wholly under a town
    out, i = [], int(np.argmax(free))
    stop = len(p) - int(np.argmax(free[::-1]))
    while i < stop:
        if free[i]:
            out.append(p[i])
            i += 1
            continue
        j = i
        while not free[j]:
            j += 1
        out.extend(way_round(out[-1], p[j], rounds, p[i - 1:j + 1])[1:-1])
        i = j
    p = np.array(out)
    return list(p + np.stack(meander(p[:, 0], p[:, 1]), 1))


@functools.lru_cache(maxsize=None)
def rivers():
    drawn = [(drawn_aside(catmull(river["points"], 9), river["width"]), river["width"]) for river in WORLD["rivers"]]
    return [(line, width) for line, width in drawn if len(line) > 1]


def river_field(X, Z):
    """Signed distance to the nearest painted river line: negative inside its width."""
    wx, wz = meander(X, Z)
    signed = np.full(X.shape, 1e9)
    for line, width in rivers():
        d, _ = polyline_distance(X + wx, Z + wz, line)
        signed = np.minimum(signed, d - width * 0.5)
    return signed


def territory_map(bounds, step, height_at):
    """RGBA bytes on a finer grid: owner (1..5), distance to its border, distance to other borders."""
    xs = np.arange(bounds["xMin"], bounds["xMax"] + step * 0.5, step)
    zs = np.arange(bounds["zMin"], bounds["zMax"] + step * 0.5, step)
    X, Z = np.meshgrid(xs, zs)
    owner = np.zeros(X.shape, np.uint8)
    border = np.full(X.shape, 4.0)
    for index, kingdom in enumerate(KINGDOM_ORDER, 1):
        signed = signed_distance(X, Z, WORLD["territories"][kingdom])
        claim = (signed < 0) & (owner == 0)
        owner[claim] = index
        border = np.where(claim, np.minimum(4.0, -signed), border)
    other = np.full(X.shape, 4.0)
    for line in WORLD["neighbourBorders"]:
        d, _ = polyline_distance(X, Z, [np.array(p, float) for p in line])
        other = np.minimum(other, d)
    owner[height_at(X, Z) < 0.06] = 0
    out = np.zeros(X.shape + (4,), np.uint8)
    out[..., 3] = (np.clip(river_field(X, Z) + 1.0, 0, 4) / 4 * 255).astype(np.uint8)
    out[..., 0] = owner
    out[..., 1] = (border / 4 * 255).astype(np.uint8)
    out[..., 2] = (other / 4 * 255).astype(np.uint8)
    return out, {"nx": len(xs), "nz": len(zs), "step": step}


def lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def rgb(r, g, b):
    return np.array((r, g, b), float) / 255


def blend(color, target, t):
    return color + (target - color) * np.clip(t, 0, 1)[..., None]


def build():
    clear_scene()
    bounds, step = WORLD["bounds"], WORLD["bounds"]["step"]
    xs = np.arange(bounds["xMin"], bounds["xMax"] + step * 0.5, step)
    zs = np.arange(bounds["zMin"], bounds["zMax"] + step * 0.5, step)
    X, Z = np.meshgrid(xs, zs)
    nz, nx = X.shape
    capitals = WORLD["capitals"]
    radius = WORLD["plotRadius"]

    # ---- heights -------------------------------------------------------
    h = 0.55 + 0.6 * fbm(X, Z, 0.035, 4, 2.0) + 0.14 * fbm(X, Z, 0.16, 3, 5.0)
    warp = fbm(X, Z, 0.07, 3, 11.0) * 2.4
    crag = np.clip(1.0 - np.abs(fbm(X, Z, 0.13, 4, 23.0)) * 1.5, 0, 1)
    detail = fbm(X, Z, 0.33, 3, 31.0)
    mountain = np.zeros(X.shape)
    for ridge in WORLD["ridges"]:
        d, _ = polyline_distance(X, Z, catmull(ridge["points"], 6))
        peak = ridge["height"] * np.exp(-((np.maximum(0, d + warp)) / ridge["width"]) ** 2)
        mountain = np.maximum(mountain, peak * (0.45 + 0.75 * crag ** 1.6))
    h += mountain + detail * np.minimum(mountain, 3.0) * 0.16

    desert = smoothstep(0.25, 0.7, zone(X, Z, WORLD["deserts"], 4)) * (1 - smoothstep(1.2, 2.6, mountain))
    dunes = (1 - np.abs(np.sin((X * 0.55 + Z * 0.23) + fbm(X, Z, 0.09, 2, 41.0) * 3.0))) ** 2
    h += dunes * desert * 0.3
    # the Anatolian and Iranian plateaux stand a little higher
    h += 0.7 * zone(X, Z, [[-19, -30, 16], [28, -8, 17]], 4)

    road_d = np.full(X.shape, 1e9)
    road_lines = []
    ends = list(capitals.values())
    for road in WORLD["roads"]:
        line = catmull(road, 8)
        road_lines.append(line)
        d, t = polyline_distance(X, Z, line)
        ha, hb = (next((c["height"] for c in ends if math.hypot(c["x"] - p[0], c["z"] - p[1]) < 3), 0.6)
                  for p in (road[0], road[-1]))
        h = mix(h, mix(ha, hb, t), smoothstep(2.6, 0.7, d) * 0.9)
        road_d = np.minimum(road_d, d)

    plot_d = np.full(X.shape, 1e9)
    for cap in capitals.values():
        d = np.hypot(X - cap["x"], Z - cap["z"])
        h = mix(h, cap["height"], smoothstep(radius + 4.0, radius - 1.5, d))
        plot_d = np.minimum(plot_d, d)

    fort_d = np.full(X.shape, 1e9)
    fort_levels = []
    for gx_, gz_ in WORLD["castleSites"]:
        d = np.hypot(X - gx_, Z - gz_)
        level = max(0.45, float(np.median(h[d < 2.0])))
        h = mix(h, level, smoothstep(2.6, 1.3, d))
        fort_levels.append((gx_, gz_, level))
        fort_d = np.minimum(fort_d, d)

    # rivers are painted on the ground by the client; here they only shape a shallow valley
    river_s = river_field(X, Z)
    river_d = np.maximum(0, river_s + 0.4)
    h = mix(h, np.minimum(h, np.maximum(0.2, h * 0.45)), smoothstep(2.4, 0.2, river_d))

    sea_d = np.full(X.shape, 1e9)
    for sea in WORLD["seas"]:
        sea_d = np.minimum(sea_d, signed_distance(X, Z, sea))
    for island in WORLD["islands"]:
        sea_d = np.maximum(sea_d, -signed_distance(X, Z, island))
    sea_d += fbm(X, Z, 0.11, 4, 61.0) * 0.5
    # the beach ends just above the water, so the drawn coast is the coast: necks and straits survive
    h = np.where(sea_d < 2.6, mix(np.minimum(h, 0.12), h, smoothstep(0, 2.6, sea_d)), h)
    h = np.where(sea_d < 0, np.minimum(h, -0.3 - np.minimum(1.9, -sea_d * 0.24)), h)
    ripple = fbm(X, Z, 0.3, 3, 67.0) * 0.3
    for lake in WORLD["lakes"]:
        shore = signed_distance(X, Z, lake) + ripple
        h = np.where(shore < 1.6, mix(np.minimum(h, -0.08), h, smoothstep(0, 1.6, shore)), h)
        h = np.where(shore < 0, np.minimum(h, -0.45 - np.minimum(0.8, -shore * 0.5)), h)

    # nothing stands in water: by the sea or a lake the shore is drawn out under towns and castles
    ragged = np.maximum(0, fbm(X, Z, 0.35, 3, 73.0))
    for cap in capitals.values():
        w = smoothstep(TOWN_GROUND + 0.8, TOWN_GROUND, np.hypot(X - cap["x"], Z - cap["z"]) - ragged)
        h = np.where(w > 0, np.maximum(h, mix(h, cap["height"], w)), h)
    for gx_, gz_, level in fort_levels:
        w = smoothstep(POST_GROUND + 1.0, POST_GROUND + 0.3, np.hypot(X - gx_, Z - gz_) - ragged)
        h = np.where((w > 0) & (h < 0.35), np.maximum(h, mix(h, level, w)), h)
    under = np.zeros(X.shape, bool)
    for cap in capitals.values():
        under |= np.hypot(X - cap["x"], Z - cap["z"]) < TOWN_GROUND - 0.4
    for gx_, gz_, _ in fort_levels:
        under |= np.hypot(X - gx_, Z - gz_) < POST_GROUND + 0.1
    for strait in STRAITS:
        d, _ = polyline_distance(X, Z, catmull(strait, 8))
        h = np.where((d < 0.7) & ~under, np.minimum(h, -0.4), h)
        h = np.where((d >= 0.7) & (d < 1.2) & ~under, np.minimum(h, mix(0.05, h, smoothstep(0.7, 1.2, d))), h)

    # ---- colours -------------------------------------------------------
    gz, gx = np.gradient(h, step)
    slope = np.hypot(gx, gz)
    n1 = fbm(X, Z, 0.06, 4, 71.0)
    n2 = fbm(X, Z, 0.45, 2, 81.0)

    north = smoothstep(-12, -40, Z)
    arid = zone(X, Z, WORLD["deserts"], 4)
    moisture = (0.36 + 0.2 * north - 0.2 * smoothstep(0, 26, Z) + 0.46 * np.exp(-(river_d / 3.2) ** 2)
                + 0.34 * zone(X, Z, WORLD["greens"], 2) - 0.45 * arid + 0.28 * n1 + 0.08 * n2)

    color = np.broadcast_to(rgb(222, 188, 128), X.shape + (3,)).copy()
    color = blend(color, rgb(198, 158, 100), smoothstep(-0.1, 0.5, n1) * 0.7)
    color = blend(color, rgb(176, 164, 94), smoothstep(0.2, 0.38, moisture))
    color = blend(color, rgb(118, 146, 62), smoothstep(0.4, 0.58, moisture))
    color = blend(color, rgb(78, 120, 52), smoothstep(0.66, 0.86, moisture))
    # dune ripples
    color = blend(color, rgb(241, 210, 152), dunes * desert * (1 - smoothstep(0.25, 0.45, moisture)) * 0.75)

    # irrigated field patchwork along the rivers
    u = X * 0.94 + Z * 0.34
    v = -X * 0.34 + Z * 0.94
    cu, cv = np.floor(u / 2.4), np.floor(v / 1.9)
    pick = np.mod(np.sin(cu * 127.1 + cv * 311.7) * 43758.5453, 1.0)
    fields = ((river_s > 0.5) & (river_d < 4.6) & (h > 0.15) & (h < 2.3) & (plot_d > radius + 0.5)
              & (road_d > 1.0) & (fort_d > 2.8) & (moisture > 0.42) & (pick < 0.58))
    crops = np.stack([rgb(214, 180, 76), rgb(112, 152, 52), rgb(146, 106, 66), rgb(176, 188, 74)])
    stripes = 0.88 + 0.12 * np.sign(np.sin(v * 7.5))
    border = np.where((np.mod(u / 2.4, 1.0) < 0.11) | (np.mod(v / 1.9, 1.0) < 0.13), 0.72, 1.0)
    crop = crops[(pick * 97).astype(int) % 4] * (stripes * border)[..., None]
    color = np.where(fields[..., None], crop, color)

    # rock, strata and snow
    rock = np.maximum(smoothstep(0.75, 1.35, slope), smoothstep(2.9, 4.2, h + n1 * 1.0) * 0.95)
    rock *= smoothstep(radius - 1.0, radius + 3.0, plot_d)
    strata = 0.5 + 0.5 * np.sin(h * 4.2 + n1 * 3.0)
    rock_color = rgb(128, 110, 92) + (rgb(166, 144, 116) - rgb(128, 110, 92)) * strata[..., None]
    color = color + (rock_color - color) * rock[..., None]
    color = blend(color, rgb(238, 241, 246), smoothstep(5.4, 6.8, h + n2 * 0.9 - slope * 0.3))

    # beaches, sea bed
    color = blend(color, rgb(226, 204, 150), smoothstep(0.32, 0.08, h))
    color = blend(color, rgb(150, 156, 112), smoothstep(-0.02, -0.35, h))
    color = blend(color, rgb(44, 92, 96), smoothstep(-0.4, -1.7, h))

    # packed earth in the cities, roads between them
    city = np.maximum(smoothstep(radius - 0.8, radius - 3.2, plot_d + n2 * 1.2),
                      smoothstep(2.8, 1.7, fort_d + n2 * 0.6)) * smoothstep(0.1, 0.3, h)
    color = blend(color, rgb(187, 160, 116), city * 0.88)
    road = smoothstep(0.8, 0.35, road_d + n2 * 0.2) * smoothstep(0.05, 0.25, h) * smoothstep(2.5, 4.5, plot_d)
    color = blend(color, rgb(196, 168, 122), road)
    color = np.clip(color * (1.0 + 0.075 * n2 + 0.05 * detail)[..., None], 0, 1)

    # ---- mesh ----------------------------------------------------------
    verts = np.empty((nz * nx, 3), np.float32)
    verts[:, 0] = X.ravel()
    verts[:, 1] = -Z.ravel()
    verts[:, 2] = h.ravel()
    index = np.arange(nz * nx).reshape(nz, nx)
    a, b = index[:-1, :-1].ravel(), index[:-1, 1:].ravel()
    c, d = index[1:, 1:].ravel(), index[1:, :-1].ravel()
    faces = np.stack([a, d, c, b], axis=1)
    mesh = bpy.data.meshes.new("terrain")
    mesh.from_pydata(verts.tolist(), [], faces.tolist())
    mesh.polygons.foreach_set("use_smooth", np.ones(len(faces), bool))
    attr = mesh.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    rgba = np.ones((nz * nx, 4), np.float32)
    rgba[:, :3] = lin(color.reshape(-1, 3))
    attr.data.foreach_set("color", rgba.ravel())
    mesh.color_attributes.active_color_index = 0
    mesh.color_attributes.render_color_index = 0
    mesh.materials.append(material("paint"))
    mesh.update()
    bpy.context.scene.collection.objects.link(bpy.data.objects.new("terrain", mesh))

    # ---- placement data -----------------------------------------------
    def sample(field, x, z):
        fx = min(max((x - xs[0]) / step, 0), nx - 1.001)
        fz = min(max((z - zs[0]) / step, 0), nz - 1.001)
        i, j = int(fx), int(fz)
        tx, tz = fx - i, fz - j
        return float(mix(mix(field[j, i], field[j, i + 1], tx), mix(field[j + 1, i], field[j + 1, i + 1], tx), tz))

    rng = random.Random(9)
    trees = {k: [] for k in ("pine", "oak", "palm", "cypress", "bush", "rock")}

    def plant(kind, x, z, s):
        trees[kind].append([round(x, 2), round(sample(h, x, z), 2), round(z, 2),
                            round(s * 0.6, 2), round(rng.uniform(0, 6.28), 2)])

    forest = fbm(X, Z, 0.085, 3, 91.0)
    spacing = 0.95
    z = bounds["zMin"] + 2
    while z < bounds["zMax"] - 2:
        x = bounds["xMin"] + 2
        while x < bounds["xMax"] - 2:
            px, pz = x + rng.uniform(-0.55, 0.55), z + rng.uniform(-0.55, 0.55)
            x += spacing
            ground = sample(h, px, pz)
            if ground < 0.22 or sample(river_s, px, pz) < 0.35 or sample(road_d, px, pz) < 1.0 or sample(plot_d, px, pz) < radius + 0.4 or sample(fort_d, px, pz) < 2.1:
                continue
            wet, steep = sample(moisture, px, pz), sample(slope, px, pz)
            near = sample(river_d, px, pz)
            if fields[min(nz - 1, max(0, int((pz - zs[0]) / step))), min(nx - 1, max(0, int((px - xs[0]) / step)))]:
                continue
            grove = sample(forest, px, pz)
            if steep > 1.3 or ground > 4.6:
                if rng.random() < 0.05:
                    plant("rock", px, pz, rng.uniform(0.7, 1.7))
                continue
            south = pz > -6
            if south and near < 2.8 and rng.random() < 0.35:
                plant("palm", px, pz, rng.uniform(0.8, 1.25))
            elif wet > 0.55 and grove > 0.02 and rng.random() < 0.6:
                # dark woods on high ground, along the Black Sea and in the far north; oak elsewhere
                pontic = -40 < px < 4 and -46 < pz < -34
                kind = "pine" if ground > 1.9 or pontic or pz < -84 else "oak"
                if south:
                    kind = "palm" if rng.random() < 0.4 else "oak"
                plant(kind, px, pz, rng.uniform(0.7, 1.3))
            elif ground > 1.9 and pz < 2 and wet > 0.2 and grove > -0.12 and rng.random() < 0.3:
                plant("pine", px, pz, rng.uniform(0.65, 1.15))
            elif px > 14 and wet > 0.25 and rng.random() < 0.05:
                plant("cypress", px, pz, rng.uniform(0.8, 1.2))
            elif rng.random() < 0.022:
                plant("bush" if wet > 0.2 else "rock", px, pz, rng.uniform(0.6, 1.2))
        z += spacing
    for ox, oz, n in ((-35, 17, 14), (-31, 30, 10), (8, 27, 12), (13, 45, 14), (-52, 24, 10), (30, 8, 8)):
        for _ in range(n):
            px, pz = ox + rng.gauss(0, 2.2), oz + rng.gauss(0, 2.2)
            if sample(h, px, pz) > 0.22:
                plant("palm", px, pz, rng.uniform(0.75, 1.2))

    slots = {}
    for kid, cap in capitals.items():
        found, spill = [], []
        land = WORLD["territories"][kid]
        for ring, r in enumerate((5.4, 6.7, 8.0, 9.3, 10.6, 11.9, 13.2)):
            count = int(math.tau * r / 1.4)
            ring_slots = []
            for i in range(count):
                a = (i + ring * 0.5) / count * math.tau
                px, pz = cap["x"] + math.sin(a) * r, cap["z"] + math.cos(a) * r
                around = [sample(h, px + dx, pz + dz) for dx in (-1, 0, 1) for dz in (-1, 0, 1)]
                if min(around) < 0.24 or max(around) - min(around) > 0.9:
                    continue
                if sample(road_d, px, pz) < 1.1 or sample(river_d, px, pz) < 1.0 or sample(fort_d, px, pz) < 1.2:
                    continue
                # neighbouring capitals are close together: a plot belongs to the nearer one
                if any(math.hypot(px - o["x"], pz - o["z"]) < r for k, o in capitals.items() if k != kid):
                    continue
                entry = [round(px, 2), round(max(sample(h, px, pz), 0.3), 2), round(pz, 2),
                         round(rng.uniform(-0.35, 0.35), 2)]
                beyond = float(signed_distance(np.array([px]), np.array([pz]), land)[0])
                if beyond > 1.0:
                    spill.append((beyond, entry))
                else:
                    ring_slots.append(entry)
            rng.shuffle(ring_slots)
            found += ring_slots
        # a small country borrows the closest ground across its border
        found += [entry for _, entry in sorted(spill, key=lambda item: item[0])][:max(0, 44 - len(found))]
        # on a narrow island or a strait the rings fall in the sea: take any dry plot further out
        for i in range(1400):
            if len(found) >= 36:
                break
            r, a = 5.0 + i * 0.012, i * 2.39996
            px, pz = cap["x"] + math.sin(a) * r, cap["z"] + math.cos(a) * r
            if any(sample(h, px + dx, pz + dz) < 0.24 for dx in (-0.5, 0.5) for dz in (-0.5, 0.5)):
                continue
            if sample(fort_d, px, pz) < 1.0 or any(math.hypot(px - e[0], pz - e[2]) < 1.3 for e in found):
                continue
            if any(math.hypot(px - o["x"], pz - o["z"]) < r for k, o in capitals.items() if k != kid):
                continue
            found.append([round(px, 2), round(max(sample(h, px, pz), 0.3), 2), round(pz, 2),
                          round(rng.uniform(-0.35, 0.35), 2)])
        slots[kid] = found[:64]
        print(f"[empire] {kid}: {len(slots[kid])} building slots")

    roads, bridges = [], []
    for line in road_lines:
        fine = []
        for p, q in zip(line, line[1:]):
            n = max(1, int(np.linalg.norm(q - p) / 0.25))
            fine += [p + (q - p) * k / n for k in range(n)]
        fine.append(line[-1])
        roads.append([[round(float(p[0]), 2), round(max(sample(h, p[0], p[1]), 0.34), 2), round(float(p[1]), 2)]
                      for p in fine[::4] + [fine[-1]]])
        start = None
        for i, p in enumerate(fine):
            wet = sample(h, p[0], p[1]) < 0.14 or sample(river_s, p[0], p[1]) < 0.1
            if wet and start is None:
                start = i
            elif not wet and start is not None:
                p0, p1 = fine[max(0, start - 3)], fine[min(len(fine) - 1, i + 3)]
                mid = (p0 + p1) / 2
                if all(math.hypot(mid[0] - b["x"], mid[1] - b["z"]) > 2.0 for b in bridges) and np.linalg.norm(p1 - p0) < 9:
                    bridges.append({"x": round(float(mid[0]), 2), "z": round(float(mid[1]), 2),
                                    "ry": round(math.atan2(-(p1[1] - p0[1]), p1[0] - p0[0]), 3),
                                    "len": round(float(np.linalg.norm(p1 - p0)), 2)})
                start = None
    print(f"[empire] {len(bridges)} bridges, trees: " + ", ".join(f"{k}={len(v)}" for k, v in trees.items()))

    ports = []
    for sx, sz, dx, dz in WORLD["ports"]:
        ln = math.hypot(dx, dz)
        dx, dz = dx / ln, dz / ln
        px, pz = sx, sz
        for _ in range(120):
            if sample(h, px, pz) < 0.02:
                ports.append({"x": round(px - dx * 0.3, 2), "z": round(pz - dz * 0.3, 2), "ry": round(math.atan2(dx, dz), 3)})
                break
            px, pz = px + dx * 0.4, pz + dz * 0.4

    out = os.path.join(ASSETS, "terrain")
    os.makedirs(out, exist_ok=True)
    np.asarray(h, np.float32).tofile(os.path.join(out, "height.bin"))

    def height_at(px, pz):
        ix = np.clip(((px - xs[0]) / step).round().astype(int), 0, nx - 1)
        iz = np.clip(((pz - zs[0]) / step).round().astype(int), 0, nz - 1)
        return h[iz, ix]

    territory, territory_grid = territory_map(bounds, 0.4, height_at)
    territory.tofile(os.path.join(out, "territory.bin"))
    with open(os.path.join(out, "terrain.json"), "w", encoding="utf-8") as fh:
        json.dump({"grid": {"xMin": float(xs[0]), "zMin": float(zs[0]), "step": step, "nx": nx, "nz": nz},
                   "territory": territory_grid,
                   "trees": trees, "slots": slots, "roads": roads, "bridges": bridges, "ports": ports}, fh,
                  separators=(",", ":"))
    export("terrain", "terrain")
