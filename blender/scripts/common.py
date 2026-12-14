"""Shared mesh-building toolkit for the EMPIRE LIVE model scripts.

All geometry is authored in *game coordinates* (x = east, y = up, z = south / front),
the same as three.js, and converted to Blender's Z-up only when a mesh is finalised.
Colours live in a per-corner colour attribute, with ambient occlusion baked into it,
so every model needs only a handful of materials.
"""
import math
import os
import random
from contextlib import contextmanager

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import tessellate_polygon

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ASSETS = os.path.join(ROOT, "assets")
SOURCES = os.path.join(ROOT, "blender", "models")

TAU = math.tau


def col(hex_str, k=1.0):
    """sRGB hex to linear RGB, optionally scaled."""
    h = hex_str.lstrip("#")

    def lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return tuple(min(1.0, lin(int(h[i:i + 2], 16) / 255) * k) for i in (0, 2, 4))


def polar(angle_deg, radius):
    """Position around a city centre: 0 degrees is the front (+z), positive toward +x."""
    a = math.radians(angle_deg)
    return math.sin(a) * radius, math.cos(a) * radius


def _hemisphere(n=14):
    out = []
    for i in range(n):
        r = math.sqrt((i + 0.5) / n)
        phi = i * 2.399963
        out.append(Vector((r * math.cos(phi), r * math.sin(phi), math.sqrt(max(0.0, 1 - r * r)))))
    return out


_DIRS = _hemisphere()


class Builder:
    def __init__(self, seed=1):
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.float_color.new("Col")
        self.mats = []
        self.rng = random.Random(seed)
        self.stack = [Matrix.Identity(4)]

    @contextmanager
    def at(self, x=0.0, y=0.0, z=0.0, ry=0.0, s=1.0):
        """Local frame: translate, rotate about the up axis (degrees), uniform scale."""
        m = (Matrix.Translation((x, y, z))
             @ Matrix.Rotation(math.radians(ry), 4, "Y")
             @ Matrix.Scale(s, 4))
        self.stack.append(self.stack[-1] @ m)
        try:
            yield self
        finally:
            self.stack.pop()

    def _mat(self, name):
        if name not in self.mats:
            self.mats.append(name)
        return self.mats.index(name)

    def mesh(self, verts, faces, color, mat="paint", smooth=False, jitter=0.05):
        m = self.stack[-1]
        index = self._mat(mat)
        bverts = [self.bm.verts.new(m @ Vector(v)) for v in verts]
        base = 1 + self.rng.uniform(-jitter, jitter)
        for f in faces:
            face = self.bm.faces.new([bverts[i] for i in f])
            face.material_index = index
            face.smooth = smooth
            k = base * (1 + self.rng.uniform(-jitter, jitter) * 0.5)
            rgba = (color[0] * k, color[1] * k, color[2] * k, 1.0)
            for loop in face.loops:
                loop[self.col] = rgba

    # ---- primitives: (x, y, z) is always the centre of the base ----------

    def box(self, x, y, z, w, h, d, color, ry=0.0, taper=1.0, mat="paint", jitter=0.05):
        hw, hd = w / 2, d / 2
        v = [(-hw, 0, -hd), (hw, 0, -hd), (hw, 0, hd), (-hw, 0, hd),
             (-hw * taper, h, -hd * taper), (hw * taper, h, -hd * taper),
             (hw * taper, h, hd * taper), (-hw * taper, h, hd * taper)]
        f = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
        with self.at(x, y, z, ry):
            self.mesh(v, f, color, mat, False, jitter)

    def cyl(self, x, y, z, r, h, color, seg=14, r_top=None, mat="paint", smooth=True, jitter=0.05, ry=0.0):
        r_top = r if r_top is None else r_top
        ring = [(math.cos(i / seg * TAU), math.sin(i / seg * TAU)) for i in range(seg)]
        v = [(c * r, 0, s * r) for c, s in ring]
        f = [tuple(range(seg))]
        if r_top <= 1e-4:
            v.append((0, h, 0))
            f += [(i, seg, (i + 1) % seg) for i in range(seg)]
        else:
            v += [(c * r_top, h, s * r_top) for c, s in ring]
            f += [(i, i + seg, (i + 1) % seg + seg, (i + 1) % seg) for i in range(seg)]
            f.append(tuple(reversed(range(seg, seg * 2))))
        with self.at(x, y, z, ry):
            self.mesh(v, f, color, mat, smooth and seg >= 10, jitter)
        # flat caps keep the rims crisp
        if smooth and seg >= 10:
            self.bm.faces.ensure_lookup_table()
            caps = 1 if r_top <= 1e-4 else 2
            self.bm.faces[-len(f)].smooth = False
            if caps == 2:
                self.bm.faces[-1].smooth = False

    def cone(self, x, y, z, r, h, color, seg=14, mat="paint", smooth=True):
        self.cyl(x, y, z, r, h, color, seg=seg, r_top=0.0, mat=mat, smooth=smooth)

    def dome(self, x, y, z, r, h, color, seg=22, rings=8, mat="glaze", bulge=0.0, finial=None):
        v, f = [], []
        for j in range(rings):
            a = j / rings * math.pi / 2
            rr = r * math.cos(a) * (1 + bulge * math.sin(a * 2))
            yy = h * math.sin(a)
            for i in range(seg):
                t = i / seg * TAU
                v.append((math.cos(t) * rr, yy, math.sin(t) * rr))
        v.append((0, h, 0))
        apex = len(v) - 1
        for j in range(rings - 1):
            for i in range(seg):
                a, b = j * seg + i, j * seg + (i + 1) % seg
                f.append((a, a + seg, b + seg, b))
        top = (rings - 1) * seg
        f += [(top + i, apex, top + (i + 1) % seg) for i in range(seg)]
        f.append(tuple(range(seg)))
        with self.at(x, y, z):
            self.mesh(v, f, color, mat, True, 0.02)
        self.bm.faces.ensure_lookup_table()
        self.bm.faces[-1].smooth = False
        if finial:
            self.cyl(x, y + h - 0.02, z, r * 0.05, h * 0.3, finial, seg=8, mat="metal")
            self.dome(x, y + h + h * 0.22, z, r * 0.09, r * 0.09, finial, seg=10, rings=4, mat="metal")
            self.cone(x, y + h + h * 0.28, z, r * 0.04, h * 0.22, finial, seg=8, mat="metal")

    def ball(self, x, y, z, rx, ry, rz, color, seg=10, rings=7, mat="paint", jitter=0.03):
        """Ellipsoid centred on (x, y, z)."""
        v = [(x, y - ry, z)]
        for j in range(1, rings):
            a = -math.pi / 2 + j / rings * math.pi
            for i in range(seg):
                t = i / seg * TAU
                v.append((x + math.cos(t) * math.cos(a) * rx, y + math.sin(a) * ry, z + math.sin(t) * math.cos(a) * rz))
        v.append((x, y + ry, z))
        f = [(0, 1 + i, 1 + (i + 1) % seg) for i in range(seg)]
        for j in range(rings - 2):
            for i in range(seg):
                a, b = 1 + j * seg + i, 1 + j * seg + (i + 1) % seg
                f.append((a, a + seg, b + seg, b))
        last = 1 + (rings - 2) * seg
        f += [(last + i, len(v) - 1, last + (i + 1) % seg) for i in range(seg)]
        self.mesh(v, f, color, mat, True, jitter)

    def limb(self, p0, p1, r0, r1, color, seg=8, mat="paint", jitter=0.03):
        """Tapered tube between two points."""
        a, b = Vector(p0), Vector(p1)
        axis = (b - a).normalized()
        side = axis.orthogonal().normalized()
        other = axis.cross(side)
        v = []
        for point, r in ((a, r0), (b, r1)):
            for i in range(seg):
                t = i / seg * TAU
                v.append(tuple(point + (side * math.cos(t) + other * math.sin(t)) * r))
        f = [(i, (i + 1) % seg, (i + 1) % seg + seg, i + seg) for i in range(seg)]
        f.append(tuple(reversed(range(seg))))
        f.append(tuple(range(seg, seg * 2)))
        self.mesh(v, f, color, mat, False, jitter)

    def hip_roof(self, x, y, z, w, h, d, color, ry=0.0, ridge=0.45, eave=0.08):
        hw, hd, rw = w / 2 + eave, d / 2 + eave, w * ridge / 2
        v = [(-hw, 0, -hd), (hw, 0, -hd), (hw, 0, hd), (-hw, 0, hd), (-rw, h, 0), (rw, h, 0)]
        if rw <= 1e-4:
            v = v[:4] + [(0, h, 0)]
            f = [(0, 1, 2, 3), (0, 4, 1), (1, 4, 2), (2, 4, 3), (3, 4, 0)]
        else:
            f = [(0, 1, 2, 3), (0, 4, 5, 1), (1, 5, 2), (2, 5, 4, 3), (3, 4, 0)]
        with self.at(x, y, z, ry):
            self.mesh(v, f, color, "paint", False, 0.07)

    def gable(self, x, y, z, w, h, d, color, ry=0.0):
        hw, hd = w / 2, d / 2
        v = [(-hw, 0, -hd), (hw, 0, -hd), (hw, 0, hd), (-hw, 0, hd), (-hw, h, 0), (hw, h, 0)]
        f = [(0, 1, 2, 3), (0, 4, 5, 1), (1, 5, 2), (2, 5, 4, 3), (3, 4, 0)]
        with self.at(x, y, z, ry):
            self.mesh(v, f, color, "paint", False, 0.07)

    def extrude(self, profile, depth, color, x=0.0, y=0.0, z=0.0, ry=0.0, mat="paint", jitter=0.04):
        """Extrude a (possibly concave) outline drawn in the x/y plane along z."""
        n = len(profile)
        hd = depth / 2
        v = [(u, w, hd) for u, w in profile] + [(u, w, -hd) for u, w in profile]
        tris = tessellate_polygon([[Vector((u, w, 0)) for u, w in profile]])
        f = [tuple(t) for t in tris]
        f += [tuple(i + n for i in reversed(t)) for t in tris]
        f += [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
        with self.at(x, y, z, ry):
            self.mesh(v, f, color, mat, False, jitter)

    # ---- finishing --------------------------------------------------------

    def finalize(self, name, ao=True, subdivide=0.9, ao_strength=0.55, ground=True):
        bm = self.bm
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        if subdivide:
            for _ in range(3):
                edges = [e for e in bm.edges if e.calc_length() > subdivide]
                if not edges:
                    break
                bmesh.ops.subdivide_edges(bm, edges=edges, cuts=1, use_grid_fill=True)
        bm.normal_update()
        if ao:
            self._bake_ao(ao_strength, ground)
        for v in bm.verts:
            x, y, z = v.co
            v.co = (x, -z, y)
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        for m in self.mats:
            me.materials.append(material(m))
        if me.color_attributes:
            me.color_attributes.active_color_index = 0
            me.color_attributes.render_color_index = 0
        obj = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(obj)
        return obj

    def _bake_ao(self, strength, ground, max_dist=1.4):
        bm = self.bm
        tree = BVHTree.FromBMesh(bm, epsilon=0.0)
        cache = {}
        up = Vector((0, 0, 1))
        for face in bm.faces:
            n = face.normal
            rot = up.rotation_difference(n).to_matrix() if n.length > 0.5 else Matrix.Identity(3)
            center = face.calc_center_median()
            for loop in face.loops:
                co = loop.vert.co
                key = (round(co.x, 2), round(co.y, 2), round(co.z, 2),
                       round(n.x, 1), round(n.y, 1), round(n.z, 1))
                k = cache.get(key)
                if k is None:
                    origin = co.lerp(center, 0.12) + n * 0.025
                    hits = 0
                    for d in _DIRS:
                        direction = rot @ d
                        if tree.ray_cast(origin, direction, max_dist)[0] is not None:
                            hits += 1
                        elif ground and direction.y < -0.05 and origin.y / -direction.y < max_dist:
                            hits += 1
                    k = 1 - strength * hits / len(_DIRS)
                    if ground:
                        k *= 0.8 + 0.2 * max(0.0, min(1.0, co.y / 1.1))
                    cache[key] = k
                c = loop[self.col]
                loop[self.col] = (c[0] * k, c[1] * k, c[2] * k, 1.0)


_SURFACE = {
    "paint": (0.88, 0.0),
    "metal": (0.34, 0.85),
    "glaze": (0.3, 0.12),
    "glow": (0.45, 0.0),
    "water": (0.12, 0.0),
}


def material(name):
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    attr = nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Col"
    mat.node_tree.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
    rough, metal = _SURFACE.get(name, (0.8, 0.0))
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    return mat


def marker(name, x, y, z, ry=0.0, size=1.0):
    """Empty that tells the client where to attach a flag, smoke column, etc."""
    e = bpy.data.objects.new(name, None)
    e.location = (x, -z, y)
    e.rotation_euler = (0, 0, math.radians(ry))
    e.scale = (size, size, size)
    bpy.context.scene.collection.objects.link(e)
    return e


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def export(name, folder, keep_source=True):
    out = os.path.join(ASSETS, folder)
    os.makedirs(out, exist_ok=True)
    path = os.path.join(out, name + ".glb")
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_extras=True,
        export_cameras=False,
        export_lights=False,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_color_quantization=12,
    )
    if keep_source:
        os.makedirs(SOURCES, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SOURCES, name + ".blend"), compress=True)
    size = os.path.getsize(path) / 1024
    tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons)
               for o in bpy.context.scene.objects if o.type == "MESH")
    print(f"[empire] {folder}/{name}.glb  {size:.0f} KB  {tris} tris")
    return path
