"""Q5 (interface) : préréglages, conditions, comparaison, valeurs estimées, frise — au toucher. python3 q5_flux.py (limite 5 min)"""
import sys; sys.path.insert(0, '/home/claude/aguerri/jeu/tests/contre_combat')
from ui import *
T0 = time.time()
def lst(page): return page.evaluate("() => JSON.stringify(window.AG.perso().comps.equipees.map(x => [x.id, x.mode, x.prio, x.debut, x.intervalle, x.cond ? x.cond.t + ':' + x.cond.v : null]))")
with sync_playwright() as pw:
    nav, ctx, page, err = ouvrir(pw, scale=1.5)
    creer(page, cls='mage')
    page.evaluate("""() => { const AG = window.AG, p = AG.perso(); p.rang = 4; p.tour.max = 45; AG.STATS.forEach(s => p.stats[s] = 120); p.energie = 100; AG.etat.or = 99999;
      p.comps.equipees = ['trait_de_givre','lance_de_glace','choc_thermique','blizzard','foudre'].map((id, i) => ({ id, mode: 'auto', prio: i + 1, debut: 0, intervalle: 0 })); AG.sauver(); }""")
    page.evaluate("() => window.AG.aller('competences')"); page.wait_for_timeout(800)
    snap(page, 'u_comp_haut')
    # --- préréglages : ranger (Réglage 1), modifier le réglage en cours, ranger dans 2, recharger 1, désigner usages
    page.evaluate("() => document.querySelector('.cp-pre').scrollIntoView()"); page.wait_for_timeout(300)
    page.locator('.cp-pre button').nth(0).tap(); page.wait_for_timeout(300)           # ranger dans 1
    base = lst(page)
    # modification : passer 'foudre' en timer via l'API (équivalent d'un réglage), puis ranger dans 2
    page.evaluate("""() => { const AG = window.AG, p = AG.perso(); const x = p.comps.equipees.find(y => y.id === 'foudre'); x.mode = 'timer'; x.debut = 3; x.intervalle = 20; AG.regles.majPreset(p); AG.sauver(); }""")
    page.evaluate("() => window.AG.aller('competences')"); page.wait_for_timeout(500)
    page.evaluate("() => document.querySelector('.cp-pre').scrollIntoView()"); page.wait_for_timeout(300)
    page.locator('.cp-pre button').nth(1).tap(); page.wait_for_timeout(300)           # ranger dans 2
    p1 = page.evaluate("() => JSON.stringify(window.AG.perso().comps.presets.map(s => s.liste ? s.liste.length : null))")
    snap(page, 'u_presets_1')
    print('presets rangés (longueurs):', p1, '| actif', page.evaluate("() => window.AG.perso().comps.actif"))
    # recharger 1 (tap) : on doit retrouver 'foudre' en auto ; le réglage 1 a-t-il été écrasé par la modification faite alors qu'il était actif ?
    page.locator('.cp-pre button').nth(0).tap(); page.wait_for_timeout(300)
    after1 = lst(page); print('réglage 1 rechargé :', after1)
    print('  == réglage rangé initialement ?', after1 == base, '(si faux : le réglage actif est « vivant » et a été modifié par le geste suivant)')
    # désigner pour la tour / arène / défense
    page.evaluate("() => document.querySelector('.cp-usages, .cp-pre').scrollIntoView()"); page.wait_for_timeout(200)
    chips = page.evaluate("() => Array.from(document.querySelectorAll('.cp-chip')).map(b => b.textContent.trim()).filter(t => /Pour/.test(t))")
    print('usages proposés:', chips)
    for t in ['Pour la tour']:
        page.locator('.cp-chip', has_text=t).first.tap(); page.wait_for_timeout(300)
    page.locator('.cp-pre button').nth(1).tap(); page.wait_for_timeout(300)
    for t in ["Pour l'arène (attaque)", 'Pour la défense']:
        c = page.locator('.cp-chip', has_text=t)
        if c.count(): c.first.tap(); page.wait_for_timeout(300)
    usage = page.evaluate("() => JSON.stringify(window.AG.perso().comps.usage)"); print('usages:', usage)
    snap(page, 'u_presets_2')
    # quel réglage sert dans la tour ? (R.combattant usage tour) ; réglage en cours = 2 chargé ; usage tour = 1
    ct = page.evaluate("() => JSON.stringify(window.AG.regles.combattant(window.AG.perso(), { usage: 'tour' }).competences.map(c => c.id + ':' + c.mode))")
    ca = page.evaluate("() => JSON.stringify(window.AG.regles.combattant(window.AG.perso(), { usage: 'attaque' }).competences.map(c => c.id + ':' + c.mode))")
    print('combattant tour :', ct, '\ncombattant attaque:', ca)
    # survie à un rechargement
    page.reload(); page.wait_for_timeout(1500)
    print('après rechargement : actif', page.evaluate("() => window.AG.perso().comps.actif"), 'usage', page.evaluate("() => JSON.stringify(window.AG.perso().comps.usage)"), 'presets', page.evaluate("() => JSON.stringify(window.AG.perso().comps.presets.map(s => [s.nom, s.liste ? s.liste.length : null]))"))
    print('combattant tour après rechargement :', page.evaluate("() => JSON.stringify(window.AG.regles.combattant(window.AG.perso(), { usage: 'tour' }).competences.map(c => c.id + ':' + c.mode))"))
    # le combat de la tour utilise-t-il bien le réglage désigné ? on lance via le bouton
    page.evaluate("() => window.AG.aller('tour', null, { racine: true })"); page.wait_for_timeout(600)
    page.evaluate("""() => { window.__ctt = null; const o = window.AG.combatUI.jouer; window.AG.combatUI.jouer = function (x) { window.__ctt = JSON.stringify(x.a.competences.map(c => c.id + ':' + c.mode)); return o.apply(this, arguments); }; }""")
    page.locator('button', has_text='Combattre').first.tap(); page.wait_for_timeout(800)
    print('compétences utilisées dans le combat de la tour :', page.evaluate("() => window.__ctt"))
    print('t=%.0fs' % (time.time() - T0), 'erreurs', utiles(err))
    nav.close()
