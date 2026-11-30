const J='/home/claude/gameclaude/front-dacier/jeu/';
const D=require(J+'donnees.js');require(J+'bataille.js');require(J+'campagne.js');
const N=+process.argv[2]||6,T=+process.argv[3]||80,diff=process.argv[4]||'normal';
const agg={};
for(let p=1;p<=N;p++){
 const G=D.nouvelleCampagne({graine:p*7919+13,joueur:'val',diff});let nb=0,first=null;const log=[];const bt_by={};let attw=0,neu=0,capt=0;
 const recr={};const origRec=D.recruter;
 for(;G.tour<=T&&!G.fini;G.tour++){
  let nbt=0;
  for(const f of G.ordre){
   const before=G.budget[f];
   const bs=D.tourIA(G,f);
   for(let bt of bs){bt=D.revaliderBataille(G,bt);if(!bt)continue;nb++;nbt++;if(!first)first=G.tour;
    if(bt.def.fac==='neu')neu++;
    const res=D.resoudre({graine:G.graine+G.tour*13+nb,terrain:bt.prov.terrain,fort:!!bt.prov.bat.defenses,att:{fac:bt.att.fac,unites:bt.att.unites,gen:bt.att.gen,tech:G.tech[bt.att.fac]},def:{fac:bt.def.fac,unites:bt.def.unites,gen:bt.def.gen,tech:G.tech[bt.def.fac]}});
    if(res.vainqueur==='att')attw++;
    D.appliquerBataille(G,bt,res);}
   D.finTourFaction(G,f);
  }
  if([5,10,20,30,40,60,80].includes(G.tour)){const parts={};G.provinces.forEach(P=>parts[P.prop]=(parts[P.prop]||0)+1);
   const un={};G.armees.forEach(A=>{un[A.fac]=(un[A.fac]||0)+A.unites.length});
   log.push(`t${G.tour}: prov ${JSON.stringify(parts)} unités ${JSON.stringify(un)} budget ${JSON.stringify(G.budget)} rev val ${D.revenu(G,'val')} ent ${D.entretien(G,'val')}`);}
 }
 // unit mix
 const mix={};G.armees.forEach(A=>A.unites.forEach(u=>mix[u.t]=(mix[u.t]||0)+1));
 const parts={};G.provinces.forEach(P=>parts[P.prop]=(parts[P.prop]||0)+1);
 console.log(`== partie ${p} (${G.provinces.length} prov) fin tour ${G.tour-1}: ${G.fini?G.fini.texte:'-'} | batailles ${nb} (1re t${first}, vs milices ${neu}, att gagne ${(attw/nb*100).toFixed(0)}%)`);
 log.forEach(l=>console.log('  '+l));
 console.log('  final',JSON.stringify(parts),'mix',JSON.stringify(mix),'tech',JSON.stringify(G.tech));
}
