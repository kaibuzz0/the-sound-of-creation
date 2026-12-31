"""Rebuild revision 83 from the exact parent or verify it from its own contents.

Use python3 -B -m studies.release [--build PARENT OUTPUT] from the checkout.
The build command refuses existing destinations. Verification is read-only.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import re

from . import geometry, materials, signals, ripples

BASE = "0cae0793e16f29504b35131ca733554aafc4e8819a5a3c5df1c22e738dc0b15d"
ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / "sounds-to-matter.json"
HISTORY = {"revision": 83, "description": "Reach 1,000 records with 100 repeatable studies of E8 geometry, materials, echoes, analysis windows and ripple patterns."}
MARKER = ',"extension_83":'
ARRAYS = {"revision_history": 82, "records": 900, "links": 1613}
SOURCES = {
    "STF": "https://www.acs.psu.edu/drussell/Demos/Stiffness-Inharmonicity/Stiffness-B.html",
    "VSL": "https://doi.org/10.1093/oso/9780198864721.003.0029",
    "RYL": "https://www.soest.hawaii.edu/GG/FACULTY/smithkonter/GG631/other/IntroSeis_Shearer_Ch8.pdf"
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def packed(obj):
    return json.dumps(obj, ensure_ascii=False, allow_nan=False, separators=(",", ":"))


def digest(data):
    return hashlib.sha256(data).hexdigest()


def splice(text, key, additions=None):
    """Only alter the array tail. Preserve even the parent's number spelling."""
    needle = '"' + key + '":['
    require(text.count(needle) == 1, f"Ambiguous {key}")
    pos = text.index(needle) + len(needle)
    decoder = json.JSONDecoder()
    for i in range(ARRAYS[key]):
        if i:
            require(text[pos] == ",", f"Truncated {key}")
            pos += 1
        _, pos = decoder.raw_decode(text, pos)
    if additions is not None:
        require(text[pos] == "]", f"Wrong parent length for {key}")
        return text[:pos] + "," + packed(additions)[1:-1] + text[pos:]
    require(text[pos] == ",", f"No new {key}")
    _, end = decoder.raw_decode(text, text.index(needle)+len(needle)-1)
    return text[:pos] + text[end-1:]


def parent(raw):
    text = raw.decode("utf-8")
    require(text.count(MARKER) == 1, "Missing edition boundary")
    text = text.split(MARKER)[0] + "}"
    for key in ARRAYS:
        text = splice(text, key)
    before = text.replace('"revision":83', '"revision":82', 1).encode()
    require(digest(before) == BASE, "The original archive changed")
    return before


def compact(value):
    if isinstance(value, float):
        require(math.isfinite(value), "Non-finite result")
        return float(format(value, ".9g"))
    if isinstance(value, (list, tuple)):
        return [compact(x) for x in value]
    if isinstance(value, dict):
        return {k: compact(x) for k, x in value.items()}
    return value


def main_component(data):
    graph = {r["id"]: set() for r in data["records"]}
    for edge in data["graph"]["links"]:
        a, b = edge["from"], edge["to"]
        graph[a].add(b)
        graph[b].add(a)
    seen, pending = set(), ["PKT-09"]
    while pending:
        key = pending.pop()
        if key not in seen:
            seen.add(key)
            pending.extend(graph[key] - seen)
    require(len(seen) == 854, "Unexpected parent graph")
    return seen


def assemble(before):
    require(digest(before) == BASE, "Use the unmodified revision 82 archive")
    original = json.loads(before)
    graph = original["retrieval"]
    connected = main_component(graph)
    new = {}
    records, links = [], []
    ids = {r["id"].casefold() for r in graph["records"]}
    titles = set()
    for module in (geometry, materials, signals, ripples):
        for section, group in module.studies(original).items():
            require(section not in new and section not in original and len(group) == 10, section)
            new[section] = []
            for i, row in enumerate(group):
                rid = row["id"]
                check = re.fullmatch(r"([A-Z]{3})-(\d\d)", rid)
                require(check and int(check[2]) == i+1 and rid.casefold() not in ids, rid)
                ids.add(rid.casefold())
                require(row["topic"] not in titles and row["results"], rid)
                titles.add(row["topic"])
                refs = row["refs"]
                require(len(refs) == len(set(refs)) == 2 and set(refs) <= connected, (rid, refs))
                for field in ("topic", "method", "finding", "limits", "keywords", "tags"):
                    require(isinstance(row[field], str) and row[field].strip(), (rid, field))
                tags = row["tags"].split("/")
                require(3 <= len(tags) <= 4, rid)
                values = {k: compact(v) for k, v in row.items() if k not in ("tags","keywords")}
                if check[1] in SOURCES:
                    values["sources"] = [SOURCES[check[1]]]
                values["status"] = "synthetic-executed"
                values["replay"] = "studies/" + module.__name__.split(".")[-1] + ".py"
                new[section].append(values)
                visible = [row["tags"], "evidence:synthetic-executed"]
                hidden = ["/".join(tags[:n]) for n in range(1,len(tags))]
                hidden += ["keyword:"+w for w in row["keywords"].split()]
                records.append(dict(id=rid, path=[section,i], visible=visible, hidden=hidden,
                                    keywords=row["topic"]+" "+row["keywords"],
                                    all=list(dict.fromkeys(visible+hidden))))
                pairs = [(s, "related-topic") for s in refs]
                if i:
                    pairs.append((group[i-1]["id"], "previous-in-series"))
                for target, relation in pairs:
                    links.append({"from":rid, "to":target, "relation":relation, "status":"navigation only"})
    require((len(new),len(records),len(links)) == (10,100,290), "Edition size changed")
    info = dict(parent_revision=82, parent_sha256=BASE, sections=list(new),
                records=100, navigation_links=290, evidence="Generated numerical studies. No new measurements.",
                ripple_defaults=dict(gravity_m_s2=9.81, density_kg_m3=1000, tension_N_m=.072, depth_m=.005))
    text = before.decode("utf-8").replace('"revision":82', '"revision":83', 1)
    for name, extra in (("revision_history",[HISTORY]), ("records",records), ("links",links)):
        text = splice(text, name, extra)
    complete = (text[:-1] + MARKER + packed(info) + "," + packed(new)[1:]).encode()
    require(parent(complete) == before, "Parent reconstruction failed")
    return complete


def compare(a, b, path=""):
    if isinstance(a, dict) and isinstance(b, dict):
        require(a.keys() == b.keys(), path+" keys differ")
        for key in a:
            compare(a[key], b[key], path+"/"+key)
    elif isinstance(a, list) and isinstance(b, list):
        require(len(a) == len(b), path+" length differs")
        for i, pair in enumerate(zip(a,b)):
            compare(*pair, path+"/"+str(i))
    elif isinstance(a, float) and isinstance(b, float):
        require(math.isclose(a, b, abs_tol=1e-12, rel_tol=2e-8), path+" result differs")
    else:
        require(type(a) is type(b) and a == b, path+" value differs")


def verify(raw):
    old = parent(raw)
    computed = assemble(old)
    if computed != raw:
        compare(json.loads(raw), json.loads(computed))
    return dict(revision=83, parent_sha256=digest(old), sha256=digest(raw),
                reproduced=100, preserved=900, archive_links=1903)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--build", type=Path, nargs=2, metavar=("PARENT", "OUTPUT"))
    args = parser.parse_args()
    if args.build:
        source, dest = args.build
        output = assemble(source.read_bytes())
        with dest.open("xb") as stream:
            stream.write(output)
        print(json.dumps(verify(dest.read_bytes())))
    else:
        print(json.dumps(verify(ARCHIVE.read_bytes())))
