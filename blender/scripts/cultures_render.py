"""Preview sheets for cultures.py (the drawings in docs/tasarim/; the game models are built by build_all.py).

  python blender/scripts/cultures_render.py [--tiles DIR] [--only turk,rus] [--sheets-only]

Runs Blender headless to draw every model with one orthographic camera per kind of picture (so sizes
compare), then lays the tiles out with Pillow into docs/tasarim/.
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

# pixels per game unit, elevation, azimuth
VIEWS = {
    "palace": (84, 27, 24),
    "castle_same": (84, 27, 24),
    "castle": (205, 30, 28),
    "foot": (370, 14, 18),
    "archer": (370, 14, 18),
    "horse": (370, 14, -48),
}
MARGIN = 6

GROUPS = (("turk", "kurdistan", "iran", "irak", "arap"), ("rus", "lehistan", "alman", "fransa", "ingiliz"))

ABOUT = {
    "turk": "Selçuklu taş kapısı, turkuaz çini, kurşun kubbeler, Adalet Kulesi, Çinili Köşk",
    "kurdistan": "Höyük kalesi, sarı-kızıl kesme taş, yeşil kubbe, ahşap cumbalı kule",
    "iran": "Kerpiç iç kale ve rüzgâr kulesi; sütunlu talar, turkuaz soğan kubbe",
    "irak": "Yuvarlak şehir ve sarmal kule; tuğla eyvan, yeşil kubbe",
    "arap": "Kare çöl kasrı, at nalı kemer, altın kubbe, kare Şam kuleleri",
    "rus": "Kızıl kremlin, çatal mazgal, yeşil çadır çatı, boyalı soğan kubbeler",
    "lehistan": "Kırmızı tuğla, beyaz attika alınlığı, bakır barok külahlar, revaklar",
    "alman": "Kaya üstü burg, ahşap çatma ev, ince beyaz sivri kuleler",
    "fransa": "Hendekli şato, sivri arduvaz külahlar, baca ve çatı pencereleri",
    "ingiliz": "Dört kuleli beyaz donjon; yuvarlak kule, gotik salon, saat kulesi",
}

TROOPS = {
    "turk": ("Yeniçeri börkü, kilij, yuvarlak kalkan", "Sarık, kısa kıvrık yay", "Sipahi: sivri miğfer, tuğlu mızrak"),
    "kurdistan": ("Poşu, şalvar, kuşakta hançer", "Yelek, uzun dağ yayı", "Siyah at, püsküllü örtü"),
    "iran": ("Kızıl Safevî başlığı, şemşir", "Çizgili sarık, sorguç, uzun kaftan", "Zırhlı at, çift sorguçlu miğfer"),
    "irak": ("Uzun külah, gürz, yıldızlı kalkan", "İri yuvarlak sarık, pelerin", "Beyaz Arap atı, sarıklı miğfer"),
    "arap": ("Miğfer üstü sarık, düz kılıç", "Kefiye ve agel, uzun entari", "Hecin süvarisi (deve)"),
    "rus": ("Strelets: kürklü börk, ay balta", "Yuvarlak kürk kalpak", "Bogatır: sivri miğfer, damla kalkan"),
    "lehistan": ("Dört köşe kalpak, karabela", "Uzun kürk kalpak, tüy", "Kanatlı hüsar"),
    "alman": ("Tüylü bere, çift el kılıcı", "Arbalet, enseli miğfer", "Boynuzlu tolga şövalyesi"),
    "fransa": ("Sivri siperli miğfer, zambak kalkan", "Arbalet ve boy kalkanı", "Tüylü miğfer, zambaklı at örtüsü"),
    "ingiliz": ("Geniş siperli demir şapka, kancalı mızrak", "Boyundan uzun yay, kukuleta", "Düz tepeli tolga, kırmızı haç"),
}


# =========================================================================
# inside Blender: one transparent tile per model
# =========================================================================

def draw_tiles(folder, wanted):
    import bpy
    from mathutils import Vector

    sys.path.insert(0, HERE)
    import cultures
    import props
    from common import Builder, clear_scene, col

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

    def shoot(scene, cam, obj, view, path):
        ppu, elevation, azimuth = VIEWS[view]
        e, a = math.radians(elevation), math.radians(azimuth)
        right = Vector((math.cos(a), math.sin(a), 0))
        up = Vector((-math.sin(e) * math.sin(a), math.sin(e) * math.cos(a), math.cos(e)))
        back = Vector((math.cos(e) * math.sin(a), -math.cos(e) * math.cos(a), math.sin(e)))
        us = [v.co.dot(right) for v in obj.data.vertices]
        vs = [v.co.dot(up) for v in obj.data.vertices]
        umin, umax, vmin, vmax = min(us), max(us), min(vs), max(vs)
        w = int(math.ceil((umax - umin) * ppu)) + MARGIN * 2
        h = int(math.ceil((vmax - vmin) * ppu)) + MARGIN * 2
        uc, vc = umin + (w / 2 - MARGIN) / ppu, vmax - (h / 2 - MARGIN) / ppu
        cam.location = right * uc + up * vc + back * 80
        cam.rotation_euler = (math.radians(90 - elevation), 0, a)
        cam.data.ortho_scale = w / ppu
        scene.render.resolution_x, scene.render.resolution_y = w, h
        scene.render.filepath = path
        for other in scene.objects:
            if other.type == "MESH":
                other.hide_render = other is not obj
        bpy.ops.render.render(write_still=True)
        # where the model's ground origin lands in the tile
        return {"file": path, "w": w, "h": h, "ox": MARGIN - umin * ppu, "oy": MARGIN + vmax * ppu}

    for index, key in enumerate(cultures.CULTURES):
        if key not in wanted:
            continue
        _, colour, palace, castle, foot, archer, horse, rise = cultures.CULTURES[key]
        clear_scene()
        props.CLOTH = col(colour)  # the body the game tints in the state's colour
        models = {}
        for name, build, make in (("palace", palace, Builder), ("castle", castle, cultures.Frontier)):
            b = make(11 + index)
            build(b)
            models[name] = b.finalize(f"{key}_{name}")
        for name, kit, lift in (("foot", foot, 0.0), ("archer", archer, 0.0), ("horse", horse, rise)):
            b = cultures.Figure(11 + index)
            with b.at(0, lift, 0):
                props.c_tunic(b)
            kit(b)
            models[name] = b.finalize(f"{key}_{name}", ao_strength=0.4)
        scene, cam = rig()
        # one side of each face only, as the game draws them, so a wrong face shows here
        for mat in bpy.data.materials:
            mat.use_backface_culling = True
        info = {"tris": {}, "tiles": {}}
        for name, obj in models.items():
            obj.data.calc_loop_triangles()
            info["tris"][name] = len(obj.data.loop_triangles)
            views = (name,) if name != "castle" else ("castle", "castle_same")
            for view in views:
                model = "castle" if view == "castle_same" else name
                info["tiles"][view] = shoot(scene, cam, models[model], view, os.path.join(folder, f"{key}_{view}.png"))
        with open(os.path.join(folder, f"{key}.json"), "w", encoding="utf-8") as f:
            json.dump(info, f)
        print(f"[cultures] {key} {info['tris']}")


# =========================================================================
# outside Blender: the labelled sheets
# =========================================================================

def compose(folder, keys):
    from PIL import Image, ImageDraw, ImageFilter, ImageFont

    sys.path.insert(0, HERE)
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

    def centred(draw, cx, y, text, f, width, fill=INK):
        for line in wrap(text, f, width):
            draw.text((cx, y), line, font=f, fill=fill, anchor="ma")
            y += int(f.size * 1.25)
        return y

    def place(sheet, tile, cx, base, shadow=0.0):
        img = Image.open(tile["file"]).convert("RGBA")
        if shadow:
            w, h = int(shadow * 2), int(shadow * 0.62)
            blot = Image.new("RGBA", (w + 24, h + 24), (0, 0, 0, 0))
            ImageDraw.Draw(blot).ellipse((12, 12, 12 + w, 12 + h), fill=(20, 32, 46, 90))
            blot = blot.filter(ImageFilter.GaussianBlur(6))
            sheet.alpha_composite(blot, (int(cx - blot.width / 2), int(base - blot.height / 2)))
        sheet.alpha_composite(img, (int(round(cx - tile["ox"])), int(round(base - tile["oy"]))))

    def extents(tiles):
        above = max(t["oy"] for t in tiles)
        below = max(t["h"] - t["oy"] for t in tiles)
        half = max(max(t["ox"], t["w"] - t["ox"]) for t in tiles)
        return int(math.ceil(above)), int(math.ceil(below)), int(math.ceil(half))

    def grid(title, note, cols, rows, path, label_w=130, shadow=None, min_col=0, captions=None, about=True):
        """cols: culture ids; rows: (label, view)."""
        row_ext = [extents([info[k]["tiles"][view] for k in cols]) for _, view in rows]
        col_w = max(min_col, max(e[2] for e in row_ext) * 2 + 24)
        head_h, col_head = 118, 128 if about else 70
        cap_h = 66 if captions else 14
        row_h = [a + b + cap_h + 16 for a, b, _ in row_ext]
        width = label_w + col_w * len(cols) + 20
        height = head_h + col_head + sum(row_h) + 16
        sheet = Image.new("RGBA", (width, height), PAPER)
        draw = ImageDraw.Draw(sheet)
        draw.text((24, 16), title, font=font(48, True), fill=INK)
        draw.text((26, 76), note, font=font(24), fill=INK)
        for i, key in enumerate(cols):
            x = label_w + i * col_w
            draw.rounded_rectangle((x + 4, head_h, x + col_w - 4, height - 10), radius=16, fill=CARD)
            draw.rounded_rectangle((x + 4, head_h, x + col_w - 4, head_h + 10), radius=5, fill=colours[key])
            draw.text((x + col_w / 2, head_h + 18), names[key], font=font(34, True), fill=INK, anchor="ma")
            # the notes are about the buildings
            if about:
                centred(draw, x + col_w / 2, head_h + 66, ABOUT[key], font(19), col_w - 28)
        y = head_h + col_head
        for r, (label, view) in enumerate(rows):
            above, below, _ = row_ext[r]
            base = y + 8 + above
            if r:
                draw.line((12, y, width - 14, y), fill="#7f95a9", width=2)
            draw.text((label_w / 2 + 6, y + row_h[r] / 2), label, font=font(28, True), fill=INK, anchor="mm")
            for i, key in enumerate(cols):
                cx = label_w + i * col_w + col_w / 2
                place(sheet, info[key]["tiles"][view], cx, base, shadow[r] if shadow else 0.0)
                if captions:
                    centred(draw, cx, base + below + 6, captions(key, r), font(19), col_w - 24)
            y += row_h[r]
        sheet.convert("RGB").save(path, optimize=True)
        print("[cultures]", path, sheet.size)

    os.makedirs(OUT, exist_ok=True)
    for n, (group, part) in enumerate(zip(GROUPS, ("Doğu", "Batı ve Kuzey")), 1):
        cols = [k for k in group if k in info]
        if not cols:
            continue
        grid(f"SARAY ve KALE  —  {part}", "Aynı kamera, aynı ölçek: üstte saray, altta aynı halkın kalesi. Taslaktır, oyuna eklenmedi.",
             cols, (("Saray", "palace"), ("Kale", "castle_same")),
             os.path.join(OUT, f"{n}_saray_kale_{'dogu' if n == 1 else 'bati_kuzey'}.png"))
        grid(f"ASKERLER  —  {part}", "Aynı ölçek. Gövde oyundaki gibi devlet rengine boyanır; başlık, kalkan ve silah halka özgüdür.",
             cols, (("Piyade", "foot"), ("Okçu", "archer"), ("Atlı", "horse")),
             os.path.join(OUT, f"{n + 3}_askerler_{'dogu' if n == 1 else 'bati_kuzey'}.png"), shadow=(62, 62, 105),
             min_col=380, captions=lambda key, r: TROOPS[key][r], about=False)

    # all castles closer up, two rows
    have = [k for g in GROUPS for k in g if k in info]
    if have:
        tiles = [info[k]["tiles"]["castle"] for k in have]
        above, below, half = extents(tiles)
        col_w = half * 2 + 30
        per_row = min(5, len(have))
        rows = (len(have) + per_row - 1) // per_row
        row_h = above + below + 74
        sheet = Image.new("RGBA", (col_w * per_row + 24, 118 + row_h * rows + 10), PAPER)
        draw = ImageDraw.Draw(sheet)
        draw.text((24, 16), "KALELER  —  yakından", font=font(48, True), fill=INK)
        draw.text((26, 76), "On kale aynı ölçekte; taban alanı haritadaki sınır kalesiyle aynı.", font=font(24), fill=INK)
        for i, key in enumerate(have):
            x, y = 12 + (i % per_row) * col_w, 118 + (i // per_row) * row_h
            draw.rounded_rectangle((x + 4, y + 4, x + col_w - 4, y + row_h - 4), radius=16, fill=CARD)
            draw.rounded_rectangle((x + 4, y + 4, x + col_w - 4, y + 14), radius=5, fill=colours[key])
            draw.text((x + col_w / 2, y + 22), names[key], font=font(34, True), fill=INK, anchor="ma")
            place(sheet, info[key]["tiles"]["castle"], x + col_w / 2, y + 68 + above)
        sheet.convert("RGB").save(os.path.join(OUT, "3_kaleler.png"), optimize=True)
        print("[cultures] 3_kaleler.png", sheet.size)


def main():
    in_blender = "bpy" in sys.modules
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ([] if in_blender else sys.argv[1:])

    def option(name, default):
        return args[args.index(name) + 1] if name in args else default

    folder = option("--tiles", os.path.join(tempfile.gettempdir(), "empire_cultures"))
    keys = [k for g in GROUPS for k in g]
    wanted = option("--only", ",".join(keys)).split(",")
    if in_blender:
        draw_tiles(folder, wanted)
        return
    if "--sheets-only" not in args:
        subprocess.run([BLENDER, "--background", "--factory-startup", "--python-exit-code", "1", "--python",
                        os.path.abspath(__file__), "--", "--tiles", folder, "--only", ",".join(wanted)], check=True)
    compose(folder, keys)


main()
