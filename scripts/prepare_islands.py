#!/usr/bin/env python3
"""Bind the Astro islands to the reviewed public upstream sources."""
from __future__ import annotations
import ast
import hashlib
import json
import math
from math import gcd
from pathlib import Path
import pedagogy as ped
import re
import struct
import subprocess
import sys
import tomllib
import zlib
from prepare_atlas import prepare_atlas

ROOT=Path(__file__).resolve().parent.parent
GEN=ROOT/"src/generated"
GEN.mkdir(parents=True,exist_ok=True)
# The wake lab's complex window (xmin, xmax, ymin, ymax) and canvas size, shared
# with scripts/render_wake_lab_rays.py so traced rays and raster agree.
LAB_VIEW=(-2.15,0.8,-1.15,1.15)
LAB_SIZE=(700,470)

def verify_sources():
    manifest=json.loads((ROOT/"data/island-provenance.json").read_text())
    for r in manifest["inputs"]:
        p=ROOT/r["local"]; b=p.read_bytes()
        assert hashlib.sha256(b).hexdigest()==r["sha256"], p
        assert hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()==r["git_blob"],p
    return manifest

def write_json(name,value):
    (GEN/name).write_text(json.dumps(value,ensure_ascii=False,separators=(",",":"))+"\n")

def torus():
    html=(ROOT/"vendor/psc/rauzy-torus-leaf.html").read_text()
    evidence=json.loads(re.search(r'<script id="psc-named-evidence" type="application/json">\s*(.*?)\s*</script>',html,re.S).group(1))
    assert evidence["schema"]=="psc-rauzy-torus/v1"
    records=[r for r in evidence["records"] if r["status"]=="diagnostic"]
    assert any(r["name"]=="nonunit_control" and r["status"]=="refused" for r in evidence["records"])
    assert {r["name"] for r in records}=={"tribonacci","flipped_tribonacci","smith"}
    assert all(r["status"]=="diagnostic" and r["scale_bits"]==40 and r["points"]==8192 and len(r["letter"])==8192 and set(r["letter"])<=set("012") for r in records)
    write_json("torus-evidence.json",evidence)
    # The no-JS first frame uses the source viewer's default projection, grid and trace.
    row=next(r for r in records if r["name"]=="tribonacci")
    d=[-v/2**40 for v in row["freq_floor"][:2]]
    tau=2*math.pi; yaw=42*math.pi/180;pitch=.54
    def surf(u,v,eps=0):
        a,b=tau*u,tau*v;s=.67+eps
        return ((1.67+s*math.cos(b))*math.cos(a),s*math.sin(b),(1.67+s*math.cos(b))*math.sin(a))
    def project(p):
        x,y,z=p;sc=300/5.25
        return (200+sc*(x*math.sin(yaw)-z*math.cos(yaw)),150-sc*(-x*math.sin(pitch)*math.cos(yaw)+y*math.cos(pitch)-z*math.sin(pitch)*math.sin(yaw)))
    def path(pts,stroke,width,opacity=1):
        return '<path d="'+" ".join(("M" if i==0 else "L")+f"{x:.2f},{y:.2f}" for i,(x,y) in enumerate(pts))+'" fill="none" stroke="'+stroke+'" stroke-width="'+str(width)+'" opacity="'+str(opacity)+'"/>'
    body=[]
    for i in range(18):body.append(path([project(surf(i/18,j/64)) for j in range(65)],"#748397",.7,.5))
    for i in range(10):body.append(path([project(surf(j/96,i/10)) for j in range(97)],"#748397",.7,.5))
    body.append(path([project(surf(d[0]*20*i/960,d[1]*20*i/960,.018)) for i in range(961)],"#1486CA",2))
    colors=["#0D9488","#DB8130","#8B68D8"]
    for i in range(21):
        x,y=project(surf(d[0]*i,d[1]*i,.025))
        body.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="2.3" fill="{colors[int(row["letter"][i])]}"/>')
    poster='<svg class="psc-ssr" viewBox="0 0 400 300" role="img" aria-label="Default PSC torus diagnostic: Tribonacci return points and display trace">'+"".join(body)+'</svg>'
    # Preserve the source's square segmentation: never join a wrap discontinuity.
    ts=[0,20]
    for v in d:
        end=v*20
        for k in range(math.floor(min(0,end))+1,math.ceil(max(0,end))):
            t=k/v
            if 1e-9<t<20-1e-9:ts.append(t)
    ts=sorted(ts)
    flat=[]
    for a,b in zip(ts,ts[1:]):
        if b-a<1e-9:continue
        floor=[math.floor(v*(a+b)/2) for v in d]
        p=[max(0,min(1,v*a-f)) for v,f in zip(d,floor)]
        q=[max(0,min(1,v*b-f)) for v,f in zip(d,floor)]
        flat.append(f"M{38+268*p[0]:.2f},{282-268*p[1]:.2f}L{38+268*q[0]:.2f},{282-268*q[1]:.2f}")
    # Presentation is maintained locally; evidence and default plot are derived
    # exclusively from the digest-pinned PSC viewer, never from a browser search.
    template=(ROOT/"src/components/islands/torus-view.html").read_text()
    template=re.sub(r"__PED_DESC_([a-z0-9-]+)__",lambda m:ped.describe(m.group(1)),template)
    template=re.sub(r"<!--PED_HELP:([a-z0-9-]+)-->",lambda m:ped.trigger(m.group(1)),template)
    default_dots=[]
    for i in range(21):
        x,y=38+268*((d[0]*i)%1),282-268*((d[1]*i)%1)
        default_dots.append(f'<circle cx="{x:.3f}" cy="{y:.3f}" r="1.8" fill="{colors[int(row["letter"][i])]}"/>')
    q=[(v*20)%1 for v in d]
    f=[-v for v in d]; f.append(1-sum(f))
    markup=(template.replace("<!--TORUS_POSTER-->",poster.replace('role="img"', 'role="img" '+ped.describe("torus-view"),1))
            .replace("__TRACE__"," ".join(flat))
            .replace("__DOTS__","".join(default_dots))
            .replace("__TIP_X__",f"{38+268*q[0]:.3f}")
            .replace("__TIP_Y__",f"{282-268*q[1]:.3f}")
            .replace("__FREQUENCIES__","f ≈ ("+", ".join(f"{v:.8f}" for v in f)+")"))
    write_json("torus-markup.json",markup)
    # Do not overwrite the locally maintained CSS or rendering adapter.
    (GEN/"torus-poster.svg").write_text(poster)

def traced_rays(rows,m=None):
    """Check data/wake-lab-rays.json against this view, the rows and its renderers; return {p/q: [θ₋ ray, θ₊ ray]}."""
    m=m or json.loads((ROOT/"data/wake-lab-rays.json").read_text())
    assert m["schema"]=="wake-lab-rays/1" and tuple(m["view"])==LAB_VIEW and tuple(m["size"])==LAB_SIZE, "wake lab rays: view"
    for path,digest in m["renderers"].items():
        assert hashlib.sha256((ROOT/path).read_bytes()).hexdigest()==digest, f"wake lab rays predate their renderer {path}; rerun scripts/render_wake_lab_rays.py"
    assert set(m["renderers"])=={"scripts/render_wake_lab_rays.py","scripts/render_wake_context.py"}
    assert set(m["rays"])=={f'{r["p"]}/{r["q"]}' for r in rows}, "wake lab rays: rows"
    pixel=(LAB_VIEW[1]-LAB_VIEW[0])/LAB_SIZE[0]
    for r in rows:
        lam=complex(math.cos(2*math.pi*r["p"]/r["q"]),math.sin(2*math.pi*r["p"]/r["q"])); root=lam/2-lam*lam/4
        pair=m["rays"][f'{r["p"]}/{r["q"]}']
        # Numerical sanity, not a landing proof: each traced ray ends within a pixel of its bulb's root.
        assert len(pair)==2 and all(len(ray)>=2 and abs(complex(*ray[-1])-root)<pixel for ray in pair), f'wake lab rays: {r["p"]}/{r["q"]}'
    return m["rays"]

def wake():
    base=ROOT/"vendor/math-vizops"
    pins=tomllib.loads((base/"vendored.toml").read_text())
    pkg=next(p for p in pins["package"] if p["name"]=="rational_dynamics_py")
    assert pkg["repository"]=="larsbx/finite-math-kernels"
    for name,digest in pkg["files"].items():
        assert hashlib.sha256((base/pkg["root"]/name).read_bytes()).hexdigest()==digest,name
    sys.path.insert(0,str(base/pkg["root"]))
    import rational_dynamics_py as rd
    assert Path(rd.__file__).resolve().is_relative_to(base.resolve())
    builder=base/"vizops/wake/build.py"
    tree=ast.parse(builder.read_text())
    rows_node=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name=="rows")
    ns={"gcd":gcd,"QMAX":12,"ModuleType":object,"Any":object}
    exec(compile(ast.fix_missing_locations(ast.Module(body=[rows_node],type_ignores=[])),str(builder),"exec"),ns)
    rows=ns["rows"](rd)
    assert len(rows)==45
    for r in rows:
        assert gcd(r["p"],r["q"])==1 and r["den"]==2**r["q"]-1
        assert len(r["cycle"])==r["q"] and {(2*v)%r["den"] for v in r["cycle"]}==set(r["cycle"])
        assert r["hi"]-r["lo"]==1
    write_json("wake-rays.json",traced_rays(rows))
    write_json("wake-data.json",{"rows":rows,"pin":pkg["commit"],"source":"https://github.com/larsbx/math-vizops/blob/ab2bf4a830b98bdc700a04c7b8ef6bbe4d070ef6/vizops/wake/build.py"})
    # Reuse the source's bounded escape-time backdrop and selected-root overlay.
    template=(base/"vizops/wake/templates/page.html").read_text()
    bg=template[template.index("function drawBackground(){"):template.index("function render(){")]
    overlay=template[template.index(" var row=exact(p,q)"):template.index(" var word=row.word")]
    overlay=overlay.replace(" var row=exact(p,q),nums=row.cycle,M=row.den,lo=row.lo,hi=row.hi,t=2*Math.PI*p/q;"," var p=row.p,q=row.q,nums=row.cycle,M=row.den,lo=row.lo,hi=row.hi,t=2*Math.PI*p/q;")
    schematic=("ctx.save();ctx.lineWidth=3;ctx.setLineDash([9,7]);ctx.strokeStyle='#e3b341';\n"
        " ctx.beginPath();ctx.moveTo(W-28,35);ctx.bezierCurveTo(W*.78,H*.12,W*.70,H*.18,rx,ry);ctx.stroke();\n"
        " ctx.beginPath();ctx.moveTo(W-20,H-45);ctx.bezierCurveTo(W*.78,H*.82,W*.66,H*.55,rx,ry);ctx.stroke();ctx.restore();")
    labels="ctx.fillStyle='#e3b341';ctx.fillText('θ₋ = '+lo+'/'+M,W-155,31);ctx.fillText('θ₊ = '+hi+'/'+M,W-155,H-26);"
    assert overlay.count(schematic)==1 and overlay.count(labels)==1, "math-vizops wake overlay changed; review the traced-ray replacement"
    # The template's hand-drawn curves are replaced by the traced polylines; each ends at the drawn root.
    overlay=overlay.replace(schematic,"ctx.save();ctx.lineWidth=2.5;ctx.lineJoin='round';\n"
        " rays.forEach(function(ray,k){ctx.strokeStyle=RAY_INK[k];ctx.beginPath();ray.forEach(function(z,i){i?ctx.lineTo(sx(z[0]),sy(z[1])):ctx.moveTo(sx(z[0]),sy(z[1]))});ctx.lineTo(rx,ry);ctx.stroke()});ctx.restore();"
        # a dark halo keeps the root's labels legible where a ray passes under them
        "ctx.shadowColor='rgba(0,0,0,.9)';ctx.shadowBlur=4;")
    overlay=overlay.replace(labels,"ctx.fillStyle=RAY_INK[0];ctx.fillText('θ₋ = '+lo+'/'+M,12,24);ctx.fillStyle=RAY_INK[1];ctx.fillText('θ₊ = '+hi+'/'+M,12,42);"
        "ctx.fillStyle='#c9d1d9';ctx.fillText('Newton-traced rays',12,60);")
    coordinate="ctx.fillText('c ≈ '+cr.toFixed(6)+(ci<0?' − ':' + ')+Math.abs(ci).toFixed(6)+'i',Math.min(W-205,rx+12),Math.max(38,ry+7));"
    assert overlay.count(coordinate)==1, "math-vizops wake overlay changed; review the coordinate label"
    # Near the right edge the template's label sat on the root and its ray; put it below-left instead.
    overlay=overlay.replace(coordinate,"var label='c ≈ '+cr.toFixed(6)+(ci<0?' − ':' + ')+Math.abs(ci).toFixed(6)+'i',lw=ctx.measureText(label).width,fits=rx+12+lw<=W-6;"
        "ctx.fillText(label,fits?rx+12:rx-12-lw,fits?Math.max(38,ry+7):ry+24);")
    common=('const ctx=canvas.getContext("2d"),W=canvas.width,H=canvas.height;\n'
        'var xmin={},xmax={},ymin={},ymax={};\n'.format(*LAB_VIEW)
        +'function sx(x){return(x-xmin)/(xmax-xmin)*W}function sy(y){return(ymax-y)/(ymax-ymin)*H}\n')
    (ROOT/"src/lib/wake.mjs").write_text('''// Numerical display-aid functions adapted from the pinned math-vizops template.
// Ray polylines come from data/wake-lab-rays.json via src/generated/wake-rays.json.
const RAY_INK=['#e3b341','#79c0ff'];
export function wakeBackground(canvas){
'''+common+'var background=null;\n'+bg+'drawBackground();return background;\n}\nexport function drawWake(canvas,row,background,rays){\n'+common+'if(!ctx)return;if(background)ctx.putImageData(background,0,0);\n'+overlay+'\n}\n')
    # Small static raster for the pre-hydration first frame. Same numerical display rule,
    # not a membership certificate. PNG encoding uses only the standard library.
    W,H=350,235; pixels=bytearray(); xmin,xmax,ymin,ymax=LAB_VIEW
    for yy in range(H):
        pixels.append(0);ci=ymax-(yy/H)*(ymax-ymin)
        for xx in range(W):
            cr=xmin+(xx/W)*(xmax-xmin);zr=zi=0;it=0
            while it<85 and zr*zr+zi*zi<=4:
                nr=zr*zr-zi*zi+cr;zi=2*zr*zi+ci;zr=nr;it+=1
            v=18 if it==85 else math.floor(30+150*it/85)
            pixels.extend((v,v,v+4))
    def chunk(t,b):return struct.pack(">I",len(b))+t+b+struct.pack(">I",zlib.crc32(t+b)&0xffffffff)
    (GEN/"wake-background.png").write_bytes(b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",W,H,8,2,0,0,0))+chunk(b"IDAT",zlib.compress(pixels,9))+chunk(b"IEND",b""))

if __name__=="__main__":
    verify_sources();torus();wake();prepare_atlas()
    (GEN/"bml-poster.svg").write_text(subprocess.check_output(["node",str(ROOT/"src/lib/bml-poster.mjs")],text=True,cwd=ROOT))
    print("Verified public island sources and generated exact wake table / torus diagnostic.")
