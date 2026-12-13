"""Reviewed first-principles expositions, separate from research statements."""
from pathlib import Path
import html,json,re
import exposition as editorial
import theorems as th

ROOT=Path(__file__).resolve().parents[1]
FIGURES={"","fibonacci","matrix","eigenvalues","language","tiling","frequency","residues","balanced","overlap","graph","defect","fibre","loop"}
def esc(x):return html.escape(str(x),quote=True)
def load():
    data=json.loads((ROOT/"data/expositions.json").read_text())
    editorial.require(set(data)=={"schema_version","entries"} and data["schema_version"]==1,"expositions schema")
    seen=set()
    for e in data["entries"]:
        editorial.require(set(e)=={"id","title","project","description","audience","topics"},"exposition record fields")
        editorial.require(re.fullmatch(r"[a-z0-9-]+",e["id"]) and e["id"] not in seen,"duplicate or invalid exposition ID")
        seen.add(e["id"])
        for key in ("title","description","audience"):editorial.prose(e[key],e["id"]+"/"+key)
        ids=set()
        editorial.require(e["topics"],"empty exposition")
        for t in e["topics"]:
            editorial.require(set(t)=={"id","title","lead","definition","formula","figure","question","answer","theorems"},"exposition topic fields")
            editorial.require(re.fullmatch(r"[a-z0-9-]+",t["id"]) and t["id"] not in ids,"duplicate or invalid topic ID")
            ids.add(t["id"])
            for key in ("title","lead","definition","question","answer"):
                editorial.prose(t[key],e["id"]+"/"+t["id"]+"/"+key,limit=115)
            editorial.require(t["figure"] in FIGURES,"unknown exposition figure")
            editorial.require(len(t["theorems"])==len(set(t["theorems"])),"duplicate theorem reference")
    return sorted(data["entries"],key=lambda e:e["title"].casefold())

def path(e):return "expositions/"+e["id"]+".html"
def tiles(word):return '<span class="exposition-word" role="img" aria-label="'+esc(" ".join(word))+'">'+''.join(f'<span class="letter-{c}" aria-hidden="true">{c}</span>' for c in word)+'</span>'
def figure(kind):
    body=caption=""
    if kind=="fibonacci":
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
    else:return ""
    return '<figure class="exposition-figure" data-psc-animation="'+esc(kind)+'"><div class="psc-static">'+body+'</div><figcaption>'+esc(caption)+'</figcaption></figure>'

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
        topics.append(f'<section id="{esc(t["id"])}" class="exposition-topic"><h2>{esc(t["title"])}</h2><p>{esc(t["lead"])}</p>{figure(t["figure"])}<p>{esc(t["definition"])}</p>{formula}<details class="exposition-check"><summary>{esc(t["question"])}</summary><p>{esc(t["answer"])}</p></details>{cite}</section>')
    toc='<ol class="exposition-contents">'+''.join(f'<li><a href="#{esc(t["id"])}">{esc(t["title"])}</a></li>' for t in e["topics"])+'</ol>'
    latest=f'<p><a href="../{esc(project_path)}#project-updates">Latest research developments</a></p>' if has_updates else ""
    return f'<article id="exposition-{esc(e["id"])}"><header class="subject-header"><h1>{esc(e["title"])}</h1><p class="main-result">{esc(e["description"])}</p><p class="scope">{esc(e["audience"])}</p><p><a href="../{esc(project_path)}">Research programme and exact theorem statements</a></p>{latest}</header><details class="exposition-check"><summary>Contents</summary>{toc}</details>{"".join(topics)}<p class="scope">The examples motivate the definitions. They establish neither the general PSC nor any new formalization. Research links retain the precise hypotheses and evidence boundaries of the canonical PSC record.</p></article>'
