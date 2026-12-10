#!/usr/bin/env python3
"""Focused optional Chromium check of guide navigation, pedagogy and reflow."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
from threading import Thread
from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parent.parent
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def run():
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(ROOT/"dist")))
    Thread(target=server.serve_forever,daemon=True).start()
    base=f"http://127.0.0.1:{server.server_port}"
    try:
        with sync_playwright() as p:
            options={"args":["--no-sandbox"]}
            if os.environ.get("CHROMIUM_EXECUTABLE"):options["executable_path"]=os.environ["CHROMIUM_EXECUTABLE"]
            browser=p.chromium.launch(**options)
            for width in (320,390,1200):
                page=browser.new_page(viewport={"width":width,"height":850})
                remote=[];errors=[]
                page.on("request",lambda req:remote.append(req.url) if not req.url.startswith((base,"data:","blob:")) else None)
                page.on("pageerror",lambda e:errors.append(str(e)))
                page.goto(base+"/index.html")
                page.get_by_role("link",name="Research method · Certified finite normalization").click()
                expect(page).to_have_url(base+"/normalization.html")
                expect(page.get_by_role("heading",name="Certified finite normalization",exact=True)).to_be_visible()
                expect(page.locator(".normalization-example, .normalization-orbit, .normalization-word")).to_have_count(0)
                expect(page.locator('[data-ped-help="normalization-orbits"]')).to_have_count(0)
                expect(page.get_by_role("heading",name="Why",exact=True)).to_be_visible()
                expect(page.get_by_role("heading",name="How",exact=True)).to_be_visible()
                expect(page.locator(".normalization-case")).to_have_count(10)
                for topic in ("normalization-pipeline","normalization-lifting"):
                    page.locator(f'[data-ped-help="{topic}"]').click()
                    expect(page.locator("#ped-help-dialog")).to_be_visible()
                    expect(page.locator("#ped-help-what")).not_to_be_empty()
                    expect(page.locator("#ped-help-why")).not_to_be_empty()
                    page.keyboard.press("Escape")
                    expect(page.locator("#ped-help-dialog")).not_to_be_visible()
                    expect(page.locator(f'[data-ped-help="{topic}"]')).to_be_focused()
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),width
                page.locator('#normalization-traffic .normalization-project').click()
                expect(page).to_have_url(base+"/records/11.12.html")
                page.get_by_role("link",name="02.14 · Normalization methodology").click()
                expect(page).to_have_url(base+"/normalization.html")
                assert not remote,remote
                assert not errors,errors
                page.close()
            offline=browser.new_page(java_script_enabled=False,viewport={"width":320,"height":850})
            offline.goto((ROOT/"normalization.html").as_uri())
            expect(offline.get_by_role("heading",name="Certified finite normalization")).to_be_visible()
            expect(offline.locator(".normalization-example, .normalization-word")).to_have_count(0)
            expect(offline.locator(".normalization-case")).to_have_count(10)
            assert offline.evaluate("document.documentElement.scrollWidth <= innerWidth")
            browser.close()
        print("Normalization guide: Chromium 320/390/1200 px, local routing, help and no-JS fallback passed.")
    finally:
        server.shutdown();server.server_close()
if __name__=="__main__":run()
