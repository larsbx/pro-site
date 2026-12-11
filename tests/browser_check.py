#!/usr/bin/env python3
"""Optional actual-browser verification. Uses only a loopback server and local files."""
from __future__ import annotations
import argparse
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import shutil
import sys
import tempfile
import threading
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT/"data/projects.json").read_text())
N=len(DATA["projects"])
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

def assert_width(page, label):
    dimensions = page.evaluate("({width: innerWidth, html: document.documentElement.scrollWidth, body: document.body.scrollWidth})")
    assert max(dimensions["html"],dimensions["body"]) <= dimensions["width"] + 1, (label, dimensions)

def set_range(page, selector, value):
    page.locator(selector).evaluate("(element, val) => { element.value = String(val); element.dispatchEvent(new Event('input',{bubbles:true})); element.dispatchEvent(new Event('change',{bubbles:true})); }",value)

def check_catalogue(page):
    if not page.locator("#directory-view").evaluate("e=>e.open"): page.locator("#directory-view>summary").click()
    expect(page.locator("#projects [data-index-record]:visible")).to_have_count(63)
    expect(page.locator("#projects .project-card .index-entry-link:visible")).to_have_count(N)
    expect(page.locator("#projects [data-index-record] > summary svg:visible,#projects [data-index-record] > a svg:visible")).to_have_count(0)
    expect(page.locator("#contributions-title, .more-contributions, .contribution-link")).to_have_count(0)
    page.evaluate("location.hash = 'project-pisot'")
    expect(page.locator("#project-pisot")).to_be_visible()
    for query in ("11.11","fujimoto","17.13","01.14","41.11","44.13"):
        page.locator("#workspace-search").fill(query)
        expect(page.locator("#workspace-search-list a").first).to_be_visible()
    page.locator("#workspace-search-close").click()


def check_demos(page):
    if not page.locator("#directory-view").evaluate("e=>e.open"): page.locator("#directory-view>summary").click()
    for selector in ("#demo-substitution","#demo-field-orbit","#demo-evidence-gate"):
        if not page.locator(selector).evaluate("e => e.open"):
            page.locator(selector+" > summary").click()
    set_range(page,"#sigma-k",2); set_range(page,"#sigma-steps",2)
    page.locator("#sigma-seed").select_option("1")
    expect(page.locator("#sigma-word-readout")).to_have_text("101120112001")
    expect(page.locator("#sigma-length")).to_have_text("12")
    expect(page.locator("#sigma-matrix-k")).to_have_text("2")
    set_range(page,"#sigma-k",7); set_range(page,"#sigma-steps",5)
    assert int(page.locator("#sigma-length").inner_text().replace(",",""))>144
    assert page.locator("#sigma-word .tile").count()==144
    page.locator("#orbit-p").select_option("5")
    set_range(page,"#orbit-c",1); set_range(page,"#orbit-seed",0)
    expect(page.locator("#orbit-tail")).to_have_text("0")
    expect(page.locator("#orbit-period")).to_have_text("3")
    expect(page.locator("#orbit-visited")).to_have_text("3/5")
    expect(page.locator("#orbit-readable")).to_have_text("0 → 1 → 2 → 0 (first repeated value)")
    assert page.locator("#orbit-grid .residue").count()==5
    page.locator("#orbit-p").select_option("97")
    set_range(page,"#orbit-c",96); set_range(page,"#orbit-seed",96)
    page.locator("#orbit-p").select_option("5")
    expect(page.locator("#orbit-c-value")).to_have_text("4")
    expect(page.locator("#orbit-seed-value")).to_have_text("4")
    page.locator('[data-gate-event="reset"]').click()
    page.locator('[data-gate-event="verify"]').click()
    expect(page.locator("#gate-verified")).to_have_text("Not verified")
    page.get_by_role("button",name="Record simulated Lean pass").click()
    expect(page.locator("#gate-eligible")).to_have_text("Not eligible")
    page.get_by_role("button",name="Record simulated Quint pass").click()
    expect(page.locator("#gate-eligible")).to_have_text("Eligible to verify")
    page.locator('[data-gate-event="verify"]').click()
    expect(page.locator("#gate-verified")).to_have_text("Verified")
    page.locator('[data-gate-event="revise-policy"]').click()
    expect(page.locator("#gate-lean")).to_have_text("Stale · passed")
    expect(page.locator("#gate-quint")).to_have_text("Stale · passed")
    expect(page.locator("#gate-verified")).to_have_text("Not verified")
    page.get_by_role("button",name="Record simulated Lean pass").click()
    page.get_by_role("button",name="Record simulated Quint pass").click()
    page.locator('[data-gate-event="verify"]').click()
    expect(page.locator("#gate-verified")).to_have_text("Verified")
    page.get_by_role("button",name="Record simulated Quint failure").click()
    expect(page.locator("#gate-quint")).to_have_text("Current failure")
    expect(page.locator("#gate-verified")).to_have_text("Not verified")
    expect(page.locator("#gate-authority")).to_have_text("Unchanged · none")
    assert_width(page,"interactive demonstrations")

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--preview",type=Path,help="Standalone HTML to check in addition to the repository")
    args=parser.parse_args()
    server=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(QuietHandler,directory=str(ROOT)))
    thread=threading.Thread(target=server.serve_forever,daemon=True); thread.start()
    origin=f"http://127.0.0.1:{server.server_port}"
    output=ROOT/".browser-check"; output.mkdir(exist_ok=True)
    blocked=[]; errors=[]
    try:
        with sync_playwright() as p:
            executable=os.environ.get("CHROMIUM_EXECUTABLE")
            if not executable and not Path(p.chromium.executable_path).is_file():
                executable=shutil.which("chromium") or shutil.which("chromium-browser")
            options={"headless":True,"args":["--no-sandbox"]}
            if executable: options["executable_path"]=executable
            browser=p.chromium.launch(**options)
            context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce")
            context.set_default_timeout(7000)
            def route(r):
                u=urlparse(r.request.url)
                if u.scheme in ("http","https") and u.netloc != f"127.0.0.1:{server.server_port}":
                    blocked.append(r.request.url); r.abort()
                else: r.continue_()
            context.route("**/*",route)
            def watch(page): page.on("pageerror",lambda error: errors.append(str(error)))
            context.on("page",watch)
            page=context.new_page()
            page.goto(origin+"/index.html")
            expect(page.get_by_role("heading",level=1)).to_have_text("Index")
            assert_width(page,"desktop")
            page.screenshot(path=str(output/"desktop.png"))
            if not page.locator("#directory-view").evaluate("e=>e.open"): page.locator("#directory-view>summary").click()
            page.locator("#projects").scroll_into_view_if_needed()
            page.screenshot(path=str(output/"catalogue.png"))
            check_catalogue(page)
            page.locator('#project-arithmetic-bicycle a[href="records/14.11.html"]').click()
            expect(page.locator(".record-document .contribution-title")).to_have_text("Rank-two counterexample and surjective repair")
            expect(page.locator(".record-document .project-limit")).to_contain_text("essential surjective realizations")
            assert "blob/" in page.locator(".project-result .evidence-links a").first.get_attribute("href")
            page.go_back()
            if not page.locator("#directory-view").evaluate("e=>e.open"): page.locator("#directory-view>summary").click()
            assert page.locator("#projects .project-card.has-visual").count()==0
            expect(page.locator("#project-pisot .index-entry-link")).to_be_visible()
            page.locator("#project-pisot .index-entry-link").click()
            expect(page.get_by_role("heading",level=1)).to_have_text("Pisot substitution conjecture")
            expect(page.locator('.record-visuals [data-visual-id="upstream-orbit"] .preview-art')).to_be_visible()
            expect(page.locator(".record-document .claims")).not_to_be_visible()
            page.locator(".evidence-details > summary").click()
            expect(page.locator(".record-document .claims")).to_be_visible()
            page.locator(".sources-details:not(.evidence-details) > summary").click()
            expect(page.locator(".source-list")).to_be_visible()
            assert "blob/" in page.locator(".source-list a").first.get_attribute("href")
            expect(page.locator(".breadcrumbs")).to_contain_text("11.11")
            assert_width(page,"numbered record")
            page.locator("#workspace-search").fill("21.11")
            page.locator("#workspace-search-list a").first.click()
            expect(page.locator(".record-document#project-lean-goose")).to_be_visible()
            page.goto(origin+"/index.html")
            page.locator("#lab").scroll_into_view_if_needed()
            page.locator("#lab").scroll_into_view_if_needed()
            check_demos(page)
            page.locator("#demo-substitution").screenshot(path=str(output/"substitution.png"))
            page.locator("#demo-evidence-gate").screenshot(path=str(output/"evidence-gate.png"))
            for w,h in [(768,1024),(390,844),(320,800)]:
                page.set_viewport_size({"width":w,"height":h})
                page.goto(origin+"/index.html")
                assert_width(page,f"portfolio {w}px")
                if not page.locator("#directory-view").evaluate("e=>e.open"): page.locator("#directory-view>summary").click()
                expect(page.locator("#project-arborescent-tangles")).to_be_visible()
                assert_width(page,f"expanded subject group {w}px")
                expect(page.locator("#workspace-search")).to_be_visible()
                if w==390: page.screenshot(path=str(output/"mobile.png"))
                page.locator("#project-biz-kit .index-entry-link").click()
                page.locator(".evidence-details > summary").click()
                assert_width(page,f"expanded project {w}px")
            page.set_viewport_size({"width":1280,"height":900})
            page.goto((ROOT/"index.html").as_uri())
            if not page.locator("#directory-view").evaluate("e=>e.open"): page.locator("#directory-view>summary").click()
            expect(page.locator("#workspace-search")).to_be_visible()
            check_demos(page)
            print("Portfolio: HTTP and local file; 1440, 768, 390, 320px; numbered links, global search and demos passed.")
            if args.preview:
                page.goto(args.preview.resolve().as_uri())
                expect(page.locator("#result-count")).to_have_text(f"{N} of {N} projects")
                assert_width(page,"standalone preview")
                page.evaluate("location.hash = 'project-arithmetic-bicycle'")
                expect(page.locator("#project-arithmetic-bicycle .case-study > .case-content")).to_be_visible()
                expect(page.locator("#category-14")).to_have_attribute("open","")
                check_demos(page)
                print("Standalone preview: scripts and all three local demonstrations passed.")
            page.goto((ROOT/"demos/fold-lab.html").as_uri())
            expect(page.locator("#n-sel")).to_be_visible()
            page.locator("#n-sel").select_option("8"); set_range(page,"#k-rng",3)
            expect(page.locator("#k-val")).to_have_text("3/8")
            page.locator('button[data-m="inc"]').click()
            expect(page.locator('button[data-m="inc"]')).to_have_attribute("aria-pressed","true")
            assert_width(page,"fold lab desktop")
            page.set_viewport_size({"width":390,"height":844}); assert_width(page,"fold lab mobile")
            page.set_viewport_size({"width":1280,"height":900})
            page.goto((ROOT/"demos/mechanical-metamaterials.html").as_uri())
            page.get_by_role("button",name="Select 12 sides").click()
            expect(page.locator("#focus-title")).to_have_text("12-sided specimen")
            set_range(page,"#radius",60)
            expect(page.locator("#radius-out")).to_have_text("60 mm")
            page.locator("#reset").click()
            expect(page.locator("#radius-out")).to_have_text("75 mm")
            assert_width(page,"paper lab desktop")
            page.set_viewport_size({"width":390,"height":844}); assert_width(page,"paper lab mobile")
            print("Existing Fujimoto labs: actual local-file controls passed at desktop and mobile.")
            context.close()
            nojs=browser.new_context(java_script_enabled=False,viewport={"width":390,"height":844})
            page=nojs.new_page()
            page.goto(origin+"/index.html")
            assert page.locator(".project-card:visible").count()<N
            if not page.locator("#directory-view").evaluate("e=>e.open"): page.locator("#directory-view>summary").click()
            for summary in page.locator(".directory-disclosure>summary").all():summary.click()
            assert page.locator(".project-card:visible").count()==N
            assert page.locator("#project-search").count()==0
            page.locator("#project-pisot .index-entry-link").click()
            page.locator(".evidence-details > summary").click()
            expect(page.locator("#project-pisot .claims")).to_be_visible()
            assert_width(page,"no JavaScript")
            nojs.close(); browser.close()
    finally:
        server.shutdown();server.server_close();thread.join(timeout=2)
    assert not errors,errors
    assert not blocked,blocked
    print("No page errors, no automatic external requests. No-JavaScript case studies remain readable.")

if __name__=="__main__":
    main()
