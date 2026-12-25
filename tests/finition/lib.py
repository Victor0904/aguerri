"""Outils communs des mesures de finition (cibles, textes, débords, hauteurs).
Parcourt tous les écrans du jeu assemblé (dist/index.html) dans deux états (neuf, rangS) et deux tailles.
Usage d'un script : python3 tests/finition/cibles.py [neuf|rangS|tous] [390|360|tous] [ecran,ecran]"""
import os, sys, json, time, re
from playwright.sync_api import sync_playwright
ICI = os.path.dirname(os.path.abspath(__file__)); TESTS = os.path.dirname(ICI); RACINE = os.path.dirname(TESTS)
CAP = os.path.join(ICI, 'captures'); os.makedirs(CAP, exist_ok=True)
FAUX = open(os.path.join(TESTS, 'faux_claude.js'), encoding='utf-8').read()
TAILLES = {'390': (390, 844), '360': (360, 640), '300': (300, 533)}   # 300 = 360 avec texte zoomé à 120 %

def args():
    etats = sys.argv[1] if len(sys.argv) > 1 else 'tous'
    tailles = sys.argv[2] if len(sys.argv) > 2 else 'tous'
    only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
    return (['neuf', 'rangS'] if etats == 'tous' else etats.split(',')), (['390', '360'] if tailles == 'tous' else tailles.split(',')), only

def ouvrir(pw, w, h, init=''):
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
    ctx = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=True, is_mobile=True)
    page = ctx.new_page(); err = []
    page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: err.append('EXC ' + str(e)))
    page.add_init_script('window.__fauxUid="u_moi";')
    page.add_init_script(FAUX)
    if init: page.add_init_script(init)
    page.goto('file://' + os.path.join(os.environ.get('AG_DIST', os.path.join(RACINE, 'dist')), 'index.html'))
    return nav, page, err

CREER = """() => { const AG = window.AG; if (!AG.etat) AG.etat = AG.nouvelEtat(); AG.regles.creerPerso({nom:'Ysolde', race:'humain', sexe:'f', cls:'guerrier'}); AG.sauver(); AG.aller('chambre', null, {racine:true}); }"""
RANG_S = """() => { const AG=window.AG,O=AG.objets,R=AG.regles,p=AG.perso(); AG.etat.or=250000; AG.etat.fragments=400;
  AG.STATS.forEach((s,i)=>p.stats[s]=100+i*7); p.rang=4; p.tour.max=47; p.energie=100;
  for(let i=0;i<40;i++) AG.etat.coffre.push(O.generer({rang:Math.min(4,i%5),niv:30+(i%15),qualite:i%5,graine:900+i}));
  const slots=O.SLOTS; slots.slice(0,5).forEach((s,i)=>{ const o=O.generer({rang:4,niv:40,qualite:i%5,slot:s,graine:1200+i}); p.equip[s]=o; });
  p.comps.equipees = R.configDefaut(p);
  try { for (let i=0;i<4;i++) R.rangerPreset(p, i, 'Réglage '+(i+1)); } catch(e) {}
  const base=JSON.parse(localStorage.getItem('__fauxdb')||'{}'),t=Date.now();
  for(let j=0;j<3;j++){const o=O.generer({niv:30+j,qualite:2+(j%3),graine:4300+j});
   base['encheres/u_a'+j]={nom:['Brunehaut','Gaspard le Roux','Aliénor'][j],ventes:[{id:'va'+j,objet:o,mise:Math.round(O.valeur(o)*0.6),achat:Math.round(O.valeur(o)*1.5),debut:t-3600000,fin:t+(2+j)*3600000}],closes:[],offres:[]};}
  localStorage.setItem('__fauxdb',JSON.stringify(base)); AG.sauver(); }"""
NETTOYER = "document.querySelectorAll('.voile,.bulle').forEach(v=>v.remove());document.getElementById('toasts')&&(document.getElementById('toasts').innerHTML='')"

JOUER_ETAGE = """() => { const AG = window.AG, p = AG.perso(), e = AG.tour.etage(Math.max(1,Math.min(3,(p.tour.max||0)+1)));
  AG.combatUI.jouer({ titre: 'Tour, étage 3', a: AG.regles.combattant(p), b: e.combattant, spriteA: AG.sprite(p), spriteB: e.sprite, teinteB: e.teinte, decor: 'combat', graine: 777,
    surFin: (res) => ({ lignes: [AG.el('span', {text: 'Or gagné : 26'})], actions: [{ texte: 'Retour à la tour', surClic: () => AG.retour() }] }) }); }"""
ANALYSE = """() => { const AG = window.AG;
 const mk = (cls, total, comps) => { const p = AG.combat.CLASSES[cls].stats, s = {}; AG.combat.STATS.forEach(k => s[k] = total * (p.indexOf(k) >= 0 ? 0.3 : 0.1)); return { nom: 'Ysolde', cls, stats: s, competences: comps, effets: [] }; };
 const comps = AG.competences.configParDefaut('mage', 4);
 const a = mk('mage', 500, comps), b = AG.tour.etage(30).combattant;
 const resultat = AG.combat.simuler(a, b, 777);
 AG.analyse.ouvrir({ resultat, a, b, titre: 'Tour, étage 30' }); }"""

def preparer_arene(page):
    """Un combat d'arène perdu ou gagné remplit le journal (boutons Revoir / Revanche)."""
    try:
        aller(page, 'arene')
        page.evaluate("()=>{const b=[...document.querySelectorAll('#vue button')].find(b=>/Attaquer/.test(b.innerText)&&!b.disabled); b&&b.click();}"); page.wait_for_timeout(1500)
        page.evaluate("()=>{const b=[...document.querySelectorAll('.cb-haut button')].find(b=>/Passer/.test(b.innerText)); b&&b.click();}"); page.wait_for_timeout(1200)
        page.evaluate("()=>{const b=[...document.querySelectorAll('button')].find(b=>/Retour à l/.test(b.innerText)); b&&b.click();}"); page.wait_for_timeout(600)
    except Exception as ex: print('  (préparer arène :', str(ex)[:80], ')')

def aller(page, ecran, params=None):
    page.evaluate(NETTOYER)
    page.evaluate("()=>{ if(window.AG&&AG.ui){ AG.ui._sections={}; AG.ui._pages={}; } }")   # chaque scène repart des valeurs par défaut (sections fermées)
    page.evaluate("([e,p])=>window.AG.aller(e,p,{racine:true})", [ecran, params]); page.wait_for_timeout(700)

def ouvrir_tout(page):
    """Déplie les sections repliables (aria-expanded=false) pour mesurer aussi leur contenu."""
    for _ in range(8):
        n = page.evaluate("""() => { let n=0; document.querySelectorAll('#app [aria-expanded=false]').forEach(b=>{ if(b.checkVisibility && b.checkVisibility()){ b.click(); n++; } });
          document.querySelectorAll('#app details:not([open])').forEach(d=>{d.open=true;n++});
          document.querySelectorAll('#app [data-plus]').forEach(b=>{ if(b.checkVisibility && b.checkVisibility()){ b.click(); n++; } }); return n; }""")
        if not n: break
        page.wait_for_timeout(150)

def onglets(page):
    return page.evaluate("() => [...document.querySelectorAll('#vue .onglets')].map(g=>[...g.querySelectorAll('button')].map(b=>b.innerText.trim()))")

def scenes(page, etat, only=None):
    """Générateur : prépare chaque scène, puis rend (nom). L'appelant mesure."""
    def ok(n): return only is None or n.split(':')[0].split('>')[0] in only
    ecrans = ['persos', 'chambre', 'entrainement', 'epreuve', 'repos', 'profil', 'quetes', 'objectifs', 'lexique', 'reglages', 'tour', 'competences', 'equipement', 'encheres', 'arene', 'guilde', 'classements', 'amis', 'profondeurs', 'bestiaire']
    for e in ecrans:
        if not ok(e): continue
        aller(page, e); yield e
        # onglets du premier groupe
        try:
            gs = onglets(page)
            for gi, g in enumerate(gs[:2]):
                for ti, t in enumerate(g):
                    aller(page, e)
                    page.evaluate("([gi,ti])=>{const b=document.querySelectorAll('#vue .onglets')[gi].querySelectorAll('button')[ti]; b.click();}", [gi, ti]); page.wait_for_timeout(500)
                    yield '%s:%s' % (e, t)
        except Exception as ex:
            print('  (onglets %s : %s)' % (e, str(ex)[:80]))
    if ok('entrainement'):
        aller(page, 'entrainement')
        page.evaluate("()=>{const c=[...document.querySelectorAll('#vue button')].find(b=>/Force/.test(b.innerText)); c&&c.click();}"); page.wait_for_timeout(500); yield 'entrainement>fiche'
        page.evaluate(NETTOYER)
    if ok('chambre'):
        aller(page, 'chambre'); page.evaluate("()=>{const t=document.querySelector('#vue .terme'); t&&t.click();}"); page.wait_for_timeout(400); yield 'chambre>bulle'
        page.evaluate(NETTOYER)
    if ok('seance'):
        aller(page, 'seance', {'stat': 'force'}); page.wait_for_timeout(500); yield 'seance'
    if ok('competences'):
        aller(page, 'competences'); page.evaluate("()=>{const b=[...document.querySelectorAll('#vue button')].find(b=>/Comparer deux/.test(b.innerText)); b&&b.click();}"); page.wait_for_timeout(700); yield 'comparer'
        page.evaluate(NETTOYER)
    if ok('bestiaire'):
        aller(page, 'bestiaire'); page.evaluate("()=>{const c=document.querySelector('.bt-carte'); c&&c.click();}"); page.wait_for_timeout(400); yield 'bestiaire>fiche'
        aller(page, 'tour'); page.evaluate("()=>{const c=document.querySelector('button.tr-sect'); c&&c.click();}"); page.wait_for_timeout(400); yield 'bestiaire>chapitre'
        page.evaluate(NETTOYER)
    if ok('profondeurs') and page.evaluate("()=>AG.profondeurs.ouvert(AG.perso())"):
        # une descente entière, phase par phase, avec les vraies règles
        page.evaluate("()=>{const p=AG.perso(); p.energie=100; AG.profondeurs.descendre(p, false);}")
        vues = {}
        for k in range(40):
            ph = page.evaluate("()=>{const r=AG.profondeurs.run(AG.perso()); return r&&r.ph;}")
            if not ph: break
            if not vues.get(ph): vues[ph] = 1; aller(page, 'profondeurs'); yield 'profondeurs>' + ph
            page.evaluate("""()=>{const D=AG.profondeurs,p=AG.perso(),r=D.run(p),ph=r.ph;
              if(ph==='benir'||ph==='veille') D.benir(p,r.ch[0]);
              else if(ph==='feu') D.dormir(p); else if(ph==='autel') D.sceller(p,null); else if(ph==='colporteur') D.quitterEtal(p);
              else { const l=D.portes(r); let i=l.findIndex(x=>!window.__vuPorte||!window.__vuPorte[x.t]); if(i<0) i=0; (window.__vuPorte=window.__vuPorte||{})[l[i].t]=1;
                if(/combat|elite|gardien/.test(l[i].t)){ const c=D.preparer(p,i), res=AG.combat.simuler(c.a,c.b,1); res.vainqueur='a'; res.a.pvFin=res.a.pvMax*.8; D.finCombat(p,l[i],res);} else D.franchir(p,i); } }""")
        page.evaluate(NETTOYER)
    if ok('combat'):
        aller(page, 'tour')
        page.evaluate(JOUER_ETAGE); page.wait_for_timeout(1800); yield 'combat'
        page.evaluate("()=>{const b=[...document.querySelectorAll('.cb-haut button')].find(b=>/Passer/.test(b.innerText)); b&&b.click();}"); page.wait_for_timeout(1000); yield 'combat>fin'
    if ok('analyse'):
        aller(page, 'tour')
        page.evaluate(ANALYSE); page.wait_for_timeout(1500); yield 'analyse'
        for t in ['Dégâts', 'Compétences', 'Défense', 'Chronologie']:
            page.evaluate("(t)=>{const b=[...document.querySelectorAll('#vue .onglets button, #vue button')].find(b=>b.innerText.trim()===t); b&&b.click();}", t); page.wait_for_timeout(500); yield 'analyse:' + t

def parcours(w, h, etat, only, rappel):
    """rappel(page, nom, ouvert) est appelé après chaque scène (puis une seconde fois, sections dépliées)."""
    with sync_playwright() as pw:
        nav, page, err = ouvrir(pw, w, h)
        page.wait_for_selector('text=Créer mon personnage', timeout=15000); page.wait_for_timeout(400)
        if etat == 'neuf':
            if only is None or 'bienvenue' in only: rappel(page, 'bienvenue', False)
            page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom'); page.wait_for_timeout(500)
            if only is None or 'creation' in only: rappel(page, 'creation', False)
        page.evaluate(CREER); page.wait_for_timeout(600)
        if etat == 'rangS':
            page.evaluate(RANG_S); page.evaluate("AG.aller('guilde',null,{racine:true})"); page.wait_for_timeout(600)
            l = page.locator('button:visible', has_text='Rejoindre')
            if l.count(): l.first.tap(); page.wait_for_timeout(900)
            preparer_arene(page)
        for nom in scenes(page, etat, only):
            rappel(page, nom, False)
            try:
                ouvrir_tout(page)
                rappel(page, nom, True)
            except Exception as ex:
                print('  (ouvrir_tout %s : %s)' % (nom, str(ex)[:80]))
        errs = [x for x in err if 'favicon' not in x and 'fonts.g' not in x and 'ERR_' not in x]
        nav.close()
    return errs

def lancer(nomscript, js, filtre=None, formater=None):
    """Boucle standard : exécute `js` à chaque scène et accumule les lignes (dict) renvoyées."""
    etats, tailles, only = args(); tout = []
    for et in etats:
        for t in tailles:
            w, h = TAILLES[t]; lignes = []
            def rappel(page, nom, ouvert):
                try: r = page.evaluate(js)
                except Exception as ex: print('  ERREUR mesure', nom, str(ex)[:100]); return
                for x in r: x.update(scene=nom + ('+' if ouvert else ''), etat=et, taille=t); lignes.append(x)
            errs = parcours(w, h, et, only, rappel)
            tout += lignes
            print('== %s %sx%s : %d lignes ; erreurs console : %s' % (et, w, h, len(lignes), errs[:3]))
    return tout

def grouper(lignes, cle):
    """Regroupe les lignes identiques d'une scène à l'autre : renvoie [(ligne, [scènes])]."""
    g = {}
    for x in lignes:
        k = cle(x); sc = '%s/%s/%s' % (x['etat'], x['taille'], x['scene'].rstrip('+'))
        if k not in g: g[k] = (x, [])
        if sc not in g[k][1]: g[k][1].append(sc)
    return list(g.values())
def court(scenes):
    e = sorted(set(s.split('/', 2)[2] for s in scenes))
    return ','.join(e[:6]) + ('…+%d' % (len(e) - 6) if len(e) > 6 else '')
