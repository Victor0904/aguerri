import os, sys, json
from playwright.sync_api import sync_playwright
T = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, T)
from fumee import ouvrir, creer
CAP = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'captures')
JS = """(c) => { const AG = window.AG, R = AG.tour.reference(c.cls, c.etage); R.nom = 'Ysolde';
 const a = R, b = AG.tour.etage(c.etage).combattant;
 const resultat = AG.combat.simuler(a, b, c.graine);
 AG.analyse.ouvrir({ resultat, a, b, titre: 'Tour, étage ' + c.etage }); return resultat.vainqueur + ' ' + resultat.duree; }"""
cas = [dict(cls='guerrier', etage=20, graine=11), dict(cls='paladin', etage=60, graine=5)]
with sync_playwright() as pw:
    for k, c in enumerate(cas):
        nav, page, err = ouvrir(pw, h=844); creer(page)
        print(page.evaluate(JS, c)); page.wait_for_timeout(1800)
        txt = page.evaluate("() => document.querySelector('#vue').innerText")
        print(txt[:2500].replace('\n', ' | '))
        for i, o in enumerate(['Résumé', 'Compétences', 'Chronologie']):
            try:
                page.get_by_role('button', name=o, exact=True).first.tap(); page.wait_for_timeout(500)
                page.screenshot(path=os.path.join(CAP, 'an%d_%d_%s.png' % (k, i, o)))
                page.evaluate("() => { const v = document.querySelector('#vue'); v.scrollTo(0, 700); }"); page.wait_for_timeout(300)
                page.screenshot(path=os.path.join(CAP, 'an%d_%d_%s_bas.png' % (k, i, o)))
                page.evaluate("() => { const v = document.querySelector('#vue'); v.scrollTo(0, 0); }")
            except Exception as e: print('onglet', o, e)
        print('erreurs', [x for x in err if 'favicon' not in x and 'font' not in x.lower()])
        nav.close()
