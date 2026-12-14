"""Build every model.

  blender -b --factory-startup --python blender/scripts/build_all.py -- [what ...] [--preview DIR]

`what` is any of: kingdoms props terrain, or a single kingdom id. Default: everything.
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
preview = None
if "--preview" in args:
    i = args.index("--preview")
    preview = args[i + 1]
    args = args[:i] + args[i + 2:]


def _preview_rig(scene, as_game):
    """Camera, sun and sky, made once per scene; `as_game` adds a ground patch and one-sided faces."""
    cam = scene.objects.get("preview_cam")
    if cam:
        return cam, scene.objects["preview_aim"]
    cam = bpy.data.objects.new("preview_cam", bpy.data.cameras.new("preview_cam"))
    scene.collection.objects.link(cam)
    aim = bpy.data.objects.new("preview_aim", None)
    scene.collection.objects.link(aim)
    track = cam.constraints.new("TRACK_TO")
    track.target = aim
    cam.data.lens = 55
    scene.camera = cam
    sun_data = bpy.data.lights.new("sun", "SUN")
    sun_data.energy = 3.6
    sun_data.color = (1.0, 0.93, 0.82)
    sun_data.angle = math.radians(2)
    sun = bpy.data.objects.new("sun", sun_data)
    sun.rotation_euler = (math.radians(48), 0, math.radians(-38))
    scene.collection.objects.link(sun)
    world = bpy.data.worlds.new("w")
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (0.35, 0.47, 0.65, 1)
    bg.inputs["Strength"].default_value = 0.75
    scene.world = world
    if not as_game:
        return cam, aim
    # the game draws one side of each face only; show the same, so inverted faces are visible here
    for mat in bpy.data.materials:
        mat.use_backface_culling = True
    ground = bpy.data.meshes.new("preview_ground")
    ground.from_pydata([(-200, -200, -0.02), (200, -200, -0.02), (200, 200, -0.02), (-200, 200, -0.02)], [], [(0, 1, 2, 3)])
    mat = bpy.data.materials.new("preview_ground")
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (0.19, 0.23, 0.09, 1)
    bsdf.inputs["Roughness"].default_value = 0.95
    ground.materials.append(mat)
    scene.collection.objects.link(bpy.data.objects.new("preview_ground", ground))
    return cam, aim


def render_preview(path, distance=34, target_height=1.2, size=(900, 700), elevation=38, azimuth=20, as_game=True):
    scene = bpy.context.scene
    cam, aim = _preview_rig(scene, as_game)
    elev, azim = math.radians(elevation), math.radians(azimuth)
    cam.location = (distance * math.cos(elev) * math.sin(azim),
                    -distance * math.cos(elev) * math.cos(azim),
                    distance * math.sin(elev) + target_height)
    aim.location = (0, 0, target_height)
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.view_settings.view_transform = "Standard"
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def preview_kingdom(folder, k):
    """The capital as the game shows it (town layers plus keep or palace), then each centre close up."""
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]

    def only(*names):
        for o in meshes:
            o.hide_render = o.name not in names

    town = [f"L{i}" for i in range(1, 8)]
    only(*town, "palace")
    render_preview(os.path.join(folder, f"{k}.png"), distance=38, size=(1100, 850))
    only(*town[:5], "keep")
    render_preview(os.path.join(folder, f"{k}_level5.png"), distance=38, size=(1100, 850))
    only("palace")
    render_preview(os.path.join(folder, f"{k}_palace.png"), distance=18, target_height=1.3, size=(1000, 800))
    only("keep")
    render_preview(os.path.join(folder, f"{k}_keep.png"), distance=14, target_height=1.6, size=(800, 800))


def main():
    wanted = set(args)
    everything = not wanted
    import kingdoms

    ids = list(kingdoms.KINGDOM_BUILDERS)
    for k in ids:
        if everything or "kingdoms" in wanted or k in wanted:
            kingdoms.build_kingdom(k)
            if preview:
                preview_kingdom(preview, k)
    if everything or "props" in wanted:
        import props
        props.build_all(preview and (lambda name: render_preview(os.path.join(preview, f"{name}.png"), distance=30)))
    if everything or "terrain" in wanted:
        import terrain
        terrain.build()
        if preview:
            render_preview(os.path.join(preview, "terrain.png"), distance=330, target_height=0, size=(900, 1100),
                           as_game=False)
    print("[empire] build finished")


main()
