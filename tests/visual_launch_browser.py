"""Reproduce visual launch and control behavior in normal and observer-less browsers."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import os,threading,json
from playwright.sync_api import sync_playwright,expect

ROOT=Path(__file__).resolve().parents[1]
EXPOSITIONS=json.loads((ROOT/"data/expositions.json").read_text())["entries"]
PSC_TOPICS=len(next(e for e in EXPOSITIONS if e["id"]=="psc")["topics"])
DRAFTS=sum(e["status"]=="draft" for e in EXPOSITIONS)
REVIEWED=sum(e["status"]=="reviewed" for e in EXPOSITIONS)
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
                for pid,kind in [('pisot','torus'),('traffic','bml'),('mandelbrot','wake'),('mandelbrot','atlas')]:
                    page.goto(base)
                    expect(page.locator('h1')).to_have_text(['Expositions','Formalized Islamic Sciences','Mathematics','Pedagogy','Visuals'])
                    expect(page.locator('nav')).to_have_count(1)
                    expect(page.locator('astro-island')).to_have_count(0)
                    expect(page.locator('#project-'+pid+' > a')).to_have_count(1)
                    page.locator('#project-'+pid+' > a').click()
                    expect(page.locator('#project-visuals')).to_be_visible()
                    expect(page.locator(f'[data-live-demo="{kind}"]')).to_have_count(1)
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
                page.goto(base)
                expect(page.locator('#expositions > ul > li:not(.exposition-outline):not(.exposition-draft)')).to_have_count(REVIEWED)
                expect(page.locator('#expositions > ul > li.exposition-draft .outline-status')).to_have_text(['draft']*DRAFTS)
                page.locator('#exposition-psc > a').click()
                expect(page.locator('h1')).to_have_text('Pisot substitutions: from words to spectrum')
                expect(page.locator('.exposition-topic')).to_have_count(PSC_TOPICS)
                question=page.locator('#substitution summary')
                question.focus();question.press('Enter')
                expect(page.locator('#substitution details')).to_have_attribute('open','')
                expect(page.locator('#substitution details p')).to_contain_text('abaababaabaab')
                question.press('Enter')
                expect(page.locator('#substitution details')).not_to_have_attribute('open','')
                fitted()
                page.get_by_role('link',name='Latest research developments',exact=True).click()
                expect(page.locator('#project-updates')).to_be_visible()
                expect(page.locator('[data-research-update]')).to_have_count(7)
                recent=page.locator('#project-updates')
                expect(recent).to_contain_text('Native G1 from PaperLib: source replay accepted')
                expect(recent).to_contain_text('37 standard-only receipts')
                expect(recent).to_contain_text('All 46 applicable workflows succeeded')
                expect(recent).to_contain_text('#44 remains open for P0.2')
                expect(recent).to_contain_text('#46 retains deterministic producer provenance')
                expect(recent).not_to_contain_text('merged, not yet replayed')
                expect(page.locator('[data-theorem-statement]')).to_have_count(18)
                page.get_by_role('link',name='Exposition: Pisot substitutions: from words to spectrum',exact=True).click()
                expect(page.locator('#exposition-psc')).to_have_count(1)
                page.get_by_role('link',name='Research programme and exact theorem statements',exact=True).click()
                expect(page.locator('[data-theorem-statement]')).to_have_count(18)
                page.get_by_role('link',name='Exposition: Pisot substitutions: from words to spectrum',exact=True).click()
                expect(page.locator('#exposition-psc')).to_have_count(1)
                fitted()
                for pid,count in [('langlands',2),('s-adic-pisot',5),('school-ops',1)]:
                    page.goto(base)
                    page.locator('#project-'+pid+' > a').click()
                    expect(page.locator('#project-updates')).to_be_visible()
                    expect(page.locator('[data-research-update]')).to_have_count(count)
                    fitted()
                # Fujimoto: the dated catalogue review and its grid, which scrolls inside its own region.
                page.goto(base)
                page.locator('#project-fujimoto > a').click()
                expect(page.locator('[data-research-update]')).to_have_count(3)
                expect(page.locator('#twist-catalogue td')).to_have_count(99)
                fitted()
                page.goto(base)
                page.locator('#project-isnad-graph > a').click()
                expect(page.locator('#isnad-surfaces')).to_have_count(1)
                page.get_by_role('link',name='Isnad Atlas',exact=True).click()
                expect(page.get_by_role('tab')).to_have_count(6)
                page.get_by_role('tab').nth(1).click()
                expect(page.get_by_role('tab').nth(1)).to_have_attribute('aria-selected','true')
                assert page.locator('#tree *').count()>0
                page.get_by_role('link',name='Isnad Graph Lab',exact=True).click()
                page.get_by_role('link',name='Isnad Chronicle',exact=True).click()
                expect(page.locator('button[data-c]')).to_have_count(7)
                page.locator('button[data-c="3"]').click()
                expect(page.locator('button[data-c="3"]')).to_have_attribute('aria-pressed','true')
                assert page.locator('#map *').count()>0 and page.locator('#life *').count()>0
                page.goto(base)
                hrefs=page.locator('nav a').evaluate_all('els=>els.map(e=>e.href)')
                assert len(hrefs)==len(set(hrefs))
                fitted();ctx.close()
                print(f'{width}x{height}: six canonical experiments, exposition and controls; observer disabled={no_observer}',flush=True)
            ctx=browser.new_context(java_script_enabled=False,viewport={'width':390,'height':844})
            page=ctx.new_page();page.goto(base)
            expect(page.locator('h1')).to_have_text(['Expositions','Formalized Islamic Sciences','Mathematics','Pedagogy','Visuals'])
            page.locator('#exposition-psc > a').click()
            expect(page.locator('.exposition-topic')).to_have_count(PSC_TOPICS)
            page.locator('#substitution summary').click()
            expect(page.locator('#substitution details p')).to_contain_text('abaababaabaab')
            page.goto(base)
            page.locator('#project-mandelbrot > a').click()
            expect(page.locator('[data-atlas-snapshot]')).to_have_count(29)
            expect(page.locator('#ray-address-atlas')).to_have_count(1)
            ctx.close();browser.close()
    finally:
        server.shutdown();server.server_close();thread.join(timeout=3)
    assert not errors,errors
    assert not remote,remote
    print('No JS errors or automatic external requests; canonical index, exposition and atlas accessible without JS.')
if __name__=='__main__':run()
