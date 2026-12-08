"""Splits the Play box photo into layers for the living sky (project_specs.md "Living sky + sun shadows on the Play box").

Usage:  python -I scripts/make-play-sky-layers.py mobile/assets/images/fairway-green.jpg mobile/assets/images
Writes (same size as the photo, so they line up exactly):
  fairway-ground.webp     fairway, clubhouse, palm trunks below the roofline - sky, mountains and palm tops see-through
  fairway-palms.webp      palm trunks + crowns above the roofline (they sway in the wind)
  fairway-mountains.webp  just the far mountains - everything else see-through
Sky = blue-ish or cloud-white pixels above the horizon. Mountains = a hand-traced outline on this photo.
"""
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src, out_dir = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
a = np.asarray(im).astype(np.float32)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
h, w = r.shape
bright = (r + g + b) / 3
spread = a.max(axis=2) - a.min(axis=2)

blueish = (b > r + 8) & (b > g - 5) & (bright > 90)
cloud = (bright > 150) & (np.abs(r - b) < 45) & (g < r + 25)
sky_like = blueish | cloud
rows = sky_like.mean(axis=1)
horizon = next((y for y in range(int(h * 0.15), h) if rows[y] < 0.05), h)
sky_like[horizon:, :] = False

# Mountains: traced by hand on this photo (the clouds wrap the peaks, so colour alone can't find them). Points are in a
# 1200 x 928 photo and scaled to the real size. Only the sky-looking pixels inside the outline count (palms stay ground).
MOUNTAIN_OUTLINE = [(0, 258), (60, 262), (130, 255), (200, 262), (260, 255), (320, 258), (360, 270), (410, 290), (460, 302),
                    (500, 310), (540, 330), (560, 345), (560, 372), (0, 372)]
outline = Image.new("L", (w, h), 0)
ImageDraw.Draw(outline).polygon([(x * w / 1200, y * h / 928) for x, y in MOUNTAIN_OUTLINE], fill=255)
mountain = (np.asarray(outline.filter(ImageFilter.GaussianBlur(2))) > 127) & sky_like


def soft(mask, median=5, blur=1.2):
    m = Image.fromarray((mask * 255).astype(np.uint8))
    return m.filter(ImageFilter.MedianFilter(median)).filter(ImageFilter.GaussianBlur(blur))


ground_alpha = 255 - np.asarray(soft(sky_like))

# Palms: everything solid above the clubhouse roofline (y 298 on a 928-tall photo) is palm trunks / crowns. They go on
# their own layer so they can sway in the wind; the ground layer keeps everything below that line.
PALM_CUT = int(298 * h / 928)
cut = np.zeros((h, w), dtype=np.float32)
cut[:PALM_CUT, :] = 1.0
# A 3-row soft blend at the cut so the trunks join without a seam.
for i in range(3):
    if PALM_CUT + i < h:
        cut[PALM_CUT + i, :] = 1 - (i + 1) / 4
palm_alpha = ground_alpha * cut
ground_alpha = ground_alpha * (1 - cut)
mountain_alpha = np.asarray(soft(mountain, 7, 1.5))

ground = im.convert("RGBA")
ground.putalpha(Image.fromarray(ground_alpha.astype(np.uint8)))
ground.save(f"{out_dir}/fairway-ground.webp", quality=82, method=6)

palms = im.convert("RGBA")
palms.putalpha(Image.fromarray(palm_alpha.astype(np.uint8)))
palms.save(f"{out_dir}/fairway-palms.webp", quality=82, method=6)

mountains = im.convert("RGBA")
mountains.putalpha(Image.fromarray(mountain_alpha.astype(np.uint8)))
mountains.save(f"{out_dir}/fairway-mountains.webp", quality=80, method=6)

print(f"horizon row {horizon} of {h}; palm cut row {PALM_CUT}; mountain pixels {int(mountain.sum())}")
