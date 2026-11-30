const D=require('/home/claude/gameclaude/front-dacier/jeu/donnees.js');require('/home/claude/gameclaude/front-dacier/jeu/bataille.js');
const n=+process.argv[2]||24;
const base=['inf','inf','at','at','vbci','vbci','char','char','reco','art','dca'];
function go(defIA,attIA,ld,mod){let w=0,t=0;for(let g=1;g<=n;g++){const B=D.creerBataille({graine:g*53+3,terrain:['plaine','foret','colline','ville'][g%4],att:{fac:'neu',unites:base.map(t=>({t,ef:1}))},def:{fac:'neu',unites:ld.map(t=>({t,ef:1}))}});
 B.ia={att:attIA,def:defIA};
 if(mod)mod(B);
 while(!B.fin){D.pas(B,0.25);B.evts.length=0;}if(B.fin.vainqueur==='att')w++;t+=B.t;}return (w/n*100).toFixed(0)+'% att, '+(t/n/60).toFixed(1)+' min';}
console.log('défenseur IA         :',go(true,true,base));
console.log('défenseur immobile   :',go(false,true,base));
// défenseur "joueur malin" : infanterie et AT au bois le plus proche de l'objectif
function bois(B){B.unites.filter(U=>U.camp==='def'&&U.s.classe==='inf').forEach(U=>{let best=null,bd=1e9;for(let j=0;j<B.nz;j+=2)for(let i=0;i<B.nx;i+=2){if(B.couv[j*B.nx+i]===1||B.couv[j*B.nx+i]===2){const x=i*20,z=j*20,d=Math.hypot(x-B.obj.x,z-(B.obj.z+150));if(d<bd&&z>B.obj.z){bd=d;best={x,z};}}}if(best)D.ordonner(B,U,{k:'aller',x:best.x+(Math.random()-0.5)*80,z:best.z});});}
console.log('déf IA, inf+AT au bois:',go(true,true,base,bois));
console.log('attaquant immobile   :',go(true,false,base));
