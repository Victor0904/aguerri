from base import *
from PIL import Image
import io, collections
def lum(c):
    def f(v):
        v/=255; return v/12.92 if v<=0.03928 else ((v+0.055)/1.055)**2.4
    return 0.2126*f(c[0])+0.7152*f(c[1])+0.0722*f(c[2])
def cr(a,b):
    la,lb=lum(a),lum(b); 
    if la<lb: la,lb=lb,la
    return (la+0.05)/(lb+0.05)
import re
def parse(s):
    m=re.findall(r'[\d.]+',s); return tuple(int(float(x)) for x in m[:3])
def mesure(page,sel,nom,nth=0):
    loc=page.locator(sel).nth(nth)
    info=loc.evaluate("e=>{const cs=getComputedStyle(e);const r=e.getBoundingClientRect();return {c:cs.color,fs:cs.fontSize,fw:cs.fontWeight,x:r.x,y:r.y,w:r.width,h:r.height,o:cs.opacity}}")
    png=page.screenshot(clip={'x':max(0,info['x']),'y':max(0,info['y']),'width':max(1,min(info['w'],390-info['x'])),'height':max(1,info['h'])})
    im=Image.open(io.BytesIO(png)).convert('RGB'); px=list(im.getdata()); tc=parse(info['c'])
    # bg = median of pixels farther from text colour than from the mode
    cnt=collections.Counter(px); bg=cnt.most_common(1)[0][0]
    # estimate bg as average of pixels in the 50% closest to the lightest/darkest majority
    far=[p for p in px if sum(abs(p[i]-tc[i]) for i in range(3))>150]
    if far: bg=tuple(sum(p[i] for p in far)//len(far) for i in range(3))
    print('%-34s fs=%s fw=%s texte=%s fond=%s contraste=%.2f'%(nom,info['fs'],info['fw'],tc,bg,cr(tc,bg)))
with sync_playwright() as pw:
    nav,page,err=debut(pw)
    page.evaluate("""()=>{const AG=window.AG,O=AG.objets,p=AG.perso();AG.etat.or=5000;p.tour.max=20;for(let i=0;i<12;i++)AG.etat.coffre.push(O.generer({niv:3+i%4,qualite:i%5,graine:77+i}));AG.sauver();AG.aller('chambre',null,{racine:true})}""")
    page.wait_for_timeout(500)
    mesure(page,"text=Encore 60 points","chambre texte secondaire parchemin")
    mesure(page,"text=Guerrière humaine","chambre sous-titre sur image")
    mesure(page,"nav button >> nth=1","barre bas onglet inactif") if page.locator('nav button').count() else None
    mesure(page,"text=Entraînement >> nth=0","barre bas Entraînement")
    mesure(page,"text=Se reposer","bouton fer Se reposer")
    mesure(page,"text=S'entraîner","bouton or")
    page.evaluate("AG.aller('entrainement',null,{racine:true})"); page.wait_for_timeout(500)
    mesure(page,"text=100 points d'énergie","entrainement sous-titre sur image")
    mesure(page,"text=Gain 100 %","pastille Gain verte")
    mesure(page,"text=La forge","sous-titre carte jeu")
    page.evaluate("AG.aller('equipement',null,{racine:true})"); page.wait_for_timeout(500); page.tap("button:has-text('Coffre')"); page.wait_for_timeout(500)
    for q in ['Commun','Rare','Épique']:
        loc=page.locator("text=/^%s ·/"%q)
    # item names by quality color
    names=page.evaluate("[...document.querySelectorAll('#vue button')].map(b=>{const n=b.querySelector('b,strong,.nom,span');return n?[n.innerText,getComputedStyle(n).color]:null}).filter(Boolean).slice(0,8)")
    print(names)
    nav.close()
