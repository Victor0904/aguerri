"""Partie complète avec le faux environnement d'artefact : création, entraînement, tour, équipement, arène, guilde, repos, épreuve, rechargement."""
import os, json, sys
from playwright.sync_api import sync_playwright
ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.dirname(ICI); CAP = os.path.join(ICI, 'captures')
FAUX = open(os.path.join(ICI, 'faux_claude.js'), encoding='utf-8').read()
def cap(page, nom): page.screenshot(path=os.path.join(CAP, 'e2e_%s.png' % nom))
def ecran(page): return page.evaluate('AG.ecranCourant()')
def aller(page, e): page.evaluate("(e) => { document.querySelectorAll('.voile').forEach(v => v.remove()); AG.aller(e, null, {racine: true}); }", e); page.wait_for_timeout(400)
def toucher(page, texte, n=0, attente=400):
    loc = page.locator('button:visible', has_text=texte)
    if loc.count() <= n: print('   !! bouton introuvable :', texte); return False
    loc.nth(n).tap(); page.wait_for_timeout(attente); return True
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
    ctx = nav.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    page = ctx.new_page(); err = []
    page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None); page.on('pageerror', lambda e: err.append('EXC ' + str(e)))
    page.add_init_script(FAUX)
    page.goto('file://' + os.path.join(RACINE, 'dist', 'index.html')); page.wait_for_selector('text=Créer mon personnage', timeout=15000)
    page.tap('text=Créer mon personnage'); page.fill('#nom', 'Ysolde'); page.tap('text=Créer le personnage'); page.wait_for_timeout(800)
    print('1. création → écran', ecran(page), '| total', page.evaluate('AG.regles.total(AG.perso())'), '| énergie', page.evaluate('AG.perso().energie'))

    # entraînement réel par l'interface (La forge, sans toucher : se termine sur les vies)
    aller(page, 'entrainement'); cap(page, 'entrainement')
    page.evaluate("AG.aller('seance', {stat: 'reflexes'})"); page.wait_for_timeout(1500); cap(page, 'seance')
    for i in range(45):
        page.wait_for_timeout(2000)
        if page.locator('.modale:visible').count(): break
        z = page.locator('.jeu-zone')
        if z.count():
            b = z.first.bounding_box()
            if b:
                page.touchscreen.tap(b['x'] + b['width'] / 2, b['y'] + b['height'] * 0.6)
        if page.locator('.modale:visible').count(): break
    cap(page, 'seance_fin')
    print('2. séance réflexes → modale :', page.locator('.modale:visible').first.inner_text().replace('\n', ' | ')[:230] if page.locator('.modale:visible').count() else 'AUCUNE', '| réflexes', page.evaluate('AG.perso().stats.reflexes'), '| énergie', page.evaluate('AG.perso().energie'))
    b = page.locator('.modale:visible button'); print('   boutons :', [b.nth(i).inner_text() for i in range(b.count())])
    if b.count(): b.last.tap(); page.wait_for_timeout(500)
    print('   écran après fermeture :', ecran(page))
    # autres séances par les règles
    r = page.evaluate("""() => { const p = AG.perso(), R = AG.regles, out = [];
      ['precision','intelligence','force','endurance','memoire','force','force'].forEach(s => {
        R.depenser(p, AG.COUT_SEANCE); const g = R.terminerSeance(p, s, {niveau: 8, progression: 0.5}); out.push(s + ':+' + (g.gain || g)); });
      AG.sauver(); return {out, energie: p.energie, total: R.total(p), peut: R.peutAgir(p, AG.COUT_SEANCE)}; }""")
    print('3. séances par les règles :', r)

    # tour
    page.evaluate('AG.perso().energie = 60; AG.sauver()')
    aller(page, 'tour'); cap(page, 'tour')
    for k in range(3):
        avant = page.evaluate('({or: AG.etat.or, max: AG.perso().tour.max, e: AG.perso().energie})')
        if not toucher(page, 'Combattre', attente=1500): break
        cap(page, 'combat_%d' % k)
        toucher(page, 'Passer', attente=900); cap(page, 'combat_fin_%d' % k)
        apres = page.evaluate('({or: AG.etat.or, max: AG.perso().tour.max, e: AG.perso().energie, coffre: AG.etat.coffre.length})')
        txt = page.locator('.cb-fin, .modale').first.inner_text().replace('\n', ' | ')[:200] if page.locator('.cb-fin, .modale').count() else page.inner_text('#app')[:200].replace('\n', ' | ')
        print('4.%d tour :' % k, avant, '→', apres, '|', txt)
        if not (toucher(page, 'Étage suivant') or toucher(page, 'Retour à la tour')): aller(page, 'tour')
        if ecran(page) != 'tour': aller(page, 'tour')
    # équipement : butin forcé, équiper, forger, boutique
    page.evaluate("""() => { const p = AG.perso(); AG.etat.or += 5000; for (let i = 0; i < 6; i++) AG.etat.coffre.push(AG.objets.generer({rang: 0, qualite: i % 3, graine: 100 + i})); AG.sauver(); }""")
    aller(page, 'equipement'); cap(page, 'equipement')
    r = page.evaluate("""() => { const p = AG.perso(), R = AG.regles, o = AG.etat.coffre[0]; const av = R.statsEff(p).stats.force + R.statsEff(p).stats.precision;
      const e = R.equiper(p, o); const porte = Object.keys(p.equip || {}).filter(k => p.equip[k]).length; const f = R.forger(o);
      const b = R.boutique(p); const a = b.length ? R.acheter(b[0]) : null;
      return {equiper: e, porte, forger: f, boutique: b.length, acheter: a, or: AG.etat.or, coffre: AG.etat.coffre.length, puissance: R.puissance(p)}; }""")
    print('5. équipement (règles) :', json.dumps(r, ensure_ascii=False)[:400])
    for o in ['Coffre', 'Forge', 'Boutique', 'Porté']:
        toucher(page, o); cap(page, 'equip_' + o)
    # compétences
    aller(page, 'competences'); cap(page, 'competences'); print('6. compétences → écran', ecran(page), '| équipées', page.evaluate('AG.perso().comps.equipees.map(c => c.id + ":" + c.mode)'))
    toucher(page, 'Essayer sur le mannequin', attente=1200); toucher(page, 'Passer', attente=800); cap(page, 'mannequin_fin')
    print('   mannequin :', page.inner_text('#app')[:260].replace('\n', ' | '))
    # arène
    page.evaluate('AG.perso().energie = 100; AG.sauver()')
    aller(page, 'arene'); cap(page, 'arene')
    av = page.evaluate('({pts: AG.perso().arene, e: AG.perso().energie})')
    toucher(page, 'Attaquer', attente=1500); cap(page, 'arene_combat'); toucher(page, 'Passer', attente=900); cap(page, 'arene_fin')
    print('7. arène :', json.dumps(av, ensure_ascii=False)[:160], '→', json.dumps(page.evaluate('({pts: AG.perso().arene, e: AG.perso().energie})'), ensure_ascii=False)[:200], '|', page.inner_text('#app')[:200].replace('\n', ' | '))
    aller(page, 'arene')
    # guilde
    aller(page, 'guilde'); cap(page, 'guilde0'); toucher(page, 'Rejoindre', attente=700); cap(page, 'guilde1')
    print('8. guilde :', page.evaluate('AG.etat.guilde && (AG.etat.guilde.id || AG.etat.guilde)'), '| onglets', [x.inner_text() for x in page.locator('.onglets button').all()])
    for o in [x.inner_text() for x in page.locator('.onglets button').all()]:
        toucher(page, o); cap(page, 'guilde_' + o.replace(' ', '_'))
    toucher(page, 'Accueil')
    if toucher(page, 'Attaquer le boss', attente=1500):
        cap(page, 'guilde_boss'); toucher(page, 'Passer', attente=900); cap(page, 'guilde_boss_fin'); print('   boss :', page.inner_text('#app')[-330:].replace('\n', ' | ')); aller(page, 'guilde')
    cap(page, 'guilde_apres_boss')
    g = page.locator('text=Guerre de guildes')
    if g.count(): g.first.tap(); page.wait_for_timeout(600)
    else: print('   !! pas de carte Guerre de guildes ; écran', ecran(page), '|', page.inner_text('#app')[:200].replace('\n', ' | '))
    cap(page, 'guilde_guerre')
    if toucher(page, 'Défier', attente=1500):
        toucher(page, 'Passer', attente=900); cap(page, 'guilde_guerre_fin'); print('   guerre :', page.inner_text('#app')[-300:].replace('\n', ' | ')); aller(page, 'guilde')
    print('   guilde après :', page.evaluate('JSON.stringify(AG.etat.guilde)'))
    # classements, amis, quêtes
    for e in ['classements', 'amis', 'quetes', 'profil']:
        aller(page, e); cap(page, e)
    print('9. quêtes :', page.evaluate('AG.quetes.duJour(AG.perso()).map(q => q.type + ":" + q.prog + "/" + q.but + (q.recu ? " reçu" : ""))'))
    toucher(page, 'Recevoir')
    # repos
    aller(page, 'repos'); cap(page, 'repos'); page.evaluate('AG.perso().energie = 20; AG.rafraichir()')
    toucher(page, 'Dormir', attente=700); cap(page, 'repos_dort')
    print('10. repos : dort', page.evaluate('AG.regles.dort(AG.perso())'), '| peut agir', page.evaluate('JSON.stringify(AG.regles.peutAgir(AG.perso(), 10))'))
    aller(page, 'entrainement'); cap(page, 'entrainement_dort'); aller(page, 'tour'); toucher(page, 'Combattre'); cap(page, 'tour_dort')
    page.evaluate('AG.perso().repos.debut -= 9 * 3600000; AG.sauver(); AG.rafraichir()'); aller(page, 'chambre'); page.wait_for_timeout(1300); cap(page, 'reveil')
    print('    après 9 h : état', page.evaluate('JSON.stringify(AG.regles.etatRepos(AG.perso()))'), '| énergie', page.evaluate('AG.perso().energie'), '| bonus', page.evaluate('JSON.stringify(AG.perso().bonusRepos)'))
    for t in ['Se réveiller', 'Réveiller', 'Se lever']:
        if toucher(page, t, attente=700): break
    cap(page, 'reveil2'); print('    après réveil : énergie', page.evaluate('AG.perso().energie'), '| bonus', page.evaluate('JSON.stringify(AG.perso().bonusRepos)')[:120])
    b = page.locator('.modale:visible button');  b.count() and (b.last.tap(), page.wait_for_timeout(300))
    # épreuve de rang
    page.evaluate("AG.STATS.forEach(s => AG.perso().stats[s] = 16); AG.sauver()")
    aller(page, 'epreuve'); cap(page, 'epreuve'); print('11. épreuve :', page.evaluate('JSON.stringify({ouverte: AG.regles.epreuveOuverte(AG.perso()), suivant: AG.regles.rangSuivant(AG.perso())})')[:300])
    r = page.evaluate("(() => { const p = AG.perso(); const r = AG.regles.reussirEpreuve(p); AG.sauver(); return {r, rang: p.rang}; })()"); print('    réussite forcée :', json.dumps(r, ensure_ascii=False)[:200])
    aller(page, 'chambre'); cap(page, 'chambre_fin')
    # rechargement
    page.wait_for_timeout(2500); page.evaluate('localStorage.removeItem("aguerri.sauvegarde.v1")'); page.reload(); page.wait_for_timeout(2000)
    print('12. rechargement sans copie locale : écran', ecran(page), '| perso', page.evaluate('AG.perso() && (AG.perso().nom + " rang " + AG.perso().rang + " étage " + AG.perso().tour.max)'), '| or', page.evaluate('AG.etat.or'), '| nuage', page.evaluate('AG.store.nuage'))
    print('erreurs', [e for e in err if 'favicon' not in e][:10])
    nav.close()
