import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from fumee import CAP, RACINE
FAUX = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'faux_claude.js'), encoding='utf-8').read()
with sync_playwright() as pw:
    for (w, h, faux) in [(390, 844, False), (390, 600, True), (360, 520, True)]:
        nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1.5, has_touch=True, is_mobile=True)
        page = ctx.new_page(); err = []
        page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None); page.on('pageerror', lambda e: err.append('EXC ' + str(e)))
        if faux: page.add_init_script(FAUX)
        page.goto('file://' + os.path.join(RACINE, 'dist', 'index.html')); page.wait_for_selector('text=Créer mon personnage', timeout=15000)
        page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom'); page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(CAP, 'crea_%dx%d.png' % (w, h)))
        b = page.locator('button', has_text='Créer le personnage'); bb = b.bounding_box()
        sc = page.evaluate("(() => { const v = document.querySelector('.ecran'); return {sh: v.scrollHeight, ch: v.clientHeight, oy: getComputedStyle(v).overflowY, app: document.getElementById('app').clientHeight, ih: innerHeight}; })()")
        print(w, h, 'bouton', bb and {k: round(v) for k, v in bb.items()}, 'défilement', sc)
        page.fill('#nom', 'Ysolde'); page.locator('button', has_text='Elfe').first.tap(); page.wait_for_timeout(200)
        b = page.locator('button', has_text='Créer le personnage'); b.scroll_into_view_if_needed(); page.wait_for_timeout(200); b.tap(); page.wait_for_timeout(800)
        print('   →', page.evaluate('AG.ecranCourant()'), page.evaluate('AG.perso() && AG.perso().nom + " " + AG.perso().race'), 'erreurs', err)
        # deuxième personnage depuis l'écran des personnages
        page.evaluate("AG.aller('persos')"); page.wait_for_timeout(300); page.screenshot(path=os.path.join(CAP, 'crea_persos_%dx%d.png' % (w, h)))
        print('   boutons persos :', [x.inner_text() for x in page.locator('button:visible').all()])
        nav.close()
