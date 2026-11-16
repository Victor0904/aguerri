"""Essai de ecrans_combat.js : python3 tests/combat_ui.py  -> captures dans tests/captures/cb_*.png"""
import os, sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fumee import ouvrir, creer, CAP

def snap(page, nom): page.screenshot(path=os.path.join(CAP, 'cb_%s.png' % nom))

JOUER_ETAGE = """() => { const AG = window.AG, p = AG.perso(), e = AG.tour.etage(1); window.__fin = 0;
  AG.combatUI.jouer({ titre: 'Tour, étage 1', a: AG.regles.combattant(p), b: e.combattant, spriteA: AG.sprite(p), spriteB: e.sprite, teinteB: e.teinte, decor: 'combat', graine: 777,
    surFin: (res) => { window.__fin++; return { lignes: [AG.el('span', {text: 'Or gagné : 26'})], actions: [{ texte: 'Retour à la tour', surClic: () => AG.retour() }] }; } }); }"""

def ouvrir_plus(page, cible='Revoir le combat'):
    if not page.locator('button:visible', has_text=cible).count():
        page.locator('.pl-bouton:visible').first.tap(); page.wait_for_timeout(300)

def parcours(pw, h, tag, rang=None, cls='guerrier'):
    nav, page, err = ouvrir(pw, h=h)
    page.set_viewport_size({'width': 390 if h == 844 else 360, 'height': h})
    creer(page, cls=cls)
    if rang is not None:
        page.evaluate("(r) => { const p = window.AG.perso(); p.rang = r; p.tour.max = 45; p.comps.equipees = window.AG.regles.configDefaut(p); window.AG.sauver(); }", rang)
    page.evaluate("() => window.AG.aller('competences')"); page.wait_for_timeout(400)
    snap(page, tag + '_comp1')
    page.evaluate("() => document.querySelector('#vue').scrollTo(0, 560)"); page.wait_for_timeout(200); snap(page, tag + '_comp2')
    page.evaluate("() => document.querySelector('#vue').scrollTo(0, 1500)"); page.wait_for_timeout(200); snap(page, tag + '_comp3')
    page.evaluate("() => document.querySelector('#vue').scrollTo(0, 0)")
    # passer la 2e compétence en Timer, régler
    page.locator('.cp-slot').nth(1).tap(); page.wait_for_timeout(200)
    page.locator('.cp-seg button', has_text='Timer').tap(); page.wait_for_timeout(300)
    for _ in range(3): page.locator('.cp-pas').nth(1).tap()
    for _ in range(2): page.locator('.cp-pas').nth(2).tap()
    page.wait_for_timeout(200); snap(page, tag + '_timer')
    # la sauvegarde a bien pris
    print(tag, 'comps', page.evaluate("() => JSON.stringify(window.AG.perso().comps.equipees)"))
    # défense
    page.locator('.onglets button', has_text='Défense').tap(); page.wait_for_timeout(300); snap(page, tag + '_def0')
    page.locator('button', has_text='Créer un réglage de défense').tap(); page.wait_for_timeout(300); snap(page, tag + '_def1')
    page.locator('.onglets button', has_text='Attaque').tap(); page.wait_for_timeout(300)
    # mannequin
    page.locator('button', has_text='Essayer sur le mannequin').tap(); page.wait_for_timeout(2500); snap(page, tag + '_mann1')
    page.locator('.cb-haut button').first.tap(); page.wait_for_timeout(2500); snap(page, tag + '_mann2')
    page.locator('.cb-haut button', has_text='Passer').tap(); page.wait_for_timeout(600); snap(page, tag + '_mann_fin')
    page.locator('button', has_text='Continuer').tap(); page.wait_for_timeout(400)
    print(tag, 'écran après mannequin :', page.evaluate("() => window.AG.ecranCourant()"))
    # vrai combat
    page.evaluate("() => { const p = window.AG.perso(); window.AG.STATS.forEach(s => p.stats[s] = 22); }")
    page.evaluate(JOUER_ETAGE); page.wait_for_timeout(1500); snap(page, tag + '_cb1')
    page.wait_for_timeout(2500); snap(page, tag + '_cb2')
    page.locator('.cb-haut button').first.tap(); page.wait_for_selector('.cb-fin', timeout=60000); page.wait_for_timeout(400); snap(page, tag + '_cb_fin')
    print(tag, 'surFin appels après fin naturelle :', page.evaluate("() => window.__fin"))
    ouvrir_plus(page)
    page.locator('button', has_text='Revoir le combat').tap(); page.wait_for_timeout(1200); snap(page, tag + '_revoir')
    page.locator('.cb-haut button', has_text='Passer').tap(); page.wait_for_timeout(500)
    print(tag, 'surFin appels après revoir+passer :', page.evaluate("() => window.__fin"))
    ouvrir_plus(page, 'Journal complet')
    page.locator('button', has_text='Journal complet').tap(); page.wait_for_timeout(400); snap(page, tag + '_journal')
    page.locator('.voile button', has_text='Fermer').tap(); page.wait_for_timeout(200)
    page.locator('button', has_text='Retour à la tour').tap(); page.wait_for_timeout(300)
    print(tag, 'erreurs', [x for x in err if 'favicon' not in x and 'fonts.g' not in x and 'ERR_' not in x])
    nav.close()

if __name__ == '__main__':
    with sync_playwright() as pw:
        parcours(pw, 844, 'm')
        parcours(pw, 640, 's')
        parcours(pw, 844, 'S', rang=4, cls='paladin')
