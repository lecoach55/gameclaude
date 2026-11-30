const D=require('/home/claude/gameclaude/front-dacier/jeu/donnees.js');require('/home/claude/gameclaude/front-dacier/jeu/bataille.js');
const n=+process.argv[2]||40;
const base=['inf','inf','at','at','vbci','vbci','char','char','reco','art','dca'];
function go(ta,td,la=base,ld=base,ga,gd){let w=0;for(let g=1;g<=n;g++){const B=D.creerBataille({graine:g*71+11,terrain:['plaine','foret','colline','ville','montagne','cote'][g%6],att:{fac:'neu',unites:la.map(t=>({t,ef:1})),tech:ta,gen:ga},def:{fac:'neu',unites:ld.map(t=>({t,ef:1})),tech:td,gen:gd}});while(!B.fin){D.pas(B,0.25);B.evts.length=0;}if(B.fin.vainqueur==='att')w++;}return w/n*100;}
const r0=go({},{});console.log('référence miroir',r0.toFixed(0)+'%');
for(const k in D.TECHS){const a=go({[k]:1},{}),d=go({},{[k]:1});console.log(k.padEnd(10),D.TECHS[k].cout,'M€  attaquant équipé',(a-r0).toFixed(0).padStart(4),'pts | défenseur équipé',(r0-d).toFixed(0).padStart(4),'pts');}
const a=go({},{},base.concat(['char'])),d=go({},{},base,base.concat(['char']));console.log('+1 char  190 M€  attaquant',(a-r0).toFixed(0),'| défenseur',(r0-d).toFixed(0));
for(const tr of Object.keys(D.TRAITS)){for(const gr of [1,5]){const gen={grade:gr,trait:tr};const a=go({},{},base,base,gen),d=go({},{},base,base,null,gen);console.log('général',tr.padEnd(11),'grade',gr,' att',(a-r0).toFixed(0).padStart(4),'| déf',(r0-d).toFixed(0).padStart(4));}}
