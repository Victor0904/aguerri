"""Captures d'écrans. python3 cap_ecrans.py <etat> <taille> <prefixe> ecran[:Onglet[:ouvrir]] ...   (ouvrir = déplier tout)"""
from lib import *
etat, t, pref = sys.argv[1], sys.argv[2], sys.argv[3]
with sync_playwright() as pw:
    w, h = TAILLES[t]; nav, page, err = ouvrir(pw, w, h); preparer(page, etat)
    for spec in sys.argv[4:]:
        sc = 0
        if '@' in spec: spec, sc = spec.split('@'); sc = int(sc)
        parts = spec.split(':'); aller(page, parts[0])
        if len(parts) > 1 and parts[1]: onglet(page, parts[1])
        if len(parts) > 2: ouvrir_tout(page)
        page.evaluate('(y)=>{document.getElementById("vue").scrollTop=y}', sc); page.wait_for_timeout(200)
        nom = '%s_%s_%s%s' % (pref, t, spec.replace(':', '_'), ('_s%d' % sc) if sc else '')
        cap(page, nom); print(nom, hauteur(page))
    print('erreurs', [e for e in err if 'favicon' not in e and 'fonts' not in e][:3])
    nav.close()
