"""A1 : le bouton « Combattre » de la tour est-il visible à l'arrivée ? (avec guidage au pas 3, sans guidage ; deux tailles). AG_DIST pour une autre version."""
from lib import *
MESURE = """() => { const b=[...document.querySelectorAll('#vue button')].find(b=>/^Combattre/.test(b.innerText.trim())); if(!b) return null; const r=b.getBoundingClientRect(); const nv=document.querySelector('.nav'); const nt=nv.getBoundingClientRect().top;
  return {haut:Math.round(r.top), bas:Math.round(r.bottom), barre:Math.round(nt), visible: r.top>=0 && r.bottom<=nt+1, cibleCentre: (()=>{const e=document.elementFromPoint(r.left+r.width/2, Math.min(r.top+r.height/2, innerHeight-1)); return !!e && (b===e||b.contains(e)||e.contains(b));})()}; }"""
ok = True
with sync_playwright() as pw:
    for t in ['390', '360']:
        w, h = TAILLES[t]
        for guide in ['pas3', 'sans']:
            nav, page, err = ouvrir(pw, w, h); preparer(page, 'neuf')
            if guide == 'pas3':
                page.evaluate("()=>{const p=AG.perso(); AG.etat.guide=null; AG.guide.relancer(); p.suivi.seances=1;}")
            else:
                page.evaluate("()=>{AG.etat.guide={etape:5,fini:true,base:{seances:0,combats:0}}}")
            page.evaluate("AG.aller('tour',null,{racine:true})"); page.wait_for_timeout(700)
            m = page.evaluate(MESURE); cap(page, 'tour_%s_%s' % (t, guide))
            print(t, guide, m); ok = ok and m and m['visible'] and m['cibleCentre']
            nav.close()
print('RÉSULTAT', 'OK' if ok else 'ÉCHEC')
