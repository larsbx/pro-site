"""Source-linked guide to certified finite normalization, with an exact toy quotient."""
from __future__ import annotations
from itertools import product
from html import escape
import portfolio_index as idx
import pedagogy as ped

ESTATE_REVISION = "fc83c20135518c33f67287e2b0118808ba081bef"
ESTATE_SOURCE = f"https://github.com/larsbx/estate-governance/blob/{ESTATE_REVISION}/docs/research/finite-normalization-and-certification.md"

# Each application is tied to an existing, commit-pinned catalogue source.
# The web page is an interpretation of that inspected snapshot, not a fresh
# verification of the upstream projects.
CASES = (
    ("finite-kernels", "Exact orbits", "Enumerate prime-field states until a first repeat; identify tail and cycle.", "A search cap is not a negative result or an analytic theorem.", ("orbit",)),
    ("traffic", "Finite transition graphs", "Use periodic grids, conservation and blocker cycles to reason about legal traffic states.", "Finite traffic rules are not a real-road forecast or a general jamming threshold.", ("net", "roundabout")),
    ("fujimoto", "Exact construction and finite geometry", "Enumerate the 96 paper-motif cases; distinguish local checks from conditional calibration bounds.", "Neither local gluing nor bounded error proves continuous folding or physical accuracy.", ("sweep", "calibration")),
    ("mandelbrot", "Algebraic certificates", "Use integer division and modular witnesses on the exact degree-seven residual divisor for type (4,1).", "Algebraic roots do not supply complex localization, density or fiber triviality.", ("bridge",)),
    ("math-vizops", "Bounded address catalogue", "Enumerate reduced fractions with denominator at most 12; keep exact address data separate from numerical placement.", "A rendered ray or incidence row is not a landing or covering-degree certificate.", ("wake", "atlas")),
    ("ida", "Information-preserving quotients", "Test whether the scope key is constant on the fibers of an abstraction; count constrained finite interpretations in the draft.", "Dependent hypotheses and the open counting proof remain explicit; no juristic authority follows.", ("scope", "draft-pr")),
    ("pisot", "Exact words and scoped proof transfer", "Iterate the literal substitution and inspect exact counts; the separate family theorem transports the invariant-measure result.", "Finite words alone do not prove the general conjecture or C4.", ("family",)),
    ("biz-kit", "Restricted semantics", "Compare complete labelled post-states and enablement in a specified action-body model.", "A restricted certificate is not full runtime refinement or operational authority.", ("bodies",)),
    ("spruce-goose", "Trace and state correspondence", "Compare generated and live traces with a separate model; check partition and accounting at steps.", "Tested traces do not establish all-interleaving recovery.", ("design", "readme")),
    ("estate", "Evidence freshness", "Separate bounded seeded tests from unbounded reachable-state theorems about the evidence lifecycle.", "Passing a scoped proof or test does not grant domain authority.", ("formal",)),
)
PROJECTS = frozenset(c[0] for c in CASES)

def orbit_catalogue():
    """Enumerate all four-bit strings, choosing the least rotation."""
    groups = {}
    for bits in product("01", repeat=4):
        word = "".join(bits)
        least = min(word[i:] + word[:i] for i in range(4))
        groups.setdefault(least, []).append(word)
    return tuple((rep, tuple(members)) for rep, members in sorted(groups.items()))

def check_catalogue(rows):
    """Independent finite check using bitwise rotations, not string slicing."""
    words = {format(n, "04b") for n in range(16)}
    seen = set()
    reps = []
    for rep, members in rows:
        if not members or rep not in words or set(members) - words or len(members) != len(set(members)):
            return False
        n = int(rep, 2)
        rotations = set()
        for _ in range(4):
            rotations.add(format(n, "04b"))
            n = ((n << 1) & 15) | (n >> 3)
        if set(members) != rotations or rep != min(rotations) or seen.intersection(members):
            return False
        seen.update(members)
        reps.append(rep)
    return seen == words and reps == sorted(set(reps))

def esc(value):
    return escape(str(value), quote=True)

def external(url, label):
    return f'<a href="{esc(url)}" target="_blank" rel="noopener noreferrer">{esc(label)}</a>'

def render_section(data, index, *, embedded=False):
    projects = {p["id"]: p for p in data["projects"]}
    case_rows = []
    case_heading = "h4" if embedded else "h3"
    for pid, method, how, limit, names in CASES:
        p = projects[pid]
        _,_,entry = idx.lookup(index, "project", pid)
        sources = {s["id"]: s for s in p["sources"]}
        links = " · ".join(external(sources[s]["url"], sources[s]["label"]) for s in names)
        href = idx.href_for(entry, standalone=embedded)
        case_rows.append(f"""<li class="normalization-case" id="normalization-{esc(pid)}">
          <a class="normalization-project" href="{esc(href)}"><code>{esc(entry['id'])}</code> {esc(p['title'])}</a>
          <{case_heading}>{esc(method)}</{case_heading}><p>{esc(how)}</p>
          <p class="normalization-limit"><strong>Limit:</strong> {esc(limit)}</p>
          <div class="normalization-sources">{links}</div>
        </li>""")
    rows = orbit_catalogue()
    if not check_catalogue(rows):
        raise ValueError("four-bit rotation catalogue failed independent replay")
    groups = []
    for rep, members in rows:
        chips = "".join(f'<code class="normalization-word{" representative" if w == rep else ""}">{w}</code>' for w in members)
        groups.append(f'<li class="normalization-orbit" data-orbit="{rep}"><span class="visually-hidden">Representative {rep}, class size {len(members)}; members {", ".join(members)}.</span><div aria-hidden="true">{chips}</div><span class="normalization-size" aria-hidden="true">{len(members)}</span></li>')
    heading = "h2" if embedded else "h1"
    subheading = "h3" if embedded else "h2"
    trail = "" if embedded else '<nav class="breadcrumbs" aria-label="Breadcrumb"><a href="index.html#projects">Index</a><span>/</span><a href="index.html#category-02">02 Evidence policy</a><span>/</span><span id="02.14" aria-current="page">02.14</span></nav>'
    return f"""{trail}
    <article id="normalization" class="normalization-guide" aria-labelledby="normalization-title">
      <header class="normalization-heading">
        <span class="kicker">02.14 · Research methodology</span>
        <{heading} id="normalization-title">Certified finite normalization</{heading}>
      </header>
      <section class="normalization-example" aria-labelledby="normalization-example-title" {ped.describe("normalization-orbits")}>
        <div class="normalization-example-head"><div><span class="kicker">Exact example · rotation of four bits</span><{subheading} id="normalization-example-title"><span>16</span> states <span aria-hidden="true">→</span><span class="visually-hidden">reduce to</span> <span>6</span> classes</{subheading}></div>{ped.trigger("normalization-orbits")}</div>
        <ul class="normalization-orbits" aria-label="Complete rotation orbit partition">{''.join(groups)}</ul>
        <p class="small">Bold = least rotation. All 16 words occur exactly once; class sizes sum to 16. The generated catalogue is replayed independently using bitwise rotations. Here, 0011 and 0101 both have two ones but are not rotations.</p>
      </section>
      <p class="lede">Remove distinctions that do not matter, without losing the ones that do. Then make the result independently checkable.</p>
      <section class="normalization-section" aria-labelledby="normalization-why">
        <{subheading} id="normalization-why">Why</{subheading}>
        <div class="normalization-motivations">
          <div><strong>Less redundancy</strong><p>Search one representative per justified equivalence class.</p></div>
          <div><strong>Exact answers</strong><p>Use discrete arithmetic and explicit bounds instead of numerical impressions.</p></div>
          <div><strong>Reusable evidence</strong><p>Check a compact witness or proof independently; preserve open gaps.</p></div>
        </div>
      </section>
      <section class="normalization-section" aria-labelledby="normalization-how">
        <div class="normalization-section-head"><{subheading} id="normalization-how">How</{subheading}>{ped.trigger("normalization-pipeline")}</div>
        <ol class="normalization-pipeline" {ped.describe("normalization-pipeline")}>
          <li><span>01</span><strong>Finitize</strong><p>Declare the carrier, cutoff or abstraction.</p></li>
          <li><span>02</span><strong>Normalize</strong><p>Choose canonical forms; justify equivalence.</p></li>
          <li><span>03</span><strong>Decide</strong><p>Enumerate or solve the exact instance.</p></li>
          <li><span>04</span><strong>Certify</strong><p>Produce and independently replay evidence.</p></li>
        </ol>
        <aside class="normalization-lift" {ped.describe("normalization-lifting")}>
          <div class="normalization-section-head"><strong>Lift only when justified</strong>{ped.trigger("normalization-lifting")}</div>
          <p>A coverage or cutoff theorem connects the finite result to the original quantifiers. Preserve semantics, legal continuations and witness recovery. A bounded check alone is not an unbounded proof.</p>
        </aside>
        <details class="note-record normalization-details"><summary>Methods and certificates</summary><div class="note-content">
          <p><strong>Objects:</strong> normal forms, quotients, invariants, matrices, finite automata and antichains.</p>
          <p><strong>Methods:</strong> rewriting, symmetry reduction, state deduplication, exact algebra, SAT and model checking.</p>
          <p><strong>Canonicality:</strong> N(x) = N(y) exactly when x and y are equivalent; repeating N changes nothing. For the four-bit example the equivalence is rotation, not equal bit count.</p>
          <p><strong>Evidence:</strong> witnesses, contradiction proofs, closure and optimality certificates, inductive invariants and kernel-checked proof terms. Each requires an exact claim, instance and checker.</p>
        </div></details>
      </section>
      <section class="normalization-section" aria-labelledby="normalization-where">
        <{subheading} id="normalization-where">Where I use it</{subheading}>
        <p class="small">Illustrative applications from the portfolio's reviewed {esc(data['profile']['snapshot'])} source snapshot. Each links to the project and its evidence, not a new proof or fresh upstream replay.</p>
        <ul class="normalization-cases">{''.join(case_rows)}</ul>
      </section>
      <aside class="normalization-lift">
        <strong>Canonical estate reference</strong>
        <p>{external(ESTATE_SOURCE,"Certified finite normalization · v1.0")} — the complete taxonomy, proof obligations and evidence-recording guidance. Advisory methodology; not a new domain authority or v3 contract.</p>
        <p class="small">Source revision <code>{ESTATE_REVISION[:12]}</code> · 9 December 2026.</p>
      </aside>
    </article>"""
