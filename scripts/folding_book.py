"""The folding workbook: one page per model of Fujimoto's Twist Origami 2.

Text and diagrams come from the folding programs in scripts/folding, already
run by scripts/folding/build.mjs. The numbered steps are the page; the player
is an enhancement that reads the same steps.
"""
from __future__ import annotations
import html
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src/generated/folding.json"
PATH = "folding.html"
TITLE = "Fujimoto’s Twist Origami 2, step by step"
BOOK = "Shuzo Fujimoto, 創造性を開発する ねじり折り (2), 1983"
GROUPS = (
    ("first", "First twists", "Start here: a pentagon twist and what grows from it."),
    ("forms", "Basic forms", "How a twist works for any polygon, and how to measure the lengths it needs."),
    ("flowers", "Flowers and dishes", "Twists with their petals opened, narrowed or curled."),
    ("containers", "Boxes, cups, fruit and a vase", "A strip rolled into a tube and twisted shut."),
    ("surfaces", "Patterns and moving models", "Many twists on one sheet, and pieces that turn."),
    ("solids", "Dividing paper, sunken solids and skeletons", "Equal parts by folding alone, and the solids that need them."),
    ("puzzles", "Wraps, puppets and a star", "Flat packets that lock, and the Pinocchio set."),
)
KEY = (("V", "7 4", "#b32d14", "valley fold: towards you"), ("M", "11 3 2 3", "#26307a", "mountain fold: away from you"), ("F", "", "#8b7a3a", "crease already in the paper"))


def esc(v): return html.escape(str(v), quote=True)
def models(): return json.loads(DATA.read_text(encoding="utf-8"))
def path(m): return "folding/" + m["id"] + ".html"
def pages(m): return ("page " if len(m["pages"]) == 1 else "pages ") + (str(m["pages"][0]) if len(m["pages"]) == 1 else f'{m["pages"][0]}–{m["pages"][-1]}')
def picture(view, svg): return f'<svg viewBox="{view}" aria-hidden="true" focusable="false">{svg}</svg>'
def drawn(m): return sum(s["drawn"] for s in m["steps"])


# Printable tests exist for the models that depend most on interpretation; the sheets are made in scripts/folding/validation.
CHECKED = json.loads((ROOT / "docs/folding-validation/inventory.json").read_text(encoding="utf-8"))
TESTED = tuple(CHECKED["tested"])
CHECKS_PATH = "folding/checks.html"
REPORT = "https://github.com/larsbx/pro-site/blob/main/docs/folding-validation/README.md"
SHEETS = {"A4": "assets/folding/fold-tests-a4.pdf", "US Letter": "assets/folding/fold-tests-letter.pdf"}


def stage(public):
    for target in SHEETS.values():
        (public / target).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / "docs/folding-validation" / Path(target).name, public / target)


def sheet_links(prefix=""): return " or ".join(f'<a href="{prefix}{esc(t)}">{esc(n)} (PDF)</a>' for n, t in SHEETS.items())


def key():
    rows = "".join(f'<li><svg viewBox="0 0 48 10" width="48" height="10" aria-hidden="true"><line x1="1" y1="5" x2="47" y2="5" stroke="{c}" stroke-width="2"{f" stroke-dasharray={chr(34)}{d}{chr(34)}" if d else ""}/></svg> {esc(t)}</li>' for _, d, c, t in KEY)
    return f'<ul class="folding-key" aria-label="Lines in the diagrams">{rows}<li>An arrow with a dot at its tail: fold, crease and open again</li></ul>'


def table(t):
    head = "".join(f'<th scope="col">{esc(h)}</th>' for h in t["head"])
    rows = "".join("<tr>" + "".join(f"<td>{esc(c)}</td>" for c in r) + "</tr>" for r in t["rows"])
    return f'<div class="folding-table"><table><caption>{esc(t["caption"])}</caption><thead><tr>{head}</tr></thead><tbody>{rows}</tbody></table></div>'


def scope(m):
    n, k = len(m["steps"]), drawn(m)
    how = ("Every state of the paper on this page is computed from its creases." if not k else
           f'{n - k} of the {n} states are computed from the creases. {"One is" if k == 1 else f"{k} are"} drawn after the booklet’s figure and marked “drawn”; those shapes are a guide, not a measurement.')
    return how + " Computed means that no part of the sheet is stretched, cut or passed through itself in the state shown. The movement between two states is only approximate."


def test(m):
    if m["id"] not in TESTED: return ""
    return ('<p class="folding-test">Whether real paper follows these steps is a separate question. The fold-test sheets have a printed crease pattern for this model and a page to record the result: '
            f'{sheet_links("../")}.</p>')


def caution(m):
    if not m.get("caution"): return ""
    return f'<p class="folding-caution"><strong>Known problem.</strong> {esc(m["caution"])} We have not yet settled this on paper or against the booklet. <a href="checks.html">What has been checked</a></p>'


def steps(m):
    rows = "".join(
        f'<li class="folding-step" id="step-{i}"><div class="folding-picture">{picture(m["viewBox"], s["svg"])}</div>'
        f'<div class="folding-words"><p class="folding-text">{esc(s["text"])}</p>{"<p class=folding-drawn>drawn</p>" if s["drawn"] else ""}</div></li>'
        for i, s in enumerate(m["steps"], 1))
    return f'<ol class="folding-steps">{rows}</ol>'


def render(m, before, after):
    facts = [("Paper", m["paper"]), ("Booklet", pages(m)), ("Steps", len(m["steps"]))]
    if m.get("credit"): facts.append(("Credit", m["credit"]))
    dl = "".join(f"<div><dt>{esc(a)}</dt><dd>{esc(b)}</dd></div>" for a, b in facts)
    turn = "".join(f'<a class="folding-{rel}" rel="{rel}" href="{esc(o["id"])}.html"><span>{word}</span> {esc(o["title"])}</a>'
                   for rel, word, o in (("prev", "Previous", before), ("next", "Next", after)) if o)
    return (f'<article class="folding-model" data-folding="{esc(m["id"])}"><p class="folding-up"><a href="../{PATH}">Folding workbook</a></p>'
            f'<h1>{esc(m["title"])}</h1><p class="folding-jp" lang="ja">{esc(m["jp"])}</p><p class="project-intro">{esc(m["intro"])}</p><dl class="folding-facts">{dl}</dl>{caution(m)}'
            f'<section aria-labelledby="watch"><h2 id="watch">Watch it fold</h2><figure class="exposition-figure" data-psc-animation="{esc(m["id"])}">'
            f'<div class="psc-static">{picture(m["viewBox"], m["steps"][-1]["svg"])}</div><figcaption>The last step. All steps follow below.</figcaption></figure></section>'
            f'<section aria-labelledby="steps"><h2 id="steps">Step by step</h2>{key()}{steps(m)}</section>'
            f'{table(m["table"]) if m.get("table") else ""}'
            f'<section aria-labelledby="scope"><h2 id="scope">What is exact here</h2>{"<p>" + esc(m["check"]) + "</p>" if m.get("check") else ""}<p class="scope">{esc(scope(m))}</p>{test(m)}</section>'
            f'<p class="folding-source">After {esc(BOOK)}, {pages(m)}. The diagrams are redrawn and the instructions are written anew.</p>'
            f'<nav class="folding-turn" aria-label="Neighbouring models">{turn}</nav></article>')


def thumb(m): return f'<svg viewBox="0 0 160 120" aria-hidden="true" focusable="false">{m["thumb"]}</svg>'


def render_index(ms):
    assert {m["group"] for m in ms} == {g for g, _, _ in GROUPS}
    def card(m):
        return (f'<li class="folding-card" data-folding-card="{esc(m["id"])}"><a href="{esc(path(m))}">{thumb(m)}<span class="folding-name">{esc(m["title"])}</span></a>'
                f'<span class="folding-meta">{esc(pages(m))} · {len(m["steps"])} steps</span></li>')
    body = "".join(f'<section id="{g}"><h2>{esc(t)}</h2><p>{esc(d)}</p><ul class="folding-cards">{"".join(card(m) for m in ms if m["group"] == g)}</ul></section>' for g, t, d in GROUPS)
    return (f'<article id="folding"><h1>{esc(TITLE)}</h1><p class="project-intro">Roll, crease and twist a sheet of paper, and it locks into a star, a box or a woven surface. '
            f'This workbook goes through all {len(ms)} models and constructions of the booklet by Shuzo Fujimoto (藤本修三). Each page has an animation and every step in words and pictures.</p>'
            f'<p>Never folded a twist before? Begin with <a href="folding/{esc(ms[0]["id"])}.html">{esc(ms[0]["title"])}</a>. The basic forms after it explain why the pleats have to lie as they do.</p>'
            f'<p class="folding-test">Help to test the hardest pages on real paper: print the fold-test sheets for the wraps, Pinocchio, Gepetto and the star, {sheet_links()}. <a href="{CHECKS_PATH}">See what has been checked so far</a>.</p>{key()}{body}'
            f'<p class="folding-source">Source: {esc(BOOK)}. The designs belong to their authors, who are named on each page. The diagrams here are redrawn and the instructions are written anew; the scanned pages are not reproduced.</p></article>')


def render_checks(ms):
    rows, classes, checks = CHECKED["rows"], CHECKED["classes"], CHECKED["checks"]
    total, drawn_states = sum(len(m["steps"]) for m in ms), len(rows)
    assert drawn_states == sum(drawn(m) for m in ms), "the inventory is out of date"
    folded = CHECKED["observations"]
    physical = "Nobody has folded a model for this record yet." if not folded else f"{folded} fold tests have been recorded; their results stand beside the steps below."
    count = "".join(f'<tr><th scope="row">{esc(c["name"])}</th><td>{CHECKED["tally"][k]}</td><td>{esc(c["meaning"])}</td></tr>' for k, c in classes.items())
    def state(r):
        paper = "" if r["physical"] == "not folded" else f' On paper: {esc(r["physical"])}.'
        note = f' {esc(r["note"])}' if r.get("note") else ""
        return f'<li><a href="{esc(r["model"])}.html#step-{r["step"]}">Step {r["step"]}</a>: {esc(classes[r["class"]]["name"].lower())}.{note}{paper}</li>'
    def group(m):
        mine = [r for r in rows if r["model"] == m["id"]]
        return f'<details class="folding-states"><summary>{esc(m["title"])} ({len(mine)})</summary><ul>{"".join(map(state, mine))}</ul></details>' if mine else ""
    problems = "".join(f'<li><a href="{esc(m["id"])}.html">{esc(m["title"])}</a>: {esc(m["caution"])}</li>' for m in ms if m.get("caution"))
    claims = "".join(f'<li>{esc(c["claim"])} <span class="folding-method">{esc(c["method"])}: {esc(c["detail"])}</span></li>' for c in checks)
    return (f'<article id="folding-checks"><p class="folding-up"><a href="../{PATH}">Folding workbook</a></p><h1>What has been checked</h1>'
            f'<p class="project-intro">A picture of folded paper can be wrong in ways that are hard to see. This page says which pictures in the workbook follow from their creases, which do not, and which only a folder can settle.</p>'
            f'<h2 id="evidence">Three kinds of evidence</h2><ul><li><strong>Computed:</strong> the creases lead to this state without stretching or tearing the sheet. That holds for {total - drawn_states} of the {total} states. Paper thickness and the way there are not considered.</li>'
            f'<li><strong>Drawn:</strong> the other {drawn_states} states follow the booklet’s figures. The table below says what computation adds.</li>'
            f'<li><strong>Folded:</strong> what someone’s paper did. {esc(physical)}</li></ul>'
            f'<p>The movement between two states is always approximate.</p>'
            f'<h2 id="problems">Known problems</h2><p>On these pages the creases shown do not lead to the next picture. The creases are our redrawing, so this does not show an error in the booklet.</p><ul>{problems}</ul>'
            f'<h2 id="fold">Help by folding</h2><p>The fold-test sheets cover the five wraps, Pinocchio, Gepetto and the six-pointed star: {sheet_links("../")}. Print them at 100 %.</p>'
            f'<h2 id="states">The {drawn_states} drawn states</h2><div class="folding-table folding-prose"><table><caption>What computation says about them</caption><thead><tr><th scope="col">Class</th><th scope="col">States</th><th scope="col">Meaning</th></tr></thead><tbody>{count}</tbody></table></div>{"".join(map(group, ms))}'
            f'<h2 id="checks">The {len(checks)} checks</h2><p>“Exact” means exact arithmetic from the creases to the conclusion. “Numerical” means rounding within a stated tolerance.</p><details class="folding-states"><summary>All checks and their results</summary><ul>{claims}</ul></details>'
            f'<p class="folding-source">Method, limits and how to report a fold: <a href="{REPORT}">the report in the repository</a>.</p></article>')


def write(write_page, page):
    ms = models()
    css = ("expositions.css", "folding.css")
    write_page(PATH, page(TITLE, render_index(ms), extra_css=css, reading_class="folding-main"))
    write_page(CHECKS_PATH, page("What has been checked in the folding workbook", render_checks(ms), prefix="../", extra_css=css, reading_class="folding-main"))
    for i, m in enumerate(ms):
        write_page(path(m), page(m["title"], render(m, ms[i - 1] if i else None, ms[i + 1] if i + 1 < len(ms) else None),
                                 prefix="../", extra_css=css, extra_scripts=("folding/" + m["id"] + ".js",), reading_class="folding-main"))
