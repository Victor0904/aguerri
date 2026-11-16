"""Débords : élément hors écran, texte coupé par overflow sans points de suspension, texte hors de sa carte,
rangée défilante sans indice, bouton fixe qui recouvre du contenu non défilable, bouton sur deux lignes.
python3 tests/finition/debords.py [neuf|rangS|tous] [390|360|tous] [ecrans]"""
from lib import *
JS = r"""() => {
 const out=[]; const app=document.getElementById('app'), W=innerWidth, vue=document.getElementById('vue');
 const vis=e=>e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true});
 const nom=e=>(e.id?'#'+e.id:'')+(e.className&&e.className.baseVal===undefined?'.'+String(e.className).trim().split(/\s+/).slice(0,2).join('.'):e.tagName);
 const txt=e=>(e.innerText||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,28);
 if(document.documentElement.scrollWidth>W+1) out.push({k:'page plus large que l\'écran', t:'html', d:document.documentElement.scrollWidth});
 if(vue&&vue.scrollWidth>vue.clientWidth+1) out.push({k:'écran plus large que sa zone', t:'#vue', d:vue.scrollWidth+'/'+vue.clientWidth});
 const clipAnc=e=>{ for(let a=e.parentElement;a&&a!==app.parentElement;a=a.parentElement){ const cs=getComputedStyle(a); if(a!==app&&a!==vue&&(cs.overflowX!=='visible')) return a; } return null; };
 // 1. éléments hors écran (hors rangées défilantes)
 app.querySelectorAll('*').forEach(e=>{
   if(!vis(e)||e.closest('.jeu-zone,svg')) return; const r=e.getBoundingClientRect(); if(r.width<1||r.height<1) return;
   if(r.right>W+1||r.left<-1){ const c=clipAnc(e); if(c){ const cr=c.getBoundingClientRect(); if(cr.right<=W+1&&cr.left>=-1) return; }
     if(getComputedStyle(e).position==='absolute'&&getComputedStyle(e).pointerEvents==='none') return;
     out.push({k:'dépasse la largeur de l\'écran', t:nom(e)+' '+txt(e), d:Math.round(r.left)+'→'+Math.round(r.right)}); }
 });
 // 2. rangées défilantes horizontales : indice requis
 app.querySelectorAll('*').forEach(e=>{
   if(!vis(e)) return; const cs=getComputedStyle(e);
   if((cs.overflowX==='auto'||cs.overflowX==='scroll')&&e.scrollWidth>e.clientWidth+2&&e!==vue&&!e.closest('.jeu-zone')){
     const indice=e.classList.contains('defile')||cs.maskImage!=='none'||cs.webkitMaskImage!=='none';
     if(!indice) out.push({k:'rangée défilante sans indice', t:nom(e)+' '+txt(e), d:e.scrollWidth+'/'+e.clientWidth}); }
 });
 // 3. texte coupé par overflow:hidden
 app.querySelectorAll('*').forEach(e=>{
   if(!vis(e)||e.closest('.jeu-zone,svg')) return; const cs=getComputedStyle(e);
   const hx=cs.overflowX==='hidden'||cs.overflowX==='clip', hy=cs.overflowY==='hidden'||cs.overflowY==='clip';
   if(!hx&&!hy) return; if(e===app||e.id==='vue') return;
   const er=e.getBoundingClientRect(); if(er.width<1) return;
   const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT); let n, bad=null;
   while((n=w.nextNode())&&!bad){ if(!n.textContent.trim()||!n.parentElement||!vis(n.parentElement)) continue; let def=false; for(let q=n.parentElement;q&&q!==e;q=q.parentElement){ const o=getComputedStyle(q).overflowX; if(o==='auto'||o==='scroll') def=true; } if(def) continue;
     const g=document.createRange(); g.selectNodeContents(n); const rs=[...g.getClientRects()]; if(!rs.length) continue;
     const rr=g.getBoundingClientRect(); if(rr.width<1) continue;
     if(hx&&(rr.right>er.right+1.5||rr.left<er.left-1.5)) bad='x'; if(hy&&(rr.bottom>er.bottom+3.5||rr.top<er.top-3.5)) bad=bad||'y'; }
   if(bad){ const ell=cs.textOverflow==='ellipsis'; const clamp=(cs.webkitLineClamp&&cs.webkitLineClamp!=='none');
     out.push({k: (ell||clamp)?'points de suspension actifs':'texte coupé sans points', t:nom(e)+' '+txt(e), d:bad}); }
 });
 // 4. texte hors de sa carte (overflow visible)
 app.querySelectorAll('.parch,.bois,.fer,.or,.etiquette,.pastille-or,button').forEach(c=>{
   if(!vis(c)||c.closest('.jeu-zone')) return; const cr=c.getBoundingClientRect(); if(cr.width<1) return; {const o=getComputedStyle(c).overflowX; if(o==='auto'||o==='scroll') return;}
   const w=document.createTreeWalker(c,NodeFilter.SHOW_TEXT); let n;
   while(n=w.nextNode()){ if(!n.textContent.trim()||!vis(n.parentElement)) continue; const g=document.createRange(); g.selectNodeContents(n); const rr=g.getBoundingClientRect(); if(rr.width<1) continue;
     if(rr.right>cr.right+1.5||rr.left<cr.left-1.5){ // ignorer si un ancêtre clippe entre le texte et la carte
       let cl=false; for(let a=n.parentElement;a&&a!==c;a=a.parentElement){ const s=getComputedStyle(a); if(s.overflowX!=='visible') cl=true; }
       if(!cl) out.push({k:'texte hors de sa carte', t:nom(c)+' '+n.textContent.trim().slice(0,22), d:Math.round(rr.left-cr.left)+'/'+Math.round(rr.right-cr.right)}); break; } }
 });
 // 5. boutons sur deux lignes
 app.querySelectorAll('button,.btn,.onglets button').forEach(b=>{
   if(!vis(b)||b.closest('.jeu-zone')||b.classList.contains('cp-slot')) return; const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT); let n; const tops=new Set();
   while(n=w.nextNode()){ if(!n.textContent.trim()||!vis(n.parentElement)) continue; const g=document.createRange(); g.selectNodeContents(n); [...g.getClientRects()].forEach(r=>{ if(r.width>0) tops.add(Math.round(r.top/4)); }); }
   // une seule rangée de texte par span : on compte les lignes du plus long nœud
   let maxl=0; const w2=document.createTreeWalker(b,NodeFilter.SHOW_TEXT); let m;
   while(m=w2.nextNode()){ if(!m.textContent.trim()) continue; const g=document.createRange(); g.selectNodeContents(m); const ls=new Set([...g.getClientRects()].filter(r=>r.width>0).map(r=>Math.round(r.top/4))); maxl=Math.max(maxl,ls.size); }
   if(maxl>1&&!b.hasAttribute('data-multiligne')&&!b.querySelector('small,.sous,.col')) out.push({k:'bouton sur plusieurs lignes', t:nom(b)+' '+txt(b), d:maxl});
 });
 // 6. éléments collants/fixes qui recouvrent du contenu non défilable
 const couche=document.querySelector('.voile .modale')||vue;
 const defil=(document.querySelector('.voile .modale'))||vue;
 const verif=(pos)=>{ defil.scrollTop=pos==='bas'?1e6:0;
   const fixes=[...app.querySelectorAll('*')].filter(e=>{ if(!vis(e)) return false; const cs=getComputedStyle(e), p=cs.position; if(p!=='sticky'&&p!=='fixed') return false;
     // un élément collant en haut ne peut gêner qu'en haut de défilement, un élément collant en bas qu'en bas
     if(p==='sticky'){ const enHaut=cs.top!=='auto', enBas=cs.bottom!=='auto'; if(!((pos==='haut'&&enHaut)||(pos==='bas'&&enBas))) return false; }
     const r=e.getBoundingClientRect(); return r.width>60&&r.height>20&&!e.closest('.nav'); });
   fixes.forEach(S=>{ const sr=S.getBoundingClientRect(); if(sr.bottom<0||sr.top>innerHeight) return;
     const w=document.createTreeWalker(couche,NodeFilter.SHOW_TEXT); let n;
     while(n=w.nextNode()){ if(!n.textContent.trim()||!n.parentElement||!vis(n.parentElement)) continue; const e=n.parentElement;
       if(S.contains(e)||e.contains(S)) continue; let sticky=false; for(let a=e;a&&a!==couche;a=a.parentElement){ const p=getComputedStyle(a).position; if(p==='sticky'||p==='fixed') sticky=true; } if(sticky) continue;
       const g=document.createRange(); g.selectNodeContents(n); const rr=g.getBoundingClientRect(); if(rr.width<1) continue;
       const ox=Math.min(rr.right,sr.right)-Math.max(rr.left,sr.left), oy=Math.min(rr.bottom,sr.bottom)-Math.max(rr.top,sr.top);
       if(ox>4&&oy>4){ out.push({k:'élément collant recouvre du contenu ('+pos+')', t:nom(S)+' sur "'+n.textContent.trim().slice(0,22)+'"', d:Math.round(oy)}); break; } } }); };
 const y0=defil.scrollTop; verif('haut'); verif('bas'); defil.scrollTop=y0;
 return out; }"""
if __name__ == '__main__':
    res = lancer('debords', JS)
    g = grouper(res, lambda x: (x['k'], x['t']))
    for x, sc in sorted(g, key=lambda z: z[0]['k']): print('%-34s %-48s [%s] %s' % (x['k'], x['t'], x['d'], court(sc)))
    from collections import Counter
    print('Total : %d' % len(g), dict(Counter(x['k'] for x, _ in g)))
    json.dump(res, open(os.path.join(ICI, 'debords_%s.json' % '_'.join(args()[0] + args()[1])), 'w'), ensure_ascii=False)
