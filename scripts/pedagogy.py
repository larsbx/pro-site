"""One authored topic catalogue for the Python shell, JSX islands and local labs."""
from __future__ import annotations
import html
import json
from functools import lru_cache
from pathlib import Path
import re
import glossary

ROOT = Path(__file__).resolve().parent.parent

def esc(s):
    return html.escape(str(s), quote=True)

@lru_cache(maxsize=1)
def topics():
    return json.loads((ROOT/"assets/pedagogy.json").read_text(encoding="utf-8"))

def describe(key):
    topics()[key]
    return f'data-ped-topic="{key}" aria-describedby="ped-desc-{key}"'

def trigger(key):
    name = esc(topics()[key]["title"])
    return (f'<button type="button" class="ped-help-trigger" data-ped-help="{key}" '
            f'aria-label="About {name}" aria-haspopup="dialog" aria-controls="ped-help-dialog" '
            'aria-expanded="false"><span class="ped-help-glyph" aria-hidden="true">?</span></button>')

def inline(key, content, *, cls="ped-inline"):
    """The trigger is a sibling, never nested in a label or another control."""
    return f'<span class="{cls}">{content}{trigger(key)}</span>'

def page_keys(body, extra=()):
    keys=set(extra)|set(re.findall(r'data-ped-(?:topic|help)="([a-z0-9-]+)"',body))
    for marker in re.findall(r'<!--ASTRO_ISLAND:(torus|bml|wake|atlas)-->',body):
        keys.update(k for k in topics() if k.startswith(marker+"-"))
        if marker=="bml": keys.add("poster-gridlock-city")
    return keys

def shell(keys=None):
    # Referencing a directly hidden element with aria-describedby provides
    # an accessible description without adding any permanent visible prose.
    parts = []
    definitions = []
    for key,t in topics().items():
        if keys is not None and key not in keys: continue
        assert re.fullmatch(r"[a-z0-9-]+", key)
        parts.append(f'<span id="ped-desc-{key}" data-ped-title="{esc(t["title"])}"><span data-ped-what>{esc(t["what"])}</span> <span data-ped-why>{esc(t["why"])}</span></span>')
        terms=glossary.help_definitions(key,t)
        if terms: definitions.append(f'<div id="ped-terms-{key}">{terms}</div>')
    return ("<div id=\"ped-help-descriptions\" hidden>"+"\n".join(parts)+"</div>"
            '<div id="ped-term-descriptions" hidden>' + "".join(definitions) + "</div>"
            '<dialog id="ped-help-dialog" class="ped-help-dialog" aria-modal="true" '
            'aria-labelledby="ped-help-title" aria-describedby="ped-help-what ped-help-why">'
            '<div class="ped-help-head"><h2 id="ped-help-title"></h2>'
            '<button class="ped-help-close" type="button" aria-label="Close explanation" autofocus>×</button></div>'
            '<div class="ped-help-copy"><p><strong>What it is</strong><span id="ped-help-what"></span></p>'
            '<p><strong>Why it matters</strong><span id="ped-help-why"></span></p></div><section id="ped-help-terms" class="ped-help-terms" aria-labelledby="ped-terms-heading" hidden><h3 id="ped-terms-heading">Terms in this explanation</h3><div id="ped-help-term-list"></div></section></dialog>')

def inline_css():
    return "<style>\n"+(ROOT/"assets/pedagogy.css").read_text()+"\n</style>"

def inline_script():
    return "<script>\n"+(ROOT/"assets/pedagogy.js").read_text()+"\n</script>"

if __name__ == "__main__":
    import sys
    prefixes=sys.argv[1:]
    print(shell({k for k in topics() if any(k.startswith(p) for p in prefixes)} if prefixes else None))
