const D=require('/home/claude/gameclaude/front-dacier/jeu/donnees.js');require('/home/claude/gameclaude/front-dacier/jeu/bataille.js');
const n=+process.argv[2]||30;
const base=['inf','inf','at','at','vbci','vbci','char','char','reco','art','art','dca'];
function go(strat){let w=0,t=0,pert=0;for(let g=1;g<=n;g++){const B=D.creerBataille({graine:g*53+9,terrain:['plaine','foret','colline','ville'][g%4],att:{fac:'neu',unites:base.map(t=>({t,ef:1}))},def:{fac:'neu',unites:base.map(t=>({t,ef:1}))}});
 if(strat){B.ia.att=false;B.unites.filter(U=>U.camp==='att'&&U.t==='reco').forEach(U=>{const c=D.centre(U);D.ordonner(B,U,{k:'aller',x:c.x,z:B.obj.z+700});});}
 while(!B.fin){D.pas(B,0.25);B.evts.length=0;if(strat&&B.t>=strat&&!B.ia.att)B.ia.att=true;}
 if(B.fin.vainqueur==='att')w++;t+=B.t;const bl=D.bilan(B);pert+=bl.att.reduce((s,x)=>s+x.ef,0)/base.length;}
 return (w/n*100).toFixed(0)+'% victoire att, '+(t/n/60).toFixed(1)+' min, effectif restant att '+(pert/n*100).toFixed(0)+'%';}
console.log('IA pure                         :',go(0));
console.log('reco en avant + artillerie 3 min :',go(180));
console.log('reco en avant + artillerie 6 min :',go(360));
