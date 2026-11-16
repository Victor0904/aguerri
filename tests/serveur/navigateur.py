"""Le jeu servi par son serveur, dans un vrai navigateur (toucher, 390 x 844) : python3 tests/serveur/navigateur.py
Inscription, création du personnage, sauvegarde sur le serveur, rechargement, second appareil, déconnexion, jeu sans compte puis rattachement,
mauvais mot de passe, mot de passe changé, compte supprimé. Captures : tests/serveur/captures/."""
import os, sys, json, subprocess, time, socket, tempfile, urllib.request
from playwright.sync_api import sync_playwright
ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.join(ICI, '..', '..'); CAP = os.path.join(ICI, 'captures'); os.makedirs(CAP, exist_ok=True)
ok = True
def verifier(nom, cond, detail=''):
    global ok
    print(('OK   ' if cond else 'ÉCHEC'), nom, detail); ok = ok and bool(cond)
def port_libre():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p
def ecran(page): return page.evaluate('AG.ecranCourant()')
def toucher(page, texte, attente=500, sel='button:visible'):
    loc = page.locator(sel, has_text=texte)
    if loc.count() == 0: print('   !! introuvable :', texte); return False
    loc.first.scroll_into_view_if_needed(); loc.first.tap(); page.wait_for_timeout(attente); return True
def remplir(page, sel, texte): page.locator(sel).fill(texte)
def api(page, chemin): return page.evaluate("(c) => fetch(c, {credentials:'same-origin'}).then(r => r.json())", chemin)
def creer_perso(page, nom):
    if ecran(page) == 'bienvenue': toucher(page, 'Créer mon personnage')
    remplir(page, '#nom', nom); toucher(page, 'Créer le personnage', 900)

port = port_libre(); base = os.path.join(tempfile.mkdtemp(), 'essai.sqlite'); URL = 'http://127.0.0.1:%d/' % port
subprocess.run(['node', os.path.join(RACINE, 'outils', 'construire.js')], check=True, stdout=subprocess.DEVNULL)
srv = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', os.path.join(RACINE, 'serveur', 'index.js')], env=dict(os.environ, PORT=str(port), AG_BASE=base, AG_ADMIN_CLE='cle-essai'), stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
for _ in range(50):
    try: urllib.request.urlopen(URL + 'api/sante', timeout=1); break
    except Exception: time.sleep(0.2)
try:
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox'])
        def appareil():
            ctx = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1.5, has_touch=True, is_mobile=True)
            page = ctx.new_page(); err = []
            # un 401 est la réponse attendue à un mauvais mot de passe ou à une session fermée : le navigateur l'écrit dans sa console, ce n'est pas une erreur du jeu
            page.on('console', lambda m: err.append(m.text) if m.type == 'error' and 'fonts.g' not in m.text and 'ERR_' not in m.text and '401' not in m.text else None)
            page.on('response', lambda r: err.append('%d %s' % (r.status, r.url)) if r.status in (404, 500) else None)
            page.on('pageerror', lambda e: err.append(str(e)))
            page.goto(URL); page.wait_for_function('window.AG && AG.ecranCourant && AG.ecranCourant()', timeout=15000); page.wait_for_timeout(400)
            return ctx, page, err
        # ---------- premier appareil : inscription
        c1, p1, e1 = appareil()
        verifier('arrivée : écran de compte', ecran(p1) == 'compte', ecran(p1)); p1.screenshot(path=os.path.join(CAP, 'compte_creation.png'))
        verifier('formulaire reconnu par les gestionnaires de mots de passe', p1.evaluate("document.querySelector('#cp-pseudo').autocomplete + '|' + document.querySelector('#cp-mdp').autocomplete + '|' + document.querySelector('#cp-mdp').type") == 'username|new-password|password')
        remplir(p1, '#cp-pseudo', 'Ys'); remplir(p1, '#cp-mdp', 'motdepasse1'); toucher(p1, 'Créer mon compte')
        verifier('pseudo trop court : message, on reste sur l\'écran', ecran(p1) == 'compte' and '3 caractères' in p1.locator('#cp-erreur').inner_text(), p1.locator('#cp-erreur').inner_text())
        remplir(p1, '#cp-pseudo', 'Ysolde'); remplir(p1, '#cp-mdp', 'court'); toucher(p1, 'Créer mon compte')
        verifier('mot de passe trop court : message', '8 caractères' in p1.locator('#cp-erreur').inner_text())
        remplir(p1, '#cp-mdp', 'motdepasse1'); toucher(p1, 'Créer mon compte', 1500)
        verifier('compte créé : écran de bienvenue', ecran(p1) == 'bienvenue', ecran(p1))
        verifier('session ouverte', (api(p1, 'api/moi').get('compte') or {}).get('pseudo') == 'Ysolde')
        creer_perso(p1, 'Ysolde'); verifier('personnage créé : chambre', ecran(p1) == 'chambre', ecran(p1))
        p1.wait_for_timeout(2600)
        s = api(p1, 'api/sauvegarde'); verifier('la partie est sur le serveur', bool(s.get('etat')) and s['etat']['persos'][0]['nom'] == 'Ysolde')
        p1.evaluate("AG.etat.or = 137; AG.sauver()"); p1.wait_for_timeout(2600)
        verifier('un changement suit sur le serveur', api(p1, 'api/sauvegarde')['etat']['or'] == 137)
        p1.reload(); p1.wait_for_function('window.AG && AG.ecranCourant && AG.ecranCourant()'); p1.wait_for_timeout(1200)
        verifier('après rechargement : chambre, toujours connecté', ecran(p1) == 'chambre' and p1.evaluate("AG.store.nuage + '|' + (AG.store.compte||{}).pseudo") == 'actif|Ysolde', p1.evaluate("AG.store.nuage"))
        p1.evaluate("AG.social && AG.social.publier && AG.social.publier(true)"); p1.wait_for_timeout(3600)
        a = api(p1, 'api/partage/arene'); verifier('fiche d\'arène publiée', len(a.get('docs', [])) == 1 and a['docs'][0]['nom'] == 'Ysolde', json.dumps(a)[:120])
        # ---------- second appareil : connexion
        c2, p2, e2 = appareil()
        verifier('second appareil : écran de compte', ecran(p2) == 'compte')
        toucher(p2, 'J\'ai déjà un compte'); p2.screenshot(path=os.path.join(CAP, 'compte_connexion.png'))
        remplir(p2, '#cp-pseudo', 'Ysolde'); remplir(p2, '#cp-mdp', 'pas-le-bon-mot'); toucher(p2, 'Me connecter', 1200)
        verifier('mauvais mot de passe : message, pas d\'entrée', ecran(p2) == 'compte' and 'incorrect' in p2.locator('#cp-erreur').inner_text(), p2.locator('#cp-erreur').inner_text())
        verifier('le pseudo saisi est conservé après l\'erreur', p2.locator('#cp-pseudo').input_value() == 'Ysolde')
        remplir(p2, '#cp-mdp', 'motdepasse1'); toucher(p2, 'Me connecter', 1800)
        verifier('connexion : la partie du compte est là', ecran(p2) == 'chambre' and p2.evaluate("AG.etat.or") == 137 and p2.evaluate("AG.perso().nom") == 'Ysolde', ecran(p2))
        # réglages : bloc compte, mot de passe, déconnexion
        p2.evaluate("AG.aller('reglages')"); p2.wait_for_timeout(500); p2.screenshot(path=os.path.join(CAP, 'reglages_compte.png'), full_page=True)
        verifier('réglages : bloc Compte avec le pseudo', p2.locator('.etiquette', has_text='Ysolde').count() == 1)
        toucher(p2, 'Mot de passe'); remplir(p2, '#cp-ancien', 'motdepasse1'); remplir(p2, '#cp-nouveau', 'nouveau-secret-9'); toucher(p2, 'Changer', 1500)
        verifier('mot de passe changé', p2.locator('.modale').count() == 0)
        p1.evaluate("AG.etat.or = 138; AG.sauver()"); p1.wait_for_timeout(2800)
        verifier('le premier appareil est déconnecté par le changement, la partie continue sur l\'appareil', p1.evaluate("AG.store.nuage") == 'deconnecte' and ecran(p1) == 'chambre', p1.evaluate("AG.store.nuage"))
        toucher(p2, 'Me déconnecter', 1800)
        verifier('déconnexion : retour à l\'écran de compte, partie retirée de l\'appareil', ecran(p2) == 'compte' and p2.evaluate("localStorage.getItem('aguerri.sauvegarde.v1')") is None and api(p2, 'api/moi')['compte'] is None, ecran(p2))
        # ---------- troisième appareil : sans compte, puis rattachement
        c3, p3, e3 = appareil()
        toucher(p3, 'Jouer sans compte'); verifier('sans compte : écran de bienvenue', ecran(p3) == 'bienvenue')
        creer_perso(p3, 'Garin'); verifier('sans compte : chambre', ecran(p3) == 'chambre')
        p3.reload(); p3.wait_for_function('window.AG && AG.ecranCourant && AG.ecranCourant()'); p3.wait_for_timeout(1000)
        verifier('sans compte : la partie tient sur l\'appareil après rechargement', ecran(p3) == 'chambre' and p3.evaluate("AG.perso().nom") == 'Garin' and p3.evaluate("AG.store.nuage") == 'deconnecte')
        p3.evaluate("AG.aller('reglages')"); p3.wait_for_timeout(400)
        toucher(p3, 'Créer un compte ou me connecter'); verifier('depuis les réglages : écran de compte avec retour', ecran(p3) == 'compte')
        remplir(p3, '#cp-pseudo', 'Garin'); remplir(p3, '#cp-mdp', 'motdepasse-garin'); remplir(p3, '#cp-email', 'garin@exemple.fr'); toucher(p3, 'Créer mon compte', 2500)
        verifier('compte créé depuis une partie sans compte : on reste dans sa partie', ecran(p3) == 'chambre' and p3.evaluate("AG.perso().nom") == 'Garin')
        p3.wait_for_timeout(1500); s3 = api(p3, 'api/sauvegarde'); verifier('la partie locale est rattachée au compte', bool(s3.get('etat')) and s3['etat']['persos'][0]['nom'] == 'Garin')
        # connexion à un compte qui a déjà une partie, depuis un appareil qui en a une autre
        c4, p4, e4 = appareil()
        toucher(p4, 'Jouer sans compte'); creer_perso(p4, 'Maëlle'); p4.evaluate("AG.aller('compte', { mode: 'connexion' })"); p4.wait_for_timeout(400)
        remplir(p4, '#cp-pseudo', 'Garin'); remplir(p4, '#cp-mdp', 'motdepasse-garin'); toucher(p4, 'Me connecter', 1800)
        verifier('deux parties : le joueur est prévenu avant tout remplacement', p4.locator('.modale', has_text='Deux parties').count() == 1 and p4.evaluate("AG.perso().nom") == 'Maëlle'); p4.screenshot(path=os.path.join(CAP, 'deux_parties.png'))
        toucher(p4, 'Annuler et rester sans compte', 1200)
        verifier('annulation : la partie locale est intacte et personne n\'est connecté', p4.evaluate("AG.perso().nom") == 'Maëlle' and api(p4, 'api/moi')['compte'] is None)
        # suppression du compte
        p3.evaluate("AG.aller('reglages')"); p3.wait_for_timeout(400); toucher(p3, 'Supprimer mon compte')
        remplir(p3, '#cp-suppr', 'motdepasse-garin'); toucher(p3, 'Supprimer', 1800, sel='.modale button:visible')
        verifier('compte supprimé : écran de compte', ecran(p3) == 'compte' and api(p3, 'api/moi')['compte'] is None, ecran(p3))
        toucher(p3, 'J\'ai déjà un compte'); remplir(p3, '#cp-pseudo', 'Garin'); remplir(p3, '#cp-mdp', 'motdepasse-garin'); toucher(p3, 'Me connecter', 1200)
        verifier('le compte supprimé n\'existe plus', ecran(p3) == 'compte' and 'incorrect' in p3.locator('#cp-erreur').inner_text())
        req = urllib.request.Request(URL + 'api/admin/controles', headers={'X-Admin-Cle': 'cle-essai'}); adm = json.loads(urllib.request.urlopen(req, timeout=5).read())
        verifier('aucun de ces joueurs honnêtes n\'a été inquiété par l\'anti-triche', not adm['controles'] and not adm['suspects'], json.dumps(adm['controles'])[:300])
        verifier('aucune erreur de console', not (e1 + e2 + e3 + e4), str((e1 + e2 + e3 + e4)[:4]))
        nav.close()
finally:
    srv.terminate()
print('TOUT OK' if ok else 'DES ÉCHECS'); sys.exit(0 if ok else 1)
