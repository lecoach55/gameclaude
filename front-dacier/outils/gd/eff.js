// efficacité par type : valeur détruite (M€) par M€ investi, dans des batailles d'armées aléatoires mixtes
const J='/home/claude/gameclaude/front-dacier/jeu/';
const D=require(J+'donnees.js');require(J+'bataille.js');
const N=+process.argv[2]||200;const r=D.rng(42);const T=D.ORDRE_UNITES;
const st={};T.forEach(t=>st[t]={n:0,detr:0,cout:0,surv:0,fire:0});
const rarm=()=>{const k=7+Math.floor(r()*5),L=[];for(let i=0;i<k;i++)L.push(T[Math.floor(r()*T.length)]);return L;};
const ters=['plaine','foret','colline','ville','montagne','cote'];
let dur=[],timeouts=0;
for(let g=0;g<N;g++){const B=D.creerBataille({graine:g*7+1,terrain:ters[g%6],att:{fac:'neu',unites:rarm().map(t=>({t,ef:1}))},def:{fac:'neu',unites:rarm().map(t=>({t,ef:1}))}});
 // patch blesser: track by kills of elements: use U.tues
 while(!B.fin){D.pas(B,0.25);B.evts.length=0;}
 dur.push(B.t);if(/temps/.test(B.fin.raison))timeouts++;
 // value killed per unit: approximate tues * average target element value of enemy
 const ev={att:0,def:0},en={att:0,def:0};B.unites.forEach(U=>{U.el.forEach(e=>{});});
 const elval=camp=>{let v=0,n=0;B.unites.forEach(U=>{if(U.camp===camp){v+=U.s.cout;n+=U.nb0;}});return v/n;};
 const ev2={att:elval('def'),def:elval('att')};
 B.unites.forEach(U=>{const s=st[U.t];s.n++;s.cout+=U.s.cout;s.detr+=(U.tues||0)*ev2[U.camp];s.surv+=D.vivants(U)/U.nb0;});
}
dur.sort((a,b)=>a-b);
console.log(`batailles ${N}, durée médiane ${(dur[N>>1]/60).toFixed(1)} min, 20 min atteintes ${(timeouts/N*100).toFixed(0)} %`);
T.forEach(t=>{const s=st[t];console.log(t.padEnd(7),'rendement (M€ détruits / M€) '+(s.detr/s.cout).toFixed(2).padStart(5),' survie '+(s.surv/s.n*100).toFixed(0)+' %');});
