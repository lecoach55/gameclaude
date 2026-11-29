// Simule des batailles IA contre IA : node outils/sim_bataille.js [n]
const D=require('../jeu/donnees.js');require('../jeu/bataille.js');
const n=+process.argv[2]||10;
const armees={
 equilibre:['inf','inf','at','vbci','vbci','char','char','art','reco','dca'],
 blinde:['char','char','char','vbci','vbci','reco','art','dca'],
 leger:['inf','inf','inf','at','at','reco','art'],
 aero:['helico','helico','inf','vbci','char','reco'],
};
const t0=Date.now();
for(const [A,la] of Object.entries(armees))for(const [Df,ld] of Object.entries(armees)){
 let va=0,dur=0,pa=0,pd=0;
 for(let g=1;g<=n;g++){const r=D.resoudre({graine:g*97+A.length,terrain:['plaine','foret','colline','ville'][g%4],att:{fac:'val',unites:la.map(t=>({t,ef:1}))},def:{fac:'kor',unites:ld.map(t=>({t,ef:1}))}});
  if(r.vainqueur==='att')va++;dur+=r.t;pa+=r.att.reduce((s,x)=>s+x.ef,0)/la.length;pd+=r.def.reduce((s,x)=>s+x.ef,0)/ld.length;}
 console.log(`${A.padEnd(10)} contre ${Df.padEnd(10)} att gagne ${(va/n*100).toFixed(0).padStart(3)} %  durée ${(dur/n/60).toFixed(1)} min  reste att ${(pa/n*100).toFixed(0)} % déf ${(pd/n*100).toFixed(0)} %`);
}
console.log('temps',(Date.now()-t0)/1000,'s');
