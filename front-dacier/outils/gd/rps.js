const run=require('./bat.js');const D=require('/home/claude/gameclaude/front-dacier/jeu/donnees.js');
const n=+process.argv[2]||20;
const base=['inf','inf','at','vbci','char','reco','art'];
const enn={base:base,blinde:base.concat(['char','char','vbci']),aero:base.concat(['helico','helico']),infant:base.concat(['inf','inf','inf','at','at'])};
console.log('Δ victoire (points) en AJOUTANT 1 unité X à l\'attaquant / au défenseur, par 100 M€');
const ref={};for(const [k,e] of Object.entries(enn)){ref[k]={a:run(base,e,n).w,d:run(e,base,n).w};}
console.log('réf',JSON.stringify(ref));
for(const t of D.ORDRE_UNITES){const c=D.UNITES[t].cout;let line=t.padEnd(7)+String(c).padStart(4)+' ';
 for(const [k,e] of Object.entries(enn)){const a=run(base.concat([t]),e,n).w-ref[k].a;const d=-(run(e,base.concat([t]),n).w-ref[k].d);
  line+=` ${k}: att ${(a*100/c*100).toFixed(0).padStart(4)} déf ${(d*100/c*100).toFixed(0).padStart(4)} |`;}
 console.log(line);}
