import sys, json; sys.path.insert(0,'.')
from lib import *
NET="document.querySelectorAll('.voile,.bulle').forEach(v=>v.remove());const t=document.getElementById('toasts');t&&(t.innerHTML='')"
src=open("mesure.py").read(); exec(src[src.index("CREER ="):src.index("JS = open")])
JS=open('mes.js').read()
w,h=int(sys.argv[1]),int(sys.argv[2]); P='ft_%d_'%w
def mes(page,nom):
    r=page.evaluate(JS)
    pet=[x for x in r['petites'] if not x.get('terme')]
    print('  [mesure %s] haut=%s petites=%s texte=%s tronque=%s couvert=%s'%(nom,r['haut'],[(x['t'],x['w'],x['h']) for x in pet][:6],[(x['t'],x['fs']) for x in r['texte']][:6],[(x['t'],x['sw'],x['cw']) for x in r['tronque']][:5],[x for x in r['couvert'] if 'terme' not in x['par']][:5]))
def vis(page): return page.evaluate("""[...document.querySelectorAll('#app button, .modale button')].filter(b=>b.checkVisibility()&&b.getBoundingClientRect().width>0).map(b=>b.innerText.trim().replace(/\\n/g,' ').slice(0,28)).filter(x=>x)""")
def tap(page,sel,txt=None,n=0,wait=600):
    loc=page.locator(sel,has_text=txt) if txt else page.locator(sel)
    if loc.count()<=n: print('  !! introuvable',sel,txt); return False
    loc.nth(n).scroll_into_view_if_needed(); loc.nth(n).tap(); page.wait_for_timeout(wait); return True
def aller(page,e,p=None):
    page.evaluate(NET); page.evaluate("()=>{AG.ui._sections={};AG.ui._pages={}}"); page.evaluate("([e,p])=>AG.aller(e,p,{racine:true})",[e,p]); page.wait_for_timeout(600)
def modale(page): return page.evaluate("(()=>{const m=document.querySelector('.modale');return m?m.innerText.replace(/\\n+/g,' | '):null})()")
def pos(page,txt):
    return page.evaluate("(t)=>{const b=[...document.querySelectorAll('#app button')].find(b=>b.innerText.trim().startsWith(t)&&b.checkVisibility());if(!b)return null;const r=b.getBoundingClientRect();const n=document.querySelector('.nav');return {top:Math.round(r.top),bottom:Math.round(r.bottom),navTop:n?Math.round(n.getBoundingClientRect().top):null,vh:innerHeight}}",txt)
with sync_playwright() as pw:
    nav,page,err=ouvrir(pw,w,h); page.wait_for_selector('text=Créer mon personnage',timeout=15000)
    page.evaluate(CREER); page.wait_for_timeout(600)
    print('CHAMBRE guide: bouton S\'entraîner', pos(page,"S'entraîner")); print(' La tour', pos(page,'La tour'), 'Se reposer',pos(page,'Se reposer'))
    page.evaluate("document.querySelector('.ecran').scrollTop=0")
    aller(page,'tour'); print('TOUR neuf+guide: Combattre', pos(page,'Combattre'), '| scrollTop init', page.evaluate("document.querySelector('.ecran').scrollTop"), cap(page,P+'tour_guide'))
    aller(page,'entrainement'); print('ENTR+guide: première carte', page.evaluate("(()=>{const c=[...document.querySelectorAll('#vue button.parch')][0].getBoundingClientRect();return [Math.round(c.top),Math.round(c.bottom),innerHeight]})()")); cap(page,P+'entr_guide')
    aller(page,'entrainement'); tap(page,'#vue button.parch','Force'); cap(page,P+'fiche'); print('FICHE', page.evaluate("(()=>{const m=document.querySelector('.modale');const r=m.getBoundingClientRect();return {top:r.top,bottom:r.bottom,sh:m.scrollHeight,ch:m.clientHeight,vh:innerHeight, boutons:[...m.querySelectorAll('button')].map(b=>[b.innerText.trim(),Math.round(b.getBoundingClientRect().top),Math.round(b.getBoundingClientRect().bottom)])}})()"))
    page.evaluate(NET)
    # étage suivant
    aller(page,'tour'); tap(page,'button','Combattre',wait=1500); page.wait_for_timeout(500)
    page.evaluate("document.querySelectorAll('.cb-haut button').forEach(b=>/Passer/.test(b.innerText)&&b.click())"); page.wait_for_timeout(1500)
    print('FIN boutons', vis(page)); 
    r=tap(page,'button','Étage suivant',wait=1000); print('ETAGE SUIVANT ->', page.evaluate('AG.ecranCourant()'), vis(page)[:6])
    cap(page,P+'apres_suivant')
    aller(page,'tour'); tap(page,'button','Mes timers',wait=800); print('MES TIMERS ->', page.evaluate('AG.ecranCourant()'), texte(page)[:200])
    print(err[:3]); nav.close()
