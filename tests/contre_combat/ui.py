"""Aide commune pour les essais d'interface (contre-visite)."""
import os, sys, json, time
from playwright.sync_api import sync_playwright
ICI = os.path.dirname(os.path.abspath(__file__)); TESTS = os.path.dirname(ICI); RACINE = os.path.dirname(TESTS)
CAP = os.path.join(ICI, 'captures'); os.makedirs(CAP, exist_ok=True)
URL = 'file://' + os.path.join(RACINE, 'dist', 'index.html')
def ouvrir(pw, h=844, cpu=1, scale=1):
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
    ctx = nav.new_context(viewport={'width': 390, 'height': h}, device_scale_factor=scale, has_touch=True, is_mobile=True)
    page = ctx.new_page(); err = []
    page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: err.append('EXCEPTION ' + str(e)))
    page.set_default_timeout(20000)
    if cpu and cpu > 1:
        cdp = ctx.new_cdp_session(page); cdp.send('Emulation.setCPUThrottlingRate', {'rate': cpu})
    page.goto(URL)
    return nav, ctx, page, err
def creer(page, nom='Ysolde', race='humain', sexe='f', cls='guerrier'):
    page.wait_for_selector('text=Créer mon personnage', timeout=15000)
    page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom')
    page.evaluate("""(o) => { const AG = window.AG; if (!AG.etat) AG.etat = AG.nouvelEtat(); AG.regles.creerPerso(o); AG.sauver(); AG.aller('chambre', null, {racine: true}); }""", {'nom': nom, 'race': race, 'sexe': sexe, 'cls': cls})
    page.wait_for_timeout(300)
def snap(page, nom):
    p = os.path.join(CAP, nom + '.png'); page.screenshot(path=p); return p
def utiles(err): return [e for e in err if 'favicon' not in e and 'font' not in e.lower()]
