"""Captures de l'écran d'analyse : python3 tests/analyse_ui.py  (à lancer après python3 build.py)"""
import os, sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fumee import ouvrir, creer, CAP
JS = """() => { const AG = window.AG;
 const mk = (cls, total, comps) => { const p = AG.combat.CLASSES[cls].stats, s = {}; AG.combat.STATS.forEach(k => s[k] = total * (p.indexOf(k) >= 0 ? 0.3 : 0.1)); return { nom: 'Ysolde', cls, stats: s, competences: comps, effets: [] }; };
 const comps = AG.competences.configParDefaut('mage', 4);
 const a = mk('mage', 500, comps), b = AG.tour.etage(30).combattant;
 const resultat = AG.combat.simuler(a, b, 777);
 AG.analyse.ouvrir({ resultat, a, b, titre: 'Tour, étage 30' }); }"""
with sync_playwright() as pw:
    for (w, h) in [(390, 844), (360, 640)]:
        nav, page, err = ouvrir(pw, h=h); page.set_viewport_size({'width': w, 'height': h})
        creer(page); page.evaluate(JS); page.wait_for_timeout(1500)
        ong = ['Résumé', 'Dégâts', 'Compétences', 'Défense', 'Chronologie']
        for i, o in enumerate(ong):
            page.get_by_role('button', name=o, exact=True).first.tap(); page.wait_for_timeout(400)
            page.screenshot(path=os.path.join(CAP, 'an_%dx%d_%d_%s.png' % (w, h, i, o)), full_page=False)
            if o in ('Compétences', 'Chronologie', 'Résumé'):
                page.evaluate("document.querySelector('.ecran, #app, main')?.scrollBy?.(0, 900)"); page.wait_for_timeout(200)
                page.screenshot(path=os.path.join(CAP, 'an_%dx%d_%d_%s_bas.png' % (w, h, i, o)))
        print(w, h, 'erreurs', [x for x in err if 'favicon' not in x and 'font' not in x.lower()])
        nav.close()
