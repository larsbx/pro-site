#!/usr/bin/env python3
"""Real local Chromium acceptance for typeset statements and Lean pop-ups.

Run after npm run build. Requires Python Playwright and Chromium, neither of
which is a browsing/runtime dependency of the public static site.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os, shutil, sys, threading
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
import theorems as th
import portfolio_index as idx
import build

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass


def main():
    data=build.load_catalog(); catalog=th.validate(data); index=idx.load_index()
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=str(ROOT/'dist')))
    thread=threading.Thread(target=server.serve_forever,daemon=True); thread.start()
    base=f'http://127.0.0.1:{server.server_port}'
    remote=[]; errors=[]; cases=0
    try:
        with sync_playwright() as pw:
            chrome=os.environ.get('CHROMIUM_EXECUTABLE') or (str(pw.chromium.executable_path) if Path(pw.chromium.executable_path).is_file() else shutil.which('chromium') or shutil.which('google-chrome'))
            browser=pw.chromium.launch(executable_path=chrome or None,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
            def context(**kwargs):
                ctx=browser.new_context(**kwargs)
                def route(r):
                    url=r.request.url
                    if url.startswith((base,'data:','blob:','file:')):r.continue_()
                    else:remote.append(url);r.abort()
                ctx.route('**/*',route)
                return ctx
            def page_for(ctx):
                page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));return page
            def url_for(pid):return base+'/records/'+idx.lookup(index,'project',pid)[2]['id']+'.html'
            def card(page,record,home=False):
                return page.locator('#'+('register-'+record['id'] if home else th.anchor(record)))
            def verify_popup(page,record,*,home=False,keyboard=True,close='Escape'):
                item=card(page,record,home=home)
                assert item.is_visible(),record['id']
                trigger=item.locator('details[data-lean-details] > summary')
                assert trigger.get_attribute('aria-haspopup')=='dialog',record['id']
                assert not item.locator('[data-lean-panel]').is_visible()
                if keyboard:
                    trigger.focus();trigger.press('Enter')
                else: trigger.click()
                modal=page.locator('dialog[data-lean-dialog]')
                modal.wait_for(state='visible')
                assert modal.get_attribute('aria-modal')=='true'
                assert record['title'] in modal.locator('h2').inner_text()
                assert modal.locator('[data-lean-close]').evaluate('(e)=>document.activeElement===e')
                snippets=modal.locator('code.language-lean').all_text_contents()
                assert snippets==[th.excerpt(catalog['sources'][r['source']],r) for r in record['lean']],record['id']
                assert record['formalization_note'] in modal.inner_text(),record['id']
                rect=modal.bounding_box(); vp=page.viewport_size
                assert rect['x']>=0 and rect['y']>=0 and rect['x']+rect['width']<=vp['width']+1 and rect['y']+rect['height']<=vp['height']+1,(record['id'],rect,vp)
                assert modal.locator('[data-lean-dialog-body]').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1'),record['id']
                if close=='Escape': page.keyboard.press('Escape')
                elif close=='button': modal.locator('[data-lean-close]').click()
                else:page.mouse.click(2,2)
                modal.wait_for(state='hidden')
                # Closing restores the exact panel node and returns focus.
                page.wait_for_function("() => document.activeElement?.matches('details[data-lean-details] > summary')")
                assert trigger.evaluate('(e)=>document.activeElement===e')
                assert item.locator('[data-lean-panel]').count()==1
                assert not item.locator('[data-lean-panel]').is_visible()
                assert not modal.locator('[data-lean-panel]').count()

            desktop=context(viewport={'width':1280,'height':900})
            page=page_for(desktop)
            # All proof-status variants exercised; repeated opens must not leak
            # the previous theorem's declaration or reuse the wrong title.
            for i,record in enumerate([catalog['by_id'][k] for k in (
                'T-golden-normality-zero-count-bound','T-pisot-family-spectrum','T-pisot-h4-hull-cohomology',
                'T-arithmetic-bicycle-realization-counterexample','T-pisot-vijayaraghavan-exponential-window',
                'T-bulb-ford-satellite-second-coefficient','T-vizing-domination-unit-hall-obstruction')]):
                page.goto(url_for(record['project']),wait_until='load')
                verify_popup(page,record,keyboard=(i%2==0),close=('outside' if i==0 else 'button' if i%2 else 'Escape'));cases+=1
            # The same theorem is a stable first-class register entry.
            result=catalog['by_id']['T-pisot-family-spectrum']
            page.goto(base+'/workspace.html#C-pisot-selected',wait_until='load')
            link=page.locator('#C-pisot-selected a[href="#'+result['id']+'"]')
            link.click(); page.wait_for_function("() => location.hash.startsWith('#T-')")
            page.locator('#'+result['id']+'[open]').wait_for()
            verify_popup(page,result,home=True,close='button');cases+=1
            # Existing help remains usable independently of the Lean modal.
            help_button=card(page,result,home=True).locator('button[data-ped-help="theorem-statement"]')
            help_button.click();page.locator('#ped-help-dialog[open]').wait_for();page.keyboard.press('Escape')
            page.locator('#ped-help-dialog').wait_for(state='hidden')
            desktop.close()

            mobile=context(viewport={'width':320,'height':740},is_mobile=True,has_touch=True,device_scale_factor=1)
            page=page_for(mobile)
            # Every theorem-bearing canonical page must fit a narrow viewport.
            # Wide display equations/Lean code scroll only within their local area.
            for pid in dict.fromkeys(r['project'] for r in catalog['records']):
                page.goto(url_for(pid),wait_until='load')
                cards=page.locator('.theorem-statement')
                assert cards.count()==len(th.for_project(pid)),pid
                report=page.evaluate('''() => ({width:innerWidth,page:document.documentElement.scrollWidth,body:document.body.scrollWidth,cards:[...document.querySelectorAll('.theorem-statement')].map(e=>{const r=e.getBoundingClientRect();return [r.left,r.right,e.clientWidth,e.scrollWidth]}),math:[...document.querySelectorAll('.theorem-equation math')].map(e=>{const r=e.getBoundingClientRect();return [r.width,r.height]})})''')
                assert report['width']<=321 and report['page']<=321 and report['body']<=321,(pid,report)
                assert all(a>=0 and b<=report['width']+1 and d<=c+1 for a,b,c,d in report['cards']),(pid,report)
                assert all(w>8 and h>8 for w,h in report['math']),(pid,report)
                cases+=1
            page.goto(url_for('pisot'),wait_until='load')
            links=page.locator('#psc-contributions a')
            assert links.count()==8
            psc=list(catalog['psc'].values())
            assert links.evaluate_all("(els)=>els.map(e=>e.getAttribute('href'))")==[
                '#'+th.anchor(catalog['by_id'][m['theorem_id']]) for m in psc if m['featured_rank']]
            for i,m in enumerate(psc):
                rec=catalog['by_id'][m['theorem_id']]
                if i<8:
                    links.nth(i).click()
                    assert page.evaluate("location.hash")=='#'+th.anchor(rec)
                verify_popup(page,rec,keyboard=(i%2==0),close='Escape' if i%2==0 else 'button')
                cases+=1
            record=catalog['by_id']['T-traffic-free-recurrence']
            page.goto(url_for('traffic'),wait_until='load'); verify_popup(page,record,keyboard=False,close='button');cases+=1
            mobile.close()

            # No JavaScript: semantic equations and the native inline disclosure
            # still work directly from the committed static local files.
            fallback=context(viewport={'width':390,'height':820},java_script_enabled=False)
            page=page_for(fallback)
            record=catalog['by_id']['T-golden-normality-zero-count-bound']
            r=idx.lookup(index,'project',record['project'])[2]['id']
            page.goto((ROOT/'records'/f'{r}.html').as_uri(),wait_until='load')
            item=card(page,record); assert item.locator('.theorem-equation math').is_visible()
            item.locator('details[data-lean-details]>summary').click()
            assert item.locator('details[data-lean-details][open] code.language-lean').is_visible()
            assert not page.locator('dialog[data-lean-dialog]').is_visible();cases+=1
            fallback.close()
            browser.close()
    finally:
        server.shutdown(); server.server_close(); thread.join(timeout=3)
    assert not remote,remote
    assert not errors,errors
    print(f'Real Chromium theorem acceptance: {cases} conditions; all theorem-bearing pages at 320 px; keyboard, touch, outside-close, focus return, exact source, register navigation, no-JS file fallback; no automatic remote requests.')

if __name__=='__main__':main()
