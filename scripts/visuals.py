"""Every visual on the reading surface, in one place.

The Visuals page is navigation, not a second copy: each card shows a poster or
still, says what the visual shows and what it does not establish, and links to
the page that remains its home. Cards are derived from the catalogues that
already describe each visual (the decimal index, posters and pedagogy help,
expositions, the atlas and Isnad manifests); the only new catalogue is the
pinned math-vizops still manifest, whose images are verified by digest.
"""
from pathlib import Path
import hashlib, html, json

import atlas_gallery
import build
import isnad_surfaces
import pedagogy as ped
import portfolio_index as idx
import reading_expositions as expositions

ROOT = Path(__file__).resolve().parents[1]
STILLS = "data/vizops-stills.json"
#: Demo index entries with no home on the active reading surface.
OMITTED = {"evidence-gate": "a synthetic register demonstration with no page in the reading workspace"}
PATH = "visuals.html"


def esc(v): return html.escape(str(v), quote=True)


def help_text(key):
    topic = json.loads((ROOT / "assets/pedagogy.json").read_text())[key]
    return topic["what"], topic["why"]


def stills():
    """The pinned math-vizops stills, refused unless every image matches its digest."""
    data = json.loads((ROOT / STILLS).read_text())
    assert set(data) == {"schema_version", "repository", "revision", "render_boundary", "stills"} and data["schema_version"] == 1, STILLS
    assert len(data["revision"]) == 40, STILLS
    seen = set()
    for row in data["stills"]:
        assert set(row) == {"id", "project", "title", "image", "path", "sha256", "size", "alt", "source", "what", "why"}, row.get("id")
        assert row["id"] not in seen and row["image"] == f'assets/vizops/{row["id"]}.png', row["id"]
        seen.add(row["id"])
        actual = hashlib.sha256((ROOT / row["image"]).read_bytes()).hexdigest()
        assert actual == row["sha256"], f'{row["image"]}: sha256 {actual}, manifest {row["sha256"]}'
        assert set(row["source"]) == {"repository", "revision", "path", "sha256"} and len(row["source"]["revision"]) == 40, row["id"]
    return data


def stage(public):
    for row in stills()["stills"]:
        target = public / row["image"]
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes((ROOT / row["image"]).read_bytes())


def still_figure(row, data, *, prefix):
    """A still on its home subject page: the picture, then what it shows, why it matters and its boundary."""
    w, h = row["size"]
    src = row["source"]
    vizops = f'https://github.com/{data["repository"]}/blob/{data["revision"]}/{row["path"]}'
    return (f'<section class="experiment" id="visual-{esc(row["id"])}"><h3>{esc(row["title"])}</h3>'
            f'<figure class="vizops-still"><img src="{esc(prefix + row["image"])}" width="{w}" height="{h}" loading="lazy" decoding="async" alt="{esc(row["alt"])}"></figure>'
            f'<p>{esc(row["what"])}</p><p>{esc(row["why"])}</p><p class="scope">{esc(data["render_boundary"])}</p>'
            f'<p class="source-line"><a href="https://github.com/{esc(src["repository"])}/blob/{esc(src["revision"])}/{esc(src["path"])}">Source record</a> '
            f'(sha256 <code>{esc(src["sha256"][:12])}</code>) · <a href="{esc(vizops)}">Rendered frame</a></p></section>')


def subject_stills(pid, *, prefix="../"):
    data = stills()
    return "".join(still_figure(row, data, prefix=prefix) for row in data["stills"] if row["project"] == pid)


def card(key, title, href, kind, body, *, thumb="", note=""):
    picture = f'<a class="visual-thumb" href="{esc(href)}" tabindex="-1" aria-hidden="true">{thumb}</a>' if thumb else ""
    return (f'<article class="visual-card" id="visual-card-{esc(key)}" data-visual-card="{esc(key)}">{picture}'
            f'<div class="visual-text"><h3><a href="{esc(href)}">{esc(title)}</a></h3><p class="visual-kind">{esc(kind)}{note}</p>{body}</div></article>')


def experiment_cards(data, index):
    import reading_site as r
    groups = {}
    for _, _, e in idx.entries(index):
        if e["kind"] != "demo" or e["target"] in OMITTED:
            continue
        d = e["target"]
        href = "lab-" + e["id"] + ".html" if d in r.LOCAL_LABS else r.LAB_TARGETS[d]
        groups.setdefault(href, []).append(e)
    cards = []
    for href, entries in groups.items():
        title = " · ".join(idx.title_for(e, data) for e in entries)
        body = "".join(f'<p>{esc(w)}</p><p class="scope">{esc(y)}</p>' for w, y in (help_text("poster-" + e["target"]) for e in entries))
        demos = "".join(f'<span data-visual-demo="{esc(e["target"])}" hidden></span>' for e in entries)
        thumb = build.get_visual(entries[0]["target"])["svg"]
        cards.append(card(entries[0]["target"], title, href, "Interactive", body + demos, thumb=thumb))
    for row in json.loads((ROOT / isnad_surfaces.MANIFEST).read_text())["surfaces"]:
        cards.append(card(row["id"], row["title"], row["path"], "Interactive", f'<p>{esc(row["description"])}</p>'))
    return cards


def exposition_cards():
    cards = []
    for e in expositions.load():
        figures = [t for t in e["topics"] if t["figure"]]
        if not figures:
            continue
        href = expositions.path(e)
        steps = "".join(f'<li><a href="{esc(href)}#{esc(t["id"])}">{esc(t["title"])}</a></li>' for t in figures)
        note = ' · <span class="outline-status">draft</span>' if e["status"] == "draft" else ""
        body = f'<p>{esc(e["description"])}</p><ol class="visual-figures">{steps}</ol><p class="scope">{esc(e["boundary"])}</p>'
        cards.append(card("exposition-" + e["id"], e["title"], href, f'{len(figures)} stepped figures', body, note=note))
    return cards


def folding_cards():
    import folding_book as book
    ms = book.models()
    groups = "".join(f'<li><a href="{book.PATH}#{g}">{esc(t)}</a></li>' for g, t, _ in book.GROUPS)
    body = (f'<p>All {len(ms)} models and constructions of Shuzo Fujimoto’s second twist-origami booklet: every step in words, diagrams and a paper animation.</p>'
            f'<ul class="visual-figures">{groups}</ul><p class="scope">Most states are computed from their creases. Shapes that are only drawn after the booklet’s figures are marked, and the movement between states is approximate.</p>')
    return [card("folding", book.TITLE, book.PATH, f'{len(ms)} step-by-step models', body)]


def gallery_cards(index):
    import reading_site as r
    man = atlas_gallery.manifest()
    first = {row["id"]: row for row in man["snapshots"]}[man["featured"][0]]
    what, why = help_text("atlas-snapshot-gallery")
    href = r.project_path(index, "mandelbrot") + "#ray-address-atlas"
    body = f'<p>{esc(what)}</p><p class="scope">{esc(why)}</p>'
    return [card("atlas-snapshots", f'Atlas structure snapshots ({len(man["snapshots"])})', href, "Gallery", body,
                 thumb=atlas_gallery.snapshot_image(first, prefix=""))]


def still_cards(index):
    import reading_site as r
    data = stills()
    cards = []
    for row in data["stills"]:
        w, h = row["size"]
        thumb = f'<img src="{esc(row["image"])}" width="{w}" height="{h}" loading="lazy" decoding="async" alt="">'
        href = r.project_path(index, row["project"]) + "#visual-" + row["id"]
        body = f'<p>{esc(row["what"])}</p><p class="scope">{esc(data["render_boundary"])}</p>'
        cards.append(card(row["id"], row["title"], href, "Still", body, thumb=thumb))
    return cards


def render(data, index):
    sections = (
        ("visual-experiments", "Interactive experiments", experiment_cards(data, index)),
        ("visual-expositions", "Expositions with stepped figures", exposition_cards()),
        ("visual-folding", "Folding workbook", folding_cards()),
        ("visual-galleries", "Galleries", gallery_cards(index)),
        ("visual-stills", "Research records, drawn", still_cards(index)),
    )
    body = ('<article id="visuals"><h1>Visuals</h1>'
            '<p class="project-intro">Every experiment, animation, gallery and drawing on this site, in one place. '
            'Each entry says what it shows and what it does not establish, and links to the page where it is explained; '
            'that page remains its home.</p>'
            + "".join(f'<section id="{ident}"><h2>{esc(title)}</h2><div class="visual-grid{" visual-wide" if ident in ("visual-expositions","visual-folding") else ""}">{"".join(cards)}</div></section>'
                      for ident, title, cards in sections if cards)
            + '</article>')
    return body
