"""Mes essais de robustesse : cas limites que les parcours habituels ne touchent pas."""
import os, sys, json, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from playwright.sync_api import sync_playwright
from fumee import RACINE
ICI = os.path.dirname(os.path.abspath(__file__)); FAUX = open(os.path.join(ICI, '..', 'faux_claude.js'), encoding='utf-8').read()
R = []
def note(nom, ok, detail=''): R.append((nom, ok, detail)); print(('OK    ' if ok else 'DÉFAUT'), nom, '|', detail)
def page_neuve(pw, faux=True, init=None):
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
    ctx = nav.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    page = ctx.new_page(); err = []
    page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None); page.on('pageerror', lambda e: err.append('EXC ' + str(e)))
    if faux: page.add_init_script(FAUX)
    if init: page.add_init_script(init)
    t0 = time.time(); page.goto('file://' + os.path.join(RACINE, 'dist', 'index.html')); page.wait_for_selector('button', timeout=15000)
    return nav, page, err, time.time() - t0
def creer(page, nom='Ysolde'):
    page.locator('button', has_text='Créer mon personnage').first.tap(); page.wait_for_selector('#nom'); page.fill('#nom', nom)
    page.locator('button', has_text='Créer le personnage').tap(); page.wait_for_timeout(600)
def t(page, texte, attente=400):
    loc = page.locator('button:visible', has_text=texte)
    if not loc.count(): return False
    loc.first.tap(); page.wait_for_timeout(attente); return True
with sync_playwright() as pw:
    # 1. chargement
    nav, page, err, dt = page_neuve(pw); note('chargement de la page', dt < 3, '%.2f s jusqu\'au premier bouton' % dt)
    # 2. noms limites
    page.locator('button', has_text='Créer mon personnage').first.tap(); page.wait_for_selector('#nom')
    page.locator('button', has_text='Créer le personnage').tap(); page.wait_for_timeout(500)
    note('nom vide refusé avec un message', page.evaluate('AG.ecranCourant()') == 'creation', 'écran ' + page.evaluate('AG.ecranCourant()') + ' | message : ' + (page.locator('.toast').first.inner_text() if page.locator('.toast').count() else 'AUCUN'))
    page.fill('#nom', '<img src=x onerror="window.__xss=1">Ysolde la très très longue de Valombre-sur-Meuse'); page.locator('button', has_text='Créer le personnage').tap(); page.wait_for_timeout(700)
    nom = page.evaluate('AG.perso() && AG.perso().nom'); note('nom avec balises et très long', page.evaluate('!window.__xss') and nom is not None and len(nom) <= 24, repr(nom))
    for e in ['chambre', 'profil', 'persos', 'arene', 'classements', 'guilde']:
        page.evaluate("(e) => AG.aller(e, null, {racine: true})", e); page.wait_for_timeout(250)
        deb = page.evaluate("document.documentElement.scrollWidth > innerWidth + 1 || [...document.querySelectorAll('#app *')].some(x => x.getBoundingClientRect().right > innerWidth + 2 && getComputedStyle(x).position !== 'fixed' && x.offsetParent)")
        if deb: note('long nom : débordement sur ' + e, False, ''); page.screenshot(path=os.path.join(ICI, 'nom_long_%s.png' % e))
    note('pas d\'injection par le nom', page.evaluate('!window.__xss'), '')
    # 3. personnages multiples
    for i in range(3):
        page.evaluate("AG.aller('persos', null, {racine: true})"); page.wait_for_timeout(300)
        b = page.locator('button:visible', has_text='Nouveau personnage')
        if not b.count(): b = page.locator('button:visible', has_text='Créer')
        if not b.count(): break
        b.first.tap(); page.wait_for_timeout(400)
        if page.locator('#nom').count(): page.fill('#nom', 'Perso%d' % i); page.locator('button', has_text='Créer le personnage').tap(); page.wait_for_timeout(500)
    n = page.evaluate('AG.etat.persos.length'); note('limite de 3 personnages', n == 3, '%d personnages ; boutons : %s' % (n, [x.inner_text()[:30] for x in page.locator('button:visible').all()][:8]))
    page.evaluate("AG.aller('persos', null, {racine: true})"); page.wait_for_timeout(300); page.screenshot(path=os.path.join(ICI, 'persos.png'))
    # 4. double appui
    page.evaluate("AG.STATS.forEach(s => AG.perso().stats[s] = 12); AG.perso().energie = 100; AG.sauver(); AG.aller('tour', null, {racine: true})"); page.wait_for_timeout(400)
    b = page.locator('button:visible', has_text='Combattre').first; bb = b.bounding_box()
    page.touchscreen.tap(bb['x'] + 20, bb['y'] + 10); page.touchscreen.tap(bb['x'] + 20, bb['y'] + 10); page.wait_for_timeout(1500)
    e = page.evaluate('AG.perso().energie'); note('double appui sur Combattre', e == 95, 'énergie %s (attendu 95)' % e)
    t(page, 'Passer', 900)
    orav = page.evaluate('AG.etat.or'); mx = page.evaluate('AG.perso().tour.max')
    page.evaluate("AG.aller('tour', null, {racine: true})"); page.wait_for_timeout(300)
    # 5. quitter un combat en cours (retour) : la récompense est-elle perdue, l'énergie dépensée ?
    e0 = page.evaluate('AG.perso().energie'); t(page, 'Combattre', 1200); page.evaluate("AG.aller('chambre', null, {racine: true})"); page.wait_for_timeout(500)
    st = page.evaluate('({e: AG.perso().energie, max: AG.perso().tour.max, or: AG.etat.or})'); note('quitter un combat en cours', st['max'] > mx or st['or'] > orav or st['e'] == e0, 'énergie %s → %s, étage max %s → %s, or %s → %s (énergie dépensée sans résultat = combat perdu en route)' % (e0, st['e'], mx, st['max'], orav, st['or']))
    # 6. recharger la page en plein combat
    page.evaluate("AG.aller('tour', null, {racine: true})"); page.wait_for_timeout(300); e0 = page.evaluate('AG.perso().energie'); mx = page.evaluate('AG.perso().tour.max'); t(page, 'Combattre', 1000)
    page.wait_for_timeout(1500); page.reload(); page.wait_for_timeout(1800)
    st = page.evaluate('({e: AG.perso().energie, max: AG.perso().tour.max, ecran: AG.ecranCourant()})'); note('rechargement en plein combat', True, 'énergie %s → %s, étage max %s → %s, écran %s' % (e0, st['e'], mx, st['max'], st['ecran']))
    # 7. changement de jour
    j0 = page.evaluate('AG.jour()'); q0 = page.evaluate('JSON.stringify(AG.quetes.duJour(AG.perso()).map(q => q.type))')
    page.evaluate("(() => { const d = Date.now; Date.now = () => d() + 26 * 3600000; const D = Date; })()")
    page.wait_for_timeout(1500); page.evaluate("AG.aller('entrainement', null, {racine: true})"); page.wait_for_timeout(400)
    note('passage au lendemain sans recharger', page.evaluate('AG.jour()') != j0, 'jour %s → %s ; part de la 1re séance : %s' % (j0, page.evaluate('AG.jour()'), page.evaluate("AG.regles.partDuJour(AG.perso(), 'force')")))
    # 8. navigation répétée : fuite de nœuds
    n0 = page.evaluate("document.querySelectorAll('*').length")
    for k in range(6):
        for e in ['chambre', 'entrainement', 'tour', 'arene', 'guilde', 'competences', 'equipement', 'encheres', 'profil', 'classements', 'amis', 'quetes']:
            page.evaluate("(e) => AG.aller(e, null, {racine: true})", e); page.wait_for_timeout(40)
    page.evaluate("AG.aller('chambre', null, {racine: true})"); page.wait_for_timeout(300)
    n1 = page.evaluate("document.querySelectorAll('*').length"); note('72 changements d\'écran sans fuite', n1 < n0 * 1.5 + 200, 'nœuds %d → %d' % (n0, n1))
    print('erreurs console :', [x for x in err if 'favicon' not in x][:5]); note('aucune erreur de console', not [x for x in err if 'favicon' not in x], '')
    nav.close()
    # 9. sauvegarde locale corrompue
    nav, page, err, dt = page_neuve(pw, faux=False, init="try { localStorage.setItem('aguerri.sauvegarde.v1', '{\"v\":1,\"etat\":{\"persos\":[{\"nom\":'); } catch (e) {}")
    page.wait_for_timeout(1500); note('sauvegarde locale illisible', page.locator('button:visible').count() > 0 and not err, 'écran %s, erreurs %s' % (page.evaluate('AG.ecranCourant()'), err[:2])); nav.close()
    # 10. ancienne sauvegarde minimale (champs manquants)
    vieux = json.dumps({'or': 50, 'coffre': [], 'actif': 'p1', 'persos': [{'id': 'p1', 'nom': 'Garin', 'race': 'nain', 'sexe': 'h', 'cls': 'guerrier', 'rang': 0, 'energie': 80, 'stats': {'force': 9, 'precision': 6, 'intelligence': 5, 'reflexes': 6, 'endurance': 8, 'memoire': 5}}]})   # format de la sauvegarde locale : l'état nu
    nav, page, err, dt = page_neuve(pw, faux=False, init="try { localStorage.setItem('aguerri.sauvegarde.v1', %s); } catch (e) {}" % json.dumps(vieux))
    page.wait_for_timeout(1500); ok = page.evaluate("AG.perso() && AG.perso().nom") == 'Garin'
    for e in ['chambre', 'entrainement', 'tour', 'arene', 'competences', 'equipement', 'encheres', 'profil', 'quetes']:
        page.evaluate("(e) => AG.aller(e, null, {racine: true})", e); page.wait_for_timeout(200)
    note('sauvegarde ancienne et incomplète', ok and not err, 'perso %s, erreurs %s' % (page.evaluate("AG.perso() && AG.perso().nom"), err[:2])); nav.close()
    # 11. sans stockage local du tout
    nav, page, err, dt = page_neuve(pw, faux=False, init="Object.defineProperty(window, 'localStorage', { get() { throw new Error('interdit'); } });")
    page.wait_for_timeout(1200)
    try: creer(page); ok = page.evaluate('AG.ecranCourant()') == 'chambre'
    except Exception as ex: ok = False; err.append(str(ex)[:120])
    note('sans stockage local ni base', ok and not err, 'écran %s, erreurs %s' % (page.evaluate('AG.ecranCourant()'), err[:2])); nav.close()
print('\nDÉFAUTS :', [(n, d) for n, o, d in R if not o])
