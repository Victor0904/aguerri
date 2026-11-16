"""Écran des compétences (12 compétences connues, rang S) et combats montrant les nouveaux mécanismes.
python3 tests/competences_ui.py [ecran|combats]  -> captures tests/captures/cu_*.png"""
import os, sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fumee import creer, CAP
import combat_anim as CA

PREP = """(o) => { const AG = window.AG, p = AG.perso(); p.rang = 4; p.tour.max = 95; AG.STATS.forEach(s => p.stats[s] = o.force || 110);
  p.comps.equipees = o.liste.map((id, i) => ({ id, mode: 'auto', prio: i + 1, debut: 0, intervalle: 0 }));
  Object.keys(AG.competences.liste).forEach(id => { p.comps.niv[id] = 1 + (id.length % 4); }); AG.etat.or = 99999; AG.sauver(); }"""

def ecran(pw):
    for (w, h, tag) in [(390, 844, 'm'), (360, 640, 's')]:
        nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1.5, has_touch=True, is_mobile=True)
        page = ctx.new_page(); err = []
        page.on('console', lambda m: err.append(m.text) if m.type in ('error', 'warning') else None)
        page.on('pageerror', lambda e: err.append('EXCEPTION ' + str(e)))
        page.goto('file://' + os.path.join(os.path.dirname(CAP), '..', 'dist', 'index.html'))
        creer(page, cls='mage')
        page.evaluate(PREP, {'liste': ['trait_de_givre', 'lance_de_glace', 'choc_thermique', 'blizzard', 'meteore']})
        page.evaluate("() => window.AG.aller('competences')"); page.wait_for_timeout(600)
        def snap(n): page.screenshot(path=os.path.join(CAP, 'cu_%s_%s.png' % (tag, n)))
        snap('1')
        for i, y in enumerate([640, 1350, 2000, 2700, 3400]):
            page.evaluate("(y) => document.querySelector('#vue').scrollTo(0, y)", y); page.wait_for_timeout(250); snap('2%d' % i)
        # filtre Magie
        page.evaluate("() => document.querySelector('.cp-filtres').scrollIntoView()"); page.wait_for_timeout(200)
        page.locator('.cp-chip', has_text='Défense').tap(); page.wait_for_timeout(400); snap('filtre')
        page.locator('.cp-chip', has_text='Toutes').tap(); page.wait_for_timeout(300)
        # clic sur un lien
        page.locator('.cp-lien').first.tap(); page.wait_for_timeout(900); snap('lien')
        ov = page.evaluate("""() => { const v = document.querySelector('#vue'); const bad = [];
          document.querySelectorAll('#vue *').forEach(n => { const r = n.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1) && getComputedStyle(n).position !== 'fixed') bad.push(n.className + ':' + Math.round(r.right)); });
          return { sw: v.scrollWidth, cw: v.clientWidth, bad: bad.slice(0, 8), nbCartes: document.querySelectorAll('.cp-carte').length, nbEmb: document.querySelectorAll('svg.emb').length }; }""")
        print(tag, 'débordement', ov, 'erreurs', CA.filtre(err))
        nav.close()

COMBATS = {
  'mage': dict(cls='mage', liste=['trait_de_givre', 'choc_thermique', 'blizzard', 'mot_de_silence', 'meteore'], etage=45, aller='incante'),
  'archer': dict(cls='archer', liste=['coup_de_maitre', 'oeil_de_faucon', 'tir_de_precision', 'fleche_enflammee', 'braise_attisee'], etage=45, aller='amplifié'),
  'paladin': dict(cls='paladin', liste=['egide_reflechissante', 'lumiere_purificatrice', 'priere_incantee', 'jugement', 'colere_divine'], etage=45, aller='Riposte préparée'),
  'assassin': dict(cls='assassin', liste=['vol_d_energie', 'frenesie', 'voile_de_fumee', 'lame_aiguisee', 'jarret_tranche'], etage=45, aller='vole'),
  'guerrier': dict(cls='guerrier', liste=['entaille_ardente', 'ecrasement', 'sacrifice_de_sang', 'charge_brutale', 'rage_croissante'], etage=45, aller='sacrifie'),
}
def combats(pw, quels):
    for nom in quels:
        c = COMBATS[nom]
        nav, ctx, page, err = CA.ouvrir(pw)
        creer(page, cls=c['cls'])
        page.evaluate(PREP, {'liste': c['liste'], 'force': 110})
        info = page.evaluate(CA.LANCER, dict(etage=c['etage'], force=110, graine=c.get('graine', 4242)))
        print(nom, info)
        txts = page.evaluate("() => window.__V.res.evts.filter(e => e.src === 'a' && (e.type === 'competence' || e.type === 'mecanique')).slice(0, 14).map(e => e.t.toFixed(1) + ' ' + e.txt)")
        for t in txts: print('   ', t)
        CA.avance(page, c['aller'])
        n = CA.rafale(page, 'cu_' + nom, duree=5.0, pas=0.2)
        print(nom, n, 'captures, erreurs', CA.filtre(err))
        nav.close()

if __name__ == '__main__':
    quoi = sys.argv[1] if len(sys.argv) > 1 else 'ecran'
    with sync_playwright() as pw:
        if quoi == 'ecran': ecran(pw)
        else: combats(pw, sys.argv[2].split(',') if len(sys.argv) > 2 else list(COMBATS))
