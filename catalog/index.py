"""Offline, read-only companion to Sounds to Matter revision 83. Python 3.9+."""
import argparse
from collections import Counter, defaultdict, deque
from hashlib import sha256
import json
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
ARCHIVE = HERE.parent / "sounds-to-matter.json"


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def check(ok, message):
    if not ok:
        raise ValueError(message)


def resolve(obj, path):
    for key in path:
        obj = obj[key]
    return obj


def components(graph):
    seen = set()
    sizes = []
    for start in graph:
        if start in seen:
            continue
        before = len(seen)
        stack = [start]
        while stack:
            key = stack.pop()
            if key not in seen:
                seen.add(key)
                stack.extend(graph[key].keys() - seen)
        sizes.append(len(seen) - before)
    return sorted(sizes, reverse=True)


def connect(graph, edges, layer):
    for edge in edges:
        a, b = edge["from"], edge["to"]
        check(a in graph and b in graph and a != b, f"Invalid endpoints {a}, {b}")
        check(edge["relation"].strip(), "Missing relation")
        if layer == "guide":
            check(b not in graph[a] and edge["reason"].strip(), f"Duplicate or unexplained join {a}, {b}")
        for u, v in ((a, b), (b, a)):
            graph[u].setdefault(v, []).append(dict(edge, layer=layer))


def pair_count(graph):
    return sum(map(len, graph.values())) // 2


class Catalog:
    def __init__(self, archive=ARCHIVE, navigation=None, tools=None):
        nav = read(HERE / "navigation.json") if navigation is None else navigation
        self.tools = read(HERE / "tools.json") if tools is None else tools
        raw = archive.read_bytes()
        self.digest = sha256(raw).hexdigest()
        check(self.digest == nav["archive_sha256"], "Archive checksum changed")
        d = json.loads(raw)
        check(nav["schema"] == 1 and nav["archive_revision"] == d["revision"] == 83, "Unexpected edition")
        self.rows = {}
        self.sections = defaultdict(list)
        self.aliases = {}
        self.domains = Counter()
        paths = set()
        for row in d["retrieval"]["records"]:
            key, path = row["id"], row["path"]
            check(key and key not in self.rows and tuple(path) not in paths, f"Duplicate record {key}")
            paths.add(tuple(path))
            resolve(d, path)
            self.rows[key] = row
            self.sections[path[0]].append(key)
            self.domains[row["visible"][0].split("/")[0]] += 1
        check(len(self.rows) == 1000 and len(self.sections) == 102, "Expected 1,000 IDs in 102 sections")
        self.series = {}
        extension = d["extension_83"]
        check(len(set(extension["sections"])) == len(extension["sections"]) == 10, "Study sections")
        for name in extension["sections"]:
            group = d[name]
            keys = self.sections.get(name)
            check(len(group) == 10 and [item["id"] for item in group] == keys, f"Study IDs in {name}")
            replay = group[0]["replay"]
            check(re.fullmatch(r"studies/[a-z_]+\.py", replay) and
                  all(item["status"] == "synthetic-executed" and item["replay"] == replay
                      for item in group), f"Study metadata in {name}")
            self.series[name] = (keys[0], keys[-1], group[0]["topic"], replay)
        register = read(HERE.parent / "research/genesis-register.json")
        for entry in register["entries"]:
            alias = entry["id"]
            key = "WEB-" + alias
            check(alias not in self.rows and alias not in self.aliases and key in self.rows, alias)
            check(resolve(d, self.rows[key]["path"]) == entry, f"Website record changed at {alias}")
            self.aliases[alias] = key
        check(set(self.aliases) == {f"G{i:02}" for i in range(1, 23)}, "Website coverage")
        self.keys = {k.casefold(): k for k in self.rows}
        self.keys.update({k.casefold(): v for k, v in self.aliases.items()})
        check(len(self.keys) == len(self.rows) + len(self.aliases), "Ambiguous case-insensitive ID")

        self.graph = {key: {} for key in self.rows}
        self.links = d["retrieval"]["graph"]["links"]
        connect(self.graph, self.links, "archive")
        original = components(self.graph)
        original_pairs = pair_count(self.graph)
        check(original == [954, 21] + [1]*25 and len(self.links) == 1903 and
              original_pairs == 1788, "Unexpected original graph")
        self.bridges = nav["bridges"]
        connect(self.graph, self.bridges, "guide")
        check(len(self.bridges) == len(original)-1 and components(self.graph) == [len(self.rows)],
              "Disconnected guide")

        self.sources = nav["sources"]
        source_ids = {r["id"] for r in d["research_bibliography"]}
        check(len(self.sources) == 13 and {s["id"] for s in self.sources} == source_ids, "Bibliography coverage")
        for source in self.sources:
            check(source["id"] in self.rows and source["url"].startswith("https://"), source["id"])
        prompts = d["research_queue"]
        check(len(prompts) == 15 and [q["number"] for q in nav["queue"]] == list(range(1, 16)), "Queue coverage")
        self.queue = [dict(q, question=prompts[q["number"]-1]) for q in nav["queue"]]
        self.chapters = read(HERE / "chapters.json")
        site = (HERE.parent / "index.html").read_text(encoding="utf-8")
        anchors = re.findall(r'<section id="([^"]+)"', site)
        check(len(anchors) == len(set(anchors)) == 20 and
              sorted(anchors) == sorted(c["anchor"] for c in self.chapters), "Chapter coverage")
        chapters = {c["anchor"]: c["records"] for c in self.chapters}
        for key in self.aliases.values():
            anchor = self.rows[key]["visible"][0].removeprefix("website/")
            check(key in chapters.get(anchor, []), f"Missing original chapter for {key}")
        for item in self.queue + self.tools + self.chapters:
            check(item["records"] and set(item["records"]) <= self.rows.keys(), f"Invalid pointers {item}")
        ids = set(self.rows) | set(self.aliases)
        for tool in self.tools:
            check(tool["id"] not in ids and tool["state"] in {"checked", "reviewed", "lead"}, tool["id"])
            ids.add(tool["id"])
            url = tool["url"]
            if url in {"index.py", "channel_check.py"}:
                check((HERE / url).is_file(), url)
            else:
                check(re.fullmatch(r"https://github.com/kaibuzz0/[\w.-]+/blob/[a-f0-9]{40}/[\w./-]+", url), url)
        self.report = dict(revision=d["revision"], sha256=self.digest, reviewed=nav["reviewed"],
                           records=len(self.rows), sections=len(self.sections), domains=dict(self.domains),
                           chapters=len(self.chapters), website_matches=len(self.aliases), archive_links=len(self.links),
                           archive_pairs=original_pairs, archive_components=len(original),
                           isolated=original.count(1), guide_joins=len(self.bridges),
                           combined_pairs=pair_count(self.graph), combined_components=1,
                           sources=len(self.sources), questions=dict(Counter(q["state"] for q in self.queue)),
                           tools=dict(Counter(t["state"] for t in self.tools)))

    def canonical(self, key):
        match = self.keys.get(key.strip().casefold())
        check(match is not None, f"Unknown record {key}")
        return match

    def path(self, start, end, original=False):
        """Find a shortest undirected walk while keeping every edge's actual direction."""
        start, end = self.canonical(start), self.canonical(end)
        parent = {start: None}
        pending = deque([start])
        while pending and end not in parent:
            u = pending.popleft()
            for v, edges in self.graph[u].items():
                if v not in parent and (not original or edges[0]["layer"] == "archive"):
                    parent[v] = u
                    pending.append(v)
        check(end in parent, f"No path from {start} to {end} in this layer")
        steps = []
        v = end
        while v != start:
            u = parent[v]
            steps.append(dict(start=u, end=v, links=self.graph[u][v]))
            v = u
        return dict(start=start, end=end, steps=steps[::-1])

    def find(self, text):
        """Search catalogue metadata. Exact IDs have priority and return their related material."""
        terms = text.casefold().split()
        check(terms, "Use a record ID or search terms")
        key = self.keys.get(text.strip().casefold())
        def matches(row):
            if key in self.rows:
                return row.get("id") == key or key in row.get("records", [])
            data = json.dumps([v for k, v in row.items() if k != "url"], ensure_ascii=False).casefold()
            return all(term in data for term in terms)
        groups = {"records": self.rows.values(), "tools": self.tools,
                  "questions": self.queue, "sources": self.sources, "chapters": self.chapters}
        return {kind: [row for row in rows if matches(row)] for kind, rows in groups.items()}

    def export(self):
        """Keep the archive immutable. Path arrays address the original JSON values."""
        return dict(schema=1, audit=self.report, records=list(self.rows.values()), aliases=self.aliases,
                    archive_links=self.links, guide_joins=self.bridges, sources=self.sources,
                    questions=self.queue, tools=self.tools, chapters=self.chapters)

    def guide(self):
        lines = ["# Research directory", "", "[How to use this directory](README.md)", "",
                 f"Revision {self.report['revision']} covers {len(self.rows):,} records in {len(self.sections)} sections.",
                 "", "## New numerical studies", "",
                 "Each series adds ten numerical experiments. These results come from models and calculations. "
                 "Run `python3 -B -m studies.release` from the repository root to reproduce all 100 and verify the earlier archive.",
                 "", "| Series | Opening study | Replay code |", "|---|---|---|"]
        for first, last, title, replay in self.series.values():
            lines.append(f"| {first} to {last} | {title} | [{replay}](../{replay}) |")
        lines.extend(["", "## Website chapters", "",
                 "Chapter links open the current observatory. The table records research associations as of the review.",
                 "", "| Chapter | Context | Question | Related IDs |", "|---|---|---|---|"])
        for c in self.chapters:
            url = "https://kaibuzz0.github.io/the-sound-of-creation/#" + c["anchor"]
            lines.append(f"| [{c['title']}]({url}) | {c['context']} | {c['question']} | {', '.join(c['records'])} |")
        lines.extend(["", "## Questions to revisit", "",
                 "Status describes the work located so far. A replay can cover just one of the linked records.",
                 "", "| # | Original question | Coverage | Records | Next check |",
                 "|---:|---|---|---|---|"])
        for q in self.queue:
            lines.append(f"| {q['number']} | {q['question']} | {q['state']} | {', '.join(q['records'])} | {q['next']} |")
        lines.extend(["", "## Tools and reusable checks", "",
                      "Checked entries have local test coverage. Reviewed entries were inspected. Leads await evaluation.",
                      "Record links describe possible uses. They do not imply that the archive used these tools.", "",
                      "| Entry | Status | Use | Related records |", "|---|---|---|---|"])
        for t in self.tools:
            lines.append(f"| [{t['id']} · {t['name']}]({t['url']}) | {t['state']} | {t['purpose']} | {', '.join(t['records'])} |")
        lines.extend(["", "## Source identities", "",
                      "The original bibliography stays intact. These links check identity and give a limit on reuse.", "",
                      "| Record | Checked item | Boundary |", "|---|---|---|"])
        for s in self.sources:
            lines.append(f"| [{s['id']} · {s['title']}]({s['url']}) | {s['check']} | {s['note']} |")
        lines.extend(["", "## Archive sections", "",
                      "Counts follow the first key of each retrieval path. The two IDs are examples in storage order.", "",
                      "| JSON section | Records | First | Last |", "|---|---:|---|---|"])
        for section, ids in sorted(self.sections.items()):
            lines.append(f"| `{section}` | {len(ids)} | {ids[0]} | {ids[-1]} |")
        return "\n".join(lines) + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    for cmd in ("audit", "export", "directory"):
        commands.add_parser(cmd)
    commands.add_parser("find").add_argument("terms", nargs="+")
    path = commands.add_parser("path")
    path.add_argument("start")
    path.add_argument("end")
    path.add_argument("--original", action="store_true", help="Use only archived links")
    args = parser.parse_args()
    try:
        cat = Catalog()
        if args.command == "directory":
            print(cat.guide(), end="")
            return
        if args.command == "audit":
            data = cat.report
        elif args.command == "find":
            data = cat.find(" ".join(args.terms))
        elif args.command == "path":
            data = cat.path(args.start, args.end, args.original)
        else:
            data = cat.export()
        print(json.dumps(data, ensure_ascii=False, indent=None if args.command == "export" else 2))
    except (OSError, ValueError, KeyError, IndexError, TypeError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
