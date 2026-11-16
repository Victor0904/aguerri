"""Contrastes réels : couleur du texte contre le fond MOYEN derrière le texte, mesuré sur capture (le texte est masqué pour relever le fond).
python3 tests/finition/contrastes.py [neuf|rangS|tous] [390|360|tous] [ecrans]
Sortie : tableau par famille (noms d'objet par qualité sur parchemin et sur bois, textes doux, texte courant) et liste des textes sous 4,5:1 (3:1 si grand)."""
from lib import *
import io, re, statistics
from PIL import Image
import numpy as np
def lin(c):
    c = np.asarray(c, dtype=float) / 255.0
    return np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def lum(c): l = lin(c); return 0.2126 * l[..., 0] + 0.7152 * l[..., 1] + 0.0722 * l[..., 2]
def rapport(a, b):
    la, lb = float(lum(a)), float(lum(b))
    if la < lb: la, lb = lb, la
    return (la + 0.05) / (lb + 0.05)
JS_TEXTES = r"""() => {
 const out=[]; const w=document.createTreeWalker(document.getElementById('app'),NodeFilter.SHOW_TEXT); let n;
 const rgba=s=>{const m=s.match(/[\d.]+/g).map(Number); return [m[0],m[1],m[2],m.length>3?m[3]:1];};
 while(n=w.nextNode()){
   const t=n.textContent.replace(/\s+/g,' ').trim(); if(!t) continue; const e=n.parentElement; if(!e||e.closest('script,style,.jeu-zone,svg')) continue;
   if(!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})) continue;
   const g=document.createRange(); g.selectNodeContents(n); const r=g.getBoundingClientRect(); if(r.width<3||r.height<3) continue;
   if(r.bottom<0||r.top>innerHeight-4||r.right<0||r.left>innerWidth) continue;
   const cs=getComputedStyle(e); let op=1; for(let a=e;a;a=a.parentElement) op*=parseFloat(getComputedStyle(a).opacity);
   // matière (parchemin, bois, autre) : plus proche ancêtre
   let mat='autre'; for(let a=e;a;a=a.parentElement){ if(a.classList&&a.classList.contains('parch')){mat='parchemin';break;} if(a.classList&&(a.classList.contains('bois'))){mat='bois';break;} if(a.classList&&a.classList.contains('nav')){mat='bois';break;} }
   const q=[...(e.classList||[])].filter(c=>/^q[0-4]$/.test(c))[0]||null;
   out.push({t:t.slice(0,30), c:rgba(cs.color), op:op, x:Math.max(0,r.left), y:Math.max(0,r.top), w:Math.min(r.width,innerWidth-r.left), h:Math.min(r.height,innerHeight-r.top), fs:parseFloat(cs.fontSize), fw:parseInt(cs.fontWeight)||400, mat:mat, q:q, cls:String(e.className&&e.className.baseVal===undefined?e.className:'').slice(0,24)});
 }
 return out; }"""
CACHER = "(()=>{let s=document.getElementById('__cache');if(!s){s=document.createElement('style');s.id='__cache';document.head.appendChild(s);}s.textContent='#app *{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important} #app svg text{fill:transparent!important;stroke:none!important}';})()"
MONTRER = "(()=>{const s=document.getElementById('__cache'); if(s) s.remove();})()"
def mesurer_page(page):
    res = []
    vue = page.evaluate("()=>document.getElementById('vue').scrollHeight"); ch = page.evaluate("()=>document.getElementById('vue').clientHeight")
    ys = [0]
    if vue > ch * 1.2: ys += [int(ch * 0.8 * k) for k in range(1, min(4, int(vue / (ch * 0.8))))]
    for y in ys:
        page.evaluate("(y)=>{document.getElementById('vue').scrollTop=y}", y); page.wait_for_timeout(120)
        textes = page.evaluate(JS_TEXTES)
        page.evaluate(CACHER); page.wait_for_timeout(60)
        img = np.asarray(Image.open(io.BytesIO(page.screenshot())).convert('RGB'))
        page.evaluate(MONTRER)
        for t in textes:
            x0, y0 = int(t['x']), int(t['y']); x1, y1 = int(t['x'] + t['w']) + 1, int(t['y'] + t['h']) + 1
            reg = img[max(0, y0):max(1, y1), max(0, x0):max(1, x1)].reshape(-1, 3)
            if len(reg) == 0: continue
            bg = reg.mean(0); sombre = np.percentile(lum(reg), 3); clair = np.percentile(lum(reg), 97)
            c = np.array(t['c'][:3], dtype=float); a = t['c'][3] * t['op']
            eff = c * a + bg * (1 - a)
            t['bg'] = [int(v) for v in bg]; t['eff'] = [int(v) for v in eff]; t['ratio'] = rapport(eff, bg)
            # pire cas : fond le plus défavorable de la zone (plus proche du texte en luminosité)
            lt = float(lum(eff)); pire = min(abs(lt - sombre), abs(lt - clair))
            t['pire'] = rapport(eff, reg[np.argmin(np.abs(lum(reg) - (sombre if abs(lt - sombre) < abs(lt - clair) else clair)))])
            t['grand'] = t['fs'] >= 24 or (t['fs'] >= 18.66 and t['fw'] >= 700)
            res.append(t)
    page.evaluate("document.getElementById('vue').scrollTop=0")
    return res
if __name__ == '__main__':
    etats, tailles, only = args(); tout = []
    for et in etats:
        for tl in tailles:
            w, h = TAILLES[tl]; lignes = []
            def rappel(page, nom, ouvert):
                if ouvert: return
                try:
                    for t in mesurer_page(page): t.update(scene=nom, etat=et, taille=tl); lignes.append(t)
                except Exception as ex: print('  ERREUR', nom, str(ex)[:100])
            errs = parcours(w, h, et, only, rappel); tout += lignes
            print('== %s %sx%s : %d textes mesurés ; erreurs console %s' % (et, w, h, len(lignes), errs[:2]))
    # tableau par famille
    def fam(t):
        if t['q']: return 'nom d\'objet %s sur %s' % (['Commun', 'Rare', 'Épique', 'Légendaire', 'Mythique'][int(t['q'][1])], t['mat'])
        return None
    fams = {}
    for t in tout:
        f = fam(t)
        if f: fams.setdefault(f, []).append(t['ratio'])
    print('\nNOMS D\'OBJET (contraste moyen / minimum, nombre de mesures)')
    for f in sorted(fams): print('  %-40s moy %.2f  min %.2f  (%d)' % (f, statistics.mean(fams[f]), min(fams[f]), len(fams[f])))
    doux = [t for t in tout if re.search(r'\bdoux\b', t['cls'])]
    for m in ('parchemin', 'bois', 'autre'):
        l = [t['ratio'] for t in doux if t['mat'] == m]
        if l: print('  texte doux sur %-10s moy %.2f  min %.2f  (%d)' % (m, statistics.mean(l), min(l), len(l)))
    for m in ('parchemin', 'bois', 'autre'):
        l = [t['ratio'] for t in tout if t['mat'] == m]
        if l: print('  tous les textes sur %-10s moy %.2f  min %.2f  (%d)' % (m, statistics.mean(l), min(l), len(l)))
    bas = {}
    for t in tout:
        seuil = 3.0 if t['grand'] else 4.5
        if t['ratio'] < seuil: bas.setdefault((t['t'], t['cls'], round(t['ratio'], 1), tuple(t['c'][:3]), tuple(t['bg'])), []).append('%s/%s/%s' % (t['etat'], t['taille'], t['scene']))
    print('\nTEXTES SOUS LE SEUIL (4,5:1 ; 3:1 si grand) : %d motifs' % len(bas))
    for k, sc in sorted(bas.items(), key=lambda z: z[0][2])[:60]: print('  %.1f  %-30s .%-20s texte%s fond%s [%s]' % (k[2], k[0], k[1], k[3], k[4], court(sc)))
    json.dump([{k: v for k, v in t.items()} for t in tout], open(os.path.join(ICI, 'contrastes_%s.json' % os.environ.get('ETIQ', 'mesure')), 'w'), ensure_ascii=False)
