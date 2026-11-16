"""Essai de l'écran profil : python3 tests/profil_ui.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import fumee
from fumee import ouvrir, creer, CAP

AVANCE = """() => { const AG = window.AG, R = AG.regles, p = AG.perso();
  p.rang = 4; p.nom = 'Ysolde'; AG.STATS.forEach((s, i) => p.stats[s] = 60 + i * 13.37);
  p.cree = Date.now() - 20*86400000;
  AG.objets.SLOTS.forEach((sl, i) => { const o = AG.objets.generer({rang: 3, qualite: i % 5, slot: sl, graine: 100 + i}); o.rang = 0; AG.etat.coffre.push(o); R.equiper(p, o); });
  p.tour.max = 33; p.arene.points = 1420; AG.etat.or = 123456;
  AG.social.rejoindre('lames'); AG.social.contribuer(900);
  p.repos = {debut: Date.now() - 9*3600000, heures: 8}; R.reveiller(p);
  p.comps.equipees = R.configDefaut(p);
  p.comps.equipees[1] && (p.comps.equipees[1].mode = 'timer', p.comps.equipees[1].debut = 3, p.comps.equipees[1].intervalle = 12);
  const t = R.connues(p); p.comps.niv[t[0].id] = 4;
  p.entr.n.force = 2; p.entr.n.precision = 5; p.suivi = {seances: 41, combats: 30, victoires: 22};
  R.terminerSeance(p, 'force', {niveau: 9, progression: 0.3}); R.terminerSeance(p, 'memoire', {niveau: 6, progression: 0});
  AG.sauver(); }"""

with sync_playwright() as pw:
    for largeur in (390, 360):
        for mode in ('neuf', 'avance'):
            nav, page, err = ouvrir(pw)
            page.set_viewport_size({'width': largeur, 'height': 844})
            creer(page, cls='mage', race='orc', sexe='h')
            if mode == 'avance': page.evaluate(AVANCE)
            page.evaluate("window.AG.aller('profil', null, {racine: true})"); page.wait_for_timeout(500)
            haut = page.evaluate("document.querySelector('#vue').scrollHeight")
            ov = page.evaluate("""() => { const v = document.querySelector('#vue'), W = v.clientWidth, r = [];
              v.querySelectorAll('*').forEach(e => { const b = e.getBoundingClientRect(); if (b.right > W + 1 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && e.clientWidth > 0 && e.tagName !== 'svg') r.push(e.className + '|' + (e.textContent||'').slice(0,30)); }); return r.slice(0,8); }""")
            # pleine page : agrandir le viewport à la hauteur du contenu
            page.set_viewport_size({'width': largeur, 'height': min(haut + 20, 6000)}); page.wait_for_timeout(300)
            page.screenshot(path=os.path.join(CAP, 'pf_%s_%d.png' % (mode, largeur)))
            print(largeur, mode, 'hauteur', haut, 'débordements', ov, 'erreurs', [x for x in err if 'favicon' not in x])
            if largeur == 390 and mode == 'avance':
                page.set_viewport_size({'width': 390, 'height': 844})
                page.evaluate("window.AG.aller('profil', null, {racine: true})"); page.wait_for_timeout(300)
                avant = page.evaluate("[window.AG.perso().cls, window.AG.etat.or]")
                page.evaluate("document.querySelectorAll('.sec-tete[aria-expanded=false]').forEach(b=>b.click())"); page.wait_for_timeout(200)   # sections repliées par défaut
                page.locator('text=Choisir une classe').scroll_into_view_if_needed(); page.tap('text=Choisir une classe'); page.wait_for_timeout(300)
                page.tap('.modale button:has-text("Paladin")'); page.wait_for_timeout(500)
                print('classe', avant, '->', page.evaluate("[window.AG.perso().cls, window.AG.etat.or]"), 'erreurs', err)
                page.evaluate("window.AG.aller('profil', null, {racine: true})")
                page.tap('text=Gérer les compétences') if False else None
            nav.close()
