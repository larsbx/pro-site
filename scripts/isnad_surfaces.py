"""Source-pinned Isnad Graph Lab surfaces; no new graph inference."""
import hashlib
import html
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = "data/isnad-surfaces.json"
NAMES = ("isnad-atlas", "isnad-chronicle")

def digest(data):
    return hashlib.sha256(data).hexdigest()

def links(prefix="", *, compact=False):
    rows = json.loads((ROOT / MANIFEST).read_text())["surfaces"]
    if compact:
        return '<ul aria-label="Isnad visualizations">' + "".join(
            f'<li><a href="{html.escape(prefix+row["path"])}">{html.escape(row["title"])}</a></li>' for row in rows
        ) + "</ul>"
    items = []
    for row in rows:
        label = html.escape(row["title"])
        url = html.escape(prefix + row["path"])
        source = html.escape(row["source_url"])
        items.append(f'<section class="experiment" id="{row["id"]}"><h3><a href="{url}">{label}</a></h3>'
                     f'<p>{html.escape(row["description"])}</p><p class="source-line"><a href="{source}">Pinned source</a></p></section>')
    return '<section class="experiments" id="isnad-surfaces"><h2>Visualization</h2>' + "".join(items) + '</section>'

def verify(root=ROOT, *, staged=None):
    manifest = json.loads((root / MANIFEST).read_text())
    assert tuple(r["id"] for r in manifest["surfaces"]) == NAMES
    for row in manifest["surfaces"]:
        path = root / row["path"]
        content = path.read_bytes()
        assert digest(content) == row["sha256"], path
        assert manifest["revision"] in row["source_url"]
        payload = re.search(rb'<script type="application/json" id="data">(.*?)</script>', content, re.S)
        assert payload and digest(payload.group(1)) == row["embedded_sha256"], path
        data = json.loads(payload.group(1))
        if row["id"] == "isnad-atlas":
            assert [v["group_id"] for v in data] == [319,397,444,690,523,595]
            assert all(v["bundles"] for v in data)
        else:
            assert data["centuries"] and len(data["lives"]) == 300 and data["places"]
            assert data["basemap"], path
        assert b"https://fonts.googleapis.com" not in content
        assert b"CC-BY-4.0" in content
        if staged is not None:
            assert (staged / row["path"]).read_bytes() == content
