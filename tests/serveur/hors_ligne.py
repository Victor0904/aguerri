"""Jeu hors ligne : python3 tests/serveur/hors_ligne.py
Le serveur est vraiment arrêté : la page se recharge, les images s'affichent, un combat se joue ; au retour du serveur, la partie remonte sur le compte."""
import os, sys, json, subprocess, time, socket, tempfile, urllib.request
from playwright.sync_api import sync_playwright
ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.join(ICI, '..', '..')
ok = True
def verifier(nom, cond, detail=''):
    global ok
    print(('OK   ' if cond else 'ÉCHEC'), nom, '' if cond else detail); ok = ok and bool(cond)
s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
base = os.path.join(tempfile.mkdtemp(), 'essai.sqlite'); URL = 'http://127.0.0.1:%d/' % port
if not os.path.exists(os.path.join(RACINE, 'dist', 'index.html')): subprocess.run(['node', os.path.join(RACINE, 'outils', 'construire.js')], check=True, stdout=subprocess.DEVNULL)
def demarrer():
    p = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', os.path.join(RACINE, 'serveur', 'index.js')], env=dict(os.environ, PORT=str(port), AG_BASE=base), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        try: urllib.request.urlopen(URL + 'api/sante', timeout=1); return p
        except Exception: time.sleep(0.2)
    raise SystemExit('le serveur ne démarre pas')
def arreter(p): p.terminate(); p.wait(timeout=10)
srv = demarrer()
try:
    sw = urllib.request.urlopen(URL + 'sw.js'); verifier('le serveur sert /sw.js, jamais gardé en cache', 'javascript' in sw.headers['Content-Type'] and sw.headers['Cache-Control'] == 'no-cache')
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox']); err = []
        ctx = nav.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True); page = ctx.new_page(); page.on('pageerror', lambda e: err.append(str(e)))
        def ouvrir(): page.goto(URL); page.wait_for_function('window.AG && AG.ecranCourant && AG.ecranCourant()', timeout=15000); page.wait_for_timeout(300)
        ouvrir()
        r = page.evaluate("()=>AG.store.entrerCompte(true,'Essai_reseau','motdepasse-essai','').then(r=>r.ok)"); verifier('compte créé', r)
        page.evaluate("()=>{AG.etat=AG.nouvelEtat(); const p=AG.regles.creerPerso({nom:'Ysolde',race:'humain',sexe:'f',cls:'guerrier'}); if(AG.etat.persos.indexOf(p)<0) AG.etat.persos.push(p); AG.etat.actif=p.id; AG.etat.guide={etape:0,fini:true}; AG.STATS.forEach(s=>p.stats[s]=20); AG.sauver(); AG.aller('chambre',null,{racine:true});}")
        page.wait_for_timeout(2200)
        page.evaluate("()=>navigator.serviceWorker.ready.then(r=>r.active.postMessage('complet'))")
        total = len(os.listdir(os.path.join(RACINE, 'dist', 'img'))); n = 0
        for _ in range(60):
            n = page.evaluate("()=>caches.open('aguerri-images').then(c=>c.keys()).then(l=>l.length)")
            if n >= total: break
            page.wait_for_timeout(300)
        verifier('toutes les images sont copiées', n == total, [n, total])
        verifier('la page est copiée', page.evaluate("()=>caches.open('aguerri-page').then(c=>c.keys()).then(l=>l.length)") == 1)
        verifier('rien de /api dans les copies', page.evaluate("()=>caches.keys().then(l=>Promise.all(l.map(n=>caches.open(n).then(c=>c.keys())))).then(l=>l.flat().every(q=>q.url.indexOf('/api/')<0))"))

        arreter(srv); srv = None
        ouvrir(); page.wait_for_timeout(600)
        verifier('serveur arrêté : le jeu s\'ouvre quand même', page.evaluate("()=>AG.ecranCourant()") == 'chambre' and page.evaluate("()=>AG.perso().nom") == 'Ysolde')
        verifier('il sait qu\'il est hors ligne', page.evaluate("()=>AG.store.horsLigne && AG.store.nuage==='absent'"))
        page.evaluate("()=>AG.aller('tour',null,{racine:true})"); page.wait_for_timeout(500); page.locator('.tr-action button', has_text='Combattre').tap(); page.wait_for_timeout(900)
        cassees = page.evaluate("()=>[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)"); verifier('les images du combat s\'affichent', not cassees and page.locator('.cb-scene img').count() > 1, cassees)
        page.locator('.cb-haut button', has_text='Passer').tap(); page.wait_for_timeout(700); verifier('étage 1 gagné hors ligne', page.evaluate("()=>AG.perso().tour.max") == 1)
        page.evaluate("()=>AG.aller('reglages',null,{racine:true})"); page.wait_for_timeout(300); verifier('les réglages le disent', 'Hors ligne' in page.locator('#vue').inner_text())

        srv = demarrer(); page.evaluate("()=>window.dispatchEvent(new Event('online'))"); page.wait_for_timeout(2500)
        verifier('retour du réseau : reconnecté', page.evaluate("()=>AG.store.nuage==='actif' && !AG.store.horsLigne"))
        r = page.evaluate("()=>fetch('api/sauvegarde',{credentials:'same-origin'}).then(r=>r.json())"); verifier('la partie jouée hors ligne est sur le compte', r['etat']['persos'][0]['tour']['max'] == 1, str(r)[:120])

        arreter(srv); srv = None   # coupure en cours de jeu
        page.evaluate("()=>{AG.etat.or=777; AG.sauver(); AG.store.pousser();}"); page.wait_for_timeout(500); verifier('coupure en jeu : notée', page.evaluate("()=>AG.store.horsLigne && AG.store.nuage==='actif'"))
        page.evaluate("()=>AG.aller('reglages',null,{racine:true})"); page.wait_for_timeout(300)
        b = page.locator('button', has_text='Me déconnecter'); b = b if b.count() else page.locator('button', has_text='Se déconnecter')
        if b.count():
            b.first.tap(); page.wait_for_timeout(400); c = page.locator('.modale button.or, .modale button', has_text='éconnecter')
            if c.count(): c.last.tap()
            page.wait_for_timeout(700)
        verifier('se déconnecter sans réseau n\'efface rien', b.count() > 0 and page.evaluate("()=>AG.etat.or===777 && !!localStorage.getItem('aguerri.sauvegarde.v1')"), b.count())
        srv = demarrer(); page.evaluate("()=>window.dispatchEvent(new Event('online'))"); page.wait_for_timeout(1800)
        r = page.evaluate("()=>fetch('api/sauvegarde',{credentials:'same-origin'}).then(r=>r.json())"); verifier('ce qui attendait est envoyé', r['etat']['or'] == 777, r['etat']['or'])
        verifier('aucune erreur', not err, err); nav.close()
finally:
    if srv: arreter(srv)
print('TOUT OK' if ok else 'DES ÉCHECS'); sys.exit(0 if ok else 1)
