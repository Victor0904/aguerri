"""Parcours de l'écran « Hôtel des ventes » : python3 tests/encheres_ui.py [largeur hauteur]"""
import sys, os, json
from playwright.sync_api import sync_playwright
ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.dirname(ICI); CAP = os.path.join(ICI, 'captures')
FAUX = open(os.path.join(ICI, 'faux_claude.js'), encoding='utf-8').read()
L = int(sys.argv[1]) if len(sys.argv) > 1 else 390; Ha = int(sys.argv[2]) if len(sys.argv) > 2 else 844
tag = '%dx%d' % (L, Ha)
def cap(page, nom): page.screenshot(path=os.path.join(CAP, 'ev_%s_%s.png' % (nom, tag)))
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
    ctx = nav.new_context(viewport={'width': L, 'height': Ha}, device_scale_factor=1.5, has_touch=True, is_mobile=True)
    page = ctx.new_page(); err = []
    page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None); page.on('pageerror', lambda e: err.append('EXC ' + str(e)))
    page.add_init_script('window.__fauxUid = "u_moi";'); page.add_init_script(FAUX)
    page.goto('file://' + os.path.join(RACINE, 'dist', 'index.html'))
    page.wait_for_selector('text=Créer mon personnage', timeout=15000)
    page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom'); page.fill('#nom', 'Ysolde'); page.tap('text=Créer le personnage'); page.wait_for_timeout(800)
    # or, objets dans le coffre, une vente d'un autre joueur dans la base partagée
    page.evaluate("""() => { const AG = window.AG, O = AG.objets; AG.etat.or = 20000; AG.perso().tour.max = 12;
      for (let i = 0; i < 4; i++) AG.etat.coffre.push(O.generer({niv: 10 + i, qualite: i % 4, graine: 500 + i}));
      const base = JSON.parse(localStorage.getItem('__fauxdb') || '{}'), t = Date.now();
      const o = O.generer({niv: 12, qualite: 2, graine: 4242});
      base['encheres/u_autre'] = {nom: 'Brunehaut', ventes: [{id: 'va1', objet: o, mise: Math.round(O.valeur(o) * 0.6), achat: Math.round(O.valeur(o) * 1.5), debut: t - 3600000, fin: t - 3600000 + 8 * 3600000}], closes: [], offres: []};
      localStorage.setItem('__fauxdb', JSON.stringify(base)); AG.sauver(); AG.aller('chambre', null, {racine: true}); }""")
    page.wait_for_timeout(500); cap(page, '01_chambre')
    page.tap('text=Hôtel des ventes'); page.wait_for_timeout(1500); cap(page, '02_acheter')
    print('statut :', page.inner_text('.ev-base'))
    print('lignes :', page.locator('.ev-ligne').count())
    page.evaluate("document.getElementById('vue').scrollTop = 600"); page.wait_for_timeout(200); cap(page, '03_acheter_bas')
    page.evaluate("document.getElementById('vue').scrollTop = 0")
    # filtre arme + tri
    page.evaluate("document.querySelectorAll('.sec-tete[aria-expanded=false]').forEach(b=>b.click())"); page.wait_for_timeout(200)   # filtres repliés par défaut
    page.tap('.ev-chips >> nth=0 >> text=Arme'); page.wait_for_timeout(300); cap(page, '04_filtre_arme')
    page.tap('.ev-chips >> nth=0 >> text=Tous'); page.wait_for_timeout(200)
    # fiche d'une vente de joueur
    for _ in range(6):   # liste paginée : tout afficher
        if page.locator('[data-plus]').count(): page.locator('[data-plus]').first.tap(); page.wait_for_timeout(200)
    page.locator('.ev-ligne', has_text='Brunehaut').first.tap(); page.wait_for_timeout(500); cap(page, '05_fiche_joueur')
    page.tap('text=Offre minimale'); page.tap('text=Faire l\'offre'); page.wait_for_timeout(500); cap(page, '06_fiche_apres_offre')
    page.tap('text=Fermer'); page.wait_for_timeout(300)
    # offre sur une vente de marchand
    page.locator('.ev-ligne').nth(3).tap(); page.wait_for_timeout(400); cap(page, '07_fiche_marchand')
    page.tap('text=Offre minimale'); page.tap('text=Faire l\'offre'); page.wait_for_timeout(300)
    page.tap('text=Fermer'); page.wait_for_timeout(300)
    page.tap('.ev-tabs >> text=Mes offres'); page.wait_for_timeout(400); cap(page, '08_mes_offres')
    page.tap('.ev-tabs >> text=Vendre'); page.wait_for_timeout(400); cap(page, '09_vendre')
    page.locator('.ev-ligne').first.tap(); page.wait_for_timeout(400); cap(page, '10_formulaire')
    page.tap('text=Ajouter un achat immédiat'); page.wait_for_timeout(200)
    page.tap('.ev-seg >> text=24 h'); page.wait_for_timeout(200); cap(page, '11_formulaire_achat')
    page.locator('.modale >> text=Mettre en vente').last.tap(); page.wait_for_timeout(500); cap(page, '12_vendre_apres')
    # le temps passe : 26 h
    page.evaluate("() => { const off = 26 * 3600000; AG.encheres._maintenant = () => Date.now() + off; AG.encheres.charger(true).then(() => { AG.encheres.regler(); AG.rafraichir(); }); }")
    page.wait_for_timeout(1200)
    page.tap('.ev-tabs >> text=À récupérer'); page.wait_for_timeout(500); cap(page, '13_a_recuperer')
    print('audit avant récupération :', page.evaluate('AG.encheres.audit()'))
    page.tap('text=Tout récupérer'); page.wait_for_timeout(500); cap(page, '14_recupere')
    print('audit après :', page.evaluate('AG.encheres.audit()'), '| coffre', page.evaluate('AG.etat.coffre.length'))
    # bouton depuis la fiche d'un objet du coffre
    page.evaluate("() => AG.aller('equipement', {onglet: 'coffre'}, {racine: true})"); page.wait_for_timeout(400)
    page.locator('.ob-ligne').first.tap(); page.wait_for_timeout(400); cap(page, '15_fiche_coffre')
    page.tap('text=Mettre aux enchères'); page.wait_for_timeout(600); cap(page, '16_depuis_coffre')
    print('écran :', page.evaluate('AG.ecranCourant()'))
    print('erreurs', [e for e in err if 'favicon' not in e and 'fonts.g' not in e and 'ERR_' not in e])
    nav.close()
