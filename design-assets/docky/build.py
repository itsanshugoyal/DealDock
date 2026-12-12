# Builds Docky's rig images from the source art in design-assets/docky/source/.
#
#   python design-assets/docky/build.py OUT_DIR             # build into OUT_DIR to inspect
#   python design-assets/docky/build.py public/docky        # build straight into the site
#   python design-assets/docky/build.py --map SHEET.png MAP.webp   # number the parts on a sheet, to pick new ones
#
# Writes, at the sizes the site ships:
#   docky.webp        480w  the whole character, original face (poster, OG image, static uses)
#   docky-sm.webp     128w  small avatar
#   docky-xs.webp      64w  tiny avatar (inbox and phone mock-ups)
#   docky-body.webp   600w  front pose with the face screen wiped clean; the component draws faces on it
#   docky-wave.webp   600w  the wave pose, swapped in while Docky waves
#   face-*.webp             eye, arc, mouth-open, mouth-small, blush, cut from the parts sheet
#   rig.json                where the eyes and mouth sit and how big each part is, in the component's 440x510 space
#
# Every number in rig.json is copied into src/components/docky/docky.tsx (L, R, EY, MX, MY, P and the wave <image>).
# Needs numpy, Pillow (with WebP) and scipy: pip install -r design-assets/docky/requirements.txt
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

SRC = Path(__file__).parent / "source"

if len(sys.argv) > 1 and sys.argv[1] == "--map":
    # python build.py --map SHEET.png MAP.webp : number every part on a sheet the way part(idx) below sees it
    from PIL import ImageDraw, ImageFont
    sheet = Image.open(sys.argv[2]).convert("RGBA")
    a = np.asarray(sheet).astype(np.float32); a[..., 3] = np.clip(a[..., 3] / 245 * 255, 0, 255)
    lab, n = nd.label(a[..., 3] > 30)
    bg = Image.new("RGBA", sheet.size, (251, 248, 242, 255)); bg.alpha_composite(sheet); d = ImageDraw.Draw(bg)
    for i, sl in enumerate(nd.find_objects(lab), 1):
        if (lab[sl] == i).sum() < 400: continue   # specks
        d.rectangle([sl[1].start, sl[0].start, sl[1].stop, sl[0].stop], outline=(59, 130, 246), width=5)
        d.text((sl[1].start + 6, sl[0].start + 2), str(i), fill=(225, 29, 72), font=ImageFont.load_default(size=44))
    bg.convert("RGB").save(sys.argv[3], quality=84); print("parts:", n, "->", sys.argv[3]); sys.exit()

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "docky-build")
OUT.mkdir(parents=True, exist_ok=True)
S = 936 / 1788          # source px -> 2x canvas px (fits the character 936px tall, top at y=50)
FLOOR = 986             # feet rest here on the 2x canvas (880x1020 = 2x the component's 440x510)


def load(name):
    a = np.asarray(Image.open(SRC / name).convert("RGBA")).astype(np.float32)
    a[..., 3] = np.clip(a[..., 3] / 245 * 255, 0, 255)   # the exports are ~98% opaque inside; make them solid
    return a


def bbox(mask):
    ys, xs = np.nonzero(mask); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def scaled(a, box):
    im = Image.fromarray(a.astype(np.uint8), "RGBA").crop(box)
    return im.resize((round(im.width * S), round(im.height * S)), Image.LANCZOS)


def ship(im, name, width, quality=82):
    """Save at the width the site ships (the component sizes the image itself, so only the file shrinks)."""
    if width and im.width != width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(OUT / name, quality=quality, alpha_quality=90, method=6)


# ---------- front pose: full (poster) and face-wiped body ----------
f = load("Docky_Front_Pose_HD.png")
front = scaled(f, bbox(f[..., 3] > 20))
can = Image.new("RGBA", (880, 1020)); can.alpha_composite(front, (432 - front.width // 2, FLOOR - front.height))
ship(can, "docky.webp", 480)
ship(can, "docky-sm.webp", 128)
ship(can, "docky-xs.webp", 64, quality=85)

c = np.asarray(can).astype(np.float32); rgb, al = c[..., :3], c[..., 3]
h, w = al.shape; ys, xs = np.mgrid[0:h, 0:w]

# features: the dark eye and mouth blobs inside the face screen
dark = (rgb.max(2) < 90) & (al > 200) & (ys > 330) & (ys < 560) & (xs > 250) & (xs < 640)
lab, n = nd.label(dark)
blobs = sorted([(sl, (lab[sl] == i + 1).sum()) for i, sl in enumerate(nd.find_objects(lab))], key=lambda t: -t[1])[:3]
eyes = sorted([b for b in blobs if b[0][0].stop - b[0][0].start > 80], key=lambda t: t[0][1].start)
mouth = [b for b in blobs if b not in eyes][0][0]
E = [((sl[1].start + sl[1].stop) / 2, (sl[0].start + sl[0].stop) / 2) for sl, _ in eyes]
eye_h = np.mean([sl[0].stop - sl[0].start for sl, _ in eyes])
M = ((mouth[1].start + mouth[1].stop) / 2, mouth[0].start)
assert len(E) == 2, "expected two eyes in the front pose's face screen"

# wipe the screen: fit a smooth colour model to the cream, flag what differs (features + their soft shadows), refit
cx = (E[0][0] + E[1][0]) / 2; cy = E[0][1] + 30
inner = (np.abs(xs - cx) / 215) ** 4 + (np.abs(ys - cy) / 150) ** 4 <= 1
X, Y = xs.ravel() / w, ys.ravel() / h
B = np.stack([np.ones_like(X), X, Y, X * X, Y * Y, X * Y, X ** 3, Y ** 3, X * X * Y, X * Y * Y], 1)
fit = inner & (rgb[..., 0] > 205) & (rgb[..., 1] > 160) & (rgb[..., 2] > 120)
for _ in range(4):
    coef, *_ = np.linalg.lstsq(B[fit.ravel()], rgb[fit], rcond=None)
    model = (B @ coef).reshape(h, w, 3)
    feat = inner & (np.abs(rgb - model).max(2) > 6)
    feat = nd.binary_dilation(feat, iterations=6)
    fit = inner & ~feat
paint = (np.abs(xs - cx) / 175) ** 4 + (np.abs(ys - (cy + 8)) / 118) ** 4 <= 1
soft = nd.gaussian_filter(paint.astype(np.float32), 10)[..., None]
clean = rgb * (1 - soft) + model * soft
ship(Image.fromarray(np.dstack([clean, al]).clip(0, 255).astype(np.uint8), "RGBA"), "docky-body.webp", 600)

# ---------- wave pose, same scale, feet on the same floor ----------
v = load("Docky_Wave_Pose_HD.png")
wave = scaled(v, bbox(v[..., 3] > 20))
wa = np.asarray(wave)[..., 3]
feet = np.nonzero(wa[-40:].max(0) > 20)[0]; vfeet = (feet.min() + feet.max()) / 2
fa = np.asarray(can)[..., 3]; ff = np.nonzero(fa[FLOOR - 40:FLOOR].max(0) > 20)[0]; ffeet = (ff.min() + ff.max()) / 2
wx, wy = ffeet - vfeet, FLOOR - wave.height
ship(wave, "docky-wave.webp", 600)

# ---------- face parts from the sheet, scaled so the open eye matches the pose's eye ----------
p = load("Docky_Layers_Parts_HD.png")
lab, n = nd.label(p[..., 3] > 30)
objs = nd.find_objects(lab)


def part(idx):
    sl = objs[idx - 1]
    a = p[sl].copy(); a[..., 3] *= (lab[sl] == idx)
    return a


eye = part(2)
edark = bbox((eye[..., :3].max(2) < 90) & (eye[..., 3] > 200))
k = eye_h / (edark[3] - edark[1])
meta = {"eyes": [[round(x / 2, 1), round(y / 2, 1)] for x, y in E], "mouth": [round(M[0] / 2, 1), round(M[1] / 2, 1)],
        "wave": [round(wx / 2, 1), round(wy / 2, 1), round(wave.width / 2, 1), round(wave.height / 2, 1)], "parts": {}}
# blob numbers on the HD parts sheet (scipy labels, top-to-bottom then left-to-right): see README "Parts sheet map"
for name, idx in {"eye": 2, "arc": 5, "mouth-open": 11, "mouth-small": 16, "blush": 19}.items():
    im = Image.fromarray(part(idx).clip(0, 255).astype(np.uint8), "RGBA")
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(OUT / f"face-{name}.webp", quality=92, method=6)
    meta["parts"][name] = [round(im.width / 2, 1), round(im.height / 2, 1)]
json.dump(meta, open(OUT / "rig.json", "w"), indent=1)
print(json.dumps(meta))
