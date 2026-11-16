"""Hauteurs (px) des écrans-fleuves, personnage rang S avec 40 objets, rien de déplié. python3 hauteurs_fleuves.py [390|360|tous]"""
from lib import *
tail = sys.argv[1] if len(sys.argv) > 1 else 'tous'
res = {}
with sync_playwright() as pw:
    for t in (['390', '360'] if tail == 'tous' else [tail]):
        w, h = TAILLES[t]
        nav, page, err = ouvrir(pw, w, h); preparer(page, 'rangS')
        def m(nom, ecran, ong=None, params=None):
            aller(page, ecran, params)
            if ong: onglet(page, ong)
            res['%s|%s' % (t, nom)] = hauteur(page)
        m('coffre', 'equipement', 'Coffre'); m('forge', 'equipement', 'Forge'); m('boutique', 'equipement', 'Boutique'); m('porte', 'equipement', 'Porté')
        m('encheres', 'encheres'); m('lexique', 'lexique'); m('objectifs', 'objectifs')
        for o in ['Semaine', 'Hauts faits']:
            m('objectifs:' + o, 'objectifs', o)
        m('competences', 'competences'); m('profil', 'profil'); m('quetes', 'quetes'); m('chambre', 'chambre')
        nav.close()
for k in sorted(res): print('%-28s %6d' % (k, res[k]))
json.dump(res, open(os.path.join(ICI2, 'hauteurs_fleuves_%s.json' % os.environ.get('ETIQ', 'mesure')), 'w'), indent=1)
