"""Vérifie au doigt tous les choix : création (race, apparence, classe), onglets d'arène, de guilde, de classements, changement de classe."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from fumee import ouvrir, CAP
ok = True
def verifier(nom, cond, detail=''):
    global ok
    print(('OK   ' if cond else 'ÉCHEC'), nom, detail); ok = ok and cond
def btn(page, texte, n=0): return page.locator('button:visible', has_text=texte).nth(n)
with sync_playwright() as pw:
    nav, page, err = ouvrir(pw)
    page.wait_for_selector('text=Créer mon personnage'); page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom')
    page.fill('#nom', 'Maëlle')
    for race in ['Elfe', 'Nain', 'Orc', 'Minotaure', 'Revenant', 'Humain', 'Orc']:
        btn(page, race).tap(); page.wait_for_timeout(150)
        verifier('race ' + race, page.locator('button.choisi[aria-pressed=true] span', has_text=race).count() >= 1 and page.evaluate('(r) => !!document.querySelector("button.choisi") && [...document.querySelectorAll("button.choisi span")].some(s => s.textContent === r)', race), '| nom gardé : ' + page.input_value('#nom'))
    app = page.locator('.grille2 button'); app.nth(1).tap(); page.wait_for_timeout(150)
    verifier('apparence 2', page.locator('.grille2 button').nth(1).get_attribute('aria-pressed') == 'true')
    for cls in ['Mage', 'Archer', 'Barde', 'Paladin', 'Assassin']:
        page.locator('.grille3 button', has_text=cls).first.tap(); page.wait_for_timeout(150)
        verifier('classe ' + cls, page.locator('.grille3 button.choisi', has_text=cls).count() == 1)
    page.screenshot(path=os.path.join(CAP, 'choix_creation.png'))
    btn(page, 'Créer le personnage').tap(); page.wait_for_timeout(600)
    p = page.evaluate('({nom: AG.perso().nom, race: AG.perso().race, sexe: AG.perso().sexe, cls: AG.perso().cls})')
    verifier('personnage créé comme choisi', p == {'nom': 'Maëlle', 'race': 'orc', 'sexe': 'h', 'cls': 'assassin'}, str(p))
    page.screenshot(path=os.path.join(CAP, 'choix_chambre.png'))
    # arène
    page.evaluate("AG.aller('arene', null, {racine: true})"); page.wait_for_timeout(400)
    for o in ['Journal', 'Classement', 'Combattre']:
        btn(page, o).tap(); page.wait_for_timeout(250)
        verifier('arène onglet ' + o, page.evaluate('AG.ecranCourant()') in ('arene', 'classements') and (o != 'Journal' or page.locator('text=Choisis ton adversaire').count() == 0), '| écran ' + page.evaluate('AG.ecranCourant()'))
        if page.evaluate('AG.ecranCourant()') != 'arene': page.evaluate("AG.aller('arene', null, {racine: true})"); page.wait_for_timeout(300)
    noms = page.evaluate("[...document.querySelectorAll('.parch.ligne')].map(x => x.innerText.split('\\n')[0] + '/' + x.innerText.split('\\n')[1])")
    btn(page, 'Autres adversaires').tap(); page.wait_for_timeout(300)
    noms2 = page.evaluate("[...document.querySelectorAll('.parch.ligne')].map(x => x.innerText.split('\\n')[0] + '/' + x.innerText.split('\\n')[1])")
    verifier('autres adversaires', noms != noms2, str(noms) + ' → ' + str(noms2))
    # guilde
    page.evaluate("AG.aller('guilde', null, {racine: true})"); page.wait_for_timeout(400)
    btn(page, 'Rejoindre').tap(); page.wait_for_timeout(600)
    btn(page, 'Membres').tap(); page.wait_for_timeout(300)
    verifier('guilde onglet Membres', page.locator('text=Ce que la guilde t\'apporte').count() == 0); page.screenshot(path=os.path.join(CAP, 'choix_membres.png'))
    btn(page, 'Accueil').tap(); page.wait_for_timeout(300)
    verifier('guilde onglet Accueil', page.locator('text=Ce que la guilde t\'apporte').count() == 1)
    # classements
    page.evaluate("AG.aller('classements', null, {racine: true})"); page.wait_for_timeout(400)
    for o in ['Arène', 'Tour', 'Guildes', 'Rang']:
        btn(page, o).tap(); page.wait_for_timeout(250)
        verifier('classements onglet ' + o, page.locator('.onglets button.choisi, .onglets button[aria-selected=true], .onglets button[aria-pressed=true]', has_text=o).count() >= 1)
    for o in ['Amis', 'Guilde', 'Monde']:
        b = btn(page, o)
        if b.count(): b.tap(); page.wait_for_timeout(200)
    page.screenshot(path=os.path.join(CAP, 'choix_classements.png'))
    # changement de classe (profil)
    page.evaluate("AG.etat.or = 5000; AG.aller('profil', null, {racine: true})"); page.wait_for_timeout(400)
    page.evaluate("document.querySelectorAll('.sec-tete[aria-expanded=false]').forEach(b=>b.click())"); page.wait_for_timeout(200)   # sections du profil repliées par défaut
    btn(page, 'Choisir une classe').tap(); page.wait_for_timeout(400); page.screenshot(path=os.path.join(CAP, 'choix_classe.png'))
    m = page.locator('.modale:visible, .voile:visible'); print('   modale classe :', m.first.inner_text().replace('\n', ' | ')[:300] if m.count() else 'AUCUNE')
    b = page.locator('.voile button:visible', has_text='Mage')
    if b.count():
        b.first.tap(); page.wait_for_timeout(400)
        for t in ['Confirmer', 'Oui', 'Changer']:
            c = page.locator('.voile button:visible', has_text=t)
            if c.count(): c.first.tap(); page.wait_for_timeout(400); break
    verifier('changement de classe', page.evaluate('AG.perso().cls') == 'mage', '| classe ' + page.evaluate('AG.perso().cls') + ' | or ' + str(page.evaluate('AG.etat.or')))
    print('erreurs', err); print('TOUT EST BON' if ok and not err else 'DES ÉCHECS'); nav.close()
