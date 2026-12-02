// Banc « entrée en combat » exécuté par le pilote de l'application Mac (champ "js" d'une commande .cmd.json).
// Page ouverte avec ?app=1&graine=7&taille=54 (partie lancée d'office). Lance un combat de 14 piles différentes et
// mesure la durée de chaque image pendant DUREE secondes : moyennes par tranche, pires images, et l'instant où les
// créatures du combat sont prêtes en 3D (CRE3D.etat). Renvoie un objet JSON (lu dans <nom>.res.json).
const DUREE = 45, T0 = performance.now();
while (!(typeof ECRAN !== 'undefined' && ECRAN === 'aventure' && (!V.m3 || R3.actif))) {
  if (performance.now() - T0 > 120000) return {erreur: 'carte jamais prête', ecran: typeof ECRAN !== 'undefined' ? ECRAN : null};
  await new Promise(r => setTimeout(r, 250));
}
await new Promise(r => setTimeout(r, 5000));
const A = ['griffon', 'cavalier', 'ange', 'moine', 'croise', 'archer', 'piquier'], D = ['behemoth', 'cyclope', 'roc', 'ogre', 'orque', 'chevloup2', 'gobelin2'];
// window.BANC_PRE = 1 (à mettre en tête du js de la commande) : créatures chargées sur la carte avant le combat, comme en
// vraie partie où les gardes proches du héros et son armée sont préparés pendant qu'on marche
let pre_ms = null;
if (window.BANC_PRE && window.CRE3D) {const p0 = performance.now(); await Promise.all([...A, ...D].map(c => CRE3D.charge(c))); pre_ms = Math.round(performance.now() - p0); await new Promise(r => setTimeout(r, 3000));}
const h = herosDe(0)[0];
combatInteractif({heros: h, armee: A.map(c => ({c, n: 5})), joueur: 0}, {heros: null, armee: D.map(c => ({c, n: 4})), joueur: -1}, {terrain: 'herbe', banc: true});
setTimeout(() => {if (window.CB) CB.auto = true;}, 10);
const t0 = performance.now(), dts = [], prets = {}; let der = t0;
const ids = [...A, ...D].map(c => c.replace(/2$/, ''));
await new Promise(fin => {
  const pas = now => {dts.push([now - t0, now - der]); der = now;
    if (window.CRE3D && CRE3D.etat) {const e = CRE3D.etat(); for (const id of ids) if (e[id] === 'pret' && prets[id] == null) prets[id] = Math.round(now - t0);}
    if (now - t0 < DUREE * 1000 && window.CB) requestAnimationFrame(pas); else fin();};
  requestAnimationFrame(pas);});
const tranche = (a, b) => {const x = dts.filter(([t]) => t >= a * 1000 && t < b * 1000).map(d => d[1]);
  if (!x.length) return null; x.sort((p, q) => p - q); const m = x.reduce((s, v) => s + v, 0) / x.length;
  return {images: x.length, ms: +m.toFixed(1), ips: +(1000 / m).toFixed(1), p95: +x[Math.floor(x.length * .95)].toFixed(1), pire: +x[x.length - 1].toFixed(1)};};
const gl = document.createElement('canvas').getContext('webgl'), dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
return {pre_ms, viv: typeof VIV_ON !== 'undefined' && VIV_ON, gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '?', ecran: innerWidth + 'x' + innerHeight + '@' + devicePixelRatio,
  t0_3: tranche(0, 3), t3_6: tranche(3, 6), t6_15: tranche(6, 15), t15_45: tranche(15, DUREE), prets,
  stats3d: window.CRE3D && CRE3D.stats ? CRE3D.stats() : null, retouches: typeof VIV_STATS !== 'undefined' ? VIV_STATS : null,
  par_seconde: Array.from({length: DUREE}, (_, i) => dts.filter(([t]) => t >= i * 1000 && t < (i + 1) * 1000).length),
  tous_prets_ms: ids.every(id => prets[id] != null) ? Math.max(...ids.map(id => prets[id])) : null, combat_fini: !window.CB};
