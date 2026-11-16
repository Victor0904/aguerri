"""Vérifie la sauvegarde en ligne avec un faux environnement d'artefact : création, écriture, restauration sur un « autre appareil »."""
import os, json
from playwright.sync_api import sync_playwright
ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.dirname(ICI)
FAUX = open(os.path.join(ICI, 'faux_claude.js'), encoding='utf-8').read()
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
    ctx = nav.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    page = ctx.new_page(); err = []
    page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None); page.on('pageerror', lambda e: err.append('EXC ' + str(e)))
    page.add_init_script(FAUX)
    url = 'file://' + os.path.join(RACINE, 'dist', 'index.html')
    page.goto(url); page.wait_for_selector('text=Créer mon personnage', timeout=15000)
    print('1. nuage après démarrage :', page.evaluate('AG.store.nuage'), '| uid', page.evaluate('AG.store.uid'))
    page.tap('text=Créer mon personnage'); page.fill('#nom', 'Ysolde'); page.tap('text=Créer le personnage'); page.wait_for_timeout(2500)
    db = page.evaluate('JSON.parse(localStorage.getItem("__fauxdb") || "{}")')
    cle = [k for k in db if k.endswith('/sauvegarde')]
    print('2. document en ligne :', cle, '| persos :', [p['nom'] for p in db[cle[0]]['etat']['persos']] if cle else None)
    page.evaluate('AG.etat.or = 777; AG.sauver()'); page.wait_for_timeout(2500)
    print('3. or en ligne après modification :', page.evaluate('JSON.parse(localStorage.getItem("__fauxdb"))["%s"].etat.or' % cle[0]), '| écritures :', page.evaluate('window.__fauxEcritures'))
    page.evaluate('localStorage.removeItem("aguerri.sauvegarde.v1")'); page.reload(); page.wait_for_timeout(1500)
    print('4. autre appareil (copie locale effacée) : écran', page.evaluate('AG.ecranCourant()'), '| perso', page.evaluate('AG.perso() && AG.perso().nom'), '| or', page.evaluate('AG.etat.or'))
    page.evaluate('var s = JSON.parse(localStorage.getItem("aguerri.sauvegarde.v1")); s.or = 5; s.maj = 1; localStorage.setItem("aguerri.sauvegarde.v1", JSON.stringify(s))'); page.reload(); page.wait_for_timeout(1500)
    print('5. copie locale plus ancienne que la sauvegarde en ligne : or', page.evaluate('AG.etat.or'))
    print('erreurs', [e for e in err if 'favicon' not in e])
    nav.close()
