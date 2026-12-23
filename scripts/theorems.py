"""Reviewed mathematical statements, offline MathML and pinned Lean excerpts.

This is a presentation/traceability layer, never a Lean kernel replay or
an automated promotion of upstream claims. The full public source blobs are
retained in a non-published snapshot; only the reviewed excerpts are rendered.
"""
from __future__ import annotations
from collections import defaultdict
from functools import lru_cache
from pathlib import Path
from hashlib import sha1, sha256
import html
import json
import re
import xml.etree.ElementTree as ET
import pedagogy as ped
import exposition
import research_papers as papers

ROOT = Path(__file__).resolve().parents[1]
CATALOGUE = ROOT / "data/theorems.json"
SOURCES = ROOT / "data/upstream/theorem-sources.json"
MATH = ROOT / "data/theorem-math.json"
HEX40 = re.compile(r"^[0-9a-f]{40}$")
SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
INLINE = re.compile(r"\\\((.+?)\\\)", re.DOTALL)
DELIMITER = re.compile(r"\\[()[\]]")
LEANDCL = re.compile(r"^(?:noncomputable |private |protected )*(?:theorem|lemma|def|abbrev) ([A-Za-z0-9_.]+)(?=\s|:|\(|$)")
STATUSES = {
    "imported-lean": ("Imported theorem · replayed adapter", "Imported Lean formalization"),
    "lean": ("Lean source pinned", "Lean formalization"),
    "archived-lean": ("Archived Lean · not promoted", "Archived Lean formalization"),
    "partial-lean": ("Manuscript proof · partial Lean", "Related Lean excerpts"),
    "computer-assisted": ("Exact computer-assisted certificate", "Lean status"),
    "manuscript": ("Manuscript proof · no matched Lean", "Lean status"),
    "manuscript-imports": ("Manuscript + named imports · no matched Lean", "Lean status"),
    "manuscript-review": ("Manuscript argument · review pending", "Lean status"),
}
MATH_NS = "{http://www.w3.org/1998/Math/MathML}"
MATH_TAGS = set("annotation math mfrac mi mn mo mover mpadded mrow mspace msqrt mstyle msub msubsup msup mtable mtd mtext mtr munder munderover semantics mroot menclose mfenced".split())
# No HTML, annotation-xml, URL attributes, styles, IDs or event handlers.
MATH_ATTRS = set("accent accentunder columnalign columnspacing display displaystyle encoding fence frame height lspace mathvariant maxsize minsize rowalign rowspacing rspace scriptlevel separator stretchy width depth notation".split())


def require(ok, message):
    if not ok:
        raise ValueError("theorem register: " + message)


def esc(value):
    return html.escape(str(value), quote=True)


def blob_sha(raw):
    return sha1(b"blob " + str(len(raw)).encode() + b"\0" + raw).hexdigest()


@lru_cache(maxsize=1)
def documents():
    return (json.loads(CATALOGUE.read_text(encoding="utf-8")),
            json.loads(SOURCES.read_text(encoding="utf-8")),
            json.loads(MATH.read_text(encoding="utf-8")))


def split_text(text):
    parts = INLINE.split(text)
    require(all(not DELIMITER.search(s) for s in parts[::2]), "unbalanced inline TeX")
    require(all(s.strip() for s in parts[1::2]), "empty inline TeX")
    return parts


def expressions(records):
    expected = set()
    for record in records:
        for block in record["statement"]:
            if "display" in block:
                expected.add((True, block["display"]))
            else:
                expected.update((False, x) for x in split_text(block["text"])[1::2])
    return expected


def validate_math(manifest, records, source_digest):
    require(set(manifest) == {"version", "renderer", "source_sha256", "expressions"} and manifest["version"] == 1, "MathML manifest shape")
    version = json.loads((ROOT / "package.json").read_text())["dependencies"]["katex"]
    require(manifest["renderer"] == "KaTeX " + version + " / MathML only", "renderer version mismatch")
    require(manifest["source_sha256"] == source_digest, "stale TeX compilation")
    result = {}
    for row in manifest["expressions"]:
        require(set(row) == {"tex", "display", "mathml"} and type(row["display"]) is bool and isinstance(row["tex"], str), "MathML entry shape")
        key = (row["display"], row["tex"])
        require(key not in result, "duplicate compiled expression")
        require("<!" not in row["mathml"], "unexpected MathML declaration")
        math = ET.fromstring(row["mathml"])
        require(math.tag == MATH_NS+"math" and math.attrib.get("display") == ("block" if row["display"] else None), "display mode mismatch")
        for node in math.iter():
            require(node.tag.startswith(MATH_NS) and node.tag.removeprefix(MATH_NS) in MATH_TAGS, "unsupported MathML element")
            # KaTeX uses a zero-thickness fraction for binomial coefficients.
            extra = set(node.attrib) - MATH_ATTRS
            require(not extra or (extra == {"linethickness"} and
                    node.tag == MATH_NS+"mfrac" and node.attrib["linethickness"]=="0px"),
                    "unsupported MathML attributes")
        annotation = math.findall(".//"+MATH_NS+"annotation")
        require(len(annotation) == 1 and annotation[0].attrib == {"encoding":"application/x-tex"} and annotation[0].text == row["tex"] and not len(annotation[0]), "TeX annotation mismatch")
        result[key] = row["mathml"]
    require(set(result) == expressions(records), "missing or extra MathML expressions")
    return result


def open_namespace(lines):
    # Nested `namespace A` / `namespace B` blocks open `A.B`; `end B` closes only a namespace.
    stack = []
    for line in lines:
        m = re.match(r"^namespace ([A-Za-z0-9_.']+)\s*$", line)
        if m:
            stack.append(m.group(1))
        elif stack and line.strip() == "end " + stack[-1]:
            stack.pop()
    return ".".join(stack)


def source_url(source, ref=None):
    url = f'https://github.com/{source["repository"]}/blob/{source["revision"]}/{source["path"]}'
    if ref is not None:
        lo, hi = ref["start_line"], ref["end_line"]
        url += f"#L{lo}" + (f"-L{hi}" if hi != lo else "")
    return url


def excerpt(source, ref):
    # Retain the original whitespace and physical newlines. No proof synthesis.
    return "".join(source["raw"].splitlines(keepends=True)[ref["start_line"]-1:ref["end_line"]])


def validate(data, catalogue=None, snapshot=None, manifest=None):
    default_cat, default_snapshot, default_manifest = documents()
    cat = default_cat if catalogue is None else catalogue
    snapshot = default_snapshot if snapshot is None else snapshot
    manifest = default_manifest if manifest is None else manifest
    digest = sha256(CATALOGUE.read_bytes()).hexdigest() if catalogue is None else sha256((json.dumps(cat, ensure_ascii=False, indent=2)+"\n").encode()).hexdigest()
    require(set(cat) == {"version", "records"} and cat["version"] == 1, "catalogue version")
    require(set(snapshot) == {"version", "sources"} and snapshot["version"] == 1, "source snapshot version")
    projects = {p["id"]:p for p in data["projects"]}
    expected = {(p["id"], c["title"]) for p in projects.values() for c in p["claims"] if c["kind"] == "theorem"}
    sources = snapshot["sources"]
    lines = {}
    for key, source in sources.items():
        require(set(source)=={"project","repository","revision","path","blob_sha","raw"}, "source shape: "+key)
        pid, path = source["project"], source["path"]
        p = projects.get(pid)
        require(p is not None and p["visibility"] == "public" and re.fullmatch(r"larsbx/[A-Za-z0-9._-]+",source["repository"]) and p["repo"] == source["repository"], "source not a catalogued public project: "+key)
        # Later PSC sources require a separate exact, explicitly reviewed project pin.
        reviewed_source = pid == "pisot" and any(
            q["revision"] == source["revision"] and q.get("blob_sha") == source["blob_sha"]
            and q["url"] == source_url(source) for q in p["sources"])
        require((source["revision"] == p["revision"] or reviewed_source) and HEX40.fullmatch(source["revision"]), "source revision drift: "+key)
        require(key == pid+":"+path and re.fullmatch(r"[A-Za-z0-9_./-]+",path) and all(part not in ("", ".", "..") for part in path.split("/")) and path.endswith((".md", ".lean", ".tex")), "source path: "+key)
        require(isinstance(source["raw"],str) and 0 < len(source["raw"].encode("utf-8")) <= 500000 and HEX40.fullmatch(source["blob_sha"]) and blob_sha(source["raw"].encode("utf-8")) == source["blob_sha"], "Git blob mismatch: "+key)
        lines[key] = source["raw"].splitlines()
    ids, covered, used = set(), set(), set()
    for record in cat["records"]:
        rid, pid, claim_title = record["id"], record["project"], record["claim_title"]
        require(set(record)=={"id","project","claim_title","title","label","proof_status","statement","scope","evidence","lean","formalization_note"}, "record shape: "+rid)
        require(rid.startswith("T-"+pid+"-") and SLUG.fullmatch(rid[2:]) and rid not in ids, "duplicate or invalid theorem ID: "+rid)
        ids.add(rid)
        require((pid,claim_title) in expected, "not a reviewed theorem claim: "+rid)
        covered.add((pid,claim_title))
        p = projects[pid]
        claim = next(c for c in p["claims"] if c["kind"] == "theorem" and c["title"] == claim_title)
        claim_pins = {(s["url"],s.get("blob_sha")) for s in p["sources"] if s["id"] in claim["sources"] and "blob_sha" in s}
        for field in ("title","label","scope","formalization_note"):
            require(isinstance(record[field], str) and record[field].strip(), f"missing {field}: {rid}")
        require(record["label"] in {"Theorem","Lemma","Proposition","Counterexample","Theorem (continuation)","Theorem 1","Theorem 4","Theorem S","Corollary S′","Theorem A2.1","Theorem A2.2"}, "unreviewed statement label: "+rid)
        status = record["proof_status"]
        require(status in STATUSES, "invalid proof status: "+rid)
        require(record["statement"] and any("display" in b for b in record["statement"]), "missing displayed LaTeX: "+rid)
        for b in record["statement"]:
            require(set(b) in ({"text"},{"display"}) and all(isinstance(x,str) and x.strip() for x in b.values()), "statement block shape: "+rid)
            if "text" in b: split_text(b["text"])
        require(record["evidence"], "missing mathematical source: "+rid)
        seen_refs=set(); linked=False
        for ref, is_lean in [(r,False) for r in record["evidence"]]+[(r,True) for r in record["lean"]]:
            require(set(ref)==({"source","start_line","end_line","name","role"} if is_lean else {"source","start_line","end_line"}), "source range shape: "+rid)
            key=ref["source"]
            require(key in sources and sources[key]["project"]==pid, "cross-project or missing source: "+rid)
            source=sources[key]; used.add(key)
            a,b=ref["start_line"],ref["end_line"]
            require(type(a) is int and type(b) is int and 1<=a<=b<=len(lines[key]), "invalid source range: "+rid)
            signature=(key,a,b,is_lean)
            require(signature not in seen_refs, "duplicate source range: "+rid); seen_refs.add(signature)
            if not is_lean:
                linked |= (source_url(source),source["blob_sha"]) in claim_pins
            else:
                require(source["path"].endswith(".lean") and ref["role"] in {"formalization","related"}, "not Lean evidence: "+rid)
                declaration=LEANDCL.match(lines[key][a-1])
                require(declaration is not None and ref["name"].endswith("."+declaration.group(1)), "declaration name/range mismatch: "+rid)
                namespace=ref["name"][:-(len(declaration.group(1))+1)]
                require(open_namespace(lines[key][:a-1]) == namespace, "declaration namespace mismatch: "+rid)
                require(lines[key][b-1].strip() and (b==len(lines[key]) or not lines[key][b].strip() or not lines[key][b][0].isspace()), "incomplete declaration body: "+rid)
                if ref["role"]=="formalization":
                    require(not re.search(r"\b(?:sorry|admit)\b", excerpt(source,ref)), "unfinished declaration: "+rid)
                if status=="lean":
                    require(not source["path"].startswith("archive/"), "archived proof cannot be promoted: "+rid)
        require(linked, "not bound to the reviewed claim's mathematical evidence: "+rid)
        roles={s["role"] for s in record["lean"]}
        require((status in {"lean","archived-lean","imported-lean"} and roles=={"formalization"}) or (status=="partial-lean" and roles=={"related"}) or ((status.startswith("manuscript") or status=="computer-assisted") and not roles), "proof status contradicts declarations: "+rid)
        if status in {"archived-lean","imported-lean"}:
            require(all(sources[r["source"]]["path"].startswith("archive/") for r in record["lean"]), "candidate source not archived: "+rid)
    require(covered == expected, "not all reviewed theorem claims have explicit statements")
    require(used == set(sources), "unused source snapshot material")
    psc = psc_contributions(cat["records"])
    math = validate_math(manifest,cat["records"],digest)
    notes = exposition.theorem_notes(cat["records"], sources)
    return {"notes":notes, "psc":psc, "records":cat["records"], "by_id":{r["id"]:r for r in cat["records"]}, "sources":sources, "math":math}


def psc_contributions(records, payload=None):
    if payload is None:
        payload = json.loads((ROOT/"data/psc-contributions.json").read_text(encoding="utf-8"))
    require(set(payload)=={"version","records"} and payload["version"]==1, "PSC contribution catalogue version")
    rows = payload["records"]
    expected = {r["id"] for r in records if r["project"]=="pisot"}
    require(len(rows)==18 and {r["theorem_id"] for r in rows}==expected, "PSC contribution coverage")
    require(len({r["id"] for r in rows})==18, "duplicate PSC contribution ID")
    ranks=[]
    for row in rows:
        require(set(row)=={"id","theorem_id","featured_rank","motivation","mechanism","summary"}, "PSC contribution shape")
        tid=row["theorem_id"]
        cid="C-pisot-selected" if tid=="T-pisot-family-spectrum" else "C-"+tid[2:]
        require(row["id"]==cid, "PSC contribution identity")
        rank=row["featured_rank"]
        require(type(rank) is int and 0<=rank<=8, "PSC featured rank")
        ranks.append(rank)
        require(all(isinstance(row[k],str) and row[k].strip() for k in ("motivation","mechanism","summary")), "PSC exposition missing")
    require(ranks==list(range(1,9))+[0]*10, "PSC featured ordering")
    return {r["theorem_id"]:r for r in rows}


def psc_featured(href=""):
    b=bundle()
    return '<nav id="psc-contributions" class="psc-featured" aria-label="Featured PSC contributions"><h3>Featured results</h3><ol>'+''.join(
        f'<li><a href="{esc(href+"#"+anchor(b["by_id"][m["theorem_id"]]))}">{esc(b["by_id"][m["theorem_id"]]["title"])}</a></li>'
        for m in b["psc"].values() if m["featured_rank"])+'</ol></nav>'


@lru_cache(maxsize=1)
def bundle():
    # Called for rendering after catalogue validation. The separate validating
    # entrypoint also checks mutations and caller-provided catalogue revisions.
    return validate(json.loads((ROOT/"data/projects.json").read_text()))


def for_project(project):
    return [r for r in bundle()["records"] if r["project"] == project]


def for_claim(project,title):
    return [r for r in for_project(project) if r["claim_title"] == title]


def source_rows(record, sources):
    rows=[]
    for ref in record["evidence"]+record["lean"]:
        s=sources[ref["source"]]
        rows.append({"url":source_url(s,ref),"revision":s["revision"],"blob_sha":s["blob_sha"],"label":ref.get("name",s["path"]+f' · lines {ref["start_line"]}–{ref["end_line"]}')})
    return rows


def statement_text(record):
    return "\n\n".join(b["text"] if "text" in b else "\\["+b["display"]+"\\]" for b in record["statement"])


def anchor(record):
    return "theorem-"+record["id"]


def render(record, *, data=None, ident=None, heading="h3"):
    b=bundle() if data is None else data
    sources, math = b["sources"], b["math"]
    ident=ident or anchor(record)
    mid=ident+"-title"
    note=b["notes"][record["id"]]
    meta=b["psc"].get(record["id"])
    motivation=f'<p class="theorem-motivation" data-exposition-role="lead">{esc(note["lead"])}</p>' if meta else f'<p class="theorem-lead" data-exposition-role="lead">{esc(note["lead"])}</p>'
    mechanism=f'<p class="theorem-mechanism" data-exposition-role="idea"><strong>Proof idea.</strong> {esc(note["idea"])}</p>' if meta else f'<p class="theorem-idea" data-exposition-role="idea"><strong>Key idea.</strong> {esc(note["idea"])}</p>'
    rank=f' data-featured-rank="{meta["featured_rank"]}"' if meta and meta["featured_rank"] else ""
    blocks=[]
    for block in record["statement"]:
        if "display" in block:
            blocks.append(f'<div class="theorem-equation" tabindex="0" role="group" aria-label="Displayed equation">{math[(True,block["display"])]}</div>')
        else:
            parts=split_text(block["text"])
            text="".join(esc(x) if i%2==0 else math[(False,x)] for i,x in enumerate(parts))
            blocks.append('<p class="theorem-prose">'+text+'</p>')
    status, trigger = STATUSES[record["proof_status"]]
    codes=[]
    for ref in record["lean"]:
        s=sources[ref["source"]]
        url=source_url(s,ref)
        role="Related lemma — not a formalization of the displayed theorem" if ref["role"]=="related" else "Verbatim declaration and proof/definition"
        # Encode physical newlines as character references so the enclosing
        # document's whitespace normalization cannot alter the source excerpt.
        code=esc(excerpt(s,ref)).replace("\r","&#13;").replace("\n","&#10;")
        codes.append(f'''<section class="lean-excerpt"><h4>{esc(ref['name'])}</h4>
          <p class="lean-role">{esc(role)}</p>
          <pre tabindex="0" aria-label="Lean source for {esc(ref['name'])}"><code class="language-lean">{code}</code></pre>
          <p class="lean-source"><a href="{esc(url)}" target="_blank" rel="noopener noreferrer">{esc(s['path'])} · L{ref['start_line']}–{ref['end_line']}</a><br>Revision <code>{esc(s['revision'])}</code><br>Git blob <code>{esc(s['blob_sha'])}</code></p></section>''')
    citations=[]
    for ref in record["evidence"]:
        s=sources[ref["source"]]
        citations.append(f'<li><a href="{esc(source_url(s,ref))}" target="_blank" rel="noopener noreferrer">{esc(s["path"])} · L{ref["start_line"]}–{ref["end_line"]}</a><br><small>Revision <code>{esc(s["revision"])}</code> · blob <code>{esc(s["blob_sha"])}</code></small></li>')
    evidence='<ul class="theorem-source-list">'+"".join(citations)+'</ul>'
    exact_note = '<p class="lean-qualification">Verbatim source excerpts; imports and surrounding section parameters are at the indicated source links. Source binding is checked, not a fresh Lean build or axiom audit.</p>' if codes else '<p class="lean-qualification">No matching Lean declaration is included for this statement. The mathematical source is provided instead; no Lean code has been synthesized.</p>'
    return f'''<article class="theorem-statement" data-theorem-statement="{esc(record['id'])}"{rank} id="{esc(ident)}" aria-labelledby="{esc(mid)}" {ped.describe('theorem-statement')}>
      <header class="theorem-header"><div class="ped-inline"><{heading} id="{esc(mid)}"><span class="theorem-label">{esc(record['label'])}.</span> {esc(record['title'])}</{heading}>{ped.trigger('theorem-statement')}</div>
        <span class="theorem-status" data-proof-status="{esc(record['proof_status'])}">{esc(status)}</span></header>
      {motivation}<div class="theorem-math">{''.join(blocks)}</div>{mechanism}
      <p class="theorem-scope"><strong>Scope.</strong> {esc(record['scope'])}</p>
      <div class="theorem-actions"><details class="lean-details" data-lean-details data-lean-title="{esc(record['title'])}"><summary {ped.describe('theorem-lean')}>{esc(trigger)}</summary>
        <div class="lean-panel" data-lean-panel {ped.describe('theorem-lean')}><p class="lean-status">{esc(status)}</p><p>{esc(record['formalization_note'])}</p>{exact_note}{''.join(codes)}<h4>Mathematical sources</h4>{evidence}</div>
      </details>{ped.trigger('theorem-lean')}<a class="theorem-source-link" href="{esc(source_url(sources[record['evidence'][0]['source']],record['evidence'][0]))}" target="_blank" rel="noopener noreferrer">Mathematical source</a></div>
    </article>'''


def section(project, *, heading="h2", child_heading="h3", paper_prefix=None):
    records=for_project(project)
    if not records: return ""
    if project=="pisot":
        # Editorial proof-route grouping, not inferred proof dependencies.
        groups=[
          ("Imported stationary theorem", ("stationary-import",)),
          ("P0 · backward transfer and seed productivity", ("two-obstruction-completion","occurrence-path-lift","pds-necessary-conditions")),
          ("P1 · constructive boundary hitting", ("class-d-boundary","minus-class-a","plus-class-a","class-b-sectors","class-c-regions")),
          ("P1 · native spectral families and finite domain", ("family-spectrum","higher-determinant-spectrum","finite-pisot-census")),
          ("P2 · independent C4 and cohomology", ("leading-defect","matrix-adic-overlap","h4-hull-cohomology","cohomological-rank-two","nonunit-rank-two","family-nonconjugacy")),
        ]
        by_id={r["id"].removeprefix("T-pisot-"):r for r in records}
        assert {k for _,keys in groups for k in keys}==set(by_id), "PSC proof route coverage"
        content='<p class="small">The imported stationary theorem is separate from native contributions. P0–P2 group the research by purpose, not by asserted dependency edges. Independent novelty and human validation are not established.</p>'
        sub="h"+str(min(6,int(child_heading[1])+1))
        for label,keys in groups:
            content+=f'<section class="proof-route"><{child_heading}>{esc(label)}</{child_heading}>'+''.join(render(by_id[k],heading=sub)+(papers.render_for(by_id[k]['id'],prefix=paper_prefix,records=bundle()['records']) if paper_prefix is not None else '') for k in keys)+'</section>'
        return f'<section class="theorem-section" aria-label="Contributions"><{heading}>Contributions ({len(records)})</{heading}>{content}</section>'
    return f'<section class="theorem-section" aria-label="Mathematical results"><{heading}>Mathematical results ({len(records)})</{heading}>'+''.join(render(r,heading=child_heading) for r in records)+'</section>'
