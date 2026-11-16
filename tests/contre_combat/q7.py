"""Q7 : issue d'un combat acquise une seule fois (tour, arène, boss de guilde, mannequin).
python3 q7.py tour|arene|guilde|mannequin   (limite 5 min)"""
import sys; sys.path.insert(0, '/home/claude/aguerri/jeu/tests/contre_combat')
from ui import *
T0 = time.time()
KIND = sys.argv[1] if len(sys.argv) > 1 else 'tour'
ETAT = """() => { const AG = window.AG, p = AG.perso(), So = AG.social; let boss = null, att = null;
  try { boss = So.boss(); } catch (e) {}
  try { att = So.attaquesRestantes(p, So.adversaires(p, 0)[0]); } catch (e) {}
  return { or: AG.etat.or, energie: Math.round(p.energie * 100) / 100, max: p.tour.max, pts: p.arene && p.arene.points, att: att,
    q: p.quetes && p.quetes.liste.map(q => q.prog).join(','), obj: p.obj && p.obj.liste.map(o => o.prog).join(','),
    bossMoi: boss ? boss.moi : null, bossFait: boss ? boss.fait : null, bossReste: boss ? Math.round(boss.reste * 1000) / 1000 : null,
    coffre: AG.etat.coffre ? AG.etat.coffre.length : null, ecran: AG.ecranCourant() }; }"""
PREP = """(k) => { const AG = window.AG, p = AG.perso(); AG.STATS.forEach(s => p.stats[s] = 60); p.energie = 100; p.rang = 2; if (k === 'guilde') AG.social.rejoindre(AG.social.GUILDES[0].id); AG.sauver(); }"""
LANCE = {'tour': ('tour', 'Combattre'), 'arene': ('arene', 'Attaquer'), 'guilde': ('guilde', 'Attaquer le boss'), 'mannequin': ('competences', 'Essayer sur le mannequin')}
def nouveau(pw, cls='guerrier'):
    nav, ctx, page, err = ouvrir(pw); creer(page, cls=cls); page.evaluate(PREP, KIND); return nav, ctx, page, err
def vers(page):
    ecr, txt = LANCE[KIND]
    page.evaluate("(e) => window.AG.aller(e, null, {racine: true})", ecr); page.wait_for_timeout(900)
    loc = page.locator('button', has_text=txt)
    if KIND == 'arene': loc = page.locator('button', has_text='Attaquer')
    return loc.first
def passer(page):
    page.wait_for_timeout(300)
    page.evaluate("() => { const b = Array.from(document.querySelectorAll('button')).find(x => /Passer/.test(x.textContent)); if (b) b.click(); }"); page.wait_for_timeout(900)
def diff(a, b): return {k: (a[k], b[k]) for k in a if a[k] != b[k]}
RES = []
def scenario(pw, nom, action):
    nav, ctx, page, err = nouveau(pw)
    e0 = page.evaluate(ETAT); b = vers(page)
    info = action(page, b) or ''
    e1 = page.evaluate(ETAT)
    page.reload(); page.wait_for_timeout(1500); e2 = page.evaluate(ETAT)
    RES.append((nom, diff(e0, e1), diff(e0, e2), info, utiles(err)))
    print('---', nom, '\n  avant->fin :', diff(e0, e1), '\n  après rechargement :', diff(e0, e2), '\n ', info, '| erreurs', utiles(err), '| t=%.0fs' % (time.time() - T0), flush=True)
    nav.close()
def a_normal(page, b): b.tap(); page.wait_for_timeout(500); passer(page)
def a_quitter(page, b): b.tap(); page.wait_for_timeout(1200); page.evaluate("() => window.AG.retour()"); page.wait_for_timeout(1500); return 'écran après retour: ' + page.evaluate("() => window.AG.ecranCourant()")
def a_recharger(page, b): b.tap(); page.wait_for_timeout(700); page.reload(); page.wait_for_timeout(2000); return 'écran après rechargement: ' + page.evaluate("() => window.AG.ecranCourant()")
def a_double_tactile(page, b):
    bb = b.bounding_box(); x, y = bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2
    page.touchscreen.tap(x, y); page.touchscreen.tap(x, y); page.wait_for_timeout(700)
    page.touchscreen.tap(x, y); page.wait_for_timeout(300); passer(page)
    return 'trois appuis rapides aux mêmes coordonnées'
def a_double_js(page, b):
    page.evaluate("""(txt) => { const bs = Array.from(document.querySelectorAll('button')).filter(x => x.textContent.indexOf(txt) >= 0); const c = bs[0]; c.click(); c.click(); }""", LANCE[KIND][1]); page.wait_for_timeout(700); passer(page)
    return 'deux click() synchrones'
def a_retour_navigateur(page, b):
    b.tap(); page.wait_for_timeout(600); page.go_back(); page.wait_for_timeout(1200)
    url = page.url; page.goto(URL); page.wait_for_timeout(2000)
    return 'go_back() a quitté la page (url après retour: %s) ; page rouverte, écran: %s' % (url, page.evaluate("() => window.AG.ecranCourant()"))
def a_revoir(page, b):
    b.tap(); page.wait_for_timeout(400); passer(page)
    page.evaluate("() => { const b = Array.from(document.querySelectorAll('button')).find(x => /Revoir/.test(x.textContent)); if (b) b.click(); }"); page.wait_for_timeout(600); passer(page)
    page.evaluate("() => { const b = Array.from(document.querySelectorAll('button')).find(x => /Revoir/.test(x.textContent)); if (b) b.click(); }"); page.wait_for_timeout(600); passer(page)
    return 'Revoir deux fois'
with sync_playwright() as pw:
    for nom, f in [('1 combat normal puis Passer', a_normal), ('2 quitter en plein combat (AG.retour)', a_quitter), ('3 recharger pendant le combat', a_recharger),
                   ('4 double appui tactile', a_double_tactile), ('5 double click() synchrone', a_double_js), ('6 retour du navigateur pendant l\'animation', a_retour_navigateur), ('7 Revoir x2', a_revoir)]:
        if time.time() - T0 > 250: print('temps limite atteint avant', nom); break
        try: scenario(pw, nom, f)
        except Exception as e: print('ÉCHEC', nom, repr(e)[:300])
