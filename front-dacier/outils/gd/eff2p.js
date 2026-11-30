const D=require('./p/donnees.js');require('./p/bataille.js');
const N=+process.argv[2]||300;const r=D.rng(42);const T=D.ORDRE_UNITES;
const st={};T.forEach(t=>st[t]={n:0,dv:0,cout:0,surv:0});
const rarm=()=>{const k=7+Math.floor(r()*5),L=[];for(let i=0;i<k;i++)L.push(T[Math.floor(r()*T.length)]);return L;};
const ters=['plaine','foret','colline','ville','montagne','cote'];
for(let g=0;g<N;g++){const B=D.creerBataille({graine:g*7+1,terrain:ters[g%6],att:{fac:'neu',unites:rarm().map(t=>({t,ef:1}))},def:{fac:'neu',unites:rarm().map(t=>({t,ef:1}))}});
 while(!B.fin){D.pas(B,0.25);B.evts.length=0;}
 B.unites.forEach(U=>{const s=st[U.t];s.n++;s.cout+=U.s.cout;s.dv+=(U.dv||0);s.surv+=D.vivants(U)/U.nb0;});}
T.forEach(t=>{const s=st[t];console.log(t.padEnd(7),String(D.UNITES[t].cout).padStart(4),'M€  dégâts infligés (M€) / M€ : '+(s.dv/s.cout).toFixed(2).padStart(5),'  survie '+(s.surv/s.n*100).toFixed(0)+' %');});
