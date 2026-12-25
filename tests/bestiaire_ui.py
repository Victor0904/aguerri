"""Bestiaire, étoiles et récit dans le navigateur : python3 tests/bestiaire_ui.py [largeur] [hauteur]   (node outils/construire.js d'abord)
Tour (étoiles, chapitre), bestiaire (paliers, fiches), réplique et bilan d'un boss."""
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
    page.evaluate("()=>{const p=AG.perso(); p.tour.max=0; delete p.tour.et; delete p.tour.lu; AG.aller('tour',null,{racine:true});}"); page.wait_for_timeout(200)
    ok('partie neuve : pas de bouton d\'étoiles', page.locator('.tr-bt').count() == 0)
    page.evaluate("()=>{const p=AG.perso(); p.tour.max=19; p.tour.et='7777777777'+'7'.repeat(5)+'1111'; p.energie=100; AG.STATS.forEach(s=>p.stats[s]=Math.max(p.stats[s],260)); AG.aller('tour',{choix:19},{racine:true});}"); page.wait_for_timeout(250); deborde('tour')
    ok('étoiles sur les étages vaincus', page.locator('.tr-fait .et-rang').count() >= 3 and page.locator('.tr-fait[aria-label="Étage 19, vaincu, 1 étoile sur 3"]').count() == 1, page.locator('.tr-fait').first.get_attribute('aria-label'))
    ok('conditions des étoiles dans la fiche', page.locator('#tr-fiche .bt-cond > div').count() == 3)
    page.locator('button.tr-sect').click(); page.wait_for_timeout(250); ok('le chapitre s\'ouvre', page.locator('.modale .bt-recit p').count() == 1)
    page.locator('.modale button', has_text='Bestiaire').click(); page.wait_for_timeout(300)
    ok('le bestiaire s\'ouvre au bon chapitre', 'Chapitre 2' in page.locator('.bt-chap').inner_text(), page.locator('.bt-chap').inner_text()); deborde('bestiaire')
    ok('dix cartes, une inconnue', page.locator('.bt-carte').count() == 10 and page.locator('.bt-carte.inconnu').count() == 1)
    or0 = page.evaluate("()=>AG.etat.or"); page.locator('button', has_text='Recevoir').first.click(); page.wait_for_timeout(300)
    ok('palier de quinze étoiles reçu', page.evaluate("()=>AG.etat.or") > or0 and page.locator('.modale').count() == 1); page.locator('.modale button', has_text='Continuer').click(); page.wait_for_timeout(250)
    ok('il ne se reçoit pas deux fois', page.locator('button', has_text='Recevoir').count() == 0)
    page.locator('button[aria-label="Chapitre précédent"]').click(); page.wait_for_timeout(300); ok('on tourne la page', 'Chapitre 1' in page.locator('.bt-chap').inner_text() and page.locator('button', has_text='Recevoir').count() == 2)
    page.locator('.bt-carte').nth(9).click(); page.wait_for_timeout(250); ok('fiche du boss vaincu', 'Maître des caves' in page.locator('.modale').inner_text()); page.locator('.modale button', has_text='Voir l\'étage').click(); page.wait_for_timeout(300)
    ok('elle mène à son étage', 'Maître des caves' in page.locator('#tr-fiche').inner_text())
    page.evaluate("()=>AG.aller('tour',{choix:20},{racine:true})"); page.wait_for_timeout(300); page.locator('.tr-action button', has_text='Combattre').click(); page.wait_for_timeout(700)
    ok('le boss parle avant la mêlée', page.locator('.cb-dit').count() == 1); page.wait_for_timeout(4300); ok('puis il se tait', page.locator('.cb-dit').count() == 0)
    page.locator('.cb-haut button', has_text='Passer').click(); page.wait_for_timeout(1300); fin = page.locator('.cb-fin').inner_text()
    ok('bilan : étoiles et chapitre suivant', page.locator('.cb-fin .et-rang').count() == 1 and 'Chapitre 3' in fin, fin[:200]); deborde('bilan')
    ok('étage gravi, étoiles notées', page.evaluate("()=>AG.perso().tour.max===20 && AG.bestiaire.etoiles(AG.perso(),20)>0"))
    e = [x for x in err if 'favicon' not in x]; ok('aucune erreur', not e, e); nav.close()
print('TOUT BON' if not echecs else 'DES ÉCHECS'); sys.exit(1 if echecs else 0)
