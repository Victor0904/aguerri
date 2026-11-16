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
with sync_playwright() as pw:
    nav,page,err=ouvrir(pw,w,h); page.wait_for_selector('text=Créer mon personnage',timeout=15000)
    page.evaluate(CREER); page.wait_for_timeout(500); page.evaluate(RANGS); page.wait_for_timeout(300)
    page.evaluate("AG.etat.guide={fini:true}; AG.sauver()")
    aller(page,'competences'); tap(page,'#vue summary','Condition'); cap(page,P+'cond_ouverte'); 
    print('COND:', page.evaluate("(()=>{const d=document.querySelector('#vue details[open]');return d?d.innerText.replace(/\\n+/g,' | '):null})()")); mes(page,'condition ouverte')
    print('summary a un marqueur ?', page.evaluate("(()=>{const s=[...document.querySelectorAll('#vue summary')].find(x=>/Condition/.test(x.innerText));const cs=getComputedStyle(s);return [cs.listStyleType,cs.display,s.querySelector('svg')?1:0]})()"))
    # comparer
    aller(page,'competences'); tap(page,'#vue button','Comparer deux'); tap(page,'#vue button','Lancer la comparaison',wait=3500); cap(page,P+'comparer_res'); 
    t=texte(page); print('COMPARER RESULTAT:', t[t.find('Résultat'):][:900]); page.evaluate("document.querySelector('.ecran').scrollTop=9999"); cap(page,P+'comparer_res_bas'); mes(page,'comparer résultat')
    # mystère achat
    aller(page,'equipement'); page.evaluate("document.querySelectorAll('#vue .onglets button')[4].click()"); page.wait_for_timeout(400)
    tap(page,'button','Acheter',wait=1500); cap(page,P+'mystere_achat'); print('MYSTERE ACHAT ->', modale(page) or texte(page)[-500:]); print(vis(page)[-6:]); mes(page,'mystère achat')
    # objectifs
    aller(page,'objectifs'); print('OBJ', texte(page)[:700]);
    tap(page,'#vue button','Programme 2'); cap(page,P+'prog2'); print('prog2 ->',texte(page)[:200])
    # entrainement: où est le programme ?
    aller(page,'entrainement'); t=texte(page); print('ENTR ', t[:500]); 
    page.evaluate("document.querySelector('.ecran').scrollTop=9999"); cap(page,P+'entr_bas')
    # tour: combattre rang S, appuis
    aller(page,'chambre'); print('CHAMBRE boutons', vis(page))
    aller(page,'tour'); cap(page,P+'tour'); print('TOUR', vis(page)); mes(page,'tour')
    tap(page,'button','Combattre',wait=1500); page.wait_for_timeout(2500); cap(page,P+'combat_s'); print('COMBAT visible:', texte(page)[:260])
    # popup à vide / légende
    page.evaluate("document.querySelectorAll('.cb-haut button').forEach(b=>/Passer/.test(b.innerText)&&b.click())"); page.wait_for_timeout(1500); cap(page,P+'fin_s'); print('FIN', texte(page)[:900]); mes(page,'fin combat')
    tap(page,'button','Analyser',wait=1500); cap(page,P+'analyse_s'); mes(page,'analyse')
    tap(page,'button','Chercher encore',wait=6000); cap(page,P+'recherche'); t=texte(page); print('RECHERCHE ->', t[t.find('Meilleur réglage'):][:900]); mes(page,'recherche')
    print(err[:3]); nav.close()
