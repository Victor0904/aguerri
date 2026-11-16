"""Tailles de texte : rien sous 12 px ; phrases (5 mots et plus) >= 14 px ; libellés >= 12,5 px.
python3 tests/finition/textes.py [neuf|rangS|tous] [390|360|tous] [ecrans]"""
from lib import *
JS = """() => {
 const out=[]; const w=document.createTreeWalker(document.getElementById('app'),NodeFilter.SHOW_TEXT); let n;
 while(n=w.nextNode()){
   const t=n.textContent.replace(/\\s+/g,' ').trim(); if(!t) continue; const e=n.parentElement; if(!e) continue;
   if(e.closest('script,style,noscript,.jeu-zone')) continue;
   if(!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})) continue;
   const rg=document.createRange(); rg.selectNodeContents(n); const r=rg.getBoundingClientRect(); if(r.width<1||r.height<1) continue;
   let fs=parseFloat(getComputedStyle(e).fontSize);
   if(e instanceof SVGElement&&e.getScreenCTM){ const m=e.getScreenCTM(); if(m) fs=fs*m.a; }
   const mots=t.split(' ').length; const phrase=mots>=5&&t.length>=25;
   const min=phrase?14:12.5;
   if(fs<min-0.01) out.push({t:t.slice(0,34), fs:Math.round(fs*100)/100, min:min, cls:String(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className).slice(0,26), tag:e.tagName});
 }
 return out; }"""
if __name__ == '__main__':
    res = lancer('textes', JS)
    g = grouper(res, lambda x: (x['t'], x['fs'], x['cls']))
    for x, sc in g: print('TEXTE %5s<%-4s %-34s .%-22s [%s]' % (x['fs'], x['min'], x['t'], x['cls'], court(sc)))
    print('Total textes sous le plancher : %d motifs, %d occurrences' % (len(g), len(set((x['etat'],x['taille'],x['scene'].rstrip('+'),x['t']) for x in res))))
    json.dump(res, open(os.path.join(ICI, 'textes_%s.json' % '_'.join(args()[0] + args()[1])), 'w'), ensure_ascii=False)
