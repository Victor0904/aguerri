"""Captures passe 3 : python3 tests/passe3/cap.py <prefixe: avant|apres> [points...]
Points : g4a g4b g5 f1 f5 g10. Écrit dans tests/passe3/captures/ et affiche des mesures."""
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'passe2'))
from lib import *
CAP3 = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'captures'); os.makedirs(CAP3, exist_ok=True)
pref = sys.argv[1]; pts = sys.argv[2:] or ['g4a', 'g4b', 'g5', 'f1', 'f5', 'g10']
AN = ANALYSE; NETTOYER_ = "()=>document.querySelectorAll('.voile').forEach(v=>v.remove())"
def shot(page, nom): page.screenshot(path=os.path.join(CAP3, pref + '_' + nom + '.png'))
with sync_playwright() as pw:
    for t in ('390', '360'):
        w, h = TAILLES[t]; nav, page, err = ouvrir(pw, w, h); preparer(page, 'rangS')
        if 'g4a' in pts:
            page.evaluate(AN); page.wait_for_timeout(1500)
            m = page.evaluate("""()=>{const o=document.querySelector('.an-tabs .onglets');const r=o.getBoundingClientRect();return {scroll:o.scrollWidth,client:o.clientWidth,bt:[...o.querySelectorAll('button')].map(b=>{const q=b.getBoundingClientRect();return [b.innerText,Math.round(q.left),Math.round(q.right)]})}}""")
            print(t, 'g4a', json.dumps(m, ensure_ascii=False)); shot(page, 'g4a_' + t)
        if 'g4b' in pts:
            aller(page, 'equipement'); page.wait_for_timeout(400)
            m = page.evaluate("""()=>{const o=document.querySelector('.ob-onglets5');if(!o)return null;return {scroll:o.scrollWidth,client:o.clientWidth,bt:[...o.querySelectorAll('button')].map(b=>{const q=b.getBoundingClientRect();return [b.innerText,Math.round(q.left),Math.round(q.right),b.scrollWidth>b.clientWidth]})}}""")
            print(t, 'g4b', json.dumps(m, ensure_ascii=False)); shot(page, 'g4b_' + t)
        if 'g5' in pts:
            aller(page, 'encheres'); page.wait_for_timeout(400)
            m = page.evaluate("""()=>{const h=document.querySelector('#vue h1, #vue h2');if(!h)return null;const cs=getComputedStyle(h);return {txt:h.innerText,fs:cs.fontSize,h:h.getBoundingClientRect().height,lh:cs.lineHeight,sw:h.scrollWidth,cw:h.clientWidth}}""")
            print(t, 'g5', m); shot(page, 'g5_' + t)
        if 'f5' in pts:
            aller(page, 'chambre'); page.wait_for_timeout(300); shot(page, 'f5_chambre_' + t)
            aller(page, 'profil'); page.wait_for_timeout(300); shot(page, 'f5_profil_' + t)
            m = page.evaluate("""()=>[...document.querySelectorAll('.jauge')].slice(0,4).map(j=>[getComputedStyle(j).backgroundColor,getComputedStyle(j).backgroundImage.slice(0,60)])""")
            print(t, 'f5', m)
        if 'f1' in pts:
            page.evaluate("()=>{const p=AG.perso();p.stats.force=55.2+0.0043;p.stats.precision=40.2;AG.sauver()}")
            aller(page, 'profil'); shot(page, 'f1_profil_' + t)
            print(t, 'f1 profil', page.evaluate("()=>[...document.querySelectorAll('.pf-val')].slice(0,3).map(e=>e.innerText)"))
            aller(page, 'entrainement', {'gain': {'stat': 'force', 'de': 55.2, 'a': 55.38, 'g': 0.18}}); page.wait_for_timeout(1500); shot(page, 'f1_entrainement_' + t)
            print(t, 'f1 entrainement', page.evaluate("()=>[...document.querySelectorAll('.stat-val,.gain-vol')].map(e=>e.innerText)"))
            page.evaluate("()=>{const b=[...document.querySelectorAll('#vue button.parch')].find(b=>!b.disabled);b&&b.click()}"); page.wait_for_timeout(600); shot(page, 'f1_fiche_' + t)
            print(t, 'f1 fiche', page.evaluate("()=>(document.querySelector('.modale')||{innerText:''}).innerText.match(/[+]?\\d+[,.]\\d+/g)"))
            page.evaluate(NETTOYER_)
            aller(page, 'equipement'); shot(page, 'f1_equipement_' + t)
            print(t, 'f1 equip', page.evaluate("()=>[...document.querySelectorAll('.ob-stat b,.ob-stat em')].slice(0,6).map(e=>e.innerText)"))
        print(t, 'erreurs', [e for e in err if 'favicon' not in e and 'font' not in e.lower()][:3]); nav.close()
