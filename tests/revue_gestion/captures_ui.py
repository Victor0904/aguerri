"""Captures des écrans modifiés (objectifs, forge, boutique, épreuve, boss de guilde, tour) à 390x844 et 360x640 : python3 captures_ui.py"""
import sys, os
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(ICI))
from fumee import ouvrir, creer
from playwright.sync_api import sync_playwright
CAP = os.path.join(ICI, 'captures')
PREP = """() => { const AG = window.AG, R = AG.regles, O = AG.objets, p = AG.perso();
  AG.etat.or = 9000; AG.etat.fragments = 14; p.rang = 2; p.tour.max = 18;
  AG.STATS.forEach(s => { p.stats[s] = 60; });
  for (let i = 0; i < 6; i++) AG.etat.coffre.push(O.generer({ niv: 14 + i, qualite: i % 3, graine: 500 + i }));
  const o = AG.etat.coffre.find(x => x.qualite >= 1); R.equiper(p, o);
  p.guilde = null; if (AG.social && AG.social.rejoindre) { try { AG.social.rejoindre('veilleurs'); } catch (e) {} }
  AG.objectifs.signal(p, 'seance', 4); AG.objectifs.signal(p, 'jour', 1); AG.sauver(); }"""
with sync_playwright() as pw:
    for (w, h) in [(390, 844), (360, 640)]:
        nav, page, err = ouvrir(pw, h=h)
        page.set_viewport_size({'width': w, 'height': h})
        creer(page); page.evaluate(PREP); page.wait_for_timeout(300)
        def vue(nom, ecran, prm=None, plein=True):
            page.evaluate("([e, p]) => window.AG.aller(e, p, {racine: true})", [ecran, prm]); page.wait_for_timeout(500)
            page.screenshot(path=os.path.join(CAP, '%s_%d.png' % (nom, w)), full_page=False)
        vue('chambre', 'chambre')
        vue('objectifs', 'objectifs')
        page.evaluate("document.querySelector('#app').scrollTo(0, 99999)"); page.screenshot(path=os.path.join(CAP, 'objectifs_bas_%d.png' % w))
        vue('hauts_faits', 'objectifs', {'onglet': 'hauts'})
        vue('forge', 'equipement', {'onglet': 'forge'})
        page.evaluate("document.querySelector('#app').scrollTo(0, 99999)"); page.screenshot(path=os.path.join(CAP, 'forge_bas_%d.png' % w))
        vue('boutique', 'equipement', {'onglet': 'boutique'})
        vue('epreuve', 'epreuve')
        vue('guilde', 'guilde')
        vue('tour', 'tour')
        print(w, h, 'erreurs', [x for x in err if 'favicon' not in x])
        nav.close()
