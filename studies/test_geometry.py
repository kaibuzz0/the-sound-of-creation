"""Independent count and reconstruction checks for the three finite E8 studies."""

import json
import math
import unittest
from collections import Counter, deque
from itertools import combinations
from pathlib import Path

from studies.geometry import _project, studies


class Geometry(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads((Path(__file__).resolve().parents[1] / "sounds-to-matter.json")
                              .read_text(encoding="utf-8"))
        cls.roots = cls.data["e8_reproduction"]["roots"]
        cls.groups = studies(cls.data)
        cls.values = {r["id"]: r["results"] for rows in cls.groups.values() for r in rows}

    def test_records(self):
        self.assertEqual(len(self.values), 30)
        self.assertEqual(json.loads(json.dumps(self.groups, allow_nan=False)), self.groups)
        graph = {}
        for link in self.data["retrieval"]["graph"]["links"]:
            i, j = link["from"], link["to"]
            graph.setdefault(i, set()).add(j)
            graph.setdefault(j, set()).add(i)
        main = {"PKT-01"}
        todo = list(main)
        while todo:
            for ref in graph[todo.pop()] - main:
                main.add(ref)
                todo.append(ref)
        for prefix, rows in zip(("NBR", "PLN", "ANC"), self.groups.values()):
            self.assertEqual([r["id"] for r in rows], [f"{prefix}-{i:02}" for i in range(1, 11)])
            for r in rows:
                self.assertEqual(set(r), set("id topic finding method limits results refs tags keywords".split()))
                self.assertEqual(len(set(r["refs"])), 2)
                self.assertTrue(set(r["refs"]) <= main)
                self.assertEqual(len(r["tags"].split("/")), 4)

    def test_graph_against_archived_edges(self):
        edges = next(r["data"]["edges"] for r in self.data["exceptional_library"]
                     if r["id"] == "EX-E8-01")
        adj = [set() for _ in self.roots]
        for i, j in edges:
            adj[i].add(j)
            adj[j].add(i)
        layers = Counter()
        for i in range(len(adj)):
            todo, seen = deque([(i, 0)]), {i}
            while todo:
                j, d = todo.popleft()
                layers[d] += 1
                for k in adj[j] - seen:
                    seen.add(k)
                    todo.append((k, d+1))
        self.assertEqual(self.values["NBR-01"]["ordered_pairs_by_distance"],
                         [layers[i] for i in range(max(layers)+1)])
        triangles = sum(len(adj[i] & adj[j]) for i, j in edges) // 3
        self.assertEqual(triangles, sum(self.values["NBR-04"]["triangles_by_integer_count"]))
        self.assertEqual(self.values["NBR-05"]["tetrahedra"], 241920)
        self.assertEqual(self.values["NBR-06"]["squares"], 45360)
        self.assertEqual(self.values["NBR-09"], {"positive": 30240, "negative": 1120})
        self.assertEqual(self.values["NBR-10"]["pairings"], len(edges))

    def test_four_planes_preserve_every_pair_distance(self):
        planes = [_project(self.roots, k) for k in (1, 7, 11, 13)]
        worst = 0
        for i, j in combinations(range(len(self.roots)), 2):
            actual = sum(abs(plane[i]-plane[j])**2 for plane in planes)
            expected = math.dist(self.roots[i], self.roots[j])**2
            worst = max(worst, abs(actual-expected))
        self.assertLess(worst, 1e-12)
        self.assertEqual(self.values["PLN-05"], {"negative": 60, "orthogonal": 150, "adjacent": 30})
        self.assertEqual(self.values["PLN-09"]["original_ids"], 0)
        self.assertEqual(self.values["PLN-10"]["after"], 240)

    def test_anchor_signatures_from_squared_distances(self):
        bank = self.values["ANC-03"]
        probes = [self.roots[p-1] for p in bank["probes"]]
        rows = [tuple(2-round(math.dist(x, y)**2)/2 for y in probes) for x in self.roots]
        self.assertEqual(len(set(rows)), 240)
        self.assertEqual([len({row[:k] for row in rows}) for k in range(1, len(probes)+1)],
                         bank["distinct_by_step"])
        self.assertEqual([len({row[:i]+row[i+1:] for row in rows}) for i in range(len(probes))],
                         self.values["ANC-07"]["distinct_after_each_loss"])
        self.assertEqual(len({tuple(sorted(x)) for x in rows}), 30)
        self.assertEqual(self.values["ANC-08"]["common_offset"], 226)
        self.assertEqual(self.values["ANC-09"]["classes"], 98)
        reader = self.values["ANC-06"]
        self.assertEqual(sum(reader["labels_by_depth_from_one"]), len(rows))
        self.assertLess(reader["mean"], reader["fixed_mean"])
