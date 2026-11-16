"""Essais du mini-jeu « reflexion » : python3 tests/essai_reflexion.py <mode> [nombre de séances] [première graine]

modes :
  valider   fabrique des milliers de casse-têtes (tous niveaux, toutes familles) et revérifie chaque réponse ici, en Python,
            sans réutiliser le code du jeu : la tuile marquée juste est la seule bonne réponse
  rapide    joueur automatique sans erreur qui répond en 1,5 s            -> doit atteindre au moins le niveau 16
  lent      joueur à 4 s + 0,3 s par niveau, 15 % d'erreurs               -> doit s'arrêter vers 5–9
  profils   débutant, appliqué, très bon, exceptionnel (délais par palier de complexité)
  passif    aucun toucher : trois temps écoulés, niveau 0
  arret     arreter() stoppe tout (décompte, jeu, retour, fin) ; surFin n'est appelé qu'une fois
  entrees   souris, puis clavier (touches 1 à 9, flèches pour la balance)
  tailles   zones de 320 à 430 px de large : cibles d'au moins 56 px, rien ne déborde
  captures  captures d'écran de chaque famille à chaque palier (tests/captures/reflexion_*.png) + planches
  tout      enchaîne tous les modes

Le joueur automatique lit window.__ctrl.essai() (casse-tête affiché, bonne réponse dans casse.juste), attend son délai
à partir de l'apparition du casse-tête, puis touche la tuile avec les vraies entrées de Playwright (doigt par défaut)."""
import sys, os, json, time, random, re
from fractions import Fraction
from multiprocessing import Pool
from playwright.sync_api import sync_playwright

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(ICI)
CAP = os.path.join(ICI, 'captures')
ARGS = ['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required']
FAMILLES = ['suite', 'calcul', 'comparaison', 'ordre', 'intrus', 'motif']

# compte les images, les minuteries et les écouteurs clavier encore actifs (pour l'essai d'arrêt)
ESPION = r"""
(() => {
  window.__esp = { raf: 0, tic: 0, clavier: 0 };
  const r = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => r((t) => { window.__esp.raf++; f(t); });
  const s = window.setTimeout.bind(window);
  window.setTimeout = (f, ms, ...a) => s(() => { window.__esp.tic++; f(...a); }, ms);
  const aj = window.addEventListener.bind(window), re = window.removeEventListener.bind(window);
  window.addEventListener = (t, f, o) => { if (t === 'keydown') window.__esp.clavier++; return aj(t, f, o); };
  window.removeEventListener = (t, f, o) => { if (t === 'keydown') window.__esp.clavier--; return re(t, f, o); };
})();
"""

ETAT = r"""
() => {
  const c = window.__ctrl, e = c && c.essai ? c.essai() : null, z = document.querySelector('.jeu-zone');
  const zr = z ? z.getBoundingClientRect() : null, pb = [];
  const tuiles = Array.from(document.querySelectorAll('.jx-tuile')).map((t) => {
    const r = t.getBoundingClientRect(), s = t.querySelector('.jx-txt');
    if (r.width < 56 || r.height < 56) pb.push('tuile de ' + Math.round(r.width) + ' x ' + Math.round(r.height));
    if (zr && (r.left < zr.left - 0.5 || r.right > zr.right + 0.5 || r.top < zr.top - 0.5 || r.bottom > zr.bottom + 0.5)) pb.push('tuile hors de la zone');
    if (s && s.getBoundingClientRect().width > r.width - 4) pb.push('texte de tuile trop large');
    return [r.left + r.width / 2, r.top + r.height / 2, Math.round(r.width), Math.round(r.height)];
  });
  const p = document.querySelector('.jx-enonce'), k = document.querySelector('.jx-contenu');
  if (p && k && k.firstElementChild) {
    const pr = p.getBoundingClientRect(), kr = k.firstElementChild.getBoundingClientRect(), cr = document.querySelector('.jx-consigne').getBoundingClientRect();
    if (kr.left < pr.left + 4 || kr.right > pr.right - 4 || kr.bottom > pr.bottom - 4) pb.push('contenu hors du parchemin');
    if (kr.top < cr.bottom - 1) pb.push('contenu sur la consigne');
    if (zr && (pr.top < zr.top - 0.5 || pr.bottom > zr.bottom + 0.5)) pb.push('parchemin hors de la zone');
    const cs = k.querySelector('.jx-case'); if (cs && cs.getBoundingClientRect().width < 30) pb.push('case de ' + Math.round(cs.getBoundingClientRect().width) + ' px');
    const lg = k.querySelector('.jx-ligne'); if (lg && parseFloat(getComputedStyle(lg).fontSize) < 22) pb.push('ligne en ' + getComputedStyle(lg).fontSize);
  }
  return { fini: !!window.__resultat, resultat: window.__resultat, e: e, tuiles: tuiles, pb: pb, zone: zr ? [Math.round(zr.width), Math.round(zr.height)] : null };
}
"""


def ouvrir(pw, graine=12345, w=390, h=844, tactile=True, espion=False):
    nav = pw.chromium.launch(channel='chrome', args=ARGS)
    ctx = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=tactile, is_mobile=tactile)
    page = ctx.new_page()
    erreurs = []
    page.on('console', lambda m: erreurs.append(m.text) if m.type == 'error' and 'favicon' not in m.text and 'ERR_' not in m.text else None)
    page.on('pageerror', lambda e: erreurs.append('EXCEPTION ' + str(e)))
    if espion:
        page.add_init_script(ESPION)
    page.goto('file://' + os.path.join(RACINE, 'essai_jeu.html') + '?jeu=reflexion&graine=%d' % graine)
    page.wait_for_selector('#commencer', timeout=8000)
    return nav, page, erreurs


def capture(page, nom):
    os.makedirs(CAP, exist_ok=True)
    chemin = os.path.join(CAP, nom + '.png')
    page.screenshot(path=chemin)
    return chemin


# ====================================================================== contrôle indépendant des casse-têtes
def _arith(t):
    if len(t) >= 3 and all(t[i + 1] - t[i] == t[1] - t[0] for i in range(len(t) - 1)):
        return t[-1] + t[1] - t[0]
    return None


def _geo(t):
    if len(t) < 3 or 0 in t or t[0] == t[1]:
        return None
    q = Fraction(t[1], t[0])
    if all(Fraction(t[i + 1], t[i]) == q for i in range(len(t) - 1)):
        return t[-1] * q
    return None


def predire(v):
    """Toutes les suites qu'un lecteur attentif pourrait voir : valeurs prédites pour le terme suivant.
    Catalogue un peu plus large que celui du jeu (multiplicateurs négatifs dans les alternances)."""
    n, p = len(v), set()
    d = [v[i + 1] - v[i] for i in range(n - 1)]
    for x in (_arith(v), _geo(v)):
        if x is not None: p.add(Fraction(x))
    if n >= 4:
        x = _arith(d)
        if x is not None: p.add(Fraction(v[-1] + x))
        x = _geo(d)
        if x is not None: p.add(Fraction(v[-1] + x))
        if all(v[i] == v[i - 1] + v[i - 2] for i in range(2, n)): p.add(Fraction(v[-1] + v[-2]))
    if n >= 5:
        def sols(par):
            pas = [(v[k], v[k + 1]) for k in range(par, n - 1, 2)]
            if len(pas) < 2: return []
            r = []
            for m in (1, 2, 3, -1, -2, -3):
                c = pas[0][1] - m * pas[0][0]
                if all(y == m * x + c for x, y in pas): r.append((m, c))
            return r
        f, g = sols(0), sols(1)
        if f and g:
            for m, c in (f if (n - 1) % 2 == 0 else g): p.add(Fraction(m * v[-1] + c))
    if n >= 6:
        s1 = [x for k, x in enumerate(v) if k % 2 == n % 2]
        s2 = [x for k, x in enumerate(v) if k % 2 != n % 2]
        if _arith(s2) is not None or _geo(s2) is not None:
            for x in (_arith(s1), _geo(s1)):
                if x is not None: p.add(Fraction(x))
    return p


def _premier(x):
    return x >= 2 and all(x % i for i in range(2, int(x ** 0.5) + 1))


def _carre(x):
    return round(x ** 0.5) ** 2 == x


def _proprietes():
    pr = {'pair': lambda x: x % 2 == 0, 'impair': lambda x: x % 2 == 1, 'carré': _carre, 'premier': _premier,
          'composé': lambda x: x > 1 and not _premier(x)}
    for k in range(3, 14): pr['multiple de %d' % k] = (lambda k: lambda x: x % k == 0)(k)
    for k in (1, 2, 3): pr['%d chiffre(s)' % k] = (lambda k: lambda x: len(str(x)) == k)(k)
    for c in range(10):
        pr['finit par %d' % c] = (lambda c: lambda x: x % 10 == c)(c)
        if c:
            pr['dizaine %d' % c] = (lambda c: lambda x: x >= 10 and (x // 10) % 10 == c)(c)
            pr['centaine %d' % c] = (lambda c: lambda x: x >= 100 and x // 100 == c)(c)
    return pr


PROPS = _proprietes()
# propriétés que le jeu ne connaît pas : elles ne font pas échouer l'essai, elles sont comptées à part
PROPS_EN_PLUS = {'cube': lambda x: round(x ** (1 / 3)) ** 3 == x, 'puissance de 2': lambda x: x & (x - 1) == 0,
                 'chiffres identiques': lambda x: x >= 11 and len(set(str(x))) == 1,
                 'palindrome': lambda x: x >= 11 and str(x) == str(x)[::-1]}
NOMS_REGLES = {'nombres pairs': 'pair', 'nombres impairs': 'impair', 'carrés': 'carré', 'nombres premiers': 'premier'}


def _periodique(s):
    n = len(s)
    return any(all(s[i] == s[i - q] for i in range(q, n)) for q in range(1, n - 2))


def _regulier(forme, cases):
    for cle in ('r', 'c'):
        s = [k[cle] for k in cases]
        if forme == 'grille':
            lignes = [s[0:3], s[3:6], s[6:9], s[0::3], s[1::3], s[2::3]]
            if any(len(set(l)) == 2 for l in lignes): return False
        elif not _periodique(s): return False
    return True


def _valeur(x):
    if 'frac' in x: return Fraction(x['frac'][0], x['frac'][1])
    return _calculer(x['txt'])


def _calculer(txt):
    t = txt.replace('×', '*').replace('÷', '/').replace('−', '-').replace('²', '**2')
    assert re.fullmatch(r'[0-9+\-*/() ]+', t), txt
    t = re.sub(r'(\d+)', r'Fraction(\1)', t)
    return eval(t, {'Fraction': Fraction})


def controle(c):
    """Renvoie (erreurs, remarques) pour un casse-tête : la tuile marquée juste est-elle la seule bonne réponse ?"""
    err, rem = [], []
    f, ch, j = c['famille'], c['choix'], c['juste']
    if c.get('secours'): rem.append('casse-tête de secours')
    if not (2.5 <= c['limite'] <= 12): err.append('limite %s' % c['limite'])
    if f in ('suite', 'calcul'):
        if len(ch) != 4 or len(set(ch)) != 4: err.append('choix pas distincts %s' % ch)
        if len(j) != 1: err.append('juste %s' % j)
    if f == 'suite':
        p = predire(c['termes'])
        if p != {Fraction(ch[j[0]])}: err.append('suite %s : prédictions %s, marquée %s' % (c['termes'], sorted(p), ch[j[0]]))
        if len(c['termes']) > 6: err.append('trop de termes')
    elif f == 'calcul':
        v = _calculer(c['txt'])
        if v != ch[j[0]]: err.append('calcul %s = %s, marquée %s' % (c['txt'], v, ch[j[0]]))
        if min(ch) < 0: err.append('choix négatif')
        if len(c['txt']) > 20: err.append('calcul trop long : ' + c['txt'])
    elif f == 'comparaison':
        a, b = _valeur(ch[0]), _valeur(ch[1])
        attendu = 0 if a > b else 1 if a < b else 2
        if j != [attendu] or len(ch) != 3 or not ch[2].get('egal'): err.append('comparaison %s' % json.dumps(c, ensure_ascii=False))
        for x in ch[:2]:
            if 'txt' in x and len(x['txt']) > 11: err.append('expression trop longue : ' + x['txt'])
            if abs(float(_valeur(x)) - x['val']) > 1e-9: err.append('valeur annoncée fausse')
        if ch[0] == ch[1]: err.append('deux fois la même expression')
    elif f == 'ordre':
        if len(set(ch)) != len(ch): err.append('valeurs en double %s' % ch)
        if j != sorted(range(len(ch)), key=lambda i: ch[i]): err.append('ordre %s marqué %s' % (ch, j))
        if not 3 <= len(ch) <= 6: err.append('%d pierres' % len(ch))
    elif f == 'intrus':
        n, k = len(ch), j[0]
        if len(set(ch)) != n: err.append('valeurs en double %s' % ch)
        regle = c['regle']
        cle = NOMS_REGLES.get(regle) or regle.replace('multiples', 'multiple')
        if cle not in PROPS: err.append('règle inconnue ' + regle)
        elif PROPS[cle](ch[k]) or not all(PROPS[cle](x) for i, x in enumerate(ch) if i != k): err.append('intrus %s : la règle « %s » ne désigne pas %s' % (ch, regle, ch[k]))
        for nom, fn in PROPS.items():
            hors = [i for i, x in enumerate(ch) if not fn(x)]
            if len(hors) == 1 and hors[0] != k: err.append('intrus %s : « %s » désigne %s et non %s' % (ch, nom, ch[hors[0]], ch[k]))
        for nom, fn in PROPS_EN_PLUS.items():
            hors = [i for i, x in enumerate(ch) if not fn(x)]
            if len(hors) == 1 and hors[0] != k: rem.append('intrus %s : « %s » désignerait %s' % (ch, nom, ch[hors[0]]))
    elif f == 'motif':
        trous = [i for i, x in enumerate(c['cases']) if x is None]
        if len(trous) != 1 or len(ch) != 4 or len({(x['r'], x['c']) for x in ch}) != 4: err.append('motif mal formé')
        else:
            bons = []
            for i, x in enumerate(ch):
                plein = list(c['cases']); plein[trous[0]] = x
                if _regulier(c['forme'], plein): bons.append(i)
            if bons != j: err.append('motif : choix réguliers %s, marqué %s' % (bons, j))
        if c['forme'] == 'ligne' and len(c['cases']) > 8: err.append('motif trop long')
    return err, rem


def essai_valider(nb=150):
    with sync_playwright() as pw:
        nav, page, erreurs = ouvrir(pw)
        t0 = time.time()
        lots = page.evaluate("""(nb) => { const g = window.AG.jeux.liste.reflexion.essai, r = [];
          for (let niv = 1; niv <= 20; niv++) for (const f of g.familles) for (let s = 1; s <= nb; s++) r.push(g.generer(niv, niv * 100003 + s * 7919 + f.length, f));
          return r; }""", nb)
        # même graine -> même casse-tête
        memes = page.evaluate("""() => { const g = window.AG.jeux.liste.reflexion.essai; let ok = true;
          for (let s = 1; s <= 300; s++) { const f = g.familles[s % 6], n = 1 + s % 20; if (JSON.stringify(g.generer(n, s, f)) !== JSON.stringify(g.generer(n, s, f))) ok = false; } return ok; }""")
        nav.close()
    nerr, rems, variantes, secours, limites = 0, {}, {}, 0, {}
    for c in lots:
        err, rem = controle(c)
        for e in err:
            nerr += 1
            if nerr <= 25: print('  ERREUR niveau %d %s : %s' % (c['niveau'], c['famille'], e))
        for r in rem:
            cle = 'secours' if 'secours' in r else r.split('«')[1].split('»')[0].strip() if '«' in r else r
            rems.setdefault(cle, []).append((c['niveau'], r))
        variantes.setdefault((c['famille'], (c['niveau'] - 1) // 4), {}).setdefault(c['variante'], 0)
        variantes[(c['famille'], (c['niveau'] - 1) // 4)][c['variante']] += 1
        limites.setdefault(c['famille'], {}).setdefault(c['niveau'], []).append(c['limite'])
        # la position de la bonne réponse doit être bien répartie
    print('casse-têtes contrôlés : %d en %.1f s — erreurs : %d — reproductible : %s — erreurs de console : %s' % (len(lots), time.time() - t0, nerr, memes, erreurs))
    for f in FAMILLES:
        print(' ', f)
        for p in range(5):
            v = variantes.get((f, p), {})
            print('    niveaux %2d–%2d : %s' % (p * 4 + 1, p * 4 + 4, ', '.join('%s %d' % kv for kv in sorted(v.items(), key=lambda kv: -kv[1]))))
        print('    temps limite (s) : ' + ' '.join('%d:%.1f' % (n, sum(limites[f][n]) / len(limites[f][n])) for n in (1, 4, 7, 10, 13, 16, 18, 20)))
    for cle, l in rems.items():
        print('  remarque « %s » : %d fois, par exemple niveau %d — %s' % (cle, len(l), l[0][0], l[0][1]))
    # répartition de la position de la bonne réponse (4 choix)
    pos = [0, 0, 0, 0]; rangs = [0, 0, 0, 0]
    for c in lots:
        if c['famille'] in ('suite', 'calcul'):
            pos[c['juste'][0]] += 1
            rangs[sorted(c['choix']).index(c['choix'][c['juste'][0]])] += 1
    print('  suite et calcul — position de la bonne tuile : %s ; rang de la bonne valeur parmi les quatre : %s' % (pos, rangs))
    return nerr == 0 and memes and not erreurs


# ====================================================================== joueur automatique
def plan_rapide(c):
    n = 1 if c['mode'] == 'choix' else len(c['juste']) - 1
    return [1.5 - 0.25 * (n - 1 - k) for k in range(n)]


def plan_lent(c):
    n = 1 if c['mode'] == 'choix' else len(c['juste']) - 1
    d = 4.0 + 0.3 * (c['niveau'] - 1)
    return [d + 0.45 * k for k in range(n)]


def plan_paliers(delais, par_pierre=0.4, alea=0.0):
    """Délai de réflexion par palier de complexité (niveaux 1–4, 5–8, …), plus un temps par pierre à toucher."""
    def plan(c, rnd=None):
        n = 1 if c['mode'] == 'choix' else len(c['juste']) - 1
        d = delais[(c['niveau'] - 1) // 4] * (1 + (alea * (rnd.random() * 2 - 1) if rnd else 0))
        return [d + par_pierre * k for k in range(n)]
    return plan


PROFILS = {
    'rapide': {'plan': plan_rapide, 'erreur': 0.0},
    'lent': {'plan': plan_lent, 'erreur': 0.15},
    # un humain plausible : temps de réflexion par palier (± 25 %), taux d'erreur
    'debutant': {'plan': plan_paliers([4.2, 6.2, 8.0, 10.0, 12.0], 0.6, 0.25), 'erreur': 0.15, 'alea': True},
    'applique': {'plan': plan_paliers([2.4, 3.6, 5.0, 6.5, 8.0], 0.5, 0.25), 'erreur': 0.08, 'alea': True},
    'tres_bon': {'plan': plan_paliers([1.6, 2.4, 3.2, 4.3, 5.5], 0.4, 0.25), 'erreur': 0.05, 'alea': True},
    'exceptionnel': {'plan': plan_paliers([1.2, 1.8, 2.4, 3.0, 3.9], 0.35, 0.2), 'erreur': 0.03, 'alea': True},
}


def toucher(page, entree, pos, indice):
    if entree == 'clavier': page.keyboard.press(str(indice + 1))
    elif entree == 'souris': page.mouse.click(pos[0], pos[1])
    else: page.touchscreen.tap(pos[0], pos[1])


def seance(page, erreurs, profil, graine_bot=1, entree='doigt', cap=None, limite_s=110):
    """Joue une séance entière. Renvoie (résultat, journal, anomalies)."""
    rnd = random.Random(graine_bot)
    p = PROFILS[profil] if isinstance(profil, str) else profil
    if entree == 'doigt': page.tap('#commencer')
    else: page.click('#commencer')
    vu, journal, anomalies, t0 = 0, [], [], time.time()
    while time.time() - t0 < limite_s:
        s = page.evaluate(ETAT)
        if s['fini']: break
        e = s['e']
        if not e or e['etat'] != 'actif' or e['numero'] == vu:
            page.wait_for_timeout(20); continue
        vu, c = e['numero'], e['casse']
        err, rem = controle(c)
        anomalies += ['casse-tête %d : %s' % (vu, x) for x in err]
        anomalies += ['casse-tête %d (%s niveau %d, zone %s) : %s' % (vu, c['famille'], c['niveau'], s['zone'], x) for x in s['pb']]
        n = 1 if c['mode'] == 'choix' else len(c['juste']) - 1
        plan = p['plan'](c, rnd) if p.get('alea') else p['plan'](c)
        faute = rnd.random() < p['erreur']
        pas_faute = rnd.randrange(n)
        avant = (e['reussis'], e['vies'])
        if cap and cap(c, vu):
            page.wait_for_timeout(230); capture(page, 'reflexion_%s' % cap(c, vu))
        issue = 'bon'
        for k in range(n):
            actif = True
            while True:
                s2 = page.evaluate(ETAT); e2 = s2['e']
                if s2['fini'] or not e2 or e2['numero'] != vu or e2['etat'] != 'actif': actif = False; break
                att = plan[k] - (e2['limite'] - e2['restant'])
                if att <= 0.006: break
                page.wait_for_timeout(max(1, min(att * 1000 - 3, 250)))
            if not actif: issue = 'tard'; break
            i = c['juste'][k]
            if faute and k == pas_faute:
                i = rnd.choice([x for x in range(len(c['choix'])) if x not in c['juste'][:k + 1]])
                issue = 'faute'
            toucher(page, entree, s2['tuiles'][i], i)
            if issue == 'faute': break
        page.wait_for_timeout(60)
        s3 = page.evaluate(ETAT); e3 = s3['e']
        apres = (e3['reussis'], e3['vies'])
        if cap and cap(c, vu) and issue != 'bon':
            capture(page, 'reflexion_%s_%s' % (cap(c, vu), issue))
        elif cap and cap(c, vu) and c['famille'] in ('comparaison', 'intrus', 'ordre'):
            page.wait_for_timeout(120); capture(page, 'reflexion_%s_bon' % cap(c, vu))
        # le jeu a-t-il jugé comme prévu ?
        if issue == 'bon' and apres != (c['niveau'], avant[1]) and not s3['fini']:
            if e3['etat'] == 'actif' and e3['numero'] == vu: issue = 'ignoré'
            else: issue = 'tard' if apres[1] == avant[1] - 1 and e2['restant'] < 0.12 else 'refusé'
            if issue != 'tard': anomalies.append('casse-tête %d : bonne réponse %s (%s -> %s)' % (vu, issue, avant, apres))
        if issue == 'faute' and apres[1] != avant[1] - 1: anomalies.append('casse-tête %d : faute non comptée (%s -> %s)' % (vu, avant, apres))
        journal.append({'n': vu, 'niveau': c['niveau'], 'famille': c['famille'], 'variante': c['variante'], 'limite': c['limite'], 'issue': issue})
    page.wait_for_timeout(1200)
    res = page.evaluate('window.__resultat')
    anomalies += ['console : ' + x for x in erreurs]
    return res, journal, anomalies


def _une(args):
    profil, graine, entree, taille = args
    with sync_playwright() as pw:
        nav, page, erreurs = ouvrir(pw, graine, taille[0], taille[1], tactile=(entree == 'doigt'))
        t0 = time.time()
        res, journal, anomalies = seance(page, erreurs, profil, graine * 31 + 7, entree)
        duree = time.time() - t0
        nvoiles = page.evaluate("document.querySelectorAll('.voile').length")
        if nvoiles != 1: anomalies.append('%d fenêtres de fin' % nvoiles)
        nav.close()
    return profil, graine, res, journal, anomalies, duree


def essai_profil(profil, nb=4, graine0=1, entree='doigt', taille=(390, 844), bavard=True):
    taches = [(profil, graine0 + i, entree, taille) for i in range(nb)]
    with Pool(min(3, nb)) as pool:
        sorties = pool.map(_une, taches)
    niveaux, familles, toutes = [], {}, []
    for profil, graine, res, journal, anomalies, duree in sorties:
        niv = res['niveau'] if res else None
        niveaux.append(niv)
        for j in journal: familles[j['famille']] = familles.get(j['famille'], 0) + 1
        toutes += ['graine %d : %s' % (graine, a) for a in anomalies]
        if bavard:
            fautes = sum(1 for j in journal if j['issue'] == 'faute'); tards = sum(1 for j in journal if j['issue'] == 'tard')
            print('  %-12s graine %-3d niveau %-2s  %2d casse-têtes, %d fautes, %d trop tard, %.0f s  %s' % (
                profil, graine, niv, len(journal), fautes, tards, duree, json.dumps(res['details'], ensure_ascii=False) if res else ''))
            print('      ' + ' '.join('%d%s%s' % (j['niveau'], {'suite': 'su', 'calcul': 'ca', 'comparaison': 'ba', 'ordre': 'or', 'intrus': 'in', 'motif': 'mo'}[j['famille']], {'bon': '', 'faute': '✗', 'tard': '⧖'}.get(j['issue'], '?')) for j in journal))
    print('  => %s : niveaux %s, moyenne %.1f ; familles vues %s' % (profil, niveaux, sum(n or 0 for n in niveaux) / len(niveaux), familles))
    for a in toutes[:20]: print('  ANOMALIE', a)
    return niveaux, familles, toutes


def essai_passif():
    with sync_playwright() as pw:
        nav, page, erreurs = ouvrir(pw, 5)
        page.tap('#commencer'); t0 = time.time()
        while time.time() - t0 < 50 and not page.evaluate('!!window.__resultat'): page.wait_for_timeout(200)
        res = page.evaluate('window.__resultat'); d = time.time() - t0
        capture(page, 'reflexion_fin_passif')
        nav.close()
    ok = bool(res) and res['niveau'] == 0 and res['details']['Temps écoulés'] == 3 and not erreurs
    print('  passif : %s en %.0f s, erreurs %s -> %s' % (json.dumps(res, ensure_ascii=False), d, erreurs, 'bon' if ok else 'MAUVAIS'))
    return ok


def essai_arret():
    bon = True
    def bilan(nom, cond, detail=''):
        nonlocal bon
        bon = bon and cond
        print('  arrêt — %-46s %s %s' % (nom, 'bon' if cond else 'MAUVAIS', detail))
    esp = "(() => Object.assign({}, window.__esp))()"
    vide = "document.querySelector('.jeu-zone').childElementCount"
    with sync_playwright() as pw:
        # 1. pendant le décompte
        nav, page, erreurs = ouvrir(pw, 7, espion=True)
        page.tap('#commencer'); page.wait_for_timeout(700)
        page.evaluate('window.__ctrl.arreter()'); a = page.evaluate(esp); page.wait_for_timeout(2600); b = page.evaluate(esp)
        bilan('pendant le décompte', page.evaluate(vide) == 0 and page.evaluate('window.__resultat') is None and a == b and b['clavier'] == 0 and not erreurs, '%s %s' % (b, erreurs))
        nav.close()
        # 2. en plein casse-tête
        nav, page, erreurs = ouvrir(pw, 7, espion=True)
        page.tap('#commencer'); page.wait_for_timeout(3600)
        s = page.evaluate(ETAT); jauge = "document.querySelector('.jeu-hud .jauge > i').style.width"
        page.evaluate('window.__ctrl.arreter()'); page.evaluate('window.__ctrl.arreter()')
        a = page.evaluate(esp); g1 = page.evaluate(jauge); page.keyboard.press('1'); page.touchscreen.tap(195, 600); page.wait_for_timeout(11000); b = page.evaluate(esp)
        bilan('en plein casse-tête (11 s d\'attente)', s['e']['etat'] == 'actif' and page.evaluate(vide) == 0 and page.evaluate('window.__resultat') is None and a == b and b['clavier'] == 0
              and g1 == page.evaluate(jauge) and page.evaluate("document.querySelectorAll('.voile').length") == 0 and not erreurs, '%s %s' % (b, erreurs))
        nav.close()
        # 3. pendant le retour d'une bonne réponse (casse-tête suivant en attente)
        nav, page, erreurs = ouvrir(pw, 7, espion=True)
        page.tap('#commencer'); page.wait_for_timeout(2600)
        s = page.evaluate(ETAT); c = s['e']['casse']
        for k in range(1 if c['mode'] == 'choix' else len(c['juste']) - 1): page.touchscreen.tap(*s['tuiles'][c['juste'][k]][:2])
        page.wait_for_timeout(120); e = page.evaluate(ETAT)['e']
        page.evaluate('window.__ctrl.arreter()'); a = page.evaluate(esp); page.wait_for_timeout(3000); b = page.evaluate(esp)
        bilan('pendant le retour d\'une bonne réponse', e['etat'] == 'retour' and e['reussis'] == 1 and page.evaluate(vide) == 0 and a == b and page.evaluate('window.__resultat') is None and not erreurs, '%s %s' % (b, erreurs))
        nav.close()
        # 4. trois fautes, puis arrêt avant que le résultat ne soit rendu
        nav, page, erreurs = ouvrir(pw, 7, espion=True)
        page.tap('#commencer')
        for _ in range(3):
            for _ in range(200):
                s = page.evaluate(ETAT)
                if s['e'] and s['e']['etat'] == 'actif' and s['e']['restant'] < s['e']['limite'] - 0.2: break
                page.wait_for_timeout(30)
            c = s['e']['casse']; faux = [i for i in range(len(c['choix'])) if i != c['juste'][0]][0]
            page.touchscreen.tap(*s['tuiles'][faux][:2]); page.wait_for_timeout(80)
        e = page.evaluate(ETAT)['e']
        page.evaluate('window.__ctrl.arreter()'); a = page.evaluate(esp); page.wait_for_timeout(2500); b = page.evaluate(esp)
        bilan('après la dernière vie, avant surFin', e['etat'] == 'fin' and e['vies'] == 0 and page.evaluate('window.__resultat') is None and a == b and not erreurs, '%s %s' % (b, erreurs))
        nav.close()
        # 5. fin normale : surFin une seule fois, plus rien ne tourne ensuite
        nav, page, erreurs = ouvrir(pw, 7, espion=True)
        page.evaluate("window.__fins = 0; new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList && n.classList.contains('voile')) window.__fins++; }))).observe(document.getElementById('app'), { childList: true })")
        page.tap('#commencer')
        for _ in range(3):
            for _ in range(200):
                s = page.evaluate(ETAT)
                if s['e'] and s['e']['etat'] == 'actif' and s['e']['restant'] < s['e']['limite'] - 0.2: break
                page.wait_for_timeout(30)
            c = s['e']['casse']; faux = [i for i in range(len(c['choix'])) if i != c['juste'][0]][0]
            page.touchscreen.tap(*s['tuiles'][faux][:2]); page.wait_for_timeout(80)
        page.wait_for_timeout(1500); a = page.evaluate(esp)
        page.keyboard.press('2'); page.touchscreen.tap(100, 700); page.wait_for_timeout(3000); b = page.evaluate(esp)
        res = page.evaluate('window.__resultat'); fins = page.evaluate('window.__fins')
        page.evaluate('window.__ctrl.arreter()'); page.wait_for_timeout(300)
        bilan('fin normale : surFin une seule fois', fins == 1 and res and res['niveau'] == 0 and res['details']['Erreurs'] == 3 and a == b and b['clavier'] == 0 and not erreurs, 'fins=%s %s %s %s' % (fins, res, b, erreurs))
        nav.close()
    return bon


def essai_entrees():
    bon = True
    for entree in ('souris', 'clavier'):
        niveaux, familles, anomalies = essai_profil('rapide', 1, 21 if entree == 'souris' else 22, entree, bavard=False)
        ok = niveaux[0] is not None and niveaux[0] >= 16 and not anomalies
        print('  entrée %s : niveau %s -> %s' % (entree, niveaux[0], 'bon' if ok else 'MAUVAIS'))
        bon = bon and ok
    # touches fléchées de la balance et touche hors limites
    with sync_playwright() as pw:
        nav, page, erreurs = ouvrir(pw, 3, tactile=False)
        page.click('#commencer'); vus, fleches = 0, 0
        t0 = time.time()
        while time.time() - t0 < 80 and fleches < 2:
            s = page.evaluate(ETAT)
            if s['fini']: break
            e = s['e']
            if not e or e['etat'] != 'actif' or e['numero'] == vus or e['restant'] > e['limite'] - 0.3: page.wait_for_timeout(30); continue
            vus, c = e['numero'], e['casse']
            if c['famille'] == 'comparaison':
                page.keyboard.press('9'); page.keyboard.press(['ArrowLeft', 'ArrowRight', 'ArrowDown'][c['juste'][0]]); page.wait_for_timeout(60)
                if page.evaluate(ETAT)['e']['reussis'] == c['niveau']: fleches += 1
            else:
                for k in range(1 if c['mode'] == 'choix' else len(c['juste']) - 1): page.keyboard.press(str(c['juste'][k] + 1))
        nav.close()
    print('  flèches de la balance : %d réussites, erreurs %s -> %s' % (fleches, erreurs, 'bon' if fleches >= 2 and not erreurs else 'MAUVAIS'))
    return bon and fleches >= 2 and not erreurs


def essai_tailles():
    bon = True
    for w, h in ((320, 568), (360, 640), (375, 667), (390, 716), (430, 932)):
        niveaux, familles, anomalies = essai_profil('rapide', 1, 40 + w % 7, 'doigt', (w, h), bavard=False)
        ok = niveaux[0] is not None and niveaux[0] >= 16 and not anomalies
        print('  %d x %d : niveau %s, %d anomalies -> %s' % (w, h, niveaux[0], len(anomalies), 'bon' if ok else 'MAUVAIS'))
        bon = bon and ok
    return bon


def planche(noms, sortie, colonnes=4, largeur=390):
    from PIL import Image
    ims = [Image.open(os.path.join(CAP, n + '.png')) for n in noms if os.path.exists(os.path.join(CAP, n + '.png'))]
    if not ims: return None
    ims = [im.resize((largeur, round(im.height * largeur / im.width))) for im in ims]
    h = max(im.height for im in ims); lignes = (len(ims) + colonnes - 1) // colonnes
    p = Image.new('RGB', (colonnes * largeur + (colonnes - 1) * 8, lignes * h + (lignes - 1) * 8), (30, 30, 30))
    for i, im in enumerate(ims): p.paste(im, ((i % colonnes) * (largeur + 8), (i // colonnes) * (h + 8)))
    chemin = os.path.join(CAP, sortie + '.png'); p.save(chemin)
    return chemin


def essai_captures(graines=(101, 102, 103), taille=(390, 844), prefixe=''):
    """Un joueur sans faute (2 s par casse-tête) parcourt les niveaux ; une capture par famille et par palier, puis des planches."""
    faites = {}
    def cap(c, n):
        cle = '%s%s_p%d' % (prefixe, c['famille'], (c['niveau'] - 1) // 4 + 1)
        if cle in faites and faites[cle] != (graine, n): return None
        faites[cle] = (graine, n)
        return cle
    lent2 = {'plan': lambda c: [2.0 + 0.3 * k for k in range(1 if c['mode'] == 'choix' else len(c['juste']) - 1)], 'erreur': 0.0}
    for graine in graines:
        with sync_playwright() as pw:
            nav, page, erreurs = ouvrir(pw, graine, taille[0], taille[1])
            if graine == graines[0] and not prefixe:
                capture(page, 'reflexion_0_intro'); page.tap('#commencer'); page.wait_for_timeout(900); capture(page, 'reflexion_0_decompte')
                page.goto(page.url); page.wait_for_selector('#commencer')
            res, journal, anomalies = seance(page, erreurs, lent2, graine, 'doigt', cap)
            if graine == graines[0] and not prefixe: capture(page, 'reflexion_fin')
            print('  captures graine %d : niveau %s, anomalies %s' % (graine, res and res['niveau'], anomalies[:3]))
            nav.close()
    manquantes = [f + '_p%d' % p for f in FAMILLES for p in range(1, 6) if prefixe + f + '_p%d' % p not in faites]
    print('  captures faites : %d ; manquantes : %s' % (len(faites), manquantes))
    for f in FAMILLES:
        print('  planche', planche(['reflexion_%s%s_p%d' % (prefixe, f, p) for p in range(1, 6)], 'reflexion_%splanche_%s' % (prefixe, f), 5, 330))
    return faites


def essai_captures_erreurs():
    """Captures d'une faute et d'un temps écoulé dans chaque famille (joueur qui se trompe souvent)."""
    faites = {}
    def cap(c, n):
        cle = 'retour_%s' % c['famille']
        if cle in faites and faites[cle] != n: return None
        faites[cle] = n
        return cle
    with sync_playwright() as pw:
        for graine in (201, 202, 203, 204):
            faites = {k: -1 for k in faites}
            nav, page, erreurs = ouvrir(pw, graine)
            seance(page, erreurs, {'plan': lambda c: [1.2 + 0.3 * k for k in range(1 if c['mode'] == 'choix' else len(c['juste']) - 1)], 'erreur': 0.34}, graine, 'doigt', cap)
            nav.close()
    print('  planche', planche(['reflexion_retour_%s_%s' % (f, i) for f in FAMILLES for i in ('faute', 'bon')], 'reflexion_planche_retours', 4, 330))


if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else 'tout'
    nb = int(sys.argv[2]) if len(sys.argv) > 2 else None
    g0 = int(sys.argv[3]) if len(sys.argv) > 3 else 1
    bilan = {}
    if mode in ('valider', 'tout'): bilan['valider'] = essai_valider(nb or 150)
    if mode in ('rapide', 'tout'):
        niveaux, familles, anomalies = essai_profil('rapide', nb or 4, g0)
        bilan['rapide'] = all(n is not None and n >= 16 for n in niveaux) and not anomalies
    if mode in ('lent', 'tout'):
        niveaux, familles, anomalies = essai_profil('lent', nb or 8, g0)
        bilan['lent'] = all(n is not None and 3 <= n <= 10 for n in niveaux) and 5 <= sum(niveaux) / len(niveaux) <= 9 and not anomalies and len(familles) == 6
    if mode in ('profils', 'tout'):
        for p in ('debutant', 'applique', 'tres_bon', 'exceptionnel'):
            essai_profil(p, nb or 6, g0, bavard=(mode == 'profils'))
    if mode in ('passif', 'tout'): bilan['passif'] = essai_passif()
    if mode in ('arret', 'tout'): bilan['arret'] = essai_arret()
    if mode in ('entrees', 'tout'): bilan['entrees'] = essai_entrees()
    if mode in ('tailles', 'tout'): bilan['tailles'] = essai_tailles()
    if mode in ('captures', 'tout'): essai_captures()
    if mode == 'retours': essai_captures_erreurs()
    if mode == 'petit': essai_captures((111, 112), (360, 640), 'petit_')
    print('BILAN', json.dumps(bilan, ensure_ascii=False))
