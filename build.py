"""Assemble le jeu : python3 build.py  ->  dist/index.html + dist/img/"""
import os, glob, shutil, re
ICI = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ICI, 'src'); DIST = os.path.join(ICI, 'dist')
import json
ORDRE = json.load(open(os.path.join(SRC, 'ordre.json'), encoding='utf-8'))   # ordre de chargement, partagé avec outils/construire.js
def lire(p):
    return open(p, encoding='utf-8').read()
js = []; manquants = []
for f in ORDRE:
    p = os.path.join(SRC, f)
    if os.path.exists(p): js.append('// ===== %s\n%s' % (f, lire(p)))
    else: manquants.append(f)
jeux = sorted(glob.glob(os.path.join(SRC, 'jeux', '*.js')))
for p in jeux: js.append('// ===== jeux/%s\n%s' % (os.path.basename(p), lire(p)))
code = '\n'.join(js).replace('</script', '<\\/script')
html = lire(os.path.join(SRC, 'index.tpl.html')).replace('/*CSS*/', lire(os.path.join(SRC, 'style.css'))).replace('/*JS*/', code)
os.makedirs(DIST, exist_ok=True)
open(os.path.join(DIST, 'index.html'), 'w', encoding='utf-8').write(html)
d = os.path.join(DIST, 'img')
if os.path.isdir(d): shutil.rmtree(d)
shutil.copytree(os.path.join(ICI, 'img'), d)
print('dist/index.html : %d Ko ; %d images ; jeux : %s ; absents : %s' % (len(html.encode()) // 1024, len(os.listdir(d)), [os.path.basename(p)[:-3] for p in jeux], manquants))
