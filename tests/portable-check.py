"""Build a mirror of the Pages package or check a downloaded ZIP against this checkout."""
import argparse
import io
import json
import re
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("download", nargs="?", type=Path, help="Pages download from the same revision")
parser.add_argument("--stage", type=Path, help="Write verified files into an empty browser fixture")
parser.add_argument("--write", action="store_true", help="Refresh the repository copy after editing cached files")
options = parser.parse_args()
if options.write and (options.download or options.stage):
    parser.error("--write only builds from the current working tree")
core = ["index.html", "icon.svg", "manifest.webmanifest", "sw.js", "sounds-to-matter.json"]
# Keep the catalog's build scripts and working notes out of the portable application.
catalog = ["catalog/chapters.json", "catalog/navigation.json", "catalog/tools.json"]
files = core + catalog + sorted(
    p.relative_to(root).as_posix()
    for folder in ("research", "explore")
    for p in (root / folder).rglob("*") if p.is_file()
)
if "explore/index.html" not in files:
    raise SystemExit("Missing explorer entry point")
# Refuse an incomplete build even when --write is run before the Node checks.
worker = (root / "sw.js").read_text(encoding="utf-8")
manifest = re.search(r"const assets=(\[.*?\]);", worker, re.S)
resources = ["./"] + ["./" + name for name in files if name != "sw.js"]
if not manifest or sorted(json.loads(manifest[1])) != sorted(resources):
    raise SystemExit("Portable files do not match the service worker asset list")
# The portable edition is built here and checked into the repository for both publishers.
start = ("Extract all files. Open a terminal in this folder and run "
         "python -m http.server 8080 --bind 127.0.0.1, then open "
         "http://127.0.0.1:8080/ in your browser. No internet required.")
expected = {name: (root / name).read_bytes() for name in files}
expected["START.txt"] = (start + "\n").encode()
if options.download:
    data = options.download.read_bytes()
else:
    output = io.BytesIO()
    with ZipFile(output, "w", ZIP_DEFLATED) as z:
        for name, content in expected.items():
            z.writestr(name, content)
    data = output.getvalue()

with ZipFile(io.BytesIO(data)) as z:
    paths = [p.filename for p in z.infolist() if not p.is_dir()]
    if sorted(paths) != sorted(expected) or z.testzip() is not None:
        raise SystemExit("Unexpected ZIP content, duplicates or CRC failure")
    for name, content in expected.items():
        if z.read(name) != content:
            raise SystemExit("Content mismatch in " + name)
if options.write:
    dest = root / "sound-of-creation-offline.zip"
    dest.with_suffix(".zip.tmp").write_bytes(data)
    dest.with_suffix(".zip.tmp").replace(dest)
    print("Updated", dest.name)
if options.stage:
    if any(options.stage.iterdir()):
        raise SystemExit("Stage must be empty")
    # Only use known relative names for the test installation.
    with ZipFile(io.BytesIO(data)) as z:
        for name in expected:
            path = options.stage / name
            path.parent.mkdir(exist_ok=True, parents=True)
            path.write_bytes(z.read(name))
print("PASS portable ZIP", options.download or "(test build)", len(expected), "files, CRC and byte comparison")
