"""Découpe les planches d'icônes 4 × 4 en o_<id>.webp (128 px, fond transparent)."""
import os, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
ICI = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(ICI, 'objets'); OUT = os.path.join(ICI, 'objets_det'); os.makedirs(OUT, exist_ok=True)
PLANCHES = {
  'planche_armes1.png': ['epee', 'espadon', 'hache', 'hallebarde', 'dague', 'rapiere', 'sabre', 'masse', 'marteau', 'fleau', 'gourdin', 'lance', 'arc', 'arbalete', 'baton', 'sceptre'],
  'planche_armes2_casques.png': ['baguette', 'grimoire', 'orbe', 'luth', 'harpe', 'flute', 'cor', 'fronde', 'heaume', 'casque', 'capuche', 'chapeau', 'bandeau', 'masque', 'diademe', 'couronne'],
  'planche_armures_gants_bottes.png': ['armure', 'mailles', 'brigandine', 'tunique', 'robe', 'manteau', 'gambison', 'pourpoint', 'gants', 'gantelets', 'brassards', 'bracelets', 'bottes', 'sandales', 'solerets', 'sabots'],
  'planche_bijoux.png': ['anneau_fer', 'bague_rubis', 'chevaliere', 'sceau', 'torsade', 'bague_saphir', 'anneau_os', 'bague_emeraude', 'amulette_pierre', 'pendentif_lune', 'talisman_dent', 'medaillon_soleil', 'collier_perles', 'torque', 'reliquaire', 'fetiche'],
  'planche_l_armes.png': ['lame', 'glaive', 'claymore', 'marteau_guerre', 'maillet', 'massue', 'pique', 'epieu', 'javelot', 'sarbacane', 'crosse', 'codex', 'stylet', 'poignard', 'coutelas', 'serpe'],
  'planche_l_casques_armures.png': ['vielle', 'lyre', 'armet', 'bassinet', 'barbute', 'chapel', 'cerveliere', 'camail', 'capuchon', 'coiffe', 'calotte', 'tiare', 'cuirasse', 'plastron', 'harnois', 'cotte_mailles'],
  'planche_l_gants_bottes.png': ['broigne', 'surcot', 'mante', 'justaucorps', 'mitaines', 'moufles', 'manchettes', 'cestes', 'mitons', 'bottines', 'brodequins', 'cuissardes', 'chausses', 'souliers', 'poulaines', 'mocassins'],
  'planche_l_bijoux_reliques.png': ['jambieres', 'greves', 'alliance', 'scapulaire', 'pendeloque', 'charme', 'breloque', 'relique', 'r_sceau', 'r_couronne', 'r_etendard', 'r_coeur', 'r_oeil', 'fragments', 'coffret_mystere', 'bourse'],
}
for f, noms in PLANCHES.items():
    im = Image.open(os.path.join(SRC, f)).convert('RGB'); a = np.asarray(im).astype(int); h, w = a.shape[:2]
    # fond : gris sombre peu saturé ; on l'estime localement (léger vignettage) par un flou large du minimum
    gris = a.mean(2); sat = a.max(2) - a.min(2)
    bord = np.concatenate([gris[0], gris[-1], gris[:, 0], gris[:, -1]]); g0 = np.median(bord)
    fond = (np.abs(gris - g0) < 14) & (sat < 14)
    lab, n = ndimage.label(fond)
    bords = set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1]); bords.discard(0)
    tailles = ndimage.sum(fond, lab, range(1, n + 1))
    ext = np.isin(lab, list(bords))
    trous = np.zeros_like(ext)
    for i in range(n):
        if (i + 1) not in bords and tailles[i] > 260:
            m = lab == i + 1
            if (np.abs(gris[m] - g0) < 9).mean() > 0.9: trous |= m
    plein = ~(ext | trous)
    plein = ndimage.binary_opening(plein, iterations=1)
    alpha = Image.fromarray((plein * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.8))
    rgba = im.convert('RGBA'); rgba.putalpha(alpha)
    lab2, n2 = ndimage.label(plein)
    t2 = ndimage.sum(plein, lab2, range(1, n2 + 1)); c2 = ndimage.center_of_mass(plein, lab2, range(1, n2 + 1))
    for k, nom in enumerate(noms):
        r, c = divmod(k, 4); m = np.zeros((h, w), bool)
        for i in range(n2):
            if t2[i] < 30: continue
            if int(c2[i][0] * 4 / h) == r and int(c2[i][1] * 4 / w) == c: m |= lab2 == i + 1
        ys = np.where(m.any(1))[0]; xs = np.where(m.any(0))[0]
        if not len(ys): print('VIDE', nom); continue
        arr = np.array(rgba); arr[:, :, 3] = np.where(ndimage.binary_dilation(m, iterations=2), arr[:, :, 3], 0)
        ic = Image.fromarray(arr).crop((xs[0] - 2, ys[0] - 2, xs[-1] + 3, ys[-1] + 3))
        cote = max(ic.size); car = Image.new('RGBA', (cote, cote), (0, 0, 0, 0)); car.alpha_composite(ic, ((cote - ic.width) // 2, (cote - ic.height) // 2))
        car.resize((128, 128), Image.LANCZOS).save(os.path.join(OUT, 'o_%s.webp' % nom), quality=88, method=6)
    print(f, 'fond', g0, 'composantes', n2)
import glob
fs = sorted(glob.glob(OUT + '/o_*.webp')); print(len(fs), sum(os.path.getsize(x) for x in fs) // 1024, 'Ko')
out = Image.new('RGB', (16 * 100, 8 * 100), (30, 22, 34))
ordre = [n for l in PLANCHES.values() for n in l]
for i, n in enumerate(ordre):
    ic = Image.open(OUT + '/o_%s.webp' % n).resize((92, 92)); bg = [(246, 232, 200), (70, 40, 90), (30, 22, 34), (150, 60, 50)][(i // 16) % 4]
    t = Image.new('RGB', (100, 100), bg); t.paste(ic, (4, 4), ic); out.paste(t, ((i % 16) * 100, (i // 16) * 100))
out.save('/tmp/planche_objets.png')
