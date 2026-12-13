"""Offline interaction and snapshot coverage acceptance."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def main():
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE"),args=['--no-sandbox'])
        for width in (1280,390):
            page=browser.new_page(viewport={'width':width,'height':900}, offline=True)
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto((ROOT/'review/mandelbrot-ray-atlas-preview.html').as_uri())
            c=page.locator('.structure-certs')
            c.wait_for()
            assert c.locator('img').evaluate('(i)=>i.complete && i.naturalWidth>0')
            assert c.locator('select').nth(1).locator('option').count()==48
            c.locator('select').first.focus()
            page.keyboard.press('ArrowDown')
            assert c.locator('select').first.input_value()=='finite'
            assert c.locator('select').nth(1).locator('option').count()==12
            c.get_by_role('button',name='Inspect archived component row').click()
            assert page.get_by_label('Inspect source row',exact=True).input_value()=='c:4'
            c.get_by_text('Exact finite payload',exact=True).click()
            assert c.locator('pre').first.is_visible()
            c.locator('select').first.select_option('class')
            assert c.locator('select').nth(1).locator('option').count()==18
            c.locator('select').first.select_option('pending')
            assert c.locator('select').nth(1).locator('option').count()==18
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            assert not errors,errors
            print('PASS offline certificate inspector',width)
            page.close()
        browser.close()
if __name__=='__main__': main()
