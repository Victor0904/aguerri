"""Détoure les planches de deux personnages et produit c_<id>.webp (en pied, 760 px) et t_<id>.jpg (tête, 160 px)."""
import os, sys, glob, numpy as np
from PIL import Image
from rembg import remove, new_session
ICI = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(ICI, 'ennemis'); OUT = os.path.join(ICI, 'ennemis_det'); os.makedirs(OUT, exist_ok=True)
ses = new_session('isnet-general-use')
NOMS = {'boss10': 'e_boss10', 'boss20': 'e_boss20', 'boss30': 'e_boss30', 'boss40': 'e_boss40', 'boss50': 'e_boss50', 'boss60': 'e_boss60', 'boss70': 'e_boss70', 'boss80': 'e_boss80', 'boss90': 'e_boss90', 'boss100': 'e_boss100'}
def tete(im):
    a = np.array(im)[:, :, 3].astype(float); h, w = a.shape
    # axe du corps : barycentre du torse (les armes fines pèsent peu), puis sommet de la tête sur cet axe
    torse = a[int(h * 0.22): int(h * 0.5)].sum(0); cx = int((torse * np.arange(w)).sum() / max(1.0, torse.sum()))
    c = int(h * 0.27); bande = a[:, max(0, cx - c // 5): min(w, cx + c // 5)].sum(1); ys = np.where(bande > 255 * 3)[0]
    y0 = max(0, int(ys[0]) - int(c * 0.06)) if len(ys) else 0
    # recentre sur la tête elle-même
    zone = a[y0: y0 + int(c * 0.6), max(0, cx - c // 2): min(w, cx + c // 2)].sum(0)
    if zone.sum() > 0: cx = max(0, cx - c // 2) + int((zone * np.arange(len(zone))).sum() / zone.sum())
    x0 = max(0, min(w - c, cx - c // 2))
    fond = Image.new('RGBA', (c, c), (38, 30, 44, 255)); fond.alpha_composite(im.crop((x0, y0, x0 + c, y0 + c)))
    return fond.convert('RGB').resize((160, 160), Image.LANCZOS)
for f in sorted(glob.glob(os.path.join(SRC, 'duo_*.png'))):
    ids = os.path.basename(f)[4:-4].split('_')
    if all(os.path.exists(os.path.join(OUT, 'c_%s.webp' % NOMS.get(i, 'e_' + i))) for i in ids): continue   # déjà fait
    im = Image.open(f).convert('RGB'); det = remove(im, session=ses, post_process_mask=True)
    from scipy import ndimage
    arr = np.array(det); a = arr[:, :, 3]; w = a.shape[1]
    lab, n = ndimage.label(a > 60)
    tailles = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)); cx = ndimage.center_of_mass(np.ones_like(lab), lab, range(1, n + 1))
    gros = sorted(range(n), key=lambda i: -tailles[i])[:2]; gros.sort(key=lambda i: cx[i][1])
    milieu = (cx[gros[0]][1] + cx[gros[1]][1]) / 2 if len(gros) == 2 else w / 2
    for k in range(2):
        masque = np.zeros(a.shape, bool)
        for i in range(n):
            if tailles[i] < 60: continue
            cote = 0 if cx[i][1] < milieu else 1
            if i in gros: cote = gros.index(i)
            if cote == k: masque |= (lab == i + 1)
        masque = ndimage.binary_dilation(masque, iterations=2)
        p = arr.copy(); p[:, :, 3] = np.where(masque, a, 0)
        part = Image.fromarray(p); pa = p[:, :, 3] > 40
        ys = np.where(pa.any(1))[0]; xs = np.where(pa.any(0))[0]
        part = part.crop((xs[0], ys[0], xs[-1] + 1, ys[-1] + 1))
        nom = NOMS.get(ids[k], 'e_' + ids[k])
        H = 760; part2 = part.resize((max(1, round(part.width * H / part.height)), H), Image.LANCZOS)
        part2.save(os.path.join(OUT, 'c_%s.webp' % nom), quality=86, method=6)
        tete(part2).save(os.path.join(OUT, 't_%s.jpg' % nom), quality=84)
        print(nom, part2.size, 'composantes', n)
