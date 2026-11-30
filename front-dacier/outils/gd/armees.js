const J='/home/claude/gameclaude/front-dacier/jeu/';
const D=require(J+'donnees.js');require(J+'bataille.js');require(J+'campagne.js');
const N=8,T=30;const snap={};
for(let p=1;p<=N;p++){const G=D.nouvelleCampagne({graine:p*104729+7,joueur:'val'});let nb=0;
 for(;G.tour<=T&&!G.fini;G.tour++){for(const f of G.ordre){const bs=D.tourIA(G,f);for(let bt of bs){bt=D.revaliderBataille(G,bt);if(!bt)continue;nb++;const res=D.resoudre({graine:G.graine+G.tour*13+nb,terrain:bt.prov.terrain,fort:!!bt.prov.bat.defenses,att:{fac:bt.att.fac,unites:bt.att.unites,gen:bt.att.gen,tech:G.tech[bt.att.fac]},def:{fac:bt.def.fac,unites:bt.def.unites,gen:bt.def.gen,tech:G.tech[bt.def.fac]}});D.appliquerBataille(G,bt,res);}D.finTourFaction(G,f);}
  if([5,10,20,30].includes(G.tour)){const s=snap[G.tour]=snap[G.tour]||{n:0,arm:0,u:0,inf:0,ef:0,cnt:0,stacks12:0,bat:{}};s.n++;
   G.armees.filter(A=>A.fac!=='val').forEach(A=>{s.arm++;s.u+=A.unites.length;if(A.unites.length>=10)s.stacks12++;A.unites.forEach(u=>{s.cnt++;s.ef+=u.ef;if(u.t==='inf'||u.t==='at')s.inf++;});});
   G.provinces.forEach(P=>Object.keys(P.bat).forEach(b=>s.bat[b]=(s.bat[b]||0)+1));}
 }}
for(const t in snap){const s=snap[t];console.log('tour',t,'(IA) armées/partie',(s.arm/s.n).toFixed(1),'unités/armée',(s.u/s.arm).toFixed(1),'armées ≥10 u',(s.stacks12/s.n).toFixed(1),'part inf+AT',(s.inf/s.cnt*100).toFixed(0)+'%','effectif moyen',(s.ef/s.cnt*100).toFixed(0)+'%','bâtiments/partie',JSON.stringify(Object.fromEntries(Object.entries(s.bat).map(([k,v])=>[k,(v/s.n).toFixed(1)]))));}
