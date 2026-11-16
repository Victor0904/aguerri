"""Q5 : recherche de meilleur réglage au toucher (analyse -> Meilleur réglage -> Essayer -> L'adopter), durée avec ralentissement CPU, honnêteté de « avant -> après ».
python3 q5_recherche.py [cpu] [cas...]   (limite 5 min)"""
import sys; sys.path.insert(0, '/home/claude/aguerri/jeu/tests/contre_combat')
from ui import *
T0 = time.time()
CPU = int(sys.argv[1]) if len(sys.argv) > 1 else 1
CAS = [  # (classe, étage, emplacements, réglage de départ)
  ('mage', 45, 4, 'defaut'), ('guerrier', 20, 3, 'inverse'), ('paladin', 80, 5, 'defaut'), ('archer', 33, 4, 'inverse'), ('barde', 58, 5, 'defaut'), ('assassin', 18, 3, 'defaut')]
if len(sys.argv) > 2: CAS = [c for i, c in enumerate(CAS) if str(i) in sys.argv[2:]]
SETUP = """(c) => { const AG = window.AG, p = AG.perso(); p.rang = c.rang; p.tour.max = Math.max(c.etage, 5);
  const T = AG.tour, tot = T.totalReference(c.etage) * 1.1, pr = AG.combat.CLASSES[p.cls].stats;
  AG.STATS.forEach(s => p.stats[s] = tot * (pr.indexOf(s) >= 0 ? 0.3 : 0.1)); p.energie = 100; AG.etat.or = 99999;
  let cfg = AG.competences.configParDefaut(p.cls, c.nb);
  if (c.depart === 'inverse') cfg = cfg.slice().reverse().map((x, i) => Object.assign({}, x, { prio: i + 1 }));
  p.comps.equipees = cfg.map(x => ({ id: x.id, mode: 'auto', prio: x.prio, debut: 0, intervalle: 0 }));
  Object.keys(AG.competences.liste).forEach(id => { p.comps.niv[id] = 1; }); AG.sauver();
  window.__lt = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push(Math.round(e.duration)))).observe({ entryTypes: ['longtask'] }); } catch (e) {}
  const a = AG.regles.combattant(p, { usage: 'tour' }), b = T.etage(c.etage).combattant, res = AG.combat.simuler(a, b, 4242);
  window.__ctx = { a, b };
  AG.aller('tour', null, { racine: true });
  AG.analyse.ouvrir({ resultat: res, a, b, titre: 'Tour, étage ' + c.etage, usage: 'tour' }); return JSON.stringify({ nom: p.nom, victoire: res.vainqueur === 'a', duree: res.duree }); }"""
REMESURE = """(n) => { const AG = window.AG, D = AG.analyse.dernier, r = D.rech.res, a = window.__ctx.a, b = window.__ctx.b, SIM = AG.combat.simuler;
  const win = (comps) => { let w = 0; const x = Object.assign({}, a, { competences: comps }); for (let i = 0; i < n; i++) if (SIM(x, b, 31000000 + i * 17, { sansJournal: true }).vainqueur === 'a') w++; return w / n; };
  return JSON.stringify({ annAvant: r.avant.taux, annApres: r.apres.taux, annMeilleur: r.meilleur, evals: r.evals, ms: r.ms, vraiAvant: win(a.competences), vraiApres: win(r.comps) }); }"""
with sync_playwright() as pw:
    for (cls, etage, nb, dep) in CAS:
        if time.time() - T0 > 240: print('temps limite'); break
        nav, ctx, page, err = ouvrir(pw, scale=1)
        if CPU > 1:
            cdp = ctx.new_cdp_session(page); cdp.send('Emulation.setCPUThrottlingRate', {'rate': CPU})
        creer(page, cls=cls)
        info = page.evaluate(SETUP, {'rang': 4 if nb == 5 else 2 if nb == 4 else 0, 'etage': etage, 'nb': nb, 'depart': dep})
        t = time.time(); fini = None; barres = 0
        while time.time() - t < 80:
            page.wait_for_timeout(150)
            if page.evaluate("() => { const D = window.AG.analyse.dernier; return !!(D && D.rech && D.rech.etat === 'fini'); }"): fini = time.time() - t; break
        lt = page.evaluate("() => window.__lt || []")
        print('===', cls, 'étage', etage, nb, 'empl.', dep, '| CPU x%d' % CPU, '| recherche terminée après %s s' % ('%.1f' % fini if fini else '>80'), '| tâches longues (ms):', sorted(lt, reverse=True)[:6], flush=True)
        if fini:
            print('  mesures:', page.evaluate(REMESURE, 300))
            snap(page, 'rech_%s_%d_cpu%d' % (cls, etage, CPU))
            # Essayer / adopter
            if page.locator('button', has_text='Essayer ce réglage').count():
                e0 = page.evaluate("() => ({ or: window.AG.etat.or, en: Math.round(window.AG.perso().energie * 100) / 100, max: window.AG.perso().tour.max })")
                page.locator('button', has_text='Essayer ce réglage').first.tap(); page.wait_for_timeout(1200)
                ec = page.evaluate("() => window.AG.ecranCourant()")
                page.evaluate("() => { const b = Array.from(document.querySelectorAll('button')).find(x => /Passer/.test(x.textContent)); if (b) b.click(); }"); page.wait_for_timeout(700)
                e1 = page.evaluate("() => ({ or: window.AG.etat.or, en: Math.round(window.AG.perso().energie * 100) / 100, max: window.AG.perso().tour.max })")
                print('  Essayer : écran', ec, '| état avant', e0, 'après', e1, '=> rien gagné/perdu :', e0 == e1)
                snap(page, 'rech_essai_%s' % cls)
                page.evaluate("() => window.AG.retour()"); page.wait_for_timeout(700)
                print('  retour -> écran', page.evaluate("() => window.AG.ecranCourant()"))
                if page.locator('button', has_text="L'adopter").count():
                    avant = page.evaluate("() => JSON.stringify(window.AG.perso().comps.equipees.map(x => [x.id, x.mode, x.prio, x.debut, x.intervalle, x.cond ? x.cond.t + ':' + x.cond.v : null]))")
                    page.locator('button', has_text="L'adopter").first.tap(); page.wait_for_timeout(500); snap(page, 'rech_adopter_conf_%s' % cls)
                    page.evaluate("() => { const b = Array.from(document.querySelectorAll('button')).find(x => x.textContent.trim() === 'Adopter'); if (b) b.click(); }"); page.wait_for_timeout(500)
                    apres = page.evaluate("() => JSON.stringify(window.AG.perso().comps.equipees.map(x => [x.id, x.mode, x.prio, x.debut, x.intervalle, x.cond ? x.cond.t + ':' + x.cond.v : null]))")
                    prop = page.evaluate("() => JSON.stringify(window.AG.analyse.dernier.rech.res.cfg.map(x => [x.id, x.mode]))")
                    print('  Adopter : équipé avant', avant, '\n            après ', apres, '\n            proposé', prop)
        print('  erreurs', utiles(err), flush=True)
        nav.close()
