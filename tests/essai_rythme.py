"""Essais du mini-jeu « rythme » (orgue d'ébène), dans Chrome sans écran, en temps réel.

  python3 tests/essai_rythme.py bot <parfait|moyen|debutant> [--graine N] [--taille 390x844] [--captures]
      joue une séance complète avec un joueur automatique (même modèle que tests/simu_rythme.js) et affiche le niveau atteint.
      Le joueur lit l'état via ctrl.essai() (rectangles écran des tuiles) et touche par de vrais PointerEvent au centre des tuiles.
  python3 tests/essai_rythme.py arret       arreter() en cours de partie : plus d'image, de minuterie, d'écouteur ; surFin jamais appelé
  python3 tests/essai_rythme.py entrees     vrais touchers (écran tactile), souris et clavier D F J K
  python3 tests/essai_rythme.py captures    captures 390x844 et 360x640 (tests/captures/rythme_*.png)
"""
import sys, os, json, argparse
from playwright.sync_api import sync_playwright

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(ICI)
CAP = os.path.join(ICI, 'captures')

PROFILS = {   # R réaction, bruit ±, k cadence = k·R, err erreurs de colonne, tot lâchers prématurés
    'parfait': dict(R=0.06, bruit=0.0, k=1.6, err=0.0, tot=0.0),
    'visuel': dict(R=0.06, bruit=0.0, k=1.6, err=0.0, tot=0.0, bas=0.62),   # captures : parfait, mais frappe les tuiles bas dans la zone
    'moyen': dict(R=0.45, bruit=0.10, k=0.55, err=0.03, tot=0.10),
    'debutant': dict(R=0.70, bruit=0.14, k=0.55, err=0.03, tot=0.20),
}

INIT = """
(() => {
  const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window);
  const st = window.__st = { rafs: new Set(), timers: new Set(), listeners: 0, fin: 0 };
  window.requestAnimationFrame = f => { const id = raf(t => { st.rafs.delete(id); f(t); }); st.rafs.add(id); return id; };
  window.cancelAnimationFrame = id => { st.rafs.delete(id); caf(id); };
  const st0 = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window);
  window.setTimeout = (f, ms, ...a) => { const id = st0((...x) => { st.timers.delete(id); f(...x); }, ms, ...a); st.timers.add(id); return id; };
  window.clearTimeout = id => { st.timers.delete(id); ct(id); };
  const add = EventTarget.prototype.addEventListener, rem = EventTarget.prototype.removeEventListener;
  const ecoutes = new Map();
  EventTarget.prototype.addEventListener = function (t, f, o) { if (this !== window.__ignore) { const k = t; ecoutes.set(this, (ecoutes.get(this) || 0) + 1); } return add.call(this, t, f, o); };
  EventTarget.prototype.removeEventListener = function (t, f, o) { ecoutes.set(this, Math.max(0, (ecoutes.get(this) || 0) - 1)); return rem.call(this, t, f, o); };
  window.__nbEcouteurs = () => { let n = 0; ecoutes.forEach((v, k) => { if (k === window || (k.classList && k.classList.contains('jr'))) n += v; }); return n; };
  window.__ecoutes = ecoutes;
})();
"""

BOT = """
(cfg) => {
  let a = cfg.graine >>> 0;
  const R = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const p = cfg.profil, racine = document.querySelector('.jr');
  const B = window.__bot = { taps: 0, erreurs: 0, niveaux: [], vies: [], lacher: 0, fini: false };
  const vu = new Map(), plan = new Map(), relaches = [];
  let dernierTap = -9, dernierNiv = 0, dernieresVies = 3, pointeur = 100;
  const bruit = () => (R() * 2 - 1) * p.bruit;
  function evt(type, x, y, id) {
    const o = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: id, pointerType: 'touch', isPrimary: true, button: 0, buttons: type === 'pointerup' ? 0 : 1 };
    racine.dispatchEvent(new PointerEvent(type, o));
  }
  function tick() {
    const e = window.__ctrl.essai();
    if (e.fini) { B.fini = true; return; }
    const T = e.T, z = e.zone, h = z.h / 5;
    if (e.niveau !== dernierNiv) { dernierNiv = e.niveau; B.niveaux.push([e.niveau, +T.toFixed(1)]); }
    if (e.vies !== dernieresVies) { dernieresVies = e.vies; B.vies.push([e.niveau, +T.toFixed(1)]); }
    const now = performance.now();
    e.tuiles.forEach(t => { if (t.etat === 0 && !vu.has(t.id) && t.y != null && t.y + t.h > z.y + 0.9 * h * 0 + h * t.len - 2 * 0 && e.D >= t.r + 1) vu.set(t.id, now); });
    for (let i = relaches.length - 1; i >= 0; i--) if (now >= relaches[i].t) { const r = relaches.splice(i, 1)[0]; evt('pointerup', r.x, r.y, r.id); }
    if (e.pause) return;
    const att = e.tuiles.filter(t => t.etat === 0 && t.x != null);
    if (!att.length) return;
    const r0 = Math.min(...att.map(t => t.r)), bas = att.filter(t => t.r === r0);
    const cle = bas.map(t => t.id).join(',');
    let pl = plan.get(cle);
    if (!pl) {
      const Ri = Math.max(0.05, p.R + bruit());
      const prem = Math.max(...bas.map(t => vu.has(t.id) ? vu.get(t.id) : now));
      pl = { t: Math.max(prem + Ri * 1000, dernierTap + p.k * Ri * 1000), faits: 0, erreur: R() < p.err, Ri: Ri };
      plan.set(cle, pl);
    }
    if (now < pl.t) return;
    if (pl.faits >= bas.length) return;
    if (p.bas && Math.min(...bas.map(t => t.y + t.h / 2)) < z.y + p.bas * z.h) return;   // joueur qui attend que la tuile soit bas dans la zone
    const t = bas[pl.faits], id = pointeur++;
    if (pl.erreur) {
      pl.erreur = false; B.erreurs++;
      const libres = [0, 1, 2, 3].filter(c => !bas.some(b => b.c === c)), c = libres[Math.floor(R() * libres.length)];
      evt('pointerdown', z.x + (c + 0.5) * z.l / 4, t.y + t.h / 2, id); evt('pointerup', z.x + (c + 0.5) * z.l / 4, t.y + t.h / 2, id);
      pl.t = now + 700 + p.k * pl.Ri * 1000; dernierTap = now; return;
    }
    const x = t.x + t.l / 2, y = t.y + t.h / 2;
    evt('pointerdown', x, y, id); B.taps++;
    dernierTap = now; pl.faits++; pl.t = now + 40;
    if (t.type === 'longue') {
      const v = (2.2 + 0.27 * (e.niveau - 1));       // la vitesse se lit sur l'écran : le joueur la voit, il la devine ici
      const duree = (2 / 3) * t.len / v * 1000;
      relaches.push({ t: now + (R() < p.tot ? duree * 0.4 : duree * 1.05), x: x, y: y, id: id });
      if (relaches[relaches.length - 1].t < now + duree) B.lacher++;
    } else evt('pointerup', x, y, id);
  }
  setInterval(tick, 4);
}
"""


def ouvrir(pw, jeu='rythme', graine=12345, taille=(390, 844), tactile=True):
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
    ctx = nav.new_context(viewport={'width': taille[0], 'height': taille[1]}, device_scale_factor=2, has_touch=tactile, is_mobile=tactile)
    page = ctx.new_page()
    erreurs = []
    page.on('console', lambda m: erreurs.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: erreurs.append('EXCEPTION ' + str(e)))
    page.add_init_script(INIT)
    page.goto('file://' + os.path.join(RACINE, 'essai_jeu.html') + '?jeu=%s&graine=%d' % (jeu, graine))
    page.wait_for_selector('#commencer', timeout=8000)
    return nav, page, erreurs


def capture(page, nom):
    os.makedirs(CAP, exist_ok=True)
    chemin = os.path.join(CAP, nom + '.png')
    page.screenshot(path=chemin)
    return chemin


def filtrer(erreurs):
    return [e for e in erreurs if 'favicon' not in e and 'fonts.g' not in e and 'ERR_' not in e and 'Failed to load resource' not in e]


def cmd_bot(args):
    taille = tuple(int(x) for x in args.taille.split('x'))
    with sync_playwright() as pw:
        nav, page, erreurs = ouvrir(pw, graine=args.graine, taille=taille)
        page.tap('#commencer')
        page.wait_for_selector('.jr', timeout=5000)
        page.wait_for_function('() => !document.querySelector(".jeu-decompte")', timeout=6000)
        page.evaluate(BOT, {'graine': args.graine * 7 + 1, 'profil': PROFILS[args.profil]})
        t0 = 0
        points = [3, 12, 24, 40, 55] if args.captures else []
        while True:
            page.wait_for_timeout(500); t0 += 0.5
            if points and t0 >= points[0]:
                print('capture', capture(page, 'rythme_bot_%s_%ds' % (args.profil, points.pop(0))))
            if page.evaluate('!!window.__resultat') or t0 > 90:
                break
        res = page.evaluate('window.__resultat')
        bot = page.evaluate('window.__bot')
        print('profil', args.profil, 'graine', args.graine)
        print('resultat', json.dumps(res, ensure_ascii=False))
        print('niveaux (niveau, temps)', bot['niveaux'])
        print('vies perdues (niveau, temps)', bot['vies'], ' erreurs volontaires', bot['erreurs'], ' touchers', bot['taps'])
        print('erreurs console', filtrer(erreurs))
        nav.close()


def cmd_arret(args):
    with sync_playwright() as pw:
        nav, page, erreurs = ouvrir(pw)
        page.evaluate("""() => { const d = AG.jeux.liste.rythme, l = d.lancer; window.__nbFin = 0;
          d.lancer = function (z, o) { const f = o.surFin; o.surFin = r => { window.__nbFin++; f(r); }; return l.call(this, z, o); }; }""")
        page.tap('#commencer')
        page.wait_for_function('() => !document.querySelector(".jeu-decompte")', timeout=6000)
        page.wait_for_timeout(2500)
        avant = page.evaluate('({raf: __st.rafs.size, timers: __st.timers.size, ecout: __nbEcouteurs(), etat: __ctrl.essai().T})')
        print('avant arret', avant)
        page.evaluate('__ctrl.arreter()')
        page.wait_for_timeout(300)
        apres = page.evaluate('({raf: __st.rafs.size, timers: __st.timers.size, ecout: __nbEcouteurs(), zone: document.querySelector(".jeu-zone").children.length})')
        print('apres arret', apres)
        # plus d'écouteurs : un clavier / un toucher ne déclenche rien ; aucun surFin même après la fin théorique
        page.keyboard.press('KeyD'); page.wait_for_timeout(200)
        print('surFin appele', page.evaluate('window.__nbFin'), '(attendu 0)')
        ok = apres['raf'] == 0 and apres['timers'] == 0 and page.evaluate('window.__nbFin') == 0
        # arret pendant le decompte
        page.reload(); page.wait_for_selector('#commencer')
        page.evaluate("() => { window.__nbFin = 0; }")
        page.tap('#commencer'); page.wait_for_timeout(600)
        page.evaluate('__ctrl.arreter()'); page.wait_for_timeout(2500)
        print('arret pendant decompte : zone vide =', page.evaluate('document.querySelector(".jeu-zone").children.length') == 0, ' jr present =', page.evaluate('!!document.querySelector(".jr")'))
        print('RESULTAT', 'OK' if ok else 'ECHEC', ' erreurs console', filtrer(erreurs))
        nav.close()


def cmd_entrees(args):
    with sync_playwright() as pw:
        nav, page, erreurs = ouvrir(pw)
        page.tap('#commencer')
        page.wait_for_function('() => !document.querySelector(".jeu-decompte")', timeout=6000)
        def etat(): return page.evaluate('__ctrl.essai()')
        def cible():
            e = etat()
            att = [t for t in e['tuiles'] if t['etat'] == 0 and t['x'] is not None]
            r0 = min(t['r'] for t in att)
            return [t for t in att if t['r'] == r0][0], e
        # 1) vrai toucher tactile sur la tuile la plus basse (n'importe ou : bord haut puis coin)
        t, e = cible()
        page.touchscreen.tap(t['x'] + t['l'] * 0.8, t['y'] + t['h'] * 0.15)
        page.wait_for_timeout(100)
        e2 = etat(); print('tactile : tuile jouee =', [x['etat'] for x in e2['tuiles'] if x['id'] == t['id']], 'vies', e2['vies'])
        # 2) souris
        t, e = cible()
        page.mouse.click(t['x'] + t['l'] / 2, t['y'] + t['h'] / 2)
        page.wait_for_timeout(100)
        e2 = etat(); print('souris : tuile jouee =', [x['etat'] for x in e2['tuiles'] if x['id'] == t['id']], 'vies', e2['vies'])
        # 3) clavier (colonne de la tuile)
        t, e = cible()
        page.keyboard.press('DFJK'[t['c']])
        page.wait_for_timeout(100)
        e2 = etat(); print('clavier : tuile jouee =', [x['etat'] for x in e2['tuiles'] if x['id'] == t['id']], 'vies', e2['vies'])
        # 4) faute : case vide (colonne sans tuile basse)
        e = etat()
        e2 = page.evaluate("""() => { const e = __ctrl.essai(), z = e.zone;
          const att = e.tuiles.filter(t => t.etat === 0 && t.x != null), r0 = Math.min(...att.map(t => t.r)), t = att.find(t => t.r === r0);
          const c = [0, 1, 2, 3].find(c => c !== t.c), x = z.x + (c + 0.5) * z.l / 4, y = t.y + t.h / 2;
          const o = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 77, pointerType: 'touch', buttons: 1 };
          document.querySelector('.jr').dispatchEvent(new PointerEvent('pointerdown', o));
          document.querySelector('.jr').dispatchEvent(new PointerEvent('pointerup', o));
          return __ctrl.essai(); }""")
        print('case vide : vies', e['vies'], '->', e2['vies'], ' pause', e2['pause'])
        capture(page, 'rythme_faute_vide')
        page.wait_for_timeout(900)
        # 5) page non defilable
        print('defilement page :', page.evaluate('({y: window.scrollY, h: document.documentElement.scrollHeight, c: document.documentElement.clientHeight})'))
        print('touch-action zone :', page.evaluate('getComputedStyle(document.querySelector(".jr")).touchAction'))
        print('erreurs console', filtrer(erreurs))
        nav.close()


def cmd_captures(args):
    for (w, h) in [(390, 844), (360, 640)]:
        with sync_playwright() as pw:
            nav, page, erreurs = ouvrir(pw, taille=(w, h))
            capture(page, 'rythme_%dx%d_0_intro' % (w, h))
            page.tap('#commencer')
            page.wait_for_selector('.jr', timeout=5000)
            page.wait_for_timeout(300)
            capture(page, 'rythme_%dx%d_1_decompte' % (w, h))
            page.wait_for_function('() => !document.querySelector(".jeu-decompte")', timeout=6000)
            print(capture(page, 'rythme_%dx%d_2_debut' % (w, h)))
            page.wait_for_selector('.jr-manquee', timeout=5000)          # on ne touche rien : la première tuile sort par le bas
            page.wait_for_timeout(250)
            print(capture(page, 'rythme_%dx%d_7_manquee' % (w, h)))
            page.wait_for_timeout(900)
            page.evaluate(BOT, {'graine': 5, 'profil': PROFILS['visuel']})
            t = page.evaluate('__ctrl.essai().T')
            for cible, nom in [(12, '3_niveau3'), (24, '4_longues'), (None, '5_doubles'), (58, '6_vite')]:
                if cible is None:      # attend qu'une double soit bien visible
                    page.wait_for_function('''() => { const e = __ctrl.essai(); return e.tuiles.some(t => t.type === 'double' && t.etat === 0 && t.y != null && t.y > e.zone.y + 0.3 * e.zone.h && t.y < e.zone.y + 0.6 * e.zone.h); }''', timeout=40000, polling=30)
                    t = page.evaluate('__ctrl.essai().T')
                else:
                    page.wait_for_timeout(int(max(0, cible - t) * 1000)); t = cible
                print(capture(page, 'rythme_%dx%d_%s' % (w, h, nom)))
            print('niveau', page.evaluate('__ctrl.essai().niveau'), 'erreurs', filtrer(erreurs))
            nav.close()


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest='cmd', required=True)
    b = sp.add_parser('bot'); b.add_argument('profil', choices=list(PROFILS)); b.add_argument('--graine', type=int, default=12345); b.add_argument('--taille', default='390x844'); b.add_argument('--captures', action='store_true')
    sp.add_parser('arret'); sp.add_parser('entrees'); sp.add_parser('captures')
    a = ap.parse_args()
    {'bot': cmd_bot, 'arret': cmd_arret, 'entrees': cmd_entrees, 'captures': cmd_captures}[a.cmd](a)
