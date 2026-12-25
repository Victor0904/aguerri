"""Confort : python3 tests/confort_ui.py [largeur] [hauteur]   (node outils/construire.js d'abord)
Équipement en silhouette et « Équiper au mieux », vitesse de combat retenue, enchaînement des étages."""
import os, sys
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(ICI, 'finition'))
W = int(sys.argv[1]) if len(sys.argv) > 1 else 390; H = int(sys.argv[2]) if len(sys.argv) > 2 else 844; sys.argv = ['x']
import lib
from playwright.sync_api import sync_playwright
echecs = 0
def ok(nom, cond, detail=''):
    global echecs
    if not cond: echecs += 1
    print(('ok     ' if cond else 'ÉCHEC  ') + nom + ('' if cond else '  ' + str(detail)))
with sync_playwright() as pw:
    nav, page, err = lib.ouvrir(pw, W, H)
    page.wait_for_selector('text=Créer mon personnage', timeout=15000)
    page.evaluate(lib.CREER); page.evaluate(lib.RANG_S); page.wait_for_timeout(200)
    def deborde(e): d = page.evaluate("()=>document.documentElement.scrollWidth - innerWidth"); ok(e + ' : pas de débordement', d <= 0, d)
    def puissance(): return page.evaluate("()=>AG.regles.puissance(AG.perso())")
    lib.aller(page, 'equipement'); page.wait_for_timeout(200); deborde('équipement')
    ok('sept emplacements autour du personnage', page.locator('.ob-cel').count() == 7)
    ok('flèches : le coffre contient mieux', page.locator('.ob-cel .m').count() > 0)
    av = puissance(); n = page.evaluate("()=>AG.etat.coffre.length + Object.values(AG.perso().equip).filter(Boolean).length")
    page.locator('button', has_text='Équiper au mieux').click(); page.wait_for_timeout(300)
    ok('la puissance monte', puissance() > av, [av, puissance()]); ok('aucun objet perdu', page.evaluate("()=>AG.etat.coffre.length + Object.values(AG.perso().equip).filter(Boolean).length") == n)
    ok('rien de mieux ensuite, le bouton disparaît', page.locator('.ob-cel .m').count() == 0 and page.locator('button', has_text='Équiper au mieux').count() == 0)
    ok('tout ce qui est porté peut l\'être', page.evaluate("()=>Object.values(AG.perso().equip).filter(Boolean).every(o=>AG.objets.peutPorter(o,AG.perso()).ok)"))
    page.locator('.ob-cel[aria-label^="Casque"]').click(); page.wait_for_timeout(250); ok('un emplacement ouvre sa feuille', page.locator('.ob-feuille').count() == 1); page.locator('.ob-feuille button', has_text='Retirer').click(); page.wait_for_timeout(300)
    ok('retirer vide l\'emplacement', page.locator('.ob-cel[aria-label^="Casque : libre"]').count() == 1)
    # vitesse retenue et enchaînement
    page.evaluate("()=>{const p=AG.perso(); p.tour.max=20; p.energie=100; AG.STATS.forEach(s=>p.stats[s]=Math.max(p.stats[s],260)); AG.aller('tour',null,{racine:true});}"); page.wait_for_timeout(700)
    page.locator('.tr-action button', has_text='Combattre').click(); page.wait_for_timeout(500); v = page.locator('.cb-haut button').first
    ok('vitesse normale au premier combat', v.get_attribute('aria-pressed') == 'false'); v.click(); page.locator('.cb-haut button', has_text='Passer').click(); page.wait_for_timeout(700)
    b = page.locator('.cb-fin button', has_text='Combattre l\'étage 22'); ok('la fin propose l\'étage 22', b.count() == 1, page.locator('.cb-fin').inner_text()[:200])
    e0 = page.evaluate("()=>AG.perso().energie"); b.click(); page.wait_for_timeout(500)
    ok('le combat s\'enchaîne', page.evaluate("()=>AG.ecranCourant()") == 'combat' and 'étage 22' in page.locator('.cb-haut').inner_text(), page.locator('.cb-haut').inner_text() if page.locator('.cb-haut').count() else '')
    ok('une seule dépense d\'énergie', abs(e0 - page.evaluate("()=>AG.perso().energie") - page.evaluate("()=>AG.COUT_COMBAT")) < 0.5)
    ok('la vitesse choisie est retenue', page.locator('.cb-haut button').first.get_attribute('aria-pressed') == 'true')
    page.locator('.cb-haut button', has_text='Passer').click(); page.wait_for_timeout(500); page.locator('.cb-fin button', has_text='Retour à la tour').click(); page.wait_for_timeout(300); ok('retour à la tour', page.evaluate("()=>AG.ecranCourant()") == 'tour')
    page.evaluate("()=>{const p=AG.perso(); p.tour.max=28; AG.aller('tour',null,{racine:true});}"); page.wait_for_timeout(700); page.locator('.tr-action button', has_text='Combattre').click(); page.wait_for_timeout(400); page.locator('.cb-haut button', has_text='Passer').click(); page.wait_for_timeout(500)
    ok('avant un boss, on repasse par la tour', page.locator('.cb-fin button', has_text='Étage suivant').count() == 1 and page.locator('.cb-fin button', has_text='Combattre l').count() == 0)
    e = [x for x in err if 'favicon' not in x]; ok('aucune erreur', not e, e); nav.close()
print('TOUT BON' if not echecs else 'DES ÉCHECS'); sys.exit(1 if echecs else 0)
