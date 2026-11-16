"""Q5 : frise contre un adversaire choisi, valeurs estimées sur les cartes, conditions, comparaison — au toucher. python3 q5_frise.py"""
import sys; sys.path.insert(0, '/home/claude/aguerri/jeu/tests/contre_combat')
from ui import *
T0 = time.time()
CLS = sys.argv[1] if len(sys.argv) > 1 else 'mage'
LISTES = {'mage': ['trait_de_givre', 'lance_de_glace', 'choc_thermique', 'foudre', 'siphon_arcanique'], 'guerrier': ['brise_garde', 'frappe_lourde', 'coup_de_bouclier', 'charge_brutale', 'sacrifice_de_sang'],
          'archer': ['marque_du_chasseur', 'tir_charge', 'fleche_enflammee', 'tir_de_precision', 'coup_de_maitre']}
with sync_playwright() as pw:
    nav, ctx, page, err = ouvrir(pw, scale=1.5)
    creer(page, cls=CLS)
    page.evaluate("""(l) => { const AG = window.AG, p = AG.perso(); p.rang = 4; p.tour.max = 95; AG.STATS.forEach(s => p.stats[s] = 150); p.energie = 100; AG.etat.or = 99999;
      p.comps.equipees = l.map((id, i) => ({ id, mode: 'auto', prio: i + 1, debut: 0, intervalle: 0 })); Object.keys(AG.competences.liste).forEach(id => { p.comps.niv[id] = 1; }); AG.sauver(); }""", LISTES[CLS])
    page.evaluate("() => window.AG.aller('competences')"); page.wait_for_timeout(900)
    def ouv():
        t = page.locator('.sec-tete', has_text='Prévisions')
        if t.count() and t.first.get_attribute('aria-expanded') != 'true':
            t.first.scroll_into_view_if_needed(); t.first.tap(); page.wait_for_timeout(500)
    ouv()
    refs = page.evaluate("() => Array.from(document.querySelectorAll('[aria-label=\"Adversaire de référence\"] button')).map(b => b.textContent.trim())")
    print('adversaires de référence proposés :', refs)
    snap(page, 'f_haut')
    def frise():
        return page.evaluate("""() => Array.from(document.querySelectorAll('.cp-ligne')).map(l => { const b = l.querySelector('.cp-lt'); return { aria: b ? b.getAttribute('aria-label') : '', lancers: l.querySelectorAll('.cp-lancer').length, combos: l.querySelectorAll('.cp-lancer.combo').length, vides: l.querySelectorAll('.cp-lancer.vide').length, alertes: Array.from(l.querySelectorAll('.cp-alerte')).map(a => a.textContent) }; })""")
    # frise contre le mannequin puis contre chaque classe
    resultats = {}
    for nom in refs[:6]:
        ouv()
        page.evaluate("() => document.querySelector('[aria-label=\"Adversaire de référence\"]').scrollIntoView()"); page.wait_for_timeout(150)
        page.locator('[aria-label="Adversaire de référence"] button', has_text=nom).first.tap(); page.wait_for_timeout(500)
        resultats[nom] = frise()
        if nom in ('Mannequin', refs[1]):
            page.evaluate("() => document.querySelector('.cp-bloc[aria-label^=\"Frise\"]').scrollIntoView()"); page.wait_for_timeout(200); snap(page, 'f_frise_' + nom.replace(' ', '_').replace('é', 'e')[:12])
    for nom, fr in resultats.items(): print(nom, [(x['aria'].split(',')[0], x['lancers'], x['combos'], x['vides']) for x in fr])
    # vérité : mêmes combattants, 150 graines, moyenne des lancers et des combos réels contre l'adversaire correspondant
    REEL = """(arg) => { const AG = window.AG, p = AG.perso(), R = AG.regles, cb = R.combattant(p, { usage: 'aucun' }); const L = AG.comparer.adversaires(p); const out = {};
      for (const x of L) { if (!x.b && x.id !== 'mannequin') continue; const b = x.id === 'mannequin' ? null : x.b; if (!(x.id === 'mannequin' || x.id === 'etage' || x.id.indexOf('cl_') === 0)) continue;
        const adv = b || (() => { const m = AG.tour.mannequin(); let t = 0, n = 0; for (const k in cb.stats) { t += cb.stats[k]; n++; } AG.STATS.forEach(s => m.stats[s] = t / n); m.mods = { pv: 80, degats: 1 }; return m; })();
        const par = {}; for (let s = 0; s < arg.n; s++) { const r = AG.combat.simuler(cb, adv, 1000 + s, {}); r.evts.forEach(e => { if (e.src === 'a' && e.type === 'competence' && e.comp) { const q = par[e.comp] = par[e.comp] || { l: 0, c: 0 }; q.l++; if (e.consomme) q.c++; } }); }
        out[x.nom] = Object.keys(par).map(k => [k, par[k].l / arg.n, par[k].c / arg.n]); }
      return out; }"""
    reel = page.evaluate(REEL, {'n': 150})
    print('\nlancers réels moyens (150 graines) :')
    for k, v in reel.items(): print(' ', k, [(a, round(b, 1), round(c, 1)) for a, b, c in v])
    json.dump({'frise': resultats, 'reel': reel, 'refs': refs}, open(os.path.join(ICI, 'data', 'frise_%s.json' % CLS), 'w'))
    # ---- valeurs estimées sur les cartes
    ouv(); page.evaluate("() => document.querySelector('[aria-label=\"Adversaire de référence\"]').scrollIntoView()"); page.wait_for_timeout(100)
    page.locator('[aria-label="Adversaire de référence"] button', has_text='Mannequin').first.tap(); page.wait_for_timeout(500)
    est = page.evaluate("() => Array.from(document.querySelectorAll('.cp-carte')).map(c => ({ nom: (c.querySelector('h3, b, .cp-nom') || {}).textContent, est: (c.querySelector('.cp-est') || {}).textContent || null })).filter(x => x.est)")
    print('\nvaleurs estimées affichées (échantillon):'); [print(' ', e['nom'], '|', e['est']) for e in est[:14]]
    page.evaluate("() => { const e = document.querySelector('.cp-est'); if (e) e.scrollIntoView({block: 'center'}); }"); page.wait_for_timeout(300); snap(page, 'f_valeur')
    print('t=%.0fs' % (time.time() - T0), 'erreurs', utiles(err))
    nav.close()
