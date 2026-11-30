const D=require('/home/claude/gameclaude/front-dacier/jeu/donnees.js');require('/home/claude/gameclaude/front-dacier/jeu/bataille.js');
const N=+process.argv[2]||400;const r=D.rng(7);const T=['inf','inf','at','reco','drone','vbci','char','art','dca','helico'];
const b={};const ters=['plaine','foret','colline','ville','montagne','cote'];
for(let g=0;g<N;g++){const mk=()=>{const k=3+Math.floor(r()*10),L=[];for(let i=0;i<k;i++)L.push({t:T[Math.floor(r()*T.length)],ef:0.6+r()*0.4,xp:0});return L;};
 const A=mk(),Df=mk();const fa=A.reduce((s,u)=>s+D.UNITES[u.t].cout*u.ef,0),fd=Df.reduce((s,u)=>s+D.UNITES[u.t].cout*u.ef,0);const ch=fa/(fa+fd);
 const res=D.resoudre({graine:g*3+1,terrain:ters[g%6],att:{fac:'neu',unites:A},def:{fac:'neu',unites:Df}});
 const k=Math.min(9,Math.floor(ch*10));b[k]=b[k]||{n:0,w:0};b[k].n++;if(res.vainqueur==='att')b[k].w++;}
Object.keys(b).sort().forEach(k=>console.log('affiché',k*10+'-'+(k*10+10)+' %','→ victoire réelle',(b[k].w/b[k].n*100).toFixed(0)+' %','(n='+b[k].n+')'));
