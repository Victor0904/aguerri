"""Q5 : préréglages — enregistrer, changer, affecter tour / arène / défense, survivre à un rechargement, effet réel dans les combats. python3 q5_presets.py"""
import sys; sys.path.insert(0, '/home/claude/aguerri/jeu/tests/contre_combat')
from ui import *
T0 = time.time()
with sync_playwright() as pw:
    nav, ctx, page, err = ouvrir(pw, scale=1.5)
    creer(page, cls='mage')
    page.evaluate("""() => { const AG = window.AG, p = AG.perso(); p.rang = 4; p.tour.max = 45; AG.STATS.forEach(s => p.stats[s] = 120); p.energie = 100; AG.etat.or = 99999; AG.sauver(); }""")
    def set_equipees(ids):
        page.evaluate("""(ids) => { const AG = window.AG, p = AG.perso(); p.comps.equipees = ids.map((id, i) => ({ id, mode: 'auto', prio: i + 1, debut: 0, intervalle: 0 })); AG.regles.majPreset(p); AG.sauver(); }""", ids)
        page.evaluate("() => window.AG.aller('competences')"); page.wait_for_timeout(500)
    def pre(i):
        page.evaluate("() => document.querySelector('.cp-pre').scrollIntoView()"); page.wait_for_timeout(150)
        page.locator('.cp-pre button').nth(i).tap(); page.wait_for_timeout(250)
    def ids_actifs(usage=None):
        return page.evaluate("(u) => JSON.stringify(window.AG.regles.combattant(window.AG.perso(), u ? { usage: u } : (u === null ? {} : {})).competences.map(c => c.id))", usage)
    # préréglage 1 = givre/glace/choc (tour) ; 2 = foudre/trait (arène) ; 3 = blizzard seul (défense)
    page.evaluate("() => window.AG.aller('competences')"); page.wait_for_timeout(600)
    set_equipees(['trait_de_givre', 'lance_de_glace', 'choc_thermique']); pre(0)
    pre(1); set_equipees(['foudre', 'trait_de_givre'])      # on copie d'abord dans l'emplacement vide, puis on modifie (sinon le 1 serait écrasé)
    pre(2); set_equipees(['boule_de_feu'])
    print('rangés:', page.evaluate("() => JSON.stringify(window.AG.perso().comps.presets.map(s => s.liste ? s.liste.map(x => x.id) : null))"))
    snap(page, 'u_pre_3rangs')
    def usage(txt):
        page.evaluate("() => document.querySelector('.cp-pre').scrollIntoView()"); page.wait_for_timeout(100)
        page.locator('.cp-chip', has_text=txt).first.tap(); page.wait_for_timeout(250)
    pre(0); usage('Pour la tour'); pre(1); usage("Pour l'arène (attaque)"); pre(2); usage('Pour la défense')
    print('usages:', page.evaluate("() => JSON.stringify(window.AG.perso().comps.usage)"), 'défense moteur:', page.evaluate("() => JSON.stringify((window.AG.perso().comps.defense||[]).map(x => x.id))"))
    # réglage en cours = 3 (chargé en dernier). Le combat de la tour doit utiliser le 1, l'attaque le 2, la défense le 3, le mannequin le réglage en cours
    def combat_ids(ecran, btn, nth=0):
        page.evaluate("(e) => window.AG.aller(e, null, { racine: true })", ecran); page.wait_for_timeout(700)
        page.evaluate("""() => { window.__c = null; if (!window.__orig) window.__orig = window.AG.combatUI.jouer; const o = window.__orig; window.AG.combatUI.jouer = function (x) { window.__c = JSON.stringify(x.a.competences.map(c => c.id)); return o.apply(this, arguments); }; }""")
        page.locator('button', has_text=btn).nth(nth).tap(); page.wait_for_timeout(700)
        return page.evaluate("() => window.__c")
    print('TOUR     (attendu givre/glace/choc):', combat_ids('tour', 'Combattre'))
    print('ARÈNE    (attendu foudre/trait)    :', combat_ids('arene', 'Attaquer'))
    page.evaluate("() => window.AG.aller('competences')"); page.wait_for_timeout(500)
    # mannequin : doit utiliser le réglage en cours (3 = boule_de_feu) ? lequel est visible à l'écran ?
    print('MANNEQUIN (réglage en cours = 3)   :', combat_ids('competences', 'Essayer sur le mannequin'))
    # défense : écran Ma défense dans l'arène
    print('défense moteur (R.combattant defense):', page.evaluate("() => JSON.stringify(window.AG.regles.combattant(window.AG.perso(), { defense: true }).competences.map(c => c.id))"))
    page.reload(); page.wait_for_timeout(1500)
    print('après rechargement usages:', page.evaluate("() => JSON.stringify(window.AG.perso().comps.usage)"), 'actif:', page.evaluate("() => window.AG.perso().comps.actif"),
          '| tour:', ids_actifs('tour'), '| attaque:', ids_actifs('attaque'), '| défense:', page.evaluate("() => JSON.stringify(window.AG.regles.combattant(window.AG.perso(), { defense: true }).competences.map(c => c.id))"))
    # que se passe-t-il si on retire une compétence du préréglage (non connue) ou si le préréglage désigné est vidé ?
    page.evaluate("() => window.AG.aller('competences')"); page.wait_for_timeout(500)
    pre(0)
    page.evaluate("() => document.querySelector('.cp-pre').scrollIntoView()")
    btn = page.locator('button', has_text='Vider')
    if btn.count():
        btn.first.tap(); page.wait_for_timeout(300); snap(page, 'u_pre_vider')
        ok = page.locator('button', has_text='Vider')
        page.evaluate("() => { const b = Array.from(document.querySelectorAll('.modale button, [role=dialog] button')).find(x => /Vider|Oui|Confirmer/.test(x.textContent)); if (b) b.click(); }"); page.wait_for_timeout(400)
        print('après avoir vidé le réglage 1 (désigné « tour ») : usages', page.evaluate("() => JSON.stringify(window.AG.perso().comps.usage)"), '; tour ->', ids_actifs('tour'))
    snap(page, 'u_pre_fin')
    print('t=%.0fs' % (time.time() - T0), 'erreurs', utiles(err))
    nav.close()
