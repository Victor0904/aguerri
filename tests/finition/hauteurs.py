"""Hauteur de défilement de chaque écran (px). python3 tests/finition/hauteurs.py [neuf|rangS|tous] [390|360|tous] (ETIQ=nom pour l'étiquette du fichier de sortie)"""
from lib import *
JS = """() => { const v=document.getElementById('vue'); return [{h:v.scrollHeight, vh:v.clientHeight}]; }"""
if __name__ == '__main__':
    etiq = os.environ.get('ETIQ', 'mesure')
    res = lancer('hauteurs', JS); r = {}
    for x in res:
        if x['scene'].endswith('+'): continue
        r['%s|%s|%s' % (x['etat'], x['taille'], x['scene'])] = x['h']
    for k in sorted(r): print('%-40s %5d' % (k, r[k]))
    json.dump(r, open(os.path.join(ICI, 'hauteurs_%s.json' % etiq), 'w'), ensure_ascii=False, indent=1)
