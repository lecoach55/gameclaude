/* Icônes au trait (Lucide, ISC) à la place des emoji (décision B de Victor, revue artistique du 16/11).
   Le texte du DOM est converti à l'affichage : chaque emoji connu devient <svg class="ico"><use href="#i-…"/></svg>.
   Rien ne change dans les données ni dans les sauvegardes ; le canevas, les <option>, les champs de saisie et les
   bulles (title) gardent leur texte. Désactiver : ?emoji=1 dans l'adresse. */
(function(){
 if(/[?&]emoji=1/.test(location.search))return;
 const PLANCHE='/*PLANCHE*/',EMO={/*EMO*/};
 const cles=Object.keys(EMO).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
 const RE=new RegExp('('+cles.join('|')+')\\uFE0F?','gu'),TEST=new RegExp(RE.source,'u');
 const SAUTE='SCRIPT,STYLE,TEXTAREA,OPTION,SELECT,TITLE,CANVAS,INPUT';
 function ico(n){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('class','ico');s.setAttribute('aria-hidden','true');
  const u=document.createElementNS('http://www.w3.org/2000/svg','use');u.setAttribute('href','#i-'+n);s.appendChild(u);return s;}
 function texte(t){const p=t.parentNode;if(!p||p.closest&&p.closest('svg,[data-emoji]'))return;if(SAUTE.indexOf(p.nodeName)>=0)return;
  const v=t.nodeValue;if(!TEST.test(v))return;RE.lastIndex=0;const f=document.createDocumentFragment();let i=0,m;
  while((m=RE.exec(v))){if(m.index>i)f.appendChild(document.createTextNode(v.slice(i,m.index)));f.appendChild(ico(EMO[m[1]]));i=m.index+m[0].length;}
  if(i<v.length)f.appendChild(document.createTextNode(v.slice(i)));p.replaceChild(f,t);}
 function passe(r){if(!r)return;if(r.nodeType===3){texte(r);return;}if(r.nodeType!==1||SAUTE.indexOf(r.nodeName)>=0)return;
  const w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT),l=[];let n;while((n=w.nextNode()))if(TEST.test(n.nodeValue))l.push(n);l.forEach(texte);}
 function go(){const d=document.createElement('div');d.innerHTML=PLANCHE;document.body.insertBefore(d.firstChild,document.body.firstChild);passe(document.body);
  new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')texte(m.target);else m.addedNodes.forEach(passe);}}).observe(document.body,{childList:true,subtree:true,characterData:true});}
 if(document.body)go();else document.addEventListener('DOMContentLoaded',go);
 window.ICONES={EMO,passe};
})();
