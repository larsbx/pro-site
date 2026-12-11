"""Build presentation-only derivatives of the three digest-pinned local labs.

The source HTML (including every original script and style) is copied verbatim
except for one insertion immediately before </body>. Original paths/hashes
remain unchanged. Stable selectors attach the help outside model controls.
"""
from __future__ import annotations
from hashlib import sha256
import json
import pedagogy as ped
import journal

ROOT=ped.ROOT

def rule(topic, targets, anchor, placement="before", dynamic=None):
    out=dict(topic=topic,targets=targets,anchor=anchor,placement=placement)
    if dynamic: out["dynamic"]=dynamic
    return out

RECIPES={
    "fold-lab.html":[
        rule("fold-method","#method button","#method","after"),
        rule("fold-division-input","#n-sel, #k-rng","#k-rng","after"),
        rule("fold-division","#div-svg, .bench[aria-labelledby=b1] .readout","#div-svg"),
        rule("fold-convergence-input","#target button, #x0, #rounds","#rounds","after"),
        rule("fold-strip","#strip-svg","#strip-svg"),
        rule("fold-error","#err-svg, .bench[aria-labelledby=b2] table","#err-svg"),
        rule("fold-chain-input","#a0, #steps","#steps","after"),
        rule("fold-chain","#chain-svg, .bench[aria-labelledby=b3] table","#chain-svg"),
        rule("fold-polygon","#tri-svg, #tri-body tr, .bench[aria-labelledby=b4] table",".bench[aria-labelledby=b4] .bench-head","append","#tri-body"),
    ],
    "mechanical-metamaterials.html":[
        rule("motif-radius","#radius",".control:has(#radius) .line","append"),
        rule("motif-ratio","#ratio-mode, #ratio",".control:has(#ratio) .line","append"),
        rule("motif-direction","#direction, #beta",".control:has(#beta) .line","append"),
        rule("motif-hand","#hand","#hand","after"),
        rule("motif-policy","#policy, #reverse","label:has(#reverse)","after-inline"),
        rule("motif-reset","#reset","#reset","after"),
        rule("motif-print","#paper, #print-active, #print-all, #print-coupons",".panel[aria-label='Template and data export'] h2","append"),
        rule("motif-export","#svg-export, #json-export, #csv-export, #log-export",".panel[aria-label='Template and data export'] .actions","after"),
        rule("motif-compare","#sweep, #sweep button, #sweep svg",".panel[aria-labelledby=compare-title] .heading-row","append","#sweep"),
        rule("motif-view","#view",".view-switch","append"),
        rule("motif-focus","#focus-drawing, #focus-drawing svg, #metrics, #local-result","#focus-drawing","before",".focus-layout"),
        rule("motif-orders","details:has(#order-table) summary, #order-table table","details:has(#order-table)","before","#order-table"),
        rule("motif-comparison","#comparison-table, #boundary-controls summary, #boundary-controls table",".panel:has(#comparison-table) .heading-row","append","#boundary-controls"),
        rule("motif-protocol",".panel:has(#source-links) summary",".panel:has(#source-links) > h2","append"),
    ],
    "gridlock-city.html":[
        rule("city-mode","header nav button[data-mode]","header nav","append"),
        rule("city-screen","#screen","#stage","overlay"),
        rule("city-camera","#tilt, #turn, #zoom",".ctl:has(#zoom)","after-inline"),
        rule("city-time","#speed, #pause","#pause","after-inline"),
        rule("city-place","#c-place",".row:has(#c-place)","after"),
        rule("city-law","#presets-law, #c-rule, #c-green",".row:has(#c-green)","after"),
        rule("city-density","#c-rho, #c-slow",".row:has(#c-slow)","after"),
        rule("city-options","#c-box, #c-cross, #c-reroute, #c-loop",".checks","append"),
        rule("city-actions","#reset, #incident, #sweep",".panel[data-show=city] .btns","append"),
        rule("city-find","#c-where, #find button[type=submit]","#find","append"),
        rule("city-lab-input","#l-w, #l-h, #l-p, #l-rule, #l-reset",".panel[data-show=lab] .btns","append"),
        rule("city-live",".window:has(.stats) .stats, details:has(.stats)>summary",".window:has(.stats) > h3","append"),
        rule("city-flow","#diagram","#diagram"),
        rule("city-evidence",".links details:not(:has(.stats))>summary",".links","append"),
        rule("city-evidence","#real-readout, #lab-readout",".window:has(#lab-readout) > h3","append"),
        rule("city-evidence",".legend",".window:has(.legend) > h3","append"),
    ],
}
# These styles are confined to guided copies and preserve existing plot and
# control structure. Shared help buttons do not use upstream classes.
LAB_CSS="""/* Generated guide layout, not model CSS. */
.ped-help-ready .heading-row,.ped-help-ready .line{flex-wrap:wrap;min-width:0}
.ped-help-ready .heading-row .ped-help-trigger{margin-inline-start:auto!important}
.ped-help-ready .view-switch{flex-wrap:wrap}
.ped-help-ready .ped-help-line{min-height:var(--ped-target)}
/* The arcade map retains its source colors; guide surfaces use notebook tokens. */
body[data-mode] .ped-help-glyph{background:var(--ped-help-surface);color:var(--ped-help-ink);border-color:var(--ped-help-line)}
body[data-mode] .ped-help-dialog .ped-help-glyph{background:var(--ped-help-surface);color:var(--ped-help-ink)}
body[data-mode] .ped-help-trigger:focus-visible{outline-color:var(--ow-crease)!important}
body[data-mode] .row + .ped-help-line{margin-block:-9px -6px}
/* The source's evidence windows have a floating sticky Close control.
   Give the heading/help its own formatting context so the targets do not
   overlap. The original windows, close handlers and model stay intact. */
body[data-mode] .window > h3:first-of-type{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;min-width:0}
body[data-mode] .window > button.close{min-width:var(--ped-target);min-height:var(--ped-target)}
@media(max-width:640px){
  body[data-mode] .row{grid-template-columns:minmax(0,7em) minmax(0,1fr) minmax(0,3.4em)}
  body[data-mode] .row input{min-width:0}
}
@media print{.ped-help-line{min-height:0!important}}
"""

def sha(content):
    return sha256(content).hexdigest()

def products():
    existing=json.loads((ROOT/"data/demo-provenance.json").read_text())["demos"]
    out={}
    receipt={"schema_version":1,"adaptation":"Presentation-only notebook theme, contextual journal, pedagogical help and embedded terminology; original scripts and model bytes retained.","original_manifest":"data/demo-provenance.json","component_inputs":{p:sha((ROOT/p).read_bytes()) for p in ("assets/pedagogy.json","assets/pedagogy.js","assets/pedagogy.css","assets/fold-theme.css","assets/guided-theme.css","assets/journal.css","assets/journal.js","data/journal.json","scripts/journal.py","scripts/pedagogy.py","scripts/pedagogy_labs.py","scripts/glossary.py","data/glossary.json","data/help-glossary.json")},"demos":[]}
    for original in existing:
        source=ROOT/original["path"]
        raw=source.read_bytes()
        if sha(raw)!=original["vendored_sha256"]: raise ValueError("Guided lab source drift: "+str(source))
        recipe=RECIPES[source.name]
        keys={r["topic"] for r in recipe}
        # Inline only local, authored help code. The pinned lab scripts run
        # unchanged, then the recipe decorates their public document.
        recipe_json=json.dumps(recipe,ensure_ascii=False).replace("<","\\u003c")
        theme=(ROOT/"assets/fold-theme.css").read_text()+(ROOT/"assets/guided-theme.css").read_text()
        lab=source.stem
        journal_assets="<style>"+(ROOT/"assets/journal.css").read_text()+"</style><script>"+journal.guided_script(lab)+(ROOT/"assets/journal.js").read_text()+"</script>"
        injection= ("\n<!-- Generated pedagogical presentation; original lab retained separately. -->\n"+
            "<style>"+theme+"</style>"+
            ped.inline_css()+"<style>"+LAB_CSS+"</style>"+ped.shell(keys)+journal_assets+
            "<script>(function(recipe){for(const r of recipe){const apply=()=>{for(const n of document.querySelectorAll(r.targets)){n.dataset.pedTopic=r.topic;n.setAttribute('aria-describedby',[...new Set(((n.getAttribute('aria-describedby')||'')+' ped-desc-'+r.topic).trim().split(/\\s+/))].join(' '))}};apply();if(r.dynamic){const root=document.querySelector(r.dynamic);if(root)new MutationObserver(apply).observe(root,{childList:true,subtree:true})}}})("+recipe_json+");</script>\n").encode()
        assert raw.count(b"</body>")==1,source
        guided=raw.replace(b"</body>",injection+b"</body>")
        assert guided.replace(injection,b"",1)==raw
        target=ROOT/"demos/guided"/source.name
        # Source HTML uses CRLF only if the pinned source did; write bytes via
        # the caller to retain exact original-byte identity.
        out[target]=guided
        receipt["demos"].append({"original":original["path"],"original_sha256":sha(raw),"guided":str(target.relative_to(ROOT)),"guided_sha256":sha(guided),"topics":sorted(keys)})
    out[ROOT/"data/pedagogy-lab-provenance.json"]=(json.dumps(receipt,ensure_ascii=False,indent=2)+"\n").encode()
    return out
