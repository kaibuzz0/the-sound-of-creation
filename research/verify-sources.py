"""Verify the original research ZIP against the repository manifest."""
import hashlib
import json
import sys
import zipfile
from pathlib import Path

manifest = json.loads(Path(__file__).with_name("source-manifest.json").read_text(encoding="utf-8"))
archive = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name(manifest["archive"])
with zipfile.ZipFile(archive) as z:
    if z.testzip() is not None:
        raise SystemExit("FAIL: ZIP CRC")
    names = z.namelist()
    if len(names) != len(set(names)):
        raise SystemExit("FAIL: duplicate archive entries")
    for item in manifest["files"]:
        data = z.read(item["filename"])
        if len(data) != item["bytes"] or hashlib.sha256(data).hexdigest() != item["sha256"]:
            raise SystemExit("FAIL: " + item["filename"])
        print("PASS:", item["filename"])
print("PASS: all original source fingerprints")
