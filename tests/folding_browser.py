"""Browser acceptance for the folding workbook.

Run after npm run build: python3 tests/folding_browser.py
Visits every model page over loopback, steps through every state of the paper
view, and checks real pixels, framing and text. Pages are shared out over a few
browser processes. The geometry itself is tested in tests/folding.test.mjs.
"""
from concurrent.futures import ProcessPoolExecutor
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import os
import threading

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
MODELS = json.loads((ROOT / 'src/generated/folding.json').read_text())
WORKERS = min(4, os.cpu_count() or 1)
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
DESKTOP, PHONE = {'width': 1100, 'height': 900}, {'width': 390, 'height': 844}

SAMPLE = """root=>{const c=root.querySelector('canvas'),t=document.createElement('canvas');t.width=120;t.height=Math.round(120*c.height/c.width);
  const g=t.getContext('2d');g.drawImage(c,0,0,t.width,t.height);const d=g.getImageData(0,0,t.width,t.height).data,W=t.width,H=t.height;let paper=0,edge=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=4*(y*W+x);if(d[i]>d[i+1]*.98&&d[i]>70){paper++;if(x<1||y<1||x>=W-1||y>=H-1)edge++;}}
  return {paper:paper/(W*H),edge};}"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
    def handle(self):
        try: super().handle()
        except (BrokenPipeError, ConnectionResetError): pass


def open_page(context, base, path, problems):
    page = context.new_page()
    page.on('pageerror', lambda e: problems.append((path, str(e))))
    page.on('response', lambda r: problems.append((path, r.status, r.url)) if r.status >= 400 else None)
    page.on('request', lambda r: problems.append((path, 'external', r.url)) if not r.url.startswith((base, 'data:', 'blob:')) else None)
    page.goto(base + path)
    return page


def no_overflow(page, where):
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), ('horizontal overflow', where, page.viewport_size)


def audit(job):
    """Every state of the given models: the right words, paper in view and nothing cut off by the frame."""
    base, models = job
    problems = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None, args=ARGS)
        context = browser.new_context(viewport=DESKTOP, reduced_motion='reduce')
        for m in models:
            page = open_page(context, base, f'folding/{m["id"]}.html', problems)
            figure = page.locator('figure[data-psc-animation]')
            expect(figure).to_have_attribute('data-psc3d', 'ready', timeout=20000)
            expect(page.locator('.folding-step')).to_have_count(len(m['steps']))
            for i, step in enumerate(m['steps']):
                figure.get_by_role('slider').evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));}", str(i))
                expect(figure).to_have_attribute('data-psc-step', str(i))
                assert figure.locator('.psc-description').inner_text() == step['text'], (m['id'], i)
                seen = figure.locator('.fold3d').evaluate(SAMPLE)
                if seen['paper'] < .02 or seen['edge']: problems.append((m['id'], i + 1, seen))
            no_overflow(page, m['id'])
            page.set_viewport_size(PHONE)
            no_overflow(page, m['id'])
            page.set_viewport_size(DESKTOP)
            page.close()
        browser.close()
    return problems


def behaviour(base):
    """Index, motion, keyboard, no WebGL and no JavaScript."""
    problems = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None, args=ARGS)
        context = browser.new_context(viewport=PHONE)
        page = open_page(context, base, 'folding.html', problems)
        expect(page.locator('[data-folding-card]')).to_have_count(len(MODELS))
        no_overflow(page, 'index')
        page = open_page(context, base, 'folding/box.html', problems)
        figure = page.locator('figure[data-psc-animation]')
        expect(figure).to_have_attribute('data-psc3d', 'ready', timeout=20000)
        forward = figure.get_by_role('button', name='Next step:', exact=False)
        forward.focus(); page.keyboard.press('Enter')
        expect(figure).to_have_attribute('data-psc-step', '1')
        expect(figure.locator('.fold3d')).to_have_attribute('data-moving', 'true')
        expect(figure.locator('.fold3d')).not_to_have_attribute('data-moving', 'true', timeout=20000)
        figure.get_by_role('slider').focus(); page.keyboard.press('End')
        expect(forward).to_be_disabled()
        figure.get_by_role('button', name='Replay').click()
        expect(figure).to_have_attribute('data-psc-step', '0')
        figure.get_by_role('button', name='Pause').click()
        context.close()
        # Without WebGL the same steps play as drawings.
        context = browser.new_context(viewport=DESKTOP)
        context.add_init_script('HTMLCanvasElement.prototype.getContext=()=>null')
        page = open_page(context, base, 'folding/star.html', problems)
        figure = page.locator('figure[data-psc-animation]')
        expect(figure).to_have_attribute('data-psc3d', 'fallback')
        expect(figure.locator('.psc-stage>svg')).to_be_visible()
        context.close()
        context = browser.new_context(viewport=DESKTOP, java_script_enabled=False)
        page = open_page(context, base, 'folding/star.html', problems)
        expect(page.locator('.folding-step svg').first).to_be_visible()
        expect(page.locator('.psc-static')).to_be_visible()
        browser.close()
    return problems


if __name__ == '__main__':
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(DIST)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}/'
    ordered = sorted(MODELS, key=lambda m: -len(m['steps']))
    with ProcessPoolExecutor(WORKERS) as pool:
        jobs = [pool.submit(audit, (base, ordered[i::WORKERS])) for i in range(WORKERS)]
        problems = [x for j in jobs for x in j.result()]
    problems += behaviour(base)
    server.shutdown()
    assert not problems, '\n'.join(map(str, problems))
    print(f'Folding workbook in the browser: {len(MODELS)} pages, {sum(len(m["steps"]) for m in MODELS)} paper states in frame')
