"""Accessibilité : boutons sans nom accessible, focus visible, zoom texte 120 %, animations sous prefers-reduced-motion.
python3 tests/finition/acces.py [neuf|rangS|tous] [390|360|tous] [ecrans]"""
from lib import *
JS = r"""() => { const out=[]; const vis=e=>e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true});
 document.querySelectorAll('#app button,#app [role=button],#app a,#app input,#app select').forEach(b=>{
   if(!vis(b)) return; const nom=(b.getAttribute('aria-label')||b.innerText||b.textContent||b.title||'').trim();
   const lie=b.id&&document.querySelector('label[for="'+b.id+'"]');
   if(!nom&&!lie) out.push({k:'sans nom accessible', t:b.tagName+'.'+String(b.className).slice(0,30)}); });
 return out; }"""
if __name__ == '__main__':
    res = lancer('acces', JS)
    g = grouper(res, lambda x: (x['k'], x['t']))
    for x, sc in g: print('%-24s %-40s %s' % (x['k'], x['t'], court(sc)))
    print('Total : %d' % len(g))
