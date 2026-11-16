import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from fumee import ouvrir, creer, CAP
def t(page, texte, attente=600):
    loc = page.locator('button:visible', has_text=texte)
    if not loc.count(): print('   !! introuvable :', texte); return False
    loc.first.tap(); page.wait_for_timeout(attente); return True
with sync_playwright() as pw:
    nav, page, err = ouvrir(pw); creer(page)
    page.evaluate("AG.STATS.forEach(s => AG.perso().stats[s] = 9); AG.sauver(); AG.aller('tour', null, {racine: true})"); page.wait_for_timeout(400)
    t(page, 'Combattre', 2500); page.screenshot(path=os.path.join(CAP, 'fa_combat.png')); t(page, 'Passer', 1000)
    page.screenshot(path=os.path.join(CAP, 'fa_fin.png'))
    print('panneau :', [b.inner_text() for b in page.locator('.cb-fin button:visible').all()])
    t(page, 'Analyser le combat', 800); print('écran', page.evaluate('AG.ecranCourant()')); page.screenshot(path=os.path.join(CAP, 'fa_analyse.png'))
    for o in ['Dégâts', 'Compétences', 'Défense', 'Chronologie', 'Résumé']: t(page, o, 300)
    page.locator('button.retour, .entete button').first.tap(); page.wait_for_timeout(900)
    print('retour → écran', page.evaluate('AG.ecranCourant()'), '| panneau visible', page.locator('.cb-fin:visible').count(), '| boutons', [b.inner_text() for b in page.locator('button:visible').all()][:8])
    page.screenshot(path=os.path.join(CAP, 'fa_retour.png'))
    av = page.evaluate('({or: AG.etat.or, max: AG.perso().tour.max, e: AG.perso().energie})')
    t(page, 'Retour à la tour') or t(page, 'Étage suivant') or t(page, 'Continuer')
    print('après :', av, page.evaluate('({or: AG.etat.or, max: AG.perso().tour.max, e: AG.perso().energie, ecran: AG.ecranCourant()})'))
    print('erreurs', err); nav.close()
