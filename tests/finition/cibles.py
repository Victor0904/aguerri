"""Cibles tactiles : toute cible visible plus petite que 44 px dans une dimension.
python3 tests/finition/cibles.py [neuf|rangS|tous] [390|360|tous] [ecrans]   -> liste vide attendue (hors exceptions justifiées)"""
from lib import *
JS = """() => {
 const sel='button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=switch],[tabindex]:not([tabindex="-1"])';
 const set=new Set(document.querySelectorAll('#app button,#app a[href],#app input:not([type=hidden]),#app select,#app textarea,#app summary,#app [role=button],#app [role=tab],#app [tabindex]:not([tabindex="-1"])'));
 document.querySelectorAll('#app *').forEach(e=>{ const cs=getComputedStyle(e); if(cs.cursor==='pointer'&&e.parentElement&&getComputedStyle(e.parentElement).cursor!=='pointer'&&!e.closest('button,a,summary')) set.add(e); });
 const out=[];
 set.forEach(e=>{
   if(!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})) return;
   if(e.closest('[disabled-zone],.jeu-zone')) return;
   let r=e.getBoundingClientRect();
   if(e.matches('input[type=checkbox],input[type=radio]')){ const l=e.closest('label')||(e.id&&document.querySelector('label[for='+e.id+']')); if(l) r=l.getBoundingClientRect(); }
   if(r.width<1||r.height<1) return;
   const cs=getComputedStyle(e); const inline=cs.display==='inline'&&e.parentElement&&e.parentElement.textContent.trim().length>e.textContent.trim().length+8;
   if(e.classList.contains('terme')||inline){ out.push({exception:'mot ou lien dans une phrase', t:(e.innerText||'').trim().slice(0,26), w:Math.round(r.width), h:Math.round(r.height), cls:String(e.className).slice(0,30)}); return; }
   if(r.width<44-0.5||r.height<44-0.5) out.push({t:(e.innerText||e.getAttribute('aria-label')||e.className||e.tagName).trim().replace(/\\n/g,'/').slice(0,26), w:Math.round(r.width*10)/10, h:Math.round(r.height*10)/10, cls:String(e.className).slice(0,30), tag:e.tagName});
 });
 return out; }"""
if __name__ == '__main__':
    res = lancer('cibles', JS)
    bad = [x for x in res if not x.get('exception')]; exc = [x for x in res if x.get('exception')]
    g = grouper(bad, lambda x: (x['t'], x['w'], x['h'], x['cls']))
    for x, sc in g: print('PETIT %-26s %5sx%-5s .%-28s [%s]' % (x['t'], x['w'], x['h'], x['cls'], court(sc)))
    print('Total cibles trop petites : %d motifs, %d occurrences (hors exceptions)' % (len(g), len(set((x['etat'],x['taille'],x['scene'].rstrip('+'),x['t'],x['w'],x['h']) for x in bad))))
    ex = {}
    for x in exc: ex.setdefault((x['exception'], x['cls']), 0); ex[(x['exception'], x['cls'])] += 1
    print('Exceptions :', ex)
    json.dump(bad, open(os.path.join(ICI, 'cibles_%s.json' % '_'.join(args()[0] + args()[1])), 'w'), ensure_ascii=False)
