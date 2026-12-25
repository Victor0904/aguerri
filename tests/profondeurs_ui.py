"""Les Profondeurs, jouées à l'écran : python3 tests/profondeurs_ui.py [largeur] [hauteur]
Trappe scellée, descente récompensée, portes, combats, bénédictions, rechargement au milieu d'un choix, remontée, descente libre. (node outils/construire.js d'abord)"""
import os, sys
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(ICI, 'finition'))
W = int(sys.argv[1]) if len(sys.argv) > 1 else 390; H = int(sys.argv[2]) if len(sys.argv) > 2 else 844
sys.argv = ['x']
import lib
from playwright.sync_api import sync_playwright
echecs = 0
def ok(nom, cond, detail=''):
    global echecs
    if not cond: echecs += 1
    print(('ok     ' if cond else 'ÉCHEC  ') + nom + ('' if cond else '  ' + str(detail)))
ETAT = "()=>{const p=AG.perso(),r=AG.profondeurs.run(p); return {or:AG.etat.or, energie:Math.floor(p.energie), run:r&&JSON.parse(JSON.stringify(r)), record:AG.profondeurs.record(p), ecran:AG.ecranCourant()};}"
DEBORD = "()=>[...document.querySelectorAll('#vue *')].filter(e=>{const s=getComputedStyle(e); if(e.closest('.gf-scene')||e.closest('.gf-dedans')||e.closest('.cb-scene')||s.position==='absolute') return false; const b=e.getBoundingClientRect(); return b.width>0&&(b.right>innerWidth+1||b.left<-1);}).slice(0,3).map(e=>e.className+' '+e.tagName)"
with sync_playwright() as pw:
    nav, page, err = lib.ouvrir(pw, W, H)
    page.wait_for_selector('text=Créer mon personnage', timeout=15000)
    page.evaluate(lib.CREER)
    ok('la chambre d\'un débutant ne montre pas encore les Profondeurs', page.locator('.gf-entree').count() == 0)
    lib.aller(page, 'profondeurs'); ok('la trappe est scellée avant l\'étage 5', page.locator('text=La trappe est scellée').count() == 1)
    page.evaluate(lib.RANG_S); page.evaluate("()=>{const p=AG.perso(); AG.STATS.forEach(s=>p.stats[s]=150); AG.sauver();}")
    lib.aller(page, 'chambre'); page.locator('.gf-entree').click(); page.wait_for_timeout(400)
    e0 = page.evaluate(ETAT); ok('le panneau de la chambre mène au seuil', e0['ecran'] == 'profondeurs' and page.locator('text=Comment ça marche').count() == 1)
    page.locator('.tr-action .btn', has_text='Descendre').click(); page.wait_for_timeout(400)
    e = page.evaluate(ETAT); ok('descendre coûte 10 énergie et ouvre des portes', e['run'] and e['run']['ph'] == 'portes' and e0['energie'] - e['energie'] == 10 and page.locator('.gf-porte').count() >= 2, e)
    deb, vus, recharge, tours = [], set(), False, 0
    while tours < 40:
        tours += 1; e = page.evaluate(ETAT); r = e['run']
        if not r or r['prof'] >= 7: break
        ph = r['ph']; vus.add(ph); deb += page.evaluate(DEBORD)
        action = page.locator('.tr-action .btn').first
        if ph == 'portes':
            n = page.locator('.gf-porte').count(); page.locator('.gf-porte').nth(n - 1).click(); page.wait_for_timeout(120)
            ok_sel = page.locator('.gf-porte[aria-checked=true]').count() == 1
            if not ok_sel: ok('une seule porte choisie', False)
            combat = 'Combattre' in page.locator('.tr-action .btn').first.inner_text()
            page.locator('.tr-action .btn').first.dblclick(delay=5); page.wait_for_timeout(450)
            if combat:
                r2 = page.evaluate(ETAT)['run']; ok('profondeur %d : le combat ne compte qu\'une fois' % (r['prof'] + 1), r2 is None or r2['prof'] == r['prof'] + 1, r2 and r2['prof'])
                page.locator('.cb-haut button', has_text='Passer').click(); page.wait_for_timeout(500)
                page.locator('.cb-fin-i > .btn').first.click(); page.wait_for_timeout(350)
        elif ph in ('benir', 'veille', 'autel', 'colporteur', 'feu'):
            if ph == 'benir' and not recharge:
                recharge = True; av = page.evaluate(ETAT)['run']; page.reload(); page.wait_for_function('()=>window.AG&&AG.perso&&AG.perso()'); page.wait_for_timeout(500); lib.aller(page, 'profondeurs')
                ap = page.evaluate(ETAT)['run']; ok('recharger la page garde la descente et les bénédictions proposées', av == ap, (av, ap))
            c = page.locator('.gf-carte:not([disabled])')
            if ph == 'colporteur': page.locator('.tr-action .btn', has_text='Repartir').click()
            else:
                c.first.click(); page.wait_for_timeout(100); page.locator('.tr-action .btn').first.click()
            page.wait_for_timeout(450)
    e = page.evaluate(ETAT); ok('la descente avance sur plusieurs profondeurs (phases vues : %s)' % ', '.join(sorted(vus)), e['record'] >= 5, e['record'])
    ok('rien ne dépasse de l\'écran', not deb, deb[:3])
    if e['run']:
        if e['run']['ph'] != 'portes': page.evaluate("()=>{const r=AG.profondeurs.run(AG.perso()); r.ph='portes'; r.ch=null; AG.sauver(); AG.rafraichir();}"); page.wait_for_timeout(200)
        page.locator('.tr-action .btn', has_text='Remonter').click(); page.wait_for_timeout(250); page.locator('.modale .btn', has_text='Remonter').click(); page.wait_for_timeout(500)
        f = page.evaluate(ETAT); ok('remonter verse toute la besace', f['run'] is None and f['or'] - e['or'] == e['run']['or'], (e['or'], e['run']['or'], f['or']))
    page.locator('.tr-action .btn', has_text='Descente libre').click(); page.wait_for_timeout(400)
    g = page.evaluate(ETAT); ok('la descente suivante est libre et gratuite', g['run'] and not g['run']['rec'], g)
    lib.aller(page, 'tour'); ok('la tour mène aux Profondeurs', page.locator('.tr-tete >> text=Profondeurs').count() == 1)
    lib.aller(page, 'chambre'); ok('la chambre signale la descente en cours', page.locator('text=Descente en cours').count() == 1)
    print('erreurs console :', [x for x in err if 'favicon' not in x])
    if [x for x in err if 'favicon' not in x]: echecs += 1
    nav.close()
print('TOUT BON' if not echecs else 'DES ÉCHECS'); sys.exit(1 if echecs else 0)
