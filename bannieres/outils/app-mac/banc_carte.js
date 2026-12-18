const T0=performance.now();
while(!(typeof ECRAN!=='undefined'&&ECRAN==='aventure'&&G&&(!V.m3||R3.actif))){if(performance.now()-T0>120000)return {erreur:'pas de carte'};await new Promise(r=>setTimeout(r,250));}
await new Promise(r=>setTimeout(r,5000));
document.querySelectorAll('body > .modal').forEach(m=>{const b=m.querySelector('.btn');if(b)b.click();});
const N=G.carte.N,dec=R3._decor?R3._decor():null;
const ims=[];if(dec)dec.traverse(o=>{if(o.isInstancedMesh&&o.userData.cle)ims.push(o);});
const regler=c=>{for(const o of ims){const k=o.userData.cle[0];o.visible=true;o.castShadow=!!o.userData.ombre;if(c.sansOmbreM&&k==='O')o.castShadow=false;if(c.sansOmbreR&&k==='R')o.castShadow=false;if(c.cache&&(k==='M'||k==='O'||k==='R'))o.visible=false;}};
const mesure=async(sec)=>{const dts=[];let t=performance.now(),t1=t;let i=0;await new Promise(res=>{const f=()=>{const n=performance.now();dts.push(n-t);t=n;if(n-t1>sec*1000)return res();requestAnimationFrame(f);};requestAnimationFrame(f);});return dts;};
const resume=d=>{d=d.slice(5).sort((a,b)=>a-b);const m=d.reduce((a,b)=>a+b,0)/d.length;return {ips:Math.round(1000/m*10)/10,p95:Math.round(d[Math.floor(d.length*.95)]),n:d.length};};
const out={nb:ims.length,cles:{}};for(const o of ims){const k=o.userData.cle[0];out.cles[k]=(out.cles[k]||0)+o.count;}
const confs=[['base',{}],['sansOmbreMont',{sansOmbreM:1}],['sansOmbreMontRoc',{sansOmbreM:1,sansOmbreR:1}],['sans3d',{cache:1}],['base2',{}]];
for(const [nom,c] of confs){regler(c);let stop=false;const chemin=(async()=>{let a=0;while(!stop){a+=.05;centrer(Math.round(N/2+Math.cos(a)*N*.3),Math.round(N/2+Math.sin(a*1.3)*N*.3));await new Promise(r=>setTimeout(r,120));}})();
 const d=await mesure(14);stop=true;await chemin;out[nom]=resume(d);}
regler({});return out;
