"""Cas limites de l'écran tour : victoire avec butin, rang insuffisant, énergie vide, sommeil, tour sans fin."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fumee
from fumee import creer, CAP
from playwright.sync_api import sync_playwright
def run(pw, nom, js, h=844, w=390, agir=None):
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
    page = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1.5, has_touch=True, is_mobile=True).new_page(); err = []
    page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: err.append('EXCEPTION ' + str(e)))
    page.goto('file://' + os.path.join(fumee.RACINE, 'dist', 'index.html')); creer(page)
    page.evaluate(js); page.evaluate("window.AG.aller('tour', null, {racine: true})"); page.wait_for_timeout(300)
    if agir: agir(page)
    page.wait_for_timeout(400); page.screenshot(path=os.path.join(CAP, 'to2_%s.png' % nom))
    print(nom, [x for x in err if 'favicon' not in x]); nav.close()
def combattre(page): page.locator('button', has_text='Combattre').first.tap()
def passer(page):
    combattre(page); page.wait_for_timeout(800); page.locator('button', has_text='Passer').first.tap(); page.wait_for_timeout(1200)
def suite(page):
    passer(page); page.screenshot(path=os.path.join(CAP, 'to2_fin_panneau.png'))
    b = page.locator('button', has_text='Étage suivant')
    if b.count(): b.first.tap(); page.wait_for_timeout(400); page.screenshot(path=os.path.join(CAP, 'to2_suivant.png'))
with sync_playwright() as pw:
    # victoire facile avec butin : joueur très fort au premier étage de la tour sans fin
    fort = "(() => { const p = AG.perso(); p.rang = 8; p.tour.max = 9; AG.STATS.forEach(s => p.stats[s] = 400); p.energie = 100; AG.sauver(); })()"
    run(pw, 'victoire_boss', fort, agir=suite)
    run(pw, 'defaite', "(() => { const p = AG.perso(); p.tour.max = 4; AG.sauver(); })()", agir=passer)
    run(pw, 'rang', "(() => { const p = AG.perso(); p.tour.max = 10; AG.sauver(); })()", agir=combattre)
    run(pw, 'rang_toast', "(() => { const p = AG.perso(); p.tour.max = 10; AG.sauver(); })()", h=640, w=360)
    run(pw, 'energie', "(() => { const p = AG.perso(); p.energie = 2; AG.sauver(); })()", agir=combattre)
    run(pw, 'sommeil', "(() => { const p = AG.perso(); AG.regles.coucher(p, 4); })()", agir=combattre)
    run(pw, 'sans_fin', "(() => { const p = AG.perso(); p.rang = 8; p.tour.max = 119; AG.sauver(); })()", h=640, w=360)
