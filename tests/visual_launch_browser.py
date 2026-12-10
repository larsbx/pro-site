"""Reproduce visual launch and control behavior in normal and observer-less browsers."""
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

def run():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')))
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    base=f'http://127.0.0.1:{server.server_port}/'
    errors=[];remote=[]
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
            for width,height,no_observer in [(1440,900,False),(390,844,False),(320,740,True)]:
                ctx=browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce')
                if no_observer:ctx.add_init_script('window.IntersectionObserver=undefined')
                def route(r):
                    if r.request.url.startswith((base,'data:','blob:','file:')):r.continue_()
                    else:remote.append(r.request.url);r.abort()
                ctx.route('**/*',route)
                page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
                def fitted():
                    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),page.url
                def hydrated(kind):
                    node=page.locator(f'[data-live-demo="{kind}"] astro-island')
                    expect(node).not_to_have_attribute('ssr','',timeout=10000)
                def set_range(locator,value,out,expected):
                    locator.scroll_into_view_if_needed()
                    locator.evaluate("(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));}",str(value))
                    expect(out).to_have_text(expected)
                for visual,kind in [('upstream-orbit','torus'),('bml','bml'),('mandelbrot-wake','wake'),('mandelbrot-atlas','atlas')]:
                    page.goto(base)
                    expect(page.locator('#visual-labs .entry-visual')).to_have_count(4)
                    assert not page.locator('#directory-view').evaluate('e=>e.open')
                    assert not page.locator('#labs-view').evaluate('e=>e.open')
                    expect(page.locator('details#approach,details#evidence')).to_have_count(0)
                    expect(page.locator('.tree-nav a[href="#approach"],.tree-nav a[href="#evidence"]')).to_have_count(0)
                    page.locator(f'#visual-labs [data-visual-id="{visual}"]').click()
                    expect(page.locator('#project-visuals')).to_be_visible()
                    hydrated(kind);fitted()
                    if kind=='torus':
                        set_range(page.locator('#psc-time'),50,page.locator('#psc-time-value'),'50.0')
                    elif kind=='bml':
                        page.locator('.bml-island').get_by_role('button',name='Step',exact=True).click()
                        expect(page.locator('.bml-ticks')).to_have_text('1 half-steps')
                    elif kind=='wake':
                        w=page.locator('.wake-island')
                        set_range(w.locator('input[type=range]'),5,w.locator('output'),'5')
                    else:
                        a=page.locator('.atlas-island')
                        a.get_by_label('Inspect source row',exact=True).select_option('t:13')
                        expect(a.locator('.atlas-inspector')).to_contain_text('563/1365')
                        expect(page.locator('[data-atlas-snapshot]')).to_have_count(29)
                # The legacy inline experiments also work after opening the formerly closed directory.
                page.goto(base)
                page.locator('#directory-view>summary').click()
                page.locator('#project-pisot').scroll_into_view_if_needed();hydrated('torus')
                set_range(page.locator('#psc-time'),40,page.locator('#psc-time-value'),'40.0')
                page.locator('#directory-view>summary').click()
                page.locator('#directory-view>summary').click()
                page.locator('.bml-island').get_by_role('button',name='Step',exact=True).click()
                expect(page.locator('.bml-ticks')).to_have_text('1 half-steps')
                fitted();ctx.close()
                print(f'{width}x{height}: all four launchers and controls; hidden index reopen; observer disabled={no_observer}',flush=True)
            ctx=browser.new_context(java_script_enabled=False,viewport={'width':390,'height':844})
            page=ctx.new_page();page.goto(base)
            expect(page.locator('#visual-labs .entry-visual:visible')).to_have_count(4)
            ctx.close();browser.close()
    finally:
        server.shutdown();server.server_close();thread.join(timeout=3)
    assert not errors,errors
    assert not remote,remote
    print('No JS errors or automatic external requests; four visual posters work without JS.')
if __name__=='__main__':run()
