'use strict';
/* =========================================================
   BANNIÈRES & SORTILÈGES — écran de combat (grille hexagonale, animations, livre de sorts)
   ========================================================= */
var CB=null;
const SQ=.78; // aplatissement des hexagones (perspective)
const SQP=.86; // portrait : le champ de bataille est tourné (attaquants en bas, défenseurs en haut)
function redimCombat(){const cv=$('cvCombat');const d=Math.min(2,devicePixelRatio||1);cv.width=innerWidth*d;cv.height=innerHeight*d;CB.dpr=d;
 const bas=$('combat').querySelector('.barre-combat').offsetHeight||56;CB.basH=bas;const W=innerWidth,H=innerHeight-bas;
 if(H>W*1.15){const top=Math.max(70,H*.09);let h=(W-12)/9.5;let w=h/1.1547;if(15.5*w*SQP>H-top-10){w=(H-top-10)/(15.5*SQP);h=w*1.1547;}
  CB.geo={w,h,ox:(W-8.5*h)/2,oy:top+Math.max(0,(H-top-15.5*w*SQP)/2),W,H,port:true};}
 else{const top=H*.25;const w=Math.min((W-16)/(H<520?16.5:15.5),(H-top-8)/(8.5*1.1547*SQ));const h=w*1.1547;CB.geo={w,h,ox:(W-15.5*w)/2,oy:top+Math.max(0,(H-top-8.5*h*SQ)/2)-4,W,H,port:false};}
 CB.c3=null;if(V.m3&&R3.ok){try{CB.c3=R3.camCombat(CB.geo,CB.geo.H+60);}catch(e){console.error(e);}}
 CB.fond=null;for(const p of CB.C.piles)CB.aff.set(p.id,centreHex(p.h));}
const PS0=.84; // perspective : la rangée du fond est plus petite que celle du premier plan
function echRang(r){return PS0+(1-PS0)*r/(CH-1);}
function centreHex(hx){if(CB.c3&&CB.c3.p3){const c=CB.c3.p3[hx];return{x:c.x,y:c.y,s:c.s};}const g=CB.geo,q=hx%CW,r=(hx/CW)|0;if(g.port){const s=1;return{x:g.ox+r*g.h*.75+g.h/2,y:g.oy+((CW-1-q)+.5-(r&1)*.5)*g.w*SQP+g.w*SQP*.5,s};}
 const s=echRang(r);let y=g.oy+g.h*SQ*PS0/2;for(let k=0;k<r;k++)y+=g.h*.75*SQ*(echRang(k)+echRang(k+1))/2;return{x:g.W/2+(q-7+(r&1)*.5-.25)*g.w*s,y,s};}
function hexSous(px,py){const P=CB.geo.port;let best=-1,bd=1e9;for(let h=0;h<CW*CH;h++){const c=centreHex(h);const d=Math.hypot((c.x-px),(c.y-py)/(P?SQP:SQ));if(d<bd){bd=d;best=h;}}return bd<CB.geo.w*.62?best:-1;}
function cheminHex(g,c){const G2=CB.geo;const P=G2.port;const k=c.s||1;const rx=(P?G2.h/2:G2.w/2)*k,ry=(P?G2.w/2*SQP*1.1547:G2.h/2*SQ)*k;g.beginPath();for(let k=0;k<6;k++){const a=Math.PI/3*k+(P?0:Math.PI/6);const x=c.x+rx*Math.cos(a),y=c.y+ry*Math.sin(a);k?g.lineTo(x,y):g.moveTo(x,y);}g.closePath();}
function couleurCote(k){const j=CB.C.cotes[k].joueur;return j>=0?COULEURS[G.joueurs[j].coul].c:'#8a7a9a';}

// 03/12 : zone atteignable (remplissage, cases, liseré lumineux) tracée une fois par troupe active dans une toile gardée, recopiée à chaque image
// (le liseré avec flou d'ombre retracé à chaque image coûtait cher au processeur graphique de l'Iris Plus)
function porteeCuite(g0,por,p){const G2=CB.geo,d=CB.dpr,cle=p.id+'|'+[...por.keys()].join(',')+'|'+G2.W+'x'+G2.H+'|'+d;
 if(!CB.porC||CB.porC.cle!==cle){const c=CB.porC&&CB.porC.c&&CB.porC.c.width===Math.ceil(G2.W*d)&&CB.porC.c.height===Math.ceil((G2.H+60)*d)?CB.porC.c:mkC(G2.W*d,(G2.H+60)*d);const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.setTransform(d,0,0,d,0,0);
  if(por){g.fillStyle='rgba(225,232,150,.09)';/* 01/12 (Olden Era) : zone atteignable éclaircie, cases cernées de jaune-vert */for(const h of por.keys()){cheminHex(g,centreHex(h));g.fill();}}
 {const gp={moveTo:(x,y)=>g.moveTo(x,y),lineTo:(x,y)=>g.lineTo(x,y),closePath:()=>g.closePath(),beginPath:()=>{}};g.lineWidth=1;if(por){g.beginPath();for(const h of por.keys())cheminHex(gp,centreHex(h));g.strokeStyle='rgba(212,222,120,.42)';g.stroke();}}
 if(por){/* 24/11 : portée de déplacement — zone assombrie (comme Heroes III) cernée d’un liseré doré */g.save();g.strokeStyle='rgba(222,232,120,.88)';g.lineWidth=2;g.shadowColor='rgba(200,225,90,.6)';g.shadowBlur=6;g.beginPath();for(const h of por.keys()){const c=centreHex(h),vs=hexVois(h);const pts=[];cheminHex({moveTo:(x,y)=>pts.push([x,y]),lineTo:(x,y)=>pts.push([x,y]),closePath:()=>{},beginPath:()=>{}},c);for(let k=0;k<pts.length;k++){const a=pts[k],b=pts[(k+1)%pts.length];const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;const ox=c.x+(mx-c.x)*2,oy=c.y+(my-c.y)*2;let ext=true;for(const n of vs){const cn=centreHex(n);if(Math.hypot(cn.x-ox,cn.y-oy)<CB.geo.w*.3){ext=!por.has(n)&&n!==p.h;break;}}if(ext){g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);}}}g.stroke();g.restore();}
 CB.porC={c,cle};}
 g0.save();g0.setTransform(1,0,0,1,0,0);g0.drawImage(CB.porC.c,0,0);g0.restore();}
// grille gravée façon Heroes (trait sombre + reflet clair décalé d'un pixel), tracée en un seul chemin (30/11) ; 03/12 : plus discrète sur sable et neige, cuite dans le fond
function grilleCombat(g,C){const gp={moveTo:(x,y)=>g.moveTo(x,y),lineTo:(x,y)=>g.lineTo(x,y),closePath:()=>g.closePath(),beginPath:()=>{}};g.beginPath();for(let h=0;h<CW*CH;h++)cheminHex(gp,centreHex(h));
 const mar=C.terrain==='marais',clair=C.terrain==='sable'||C.terrain==='neige';g.lineWidth=1;g.save();g.translate(0,1);g.strokeStyle=mar?'rgba(0,0,0,.4)':'rgba(255,236,190,'+(clair?.07:C.terrain==='lave'?.14:.1)+')';g.stroke();g.restore();g.strokeStyle=mar?'rgba(225,232,190,.2)':clair?'rgba(60,44,20,.2)':C.terrain==='lave'?'rgba(0,0,0,.28)':'rgba(14,20,6,.3)';g.stroke();}
async function combatInteractif(A,D,opts){/* 03/12 : messages de la carte (toast, notifications) effacés à l'entrée du combat : ils restaient par-dessus le champ */try{const t=document.getElementById('toast');if(t){t.style.display='none';clearTimeout(t._t);}const z=document.getElementById('notifs');if(z)z.innerHTML='';}catch(e){}const C=creerCombat(A,D,Object.assign({graine:R.i(1,1e9)},opts));if(window.CRE3D&&CRE3D.preparer&&VIV_ON)try{CRE3D.preparer(C.piles.map(q=>q.c));}catch(e){}
 CB={C,humain:[humain(A.joueur),humain(D.joueur)],auto:!!opts.banc,banc:!!opts.banc,aff:new Map(),fx:[],alpha:new Map(),mode:null,survol:-1,log:[],t0:performance.now(),attente:null,fini:false};
 ecran('combat');redimCombat();SON.musique('combat');majBarreCombat();if(($('combat').querySelector('.barre-combat').offsetHeight||56)!==CB.basH)redimCombat();// la file d'initiative remplie change la hauteur de la barre (téléphone)
 {/* 02/12 (fluidité ressentie) : le champ de bataille 3D est rendu une fois à l'entrée (≈ 0,1-0,3 s sur un Mac) : un fondu sombre couvre ce temps au lieu d'une image figée à moitié dessinée */if(!window.__horloge){/* pas sous l'horloge figée des robots de capture */const ov=document.createElement('div');ov.className='fonduCombat';document.body.appendChild(ov);await new Promise(r=>{requestAnimationFrame(()=>requestAnimationFrame(r));setTimeout(r,120);});/* onglet en arrière-plan : pas d'attente sans fin */try{if(CB&&CB.C===C)dessinerCombat();}catch(e){}let t0=performance.now(),k=0;const pas=()=>{const t=performance.now();k+=Math.max((t-t0)/380,1/12);t0=t;/* au moins 12 images : finit aussi sous horloge figée (robots) */if(k>=1){ov.remove();return;}ov.style.opacity=String(1-k*k*(3-2*k));requestAnimationFrame(pas);};requestAnimationFrame(pas);}}
 logC(`Combat : ${C.stats[0].nom||'Créatures'} contre ${C.stats[1].nom||(D.monstre?qteTxt(D.monstre.n)+' '+CRE[D.monstre.cre].pl.toLowerCase():'la garnison')}.`);
 while(!C.fin&&!CB.abandon){const p=C.actif;if(!p)break;majBarreCombat();
  let a;if(CB.humain[p.cote]&&!CB.auto){a=await new Promise(r=>CB.attente=r);CB.attente=null;if(CB.abandon)break;}else{await pause(CB.banc?60:260);a=iaCombat(C);}
  if(!a)continue;const ok=C.agir(a);if(!ok){if(CB.humain[p.cote])toast('Action impossible.');continue;}
  await jouerEvts(C.evts.slice());}
 majBarreCombat();if(CB.banc){return C;}
 await pause(400);await resultatsCombat(C);ecran('aventure');SON.musique('carte');const c=C;CB=null;return c;}
var ACCEL=1; // accélération des animations (tests automatiques)
var VITESSE=(()=>{try{return Math.min(3,Math.max(1,+localStorage.getItem('bs-vitesse')||1));}catch(e){return 1;}})();// 23/11 : vitesse choisie par le joueur (×1, ×2, ×3), carte et combat
function AC(){return ACCEL*VITESSE;}
const NOMS_VIT={1:'normale',2:'rapide',3:'très rapide'};
function changerVitesse(v){VITESSE=v||(VITESSE%3)+1;try{localStorage.setItem('bs-vitesse',String(VITESSE));}catch(e){}const b=$('cbVit');if(b)b.textContent='×'+VITESSE;return VITESSE;}
function pause(ms){return new Promise(r=>setTimeout(r,ms/AC()));}
function logC(t){CB.log.push(t);if(CB.log.length>3)CB.log.shift();$('cbLog').innerHTML=CB.log.map((l,i)=>`<div style="opacity:${.55+.45*(i===CB.log.length-1)}">${l}</div>`).join('');}
function nomP(p,n){return(n||p.n)>1?CRE[p.c].pl:CRE[p.c].nom;}
async function jouerEvts(ev){const C=CB.C;
 for(const e of ev){const a=e.a&&C.pile(e.a),c=e.c&&C.pile(e.c);
  switch(e.t){
  case 'bouge':{const pts=e.ch.map(centreHex);const dur=e.vol?Math.min(600,150+60*e.ch.length):110;
   if(e.vol){await animer(dur,t=>{CB.aff.set(a.id,{x:pts[0].x+(pts[1].x-pts[0].x)*t,y:pts[0].y+(pts[1].y-pts[0].y)*t-Math.sin(t*Math.PI)*CB.geo.h*.8,s:pts[0].s+(pts[1].s-pts[0].s)*t});});}
   else for(let i=1;i<pts.length;i++){const p0=pts[i-1],p1=pts[i];if(i===1||i%2)SON.pas();await animer(dur,t=>CB.aff.set(a.id,{x:p0.x+(p1.x-p0.x)*t,y:p0.y+(p1.y-p0.y)*t-Math.abs(Math.sin(t*Math.PI))*3,s:p0.s+(p1.s-p0.s)*t}));}
   CB.aff.set(a.id,centreHex(a.h));break;}
  case 'attaque':case 'riposte':{const pa=centreHex(a.h),pc=centreHex(c.h);anim3(a,'atk',420);await animer(140,t=>CB.aff.set(a.id,{x:pa.x+(pc.x-pa.x)*.35*Math.sin(t*Math.PI),y:pa.y+(pc.y-pa.y)*.35*Math.sin(t*Math.PI),s:pa.s}));SON.coup();CB.fx.push({t:'coup',x:pc.x,y:pc.y-CB.geo.h*.45,dir:Math.sign(pc.x-pa.x)||1,t0:performance.now(),d:300/AC()});if(e.morts>0&&!REDUIT_MVT)CB.secousse={t0:performance.now(),a:Math.min(5,1.5+4*e.morts/Math.max(1,c.n+e.morts))};/* 01/12 : petite secousse quand des créatures tombent, plus forte si la pile est décimée */
   flash(c);texte(pc,`−${e.d}${e.morts?` (${e.morts} †)`:''}`,'#ffd0a0');logC(`${e.t==='riposte'?'Riposte : ':''}${a.n||e.morts?nomP(a):''} inflige${a.n>1?'nt':''} ${e.d} dégâts${e.morts?`, ${e.morts} ${nomP(c,e.morts).toLowerCase()} périssent`:''}.${e.mal?' Maléfice !':''}`);CB.aff.set(a.id,pa);await pause(120);break;}
  case 'tir':{const pa=centreHex(a.h),pc=centreHex(c.h);anim3(a,'atk',380);await pause(160);SON.tir();await projectile(pa,pc,CRE[a.c].d.orbe||(CRE[a.c].d.arme==='baton'?'#ffe79a':null));flash(c);texte(pc,`−${e.d}${e.morts?` (${e.morts} †)`:''}`,'#ffd0a0');logC(`${nomP(a)} tire${a.n>1?'nt':''} : ${e.d} dégâts${e.morts?`, ${e.morts} ${nomP(c,e.morts).toLowerCase()} périssent`:''}.`);await pause(100);break;}
  case 'mort':{SON.mort();if(!REDUIT_MVT){CB.impact=performance.now();CB.secousse={t0:performance.now(),a:5};}/* 01/12 : « impact frame » quand une pile est anéantie, quelle que soit la cause (corps à corps, tir, sort) */{const pm=centreHex(c.h);CB.fx.push({t:'poussiere',x:pm.x,y:pm.y,t0:performance.now(),d:700/AC()});}CB.mortT=CB.mortT||{};CB.mortT[c.id]=0;await animer(420,t=>{CB.mortT[c.id]=t;});logC(`Les ${CRE[c.c].pl.toLowerCase()} sont anéantis.`);break;}
  case 'sort':{SON.sort();const S=SORTS[e.s];logC(`${C.stats[e.k].nom} lance ${S.nom}.`);const pc=centreHex(e.h);const dep={x:e.k?CB.geo.W-40:40,y:40};
   if(e.s==='eclair'||e.s==='chaine'){await eclair({x:pc.x+(Math.random()-.5)*40,y:-10},{x:pc.x,y:pc.y-CB.geo.h*.4});CB.dernierImpact=pc;}
   else if(e.s==='fleche'){await projectile(dep,pc,'#c07aff');}
   else if(e.s==='boulefeu'){await projectile(dep,pc,'#ff8a2a');await explosion(pc);}
   else if(AURAS[e.s]){const fx={t:'aura',k:e.s,x:pc.x,y:pc.y,t0:performance.now(),d:900/AC()};CB.fx.push(fx);await pause(720);}/* 01/12 : un effet propre à chaque sort */
   else await etincelles(pc,S.type==='debuff'?'#b07aff':S.type==='soin'?'#9aff9a':'#9ae8ff',false);break;}
  case 'degatsSort':if(e.s==='chaine'&&CB.dernierImpact&&CB.dernierImpact!==centreHex(c.h)){const pc=centreHex(c.h);if(Math.hypot(pc.x-CB.dernierImpact.x,pc.y-CB.dernierImpact.y)>4){await eclair({x:CB.dernierImpact.x,y:CB.dernierImpact.y-CB.geo.h*.4},{x:pc.x,y:pc.y-CB.geo.h*.4});}CB.dernierImpact=pc;}flash(c);texte(centreHex(c.h),`−${e.d}${e.morts?` (${e.morts} †)`:''}`,'#ffb070');await pause(160);break;
  case 'effet':texte(centreHex(c.h),SORTS_EFFETS[e.e]||e.e,'#bfe8ff');await pause(200);break;
  case 'soin':texte(centreHex(c.h),'Soigné','#9f9');await pause(200);break;
  case 'resiste':texte(centreHex(c.h),'Résiste !','#fff');await pause(200);break;
  case 'moral':texte(centreHex(a.h),e.bon?'Moral élevé !':'Moral au plus bas…',e.bon?'#8f8':'#f88');logC(e.bon?`${nomP(a)} : un regain de courage, ils rejouent !`:`${nomP(a)} : paralysés par la peur.`);await pause(450);break;
  case 'chance':texte({x:centreHex(a.h).x,y:centreHex(a.h).y-30},'Chance !','#ffe060');break;
  case 'regen':texte(centreHex(a.h),'Régénération','#9f9');await pause(200);break;
  case 'drain':texte(centreHex(a.h),`+${e.n} ressuscités`,'#f9a');await pause(200);break;
  case 'poison':texte(centreHex(a.h),`Poison −${e.d}`,'#9f6');await pause(250);break;
  case 'defend':texte(centreHex(a.h),'En garde','#ddd');logC(`${nomP(a)} se mettent en garde.`);await pause(150);break;
  case 'tour':if(e.n){logC(`— Round ${e.n} —`);break;}if(c){const pc=centreHex(c.h);await projectile({x:CB.geo.W-20,y:CB.geo.oy-20},pc,'#ffe0a0');flash(c);texte(pc,`−${e.d}`,'#ffd0a0');logC(`La tour de garde frappe : ${e.d} dégâts.`);}break;
  }}
 majBarreCombat();}
var SORTS_EFFETS={beni:'Béni',maudit:'Maudit',hate:'Hâte',lent:'Ralenti',bouclier:'Bouclier',pierre:'Peau de pierre',fureur:'Fureur',priere:'Prière'};
function animer(ms,f){ms/=AC();return new Promise(r=>{const t0=performance.now();const st=()=>{const t=Math.min(1,(performance.now()-t0)/ms);f(t);if(t<1&&!CB.abandon)requestAnimationFrame(st);else r();};st();});}
function flash(p){CB.fx.push({t:'flash',id:p.id,t0:performance.now(),d:260});anim3(p,'hit',420);}
function anim3(p,a,d){(CB.anim3d=CB.anim3d||{})[p.id]={a,t0:performance.now(),d:d/AC()};}
function texte(pos,txt,coul){CB.fx.push({t:'txt',x:pos.x,y:pos.y-CB.geo.h*.9,txt,coul,t0:performance.now(),d:1100});}
async function projectile(a,b,orbe){const fx={t:'proj',x:a.x,y:a.y-CB.geo.h*.6,orbe,a:0};CB.fx.push(fx);const yb=b.y-CB.geo.h*.5;await animer(Math.min(420,180+Math.hypot(b.x-a.x,b.y-a.y)*.4),t=>{fx.x=a.x+(b.x-a.x)*t;fx.y=a.y-CB.geo.h*.6+(yb-(a.y-CB.geo.h*.6))*t-Math.sin(t*Math.PI)*CB.geo.h*.8;fx.a=Math.atan2(yb-a.y,b.x-a.x)+(t-.5)*-1.4*Math.sign(b.x-a.x||1);});CB.fx.splice(CB.fx.indexOf(fx),1);}
async function eclair(a,b){const pts=[];const n=9;for(let i=0;i<=n;i++){const t=i/n;pts.push({x:a.x+(b.x-a.x)*t+(i&&i<n?(Math.random()-.5)*30:0),y:a.y+(b.y-a.y)*t});}const fx={t:'eclair',pts,t0:performance.now(),d:380/AC()};CB.fx.push(fx);CB.flashEcran=performance.now();SON.coup();await pause(260);}
async function explosion(c){const fx={t:'explo',x:c.x,y:c.y-CB.geo.h*.3,t0:performance.now(),d:520/AC(),r:CB.geo.w*1.7};CB.fx.push(fx);SON.coup();await pause(380);}
async function etincelles(c,coul,zone){const fx={t:'spark',x:c.x,y:c.y-CB.geo.h*.4,coul,t0:performance.now(),d:600,r:zone?CB.geo.w*1.6:CB.geo.w*.7};CB.fx.push(fx);await pause(560);}

const REDUIT_MVT=(()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}})();
// 01/12 : effets de sorts (axe 3 du plan graphique) — chaque sort a sa signature, dessinée en 2D additive, 0,9 s, sans lumière en plus
const AURAS={soin:1,benediction:1,priere:1,hate:1,bouclier:1,pierre:1,fureur:1,lenteur:1,malediction:1};
function dessinerAura(g,f,t,G2){const x=f.x,yb=f.y+G2.h*.35,w=G2.w,H=G2.h,e=Math.sin(Math.PI*Math.min(1,t));const rnd=i=>{const v=Math.sin(i*12.9898+f.t0*.001)*43758.5453;return v-Math.floor(v);};g.save();
 const sol=(c,r)=>{g.save();g.globalCompositeOperation='lighter';g.globalAlpha=e*.55;const gr=g.createRadialGradient(x,yb,0,x,yb,r);gr.addColorStop(0,c);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.ellipse(x,yb,r,r*SQ,0,0,7);g.fill();g.restore();};
 switch(f.k){
 case 'soin':sol('rgba(120,255,140,.9)',w*.8);g.globalCompositeOperation='lighter';for(let i=0;i<14;i++){const p=(t*1.2+rnd(i))%1,a=Math.sin(Math.PI*p)*e;const px=x+(rnd(i+9)-.5)*w*1.1,py=yb-p*H*1.6;g.globalAlpha=a;g.fillStyle='#b8ffb0';const s=w*.06*(1+rnd(i+3));g.fillRect(px-s*1.5,py-s*.4,s*3,s*.8);g.fillRect(px-s*.4,py-s*1.5,s*.8,s*3);}break;
 case 'benediction':case 'priere':{g.globalCompositeOperation='lighter';const lg=g.createLinearGradient(0,yb-H*3,0,yb);lg.addColorStop(0,'rgba(255,230,150,0)');lg.addColorStop(1,'rgba(255,230,150,.55)');g.globalAlpha=e;g.fillStyle=lg;g.beginPath();g.moveTo(x-w*.25,yb-H*3);g.lineTo(x+w*.25,yb-H*3);g.lineTo(x+w*.6,yb);g.lineTo(x-w*.6,yb);g.closePath();g.fill();sol('rgba(255,220,120,.9)',w*(f.k==='priere'?1.1:.8));
  for(let i=0;i<18;i++){const p=(t*.9+rnd(i))%1;g.globalAlpha=Math.sin(Math.PI*p)*e;g.fillStyle='#fff2c0';g.beginPath();g.arc(x+(rnd(i+5)-.5)*w*1.1,yb-H*2.6*(1-p),w*.025+rnd(i)*w*.02,0,7);g.fill();}break;}
 case 'hate':g.globalCompositeOperation='lighter';g.lineCap='round';for(let i=0;i<9;i++){const p=(t*2+rnd(i))%1,yy=yb-H*(.2+rnd(i+2)*1.1),l=w*(.4+rnd(i+4)*.5);g.globalAlpha=Math.sin(Math.PI*p)*e*.9;g.strokeStyle='#cfefff';g.lineWidth=1.5+rnd(i)*2;const sx=x+w*.9-p*w*2.2;g.beginPath();g.moveTo(sx,yy);g.lineTo(sx+l,yy);g.stroke();}sol('rgba(150,220,255,.7)',w*.6);break;
 case 'bouclier':{g.globalCompositeOperation='lighter';const r=w*.85*(.9+.1*e);g.globalAlpha=e*.8;const gr=g.createRadialGradient(x,yb-r*.55,r*.3,x,yb-r*.55,r);gr.addColorStop(0,'rgba(120,180,255,0)');gr.addColorStop(.85,'rgba(140,200,255,.35)');gr.addColorStop(1,'rgba(200,235,255,.8)');g.fillStyle=gr;g.beginPath();g.ellipse(x,yb-r*.5,r,r*1.05,0,Math.PI,0);g.ellipse(x,yb-r*.5,r,r*.35,0,0,Math.PI);g.fill();
  g.strokeStyle='rgba(210,240,255,.8)';g.lineWidth=1.5;for(let i=0;i<6;i++){const a=i/6*Math.PI*2+t;g.beginPath();g.moveTo(x+Math.cos(a)*r*.3,yb-r*.5-r*.5+Math.sin(a)*r*.15);g.lineTo(x+Math.cos(a)*r*.9,yb-r*.5+Math.sin(a)*r*.3);g.stroke();}break;}
 case 'pierre':sol('rgba(200,190,170,.6)',w*.7);for(let i=0;i<10;i++){const a=i/10*Math.PI*2+t*3,d=w*(.9-.5*Math.min(1,t*1.4));g.globalAlpha=e;g.fillStyle=i%2?'#8a8478':'#a8a090';g.strokeStyle='#3a342c';g.lineWidth=1;const px=x+Math.cos(a)*d,py=yb-H*.6+Math.sin(a)*d*.45,s=w*.07;g.beginPath();g.moveTo(px,py-s);g.lineTo(px+s,py);g.lineTo(px+s*.3,py+s*.8);g.lineTo(px-s*.9,py+s*.3);g.closePath();g.fill();g.stroke();}break;
 case 'fureur':g.globalCompositeOperation='lighter';sol('rgba(255,90,40,.9)',w*.8);for(let i=0;i<16;i++){const p=(t*1.6+rnd(i))%1;const px=x+(rnd(i+1)-.5)*w*1.2,py=yb-p*H*1.4,r=w*(.16-.1*p);g.globalAlpha=Math.sin(Math.PI*p)*e*.8;const gr=g.createRadialGradient(px,py,0,px,py,r);gr.addColorStop(0,'rgba(255,200,90,.9)');gr.addColorStop(.5,'rgba(255,80,30,.6)');gr.addColorStop(1,'rgba(120,10,0,0)');g.fillStyle=gr;g.fillRect(px-r,py-r,r*2,r*2);}break;
 case 'lenteur':g.globalCompositeOperation='lighter';for(let k=0;k<3;k++){const p=(t*1.3+k/3)%1,r=w*(1.1-.8*p);g.globalAlpha=Math.sin(Math.PI*p)*e*.8;g.strokeStyle='#a090ff';g.lineWidth=2;g.beginPath();g.ellipse(x,yb,r,r*SQ,0,0,7);g.stroke();}g.globalAlpha=e*.5;g.strokeStyle='#c8b8ff';g.lineWidth=2;g.beginPath();for(let a=0;a<Math.PI*4;a+=.2){const r=w*.08*a;g.lineTo(x+Math.cos(a+t*-4)*r,yb-H*.7+Math.sin(a+t*-4)*r*.5);}g.stroke();break;
 case 'malediction':for(let i=0;i<12;i++){const p=(t*1.1+rnd(i))%1;const px=x+(rnd(i+2)-.5)*w,py=yb-p*H*1.5,r=w*(.12+.25*p);g.globalAlpha=Math.sin(Math.PI*p)*e*.55;const gr=g.createRadialGradient(px,py,0,px,py,r);gr.addColorStop(0,'rgba(90,30,120,.9)');gr.addColorStop(1,'rgba(20,0,30,0)');g.fillStyle=gr;g.fillRect(px-r,py-r,r*2,r*2);}g.globalCompositeOperation='lighter';g.globalAlpha=e*.8;g.fillStyle='#c070ff';for(let i=0;i<5;i++){const a=t*2+i*1.26;g.beginPath();g.arc(x+Math.cos(a)*w*.5,yb-H*.8+Math.sin(a)*w*.2,w*.03,0,7);g.fill();}break;}
 g.restore();}
function dessinerCombat(){if(!CB)return;const C=CB.C;const cv=$('cvCombat');const g=cv.getContext('2d');const G2=CB.geo;g.setTransform(CB.dpr,0,0,CB.dpr,0,0);const now=performance.now();if(CB.secousse){const dt=now-CB.secousse.t0,D=240/AC();if(dt<D){const k=CB.secousse.a*(1-dt/D);g.fillStyle='#120c06';g.fillRect(0,0,G2.W,G2.H+60);g.translate(Math.sin(dt*.11)*k,Math.cos(dt*.13)*k*.6);}else CB.secousse=null;}
 if(!CB.fond&&CB.c3&&R3.pret&&!R3.pret()){g.fillStyle='#1a1610';g.fillRect(0,0,G2.W,G2.H+60);return;}
 if(!CB.fond){let f3=null;if(CB.c3){try{f3=R3.fondCombat(C,G2,CB.c3.cam,G2.H+60,CB.dpr);}catch(e){console.error(e);}}if(f3){CB.fond=f3.fond;CB.obst3=f3.obst;}else{CB.fond=fondCombat(C.terrain,Math.round(G2.W),Math.round(G2.H+60),7,G2.port?.05:.24);CB.obst3=null;}CB.grilleCuite=false;}
 /* 03/12 (mesure sur le Mac : 56 img/s avec le fond seul, 36 avec la grille et le reste) : la grille, fixe, est tracée une seule fois dans le fond */
 if(!CB.grilleCuite&&CB.obst3&&CB.fond.width>=G2.W){try{const fg=CB.fond.getContext('2d');fg.save();fg.setTransform(CB.fond.width/G2.W,0,0,CB.fond.height/(G2.H+60),0,0);grilleCombat(fg,C);fg.restore();}catch(e){console.warn(e);}CB.grilleCuite=true;}
 g.drawImage(CB.fond,0,0,G2.W,G2.H+60);
 if(C.ville&&!CB.obst3){const s=spriteVille(C.ville.fac);const w=G2.W*.32,h=w*s.height/s.width;g.globalAlpha=.9;g.drawImage(s,G2.W-w*.95,G2.oy-h*.92,w,h);g.globalAlpha=1;}
 // grille
 const p=C.actif;const monTour=p&&CB.humain[p.cote]&&!CB.auto&&CB.attente;const por=monTour&&!CB.mode?C.portee(p):null;
 g.lineWidth=1;if(por)porteeCuite(g,por,p);
 {if(!CB.grilleCuite)grilleCombat(g,C);/* 01/12 (testeur) : sur le marais sombre, grille plus claire */
  }
 if(monTour){if(CB.mode){for(const h of C.ciblesSort(p.cote,CB.mode)){cheminHex(g,centreHex(h));g.fillStyle='rgba(150,200,255,.22)';g.fill();}}
  if(CB.survol>=0){cheminHex(g,centreHex(CB.survol));g.strokeStyle='#ffe08a';g.lineWidth=2.5;g.stroke();g.lineWidth=1;}
  if(CB.depuis!=null){cheminHex(g,centreHex(CB.depuis));g.fillStyle='rgba(255,220,120,.35)';g.fill();}}
 if(p){cheminHex(g,CB.aff.get(p.id)||centreHex(p.h));g.strokeStyle=`rgba(255,215,90,${.6+.35*Math.sin(now/180)})`;g.lineWidth=3;g.stroke();g.lineWidth=1;}
 // obstacles + piles triés par profondeur
 const objets=[];for(const h of C.obst)objets.push({y:centreHex(h).y,f:()=>{const c=centreHex(h);const o3=CB.obst3&&CB.obst3.get(h);if(o3){g.drawImage(o3.c,o3.x,o3.y,o3.w,o3.h);return;}if(CB.obst3)return;const s=spriteObstacle(C.terrain==='herbe'&&h%2?OBS.VEG:OBS.ROC,C.terrain==='eau'?'herbe':C.terrain,h%9);const w=G2.w*1.25*(c.s||1),hh=w*s.height/s.width;g.drawImage(s,c.x-w/2,c.y-hh+G2.h*.3*SQ*(c.s||1),w,hh);}});
 for(const q of C.piles){const al=CB.alpha.has(q.id)?CB.alpha.get(q.id):1;const pos=CB.aff.get(q.id)||centreHex(q.h);objets.push({y:pos.y-(q.n<=0?1000:0),f:()=>dessinerPile(g,q,pos,al,now)});}
 // héros à cheval au bord du champ de bataille (comme dans Heroes), en paysage seulement
 if(!G2.port&&typeof spriteHeros3D==='function')for(let k=0;k<2;k++){const hs=C.cotes[k].heros;if(!hs)continue;const c=centreHex(k?CW-1:0);const S=Math.round(G2.w*2.5*(c.s||1));/* 24/11 : héros plus imposant en combat */const sp=(typeof window.spriteHerosMonte==='function'&&typeof G!=='undefined'&&G&&G.joueurs&&G.joueurs[hs.j]&&window.spriteHerosMonte(hs,-1))||spriteHeros3D(hs,S,-1);if(!sp)continue;
  let x=c.x+(k?1:-1)*G2.w*.9;x=Math.max(S*.42,Math.min(G2.W-S*.42,x));const y=Math.max(S*.95,c.y-G2.h*.75);
  objets.push({y,f:()=>{g.save();if(k){g.translate(x,0);g.scale(-1,1);g.translate(-x,0);}{const SS=sp.width===192?S*1.45:S;g.drawImage(sp,x-SS*.52,y-SS*.9,SS,SS);}g.restore();}});}
 objets.sort((a,b)=>a.y-b.y);for(const o of objets)o.f();
 /* 03/12 (partie sur le Mac) : une pile cachée derrière un rocher ou un arbre du champ (seul son compteur se voyait) reparaît en transparence par-dessus */
 if(CB.obst3)for(const q of C.piles){if(q.n<=0)continue;const pos=CB.aff.get(q.id)||centreHex(q.h);const pw=G2.w*1.1*(pos.s||1),ph=G2.h*1.7*(pos.s||1),px=pos.x-pw/2,py=pos.y-ph;let cache=0;
  for(const h of C.obst){const o3=CB.obst3.get(h);if(!o3||centreHex(h).y<=pos.y)continue;const ix=Math.max(0,Math.min(px+pw,o3.x+o3.w)-Math.max(px,o3.x)),iy=Math.max(0,Math.min(py+ph,o3.y+o3.h)-Math.max(py,o3.y));cache+=ix*iy;}
  if(cache>pw*ph*.3){const al=CB.alpha.has(q.id)?CB.alpha.get(q.id):1;g.save();dessinerPile(g,q,pos,al*.32,now,true);g.restore();}}
 // compteurs après toutes les créatures : jamais cachés par la rangée de devant
 for(const q of C.piles){if(q.n<=0)continue;const al=CB.alpha.has(q.id)?CB.alpha.get(q.id):1;const pos=CB.aff.get(q.id)||centreHex(q.h);g.save();g.globalAlpha=al;badgePile(g,q,pos,G2);g.restore();}
 try{ambianceCombat(g,G2,C.terrain,now/1000);}catch(e){}
 // effets
 for(let i=CB.fx.length-1;i>=0;i--){const f=CB.fx[i];const t=f.d?(now-f.t0)/f.d:0;if(f.d&&t>=1&&f.t!=='flash'){CB.fx.splice(i,1);continue;}
  if(f.t==='txt'){g.save();g.globalAlpha=Math.min(1,2-t*2);g.font=`bold ${Math.round(G2.w*.32)}px Palatino,Georgia,serif`;g.textAlign='center';g.lineWidth=4;g.strokeStyle='#1a0e04';const y=f.y-t*G2.h*.6;g.strokeText(f.txt,f.x,y);g.fillStyle=f.coul;g.fillText(f.txt,f.x,y);g.restore();}
  else if(f.t==='proj'){g.save();g.translate(f.x,f.y);if(f.orbe){g.restore();g.save();f.tr=f.tr||[];f.tr.push([f.x,f.y]);if(f.tr.length>14)f.tr.shift();g.globalCompositeOperation='lighter';f.tr.forEach(([x,y],j)=>{const k=(j+1)/f.tr.length;g.globalAlpha=k*.55;g.fillStyle=f.orbe;g.beginPath();g.arc(x,y,G2.w*.1*k,0,7);g.fill();});g.globalAlpha=1;g.translate(f.x,f.y);const go=g.createRadialGradient(0,0,0,0,0,G2.w*.3);go.addColorStop(0,'rgba(255,255,235,.95)');go.addColorStop(.25,f.orbe);go.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=go;g.beginPath();g.arc(0,0,G2.w*.3,0,7);g.fill();}/* 24/11 : orbe lumineuse avec traînée */else{g.rotate(f.a);g.strokeStyle='#3a2a1a';g.lineWidth=2;g.beginPath();g.moveTo(-G2.w*.25,0);g.lineTo(G2.w*.2,0);g.stroke();g.fillStyle='#ddd';g.beginPath();g.moveTo(G2.w*.26,0);g.lineTo(G2.w*.16,-3);g.lineTo(G2.w*.16,3);g.fill();}g.restore();}
  else if(f.t==='eclair'){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=1-t;{const pb=f.pts[f.pts.length-1];const gl=g.createRadialGradient(pb.x,pb.y+G2.h*.4,0,pb.x,pb.y+G2.h*.4,G2.w*1.2);gl.addColorStop(0,'rgba(190,220,255,.7)');gl.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gl;g.beginPath();g.ellipse(pb.x,pb.y+G2.h*.4,G2.w*1.2,G2.w*1.2*SQ,0,0,7);g.fill();}for(const [lw,col] of [[9,'rgba(120,170,255,.35)'],[4,'#bfe0ff'],[1.6,'#ffffff']]){g.lineWidth=lw;g.strokeStyle=col;g.beginPath();f.pts.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke();}g.restore();}
  else if(f.t==='explo'){g.save();/* 24/11 : explosion — onde de choc au sol, boule de feu, braises projetées, fumée */g.strokeStyle=`rgba(255,200,120,${.6*(1-t)})`;g.lineWidth=G2.w*.08*(1-t)+1;g.beginPath();g.ellipse(f.x,f.y+G2.h*.3,f.r*(.2+t*1.3),f.r*(.2+t*1.3)*SQ,0,0,7);g.stroke();for(let k=0;k<7;k++){const a=k*.9+1,rs=f.r*(.25+.5*t)*(.6+.4*((k*7)%5)/5);const sx=f.x+Math.cos(a)*rs*.6,sy=f.y-t*G2.h*.9*(.5+((k*3)%4)/6)-Math.abs(Math.sin(a))*rs*.3;g.fillStyle=`rgba(40,34,30,${.35*Math.min(1,t*3)*(1-t)})`;g.beginPath();g.arc(sx,sy,rs*.55,0,7);g.fill();}g.globalCompositeOperation='lighter';const rr=f.r*(.3+t*.9);const gr=g.createRadialGradient(f.x,f.y,1,f.x,f.y,rr);gr.addColorStop(0,`rgba(255,240,180,${.95*(1-t)})`);gr.addColorStop(.4,`rgba(255,140,40,${.75*(1-t)})`);gr.addColorStop(1,'rgba(120,30,0,0)');g.fillStyle=gr;g.beginPath();g.ellipse(f.x,f.y,rr,rr*.7,0,0,7);g.fill();for(let k=0;k<26;k++){const a=k*2.399,v=.5+((k*13)%10)/10;const dx=Math.cos(a)*f.r*1.2*t*v,dy=Math.sin(a)*f.r*.7*t*v-f.r*.4*t+f.r*.9*t*t;g.fillStyle=`rgba(255,${150+(k%4)*25},60,${(1-t)})`;g.beginPath();g.arc(f.x+dx,f.y+dy,(1.5+(k%3))*G2.w/80,0,7);g.fill();}g.restore();}
  else if(f.t==='coup'){g.save();/* 24/11 : trait de taille blanc et éclats à l’impact */g.globalCompositeOperation='lighter';const r=G2.w*.55;g.globalAlpha=1-t;g.strokeStyle='rgba(255,250,235,.95)';g.lineCap='round';g.lineWidth=G2.w*.07*(1-t)+1;g.beginPath();g.arc(f.x,f.y,r,-f.dir*.9-1.2+t*1.4,-f.dir*.9-1.2+t*1.4+1.3);g.stroke();
   for(let k=0;k<6;k++){const a=k*1.05+.3,d=r*(.3+t*.8);g.fillStyle='rgba(255,220,160,.9)';g.beginPath();g.arc(f.x+Math.cos(a)*d*f.dir,f.y+Math.sin(a)*d*.6,2+(1-t)*2,0,7);g.fill();}g.restore();}
  else if(f.t==='poussiere'){g.save();for(let k=0;k<9;k++){const a=k/9*Math.PI*2,d=G2.w*(.25+t*.6);g.fillStyle=`rgba(120,105,85,${.4*(1-t)})`;g.beginPath();g.arc(f.x+Math.cos(a)*d,f.y+Math.sin(a)*d*SQ*.6-t*G2.h*.15,G2.w*(.18+t*.2),0,7);g.fill();}g.restore();}
  else if(f.t==='aura')dessinerAura(g,f,t,G2);
  else if(f.t==='spark'){g.save();g.globalCompositeOperation='lighter';/* 24/11 : cercle de runes au sol et colonne de lumière */{const yb=f.y+G2.h*.4,rr=G2.w*.55*(f.r>G2.w?2:1);g.globalAlpha=Math.sin(Math.PI*Math.min(1,t*1.2))*.8;g.strokeStyle=f.coul;g.lineWidth=2;g.beginPath();g.ellipse(f.x,yb,rr,rr*SQ,0,0,7);g.stroke();g.beginPath();g.ellipse(f.x,yb,rr*.78,rr*.78*SQ,0,0,7);g.stroke();for(let k=0;k<8;k++){const a=k/8*Math.PI*2+t*1.5;g.fillStyle=f.coul;g.fillRect(f.x+Math.cos(a)*rr*.89-2,yb+Math.sin(a)*rr*.89*SQ-2,4,4);}const cg=g.createLinearGradient(0,yb,0,yb-G2.h*1.6);cg.addColorStop(0,f.coul);cg.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=.35*Math.sin(Math.PI*t);g.fillStyle=cg;g.fillRect(f.x-rr*.5,yb-G2.h*1.6,rr,G2.h*1.6);g.globalAlpha=1;}for(let k=0;k<18;k++){const a=k/18*Math.PI*2+t*3;const r=f.r*t*(.4+.6*((k*37)%10)/10);g.fillStyle=f.coul;g.globalAlpha=1-t;g.beginPath();g.arc(f.x+Math.cos(a)*r,f.y+Math.sin(a)*r*SQ,G2.w*.07*(1-t)+1,0,7);g.fill();}g.restore();}}
 if(CB.impact){const dt=now-CB.impact;if(dt<110/AC()){g.save();g.setTransform(1,0,0,1,0,0);g.filter='grayscale(1) contrast(1.7) brightness(1.05)';g.drawImage(cv,0,0);g.restore();}else CB.impact=null;}/* image noir et blanc très contrastée, 0,11 s */
 if(CB.flashEcran&&now-CB.flashEcran<180/AC()){g.fillStyle=`rgba(220,235,255,${.35*(1-(now-CB.flashEcran)/(180/AC()))})`;g.fillRect(0,0,G2.W,G2.H+60);}
 // héros
 for(let k=0;k<2;k++){const s=C.cotes[k];if(!s.heros)continue;const x=k?G2.W-58:8,y=8;{/* 24/11 : plaque sombre cerclée d’or derrière le portrait, le nom et le mana */g.font='12px Palatino,Georgia,serif';const lw=Math.max(g.measureText(s.heros.nom).width,g.measureText(`Mana ${C.mana[k]}${C.sort[k]?' (sort lancé)':''}`).width)+16;const px=k?x-lw-2:x-3,pw=lw+58;g.save();g.fillStyle='rgba(22,14,6,.78)';g.strokeStyle='rgba(192,154,72,.9)';g.lineWidth=1.5;g.beginPath();g.roundRect?g.roundRect(px,y-3,pw,56,6):g.rect(px,y-3,pw,56);g.fill();g.stroke();g.restore();}g.drawImage(portrait(s.heros,64),x,y,50,50);g.font='12px Palatino,Georgia,serif';g.textAlign=k?'right':'left';g.lineWidth=3;g.strokeStyle='#000';const tx=k?x-4:x+56;
  g.strokeText(s.heros.nom,tx,y+16);g.fillStyle='#f6d77a';g.fillText(s.heros.nom,tx,y+16);g.strokeText(`Mana ${C.mana[k]}${C.sort[k]?' (sort lancé)':''}`,tx,y+32);g.fillStyle='#9ad0ff';g.fillText(`Mana ${C.mana[k]}${C.sort[k]?' (sort lancé)':''}`,tx,y+32);}}
function etat3D(q,now){VIV_ICI=1;VIV_AN=null;const e=CB.anim3d&&CB.anim3d[q.id];if(q.n<=0||(e&&e.a==='die')){const t=e?Math.min(1,(now-e.t0)/500):1;VIV_T=t;/* 03/12 : animations 3D jouées en entier (elles ont été refaites : armer → frapper → revenir, choc → retour, chancelle → bascule → rebond) */return['die',Math.min(2,Math.floor(t*3))];}
 if(e&&now-e.t0<e.d){const t=(now-e.t0)/e.d;VIV_T=e.a==='hit'?.95*t:.03+.94*t;return[e.a,Math.floor(t*(e.a==='hit'?2:4))];}if(CB.aff&&CB.aff.has(q.id)){VIV_AN='marche';VIV_T=(now/520+q.id*.37)%1;}else VIV_T=((now/2600+q.id*.37)%1);return['idle',Math.floor((now/260+q.id*1.7))%4];}/* VIV_T : instant continu pour les créatures 3D en direct (application) */
// hauteur réellement peinte (fraction du cadre) : la taille affichée suit le niveau de la créature, quel que soit le modèle d'origine
const HAUT={};// 21/11 : correction de taille pour les créatures longues et basses, que la règle « hauteur selon le niveau » grossit trop
const ECH3D={licorne:.8};
function hauteurOpaque(cle,im,sx,sy,sw,sh){if(HAUT[cle]!=null)return HAUT[cle];if(!im||!im.width||!sh)return 1;
 try{const c=document.createElement('canvas');const k=Math.min(1,128/Math.max(sw,sh));c.width=Math.max(1,Math.round(sw*k));c.height=Math.max(1,Math.round(sh*k));const g=c.getContext('2d');g.drawImage(im,sx,sy,sw,sh,0,0,c.width,c.height);
  const d=g.getImageData(0,0,c.width,c.height).data;let y0=c.height,y1=-1;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>40){if(y<y0)y0=y;if(y>y1)y1=y;}
  if(y1<0)return HAUT[cle]=1;return HAUT[cle]=(y1-y0+1)/c.height;}catch(e){return HAUT[cle]=1;}}
// largeur réellement peinte (fraction du cadre), mesurée une fois par créature : une pile ne déborde pas de 1,6 hexagone
const LARG={};function largeurOpaque(cle,im,sx,sy,sw,sh){if(LARG[cle]!=null)return LARG[cle];if(!im||!im.width||!sw)return 1;
 try{const c=document.createElement('canvas');const k=Math.min(1,128/Math.max(sw,sh));c.width=Math.max(1,Math.round(sw*k));c.height=Math.max(1,Math.round(sh*k));const g=c.getContext('2d');g.drawImage(im,sx,sy,sw,sh,0,0,c.width,c.height);
  const d=g.getImageData(0,0,c.width,c.height).data;let x0=c.width,x1=-1;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;}
  if(x1<0)return 1;return LARG[cle]=(x1-x0+1)/c.width;}catch(e){return LARG[cle]=1;}}
// ombre de contact : halo large et doux + noyau serré sous les pieds
// 01/12 : terre piétinée sous chaque pile vivante (comme dans Olden Era) : plaque de terre nue irrégulière, plus claire que l'herbe,
// dessinée une fois par terrain et par variante (4), puis posée sous les pieds avant l'ombre
const TERRE_PIET={herbe:[96,74,46],terre:[92,68,44],lande:[90,74,52],marais:[70,60,40],neige:[132,136,144],sable:null,lave:[52,40,36]};/* revue graphiste : terre plus sombre que l'herbe */const TP_CACHE={};
function plaqueTerre(t,v){const k=t+v;if(TP_CACHE[k])return TP_CACHE[k];const c=TERRE_PIET[t];if(!c)return TP_CACHE[k]=null;const W=160,H=64,cv=mkC(W,H),g=cv.getContext('2d');const r=creeRng(37+v*11);
 for(let n=0;n<9;n++){const x=W/2+(r.f()-.5)*W*.5,y=H/2+(r.f()-.5)*H*.4,rx=W*(.16+r.f()*.18),ry=rx*.42;const gr=g.createRadialGradient(x,y,1,x,y,rx);const d=(r.f()-.5)*18;gr.addColorStop(0,`rgba(${c[0]+d|0},${c[1]+d|0},${c[2]+d|0},.55)`);gr.addColorStop(.6,`rgba(${c[0]},${c[1]},${c[2]},.3)`);gr.addColorStop(1,`rgba(${c[0]},${c[1]},${c[2]},0)`);g.fillStyle=gr;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill();}
 for(let n=0;n<70;n++){const x=W/2+(r.f()-.5)*W*.62,y=H/2+(r.f()-.5)*H*.5;const e=Math.hypot((x-W/2)/(W*.33),(y-H/2)/(H*.27));if(e>1)continue;g.fillStyle=r.f()<.5?`rgba(${c[0]-50},${c[1]-45},${c[2]-35},.45)`:`rgba(${Math.min(255,c[0]+40)},${Math.min(255,c[1]+36)},${Math.min(255,c[2]+30)},.4)`;g.fillRect(x,y,1.5+r.f()*2,1+r.f());}
 return TP_CACHE[k]=cv;}
function terrePietinee(g,x,y,hw,id){const t=CB&&CB.C&&(CB.C.terrain==='eau'?'herbe':CB.C.terrain);const p=t&&plaqueTerre(t,(id||0)%4);if(!p)return;const w=hw*1.4,h=w*p.height/p.width;g.save();g.globalAlpha*=.75;g.drawImage(p,x-w/2,y-h*.48,w,h);g.restore();}
// 01/12 : couleur et force du contre-jour selon le sol (lisibilite.py) : chaud sur la lave, pâle sur les sols sombres, discret ailleurs
// [couleur, force, luminosité du sol (0-100), écart en dessous duquel la créature reçoit le contre-jour] : seules les créatures qui se confondent avec ce sol
const HALO_TER={lave:['rgb(255,140,60)',.7,14,13]};/* mesuré par lisibilite.py : utile seulement aux créatures sombres sur la lave (zombie 22 → 43, béhémoth 31 → 42) ; ailleurs le flou adoucissait les contours */
const LUMC={};function lumCre(id){if(LUMC[id]!=null)return LUMC[id];try{const [im,sx,sy,sw,sh]=cadre3D(id,'idle',0);const c=mkC(48,48),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,sx,sy,sw,sh,0,0,48,48);const d=g.getImageData(0,0,48,48).data;let s=0,n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>128){s+=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];n++;}return LUMC[id]=n?s/n/2.55:50;}catch(e){return LUMC[id]=50;}}
// 01/12 : anneau doré lumineux sous la troupe qui joue (comme l'anneau du héros sur la carte, v154), pulsé, dessiné sous la créature
/* 01/12 (vidéo Olden Era) : socle à la couleur du camp sous chaque pile — on voit d'un coup d'œil à qui appartient une créature, même sombre sur sol sombre */
const SOCLE={};function socleCamp(g,x,y,hw,cote){let c;try{c=couleurCote(cote);}catch(e){return;}const r=Math.max(4,Math.round(hw*.62/3)*3),k=c+'|'+r;if(Object.keys(SOCLE).length>120)for(const z in SOCLE)delete SOCLE[z];let p=SOCLE[k];
 if(!p){p=mkC(r*2+8,r*2+8);const q=p.getContext('2d');q.translate(r+4,r+4);const gr=q.createRadialGradient(0,0,r*.35,0,0,r);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.72,c);gr.addColorStop(1,'rgba(0,0,0,0)');q.globalAlpha=.42;q.fillStyle=gr;q.beginPath();q.arc(0,0,r,0,7);q.fill();q.globalAlpha=.95;q.strokeStyle=c;q.lineWidth=Math.max(2,r*.1);q.beginPath();q.arc(0,0,r*.8,0,7);q.stroke();SOCLE[k]=p;}
 g.save();g.translate(x,y);g.scale(1,.36);g.drawImage(p,-p.width/2,-p.height/2);g.restore();}
function anneauActif(g,x,y,hw,now){const p=.5+.5*Math.sin(now/220);g.save();g.translate(x,y);g.scale(1,.36);g.globalCompositeOperation='lighter';const r=hw*.78;
 const gr=g.createRadialGradient(0,0,r*.55,0,0,r*1.08);gr.addColorStop(0,'rgba(255,200,90,0)');gr.addColorStop(.75,`rgba(255,210,110,${(.35+.25*p).toFixed(2)})`);gr.addColorStop(1,'rgba(255,200,90,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,r*1.08,0,7);g.fill();
 g.strokeStyle=`rgba(255,230,150,${(.55+.3*p).toFixed(2)})`;g.lineWidth=2.2/.36*.4;g.beginPath();g.arc(0,0,r*.86,0,7);g.stroke();g.restore();}
function ombreContact(g,x,y,hw,a){y+=hw*.06;ombreSol(g,x,y,hw*.62,hw*.2,.42*a);ombreSol(g,x,y,hw*.34,hw*.1,.55*a);}
function dessinerPile(g,q,pos,al,now,corps){/* corps : seulement la créature (troupe cachée redessinée en transparence) */const G2=CB.geo;const ps=pos.s||centreHex(q.h).s||1;const hexL=(G2.port?G2.h:G2.w)*ps*2.1;let S=G2.w*(G2.W<700?2.75:2.2)*ps;
 if(a3d(q.c)){g.save();g.globalAlpha=Math.max(al,q.n<=0?0:al);const [an,k]=etat3D(q,now);let ppu=G2.w*(G2.W<700?1.25:1.45)*ps;const by=pos.y+G2.h*.22*(G2.port?SQP:SQ);
  {const D=SPR3D[q.c];const [im,sx,sy,sw,sh]=cadre3D(q.c,'idle',0);const niv=((typeof CRE!=='undefined'&&(CRE[q.c]||CRE[String(q.c).replace(/2$/,'')]))||{}).niv||3;const T=G2.w*ps*(G2.W<700?.9:1)*(1.4+.15*niv)*(ECH3D[String(q.c).replace(/2$/,'')]||1);const ho=hauteurOpaque('3'+q.c,im,sx,sy,sw,sh)*sh;if(ho>0)ppu=T*D.pxu/ho;const lim=hexL*(niv>=6?1.45:niv>=4?1.15:1);const l=largeurOpaque('3'+q.c,im,sx,sy,sw,sh)*sw*ppu/D.pxu;if(l>lim)ppu*=lim/l;}
  if(!corps){if(q.n>0){terrePietinee(g,pos.x,by+G2.w*ps*.06,G2.w*ps,q.id);socleCamp(g,pos.x,by+G2.w*ps*.06,G2.w*ps,q.cote);}if(q.n>0&&CB.C.actif===q)anneauActif(g,pos.x,by+G2.w*ps*.06,G2.w*ps,now);if(q.n>0&&!CB.sansOmbre)ombre3D(g,q.c,an,k,pos.x,by,ppu,q.cote===1,.4);ombreContact(g,pos.x,by,G2.w*ps,q.n>0?1:.5);}const fl=CB.fx.find(f=>f.t==='flash'&&f.id===q.id&&now-f.t0<f.d);
  {const H=HALO_TER[CB.C.terrain];if(!corps&&H&&q.n>0&&Math.abs(lumCre(q.c)-H[2])<H[3])dessinerHalo3D(g,q.c,an,k,pos.x,by,ppu,q.cote===1,H[0],H[1]);}
  dessiner3D(g,q.c,an,k,pos.x,by,ppu,q.cote===1);if(fl){g.globalCompositeOperation='lighter';g.globalAlpha=.45*(1-(now-fl.t0)/fl.d);dessiner3D(g,q.c,an,k,pos.x,by,ppu,q.cote===1);g.globalCompositeOperation='source-over';}
  VIV_ICI=0;g.restore();return;}const spr=q.cote===0?spriteCreature(q.c,160):spriteMiroir(q.c,160);{const l=largeurOpaque('2'+q.c+q.cote,spr,0,0,spr.width,spr.height)*S;if(l>hexL)S*=hexL/l;}g.save();g.globalAlpha=al;
 if(q.n<=0){const r=CB.mortT&&CB.mortT[q.id]!=null?CB.mortT[q.id]:1;const fy=pos.y+G2.h*.28*SQ*ps;g.translate(pos.x,fy);g.rotate((q.cote===0?-1:1)*r*Math.PI/2*.92);g.globalAlpha=1-.4*r;
  g.filter=r>.5?'grayscale(.55) brightness(.75)':'none';g.drawImage(spr,-S/2,-S*.87+G2.h*.28*SQ*0,S,S);g.filter='none';g.restore();return;}
 const actif=CB.C.actif===q;const b=actif?Math.sin(now/160)*2:0;const resp=1+Math.sin(now/520+q.id*1.3)*.012;
 const fl=CB.fx.find(f=>f.t==='flash'&&f.id===q.id&&now-f.t0<f.d);
 if(!corps){const yb=pos.y+G2.h*.22*(G2.port?SQP:SQ)*ps;terrePietinee(g,pos.x,yb+G2.w*ps*.06,G2.w*ps,q.id);ombreContact(g,pos.x,yb,G2.w*ps,1);}
 g.drawImage(spr,pos.x-S/2,pos.y-S*.87*resp+G2.h*.28*SQ+b,S,S*resp);
 if(fl){g.globalCompositeOperation='lighter';g.globalAlpha=.5*(1-(now-fl.t0)/fl.d);g.drawImage(spr,pos.x-S/2,pos.y-S*.87+G2.h*.28*SQ,S,S);g.globalCompositeOperation='source-over';g.globalAlpha=al;}
 g.restore();}
// icônes d'état au trait (Lucide, ISC) à la place des emoji (19/11) : image SVG teintée, construite une fois par effet
const ICO_EFF={defend:['shield','#e8c86a'],beni:['sun','#f2d27a'],maudit:['skull','#c69aea'],hate:['fast-forward','#8ad8f0'],lent:['hourglass','#b8b0a0'],bouclier:['shield','#8ab8f0'],pierre:['mountain-snow','#c8c4bc'],fureur:['flame','#f08a4a'],priere:['church','#f2d27a'],poison:['skull','#8ae07a'],entrave:['pause','#a8d080']},ICO_IMG={};
function icoEffet(e){if(ICO_IMG[e])return ICO_IMG[e];const d=ICO_EFF[e];const sy=d&&document.getElementById('i-'+d[0]);if(!sy)return null;const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="${d[1]}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${sy.innerHTML}</svg>`);ICO_IMG[e]=im;return im;}
function badgePile(g,q,pos,G2){
 if(q.n>0){const txt=String(q.n);g.font=`bold ${Math.max(10,Math.round(G2.w*.27))}px Palatino,Georgia,serif`;const tw=g.measureText(txt).width+8;const bx=q.cote===0?pos.x+G2.w*.12:pos.x-G2.w*.12-tw,by=pos.y+G2.h*.12*SQ;
  const bh=G2.w*.34,rr=Math.min(4,bh*.25);{const j=CB.C.cotes[q.cote].joueur;const f=j>=0?COULEURS[G.joueurs[j].coul].f:'#3a3044';const gd=g.createLinearGradient(0,by,0,by+bh);gd.addColorStop(0,f);gd.addColorStop(1,'rgba(14,9,6,.92)');g.fillStyle=gd;}g.strokeStyle='#c9a24a';g.lineWidth=1.2;g.beginPath();g.roundRect?g.roundRect(bx,by,tw,bh,rr):g.rect(bx,by,tw,bh);g.fill();g.stroke();g.fillStyle=couleurCote(q.cote);g.fillRect(bx+2,by+bh-3,tw-4,2);{/* 15/12 (Olden Era) : jauge de vie de la créature du dessus (pvh / pv) sous la plaque, seulement quand elle est entamée */const pv=(CRE[q.c]&&CRE[q.c].pv)||1,fr=Math.max(0,Math.min(1,(q.pvh==null?pv:q.pvh)/pv));if(fr<.999&&q.n>0){const jh=Math.max(3,G2.w*.07),jy=by+bh+1.5;g.fillStyle='rgba(10,6,4,.85)';g.fillRect(bx,jy,tw,jh);g.fillStyle=fr>.5?'#8fc25a':fr>.25?'#e0b040':'#d0503a';g.fillRect(bx+1,jy+1,Math.max(1,(tw-2)*fr),jh-2);}}g.fillStyle='#f3e3b8';g.textAlign='left';g.fillText(txt,bx+4,by+G2.w*.27);
  {/* 01/12 : comme Olden Era, jauge de vie de la créature de tête sous la plaque, seulement si elle est blessée */const pv=CRE[q.c].pv,r=Math.max(0,Math.min(1,(q.pvh||pv)/pv));if(r<.999){const jy=by+bh+1.5,jh=Math.max(3,G2.w*.06);g.fillStyle='rgba(10,6,3,.85)';g.fillRect(bx,jy,tw,jh);g.fillStyle=r>.6?'#6fbf3a':r>.3?'#e0b030':'#d0402a';g.fillRect(bx+1,jy+1,(tw-2)*r,jh-2);}}
  const ef=Object.keys(q.eff);if(ef.length||q.defend){const L=(q.defend?['defend']:[]).concat(ef);const sz=Math.max(12,Math.round(G2.w*.26));let ix=bx;for(const e of L){const im=icoEffet(e);if(!im)continue;g.fillStyle='rgba(14,9,6,.78)';g.beginPath();g.arc(ix+sz/2,by-3-sz/2,sz*.62,0,7);g.fill();if(im.complete&&im.naturalWidth)g.drawImage(im,ix+sz*.12,by-3-sz*.88,sz*.76,sz*.76);ix+=sz*1.2;}}}}
function majBarreCombat(){if(!CB)return;const C=CB.C;const p=C.actif;const mon=p&&CB.humain[p.cote]&&!CB.auto;
 $('cbSort').disabled=!mon||!C.peutLancer(p.cote);$('cbAttendre').disabled=!mon||p.attend;$('cbDefendre').disabled=!mon;$('cbFuir').disabled=!mon||!C.cotes[p.cote].heros||!!C.ville&&p.cote===1;$('cbAuto').disabled=!p||!(CB.humain[0]||CB.humain[1]);
 $('cbVit').textContent='×'+VITESSE;$('cbAuto').style.background=CB.auto?'linear-gradient(180deg,#b88a2a,#6a4a12)':'';
 // file d'attente
 const l=[];if(p)l.push(p);const reste=C.vivants().filter(q=>q!==p&&!q.aJoue&&!q.attend).sort((a,b)=>C.vit(b)-C.vit(a));const att=C.vivants().filter(q=>q!==p&&!q.aJoue&&q.attend).sort((a,b)=>C.vit(a)-C.vit(b));
 const suiv=C.vivants().filter(q=>q!==p).sort((a,b)=>C.vit(b)-C.vit(a));const file=l.concat(reste,att,suiv).slice(0,12);
 $('cbFile').innerHTML=file.map((q,i)=>`<div class="f" style="border-color:${couleurCote(q.cote)};${i===0?'box-shadow:0 0 8px #ffd060':''};${i>=l.length+reste.length+att.length?'opacity:.55':''}"><canvas width="64" height="64" data-cre="${q.c}"></canvas><b>${q.n}</b></div>`).join('');{const cf=$('cbFile');/* 03/12 (testeur) : au téléphone, on retire les dernières vignettes qui ne tiennent pas au lieu de déborder */while(cf.children.length>4&&cf.scrollWidth>cf.clientWidth+1)cf.lastElementChild.remove();cf.classList.toggle('deborde',cf.scrollWidth>cf.clientWidth+1);}
 for(const c of $('cbFile').querySelectorAll('canvas'))c.getContext('2d').drawImage(vignetteCre(c.dataset.cre,64),0,0);}
function infoPile(q){const C=CB.C;const c=CRE[q.c];const ef=Object.keys(q.eff).map(e=>SORTS_EFFETS[e]||(e==='poison'?'Empoisonné':e==='entrave'?'Entravé':e)).join(', ');
 return fenetre(`<h2>${q.n} ${nomP(q)}</h2><div class="fiche-cre"><canvas width="120" height="120" data-cre="${q.c}"></canvas><table class="stats"><tr><td>Attaque</td><td><b>${C.attaque(q)}</b> (${c.att})</td></tr><tr><td>Défense</td><td><b>${C.defense(q)}</b> (${c.def})</td></tr><tr><td>Dégâts</td><td>${c.dmin}–${c.dmax}</td></tr><tr><td>PV</td><td>${q.pvh}/${c.pv}</td></tr><tr><td>Vitesse</td><td>${C.vit(q)}</td></tr>${c.tirs?`<tr><td>Tirs</td><td>${q.tirs}</td></tr>`:''}<tr><td>Ripostes</td><td>${q.rip}</td></tr></table></div>${c.sp.length?'<p>'+c.sp.map(s=>'• '+CAP_NOM[s]).join('<br>')+'</p>':''}${ef?`<p>Effets : ${ef}</p>`:''}<p>Moral du camp : ${C.moralBonus[q.cote]>=0?'+':''}${C.moralBonus[q.cote]}</p>`,[{t:'Fermer',or:true}]);}
function estimation(a,c,opt){const C=CB.C;const A=CRE[a.c];const mi=C.degats(Object.assign({},a,{eff:Object.assign({},a.eff,{maudit:0,beni:0}),n:a.n}),c,Object.assign({moyenne:1},opt)).d;
 const f=(dm)=>{const x=Object.assign({},a,{eff:{}});return C.degats(x,c,Object.assign({moyenne:1},opt)).d*dm/((A.dmin+A.dmax)/2);};
 const lo=Math.round(f(a.eff.beni?A.dmax:a.eff.maudit?A.dmin*.8:A.dmin)),hi=Math.round(f(a.eff.beni?A.dmax:a.eff.maudit?A.dmin*.8:A.dmax));const tue=d=>Math.min(c.n,Math.floor((d-c.pvh+CRE[c.c].pv)/CRE[c.c].pv));
 return`${lo===hi?lo:lo+'–'+hi} dégâts, ${Math.max(0,tue(lo))}${tue(hi)!==tue(lo)?'–'+Math.max(0,tue(hi)):''} tués`;}
function actionSur(h,px,py){// action correspondant à un tapotement
 const C=CB.C,p=C.actif;if(!p)return null;
 if(CB.mode){if(C.ciblesSort(p.cote,CB.mode).includes(h))return{t:'sort',s:CB.mode,h};return null;}
 const q=C.surCase(h);
 if(q&&q.cote!==p.cote){if(C.peutTirer(p))return{t:'tirer',cible:q.id,info:'🏹 '+estimation(p,q,{tir:1,dist:hexDist(p.h,q.h)})};
  const por=C.portee(p);let best=null,bd=1e9;for(const n of hexVois(q.h)){if(n!==p.h&&!por.has(n))continue;const c=centreHex(n);const d=Math.hypot(c.x-px,c.y-py);if(d<bd){bd=d;best=n;}}
  if(best==null)return{t:'hors'};return{t:'attaquer',cible:q.id,depuis:best===p.h?null:best,info:'⚔ '+estimation(p,q,{charge:best===p.h?0:por.get(best).d})};}
 if(!q&&C.portee(p).has(h))return{t:'bouger',h};return null;}
function brancherCombat(){const cv=$('cvCombat');let appui=null,down=null;
 const pos=e=>{return{x:e.clientX,y:e.clientY};};
 cv.addEventListener('pointermove',e=>{if(!CB||!CB.attente)return;const {x,y}=pos(e);const h=hexSous(x,y);CB.survol=h;const a=h>=0?actionSur(h,x,y):null;CB.depuis=a&&a.t==='attaquer'?(a.depuis==null?CB.C.actif.h:a.depuis):null;
  if(e.pointerType==='mouse'){if(a&&a.info)bulleC(a.info,x,y);else if(h>=0&&CB.C.surCase(h))bulleC(`${CB.C.surCase(h).n} ${nomP(CB.C.surCase(h))}`,x,y);else bulleC(null);}});
 cv.addEventListener('pointerdown',e=>{down=pos(e);clearTimeout(appui);if(e.button===2||!CB)return;appui=setTimeout(()=>{appui=null;const h=hexSous(down.x,down.y);const q=h>=0&&CB.C.surCase(h);if(q){down=null;infoPile(q);}},500);});
 cv.addEventListener('pointerup',e=>{clearTimeout(appui);if(!CB||!down)return;const {x,y}=pos(e);down=null;const h=hexSous(x,y);if(h<0)return;
  if(e.button===2){const q=CB.C.surCase(h);if(q)infoPile(q);return;}
  if(!CB.attente){return;}const a=actionSur(h,x,y);
  if(!a){const q=CB.C.surCase(h);if(q&&q.cote===CB.C.actif.cote&&!CB.mode)infoPile(q);else if(CB.mode){CB.mode=null;toast('Sort annulé.');}return;}
  if(a.t==='hors'){toast('Cible hors de portée.');return;}
  if(e.pointerType!=='mouse'&&a.info&&CB.confirme!==h){CB.confirme=h;CB.survol=h;CB.depuis=a.t==='attaquer'?(a.depuis==null?CB.C.actif.h:a.depuis):null;bulleC(a.info+'<br><small>Touchez encore pour confirmer</small>',x,y,2500);return;}
  CB.confirme=null;bulleC(null);CB.mode=null;CB.depuis=null;SON.clic();CB.attente(a);});
 cv.addEventListener('contextmenu',e=>e.preventDefault());
 $('cbAttendre').onclick=()=>{if(CB&&CB.attente)CB.attente({t:'attendre'});};
 $('cbVit').onclick=()=>{const v=changerVitesse();toast('Vitesse des animations : '+NOMS_VIT[v]+' (×'+v+')',1400);};
 $('cbDefendre').onclick=()=>{if(CB&&CB.attente)CB.attente({t:'defendre'});};
 $('cbAuto').onclick=async()=>{if(!CB)return;const cb0=CB;if(CB.auto){CB.auto=false;majBarreCombat();toast('Vous reprenez le commandement.');return;}const k=await fenetre('<h2>Combat automatique</h2><p>Laisser vos capitaines mener la bataille jusqu’au bout ? (vous pourrez reprendre la main en touchant ⚙)</p>',[{t:'Oui',or:true},{t:'Non'}]);if(k===0&&CB&&CB===cb0){CB.auto=true;majBarreCombat();const p=CB.C.actif;if(CB.attente&&p)CB.attente(iaCombat(CB.C));}};
 $('cbFuir').onclick=async()=>{if(!CB||!CB.attente)return;const k=await fenetre('<h2>Fuir ?</h2><p>Votre héros abandonne son armée et s’enfuit. Il pourra être recruté de nouveau à la taverne… par n’importe qui.</p>',[{t:'Fuir',or:true},{t:'Rester'}]);if(k===0&&CB.attente)CB.attente({t:'fuir'});};
 $('cbSort').onclick=()=>livreSorts();}
function bulleC(html,x,y,ms){const b=$('cbInfo');if(!html){b.style.display='none';return;}b.innerHTML=html;b.style.display='block';const w=b.offsetWidth,h=b.offsetHeight;b.style.left=Math.max(4,Math.min(innerWidth-w-4,x-w/2))+'px';b.style.top=Math.max(4,y-h-24)+'px';clearTimeout(b._t);if(ms)b._t=setTimeout(()=>b.style.display='none',ms);}
async function livreSorts(){const C=CB.C,p=C.actif;if(!p||!CB.attente)return;SON.livre(1);const k=p.cote;const sorts=C.stats[k].sorts;
 const html=`<h2>Livre de sorts</h2><p style="text-align:center">Mana : <b>${C.mana[k]}</b> · Puissance ${C.stats[k].pou}</p><div class="grille">${sorts.map((s,i)=>{const S=SORTS[s];const ok=S.mana<=C.mana[k]&&!C.sort[k];return`<div class="carte-b ${ok?'ok':'non'}" data-s="${s}"><canvas class="sort-ico" width="80" height="80" data-sort="${s}"></canvas><b>${S.nom}</b><small>Cercle ${S.niv} · ${S.mana} mana</small><br>${S.desc}${S.type==='degats'||S.type==='chaine'?`<br><i>≈ ${C.puissanceSort(k,s)} dégâts</i>`:''}</div>`;}).join('')||'<p>Aucun sort connu. Construisez une guilde des mages !</p>'}</div>`;
 await fenetre(html,[{t:'Fermer'}],{init:(f,fermer)=>{f.querySelectorAll('canvas.sort-ico').forEach(cv=>{try{cv.getContext('2d').drawImage(iconeSort(cv.dataset.sort,80),0,0);}catch(e){}});f.querySelectorAll('.carte-b.ok').forEach(d=>d.onclick=()=>{CB.mode=d.dataset.s;fermer(0);toast(`${SORTS[d.dataset.s].nom} : touchez une cible.`);});}});}
async function resultatsCombat(C){const k=CB.humain[0]?0:1;const gagne=C.fin.gagnant===k;gagne?SON.fanfare():SON.defaite();
 const pertes=c=>{const l=C.pertes(c);return l.length?'<div style="display:flex;flex-wrap:wrap;gap:6px">'+l.map(x=>`<div style="text-align:center"><canvas width="56" height="56" data-cre="${x.c}"></canvas><br><b>${x.n}</b></div>`).join('')+'</div>':'<p>Aucune.</p>';};
 await fenetre(`<canvas class="embleme" width="300" height="120"></canvas><h2>${C.fin.fuite?(gagne?'L’ennemi a fui !':'Vous avez fui'):gagne?'Victoire !':'Défaite…'}</h2><p><b>Vos pertes :</b></p>${pertes(k)}<p><b>Pertes ennemies :</b></p>${pertes(1-k)}${gagne&&C.cotes[k].heros?`<p>Expérience gagnée : <b>${C.pvTues(1-k)}</b></p>`:''}`,[{t:'D’accord',or:true}],{init:f=>{const e=f.querySelector('canvas.embleme');if(e)try{e.getContext('2d').drawImage(emblemeCombat(gagne,!!C.fin.fuite),0,0);}catch(x){}}});}

/* 24/11 : ambiance animée du champ de bataille : flocons sur la neige, braises sur la lave, lucioles au marais */
function ambianceCombat(g,G2,ter,t){const W=G2.W,H=G2.H;if(ter!=='lave'&&ter!=='marais'){/* 24/11 : ombres de nuages qui glissent lentement sur le champ de bataille */g.save();g.globalCompositeOperation='multiply';for(let i=0;i<3;i++){const R=W*(.22+.06*i),x=((t*W*.012+i*W*.47)%(W+2*R))-R,y=H*(.25+.25*i)+Math.sin(t*.05+i)*H*.05;const gr=g.createRadialGradient(x,y,R*.2,x,y,R);gr.addColorStop(0,'rgba(140,140,165,.6)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.ellipse(x,y,R,R*.55,0,0,7);g.fill();}g.restore();}
 if(ter==='herbe'||ter==='terre'||ter==='rude'){g.save();for(let i=0;i<14;i++){const v=.6+(i%4)/5,p=((i*.173)+t*.035*v)%1;const x=((i*173.9)%W)+Math.sin(t*.9+i*2.1)*30+p*W*.15,y=p*H*1.1-H*.05;const s0=W/1280*6;g.save();g.translate(x,y);g.rotate(t*1.5*v+i);g.scale(1,Math.abs(Math.sin(t*2.2+i))*.8+.2);g.fillStyle=['#b8862a','#8a9a2a','#c8642a','#9a7a2a'][i%4];g.globalAlpha=.85;g.beginPath();g.ellipse(0,0,s0,s0*.5,0,0,7);g.fill();g.restore();}g.restore();return;}/* 24/11 : quelques feuilles qui volent */
 if(ter!=='neige'&&ter!=='lave'&&ter!=='marais')return;g.save();
 if(ter==='neige'){g.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<45;i++){const v=.5+(i%7)/7,r=(.8+(i%3)*.6)*W/1280*1.5;/* 02/12 (graphiste) : moitié moins de flocons, plus petits (ils faisaient des taches devant les unités) */const y=((i*53.7)%H+t*38*v)%H,x=((i*97.31)%W+Math.sin(t*.6+i)*18+t*9*v)%W;g.globalAlpha=.5+.4*((i%5)/5);g.fillStyle='rgba(90,100,125,.35)';g.beginPath();g.arc(x+r*.3,y+r*.5,r,0,7);g.fill();g.fillStyle='rgba(255,255,255,.95)';g.beginPath();g.arc(x,y,r,0,7);g.fill();}}
 else if(ter==='lave'){g.globalCompositeOperation='lighter';for(let i=0;i<40;i++){const v=.5+(i%6)/6,p=((i*0.137)+t*.09*v)%1;const x=((i*131.7)%W)+Math.sin(t*1.3+i)*12*p,y=H*(1-p)+((i*17)%60);const a=Math.sin(Math.PI*p)*(.5+.5*Math.sin(t*7+i));if(a<=0)continue;const r=(1.2+(i%3)*.8)*W/1280;g.fillStyle=`rgba(255,${120+(i%4)*25},40,${(a*.9).toFixed(2)})`;g.beginPath();g.arc(x,y,r,0,7);g.fill();}}
 else{g.globalCompositeOperation='lighter';for(let i=0;i<16;i++){const x=((i*211.3)%W)+Math.sin(t*.4+i*1.7)*40,y=H*.2+((i*97.1)%(H*.7))+Math.cos(t*.5+i)*25;const a=Math.max(0,Math.sin(t*1.6+i*2.3));if(a<.05)continue;const r=W/1280*7;const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(230,255,140,${(a*.9).toFixed(2)})`);gr.addColorStop(1,'rgba(200,255,100,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);}}
 g.restore();}
