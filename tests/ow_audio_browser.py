"""Real-browser checks of gesture-only audio and ordinary home navigation."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import os,threading
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')))
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    base=f'http://127.0.0.1:{server.server_port}/'
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
            for w,h in [(1440,900),(390,844),(320,740)]:
                ctx=browser.new_context(viewport={'width':w,'height':h},has_touch=w<500)
                # Capture observations on native Audio; do not replace playback.
                ctx.add_init_script("""(() => {
                    const NativeAudio=window.Audio;
                    window.owStarts=0;window.owEnds=0;
                    window.Audio=function(src){
                      const a=new NativeAudio(src);
                      if(src.endsWith('/ow.mp3')||src.startsWith('data:audio/mpeg')){
                        window.owMedia=a;
                        a.addEventListener('playing',()=>window.owStarts++);
                        a.addEventListener('ended',()=>{window.owEnds++;sessionStorage.setItem('owEnded','yes')});
                      }
                      return a;
                    };
                })()""")
                page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
                page.goto(base);brand=page.locator('.site-header .brand')
                page.wait_for_function('window.owMedia && owMedia.readyState>=2')
                assert page.evaluate('owStarts')==0
                expect(brand).to_be_visible()
                (page.locator(".brand-mark").tap() if w<500 else page.locator(".brand-mark").click());page.wait_for_function('owStarts===1 && owEnds===1')
                brand.focus();page.keyboard.press('Enter');page.wait_for_function('owStarts===2 && owEnds===2')
                assert page.url==base+'#top'
                page.goto(base+'records/11.11.html');page.evaluate("sessionStorage.removeItem('owEnded')")
                page.locator('.site-header .brand').click()
                page.wait_for_url(base+'index.html')
                assert page.evaluate("sessionStorage.getItem('owEnded')")=='yes'
                # A denied playback must not block navigation.
                page.goto(base+'records/11.11.html')
                page.evaluate("() => { owMedia.play=()=>Promise.reject(new Error('blocked')); }")
                page.locator('.brand-mark').click();page.wait_for_url(base+'index.html')
                assert not errors,errors
                ctx.close();print(f'{w}×{h}: native audio on click/Enter, repeated playback; cross-page and failure navigation',flush=True)
            browser.close()
    finally:server.shutdown();server.server_close();thread.join(timeout=3)
if __name__=='__main__':main()
