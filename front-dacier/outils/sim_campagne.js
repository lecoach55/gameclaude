// Campagne jouée entièrement par l'IA (le joueur aussi) : node outils/sim_campagne.js [parties] [tours]
const D=require('../jeu/donnees.js');require('../jeu/bataille.js');require('../jeu/campagne.js');
const N=+process.argv[2]||3,T=+process.argv[3]||40;
for(let p=1;p<=N;p++){
 const G=D.nouvelleCampagne({graine:p*7919,joueur:'val'});let nb=0;const t0=Date.now();
 for(;G.tour<=T&&!G.fini;G.tour++){
  for(const f of G.ordre){
   const bs=D.tourIA(G,f);
   for(let bt of bs){bt=D.revaliderBataille(G,bt);if(!bt)continue;nb++;const res=D.resoudre({graine:G.graine+G.tour*13+nb,terrain:bt.prov.terrain,fort:!!bt.prov.bat.defenses,att:{fac:bt.att.fac,unites:bt.att.unites,gen:bt.att.gen,tech:G.tech[bt.att.fac]},def:{fac:bt.def.fac,unites:bt.def.unites,gen:bt.def.gen,tech:G.tech[bt.def.fac]}});D.appliquerBataille(G,bt,res);}
   D.finTourFaction(G,f);
  }
 }
 const parts={};G.provinces.forEach(P=>parts[P.prop]=(parts[P.prop]||0)+1);
 console.log(`partie ${p}: ${G.provinces.length} prov., tour ${G.tour-1}, batailles ${nb}, ${JSON.stringify(parts)}, budgets ${JSON.stringify(G.budget)}, fin ${G.fini?G.fini.texte:'-'} (${(Date.now()-t0)/1000}s)`);
}
