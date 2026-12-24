"""Canonical reading workspace: a single contents page and one page per subject.

The catalogue, source-pinned MathML and reviewed assets remain authoritative.
The older portfolio generator remains a separately testable archival view;
it is not the public reading renderer.
"""
from pathlib import Path
from collections import defaultdict
import html, json, re
import build
import portfolio_index as idx
import theorems as th
import research_papers as papers
import pedagogy as ped
import glossary as gl
import atlas_gallery
import normalization as norm
import isnad_surfaces
import reading_expositions as expositions
import research_updates
import tangle_typology
import twist_catalogue
import visuals
import folding_book

ROOT=Path(__file__).resolve().parents[1]
# Deliberately explicit intellectual organization: no repository-category
# recursion, duplicated lab directory, or secondary contribution register.
# The Visuals page is navigation to each visual's home, not a lab directory.
MATHEMATICS=(
    ("Substitution dynamics",("pisot","s-adic-pisot")),
    ("Number theory",("pisot-vijayaraghavan","golden-normality","euler-powers","langlands")),
    ("Complex dynamics",("mandelbrot","bulb-ford")),
    ("Graphs and combinatorics",("arithmetic-bicycle","graph-product-ring","even-cycle-calculus","vizing-domination","vizing-support","cartesian-support-rank","hypercube-cycles","chord-diagram-symbols","z-spine")),
    ("Algebra, geometry and topology",("fujimoto","tiling","arborescent-tangles","tensor-multiplication","finite-group-tensor-geometry")),
    ("Discrete dynamical systems",("traffic","finite-swarm")),
    ("Mathematical methods",("finite-kernels","llm-kernel","lean-goose","novelty-lab","normalization","glossary")),
)
PEDAGOGY=("school-ops",)
ISLAMIC_SCIENCES=("ida","isnad-graph","taymiyyan-logic")
# Areas of study, in one place: each receives exactly one exposition outline.
AREAS=dict(MATHEMATICS)|{"Pedagogy":PEDAGOGY,"Formalized Islamic Sciences":ISLAMIC_SCIENCES}
DISPLAY={"isnad-graph":"Isnad Atlas and Chronicle","school-ops":"Curriculum and assessment","finite-kernels":"Exact finite computation","llm-kernel":"Exact speculative sampling","lean-goose":"Bounded formal expression checking","novelty-lab":"Mathematical novelty and review","langlands":"Finite Langlands computations"}
METHODS={"normalization":("02.14","Certified finite normalization","normalization.html"),"glossary":("02.13","Glossary","glossary.html")}
ACTIVE=tuple(p for _,names in MATHEMATICS for p in names if p not in METHODS)+PEDAGOGY+ISLAMIC_SCIENCES
# Where each demo index entry is read: a local lab page, or its home section.
LOCAL_LABS={"substitution":"pisot","field-orbit":"finite-kernels"}
LAB_TARGETS={"bml":"records/11.12.html#bml-torus","gridlock-city":"records/11.12.html#bml-torus","upstream-orbit":"records/11.11.html#rauzy-torus","mandelbrot-wake":"records/11.13.html#wake-cycles","mandelbrot-atlas":"records/11.13.html#ray-address-atlas","fold-lab":"demos/guided/fold-lab.html","paper-motifs":"demos/guided/mechanical-metamaterials.html","evidence-gate":"index.html"}
PSC_ROUTES=(
    ("Imported stationary theorem",("stationary-import",)),
    ("P0: backward transfer and seed productivity",("two-obstruction-completion","occurrence-path-lift","pds-necessary-conditions")),
    ("P1: constructive boundary hitting",("class-d-boundary","minus-class-a","plus-class-a","class-b-sectors","class-c-regions")),
    ("P1: native spectral families and finite domain",("family-spectrum","higher-determinant-spectrum","finite-pisot-census")),
    ("P2: independent C4 and cohomology",("leading-defect","matrix-adic-overlap","h4-hull-cohomology","cohomological-rank-two","nonunit-rank-two","family-nonconjugacy")),
)

def esc(v):return html.escape(str(v),quote=True)
def link(url,label):return f'<a href="{esc(url)}">{esc(label)}</a>'
def project_entry(index,pid):return idx.lookup(index,"project",pid)[2]
def project_path(index,pid):return "records/"+project_entry(index,pid)["id"]+".html"
def route(index,pid):return METHODS[pid][2] if pid in METHODS else project_path(index,pid)
def project_data(data):return {p["id"]:p for p in data["projects"]}
def reading_title(by,pid):return METHODS[pid][1] if pid in METHODS else DISPLAY.get(pid,by[pid]["title"])
def alphabetical(by,pids):return sorted(pids,key=lambda pid:reading_title(by,pid).casefold())

def page(title,body,*,prefix="",home=False,legacy_id=None,extra_css=(),extra_scripts=(),reading_class=""):
    css="".join(f'<link rel="stylesheet" href="{prefix}assets/{name}">' for name in ("fold-theme.css","reading.css",*extra_css))
    scripts="".join(f'<script defer src="{prefix}assets/{name}"></script>' for name in extra_scripts)
    before="" if home else f'<nav class="return-nav" aria-label="Return to index">{link(prefix+"index.html","Index")}</nav>'
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><meta name="referrer" content="no-referrer">
<title>{esc(title) if home else esc(title)+" — Open Workspace"}</title>{css}<link rel="icon" href="{prefix}assets/favicon.svg" type="image/svg+xml">{scripts}</head>
<body id="top"><main class="reading-main {'contents-main' if home else 'subject-main'} {reading_class}">{before}{body}</main></body></html>'''

def toc(data,index):
    by=project_data(data)
    def row(pid):
        if pid in METHODS:code,title,path=METHODS[pid];anchor=pid
        else:
            e=project_entry(index,pid);code=e["id"];title=DISPLAY.get(pid,by[pid]["title"]);path=project_path(index,pid);anchor="project-"+pid
        aliases={"pisot":("contributions","demo-substitution","demo-upstream-orbit"),"traffic":("demo-bml","demo-gridlock-city"),"mandelbrot":("project-math-vizops","21.14","demo-mandelbrot-wake","demo-mandelbrot-atlas"),"fujimoto":("demo-fold-lab","demo-paper-motifs"),"finite-kernels":("demo-field-orbit",)}
        hidden="".join(f'<span id="{esc(a)}" aria-hidden="true"></span>' for a in aliases.get(pid,()))
        return f'<li id="{esc(anchor)}">{hidden}<a id="{esc(code)}" href="{esc(path)}">{esc(title)}</a></li>' 
    math="".join(f'<section class="contents-group"><h2>{esc(label)}</h2><ul>{"".join(row(p) for p in alphabetical(by,names))}</ul></section>' for label,names in sorted(MATHEMATICS,key=lambda item:item[0].casefold()))
    exposition_rows="".join(f'<li id="exposition-{esc(e["id"])}"{' class="exposition-draft"' if e["status"]=="draft" else ""}>{link(expositions.path(e),e["title"])}{' <span class="outline-status">draft</span>' if e["status"]=="draft" else ""}</li>' for e in expositions.load())
    exposition_rows+="".join(f'<li id="exposition-{esc(p["id"])}" class="exposition-outline">{link(expositions.plan_path(p),p["title"])} <span class="outline-status">outline</span></li>' for p in expositions.load_plans(AREAS))
    disciplines=(
        ("expositions","Expositions",f'<ul>{exposition_rows}</ul>'),
        ("formalized-islamic-sciences","Formalized Islamic Sciences",f'<ul>{"".join(row(p) for p in alphabetical(by,ISLAMIC_SCIENCES))}</ul>'),
        ("mathematics","Mathematics",math),
        ("pedagogy","Pedagogy",f'<ul>{"".join(row(p) for p in alphabetical(by,PEDAGOGY))}</ul>'),
        ("visuals","Visuals",f'<ul><li id="visuals-all">{link(visuals.PATH,"Every experiment, animation and drawing")}</li><li id="visuals-folding">{link(folding_book.PATH,folding_book.TITLE)}</li></ul>'),
    )
    body='<nav id="projects" aria-label="Index">'+''.join(f'<section class="contents-discipline" id="{esc(ident)}"><h1>{esc(title)}</h1>{content}</section>' for ident,title,content in disciplines)+'</nav>'
    return page("Index",body,home=True)

def formula_blocks(record,bundle):
    out=[]
    for block in record["statement"]:
        if "display" in block:
            out.append(f'<div class="equation" tabindex="0" role="group" aria-label="Displayed equation">{bundle["math"][(True,block["display"])]}</div>')
        else:
            parts=th.split_text(block["text"])
            out.append('<p class="statement-prose">'+''.join(esc(v) if i%2==0 else bundle["math"][(False,v)] for i,v in enumerate(parts))+'</p>')
    return "".join(out)

def proof_excerpt_name(record):
    return "evidence/"+record["id"]+".txt"

def render_theorem(record,bundle,prefix="../",heading="h3"):
    note=bundle["notes"][record["id"]]
    status=th.STATUSES[record["proof_status"]][0]
    primary=[]
    for ref in record["evidence"]:
        s=bundle["sources"][ref["source"]]
        primary.append(link(th.source_url(s,ref),s["path"]+" · L"+str(ref["start_line"])+"–"+str(ref["end_line"])))
    lean=[]
    for ref in record["lean"]:
        s=bundle["sources"][ref["source"]]
        role="Related Lean lemma" if ref["role"]=="related" else "Lean declaration"
        lean.append(link(th.source_url(s,ref),role+": "+ref["name"]))
    if lean:lean.insert(0,link(prefix+proof_excerpt_name(record),"Read local Lean excerpts"))
    motivation=f'<p class="motivation" data-exposition-role="lead">{esc(note["lead"])}</p>'
    idea=f'<p class="proof-idea" data-exposition-role="idea"><strong>Key idea.</strong> {esc(note["idea"])}</p>'
    title=esc(record["title"]);anchor=th.anchor(record)
    argument=""
    lean_details=""
    sources=primary+lean
    if note.get("steps"):
        steps="".join(f'<li><strong>{esc(step["title"])}.</strong> {esc(step["text"])}</li>' for step in note["steps"])
        argument=(f'<details class="tangle-argument" data-exposition-proof="{esc(record["id"])}">'
                  f'<summary aria-label="Read the argument: {title}">Read the argument</summary>'
                  f'<ol>{steps}</ol><p class="scope">Reading guide to the cited argument, not a separate proof or verification.</p></details>')
        if record["lean"]:
            excerpts=[]
            for ref in record["lean"]:
                src=bundle["sources"][ref["source"]]
                role="Related Lean declaration, not a formalization of the whole statement" if ref["role"]=="related" else "Pinned Lean declaration"
                excerpts.append(f'<p class="scope">{esc(role)}: <strong>{esc(ref["name"])}</strong></p>'
                                f'<pre class="tangle-lean-code" tabindex="0" aria-label="Lean source excerpt {esc(ref["name"])}"><code>{esc(th.excerpt(src,ref))}</code></pre>'
                                f'<p class="source-line">{link(th.source_url(src,ref),src["path"]+" · L"+str(ref["start_line"])+"–"+str(ref["end_line"]))}</p>')
            lean_details=(f'<details class="tangle-argument" data-exposition-lean="{esc(record["id"])}">'
                          f'<summary aria-label="Related Lean excerpts for {title}">Related Lean excerpts</summary>'
                          +''.join(excerpts)+f'<p>{lean[0]}</p><p class="scope">Verbatim pinned excerpts; no fresh upstream Lean replay is implied.</p></details>')
            sources=primary
    return f'''<article class="reading-theorem" id="{esc(anchor)}" data-theorem-statement="{esc(record["id"])}" aria-labelledby="{esc(anchor)}-title">
<{heading} id="{esc(anchor)}-title">{title}</{heading}>
{motivation}<div class="statement"><p class="theorem-label">{esc(record["label"])}</p>{formula_blocks(record,bundle)}</div>
{idea}{argument}<p class="scope"><strong>Scope.</strong> {esc(record["scope"])}</p>
<p class="verification"><strong>{esc(status)}.</strong> {esc(record["formalization_note"])}</p>{lean_details}
<p class="source-line"><strong>Sources:</strong> {" · ".join(sources)}</p>
</article>'''

def theorem_section(pid,bundle,prefix="../"):
    rows=[r for r in bundle["records"] if r["project"]==pid]
    if not rows:return ""
    if pid=="pisot":
        by={r["id"].removeprefix("T-pisot-"):r for r in rows}
        assert {k for _,keys in PSC_ROUTES for k in keys}==set(by)
        content=[]
        for label,keys in PSC_ROUTES:
            records=[]
            for k in keys:
                r=by[k]
                records.append(render_theorem(r,bundle,prefix,heading="h4"))
                if k=="family-spectrum":
                    records.append(papers.render_for(r["id"],prefix=prefix,records=bundle["records"]))
            content.append(f'<section class="proof-route"><h3>{esc(label)}</h3>{"".join(records)}</section>')
        return '<section id="project-result"><h2>Contributions</h2><p class="scope">The imported stationary theorem is separate from the native results. P0–P2 group research by purpose, not asserted dependency edges. Independent novelty and human review are not established.</p>'+''.join(content)+'</section>'
    if pid == tangle_typology.PROJECT:
        taxonomy = tangle_typology.load()
        by = {r["id"].removeprefix(tangle_typology.PREFIX):r for r in rows}
        groups = []
        for axis in taxonomy["axes"]:
            records = "".join(render_theorem(by[k],bundle,prefix,heading="h4") for k in axis["results"])
            groups.append(f'<section class="tangle-result-group" id="tangle-results-{esc(axis["id"])}"><h3>{esc(axis["title"])}</h3>{records}</section>')
        return '<section id="project-result"><h2>Mathematical contributions</h2>'+"".join(groups)+'</section>'
    return '<section id="project-result"><h2>Mathematical results</h2>'+''.join(render_theorem(r,bundle,prefix) for r in rows)+'</section>'

def note_topics(keys):
    # No dialog, tooltip or extra glossary sub-tree: just an explanatory list
    # at the associated experiment. Keep every described control resolvable.
    parts=[]
    for key,row in ped.topics().items():
        if key in keys:
            parts.append(f'<div class="control-note" id="ped-desc-{esc(key)}"><dt>{esc(row["title"])}</dt><dd>{esc(row["what"])} {esc(row["why"])}</dd></div>')
    return f'<section class="experiment-notes"><h4>How to read the experiment</h4><dl>{"".join(parts)}</dl></section>' if parts else ""

def island(kind,key,title,intro):
    marker=f'<!--ASTRO_ISLAND:{kind}-->'
    keys=ped.page_keys(marker)
    return f'<section class="experiment" id="{esc(key)}"><h3>{esc(title)}</h3><p>{esc(intro)}</p>{marker}{note_topics(keys)}</section>'

def experiments(pid,index):
    if pid=="isnad-graph":
        return isnad_surfaces.links(prefix="../")
    if pid=="pisot":
        return '<section class="experiments" id="project-visuals"><h2>Experiments</h2><p>'+link("../lab-41.11.html","Literal substitution explorer")+'</p>'+island("torus","rauzy-torus","Rauzy torus diagnostic","Explore the parameter-dependent symbolic and geometric realization; the displayed trajectories are diagnostic, not a proof of the general conjecture.")+visuals.subject_stills(pid)+'</section>'
    if pid=="traffic":
        return '<section class="experiments" id="project-visuals"><h2>Experiment</h2>'+island("bml","bml-torus","BML cellular automaton","Vary density and transition rule to observe free flow, blocking and gridlock. The torus and street modes are finite simulations, not real-road predictions.")+'</section>'
    if pid=="mandelbrot":
        gallery=atlas_gallery.record_gallery()
        # Keep every verified snapshot on one canonical subject page. The
        # old gallery uses native more-details, not a modal.
        return '<section class="experiments" id="project-visuals"><h2>Experiments</h2>'+island("wake","wake-cycles","Rational wake cycles","The doubling orbit and characteristic fractions are exact; the background image is numerical.")+'<section class="experiment" id="ray-address-atlas"><h3>Ray address atlas</h3><p>Exact source-emitted rows and numerical parameter-plane placements are kept distinct.</p>'+gallery+'<!--ASTRO_ISLAND:atlas-->'+note_topics(ped.page_keys('<!--ASTRO_ISLAND:atlas-->'+gallery))+'</section>'+visuals.subject_stills(pid)+'</section>'
    if pid=="finite-kernels":
        return '<section class="experiments" id="project-visuals"><h2>Experiment</h2><p>'+link("../lab-41.12.html","Prime-field orbit explorer")+'</p></section>'
    if pid=="fujimoto":
        return '<section class="experiments" id="project-visuals"><h2>Experiments</h2><ul><li>'+link("../demos/guided/fold-lab.html","Fujimoto fold laboratory")+'</li><li>'+link("../demos/guided/mechanical-metamaterials.html","Paper-motif parameter laboratory")+'</li><li>'+link("../"+folding_book.PATH,folding_book.TITLE)+'</li></ul></section>'
    return ""

def subject(data,index,pid,bundle):
    p=project_data(data)[pid];e=project_entry(index,pid);title=DISPLAY.get(pid,p["title"])
    # Formal theorem statements supersede the abbreviated claim summaries on
    # the reading surface. Non-theorem evidence remains individually cited.
    matched={r["claim_title"] for r in bundle["records"] if r["project"]==pid}
    sources={s["id"]:s for s in p["sources"]}
    review=research_updates.validate(data)
    recent=review["sections"].get(pid)
    recent_titles=set(recent["claims"]) if recent else set()
    evidence=[]
    for c in p["claims"]:
        if c["title"] in recent_titles:continue
        if c["kind"]=="theorem" and c["title"] in matched:continue
        cite=" · ".join(link(sources[s]["url"],sources[s]["label"]) for s in c["sources"])
        evidence.append(f'<section class="claim"><h3>{esc(c["title"])}</h3><p>{esc(c["text"])}</p><p class="source-line">{cite}</p></section>')
    result=theorem_section(pid,bundle)
    if evidence:result+=f'<section id="{'project-evidence' if result else 'project-result'}"><h2>{"Learning material and evidence" if pid in PEDAGOGY else "Research tracks and evidence" if pid=="ida" else "Supporting evidence"}</h2>{"".join(evidence)}</section>'
    if not result:result='<section id="project-result"><h2>Research</h2></section>'
    # Project prose is retained once, not as a second card in the index.
    overview=''.join('<p>'+esc(x)+'</p>' for x in p["overview"][1:])
    developments=research_updates.render(data,p,review)
    intro=f'<p class="project-intro">{esc(p["overview"][0])}</p>'
    source_link=link("https://github.com/"+p["repo"],"Repository")
    exposition_links="".join(f'<p class="source-line">{link("../"+expositions.path(e),("Exposition draft: " if e["status"]=="draft" else "Exposition: ")+e["title"])}</p>' for e in expositions.load() if e["project"]==pid)
    exposition_links+="".join(f'<p class="source-line">{link("../"+expositions.plan_path(x),"Exposition outline: "+x["title"])}</p>' for x in expositions.load_plans(AREAS) if any(pid in s["projects"] for s in x["sections"]))
    taxonomy=tangle_typology.render(p,bundle) if pid==tangle_typology.PROJECT else ""
    main_result="" if taxonomy else f'<p class="main-result" data-main-result>{esc(p["highlight"])}</p>'
    body=f'''<article id="project-{esc(pid)}"><header class="subject-header"><span id="{esc(e["id"])}"></span><h1>{esc(title)}</h1>{intro}{main_result}{exposition_links}</header>
{taxonomy}
<section class="context"><h2>Context</h2>{overview}</section>
{developments}
{result}
{twist_catalogue.render(p) if pid==twist_catalogue.PROJECT else ""}
{experiments(pid,index)}
<section id="project-next"><h2>Open question</h2><p>{esc(p["next"])}</p><p class="scope">{esc(p["boundary"])}</p></section>
<p class="source-line project-source">{source_link} · {"Historical catalogue baseline" if recent else "Reviewed catalogue revision"} <code>{esc(p["revision"][:12])}</code></p></article>'''
    css=("reading-labs.css",) if p["demos"] else ()
    if pid==tangle_typology.PROJECT:css+=("tangle-typology.css",)
    if pid==twist_catalogue.PROJECT:css+=("twist-catalogue.css",)
    return page(title,body,prefix="../",extra_css=css)

def local_lab(data,index,d,parent):
    e=idx.lookup(index,"demo",d)[2]
    original=build.render_lab(data,index,e)
    # Only extract the lab's own article, never its old shell/navigation.
    start=original.index('<article class="lab-record"')
    end=original.index("</article>",start)+len("</article>")
    # A lab may contain nested articles; take the outer record through its
    # known final provenance paragraph.
    tail=original.index('<p class="lab-foot">',start)
    end=original.index("</article>",tail)+len("</article>")
    content=original[start:end]
    content=re.sub(r'<h1 id="[^"]+">[^<]+</h1>',f'<h1 id="{esc(e['id'])}">{esc(idx.title_for(e,data))}</h1>',content,count=1)
    content=content.replace("<details class=\"inline-pedagogy\">","<details class=\"inline-pedagogy\" open>")
    return page(idx.title_for(e,data),f'<p class="parent-link">{link(project_path(index,parent),project_data(data)[parent]["title"])}</p>{content}',extra_css=("reading-labs.css",),extra_scripts=("models.js","site.js"))

def redirect_page(title,target,*,prefix="",note=""):
    body=f'<h1>{esc(title)}</h1><p>{esc(note) if note else "This entry is now part of its subject page."}</p><p><a id="redirect-target" href="{esc(target)}">Continue</a></p><script>location.replace(document.getElementById("redirect-target").href);</script>'
    return page(title,body,prefix=prefix)

def normalization(data,index):
    # The earlier diagram/rotation example was explicitly removed. Preserve
    # the governing method, with exact criterion and named mathematical cases.
    by=project_data(data)
    cases=[]
    for pid,method,how,limit,names in norm.CASES:
        if pid not in ACTIVE:continue
        s={x["id"]:x for x in by[pid]["sources"]}
        cases.append(f'<section id="normalization-{esc(pid)}"><h3>{link(project_path(index,pid),by[pid]["title"])}: {esc(method)}</h3><p>{esc(how)}</p><p class="scope">{esc(limit)}</p><p class="source-line">{" · ".join(link(s[n]["url"],s[n]["label"]) for n in names)}</p></section>')
    body='''<article id="normalization"><h1>Certified finite normalization</h1><p class="main-result">Choose one canonical representative per justified equivalence class, then attach an independently checkable certificate.</p>
<h2>Method</h2><ol class="reading-list"><li><strong>Finitize:</strong> declare the carrier, abstraction and cutoff.</li><li><strong>Normalize:</strong> justify the equivalence relation and canonical forms.</li><li><strong>Decide:</strong> solve the exact finite instance.</li><li><strong>Certify:</strong> produce a witness that an independent checker can replay.</li></ol>
<h2>Canonicality and lifting</h2><p>For an equivalence relation ∼, require N(x) = N(y) exactly when x ∼ y, and N(N(x)) = N(x). The finite result transfers to an unbounded claim only through an explicit coverage or lifting theorem.</p><h2>Applications</h2>'''+''.join(cases)+f'<p class="source-line">{link(norm.ESTATE_SOURCE,"Source methodology and proof obligations")}</p></article>'
    return page("Certified finite normalization",body)

def glossary(data,index):
    entries=[r for r in gl.load()["entries"] if set(r["projects"])&set(ACTIVE)]
    groups=defaultdict(list)
    for r in entries:groups[r["domain"]].append(r)
    sections=[]
    for domain,rows in sorted(groups.items()):
        items="".join(f'<div id="term-{esc(r["id"])}"><dt>{esc(r["term"])}</dt><dd>{esc(r["definition"])}</dd><dd class="scope">{esc(r["portfolio_use"])}</dd></div>' for r in sorted(rows,key=lambda r:r["term"].casefold()))
        sections.append(f'<section><h2>{esc(domain)}</h2><dl>{items}</dl></section>')
    return page("Glossary",'<article id="glossary"><h1>Glossary</h1>'+''.join(sections)+'</article>')

def workspace_alias(data,index):
    # Retain direct links to the old register without an additional register
    # or duplicate statement. A known old identifier moves to its subject.
    rows=build.workspace.build(data)["records"];mapping={}
    for row in rows:
        pid=row.get("project")
        if pid not in ACTIVE:continue
        target=project_path(index,pid)
        if row.get("kind")=="theorem":target+="#theorem-"+row["id"]
        elif row.get("kind")=="obligation":target+="#project-next"
        else:target+="#project-result"
        mapping[row["id"]]=target
    js=json.dumps(mapping,ensure_ascii=True).replace("<","\\u003c")
    return page("Index",'<p><a id="redirect-target" href="index.html">Index</a></p><script>const destinations='+js+'; const key=decodeURIComponent(location.hash.slice(1).split("?")[0]); location.replace(destinations[key]||document.getElementById("redirect-target").href);</script>')

def write_pages(data,index,pages,public):
    b=th.bundle()
    assert len(set(ACTIVE))==len(ACTIVE) and set(ACTIVE)<=set(project_data(data))
    assert set(p["id"] for p in data["projects"] if p["category"]=="research")<=set(ACTIVE)
    def write(path,content):
        target=pages/path;target.parent.mkdir(parents=True,exist_ok=True);target.write_text(content,encoding="utf-8")
    write("index.html",toc(data,index))
    for exposition in expositions.load():
        assert exposition["project"] in ACTIVE
        write(expositions.path(exposition),page(exposition["title"],expositions.render(exposition,b,project_path(index,exposition["project"]),has_updates=exposition["project"] in research_updates.validate(data)["sections"]),prefix="../",extra_css=("expositions.css",),extra_scripts=("psc-animations.js",),reading_class="exposition-main"))
    by=project_data(data)
    for plan in expositions.load_plans(AREAS):
        write(expositions.plan_path(plan),page(plan["title"],expositions.render_plan(plan,b,lambda pid:route(index,pid),lambda pid:reading_title(by,pid)),prefix="../",extra_css=("expositions.css",),reading_class="exposition-main"))
    for _,_,e in idx.entries(index):
        if e["kind"]!="project":continue
        pid=e["target"];name=project_data(data)[pid]["title"]
        if pid in ACTIVE:content=subject(data,index,pid,b)
        elif pid=="math-vizops":content=redirect_page(name,"11.13.html#ray-address-atlas",prefix="../")
        else:content=redirect_page(name,"../index.html",prefix="../",note="This historical project is outside the current research and pedagogy index.")
        write("records/"+e["id"]+".html",content)
    write("workspace.html",workspace_alias(data,index))
    write(visuals.PATH,page("Visuals",visuals.render(data,index),extra_css=("reading-labs.css","visuals.css")))
    folding_book.write(write,page)
    write("metadata.html",redirect_page("Contents","index.html"))
    write("glossary.html",glossary(data,index));write("normalization.html",normalization(data,index))
    for _,_,e in idx.entries(index):
        if e["kind"]!="demo":continue
        d=e["target"]
        if d in LOCAL_LABS:content=local_lab(data,index,d,LOCAL_LABS[d])
        else:content=redirect_page(idx.title_for(e,data),LAB_TARGETS[d])
        write("lab-"+e["id"]+".html",content)
    # Preserve local, verbatim Lean excerpts for offline reading without
    # repeating hundreds of lines of code in the human-facing pages.
    for r in b["records"]:
        if not r["lean"] or r["project"] not in ACTIVE:continue
        lines=[r["title"],r["id"],r["formalization_note"],""]
        for ref in r["lean"]:
            s=b["sources"][ref["source"]]
            lines.extend([ref["name"]+" ("+ref["role"]+")",s["path"],"Revision "+s["revision"],"Git blob "+s["blob_sha"],"Lines "+str(ref["start_line"])+"–"+str(ref["end_line"]),"",th.excerpt(s,ref),""])
        dest=public/proof_excerpt_name(r);dest.parent.mkdir(parents=True,exist_ok=True);dest.write_text("\n".join(lines),encoding="utf-8")
