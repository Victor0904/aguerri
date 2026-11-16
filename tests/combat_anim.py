"""Essai des animations de combat : python3 tests/combat_anim.py [scenario,...] [--rm]
Rafales de captures (toutes les 150 ms pendant 6 s) -> tests/captures/anim_<scenario>_NN.png ; cadence ; fuites.
Scénarios : gm (guerrier contre mage), pal (paladin, bouclier et soin, contre l'étage 10), e10, e30, e60 (coup chargé),
e80 (soin canalisé), s5 (rang S, 5 compétences), tout (défaut)."""
import os, sys, time, json
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fumee import creer, CAP, RACINE

INSTR = """
window.__pend = { raf: new Set(), to: new Set(), iv: new Set() };
(() => {
  const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window);
  window.requestAnimationFrame = cb => { const id = raf(t => { window.__pend.raf.delete(id); cb(t); }); window.__pend.raf.add(id); return id; };
  window.cancelAnimationFrame = id => { window.__pend.raf.delete(id); caf(id); };
  const st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window);
  window.setTimeout = (cb, ms, ...a) => { const id = st((...x) => { window.__pend.to.delete(id); cb(...x); }, ms, ...a); window.__pend.to.add(id); return id; };
  window.clearTimeout = id => { window.__pend.to.delete(id); ct(id); };
  const si = window.setInterval.bind(window), ci = window.clearInterval.bind(window);
  window.setInterval = (cb, ms, ...a) => { const id = si(cb, ms, ...a); window.__pend.iv.add(id); return id; };
  window.clearInterval = id => { window.__pend.iv.delete(id); ci(id); };
})();
"""

PAL = [dict(id='bouclier_sacre', mode='timer', debut=1.5, intervalle=18), dict(id='imposition_des_mains', mode='timer', debut=6, intervalle=16), dict(id='jugement', mode='auto', prio=1), dict(id='chatiment', mode='auto', prio=2), dict(id='aura_de_devotion', mode='timer', debut=9, intervalle=22)]
SCEN = {
  'gm':  dict(cls='guerrier', ennemi='mage', decor='arene'),
  'pal': dict(cls='paladin', etage=10, rang=4, liste=PAL, aller='Bouclier sacré', force=60),
  'pal2': dict(cls='paladin', etage=10, rang=4, liste=PAL, aller='Imposition', force=60),
  'e10': dict(cls='guerrier', etage=10, aller='entre en rage'),
  'e30': dict(cls='paladin', etage=30, aller='lève son bouclier'),
  'e60': dict(cls='guerrier', etage=60, rang=4, comps=5, force=120, aller='arme un coup'),
  'e80': dict(cls='mage', etage=80, rang=4, comps=5, force=120, aller='prépare un soin'),
  's5':  dict(cls='archer', etage=45, rang=4, comps=5, force=110),
  's5b': dict(cls='barde', etage=45, rang=4, comps=5, force=110),
  's5c': dict(cls='assassin', etage=45, rang=4, comps=5, force=110),
}

LANCER = """(c) => { const AG = window.AG, p = AG.perso(); window.__fin = 0;
  if (c.rang != null) { p.rang = c.rang; p.tour.max = 60; }
  if (c.liste) p.comps.equipees = c.liste.map(x => Object.assign({ niv: 3 }, x));
  else if (c.comps) p.comps.equipees = AG.competences.configParDefaut(p.cls, c.comps).map(x => Object.assign(x, { niv: 3 }));
  AG.STATS.forEach(s => p.stats[s] = c.force || 24);
  const a = AG.regles.combattant(p); let b, spriteB, teinteB = null, titre;
  if (c.etage) { const e = AG.tour.etage(c.etage); b = e.combattant; spriteB = e.sprite; teinteB = e.teinte; titre = 'Tour, étage ' + c.etage; }
  else { b = { nom: 'Mage noir', cls: c.ennemi, stats: Object.assign({}, a.stats), competences: AG.competences.configParDefaut(c.ennemi, 4).map(x => Object.assign(x, { niv: 2 })), effets: [], mods: { pv: 1, degats: 1 } }; spriteB = 'elfe-h'; titre = 'Duel'; }
  window.__V = AG.combatUI.jouer({ titre, a, b, spriteA: AG.sprite(p), spriteB, teinteB, decor: c.decor || 'combat', graine: c.graine || 4242,
    surFin: () => { window.__fin++; return { lignes: [AG.el('span', { text: 'Fin' })], actions: [{ texte: 'Retour', surClic: () => AG.retour() }] }; } });
  return JSON.stringify({ duree: window.__V.res.duree, evts: window.__V.res.evts.length, vainqueur: window.__V.res.vainqueur }); }"""

def ouvrir(pw, rm=False):
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
    ctx = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1, has_touch=True, is_mobile=True, reduced_motion='reduce' if rm else 'no-preference')
    ctx.add_init_script(INSTR)
    page = ctx.new_page(); err = []
    page.on('console', lambda m: err.append(m.text) if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: err.append('EXCEPTION ' + str(e)))
    page.goto('file://' + os.path.join(RACINE, 'dist', 'index.html'))
    return nav, ctx, page, err

def filtre(err): return [x for x in err if 'favicon' not in x and 'fonts.g' not in x and 'ERR_' not in x]

def rafale(page, tag, duree=6.0, pas=0.15, vitesse=1):
    t0 = time.time(); n = 0
    if vitesse == 2: page.locator('.cb-haut button').first.tap()
    while time.time() - t0 < duree:
        t = time.time()
        page.screenshot(path=os.path.join(CAP, 'anim_%s_%02d.png' % (tag, n)))
        n += 1
        rest = pas - (time.time() - t)
        if rest > 0: page.wait_for_timeout(int(rest * 1000))
    return n

def avance(page, motif, avant=1.0):
    """Accélère la lecture (×10) jusqu'à `avant` secondes avant le premier événement dont le texte contient `motif`."""
    t = page.evaluate("(m) => { const V = window.__V, e = V.res.evts.find(e => (e.txt || '').includes(m)); return e ? e.t : -1; }", motif)
    if t < 0: print('  motif introuvable :', motif); return
    page.evaluate("() => { window.__V.vitesse = 10; }")
    page.wait_for_function("(t) => window.__V.t >= t || window.__V.fini", arg=max(0, t - avant), timeout=60000)
    page.evaluate("() => { window.__V.vitesse = 1; }")
    print('  avance jusqu\'à t=%.1f (événement à %.1f)' % (page.evaluate('() => window.__V.t'), t))

def scenario(pw, nom, rm=False, rafales=True):
    c = SCEN[nom]
    nav, ctx, page, err = ouvrir(pw, rm)
    creer(page, cls=c['cls'])
    info = page.evaluate(LANCER, c)
    tag = nom + ('_rm' if rm else '')
    print(tag, info)
    if c.get('aller'): avance(page, c['aller'])
    n = rafale(page, tag) if rafales else 0
    # état de la lecture après la rafale
    print(tag, '%d captures ; t=%.1f ; erreurs' % (n, page.evaluate('() => window.__V.t')), filtre(err))
    nav.close()

def cadence(pw):
    nav, ctx, page, err = ouvrir(pw)
    creer(page, cls='guerrier')
    page.evaluate(LANCER, SCEN['gm'])
    page.wait_for_timeout(300)
    page.evaluate("() => { window.__n = 0; window.__dt = []; let l = performance.now(); (function f(t) { window.__n++; window.__dt.push(t - l); l = t; if (window.__go !== false) requestAnimationFrame(f); })(performance.now()); }")
    page.wait_for_timeout(5000)
    r = page.evaluate("() => { window.__go = false; const d = window.__dt.slice(5).sort((a, b) => a - b); return { n: window.__n, med: d[Math.floor(d.length / 2)], p95: d[Math.floor(d.length * .95)], max: d[d.length - 1], t: window.__V.t, longs: d.filter(x => x > 20).length }; }")
    print('cadence ×1 sur 5 s : %d images (%.1f/s), médiane %.1f ms, p95 %.1f ms, max %.1f ms, %d images > 20 ms ; t=%.1f' % (r['n'], r['n'] / 5, r['med'], r['p95'], r['max'], r['longs'], r['t']))
    print('erreurs', filtre(err))
    nav.close()

def compter(page):
    return page.evaluate("() => ({ raf: window.__pend.raf.size, to: window.__pend.to.size, iv: window.__pend.iv.size, cb: document.querySelectorAll('[class*=\"cb-\"]').length, cv: document.querySelectorAll('canvas').length, svg: document.querySelectorAll('svg filter').length })")

def fuites(pw):
    nav, ctx, page, err = ouvrir(pw)
    creer(page, cls='paladin')
    page.wait_for_timeout(500)
    cdp = ctx.new_cdp_session(page)
    def noeuds():
        cdp.send('HeapProfiler.collectGarbage'); cdp.send('HeapProfiler.collectGarbage')
        return cdp.send('Memory.getDOMCounters')
    base = compter(page); n0 = noeuds()
    print('avant        ', base, n0)
    page.evaluate(LANCER, SCEN['pal'])
    page.wait_for_timeout(2500)
    print('en combat    ', compter(page))
    # rafraîchissements répétés : pas de calque en double
    for _ in range(4):
        page.evaluate("() => window.AG.rafraichir()"); page.wait_for_timeout(120)
    r = page.evaluate("() => ({ scenes: document.querySelectorAll('.cb-scene').length, canvas: document.querySelectorAll('.cb-scene canvas').length, svgs: document.querySelectorAll('.cb-scene > svg').length, pers: document.querySelectorAll('.cb-pers').length, bans: document.querySelectorAll('.cb-ban-c').length, t: window.__V.t })")
    print('après 4 rafraîchir()', r)
    # Passer coupe tout : état final propre
    page.locator('.cb-haut button', has_text='Passer').tap(); page.wait_for_timeout(500)
    print('après Passer ', compter(page), 'surFin =', page.evaluate("() => window.__fin"),
          'vols =', page.evaluate("() => document.querySelectorAll('.cb-vol').length"))
    page.screenshot(path=os.path.join(CAP, 'anim_passer.png'))
    # revoir puis quitter en plein combat
    page.locator('button', has_text='Revoir le combat').tap(); page.wait_for_timeout(1800)
    print('revoir       ', compter(page))
    page.evaluate("() => window.AG.retour()"); page.wait_for_timeout(400)
    after = compter(page); n1 = noeuds()
    print('après quitter', after, n1)
    print('écran', page.evaluate("() => window.AG.ecranCourant()"), '; V.d =', page.evaluate("() => window.__V.d"), '; V.X =', page.evaluate("() => window.__V.X"), '; raf V =', page.evaluate("() => window.__V.raf + ',' + window.__V.rafP"))
    print('nœuds DOM avant/après :', n0['nodes'], n1['nodes'], '; écouteurs', n0['jsEventListeners'], n1['jsEventListeners'], '; documents', n0['documents'], n1['documents'])
    # quitter pendant l'intro et pendant la fin (pluie dorée)
    page.evaluate(LANCER, SCEN['gm']); page.wait_for_timeout(300); page.evaluate("() => window.AG.retour()"); page.wait_for_timeout(300)
    print('quitter en intro', compter(page))
    page.evaluate(LANCER, SCEN['gm']); page.evaluate("() => { window.__V.vitesse = 2; }")
    page.wait_for_selector('.cb-fin', timeout=70000); page.wait_for_timeout(1200)
    page.screenshot(path=os.path.join(CAP, 'anim_fin.png'))
    print('fin naturelle', compter(page), 'surFin =', page.evaluate("() => window.__fin"))
    page.evaluate("() => window.AG.retour()"); page.wait_for_timeout(400)
    print('quitter pendant la pluie', compter(page))
    print('erreurs', filtre(err))
    nav.close()

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    rm = '--rm' in sys.argv
    noms = args[0].split(',') if args and args[0] != 'tout' else (list(SCEN) if not args or args[0] == 'tout' else [])
    with sync_playwright() as pw:
        if args and args[0] in ('cadence', 'fuites'):
            (cadence if args[0] == 'cadence' else fuites)(pw)
        else:
            for n in noms: scenario(pw, n, rm)
