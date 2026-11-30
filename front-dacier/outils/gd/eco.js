const J='/home/claude/gameclaude/front-dacier/jeu/';
const D=require(J+'donnees.js');require(J+'bataille.js');require(J+'campagne.js');
for(let p=1;p<=6;p++){const G=D.nouvelleCampagne({graine:p*104729+7,joueur:'val'});
 const out=D.JOUABLES.map(f=>f+': rev '+D.revenu(G,f)+' ent '+D.entretien(G,f)+' prov '+G.provinces.filter(P=>P.prop===f).length);
 const neu=G.provinces.filter(P=>P.prop==='neu');const gar=neu.map(P=>D.force(G,P.garnison,'neu'));
 console.log(out.join(' | '),'| milices: force moy',(gar.reduce((a,b)=>a+b,0)/gar.length).toFixed(0),'armée départ',D.force(G,G.armees[0].unites,'val').toFixed(0));}
