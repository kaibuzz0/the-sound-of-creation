"""Three finite E8 studies. All rows follow the archive's coordinate order."""

import cmath
import math
from collections import Counter, defaultdict
from itertools import combinations


def _dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def _round(x):
    return float(f"{x:.8g}")


def _section(prefix, tag):
    records = []

    def add(topic, finding, method, limits, results, keywords, refs):
        records.append(dict(id=f"{prefix}-{len(records)+1:02d}", topic=topic,
                            finding=finding, method=method, limits=limits,
                            results=results, refs=refs.split(),
                            tags="mathematics/geometry/e8/" + tag, keywords=keywords))

    return records, add


def _graph(roots, dots, adj):
    rows, add = _section("NBR", "neighborhoods")
    ids = range(len(roots))
    graph = "EX-E8-01 WEB-G07"
    common = [[len(a & b) for b in adj] for a in adj]
    layers = Counter()
    overlaps = defaultdict(set)
    for i in ids:
        for j in ids:
            distance = 0 if i == j else 1 if j in adj[i] else 2 if common[i][j] else 3
            layers[distance] += 1
            overlaps[dots[i][j]].add(common[i][j])
    opposite = [r.index(-2) for r in dots]
    paths = {sum(common[k][j] for k in adj[i]) for i, j in enumerate(opposite)}
    assert min(paths) > 0 and layers[3] == len(roots)
    assert all(common[i][j] == 0 for i, j in enumerate(opposite))
    counts = [layers[k] for k in range(4)]
    add("How far apart are the roots in graph steps?",
        f"Of all ordered pairs, {counts[2]} need two edges. Only the {counts[3]} antipodal pairs need three.",
        "Join roots with dot product one. Remove self and neighbors, then find pairs sharing a neighbor. Check a three-step route for every remaining antipode.",
        "Counts include both directions. A graph step has unit cost regardless of projected length.",
        {"ordered_pairs_by_distance": counts}, "diameter graph paths antipodes", graph)
    assert all(len(x) == 1 for x in overlaps.values())
    sizes = [next(iter(overlaps[k])) for k in (1, 0, -1)]
    add("What does a shared neighbor count identify?",
        f"Root pairs at dot products 1, 0 and −1 share {sizes[0]}, {sizes[1]} and {sizes[2]} neighbors respectively. The latter two both have graph distance two.",
        "Intersect the dot-one neighborhoods for every pair and group the intersection sizes by inner product.",
        "Distinct overlap counts identify an angle class only on this complete graph.",
        {"dot": [1, 0, -1], "common": sizes}, "angle overlap graph distance", graph)
    assert len(paths) == 1
    n = next(iter(paths))
    add("Shortest paths between opposite roots",
        f"Each antipode has {n} shortest three-step routes. A uniformly random three-step walk reaches it with probability {_round(n/len(adj[0])**3)}.",
        "For each first step sum the common-neighbor counts with the target antipode. Divide by degree cubed.",
        "The walk allows immediate returns and chooses independently at each step.",
        {"routes": n, "probability": _round(n/len(adj[0])**3)}, "random walk antipodes probability", graph)

    integer = {i for i, x in enumerate(roots) if all(t == int(t) for t in x)}
    family = Counter()
    extensions = Counter()
    for i in ids:
        for j in adj[i]:
            if j <= i:
                continue
            pair = adj[i] & adj[j]
            for k in pair:
                if k > j:
                    family[sum(t in integer for t in (i, j, k))] += 1
                    extensions[len(pair & adj[k])] += 1
    histogram = [family[i] for i in range(4)]
    add("Mixed triangles in the E8 graph",
        f"Among {sum(histogram)} triangles, {family[1]+family[2]} mix integer and half-integer roots. Triangles with exactly one integer root are most common.",
        "Enumerate triples i < j < k with all three inner products one. Count vertices with integral coordinates in each.",
        "The triangle total is geometric. Family labels use the archive's coordinate basis.",
        {"triangles_by_integer_count": histogram}, "triangles integer families adjacency", "EX-E8-01 WEB-G06")
    assert len(extensions) == 1
    fourth = next(iter(extensions))
    tetra = sum(extensions.values()) * fourth // 4
    add("How many tetrahedra share a triangle?",
        f"Every triangle admits {fourth} fourth vertices at the edge distance. The catalogue contains {tetra} regular tetrahedra at that distance.",
        "Intersect the three dot-one neighborhoods of each triangle. Sum the sizes and divide by the four faces per tetrahedron.",
        "Only tetrahedra with squared edge length two are counted.",
        {"extensions_per_triangle": fourth, "tetrahedra": tetra}, "simplices tetrahedra cliques", graph)
    diagonals = Counter()
    for i, j in combinations(ids, 2):
        if common[i][j] > 1 and j not in adj[i]:
            pair = adj[i] & adj[j]
            diagonals[sum(len(pair - adj[k]) - 1 for k in pair) // 2] += 1
    squares = sum(k * count for k, count in diagonals.items()) // 2
    assert len(diagonals) == 1
    add("Four-step loops without shortcuts",
        f"The graph contains {squares} chordless squares. Every orthogonal pair forms a diagonal in {next(iter(diagonals))} of them.",
        "For each nonedge choose two nonadjacent common neighbors. Divide the total by two because each loop has two diagonals.",
        "Closed walks that repeat vertices or have a direct diagonal edge are excluded.",
        {"squares": squares, "diagonal_pairs": sum(diagonals.values())}, "loops chordless squares adjacency", graph)
    from_integer = {len(adj[i] & integer) for i in integer}
    from_half = {len(adj[i] & integer) for i in set(ids) - integer}
    assert len(from_integer) == len(from_half) == 1
    a, b = from_integer.pop(), from_half.pop()
    add("One step between coordinate families",
        f"An integer root has {a} integer neighbors. A half-integer root has {b}. One uniform step multiplies a difference in integer-family probability by {_round((a-b)/len(adj[0]))}.",
        "Count integral neighbors of each vertex. Subtract the two conditional integer probabilities for the two-state transition.",
        "The contraction describes the family proportion only. The full distribution can retain other modes.",
        {"integer_neighbors": [a, b], "transition_contrast": _round((a-b)/len(adj[0]))},
        "mixing families probabilities", "SPH-04 EX-E8-01")
    gains = []
    for degree in (1, 2):
        values = [[x**degree - (0.25 if degree == 2 else 0) for x in row] for row in roots]
        totals = [[sum(values[j][k] for j in adj[i]) for k in range(8)] for i in ids]
        ratio = {s/v for row, total in zip(values, totals) for v, s in zip(row, total) if v}
        assert len(ratio) == 1 and all(s == 0 for row, total in zip(values, totals)
                                       for v, s in zip(row, total) if not v)
        gains.append(int(ratio.pop()))
    add("Neighbor averaging attenuates different fields",
        f"Neighbor sums multiply each coordinate by {gains[0]} and each centered squared coordinate by {gains[1]}. The second pattern therefore fades faster under repeated averaging.",
        "On each axis sum x and x²−1/4 over adjacent roots. Compare with the central value and check zero entries separately.",
        "The second calculation uses diagonal quadratics. General nonlinear signals need their own analysis.",
        {"neighbor_sum_factors": gains, "degree": len(adj[0])}, "graph filters smoothing variance", "SPH-07 EX-E8-01")
    lines = [i for i in ids if i < opposite[i]]
    triangles = Counter(dots[i][j]*dots[j][k]*dots[k][i] for i, j, k in combinations(lines, 3))
    add("Can three unoriented lines all face each other?",
        f"On the antipodal quotient, {triangles[1]} fully linked triangles can have all three overlaps positive. For {triangles[-1]} the sign product forbids this.",
        "Keep one signed representative per antipodal pair. Multiply the three pairwise inner products for each triple. Flipping one representative changes two signs.",
        "Ignore zero products. The test concerns a single triple, with orientations free to change between triples.",
        {"positive": triangles[1], "negative": triangles[-1]}, "signs triangles antipodal quotient", "EX-E8-01 WEB-G13")
    # In the graph induced by the neighbors of i, each opposite pair sums to i.
    complements = Counter()
    for i in ids:
        for j in adj[i]:
            complements[sum(dots[j][k] == -1 for k in adj[i])] += 1
    assert set(complements) == {1}
    add("Paired neighbors with a shared midpoint",
        f"At each root the neighbors form {len(adj[0])//2} disjoint pairs whose vectors sum to the central root. Across all centers there are {complements[1]//2} pairings.",
        "For a neighbor y of x count neighbors z of x with y·z = −1. The three dot products give squared norm zero for x−y−z.",
        "The pairing depends on the selected center and acts about x/2.",
        {"pairs_per_center": len(adj[0])//2, "pairings": complements[1]//2}, "midpoint pairs neighbors sums", graph)
    return rows


def _project(roots, mode=1):
    """Fourier projection of the first coordinate orbit in research/models.js."""
    mirrors = [(0.5, -0.5, -0.5, -0.5, -0.5, -0.5, -0.5, 0.5),
               (1, 1, 0, 0, 0, 0, 0, 0)]
    mirrors += [tuple((j == i+1) - (j == i) for j in range(8)) for i in range(6)]
    vertex = [1] + [0]*7
    axes = [0j]*8
    for j in range(30):
        phase = cmath.exp(2j * math.pi * j * mode / 30)
        axes = [x + phase*y for x, y in zip(axes, vertex)]
        for normal in mirrors:
            amount = _dot(vertex, normal)
            vertex = [x - amount*a for x, a in zip(vertex, normal)]
    p, q = [x.real for x in axes], [x.imag for x in axes]
    norm_p, norm_q = math.sqrt(_dot(p, p)), math.sqrt(_dot(q, q))
    return [complex(_dot(x, p)/norm_p, _dot(x, q)/norm_q) for x in roots]


def _plane(roots, dots):
    rows, add = _section("PLN", "projection")
    base = "ROT-09 WEB-G18"
    stability = "ROT-10 PKT-06"
    z = _project(roots)
    radii = sorted({_round(abs(x)) for x in z})
    spokes = Counter(round(math.degrees(cmath.phase(t))/6) % 60 for t in z)
    assert max(abs((t/abs(t))**60-1) for t in z) < 1e-10
    add("Angular ties in the Coxeter plane",
        f"The {len(z)} points occupy {len(spokes)} rays with {min(spokes.values())} roots apiece. A bearing cannot identify a root.",
        "Use the plane in research/models.js. Follow e₁ for 30 Coxeter steps and normalize the cosine and sine sums at mode one separately. Check every bearing against a six-degree grid.",
        "The zero of angle is tied to this choice of axes.",
        {"rays": len(spokes), "multiplicities": sorted(set(spokes.values()))}, "angles bearing ambiguity", base)
    power = [abs(t)**2/2 for t in z]
    add("How much root energy survives the projection?",
        f"The mean fraction is {_round(sum(power)/len(z))}. Individual fractions range from {_round(min(power))} to {_round(max(power))}.",
        "Project each root as in PLN-01. Divide squared planar length by squared original length two.",
        "These orthogonal projection energies precede any resizing for a display.",
        {"lowest": _round(min(power)), "highest": _round(max(power)), "mean": _round(sum(power)/len(z))},
        "radius energy retention", "SPH-05 WEB-G18")
    planes = [_project(roots, mode) for mode in (1, 7, 11, 13)]
    residual = max(abs(sum(abs(t)**2 for t in row)-2) for row in zip(*planes))
    all_radii = Counter(len({_round(abs(t)) for t in row}) for row in zip(*planes))
    add("Combining four complementary planes",
        f"All {len(z)} roots recover total squared length two to within 10⁻¹² across the four planes. Each root visits {min(all_radii)} distinct radii.",
        "Repeat the first-axis orbit sums in PLN-01 with Fourier modes 1, 7, 11 and 13. Add the four squared lengths per root and count radii to eight significant figures.",
        "Keep the correspondence between rows. Four unrelated planar images supply no such matching.",
        {"within_tolerance": sum(abs(sum(abs(t)**2 for t in row)-2)<1e-12 for row in zip(*planes)),
         "radii_per_root": sorted(all_radii)}, "fourier modes energy decomposition", "WEB-G18 SPH-01")
    assert residual < 1e-12 and len(all_radii) == 1
    distances = [[abs(x-y) for x in z] for y in z]
    edge = Counter(_round(distances[i][j]) for i, j in combinations(range(len(z)), 2)
                   if dots[i][j] == 1)
    assert sorted(edge) == radii and len(set(edge.values())) == 1
    add("The edge lengths reproduce the ring radii",
        f"The {sum(edge.values())} projected edges fall into {len(edge)} lengths matching the root radii. Each length occurs {min(edge.values())} times.",
        "For each unordered pair of dot product one measure planar distance in PLN-01 and compare with the radii at eight significant figures.",
        "An edge difference is itself a root. Arbitrary chords need not have these lengths.",
        {"lengths": radii, "edges_per_length": min(edge.values())}, "edges radii chords", "EX-E8-01 WEB-G18")
    nearest = Counter()
    for i, row in enumerate(distances):
        gap = min(d for j, d in enumerate(row) if i != j)
        kinds = {dots[i][j] for j, d in enumerate(row) if abs(d-gap)<1e-10}
        assert len(kinds) == 1
        nearest[kinds.pop()] += 1
    add("Nearest on the screen versus adjacent in E8",
        f"Only {nearest[1]} roots have graph neighbors as their closest displayed points. For {nearest[-1]} the closest dots represent roots with negative inner product.",
        "Take all nearest ties within 10⁻¹⁰ in PLN-01. Check that ties agree on the original inner product. Count each source once.",
        "This describes Euclidean screen distance before rendering or pixel rounding.",
        {"negative": nearest[-1], "orthogonal": nearest[0], "adjacent": nearest[1]},
        "nearest adjacency distortion", "EX-E8-01 ROT-10")

    def hits(points):
        # Require a unique minimum, with a margin against floating-point ties.
        return sum(abs(point-z[i])+1e-10 < min(abs(point-q) for j, q in enumerate(z) if i != j)
                   for i, point in enumerate(points))

    method = " Use nearest unmodified PLN-01 point, rejecting ties within 10⁻¹⁰."
    gains = [0.9, 0.95, 1.05, 1.1]
    scores = [hits(s*x for x in z) for s in gains]
    add("Unequal effects of enlargement and shrinkage",
        f"Shrinking by 10% retains {scores[0]} labels. Enlargement by 10% retains {scores[-1]}.",
        "Scale both axes about zero by each listed gain." + method,
        "Each gain is a separate trial. The receiver has no automatic scale correction.",
        {"gains": gains, "correct": scores}, "scale calibration gain", stability)
    stretched = [hits(complex(s*x.real, x.imag) for x in z) for s in gains]
    add("Aspect ratio can undo a correct label",
        f"Enlarging only the horizontal axis by 10% preserves {stretched[-1]} labels compared with {scores[-1]} for uniform enlargement.",
        "Multiply the real coordinate alone by each gain." + method,
        "An axis stretch depends on the orientation of the drawing.",
        {"horizontal_gains": gains, "correct": stretched}, "aspect ratio anisotropy", stability)
    angles = [4, 5, 5.5, 7, 12]
    scores = [hits(x*cmath.exp(1j*math.radians(a)) for x in z) for a in angles]
    add("A six-degree half step is too optimistic",
        f"Already at five degrees only {scores[1]} labels survive, even though twelve degrees separates successive positions on a ring.",
        "Rotate all points by the listed angles." + method,
        "Knowing the ring in advance would remove competition from the other rings.",
        {"degrees": angles, "correct": scores}, "rotation angular tolerance", "ROT-10 PKT-07")
    rotated = [x*cmath.exp(2j*math.pi/30) for x in z]
    fits = sum(min(abs(p-q) for q in z)<1e-10 for p in rotated)
    add("A perfect geometric fit with wrong labels",
        f"After a twelve-degree turn, {fits} positions match the template within 10⁻¹⁰ and {scores[-1]} keep their own labels.",
        "Rotate PLN-01 through 12 degrees. Compare distance to the closest template with distance to the original point.",
        "With no marked orientation the point set alone cannot flag this rotation.",
        {"degrees": 12, "template_hits": fits, "original_ids": scores[-1]},
        "symmetry orientation correspondence", "PKT-07 WEB-G18")
    observed = [1.12*x*cmath.exp(0.27j) + (0.08-0.09j) for x in z]
    center = sum(observed)/len(z)
    scale = (observed[0]-center)/z[0]
    before = hits(observed)
    after = hits((x-center)/scale for x in observed)
    add("One marked root restores a displaced display",
        f"Using the full centroid and one marked point raises correct assignments from {before} to {after}.",
        "Transform each PLN-01 point to 1.12 exp(0.27i) z + 0.08 − 0.09i. Subtract the centroid and divide by the observed centered first point over its original value." + method,
        "Requires a complete set and a similarity without reflection. A missing region can bias the centroid.",
        {"before": before, "after": after}, "centering registration orientation", "ROT-09 ORI-04")
    return rows


def _split(groups, probe):
    result = []
    for group in groups:
        if len(group) == 1:
            result.append(group)
            continue
        bins = defaultdict(list)
        for i in group:
            bins[probe[i]].append(i)
        result.extend(bins.values())
    return result


def _pairs(groups):
    return sum(len(g)*(len(g)-1)//2 for g in groups)


def _schedule(bank):
    """Each reading subdivides the current list of indistinguishable groups."""
    groups = [range(len(bank))]
    order, totals = [], []
    while len(groups) < len(bank):
        best = min(range(len(bank)), key=lambda i: _pairs(_split(groups, bank[i])))
        if best in order:
            raise ValueError("A probe bank cannot resolve this catalogue")
        groups = _split(groups, bank[best])
        totals.append(len(groups))
        order.append(best)
    return order, totals


def _depths(bank, candidates, depth=0):
    if len(candidates) == 1:
        yield depth
        return
    split = min((_split([candidates], probe) for probe in bank), key=_pairs)
    if len(split) == 1:
        raise ValueError("No discriminating probe")
    for group in split:
        yield from _depths(bank, group, depth+1)


def _readouts(dots):
    rows, add = _section("ANC", "readout")
    anchors = "SPH-05 WEB-G17"
    finite = "PKT-05 WEB-G17"
    ids = range(len(dots))
    groups = _split([ids], dots[0])
    sizes = sorted(map(len, groups))
    add("Ambiguity from one root as a reference",
        f"One exact inner product leaves {sizes[-1]} candidates in its largest group and identifies {sizes.count(1)} labels outright.",
        "Measure every archived root by its dot product with the first root. Sort the group sizes from smallest to largest.",
        "Dot products use the unnormalized root coordinates and assume a known sign.",
        {"group_sizes": sizes, "unresolved_pairs": _pairs(groups)},
        "reference probes inner products", anchors)
    pair_profiles = defaultdict(set)
    for i in ids:
        partition = _split(groups, dots[i])
        pair_profiles[dots[0][i]].add((len(partition), _pairs(partition)))
    assert all(len(x) == 1 for x in pair_profiles.values())
    aligned, orthogonal, oblique = [next(iter(pair_profiles[d])) for d in (2, 0, 1)]
    add("Equal numbers of readouts can hide unequal ambiguity",
        f"An orthogonal and a 60-degree second probe both give {orthogonal[0]} distinct signatures. They leave {orthogonal[1]} and {oblique[1]} colliding pairs respectively.",
        "Pair the first root with each possible second probe. Count unordered pairs of inputs sharing the same two dot products. Group results by probe angle.",
        "Pair counts penalize large groups more strongly than the number of signatures does.",
        {"repeated": list(aligned), "orthogonal": list(orthogonal), "sixty_degrees": list(oblique)},
        "orientation ambiguity collisions", "SPH-06 WEB-G17")

    policy = ("Measure a dot product with the root minimizing unresolved unordered pairs "
              "after the reading, breaking ties in archive order. Use one-based probe IDs.")
    order, totals = _schedule(dots)
    k = len(order)
    raw = list(zip(*(dots[i] for i in order)))
    add("Selecting references by the pairs still tied",
        f"The greedy schedule separates every root in {k} signed dot products. After {k-1} it has {totals[-2]} distinct signatures.",
        policy + " Start with all candidates and append each signed dot product.",
        "This exhibits one schedule. It gives no global lower bound and does not recover a general vector.",
        {"probes": [i+1 for i in order], "distinct_by_step": totals},
        "greedy identification fixed schedule", finite)
    first = next(m for m in range(1, len(dots)+1) if len(set(zip(*dots[:m]))) == len(dots))
    naive = len(set(zip(*dots[:k])))
    add("What happens if probes follow file order?",
        f"The first {k} probes yield {naive} distinct signatures. File order first separates all roots at {first} probes.",
        "Use the original archive order for both measurements and targets. Count distinct signed dot-product tuples after each appended reference.",
        "This baseline changes with the row ordering even for identical geometry.",
        {"matched_budget": k, "distinct": naive, "first_complete": first},
        "ordering reference selection baseline", "SPH-05 PKT-04")
    signs = [[(x > 0) - (x < 0) for x in row] for row in dots]
    sign_order, sign_counts = _schedule(signs)
    binary = [[int(x > 0) for x in row] for row in dots]
    binary_order, binary_counts = _schedule(binary)
    add("The information carried by an exact zero",
        f"Three-valued signs separate the catalogue in {len(sign_order)} greedy probes. Treating zero as negative instead requires {len(binary_order)} in this run.",
        policy + " Rerun separately using sign with a zero state and the binary positive test.",
        "The three-valued reader needs exact zero detection. A noisy threshold changes its behavior.",
        {"sign_probes": [i+1 for i in sign_order], "binary_probes": [i+1 for i in binary_order],
         "distinct_at_sign_budget": [sign_counts[-1], binary_counts[len(sign_order)-1]]},
        "threshold sign quantization", anchors)
    adaptive = list(_depths(dots, ids))
    depth_histogram = [adaptive.count(i) for i in range(1, max(adaptive)+1)]
    mean = _round(sum(adaptive)/len(adaptive))
    fixed_cost = 0
    partition = [ids]
    for i in order:
        fixed_cost += sum(len(g) for g in partition if len(g)>1)
        partition = _split(partition, dots[i])
    fixed_mean = _round(fixed_cost/len(ids))
    add("Letting each answer choose the next probe",
        f"An adaptive signed reader uses {mean} probes on average and at most {max(adaptive)}. The ANC-03 schedule averages {fixed_mean} with the same stopping rule.",
        policy + " Restrict the objective to surviving labels on each branch. Stop both readers at a singleton and weight each label equally.",
        "A receiver needs feedback and may branch incorrectly after a single measurement error.",
        {"labels_by_depth_from_one": depth_histogram, "mean": mean, "fixed_mean": fixed_mean},
        "adaptive feedback depth", "WEB-G17 PKT-05")
    remaining = [len({s[:j]+s[j+1:] for s in raw}) for j in range(k)]
    add("Unequal damage from losing one probe",
        f"Deleting one known probe from the signed schedule leaves between {min(remaining)} and {max(remaining)} signatures. No deletion retains the full catalogue.",
        "Repeat ANC-03. Delete each signature coordinate in turn, preserving the order of the others.",
        "A known missing reading differs from an unknown erroneous reading.",
        {"distinct_after_each_loss": remaining}, "erasure coverage probes", "WEB-G10 SPH-06")
    normalized = {tuple(v/max(map(abs, x)) for v in x) for x in raw}
    centered = {tuple(v-x[0] for v in x) for x in raw}
    add("A common offset is different from a common gain",
        f"Dividing each response by its maximum absolute value preserves {len(normalized)} signatures. Subtracting its first reading preserves {len(centered)}.",
        "For the ANC-03 tuples separately quotient out one unknown positive scale or one additive offset. Count normalized tuples exactly.",
        "A common scale must be positive and nonzero. Channel-specific gains are outside this comparison.",
        {"positive_gain": len(normalized), "common_offset": len(centered)},
        "calibration gain offset invariance", "SPH-05 SPR-06")
    magnitudes = Counter(tuple(map(abs, x)) for x in raw)
    separated = sum(n == 2 for n in magnitudes.values())
    add("Magnitude loss beyond the antipodal ambiguity",
        f"Removing signs leaves {len(magnitudes)} classes for {len(ids)//2} root lines. Only {separated} classes isolate a single antipodal pair.",
        "Use ANC-03 in the same order and take absolute values component by component. Count classes of size two.",
        "A different probe design may distinguish more lines. Opposite roots always share these magnitudes.",
        {"classes": len(magnitudes), "one_line": separated, "largest": max(magnitudes.values())},
        "magnitudes polarity antipodes", "SPH-09 PKT-02")
    unordered = Counter(tuple(sorted(x)) for x in raw)
    add("Why probe names must travel with readings",
        f"Sorting the {k} signed readings within each observation leaves {len(unordered)} signatures. The largest describes {max(unordered.values())} different roots.",
        "Sort each ANC-03 tuple numerically before grouping. Retain repeated amplitudes with their multiplicities.",
        "Sorting models an independent unknown permutation per observation. A fixed wiring permutation can be calibrated.",
        {"multisets": len(unordered), "largest": max(unordered.values()),
         "singletons": sum(n == 1 for n in unordered.values())}, "permutation order metadata", anchors)
    return rows


def studies(archive):
    roots = archive["e8_reproduction"]["roots"]
    if len(roots) != 240 or len(set(map(tuple, roots))) != 240:
        raise ValueError("Expected the full E8 catalogue")
    dots = [[_dot(x, y) for y in roots] for x in roots]
    adj = [{i for i, d in enumerate(row) if d == 1} for row in dots]
    return {"e8_graph_geometry": _graph(roots, dots, adj),
            "e8_plane_stability": _plane(roots, dots),
            "e8_anchor_readout": _readouts(dots)}
