import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'finition'))
from playwright.sync_api import sync_playwright
ICI = os.path.dirname(os.path.abspath(__file__)); CAP = os.path.join(ICI, 'captures'); os.makedirs(CAP, exist_ok=True)
RACINE = os.path.dirname(os.path.dirname(ICI))
FAUX = open(os.path.join(RACINE, 'tests', 'faux_claude.js'), encoding='utf-8').read()
def ouvrir(pw, w, h, init=''):
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
    ctx = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=True, is_mobile=True)
    page = ctx.new_page(); err = []
    page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: err.append('EXC ' + str(e)))
    page.add_init_script('window.__fauxUid="u_moi";'); page.add_init_script(FAUX)
    if init: page.add_init_script(init)
    page.goto('file://' + os.path.join(RACINE, 'dist', 'index.html'))
    return nav, page, err
def cap(page, nom): page.screenshot(path=os.path.join(CAP, nom + '.png'))
def texte(page): return page.evaluate("document.querySelector('#app').innerText.replace(/\\n+/g,' | ')")
def visibles(page): return page.evaluate("""[...document.querySelectorAll('#app button, #app a')].filter(b=>b.checkVisibility&&b.checkVisibility()&&b.getBoundingClientRect().width>0).map(b=>b.innerText.trim().replace(/\\n/g,' ').slice(0,30)).filter(x=>x)""")
