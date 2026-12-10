"""Real Chromium acceptance of the research workspace at desktop and mobile sizes."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os, threading
from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')))
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    base=f'http://127.0.0.1:{server.server_port}/'
    errors=[];remote=[]
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
            for w,h in [(1440,900),(768,1024),(390,844),(320,740)]:
                ctx=browser.new_context(viewport={'width':w,'height':h},reduced_motion='reduce')
                def route(r):
                    if r.request.url.startswith((base,'data:','blob:','file:')): r.continue_()
                    else: remote.append(r.request.url);r.abort()
                ctx.route('**/*',route)
                page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
                def width():
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(w,page.url)
                page.goto(base)
                width()
                expect(page.locator('#lab')).to_have_count(1)
                expect(page.locator('#projects #lab')).to_have_count(1)
                assert page.locator("#directory-view").evaluate("e=>e.open")
                expect(page.locator("#projects #lab")).to_have_count(1)
                expect(page.locator("#projects [data-index-record]")).to_have_count(63)
                page.locator("#projects").scroll_into_view_if_needed()
                expect(page.locator("#directory-view")).to_have_attribute("open","")
                page.goto(base)
                assert page.locator('[data-register-row]').count()==0
                page.locator('#workspace-search').fill('O-pisot-next')
                expect(page.locator('#workspace-search-results')).to_be_visible()
                expect(page.locator('#workspace-search-list a').first).to_have_attribute('href','workspace.html#O-pisot-next')
                assert page.locator('#workspace-search-list a').first.bounding_box()['y']<h
                assert 'q=O-pisot-next' in page.url
                page.reload()
                expect(page.locator('#workspace-search-list a').first).to_have_attribute('href','workspace.html#O-pisot-next')
                page.locator('#workspace-search-list a').first.click()
                expect(page.locator('#O-pisot-next')).to_have_attribute('open','')
                expect(page.locator('#register-project')).to_have_value('pisot')
                expect(page.locator('#register-kind')).to_have_value('obligation')
                width()
                page.locator('#register-reset').click()
                expect(page.locator('#register-count')).to_contain_text('16 shown')
                page.locator('#register-kind').select_option('theorem')
                expect(page.locator('#theorem-register')).to_be_visible()
                expect(page.locator('#obligation-register')).not_to_be_visible()
                page.locator('#register-query').fill('T-pisot-family-spectrum')
                expect(page.locator('#register-count')).to_contain_text('1 matching records')
                page.locator('#T-pisot-family-spectrum>summary').click()
                page.locator('#T-pisot-family-spectrum a').click()
                expect(page.locator('#theorem-T-pisot-family-spectrum math').first).to_be_visible()
                trigger=page.locator('#theorem-T-pisot-family-spectrum details[data-lean-details]>summary')
                trigger.click()
                expect(page.locator('[data-lean-dialog]')).to_be_visible()
                page.keyboard.press('Escape')
                expect(trigger).to_be_focused()
                width()
                page.goto(base+'index.html#C-pisot-selected')
                expect(page.locator('#C-pisot-selected')).to_have_attribute('open','')
                assert 'workspace.html#C-pisot-selected' in page.url
                page.goto(base+'records/11.11.html')
                assert page.locator('h1').bounding_box()['y']<h
                assert page.locator('h1').bounding_box()['y']<page.locator('#project-visuals').bounding_box()['y']
                page.locator('.record-jumps').get_by_text('Next steps').click()
                expect(page.locator('#register-project')).to_have_value('pisot')
                expect(page.locator('#register-kind')).to_have_value('obligation')
                page.goto(base+'records/21.14.html')
                assert page.locator('h1').bounding_box()['y']<h
                assert page.locator('[data-atlas-snapshot]').count()==29
                width()
                page.goto(base+'glossary.html')
                expect(page.locator('.glossary-term:visible')).to_have_count(24)
                page.locator('#glossary-more').click()
                expect(page.locator('.glossary-term:visible')).to_have_count(48)
                page.locator('#workspace-search').fill('term-psc-c1')
                page.locator('#workspace-search-list a').first.click()
                expect(page.locator('#term-psc-c1')).to_have_attribute('open','')
                width()
                page.goto(base+'workspace.html')
                expect(page.locator('#register-count')).to_contain_text('16 shown')
                page.locator('#register-more').click()
                expect(page.locator('#register-count')).to_contain_text('32 shown')
                width()
                print(f'Passed {w}×{h}: search, URL, exact IDs, filters, dependencies/Lean modal, title, atlas, glossary and paging',flush=True)
                ctx.close()
            ctx=browser.new_context(java_script_enabled=False,viewport={'width':390,'height':844})
            page=ctx.new_page();page.goto((ROOT/'workspace.html').as_uri())
            expect(page.locator('#O-pisot-next > summary')).to_be_visible()
            page.locator('#O-pisot-next > summary').click()
            expect(page.locator('#O-pisot-next[open]')).to_be_visible()
            ctx.close();browser.close()
    finally:
        server.shutdown();server.server_close();thread.join(timeout=3)
    assert not errors,errors
    assert not remote,remote
    print('No JS exceptions or automatic external requests; static no-JS register works.')
if __name__=='__main__':main()
