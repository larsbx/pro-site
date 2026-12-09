#!/usr/bin/env python3
"""Exercise the actual Astro record routes and the identical offline preview.
Run after npm run build and node scripts/build_atlas_preview.mjs.
"""
from __future__ import annotations
import argparse
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import shutil
from threading import Thread
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parent.parent
DATA=json.loads((ROOT/"src/generated/atlas-data.json").read_bytes())
SNAP=DATA["provenance"]
TIP="a:"+str(next(i for i,r in enumerate(DATA["display"]["addresses"]) if r["l"]==1 and r["k"]==1 and r["num"]==1 and r["den"]==2))
SAT="c:"+str(next(i for i,r in enumerate(DATA["display"]["components"]) if r["atlas_id"]=="bulb-1/2.1/2"))
C33="g:"+str(next(i for i,r in enumerate(DATA["exact"]["graphs"]) if (r["l"],r["k"])==(3,3)))
A9="a:"+str(next(i for i,r in enumerate(DATA["display"]["addresses"]) if (r["num"],r["den"],r["l"],r["k"])==(9,56,3,3)))

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass

def width(page, label):
    assert page.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth+1"),label

def exercise(page, output, screenshot=False):
    a=page.locator('[data-atlas="ray-atlas"]')
    expect(a).to_be_visible()
    source=a.get_by_label("Inspect source row",exact=True)
    scope=a.get_by_label("Circle scope",exact=True)
    circle=a.locator(".atlas-circle")
    inspector=a.locator(".atlas-inspector")
    incidence=a.locator(".atlas-incidence")
    expect(scope).to_have_value("g:1")
    expect(circle.locator("[data-vertex]")).to_have_count(12)
    expect(a.locator(".atlas-graph-stats")).to_contain_text("37 undecided")
    expect(a.locator(".atlas-graph-stats")).to_contain_text("20 nonproductive")
    expect(a.locator(".atlas-graph-stats")).to_contain_text("Not obstruction free")
    expect(incidence).to_contain_text("No package for selected row")
    if screenshot:
        a.screenshot(path=str(output/"mandelbrot-ray-atlas-desktop.png"),animations="disabled")
    scope.select_option(C33)
    expect(circle.locator("[data-vertex]")).to_have_count(48)
    expect(a.locator(".atlas-graph-stats")).to_contain_text("128 nonproductive")
    # Actual pointer interaction with a circle vertex. Its plane counterpart
    # is the same exact emitted address, not a nearest-coordinate lookup.
    circle.locator('[data-vertex="9"]').click()
    expect(source).to_have_value(A9)
    expect(inspector).to_contain_text("θ = 9/56")
    expect(a.locator('.atlas-plane-mark[data-selected="true"]')).to_have_attribute("data-entry",A9)
    expect(circle.locator('[data-vertex="9"]')).to_have_attribute("data-selected","true")
    source.select_option(SAT)
    expect(scope).to_have_value("selection")
    expect(inspector).to_contain_text("period-4 bulb of the period-2 bulb")
    expect(inspector).to_contain_text("6/15 · 9/15")
    expect(inspector).to_contain_text("bulb-1/2.1/2")
    expect(inspector).to_contain_text("satellite period 4")
    expect(a.locator(".atlas-fractions")).to_contain_text("6/15 · 9/15")
    expect(incidence).to_contain_text("No package for selected row")
    source.select_option("t:13")
    expect(inspector).to_contain_text("563/1365")
    expect(a.locator('.atlas-plane-mark[data-selected="true"]')).to_have_attribute("data-kind","tuning")
    source.select_option("x:1")
    expect(inspector).to_contain_text("5/7")
    expect(inspector).to_contain_text("2 undecided collisions")
    expect(incidence).to_contain_text("No package for selected row")
    a.get_by_role("button",name="Tip 1/2",exact=True).click()
    expect(source).to_have_value(TIP)
    expect(scope).to_have_value("selection")
    expect(a.locator(".atlas-fractions")).to_contain_text("1/2")
    expect(incidence).to_contain_text("Linked to current ray")
    expect(a.locator('.atlas-plane-mark[data-selected="true"]')).to_have_attribute("data-entry",TIP)
    svg=a.locator(".atlas-plot svg")
    before=svg.get_attribute("viewBox")
    a.get_by_role("button",name="Focus",exact=True).click()
    assert svg.get_attribute("viewBox")!=before
    expect(a.locator(".atlas-plot-note")).to_contain_text("Raster crop")
    a.get_by_role("button",name="Full view",exact=True).click()
    assert svg.get_attribute("viewBox")==before
    inc=incidence.get_by_label("Incidence half-width",exact=True)
    wide=str(next(i for i,r in enumerate(DATA["exact"]["incidence"]) if r["half_width_den_power"]==0))
    inc.select_option(wide)
    expect(incidence).to_contain_text("No contraction")
    expect(incidence).to_contain_text("1/5 · ambiguous")
    expect(incidence).to_contain_text("Not associated")
    expect(incidence).to_contain_text("Not packaged")
    expect(incidence).to_contain_text("Not accepted")
    expect(incidence).to_contain_text("Not emitted")
    expect(incidence.locator(".atlas-gates > div").last).to_contain_text("No")
    inc.select_option("1")
    expect(incidence).to_contain_text("Packaged")
    expect(incidence).to_contain_text("5/5")
    expect(incidence).to_contain_text("Not emitted")
    expect(incidence).to_contain_text("Not accepted")
    # Every layer is inspectable with a pointer toggle or native row selector.
    a.get_by_role("button",name="Components",exact=True).click()
    expect(a.locator('.atlas-plane-mark[data-kind="component"]')).to_have_count(0)
    a.get_by_role("button",name="Components",exact=True).click()
    expect(a.locator('.atlas-plane-mark[data-kind="component"]')).to_have_count(26)
    a.locator(".atlas-details summary").first.click()
    t=a.locator(".atlas-table-scroll")
    expect(t.locator("tbody tr")).to_have_count(49)
    a.get_by_label("Exact table",exact=True).select_option("density")
    expect(t.locator("tbody tr")).to_have_count(5)
    expect(t).to_contain_text("5/8")
    a.get_by_label("Exact table",exact=True).select_option("kneading")
    expect(t.locator("tbody tr")).to_have_count(50)
    with page.expect_download() as d:
        a.get_by_role("button",name="Exact JSON",exact=True).click()
    assert sha256(Path(d.value.path()).read_bytes()).hexdigest()==SNAP["recovered_exact_sha256"]
    a.locator(".atlas-details summary").first.click()
    a.locator(".atlas-provenance summary").click()
    expect(a.locator(".atlas-provenance")).to_contain_text(SNAP["html_sha256"])
    expect(a.locator(".atlas-provenance a").first).to_have_attribute("href",SNAP["run_url"])
    a.locator(".atlas-provenance summary").click()
    width(page,"desktop atlas")
    if screenshot:
        # Reset to the full graph for the mobile review poster.
        scope.select_option("g:1")
        page.set_viewport_size({"width":390,"height":844})
        width(page,"390px atlas")
        a.screenshot(path=str(output/"mandelbrot-ray-atlas-mobile.png"),animations="disabled")
        page.set_viewport_size({"width":320,"height":800})
        width(page,"320px atlas")
        a.locator(".atlas-details summary").first.click()
        a.get_by_label("Exact table",exact=True).select_option("catalogues")
        width(page,"320px atlas, expanded exact tables")
        expect(a.locator(".atlas-table-scroll tbody tr")).to_have_count(15)
        a.locator(".atlas-details summary").first.click()

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--preview",type=Path,default=ROOT/"review/mandelbrot-ray-atlas-preview.html")
    parser.add_argument("--out",type=Path,default=ROOT/"review")
    args=parser.parse_args();args.out.mkdir(parents=True,exist_ok=True)
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(ROOT/"dist")))
    Thread(target=server.serve_forever,daemon=True).start()
    origin="http://127.0.0.1:"+str(server.server_port)
    errors=[];blocked=[]
    try:
        with sync_playwright() as p:
            executable=os.environ.get("CHROMIUM_EXECUTABLE") or (str(p.chromium.executable_path) if Path(p.chromium.executable_path).is_file() else shutil.which("chromium"))
            browser=p.chromium.launch(headless=True,executable_path=executable,args=["--no-sandbox"])
            ctx=browser.new_context(viewport={"width":1440,"height":1050},reduced_motion="reduce",accept_downloads=True)
            ctx.set_default_timeout(8000)
            def route(r):
                u=urlparse(r.request.url)
                if u.scheme in ("http","https") and u.netloc!=urlparse(origin).netloc:
                    blocked.append(r.request.url);r.abort()
                else:r.continue_()
            ctx.route("**/*",route)
            ctx.on("page",lambda pg:pg.on("pageerror",lambda error:errors.append(str(error))))
            page=ctx.new_page()
            page.goto(origin+"/records/21.14.html")
            expect(page.locator('[data-live-demo="atlas"] astro-island')).not_to_have_attribute("ssr","")
            expect(page.locator('[data-live-demo="wake"] .wake-island')).to_have_count(1)
            exercise(page,args.out)
            # The same island is reachable on the finite-regime research
            # record; the wake viewer remains its own independently hydrated UI.
            page.goto(origin+"/records/11.13.html")
            expect(page.locator('[data-live-demo="atlas"] astro-island')).to_have_count(1)
            wake=page.locator('.wake-island')
            expect(wake).to_be_visible()
            wake.locator('input[type="range"]').evaluate("(el)=>{el.value='5';el.dispatchEvent(new Event('input',{bubbles:true}));}")
            expect(wake.locator("output")).to_have_text("5")
            page.set_viewport_size({"width":390,"height":844});width(page,"Astro Mandelbrot record mobile")
            page.set_viewport_size({"width":320,"height":800});width(page,"Astro Mandelbrot record 320")
            page.goto(origin+"/index.html")
            expect(page.locator('[data-live-demo="torus"]')).to_have_count(1)
            expect(page.locator('[data-live-demo="bml"]')).to_have_count(1)
            expect(page.locator('[data-live-demo="wake"]')).to_have_count(1)
            expect(page.locator('#demo-mandelbrot-atlas')).to_have_count(1)
            expect(page.locator('#project-math-vizops [data-visual-id="mandelbrot-atlas"]')).to_have_count(1)
            width(page,"Astro index 320")
            page.set_viewport_size({"width":1280,"height":1000})
            page.goto(origin+"/records/11.11.html")
            torus=page.locator(".torus-island")
            expect(torus).to_be_visible()
            expect(page.locator('[data-live-demo="torus"] astro-island')).not_to_have_attribute("ssr","")
            expect(torus.locator("#psc-engine")).not_to_contain_text("loads when visible")
            torus.locator("#psc-time").evaluate("(el)=>{el.value='50';el.dispatchEvent(new Event('input',{bubbles:true}));}")
            expect(torus.locator("#psc-time-value")).to_have_text("50.0")
            page.goto(origin+"/records/11.12.html")
            bml=page.locator(".bml-island")
            expect(bml).to_be_visible()
            expect(page.locator('[data-live-demo="bml"] astro-island')).not_to_have_attribute("ssr","")
            bml.get_by_role("button",name="Step",exact=True).click()
            expect(bml.locator(".bml-ticks")).to_have_text("1 half-steps")
            bml.get_by_role("button",name="Real streets: Gridlock City",exact=True).click()
            expect(bml.locator("iframe")).to_have_attribute("src","/demos/guided/gridlock-city.html")
            bml.get_by_role("button",name="Torus",exact=True).click()
            expect(bml.locator("iframe")).to_have_count(0)
            expect(bml.locator(".bml-ticks")).to_have_text("1 half-steps")
            page.set_viewport_size({"width":980,"height":1100})
            page.goto(args.preview.resolve().as_uri())
            exercise(page,args.out,screenshot=True)
            ctx.close()
            nojs=browser.new_context(java_script_enabled=False,viewport={"width":390,"height":844})
            page=nojs.new_page()
            page.goto(origin+"/records/21.14.html")
            expect(page.locator(".atlas-plot svg image")).to_have_count(1)
            expect(page.locator(".atlas-circle [data-vertex]")).to_have_count(12)
            expect(page.locator(".atlas-incidence")).to_contain_text("Not emitted")
            width(page,"SSR no-JS atlas 390")
            nojs.close();browser.close()
        assert not blocked,blocked
        assert not errors,errors
        print("Atlas browser: both Astro record routes, exact linked selection, graph and incidence controls,")
        print("offline file preview, exact JSON download, SSR/no-JS, 320/390px and desktop passed; no external requests or page errors.")
        print("Existing wake, torus scrub, BML step and Gridlock City switch passed.")
    finally:
        server.shutdown(); server.server_close()

if __name__=="__main__":
    main()
