from lib import *
def bt(page): return [ (b['t'].replace('\n','/'),b['w'],b['h'],b['y']) for b in page.evaluate(MESURE)]
with sync_playwright() as pw:
    nav,page,err=ouvrir(pw)
    page.wait_for_selector('text=Créer mon personnage',timeout=15000)
    page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom')
    page.tap('#nom'); page.keyboard.type('Ysolde')
    page.tap('text=Créer le personnage'); page.wait_for_timeout(1000)
    page.tap("button:has-text(\"S'entraîner\")"); page.wait_for_timeout(600)
    page.tap("button:has-text(\"Force\")"); page.wait_for_timeout(1000)
    cap(page,'1_06_apres_tap_force'); print('E',page.evaluate('AG.ecranCourant()'),txt(page,1200)); print(bt(page))
    for i in range(3):
        page.wait_for_timeout(1500); cap(page,'1_07_seance_%d'%i); print(i,txt(page,500))
    nav.close(); print(err)
