"""Première session au toucher, guidage suivi jusqu'au bout, à 390 x 844 et 360 x 640 :
création, séance (mini-jeu joué par un joueur automatique), profil, premier combat de tour, compétences, repos, fin du guide ;
puis personnage avancé (pas de guide), ancienne sauvegarde sans `guide`, masquer / relancer depuis les réglages, bulle du glossaire.
Captures : tests/captures/gd_*.png.   python3 tests/guide_ui.py"""
import os, sys, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from fumee import ouvrir, CAP, RACINE
ok = True
def verifier(nom, cond, detail=''):
    global ok
    print(('OK   ' if cond else 'ÉCHEC'), nom, detail); ok = ok and bool(cond)
def cap(page, nom, w): page.screenshot(path=os.path.join(CAP, 'gd_%s_%d.png' % (nom, w)))
def ecran(page): return page.evaluate('AG.ecranCourant()')
def guide(page): return page.evaluate("(() => { const g = document.querySelector('.guide'); return g ? g.innerText.replace(/\\n/g, ' | ') : null; })()")
def mis(page): return page.evaluate("[...document.querySelectorAll('.mise-en-avant')].map(e => e.innerText.replace(/\\n/g, ' ').slice(0, 40))")
def toucher(page, texte, n=0, attente=500, sel='button:visible'):
    loc = page.locator(sel, has_text=texte)
    if loc.count() <= n: print('   !! introuvable :', texte); return False
    loc.nth(n).scroll_into_view_if_needed(); loc.nth(n).tap(); page.wait_for_timeout(attente); return True
def jouer_seance(page):
    for i in range(140):
        page.wait_for_timeout(1500)
        if page.locator('.modale:visible').count(): return True
        z = page.locator('.jeu-zone')
        if z.count():
            b = z.first.bounding_box()
            if b: page.touchscreen.tap(b['x'] + b['width'] / 2, b['y'] + b['height'] * 0.6)
    return False

def parcours(pw, w, h):
    print('=== %d x %d ===' % (w, h))
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
    ctx = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1.5, has_touch=True, is_mobile=True)
    page = ctx.new_page(); err = []
    page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None); page.on('pageerror', lambda e: err.append('EXC ' + str(e)))
    page.goto('file://' + os.path.join(RACINE, 'dist', 'index.html'))
    page.wait_for_selector('text=Créer mon personnage', timeout=15000); page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom')
    cap(page, 'creation', w)
    page.fill('#nom', 'Ysolde'); toucher(page, 'Nain', attente=200); cap(page, 'creation_nain', w); toucher(page, 'Humain', attente=200)
    toucher(page, 'Créer le personnage', attente=900)
    # étape 1 : s'entraîner
    verifier('chambre + guide étape 1', ecran(page) == 'chambre' and 'étape 1 sur 5' in (guide(page) or ''), str(guide(page))[:80]); cap(page, 'chambre', w)
    verifier('bouton principal S\'entraîner mis en avant', any('entraîner' in x for x in mis(page)), str(mis(page)))
    # bulle de glossaire
    t = page.locator('.guide .terme').first; t.tap(); page.wait_for_timeout(300)
    verifier('bulle de définition ouverte', page.locator('.bulle').count() == 1 and 'Une des six valeurs' in page.locator('.bulle').inner_text()); cap(page, 'bulle', w)
    page.touchscreen.tap(w / 2, 40); page.wait_for_timeout(300)
    verifier('bulle fermée au toucher ailleurs', page.locator('.bulle').count() == 0)
    toucher(page, 'S\'entraîner', sel='button.mise-en-avant')
    verifier('écran entraînement + guide', ecran(page) == 'entrainement' and guide(page) is not None, str(mis(page))); cap(page, 'entrainement', w)
    verifier('carte de la caractéristique principale en évidence', any('Force' in x for x in mis(page)), str(mis(page)))
    toucher(page, 'Force', sel='button.mise-en-avant'); cap(page, 'fiche_seance', w)
    verifier('fiche de séance : repère de gain', 'repère' in page.locator('.modale').inner_text().lower())
    toucher(page, 'Commencer'); page.wait_for_timeout(800); cap(page, 'seance', w)
    verifier('aide sur la barre dorée', page.locator('.aide-hud').count() == 1)
    fini = jouer_seance(page); verifier('séance terminée', fini)
    cap(page, 'fin_seance', w)
    txt = page.locator('.modale').inner_text().replace('\n', ' | ')
    verifier('fin de séance : niveau réussi, avant → après, part du jour', 'Dernier niveau réussi' in txt and '→' in txt and 'Prochaine séance' in txt and len(txt.split()) < 120, txt[:200])
    verifier('« Rejouer » tient sur une ligne', page.evaluate("(() => { const b = [...document.querySelectorAll('.modale button')].find(x => x.innerText.startsWith('Rejouer')); if (!b) return false; return b.getBoundingClientRect().height < 70; })()"))
    d = page.evaluate('AG.etat.guide.dernier || null'); print('   gain mesuré :', d)
    toucher(page, 'Retour à l\'entraînement', attente=500); cap(page, 'retour_gain', w)
    if d and d['a'] > d['de']: verifier('+gain animé sur la carte', page.locator('.gain-vol').count() == 1, page.locator('.gain-vol').inner_text() if page.locator('.gain-vol').count() else '')
    page.wait_for_timeout(1500)
    toucher(page, 'Chambre', sel='.nav button'); 
    verifier('étape 2 : tour mis en avant (plus de « Voir mon profil »)', 'étape 2 sur 5' in (guide(page) or '') and any('tour' in x.lower() for x in mis(page)) and not any('Profil' in x for x in mis(page)), str(mis(page))); cap(page, 'chambre_tour', w)
    toucher(page, 'Monter dans la tour', sel='button.mise-en-avant', attente=900); verifier('tour ouverte', ecran(page) == 'tour'); cap(page, 'tour', w)
    toucher(page, 'Combattre', attente=1500); cap(page, 'combat', w)
    toucher(page, 'Passer', attente=1200); cap(page, 'combat_fin', w)
    corps = page.inner_text('#app').replace('\n', ' | ')
    verifier('fin de combat : objectif suivant', 'Objectif' in corps and 'épreuve du rang C' in corps.replace('\u00a0', ' '), corps[-260:])
    page.evaluate("document.querySelectorAll('.voile').forEach(v => v.remove()); AG.aller('chambre', null, {racine: true})"); page.wait_for_timeout(500)
    page.evaluate("(() => { const p = AG.perso(), O = AG.objets; if (!O.SLOTS.some(sl => !p.equip[sl] && AG.etat.coffre.some(o => o.slot === sl))) { const sl = O.SLOTS.find(x => !p.equip[x]); if (sl) AG.etat.coffre.push(O.generer({rang: 0, niv: 1, qualite: 1, slot: sl, graine: 31})); } AG.aller('chambre', null, {racine: true}); })()"); page.wait_for_timeout(500)
    if 'étape 3 sur 5' in (guide(page) or ''):
        verifier('étape 3 : équiper l\'objet gagné', any('quipement' in x for x in mis(page)), str(mis(page)) + ' ' + str(guide(page))[:120])
        toucher(page, 'quipement', sel='button.mise-en-avant', attente=800); verifier('équipement ouvert avec consigne', ecran(page) == 'equipement' and page.locator('.guide').count() == 1)
        page.evaluate("(() => { const p = AG.perso(); const o = AG.etat.coffre[AG.etat.coffre.length - 1]; if (o) AG.regles.equiper(p, o); AG.aller('chambre', null, {racine: true}); })()"); page.wait_for_timeout(500)
    else: print('   étape 3 passée : rien à équiper')
    verifier('étape 4 : compétences', 'étape 4 sur 5' in (guide(page) or '') and any('Compétences' in x for x in mis(page)), str(mis(page)))
    toucher(page, 'Compétences', sel='button.mise-en-avant', attente=800); verifier('compétences ouvertes', ecran(page) == 'competences')
    page.evaluate("AG.aller('chambre', null, {racine: true})"); page.wait_for_timeout(500)
    verifier('étape 5 : dormir', 'étape 5 sur 5' in (guide(page) or '') and any('Dormir' in x for x in mis(page)), str(mis(page))); cap(page, 'chambre_dormir', w)
    toucher(page, 'Dormir', sel='button.mise-en-avant', attente=700); verifier('repos ouvert', ecran(page) == 'repos'); cap(page, 'repos', w)
    toucher(page, 'Dormir 6', attente=800)
    verifier('guide terminé annoncé', ecran(page) == 'chambre' and 'Guide terminé' in (guide(page) or ''), str(guide(page))[:80]); cap(page, 'chambre_fin', w)
    toucher(page, 'Compris'); verifier('guide effacé', guide(page) is None and page.evaluate('AG.etat.guide.fini === true'))
    # deuxième séance avec un résultat fixé (niveau 6) : gain visible, bilan complet, +gain animé
    page.evaluate("AG.perso().repos = null; AG.perso().energie = 80; AG.sauver(); (() => { const d = AG.jeux.parStat('force'); d.lancer = (zone, o) => { setTimeout(() => o.surFin({niveau: 6, progression: 0.4}), 400); return {arreter() {}}; }; })(); AG.aller('entrainement', null, {racine: true})")
    page.wait_for_timeout(400); toucher(page, 'Force', sel='button.parch'); toucher(page, 'Commencer', attente=1500)
    txt = page.locator('.modale').inner_text().replace('\n', ' | '); cap(page, 'fin_seance_gain', w)
    verifier('bilan avec gain : « aurait donné plus », barre, avant → après', re.search(r'5,\d\d → ', txt) and 'Prochaine séance' in txt, txt[:420])
    verifier('« Niveau 6 » cohérent avec la fenêtre', 'Dernier niveau réussi | 6' in txt)
    toucher(page, 'Retour à l\'entraînement', attente=450); cap(page, 'retour_gain_anime', w)
    verifier('+gain animé sur la carte', page.locator('.gain-vol').count() == 1, page.locator('.gain-vol').inner_text() if page.locator('.gain-vol').count() else '')
    page.wait_for_timeout(1400)
    verifier('carte avec deux décimales', re.search(r'\b5,[0-9][0-9]\b', page.locator('button.parch', has_text='Force').first.inner_text()) is not None, page.locator('button.parch', has_text='Force').first.inner_text().replace('\n', ' '))
    cap(page, 'retour_gain_fin', w)
    # autres écrans : chambre endormie, lexique, réglages, persos, quêtes, épreuve
    for e in ['lexique', 'reglages', 'persos', 'quetes', 'epreuve']:
        page.evaluate("(e) => AG.aller(e, null, {racine: true})", e); page.wait_for_timeout(300); cap(page, e, w)
    # toast : ancré en bas, ne masque pas l'en-tête
    page.evaluate("AG.aller('chambre', null, {racine: true}); AG.ui.toast('Cervelière équipée')"); page.wait_for_timeout(300)
    r = page.evaluate("(() => { const t = document.querySelector('.toast').getBoundingClientRect(); return {haut: t.top, bas: t.bottom, h: innerHeight}; })()"); cap(page, 'toast', w)
    verifier('toast en bas de l\'écran', r['haut'] > r['h'] * 0.6, str(r))
    # masquer / relancer
    page.evaluate("AG.guide.relancer(); AG.aller('chambre', null, {racine: true})"); page.wait_for_timeout(300)
    verifier('guide relancé', 'étape 1 sur 5' in (guide(page) or ''))
    toucher(page, 'Masquer le guide'); verifier('guide masqué', guide(page) is None and page.evaluate('AG.etat.guide.masque === true'))
    page.evaluate("AG.aller('reglages', null, {racine: true})"); page.wait_for_timeout(300); cap(page, 'reglages_masque', w)
    toucher(page, 'Relancer le guide', attente=600); page.evaluate("AG.aller('chambre', null, {racine: true})"); page.wait_for_timeout(300)
    verifier('relancé depuis les réglages', guide(page) is not None and page.evaluate('AG.etat.guide.masque === false'))
    verifier('aucune erreur de console', not [x for x in err if 'favicon' not in x], str(err[:3]))
    nav.close()

def avance(pw, w, h):
    print('=== personnage avancé / ancienne sauvegarde ===')
    E = {'etat': None}
    # on fabrique un état avancé avec le jeu lui-même
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
    ctx = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1.5, has_touch=True, is_mobile=True)
    page = ctx.new_page(); err = []
    page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None); page.on('pageerror', lambda e: err.append('EXC ' + str(e)))
    page.goto('file://' + os.path.join(RACINE, 'dist', 'index.html')); page.wait_for_selector('text=Créer mon personnage', timeout=15000)
    etat = page.evaluate("""() => { AG.etat = AG.nouvelEtat(); const p = AG.regles.creerPerso({nom: 'Aldric', race: 'orc', sexe: 'h', cls: 'mage'});
      p.rang = 2; p.suivi.seances = 40; p.suivi.combats = 25; p.tour.max = 24; AG.STATS.forEach(s => p.stats[s] = 40); delete AG.etat.guide; return JSON.parse(JSON.stringify(AG.etat)); }""")
    nav.close()
    for nom, e in [('avancé sans champ guide (ancienne sauvegarde)', etat), ('avancé avec guide neuf', dict(etat, guide={'etape': 0}))]:
        nav, page, err = ouvrir(pw, e)
        page.wait_for_selector('.ecran', timeout=15000); page.wait_for_timeout(1200)
        verifier(nom + ' : pas de guide', ecran(page) == 'chambre' and guide(page) is None and page.locator('.mise-en-avant').count() == 0, str(guide(page)))
        verifier(nom + ' : état normalisé', page.evaluate('typeof AG.etat.guide === "object"'), page.evaluate('JSON.stringify(AG.etat.guide)'))
        if nom.startswith('avancé sans'):
            cap(page, 'avance', w)
            page.evaluate("document.querySelector('.ecran').scrollTop = 99999"); page.wait_for_timeout(300); cap(page, 'avance_bas', w)
            r = page.evaluate("(() => { const t = [...document.querySelectorAll('button')].filter(b => b.innerText.includes('Personnages'))[0].getBoundingClientRect(), n = document.querySelector('.nav').getBoundingClientRect(); return {bas: t.bottom, nav: n.top}; })()")
            verifier('« Personnages » entièrement visible au-dessus de la barre', r['bas'] <= r['nav'], str(r))
        page.evaluate("AG.aller('entrainement', null, {racine: true})"); page.wait_for_timeout(300)
        verifier(nom + ' : entraînement sans guide', guide(page) is None)
        verifier('aucune erreur de console', not [x for x in err if 'favicon' not in x], str(err[:3]))
        nav.close()

with sync_playwright() as pw:
    parcours(pw, 390, 844)
    parcours(pw, 360, 640)
    avance(pw, 390, 844)
print('TOUT OK' if ok else 'DES ÉCHECS')
sys.exit(0 if ok else 1)
