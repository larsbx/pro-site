#!/usr/bin/env python3
"""Copy the robot-time run (traffic-theory-research, pinned revision) into the site:
the lab specimen `wh-time` in data/warehouse-specimens.json (time shares, one snapshot) and the
3D replay in data/warehouse-robots.json (every robot's cell and state, tick by tick).

usage: sync_warehouse_robots.py UPSTREAM_JSON REVISION"""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FILE = "docs/research/data/2026-12-18-warehouse-robot-time.json"
SIDE = {"racks": "racks", "square": "grid"}
STATE = str.maketrans("d", "b")                       # upstream "dig" is the site's "at the bin"


def rows_of(floor):
    W, H = (1 + max(c[i] for c in floor["cells"]) for i in (0, 1))
    g = [["S"] * W for _ in range(H)]
    for (x, y), k in zip(floor["cells"], floor["kind"]):
        g[H - 1 - y][x] = {"a": "A", "p": "P", "s": "S"}[k]
    return ["".join(r) for r in g]


def main(upstream: str, revision: str) -> None:
    runs = json.loads(Path(upstream).read_text())
    floors, rows, replay = {}, {}, {"source": {"repository": "larsbx/traffic-theory-research", "revision": revision, "file": FILE}}
    for r in runs:
        side, fl = SIDE[r["design"]], r["floor"]
        floors.setdefault(side, rows_of(fl))
        W = len(floors[side][0])
        cells = [x + W * y for x, y in fl["cells"]]
        at = [cells[u] for tick in r["window"]["at"] for u in tick]
        state = [s.translate(STATE) for s in r["window"]["state"]]
        replay.setdefault(f"h{r['height']}", {})[side] = {"at": at, "state": state}
        t = r["time"]
        rows.setdefault(r["height"], {"height": r["height"]})[side] = {
            "time": {"drive": t["drive"], "bin": t["dig"], "wait": t["wait"], "port": t["port"]},
            "robots": [[*fl["cells"][u], s] for u, s in zip(r["window"]["at"][0], state[0])]}
    spec_path = ROOT / "data/warehouse-specimens.json"
    spec = json.loads(spec_path.read_text())
    spec["source"]["revision"] = revision
    if FILE not in spec["source"]["files"]:
        spec["source"]["files"].append(FILE)
    spec["specimens"]["wh-time"].update(floors=floors, rows=[rows[h] for h in sorted(rows)])
    spec_path.write_text(json.dumps(spec, indent=1, ensure_ascii=False) + "\n")
    # The exposition cites the same pin as its specimens.
    ex_path = ROOT / "data/expositions.json"
    old = next(e for e in json.loads(ex_path.read_text())["entries"] if e["id"] == "warehouse")["upstream"]["revision"]
    ex_path.write_text(ex_path.read_text().replace(old, revision))
    (ROOT / "data/warehouse-robots.json").write_text(json.dumps(replay, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main(*sys.argv[1:])
