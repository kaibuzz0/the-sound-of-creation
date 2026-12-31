"""Build a single-file edition of the atlas for a browser without a server."""
import argparse
from base64 import b64encode
import hashlib
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
UI = ROOT / "explore"
OBSERVATORY = "https://kaibuzz0.github.io/the-sound-of-creation/"


def encode(data):
    return b64encode(data).decode("ascii")


def asset(path, mime):
    return "data:" + mime + ";base64," + encode(path.read_bytes())


def inline_font(match):
    path = (UI / match[1]).resolve()
    if path.parent != ROOT / "research/assets" or path.suffix != ".woff":
        raise ValueError("Unexpected font reference " + match[1])
    return "url(" + asset(path, "font/woff") + ")"


def build(*, combined=False):
    def chapters(text):
        if combined:
            return text.replace("../index.html?", "?").replace("../index.html", "?home")
        return text.replace("../index.html", OBSERVATORY)

    data = [(ROOT / path).read_bytes() for path in (
        "sounds-to-matter.json", "catalog/navigation.json", "catalog/chapters.json", "catalog/tools.json"
    )]
    if hashlib.sha256(data[0]).hexdigest() != json.loads(data[1])["archive_sha256"]:
        raise ValueError("Archive checksum mismatch")
    html = (UI / "index.html").read_text(encoding="utf-8")
    styles = re.findall(r'<link rel="stylesheet" href="([^"]+)">', html)
    if styles != ["style.css", "share.css"]:
        raise ValueError("Check stylesheet order before embedding")
    css = "\n".join((UI / path).read_text(encoding="utf-8") for path in styles)
    css = re.sub(r"url\((.+?)\)", inline_font, css)
    # File URLs are local to one device. Record exports remain available.
    css += "\n#copy{display:none}\n"
    html = html.replace('<link rel="stylesheet" href="style.css">', "<style>" + css + "</style>")
    html = html.replace('<link rel="stylesheet" href="share.css">', "")
    for link in ("../icon.svg", "../research/assets/mark.svg"):
        html = html.replace(link, asset(UI / link, "image/svg+xml"))
    scripts = re.findall(r'<script defer src="([^"]+)"></script>', html)
    if scripts != ["data.js", "lab.js", "themes.js", "map.js", "map-ui.js", "app.js", "qr.js", "share.js"]:
        raise ValueError("Check script order before embedding")
    html = re.sub(r'\s*<script defer src="[^"]+"></script>', "", html)
    html = html.replace('href="../sounds-to-matter.json" download', 'download="sounds-to-matter.json"')
    if not combined:
        html = html.replace("Offline access</a>", "Full observatory online</a>")
    html = html.replace("Evidence labels follow the original archive.",
                        "Phone edition · Search, the 3D map and experiments work offline. External links need a connection.")
    html = chapters(html)
    fonts = (ROOT / "research/assets/OFL.txt").read_text(encoding="utf-8")
    parts = ['<script type="text/plain" id="font-license">' + fonts + "</script>",
             '<script type="application/json" id="archive-payload">' +
             json.dumps([encode(buf) for buf in data]) + "</script>"]
    for path in scripts:
        js = chapters((UI / path).read_text(encoding="utf-8"))
        if "</script" in js.lower():
            raise ValueError("Inline script terminator in " + path)
        parts.append("<script>\n" + js + "\n</script>")
    if re.search(r'(?:href|src)="(?!https://|#|data:|\?)', html):
        raise ValueError("Unbundled local reference")
    return html.replace("</body>", "\n".join(parts) + "\n</body>")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, nargs="?", default=Path("Sounds-to-Matter-Atlas.html"))
    args = parser.parse_args()
    page = build().encode("utf-8")
    with args.output.open("xb") as output:
        output.write(page)
    print(f"Created {args.output} ({len(page):,} bytes)")
