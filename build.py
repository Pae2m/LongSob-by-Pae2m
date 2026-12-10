"""Bundle the static study site and API into the Sites Worker entry point."""
from base64 import b64encode
from io import BytesIO
import json
from mimetypes import guess_type
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parent.parent
dist = root / "dist"
assets = {}
for path in sorted(dist.rglob("*")):
    relative = path.relative_to(dist)
    if not path.is_file() or relative.parts[0] == "server":
        continue
    content_type = guess_type(path.name)[0]
    data = path.read_bytes()
    if path.suffix == ".jpg":
        with Image.open(path) as image:
            image.thumbnail((1100, 1100))
            compressed = BytesIO()
            image.save(compressed, format="JPEG", quality=78, optimize=True)
            data = min(data, compressed.getvalue(), key=len)
    assets["/" + str(relative)] = [content_type, b64encode(data).decode("ascii")]

server = dist / "server"
server.mkdir(exist_ok=True)
entry = (root / "worker" / "api.mjs").read_text() + "\n"
entry += "const assets = " + json.dumps(assets, separators=(",", ":")) + ";\n"
entry += (root / "worker" / "dispatch.mjs").read_text()
(server / "index.js").write_text(entry)
print(f"Packed {len(assets)} assets")
