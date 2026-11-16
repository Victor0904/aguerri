"""Essai de src/objets.js dans le navigateur : python3 tests/objets_nav.py
Charge base.js puis objets.js dans Chrome sans écran, vérifie qu'aucune erreur ne sort en console,
compare un tirage avec Node (même graine, même objet) et capture une planche (tests/captures/objets.png)."""
import os, json, subprocess
from playwright.sync_api import sync_playwright

ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.dirname(ICI); CAP = os.path.join(ICI, 'captures')
os.makedirs(CAP, exist_ok=True)
PAGE = """<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><link rel="stylesheet" href="file://%(r)s/src/style.css">
<style>body{height:auto}#app{height:auto;min-height:0;padding:12px;gap:10px;display:flex;flex-direction:column}</style></head>
<body><div id="app"></div><script src="file://%(r)s/src/base.js"></script><script src="file://%(r)s/src/objets.js"></script></body></html>""" % {'r': RACINE}
JS = """() => {
  const AG = window.AG, O = AG.objets, el = AG.el, app = document.getElementById('app');
  const carte = (o) => el('div', { class: 'ligne', style: 'align-items:flex-start;gap:8px' },
    el('span', { html: O.icone(o.slot), style: 'color:' + O.QUALITES[o.qualite].couleur + ';flex-shrink:0' }),
    el('div', { class: 'col', style: 'gap:0' }, el('b', { text: o.nom + (o.niv ? ' +' + o.niv : ''), style: 'color:' + O.QUALITES[o.qualite].couleur }),
      el('span', { class: 'doux', style: 'font-size:13px', text: O.QUALITES[o.qualite].nom + ' · rang ' + 'D C B A S SS SSS SSSS SSSS+'.split(' ')[o.rang] + ' · ' + AG.util.fmt(o.prix) + ' or' }),
      O.lignes(o).map((l) => el('span', { style: 'font-size:14px', text: l }))));
  const objets = [0, 1, 2, 3, 4].map((q) => O.generer({ rang: 2 + q, qualite: q, graine: 100 + q }));
  O.forger(objets[4]); O.forger(objets[4]);
  app.appendChild(el('div', { class: 'parch col', style: 'padding:10px' }, objets.map(carte)));
  app.appendChild(el('div', { class: 'bois col', style: 'padding:10px' }, O.boutique('2026-11-13', 4, 42).slice(0, 4).map(carte)));
  app.appendChild(el('div', { class: 'ligne', style: 'padding:6px;gap:14px;color:var(--ivoire)' }, O.SLOTS.map((s) => el('span', { html: O.icone(s), title: O.NOMS_SLOT[s] }))));
  return { cles: Object.keys(O).sort(), temoin: O.generer({ rang: 3, graine: 2026 }), svg: document.querySelectorAll('#app svg').length, globales: Object.keys(window).filter((k) => /objet|butin|boutique/i.test(k)) };
}"""
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
    page = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2).new_page(); err = []
    page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: err.append('EXCEPTION ' + str(e)))
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(('file:', 'about:', 'data:')) else r.abort())
    chemin = os.path.join(CAP, 'objets_page.html'); open(chemin, 'w', encoding='utf-8').write(PAGE)
    page.goto('file://' + chemin); page.wait_for_function('window.AG && window.AG.objets')
    res = page.evaluate(JS); page.wait_for_timeout(300)
    page.screenshot(path=os.path.join(CAP, 'objets.png'), full_page=True)
    node = subprocess.run(['node', '-e', "global.window=global;require('./src/base.js');require('./src/objets.js');console.log(JSON.stringify(AG.objets.generer({rang:3,graine:2026})))"], cwd=RACINE, capture_output=True, text=True).stdout.strip()
    print('API :', ', '.join(res['cles']))
    print('icônes insérées :', res['svg'], '| globales ajoutées :', res['globales'])
    print('navigateur = Node :', json.dumps(res['temoin'], ensure_ascii=False, separators=(',', ':')) == node, '|', res['temoin']['nom'])
    print('erreurs console :', [e for e in err if 'ERR_FAILED' not in e and 'favicon' not in e])
    nav.close(); os.remove(chemin)
