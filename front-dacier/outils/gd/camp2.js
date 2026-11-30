const J='/home/claude/gameclaude/front-dacier/jeu/';
const D=require(J+'donnees.js');require(J+'bataille.js');require(J+'campagne.js');
const N=+process.argv[2]||20,T=+process.argv[3]||40,diff=process.argv[4]||'normal';
const per=[];for(let i=0;i<=T;i++)per.push({def:0,att:0,neu:0,defw:0,flips:0});
let fins=[],firstIAatk=[],elim=0,capLost=[],evts=0,bigBudget=0,unspent=[];
for(let p=1;p<=N;p++){
 const G=D.nouvelleCampagne({graine:p*104729+7,joueur:'val',diff});let nb=0,fia=null;
 for(;G.tour<=T&&!G.fini;G.tour++){
  if(D.tirerEvenement(G))evts++;
  for(const f of G.ordre){
   const bs=D.tourIA(G,f);
   for(let bt of bs){bt=D.revaliderBataille(G,bt);if(!bt)continue;nb++;
    const pv=bt.prov.prop;
    const res=D.resoudre({graine:G.graine+G.tour*13+nb,terrain:bt.prov.terrain,fort:!!bt.prov.bat.defenses,att:{fac:bt.att.fac,unites:bt.att.unites,gen:bt.att.gen,tech:G.tech[bt.att.fac]},def:{fac:bt.def.fac,unites:bt.def.unites,gen:bt.def.gen,tech:G.tech[bt.def.fac]}});
    if(bt.def.fac==='val'){per[G.tour].def++;if(fia==null)fia=G.tour;if(res.vainqueur==='def')per[G.tour].defw++;}
    if(bt.att.fac==='val'){per[G.tour].att++;if(bt.def.fac==='neu')per[G.tour].neu++;}
    if(res.vainqueur==='att'&&pv!=='neu')per[G.tour].flips++;
    D.appliquerBataille(G,bt,res);}
   D.finTourFaction(G,f);
  }
  unspent.push(G.budget.val);
 }
 fins.push(G.fini?(G.fini.gagne?'V':'D')+(G.tour-1):'-');firstIAatk.push(fia);
}
console.log('diff',diff,'fins',fins.join(' '));
console.log('1re attaque IA sur le joueur (tour):',firstIAatk.join(' '));
console.log('événements tirés par partie ≈',(evts/N).toFixed(1),'(sur',T,'tours max)');
console.log('tour | batailles où val défend (gagne) | val attaque (dont milices) | provinces changeant de main (hors milices), moyennes par partie');
for(let i=1;i<=T;i+=1){const x=per[i];if(i<=12||i%4===0)console.log(String(i).padStart(3),' déf',(x.def/N).toFixed(2),'(',(x.defw/N).toFixed(2),') att',(x.att/N).toFixed(2),'(',(x.neu/N).toFixed(2),') flips',(x.flips/N).toFixed(2));}
unspent.sort((a,b)=>a-b);console.log('budget val fin de tour : médiane',unspent[unspent.length>>1],'p90',unspent[Math.floor(unspent.length*0.9)]);
