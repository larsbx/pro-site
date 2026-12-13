"""Source-bound taxonomy and independently enumerated, finite teaching examples.

The classification is editorial organization of the pinned research program.
Neither the manifest nor the finite calculations assert tangle isotopy.
"""
from __future__ import annotations
from collections import Counter
from functools import lru_cache
from itertools import product, combinations
from pathlib import Path
import html
import json
import exposition
import theorems

ROOT = Path(__file__).resolve().parents[1]
PROJECT = "arborescent-tangles"
PREFIX = "T-" + PROJECT + "-"
PATH = ROOT / "data/tangle-typology.json"
FIGURE_IDS = ("association-word", "boundary-counts", "placement-fiber", "guarded-counts", "ring-rank")
AXIS_IDS = ("objects-and-growth", "boundary-and-pivot", "ring-decoration",
            "normal-forms", "evidence", "geometry")

def esc(value):
    return html.escape(str(value), quote=True)

def need(ok, message):
    if not ok:
        raise ValueError("tangle typology: " + message)

def load():
    return json.loads(PATH.read_text(encoding="utf-8"))

def validate(project, bundle, payload=None):
    d = load() if payload is None else payload
    need(set(d) == {"version", "project", "revision", "axes", "counting", "checks"} and
         d["version"] == 1 and d["project"] == project["id"] == PROJECT and
         d["revision"] == project["revision"], "project or revision mismatch")
    rows = {r["id"].removeprefix(PREFIX):r for r in bundle["records"] if r["project"] == PROJECT}
    sources = {s["id"]:s for s in project["sources"]}
    need([a["id"] for a in d["axes"]] == list(AXIS_IDS), "classification axes missing, reordered or duplicated")
    used = []
    for axis in d["axes"]:
        need(set(axis) == {"id", "title", "classes", "what", "why", "scope", "sources", "results"}, "axis shape")
        for field in ("title", "what", "why", "scope"):
            exposition.prose(axis[field], axis["id"] + "/" + field, limit=70)
        need(len(axis["classes"]) >= 2 and len(axis["classes"]) == len(set(axis["classes"])), "duplicate/missing classes")
        for c in axis["classes"]:
            exposition.prose(c, "type/" + axis["id"], limit=12)
        ids = axis["sources"]
        need(ids and len(ids) == len(set(ids)) and set(ids) <= set(sources), "unbound axis sources")
        pins = {(sources[k]["url"], sources[k].get("blob_sha")) for k in ids}
        need(all(sources[k]["revision"] == d["revision"] for k in ids), "mixed revision")
        need(axis["results"] and set(axis["results"]) <= set(rows), "unbound mathematical result")
        for key in axis["results"]:
            for ref in rows[key]["evidence"]:
                src = bundle["sources"][ref["source"]]
                need((theorems.source_url(src), src["blob_sha"]) in pins and src["revision"] == d["revision"],
                     "result evidence not included by classification: " + key)
        used.extend(axis["results"])
    need(len(used) == len(set(used)) and set(used) == set(rows), "theorem classification is not a partition")
    names = []
    for row in d["counting"]:
        need(set(row) == {"type","size","count","growth","result"} and row["result"] in rows, "unbound counting regime")
        for field in ("type","size","count","growth"):
            exposition.prose(row[field], "counting/" + field, limit=18)
        names.append(row["type"])
    need(len(names) == 9 and len(set(names)) == len(names), "counting regime coverage")
    need(list(d["checks"]) == list(FIGURE_IDS), "worked-example check coverage or order")
    for key, check in d["checks"].items():
        need(set(check)=={"result","question","answer"} and check["result"] in rows, "unbound prediction: "+key)
        exposition.prose(check["question"], key+"/prediction", limit=24)
        exposition.prose(check["answer"], key+"/answer", limit=60)
        need(check["question"].endswith("?") and check["question"] != check["answer"], "prediction must precede a separate answer")
    return d

def compositions(n, k):
    if k == 1:
        yield (n,)
    else:
        for i in range(n+1):
            for tail in compositions(n-i, k-1):
                yield (i,) + tail

@lru_cache(maxsize=None)
def trees(m, n):
    """Independent enumeration by literal child tuples, not a coefficient formula."""
    if n == 0:
        return tuple(range(m))
    return tuple(tuple(children)
                 for arity in (2,3)
                 for sizes in compositions(n-1, arity)
                 for children in product(*(trees(m,k) for k in sizes)))

def reflect(tree, mask, depth=0):
    if isinstance(tree, int):
        return tree
    children = tuple(reflect(t, mask, depth+1) for t in tree)
    return children[::-1] if mask & (1 << (depth % 2)) else children

def fork_paths(tree, root=()):
    if isinstance(tree, int):
        return ()
    return (root,) + tuple(p for i, child in enumerate(tree) for p in fork_paths(child, root+(i,)))

@lru_cache(maxsize=1)
def example_counts():
    domain = trees(2,2)
    # Every orbit is the set of actual transformed child tuples; root-label
    # XOR distinguishes the four sheets in the marked case.
    pair_orbits = {frozenset(reflect(t,g) for g in range(4)) for t in domain}
    labelled_orbits = {frozenset((reflect(t,g),label^g) for g in range(4))
                       for t in domain for label in range(4)}
    independent, guarded = Counter(), Counter()
    for t in domain:
        paths = fork_paths(t)
        for bits in product((0,1), repeat=len(paths)):
            assignment = dict(zip(paths,bits))
            independent[sum(bits)] += 1
            if not any(p and v and assignment[p[:-1]] for p,v in assignment.items()):
                guarded[sum(bits)] += 1
    return dict(raw=len(domain), pair=len(pair_orbits), marked=4*len(domain),
                marked_orbits=len(labelled_orbits),
                independent=tuple(independent[q] for q in range(3)),
                guarded=tuple(guarded[q] for q in range(3)))

def path_base_orders(k):
    """Simplified bond names; exactly the two cyclic lists in placement_fibers.py.

    A base's first bond is its incoming anchor (the marked free port at the
    root), 'S' is a spine edge and 'R' the recognized cap's stem.
    """
    need(type(k) is int and k>=2,"expected at least two bases")
    rows = []
    for i in range(k):
        f,r = f"f{i}",f"R{i}"
        if i==0:
            s="s0";rows.append(((f,s,r),(f,r,s)))
        elif i==k-1:
            s=f"s{i-1}";rows.append(((s,f,r),(s,r,f)))
        else:
            a,b=f"s{i-1}",f"s{i}";rows.append(((a,b,f,r),(a,b,r,f)))
    return tuple(rows)

def word_inversions(w):
    return sum(a=="R" and b=="O" for i,a in enumerate(w) for b in w[i+1:])

def rank_words(o, r):
    groups = {i:[] for i in range(o*r+1)}
    for places in combinations(range(o+r),r):
        w = "".join("R" if i in places else "O" for i in range(o+r))
        groups[word_inversions(w)].append(w)
    return groups

def theorem_link(key, bundle, label=None):
    row=bundle["by_id"][PREFIX+key]
    return f'<a href="#{esc(theorems.anchor(row))}">{esc(label or row["title"])}</a>'

def source_links(project, ids, lines=None):
    by = {s["id"]:s for s in project["sources"]}
    lines=lines or {}
    return " · ".join(
        f'<a href="{esc(by[k]["url"]+lines.get(k, ""))}">{esc(by[k]["label"])}</a>'
        for k in ids)

def help_panel(what, why, scope, sources, topic):
    return (f'<details class="tangle-help" data-tangle-help><summary aria-label="What and why? {esc(topic)}">What and why?</summary>'
            f'<p><strong>What.</strong> {esc(what)}</p><p><strong>Why.</strong> {esc(why)}</p>'
            f'<p class="scope">{esc(scope)}</p><p class="source-line">{sources}</p></details>')

def prediction_panel(check, key, bundle):
    return (f'<details class="tangle-prediction" data-tangle-check="{esc(key)}">'
            f'<summary aria-label="Try: {esc(check["question"])} Reveal answer">Try: {esc(check["question"])}</summary>'
            f'<p><strong>Answer.</strong> {esc(check["answer"])}</p>'
            f'<p class="source-line">{theorem_link(check["result"],bundle,"Why this holds")}</p></details>')

def association_figure(project,bundle,checks):
    detail=help_panel(
        "A and B denote two fixed rational-slope labels. A plus sign records a binary horizontal combination. A presentation records the order and grouping of its pieces, not a numerical sum.",
        "Reassociation changes the grouping without changing the left-to-right sequence. Thus two different binary presentations can belong to the same formal class. When every label is fixed, the number of bracketings is a Catalan number.",
        "This is formal horizontal-sum syntax. It does not decide whether distinct ordered words represent isotopic tangles.",
        source_links(project,["presentation-growth"],{"presentation-growth":"#L5-L15"})+" · "+theorem_link("associativity-fiber",bundle,"Statement"),"Ordered words and reassociation")
    return f'''<figure class="tangle-figure tangle-first-example" data-tangle-figure="association-word" aria-labelledby="tangle-association-caption">
<figcaption id="tangle-association-caption"><strong>Two bracketings, one ordered word</strong><span>A and B are piece labels; + records which two pieces are combined.</span></figcaption>
<div class="tangle-association">
<div class="tangle-expressions"><code>(A + B) + A</code><code>A + (B + A)</code><span>2 binary presentations</span></div>
<span class="tangle-arrow" aria-hidden="true">→</span>
<div class="tangle-ordered-word"><code>A B A</code><span>1 ordered word</span></div></div>
{detail}{prediction_panel(checks["association-word"],"association-word",bundle)}</figure>'''

def boundary_figure(project,bundle,checks):
    c=example_counts()
    def lane(label,start,end,left,right):
        return (f'<div class="tangle-lane"><h4>{esc(label)}</h4>'
                f'<div class="tangle-count-flow"><div><strong>{start:,}</strong><span>{esc(left)}</span></div>'
                f'<span class="tangle-arrow" aria-hidden="true">→</span>'
                f'<div><strong>{end:,}</strong><span>{esc(right)}</span></div></div></div>')
    lanes=lane("Unlabelled pair",c["raw"],c["pair"],"presentations","flip orbits")+lane(
        "Boundary-labelled",c["marked"],c["marked_orbits"],"labelled presentations","labelled flip orbits")
    detail=help_panel(
        "A literal ordered binary/ternary tree enumeration with two leaf labels and two internal forks. The first lane forgets boundary labels; the second permits every root label in the Klein four-group.",
        "The marked root distinguishes the four elementary-flip transformations. They act freely, while unlabelled reflections can fix trees. It is invalid to treat the 81 unlabelled orbits as the boundary-labelled tangle count.",
        "Exact finite presentation counts, independently enumerated here. No count of ambient-isotopy classes.",
        source_links(project,["boundary-flips"],{"boundary-flips":"#L43-L116"})+" · "+theorem_link("boundary-marked-flips",bundle,"Statement"),"Boundary-labelled flip orbits")
    return f'''<figure class="tangle-figure" data-tangle-figure="boundary-counts" aria-labelledby="tangle-boundary-caption">
<figcaption id="tangle-boundary-caption"><strong>Boundary labels change the classes</strong><span>Two available weights per leaf; two forks (branching vertices). A flip class groups presentations related by the two declared reflections.</span></figcaption>
<div class="tangle-lanes">{lanes}</div>{detail}{prediction_panel(checks["boundary-counts"],"boundary-counts",bundle)}</figure>'''

def placement_figure(project,bundle,checks):
    def tokens(order):
        return '<span class="tangle-slots" aria-label="'+esc(", ".join(order))+'">'+''.join(
            f'<span class="tangle-bond {"ring" if v.startswith("R") else "ordinary"}">{esc(v)}</span>' for v in order)+'</span>'
    rows=path_base_orders(3)
    bases="".join(f'<div class="tangle-base"><h4>Base {i}{" (root)" if i==0 else ""}</h4>{tokens(a)}{tokens(b)}</div>'
                  for i,(a,b) in enumerate(rows))
    incidence="".join(
        f'<div class="tangle-incidence-base"><span class="tangle-port">f{i}{" (root)" if i==0 else ""}</span><span class="tangle-incidence-node">b{i}</span><span class="tangle-cap-stem">R{i}</span>'
        +(f'<span class="tangle-path-name">s{i}</span>' if i+1<len(rows) else "")+'</div>'
        for i in range(len(rows)))
    detail=help_panel(
        "Two literal rooted cyclic bond lists at each base of the pinned bounded-valence path fixture. The free root f0 is marked; s labels spine bonds and R labels the signed ring-cap stem. Every base has zero sectors and all free labels are identity. Each cap has a signed unit center sector and two tips with twice that weight.",
        "All eight independent choices give distinct marked raw codes. Erasing cap locations while retaining one ring per base sends them to the same abbreviated code; the k-base construction yields at least 2ᵏ raw codes even at valence four.",
        "The displayed lists are exact schematic presentation data, not ambient knot drawings. The eight choices are a selected subfamily, not the entire fiber.",
        source_links(project,["placement-fixture","ring-fibers"],{"placement-fixture":"#L111-L179","ring-fibers":"#L125-L199"})+" · "+theorem_link("bounded-valence-fiber",bundle,"Statement"),"Bounded-valence ring placements")
    return f'''<figure class="tangle-figure" data-tangle-figure="placement-fiber" aria-labelledby="tangle-placement-caption">
<figcaption id="tangle-placement-caption"><strong>Keeping ring counts loses their positions</strong><span>Three bases joined in a path, each with one labelled free port and one signed ring cap.</span></figcaption>
<div class="tangle-incidence" role="img" aria-label="Three zero-sector bases joined in a path. The two path bonds are s0 and s1. Each base has a free port f and a ring-cap stem R. Marked free port f0 roots the path; the drawing shows incidence, not cyclic order.">{incidence}</div>
<p class="tangle-legend">f = free port, s = path bond, R = ring-cap stem. At each base choose one of the two cyclic orders below, starting at its incoming bond.</p>
<div class="tangle-bases">{bases}</div>
<div class="tangle-abbreviation"><span><strong>{2**len(rows)}</strong> selected marked placements</span><span class="tangle-arrow" aria-hidden="true">→</span><span><strong>1</strong> abbreviated code · ring counts <code>(1, 1, 1)</code></span></div>
{detail}{prediction_panel(checks["placement-fiber"],"placement-fiber",bundle)}</figure>'''

def rank_figure(project,bundle,checks):
    groups=rank_words(2,2)
    columns="".join(f'<div class="tangle-rank"><strong>{d}</strong>'+''.join(
        '<code class="tangle-word">'+esc(w)+'</code>' for w in words)+'</div>' for d,words in groups.items())
    detail=help_panel(
        "The six binary interleavings of two ordinary bonds O and two ring stems R are grouped by the number of R-before-O pairs. Every step RO to OR lowers that number by one.",
        "The inversion rank gives the exact minimum sequential distance to OORR and its counting polynomial. Parallel swaps instead measure synchronous rounds; the distinction permits a connection to exclusion-process dynamics.",
        "Finite word model at an already aligned zero-sector base. No actual tangle isotopies or physical times are displayed.",
        source_links(project,["formal-distance"],{"formal-distance":"#L26-L75"})+" · "+theorem_link("ring-geodesic-rank",bundle,"Statement"),"Formal ring-slide distance")
    return f'''<figure class="tangle-figure" data-tangle-figure="ring-rank" aria-labelledby="tangle-rank-caption">
<figcaption id="tangle-rank-caption"><strong>Count how many swaps reach the sorted form</strong><span>Two ordinary bonds O and two ring stems R; swap adjacent RO to OR. The column number is the fewest moves to OORR.</span></figcaption>
<div class="tangle-ranks">{columns}</div>
<p class="tangle-rank-polynomial">The coefficient of q<sup>d</sup> counts placements at distance d: <span>1 + q + 2q² + q³ + q⁴.</span></p>{detail}{prediction_panel(checks["ring-rank"],"ring-rank",bundle)}</figure>'''

def guard_figure(project,bundle,checks):
    c=example_counts()
    # Accessible tabular data; no area/colour encoding of an uncertain value.
    matrix="".join(f'<tr><th scope="row">{q}</th><td>{a}</td><td>{g}</td></tr>'
                   for q,(a,g) in enumerate(zip(c["independent"],c["guarded"])))
    matrix+=f'<tr class="tangle-total"><th scope="row">All</th><td>{sum(c["independent"])}</td><td>{sum(c["guarded"])}</td></tr>'
    return f'''<figure class="tangle-figure" data-tangle-figure="guarded-counts" aria-labelledby="tangle-guard-caption">
<figcaption id="tangle-guard-caption"><strong>Forbid neighboring forks from both carrying rings</strong><span>Keep the same two-fork trees. Compare independent ring assignments (zero or one per fork) with the no-adjacent-positive-rings rule.</span></figcaption>
<table class="tangle-table"><thead><tr><th scope="col">Total rings</th><th scope="col">Independent</th><th scope="col">Guarded</th></tr></thead><tbody>{matrix}</tbody></table>
{help_panel("Independent decorations permit every binary ring assignment. The guarded grammar excludes adjacent positive-ring forks.", "Every two-fork tree has an edge joining its forks, eliminating exactly the grade-two assignments. The guard is a structural rule rather than an arbitrary scaling of the raw count.", "Literal finite enumeration, not a canonical-tangle filter.", source_links(project,["ring-guard"],{"ring-guard":"#L10-L69"})+" · "+theorem_link("guarded-rings",bundle,"Statement"),"Local ring compatibility")}{prediction_panel(checks["guarded-counts"],"guarded-counts",bundle)}</figure>'''

def axis_description(axis,project,bundle):
    ident=axis["id"]
    key_ideas=" · ".join(esc(c) for c in axis["classes"])
    refs=source_links(project,axis["sources"])
    details=""
    if ident=="boundary-and-pivot":
        details='''<dl class="tangle-outcomes">
<div><dt>Weight screen (W)</dt><dd>At most one nonzero sector per vertex.</dd></div>
<div><dt>Free-bond screen (F)</dt><dd>In the strict pair screen, a free bond meets a zero-weight vertex of valence at least three. Not imposed for tangles.</dd></div>
<div><dt>Stick screen (S)</dt><dd>After removing vertices of valence at least three, each remaining stick has alternating nonzero signs and terminal magnitudes at least two; this is the strict pair screen.</dd></div>
<div><dt>Positive/negative and exceptional cases</dt><dd>The source's full canonicity conditions (including modified stick conditions for tangles) need a complete correspondence and proof.</dd></div></dl>'''
    if ident=="evidence":
        details='''<dl class="tangle-outcomes">
<div><dt>Replayed path</dt><dd>Positive; checked terminal marked code.</dd></div>
<div><dt>Invariant exclusion</dt><dd>Negative; different necessary invariant.</dd></div>
<div><dt>Complete graph exclusion</dt><dd>Negative; target absent from an exhausted successor-closed class graph.</dd></div>
<div><dt>Undetermined cutoff</dt><dd>No negative inference.</dd></div></dl>'''
    if ident=="geometry":
        details='<p class="scope">Open source obligations: '+ ' · '.join(f'<a href="https://github.com/{esc(project["repo"])}/issues/{num}">#{num} {esc(label)}</a>' for num,label in ((4,"complete moves"),(16,"ring relocation"),(33,"atomic geometry"),(78,"conforming ambient")))+'.</p>'
    return (f'<details class="tangle-axis" id="typology-{esc(ident)}" data-tangle-axis="{esc(ident)}">'
            f'<summary><strong>{esc(axis["title"])}</strong><span>{key_ideas}</span></summary>'
            f'<p><strong>What.</strong> {esc(axis["what"])}</p><p><strong>Why.</strong> {esc(axis["why"])}</p>'
            f'{details}<p class="scope">{esc(axis["scope"])}</p>'
            f'<p class="source-line">{refs}</p>'
            f'<p class="tangle-proofs"><a href="#tangle-results-{esc(ident)}">Read the mathematical statements</a></p></details>')

def counting_table(d,bundle):
    rows="".join(f'<tr><th scope="row">{theorem_link(row["result"],bundle,row["type"])}</th><td>{esc(row["size"])}</td><td class="tangle-math">{esc(row["count"])}</td><td>{esc(row["growth"])}</td></tr>' for row in d["counting"])
    return (f'<details class="tangle-regimes" data-tangle-help><summary>Compare the counting regimes</summary>'
            '<p>Here m counts available leaf labels, k counts leaves and n counts forks, not crossings. C denotes Catalan numbers; a counts the ordered branching trees. The bound R and total q describe ring decorations. The linked statements define each series. Growth statements fix m ≥ 2 and, where needed, R ≥ 1.</p>'
            '<p class="scope">Comparing the correct size and equivalence relation is essential: an orbit count for one carrier cannot be used as another carrier’s isotopy count.</p>'
            '<p class="tangle-scroll-hint">Scroll across to compare the count and growth columns.</p>'
            f'<div class="tangle-table-wrap" role="region" aria-label="Counting regimes table" tabindex="0"><table class="tangle-table"><thead><tr><th scope="col">Presentation type</th><th scope="col">Size</th><th scope="col">Count or series</th><th scope="col">Growth</th></tr></thead><tbody>{rows}</tbody></table></div></details>')

def render(project,bundle):
    d=validate(project,bundle)
    checks=d["checks"]
    return ('''<section id="tangle-typology" data-tangle-taxonomy aria-labelledby="tangle-typology-heading">
<h2 id="tangle-typology-heading">When are two presentations the same?</h2>'''
        +association_figure(project,bundle,checks)
        +f'<p class="main-result" data-main-result>{esc(project["highlight"])}</p>'
        +'<p class="scope">These are presentation-level results. Correspondence to the published topological classification and independent priority are not established by this program.</p>'
        +boundary_figure(project,bundle,checks)+placement_figure(project,bundle,checks)
        +'<h3>Presentation and move typology</h3>'
        +"".join(axis_description(axis,project,bundle) for axis in d["axes"])
        +counting_table(d,bundle)
        +'<div class="tangle-secondary-figures">'+guard_figure(project,bundle,checks)+rank_figure(project,bundle,checks)+'</div>'
        +'</section>')
