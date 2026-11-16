import os, sys, json
from playwright.sync_api import sync_playwright
T = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, T)
from fumee import creer
import combat_anim as CA
CAP = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'captures')
CA.CAP = CAP
LISTE = [dict(id='trait_de_givre', mode='timer', debut=0.5, intervalle=10), dict(id='lance_de_glace', mode='timer', debut=1.5, intervalle=10),
         dict(id='boule_de_feu', mode='auto', prio=1), dict(id='deflagration', mode='auto', prio=2), dict(id='barriere_arcanique', mode='auto', prio=3)]
PREP = """(o) => { const AG = window.AG, p = AG.perso(); p.rang = 4; p.tour.max = 55; AG.STATS.forEach(s => p.stats[s] = o.force);
  p.comps.equipees = o.liste.map(x => Object.assign({}, x, { niv: 1 })); AG.etat.or = 99999; AG.sauver(); }"""
LANCE = """(c) => { const AG = window.AG, p = AG.perso(); window.__fin = 0; const a = AG.regles.combattant(p); const e = AG.tour.etage(c.etage);
  window.__V = AG.combatUI.jouer({ titre: 'Tour, étage ' + c.etage, a, b: e.combattant, spriteA: AG.sprite(p), spriteB: e.sprite, teinteB: e.teinte, decor: 'combat', graine: c.graine,
    surFin: () => { window.__fin++; return { lignes: [AG.el('span', { text: 'Fin' })], actions: [{ texte: 'Retour', surClic: () => AG.retour() }] }; } });
  return JSON.stringify({ duree: window.__V.res.duree, evts: window.__V.res.evts.length, vainqueur: window.__V.res.vainqueur }); }"""
etage = int(sys.argv[1]) if len(sys.argv) > 1 else 30
force = int(sys.argv[2]) if len(sys.argv) > 2 else 60
with sync_playwright() as pw:
    nav, ctx, page, err = CA.ouvrir(pw)
    creer(page, cls='mage')
    page.evaluate(PREP, {'liste': LISTE, 'force': force})
    info = page.evaluate(LANCE, dict(etage=etage, graine=4242))
    print(info)
    ev = page.evaluate("() => window.__V.res.evts.filter(e => e.src === 'a' && e.type === 'competence').map(e => [e.t, e.comp, e.consomme || '', e.etat || '', e.deg || 0].join(' '))")
    print('\n'.join(ev[:24]))
    # premier lancer de lance_de_glace réussi et premier à vide
    t_ok = page.evaluate("() => { const e = window.__V.res.evts.find(e => e.src==='a' && e.comp==='lance_de_glace' && e.consomme); return e ? e.t : -1; }")
    t_vide = page.evaluate("() => { const e = window.__V.res.evts.find(e => e.src==='a' && (e.comp==='lance_de_glace'||e.comp==='deflagration') && !e.consomme && e.type==='competence'); return e ? e.t : -1; }")
    print('combo réussi à', t_ok, 'lancer à vide à', t_vide)
    page.evaluate("() => { window.__V.vitesse = 10; }")
    tt = (t_vide if (len(sys.argv) > 3 and sys.argv[3] == 'vide') else t_ok) if t_ok > 0 else 3
    page.wait_for_function("(t) => window.__V.t >= t || window.__V.fini", arg=max(0, tt - 0.8), timeout=60000)
    page.evaluate("() => { window.__V.vitesse = 1; }")
    n = CA.rafale(page, ('rv_vide' if (len(sys.argv) > 3 and sys.argv[3] == 'vide') else 'rv_combo'), duree=3.2, pas=0.15)
    print(n, 'captures', CA.filtre(err))
    nav.close()
