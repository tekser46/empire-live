"""Preview sheets for the seats of levels 1-5 (levels_east.py, levels_west.py) beside the level 6 palace.

  python blender/scripts/levels_render.py [--tiles DIR] [--only turk,rus] [--sheets-only]

One orthographic camera for everything, so the sizes compare; the sheets go to docs/tasarim/.
"""
import json
import math
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(ROOT, "docs", "tasarim")
BLENDER = os.environ.get("BLENDER", r"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe")

PPU, ELEVATION, AZIMUTH = 58, 27, 24
MARGIN = 6

GROUPS = (("turk", "kurdistan", "iran", "irak", "arap"), ("rus", "lehistan", "alman", "fransa", "ingiliz"))

# per state: (stage name in the game, what is drawn) for levels 1-6
LEVELS = {
    "turk": (("Oba", "Keçe yurt, tuğ ve ocak"), ("Köy", "Cumbalı bey konağı"), ("Kasaba", "Taş kule, ahşap köşk"),
             ("Şehir", "Selçuklu kalesi: taç kapı, kümbet"), ("Ulu Şehir", "Cihannüma kulesi ve kubbeli avlu"),
             ("Payitaht", "Saray")),
    "kurdistan": (("Zozan", "Kara kıl çadır (reşmal)"), ("Gund", "Taş köy evi, toprak dam"),
                  ("Bajarok", "Kaya üstünde dağ kulesi"), ("Bajar", "Hoşap tarzı kaya kalesi"),
                  ("Bajarê Mezin", "Hanzade tarzı dört kuleli saray"), ("Paytext", "Saray")),
    "iran": (("Urdugâh", "Ordugâh köşk-çadırı"), ("Deh", "Kubbeli kerpiç ev, rüzgâr kulesi"),
             ("Şehrek", "Sasani büyük eyvanı"), ("Şehr", "Dört burçlu iç kale (erg)"),
             ("Şehristan", "Âli Kapu tarzı sütunlu kapı köşkü"), ("Dârüssaltana", "Saray")),
    "irak": (("Hayme", "Kare bez çadır"), ("Karye", "Kamış mudhif (sazlık evi)"), ("Belde", "Kerpiç kale-ev"),
             ("Medîne", "Zengî kapısı, mukarnaslı külah"), ("Kûre", "Abbasi eyvanlı saray avlusu"),
             ("Dârülhilâfe", "Saray")),
    "arap": (("Menzil", "Bedevî kıl çadırı ve deve"), ("Vâha", "Vaha evi ve kuyu"), ("Sûk", "Çarşılı gözetleme kulesi"),
             ("Rabad", "Çöl kasrı (Kusayr Amra)"), ("Kasr", "Emevî çöl sarayının büyük kapısı"),
             ("Hâdıra", "Saray")),
    "rus": (("Stan", "Sivri şatyor çadır"), ("Derevnya", "Kütük izba"), ("Selo", "Ahşap palanka (ostrog)"),
            ("Posad", "Surlu kasaba, ahşap kilise"), ("Gorod", "Beyaz taş kremlin avlusu"), ("Stolitsa", "Saray")),
    "lehistan": (("Oboz", "Sarmat otağı"), ("Wies", "Saz damlı kır evi"), ("Osada", "Halka toprak kale (gród)"),
                 ("Miasteczko", "Tuğla gotik kale"), ("Miasto", "Rönesans şatosu"), ("Stolica", "Saray")),
    "alman": (("Lager", "Sırık çatkılı bez çadır"), ("Weiler", "Çatma ahşap çiftlik evi"), ("Dorf", "Hendekli kule-ev"),
              ("Markt", "Kaya üstü burg"), ("Stadt", "İmparatorluk pfalzı"), ("Residenz", "Saray")),
    "fransa": (("Camp", "Mavi zambaklı çadır"), ("Hameau", "Saz damlı çiftlik, güvercinlik"),
               ("Village", "Tahkimli malikâne"), ("Bourg", "Büyük yuvarlak donjon"), ("Ville", "Çok kuleli hendekli şato"),
               ("Ville Royale", "Saray")),
    "ingiliz": (("Steading", "Çizgili savaş çadırı"), ("Hamlet", "Sakson ahşap salonu"),
                ("Thorpe", "Tepe üstü ahşap kale"), ("Burh", "Yuvarlak taş iç kale"), ("Borough", "İç içe surlu kale"),
                ("City", "Saray")),
}


# =========================================================================
# inside Blender: one transparent tile per model
# =========================================================================

def draw_tiles(folder, wanted):
    import bpy
    from mathutils import Vector

    sys.path.insert(0, HERE)
    import cultures
    import levels_east
    import levels_west
    from common import Builder, clear_scene

    seats = {**levels_east.SEATS, **levels_west.SEATS}
    os.makedirs(folder, exist_ok=True)

    def rig():
        scene = bpy.context.scene
        cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
        scene.collection.objects.link(cam)
        cam.data.type = "ORTHO"
        cam.data.sensor_fit = "HORIZONTAL"
        cam.data.clip_end = 500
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
        bg.inputs["Strength"].default_value = 0.8
        scene.world = world
        scene.render.engine = "BLENDER_EEVEE"
        scene.render.film_transparent = True
        scene.render.image_settings.color_mode = "RGBA"
        scene.view_settings.view_transform = "Standard"
        return scene, cam

    def shoot(scene, cam, obj, path):
        e, a = math.radians(ELEVATION), math.radians(AZIMUTH)
        right = Vector((math.cos(a), math.sin(a), 0))
        up = Vector((-math.sin(e) * math.sin(a), math.sin(e) * math.cos(a), math.cos(e)))
        back = Vector((math.cos(e) * math.sin(a), -math.cos(e) * math.cos(a), math.sin(e)))
        us = [v.co.dot(right) for v in obj.data.vertices]
        vs = [v.co.dot(up) for v in obj.data.vertices]
        umin, umax, vmin, vmax = min(us), max(us), min(vs), max(vs)
        w = int(math.ceil((umax - umin) * PPU)) + MARGIN * 2
        h = int(math.ceil((vmax - vmin) * PPU)) + MARGIN * 2
        uc, vc = umin + (w / 2 - MARGIN) / PPU, vmax - (h / 2 - MARGIN) / PPU
        cam.location = right * uc + up * vc + back * 80
        cam.rotation_euler = (math.radians(90 - ELEVATION), 0, a)
        cam.data.ortho_scale = w / PPU
        scene.render.resolution_x, scene.render.resolution_y = w, h
        scene.render.filepath = path
        for other in scene.objects:
            if other.type == "MESH":
                other.hide_render = other is not obj
        bpy.ops.render.render(write_still=True)
        # where the model's ground origin lands in the tile
        return {"file": path, "w": w, "h": h, "ox": MARGIN - umin * PPU, "oy": MARGIN + vmax * PPU}

    for index, key in enumerate(cultures.CULTURES):
        if key not in wanted:
            continue
        clear_scene()
        palace = cultures.CULTURES[key][2]
        models, info = [], {"tris": [], "size": [], "tiles": []}
        for level, build in enumerate((*seats[key], palace), 1):
            b = Builder(11 + index if level == 6 else 31 + index * 7 + level)
            build(b)
            models.append(b.finalize(f"{key}_{level}"))
        scene, cam = rig()
        # one side of each face only, as the game draws them, so a wrong face shows here
        for mat in bpy.data.materials:
            mat.use_backface_culling = True
        for level, obj in enumerate(models, 1):
            obj.data.calc_loop_triangles()
            info["tris"].append(len(obj.data.loop_triangles))
            # width, depth, height (Blender axes)
            info["size"].append([round(max(c) - min(c), 2) for c in zip(*(v.co for v in obj.data.vertices))])
            info["tiles"].append(shoot(scene, cam, obj, os.path.join(folder, f"{key}_{level}.png")))
        with open(os.path.join(folder, f"{key}.json"), "w", encoding="utf-8") as f:
            json.dump(info, f)
        print(f"[levels] {key} tris={info['tris']} size={info['size']}")


# =========================================================================
# outside Blender: the labelled sheets
# =========================================================================

def compose(folder):
    from PIL import Image, ImageDraw, ImageFont

    info = {}
    for group in GROUPS:
        for key in group:
            path = os.path.join(folder, f"{key}.json")
            if os.path.exists(path):
                with open(path, encoding="utf-8") as f:
                    info[key] = json.load(f)

    fonts = {}

    def font(size, bold=False):
        if (size, bold) not in fonts:
            fonts[size, bold] = ImageFont.truetype(rf"C:\Windows\Fonts\{'segoeuib' if bold else 'segoeui'}.ttf", size)
        return fonts[size, bold]

    names = {"turk": "TÜRK", "kurdistan": "KÜRT", "iran": "İRAN", "irak": "IRAK", "arap": "EMEVÎ", "rus": "RUS",
             "lehistan": "LEHİSTAN", "alman": "ALMAN", "fransa": "FRANSIZ", "ingiliz": "İNGİLİZ"}
    colours = {"turk": "#d4404b", "kurdistan": "#35b36b", "iran": "#9157cc", "irak": "#e39433", "arap": "#c9b13a",
               "rus": "#2f9fd6", "lehistan": "#e2557f", "alman": "#6d7480", "fransa": "#3b4fd1", "ingiliz": "#14a39a"}
    INK, PAPER, CARD = "#14202e", "#a9bbcb", "#b9c9d7"

    def wrap(text, f, width):
        lines, line = [], ""
        for word in text.split():
            trial = (line + " " + word).strip()
            if f.getlength(trial) <= width or not line:
                line = trial
            else:
                lines.append(line)
                line = word
        return lines + [line]

    os.makedirs(OUT, exist_ok=True)
    for n, (group, part) in enumerate(zip(GROUPS, ("Doğu", "Batı ve Kuzey")), 6):
        rows = [k for k in group if k in info]
        if not rows:
            continue
        col_w = []
        for level in range(6):
            tiles = [info[k]["tiles"][level] for k in rows]
            half = max(max(t["ox"], t["w"] - t["ox"]) for t in tiles)
            col_w.append(max(280, int(math.ceil(half)) * 2 + 18))
        label_w, head_h, col_head, text_h = 190, 118, 52, 100
        extent = []
        for key in rows:
            tiles = info[key]["tiles"]
            extent.append((int(math.ceil(max(t["oy"] for t in tiles))), int(math.ceil(max(t["h"] - t["oy"] for t in tiles)))))
        width = label_w + sum(col_w) + 20
        height = head_h + col_head + sum(a + b + text_h for a, b in extent) + 16
        sheet = Image.new("RGBA", (width, height), PAPER)
        draw = ImageDraw.Draw(sheet)
        draw.text((24, 16), f"SEVİYELER  —  {part}", font=font(48, True), fill=INK)
        draw.text((26, 76), "Soldan sağa 1–6. seviye, aynı ölçekte. 6. ve 7. seviyede saray. Taslaktır, oyuna eklenmedi.",
                  font=font(24), fill=INK)
        x = label_w
        for level, w in enumerate(col_w):
            draw.text((x + w / 2, head_h + 8), f"{level + 1}. seviye", font=font(30, True), fill=INK, anchor="ma")
            x += w
        y = head_h + col_head
        for key, (above, below) in zip(rows, extent):
            row_h = above + below + text_h
            draw.rounded_rectangle((10, y + 4, width - 10, y + row_h - 4), radius=18, fill=CARD)
            draw.rounded_rectangle((10, y + 4, 24, y + row_h - 4), radius=7, fill=colours[key])
            draw.text((34, y + row_h / 2), names[key], font=font(32, True), fill=INK, anchor="lm")
            base = y + 8 + above
            x = label_w
            for level, w in enumerate(col_w):
                tile = info[key]["tiles"][level]
                img = Image.open(tile["file"]).convert("RGBA")
                sheet.alpha_composite(img, (int(round(x + w / 2 - tile["ox"])), int(round(base - tile["oy"]))))
                stage, about = LEVELS[key][level]
                ty = base + below + 4
                draw.text((x + w / 2, ty), stage, font=font(24, True), fill=INK, anchor="ma")
                ty += 31
                for line in wrap(about, font(19), w - 20):
                    draw.text((x + w / 2, ty), line, font=font(19), fill=INK, anchor="ma")
                    ty += 24
                x += w
            y += row_h
        path = os.path.join(OUT, f"{n}_seviyeler_{'dogu' if n == 6 else 'bati_kuzey'}.png")
        sheet.convert("RGB").save(path, optimize=True)
        print("[levels]", path, sheet.size)


def main():
    in_blender = "bpy" in sys.modules
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ([] if in_blender else sys.argv[1:])

    def option(name, default):
        return args[args.index(name) + 1] if name in args else default

    folder = option("--tiles", os.path.join(tempfile.gettempdir(), "empire_levels"))
    keys = [k for g in GROUPS for k in g]
    wanted = option("--only", ",".join(keys)).split(",")
    if in_blender:
        draw_tiles(folder, wanted)
        return
    if "--sheets-only" not in args:
        subprocess.run([BLENDER, "--background", "--factory-startup", "--python-exit-code", "1", "--python",
                        os.path.abspath(__file__), "--", "--tiles", folder, "--only", ",".join(wanted)], check=True)
    compose(folder)


main()
