"""Build the portable HTML and the lightweight GitHub Pages entry.

Run python build.py --previews after editing source images (requires Pillow).
Ordinary scene and template builds only need the Python standard library.
"""
from argparse import ArgumentParser
from base64 import b64encode
from hashlib import sha256
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent
SCRIPTS = ("lunar.js", "scene-design.js", "colony-life.js", "ecology.js")
# Request the panorama and terrain detail first in the opening wide shot.
TEXTURES = {
    "ridges": "highlands.jpg",
    "galaxy": "galaxy.jpg",
    "earth": "earth-day.jpg",
    "clouds": "earth_clouds_1024.jpg",
    "cities": "earth_lights_2048.jpg",
    "soil": "regolith.jpg",
    "soilNormal": "regolith-normal.jpg",
    "rock": "basalt.jpg",
    "rockNormal": "basalt-normal.jpg",
    "height": "height.png",
}
PREVIEW = ROOT / "assets" / "preview"
PREVIEW_WIDTHS = {"earth": 1024, "galaxy": 2048, "clouds": 512, "cities": 512, "ridges": 1024}


def preview_paths(key):
    if key == "height":
        return [PREVIEW / f"height-{i}.webp" for i in range(4)]
    if key == "ridges":
        return [PREVIEW / f"ridges-{i}.jpg" for i in range(2)]
    return [PREVIEW / f"{key}.webp"]


def read(name):
    return (ROOT / name).read_text(encoding="utf-8-sig")


def inline_image(name):
    path = ROOT / "assets" / name
    mime = "png" if path.suffix == ".png" else "jpeg"
    return f"data:image/{mime};base64," + b64encode(path.read_bytes()).decode("ascii")


def generate_previews():
    from PIL import Image

    PREVIEW.mkdir(exist_ok=True)
    for key, name in TEXTURES.items():
        with Image.open(ROOT / "assets" / name) as source:
            if key == "height":
                # Red and green encode a 16-bit elevation used by geometry and physics.
                level = source
            else:
                width = PREVIEW_WIDTHS.get(key, 256)
                size = (width, width * source.height // source.width)
                level = source.resize(size, Image.Resampling.LANCZOS)

            paths = preview_paths(key)
            rows, remainder = divmod(level.height, len(paths))
            if remainder:
                raise ValueError(f"Unequal preview strips for {name}")
            for i, path in enumerate(paths):
                strip = level.crop((0, i * rows, level.width, (i + 1) * rows))
                if key == "height":
                    strip.save(path, lossless=True, method=6)
                elif key == "ridges":
                    # The channels carry different normal components and occlusion.
                    strip.save(path, subsampling=0, quality=60, optimize=True)
                else:
                    strip.save(path, quality=76, method=6)


def inject(source, marker, value):
    if source.count(marker) != 1:
        raise ValueError(f"Expected exactly one {marker}")
    return source.replace(marker, value, 1)


def write(location, source):
    output = source.encode("utf-8")
    target = ROOT / location
    target.parent.mkdir(exist_ok=True)
    if not target.exists() or target.read_bytes() != output:
        target.write_bytes(output)
    print(f"{location}  {len(output):,} bytes")


def versioned(path):
    data = path.read_bytes() if path.suffix != ".js" else read(path).encode("utf-8")
    digest = sha256(data).hexdigest()[:12]
    return f"{path.relative_to(ROOT).as_posix()}?v={digest}"


def pages_entry(template, app):
    engine = versioned(ROOT / "three.min.js")
    images = {key: versioned(ROOT / "assets" / name) for key, name in TEXTURES.items()}
    paths = [path for key in images for path in preview_paths(key)]
    urls = {path: versioned(path) for path in paths}
    previews = {key: [urls[path] for path in preview_paths(key)] for key in images}

    # Fetch the largest images first, in parallel with the engine.
    links = [f'<link rel="preload" as="script" href="{engine}">']
    for path in sorted(paths, key=lambda p: p.stat().st_size, reverse=True):
        links.append(f'<link rel="preload" as="image" href="{urls[path]}" crossorigin>')
    template = inject(template, "<style>", "\n".join(links) + "\n<style>")
    engine_tag = f'<script src="{engine}"></script>'
    template = inject(template, "<script>/*__THREE__*/</script>", engine_tag)
    config = {"images": images, "previews": previews}
    app = inject(app, "/*__ASSETS__*/", json.dumps(config))
    html = inject(template, "/*__APP__*/", app)
    # Jekyll publishes this at the project root. Keep JS and GLSL out of Liquid.
    return "---\nlayout: none\npermalink: /index.html\n---\n{% raw %}" + html + "{% endraw %}\n"


def build():
    template = read("template.html")
    scripts = "\n".join(read(name) for name in SCRIPTS)
    app = inject(read("app.js"), "/*__SCENE_DESIGN__*/", scripts)
    if "assets/" in app or "</script" in app.lower():
        raise ValueError("Invalid inline source")

    pages = pages_entry(template, app)
    images = {key: inline_image(name) for key, name in TEXTURES.items()}
    offline_app = inject(app, "/*__ASSETS__*/", json.dumps({"images": images}))
    offline = inject(template, "/*__THREE__*/", read("three.min.js"))
    offline = inject(offline, "/*__APP__*/", offline_app)
    for location in ("index.html", "deploy-pages/index.html"):
        write(location, offline)
    write("pages.html", pages)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--previews", action="store_true", help="Rebuild web textures using Pillow")
    if parser.parse_args().previews:
        generate_previews()
    build()
