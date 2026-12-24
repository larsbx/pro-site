"""The base-by-finish grid of Fujimoto's numbered twist folds.

Read from the byte-identical upstream catalogue. The rows are an editorial
classification, not a theorem, and an empty cell is not a claim of impossibility.
"""
from __future__ import annotations
from hashlib import sha1
from pathlib import Path
import html
import json

ROOT = Path(__file__).resolve().parents[1]
PATH = ROOT / "data/upstream/twist-works.json"
PROJECT = "fujimoto"
SOURCE = "twist-catalogue"
FAMILIES = (("Hexagon, ½", "A.1/2", 6), ("Hexagon, ⅓", "A.1/3", 6),
            ("Hexagon, ⅓ star", "A.1/3-star", 6), ("Hexagon, ⅜ shifted", "A.3/8-offset", 6),
            ("Hexagon, ¼", "A.1/4", 6), ("Hexagon, ¼ shifted", "A.1/4-offset", 6),
            ("Square, ¼ shifted", "B.1/4-offset", 4), ("Pentagon, ¼ shifted", "B.1/4-offset", 5),
            ("Heptagon, ¼ shifted", "B.1/4-offset", 7))

esc = lambda value: html.escape(str(value), quote=True)

def need(ok, message):
    if not ok:
        raise ValueError("twist catalogue: " + message)

def load():
    return json.loads(PATH.read_text(encoding="utf-8"))

def grid(catalogue):
    """[(base label, {finish number: [work numbers]})], in booklet order."""
    return [(label, {int(k): [w["no"] for w in catalogue["works"]
                              if w["family"] == family and w["unit"]["n"] == n and w["finish_no"] == int(k)]
                     for k in catalogue["finishes"]})
            for label, family, n in FAMILIES]

def validate(project, raw=None):
    raw = PATH.read_bytes() if raw is None else raw
    source = next((s for s in project["sources"] if s["id"] == SOURCE), None)
    need(project["id"] == PROJECT and source is not None, "missing pinned source")
    need(sha1(b"blob %d\0" % len(raw) + raw).hexdigest() == source["blob_sha"], "vendored file differs from its pin")
    catalogue = json.loads(raw)
    need(len({w["key"] for w in catalogue["works"]}) == len(catalogue["works"]), "duplicate work key")
    shown = {no for _, row in grid(catalogue) for nos in row.values() for no in nos}
    placed = {w["no"] for w in catalogue["works"] if w["finish_no"] and w["family"][0] in "AB"}
    need(shown == placed, "a numbered work with a finish is missing from the grid")
    return catalogue

def render(project):
    catalogue = validate(project)
    rows = grid(catalogue)
    empty = sum(not nos for _, row in rows for nos in row.values())
    source = next(s for s in project["sources"] if s["id"] == SOURCE)
    head = "".join(f'<th scope="col"><abbr title="{esc(name.replace("-", " "))}">{esc(k)}</abbr></th>'
                   for k, name in catalogue["finishes"].items())
    body = "".join(
        f'<tr><th scope="row">{esc(label)}</th>'
        + "".join(f'<td>{esc(", ".join(map(str, nos)))}</td>' if nos else '<td class="twist-empty"><span>none</span></td>'
                  for nos in row.values()) + "</tr>" for label, row in rows)
    key = "".join(f"<li>{esc(name.replace('-', ' '))}</li>" for name in catalogue["finishes"].values())
    return f'''<section id="twist-catalogue" aria-labelledby="twist-catalogue-heading">
<h2 id="twist-catalogue-heading">Which finishes go on which twist?</h2>
<p>Fujimoto’s first booklet numbers more than a hundred twist folds. Many share one plan: fold a base twist, then finish its surface. The base is a polygon, the ratio of its centre to the sheet, and whether the centre is <a href="../expositions/fujimoto.html#twist-zure">shifted</a>. The finishes are defined once, on the ½ hexagon, and used again on other bases.</p>
<p>Before reading the grid, guess which bases the booklet finishes in the fewest ways.</p>
<div class="twist-grid" role="region" aria-labelledby="twist-catalogue-heading" tabindex="0"><table>
<caption>Work numbers in <cite>Twist Origami I</cite>, by base (rows) and finish (columns)</caption>
<thead><tr><th scope="col">Base</th>{head}</tr></thead><tbody>{body}</tbody></table></div>
<ol class="twist-finishes" aria-label="Finishes by column number">{key}</ol>
<p>The hexagon rows are the fullest; the square and heptagon rows are nearly empty. Of the {len(rows) * len(catalogue["finishes"])} pairs, {empty} have no numbered work. Those are pairs to try: pick one, predict where the layers will pile up, then fold it.</p>
<p class="scope">An empty cell means only that the booklet lists no such work. It warns that the finishes distort on other polygons and that some cannot be used there. The booklet uses Nos. 61–67 twice, for hexagons and for triangles and squares. The classification is ours, and the ⅓ star bases are inferred.</p>
<p class="source-line"><a href="{esc(source["url"])}">{esc(source["label"])}</a></p></section>'''
