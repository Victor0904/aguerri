var Sim=require('./sim.js');var t=Date.now();var S=Sim.run({profil:process.argv[2]||'regulier',mu:Number(process.argv[3]||7),seed:1,jours:60});
console.log((Date.now()-t)/1000,'s',JSON.stringify(S.premiers),JSON.stringify(S.final),Math.round(S.cumul.temps/3600*10)/10,'h');
console.log(JSON.stringify(S.cumul.src),JSON.stringify(S.cumul.puits));
console.log(S.jours.filter(function(j){return j.d%10==0}).map(function(j){return [j.d,j.total,j.rang,j.etage,j.or,Math.round(j.temps/60)].join('/')}).join('  '));
