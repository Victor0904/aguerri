import os, sys, json
from playwright.sync_api import sync_playwright
ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.dirname(os.path.dirname(ICI)); CAP = os.path.join(ICI, 'captures')
FAUX = open(os.path.join(RACINE, 'tests', 'faux_claude.js'), encoding='utf-8').read()
def ouvrir(pw, w=390, h=844, faux=True, init=""):
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
    ctx = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=True, is_mobile=True)
    page = ctx.new_page(); err = []
    page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: err.append('EXC ' + str(e)))
    if init: page.add_init_script(init)
    if faux: page.add_init_script(FAUX)
    page.goto('file://' + os.path.join(RACINE, 'dist', 'index.html'))
    return nav, page, err
def cap(page, nom): page.screenshot(path=os.path.join(CAP, nom + '.png'))
def txt(page, n=900):
    return page.evaluate("document.body.innerText").replace('\n',' | ')[:n]
MESURE = """() => { const out=[]; document.querySelectorAll('button,a,[onclick],.btn,input,select,[role=button]').forEach(e=>{const r=e.getBoundingClientRect(); if(r.width<1||r.height<1) return; const cs=getComputedStyle(e); if(cs.visibility==='hidden'||cs.display==='none') return; out.push({t:(e.innerText||e.value||e.className||'').trim().slice(0,24), w:Math.round(r.width), h:Math.round(r.height), y:Math.round(r.y+r.height), fs:cs.fontSize}); }); return out; }"""
def petites(page, seuil=44):
    return [x for x in page.evaluate(MESURE) if x['h']<seuil or x['w']<seuil]
