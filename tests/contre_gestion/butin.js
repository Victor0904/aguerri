/* node butin.js PREFIXE : part du butin porté à la réception, équipé plus tard, démantelé pour une forge faite */
var fs=require('fs'),pre=process.argv[2]||'n1_';
function med(a){a=a.slice().sort((x,y)=>x-y);return a[Math.floor((a.length-1)/2)]}
var tot=[];
[['occasionnel',7],['occasionnel',11],['regulier',7],['regulier',11],['acharne',7],['acharne',11]].forEach(function(c){
 var f=__dirname+'/resultats/'+pre+c[0]+'_'+c[1]+'.json';if(!fs.existsSync(f))return;var R=JSON.parse(fs.readFileSync(f));
 var pr=R.map(r=>r.cumul.butin?100*r.cumul.butinPorte/r.cumul.butin:null).filter(x=>x!=null),
   eq=R.map(r=>r.cumul.butin?100*(r.cumul.butinEquipe||0)/r.cumul.butin:null).filter(x=>x!=null),
   dm=R.map(r=>r.cumul.butin?100*(r.cumul.butinDemantele||0)/r.cumul.butin:null).filter(x=>x!=null),
   fu=R.map(r=>r.cumul.fragProduits?Math.min(1,(r.cumul.fragUtilises||0)/r.cumul.fragProduits):0);
 var utile=R.map(function(r){if(!r.cumul.butin)return null;var u=(r.cumul.butinEquipe||0)+(r.cumul.butinDemantele||0)*Math.min(1,(r.cumul.fragUtilises||0)/Math.max(1,r.cumul.fragProduits||1));return 100*Math.min(1,u/r.cumul.butin);}).filter(x=>x!=null);
 console.log(c.join(' ').padEnd(14),'butin',med(R.map(r=>r.cumul.butin)),'| porté à la réception',med(pr).toFixed(0)+'%','| équipé (porté un moment)',med(eq).toFixed(0)+'%','| démantelé',med(dm).toFixed(0)+'%','| forge faite (frag. utilisés/produits)',(100*med(fu)).toFixed(0)+'%','| porté ou utile',med(utile).toFixed(0)+'%');
 tot.push(med(pr));
});
console.log('médiane des profils (porté à la réception):',med(tot).toFixed(0)+'%');
