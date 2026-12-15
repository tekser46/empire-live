# makes launcher/simge.ico from the brand logo (optional: the program builds without an icon)
import os, sys
try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit(0)
here = os.path.dirname(os.path.abspath(__file__))
logo = Image.open(os.path.join(here, '..', 'assets', 'brand', 'logo.webp')).convert('RGBA')
side = 256
canvas = Image.new('RGBA', (side, side), (0, 0, 0, 0))
fit = ImageOps.contain(logo, (side, side))
canvas.paste(fit, ((side - fit.width) // 2, (side - fit.height) // 2), fit)
canvas.save(os.path.join(here, 'simge.ico'), sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
print('simge.ico')
