#!/usr/bin/env python3
"""A portable glossary-only review of the same authored registry."""
import argparse
from pathlib import Path
import audit_terminology as audit
import build
import glossary as gl
import pedagogy as ped

def render():
    data=build.validate(build.load_catalog())
    body=gl.render_section(data,audit.audit(),ped,standalone=True)
    css="\n".join((gl.ROOT/"assets"/name).read_text() for name in ("styles.css","pedagogy.css","glossary.css"))
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow"><meta name="referrer" content="no-referrer"><title>Portfolio glossary — offline review</title>
<style>{css}
.glossary-review{{width:min(100%,890px);margin:auto;padding:26px clamp(16px,4vw,35px) 65px}}
.glossary-review-brand{{display:flex;align-items:center;gap:10px;margin-bottom:30px;padding-bottom:12px;border-bottom:1px solid var(--line)}}
</style></head>
<body><a class="skip-link" href="#main">Skip to main content</a><main id="main" class="glossary-review">
<div class="glossary-review-brand"><span class="brand-mark" aria-hidden="true">LB</span><span><strong>{gl.esc(data["profile"]["name"])}</strong><br><span class="small">Offline glossary review</span></span></div>
{body}</main>
{ped.shell(ped.page_keys(body))}
{ped.inline_script()}
<script>{(gl.ROOT/"assets/glossary.js").read_text()}</script>
</body></html>"""

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output",type=Path,nargs="?",default=gl.ROOT/"review/glossary-preview.html")
    args=parser.parse_args()
    content=render()
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(content,encoding="utf-8")
    print("Glossary-only offline review:",args.output.resolve(),len(content.encode()),"bytes")
