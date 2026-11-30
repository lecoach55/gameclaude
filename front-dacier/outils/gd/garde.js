const J='/home/claude/gameclaude/front-dacier/jeu/';
const D=require(J+'donnees.js');require(J+'bataille.js');require(J+'campagne.js');
let tot=0,sansArmee=0,wSans=0,wAvec=0,avec=0,ratios=[];
for(let p=1;p<=8;p++){const G=D.nouvelleCampagne({graine:p*104729+7,joueur:'val'});let nb=0;
 for(;G.tour<=30&&!G.fini;G.tour++){for(const f of G.ordre){const bs=D.tourIA(G,f);for(let bt of bs){bt=D.revaliderBataille(G,bt);if(!bt)continue;nb++;
  if(bt.def.fac==='neu')continue;
  const arm=D.armeesEn(G,bt.prov.id).some(A=>A.fac===bt.def.fac);
  const res=D.resoudre({graine:G.graine+G.tour*13+nb,terrain:bt.prov.terrain,fort:!!bt.prov.bat.defenses,att:{fac:bt.att.fac,unites:bt.att.unites,gen:bt.att.gen,tech:G.tech[bt.att.fac]},def:{fac:bt.def.fac,unites:bt.def.unites,gen:bt.def.gen,tech:G.tech[bt.def.fac]}});
  tot++;if(arm){avec++;if(res.vainqueur==='att')wAvec++;ratios.push(D.force(G,bt.att.unites,bt.att.fac)/D.force(G,bt.def.unites,bt.def.fac));}else{sansArmee++;if(res.vainqueur==='att')wSans++;}
  D.appliquerBataille(G,bt,res);}D.finTourFaction(G,f);}}}
ratios.sort((a,b)=>a-b);
console.log('batailles entre nations',tot,'| contre une province sans armée (gardes seulement)',(sansArmee/tot*100).toFixed(0)+'%','att gagne',(wSans/sansArmee*100).toFixed(0)+'%','| contre une armée',(avec/tot*100).toFixed(0)+'%','att gagne',(wAvec/avec*100).toFixed(0)+'%','ratio médian',ratios[ratios.length>>1].toFixed(2));
