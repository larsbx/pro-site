"""Local real-WebAuthn verification with Chromium's virtual authenticator."""
import os, tempfile, subprocess, time, pathlib, socket, urllib.request
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as tmp:
    root=pathlib.Path(tmp); site=root/'site';site.mkdir()
    (site/'index.html').write_text('<!doctype html><html><body><h1>Original</h1><div><p>Evidence</p></div></body></html>')
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
    origin=f'http://localhost:{port}'
    env={**os.environ,'OWNER_ORIGIN':origin,'OWNER_SITE_DIR':str(site),'OWNER_DATA_DIR':str(root/'state'),'OWNER_ENROLLMENT_SECRET':'a'*32,'OWNER_TERMINAL_URL':'https://workspace.example/terminal','PORT':str(port)}
    proc=subprocess.Popen(['node','server.mjs'],cwd=ROOT,env=env)
    try:
        for _ in range(50):
            try:
                urllib.request.urlopen(origin+'/api/status',timeout=.5).close();break
            except Exception:time.sleep(.1)
        else:raise AssertionError('server not ready')
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True,executable_path=os.getenv("CHROMIUM_EXECUTABLE") or None)
            page=browser.new_page()
            cdp=page.context.new_cdp_session(page)
            cdp.send('WebAuthn.enable')
            cdp.send('WebAuthn.addVirtualAuthenticator',{'options':{'protocol':'ctap2','transport':'internal','hasResidentKey':True,'hasUserVerification':True,'isUserVerified':True,'automaticPresenceSimulation':True}})
            page.goto(origin+'/owner/')
            page.locator('#secret').fill('a'*32)
            page.get_by_role('button',name='Register passkey').click()
            page.locator('#studio').wait_for(state='visible')
            frame=page.frame_locator('#page')
            frame.get_by_role('heading',name='Original').wait_for()
            page.locator('#select').click()
            frame.get_by_role('heading',name='Original').click()
            page.locator('#text').fill('Private overlay')
            page.get_by_role('button',name='Save revision').click()
            frame.get_by_role('heading',name='Private overlay').wait_for()
            assert (site/'index.html').read_text().find('Private overlay')==-1
            assert page.locator('#terminal').get_attribute('href')=='https://workspace.example/terminal'
            page.get_by_role('button',name='Sign out').click()
            page.get_by_role('button',name='Sign in with passkey').click()
            page.locator('#studio').wait_for(state='visible')
            frame.get_by_role('heading',name='Private overlay').wait_for()
            browser.close()
        print('Real WebAuthn virtual-authenticator enrollment, login, overlay persistence and handoff link verified.')
    finally:
        proc.terminate();proc.wait(timeout=5)
