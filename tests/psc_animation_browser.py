"""Browser acceptance for the PSC exposition's exact-state animations.

Run after npm run build: python3 tests/psc_animation_browser.py
Uses the same loopback-only policy as visual_launch_browser.py. These checks
cover the player, legibility boundaries and retained links, not PSC theorems.
"""
from functools import partial
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, unquote
import json
import os
import threading

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
ENTRIES = {e['id']: e for e in json.loads((ROOT / 'data/expositions.json').read_text())['entries']}
ENTRY = ENTRIES['psc']
FIGURES = {t['figure'] for t in ENTRY['topics'] if t['figure']}
# Every other exposition reuses the same player; each gets the full per-frame audit.
OTHERS = [e for key, e in sorted(ENTRIES.items()) if key != 'psc']
figures_of = lambda entry: {t['figure'] for t in entry['topics'] if t['figure']}


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def handle(self):
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError):
            pass


class Ids(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.feed(path.read_text(encoding='utf-8'))

    def handle_starttag(self, tag, attrs):
        self.ids.update(v for k, v in attrs if k == 'id')


def source_links(page, entry=ENTRY):
    """Each canonical theorem reference still reaches a real compiled anchor."""
    known = {}
    for topic in entry['topics']:
        links = page.locator(f"#{topic['id']} .source-line a")
        expect(links).to_have_count(len(topic['theorems']))
        for href in links.evaluate_all('els=>els.map(e=>e.getAttribute("href"))'):
            parts = urlsplit(href)
            assert not parts.scheme and not parts.netloc and parts.fragment, href
            target = (DIST / 'expositions' / unquote(parts.path)).resolve()
            assert target.is_relative_to(DIST) and target.is_file(), href
            if target not in known:
                known[target] = Ids(target).ids
            assert unquote(parts.fragment) in known[target], href


def visible_bounds(page):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), page.viewport_size


def controls_contrast(page):
    # Only enabled player buttons and prose are checked here. SVG text over
    # its authored fill/geometry and aesthetic quality still need review.
    failures = page.locator('.psc-player').evaluate_all('''players=>{
      const parse=s=>Array.from(s.matchAll(/(?:\\d*\\.)?\\d+/g),m=>Number(m[0]));
      const lum=c=>c.slice(0,3).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
        .reduce((acc,x,i)=>acc+x*[.2126,.7152,.0722][i],0);
      const blend=(front,back)=>front.slice(0,3).map((x,i)=>x*(front[3]??1)+back[i]*(1-(front[3]??1)));
      const bg=e=>{const chain=[];for(let n=e;n;n=n.parentElement)chain.push(parse(getComputedStyle(n).backgroundColor));
        return chain.reverse().reduce((back,front)=>blend(front,back),[255,255,255]);};
      const failures=[];
      for(const p of players)for(const e of p.querySelectorAll('.psc-control:not(:disabled),.psc-description,.psc-count')){
        const a=lum(parse(getComputedStyle(e).color)),b=lum(bg(e));
        const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
        if(!(ratio>=4.5))failures.push([e.textContent,ratio]);
      }
      return failures;
    }''')
    assert not failures, failures


def examine_frames(page, expected=FIGURES):
    figures = page.locator('figure[data-psc-animation]')
    expect(figures).to_have_count(len(expected))
    expect(page.locator('figure[data-psc-ready="true"]')).to_have_count(len(expected))
    assert set(figures.evaluate_all('nodes=>nodes.map(n=>n.dataset.pscAnimation)')) == expected
    for figure in figures.all():
        name = figure.get_attribute('data-psc-animation')
        player = figure.locator('.psc-player')
        slider = figure.get_by_role('slider')
        expect(player).to_have_attribute('role', 'group')
        assert player.get_attribute('aria-label').strip(), name
        assert slider.get_attribute('aria-label').strip(), name
        assert slider.get_attribute('aria-describedby') == figure.locator('.psc-description').get_attribute('id'), name
        expect(figure.locator('.psc-stage svg')).to_have_attribute('aria-hidden', 'true')
        expect(figure.locator('.psc-static')).to_be_hidden()
        expect(figure.locator('figcaption')).to_be_hidden()
        expect(figure.get_by_role('button', name='Help', exact=True)).to_have_attribute('aria-expanded', 'false')
        heights = player.locator('.psc-control, .psc-scrub').evaluate_all('els=>els.map(e=>e.getBoundingClientRect().height)')
        assert all(h >= 43.5 for h in heights), (name, 'control target height', heights)
        assert figure.locator('.psc-notes').inner_text().strip() or figure.locator('.psc-notes').text_content().strip(), name
        count = int(slider.get_attribute('max')) + 1
        assert 3 <= count <= 12, name
        descriptions = set()
        for index in range(count):
            slider.evaluate("(el,val)=>{el.value=val;el.dispatchEvent(new Event('input',{bubbles:true}));}", str(index))
            expect(figure).to_have_attribute('data-psc-step', str(index))
            expect(slider).to_have_attribute('aria-valuetext', f'Step {index+1} of {count}')
            expect(figure.locator('.psc-count')).to_have_text(f'{index+1} / {count}')
            description = figure.locator('.psc-description').inner_text().strip()
            assert description, (name, index)
            descriptions.add(description)
            stage = figure.locator('.psc-stage svg')
            assert stage.locator('*').count() > 0, (name, index)
            # Text should stay within the actual SVG canvas at each supported
            # viewport. Ignore invisible definitions; allow 2 px for glyph overhang.
            outside = stage.evaluate('''svg=>{
              const r=svg.getBoundingClientRect();
              return Array.from(svg.querySelectorAll('text')).filter(t=>!t.closest('defs')).map(t=>{
                const b=t.getBoundingClientRect();return {text:t.textContent,x:b.left-r.left,y:b.top-r.top,right:b.right-r.right,bottom:b.bottom-r.bottom,w:b.width,h:b.height};
              }).filter(b=>b.w>0&&b.h>0&&(b.x < -2||b.y < -2||b.right > 2||b.bottom > 2));
            }''')
            assert not outside, (name, index, page.viewport_size, outside)
            visible_bounds(page)
        assert len(descriptions) == count, (name, 'duplicate frame descriptions')
        slider.evaluate("el=>{el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}));}")


# Scenes that fold a sheet also mount the three.js paper view (scripts/fold-3d.js);
# tests/fold3d.test.mjs pins the same set from the scene data.
PAPER = {'fold-converge', 'fold-crease', 'fold-divide', 'twist-collapse', 'twist-zure'}
# Twist collapses carry their words in the panel, not in pins on the paper.
TWIST = {'twist-collapse', 'twist-zure'}


def paper_view(page):
    """The paper view replaces the drawn frame at every step, shows real pixels and keeps labels on the canvas."""
    for name in sorted(PAPER):
        figure = page.locator(f'figure[data-psc-animation="{name}"]')
        expect(figure).to_have_attribute('data-psc3d', 'ready')
        expect(figure.locator('.fold3d canvas')).to_be_visible()
        expect(figure.locator('.psc-stage svg')).to_be_hidden()
        slider = figure.get_by_role('slider')
        for index in range(int(slider.get_attribute('max')) + 1):
            slider.evaluate("(el,val)=>{el.value=val;el.dispatchEvent(new Event('input',{bubbles:true}));}", str(index))
            expect(figure).to_have_attribute('data-psc-step', str(index))
            assert figure.locator('.fold3d-panel strong').inner_text().strip(), (name, index)
            report = figure.locator('.fold3d').evaluate("""root=>{
              const c=root.querySelector('canvas'),r=c.getBoundingClientRect(),t=document.createElement('canvas');
              t.width=96;t.height=Math.round(96*c.height/c.width);const g=t.getContext('2d');g.drawImage(c,0,0,t.width,t.height);
              const d=g.getImageData(0,0,t.width,t.height).data,tones=new Set();let paper=0;
              for(let i=0;i<d.length;i+=4){tones.add((d[i]>>4)+'.'+(d[i+1]>>4)+'.'+(d[i+2]>>4));if((d[i]>180&&d[i+1]>130&&d[i+2]<120)||(d[i]>200&&d[i+1]>195&&d[i+2]>175))paper++;/* kami front or white back */}
              const out=[...root.querySelectorAll('.fold3d-pin')].map(e=>[e.textContent,e.getBoundingClientRect()])
                .filter(([,b])=>b.left<r.left-2||b.top<r.top-2||b.right>r.right+2||b.bottom>r.bottom+2).map(([t])=>t);
              return {tones:tones.size,paper:paper/(d.length/4),out,labels:root.querySelectorAll('.fold3d-pin').length};}""")
            assert report['tones'] > 20 and report['paper'] > .04, (name, index, report)
            assert not report['out'] and (report['labels'] == 0 if name in TWIST else report['labels'] >= 4), (name, index, page.viewport_size, report)
            visible_bounds(page)
        slider.evaluate("el=>{el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}));}")


def paper_motion(page, reduced):
    """Without reduced motion a step turns the flap through intermediate angles; with it, the state is set at once."""
    figure = page.locator('figure[data-psc-animation="fold-crease"]')
    expect(figure).to_have_attribute('data-psc3d', 'ready')
    stage = figure.locator('.fold3d')
    figure.get_by_role('button', name='Next step:', exact=False).click()
    if reduced:
        expect(stage).not_to_have_attribute('data-moving', 'true')
    else:
        expect(stage).to_have_attribute('data-moving', 'true')
        page.clock.run_for(300)
        assert 0 < int(stage.get_attribute('data-fold-angle')) < 60, stage.get_attribute('data-fold-angle')
        page.clock.run_for(800)
        expect(stage).not_to_have_attribute('data-moving', 'true')
    expect(stage).to_have_attribute('data-fold-angle', '60')
    # A twist collapses through intermediate states too: 0.3 of the way is 54 on the same scale.
    twist = page.locator('figure[data-psc-animation="twist-collapse"]')
    expect(twist).to_have_attribute('data-psc3d', 'ready')
    stage = twist.locator('.fold3d')
    twist.get_by_role('button', name='Next step:', exact=False).click()
    if reduced:
        expect(stage).not_to_have_attribute('data-moving', 'true')
    else:
        expect(stage).to_have_attribute('data-moving', 'true')
        page.clock.run_for(500)
        assert 0 < int(stage.get_attribute('data-fold-angle')) < 54, stage.get_attribute('data-fold-angle')
        page.clock.run_for(1500)
        expect(stage).not_to_have_attribute('data-moving', 'true')
    expect(stage).to_have_attribute('data-fold-angle', '54')


def transport(page, observer=True):
    first = page.locator('[data-psc-animation="fibonacci"]')
    second = page.locator('[data-psc-animation="matrix"]')
    previous = first.get_by_role('button', name='Previous step:', exact=False)
    following = first.get_by_role('button', name='Next step:', exact=False)
    play = first.get_by_role('button', name='Play', exact=True)
    slider = first.get_by_role('slider')
    help_button = first.get_by_role('button', name='Help', exact=True)
    expect(previous).to_be_disabled()
    following.click()
    expect(first).to_have_attribute('data-psc-step', '1')
    slider.focus()
    slider.press('ArrowRight')
    expect(first).to_have_attribute('data-psc-step', '2')
    assert slider.evaluate("el=>getComputedStyle(el).outlineStyle !== 'none' && parseFloat(getComputedStyle(el).outlineWidth) >= 2"), 'keyboard focus indication'
    slider.press('Home')
    expect(first).to_have_attribute('data-psc-step', '0')
    slider.press('End')
    last = slider.get_attribute('max')
    expect(first).to_have_attribute('data-psc-step', last)
    expect(following).to_be_disabled()
    expect(first.get_by_role('button', name='Replay', exact=True)).to_be_visible()
    previous.click()
    expect(first).to_have_attribute('data-psc-step', str(int(last)-1))
    # Start from the penultimate state: autoplay must end at the final state,
    # not wrap or keep scheduling steps. Virtual time avoids wall-clock waits.
    play.click()
    expect(first.get_by_role('button', name='Pause', exact=True)).to_be_visible()
    page.clock.run_for(1600)
    expect(first).to_have_attribute('data-psc-step', last)
    expect(first.get_by_role('button', name='Replay', exact=True)).to_be_visible()
    page.clock.run_for(1800)
    expect(first).to_have_attribute('data-psc-step', last)
    first.get_by_role('button', name='Replay', exact=True).click()
    expect(first).to_have_attribute('data-psc-step', '0')
    first.get_by_role('button', name='Pause', exact=True).click()
    page.clock.run_for(1800)
    expect(first).to_have_attribute('data-psc-step', '0')
    help_button.press('Enter')
    expect(help_button).to_have_attribute('aria-expanded', 'true')
    expect(first.locator('.psc-notes')).to_be_visible()
    expect(first.locator('.psc-notes')).to_contain_text('slider')
    help_button.press('Space')
    expect(first.locator('.psc-notes')).to_be_hidden()
    expect(help_button).to_have_attribute('aria-expanded', 'false')
    # One player at a time, independently of IntersectionObserver. A direct
    # click sets the second player running without scrolling the first away.
    play.click()
    second.get_by_role('button', name='Play', exact=True).evaluate('el=>el.click()')
    expect(first.get_by_role('button', name='Play', exact=True)).to_be_visible()
    expect(second.get_by_role('button', name='Pause', exact=True)).to_be_visible()
    second.get_by_role('button', name='Pause', exact=True).evaluate('el=>el.click()')
    # With the observer enabled, scrolling fully away suspends animation.
    if observer:
        play.click()
        page.locator('#parameter-domains').scroll_into_view_if_needed()
        page.clock.run_for(200)
        expect(first.get_by_role('button', name='Play', exact=True)).to_be_visible()
    visible_bounds(page)


def motion_probe(page, reduced):
    """Authored eigenvector correspondences interpolate only in normal motion.

    Each page starts with its media preference already set. A mid-probe media
    change queues a preference-change event which intentionally pauses the
    player, so it would race an immediate Play click.
    """
    assert page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches") == reduced
    figure = page.locator('[data-psc-animation="eigenvalues"]')
    slider = figure.get_by_role('slider')
    arrow = figure.locator('[data-motion="eigen-coordinate-0"]')
    def set_step(step):
        slider.evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));}", str(step))
    def x2():
        return float(arrow.get_attribute('x2'))
    set_step(0)
    start = x2()
    set_step(1)
    target = x2()
    assert target > start, 'expanding coordinate must grow'
    set_step(0)
    page.clock.pause_at(page.evaluate('Date.now()+1000'))
    figure.get_by_role('button', name='Play', exact=True).evaluate('el=>el.click()')
    page.clock.run_for(1510)
    expect(figure).to_have_attribute('data-psc-step', '1')
    if reduced:
        assert x2() == target, 'reduced motion must jump directly to the exact frame'
    else:
        intermediate = x2()
        assert start <= intermediate < target, (start, intermediate, target)
        page.clock.run_for(400)
        assert x2() == target, (x2(), target)
    figure.get_by_role('button', name='Pause', exact=True).evaluate('el=>el.click()')
    expect(figure.get_by_role('button', name='Play', exact=True)).to_be_visible()
    page.clock.run_for(1800)
    expect(figure).to_have_attribute('data-psc-step', '1')
    assert x2() == target, 'pause must retain the final geometry of the current state'


# CI's Chromium falls back to DejaVu Sans, about 17% wider than the local
# default; measure once in it so a local run catches what CI would. WebGL is
# disabled so the drawn fallback frames of the paper views are measured too.
WIDE_FONT = """
HTMLCanvasElement.prototype.getContext = (get => function (kind, ...rest) {
  return /webgl/.test(kind) ? null : get.call(this, kind, ...rest);
})(HTMLCanvasElement.prototype.getContext);
addEventListener('DOMContentLoaded', () => {
  const style = document.createElement('style');
  style.textContent = '.psc-stage svg, .psc-stage svg text { font-family: "DejaVu Sans", sans-serif !important }';
  document.head.append(style);
});
"""


def wide_font_fit(browser, base, route):
    context = browser.new_context(viewport={'width': 1440, 'height': 900}, reduced_motion='reduce')
    context.add_init_script(WIDE_FONT)
    context.route('**/*', route)
    page = context.new_page()
    for entry in [ENTRY, *OTHERS]:
        page.goto(base + 'expositions/' + entry['id'] + '.html')
        examine_frames(page, figures_of(entry))
    print(f'1440x900 in DejaVu Sans without WebGL: every frame of {len(ENTRIES)} expositions fits', flush=True)
    context.close()


def run():
    assert (DIST / 'expositions/psc.html').is_file(), 'Build the Astro dist first.'
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(DIST)))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = f'http://127.0.0.1:{server.server_port}/'
    denied, errors = [], []

    def route(request):
        if request.request.url.startswith((base, 'data:', 'blob:', 'file:')):
            request.continue_()
        else:
            denied.append(request.request.url)
            request.abort()

    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,
                                         args=['--no-sandbox', '--disable-dev-shm-usage'])
            wide_font_fit(browser, base, route)
            for width, height, observer in [(1440, 900, True), (390, 844, True), (320, 740, False)]:
                context = browser.new_context(viewport={'width': width, 'height': height},
                                              has_touch=width<600, is_mobile=width<600,
                                              reduced_motion='reduce')
                if not observer:
                    context.add_init_script('window.IntersectionObserver=undefined')
                context.route('**/*', route)
                page = context.new_page()
                page.on('pageerror', lambda e: errors.append(str(e)))
                page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' and 'PSC animation unavailable' in msg.text else None)
                page.clock.install()
                page.goto(base + 'expositions/psc.html')
                expect(page.locator('.exposition-topic')).to_have_count(len(ENTRY["topics"]))
                examine_frames(page)
                controls_contrast(page)
                source_links(page)
                transport(page, observer)
                # Touch and keyboard both operate the same scene state, rather
                # than relying on hover-only reveal or pointer drag handlers.
                if width < 600:
                    first = page.locator('[data-psc-animation="fibonacci"]')
                    first.get_by_role('button', name='Next step:', exact=False).tap()
                    expect(first).to_have_attribute('data-psc-step', '1')
                for other in OTHERS:
                    page.goto(base + 'expositions/' + other['id'] + '.html')
                    expect(page.locator('.exposition-topic')).to_have_count(len(other['topics']))
                    examine_frames(page, figures_of(other))
                    if PAPER <= figures_of(other):
                        paper_view(page)
                    controls_contrast(page)
                    source_links(page, other)
                print(f'{width}x{height}: all {len(FIGURES)} PSC figures and {sum(len(figures_of(o)) for o in OTHERS)} others, every frame, controls, source anchors, contrast and fit; {len(PAPER)} paper views at every step; observer={observer}', flush=True)
                context.close()
            context = browser.new_context(java_script_enabled=False, viewport={'width': 320, 'height': 740})
            context.route('**/*', route)
            page = context.new_page()
            page.goto(base + 'expositions/psc.html')
            expect(page.locator('figure[data-psc-animation]')).to_have_count(len(FIGURES))
            expect(page.locator('.psc-player')).to_have_count(0)
            for f in page.locator('figure[data-psc-animation]').all():
                expect(f.locator('.psc-static')).to_be_visible()
                expect(f.locator('figcaption')).to_be_visible()
            source_links(page)
            page.locator('#substitution summary').click()
            expect(page.locator('#substitution details p')).to_contain_text('abaababaabaab')
            visible_bounds(page)
            for other in OTHERS:
                page.goto(base + 'expositions/' + other['id'] + '.html')
                expect(page.locator('figure[data-psc-animation]')).to_have_count(len(figures_of(other)))
                for f in page.locator('figure[data-psc-animation]').all():
                    expect(f.locator('.psc-static')).to_be_visible()
                source_links(page, other)
                visible_bounds(page)
            context.close()
            # The player is a classic, local script; file:// remains usable.
            for preference in ('no-preference', 'reduce'):
                context = browser.new_context(viewport={'width': 390, 'height': 844}, reduced_motion=preference)
                context.add_init_script('window.IntersectionObserver=undefined')
                context.route('**/*', route)
                page = context.new_page()
                page.on('pageerror', lambda e: errors.append(str(e)))
                page.clock.install()
                page.goto((DIST / 'expositions/psc.html').as_uri())
                expect(page.locator('figure[data-psc-ready="true"]')).to_have_count(len(FIGURES))
                page.locator('[data-psc-animation="fibonacci"]').get_by_role('button', name='Next step:', exact=False).click()
                expect(page.locator('[data-psc-animation="fibonacci"]')).to_have_attribute('data-psc-step', '1')
                motion_probe(page, reduced=preference == 'reduce')
                # The paper view is a classic local script too, mounted from file://.
                page.goto((DIST / 'expositions/fujimoto.html').as_uri())
                paper_motion(page, reduced=preference == 'reduce')
                context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=3)
    assert not denied, denied
    assert not errors, errors
    print('All exposition browser acceptance checks passed: authored morph, paper view (WebGL), reduced motion, no observer, touch, keyboard, no JS, file://, no external requests or JS errors.')


if __name__ == '__main__':
    run()
