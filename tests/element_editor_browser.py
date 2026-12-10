"""Hosted derivative owner controls, persistence, restore and reader presentation."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import os,threading
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist/client')))
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    base=f'http://127.0.0.1:{server.server_port}/'
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
            for w,h in [(1440,900),(390,844),(320,740)]:
                rows={};owner=True;errors=[];ctx=browser.new_context(viewport={'width':w,'height':h},has_touch=w<500)
                def route(r):
                    if r.request.url.startswith(base+'api/elements'):
                        if r.request.method=='GET':r.fulfill(json={'owner':owner,'edits':list(rows.values())})
                        else:
                            d=r.request.post_data_json;row={'id':d['id'],'baseline':d['baseline'],'revision':d['revision']+1,'changes':d['changes']};rows[d['id']]=row
                            r.fulfill(json={'edit':row})
                    elif r.request.url.startswith(base+'api/blog'):r.fulfill(json={'owner':owner,'entries':[]})
                    elif r.request.url.startswith((base,'data:','blob:','file:')):r.continue_()
                    else:r.abort()
                ctx.route('**/*',route);page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
                page.goto(base+'index.html');toggle=page.get_by_role('button',name='Edit site',exact=True);expect(toggle).to_be_visible();toggle.click()
                brand=page.locator('.brand strong');old=brand.inner_text()
                assert brand.get_attribute('data-ow-element')
                (brand.tap() if w<500 else brand.hover());pencil=page.get_by_role('button',name='Edit selected element');expect(pencil).to_be_visible();(pencil.tap() if w<500 else pencil.click())
                dialog=page.get_by_role('dialog',name='Edit element');expect(dialog).to_be_visible()
                dialog.get_by_label('Text segment 1').fill('Workspace edited <literal>')
                dialog.get_by_role('button',name='Save changes').click();expect(brand).to_have_text('Workspace edited <literal>')
                page.reload();expect(brand).to_have_text('Workspace edited <literal>');owner=False
                page.reload();expect(brand).to_have_text('Workspace edited <literal>');expect(toggle).not_to_be_visible()
                owner=True;page.reload();expect(toggle).to_be_visible();toggle.click();(brand.tap() if w<500 else brand.hover());(pencil.tap() if w<500 else pencil.click())
                dialog.get_by_role('button',name='Restore original').click();expect(brand).to_have_text(old)
                page.reload();expect(toggle).to_be_visible();toggle.click()
                link=page.locator('.header-links a').first;href=link.get_attribute('href')
                (link.tap() if w<500 else link.hover());(pencil.tap() if w<500 else pencil.click());expect(dialog.get_by_label('Link destination')).to_be_visible(timeout=3000);dialog.get_by_label('Link destination').fill('/index.html#lab')
                dialog.get_by_role('button',name='Save changes').click();expect(link).to_have_attribute('href','/index.html#lab')
                page.reload();expect(link).to_have_attribute('href','/index.html#lab');expect(toggle).to_be_visible();toggle.click()
                if w<500:link.tap()
                else:link.hover()
                (pencil.tap() if w<500 else pencil.click());dialog.get_by_role('button',name='Restore original').click();expect(link).to_have_attribute('href',href)
                image=page.locator('img[data-ow-fields*="src"]:visible').first
                if image.count():
                    source=image.get_attribute('src');(image.tap() if w<500 else image.hover());(pencil.tap() if w<500 else pencil.click())
                    dialog.get_by_label('Image URL').fill('/assets/favicon.svg')
                    dialog.get_by_role('button',name='Save changes').click();expect(image).to_have_attribute('src','/assets/favicon.svg')
                    if w<500:image.tap()
                    else:image.hover()
                    (pencil.tap() if w<500 else pencil.click());dialog.get_by_role('button',name='Restore original').click();expect(image).to_have_attribute('src',source)
                # Actual proof markup is protected and may receive only an annotation.
                page.goto(base+'records/11.11.html');expect(toggle).to_be_visible();toggle.click()
                proof=page.locator('[data-theorem-statement][data-ow-protected]:visible').first
                assert proof.count()>0 and proof.get_attribute('data-ow-fields')=='annotation'
                proof.scroll_into_view_if_needed()
                # Select a protected visible descendant or container, not source internals.
                protected=proof.locator('h3[data-ow-protected]:visible,h4[data-ow-protected]:visible').first
                if protected.count()==0: protected=proof
                protected.click();expect(pencil).to_be_visible();(pencil.tap() if w<500 else pencil.click())
                expect(dialog).to_contain_text('without altering its evidence or program')
                expect(dialog.get_by_label('Text segment 1')).to_have_count(0)
                dialog.get_by_label('Owner note (optional)').fill('Review note');dialog.get_by_role('button',name='Save changes').click()
                expect(dialog).not_to_be_visible();assert not errors,errors
                ctx.close();print(f'{w}x{h}: owner edit, reader overlay, reload, restore, protected annotation',flush=True)
            browser.close()
    finally:server.shutdown();server.server_close();thread.join(timeout=3)
if __name__=='__main__':main()
