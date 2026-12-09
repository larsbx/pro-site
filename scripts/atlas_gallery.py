"""Static, source-bound snapshot gallery for the Math-vizops register entry."""
from __future__ import annotations

import base64
from functools import lru_cache
from html import escape
from urllib.parse import quote

import pedagogy as ped
import prepare_atlas_snapshots as snapshots

ROOT=snapshots.ROOT

def esc(s):
    return escape(str(s),quote=True)

@lru_cache(maxsize=1)
def manifest():
    return snapshots.verify()

def data_uri(relative,mime):
    return "data:"+mime+";base64,"+base64.b64encode((ROOT/relative).read_bytes()).decode("ascii")

def snapshot_image(row,*,prefix,standalone=False,eager=False):
    w,h=row["render"]["size"]
    if standalone:
        # Maintains the portfolio's resource-free, single-file review contract.
        uri=data_uri(row["image"],"image/png")
        return f'<svg class="atlas-snapshot-pixels" viewBox="0 0 {w} {h}" role="img" aria-label="{esc(row["alt"])}"><image href="{uri}" width="{w}" height="{h}"/></svg>'
    return (f'<img class="atlas-snapshot-pixels" src="{esc(prefix+row["image"])}" '
            f'width="{w}" height="{h}" loading="{"eager" if eager else "lazy"}" decoding="async" alt="{esc(row["alt"])}">')

def figure(row,*,prefix="",home_href=None,primary=False,standalone=False,eager=False,full=False):
    topic=row["topic"]
    pic=snapshot_image(row,prefix=prefix,standalone=standalone,eager=eager)
    # The photo and its pedagogy button are separate actions, never nested.
    if home_href is not None and not standalone:
        # Preserve the register's primary atlas visual/entry link; the other
        # thumbnails deep-link to their individual featured figures.
        href=home_href if primary else home_href+"#atlas-snapshot-"+row["id"]
        cls='class="entry-visual" data-visual-id="mandelbrot-atlas"' if primary else 'class="atlas-snapshot-image"'
        target=f'<a {cls} href="{esc(href)}" {ped.describe(topic)} aria-label="Open Math-vizops: {esc(row["title"])}">{pic}</a>'
    elif standalone:
        target=f'<div class="atlas-snapshot-image" {ped.describe(topic)}>{pic}</div>'
    else:
        href=prefix+row["image"]
        target=f'<a class="atlas-snapshot-image" href="{esc(href)}" target="_blank" rel="noopener noreferrer" {ped.describe(topic)} aria-label="Open full-size {esc(row["title"])} raster">{pic}</a>'
    attrs=f' id="atlas-snapshot-{esc(row["id"])}"' if home_href is None else ""
    # Julia metadata in the visible captions must distinguish the dynamical
    # plane from parameter-plane crops. Other exact keys stay in local help.
    typ='<span class="atlas-snapshot-type">Julia</span>' if row["group"]=="julia" else ""
    caption=f'<span class="atlas-snapshot-meta">{esc(row["caption"])}</span>' if full else ""
    return f'<figure class="atlas-snapshot-card" data-atlas-snapshot="{esc(row["id"])}"{attrs}><div class="ped-visual">{target}{ped.trigger(topic)}</div><figcaption><strong>{esc(row["title"])}</strong>{typ}{caption}</figcaption></figure>'

def grid(rows,**kwargs):
    return '<div class="atlas-snapshot-grid">'+"".join(figure(row,**kwargs) for row in rows)+'</div>'

def more(man,except_ids,*,prefix="",standalone=False):
    content=[]
    for group,title in man["groups"].items():
        rows=[r for r in man["snapshots"] if r["group"]==group and r["id"] not in except_ids]
        if rows:
            content.append(f'<section class="atlas-snapshot-group"><h3>{esc(title)}</h3>'+grid(rows,prefix=prefix,standalone=standalone,full=True)+'</section>')
    count=len(man["snapshots"])-len(except_ids)
    key="atlas-snapshot-more"
    return (f'<div class="ped-disclosure atlas-snapshot-disclosure"><details class="atlas-snapshot-more"><summary {ped.describe(key)}>More structures ({count})</summary>'
            +''.join(content)+'</details>'+ped.trigger(key)+'</div>')

def source_link(*,prefix="",standalone=False):
    # The single-file review retains the exact manifest instead of dangling
    # links to a separate local file. The normal page serves the JSON file.
    href=data_uri("data/atlas-snapshots.json","application/json") if standalone else prefix+"data/atlas-snapshots.json"
    key="atlas-snapshot-provenance"
    return f'<span class="ped-inline"><a {ped.describe(key)} href="{esc(href)}" download="atlas-snapshots.json">Image provenance</a>{ped.trigger(key)}</span>'

def index_strip(record_href,*,standalone=False):
    man=manifest();by_id={r["id"]:r for r in man["snapshots"]}
    ids=man["featured"][:3]
    cards="".join(figure(by_id[id],home_href=record_href,primary=(i==0),standalone=standalone) for i,id in enumerate(ids))
    key="atlas-snapshot-gallery"
    if standalone:
        foot=f'<span {ped.describe(key)}>{len(man["snapshots"])} numerical snapshots</span>{ped.trigger(key)}'
        extra=more(man,ids,standalone=True)
    else:
        foot=f'<a href="{esc(record_href)}" {ped.describe(key)}>{len(man["snapshots"])} snapshots</a>{ped.trigger(key)}'
        extra=""
    return (f'<section class="atlas-showcase" aria-label="Featured atlas structures"><div class="atlas-snapshot-grid">{cards}</div>'
            f'<div class="atlas-showcase-foot">{foot}</div>{extra}</section>')

def record_gallery():
    man=manifest();by_id={r["id"]:r for r in man["snapshots"]};ids=man["featured"]
    key="atlas-snapshot-gallery"
    header=(f'<header class="atlas-gallery-head"><div><h2>Atlas structures</h2><p>Numerical · {len(man["snapshots"])} snapshots</p></div>'
            f'<span {ped.describe(key)} class="ped-inline"><span class="atlas-gallery-boundary">Not certificates</span>{ped.trigger(key)}</span></header>')
    featured='<div class="atlas-snapshot-grid">'+"".join(figure(by_id[id],prefix="../",eager=i<3) for i,id in enumerate(ids))+'</div>'
    # Linked receipts are visible on the entry; the other pictures are just
    # one native disclosure away on mobile and desktop.
    return ('<section class="atlas-feature-gallery" aria-label="Atlas structure snapshots" id="atlas-structures">'
            +header+featured+more(man,ids,prefix="../")+
            '<div class="atlas-gallery-foot">'+source_link(prefix="../")+'</div></section>')
