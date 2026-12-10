"""Chromium theme and interaction checks in both system color schemes."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import os,threading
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
    remote=[];errors=[]
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
            for mode in ('light','dark'):
                paper,ink=('rgb(245, 245, 240)','rgb(28, 39, 71)') if mode=='light' else ('rgb(17, 21, 31)','rgb(226, 230, 243)')
                for w,h in ((1440,900),(390,844),(320,740)):
                    ctx=browser.new_context(viewport={'width':w,'height':h},color_scheme=mode,reduced_motion='reduce')
                    def route(r):
                        if r.request.url.startswith((base,'data:','blob:','file:')):r.continue_()
                        else:remote.append(r.request.url);r.abort()
                    ctx.route('**/*',route);page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
                    for path in ('index.html','workspace.html','normalization.html','glossary.html','records/11.11.html','records/11.12.html','records/21.14.html','demos/guided/fold-lab.html','demos/guided/mechanical-metamaterials.html','demos/guided/gridlock-city.html'):
                        page.goto(base+path)
                        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(w,mode,path)
                        colors=page.evaluate("()=>[getComputedStyle(document.body).backgroundColor,getComputedStyle(document.body).color,getComputedStyle(document.querySelector('h1')).fontFamily]")
                        assert colors[:2]==[paper,ink],(path,mode,colors)
                        assert 'Shippori Mincho' in colors[2],(path,colors)
                        if path=='index.html':
                            expect(page.locator('#lab .lab-disclosure')).to_have_count(10)
                            page.locator('#lab').scroll_into_view_if_needed()
                            page.locator('#demo-upstream-orbit summary').click()
                            expect(page.locator('#demo-upstream-orbit .lab-thumb')).to_be_visible()
                            expect(page.locator('.brand-mark')).to_have_text('OW')
                            page.locator('#workspace-search').fill('O-pisot-next')
                            expect(page.locator('#workspace-search-list a').first).to_have_attribute('href','workspace.html#O-pisot-next')
                        elif path=='records/11.11.html':
                            expect(page.locator('[data-live-demo="torus"] astro-island')).not_to_have_attribute('ssr','')
                            slider=page.locator('#psc-time');slider.scroll_into_view_if_needed()
                            slider.evaluate("(e)=>{e.value='40';e.dispatchEvent(new Event('input',{bubbles:true}));}")
                            expect(page.locator('#psc-time-value')).to_have_text('40.0')
                        elif path=='records/11.12.html':
                            expect(page.locator('[data-live-demo="bml"] astro-island')).not_to_have_attribute('ssr','')
                            page.locator('.bml-island').get_by_role('button',name='Step',exact=True).click()
                            expect(page.locator('.bml-ticks')).to_have_text('1 half-steps')
                        elif path=='records/21.14.html':
                            expect(page.locator('[data-live-demo="atlas"] astro-island')).not_to_have_attribute('ssr','')
                            a=page.locator('.atlas-island');a.get_by_label('Inspect source row',exact=True).select_option('t:13')
                            expect(a.locator('.atlas-inspector')).to_contain_text('563/1365')
                        elif path=='demos/guided/fold-lab.html':
                            page.locator('#n-sel').select_option('8')
                        elif path=='demos/guided/mechanical-metamaterials.html':
                            page.get_by_role('button',name='Select 12 sides').click()
                            expect(page.locator('#focus-title')).to_have_text('12-sided specimen')
                        elif path=='demos/guided/gridlock-city.html':
                            page.locator('#pause').click()
                            expect(page.locator('#pause')).to_have_text('RUN')
                    ctx.close()
                    print(f'{mode} {w}×{h}: ten pages themed, responsive; search, torus, BML, atlas, fold, motif and city controls',flush=True)
            browser.close()
    finally:
        server.shutdown();server.server_close();thread.join(timeout=3)
    assert not remote,remote
    assert not errors,errors
    print('No automatic remote requests or browser errors.')
if __name__=='__main__':main()
