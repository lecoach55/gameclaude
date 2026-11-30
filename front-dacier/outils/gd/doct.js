const run=require('./bat.js');const D=require('/home/claude/gameclaude/front-dacier/jeu/donnees.js');
const n=+process.argv[2]||20;
const C={
 interarmes:['inf','inf','at','at','vbci','vbci','char','char','reco','art','dca'],
 tout_chars:['char','char','char','char','char','char','dca'],
 meca:['vbci','vbci','vbci','vbci','vbci','vbci','vbci','vbci','vbci','vbci','reco'],
 infanterie:['inf','inf','inf','inf','at','at','at','at','at','at','at','at'],
 artillerie:['art','art','art','art','reco','reco','drone','inf','inf','inf','at'],
 aero:['helico','helico','helico','helico','dca','reco','inf','inf'],
 dca_chars:['char','char','char','char','dca','dca','dca','reco'],
};
for(const k in C){const c=C[k].reduce((s,t)=>s+D.UNITES[t].cout,0);console.log(k.padEnd(11),c,'M€',C[k].length,'unités');}
const ks=Object.keys(C);console.log('\nligne = attaquant, colonne = défenseur, % victoire attaquant');
console.log(''.padEnd(12)+ks.map(k=>k.slice(0,8).padStart(9)).join(''));
const score={};ks.forEach(k=>score[k]=0);
for(const a of ks){let l=a.padEnd(12);for(const d of ks){const r=run(C[a],C[d],n);score[a]+=r.w;score[d]+=1-r.w;l+=((r.w*100).toFixed(0)+'%').padStart(9);}console.log(l);}
console.log('\nscore total (sur '+(2*ks.length)+')');ks.sort((a,b)=>score[b]-score[a]).forEach(k=>console.log(k.padEnd(12),score[k].toFixed(2)));
