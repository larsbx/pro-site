"""Independent, exact replay of psc-renewal-certificate-v1.

The Mojo producer borrows the normalized bounded BPA, then lifts orientation.
This oracle independently expands the literal words, recomputes every
Parikh cut, verifies each occurrence address, reconstructs all reachable
states, and compares the complete canonical stream. It does not import the
BPA reference or the producer's graph. Refusal, malformed or truncated input,
unreachable suffix records, and forged metadata are rejected.

A successful replay is an exact finite certificate for one literal
substitution and its terminal-child swap closure, not an all-PIP theorem.
"""
from __future__ import annotations

import argparse
import itertools
import json
import re
from collections import deque
from pathlib import Path
from typing import Iterator, TextIO

SCHEMA = "psc-renewal-certificate-v1"
SCOPE = "one_literal_substitution_terminal_bpa"
Word = tuple[int, ...]
Pair = tuple[Word, Word]
Sigma = tuple[Word, Word, Word]


def require(ok: bool, message: str) -> None:
    if not ok:
        raise ValueError(message)


def sigma_value(value) -> Sigma:
    require(type(value) is list and len(value) == 3, "need three literal images")
    for word in value:
        require(type(word) is list and len(word) > 0, "nonempty image required")
        require(all(type(x) is int and 0 <= x < 3 for x in word), "invalid image letter")
    return tuple(tuple(w) for w in value)


def literal_sigma(text: str) -> Sigma:
    require(re.fullmatch(r"[012]+/[012]+/[012]+", text) is not None, "bad sigma")
    return sigma_value([[int(a) for a in w] for w in text.split("/")])


def check_revision(text: str) -> None:
    require(type(text) is str and re.fullmatch(r"[0-9a-f]{40}", text) is not None,
            "need full source revision")


def positive_bound(value: int) -> int:
    require(type(value) is int and 0 < value <= 99999999, "invalid budget")
    return value


def normalize(pair: Pair) -> Pair:
    return min(pair, pair[::-1])


def seeds() -> list[Pair]:
    return [((a, b), (b, a)) for a in range(3) for b in range(a + 1, 3)]


def counts(w: Word) -> list[int]:
    p = [0, 0, 0]
    for a in w:
        p[a] += 1
    return p


def defect(top: Word, bottom: Word) -> list[int]:
    a, b = counts(top), counts(bottom)
    return [x-y for x, y in zip(a, b)]


def labels_and_path(pair: Pair) -> tuple[list[int], list[int]]:
    u, v = pair
    require(len(u) == len(v) and len(u) > 0, "unequal or empty ordered return")
    labels, path, d = [], [0, 0, 0], [0, 0, 0]
    for i, (a, b) in enumerate(zip(u, v)):
        labels.append(3*a + b)
        d[a] += 1
        d[b] -= 1
        path.extend(d)
        require(d != [0, 0, 0] or i == len(u)-1, "not a first return")
    require(d == [0, 0, 0], "not balanced")
    return labels, path


def inflate(sigma: Sigma, word: Word) -> Word:
    return tuple(itertools.chain.from_iterable(sigma[a] for a in word))


def literal_row(sigma: Sigma, pair: Pair) -> tuple[list[Pair], list[int]]:
    if pair[0] == pair[1]:
        return [], []   # actual terminal-child convention
    u, v = (inflate(sigma, w) for w in pair)
    require(len(u) == len(v), "inflation is not balanced")
    d = [0, 0, 0]
    cuts = [0]
    for k, (a, b) in enumerate(zip(u, v), 1):
        d[a] += 1
        d[b] -= 1
        if d == [0, 0, 0]:
            cuts.append(k)
    require(cuts[-1] == len(u), "inflation has no final zero-return")
    return [(u[a:b], v[a:b]) for a, b in zip(cuts, cuts[1:])], cuts


def cut_addresses(sigma: Sigma, pair: Pair, cuts: list[int], parent: int) -> Iterator[dict]:
    """Locate every interior zero-return cut by literal level-one occurrences.

    Sequentially walk each original track, rather than consulting producer
    addresses. Exact prefix vectors split into scaled source defect plus
    the difference of within-image prefix populations.
    """
    positions = []
    for word in pair:
        runs = [0]
        pp = [[0, 0, 0]]
        for a in word:
            runs.append(runs[-1] + len(sigma[a]))
            q = pp[-1].copy()
            q[a] += 1
            pp.append(q)
        positions.append((runs, pp))
    j, k = 0, 0
    for c in cuts[1:-1]:
        tr, tp = positions[0]
        br, bp = positions[1]
        while tr[j+1] <= c:
            j += 1
        while br[k+1] <= c:
            k += 1
        a, b = pair[0][j], pair[1][k]
        da, db = c-tr[j], c-br[k]
        require(0 <= da < len(sigma[a]) and 0 <= db < len(sigma[b]),
                "bad literal within-image digit")
        d = [x-y for x, y in zip(tp[j], bp[k])]
        scaled = [sum(d[t]*sigma[t].count(i) for t in range(3)) for i in range(3)]
        correction = defect(sigma[a][:da], sigma[b][:db])
        require(sum(d) == j-k and all(x+y == 0 for x, y in zip(scaled, correction)),
                "zero-return affine ancestry mismatch")
        yield {"record": "cut", "parent": parent, "position": c,
               "source_indices": [j, k], "source_index_delta": j-k, "source_defect": d,
               "top_digits": [a, da], "bottom_digits": [b, db],
               "scaled_defect": scaled, "correction": correction}


class OrderedClosure:
    def __init__(self, sigma: Sigma, state_cap: int, length_cap: int, expansion_cap: int):
        for cap in (state_cap, length_cap, expansion_cap):
            positive_bound(cap)
        require(length_cap * max(map(len, sigma)) <= expansion_cap, "single-inflation cap")
        # Reconstruct the normalized carrier independently, adding each state
        # on enqueue. The first-occurrence list matches the producer's BFS.
        normal = seeds().copy()
        require(len(normal) <= state_cap and 2 <= length_cap, "initial seed cap")
        norm_id = {p: i for i, p in enumerate(normal)}
        growth = 0
        for p in normal:
            if p[0] == p[1]:
                continue
            growth += 2 * sum(len(sigma[a]) for a in p[0])
            require(growth <= expansion_cap, "ordered row cap")
            for q in literal_row(sigma, p)[0]:
                require(len(q[0]) <= length_cap, "first-return length cap")
                qn = normalize(q)
                if qn not in norm_id:
                    require(len(normal) < state_cap, "normalized state cap")
                    norm_id[qn] = len(normal)
                    normal.append(qn)
        # Literal ordered rows. They need not preserve normalization orientation.
        self.states, self.norm, self.sign = [], [], []
        for i, p in enumerate(normal):
            self.states.append(p)
            self.norm.append(i)
            self.sign.append(1)
            if p[0] != p[1]:
                self.states.append(p[::-1])
                self.norm.append(i)
                self.sign.append(-1)
        index = {p: i for i, p in enumerate(self.states)}
        require(len(index) == len(self.states), "duplicate ordered states")
        self.roots = [index[q] for p in seeds() for q in (p, p[::-1])]
        self.rows, self.cuts = [], []
        for p in self.states:
            cs, bd = literal_row(sigma, p)
            require(all(c in index for c in cs), "incomplete ordered support")
            self.rows.append([index[c] for c in cs])
            self.cuts.append(bd)
        self.expansion = growth
        # Independently prove the support is EXACT, not merely a forward-closed
        # superset, and record a canonical shortest discovery ancestry.
        n = len(self.states)
        self.depth, self.parent, self.ordinal, self.seed = ([-1]*n for _ in range(4))
        queue = deque(self.roots)
        for r in self.roots:
            self.depth[r], self.seed[r] = 0, r
        while queue:
            i = queue.popleft()
            for j, w in enumerate(self.rows[i]):
                if self.depth[w] < 0:
                    self.depth[w], self.parent[w], self.ordinal[w], self.seed[w] = (
                        self.depth[i]+1, i, j, self.seed[i])
                    queue.append(w)
        require(all(d >= 0 for d in self.depth), "unreachable oriented state")
        # Independently derive least labelled-coincidence distances.
        reverse = [[] for _ in range(n)]
        for i, row in enumerate(self.rows):
            for w in row:
                reverse[w].append(i)
        diagonal = [i for i, (u, v) in enumerate(self.states) if u == v]
        self.hit = [-1]*n
        for i in diagonal:
            self.hit[i] = 0
        queue = deque(diagonal)
        while queue:
            w = queue.popleft()
            for i in reverse[w]:
                if self.hit[i] < 0:
                    self.hit[i] = self.hit[w]+1
                    queue.append(i)

    def summary(self) -> dict:
        lengths = [len(p[0]) for p in self.states]
        return {"record": "summary", "ordered_state_count": len(self.states),
                "edge_count": sum(map(len, self.rows)),
                "cut_count": sum(max(0, len(row)-1) for row in self.rows),
                "max_first_return_length": max(lengths), "longest_state": lengths.index(max(lengths)),
                "max_discovery_depth": max(self.depth),
                "max_coincidence_depth": max(self.hit),
                "nonproductive_count": self.hit.count(-1), "ordered_expansion_units": self.expansion}

    def records(self, sigma: Sigma, source_revision: str, state_cap: int, length_cap: int,
                expansion_cap: int) -> Iterator[dict]:
        check_revision(source_revision)
        yield {"record": "header", "schema": SCHEMA, "scope": SCOPE, "source_revision": source_revision,
               "sigma": [list(w) for w in sigma], "normalized_state_cap": state_cap,
               "state_length_cap": length_cap, "ordered_expansion_cap": expansion_cap,
               "roots": self.roots}
        for i, pair in enumerate(self.states):
            labels, path = labels_and_path(pair)
            yield {"record": "state", "id": i, "normalized_id": self.norm[i], "orientation": self.sign[i],
                   "top": list(pair[0]), "bottom": list(pair[1]), "labels": labels,
                   "prefix_defect": path, "discovery_depth": self.depth[i], "discovery_parent": self.parent[i],
                   "discovery_ordinal": self.ordinal[i], "seed": self.seed[i], "coincidence_depth": self.hit[i]}
            for j, w in enumerate(self.rows[i]):
                yield {"record": "edge", "parent": i, "ordinal": j, "child": w,
                       "span": self.cuts[i][j:j+2]}
        for i, pair in enumerate(self.states):
            yield from cut_addresses(sigma, pair, self.cuts[i], i)
        yield self.summary()


def _no_duplicate_keys(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, f"duplicate JSON key {key}")
        result[key] = value
    return result


def parse_record(line: str) -> dict:
    require(bool(line.strip()), "blank JSONL line")
    obj = json.loads(line, object_pairs_hook=_no_duplicate_keys,
                     parse_constant=lambda x: (_ for _ in ()).throw(ValueError("nonfinite JSON")))
    require(type(obj) is dict, "record not an object")
    return obj


def equal_record(observed: dict, wanted: dict) -> bool:
    # Python bool/int and int/float equality would otherwise accept forged
    # field types, so compare canonical JSON rather than Python equality.
    return json.dumps(observed, sort_keys=True, separators=(",", ":")) == json.dumps(
        wanted, sort_keys=True, separators=(",", ":"))


def verify(stream: TextIO, expected_source: str, expected_sigma: Sigma) -> dict:
    check_revision(expected_source)
    head_line = stream.readline()
    require(bool(head_line), "missing header")
    head = parse_record(head_line)
    require(head.get("schema") == SCHEMA and head.get("scope") == SCOPE,
            "wrong certificate schema/scope")
    require(head.get("source_revision") == expected_source, "source revision mismatch")
    sigma = sigma_value(head.get("sigma"))
    require(sigma == expected_sigma, "literal substitution mismatch")
    caps = tuple(positive_bound(head.get(name)) for name in
                 ("normalized_state_cap", "state_length_cap", "ordered_expansion_cap"))
    closure = OrderedClosure(sigma, *caps)
    expected = closure.records(sigma, expected_source, *caps)
    require(equal_record(head, next(expected)), "forged header/seed IDs")
    for n, record in enumerate(expected, 2):
        raw = stream.readline()
        require(bool(raw), f"truncated certificate at line {n}")
        actual = parse_record(raw)
        require(equal_record(actual, record), f"forged or noncanonical line {n}: expected {record['record']}")
    require(stream.readline() == "", "extra records after canonical summary")
    return closure.summary()


def replay_long_witness(data: dict, expected_source: str, expected_sigma: Sigma) -> Pair:
    """Replay a compact retained literal ancestry, independent of any summary length."""
    require(set(data) == {"schema", "source_revision", "sigma", "corpus_index", "seed",
                         "cuts", "words", "length", "max_linf_defect"}, "wrong witness fields")
    check_revision(expected_source)
    require(data["schema"] == "psc-renewal-long-witness-v1" and
            data["source_revision"] == expected_source, "wrong witness schema/revision")
    sigma = sigma_value(data["sigma"])
    require(sigma == expected_sigma, "wrong witness substitution")
    require(type(data["corpus_index"]) is int and data["corpus_index"] >= 0,
            "invalid historically reported corpus index")
    seed = data["seed"]
    require(type(seed) is list and len(seed) == 2 and all(type(w) is list for w in seed) and
            all(type(x) is int and 0 <= x < 3 for w in seed for x in w), "invalid witness seed")
    pair = tuple(tuple(w) for w in seed)
    require(pair in [q for p in seeds() for q in (p, p[::-1])], "not an ordered swap seed")
    require(type(data["cuts"]) is list, "bad ancestry")
    for step in data["cuts"]:
        require(type(step) is list and len(step) == 3 and all(type(x) is int for x in step),
                "bad ancestry step")
        j, lo, hi = step
        cs, bd = literal_row(sigma, pair)
        require(0 <= j < len(cs) and bd[j:j+2] == [lo, hi], "forged literal ancestry")
        pair = cs[j]
    _, path = labels_and_path(pair)
    words = ["".join(map(str, w)) for w in pair]
    require(data["words"] == words, "actual retained words mismatch")
    require(type(data["length"]) is int and data["length"] == len(pair[0]), "wrong witness length")
    require(type(data["max_linf_defect"]) is int and data["max_linf_defect"] == max(map(abs, path)),
            "wrong exact discrepancy")
    return pair


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("certificate", type=Path)
    parser.add_argument("--source", required=True, help="exact producing Git checkout SHA")
    parser.add_argument("--sigma", required=True, help="literal images over 012, slash-separated")
    args = parser.parse_args()
    with args.certificate.open() as f:
        print(json.dumps(verify(f, args.source, literal_sigma(args.sigma)), sort_keys=True))


if __name__ == "__main__":
    main()
