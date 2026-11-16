import os, sys, json
from playwright.sync_api import sync_playwright
T = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, T)
from fumee import creer, RACINE
import combat_anim as CA
CAP = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'captures'); os.makedirs(CAP, exist_ok=True)
PREP = """(o) => { const AG = window.AG, p = AG.perso(); p.rang = 4; p.tour.max = o.max || 55; AG.STATS.forEach(s => p.stats[s] = o.force || 60);
  p.comps.equipees = o.liste; AG.etat.or = 99999; AG.sauver(); }"""
with sync_playwright() as pw:
    nav, ctx, page, err = CA.ouvrir(pw)
    creer(page, cls='mage')
    liste = [dict(id='trait_de_givre', mode='timer', debut=0.5, intervalle=9), dict(id='lance_de_glace', mode='timer', debut=1.5, intervalle=9),
             dict(id='boule_de_feu', mode='auto', prio=1), dict(id='deflagration', mode='auto', prio=2), dict(id='barriere_arcanique', mode='auto', prio=3)]
    page.evaluate(PREP, {'liste': liste})
    page.evaluate("() => window.AG.aller('competences')"); page.wait_for_timeout(700)
    def snap(n): page.screenshot(path=os.path.join(CAP, 'comp_%s.png' % n))
    snap('0')
    for i, y in enumerate([620, 1250, 1900]):
        page.evaluate("(y) => document.querySelector('#vue').scrollTo(0, y)", y); page.wait_for_timeout(250); snap('s%d' % i)
    page.evaluate("() => document.querySelector('#vue').scrollTo(0, 0)")
    # dimensions du contenu
    print('hauteur contenu', page.evaluate("() => document.querySelector('#vue').scrollHeight"))
    # sélectionner la 2e compétence (timer) et capturer l'éditeur
    page.locator('.cp-slot').nth(1).tap(); page.wait_for_timeout(300); snap('timer')
    print('textes éditeur :', page.evaluate("() => Array.from(document.querySelectorAll('.cp-bloc')).map(b => b.innerText.slice(0, 300)).slice(0, 3)"))
    print('erreurs', CA.filtre(err))
    nav.close()
