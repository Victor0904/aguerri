from lib import *
def bt(page): return [ (b['t'].replace('\n','/'),b['w'],b['h'],b['y']) for b in page.evaluate(MESURE)]
with sync_playwright() as pw:
    nav,page,err=ouvrir(pw)
    page.wait_for_selector('text=Créer mon personnage',timeout=15000)
    page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom')
    page.tap('#nom'); page.keyboard.type('Ysolde'); page.wait_for_timeout(300)
    cap(page,'1_03_creation_nom')
    page.tap('text=Créer le personnage'); page.wait_for_timeout(1200)
    cap(page,'1_04_apres_creation'); print('APRES',txt(page,1500)); print(bt(page))
    print('ECRAN',page.evaluate('AG.ecranCourant()'))
    nav.close(); print(err)
