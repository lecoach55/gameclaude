'use strict';
/* =========================================================
   BANNIÈRES & SORTILÈGES — interface : écrans, fenêtres, tours de jeu, sauvegarde, mode test
   ========================================================= */
var CLE_SAUVE='bannieres-v1',TEST=false,ECRAN='accueil',TK=null;
const $=id=>document.getElementById(id);
function ecran(n){for(const e of document.querySelectorAll('.ecran')){e.classList.toggle('on',e.id===n);e.classList.toggle('fondu',e.id===n&&!window.__horloge&&ECRAN!==n);}ECRAN=n;}/* fondu d’entrée sauf sous l’horloge figée des outils de capture */
function toast(t,ms=2200){const e=$('toast');e.innerHTML=t;e.style.display='block';clearTimeout(e._t);e._t=setTimeout(()=>e.style.display='none',ms);}
function bandeau(t,ms){const e=$('bandeau');if(!t){e.style.display='none';return;}e.innerHTML=t;e.style.display='block';clearTimeout(e._t);if(ms)e._t=setTimeout(()=>e.style.display='none',ms);}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function imgRes(r,s=18){const c=iconeRes(r,32);return`<canvas width="32" height="32" data-res="${r}" style="width:${s}px;height:${s}px"></canvas>`;}
function peindreCanvasRes(el){for(const c of el.querySelectorAll('canvas[data-res]'))c.getContext('2d').drawImage(iconeRes(c.dataset.res,32),0,0);for(const c of el.querySelectorAll('canvas[data-cre]')){const s=c.width;if(s<=72){c.getContext('2d').drawImage(vignetteCre(c.dataset.cre,s),0,0);}/* 24/11 : vignette recadrée */else c.getContext('2d').drawImage(spriteCreature(c.dataset.cre,s),0,0);}/* vignettes (19/11) : créature cadrée plus serré */for(const c of el.querySelectorAll('canvas[data-por]')){const h=heroPar(+c.dataset.por)||V.porTmp;if(h)c.getContext('2d').drawImage(portrait(h,c.width>64?128:64),0,0,c.width,c.height);}}
function txtCout(c,res){return'<div class="cout">'+Object.keys(c).filter(r=>c[r]).map(r=>`<span class="${res&&(res[r]||0)<c[r]?'manque':''}">${imgRes(r,16)}${c[r]}</span>`).join('')+'</div>';}

// ---------- fenêtres ----------
var FEN_N=0;
function fenetre(html,boutons,opt={}){return new Promise(res=>{const m=document.createElement('div');m.className='modal on';m.style.zIndex=50+(++FEN_N);const f=document.createElement('div');f.className='cadre fen';m.appendChild(f);document.body.appendChild(m);
 f.innerHTML=html+(boutons&&boutons.length?'<div class="btns">'+boutons.map((b,i)=>`<button class="btn ${b.or?'or':''} ${b.petit?'petit':''}" data-i="${i}" ${b.off?'disabled':''}>${b.t}</button>`).join('')+'</div>':'');
 peindreCanvasRes(f);
 const fermer=v=>{m.remove();FEN_N--;res(v);};m._fermer=fermer;
 f.querySelectorAll(':scope > .btns button').forEach(b=>b.onclick=()=>{SON.clic();const bt=boutons[+b.dataset.i];if(bt.f){const r=bt.f();if(r===false)return;}fermer(bt.v!=null?bt.v:+b.dataset.i);});
 if(opt.init)opt.init(f,fermer);});}
function fenHaut(){const l=document.querySelectorAll('body > .modal.on');return l.length?l[l.length-1]:null;}
const alerte=(titre,txt,extra='')=>fenetre(`<h2>${titre}</h2>${extra}<p>${txt}</p>`,[{t:'D’accord',or:true}]);

// ---------- crochets du moteur ----------
function humain(j){return j>=0&&G.joueurs[j]&&G.joueurs[j].humain;}
function visible(i){return G.joueurs[vueJoueur()].vu[i];}
HOOK.choix=async(j,titre,texte,opts,ex)=>{if(!humain(j))return ex&&ex.ia?ex.ia():0;return fenetre(`<h2>${titre}</h2><p>${texte}</p>`,opts.map((t,i)=>({t,or:i===0})));};
function notifier(titre,texte,img,ms=4500){let z=$('notifs');if(!z){z=document.createElement('div');z.id='notifs';document.body.appendChild(z);}const p=$('panneau');if(p)z.style.setProperty('--panneau',(p.offsetWidth||0)+'px');
 const d=document.createElement('div');d.className='notif';d.innerHTML=(img||'')+`<div><b>${titre}</b>${texte}</div>`;const part=()=>{d.classList.add('part');setTimeout(()=>d.remove(),420);};d.onclick=part;setTimeout(part,ms);z.appendChild(d);peindreCanvasRes(d);while(z.children.length>4)z.firstChild.remove();}
HOOK.message=async(j,titre,texte,ex={})=>{if(!humain(j)||j!==G.courant)return;
 {/* 15/12 (lore) : une ligne d’ambiance sous le message d’un lieu de la carte */const kb=Object.keys(BATIMENTS_CARTE).find(k=>BATIMENTS_CARTE[k].nom===titre);const lr=kb&&typeof loreLieu==='function'?loreLieu(kb):'';if(lr&&!/<i class="lore"/.test(texte))texte+=`<i class="lore">${lr}</i>`;}
 if(!ex.art&&!ex.bloquant&&!ex.ville){if(ex.res)SON.piece();notifier(titre,texte,ex.res?imgRes(ex.res,36):'');majUI();return;}/* 23/11 : simple information → carte non bloquante, le héros continue sa route */let img='';if(ex.res)img=`<div style="text-align:center">${imgRes(ex.res,48)}</div>`;if(ex.art){img=`<div style="text-align:center"><canvas width="64" height="64" id="cvArt"></canvas></div>`;SON.objet();}if(ex.res)SON.piece();
 await fenetre(`<h2>${titre}</h2>${img}<p>${texte}</p>`,[{t:'D’accord',or:true}],{init:f=>{const c=f.querySelector('#cvArt');if(c)c.getContext('2d').drawImage(spriteArtefact(ex.art),0,0);}});majUI();};
HOOK.niveau=async(h,offres,stat)=>{if(!humain(h.j)){const C=CLASSES[h.classe];let b=0;offres.forEach((o,i)=>{if((C.ch[o]||0)>(C.ch[offres[b]]||0))b=i;});return b;}
 SON.fanfare();V.porTmp=h;const html=`<h2>${esc(h.nom)} passe au niveau ${h.niv} !</h2><div style="display:flex;gap:12px;align-items:center"><canvas width="128" height="128" data-por="${h.id}" class="portrait-fiche" style="width:104px;height:104px;border:2px solid #b08a40;border-radius:4px;box-shadow:0 2px 6px rgba(0,0,0,.45)"></canvas><p>+1 en <b>${STAT_NOM[stat]}</b>.<br>Choisissez une compétence :</p></div>`;
 return fenetre(html,offres.map(o=>{const n=(h.comp[o]||0)+1;return{t:`${COMP[o].nom} (${NIV_NOM[n]})<br><small>${COMP[o].desc[n-1]}</small>`};}));};
HOOK.echange=async(h,o)=>{if(!humain(h.j)){// l'IA regroupe les troupes sur le plus fort
  const [a,b]=forceArmee(h.armee,h)>=forceArmee(o.armee,o)?[h,o]:[o,h];for(let k=0;k<7;k++){const s=b.armee[k];if(s&&nbPiles(b.armee)>1&&ajouterTroupe(a.armee,s.c,s.n))b.armee[k]=null;}return;}
 await fenetreEchange(h,o);};
HOOK.ville=async(v,h)=>{if(!humain(v.prop)){iaVille(v);return;}if(G.courant!==v.prop)return;await ouvrirVille(v);};
HOOK.recruter=async(h,o,c,maxN)=>{if(!humain(h.j))return maxN;return choisirNombre(`Habitation : ${c.pl}`,`${o.dispo} disponibles. Coût unitaire :`+txtCout(c.cout),maxN,maxN,c.id);};
HOOK.journal=(j,t)=>{G.log.push({j:G.jour,t});if(G.log.length>200)G.log.shift();if(ECRAN==='aventure'&&(humain(j)||/éliminé|empare/.test(t)))toast(t);};
HOOK.maj=()=>{V.miniDirty=true;V.fogDirty=true;majUI();};
HOOK.anim=async(type,h,a,b)=>{if(type==='ramasse'){if(humain(h.j))SON.piece();return;}
 if(type==='pas'){const vis=visible(a)||visible(b);V.fogDirty=true;V.miniDirty=true;if(!vis||V.rapide)return;const [x0,y0]=xy(a),[x1,y1]=xy(b);const dur=(humain(h.j)?150:90)/AC();V.anim={h,x0,y0,x1,y1,t0:performance.now(),dur};if(humain(h.j))SON.pas();
  suivre(x1,y1);await new Promise(r=>setTimeout(r,dur));V.anim=null;}};
function suivre(x,y){if(en3D()){R3.suivre(x,y);return;}const T=tailleT(),z=zoneVue();const sx=(x+.5)*T-V.cam.x,sy=(y+.5)*T-V.cam.y;if(sx<z.w*.25||sx>z.w*.75||sy<z.y+z.h*.25||sy>z.y+z.h*.75){V.cam.x+=(sx-z.w/2)*.25;V.cam.y+=(sy-z.y-z.h/2)*.25;borner();}}
HOOK.combat=async(A,D,opts)=>{const ha=humain(A.joueur),hd=humain(D.joueur);if(!ha&&!hd)return combatAuto(A,D,opts);
 if(ha&&!hd&&D.monstre&&A.heros){const r=iaRisque(A.heros,D.armee);if(r<.1){let auto=false;try{auto=localStorage.getItem('bs-rapide')==='1';}catch(e){}
   const k=auto?0:await fenetre(`<h2>${qteTxt(D.monstre.n)} ${CRE[D.monstre.cre].pl.toLowerCase()}</h2><p>Une proie facile pour votre armée. Résoudre le combat automatiquement ?</p>`,[{t:'<svg class="ico pi"><use href="#i-zap"/></svg> Combat rapide',or:true},{t:'<svg class="ico pi"><use href="#i-swords"/></svg> Mener la bataille'},{t:'Toujours rapide pour les proies faciles',petit:1}]);
   if(k===2)try{localStorage.setItem('bs-rapide','1');}catch(e){}
   if(k!==1){const C=combatAuto(A,D,opts);const p=C.pertes(0);SON.coup();toast(C.fin.gagnant===0?`Victoire${p.length?' — pertes : '+p.map(x=>x.n+' '+(x.n>1?CRE[x.c].pl:CRE[x.c].nom).toLowerCase()).join(', '):' sans pertes'}.`:'Défaite !',3200);return C;}}}
 return combatInteractif(A,D,opts);};

// ---------- accueil ----------
function fondAccueil(){const c=$('fondAccueil');c.width=innerWidth*Math.min(2,devicePixelRatio||1);c.height=innerHeight*Math.min(2,devicePixelRatio||1);const g=c.getContext('2d');
 // fond en 3D : une ville du Bastion rendue une fois, avec un lent travelling
 if(V.m3&&R3.ok&&R3.pret&&R3.pret()&&V.acc3!==false){try{if(!V.acc3||V.acc3.W!==c.width){const bat={};for(const b of BAT_ORDRE)if(!BAT[b].unique)bat[b]=1;const W=Math.round(c.width*1.12),H=Math.round(c.height*1.12);
   V.acc3=R3.panoVille({id:11,fac:'bastion',nom:'',bat,prop:-1,sansCre:1},W,H);V.acc3.W=c.width;
   {/* 24/11 : fond légèrement flou et assourdi, comme un décor de théâtre : le titre ressort, la ville reste lisible */const b=document.createElement('canvas');b.width=V.acc3.c.width;b.height=V.acc3.c.height;const bg=b.getContext('2d');const AC2=(()=>{try{return new URLSearchParams(location.search).get('m3d')!=='ac2';}catch(e){return true;}})();V.accAC2=AC2;/* 02/01 (graphiste : accueil sous un voile gris uniforme, écart-type 31 contre 50-59 dans les villes) : couleurs de la ville rendues, voile seulement derrière le titre ; ?m3d=ac2 = ancien */bg.filter='blur('+(1.4*b.width/1434).toFixed(2)+'px)'+(AC2?' saturate(1.05)':' saturate(.9) brightness(.94)');bg.drawImage(V.acc3.c,0,0);bg.filter='none';V.acc3.c=b;}}
  const t=performance.now()/1000;const im=V.acc3.c;const ox=-(Math.sin(t*.06)+1)*.5*(im.width-c.width),oy=-(Math.cos(t*.05)+1)*.5*(im.height-c.height);g.drawImage(im,ox,oy);
  const A2=V.accAC2!==false;const gr=g.createLinearGradient(0,0,0,c.height);gr.addColorStop(0,A2?'rgba(0,0,0,.16)':'rgba(0,0,0,.25)');gr.addColorStop(.5,A2?'rgba(0,0,0,0)':'rgba(0,0,0,.05)');gr.addColorStop(1,A2?'rgba(0,0,0,.34)':'rgba(0,0,0,.45)');g.fillStyle=gr;g.fillRect(0,0,c.width,c.height);
  const vg=g.createRadialGradient(c.width/2,c.height*.45,Math.min(c.width,c.height)*.35,c.width/2,c.height*.45,Math.hypot(c.width,c.height)*.6);vg.addColorStop(0,'rgba(10,6,2,0)');vg.addColorStop(1,A2?'rgba(10,6,2,.38)':'rgba(10,6,2,.55)');g.fillStyle=vg;g.fillRect(0,0,c.width,c.height);return;}catch(e){console.error(e);V.acc3=false;}}
 {/* 02/12 (graphiste) : en attendant la ville 3D (ou en 2D), la même ville pré-rendue (tex3d/accueil.jpg) plutôt que l'ancienne carte dessinée */if(!V.accImg){V.accImg=new Image();const el=document.getElementById('t3-accueil');V.accImg.src=el?'data:image/jpeg;base64,'+el.textContent.trim():'tex3d/accueil.jpg';}const im=V.accImg;if(!im.complete){g.fillStyle='#120c07';g.fillRect(0,0,c.width,c.height);return;}/* pas de carte 2D générée pour rien pendant le décodage */if(im.naturalWidth){const k=Math.max(c.width/im.naturalWidth,c.height/im.naturalHeight)*1.06,w=im.naturalWidth*k,h=im.naturalHeight*k;const t=performance.now()/1000;g.drawImage(im,-(Math.sin(t*.06)+1)*.5*(w-c.width),-(Math.cos(t*.05)+1)*.5*(h-c.height),w,h);
  const gr=g.createLinearGradient(0,0,0,c.height);gr.addColorStop(0,'rgba(0,0,0,.25)');gr.addColorStop(.5,'rgba(0,0,0,.05)');gr.addColorStop(1,'rgba(0,0,0,.45)');g.fillStyle=gr;g.fillRect(0,0,c.width,c.height);
  const vg=g.createRadialGradient(c.width/2,c.height*.45,Math.min(c.width,c.height)*.35,c.width/2,c.height*.45,Math.hypot(c.width,c.height)*.6);vg.addColorStop(0,'rgba(10,6,2,0)');vg.addColorStop(1,'rgba(10,6,2,.55)');g.fillStyle=vg;g.fillRect(0,0,c.width,c.height);return;}}
 if(!V.accueil){const gen=genererCarte({graine:31,taille:28,joueurs:[{fac:'bastion'},{fac:'necro'}],eau:2,monstres:1});V.accueil={sol:peindreSol(gen.carte),gen};}
 const {sol,gen}=V.accueil;const N=gen.carte.N;const k=Math.max(c.width,c.height)/(N*PX)*1.25;const t=performance.now()/1000;const ox=-((Math.sin(t*.05)+1)*.5)*(N*PX*k-c.width),oy=-((Math.cos(t*.04)+1)*.5)*(N*PX*k-c.height);
 g.drawImage(sol,ox,oy,N*PX*k,N*PX*k);const T=PX*k;
 for(let y=0;y<N;y++){for(let x=0;x<N;x++){const o=gen.carte.obs[y*N+x];if(o===OBS.VEG||o===OBS.ROC){const s=spriteObstacle(o,TER[gen.carte.ter[y*N+x]],(x*7+y*13)%9);const w=s.width*T/TS,h=s.height*T/TS;g.drawImage(s,ox+(x+.5)*T-w/2,oy+(y+1)*T-h+T*.1,w,h);}
   if(y>0&&gen.carte.obs[(y-1)*N+x]===OBS.MONT){const s=spriteObstacle(OBS.MONT,TER[gen.carte.ter[(y-1)*N+x]],(x*5+y*11)%7);const w=s.width*T/TS,h=s.height*T/TS;g.drawImage(s,ox+(x+1)*T-w/2,oy+(y+1)*T-h,w,h);}}
  for(const o of gen.objs)if(o.y===y){const cx=ox+(o.x+.5)*T,by=oy+(o.y+1)*T;if(o.t==='ville'){const s=spriteVille(o.fac);g.drawImage(s,cx-s.width*T/TS/2,by-s.height*T/TS,s.width*T/TS,s.height*T/TS);}else if(o.t==='monstre'){const s=spriteMiroir(o.cre,160);g.drawImage(s,cx-T*.81,by-T*1.5,T*1.62,T*1.62);}else if(o.t==='mine'){const s=spriteMine(o.res);g.drawImage(s,cx-s.width*T/TS/2,by-s.height*T/TS,s.width*T/TS,s.height*T/TS);}}}
 const v=g.createRadialGradient(c.width/2,c.height/2,c.height*.2,c.width/2,c.height/2,c.height*.9);v.addColorStop(0,'rgba(10,6,2,.15)');v.addColorStop(1,'rgba(10,6,2,.8)');g.fillStyle=v;g.fillRect(0,0,c.width,c.height);}
function majAccueil(){let s=null;try{s=localStorage.getItem(CLE_SAUVE);}catch(e){}$('bContinuer').style.display=s?'':'none';
 if(window.NUAGE)NUAGE.get().then(m=>{if(!m)return;let loc=0;try{loc=+localStorage.getItem(CLE_SAUVE+'-t')||0;}catch(e){}if(m.t>loc+5000){$('bContinuer').style.display='';$('nuageInfo').innerHTML=`☁ Une partie plus récente existe sur un autre appareil (${m.jour?'jour '+m.jour:''}).`;V.nuageMeta=m;}else $('nuageInfo').textContent='☁ Sauvegarde en ligne : active';}).catch(()=>{});}

// ---------- configuration ----------
var CFG={taille:54,eau:1,monstres:1,difficulte:1,victoire:0,joueurs:[{fac:'bastion',humain:true},{fac:'necro',humain:false}]};
function choixGroupe(id,cle){const el=$(id);el.querySelectorAll('button').forEach(b=>{b.classList.toggle('sel',+b.dataset.v===CFG[cle]);b.onclick=()=>{SON.clic();CFG[cle]=+b.dataset.v;el.querySelectorAll('button').forEach(x=>x.classList.toggle('sel',x===b));};});}
function majJoueursCfg(){const el=$('cJoueurs');el.innerHTML=CFG.joueurs.map((p,i)=>`<div class="joueur"><div class="pastille" style="background:${/[?&]m3d=nf(&|$)/.test(location.search)?COULEURS[i].c:`radial-gradient(circle at 34% 30%,rgba(255,236,210,.5),rgba(255,236,210,0) 36%),radial-gradient(circle,${COULEURS[i].c} 35%,${COULEURS[i].f})`}"></div>
 <select data-i="${i}" data-k="fac">${FACS.map(f=>`<option value="${f}" ${p.fac===f?'selected':''}>${FAC[f].nom}</option>`).join('')}<option value="hasard" ${p.fac==='hasard'?'selected':''}>Au hasard</option></select>
 <select data-i="${i}" data-k="humain"><option value="1" ${p.humain?'selected':''}>Joueur humain</option><option value="0" ${!p.humain?'selected':''}>Ordinateur</option></select>
 ${i>=2?`<button class="x" data-x="${i}">✕</button>`:'<span></span>'}</div>`).join('')+`<div style="font-size:13px;color:#c9b38a;text-align:center">${FAC[CFG.joueurs[0].fac]?FAC[CFG.joueurs[0].fac].desc:''}</div>`;
 el.querySelectorAll('select').forEach(s=>s.onchange=()=>{const p=CFG.joueurs[+s.dataset.i];if(s.dataset.k==='fac')p.fac=s.value;else p.humain=s.value==='1';majJoueursCfg();});
 el.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{CFG.joueurs.splice(+b.dataset.x,1);majJoueursCfg();});$('cAjout').style.display=CFG.joueurs.length>=4?'none':'';}
function ouvrirConfig(){choixGroupe('cTaille','taille');choixGroupe('cEau','eau');choixGroupe('cMonstres','monstres');choixGroupe('cDif','difficulte');choixGroupe('cVict','victoire');majJoueursCfg();try{/* 01/01 (graphiste : écran « Nouvelle partie » en brun uni, panneau collé en haut) : l'image de l'accueil floutée et voilée en fond, panneau centré ; ?m3d=nf = ancien */const cf=$('config');if(!/[?&]m3d=nf(&|$)/.test(location.search)&&!cf.dataset.fond){const el=document.getElementById('t3-accueil');cf.style.setProperty('--accbg','url('+(el?'data:image/jpeg;base64,'+el.textContent.trim():'tex3d/accueil.jpg')+')');cf.classList.add('avecfond');cf.dataset.fond=1;}}catch(e){}ecran('config');}

// ---------- démarrage ----------
function demarrer(opts){ecran('generation');roseVents();$('genMsg').textContent='Le cartographe trace des terres inconnues…';
 setTimeout(()=>{try{const t0=performance.now();opts.joueurs=opts.joueurs.map(p=>Object.assign({},p,{fac:p.fac==='hasard'?FACS[Math.floor(Math.random()*FACS.length)]:p.fac}));
  nouvellePartie(opts);$('genMsg').textContent=(typeof LORE!=='undefined'?LORE.chargement[Math.floor(Math.random()*LORE.chargement.length)]:'Les peintres colorent le monde…');
  setTimeout(()=>{initRendu();entrerAventure();V.tGen=Math.round(performance.now()-t0);debutTour(true);},30);}catch(e){console.error(e);alerte('Erreur',String(e));ecran('accueil');}},60);}
function entrerAventure(){ecran('aventure');redim();majUI();SON.musique('carte');prechauffer3D();urgent3D();}
/* 03/12 : créatures d'un combat probable chargées tout de suite (armées des héros du joueur, et cible du chemin tracé) ; les autres attendent que la carte soit au repos */
function urgent3D(dest){try{if(!window.CRE3D||!CRE3D.urgent||!G||V.banc)return;const ids=[];const p=G.joueurs[G.courant];if(!p||!p.humain)return;
 for(const h of herosDe(p.id))for(const s of h.armee||[])if(s&&s.c)ids.push(s.c);
 if(dest!=null){const o=G.occ[dest]&&G.oi[G.occ[dest]];if(o&&o.t==='monstre')ids.push(o.cre);const hid=G.hpos[dest];if(hid){const h=heroPar(hid);if(h)for(const s of h.armee||[])if(s&&s.c)ids.push(s.c);}const z=G.zoc&&G.zoc[dest]&&G.oi[G.zoc[dest]];if(z&&z.t==='monstre')ids.push(z.cre);}
 CRE3D.urgent(ids);}catch(e){}}
// 03/12 : nuanceurs du combat et de la ville compilés d'avance, une fois la carte chargée et au repos (le premier combat et la
// première ville figeaient l'écran ≈ 0,4 s de plus le temps de compiler, mesuré sur le Mac de Victor)
// 03/12 : les modèles 3D des gardes se chargent quand la carte est au repos (pas pendant un déplacement ou un défilement)
window.CRE3D_PAUSE=()=>typeof ECRAN!=='undefined'&&ECRAN==='aventure'&&!V.banc&&(!!V.anim||performance.now()-(V.activite||0)<1500);
function prechauffer3D(){let n=0;const essai=()=>{try{if(!G||!R3.ok||!V.m3||!R3.prechauffer||R3._preFait||V.banc)return;
  if(ECRAN==='aventure'&&R3.pret()&&!V.occupe){R3.prechauffer(villesDe(G.courant)[0]);return;}}catch(e){console.warn(e);return;}if(++n<240)setTimeout(essai,500);};setTimeout(essai,1500);}
function continuer(){let s=null;try{s=localStorage.getItem(CLE_SAUVE);}catch(e){}
 const charger=txt=>{ecran('generation');roseVents();$('genMsg').textContent='Retour sur vos terres…';setTimeout(()=>{try{deserialiser(txt);initRendu();entrerAventure();debutTour(false);}catch(e){console.error(e);alerte('Sauvegarde illisible',String(e));ecran('accueil');}},50);};
 if(V.nuageMeta){const m=V.nuageMeta;fenetre('<h2>Deux sauvegardes</h2><p>Une partie plus récente a été trouvée sur un autre appareil. Laquelle reprendre ?</p>',[{t:'☁ Celle de l’autre appareil',or:true},{t:'Celle de cet appareil',off:!s}]).then(async k=>{if(k===0){const txt=await NUAGE.full(m);if(txt)charger(txt);else alerte('Échec','Impossible de lire la sauvegarde en ligne.');}else charger(s);});return;}
 if(s)charger(s);}
function sauver(){if(TEST||!G||G.fini)return;try{const s=serialiser();localStorage.setItem(CLE_SAUVE,s);localStorage.setItem(CLE_SAUVE+'-t',String(Date.now()));if(window.NUAGE)NUAGE.push();}catch(e){console.warn('sauvegarde',e);}}

// ---------- tours ----------
async function debutTour(premier){if(!G)return;/* 01/12 (singe) : partie quittée vers l'accueil pendant le tour de l'ordinateur */const p=G.joueurs[G.courant];V.chemin=null;bandeau(null);urgent3D();
 if(G.fini)return finPartie();
 if(p.humain){V.occupe=false;V.rapide=false;
  const humains=G.joueurs.filter(q=>q.humain&&!q.elim).length;V.fogDirty=true;V.miniDirty=true;
  if(humains>1){$('carte').style.visibility='hidden';await fenetre(`<h2>Au tour de ${p.nom}</h2><p>Passez l’appareil au joueur ${p.nom}.</p>`,[{t:'Je suis prêt',or:true}]);$('carte').style.visibility='';}
  const hs=herosDe(p.id);if(hs.length){V.sel={t:'heros',id:hs[0].id};centrer(hs[0].x,hs[0].y);}else{const v=villesDe(p.id)[0];if(v){V.sel={t:'ville',id:v.id};centrer(v.x,v.y);}}
  majUI();if(!premier||G.jour>1)sauver();
  if(premier&&!TEST){let vu=false;try{vu=localStorage.getItem('bs-tuto')==='1';}catch(e){}if(!vu){try{localStorage.setItem('bs-tuto','1');}catch(e){}
   setTimeout(()=>fenetre(`<h2>Premiers pas</h2><p>🐎 <b>Déplacer le héros :</b> touchez une case pour tracer le chemin (flèches vertes : aujourd’hui), touchez-la encore pour partir.</p><p>🏰 <b>Votre ville :</b> touchez-la (ou 🏰) pour construire un bâtiment par jour et recruter des créatures.</p><p>💰 <b>Ressources :</b> ramassez les tas, capturez les mines (drapeau) ; méfiez-vous des créatures qui gardent trésors et passages (appui long pour juger de leur force).</p><p>⌛ <b>Fin du tour</b> quand vos héros ont fini de bouger. Chaque lundi, les créatures se multiplient.</p><p style="font-size:13px">Aide complète : menu ☰ → 📖.</p>`,[{t:'C’est parti !',or:true}]),600);}}
  if((G.jour-1)%7===0&&G.jour>1&&G.courant===G.joueurs.findIndex(q=>q.humain&&!q.elim)){SON.jour();const sm=G.semaine?CRE[G.semaine.cre]:null;annonceSemaine(Math.floor((G.jour-1)/7)+1,sm,G.semaine);}
  else bandeau(dateTxt(),1800);
  majAlerte();approches(p);
  return;}
 // ordinateur
 V.occupe=true;bandeau(`Tour de <span style="color:${COULEURS[p.coul].c}">${p.nom}</span>…`);majUI();
 await new Promise(r=>setTimeout(r,30));if(!G)return;/* testeur 01/12 : partie quittée pendant le délai */
 const G0=G;try{await tourIA(G.courant);}catch(e){if(G===G0){console.error(e);TK&&TK.erreurs.push('IA: '+e);}}
 if(!G||G!==G0)return;if(G.fini)return finPartie();finTour();}
// ---------- le royaume prévient (alerte persistante + héros ennemis qui approchent) ----------
function majAlerte(){const e=$('alerte');if(!e)return;const av=$('aventure');const cache=()=>{e.style.display='none';e.innerHTML='';av&&av.classList.remove('avec-alerte');};
 if(!G||G.fini||ECRAN!=='aventure')return cache();const p=G.joueurs[vueJoueur()];if(!p||!p.humain||p.elim)return cache();
 const vs=villesDe(p.id);let txt='',act=null;
 if(!vs.length){const n=Math.max(1,7-(p.sansVille||0));txt=`⚠ Plus aucune ville : <b>${n} jour${n>1?'s':''} avant la chute</b>. Reprenez une ville !`;}
 else if(!herosDe(p.id).length){const v=vs.find(v=>v.bat.taverne);const n=(p.taverne||[]).filter(Boolean).length;
  if(v&&n){txt=`⚠ Aucun héros : la taverne de ${esc(v.nom)} en propose ${n} (2 500 or${p.res.or<2500?' — il vous en manque '+(2500-p.res.or).toLocaleString('fr-FR'):''})`;act=v;}
  else if(v)txt=`⚠ Aucun héros : la taverne de ${esc(v.nom)} n’en propose plus avant lundi`;
  else txt='⚠ Aucun héros : construisez une taverne pour en engager';}
 if(!txt)return cache();
 const cle=p.id+':'+txt+(act?act.id:'');if(e._cle!==cle||e.style.display==='none'){e._cle=cle;e.innerHTML=`<span>${txt}</span>`+(act?'<button class="btn petit or" id="alerteGo">🍺 Taverne</button>':'');
  if(act)$('alerteGo').onclick=()=>{if(V.occupe||G.courant!==p.id)return;ouvrirVille(act);fenTaverne();};}
 e.style.display='flex';av&&av.classList.add('avec-alerte');av&&av.style.setProperty('--hAlerte',e.offsetHeight+'px');}
function approches(p){const vs=villesDe(p.id);if(!vs.length)return;const sem=Math.floor((G.jour-1)/7);V.approche=V.approche||{};const msgs=[];
 for(const h of G.heros){if(h.j===p.id||h.j<0||!G.joueurs[h.j]||G.joueurs[h.j].elim)continue;if(!p.vu||!p.vu[idx(h.x,h.y)])continue;
  let v=null,dm=99;for(const w of vs){const d=Math.max(Math.abs(w.x-h.x),Math.abs(w.y-h.y));if(d<dm){dm=d;v=w;}}if(!v||dm>8)continue;
  const k=G.graine+':'+p.id+':'+h.id+':'+sem;if(V.approche[k])continue;V.approche[k]=1;const q=G.joueurs[h.j];
  msgs.push(`⚔ Un héros <span style="color:${COULEURS[q.coul].c}">${FAC[q.fac].adj}</span> approche de ${esc(v.nom)} !`);}
 if(msgs.length){V.approcheMsg=msgs;setTimeout(()=>{SON.clic&&SON.clic();toast(msgs.slice(0,2).join('<br>')+(msgs.length>2?`<br>et ${msgs.length-2} autre(s)…`:''),5000);},1900);}}
function finTour(){if(V.occupe&&G.joueurs[G.courant].humain)return;V.chemin=null;const avant=G.jour;finTourJoueur();if(G.jour!==avant)V.nouveauJour=true;V.fogDirty=true;V.miniDirty=true;setTimeout(()=>debutTour(false),20);}
/* 03/12 : chronique de fin de partie (affichage seul, rien d'enregistré dans la partie) : royaumes à la fin, grands moments du journal, record de jours par carte (localStorage à part, jamais en mode test) */
function chronique(gagne){try{const fo=n=>n>=1e6?(n/1e6).toFixed(1)+' M':n>=1e3?Math.round(n/1e3)+' k':String(Math.round(n));
 const L=G.joueurs.map(p=>{const hs=herosDe(p.id),vs=villesDe(p.id);let f=0;for(const h of hs)f+=forceArmee(h.armee,h);for(const v of vs)f+=forceArmee(v.garn||[]);return `<tr style="${p.elim?'opacity:.5':''}"><td><span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${COULEURS[p.coul].f};margin-right:6px"></span>${esc(p.nom)}${p.humain?' (vous)':''}</td><td>${FAC[p.fac]?FAC[p.fac].nom:p.fac}</td><td style="text-align:center">${vs.length}</td><td style="text-align:center">${hs.length}</td><td style="text-align:right">${p.elim?'éliminé':fo(f)}</td></tr>`;}).join('');
 const mom=G.log.filter(e=>/s’empare|éliminé|vaincu|perdu sa dernière|Graal/.test(e.t)).slice(-6).map(e=>`<li><span style="opacity:.6">j. ${e.j}</span> ${esc(e.t)}</li>`).join('');
 let rec='';if(gagne&&!TEST){const cle='bannieres-records';let R0={};try{R0=JSON.parse(localStorage.getItem(cle)||'{}')||{};}catch(e){}const k=[G.graine,G.carte.N,G.joueurs.length,G.opts&&G.opts.difficulte,G.opts&&G.opts.eau,G.opts&&G.opts.monstres].join('-');const av=R0[k];if(!av||G.jour<av){R0[k]=G.jour;try{localStorage.setItem(cle,JSON.stringify(R0));}catch(e){}}
  rec=`<p style="font-size:13px">${!av?`Victoire en ${G.jour} jours : premier record sur cette carte.`:G.jour<av?`<b>Nouveau record</b> : ${G.jour} jours (ancien : ${av}).`:`Victoire en ${G.jour} jours · record sur cette carte : ${av} jours.`}</p>`;}
 return `${rec}<table style="width:100%;font-size:13px;border-collapse:collapse;margin:6px 0"><tr style="opacity:.7"><td>Royaume</td><td>Faction</td><td style="text-align:center">Villes</td><td style="text-align:center">Héros</td><td style="text-align:right">Forces</td></tr>${L}</table>${mom?`<p style="font-size:13px;margin:6px 0 2px">Grands moments</p><ul style="font-size:12.5px;margin:0;padding-left:18px;text-align:left">${mom}</ul>`:''}`;}catch(e){console.warn('chronique',e);return '';}}
async function finPartie(){if(V.finEnCours)return;V.finEnCours=true;try{await finPartie0();}finally{V.finEnCours=false;}}
async function finPartie0(){V.occupe=true;bandeau(null);const g=G.fini;let rejouer=false;const opts0=G.opts?JSON.parse(JSON.stringify(G.opts)):null;if(opts0)opts0.graine=G.graine;const p=G.joueurs[g.gagnant];const gagne=p&&p.humain&&!g.defaite;try{localStorage.removeItem(CLE_SAUVE);}catch(e){}
 gagne?SON.fanfare():SON.defaite();
 await fenetre(`<canvas class="embleme" width="300" height="120"></canvas><h2>${gagne?'Victoire !':'Défaite…'}</h2><p>${gagne?(g.graal?`La merveille du Graal s’élève dans votre royaume : ${p.nom} entre dans la légende (${dateTxt().toLowerCase()}).`:`Toutes les bannières rivales sont tombées. ${p.nom} règne sur ces terres depuis ${dateTxt().toLowerCase()}.`):(g.graal?`${p.nom} a bâti la merveille du Graal avant vous.`:`${p?p.nom:'Un rival'} l’emporte. Vos héros ne sont plus que des légendes.`)}</p>${p&&typeof epilogue==='function'&&epilogue(p.fac)?`<p class="lore" style="font-style:italic;opacity:.85">${epilogue(p.fac)}</p>`:''}<p style="font-size:13px">Combats livrés : ${G.stats.combats} · Graine de la carte : ${G.graine}</p>${chronique(gagne)}`,[{t:'Rejouer cette carte',f:()=>{rejouer=true;}},{t:'Retour à l’accueil',or:true}],{init:f=>{const e=f.querySelector('canvas.embleme');if(e)try{e.getContext('2d').drawImage(emblemeCombat(gagne,false),0,0);}catch(x){}}});
 G=null;ecran('accueil');majAccueil();if(rejouer&&opts0)demarrer(opts0);}

// ---------- panneau d'aventure ----------
function majUI(){if(!G||ECRAN!=='aventure')return;const j=vueJoueur();const p=G.joueurs[j];
 $('barreRes').innerHTML=RES.map(r=>`<span class="r" title="${RES_NOM[r]}">${imgRes(r,20)}${p.res[r]}</span>`).join('')+`<span class="date" title="${dateTxt()}"><span class="dl">${dateTxt()}</span><span class="dc">${dateCourt()}</span></span>`;peindreCanvasRes($('barreRes'));{/* 02/01 (graphiste : passage au jour suivant sans aucun signe) : la date s'illumine un instant (animation reprise là où elle en est si la barre est redessinée) ; ?m3d=jd = sans */const d=G.jour,t=performance.now();if(V.jourVu!=null&&V.jourVu!==d)V.jourT=t;V.jourVu=d;const el=$('barreRes').querySelector('.date');if(el&&V.jourT&&t-V.jourT<1100&&el.animate&&!/[?&]m3d=jd\b/.test(location.search)&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)){try{el.animate([{color:'#fff2c4',textShadow:'0 0 10px rgba(255,200,110,.9)'},{color:'#f6d77a',textShadow:'0 0 0 rgba(0,0,0,0)'}],{duration:1100,delay:-(t-V.jourT),easing:'ease-out'});}catch(e){}}}
 const hs=herosDe(j),vs=villesDe(j);
 $('listeHeros').innerHTML=hs.map(h=>`<div class="it ${V.sel&&V.sel.t==='heros'&&V.sel.id===h.id?'sel':''}" data-h="${h.id}"><canvas width="64" height="64" data-por="${h.id}"></canvas><div class="mp"><i style="height:${Math.min(100,h.mp/mvtMax(h)*100)}%"></i></div><div class="mana"><i style="height:${Math.min(100,h.mana/Math.max(1,manaMax(h))*100)}%"></i></div></div>`).join('')+'<div class="it vide"></div>'.repeat(Math.max(0,3-hs.length));
 $('listeVilles').innerHTML=vs.map(v=>`<div class="it ${V.sel&&V.sel.t==='ville'&&V.sel.id===v.id?'sel':''}" data-v="${v.id}"><canvas width="96" height="64" data-vil="${v.fac}"></canvas><div class="nom">${esc(v.nom)}${v.construit?'':'<svg class="ico pi"><use href="#i-hammer"/></svg>'}</div></div>`).join('')+'<div class="it vide"></div>'.repeat(Math.max(0,3-vs.length));
 peindreCanvasRes($('listeHeros'));for(const c of $('listeVilles').querySelectorAll('canvas[data-vil]')){const s=spriteVille(c.dataset.vil);const cx=c.getContext('2d');cx.filter='saturate(.45) brightness(.92) sepia(.15)';/* 17/12 (harmonie) : vignette de ville moins « dessin animé » */cx.drawImage(s,0,s.height*.1,s.width,s.height*.75,0,0,96,64);cx.filter='none';}
 $('listeHeros').querySelectorAll('[data-h]').forEach(e=>e.onclick=()=>{const h=heroPar(+e.dataset.h);if(V.sel&&V.sel.t==='heros'&&V.sel.id===h.id)ouvrirFiche(h);else{V.sel={t:'heros',id:h.id};V.chemin=null;centrer(h.x,h.y);majUI();}});
 $('listeVilles').querySelectorAll('[data-v]').forEach(e=>e.onclick=()=>{const v=G.oi[+e.dataset.v];if(V.sel&&V.sel.t==='ville'&&V.sel.id===v.id&&!V.occupe)ouvrirVille(v);else{V.sel={t:'ville',id:v.id};centrer(v.x,v.y);majUI();}});
 // fiche sélection
 const f=$('ficheSel');const h=V.sel&&V.sel.t==='heros'?heroPar(V.sel.id):null;const v=V.sel&&V.sel.t==='ville'?G.oi[V.sel.id]:null;
 if(h&&h.j===j){/* 02/12 (graphiste) : fiche du héros sélectionné avec portrait et jauges de mouvement et de mana */f.innerHTML=`<div class="fs-tete"><canvas class="fs-por" width="128" height="128" data-por="${h.id}"></canvas><div class="fs-info"><div class="ligne"><b>${esc(h.nom)}</b><span>niv. ${h.niv}</span></div><div class="jauge mv" title="Mouvement ${h.mp}/${mvtMax(h)}"><i style="width:${Math.min(100,h.mp/mvtMax(h)*100).toFixed(0)}%"></i></div><div class="jauge mn" title="Mana ${h.mana}/${manaMax(h)}"><i style="width:${Math.min(100,h.mana/Math.max(1,manaMax(h))*100).toFixed(0)}%"></i></div></div></div><div class="ligne"><span title="Mouvement"><svg class="ico pi" aria-label="Mouvement"><title>Mouvement</title><use href="#i-footprints"/></svg>${h.mp}/${mvtMax(h)}</span><span title="Mana"><svg class="ico pi" aria-label="Mana"><title>Mana</title><use href="#i-flame"/></svg>${h.mana}/${manaMax(h)}</span><span title="Attaque"><svg class="ico pi" aria-label="Attaque"><title>Attaque</title><use href="#i-sword"/></svg>${statH(h,'att')} <svg class="ico pi" aria-label="Défense"><title>Défense</title><use href="#i-shield"/></svg>${statH(h,'def')}</span></div>`+miniArmee(h.armee);}
 else if(v){f.innerHTML=`<div class="fs-tete"><canvas class="fs-vil" width="192" height="128" data-vil="${v.fac}"></canvas><div class="fs-info"><div class="ligne"><b>${esc(v.nom)}</b></div><div class="ligne"><span>${esc(FAC[v.fac].nom)}</span><span>+${revenuVille(v)} or</span></div></div></div>`+miniArmee(v.garn);for(const c of f.querySelectorAll('canvas[data-vil]')){const sv=spriteVille(c.dataset.vil);c.getContext('2d').drawImage(sv,0,sv.height*.1,sv.width,sv.height*.75,0,0,192,128);}}/* 02/12 (testeur) : fiche de ville illustrée comme celle du héros */
 else f.innerHTML=`<div style="opacity:.7">${p.nom} — ${FAC[p.fac].nom}</div>`;
 peindreCanvasRes(f);
 const mon=G.joueurs[G.courant].humain&&!V.occupe;for(const id of ['bHeroSuiv','bFiche','bVille','bBouger','bFinTour'])$(id).disabled=!mon;$('bBouger').disabled=!mon||!V.chemin;majAlerte();}
function miniArmee(a){return'<div class="mini-armee">'+a.map(s=>`<div class="s ${s?'':'vide'}">${s?`<canvas width="48" height="48" data-cre="${s.c}"></canvas><b>${s.n}</b>`:''}</div>`).join('')+'</div>';}

// ---------- tapotements sur la carte ----------
async function toucher(i){if(i<0||!G||V.occupe)return;const p=G.joueurs[G.courant];if(!p.humain)return;bulle(null);
 const [x,y]=xy(i);const hid=G.hpos[i];const o=G.occ[i]&&G.oi[G.occ[i]];const hs=V.sel&&V.sel.t==='heros'?heroPar(V.sel.id):null;
 // ville du joueur (n'importe quelle case de son emprise)
 let ville=null;for(const v of G.objs)if(v.t==='ville'&&Math.abs(v.x-x)<=1&&(y===v.y||y===v.y-1))ville=v;
 if(hid){const h=heroPar(hid);if(h.j===p.id&&(!hs||hs.id===h.id||!V.chemin||V.chemin.dest!==i)){if(hs&&hs.id===h.id){if(ville&&ville.prop===p.id)return ouvrirVille(ville);return ouvrirFiche(h);}V.sel={t:'heros',id:h.id};V.chemin=null;majUI();SON.clic();return;}}
 if(ville&&ville.prop===p.id&&(!hs||(hs.x===ville.x&&hs.y===ville.y)||(V.sel&&V.sel.t==='ville'))){if(V.sel&&V.sel.t==='ville'&&V.sel.id===ville.id||hs)return ouvrirVille(ville);V.sel={t:'ville',id:ville.id};V.chemin=null;majUI();SON.clic();return;}
 if(!hs){const d=descCase(i);const [ex,ey]=posEcran(x,y);bulle(d,ex,ey,2200);return;}
 const dest=ville&&!(x===ville.x&&y===ville.y)?idx(ville.x,ville.y):i;
 if(V.chemin&&V.chemin.dest===dest&&V.chemin.h===hs.id)return avancer();
 const ch=chemin(hs,dest);if(!ch){const [ex,ey]=posEcran(x,y);bulle(G.joueurs[p.id].vu[i]?'Inaccessible':'Terres inexplorées',ex,ey,1200);V.chemin=null;majUI();return;}
 V.chemin=Object.assign(ch,{h:hs.id,dest});SON.clic();majUI();urgent3D(dest);
 if(o||hid){const [ex,ey]=posEcran(x,y);bulle(descCase(dest)+'<br><small>Touchez encore pour y aller</small>',ex,ey,2000);}}
async function avancer(){const c=V.chemin;if(!c||V.occupe)return;const h=heroPar(c.h);if(!h)return;if(h.mp<=0){toast('Ce héros n’a plus de mouvement aujourd’hui.');return;}
 V.occupe=true;majUI();bulle(null);try{await deplacer(h,c.ch);}catch(e){console.error(e);TK&&TK.erreurs.push(String(e));}
 V.occupe=false;const h2=heroPar(c.h);V.chemin=null;if(h2&&idx(h2.x,h2.y)!==c.dest){const ch=chemin(h2,c.dest);if(ch)V.chemin=Object.assign(ch,{h:h2.id,dest:c.dest});}
 if(!h2&&V.sel&&V.sel.id===c.h){const hs=herosDe(G.courant);V.sel=hs.length?{t:'heros',id:hs[0].id}:null;}
 V.fogDirty=true;V.miniDirty=true;majUI();if(G.fini)finPartie();}
function heroSuivant(){const hs=herosDe(G.courant);if(!hs.length)return;let k=hs.findIndex(h=>V.sel&&V.sel.t==='heros'&&h.id===V.sel.id);for(let t=1;t<=hs.length;t++){const h=hs[(k+t)%hs.length];if(h.mp>0||t===hs.length){V.sel={t:'heros',id:h.id};V.chemin=null;centrer(h.x,h.y);majUI();return;}}}

// ---------- fiche du héros ----------
function ouvrirFiche(h){V.porTmp=h;const st=['att','def','pou','con'];
 const html=`<h2>${esc(h.nom)}</h2><div style="display:flex;gap:12px;align-items:flex-start"><canvas width="128" height="128" data-por="${h.id}" class="portrait-fiche" style="width:104px;height:104px;border:2px solid #b08a40;border-radius:4px;box-shadow:0 2px 6px rgba(0,0,0,.45)"></canvas>
 <div style="flex:1"><b>${CLASSES[h.classe].nom}</b> ${FAC[h.fac].adj}, niveau ${h.niv}<br>Expérience : ${h.xp} / ${xpPourNiveau(h.niv+1)}<span class="barre-xp"><i style="width:${Math.max(0,Math.min(100,(h.xp-xpPourNiveau(h.niv))/Math.max(1,xpPourNiveau(h.niv+1)-xpPourNiveau(h.niv))*100)).toFixed(0)}%"></i></span><br>Mana : ${h.mana}/${manaMax(h)} · Mouvement : ${h.mp}/${mvtMax(h)}<br>Moral ${moralH(h)>=0?'+':''}${moralH(h)} · Chance ${chanceH(h)>=0?'+':''}${chanceH(h)}${typeof loreHeros==='function'&&loreHeros(h.nom)?`<i class="lore">${loreHeros(h.nom)}</i>`:''}</div></div>
 <table class="stats" style="margin-top:8px"><tr>${st.map((k,i)=>`<td style="text-align:center"><svg class="ico" style="width:26px;height:26px;color:${['#8a2a1a','#2a4a8a','#a85a10','#2a6a3a'][i]}"><use href="#${['i-sword','i-shield','i-flame','i-book-open'][i]}"/></svg><br><small>${STAT_NOM[i]}</small><br><b style="font-size:18px">${statH(h,k)}</b>${bonusArts(h,k)?` <small>(+${bonusArts(h,k)})</small>`:''}</td>`).join('')}</tr></table>
 <p><b>Compétences :</b> ${Object.keys(h.comp).map(c=>`${COMP[c].nom} (${NIV_NOM[h.comp[c]]})`).join(', ')||'aucune'}</p>
 <p><b>Sorts :</b> ${h.sorts.map(s=>`<span class="sort-li"><img src="${typeof iconeSort==='function'?iconeSort(s,48).toDataURL():''}" alt="">${SORTS[s].nom}</span>`).join(' ')||'aucun'}</p>
 <p><b>Artefacts :</b> ${h.arts.map(a=>`${ARTS[a].nom} <small>(${txtBonus(ARTS[a].b)})</small>`).join(', ')||'aucun'}</p>
 <div id="edArm"></div>`;
 const sa=sortsAventure(h);const monTour=h.j===G.courant&&G.joueurs[h.j].humain&&!V.occupe;
 const btCreuser={t:'<svg class="ico pt"><use href="#i-pickaxe"/></svg>Creuser ici',petit:1,off:!monTour||h.mp<mvtMax(h)*.99,f:()=>{const r=creuser(h);toast(r.msg,3500);if(r.graal){SON.fanfare();}majUI();}};
 const bts=sa.map(s=>({t:`✨ ${SORTS[s].nom} (${SORTS[s].mana})`,petit:1,off:!monTour||h.mana<SORTS[s].mana,f:()=>{const r=lancerAventure(h,s);SON.sort();toast(r.msg,3000);if(r.ok){V.fogDirty=true;V.miniDirty=true;V.chemin=null;centrer(h.x,h.y);majUI();}}}));
 return fenetre(html,bts.concat([btCreuser,{t:'Fermer',or:true}]),{init:f=>{editeurArmees(f.querySelector('#edArm'),[{titre:'Armée',armee:h.armee,heros:h}]);}}).then(()=>majUI());}

// ---------- éditeur d'armées (fiches, échanges, villes) ----------
function blasonVille(g,v,S){const F=FAC[v.fac].coul;const gr=g.createLinearGradient(0,0,0,S);gr.addColorStop(0,'#3a2412');gr.addColorStop(1,'#1a0e06');g.fillStyle=gr;g.fillRect(0,0,S,S);
 g.save();g.translate(S/2,S*.52);g.beginPath();g.moveTo(-S*.32,-S*.36);g.lineTo(S*.32,-S*.36);g.lineTo(S*.32,0);g.quadraticCurveTo(S*.3,S*.3,0,S*.4);g.quadraticCurveTo(-S*.3,S*.3,-S*.32,0);g.closePath();
 const b=g.createLinearGradient(0,-S*.36,0,S*.4);b.addColorStop(0,F.drap);b.addColorStop(1,'#101010');g.fillStyle=b;g.fill();g.lineWidth=S*.04;g.strokeStyle='#d8b060';g.stroke();
 g.fillStyle='#f0d890';g.font=`bold ${S*.34}px Alegreya,Georgia,serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(FAC[v.fac].nom[0],0,S*.02);g.restore();}
function editeurArmees(el,listes,onChange){let sel=null;
 const rendre=()=>{el.innerHTML=listes.map((l,li)=>`<div class="arm-ligne" style="margin:4px 0"><div class="arm-tit" style="color:#5a3a10">${esc(l.titre)}</div>${l.heros||l.ville?`<canvas class="arm-port" width="128" height="128" data-port="${li}"></canvas>`:''}<div class="slots">${l.armee.map((s,k)=>`<div class="slot ${sel&&sel.l===li&&sel.k===k?'sel':''} ${s?'':'vide'}" data-l="${li}" data-k="${k}">${s?`<canvas width="72" height="72" data-cre="${s.c}"></canvas><b>${s.n}</b>`:''}</div>`).join('')}</div></div>`).join('')
  +`<div class="btns" style="margin-top:4px"><button class="btn petit" id="edDiv" ${sel?'':'disabled'}><svg class="ico pt"><use href="#i-scissors"/></svg>Diviser</button><button class="btn petit" id="edInfo" ${sel?'':'disabled'}><svg class="ico pt"><use href="#i-info"/></svg>Détails</button><button class="btn petit" id="edRenv" ${sel?'':'disabled'}><svg class="ico pt"><use href="#i-x"/></svg>Renvoyer</button></div>`;
  peindreCanvasRes(el);
  el.querySelectorAll('canvas[data-port]').forEach(c=>{const l=listes[+c.dataset.port];const g=c.getContext('2d');try{if(l.heros)g.drawImage(portrait(l.heros,128),0,0,128,128);else if(l.ville)blasonVille(g,l.ville,128);}catch(e){}});/* 23/11 : portrait du héros et blason de la ville devant les rangées, comme dans Heroes */
  el.querySelectorAll('.slot').forEach(d=>d.onclick=()=>tap(+d.dataset.l,+d.dataset.k));
  const bd=el.querySelector('#edDiv'),bi=el.querySelector('#edInfo'),br=el.querySelector('#edRenv');
  if(bi)bi.onclick=()=>{if(sel){const s=listes[sel.l].armee[sel.k];if(s)ficheCreature(s.c,s.n);}};
  if(br)br.onclick=async()=>{if(!sel)return;const l=listes[sel.l];if(l.heros&&nbPiles(l.armee)<=1){toast('Un héros doit garder au moins une troupe.');return;}const s=l.armee[sel.k];const ok=await fenetre(`<h2>Renvoyer ?</h2><p>Renvoyer ${s.n} ${CRE[s.c].pl.toLowerCase()} ?</p>`,[{t:'Renvoyer',or:true},{t:'Annuler'}]);if(ok===0){l.armee[sel.k]=null;sel=null;rendre();onChange&&onChange();}};
  if(bd)bd.onclick=async()=>{if(!sel)return;const l=listes[sel.l];const s=l.armee[sel.k];if(!s||s.n<2)return;let cible=null;for(let li=0;li<listes.length&&!cible;li++){const k=listes[li].armee.findIndex(x=>!x);if(k>=0&&(li===sel.l||listes.length>1))cible={l:li,k};}
   if(!cible){toast('Aucun emplacement libre.');return;}const n=await choisirNombre('Diviser la troupe',`Combien de ${CRE[s.c].pl.toLowerCase()} déplacer${cible.l!==sel.l?' vers '+esc(listes[cible.l].titre):''} ?`,Math.floor(s.n/2),s.n-1,s.c);
   if(n>0&&n<s.n){s.n-=n;listes[cible.l].armee[cible.k]={c:s.c,n};}sel=null;rendre();onChange&&onChange();};};
 const tap=(li,k)=>{SON.clic();const A=listes[li].armee;if(!sel){if(A[k])sel={l:li,k};rendre();return;}
  if(sel.l===li&&sel.k===k){const s=A[k];sel=null;rendre();if(s)ficheCreature(s.c,s.n);return;}
  const S=listes[sel.l],src=S.armee[sel.k],dst=A[k];
  if(!dst){if(S.heros&&li!==sel.l&&nbPiles(S.armee)<=1){toast('Un héros doit garder au moins une troupe.');sel=null;rendre();return;}A[k]=src;S.armee[sel.k]=null;}
  else if(dst.c===src.c){if(S.heros&&li!==sel.l&&nbPiles(S.armee)<=1){toast('Un héros doit garder au moins une troupe.');sel=null;rendre();return;}dst.n+=src.n;S.armee[sel.k]=null;}
  else{A[k]=src;S.armee[sel.k]=dst;}
  sel=null;rendre();onChange&&onChange();};
 rendre();}
function ficheCreature(c,n){const C=CRE[c];return fenetre(`<h2>${n?n+' ':''}${n>1?C.pl:C.nom}</h2>${typeof loreCre==='function'&&loreCre(c)?`<i class="lore" style="text-align:center;margin:-4px 0 6px">${loreCre(c)}</i>`:''}<div class="fiche-cre"><canvas width="120" height="120" data-cre="${c}"></canvas><table class="stats">
 <tr><td>Attaque</td><td><b>${C.att}</b></td></tr><tr><td>Défense</td><td><b>${C.def}</b></td></tr><tr><td>Dégâts</td><td><b>${C.dmin}${C.dmax!==C.dmin?'–'+C.dmax:''}</b></td></tr><tr><td>Points de vie</td><td><b>${C.pv}</b></td></tr>
 <tr><td>Vitesse</td><td><b>${C.vit}</b>${C.vol?' (vole)':''}</td></tr>${C.tirs?`<tr><td>Tirs</td><td><b>${C.tirs}</b></td></tr>`:''}<tr><td>Croissance</td><td>${C.cr}/semaine</td></tr><tr><td>Coût</td><td>${txtCout(C.cout)}</td></tr></table></div>
 ${C.sp.length?'<p>'+C.sp.map(s=>'• '+CAP_NOM[s]).join('<br>')+'</p>':''}<p style="font-size:12px">${C.fac==='neutre'?'Créature neutre':FAC[C.fac].nom}, niveau ${C.niv}</p>`,[{t:'Fermer',or:true}]);}
function choisirNombre(titre,txt,defaut,max,cre){return new Promise(res=>{let n=Math.min(defaut,max);
 fenetre(`<h2>${titre}</h2>${cre?`<div style="text-align:center"><canvas width="96" height="96" data-cre="${cre}"></canvas></div>`:''}<p>${txt}</p><input type="range" min="0" max="${max}" value="${n}" id="nbR"><p style="text-align:center;font-size:20px"><b id="nbV">${n}</b> / ${max}</p>`,
  [{t:'Max',petit:1,f:()=>{n=max;$('nbR').value=max;$('nbV').textContent=max;return false;}},{t:'Valider',or:true,f:()=>{res(n);}},{t:'Annuler',f:()=>{res(0);}}],{init:f=>{const r=f.querySelector('#nbR');r.oninput=()=>{n=+r.value;f.querySelector('#nbV').textContent=n;};}});});}
async function fenetreEchange(a,b){V.porTmp=a;await fenetre(`<h2>Rencontre : ${esc(a.nom)} et ${esc(b.nom)}</h2><p style="font-size:13px">Touchez une troupe puis un emplacement pour la déplacer, l’échanger ou la fusionner.</p><div id="edArm"></div>`,[{t:'Terminer',or:true}],{init:f=>editeurArmees(f.querySelector('#edArm'),[{titre:a.nom,armee:a.armee,heros:a},{titre:b.nom,armee:b.armee,heros:b}])});majUI();}

// ---------- menu ----------
async function menu(){if(!G)return;const e=SON.etat();const nb=window.NUAGE?(NUAGE.ok?'active':NUAGE.err?'refusée ('+esc(NUAGE.err)+')':'en attente'):'—';
 const it=[{id:'sauver',t:'<svg class="ico pi"><use href="#i-save"/></svg>Sauvegarder'},{id:'son',t:e.actif?'<svg class="ico pi"><use href="#i-volume"/></svg>Sons : oui':'<svg class="ico pi"><use href="#i-volume-x"/></svg>Sons : non'},{id:'musique',t:'<svg class="ico pi"><use href="#i-music"/></svg>Musique : '+(e.musique?'oui':'non')},{id:'journal',t:'<svg class="ico pi"><use href="#i-scroll"/></svg>Journal'},{id:'graal',t:'<svg class="ico pi"><use href="#i-map"/></svg>Carte du Graal'},{id:'rapide',t:(()=>{let a=false;try{a=localStorage.getItem('bs-rapide')==='1';}catch(e){}return '<svg class="ico pi"><use href="#i-zap"/></svg>Combats rapides auto : '+(a?'oui':'non');})()},{id:'vitesse',t:'<svg class="ico pi"><use href="#i-fast-forward"/></svg>Vitesse des animations : '+NOMS_VIT[VITESSE]},{id:'3d',t:R3.ok?'<svg class="ico pi"><use href="#i-box"/></svg>'+(V.m3?'Carte en 3D : oui':'Carte en 3D : non (2D)'):'<svg class="ico pi"><use href="#i-box"/></svg>3D indisponible sur cet appareil',off:!R3.ok},
  ...(R3.ok&&V.m3&&R3.actif?[{id:'qualite',t:'<svg class="ico pi"><use href="#i-sliders"/></svg>Qualité 3D : '+NOMS_Q3D[R3.niveau()]+(R3.auto()?' (auto)':'')}]:[]),
  {id:'aide',t:'<svg class="ico pi"><use href="#i-book-open"/></svg>Aide'},{id:'chron',t:'<svg class="ico pi"><use href="#i-scroll"/></svg>Chroniques'},{id:'bug',t:'<svg class="ico pi"><use href="#i-bug"/></svg>Signaler un problème'},...(TEST?[{id:'banc',t:'<svg class="ico pi"><use href="#i-play"/></svg>Banc de mesure'}]:[]),{id:'quitter',t:'<svg class="ico pi"><use href="#i-house"/></svg>Quitter vers l’accueil'},{id:'reprendre',t:'Reprendre',or:true}];
 const k=await fenetre(`<h2>Menu</h2><p style="font-size:13px;text-align:center">${dateTxt()} · Graine ${G.graine}${TEST?' · 🧪 Mode test':''}<br>${window.CRE3D?(TEST?'Mode test : rien n’est sauvegardé':'💾 Sauvegarde sur ce Mac'):'☁ Sauvegarde en ligne : '+nb}</p>`/* 03/12 : dans l'application Mac il n'y a pas de sauvegarde en ligne (« refusée » inquiétait) */,it);
 const c=it[k]&&it[k].id;
 if(c==='sauver'){sauver();toast(TEST?'Mode test : rien n’est sauvegardé.':'Partie sauvegardée.');}
 else if(c==='son'){SON.basculerSon();menu();}else if(c==='musique'){SON.basculerMusique();menu();}
 else if(c==='rapide'){try{localStorage.setItem('bs-rapide',localStorage.getItem('bs-rapide')==='1'?'0':'1');}catch(e){}menu();}
 else if(c==='vitesse'){changerVitesse();menu();}
 else if(c==='graal')carteGraal();
 else if(c==='journal'){await fenetre('<h2>Journal</h2>'+(G.log.slice(-40).reverse().map(l=>`<p style="font-size:13px">J${l.j} — ${esc(l.t)}</p>`).join('')||'<p>Rien pour l’instant.</p>'),[{t:'Fermer',or:true}]);}
 else if(c==='3d'){basculer3D();}
 else if(c==='qualite'){if(!R3.auto()&&R3.niveau()===0){R3.autoQualite();toast('Qualité 3D automatique : elle baisse seule si l’appareil peine.',2500);}else{const q=R3.auto()?2:R3.niveau()-1;R3.choisirQualite(q);toast('Qualité 3D : '+NOMS_Q3D[q]+' — '+['image allégée, sans ombres','sans ombres','ombres et image fine'][q],2500);}menu();}
 else if(c==='aide')aide();
 else if(c==='chron')chroniques();
 else if(c==='bug'){toast('Envoi du signalement…');const ok=TK?await TK.signaler():false;toast(ok?'Merci ! Signalement envoyé à Claude.':'Signalement enregistré sur cet appareil ('+(TK?TK.base:'?')+').',3000);}
 else if(c==='banc')banc();
 else if(c==='quitter'){sauver();G=null;ecran('accueil');majAccueil();}}
const NOMS_Q3D=['Économie','Normale','Haute'];
function basculer3D(){V.m3=!V.m3;try{localStorage.setItem('bs-3d',V.m3?'1':'0');}catch(e){}const c=V.ctr;
 if(V.m3){toast('Préparation de la carte en 3D…');R3.init().then(ok=>{if(ok){R3.ouvrir();if(c)R3.centrer(c[0],c[1]);}else{V.m3=false;toast('La 3D n’a pas pu démarrer sur cet appareil.');}});}
 else{R3.fermer();if(c)centrer(c[0],c[1]);}}
function carteGraal(){const j=vueJoueur();const p=G.joueurs[j];const n=(p.obel||[]).length,t=G.carte.nObel||4;
 return fenetre(`<h2>Carte du Graal</h2><p style="text-align:center">${G.graalPris?'Le Graal a déjà été déterré.':`Fragments déchiffrés : <b>${n}/${t}</b>. Visitez les obélisques pour compléter la carte.`}</p><div style="text-align:center"><canvas id="cvGraal" width="280" height="280" style="width:280px;max-width:80vw;border:3px solid #8a6420;border-radius:4px"></canvas></div>`,[{t:'Fermer',or:true}],{init:f=>{
  const c=f.querySelector('#cvGraal'),g=c.getContext('2d');const N=G.carte.N,R0=7;const [gx,gy]=G.carte.graal>=0?xy(G.carte.graal):[N/2,N/2];const x0=Math.max(0,Math.min(N-2*R0-1,gx-R0)),y0=Math.max(0,Math.min(N-2*R0-1,gy-R0));
  g.drawImage(V.sol,x0*PX,y0*PX,(2*R0+1)*PX,(2*R0+1)*PX,0,0,280,280);const k=280/(2*R0+1);
  for(let y=y0;y<=y0+2*R0;y++)for(let x=x0;x<=x0+2*R0;x++){const o=G.carte.obs[y*N+x];if(o===OBS.VEG||o===OBS.ROC){const s=spriteObstacle(o,TER[G.carte.ter[y*N+x]],(x*7+y*13)%9);g.drawImage(s,(x-x0+.5)*k-s.width*k/TS/2,(y-y0+1)*k-s.height*k/TS,s.width*k/TS,s.height*k/TS);}}
  const P=4,vis=Math.floor(P*P*Math.min(1,n/t));const ordre=[...Array(P*P).keys()].sort((a,b)=>((a*7919)%13)-((b*7919)%13));
  {/* 24/11 : carte au trésor — fragments révélés en sépia comme un vieux parchemin, fragments manquants en pièces de puzzle vierges, bord brûlé */const im=g.getImageData(0,0,280,280),d=im.data;for(let k2=0;k2<d.length;k2+=4){const l=d[k2]*.3+d[k2+1]*.59+d[k2+2]*.11;d[k2]=Math.min(255,l*.9+60);d[k2+1]=Math.min(255,l*.78+42);d[k2+2]=Math.min(255,l*.55+22);}g.putImageData(im,0,0);}
  const piece=(px,py)=>{const r=9;g.beginPath();g.moveTo(px,py);g.lineTo(px+28,py);g.arc(px+35,py,r*.8,Math.PI,0,(py/70)%2===1);g.lineTo(px+70,py);g.lineTo(px+70,py+28);g.arc(px+70,py+35,r*.8,-Math.PI/2,Math.PI/2,(px/70)%2===1);g.lineTo(px+70,py+70);g.lineTo(px,py+70);g.closePath();};
  for(let q=vis;q<P*P;q++){const i=ordre[q];const px=(i%P)*70,py=((i/P)|0)*70;piece(px,py);const gr=g.createRadialGradient(px+35,py+30,6,px+35,py+35,60);gr.addColorStop(0,'#efe0b8');gr.addColorStop(1,'#c4a46c');g.fillStyle=gr;g.fill();g.save();g.clip();for(let k2=0;k2<40;k2++){g.fillStyle=`rgba(120,80,30,${.05+((k2*7)%5)/60})`;g.beginPath();g.arc(px+((k2*37)%70),py+((k2*53)%70),1+(k2%3),0,7);g.fill();}g.restore();g.strokeStyle='rgba(90,60,20,.55)';g.lineWidth=1.5;g.stroke();}
  {const vg=g.createRadialGradient(140,140,90,140,140,200);vg.addColorStop(0,'rgba(60,30,8,0)');vg.addColorStop(1,'rgba(60,30,8,.65)');g.fillStyle=vg;g.fillRect(0,0,280,280);}
  if(n>=t&&!G.graalPris){const X=(gx-x0+.5)*k,Y=(gy-y0+.5)*k;g.lineWidth=5;g.strokeStyle='#c8201a';g.beginPath();g.moveTo(X-10,Y-10);g.lineTo(X+10,Y+10);g.moveTo(X+10,Y-10);g.lineTo(X-10,Y+10);g.stroke();}}});}
function aide(){return fenetre(`<h2>Comment jouer</h2>
 <p><b>But :</b> prendre toutes les villes et vaincre tous les héros rivaux. Chaque partie se joue sur une carte <b>générée au hasard</b> (taille, eau, monstres au choix ; la graine permet de rejouer la même carte).</p>
 <p><b>Carte :</b> touchez une case pour tracer le chemin du héros (flèches vertes : atteignable aujourd’hui, rouges : les jours suivants), touchez à nouveau pour partir. Glissez pour déplacer la vue, pincez ou utilisez la molette pour zoomer, appui long ou clic droit pour décrire une case.</p>
 <p><b>Ressources :</b> ramassez les tas, capturez les mines (drapeau), ouvrez les coffres. Les créatures gardent souvent les trésors et les passages entre régions.</p>
 <p><b>Villes :</b> un bâtiment par jour. Les habitations produisent des créatures chaque semaine (lundi). La guilde des mages enseigne des sorts, la taverne propose des héros.</p>
 <p><b>Le Graal :</b> chaque obélisque révèle un fragment de sa carte (menu ☰). Une fois la carte complète, une croix rouge marque l’emplacement : creusez-y (fiche du héros, ⛏) avec un héros qui n’a pas bougé de la journée, puis rapportez le Graal dans une ville pour y bâtir une merveille (+5000 or par jour, créatures +50 %).</p>
 <p><b>Combat :</b> chaque troupe agit à son tour selon sa vitesse. Touchez une case verte pour vous déplacer, un ennemi pour l’attaquer (ou tirer). Votre héros peut lancer un sort par round (📖). ⏳ attendre, 🛡 se défendre, ⚙ combat automatique.</p>
 <p><b>Raccourcis :</b> E fin du tour · H héros suivant · V ville · Espace avancer · Échap menu. En combat : W attendre · D se défendre · S sorts · A automatique · V vitesse (×1, ×2, ×3) · F fuir.</p>`,[{t:'Fermer',or:true}]);}

// ---------- mode test et banc ----------
function modeTest(){TEST=true;TK&&TK.modeTest();demarrer({graine:7,taille:54,eau:1,monstres:1,difficulte:1,joueurs:[{fac:'bastion',humain:true},{fac:'necro',humain:false},{fac:'sylve',humain:false}]});}
async function banc(){if(!TK)return;const h=herosDe(G.courant)[0];const q3=en3D()&&R3.actif;const q0=q3?R3.niveau():null;toast('Banc en cours… (≈'+(q3?45:25)+' s)',3000);V.banc=true;if(q3)R3.figer(true);
 const parQ=q3?[2,1,0].filter(q=>q!==q0).map(q=>({nom:'carte_'+['eco','normale','haute'][q],preparer:async()=>{ecran('aventure');R3.qualite(q);if(h)centrer(h.x,h.y);V.zoom=1;}})):[];
 let res;try{res=await TK.banc([
  {nom:'carte',preparer:async()=>{ecran('aventure');if(h)centrer(h.x,h.y);V.zoom=1;}},...parQ,
  {nom:'carte_dezoom',preparer:async()=>{if(q3)R3.qualite(q0);V.zoom=.6;if(h)centrer(h.x,h.y);}},
  {nom:'combat',preparer:async()=>{V.zoom=1;const m=G.objs.find(o=>o.t==='monstre');const A={heros:h,armee:h.armee.map(s=>s?{c:s.c,n:s.n*3}:null),joueur:h.j},D={heros:null,armee:pileMonstre(m),joueur:-1};combatInteractif(A,D,{terrain:'herbe',banc:true});}},
  {nom:'ville',preparer:async()=>{if(CB)CB.quitter&&CB.quitter();const v=villesDe(G.courant)[0];ouvrirVille(v);}},
 ],5000);}finally{V.banc=false;if(q3){R3.qualite(q0);R3.figer(false);}}
 if(VI)VI.fermer&&VI.fermer();ecran('aventure');
 alerte('Banc terminé',res.res.map(r=>`${r.scene} : ${r.fps} img/s (pire ${r.pire} ms)`).join('<br>')+`<br><small>${res.enregistre?'Envoyé à Claude ✓':'Non envoyé : '+esc(res.base)}</small>`);}

// ---------- boucle et démarrage ----------
function boucle(){try{V.cpt=(V.cpt||0)+1;const repos=performance.now()-(V.activite||0)>4000&&!V.anim&&!V.occupe&&!V.banc;if(ECRAN==='aventure'&&G){if(!repos||V.cpt%2)dessiner();}else if(ECRAN==='accueil'&&(performance.now()-(V.tAcc||0))>100){V.tAcc=performance.now();fondAccueil();}else if(ECRAN==='combat'&&CB)dessinerCombat();else if(ECRAN==='ville'&&VI)dessinerVille();}catch(e){console.error(e);TK&&TK.erreurs.push(String(e).slice(0,200));}requestAnimationFrame(boucle);}
window.addEventListener('resize',()=>{if(G){redim();borner();}if(ECRAN==='combat'&&CB)redimCombat();if(ECRAN==='ville'&&VI)redimVille();});
window.addEventListener('keydown',e=>{V.activite=performance.now();if(e.target.tagName==='INPUT')return;const fh=fenHaut();const m=!!fh;
 if(e.key==='Escape'){if(m){const bs=fh.querySelectorAll('.fen > .btns .btn');const b=[...bs].find(x=>/Fermer|Annuler|Reprendre|Terminer|D’accord/.test(x.textContent))||bs[bs.length-1];if(b)b.click();}else if(ECRAN==='aventure')menu();else if(ECRAN==='ville'&&VI)VI.fermer();return;}
 if(!m&&ECRAN==='combat'&&CB){const k=e.key.toLowerCase();const id={w:'cbAttendre',d:'cbDefendre',s:'cbSort',a:'cbAuto',v:'cbVit',f:'cbFuir'}[k];if(id){const b=$(id);if(b&&!b.disabled){e.preventDefault();b.click();}}return;}
 if(m||ECRAN!=='aventure'||!G||V.occupe)return;const k=e.key.toLowerCase();
 if(k==='e')finTour();else if(k==='h')heroSuivant();else if(k===' '){e.preventDefault();avancer();}else if(k==='v'){const v=V.sel&&V.sel.t==='ville'?G.oi[V.sel.id]:villesDe(G.courant)[0];if(v)ouvrirVille(v);}
 else if(k.startsWith('arrow')&&en3D()){const d=innerHeight*.2;R3.deplacer(k==='arrowleft'?d:k==='arrowright'?-d:0,k==='arrowup'?d:k==='arrowdown'?-d:0);}
 else if(k.startsWith('arrow')){const d=tailleT()*3;if(k==='arrowleft')V.cam.x-=d;if(k==='arrowright')V.cam.x+=d;if(k==='arrowup')V.cam.y-=d;if(k==='arrowdown')V.cam.y+=d;borner();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G&&!TEST&&window.NUAGE)NUAGE.push(true);});
function brancher(){V.mini=$('minicarte');{let dern=-2,pos=null,att=false;addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||ECRAN!=='aventure'||!en3D()||!R3.survol)return;if(e.target&&e.target.id!=='carte3d'&&e.target.id!=='carte'){if(dern!==-1){dern=-1;R3.survol(-1);}return;}pos=[e.clientX,e.clientY];if(att)return;att=true;setTimeout(()=>{att=false;if(!pos)return;const i=R3.caseSous(pos[0],pos[1]);if(i!==dern){dern=i;R3.survol(i);}},90);},{passive:true});}/* survol : au plus ~11 calculs par seconde (relecture) *//* 24/11 : case survolée */for(const ev of ['pointerdown','pointermove','wheel'])addEventListener(ev,()=>{V.activite=performance.now();},{passive:true});
 try{/* 01/01 (graphiste : crédits en pavé de 6 lignes sous la belle image d'accueil) : une ligne courte toujours visible (Poly Haven, Mixamo, Drago CC BY 4.0, Sketchfab, Kenney…), la liste complète se déplie au clic ; ?m3d=kr0 = ancienne */const cr=document.querySelector('#accueil .credits')||document.querySelector('.credits');if(cr&&!/[?&]m3d=kr0(&|$)/.test(location.search)&&!cr.dataset.court){cr.dataset.court=1;const c2=document.createElement('div');c2.className='credits cred-court';c2.setAttribute('role','button');c2.tabIndex=0;c2.textContent='Crédits : Poly Haven (CC0) · personnages Mixamo · dragon « Drago » d’Oscar Creativo (CC BY 4.0) · modèles Sketchfab (auteurs dans la liste) · ambientCG (CC0) · bruitages Kenney (CC0) · icônes Lucide (ISC) · polices SIL OFL — ▸ tous les auteurs';cr.style.display='none';cr.parentNode.insertBefore(c2,cr);const ouvrir=()=>{c2.style.display='none';cr.style.display='';};c2.onclick=ouvrir;c2.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();ouvrir();}};}}catch(e){}$('bNouvelle').onclick=()=>{SON.debloquer();SON.clic();ouvrirConfig();};$('bContinuer').onclick=()=>{SON.debloquer();continuer();};$('bAide').onclick=()=>aide();if($('bChron'))$('bChron').onclick=()=>{SON.debloquer();chroniques();};$('bTest').onclick=()=>{SON.debloquer();modeTest();};
 $('cRetour').onclick=()=>ecran('accueil');$('cAjout').onclick=()=>{if(CFG.joueurs.length<4){CFG.joueurs.push({fac:FACS.find(f=>!CFG.joueurs.some(p=>p.fac===f))||FACS[CFG.joueurs.length%FACS.length],humain:false});majJoueursCfg();}};
 $('cDe').onclick=()=>{$('cGraine').value=Math.floor(Math.random()*999999);};
 $('cGo').onclick=()=>{SON.clic();TEST=false;const gr=parseInt($('cGraine').value);demarrer({graine:isNaN(gr)?Math.floor(Math.random()*999999)+1:gr,taille:CFG.taille,eau:CFG.eau,monstres:CFG.monstres,difficulte:CFG.difficulte,victoire:CFG.victoire,joueurs:CFG.joueurs.map(p=>Object.assign({},p))});};
 $('bHeroSuiv').onclick=()=>heroSuivant();$('bFiche').onclick=()=>{const h=V.sel&&V.sel.t==='heros'?heroPar(V.sel.id):herosDe(G.courant)[0];if(h)ouvrirFiche(h);};
 $('bVille').onclick=()=>{const v=V.sel&&V.sel.t==='ville'?G.oi[V.sel.id]:villesDe(G.courant)[0];if(v)ouvrirVille(v);else toast('Vous n’avez plus de ville !');};
 $('bBouger').onclick=()=>avancer();$('bFinTour').onclick=()=>{SON.clic();const reste=herosDe(G.courant).filter(h=>h.mp>200);if(reste.length&&!V.avertiFin){V.avertiFin=true;toast(`Encore du mouvement pour ${reste.map(h=>h.nom).join(', ')} — touchez ⌛ à nouveau pour finir le tour.`,2600);setTimeout(()=>V.avertiFin=false,2600);return;}V.avertiFin=false;{/* 03/12 : l'avertissement disparaît dès que le tour finit */const e=$('toast');if(e&&/Encore du mouvement/.test(e.textContent)){e.style.display='none';clearTimeout(e._t);}}finTour();};
 $('bMenu').onclick=()=>menu();$('bCarte').onclick=()=>{V.mini.classList.toggle('ouvert');V.miniDirty=true;};
 brancherCarte();brancherCombat();brancherVille();
 try{TK=Testkit({jeu:'bannieres',canvas:()=>ECRAN==='combat'?$('cvCombat'):ECRAN==='ville'?$('cvVille'):ECRAN==='accueil'?$('fondAccueil'):en3D()?$('carte3d'):$('carte'),etat:()=>({ecran:ECRAN,test:TEST,graine:G&&G.graine,jour:G&&G.jour,courant:G&&G.courant,heros:G&&G.heros.map(h=>({nom:h.nom,j:h.j,x:h.x,y:h.y,mp:h.mp})),tGen:V.tGen,mode3d:en3D(),q3d:R3.niveau&&R3.niveau(),q3dAuto:R3.auto&&R3.auto(),gpu:R3.info&&R3.info(),ecranTaille:innerWidth+'x'+innerHeight}),rendu:()=>{if(ECRAN==='aventure'&&en3D())R3.rendre();}});}catch(e){}
 try{window.NUAGE=SauvegardeEnLigne({etat:()=>serialiser(),meta:()=>({jour:G?G.jour:0}),coupe:()=>TEST||!G});}catch(e){}
 V.mini=$('minicarte');
 const q=new URLSearchParams(location.search);{let p=null;try{p=localStorage.getItem('bs-3d');}catch(e){}V.m3=R3.ok&&(q.get('v3d')?q.get('v3d')!=='0':p!=='0');}if(q.get('graine')){TEST=q.get('test')!=='0';demarrer({graine:+q.get('graine'),taille:+(q.get('taille')||54),eau:+(q.get('eau')||1),monstres:1,difficulte:1,joueurs:[{fac:q.get('fac')||'bastion',humain:true},{fac:'necro',humain:false},{fac:'sylve',humain:false}].slice(0,+(q.get('joueurs')||3))});}
 else{ecran('accueil');majAccueil();}
 requestAnimationFrame(boucle);}
brancher();

/* 24/11 : annonce de la nouvelle semaine sur un parchemin, avec la créature de la semaine (comme « Semaine du griffon » dans Heroes III) */
function annonceSemaine(n,sm,se){let e=$('annSem');if(!e){e=document.createElement('div');e.id='annSem';e.className='ann-sem';document.body.appendChild(e);}
 e.innerHTML=`<canvas width="150" height="150"></canvas><div><div class="t">Semaine ${n}</div><div class="s">${sm?`Semaine ${/^[AEIOUÉ]/.test(sm.nom)?'de l’':'du '}${esc(sm.nom.toLowerCase())}`:'Les créatures se multiplient'}</div>${sm?`<div class="d">+${se.bonus} ${esc(sm.pl.toLowerCase())} dans leurs habitations</div>`:''}${sm&&typeof loreCre==='function'&&loreCre(sm.id||se.cre)?`<div class="d lore" style="font-style:italic;opacity:.8;max-width:300px">${esc(loreCre(sm.id||se.cre))}</div>`:''}</div>`;/* 15/12 : ligne de l’univers sur la créature de la semaine */
 try{if(sm)e.querySelector('canvas').getContext('2d').drawImage(spriteCreature(sm.id||se.cre,150),0,0);else e.querySelector('canvas').remove();}catch(x){}
 e.classList.remove('vu');void e.offsetWidth;e.classList.add('vu');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('vu'),4200);}

/* 24/11 : rose des vents dessinée (écran de génération), animée tant que l’écran est affiché */
function roseVents(){const c=$('genRose');if(!c)return;const g=c.getContext('2d'),S=180,cx=90,cy=90;let t0=performance.now();
 const des=()=>{if(ECRAN!=='generation')return;const t=(performance.now()-t0)/1000;g.clearRect(0,0,S,S);
  const fond=g.createRadialGradient(cx,cy,10,cx,cy,86);fond.addColorStop(0,'#f4e4bc');fond.addColorStop(.8,'#d8bd86');fond.addColorStop(1,'#8a6420');g.fillStyle=fond;g.beginPath();g.arc(cx,cy,86,0,7);g.fill();
  g.strokeStyle='#6a4a20';g.lineWidth=2;g.beginPath();g.arc(cx,cy,80,0,7);g.stroke();g.lineWidth=1;g.beginPath();g.arc(cx,cy,72,0,7);g.stroke();
  for(let k=0;k<32;k++){const a=k/32*Math.PI*2;g.beginPath();g.moveTo(cx+Math.cos(a)*72,cy+Math.sin(a)*72);g.lineTo(cx+Math.cos(a)*(k%4?76:80),cy+Math.sin(a)*(k%4?76:80));g.stroke();}
  g.save();g.translate(cx,cy);g.rotate(Math.sin(t*1.3)*.25+t*.15);
  const pt=(a,L,w,c1,c2)=>{g.save();g.rotate(a);g.beginPath();g.moveTo(0,-L);g.lineTo(w,0);g.lineTo(0,0);g.closePath();g.fillStyle=c1;g.fill();g.beginPath();g.moveTo(0,-L);g.lineTo(-w,0);g.lineTo(0,0);g.closePath();g.fillStyle=c2;g.fill();g.restore();};
  for(let k=0;k<4;k++)pt(k*Math.PI/2+Math.PI/4,42,9,'#8a6a3a','#c8a868');for(let k=0;k<4;k++)pt(k*Math.PI/2,66,13,k?'#3a2a18':'#8a1a10',k?'#7a5a30':'#c83a20');
  g.fillStyle='#e0b048';g.beginPath();g.arc(0,0,7,0,7);g.fill();g.strokeStyle='#5a3a10';g.stroke();g.restore();
  g.fillStyle='#5a1a0a';g.font='bold 15px Alegreya,Palatino,Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText('N',cx,cy-62+Math.sin(t*1.3)*0);requestAnimationFrame(des);};des();}
