#!/usr/bin/env python3
"""Optional Chromium check of the real Astro pages and one-file review.

Run npm run build && node scripts/build_help_preview.mjs first. Uses only
loopback/file/Blob resources. Requires a genuine Chromium executable; refusal
when absent is not a passing test or a screen-reader certification.
"""
from __future__ import annotations
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import json
import os
import re
from pathlib import Path
import shutil
from threading import Thread
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect

ROOT=Path(__file__).resolve().parent.parent
TOPICS=json.loads((ROOT/"assets/pedagogy.json").read_text())

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

def no_overflow(page):
    assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1")
def help_target_sizes(page, minimum):
    small=page.locator("button[data-ped-help]:visible").evaluate_all(
        "(nodes,min)=>nodes.filter(n=>{const r=n.getBoundingClientRect();return r.width<min-.1||r.height<min-.1}).map(n=>n.dataset.pedHelp)",minimum)
    assert not small,small
def modal_bounds(page):
    # Native details toggles and ResizeObserver deliver layout updates on the
    # next rendering cycle. Wait for the measured bounds, not a fixed sleep.
    page.wait_for_function("""() => {
      const r=document.getElementById('ped-help-dialog').getBoundingClientRect();
      return r.left>=0 && r.top>=0 && r.right<=document.documentElement.clientWidth+1 && r.bottom<=innerHeight+1;
    }""",timeout=2000)
def check_help(page,button,key,method="click",dismiss="Escape"):
    dialog=page.locator("#ped-help-dialog")
    button.scroll_into_view_if_needed()
    if method=="tap":button.tap()
    elif method in ("Enter","Space"):button.focus();button.press(method)
    else:button.click()
    expect(dialog).to_be_visible()
    expect(dialog.locator("#ped-help-title")).to_have_text(TOPICS[key]["title"])
    expect(dialog.locator("#ped-help-what")).to_have_text(TOPICS[key]["what"])
    expect(dialog.locator("#ped-help-why")).to_have_text(TOPICS[key]["why"])
    assert not dialog.locator("#ped-help-terms").evaluate("(el)=>el.open")
    expect(button).to_have_attribute("aria-expanded","true")
    expect(dialog.locator(".ped-help-close")).to_be_focused()
    modal_bounds(page)
    if dismiss=="button":dialog.get_by_role("button",name="Close explanation").click()
    elif dismiss=="backdrop":page.mouse.click(1,1)
    else:page.keyboard.press("Escape")
    expect(dialog).not_to_be_visible()
    expect(button).to_have_attribute("aria-expanded","false")
    expect(button).to_be_focused()

def coverage(page,seen,scope=None):
    # This also checks dynamically rendered targets in selected lab states.
    missing=page.evaluate("""() => Array.from(document.querySelectorAll('[data-ped-topic]'))
      .filter(e => !document.getElementById('ped-desc-'+e.dataset.pedTopic) ||
        !e.getAttribute('aria-describedby')?.split(/\\s+/).includes('ped-desc-'+e.dataset.pedTopic))
      .map(e => e.dataset.pedTopic)""")
    assert not missing,missing
    scope=scope if scope is not None else page
    for key in scope.locator("button[data-ped-help]:visible").evaluate_all("xs=>[...new Set(xs.map(e=>e.dataset.pedHelp))]"):
        if key in seen:continue
        check_help(page,scope.locator('button[data-ped-help="'+key+'"]:visible').first,key)
        seen.add(key)

def accessible_description(control,key):
    expect(control).to_have_accessible_description(TOPICS[key]["what"]+" "+TOPICS[key]["why"])

def glossary_in_help(page,button):
    """Expanded definitions remain optional, scrollable, and dismissible."""
    button.tap()
    dialog=page.locator("#ped-help-dialog")
    terms=dialog.locator("#ped-help-terms")
    expect(terms).to_be_visible()
    assert not terms.evaluate("(el)=>el.open")
    terms.locator(":scope > summary").tap()
    expect(terms).to_have_attribute("open","")
    terms.locator(".ped-term > summary").first.tap()
    expect(terms.locator(".ped-term").first).to_have_attribute("open","")
    modal_bounds(page)
    dialog.evaluate("(el)=>el.scrollTop=el.scrollHeight")
    close=dialog.get_by_role("button",name="Close explanation")
    assert close.evaluate("""el=>{
      const r=el.getBoundingClientRect(), d=el.closest('dialog').getBoundingClientRect();
      return r.top>=d.top && r.bottom<=d.bottom;
    }"""),"Close must stay visible while reading definitions"
    close.tap()
    expect(button).to_be_focused()
    button.tap()
    assert not terms.evaluate("(el)=>el.open")
    page.keyboard.press("Escape")

def open_city_window(page,summary,seen):
    details=page.locator(".links details").filter(has=page.get_by_text(summary,exact=True)).first
    details.locator("summary").click()
    expect(details).to_have_attribute("open","")
    window=details.locator(".window")
    key="city-live" if summary=="Live data" else "city-evidence"
    button=window.locator('[data-ped-help="'+key+'"]')
    close=window.locator("button.close")
    # Neither the window's native Close nor the help button may occlude the other.
    assert button.evaluate("""el=>{
      const r=el.getBoundingClientRect(), c=el.closest('.window').querySelector('button.close').getBoundingClientRect();
      return r.right<=c.left||r.left>=c.right||r.bottom<=c.top||r.top>=c.bottom;
    }""")
    check_help(page,button,key)
    expect(details).to_have_attribute("open","")
    seen.add(key)
    # Only test the window's own controls while it overlays the other controls.
    coverage(page,seen,window)
    close.click()
    expect(details).not_to_have_attribute("open","")

def main():
    a=argparse.ArgumentParser()
    a.add_argument("--out",type=Path,default=ROOT/"review/pedagogy-browser")
    a.add_argument("--preview",type=Path,default=ROOT/"review/portfolio-pedagogy-preview.html")
    args=a.parse_args();args.out.mkdir(parents=True,exist_ok=True)
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(ROOT/"dist")))
    Thread(target=server.serve_forever,daemon=True).start()
    base="http://127.0.0.1:"+str(server.server_port)
    errors=[];remote=[];seen=set()
    try:
        with sync_playwright() as p:
            executable=os.environ.get("CHROMIUM_EXECUTABLE")
            if not executable:
                candidates=[p.chromium.executable_path,shutil.which("chromium"),shutil.which("google-chrome")]
                executable=next((str(c) for c in candidates if c and Path(c).is_file()),None)
            if not executable:raise SystemExit("Chromium unavailable; native browser checks not run.")
            browser=p.chromium.launch(headless=True,executable_path=executable,args=["--no-sandbox"])
            print("Native Chromium "+browser.version,flush=True)
            def guard(route):
                u=urlparse(route.request.url)
                if u.scheme in {"http","https"} and u.netloc!=urlparse(base).netloc:
                    remote.append(route.request.url);route.abort()
                else:route.continue_()
            def ctx(**kwargs):
                c=browser.new_context(reduced_motion="reduce",**kwargs)
                c.route("**/*",guard);c.on("page",lambda pg:pg.on("pageerror",lambda err:errors.append(str(err))))
                c.set_default_timeout(8000);return c
            desktop=ctx(viewport={"width":1440,"height":900})
            page=desktop.new_page()
            page.goto(base+"/index.html")
            page.locator("#labs-view>summary").click()
            page.locator("#directory-view>summary").click()
            expect(page.locator("html")).to_have_class(re.compile(r"\bped-help-ready\b"))
            for name in ("substitution","field-orbit","evidence-gate"):
                page.locator("#demo-"+name+">summary").click()
            coverage(page,seen)
            accessible_description(page.locator('#sigma-k'),"sigma-k")
            for key in ("register-search","sigma-k"):
                check_help(page,page.locator('button[data-ped-help="'+key+'"]:visible').first,key,method="Space",dismiss="button")
            # Thumbnail help cannot toggle the lab disclosure or navigate.
            thumb=page.locator('#demo-mandelbrot-atlas').locator("xpath=..").locator('button[data-ped-help="poster-mandelbrot-atlas"]')
            was=page.locator("#demo-mandelbrot-atlas").get_attribute("open")
            check_help(page,thumb,"poster-mandelbrot-atlas",method="Enter",dismiss="backdrop")
            assert page.locator("#demo-mandelbrot-atlas").get_attribute("open")==was
            no_overflow(page)
            help_target_sizes(page,32)
            print(f"Index and inline demonstrations: {len(seen)} topics",flush=True)
            page.goto(base+"/records/11.11.html")
            expect(page.locator('[data-live-demo="torus"] astro-island')).not_to_have_attribute("ssr","")
            t=page.locator("#psc-time").input_value()
            check_help(page,page.locator('[data-ped-help="torus-time"]'),"torus-time",method="Enter")
            assert page.locator("#psc-time").input_value()==t
            accessible_description(page.locator("#psc-angle"),"torus-camera")
            coverage(page,seen)
            page.goto(base+"/records/11.12.html")
            expect(page.locator('[data-live-demo="bml"] astro-island')).not_to_have_attribute("ssr","")
            bml=page.locator(".bml-island")
            tick=bml.locator(".bml-ticks").inner_text()
            check_help(page,bml.locator('[data-ped-help="bml-run"]'),"bml-run",method="Space")
            assert bml.locator(".bml-ticks").inner_text()==tick
            bml.get_by_role("button",name="Step",exact=True).click()
            expect(bml.locator(".bml-ticks")).to_have_text("1 half-steps")
            bml.get_by_role("button",name="Real streets: Gridlock City").click()
            city=bml.locator("iframe");expect(city).to_have_attribute("src","/demos/guided/gridlock-city.html")
            frame=page.frame_locator(".bml-city")
            frame.locator('[data-ped-help="city-mode"]').click()
            expect(frame.locator("#ped-help-dialog")).to_be_visible()
            frame.locator(".ped-help-close").click()
            expect(frame.locator("#ped-help-dialog")).not_to_be_visible()
            bml.get_by_role("button",name="Torus",exact=True).click()
            expect(bml.locator(".bml-ticks")).to_have_text("1 half-steps")
            coverage(page,seen)
            for route in ("11.13","21.14"):
                page.goto(base+"/records/"+route+".html")
                a=page.locator(".atlas-island");a.scroll_into_view_if_needed()
                expect(page.locator('[data-live-demo="atlas"] astro-island')).not_to_have_attribute("ssr","")
                initial=a.get_by_label("Inspect source row",exact=True).input_value()
                accessible_description(a.get_by_label("Inspect source row",exact=True),"atlas-source-row")
                check_help(page,a.locator('[data-ped-help="atlas-plane"]'),"atlas-plane",method="Enter")
                assert a.get_by_label("Inspect source row",exact=True).input_value()==initial
                a.locator(".atlas-details summary").first.click()
                expect(a.get_by_role("button",name="Exact JSON",exact=True)).to_be_visible()
                coverage(page,seen)
                a.get_by_role("button",name="Tip 1/2",exact=True).click()
                a.get_by_label("Incidence half-width",exact=True).select_option(label="1 · wide control")
                check_help(page,a.locator('[data-ped-help="atlas-width"]'),"atlas-width",method="Space")
                expect(a.locator(".atlas-gates")).to_contain_text("Not accepted")
                expect(a.locator(".atlas-gates")).to_contain_text("Not emitted")
                no_overflow(page)
                if route=="21.14":
                    page.locator(".atlas-snapshot-more > summary").click()
                    coverage(page,seen)
                    a.get_by_label("Circle scope",exact=True).select_option("g:1")
                    a.locator('[data-ped-help="atlas-circle"]').click()
                    assert page.evaluate("""()=>{
                      const d=document.querySelector('#ped-help-dialog').getBoundingClientRect(), g=document.querySelector('.atlas-panels').getBoundingClientRect();
                      return d.right<=g.left||d.left>=g.right||d.bottom<=g.top||d.top>=g.bottom;
                    }"""),"Leave both linked atlas views visible at desktop width"
                    page.screenshot(path=str(args.out/"atlas-help-desktop.png"))
                    page.keyboard.press("Escape")
            page.goto(base+"/normalization.html")
            coverage(page,seen);no_overflow(page)
            page.goto(base+"/workspace.html")
            coverage(page,seen);no_overflow(page)
            page.goto(base+"/glossary.html")
            page.locator(".glossary-audit > summary").click()
            expect(page.locator('[data-ped-help="glossary-data"]')).to_be_visible()
            coverage(page,seen)
            print(f"Astro record routes and glossary: {len(seen)} topics",flush=True)
            # Guided labs remain independent local pages and decorate dynamic
            # cards/rows after the original renderer replaces their children.
            for name in ("fold-lab","mechanical-metamaterials","gridlock-city"):
                page.goto(base+"/demos/guided/"+name+".html")
                expect(page.locator("html")).to_have_class(re.compile(r"\bped-help-ready\b"))
                if name=="mechanical-metamaterials":
                    page.get_by_role("button",name="Select 12 sides").click()
                    expect(page.get_by_role("button",name="Select 12 sides")).to_have_attribute("data-ped-topic","motif-compare")
                if name=="gridlock-city":
                    page.locator("#pause").click()
                    # The upstream animation frame publishes the button label
                    # after the pause handler, not synchronously in that handler.
                    expect(page.locator("#pause")).to_have_text("RUN")
                    pause=page.locator("#pause").inner_text()
                    check_help(page,page.locator('[data-ped-help="city-time"]'),"city-time",method="Space")
                    assert page.locator("#pause").inner_text()==pause
                    for summary in ("Live data","What is proved here","Legend"):
                        open_city_window(page,summary,seen)
                    coverage(page,seen)
                    page.get_by_role("button",name="BML LAB",exact=True).click()
                coverage(page,seen);no_overflow(page)
            print(f"Guided laboratories: {len(seen)} topics",flush=True)
            # True touch context, 44px hit regions, viewport-clamped help.
            for width in (320,390):
                mobile=ctx(viewport={"width":width,"height":844},has_touch=True,is_mobile=True,device_scale_factor=2)
                mp=mobile.new_page();mp.goto(base+"/records/21.14.html")
                no_overflow(mp)
                b=mp.locator('.atlas-island [data-ped-help="atlas-circle"]')
                b.scroll_into_view_if_needed()
                assert b.bounding_box()["width"]>=44 and b.bounding_box()["height"]>=44
                check_help(mp,b,"atlas-circle",method="tap",dismiss="button")
                b.tap();mp.screenshot(path=str(args.out/f"atlas-help-{width}.png"));mp.keyboard.press("Escape")
                glossary_in_help(mp,b)
                for route,key in (
                    ("index.html","register-search"),
                    ("index.html","register-contributions"),
                    ("index.html","register-groups"),
                    ("records/11.11.html","torus-camera"),
                    ("records/11.12.html","bml-density"),
                    ("records/11.13.html","wake-cycle"),
                    ("glossary.html","glossary-search"),
                    ("demos/guided/fold-lab.html","fold-error"),
                    ("demos/guided/mechanical-metamaterials.html","motif-focus"),
                    ("demos/guided/gridlock-city.html","city-camera"),
                ):
                    mp.goto(base+"/"+route)
                    if key=="register-groups": mp.locator("#directory-view>summary").click()
                    no_overflow(mp);help_target_sizes(mp,44)
                    check_help(mp,mp.locator('[data-ped-help="'+key+'"]:visible').first,key,method="tap",dismiss="button")
                mobile.close()
                print(f"Touch layouts at {width}px",flush=True)
            # The single-file review mounts four independent graphics engines.
            # Release the earlier renderer processes before testing it, so the
            # desktop and touch runs cannot exhaust the browser's GPU budget.
            browser.close()
            browser=p.chromium.launch(headless=True,executable_path=executable,args=["--no-sandbox"])
            # No web server is needed for the single-file preview. Deny even
            # loopback HTTP, not merely third-party requests.
            local=ctx(viewport={"width":1280,"height":900},offline=True)
            def no_http(route):
                if urlparse(route.request.url).scheme in {"http","https"}:
                    remote.append(route.request.url);route.abort()
                else:route.continue_()
            local.route("**/*",no_http)
            offline=local.new_page()
            offline.goto(args.preview.resolve().as_uri())
            expect(offline.locator("html")).to_have_class(re.compile(r"\bped-help-ready\b"))
            for key in ("register-contributions","register-groups"):
                check_help(offline,offline.locator('[data-ped-help="'+key+'"]:visible').first,key)
            mount=offline.locator('[data-review-island="atlas"]');mount.scroll_into_view_if_needed()
            expect(mount.locator(".atlas-island")).to_be_visible()
            check_help(offline,mount.locator('[data-ped-help="atlas-plane"]'),"atlas-plane",method="Enter")
            for kind,key in (("torus","torus-time"),("bml","bml-run"),("wake","wake-cycle")):
                mount=offline.locator('[data-review-island="'+kind+'"]')
                mount.scroll_into_view_if_needed()
                check_help(offline,mount.locator('[data-ped-help="'+key+'"]'),key)
                print(f"Offline island: {kind}",flush=True)
            bml=offline.locator(".bml-island")
            bml.get_by_role("button",name="Real streets: Gridlock City",exact=True).click()
            frame=offline.frame_locator(".bml-city")
            frame.locator('[data-ped-help="city-mode"]').click()
            expect(frame.locator("#ped-help-dialog")).to_be_visible()
            frame.locator(".ped-help-close").click()
            for lab,key in (("fold-lab","fold-method"),("paper-motifs","motif-compare")):
                lab_details=offline.locator("#demo-"+lab)
                lab_details.locator("summary").click()
                with offline.expect_popup() as popup:
                    lab_details.get_by_role("link",name="Open lab",exact=True).click()
                guided=popup.value
                check_help(guided,guided.locator('[data-ped-help="'+key+'"]'),key)
                guided.close()
            local.close()
            nojs=ctx(viewport={"width":390,"height":844},java_script_enabled=False)
            nojs_page=nojs.new_page();nojs_page.goto(base+"/records/21.14.html")
            assert nojs_page.locator("button[data-ped-help]:visible").count()==0
            expect(nojs_page.locator(".atlas-circle")).to_be_visible()
            no_overflow(nojs_page);nojs.close()
            assert seen==set(TOPICS),sorted(set(TOPICS)-seen)
            assert not remote,remote
            assert not errors,errors
            browser.close()
            print(f"Chromium pedagogy interaction: {len(seen)} distinct visited topics; desktop, touch 320/390 px, embedded guided lab, offline review; no remote requests or page errors.")
    finally:server.shutdown();server.server_close()

if __name__=="__main__":main()
