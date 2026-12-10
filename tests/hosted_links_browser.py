"""Browser acceptance of the hosted extensionless routing and no-query navigation."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import os,threading
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
class Hosted(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
    def handle(self):
        try:super().handle()
        except (BrokenPipeError,ConnectionResetError):pass
    def do_GET(self):
        u=urlsplit(self.path)
        if u.query:self.send_error(403);return
        if u.path.endswith('.html') and (ROOT/'dist/client'/u.path.lstrip('/')).is_file():
            self.send_response(307);self.send_header('Location','/' if u.path=='/index.html' else u.path[:-5]);self.end_headers();return
        if u.path!='/' and (ROOT/'dist/client'/(u.path.lstrip('/')+'.html')).is_file():self.path=u.path+'.html'
        super().do_GET()
def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Hosted,directory=str(ROOT/'dist/client')))
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    base=f'http://127.0.0.1:{server.server_port}'
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
            for w,h in [(1440,900),(390,844),(320,740)]:
                ctx=browser.new_context(viewport={'width':w,'height':h},has_touch=w<500,reduced_motion='reduce')
                api=[];errors=[];failed=[]
                def route(r):
                    if r.request.url.startswith(base+'/api/elements'):
                        api.append(urlsplit(r.request.url).path);r.fulfill(json={'owner':True,'edits':[]})
                    elif r.request.url.startswith(base+'/api/blog'):r.fulfill(json={'owner':True,'entries':[]})
                    elif r.request.url.startswith((base,'data:','blob:','file:')):r.continue_()
                    else:r.abort()
                ctx.route('**/*',route);page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:failed.append((r.status,r.url)) if r.status>=400 and r.url.startswith(base) else None)
                page.goto(base+'/records/11.11.html');page.wait_for_url(base+'/records/11.11')
                expect(page.get_by_role('button',name='Edit site',exact=True)).to_be_visible()
                assert '/api/elements/records/11.11.html' in api,api
                expect(page.locator('.site-header .brand')).to_have_count(1)
                expect(page.locator('.header-links, .site-footer')).to_have_count(0)
                page.locator('.record-jumps').get_by_text('Next steps').click()
                page.wait_for_url(base+'/workspace#obligation-register?project=pisot')
                expect(page.locator('#register-project')).to_have_value('pisot')
                expect(page.locator('#register-kind')).to_have_value('obligation')
                expect(page.locator('#O-pisot-next')).to_be_visible()
                page.goto(base+'/records/11.11')
                page.get_by_role('link',name='Project terminology').click()
                expect(page.locator('#glossary-project')).to_have_value('pisot')
                assert page.url==base+'/glossary#glossary?project=pisot'
                page.goto(base+'/records/11.11')
                page.locator('#workspace-search').fill('O-pisot-next')
                expect(page.locator('#workspace-search-list a').first).to_have_attribute('href','/workspace#O-pisot-next')
                assert '?q=' in page.url and not urlsplit(page.url).query
                page.reload();expect(page.locator('#workspace-search-list a').first).to_have_attribute('href','/workspace#O-pisot-next')
                page.locator('#workspace-search-list a').first.click()
                expect(page.locator('#O-pisot-next')).to_have_attribute('open','')
                page.goto(base+'/records/11.11')
                toggle=page.get_by_role('button',name='Edit site',exact=True);expect(toggle).to_be_visible();toggle.click()
                link=page.get_by_role('link',name='Project terminology')
                if w<500:link.tap();assert '/records/11.11' in page.url;link.tap()
                else:link.click()
                page.wait_for_url(base+'/glossary#glossary?project=pisot')
                expect(page.locator('#glossary-project')).to_have_value('pisot')
                page.goto(base+'/#lab');expect(page.locator('#directory-view')).to_have_attribute('open','')
                page.goto(base+'/demos/guided/fold-lab.html');page.wait_for_url(base+'/demos/guided/fold-lab')
                expect(page.get_by_role('button',name='Edit site',exact=True)).to_be_visible()
                assert '/api/elements/demos/guided/fold-lab.html' in api
                assert not failed,failed
                assert not errors,errors
                ctx.close();print(f'{w}x{h}: redirected pages, next steps, glossary filters, search/reload, edit-mode navigation and guided lab',flush=True)
            browser.close()
    finally:server.shutdown();server.server_close();thread.join(timeout=3)
if __name__=='__main__':main()
