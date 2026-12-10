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
    # A noninteractive marker retains topic coverage for explanatory labels
    # whose control is described elsewhere. No help button or overlay.
    return f'<span hidden {describe(key)}></span>'

def inline(key, content, *, cls="ped-inline"):
    """The trigger is a sibling, never nested in a label or another control."""
    return f'<span class="{cls}">{content}{trigger(key)}</span>'

def page_keys(body, extra=()):
    keys=set(extra)|set(re.findall(r'aria-describedby="ped-desc-([a-z0-9-]+)"',body)) - set(re.findall(r'id="ped-desc-([a-z0-9-]+)"',body))
    for marker in re.findall(r'<!--ASTRO_ISLAND:(torus|bml|wake|atlas)-->',body):
        keys.update(k for k in topics() if k.startswith(marker+"-"))
        if marker=="bml": keys.add("poster-gridlock-city")
    return keys

def shell(keys=None, *, scope="", heading="Explanations and terminology"):
    """Native inline reading section, not a modal or floating interface."""
    parts = []
    prefix = "ped-desc-" + (scope + "--" if scope else "")
    for key,t in topics().items():
        if keys is not None and key not in keys: continue
        assert re.fullmatch(r"[a-z0-9-]+", key)
        terms=glossary.help_definitions(key,t)
        # Related definitions remain directly below their motivation.
        definitions=(f'<div class="ped-related-terms">{terms}</div>' if terms else "")
        parts.append(f'<section class="ped-note" data-ped-note="{key}"><h4>{esc(t["title"])}</h4><p id="{prefix}{key}" data-ped-title="{esc(t["title"])}"><span data-ped-what>{esc(t["what"])}</span> <span data-ped-why>{esc(t["why"])}</span></p>{definitions}</section>')
    if not parts: return ""
    return '<details class="inline-pedagogy"><summary>'+esc(heading)+'</summary><div class="inline-pedagogy-body">'+"".join(parts)+"</div></details>"

def inline_css():
    return "<style>\n"+(ROOT/"assets/pedagogy.css").read_text()+"\n</style>"

def inline_script():
    return ""

if __name__ == "__main__":
    import sys
    prefixes=sys.argv[1:]
    print(shell({k for k in topics() if any(k.startswith(p) for p in prefixes)} if prefixes else None))
