"""Real-browser contextual journal, local drafts, safe text, and focus."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import json,os,threading
from playwright.sync_api import sync_playwright,expect

ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
    def handle(self):
        try:super().handle()
        except (BrokenPipeError,ConnectionResetError):pass

def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')))
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    base=f'http://127.0.0.1:{server.server_port}/'
    fixture=json.loads((ROOT/'assets/journal-index.js').read_text().split('=',1)[1].rstrip(';\n'))
    fixture["entries"]=[{"id":"test-post","target":"11.11","kind":"post","title":"Test publication","body":"<img src=x onerror=alert(1)> literal text","created_at":"2026-12-10T10:00:00Z"}]
    errors=[];remote=[]
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
            for w,h,mode in ((1440,900,'light'),(390,844,'light'),(320,740,'dark')):
                ctx=browser.new_context(viewport={'width':w,'height':h},color_scheme=mode,reduced_motion='reduce',accept_downloads=True)
                def route(r):
                    if r.request.url.endswith('/assets/journal-index.js'):
                        r.fulfill(content_type='application/javascript',body='globalThis.OWJournal='+json.dumps(fixture)+';')
                    elif r.request.url.startswith((base,'data:','blob:','file:')):r.continue_()
                    else:remote.append(r.request.url);r.abort()
                ctx.route('**/*',route);page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
                page.goto(base+'records/11.11.html')
                pbtn=page.locator('[data-journal-open="11.11"]')
                expect(pbtn).to_have_text('blog (1)')
                pbtn.click();dialog=page.locator('#ow-journal-dialog')
                expect(dialog).to_be_visible();expect(dialog.get_by_role('heading',name='blog',exact=True)).to_be_visible();expect(dialog).to_contain_text('Test publication')
                expect(dialog).to_contain_text('<img src=x onerror=alert(1)> literal text')
                expect(dialog.locator('img')).to_have_count(0)
                dialog.get_by_role('button',name='New draft',exact=True).click()
                dialog.locator('select[name=kind]').select_option('comment')
                dialog.locator('select[name=reply_to]').select_option('test-post')
                dialog.locator('input[name=title]').fill('My draft')
                dialog.locator('textarea[name=body]').fill('Private observation')
                dialog.get_by_role('button',name='Save local draft').click()
                expect(dialog).to_contain_text('Device-local draft')
                expect(dialog).to_contain_text('In reply to: Test publication')
                page.keyboard.press('Escape');expect(dialog).not_to_be_visible();expect(pbtn).to_be_focused()
                page.reload();expect(pbtn).to_have_text('blog (2)');pbtn.click()
                expect(dialog).to_contain_text('Private observation')
                dialog.get_by_role('button',name='Edit',exact=True).click()
                dialog.locator('textarea[name=body]').fill('Revised observation')
                dialog.get_by_role('button',name='Save local draft').click()
                expect(dialog).to_contain_text('Revised observation')
                with page.expect_download() as download:
                    dialog.get_by_role('button',name='Export drafts').click()
                assert download.value.suggested_filename=='open-workspace-blog-drafts.json'
                exported=json.loads(Path(download.value.path()).read_text())
                assert len(exported['entries'])==1 and exported['entries'][0]['target']=='11.11'
                page.keyboard.press('Escape')
                page.locator('[data-journal-open="11.11:result"]').click()
                expect(dialog).not_to_contain_text('Revised observation')
                page.keyboard.press('Escape')
                page.goto(base+'index.html')
                page.locator('#projects').scroll_into_view_if_needed()
                expect(page.locator('#projects .ow-journal-trigger')).to_have_count(0)
                page.locator('#project-pisot .index-entry-link').click()
                home=page.locator('[data-journal-open="11.11"]');expect(home).to_have_text('blog (2)')
                home.click();expect(dialog).to_contain_text('Revised observation');page.keyboard.press('Escape')
                page.goto(base+'workspace.html#O-pisot-next')
                page.locator('[data-journal-open="O-pisot-next"]').click()
                expect(dialog).to_contain_text('O-pisot-next')
                rect=dialog.bounding_box()
                assert rect['x']>=0 and rect['width']<=w+1 and rect['height']<=h+1
                page.keyboard.press('Escape')
                page.goto(base+'glossary.html#term-psc-c1')
                page.locator('[data-journal-open="term-psc-c1"]').click()
                expect(dialog).to_contain_text('term-psc-c1');page.keyboard.press('Escape')
                page.goto(base+'demos/guided/fold-lab.html')
                page.locator('[data-journal-open="lab:fold:b1"]').click()
                expect(dialog).to_contain_text('Dividing the sheet');page.keyboard.press('Escape')
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                # local drafts never become public content and no writes leave the browser
                assert len(page.evaluate("JSON.parse(localStorage.getItem('ow-journal-drafts-v1'))"))==1
                print(f'{w}×{h} {mode}: linked writing, safe text, drafts/reload/edit/export, cross-page identity and focus',flush=True)
                ctx.close()
            browser.close()
    finally:
        server.shutdown();server.server_close();thread.join(timeout=3)
    assert not remote,remote
    assert not errors,errors
    print('Journal browser acceptance passed; no errors or external requests.')
if __name__=='__main__':main()
