"""Pack the offline entry and its Pages mirror using only the standard library."""
from base64 import b64encode
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent
SCRIPTS = ("lunar.js", "scene-design.js", "colony-life.js", "ecology.js")
TEXTURES = {
    "earth": "earth-day.jpg",
    "galaxy": "galaxy.jpg",
    "clouds": "earth_clouds_1024.jpg",
    "cities": "earth_lights_2048.jpg",
    "soil": "regolith.jpg",
    "soilNormal": "regolith-normal.jpg",
    "rock": "basalt.jpg",
    "rockNormal": "basalt-normal.jpg",
    "height": "height.png",
    "ridges": "highlands.jpg",
}


def read(name):
    return (ROOT / name).read_text(encoding="utf-8-sig")


def inline_image(name):
    path = ROOT / "assets" / name
    mime = "png" if path.suffix == ".png" else "jpeg"
    return f"data:image/{mime};base64," + b64encode(path.read_bytes()).decode("ascii")


def inject(source, marker, value):
    if source.count(marker) != 1:
        raise ValueError(f"Expected exactly one {marker}")
    return source.replace(marker, value, 1)


def build():
    scripts = "\n".join(read(name) for name in SCRIPTS)
    app = inject(read("app.js"), "/*__SCENE_DESIGN__*/", scripts)
    assets = {key: inline_image(name) for key, name in TEXTURES.items()}
    app = inject(app, "/*__ASSETS__*/", json.dumps(assets))
    if "assets/" in app or "</script" in app.lower():
        raise ValueError("Invalid inline source")
    template = inject(read("template.html"), "/*__THREE__*/", read("three.min.js"))
    output = inject(template, "/*__APP__*/", app).encode("utf-8")
    for location in ("index.html", "deploy-pages/index.html"):
        target = ROOT / location
        target.parent.mkdir(exist_ok=True)
        if not target.exists() or target.read_bytes() != output:
            target.write_bytes(output)
        print(f"{location}  {len(output):,} bytes")


if __name__ == "__main__":
    build()
