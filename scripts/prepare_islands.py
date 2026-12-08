#!/usr/bin/env python3
"""Bind the Astro islands to the reviewed public upstream sources."""
from __future__ import annotations
import ast
import hashlib
import json
import math
from math import gcd
from pathlib import Path
import re
import struct
import subprocess
import sys
import tomllib
import zlib

ROOT=Path(__file__).resolve().parent.parent
GEN=ROOT/"src/generated"
GEN.mkdir(parents=True,exist_ok=True)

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
    markup=re.search(r'<section id="psc-leaf-viewer">.*?</section>',html,re.S).group(0)
    controls=re.search(r'  <div class="psc-controls">.*?\n  </div>\n',markup,re.S).group(0)
    markup=markup.replace(controls,"",1)
    markup=markup.replace('  <div class="psc-time">',controls+'  <div class="psc-time">',1)
    markup=markup.replace('<canvas id="psc-preview"',poster+'<canvas hidden id="psc-preview"',1)
    markup=markup.replace('id="psc-flat-trace" class=',f'id="psc-flat-trace" d="{" ".join(flat)}" class=',1)
    markup=markup.replace('Loading Three.js and D3.js; local preview is available.','Interactive view loads when visible.',1)
    write_json("torus-markup.json",markup)
    styles=re.search(r'</section>\s*<style>(.*?)</style>',html,re.S).group(1)
    (ROOT/"src/styles/torus.css").write_text(styles+'''
.torus-island{--viz-text:#233a32;--viz-muted:#51695d;--viz-panel:#f2f6f1;--viz-card:#fff;--viz-border:#c6d6c9;--viz-accent:#126359;min-width:0}
#psc-leaf-viewer .psc-ssr{position:absolute;inset:0;width:100%;height:100%;display:block}
#psc-leaf-viewer label,#psc-leaf-viewer select,#psc-leaf-viewer button{font-size:.9rem}
#psc-leaf-viewer small,#psc-leaf-viewer .psc-small{font-size:.83rem}
#psc-leaf-viewer .psc-panel,#psc-leaf-viewer .psc-time,#psc-leaf-viewer .psc-readout{border-radius:5px}
#psc-leaf-viewer #psc-stage{overflow:hidden;contain:layout paint}
#psc-leaf-viewer .psc-panels{align-items:start}
#psc-leaf-viewer #psc-stage:active{cursor:grabbing}
#psc-leaf-viewer #psc-coord{font-variant-numeric:tabular-nums;overflow-wrap:anywhere;min-height:2.7em}
#psc-leaf-viewer #psc-time-value{min-width:4.5ch;text-align:right}
@media(max-width:650px){#psc-leaf-viewer .psc-panels{grid-template-columns:1fr}#psc-leaf-viewer .psc-controls{grid-template-columns:1fr}}
''')
    # The maintained renderer in src/lib/torus.mjs uses the same source
    # arithmetic and evidence but persistent geometry and frame scheduling.
    # Rebuilding the source assets must not overwrite that adapter.
    (GEN/"torus-poster.svg").write_text(poster)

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
    write_json("wake-data.json",{"rows":rows,"pin":pkg["commit"],"source":"https://github.com/larsbx/math-vizops/blob/ab2bf4a830b98bdc700a04c7b8ef6bbe4d070ef6/vizops/wake/build.py"})
    # Reuse the source's bounded escape-time backdrop and selected-root overlay.
    template=(base/"vizops/wake/templates/page.html").read_text()
    bg=template[template.index("function drawBackground(){"):template.index("function render(){")]
    overlay=template[template.index(" var row=exact(p,q)"):template.index(" var word=row.word")]
    overlay=overlay.replace(" var row=exact(p,q),nums=row.cycle,M=row.den,lo=row.lo,hi=row.hi,t=2*Math.PI*p/q;"," var p=row.p,q=row.q,nums=row.cycle,M=row.den,lo=row.lo,hi=row.hi,t=2*Math.PI*p/q;")
    common='''const ctx=canvas.getContext("2d"),W=canvas.width,H=canvas.height;
var xmin=-2.15,xmax=.8,ymin=-1.15,ymax=1.15;
function sx(x){return(x-xmin)/(xmax-xmin)*W}function sy(y){return(ymax-y)/(ymax-ymin)*H}
'''
    (ROOT/"src/lib/wake.mjs").write_text('''// Numerical display-aid functions adapted from the pinned math-vizops template.
export function wakeBackground(canvas){
'''+common+'var background=null;\n'+bg+'drawBackground();return background;\n}\nexport function drawWake(canvas,row,background){\n'+common+'if(!ctx)return;if(background)ctx.putImageData(background,0,0);\n'+overlay+'\n}\n')
    # Small static raster for the pre-hydration first frame. Same numerical display rule,
    # not a membership certificate. PNG encoding uses only the standard library.
    W,H=350,235; pixels=bytearray()
    for yy in range(H):
        pixels.append(0);ci=1.15-(yy/H)*2.3
        for xx in range(W):
            cr=-2.15+(xx/W)*2.95;zr=zi=0;it=0
            while it<85 and zr*zr+zi*zi<=4:
                nr=zr*zr-zi*zi+cr;zi=2*zr*zi+ci;zr=nr;it+=1
            v=18 if it==85 else math.floor(30+150*it/85)
            pixels.extend((v,v,v+4))
    def chunk(t,b):return struct.pack(">I",len(b))+t+b+struct.pack(">I",zlib.crc32(t+b)&0xffffffff)
    (GEN/"wake-background.png").write_bytes(b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",W,H,8,2,0,0,0))+chunk(b"IDAT",zlib.compress(pixels,9))+chunk(b"IEND",b""))

if __name__=="__main__":
    verify_sources();torus();wake()
    (GEN/"bml-poster.svg").write_text(subprocess.check_output(["node",str(ROOT/"src/lib/bml-poster.mjs")],text=True,cwd=ROOT))
    print("Verified public island sources and generated exact wake table / torus diagnostic.")
