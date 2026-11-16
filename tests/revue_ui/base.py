from lib import *
import random
def bt(page): return [ (b['t'].replace('\n','/'),b['w'],b['h'],b['y']) for b in page.evaluate(MESURE)]
def debut(pw, seance=True, **kw):
    nav,page,err=ouvrir(pw, **kw)
    page.wait_for_selector('text=Créer mon personnage',timeout=15000)
    page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom')
    page.tap('#nom'); page.keyboard.type('Ysolde')
    page.tap('text=Créer le personnage'); page.wait_for_timeout(1000)
    return nav,page,err
