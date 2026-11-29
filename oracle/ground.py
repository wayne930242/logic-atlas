"""Independent oracle for logic-atlas/ground: discernibility on random finite structures and
partial-ground closure on random ground graphs. Written from the definitions, not ported from the
TypeScript engine. Standard library only; run from the repository root:

    python3 -I oracle/ground.py [--break-truth]

Writes oracle/fixtures/ground.json after validating every result a second way.
"""

import itertools
import json
import platform
import random
import sys
from pathlib import Path

SEED = 20261130
OUT = Path(__file__).resolve().parent / "fixtures" / "ground.json"


# ---- discernibility -------------------------------------------------------------------------

def random_structure(rng, k):
    n = rng.randint(2, 5)
    xs = [f"o{i}" for i in range(n)]
    props = []
    for p in range(rng.randint(0, 3)):
        ext = [x for x in xs if rng.random() < 0.5]
        props.append({"id": f"P{p}", "qualitative": rng.random() < 0.8, "extension": ext})
    rels = []
    for r in range(rng.randint(1, 3)):
        style = rng.choice(["random", "symmetric-irreflexive", "reflexive", "equivalence"])
        pairs = set()
        for a in xs:
            for b in xs:
                if style == "random" and rng.random() < 0.35:
                    pairs.add((a, b))
                elif style == "symmetric-irreflexive" and a < b and rng.random() < 0.5:
                    pairs.update({(a, b), (b, a)})
                elif style == "reflexive" and (a == b or rng.random() < 0.3):
                    pairs.add((a, b))
        if style == "equivalence":
            block = {x: rng.randint(0, 1) for x in xs}
            pairs = {(a, b) for a in xs for b in xs if block[a] == block[b]}
        rels.append({"id": f"R{r}", "qualitative": rng.random() < 0.85,
                     "pairs": sorted([list(p) for p in pairs])})
    return {"id": f"structure-{k}", "individuals": xs, "properties": props, "relations": rels}


def automorphic(s, a, b):
    """Some permutation preserving every qualitative property and relation sends a to b."""
    xs = s["individuals"]
    qp = [set(p["extension"]) for p in s["properties"] if p["qualitative"]]
    qr = [set(map(tuple, r["pairs"])) for r in s["relations"] if r["qualitative"]]
    for perm in itertools.permutations(xs):
        f = dict(zip(xs, perm))
        if f[a] != b:
            continue
        if all((x in p) == (f[x] in p) for p in qp for x in xs) and \
           all(((x, y) in r) == ((f[x], f[y]) in r) for r in qr for x in xs for y in xs):
            return True
    return False


def irreflexive(xs, pairs):
    return all((x, x) not in pairs for x in xs)


def reflexive(xs, pairs):
    return all((x, x) in pairs for x in xs)


def discern(s, a, b):
    xs = s["individuals"]
    rels = [(r, set(map(tuple, r["pairs"]))) for r in s["relations"]]
    quals = [p for p in s["properties"] if p["qualitative"]]
    diff = [p for p in quals if (a in p["extension"]) != (b in p["extension"])]
    qrels = [(r, ps) for r, ps in rels if r["qualitative"]]
    witness = next((r["id"] for r, ps in rels if (a, b) in ps and irreflexive(xs, ps)), None)
    return {
        "a": a, "b": b,
        "sharesQualitative": not diff,
        "propertyDiscernible": bool(diff),
        "absolute": a != b and not automorphic(s, a, b),
        "relative": any((a, b) in ps and (b, a) not in ps for _, ps in qrels),
        "weak": a != b and any((a, b) in ps and ((a, a) not in ps or (b, b) not in ps) for _, ps in qrels),
        "irreflexiveWitness": witness,
        "allReflexive": all(reflexive(xs, ps) for _, ps in rels if (a, b) in ps),
    }


def validate_pair(s, row):
    """The same verdicts a second way: orbits by brute-force images of every individual, the rest by counting."""
    xs = s["individuals"]
    a, b = row["a"], row["b"]
    # Orbit of a as the set of images over all automorphisms (computed without fixing the image).
    qp = [frozenset(p["extension"]) for p in s["properties"] if p["qualitative"]]
    qr = [frozenset(map(tuple, r["pairs"])) for r in s["relations"] if r["qualitative"]]
    orbit = set()
    for perm in itertools.permutations(xs):
        f = dict(zip(xs, perm))
        if all(frozenset(f[x] for x in p) == p for p in qp) and \
           all(frozenset((f[x], f[y]) for x, y in r) == r for r in qr):
            orbit.add(f[a])
    assert row["absolute"] == (a != b and b not in orbit), ("absolute", s["id"], a, b)
    counts = sum(1 for p in s["properties"] if p["qualitative"] and a != b and len({a, b} & set(p["extension"])) == 1)
    assert row["propertyDiscernible"] == (counts > 0) and row["sharesQualitative"] == (counts == 0), ("property", s["id"], a, b)
    # Relative, weak and the reflexivity clause from 0/1 matrices instead of pair sets.
    idx = {x: i for i, x in enumerate(xs)}
    mats = []
    for r in s["relations"]:
        m = [[0] * len(xs) for _ in xs]
        for x, y in r["pairs"]:
            m[idx[x]][idx[y]] = 1
        mats.append((r, m))
    i, j = idx[a], idx[b]
    rel = sum(m[i][j] * (1 - m[j][i]) for r, m in mats if r["qualitative"])
    weak = sum(m[i][j] * (2 - m[i][i] - m[j][j]) for r, m in mats if r["qualitative"]) if a != b else 0
    refl = [all(m[k][k] for k in range(len(xs))) for r, m in mats if m[i][j]]
    assert row["relative"] == (rel > 0), ("relative", s["id"], a, b)
    assert row["weak"] == (weak > 0), ("weak", s["id"], a, b)
    assert row["allReflexive"] == all(refl), ("reflexive", s["id"], a, b)
    wit = [r["id"] for r, m in mats if m[i][j] and not any(m[k][k] for k in range(len(xs)))]
    assert row["irreflexiveWitness"] == (wit[0] if wit else None), ("witness", s["id"], a, b)


# ---- ground graphs --------------------------------------------------------------------------

def random_graph(rng, k):
    n = rng.randint(3, 9)
    sets = []
    for _ in range(rng.randint(2, n + 1)):
        grounded = rng.randrange(n)
        # Mostly earlier facts ground later ones, so many graphs are acyclic; a few edges go back.
        pool = [v for v in range(n) if v < grounded or rng.random() < 0.08]
        members = sorted(rng.sample(pool, rng.randint(1, min(3, len(pool))))) if pool else []
        if rng.random() < 0.15:
            members = []
        sets.append({"grounded": grounded, "members": members})
    return {"id": f"graph-{k}", "n": n, "sets": sets}


def edges(g):
    out = {v: set() for v in range(g["n"])}
    for s in g["sets"]:
        for m in s["members"]:
            out[m].add(s["grounded"])
    return out


def reach(g):
    """reach[u] = facts u partially grounds under transitivity (at least one step), by DFS."""
    succ = edges(g)
    out = {}
    for u in range(g["n"]):
        seen, stack = set(), list(succ[u])
        while stack:
            v = stack.pop()
            if v not in seen:
                seen.add(v)
                stack.extend(succ[v])
        out[u] = seen
    return out


def cycle_length(g, v):
    """Shortest number of partial-ground steps from v back to v, by breadth-first search."""
    succ = edges(g)
    frontier, dist = [v], {v: 0}
    while frontier:
        nxt = []
        for u in frontier:
            for w in sorted(succ[u]):
                if w == v:
                    return dist[u] + 1
                if w not in dist:
                    dist[w] = dist[u] + 1
                    nxt.append(w)
        frontier = nxt
    return None


def closure(g):
    r = reach(g)
    succ = edges(g)
    n = g["n"]
    return {
        "id": g["id"], "n": n, "sets": g["sets"],
        "transitive": {
            "selfGrounding": [v for v in range(n) if v in r[v]],
            "cycleLength": {str(v): cycle_length(g, v) for v in range(n) if v in r[v]},
            "partial": {str(v): sorted(u for u in range(n) if v in r[u]) for v in range(n)},
        },
        "direct": {
            "selfGrounding": [v for v in range(n) if v in succ[v]],
            "partial": {str(v): sorted({m for s in g["sets"] if s["grounded"] == v for m in s["members"]}) for v in range(n)},
        },
    }


def validate_graph(row):
    """Warshall's algorithm on the adjacency matrix, and boolean matrix powers for cycle lengths."""
    n = row["n"]
    adj = [[False] * n for _ in range(n)]
    for s in row["sets"]:
        for m in s["members"]:
            adj[m][s["grounded"]] = True
    t = [r[:] for r in adj]
    for k in range(n):
        for i in range(n):
            if t[i][k]:
                for j in range(n):
                    t[i][j] = t[i][j] or t[k][j]
    assert row["transitive"]["selfGrounding"] == [v for v in range(n) if t[v][v]], ("self", row["id"])
    for v in range(n):
        assert row["transitive"]["partial"][str(v)] == [u for u in range(n) if t[u][v]], ("partial", row["id"], v)
    power = [r[:] for r in adj]
    first = {}
    for k in range(1, n + 1):
        for v in range(n):
            if power[v][v] and v not in first:
                first[v] = k
        power = [[any(power[i][m] and adj[m][j] for m in range(n)) for j in range(n)] for i in range(n)]
    assert row["transitive"]["cycleLength"] == {str(v): first[v] for v in sorted(first)}, ("cycle", row["id"])
    assert row["direct"]["selfGrounding"] == [v for v in range(n) if adj[v][v]], ("direct self", row["id"])


def main():
    rng = random.Random(SEED)
    structures = []
    for k in range(40):
        s = random_structure(rng, k)
        s["pairs"] = [discern(s, a, b) for a in s["individuals"] for b in s["individuals"]]
        structures.append(s)
    graphs = [closure(random_graph(rng, k)) for k in range(60)]
    if "--break-truth" in sys.argv:
        structures[0]["pairs"][1]["absolute"] = not structures[0]["pairs"][1]["absolute"]
    try:
        for s in structures:
            for row in s["pairs"]:
                validate_pair(s, row)
        for g in graphs:
            validate_graph(g)
    except AssertionError as error:
        print(f"validation failed: {error}", file=sys.stderr)
        sys.exit(1)
    kinds = {key: sorted({row[key] for s in structures for row in s["pairs"]}) for key in ("absolute", "relative", "weak", "allReflexive")}
    for key, values in kinds.items():
        if values != [False, True]:
            print(f"validation failed: {key} never varies", file=sys.stderr)
            sys.exit(1)
    fixture = {"generator": {"seed": SEED, "python": platform.python_version()}, "structures": structures, "graphs": graphs}
    OUT.write_text(json.dumps(fixture, ensure_ascii=False, indent=1) + "\n")
    print(f"wrote {OUT.relative_to(Path.cwd()) if OUT.is_relative_to(Path.cwd()) else OUT}: {len(structures)} structures, {len(graphs)} graphs")


if __name__ == "__main__":
    main()
