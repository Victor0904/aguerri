(() => {
const vw=innerWidth, vh=innerHeight, out={petites:[],texte:[],contraste:[],tronque:[],debord:[],couvert:[],haut:0,hautFenetre:vh};
const app=document.getElementById('app'); const ecr=document.querySelector('#vue .ecran, .ecran');
out.haut = ecr? ecr.scrollHeight : document.documentElement.scrollHeight;
out.debordH = document.documentElement.scrollWidth>vw+1;
const vis=e=>e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true});
const nav=document.querySelector('.nav'); const navTop=nav&&vis(nav)?nav.getBoundingClientRect().top:vh;
// cibles
const sel='button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab]';
app.querySelectorAll(sel).forEach(e=>{ if(!vis(e)||e.closest('.jeu-zone'))return; const r=e.getBoundingClientRect(); if(r.width<1||r.height<1)return;
  if(e.classList.contains('terme')){ out.petites.push({t:e.innerText.trim().slice(0,24),w:+r.width.toFixed(0),h:+r.height.toFixed(0),terme:1}); return;}
  if(r.width<43.5||r.height<43.5) out.petites.push({t:(e.innerText||e.getAttribute('aria-label')||e.className).trim().replace(/\n/g,'/').slice(0,26),w:+r.width.toFixed(1),h:+r.height.toFixed(1),cls:String(e.className).slice(0,24)});
});
// contraste
const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
const parse=s=>{const m=s.match(/rgba?\(([^)]+)\)/); if(!m)return null; const p=m[1].split(/[ ,\/]+/).map(Number); return [p[0],p[1],p[2],p.length>3?p[3]:1]};
const over=(top,bot)=>{const a=top[3];return [top[0]*a+bot[0]*(1-a),top[1]*a+bot[1]*(1-a),top[2]*a+bot[2]*(1-a),1]};
function bgOf(e){ let stack=[]; let n=e; let img=false;
  while(n&&n.nodeType===1){ const cs=getComputedStyle(n); const c=parse(cs.backgroundColor); if(cs.backgroundImage&&cs.backgroundImage!=='none'){ img=true; if(!(c&&c[3]>=1)) {/*keep going*/} }
    if(c&&c[3]>0) stack.push(c); if(c&&c[3]>=1&&!img) break; if(c&&c[3]>=1) break; n=n.parentElement; }
  let base=[20,16,25,1]; for(let i=stack.length-1;i>=0;i--) base=over(stack[i],base); return {c:base,img}; }
const wk=document.createTreeWalker(app,NodeFilter.SHOW_TEXT); let nd; const seen={};
while(nd=wk.nextNode()){ const t=nd.textContent.replace(/\s+/g,' ').trim(); if(!t)continue; const e=nd.parentElement; if(!e||e.closest('script,style,.jeu-zone'))continue; if(!vis(e))continue;
  const rg=document.createRange(); rg.selectNodeContents(nd); const r=rg.getBoundingClientRect(); if(r.width<1||r.height<1)continue;
  const cs=getComputedStyle(e); let fs=parseFloat(cs.fontSize); if(e instanceof SVGElement&&e.getScreenCTM){fs*=e.getScreenCTM().a}
  if(fs<12-.01) out.texte.push({t:t.slice(0,30),fs:+fs.toFixed(1),cls:String(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className).slice(0,22)});
  else if(fs<12.5&&t.split(' ').length<5) out.texte.push({t:t.slice(0,30),fs:+fs.toFixed(1),cls:String(e.className).slice(0,22),leger:1});
  // contraste
  let col=parse(cs.color); if(!col)continue; let op=1; let n=e; while(n&&n!==document.body){op*=parseFloat(getComputedStyle(n).opacity);n=n.parentElement}
  const b=bgOf(e); let fg=col[3]<1?over(col,b.c):col; if(op<1) fg=over([fg[0],fg[1],fg[2],op],b.c);
  const L1=lum(fg),L2=lum(b.c); const cr=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);
  const grand=fs>=24||(fs>=18.66&&parseInt(cs.fontWeight)>=700); const need=grand?3:4.5;
  if(cr<need) { const k=t.slice(0,28)+'|'+cr.toFixed(1); if(!seen[k]){seen[k]=1; out.contraste.push({t:t.slice(0,30),cr:+cr.toFixed(2),need,fs:+fs.toFixed(1),fg:'#'+fg.slice(0,3).map(v=>Math.round(v).toString(16).padStart(2,'0')).join(''),bg:'#'+b.c.slice(0,3).map(v=>Math.round(v).toString(16).padStart(2,'0')).join(''),img:b.img,cls:String(e.className).slice(0,22)});} }
}
// troncatures / débordements
app.querySelectorAll('*').forEach(e=>{ if(!vis(e)||e.closest('.jeu-zone'))return; const cs=getComputedStyle(e);
  const clip=/hidden|clip/.test(cs.overflowX)||cs.textOverflow==='ellipsis';
  if(clip&&e.scrollWidth>e.clientWidth+1&&e.clientWidth>0&&e.textContent.trim()&&!/auto|scroll/.test(cs.overflowX)) out.tronque.push({t:e.innerText.trim().replace(/\n/g,' ').slice(0,34),sw:e.scrollWidth,cw:e.clientWidth,cls:String(e.className).slice(0,22)});
  if(/auto|scroll/.test(cs.overflowX)&&e.scrollWidth>e.clientWidth+2&&e.clientWidth>100) out.debord.push({t:'défile H: '+e.innerText.trim().replace(/\n/g,' ').slice(0,30),cls:String(e.className).slice(0,22),sw:e.scrollWidth,cw:e.clientWidth});
  if(cs.webkitLineClamp&&cs.webkitLineClamp!=='none'&&e.scrollHeight>e.clientHeight+1) out.tronque.push({t:'clamp '+e.innerText.trim().slice(0,30),sw:e.scrollHeight,cw:e.clientHeight,cls:String(e.className).slice(0,22)});
  const r=e.getBoundingClientRect(); if(r.width>0&&(r.right>vw+1||r.left<-1)&&e.checkVisibility()&&!e.closest('.defile,.onglets,[class*=rang],.jeu-zone')&&!/auto|scroll/.test(getComputedStyle(e.parentElement).overflowX)) out.debord.push({t:'hors écran '+(e.innerText||e.className).toString().trim().slice(0,26),cls:String(e.className).slice(0,22),l:Math.round(r.left),r:Math.round(r.right)});
});
// recouvrement par barre basse / fixes: éléments interactifs dont le centre est couvert quand on les amène au centre
const scr=ecr; const list=[...app.querySelectorAll(sel)].filter(vis).filter(e=>!e.closest('.nav,.jeu-zone,.modale')).slice(0,60);
const fixes=[...document.querySelectorAll('#app *')].filter(e=>getComputedStyle(e).position==='fixed'&&vis(e)&&!e.closest('.voile,.modale'));
out.fixes=fixes.map(e=>String(e.className).slice(0,20)+':'+Math.round(e.getBoundingClientRect().height)).slice(0,6);
if(scr){ const sv=scr.scrollTop;
  list.forEach(e=>{ e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); if(r.height<1)return; const x=r.left+r.width/2, y=Math.min(r.top+r.height/2,vh-1); const t=document.elementFromPoint(x,y);
    if(t&&!(e===t||e.contains(t)||t.contains(e))){ out.couvert.push({t:(e.innerText||e.className).trim().replace(/\n/g,' ').slice(0,26),par:String(t.className||t.tagName).slice(0,20)}); } });
  // dernier élément au bas du scroll
  scr.scrollTop=99999; const cont=[...scr.querySelectorAll(sel)].filter(vis); const last=cont[cont.length-1];
  if(last&&navTop<vh){ const r=last.getBoundingClientRect(); out.dernierBas={t:(last.innerText||'').trim().slice(0,24),bas:Math.round(r.bottom),navHaut:Math.round(navTop)}; if(r.bottom>navTop+1) out.couvert.push({t:'DERNIER: '+(last.innerText||'').trim().slice(0,22),par:'nav (bas '+Math.round(r.bottom)+' > '+Math.round(navTop)+')'}); }
  scr.scrollTop=sv; }
return out; })()
