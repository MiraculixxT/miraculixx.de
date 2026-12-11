#!/usr/bin/env python3
"""Builds the Block Match data: icon atlas, EN/DE names for the frontend and the id list for miraculixx-api.

Sources: rendered 32px inventory icons from the npm package minecraft-textures (GPL-3, versions follow Minecraft),
the block list (blockstates) and en_us from the Mojang client jar, de_de from the Mojang asset index.
Usage: python3 scripts/build-mc-blocks.py [minecraft version, default 26.3]
"""
import io, json, os, re, subprocess, sys, tarfile, tempfile, urllib.request, zipfile
from pathlib import Path
from PIL import Image

VERSION = sys.argv[1] if len(sys.argv) > 1 else "26.3"
ROOT = Path(__file__).resolve().parent.parent
ATLAS = ROOT / "public/img/mc/blocks.png"
NAMES = ROOT / "src/components/game/blocks/blocks.json"
API_IDS = ROOT.parent / "miraculixx-api/src/main/resources/game/blocks/blocks.txt"
ASEPRITE = Path.home() / ".local/share/Steam/steamapps/common/Aseprite/aseprite"
SIZE, COLUMNS = 32, 40
# Technical, creative only or lookalikes that would only confuse
EXCLUDE = re.compile(r"^(barrier|light|jigsaw|structure_block|structure_void|test_block|test_instance_block|petrified_oak_slab|frosted_ice|(chain_|repeating_)?command_block|infested_.*)$")


def get(url):
    with urllib.request.urlopen(url, timeout=120) as r:
        return r.read()


def get_json(url):
    return json.loads(get(url))


def save_sprite(im, path):
    im.save(path)
    with tempfile.TemporaryDirectory() as cfg:
        subprocess.run([ASEPRITE, "-b", path, "--save-as", path], check=True, env={**os.environ, "ASEPRITE_USER_FOLDER": cfg})
    if b"sRGB" not in Path(path).read_bytes():
        raise RuntimeError(f"Aseprite did not re-save {path}")


def main():
    npm = get_json("https://registry.npmjs.org/minecraft-textures")
    package = tarfile.open(fileobj=io.BytesIO(get(npm["versions"][npm["dist-tags"]["latest"]]["dist"]["tarball"])))
    manifest = json.load(package.extractfile(f"package/dist/textures/manifest/{VERSION}.json"))

    versions = get_json("https://piston-meta.mojang.com/mc/game/version_manifest_v2.json")["versions"]
    meta = get_json(next(v["url"] for v in versions if v["id"] == VERSION))
    jar = zipfile.ZipFile(io.BytesIO(get(meta["downloads"]["client"]["url"])))
    blocks = {Path(n).stem for n in jar.namelist() if n.startswith("assets/minecraft/blockstates/")}
    en = json.loads(jar.read("assets/minecraft/lang/en_us.json"))
    de_hash = get_json(meta["assetIndex"]["url"])["objects"]["minecraft/lang/de_de.json"]["hash"]
    de = json.loads(get(f"https://resources.download.minecraft.net/{de_hash[:2]}/{de_hash}"))

    def name(lang, block):
        return lang.get(f"block.minecraft.{block}") or lang[f"item.minecraft.{block}"]

    # Manifest order follows the creative inventory, so related blocks stay together
    items = [(i["id"].removeprefix("minecraft:"), i["texture"]) for i in manifest["items"]]
    items = [(b, t) for b, t in items if b in blocks and not EXCLUDE.match(b)]
    rows = -(-len(items) // COLUMNS)
    atlas = Image.new("RGBA", (COLUMNS * SIZE, rows * SIZE))
    for i, (block, texture) in enumerate(items):
        icon = Image.open(package.extractfile(f"package/dist/textures/assets/{texture}")).convert("RGBA")
        atlas.paste(icon.resize((SIZE, SIZE), Image.NEAREST), (i % COLUMNS * SIZE, i // COLUMNS * SIZE))

    save_sprite(atlas, ATLAS)
    NAMES.parent.mkdir(parents=True, exist_ok=True)
    NAMES.write_text(json.dumps({"columns": COLUMNS, "rows": rows, "size": SIZE, "blocks": [[b, name(en, b), name(de, b)] for b, _ in items]}, ensure_ascii=False, separators=(",", ":")) + "\n")
    API_IDS.parent.mkdir(parents=True, exist_ok=True)
    API_IDS.write_text("\n".join(b for b, _ in items) + "\n")
    print(f"{len(items)} blocks, atlas {atlas.size[0]}x{atlas.size[1]}")


main()
