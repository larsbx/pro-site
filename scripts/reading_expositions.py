"""First-principles expositions, separate from research statements.

Each entry is reviewed or a draft; a draft is labelled as such wherever it
appears and is never cited as a reviewed exposition by an outline."""
from pathlib import Path
import html,json,re
import exposition as editorial
import theorems as th

ROOT=Path(__file__).resolve().parents[1]
TRAFFIC_FIGURES={"traffic-tick","traffic-stuck","traffic-blocker","traffic-least","traffic-free"}
WAREHOUSE_FIGURES={"wh-access","wh-comb","wh-depth","wh-stack","wh-puzzle","wh-frontier"}
FOLD_FIGURES={"fold-divide","fold-tree","fold-cost","fold-converge","fold-rates","fold-golden","fold-angles","fold-atlas","fold-mixed"}
FIGURES={"",*TRAFFIC_FIGURES,*FOLD_FIGURES,*WAREHOUSE_FIGURES,"fibonacci","matrix","eigenvalues","language","tiling","frequency","residues","balanced","overlap","graph","defect","fibre","loop","renewal-arithmetic","renewal-witness","renewal-saturation","renewal-ranks","renewal-mass"}
STATUSES={"reviewed","draft"}
DRAFT_NOTE="Every worked example is computed exactly and tested, but the text has not yet passed the human review of mathematical fidelity and teaching quality; statements and evidence remain on the linked research page."
def esc(x):return html.escape(str(x),quote=True)
def load():
    data=json.loads((ROOT/"data/expositions.json").read_text())
    editorial.require(set(data)=={"schema_version","entries"} and data["schema_version"]==1,"expositions schema")
    seen=set()
    for e in data["entries"]:
        base={"id","title","project","status","description","audience","boundary","topics"}
        editorial.require(set(e) in (base,base|{"upstream"}),"exposition record fields")
        upstream=e.get("upstream")
        if upstream is not None:
            editorial.require(set(upstream)=={"repository","revision","ref"} and re.fullmatch(r"larsbx/[A-Za-z0-9._-]+",upstream["repository"])
                and re.fullmatch(r"[0-9a-f]{40}",upstream["revision"]) and re.fullmatch(r"[A-Za-z0-9._/-]+",upstream["ref"]),"exposition upstream pin: "+e["id"])
        editorial.require(e["status"] in STATUSES,"exposition status: "+str(e.get("id")))
        editorial.require(re.fullmatch(r"[a-z0-9-]+",e["id"]) and e["id"] not in seen,"duplicate or invalid exposition ID")
        seen.add(e["id"])
        for key in ("title","description","audience","boundary"):editorial.prose(e[key],e["id"]+"/"+key)
        ids=set()
        editorial.require(e["topics"],"empty exposition")
        for t in e["topics"]:
            fields={"id","title","lead","definition","formula","figure","question","answer","theorems"}
            editorial.require(set(t)-fields<={"lean","notes"} and fields<=set(t) and (not set(t)&{"lean","notes"} or upstream is not None),"exposition topic fields")
            for ref in t.get("notes",()):
                editorial.require(set(ref)=={"path","name"} and re.fullmatch(r"docs/research/[A-Za-z0-9_.-]+\.md",ref["path"]),"unregistered research note: "+e["id"]+"/"+t["id"])
                editorial.prose(ref["name"],e["id"]+"/"+t["id"]+"/notes",limit=10)
            for ref in t.get("lean",()):
                editorial.require(set(ref)=={"path","line","name"} and re.fullmatch(r"[A-Za-z0-9_/]+\.lean",ref["path"]) and type(ref["line"]) is int and ref["line"]>0
                    and re.fullmatch(r"[A-Za-z_][A-Za-z0-9_']*",ref["name"]),"unregistered Lean reference: "+e["id"]+"/"+t["id"])
            editorial.require(re.fullmatch(r"[a-z0-9-]+",t["id"]) and t["id"] not in ids,"duplicate or invalid topic ID")
            ids.add(t["id"])
            for key in ("title","lead","definition","question","answer"):
                editorial.prose(t[key],e["id"]+"/"+t["id"]+"/"+key,limit=115)
            editorial.require(t["figure"] in FIGURES,"unknown exposition figure")
            editorial.require(len(t["theorems"])==len(set(t["theorems"])),"duplicate theorem reference")
    return sorted(data["entries"],key=lambda e:e["title"].casefold())

def path(e):return "expositions/"+e["id"]+".html"
def reviewed_entries():return [e for e in load() if e["status"]=="reviewed"]
def tiles(word):return '<span class="exposition-word" role="img" aria-label="'+esc(" ".join(word))+'">'+''.join(f'<span class="letter-{c}" aria-hidden="true">{c}</span>' for c in word)+'</span>'
def warehouse_specimens():return json.loads((ROOT/"data/warehouse-specimens.json").read_text())["specimens"]
def floor_table(rows):
    label={"A":"aisle","S":"storage"}
    H=len(rows)
    body=''.join(f'<tr><th scope="row">{H-1-r}</th>'+''.join(f'<td class="warehouse-{c}" aria-label="{label[c]}">{c}</td>' for c in row)+'</tr>' for r,row in enumerate(rows))
    return f'<table class="exposition-matrix traffic-grid warehouse-grid"><caption>A: aisle, S: storage; rows top to bottom</caption><tbody>{body}</tbody></table>'
SIMULATED="Simulation snapshot, not a theorem."
def warehouse_figure(kind):
    s=warehouse_specimens()[kind]
    if kind=="wh-access":
        return floor_table(s["connected"]),"Every third row aisle, joined by column 0: accessible, with 48 of 81 cells storing bins. The animation also shows the rows unjoined and a layout with unreachable cells."
    if kind=="wh-comb":
        return table("The comb of 1 × k bricks",["Depth k","Bricks per bar","Storage share"],[(k,2*k,f"{2*k}/{2*k+1}") for k in s["depths"]]),"Exact shares; the animation draws each comb and the W5 bound that it attains."
    if kind=="wh-depth":
        return table("Lane depth against bins and picks per 1000 ticks",["Depth","Bins","Picks"],[(r["depth"],r["bins"],r["picks"]) for r in s["rows"]]),SIMULATED+" "+s["setting"][0].upper()+s["setting"][1:]+"."
    if kind=="wh-stack":
        kinds=("racks","hexagonal","square")
        return table("Same height, same footprint: bins and picks per 1000 ticks",["Height","Racks","Hexagonal grid","Square grid"],[(r["height"],*(f'{r[k]["bins"]} / {r[k]["picks"]}' for k in kinds)) for r in s["rows"]]),SIMULATED+" "+s["setting"][0].upper()+s["setting"][1:]+"."
    if kind=="wh-puzzle":
        return '<table class="exposition-matrix traffic-grid warehouse-grid"><caption>Tick '+str(s["ticks"][0])+': T target bin, B other bins, . empty; the port is the left cell of the middle row</caption><tbody>'+''.join('<tr>'+''.join(f'<td>{c}</td>' for c in row)+'</tr>' for row in s["frames"][0])+'</tbody></table>',f'A retrieval traced by the simulator: by tick {s["ticks"][-1]} the target has reached the port, carried by shifting bins into empty cells.'
    if kind=="wh-frontier":
        return table("Bins against picks per 1000 ticks",["Design","Size","Bins","Picks"],[(q["design"],q["label"],q["bins"],q["picks"]) for q in s["points"]]),SIMULATED+" "+s["setting"][0].upper()+s["setting"][1:]+"."
def traffic_specimens():return json.loads((ROOT/"data/traffic-specimens.json").read_text())["specimens"]
TRAFFIC_CAPTIONS={
    "traffic-tick":"Starting state. The animation computes six ticks exactly and counts each class after every tick.",
    "traffic-stuck":"A full east row: every car faces an occupied cell. The animation contrasts it with a north car waiting at a closed gate.",
    "traffic-blocker":"A stuck state of both classes. The animation follows blockers from the car at (3, 0) until a cell repeats.",
    "traffic-least":"A full north column on the 4 × 3 torus: three cars, the least jam on this torus.",
    "traffic-free":"Eight cars on the 4 × 4 torus. The animation runs eight ticks: no car is delayed and the state returns to the start.",
}
def torus(rows):
    glyph={".":"","E":"→","N":"↑"}
    label={".":"empty","E":"east car","N":"north car"}
    H=len(rows)
    head='<tr><td></td>'+''.join(f'<th scope="col">{x}</th>' for x in range(len(rows[0])))+'</tr>'
    body=''.join(f'<tr><th scope="row">{H-1-r}</th>'+''.join(f'<td class="traffic-{c}" aria-label="{label[c]}">{glyph[c]}</td>' for c in row)+'</tr>' for r,row in enumerate(rows))
    return f'<table class="exposition-matrix traffic-grid"><caption>Cells (x, y); y increases upward</caption><tbody>{body}</tbody><tfoot>{head}</tfoot></table>'
def fold_specimens():return json.loads((ROOT/"data/fold-specimens.json").read_text())["specimens"]
def table(caption,head,rows):
    h="".join(f'<th scope="col">{esc(x)}</th>' for x in head)
    b="".join("<tr>"+f'<th scope="row">{esc(r[0])}</th>'+"".join(f"<td>{esc(x)}</td>" for x in r[1:])+"</tr>" for r in rows)
    return f'<table class="exposition-matrix"><caption>{esc(caption)}</caption><thead><tr>{h}</tr></thead><tbody>{b}</tbody></table>'
def fold_figure(kind):
    """No-script fallback: the specimen's own exact values, which the scene builders and tests check against the kernel."""
    s=fold_specimens()[kind]
    if kind=="fold-divide":
        return table("Crossing point on the base",("Mark a","P = 1/(1 + a)"),list(zip(s["marks"],s["points"]))),"The animation creases E to B and F to C on a 3 : 2 sheet for each mark, then turns a square half a turn to show method II."
    if kind=="fold-tree":
        return table("Cheapest construction",("Target","Folds","Digits of q/p"),[(s["target"],s["folds"],"["+"; ".join(map(str,s["cf"]))+"]")]),f'The animation grows the tree of division marks to depth {s["depth"]} and then highlights the only path to {s["target"]}.'
    if kind=="fold-cost":
        return '<p class="exposition-scroll">'+esc(" → ".join(s["chain"]))+'</p>',f'The animation draws each of the {len(s["chain"])-1} crossings on the unit edge; {s["target"]} has continued-fraction digits [{"; ".join(map(str,s["cf"]))}].'
    if kind=="fold-converge":
        return table("Fujimoto’s thirds",("First guess","Limit","Error per round"),[(s["guess"],s["limit"],"× "+s["ratio"])]),f'The animation folds the ends alternately for {s["rounds"]} rounds and shows the exact distance to the limit after every fold.'
    if kind=="fold-rates":
        return table("Error factor per round",("Round","Folds","Factor"),[(r["label"],r["folds"],r["ratio"]) for r in s["rounds"]]),f'The animation plots all three on a log scale up to {s["budget"]} folds, where the binary cycle is {s["advantage"]} times more accurate than Fujimoto’s fifths.'
    if kind=="fold-golden":
        return '<p class="exposition-scroll">'+esc(", ".join(s["ratios"]))+', …</p>',"The animation draws the cobweb of y = 1/(1 + x) against y = x, one fold at a time."
    if kind=="fold-angles":
        return table("Side division, p. 46",("Polygon","Mark","Error (°)","Proved bound (°)"),[(f'{r["n"]}-gon',r["mark"],r["error"],"exact" if r["error"]=="0.00" else "< "+r["bound"]) for r in s["rows"]]),"The animation draws each mark’s ray from O beside the true central angle."
    if kind=="fold-atlas":
        return table("Signed error of each construction",("Construction","Error (°)"),[(f'{r["polygon"]}, {r["how"]}',"exact" if r["error"]=="0.00" else r["error"]) for r in s["rows"]]),"The animation shows the errors as bars on a ±2° scale, one group of constructions at a time."
    if kind=="fold-mixed":
        return '<p class="exposition-scroll">'+esc(" → ".join(s["chain"]))+'</p>',f'The animation builds 1/{s["q"]} in {len(s["moves"])} halving and division steps, against {s["division"]} by division alone, then compares costs for every 1/q up to 64.'
def figure(kind):
    body=caption=""
    if kind in FOLD_FIGURES:
        body,caption=fold_figure(kind)
    elif kind in WAREHOUSE_FIGURES:
        body,caption=warehouse_figure(kind)
    elif kind in TRAFFIC_FIGURES:
        body=torus(traffic_specimens()[kind]["rows"]);caption=TRAFFIC_CAPTIONS[kind]
    elif kind=="fibonacci":
        body='<div class="iteration-rows">'+''.join(f'<div><span>n = {n}</span>{tiles(w)}</div>' for n,w in enumerate(["a","ab","aba","abaab","abaababa"]))+'</div>'
        caption="Each row applies the same rule to the preceding row."
    elif kind=="matrix":
        body='<table class="exposition-matrix"><caption>Fibonacci incidence matrix</caption><thead><tr><th scope="col">Image of</th><th scope="col">a</th><th scope="col">b</th></tr></thead><tbody><tr><th scope="row">Count a</th><td>1</td><td>1</td></tr><tr><th scope="row">Count b</th><td>1</td><td>0</td></tr></tbody></table>'
        caption="Read a column to see the counts in one substitution image."
    elif kind=="eigenvalues":
        body='<div class="eigenvalue-rows"><div><span>β ≈ 1.618</span><span class="eigenvalue-bar expand"></span></div><div><span>|β′| ≈ 0.618</span><span class="eigenvalue-bar contract"></span></div></div>'
        caption="The bars share a numerical scale; the exact values are given below."
    elif kind=="language":
        body='<div class="exposition-scroll"><span>… </span>'+tiles("abaababaabaab")+'<span> …</span></div>'
        caption="A small window of a legal Fibonacci word. Any contiguous block inside is a factor."
    elif kind=="tiling":
        body='<div class="tiling-example"><div><span class="tile-a">a</span></div><span class="tiling-operation">Inflate by β and subdivide</span><div><span class="tile-a">a</span><span class="tile-b">b</span></div></div>'
        caption="Both rows use the same scale: a has length β and b has length 1. The second row is β times the first."
    elif kind=="frequency":
        body='<div class="frequency-bar" role="img" aria-label="Fibonacci letter frequencies: a is one over beta; b one over beta squared."><span class="freq-a">a: 1/β</span><span class="freq-b">b: 1/β²</span></div>'
        caption="The normalized positive eigenvector gives the exact Fibonacci letter frequencies."
    elif kind=="residues":
        body='<table class="exposition-matrix"><caption>Compatible residues of 5</caption><thead><tr><th scope="col">mod 2</th><th scope="col">mod 4</th><th scope="col">mod 8</th></tr></thead><tbody><tr><td>1</td><td>1</td><td>5</td></tr></tbody></table>'
        caption="Scalar example of residue information at successive powers of 2, not a matrix-adic computation for a particular substitution."
    elif kind=="balanced":
        body='<div class="balanced-demo"><div><span>Before</span>'+tiles("ab")+'<br>'+tiles("ba")+'</div><div><span>After</span>'+tiles("aba")+'<br>'+tiles("aab")+'</div></div>'
        caption="The first letter of both images coincides; the remaining two letters form another balanced pair."
    elif kind=="overlap":
        body='<div class="overlap-demo" role="img" aria-label="Fibonacci intervals: a begins at zero, b begins at beta minus one, and both end at beta."><div><span class="overlap-a">a</span></div><div><span class="overlap-b">b</span></div></div>'
        caption="Example at w=(1,−1)ᵀ and ℓ=(β,1), so b starts at β−1. Their interiors overlap."
    elif kind=="graph":
        body='<div class="graph-example"><p><span>(ab, ba)</span> ⇄ <span>(ba, ab)</span></p><p>↘ &nbsp; &nbsp; ↙</p><p><strong>(a, a)</strong></p></div>'
        caption="Both non-singleton Fibonacci factors have a child of the other type and a singleton coincidence child. Singleton descendants are omitted."
    elif kind=="defect":
        body=tiles("ab")+' '+tiles("ba")
        caption="The ordered length-two counts differ only in the ab and ba coordinates."
    elif kind=="fibre":
        body='<div class="fibre-example"><span>T₁ ↦ z</span><span>T₂ ↦ z</span><span>T₃ ↦ z</span></div>'
        caption="Schematic fibre: distinct tiling labels may share a realization z; they need not be pairwise nonproximal."
    elif kind=="loop":
        body='<svg class="loop-diagram" viewBox="0 0 320 100" role="img" aria-label="A closed loop with four vertices, alongside successive graph cohomology levels"><path d="M20 20 H80 V80 H20 Z" fill="none" stroke="currentColor" stroke-width="3"/><g fill="currentColor"><circle cx="20" cy="20" r="5"/><circle cx="80" cy="20" r="5"/><circle cx="80" cy="80" r="5"/><circle cx="20" cy="80" r="5"/></g><text x="105" y="54" font-size="16" fill="currentColor">H¹(G) → H¹(G) → …</text></svg>'
        caption="Schematic example of a graph cycle and the successive levels; not the graph of a specific PSC family."
    elif kind=="renewal-arithmetic":
        body='<table class="exposition-matrix"><caption>Exact nonunit arithmetic for 1 / 0112 / 001</caption><tbody><tr><th scope="row">Determinant</th><td>2</td></tr><tr><th scope="row">Cubic discriminant</th><td>−268</td></tr><tr><th scope="row">Root interval</th><td>2 &lt; β &lt; 3</td></tr><tr><th scope="row">Conjugate squared modulus</th><td>2/β &lt; 1</td></tr></tbody></table>'
        caption="Exact integer input certificate. The animated sequence includes the positive matrix power and rational root checks."
    elif kind=="renewal-witness":
        body='<div class="graph-example"><p><span>(20, 02)</span> → <span>(001, 100)</span></p><p>Literal discovery, then selected decreasing ranks</p><p><span>(001, 100)</span> → <span>(110, 011)</span> → <strong>(1, 1)</strong></p><p>2 → 1 → 0</p></div>'
        caption="Exact ordered certificate path. Selected child ordinals and half-open spans: 0 at [0,3), 0 at [0,3), 1 at [2,3). The animated frames display the full zero-return cuts; word spacing is ordinal."
    elif kind=="renewal-saturation":
        body='<table class="exposition-matrix"><caption>Exact closure for 1 / 0112 / 001</caption><tbody><tr><th scope="row">Ordered seeds</th><td>6</td></tr><tr><th scope="row">Discovery rounds</th><td>10</td></tr><tr><th scope="row">Ordered states</th><td>136</td></tr><tr><th scope="row">Literal edges</th><td>978</td></tr><tr><th scope="row">Longest track</th><td>53 letters</td></tr></tbody></table>'
        caption="After 10 discovery rounds, checking every row adds no state. Terminal coincidence rows are empty."
    elif kind=="renewal-ranks":
        body='<table class="exposition-matrix"><caption>Complete ordered terminal carriers</caption><thead><tr><th scope="col">Rule</th><th scope="col">States</th><th scope="col">Max. least hit</th></tr></thead><tbody><tr><th scope="row">Nonunit</th><td>136</td><td>2</td></tr><tr><th scope="row">Tribonacci</th><td>11</td><td>1</td></tr><tr><th scope="row">Identity</th><td>6</td><td>None</td></tr></tbody></table>'
        caption="The exact identity certificate has six self-loops and no singleton coincidence; finite does not mean productive."
    elif kind=="renewal-mass":
        body='<table class="exposition-matrix"><caption>Two-step populations at state 7 (001, 100)</caption><tbody><tr><th scope="row">Full</th><td>(6, 10, 4)</td></tr><tr><th scope="row">Retained</th><td>(5, 8, 4)</td></tr><tr><th scope="row">Lost</th><td>(1, 2, 0)</td></tr></tbody></table>'
        caption="All 134 nonterminal rows satisfy the exact rational loss bound 1/75, so a two-step length-weighted retained fraction is at most 74/75. The bound uses the complete literal graph with multiplicities."
    else:return ""
    return '<figure class="exposition-figure" data-psc-animation="'+esc(kind)+'"><div class="psc-static">'+body+'</div><figcaption>'+esc(caption)+'</figcaption></figure>'

def renewal_sources(kind):
    repo="https://github.com/larsbx/pisot-substitution-conjecture-research"
    pinned=repo+"/blob/17a355f2ecebfda199a3eb16ef2b087bab74bec9/docs/psc-native-g1-correspondence-2026-12-12.md"
    oracle=repo+"/blob/dfc13b113f60560320f0aa0245b216c072be72e2/oracles/python/renewal_certificate.py"
    native=repo+"/blob/50113f2a02e14edd4bc5a9573eb54ec2651405a9/archive/2026-12-13/renewal-effective-enumeration/README.md"
    if kind=="renewal-arithmetic":return '<p class="scope">Exact specimen arithmetic; the pinned family theorem has its own verification record below.</p>'
    if kind=="renewal-witness":return f'<p class="scope">Exact finite witness · <a href="../data/psc-renewal-nonunit.jsonl" download>Complete literal certificate (JSONL)</a></p>'
    if kind=="renewal-saturation":return '<p class="scope">Exact finite closure · <a href="../data/psc-renewal-replay.json">Source pins and SHA-256 receipts</a></p>'
    if kind=="renewal-mass":return '<p class="scope">Exact finite balanced-pair inequality, derived from the downloaded nonunit certificate; not a new general geometric-packet result.</p>'
    if kind=="renewal-ranks":
        files=("nonunit","tribonacci","identity")
        downloads=" · ".join(f'<a href="../data/psc-renewal-{name}.jsonl" download>{name.capitalize()} certificate (JSONL)</a>' for name in files)
        return f'<p class="scope"><strong>Finite exact replay.</strong> {downloads} · <a href="../data/psc-renewal-replay.json">Source pins and SHA-256 receipts</a></p><p class="scope">Generated with the <a href="{oracle}">pinned research oracle</a> and independently checked here against all literal rows and ranks. The <a href="{native}">native Lean enumeration candidate</a> recorded local source-matched replay; fresh hosted acceptance remains separate. <a href="{pinned}">General G1 candidate and scope</a>.</p>'
    return ""

def closure_sources():
    repo="https://github.com/larsbx/pisot-substitution-conjecture-research"
    return (
        '<p class="scope">Proof distinction: the external proof excludes persistent disjoint parents at rank greater than one. The extracted small-cycle argument only needs positive rank; it uses the actual history and separation hypotheses to obtain common positioned descendants by growth comparison. The native path then transports this ingredient, not the conclusion about spectrum.</p>'
        f'<p class="scope"><a href="https://github.com/google-deepmind/formal-papers/tree/c563da3cfb34c6d5f92a43ef54308b0029b3ff4e/PaperLib/Dynamics/SymbolicDynamics/PisotSubstitution">Pinned Liu–Liu / PaperLib proof</a> · <a href="{repo}/issues/44">Live native G1 correspondence</a> · <a href="{repo}/pull/722">Replay repair</a> · <a href="{repo}/issues/46">Constructive certificates</a></p>'
        '<p class="scope">Status snapshot: December 12, 2026. The external theorem is accepted as an imported result; the #717/#722 general native endpoint is merged but not yet accepted by the complete cross-source Lean replay. A finite certificate replay never promotes that status.</p>'
    )

def upstream_line(e,t):
    """Pinned declarations and research notes on an upstream branch that the theorem register has not admitted."""
    if not (t.get("lean") or t.get("notes")):return ""
    u=e["upstream"];base=f'https://github.com/{u["repository"]}/blob/{u["revision"]}/';where=f'branch {esc(u["ref"])} at {esc(u["revision"][:7])}; not merged upstream or reviewed here'
    out=""
    if t.get("lean"):
        links=" · ".join(f'<a href="{esc(base+r["path"])}#L{r["line"]}"><code>{esc(r["name"])}</code></a>' for r in t["lean"])
        out+=f'<p class="upstream-line" data-upstream-lean="true"><strong>Unregistered formalization</strong> ({where}): {links}</p>'
    if t.get("notes"):
        links=" · ".join(f'<a href="{esc(base+r["path"])}">{esc(r["name"])}</a>' for r in t["notes"])
        out+=f'<p class="upstream-line" data-upstream-note="true"><strong>Research note, not in the theorem register</strong> ({where}): {links}</p>'
    return out

def render(e,bundle,project_path,*,has_updates=False):
    topics=[]
    for t in e["topics"]:
        refs=[]
        for key in t["theorems"]:
            tid="T-"+e["project"]+"-"+key
            editorial.require(tid in bundle["by_id"],"unknown exposition theorem "+tid)
            row=bundle["by_id"][tid]
            refs.append(f'<a href="../{esc(project_path)}#{esc(th.anchor(row))}">{esc(row["title"])}</a>')
        formula=f'<p class="exposition-formula">{esc(t["formula"])}</p>' if t["formula"] else ""
        cite='<p class="source-line"><strong>Research and exact scope:</strong> '+' · '.join(refs)+'</p>' if refs else ""
        cite+=upstream_line(e,t)
        boundary=closure_sources() if t["id"]=="frontier" else ""
        protected=' data-psc-proof-boundary="true"' if t["figure"].startswith("renewal-") or t["id"]=="frontier" else ""
        topics.append(f'<section id="{esc(t["id"])}" class="exposition-topic"{protected}><h2>{esc(t["title"])}</h2><p>{esc(t["lead"])}</p>{figure(t["figure"])}{renewal_sources(t["figure"])}<p>{esc(t["definition"])}</p>{formula}<details class="exposition-check"><summary>{esc(t["question"])}</summary><p>{esc(t["answer"])}</p></details>{cite}{boundary}</section>')
    toc='<ol class="exposition-contents">'+''.join(f'<li><a href="#{esc(t["id"])}">{esc(t["title"])}</a></li>' for t in e["topics"])+'</ol>'
    latest=f'<p><a href="../{esc(project_path)}#project-updates">Latest research developments</a></p>' if has_updates else ""
    ids={t["id"] for t in e["topics"]}
    trail='<p><a href="#nonunit-arithmetic">Follow the certificate-backed closure trace</a> · <a href="#frontier">Imported proof and native verification</a></p>' if {"nonunit-arithmetic","frontier"}<=ids else ""
    draft=f'<p class="plan-status" role="note" data-exposition-status="draft"><strong>Draft.</strong> {esc(DRAFT_NOTE)}</p>' if e["status"]=="draft" else ""
    return f'<article id="exposition-{esc(e["id"])}" data-exposition-status="{esc(e["status"])}"><header class="subject-header" data-psc-proof-boundary="true"><h1>{esc(e["title"])}</h1><p class="main-result">{esc(e["description"])}</p><p class="scope">{esc(e["audience"])}</p>{draft}<p><a href="../{esc(project_path)}">Research programme and exact theorem statements</a></p>{latest}{trail}</header><details class="exposition-check"><summary>Contents</summary>{toc}</details>{"".join(topics)}<p class="scope" data-exposition-boundary="true">{esc(e["boundary"])}</p></article>'

# Outlines in preparation: one per area of study. They plan a reviewed
# exposition; they assert no mathematics and never restate a theorem.
PLAN_FIELDS={"id","area","title","reader","point","builds_on","sections","review"}
SECTION_FIELDS={"id","question","example","projects","theorems"}
PLAN_STANDARD=(
    "Write each section in the order motivation, definition, worked example, self-check, following the mathematical exposition standard.",
    "Link each cited theorem to its canonical statement and source; do not restate or strengthen it.",
    "Verify every worked example independently and obtain human review of mathematical fidelity before promotion to the reviewed catalogue.",
)
def plan_path(p):return "expositions/"+p["id"]+".html"
def load_plans(areas):
    """areas: ordered mapping from area label to its member programme IDs."""
    data=json.loads((ROOT/"data/exposition-plans.json").read_text())
    editorial.require(set(data)=={"schema_version","entries"} and data["schema_version"]==1,"exposition plan schema")
    reviewed={e["id"]:e for e in reviewed_entries()}
    seen={e["id"] for e in load()};covered=set()  # plan pages share the expositions/ namespace
    for p in data["entries"]:
        where="plan/"+str(p.get("id"))
        editorial.require(set(p)==PLAN_FIELDS,"exposition plan fields: "+where)
        editorial.require(re.fullmatch(r"[a-z0-9-]+",p["id"]) and p["id"] not in seen,"duplicate or invalid exposition plan ID: "+where)
        seen.add(p["id"])
        editorial.require(p["area"] in areas and p["area"] not in covered,"unknown or repeated area: "+where)
        covered.add(p["area"]);members=set(areas[p["area"]])
        editorial.prose(p["title"],where+"/title",limit=12)
        editorial.prose(p["reader"],where+"/reader",limit=40)
        editorial.prose(p["point"],where+"/point",limit=45)
        editorial.require(all(b in reviewed and reviewed[b]["project"] in members for b in p["builds_on"]),"plan continues an exposition outside its area: "+where)
        editorial.require(2<=len(p["sections"])<=6,"plan section count: "+where)
        ids=set();used=set()
        for s in p["sections"]:
            editorial.require(set(s)==SECTION_FIELDS and re.fullmatch(r"[a-z0-9-]+",s["id"]) and s["id"] not in ids,"plan section shape or ID: "+where)
            ids.add(s["id"])
            editorial.prose(s["question"],where+"/"+s["id"]+"/question",limit=25)
            editorial.require(s["question"].endswith("?"),"plan section must pose a question: "+where+"/"+s["id"])
            editorial.prose(s["example"],where+"/"+s["id"]+"/example",limit=40)
            editorial.require(s["projects"] and set(s["projects"])<=members and len(set(s["projects"]))==len(s["projects"]),"plan section programmes outside its area: "+where+"/"+s["id"])
            editorial.require(len(set(s["theorems"]))==len(s["theorems"]),"duplicate theorem reference: "+where)
            used.update(s["projects"])
        editorial.require(used==members,"plan leaves area programmes unplaced: "+where)
        editorial.require(p["review"] and all(isinstance(x,str) for x in p["review"]),"plan review obligations: "+where)
        for i,x in enumerate(p["review"]):editorial.prose(x,where+"/review/"+str(i),limit=40)
    editorial.require(covered==set(areas),"every area of study needs an exposition plan")
    return sorted(data["entries"],key=lambda p:p["title"].casefold())

def link_rel(href,label):return f'<a href="../{esc(href)}">{esc(label)}</a>'
def render_plan(p,bundle,route,title_of):
    """route(pid) and title_of(pid) resolve programme and method destinations."""
    reviewed={e["id"]:e for e in reviewed_entries()}
    def theorem(section,tid):
        editorial.require(tid in bundle["by_id"],"unknown exposition theorem "+tid)
        row=bundle["by_id"][tid]
        editorial.require(row["project"] in section["projects"],"plan theorem outside its section programmes: "+tid)
        return f'<a href="../{esc(route(row["project"]))}#{esc(th.anchor(row))}">{esc(row["title"])}</a>'
    sections=[]
    for s in p["sections"]:
        programmes=" · ".join(f'<a href="../{esc(route(pid))}">{esc(title_of(pid))}</a>' for pid in s["projects"])
        results=" · ".join(theorem(s,t) for t in s["theorems"])
        cite=f'<p class="source-line"><strong>Programmes:</strong> {programmes}</p>'+(f'<p class="source-line"><strong>Results to explain:</strong> {results}</p>' if results else "")
        sections.append(f'<section id="{esc(s["id"])}" class="exposition-topic plan-section" data-plan-section="{esc(s["id"])}"><h2>{esc(s["question"])}</h2><p><strong>Starting example.</strong> {esc(s["example"])}</p>{cite}</section>')
    contents='<ol class="exposition-contents">'+''.join(f'<li><a href="#{esc(s["id"])}">{esc(s["question"])}</a></li>' for s in p["sections"])+'</ol>'
    continues="".join(f'<p class="source-line">Continues the reviewed exposition {link_rel(path(reviewed[b]),reviewed[b]["title"])}.</p>' for b in p["builds_on"])
    review="".join(f'<li>{esc(x)}</li>' for x in (*PLAN_STANDARD,*p["review"]))
    return (f'<article id="exposition-{esc(p["id"])}" data-exposition-status="outline"><header class="subject-header"><h1>{esc(p["title"])}</h1>'
            f'<p class="main-result">{esc(p["point"])}</p><p class="scope"><strong>Reader.</strong> {esc(p["reader"])}</p>'
            f'<p class="plan-status" role="note"><strong>Outline in preparation · {esc(p["area"])}.</strong> Each section names the question it will answer, a concrete starting example and the research it will draw on. Nothing here is a new mathematical claim; statements and evidence remain on the linked research pages.</p>{continues}</header>'
            f'{contents}{"".join(sections)}<section id="before-review" class="exposition-topic"><h2>Before review</h2><ul class="reading-list">{review}</ul></section></article>')

