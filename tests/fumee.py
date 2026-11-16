"""Essai de fumée du jeu assemblé : python3 tests/fumee.py [ecran,ecran...]
Crée un personnage, visite les écrans demandés, capture, affiche les erreurs."""
import sys, os, json
from playwright.sync_api import sync_playwright
ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.dirname(ICI); CAP = os.path.join(ICI, 'captures')
os.makedirs(CAP, exist_ok=True)
def ouvrir(pw, etat=None, h=844):
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
    ctx = nav.new_context(viewport={'width': 390, 'height': h}, device_scale_factor=1.5, has_touch=True, is_mobile=True)
    page = ctx.new_page(); err = []
    page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: err.append('EXCEPTION ' + str(e)))
    if etat is not None:
        page.add_init_script('try{localStorage.setItem("aguerri.sauvegarde.v1", %s)}catch(e){}' % json.dumps(json.dumps(etat)))
    page.goto('file://' + os.path.join(RACINE, 'dist', 'index.html'))
    return nav, page, err
def creer(page, nom='Ysolde', race='humain', sexe='f', cls='guerrier'):
    page.wait_for_selector('text=Créer mon personnage', timeout=15000)
    page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom')
    page.evaluate("""(o) => { const AG = window.AG; if (!AG.etat) AG.etat = AG.nouvelEtat(); AG.regles.creerPerso(o); AG.sauver(); AG.aller('chambre', null, {racine: true}); }""", {'nom': nom, 'race': race, 'sexe': sexe, 'cls': cls})
if __name__ == '__main__':
    ecrans = (sys.argv[1] if len(sys.argv) > 1 else 'chambre,entrainement,repos,quetes,reglages,persos').split(',')
    with sync_playwright() as pw:
        nav, page, err = ouvrir(pw)
        page.wait_for_selector('text=Créer mon personnage', timeout=15000); page.screenshot(path=os.path.join(CAP, 'app_bienvenue.png'))
        page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom'); page.screenshot(path=os.path.join(CAP, 'app_creation.png'))
        page.fill('#nom', 'Ysolde'); page.tap('text=Créer le personnage'); page.wait_for_timeout(500)
        for e in ecrans:
            page.evaluate("(e) => window.AG.aller(e, null, {racine: true})", e); page.wait_for_timeout(400)
            page.screenshot(path=os.path.join(CAP, 'app_%s.png' % e))
        print('erreurs', [x for x in err if 'favicon' not in x])
        nav.close()
