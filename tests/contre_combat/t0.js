var AG=require('../charger.js');
var E=require('../equilibre.js');
var t=Date.now(),n=0;
var a=E.perso('mage',300,5),b=E.perso('paladin',300,5);
for(var i=0;i<20000;i++){AG.combat.simuler(a,b,i,{sansJournal:true});n++}
console.log('ms/combat',(Date.now()-t)/n);
// invariance d'échelle
['mage','paladin'].forEach(function(c){[60,300,1500].forEach(function(T){var w=0;var x=E.perso(c,T,5),y=E.perso('guerrier',T,5);for(var i=0;i<2000;i++){if(AG.combat.simuler(x,y,i,{sansJournal:true}).vainqueur==='a')w++;}console.log(c,T,w/2000)})});
console.log(Object.keys(AG.analyse), Object.keys(AG.regles||{}).length);
