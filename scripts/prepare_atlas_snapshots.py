#!/usr/bin/env python3
"""Render source-bound structure snapshots as finite numerical escape-time images.

The archived emitter and crosswalk are immutable inputs. No ray landing, set
membership, new centre, limit parameter or proof is inferred from any pixel.
Normal builds verify the checked-in images, inputs and reproducible recipes;
--render regenerates the images offline using only the Python standard library.
"""
from __future__ import annotations

import argparse
from concurrent.futures import ProcessPoolExecutor
from fractions import Fraction
from hashlib import sha256
import json
import math
import os
import re as regex
from pathlib import Path
import struct
import zlib

import prepare_atlas as atlas

ROOT = atlas.ROOT
MANIFEST = ROOT / "data/atlas-snapshots.json"
ASSETS = ROOT / "assets/atlas-snapshots"
SCHEMA = "portfolio-atlas-structure-snapshots/1"
SIZE = (641, 481)  # odd axes retain z.imag == 0 for the segment Julia example
RADIUS_SQUARED = 64
PALETTE = [(0.0, (245,249,244)), (.26,(205,228,216)), (.50,(107,166,155)),
           (.70,(27,93,98)), (.86,(208,155,75)), (1.0,(252,225,152))]
BOUNDED = (11,32,36)
GROUPS = {"components":"Component neighbourhoods","valleys":"Valley seams",
          "points":"Marked points & cascade","julia":"Julia sets"}
# These are visual framing choices, not mathematical bounds or new positions.
# Keys, names and the actual anchor coordinates come from the source below.
COMPONENT_WINDOWS = [
    ("main-cardioid","main-cardioid",1.90,360),
    ("period-2-bulb","bulb-1/2",.77,440),
    ("rabbit-bulb","bulb-1/3",.45,480),
    ("co-rabbit-bulb","bulb-2/3",.45,480),
    ("airplane-component","airplane-component",.058,700),
    ("period-4-satellite","bulb-1/2.1/2",.25,560),
    ("kokopelli-component","kokopelli-component",.036,700),
    ("quarter-bulb","bulb-1/4",.32,560),
]
# source accumulation, camera offset (real, imaginary), horizontal span
VALLEY_WINDOWS = [
    ("seahorse-valley",(-.04,.155),.045,850),
    ("double-spiral-valley",(-.008,.062),.14,700),
    ("elephant-valley",(.028,.003),.17,700),
    ("triple-spiral-valley",(-.080,.006),.065,850),
    ("quad-spiral-valley",(.025,.060),.065,780),
    ("scepter-valley",(.007,.052),.135,700),
]
POINT_WINDOWS = [
    ("tip",(.080,0),.235,600),
    ("c-i",(.000,-.018),.19,600),
    ("c-minus-i",(.000,.018),.19,600),
    ("principal-misiurewicz-1/3",(.0,-.010),.13,680),
]
JULIA_WINDOWS = [
    ("basilica","fjs-corpus-basilica",3.75,500),
    ("douady-rabbit",None,3.30,520),
    ("co-rabbit",None,3.30,520),
    ("airplane",None,4.05,520),
    ("kokopelli",None,3.35,580),
    ("cauliflower","fjs-corpus-cauliflower",3.05,700),
    ("san-marco","fjs-corpus-san-marco",3.45,700),
    ("dendrite","fjs-corpus-dendrite",3.55,760),
    ("chebyshev-segment","fjs-corpus-chebyshev",4.55,500),
]
FEATURED = ["seahorse-valley","airplane-component","julia-douady-rabbit",
            "kokopelli-component","triple-spiral-valley","julia-basilica"]
GALLERY_HELP = {
    "atlas-snapshot-gallery": {"title":"Atlas structure snapshots",
      "what":"Locally computed escape-time views of named component neighbourhoods, crosswalk valley attachments, finite marked points and fixed-c Julia examples. These are new, higher-resolution rasters, not enlargements of the old atlas backdrop.",
      "why":"Side-by-side images show the structures behind the exact source keys. The archived names, ray sets and positions are preserved; camera framing, colours and unescaped pixels are numerical display only."},
    "atlas-snapshot-more": {"title":"More atlas structures",
      "what":"Expand the remaining source-bound numerical images, grouped by components, valley seams, points and the Julia dynamical plane. The golden-mean Siegel limit is not shown because the pinned inputs supply no finite limiting coordinate.",
      "why":"The fuller gallery gives examples of the crosswalk's distinct classes without making an invented geometric or analytic claim for a missing placement."},
    "atlas-snapshot-provenance": {"title":"Snapshot provenance",
      "what":"The local manifest lists the archived atlas and crosswalk digests, complete identity keys, camera recipes, exact or numerical inputs and SHA-256 image/pixel receipts.",
      "why":"It allows the images to be replayed and inspected independently of the visuals; the receipts bind the numerical rendering, not a theorem or a membership certificate."},
}
# Distinct, related views of the same seam; crosswalk does not supply a
# geometrical subdivision into named folk regions at that common anchor.
OMISSIONS = [
    {"id":"golden-mean-siegel","reason":"The pinned crosswalk explicitly describes a limit with no finite key; the archived atlas supplies no limiting coordinate."},
    {"id":"siegel-disk","reason":"No finite source coordinate for the named Siegel limit is supplied. No named Siegel-disk raster is fabricated."},
]


def need(ok, msg):
    if not ok:
        raise ValueError("atlas snapshots: " + msg)


def digest(b):
    return sha256(b).hexdigest()


def read(path):
    return atlas.read_json(path.read_bytes())


def frac_set(values):
    return {Fraction(*x) if isinstance(x,list) else Fraction(x) for x in values}


def frac_text(values):
    return ", ".join(f"{a.numerator}/{a.denominator}" for a in sorted(frac_set(values)))


def numtext(x):
    return format(0.0 if x == 0 else x, ".12g")


def location_text(xy):
    re, im = xy
    return numtext(re) + (" − " if im < 0 else " + ") + numtext(abs(im)) + "i"


def checked_inputs():
    prov = read(ROOT / "data/island-provenance.json")
    html, _ = atlas.verify_receipt(prov)
    crosswalk_raw = atlas.CROSSWALK.read_bytes()
    exact_bytes, data = atlas.project(atlas.extract(html),crosswalk_raw,atlas.source_contract())
    pin = prov["atlas_artifact"]
    need(digest(exact_bytes)==pin["recovered_exact_sha256"] and
         digest(exact_bytes).startswith(pin["emitter_stamp_prefix"]), "exact payload differs")
    crosswalk=atlas.read_json(crosswalk_raw)
    return (data, crosswalk, {
        "vizops_revision":pin["revision"],
        "finite_revision":pin["finite_revision"],
        "archived_html_sha256":pin["html_sha256"],
        "archived_manifest_sha256":pin["manifest_sha256"],
        "recovered_exact_sha256":pin["recovered_exact_sha256"],
        "crosswalk_sha256":digest(crosswalk_raw),
        "archived_build":pin["run_url"],
        "crosswalk_source":next(x["source_url"] for x in prov["inputs"] if x["path"]=="docs/structure_crosswalk.json"),
    })


def recipes(data, crosswalk):
    """Join by complete exact keys and declared relations, never by proximity."""
    nodes={n["id"]:n for n in crosswalk["nodes"]}
    need(len(nodes)==len(crosswalk["nodes"]),"duplicate crosswalk IDs")
    edges={(e["source"],e["relation"],e["target"]) for e in crosswalk["edges"]}
    components=data["display"]["components"]
    addresses=data["display"]["addresses"]
    tunings=data["exact"]["tunings"]
    positions=data["display"]["tunings"]
    out=[]

    def node(id,kind):
        n=nodes[id]
        need(n["class"]=="atlas/"+kind,f"wrong class for {id}")
        return n

    def component(id):
        n=node(id,"hyperbolic-component")
        key=n["key"]
        matches=[(i,c) for i,c in enumerate(components)
                 if c["period"]==key["period"] and frac_set(c["rays"])==frac_set(key["root_angles"])]
        need(len(matches)==1,f"missing/ambiguous complete component key: {id}")
        i,c=matches[0]
        need(c["atlas_id"]==id and c["name"]==n["label"],f"component name substitution: {id}")
        return i,c,n

    def point(id):
        n=node(id,"misiurewicz-parameter");k=n["key"]
        rays=frac_set(k["angles"])
        matches=[(i,r) for i,r in enumerate(addresses) if
                 Fraction(r["num"],r["den"]) in rays and [r["l"],r["k"]]==k["angle_type"]]
        need({Fraction(r["num"],r["den"]) for _,r in matches}==rays and
             len(matches)==len(rays) and all(r["agrees"] for _,r in matches),f"missing complete address group: {id}")
        xy={(r["re"],r["im"]) for _,r in matches}
        need(len(xy)==1,f"archived placements are not shared: {id}")
        numeric=list(next(iter(xy)))
        if "parameter" in k:
            exact=[float(Fraction(a)) for a in k["parameter"]]
            need(all(abs(a-b)<1e-10 for a,b in zip(exact,numeric)),f"parameter/trace mismatch: {id}")
            numeric=exact
        return matches,numeric,n

    def add(id,title,group,camera,span,iterations,binding,anchor,what,why,*,mode="parameter",parameter=None,caption="",offset=None):
        need(bool(regex.fullmatch(r"[a-z0-9-]+",id)) and id not in {r["id"] for r in out},f"invalid/duplicate snapshot {id}")
        need(span>0 and all(math.isfinite(x) for x in camera),"bad viewport")
        topic="atlas-snapshot-"+id
        # Lists, not tuples, so the JSON side and Python recipes compare exactly.
        r={"id":id,"title":title,"group":group,"topic":topic,"image":"assets/atlas-snapshots/"+id+".png",
           "caption":caption,"alt":title+" — numerical "+("parameter-plane close-up" if mode=="parameter" else "filled Julia escape-time rendering"),
           "binding":binding,
           "render":{"mode":mode,"size":list(SIZE),"camera_center":list(camera),"horizontal_span":span,
                     "iterations":iterations,"escape_radius_squared":RADIUS_SQUARED,
                     "parameter":parameter,"anchor":anchor,"camera_offset":offset},
           "help":{"title":title,"what":what+" A "+str(iterations)+"-iteration numerical raster, not a certified boundary.",
                   "why":why}}
        out.append(r)

    for id,atlas_id,span,it in COMPONENT_WINDOWS:
        i,c,n=component(atlas_id);xy=[c["re"],c["im"]]
        rays=frac_text(c["rays"])
        title=n["label"][0].upper()+n["label"][1:]
        # Preserve useful crosswalk aliases in the labels familiar to readers.
        if atlas_id=="bulb-1/3": title="Rabbit bulb"
        elif atlas_id=="bulb-2/3": title="Co-rabbit bulb"
        elif atlas_id=="airplane-component": title="Airplane component"
        elif atlas_id=="bulb-1/2.1/2": title="Period-4 satellite"
        binding={"atlas_node":atlas_id,"component_row":i,"period":c["period"],
                 "root_rays":c["rays"],"names":c["names"],"coordinate_kind":"archived numerical centre"}
        add(id,title,"components",xy,span,it,binding,xy,
            f"Parameter-plane neighbourhood of the archived period-{c['period']} centre near {location_text(xy)}. The complete reduced root-ray key is {rays}.",
            "The close-up shows the component and its surrounding filaments. The ray key identifies the source row; visual resemblance or distance cannot establish the identity.",
            caption=f"Period {c['period']} · {rays}",offset=[0,0])

    # The sole extra named component is the emitter's own alias, not a new
    # crosswalk ID. The full pair and period must still agree with its tuning base.
    alias="primitive period 4"
    bases={tuple(sorted(frac_set([r["lo"],r["hi"]]))) for r in tunings if r["component"]==alias}
    need(len(bases)==1,"primitive period-4 alias has no unique emitted base")
    root_pair=set(next(iter(bases)))
    found=[(i,c) for i,c in enumerate(components) if c["period"]==4 and frac_set(c["rays"])==root_pair]
    need(len(found)==1,"primitive period-4 component key missing")
    i,c=found[0]
    need(c["atlas_id"] is None and c["name"]==alias and alias in c["names"],"invented component crosswalk name")
    xy=[c["re"],c["im"]];rays=frac_text(c["rays"])
    add("primitive-period-4","Primitive period 4","components",xy,.005,800,
        {"atlas_node":None,"component_row":i,"period":4,"root_rays":c["rays"],
         "emitter_alias":alias,"coordinate_kind":"archived numerical centre"},xy,
        f"A small real-axis copy around the emitter's period-4 alias, near {location_text(xy)}. Root-ray key: {rays}.",
        "This illustrates a primitive component distinct from the period-4 satellite. The alias is supplied by the emitter; no crosswalk ID is assigned.",
        caption=f"Period 4 · {rays}",offset=[0,0])

    for id,offset,span,it in VALLEY_WINDOWS:
        n=node(id,"region");key=n["key"];acc=key["accumulation"]
        parent=acc["parent"];rotation=Fraction(acc["rotation"])
        _,pc,pn=component(parent)
        need((id,"region-at",parent) in edges,f"no declared valley relation: {id}")
        # Fixed/2-cycle multipliers give c=lambda/2-lambda^2/4 and
        # c=lambda/4-1, respectively. For the finite rational angles
        # actually named in the source, write the reduced exact expressions.
        exact_anchors={
            (1,Fraction(0)):("1/4","0",(.25,0.0)),
            (1,Fraction(1,2)):("-3/4","0",(-.75,0.0)),
            (1,Fraction(1,3)):("-1/8","3√3/8",(-.125,3*math.sqrt(3)/8)),
            (1,Fraction(1,4)):("1/4","1/2",(.25,.5)),
            (2,Fraction(0)):("-3/4","0",(-.75,0.0)),
            (2,Fraction(1,2)):("-5/4","0",(-1.25,0.0)),
        }
        re,im,xy=exact_anchors[(pc["period"],rotation)]
        formula="c = λ/2 − λ²/4" if pc["period"]==1 else "c = λ/4 − 1"
        camera=[xy[0]+offset[0],xy[1]+offset[1]]
        between=sorted(b for a,r,b in edges if a==id and r=="region-at")
        binding={"atlas_node":id,"accumulation":acc,"region_at":between,
                 "derived_anchor":{"real":re,"imaginary":im,"formula":formula},
                 "coordinate_kind":"derived multiplier attachment; camera framing is illustrative"}
        if "tuning_of" in key:
            binding["tuning_of"]=key["tuning_of"]
            need((id,"tuning-image-of",key["tuning_of"]["image_of"]) in edges,"missing tuning relation")
        what=f"New numerical parameter-plane window around the crosswalk's {acc['rotation']} accumulation on {pn['label']}, using {formula} with λ = exp(2πi·{acc['rotation']}). The attachment is ({re}, {im}); the camera is offset for detail."
        if id in {"seahorse-valley","double-spiral-valley"}:
            what+=" Both named valleys have this same attachment in the supplied crosswalk; the two frames do not establish a geometric division between them."
        why="The attachment key makes the location reproducible. Spiral texture is rendered by actual iteration, while a folk region has no certified contour or extent in the input."
        add(id,n["label"],"valleys",camera,span,it,binding,list(xy),what,why,
            caption=("Shared −3/4 seam" if id in {"seahorse-valley","double-spiral-valley"} else acc["rotation"]+" attachment"),offset=list(offset))

    for id,offset,span,it in POINT_WINDOWS:
        matches,xy,n=point(id);k=n["key"];rays=frac_text(k["angles"])
        label={"tip":"Antenna tip","c-i":"c = i","c-minus-i":"c = −i",
               "principal-misiurewicz-1/3":"Principal 1/3 Misiurewicz point"}[id]
        kind="exact crosswalk parameter" if "parameter" in k else "archived shared numerical trace"
        binding={"atlas_node":id,"address_rows":[i for i,_ in matches],"angles":k["angles"],
                 "angle_type":k["angle_type"],"coordinate_kind":kind}
        if "parameter" in k: binding["parameter"]=k["parameter"]
        what=f"Parameter-plane filaments near the {kind} {location_text(xy)}. The declared address group is {rays}."
        camera=[xy[0]+offset[0],xy[1]+offset[1]]
        add(id.replace("/","-"),label,"points",camera,span,it,binding,xy,what,
            "It connects a finite rational address group to a visible location. The image cannot establish landing, exact orbit type, or a localization certificate.",
            caption=rays,offset=list(offset))

    cascade=node("feigenbaum-cascade","cascade")
    need(("feigenbaum-cascade","generated-by","bulb-1/2") in edges,"cascade generator changed")
    levels=cascade["key"]["levels"]
    level_rows=[]
    for level_index,rays in enumerate(levels):
        period=2**(level_index+1);pair=frac_set(rays)
        direct=[(i,c) for i,c in enumerate(components) if c["period"]==period and frac_set(c["rays"])==pair]
        if direct:
            need(len(direct)==1,"ambiguous cascade centre")
            i,c=direct[0];xy=[c["re"],c["im"]]
            level_rows.append({"period":period,"declared_root_pair":rays,"component_row":i,"position":xy})
            continue
        # For higher stages the archive supplies tuning rows with one tuned
        # ray, not additional complete component rows. Require the complete
        # declared preceding base pair and the exact emitted tuned angle.
        matches=[i for i,r in enumerate(tunings) if r["period"]==period and
                 frac_set([r["lo"],r["hi"]])==frac_set(levels[level_index-1] if level_index==2 else levels[1])
                 and r["tuned"] is not None and Fraction(*r["tuned"]) in pair]
        # For p16 the emitted satellite-p4 base is the p4 pair and input
        # 2/5 (period 4), so use the declared p4 base rather than inventing a p8 row.
        need(matches,"cascade tuning level missing")
        found_xy={(positions[i]["re"],positions[i]["im"]) for i in matches}
        need(len(found_xy)==1 and all(v is not None and math.isfinite(v) for v in next(iter(found_xy))),"ambiguous cascade placement")
        xy=list(next(iter(found_xy)))
        level_rows.append({"period":period,"declared_root_pair":rays,"tuning_rows":matches,
                           "emitted_tuned_angles":[tunings[i]["tuned"] for i in matches],"position":xy})
    anchor=level_rows[-1]["position"]
    camera=[-1.35,.0]
    add("period-doubling-cascade","Period-doubling cascade","points",camera,.24,800,
        {"atlas_node":cascade["id"],"levels":level_rows,"coordinate_kind":"archived component/tuning placements"},anchor,
        "A numerical real-axis window containing the supplied period-4, 8 and 16 centre placements. The crosswalk declares the first four root-pair levels (periods 2, 4, 8, 16); the higher two positions are emitted tuning rows, not complete component rows.",
        "Repeated doubling creates the shrinking bulb chain. These finite examples do not locate or certify the Feigenbaum limit.",
        caption="Periods 4 · 8 · 16",offset=[camera[0]-anchor[0],0])

    for id,occurrence,span,it in JULIA_WINDOWS:
        n=node(id,"julia-set")
        parents=[b for a,r,b in edges if a==id and r=="julia-set-of"]
        need(len(parents)==1,f"no unique Julia parameter relation: {id}")
        parent=parents[0];pn=nodes[parent]
        binding={"atlas_node":id,"julia_set_of":parent}
        if occurrence is not None:
            occ=nodes[occurrence]
            need((occurrence,"same-datum",id) in edges,"Julia datum relation missing")
            rec=occ["json_row"]["match"]["c"]
            exact=[rec["re"],rec["im"]]
            xy=[float(Fraction(v)) for v in exact]
            binding.update({"crosswalk_occurrence":occurrence,"exact_parameter":exact,
                            "coordinate_kind":"rational parameter declared by pinned crosswalk"})
            if pn["class"]=="atlas/misiurewicz-parameter":
                _,expected,_=point(parent)
                need(xy==expected,"Julia parameter differs from declared point")
            elif "root_parameter" in occ["datum"]:
                need(Fraction(exact[0])==Fraction(pn["key"]["root_parameter"]) and xy[1]==0,"Julia root datum disagreement")
            else:
                _,comp,_=component(parent)
                need(xy==[comp["re"],comp["im"]],"Julia centre datum disagreement")
            exact_label=location_text(xy)+" (exact rational input)"
        else:
            i,comp,_=component(parent);xy=[comp["re"],comp["im"]]
            binding.update({"component_row":i,"period":comp["period"],"root_rays":comp["rays"],
                            "coordinate_kind":"archived numerical component centre"})
            exact_label="approximately "+location_text(xy)
        title=n["label"][0].upper()+n["label"][1:]
        if id=="basilica": title="Basilica"
        if id=="airplane": title="Airplane Julia set"
        add("julia-"+id,title,"julia",[0.0,0.0],span,it,binding,None,
            f"Filled-Julia escape-time image for fixed c = {exact_label}, sampling the initial dynamical-plane point z. The crosswalk explicitly relates this name to {pn['label']}.",
            "Unlike the parameter plane, every pixel starts a different orbit at the same c. The picture illustrates the named dynamics; approximate centres and bounded iteration are not Julia-set membership or topology proofs.",
            mode="julia",parameter=xy,caption=("c = "+location_text(xy) if occurrence is not None else "At archived centre"))
    need(set(n["id"] for n in nodes.values() if n["class"]=="atlas/hyperbolic-component")==
         {r["binding"]["atlas_node"] for r in out if r["group"]=="components"}-{None},"missing named component")
    need(set(n["id"] for n in nodes.values() if n["class"]=="atlas/region")==
         {r["binding"]["atlas_node"] for r in out if r["group"]=="valleys"},"missing declared valley")
    need(set(FEATURED)<={r["id"] for r in out},"invalid featured selection")
    return out


def palette_table():
    table=[]
    for i in range(4096):
        t=i/4095
        for (lo,a),(hi,b) in zip(PALETTE,PALETTE[1:]):
            if t<=hi:
                x=(t-lo)/(hi-lo)
                table.append(bytes(round(v+(w-v)*x) for v,w in zip(a,b)));break
    return table


def pixels(spec):
    """Evaluate z[n+1]=z[n]^2+c in binary64 at every pixel centre."""
    r=spec["render"];w,h=r["size"]
    centre_x,centre_y=r["camera_center"];span=r["horizontal_span"]
    scale=span/w;max_n=r["iterations"]
    julia=r["mode"]=="julia"
    if julia: fixed_r,fixed_i=r["parameter"]
    cols=palette_table();bounded=bytes(BOUNDED);log_norm=math.log1p(max_n)
    xs=[centre_x+(px+.5-w/2)*scale for px in range(w)]
    rows=[]
    for py in range(h):
        y=centre_y+(h/2-py-.5)*scale
        row=bytearray()
        for x in xs:
            if julia:
                cr,ci=fixed_r,fixed_i;zr,zi=x,y
            else:
                cr,ci=x,y;zr=zi=0.0
                # Strict analytic interior shortcuts, not contour tests.
                # These only accelerate the finite display in the two
                # familiar large interiors; all other pixels iterate.
                p=cr-.25;q=p*p+ci*ci
                if q*(q+p)<.25*ci*ci or (cr+1)**2+ci*ci<.0625:
                    row.extend(bounded);continue
            zr2,zi2=zr*zr,zi*zi;n=0
            while zr2+zi2<=RADIUS_SQUARED and n<max_n:
                zi=2*zr*zi+ci;zr=zr2-zi2+cr
                zr2,zi2=zr*zr,zi*zi;n+=1
            if n==max_n and zr2+zi2<=RADIUS_SQUARED:
                row.extend(bounded)
            else:
                # Smooth escape index; clamp only for visual palette.
                mu=max(0,n+1-math.log2(math.log2(math.sqrt(zr2+zi2))))
                t=min(1,math.log1p(mu)/log_norm)
                row.extend(cols[min(4095,int(t*4095))])
        rows.append(bytes(row))
    return b"".join(rows)


def png(raw,w,h):
    def chunk(tag,data):
        return struct.pack(">I",len(data))+tag+data+struct.pack(">I",zlib.crc32(tag+data)&0xffffffff)
    rows=b"".join(b"\0"+raw[i*w*3:(i+1)*w*3] for i in range(h))
    return b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",w,h,8,2,0,0,0))+chunk(b"IDAT",zlib.compress(rows,9))+chunk(b"IEND",b"")


def render_one(spec):
    raw=pixels(spec);w,h=spec["render"]["size"]
    img=png(raw,w,h)
    path=ROOT/spec["image"]
    path.write_bytes(img)
    return {"id":spec["id"],"sha256":digest(img),"pixel_sha256":digest(raw),"bytes":len(img)}


def decode_png(img,size):
    # Validate our exact RGB, filter-0 PNG format (no externally decoded guesses).
    need(img[:8]==b"\x89PNG\r\n\x1a\n","not a PNG")
    pos=8;chunks=[]
    while pos<len(img):
        n,=struct.unpack(">I",img[pos:pos+4]);tag=img[pos+4:pos+8]
        data=img[pos+8:pos+8+n];crc=img[pos+8+n:pos+12+n]
        need(crc==struct.pack(">I",zlib.crc32(tag+data)&0xffffffff),"PNG checksum mismatch")
        chunks.append((tag,data));pos+=n+12
    w,h=size
    need([k for k,_ in chunks]==[b"IHDR",b"IDAT",b"IEND"] and
         chunks[0][1]==struct.pack(">IIBBBBB",w,h,8,2,0,0,0),"wrong PNG shape")
    data=zlib.decompress(chunks[1][1]);stride=w*3+1
    need(len(data)==stride*h and all(data[i*stride]==0 for i in range(h)),"wrong PNG row encoding")
    return b"".join(data[i*stride+1:(i+1)*stride] for i in range(h))


def expected():
    data,crosswalk,source=checked_inputs()
    return {"schema":SCHEMA,"source":source,"renderer_sha256":digest(Path(__file__).read_bytes()),
            "render_boundary":"New local binary64 images of finite escape-time calculations; frames, colours, unescaped pixels and displayed anchors are not certified geometry, membership, landing or new source data.",
            "groups":GROUPS,"featured":FEATURED,"omissions":OMISSIONS,"gallery_help":GALLERY_HELP,"snapshots":recipes(data,crosswalk)}


def help_topics(manifest):
    return {**manifest["gallery_help"], **{r["topic"]:r["help"] for r in manifest["snapshots"]}}


def sync_help(manifest):
    path=ROOT/"assets/pedagogy.json"
    all_topics=read(path)
    all_topics={k:v for k,v in all_topics.items() if not k.startswith("atlas-snapshot-")}
    all_topics.update(help_topics(manifest))
    path.write_text(json.dumps(all_topics,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")


def verify(manifest=None, *, replay=False):
    want=expected()
    got=read(MANIFEST) if manifest is None else manifest
    need({k:v for k,v in got.items() if k!="snapshots"}=={k:v for k,v in want.items() if k!="snapshots"},"snapshot source/renderer metadata drift")
    need(len(got["snapshots"])==len(want["snapshots"]),"missing or extra snapshots")
    for spec,row in zip(want["snapshots"],got["snapshots"]):
        need({k:v for k,v in row.items() if k!="image_receipt"}==spec,"snapshot recipe substitution: "+spec["id"])
        img=(ROOT/spec["image"]).read_bytes();receipt=row["image_receipt"]
        need(receipt["sha256"]==digest(img) and receipt["bytes"]==len(img),"snapshot image digest mismatch: "+spec["id"])
        raw=decode_png(img,spec["render"]["size"])
        need(digest(raw)==receipt["pixel_sha256"] and receipt["id"]==spec["id"],"snapshot pixel receipt mismatch")
        if replay:
            need(pixels(spec)==raw,"finite image replay differs: "+spec["id"])
    need({p.name for p in ASSETS.glob("*.png")}=={Path(r["image"]).name for r in want["snapshots"]},"snapshot asset inventory differs")
    topics=read(ROOT/"assets/pedagogy.json")
    need({k:v for k,v in topics.items() if k.startswith("atlas-snapshot-")}==help_topics(want),"snapshot help drift")
    return got


def regenerate():
    desired=expected();ASSETS.mkdir(parents=True,exist_ok=True)
    # Rebuild locally; no network, downloads, random sampling, or image service.
    with ProcessPoolExecutor(max_workers=min(6,os.cpu_count() or 1)) as pool:
        for spec,receipt in zip(desired["snapshots"],pool.map(render_one,desired["snapshots"])):
            spec["image_receipt"]=receipt
            print("Rendered",spec["id"],receipt["bytes"],"bytes",flush=True)
    MANIFEST.write_text(json.dumps(desired,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    sync_help(desired)
    return verify()


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument("--render",action="store_true",help="regenerate all local numerical figures")
    mode.add_argument("--replay",action="store_true",help="recalculate and compare every pixel")
    args=parser.parse_args()
    result=regenerate() if args.render else verify(replay=args.replay)
    print("Verified",len(result["snapshots"]),"source-bound numerical snapshots.")
