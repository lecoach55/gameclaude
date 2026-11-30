const J='/home/claude/gameclaude/front-dacier/jeu/';
const D=require(J+'donnees.js');require(J+'bataille.js');
function run(la,ld,n,opt={}){let va=0,dur=0,raisons={};const ter=opt.ter||['plaine','foret','colline','ville'];
 for(let g=1;g<=n;g++){const B=D.creerBataille({graine:g*131+7+(opt.s||0),terrain:ter[g%ter.length],fort:!!opt.fort,att:{fac:opt.fa||'neu',unites:la.map(t=>({t,ef:1}))},def:{fac:opt.fd||'neu',unites:ld.map(t=>({t,ef:1}))}});
  while(!B.fin){D.pas(B,0.25);B.evts.length=0;}
  if(B.fin.vainqueur==='att')va++;dur+=B.t;const k=B.fin.raison.slice(0,18);raisons[k]=(raisons[k]||0)+1;}
 return {w:va/n,dur:dur/n/60,raisons};}
module.exports=run;
if(require.main===module){
 const base=['inf','inf','at','vbci','char','reco','art'];
 const n=+process.argv[2]||24;
 for(const ter of [['plaine'],['foret'],['colline'],['ville'],['montagne'],['cote']]){const r=run(base,base,n,{ter});console.log('miroir départ',ter[0].padEnd(9),(r.w*100).toFixed(0)+'%',r.dur.toFixed(1)+' min',JSON.stringify(r.raisons));}
 let r=run(base,base,n,{fort:true});console.log('miroir avec fortifs',(r.w*100).toFixed(0)+'%',r.dur.toFixed(1));
 // defender +1, +2 units
 r=run(base,base.concat(['inf','at']),n);console.log('att 7 vs def 9',(r.w*100).toFixed(0)+'%',r.dur.toFixed(1));
 r=run(base.concat(['inf','at','vbci']),base,n);console.log('att 10 vs def 7',(r.w*100).toFixed(0)+'%',r.dur.toFixed(1));
 // milice
 r=run(base,['inf','inf','inf','at'],n,{});console.log('départ vs milice 4',(r.w*100).toFixed(0)+'%',r.dur.toFixed(1),JSON.stringify(r.raisons));
}
