import sys, json, re; sys.path.insert(0,'.')
from lib import *
CREER = """() => { const AG = window.AG; if (!AG.etat) AG.etat = AG.nouvelEtat(); AG.regles.creerPerso({nom:'Ysolde', race:'humain', sexe:'f', cls:'guerrier'}); AG.sauver(); AG.aller('chambre', null, {racine:true}); }"""
RANGS = """() => { const AG=window.AG,O=AG.objets,R=AG.regles,p=AG.perso(); AG.etat.or=250000; AG.etat.fragments=400;
  AG.STATS.forEach((s,i)=>p.stats[s]=100+i*7); p.rang=4; p.tour.max=47; p.energie=100;
  for(let i=0;i<40;i++) AG.etat.coffre.push(O.generer({rang:Math.min(4,i%5),niv:30+(i%15),qualite:i%5,graine:900+i}));
  O.SLOTS.slice(0,5).forEach((s,i)=>{ p.equip[s]=O.generer({rang:4,niv:40,qualite:i%5,slot:s,graine:1200+i}); });
  p.comps.equipees = R.configDefaut(p);
  try { for (let i=0;i<4;i++) R.rangerPreset(p, i, 'Réglage '+(i+1)); } catch(e) {}
  const base=JSON.parse(localStorage.getItem('__fauxdb')||'{}'),t=Date.now();
  for(let j=0;j<3;j++){const o=O.generer({niv:30+j,qualite:2+(j%3),graine:4300+j});
   base['encheres/u_a'+j]={nom:['Brunehaut','Gaspard','Aliénor'][j],ventes:[{id:'va'+j,objet:o,mise:Math.round(O.valeur(o)*0.6),achat:Math.round(O.valeur(o)*1.5),debut:t-3600000,fin:t+(2+j)*3600000}],closes:[],offres:[]};}
  localStorage.setItem('__fauxdb',JSON.stringify(base)); AG.sauver(); }"""
JS = open('mes.js').read()
NET = "document.querySelectorAll('.voile,.bulle').forEach(v=>v.remove());const t=document.getElementById('toasts');t&&(t.innerHTML='')"
def aller(page,e,p=None):
    page.evaluate(NET); page.evaluate("()=>{ if(window.AG&&AG.ui){ AG.ui._sections={}; AG.ui._pages={}; } }")
    page.evaluate("([e,p])=>window.AG.aller(e,p,{racine:true})",[e,p]); page.wait_for_timeout(600)
def ouvrir_tout(page):
    for _ in range(6):
        n=page.evaluate("""()=>{let n=0;document.querySelectorAll('#app [aria-expanded=false]').forEach(b=>{if(b.checkVisibility()){b.click();n++}});document.querySelectorAll('#app [data-plus]').forEach(b=>{if(b.checkVisibility()){b.click();n++}});return n}""")
        if not n: break
        page.wait_for_timeout(150)
from PIL import Image
import io, statistics
COLLECTE = """() => { const out=[]; const wk=document.createTreeWalker(document.getElementById('app'),NodeFilter.SHOW_TEXT); let nd; const vh=innerHeight,vw=innerWidth; const nv=document.querySelector('.nav'); const nt=(nv&&nv.checkVisibility())?nv.getBoundingClientRect().top:vh;
 while(nd=wk.nextNode()){ const t=nd.textContent.replace(/\\s+/g,' ').trim(); if(!t)continue; const e=nd.parentElement; if(!e||e.closest('script,style,.jeu-zone'))continue; if(!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue;
  const rg=document.createRange(); rg.selectNodeContents(nd); const r=rg.getBoundingClientRect(); if(r.width<3||r.height<3||r.top<0||r.bottom>nt||r.left<0||r.right>vw)continue;
  const cs=getComputedStyle(e); let op=1,n=e; while(n&&n!==document.body){op*=parseFloat(getComputedStyle(n).opacity);n=n.parentElement}
  out.push({t:t.slice(0,30),x:r.left,y:r.top,w:r.width,h:r.height,col:cs.color,fs:parseFloat(cs.fontSize),fw:parseInt(cs.fontWeight),op:op,cls:String(e.className).slice(0,22)}); }
 return out; }"""
def lum(c):
    f=lambda v:(lambda u: u/12.92 if u<=.03928 else ((u+.055)/1.055)**2.4)(v/255)
    return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])
def pixcontraste(page, vh):
    sv=page.evaluate("(()=>{const e=document.querySelector('.ecran');return e?e.scrollHeight:0})()")
    res={}; steps=[0]
    if sv>vh: steps=list(range(0,int(sv-vh*0.5),int(vh*0.7)))+[99999]
    for st in steps[:14]:
        page.evaluate("(s)=>{const e=document.querySelector('.ecran'); if(e) e.scrollTop=s}",st); page.wait_for_timeout(120)
        items=page.evaluate(COLLECTE)
        page.add_style_tag(content="#app *{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important}")
        page.wait_for_timeout(80); im=Image.open(io.BytesIO(page.screenshot())).convert('RGB')
        page.evaluate("document.querySelectorAll('style').forEach(s=>{if(s.textContent.startsWith('#app *{color:transparent'))s.remove()})")
        for it in items:
            x0,y0=int(it['x']),int(it['y']); x1,y1=int(it['x']+it['w']),int(it['y']+it['h'])
            crop=im.crop((max(0,x0),max(0,y0),min(im.width,x1),min(im.height,y1)))
            px=list(crop.getdata())
            if not px: continue
            med=tuple(statistics.median(p[i] for p in px) for i in range(3))
            inner=it['col'][it['col'].index('(')+1:it['col'].index(')')]; c=[float(v) for v in inner.replace('/',' ').replace(',',' ').split()]
            fg=c[:3]; a=c[3] if len(c)>3 else 1; a*=it['op']; fg=[fg[i]*a+med[i]*(1-a) for i in range(3)]
            L1,L2=lum(fg),lum(med); cr=(max(L1,L2)+.05)/(min(L1,L2)+.05)
            grand=it['fs']>=24 or (it['fs']>=18.66 and it['fw']>=700); need=3 if grand else 4.5
            if cr<need:
                k=(it['t'],round(cr,1))
                if k not in res: res[k]={'t':it['t'],'cr':round(cr,2),'need':need,'fs':it['fs'],'fg':'#%02x%02x%02x'%tuple(int(v) for v in fg),'bg':'#%02x%02x%02x'%tuple(int(v) for v in med),'cls':it['cls']}
    page.evaluate("(()=>{const e=document.querySelector('.ecran'); if(e) e.scrollTop=0})()")
    return list(res.values())
ECRANS=['persos','chambre','entrainement','epreuve','repos','profil','quetes','objectifs','lexique','reglages','tour','competences','equipement','encheres','arene','guilde','classements','amis']
etat,w,h = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
only = sys.argv[4].split(',') if len(sys.argv)>4 else None
res=[]
with sync_playwright() as pw:
    nav,page,err=ouvrir(pw,w,h)
    page.wait_for_selector('text=Créer mon personnage',timeout=15000)
    page.evaluate(CREER); page.wait_for_timeout(500)
    if etat=='rangS':
        page.evaluate(RANGS)
        page.evaluate("AG.aller('guilde',null,{racine:true})"); page.wait_for_timeout(600)
        l=page.locator('button:visible',has_text='Rejoindre')
        if l.count(): l.first.tap(); page.wait_for_timeout(800)
    def mesurer(nom, ouv):
        r=page.evaluate(JS); r['contraste']=pixcontraste(page,h) if ouv else []; r['scene']=nom+('+' if ouv else ''); r['etat']=etat; r['w']=w; res.append(r)
    for e in ECRANS:
        if only and e not in only: continue
        aller(page,e); mesurer(e,False)
        cap(page,'m_%s_%d_%s'%(etat,w,e))
        ouvrir_tout(page); mesurer(e,True)
        try:
            gs=page.evaluate("[...document.querySelectorAll('#vue .onglets')].map(g=>[...g.querySelectorAll('button')].map(b=>b.innerText.trim()))")
            for gi,g in enumerate(gs[:1]):
                for ti,tt in enumerate(g):
                    aller(page,e); page.evaluate("([gi,ti])=>document.querySelectorAll('#vue .onglets')[gi].querySelectorAll('button')[ti].click()",[gi,ti]); page.wait_for_timeout(500)
                    mesurer('%s:%s'%(e,tt),False); cap(page,'m_%s_%d_%s_%s'%(etat,w,e,re.sub(r'\W','',tt)))
                    ouvrir_tout(page); mesurer('%s:%s'%(e,tt),True)
        except Exception as ex: print('onglets',e,str(ex)[:80])
    print('erreurs',[x for x in err if 'favicon' not in x and 'fonts' not in x][:3])
    nav.close()
json.dump(res,open('mes_%s_%d%s.json'%(etat,w,'_'+sys.argv[4].replace(',','_') if only else ''),'w'),ensure_ascii=False)
print(len(res),'scenes')
