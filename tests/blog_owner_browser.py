"""Browser behavior with controlled owner/reader API responses; no production writes."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import json,os,threading
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')))
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    base=f'http://127.0.0.1:{server.server_port}/'
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
            for w,h in [(1440,900),(390,844),(320,740)]:
                entries=[];owner=True;errors=[];posts=[]
                ctx=browser.new_context(viewport={'width':w,'height':h})
                def route(r):
                    if r.request.url==base+'api/blog':
                        if r.request.method=='GET':
                            r.fulfill(json={'owner':owner,'entries':entries})
                        elif owner:
                            item=r.request.post_data_json;posts.append(item)
                            item={**item,'revision':item['revision']+1,'created_at':'2026-12-10T00:00:00Z'}
                            entries[:]=[e for e in entries if e['id']!=item['id']]+[item]
                            r.fulfill(json={'entry':item})
                        else:r.fulfill(status=403,json={'error':'Owner sign-in required'})
                    elif r.request.url.startswith((base,'data:','blob:','file:')):r.continue_()
                    else:r.abort()
                ctx.route('**/*',route)
                page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto(base+'records/11.11.html')
                page.locator('[data-journal-open="11.11"]').click()
                dialog=page.locator('#ow-journal-dialog');expect(dialog).to_contain_text('Owner authenticated')
                dialog.get_by_role('button',name='New draft').click()
                dialog.locator('select[name=kind]').select_option('post')
                dialog.locator('input[name=title]').fill('Browser test')
                dialog.locator('textarea[name=body]').fill('Owner publication')
                dialog.get_by_role('button',name='Save local draft').click()
                dialog.get_by_role('button',name='Edit',exact=True).click()
                dialog.get_by_role('button',name='Publish',exact=True).click()
                expect(dialog).to_contain_text('Published.')
                expect(dialog).not_to_contain_text('Device-local draft')
                dialog.get_by_role('button',name='Edit published entry').click()
                dialog.locator('textarea[name=body]').fill('Edited publication')
                dialog.get_by_role('button',name='Publish changes').click()
                expect(dialog).to_contain_text('Edited publication')
                assert len(posts)==2 and posts[1]['revision']==1
                page.reload();page.locator('[data-journal-open="11.11"]').click()
                expect(dialog).to_contain_text('Edited publication')
                owner=False
                page.reload();page.locator('[data-journal-open="11.11"]').click()
                expect(dialog).to_contain_text('Read-only blog')
                expect(dialog.get_by_role('button',name='Edit published entry')).to_have_count(0)
                dialog.get_by_role('button',name='New draft').click()
                expect(dialog.get_by_role('button',name='Publish',exact=True)).not_to_be_visible()
                assert len(posts)==2 and not errors,errors
                ctx.close();print(f'{w}x{h}: owner draft/publish/edit/read, reader denial UI',flush=True)
            browser.close()
    finally:server.shutdown();server.server_close();thread.join(timeout=3)
if __name__=='__main__':main()
