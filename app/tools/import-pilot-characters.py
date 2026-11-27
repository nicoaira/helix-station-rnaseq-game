"""Pack the local art pilot's character layers into editable game palette data.

Usage: python3 -I app/tools/import-pilot-characters.py PATH_TO_ART_PILOT
Requires Pillow and the pilot's lookbuild.py. No network access is used.
"""
import base64
import json
import runpy
import sys
from itertools import groupby
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image

CELL = 40
FEET = 39
PILOT = Path(sys.argv[1]).resolve()
DOLL = PILOT / "paper-doll"
BASE = DOLL / "baseG"
RIG = DOLL / "carry-hem-fix/rig"
OUTPUT = Path(__file__).resolve().parents[1] / "packages/client/src/game/gfx/pilotCharacters.data.ts"

HEADS = {
    "short": BASE / "layer-hair-short.png",
    "bob": BASE / "layer-hair-dome-bob.png",
    "bun": BASE / "layer-hair-bun.png",
    "curly": BASE / "layer-hair-dome-curly.png",
    "buzz": BASE / "layer-hair-buzz.png",
    "spiky": BASE / "layer-hair-spiky.png",
    "long": DOLL / "hair-batch2/layers/layer-long-hair.png",
    "ponytail": DOLL / "hair-batch2/layers/layer-ponytail.png",
    "hijab": DOLL / "hair-batch2/layers/layer-headscarf.png",
    **{name: DOLL / f"hair-batch3-final/layers/layer-{name}.png" for name in ("crown-braid", "high-puff", "undercut")},
    **{name: DOLL / f"hats-final/layers/layer-{name}.png" for name in ("baseball-cap", "knit-beanie", "scrub-cap")},
}
NPCS = ("vega", "liga", "phred", "archivist", "salma", "cutter", "nav")
VIEWS = {"down": "south", "left": "west", "right": "east", "up": "north"}

# The keyed art's brow, lip, jaw and hand shadow inks fall below the pilot's
# skin classifier. Tag these sampled colours as skin, separately from the
# black contour and eye ink. Head layers also include red ear/face shadows;
# keep the brown hat trim and gold ponytail tie in their own colours.
RIG_SKIN_DETAILS = {(139, 35, 36), (134, 52, 44), (142, 51, 47), (151, 61, 54), (159, 78, 66)}
HEAD_SKIN_DETAILS = RIG_SKIN_DETAILS | {
    (79, 52, 57), (110, 49, 40), (123, 35, 36), (126, 57, 55), (128, 37, 36), (153, 74, 62),
}


def open_png(path):
    with Image.open(path, formats=["PNG"]) as image:
        return image.convert("RGBA")


def pack(image, classify):
    palette = {}
    indices = bytearray()
    for y in range(image.height):
        for x in range(image.width):
            rgba = image.getpixel((x, y))
            if not rgba[3]:
                indices.append(0)
                continue
            if rgba[3] != 255:
                raise ValueError(f"Non-opaque art pixel at {(x, y)}")
            color = "#%02x%02x%02x" % rgba[:3]
            key = (color, classify(rgba, x, y))
            indices.append(palette.setdefault(key, len(palette) + 1))
    runs = bytearray()
    for index, run in groupby(indices):
        length = sum(1 for _ in run)
        while length:
            count = min(length, 255)
            runs.extend((count, index))
            length -= count
    return {"palette": list(palette), "runs": base64.b64encode(runs).decode("ascii")}


def fixed(_rgba, _x, _y):
    return "fixed"


def material(rgba, x, y, rig_material, doll):
    if rgba[:3] in RIG_SKIN_DETAILS:
        return "skin-detail"
    if rig_material in ("skin", "coat"):
        return rig_material
    if rig_material == "outline":
        return "fixed"
    _hue, light, _sat = doll.hls(rgba)
    if y >= 37:
        return "shoes" if light > 0.16 else "fixed"
    if y >= 31 and rig_material in ("suit", "trousers", "shoes", "other"):
        return "pants" if light > 0.16 else "fixed"
    return "fixed"


def scrub_material(rgba, x, y, rig_material, doll):
    if rgba[:3] in RIG_SKIN_DETAILS or rig_material in ("skin", "outline") or y >= 32:
        return material(rgba, x, y, rig_material, doll)
    # The undressed rig already includes a simple short top. The neutral
    # shirt pixels, including those on the raised arms, become scrub fabric.
    return "coat" if y >= 22 or rig_material == "shirt" else "fixed"


def head_material(rgba, doll, skin):
    tagged = doll.material(rgba, "hair", skin)
    return "skin-detail" if tagged == "feature" and rgba[:3] in HEAD_SKIN_DETAILS else tagged


def packed_view(image, offset):
    x, y = offset
    return image.crop((x, y, x + CELL, y + CELL))


def imported_npc(path):
    image = open_png(path)
    art = image.crop(image.getbbox())
    if art.width > CELL or art.height > FEET:
        raise ValueError(f"NPC cannot fit in a character cell: {path}")
    frame = Image.new("RGBA", (CELL, CELL))
    frame.paste(art, ((CELL - art.width) // 2, FEET - art.height))
    return pack(frame, fixed)


def load_rig():
    # Reuse the pilot's body and material preparation, including the corrected
    # side shoulder, hand protection and carry hem. It writes previews to temp.
    script = PILOT / "tools/lookbuild.py"
    with TemporaryDirectory() as scratch:
        sys.argv = [str(script), str(RIG), str(BASE), str(HEADS["short"]), "#e8b896", "#4a3226", "#f2efe6", scratch, "export", "--keep-raised-hands"]
        return runpy.run_path(str(script), run_name="__main__")


def main():
    rig = load_rig()
    doll = rig["D"]
    skin = rig["skin"]
    packed_head = {name: open_png(path) for name, path in HEADS.items()}
    packed_arm = open_png(BASE / "layer-carry-arm-pl.png")
    packed_eyes = {name: open_png(DOLL / f"eyewear-approved/layers/layer-{name}.png") for name in ("round-wire", "aviator")}
    packed_beards = {
        f"{style}-{color}": open_png(DOLL / f"facial-hair-mouth-fit/layers/layer-{style}-{color}.png")
        for style in ("short-beard", "long-beard") for color in ("charcoal", "auburn", "silver")
    }
    atlas = {}
    for direction, view in VIEWS.items():
        offset = rig["PACK"][view]
        row = rig["meta"]["rows"].index(view)
        frames = []
        for column, pose in enumerate(rig["meta"]["columns"]):
            x0, y0 = column * CELL, row * CELL
            rect = (x0, y0, x0 + CELL, y0 + CELL)
            metadata = rig["meta"]["frames"][f"{view}/{pose}"]
            frames.append({
                "offset": metadata["head_offset"],
                "raiseHands": pose.startswith("carry") and view in ("south", "north"),
                "arm": metadata.get("arm", False),
                "coat": pack(rig["source"].crop(rect), lambda c, x, y: material(c, x, y, rig["materials"][x + x0, y + y0], doll)),
                "scrubs": pack(rig["base"].crop(rect), lambda c, x, y: scrub_material(c, x, y, doll.material(c, "base", skin), doll)),
            })
        atlas[direction] = {
            "frames": frames,
            "arm": pack(packed_view(packed_arm, offset), lambda c, _x, _y: doll.material(c, "arm", skin)),
            "heads": {n: pack(packed_view(im, offset), lambda c, _x, _y: head_material(c, doll, skin)) for n, im in packed_head.items()},
            "eyes": {n: pack(packed_view(im, offset), fixed) for n, im in packed_eyes.items()},
            "beards": {n: pack(packed_view(im, offset), fixed) for n, im in packed_beards.items()},
        }
    npcs = {name: {direction: imported_npc(PILOT / f"npc-pixellab-cast/{name}/{view}.png") for direction, view in VIEWS.items()} for name in NPCS}
    # Keep each layer on its own line so a regenerated sprite is line-local in a diff.
    lines = ["// Generated by app/tools/import-pilot-characters.py from the art pilot.", "// Rows retain their 40×40 cell coordinates. Runs are (length, palette index) bytes.", "export const PILOT_SKIN_MEAN = " + str(rig["means"]["skin"]) + ";", "export const PILOT_COAT_MEAN = " + str(rig["means"]["coat"]) + ";", "export const PILOT_PLAYER_DATA = {"]
    for direction, data in atlas.items():
        lines.append(f"  {direction}: {{")
        lines.append("    frames: [")
        lines.extend(f"      {json.dumps(frame, separators=(',', ':'))}," for frame in data["frames"])
        lines.append("    ],")
        lines.append(f"    arm: {json.dumps(data['arm'], separators=(',', ':'))},")
        for group in ("heads", "eyes", "beards"):
            lines.append(f"    {group}: {{")
            lines.extend(f"      {json.dumps(name)}: {json.dumps(art, separators=(',', ':'))}," for name, art in data[group].items())
            lines.append("    },")
        lines.append("  },")
    lines.extend(("};", "", "export const PILOT_NPC_DATA = {"))
    for name, art in npcs.items():
        lines.append(f"  {name}: {{")
        lines.extend(f"    {direction}: {json.dumps(frame, separators=(',', ':'))}," for direction, frame in art.items())
        lines.append("  },")
    lines.extend(("};", ""))
    OUTPUT.write_text("\n".join(lines), encoding="utf-8")
    print(f"Packed {len(atlas)} player directions and {len(npcs)} NPCs into {OUTPUT.name}")


if __name__ == "__main__":
    main()
