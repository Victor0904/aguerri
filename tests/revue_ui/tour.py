import sys, json
from lib import *
ECRANS='bienvenue,creation,persos,chambre,entrainement,repos,profil,quetes,reglages,tour,competences,equipement,encheres,arene,guilde,classements,amis,epreuve'.split(',')
W=int(sys.argv[1]); H=int(sys.argv[2]); ETAT=sys.argv[3]  # neuf|plein
tag='%s_%dx%d'%(ETAT,W,H)
JSMES="""() => {
 const out={petites:[],texte:[],cache:[]};
 const nav=document.querySelector('nav, .barre, #barre');
 const navTop = nav? nav.getBoundingClientRect().top : innerHeight;
 document.querySelectorAll('button,a,input,select,[role=button],.onglet,.puce,.chip,[onclick]').forEach(e=>{const r=e.getBoundingClientRect(); const cs=getComputedStyle(e); if(r.width<2||r.height<2||cs.visibility==='hidden'||cs.display==='none')return; if(r.bottom<0||r.top>innerHeight)return; if(r.height<44||r.width<44) out.petites.push({t:(e.innerText||e.className||e.tagName).trim().slice(0,22).replace(/\\n/g,'/'),w:Math.round(r.width),h:Math.round(r.height)});});
 let mn=99; const tiny={};
 document.querySelectorAll('body *').forEach(e=>{ if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return; const r=e.getBoundingClientRect(); if(r.width<1||r.height<1)return; const cs=getComputedStyle(e); if(cs.visibility==='hidden')return; const fs=parseFloat(cs.fontSize); if(fs<13){const k=fs+'|'+e.textContent.trim().slice(0,20); tiny[k]=1;} mn=Math.min(mn,fs);});
 out.minfs=mn; out.tiny=Object.keys(tiny).slice(0,8);
 out.nav=navTop; out.sw=document.documentElement.scrollWidth; out.cw=innerWidth;
 const sc=[...document.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+8&&['auto','scroll'].includes(getComputedStyle(e).overflowY)).map(e=>(e.id||e.className)+':'+e.clientHeight+'/'+e.scrollHeight);
 out.scroll=sc; return out; }"""
def etat_plein(page):
    page.evaluate("""() => { const AG=window.AG,O=AG.objets,p=AG.perso(); AG.etat.or=250000; AG.STATS.forEach(s=>p.stats[s]=140); p.rang=4; p.tour.max=47; p.energie=100;
      for(let i=0;i<40;i++) AG.etat.coffre.push(O.generer({niv:30+(i%15),qualite:i%5,graine:900+i}));
      const base=JSON.parse(localStorage.getItem('__fauxdb')||'{}'),t=Date.now();
      for(let j=0;j<3;j++){const o=O.generer({niv:30+j,qualite:2+(j%3),graine:4300+j});
       base['encheres/u_a'+j]={nom:['Brunehaut','Gaspard le Roux','Aliénor'][j],ventes:[{id:'va'+j,objet:o,mise:Math.round(O.valeur(o)*0.6),achat:Math.round(O.valeur(o)*1.5),debut:t-3600000,fin:t+(2+j)*3600000}],closes:[],offres:[]};}
      localStorage.setItem('__fauxdb',JSON.stringify(base)); AG.sauver(); }""")
with sync_playwright() as pw:
    nav,page,err=ouvrir(pw,W,H)
    page.add_init_script('window.__fauxUid="u_moi";')
    page.wait_for_selector('text=Créer mon personnage',timeout=15000); page.wait_for_timeout(500)
    res={}
    def visit(e,suf=''):
        page.evaluate("document.querySelectorAll('.voile,.modale').forEach(v=>v.remove())")
        page.evaluate("(e)=>AG.aller(e,null,{racine:true})",e); page.wait_for_timeout(900)
        cap(page,'t_%s_%s%s'%(tag,e,suf))
        m=page.evaluate(JSMES); res[e+suf]=m
        sc=m['scroll']
        if sc:
            page.evaluate("document.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+8&&['auto','scroll'].includes(getComputedStyle(e).overflowY))e.scrollTop=99999})"); page.wait_for_timeout(300)
            cap(page,'t_%s_%s%s_bas'%(tag,e,suf))
    visit('bienvenue') if False else None
    page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom'); cap(page,'t_%s_creation'%tag)
    page.tap('#nom'); page.keyboard.type('Ysolde'); page.tap('text=Créer le personnage'); page.wait_for_timeout(900)
    if ETAT=='plein':
        etat_plein(page)
        page.evaluate("AG.aller('guilde',null,{racine:true})"); page.wait_for_timeout(600)
        l=page.locator('button:visible',has_text='Rejoindre')
        if l.count(): l.first.tap(); page.wait_for_timeout(900)
    for e in ECRANS[2:]:
        try: visit(e)
        except Exception as ex: print('ERR',e,ex)
    if True:
        for t in ['Porté','Coffre','Forge','Boutique','Mystère']:
            page.evaluate("document.querySelectorAll('.voile,.modale').forEach(v=>v.remove());AG.aller('equipement',null,{racine:true})"); page.wait_for_timeout(500)
            l=page.locator('button:visible',has_text=t)
            if l.count():
                l.first.tap(); page.wait_for_timeout(600); cap(page,'t_%s_equip_%s'%(tag,t)); res['equip_'+t]=page.evaluate(JSMES)
                if res['equip_'+t]['scroll']:
                    page.evaluate("document.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+8&&['auto','scroll'].includes(getComputedStyle(e).overflowY))e.scrollTop=99999})"); page.wait_for_timeout(300); cap(page,'t_%s_equip_%s_bas'%(tag,t))
    json.dump(res,open(os.path.join(ICI,'mesures_%s.json'%tag),'w'),ensure_ascii=False,indent=1)
    print('erreurs',err); nav.close()
