// Créatures de combat rendues EN DIRECT en 3D (application Mac, 02/12) à partir des MÊMES modèles Sketchfab que les
// planches (STYLE.md), allégés dans le Blender de Victor (outils-communs/blender/compacter_glb.py : ~14 000 triangles,
// textures 1024, pieds à l'origine, hauteur 1) et rangés dans outils/cre3d/modeles. Caméra, rotation et poses =
// planche_sprites.py --comme-bannieres : orthographique à 71,5 px par unité, plongée 0,42 rad ; poses de remplacement
// du corps entier (respiration, élan, recul, chute). Taille calée sur l'aire de la silhouette de la planche (SPR3D).
// Construit par build.mjs → jeu/cre3d.js, intégré seulement dans la page de l'application (modèles en <script id="c3r-…">).
// API : window.CRE3D = { pret: Promise<bool>, peut(id), image(id, anim, t, echelle) → {c, w, h, ax, ay, pxu} | null }
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// rotation (degrés autour de la verticale) de chaque modèle, comme dans la table de STYLE.md
const MODELES = {piquier: 61, archer: 61, griffon: 60, croise: 61, moine: 61, cavalier: 90, ange: 61.4,
  gobelin: 61, chevloup: 61, orque: 61, ogre: 61, cyclope: {r: 30, clips: {idle: 'Idle'}}, roc: -60, behemoth: 61,
  centaure: 30, nain: 61, elfe: 30, pegase: {r: 61, albedo: .84}, licorne: {r: 61, albedo: .84}, dragonvert: 120,
  treant: {r: 61, clips: {idle: {c: 'Armature|ArmatureAction', t: 1 / 56}}},
  squelette: {r: 30, clips: {idle: 'Idle', atk: 'Take 001'}},
  zombie: {r: 61, clips: {idle: {c: 'Slash', t: 5 / 40}, atk: 'Slash'}},
  spectre: 61, vampire: 30, liche: {r: 30, clips: {idle: 'Take 001'}}, chevnoir: 180,
  dragonos: {r: 45, os: 1}};   // figé en position de repos dans Blender (son squelette se disloque dans Three.js)
// {r, clips} : modèle animé (squelette gardé dans le GLB) — les poses nommées jouent les vraies animations (ou une
// image fixe {c, t}), les autres prennent la pose de « idle » plus le mouvement du corps entier
const rot = id => typeof MODELES[id] === 'number' ? MODELES[id] : MODELES[id].r;
// déformations sans squelette (modèles figés), dans le nuanceur de sommets, en coordonnées du modèle (hauteur 1) :
// - ailes : tout ce qui dépasse la demi-largeur « s » sur l'axe latéral se soulève et s'abaisse
// - pattes : sous la hauteur « h », les jambes avancent et reculent pendant la marche (quadrupèdes : paires en
//   diagonale ; bipèdes : gauche/droite en opposition), avec un léger lever du pied
const AILES = {pegase: {s: .2, a: .55}, roc: {s: .18, a: .7}, dragonvert: {s: .16, a: .6},
  vampire: {s: .16, a: .6}, ange: {s: .2, a: .3}};
const QUADRU = {cavalier: .38, chevloup: .36, centaure: .34, pegase: .42, licorne: .42, griffon: .3, chevnoir: .35};
const SANS_PATTES = {roc: 1, dragonvert: 1, dragonos: 1, spectre: 1, vampire: 1, ange: 1};
function deformer(sc, av0, id) {
  const l0 = av0.clone().cross(new THREE.Vector3(0, 1, 0)).normalize(), aile = AILES[id] || {s: 9, a: 0};
  const quad = QUADRU[id], h = SANS_PATTES[id] ? 0 : quad || .36;
  const U = {uL: {value: l0}, uF: {value: av0.clone()}, uPh: {value: 0}, uA: {value: aile.a}, uS: {value: aile.s},
    uPm: {value: 0}, uAm: {value: 0}, uJ: {value: h}, uQ: {value: quad ? 1 : 0}, uBa: {value: 0}, uCote: {value: 0}, uAng: {value: 0}};
  // bras armé (bipèdes) : le côté le plus chargé au-dessus de la taille, loin de l'axe (arme, bouclier ou bras levé)
  if (!quad && !SANS_PATTES[id]) {let g = 0; sc.updateMatrixWorld(true); sc.traverse(o => {if (!o.isMesh) return; const a = o.geometry.attributes.position, v = new THREE.Vector3(), pas = Math.max(1, Math.floor(a.count / 3000));
    for (let i = 0; i < a.count; i += pas) {v.fromBufferAttribute(a, i); const d = v.dot(l0); if (v.y > .45 && Math.abs(d) > .15) g += d;}}); U.uCote.value = g >= 0 ? 1 : -1;}
  sc.traverse(o => {if (!o.isMesh || o.isSkinnedMesh) return;
    for (const mt of Array.isArray(o.material) ? o.material : [o.material]) {
      mt.onBeforeCompile = sh => {Object.assign(sh.uniforms, U);
        sh.vertexShader = 'uniform vec3 uL,uF;uniform float uPh,uA,uS,uPm,uAm,uJ,uQ,uBa,uCote,uAng;\n' + sh.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nfloat dl=dot(transformed,uL),al=abs(dl);float wl=smoothstep(uS,uS+.2,al);transformed.y+=uA*wl*(al-uS)*sin(uPh);transformed-=uL*sign(dl)*wl*(al-uS)*.25*(1.-cos(uPh));' +
          '\nif(uAm>0.&&uJ>0.){float wj=clamp((uJ-transformed.y)/uJ,0.,1.);float cote=dl>0.?1.:-1.;float av=dot(transformed,uF)>0.?1.:-1.;float ph=uPm+(uQ>.5?(cote*av>0.?0.:3.1416):(cote>0.?0.:3.1416));' +
          'transformed+=uF*uAm*wj*sin(ph);transformed.y+=uAm*.35*wj*max(0.,cos(ph));}' +
          '\nfloat wb=smoothstep(.35,1.,transformed.y);transformed+=(uF*sin(uPm)+uL*.6*sin(uPm*.5+1.3))*uBa*wb;' +
          '\nif(uAng!=0.){float wa=smoothstep(.08,.2,dl*uCote)*smoothstep(.42,.6,transformed.y);vec3 pv=vec3(0.,.78,0.)+uL*uCote*.12;vec3 r=transformed-pv;float a=uAng*wa,ca=cos(a),sa=sin(a);r=r*ca+cross(uL,r)*sa+uL*dot(uL,r)*(1.-ca);transformed=pv+r;}');};
      mt.customProgramCacheKey = () => 'deforme'; mt.needsUpdate = true;}});
  return U;
}
const CALES = {ange: 1.8505, archer: 1.9556, behemoth: 2.0985, cavalier: 2.5594, centaure: 2.0841, chevloup: 1.6654, chevnoir: 1.8328, croise: 1.873, cyclope: 1.9092, dragonos: 1.12, dragonvert: 2.6328, elfe: 1.7544, gobelin: 1.3124, griffon: 1.1913, liche: 2.0255, licorne: 1.7591, moine: 2.0315, nain: 1.366, ogre: 2.075, orque: 1.8211, pegase: 2.0754, piquier: 2.2177, roc: 2.2189, spectre: 2.0589, squelette: 1.7985, treant: 2.5502, vampire: 1.846, zombie: 1.7374};   // rempli par cales.py
const dpr0 = () => Math.max(1, Math.min(2, Math.round((window.devicePixelRatio || 1) * 2) / 2));
const PITCH = .42, PXU = 168 / 2.35; // 71,5 px par unité, comme toutes les planches (pack.py)
let ren = null, scene = null;
const OBJ = {}, CACHE = new Map(), MAXPX = 45e6; // cache borné en pixels (~120 Mo, ×3 avec les versions retouchée et ombre de sprites.js) : les grandes bêtes ont de grandes images
let cachePx = 0;
let budget = 0, budgetT = 0, budgetMs = 0;

// chargement à la demande : la première image demandée d'une créature lance son décodage (ou CRE3D.preparer(ids) à
// l'entrée en combat) ; d'ici là la planche pré-rendue s'affiche. Ensuite les images de repos sont préparées en
// tâche de fond (chauffe), pour ne pas payer leurs rendus pendant les premières secondes du combat.
const ETAT = {}, FILE = [], ATT = [], ATTENTES = {}; let travail = false;
// mesures pour le pilote de l'application (CRE3D.stats()) : durées de chargement par modèle, rendus, succès du cache
const STATS = {charge: {}, rendus: 0, msRendus: 0, hits: 0, proches: 0, nuls: 0, programmes: 0, msTaille: 0, msPose: 0, msRendu: 0, msCopie: 0, redim: 0};
// source d'un modèle : <script id="c3r-…"> dans la page, ou window.C3R (modeles.js à côté de la page de l'application)
const source = id => {const el = document.getElementById('c3r-' + id); if (el) return {lire: () => el.textContent.trim(), vider: () => {el.textContent = '';}};
  const C = window.C3R; return C && C[id] ? {lire: () => C[id], vider: () => {delete C[id];}} : null;};
// file d'attente à priorités : le combat en cours et le héros passent avant les gardes de la carte
const OUTERS = [], TOILES = new Map();   // TOILES : toiles 2D de copie, une par taille (remises à blanc par transferToImageBitmap)   // toutes les créatures de la scène (y compris celles en préparation)
let COMBAT = new Set();
const URG = new Set();   // 03/12 : créatures d'un combat probable (armées du joueur, cible du chemin) : chargées sans attendre que la carte soit au repos   // créatures du combat en cours : chargées avant tout le reste, gardes en pause
function charger(id, prio) {
  if (!ren || perdu) return; if (prio === 'urgent') URG.add(id); if (ETAT[id] === 'attente' && prio) {ATT.splice(ATT.indexOf(id), 1); ATT.unshift(id); return;}
  if (ETAT[id]) return; if (!source(id)) {ETAT[id] = 'absent'; return;}
  ETAT[id] = 'attente'; if (prio) ATT.unshift(id); else ATT.push(id); ouvrier();
}
function suivant() {
  for (const id of COMBAT) if (!OBJ[id]) {const i = ATT.indexOf(id); if (i >= 0) return ATT.splice(i, 1)[0];}
  // pendant un combat, rien d'autre (gardes de la carte en pause) ; la file reprend sur la carte (peut() relance l'ouvrier)
  if (typeof ECRAN !== 'undefined' && ECRAN === 'combat') return null;
  COMBAT = new Set(); return ATT.shift();
}
async function ouvrier() {
  if (travail) return; travail = true;
  await new Promise(r => requestAnimationFrame(r));   // jamais dans l'image qui a demandé le chargement (entrée en combat)
  while (ATT.length && !perdu) {
    // 03/12 (mesure sur le Mac : carte à 22-42 img/s pendant les 13 premières secondes, le temps de charger 17 modèles) :
    // hors combat, on attend que le joueur laisse la carte au repos (window.CRE3D_PAUSE, fourni par le jeu) avant chaque modèle,
    // 40 s au plus par modèle (sinon, carte toujours active, les créatures se chargeaient en plein combat : images de 1,3-1,5 s)
    if (!COMBAT.size && window.CRE3D_PAUSE) {let n = 0; while (window.CRE3D_PAUSE() && !COMBAT.size && !URG.has(ATT[0]) && n++ < 160) await new Promise(r => setTimeout(r, 250));}
    const id = suivant(); if (!id) break; const el = source(id); ETAT[id] = 'encours';
    try {const m0 = performance.now(); const g = await new GLTFLoader().parseAsync(await b64(el.lire()), ''); el.vider(); const m1 = performance.now();
      await new Promise(r => requestAnimationFrame(r));   // une image entre décodage et calage : pas de longue tâche d'un bloc
      OBJ[id] = await preparer(id, g.scene, g.animations || []); ETAT[id] = 'pret';
      STATS.charge[id] = {decodage: Math.round(m1 - m0), preparation: Math.round(performance.now() - m1)};
      if (!COMBAT.size || COMBAT.has(id)) {for (let q = 0; q <= 16; q++) FILE.push([id, q]); chauffer();}
    } catch (e) {console.warn('créature 3D', id, e); ETAT[id] = 'erreur';}
    for (const f of ATTENTES[id] || []) f(); delete ATTENTES[id];
  }
  travail = false;
}
let chauffe = false;
function chauffer() {
  if (chauffe) return; chauffe = true;
  const pas = () => {
    try {
      for (let i = 0; i < (typeof ECRAN !== 'undefined' && ECRAN === 'combat' ? 1 : 2) && FILE.length; i++) {const [id, q] = FILE[0]; const O = OBJ[id];
        if (O && !image(id, 'idle', q / 16, O.rs || dpr0(), true)) break;   // budget pris par le combat : on réessaiera
        FILE.shift();}
    } catch (e) {console.warn('chauffe 3D', e); FILE.length = 0;}
    if (FILE.length && !perdu) requestAnimationFrame(pas); else chauffe = false;
  };
  requestAnimationFrame(pas);
}
// promesse résolue quand le modèle est prêt (true) ou indisponible (false) : bandes animées des gardes de la carte
const charge = id0 => {const id = base(id0); if (!ren || perdu || MODELES[id] === undefined) return Promise.resolve(false); charger(id);
  if (OBJ[id] || ETAT[id] === 'erreur' || ETAT[id] === 'absent') return Promise.resolve(!!OBJ[id]);
  return new Promise(r => (ATTENTES[id] = ATTENTES[id] || []).push(() => r(!!OBJ[id])));};
// créatures d'un combat probable : en tête de file, sans attendre le repos de la carte (le reste attend toujours)
const urgent = ids => {if (!ren || perdu) return; for (const id0 of ids) {const id = base(id0); if (MODELES[id] !== undefined && !OBJ[id]) charger(id, 'urgent');} ouvrier();};
const preparerCombat = ids => {if (!ren || perdu) return; COMBAT = new Set(ids.map(base).filter(id => MODELES[id] !== undefined)); for (const id of COMBAT) charger(id); ouvrier();};
// base64 → octets hors du fil principal (fetch d'une adresse data:) ; repli sur atob
const b64 = async s => {try {return await (await fetch('data:application/octet-stream;base64,' + s)).arrayBuffer();}
  catch (e) {const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer;}};

const pret = (async () => {
  try {
    const els = Object.keys(MODELES).filter(id => source(id));
    if (!els.length || /[?&]viv=0/.test(location.search)) return false; // viv=0 : ni décodage ni calage (démarrage plus rapide)
    // rendu sur un OffscreenCanvas : chaque image sort en ImageBitmap (transferToImageBitmap) qui reste sur la puce
    // graphique, sans relecture GPU → processeur à chaque rendu (18 ms mesurés sur l'Iris Plus avec un canevas ordinaire)
    const hors = typeof OffscreenCanvas !== 'undefined' && !/[?&]horsecran=0/.test(location.search) ? new OffscreenCanvas(168, 168) : null;
    ren = new THREE.WebGLRenderer(Object.assign({antialias: true, alpha: true, preserveDrawingBuffer: !hors, powerPreference: 'high-performance'}, hors ? {canvas: hors} : {}));
    ren.setPixelRatio(1); ren.outputColorSpace = THREE.SRGBColorSpace; ren.toneMapping = THREE.ACESFilmicToneMapping;
    ren.toneMappingExposure = 1.3;   // 17/12 (harmonie) : 1,35 → 1,3
      // revue graphiste 02/12 : −7 %, blancs et ivoires moins délavés que la planche
    // contexte WebGL perdu (veille, pilote) : plus de rendus vides mis en cache, retour aux planches
    ren.domElement.addEventListener('webglcontextlost', ev => {ev.preventDefault(); perdu = true; for (const e of CACHE.values()) if (e.c && e.c.close) e.c.close(); CACHE.clear(); TOILES.clear(); cachePx = 0;});
    scene = new THREE.Scene(); const pm = new THREE.PMREMGenerator(ren);
    // ciel uniforme chaud comme le monde Blender des planches (bpy_outils.lumieres_studio : (.60, .58, .52) × .6) :
    // les métaux y prennent des reflets dorés au lieu de l'argent froid d'une pièce blanche
    const ciel = new THREE.Scene(); ciel.add(new THREE.Mesh(new THREE.SphereGeometry(10, 16, 8), new THREE.MeshBasicMaterial({color: new THREE.Color(.60, .58, .52).multiplyScalar(.9), side: THREE.BackSide})));
    const rm = new RoomEnvironment(); rm.scale.setScalar(.6); ciel.add(rm);
    scene.environment = pm.fromScene(ciel, .04).texture;
    scene.add(new THREE.HemisphereLight(0xfff2dc, 0x3a2c20, .9));
    // lumières de bpy_outils.lumieres_studio (positions Three.js) : clé chaude, contre-jour froid, appoint chaud
    const key = new THREE.DirectionalLight(0xffe2c0, 3.0); key.position.set(-4.5, 3.7, 2.7);  // 17/12 : soleil de la carte (AMB.dir, ffe2c0) scene.add(key);
    const rim = new THREE.DirectionalLight(0xb8c8e8, .6);  // 17/12 : contre-jour bleu 2,2 → 0,6 (effet « autocollant ») rim.position.set(3, 3, -4); scene.add(rim);
    const fill = new THREE.DirectionalLight(0xffd8a8, .45); fill.position.set(4, 1, 3); scene.add(fill);
    charger('cavalier', true);   // héros de la carte en premier
    return true;   // modèles décodés à la demande (charger) : démarrage rapide, mémoire pour les seules créatures vues
  } catch (e) {console.warn('créatures 3D en direct indisponibles', e); return false;}
})();

// regard du modèle tel qu'importé (deviner_avant de planche_sprites.py) : axe horizontal le plus long de la boîte,
// orienté vers le bout le plus haut (la tête dépasse le dos et la queue)
function devinerAvant(m) {
  const pts = []; m.updateMatrixWorld(true);
  m.traverse(o => {if (!o.isMesh) return; const a = o.geometry.attributes.position, pas = Math.max(1, Math.floor(a.count / 4000));
    for (let i = 0; i < a.count; i += pas) pts.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld));});
  const b = new THREE.Box3().setFromPoints(pts), ax = (b.max.x - b.min.x) >= (b.max.z - b.min.z) ? 'x' : 'z';
  const L = b.max[ax] - b.min[ax]; let hm = 0, hp = 0;
  for (const p of pts) {if (p[ax] < b.min[ax] + .25 * L) hm = Math.max(hm, p.y); if (p[ax] > b.max[ax] - .25 * L) hp = Math.max(hp, p.y);}
  const v = new THREE.Vector3(); v[ax] = hp >= hm ? 1 : -1; return v;
}

async function preparer(id, sc, anims) {
  let mixer = null; const clips = {};
  const cfg = typeof MODELES[id] === 'object' ? MODELES[id].clips || {} : {};
  if (anims.length && Object.keys(cfg).length) {
    mixer = new THREE.AnimationMixer(sc);
    for (const an in cfg) {const n = typeof cfg[an] === 'string' ? cfg[an] : cfg[an].c, c = anims.find(a => a.name === n);
      if (c) {clips[an] = mixer.clipAction(c); clips[an].fixe = typeof cfg[an] === 'object' ? cfg[an].t : null;}}
    if (clips.idle) {clips.idle.play(); mixer.setTime(clips.idle.fixe != null ? clips.idle.fixe * clips.idle.getClip().duration : 0);}
  }
  // modèle animé : remis à l'échelle ici (pieds à l'origine, hauteur 1), les modèles figés l'ont été dans Blender
  if (mixer) {sc.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(sc, true), h = Math.max(1e-6, b.max.y - b.min.y);
    const n = new THREE.Group(); n.add(sc); sc.scale.multiplyScalar(1 / h); sc.position.set(-(b.min.x + b.max.x) / 2 / h, -b.min.y / h, -(b.min.z + b.max.z) / 2 / h);
    sc = n;}
  // dragon d'os : matériau non éclairé d'origine remplacé (comme outils/blender/eclaire.py), teinte os
  if (typeof MODELES[id] === 'object' && MODELES[id].os) sc.traverse(o => {if (o.isMesh && o.material && o.material.isMeshBasicMaterial) {
    const m0 = o.material; let map = m0.map;
    if (map && map.image) {try {const im = map.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const g = c.getContext('2d'); g.filter = 'saturate(.15)'; g.drawImage(im, 0, 0); const t = new THREE.CanvasTexture(c);
      t.flipY = map.flipY; t.colorSpace = map.colorSpace; t.wrapS = map.wrapS; t.wrapT = map.wrapT; map = t;} catch (e) {}}
    m0.dispose(); if (m0.map && m0.map !== map) {m0.map.dispose(); if (m0.map.image && m0.map.image.close) m0.map.image.close();}
    o.material = new THREE.MeshStandardMaterial({map, color: new THREE.Color(1, .95, .85), roughness: .85, metalness: 0, transparent: m0.transparent, alphaTest: m0.alphaTest, side: m0.side});}});
  // robes blanches (pégase, licorne) : albédo baissé vers un blanc cassé, comme sur la planche (revue graphiste)
  const alb = typeof MODELES[id] === 'object' && MODELES[id].albedo;
  if (alb) sc.traverse(o => {if (o.isMesh) for (const mt of Array.isArray(o.material) ? o.material : [o.material]) if (mt.color) mt.color.multiplyScalar(alb);});
  // 16/12 (graphiste) : couleurs « dessin animé » adoucies sur quelques modèles (même retouche que les images de sprites3d.js)
  const FILTRE = {elfe: 'saturate(.68) brightness(.92)', dragonvert: 'saturate(.7) brightness(.85)', treant: 'saturate(.75) brightness(.92)', squelette: 'saturate(.55)', griffon: 'saturate(.75)', pegase: 'brightness(.86)', licorne: 'brightness(.86)', troll: 'brightness(.72) saturate(.8) sepia(.2)'}[id];  // 17/12 (harmonie) : mêmes retouches que TEINTE3D (sprites.js)
  if (FILTRE) sc.traverse(o => {if (o.isMesh) for (const mt of Array.isArray(o.material) ? o.material : [o.material]) {const map = mt.map; if (mt.color && !mt.userData.filtre) {const h = {}; mt.color.getHSL(h); mt.color.setHSL(h.h, h.s * .65, h.l * .92); mt.userData.filtre = 1;}/* couleurs unies (sans texture) aussi */ if (!map || !map.image || map.userData.filtre) continue;
    try {const im = map.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.filter = FILTRE; g.drawImage(im, 0, 0);
      const t = new THREE.CanvasTexture(c); t.flipY = map.flipY; t.colorSpace = map.colorSpace; t.wrapS = map.wrapS; t.wrapT = map.wrapT; t.userData.filtre = 1; mt.map = t; mt.needsUpdate = true;} catch (e) {}}});
  // 16/12 (graphiste) : peau jaune vif du gobelin → olive (même retouche que son image pré-rendue dans sprites3d.js)
  if (id === 'gobelin') sc.traverse(o => {if (o.isMesh) for (const mt of Array.isArray(o.material) ? o.material : [o.material]) if (mt.color) mt.color.multiply(new THREE.Color(.84, .92, .62));});
  // textures ramenées à 512 px (l'image finale fait au plus ~340 px) : mémoire graphique ÷ 4 (revue fluidité 02/12).
  // createImageBitmap sans prémultiplication ni conversion de couleurs : les cartes de données (métal, rugosité, relief)
  // et les couleurs à canal alpha restent exactes (un canevas 2D les aurait abîmées)
  const RED = new Map(), mats = [];
  sc.traverse(o => {if (o.isMesh) for (const mt of Array.isArray(o.material) ? o.material : [o.material]) mats.push(mt);});
  for (const mt of mats) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap']) {
    const t = mt[k]; if (!t || !t.image || !(t.image.width > 512)) continue;
    if (!RED.has(t)) RED.set(t, (async () => {try {const im = t.image, f = 512 / Math.max(im.width, im.height);
      const b = await createImageBitmap(im, {resizeWidth: Math.max(1, Math.round(im.width * f)), resizeHeight: Math.max(1, Math.round(im.height * f)),
        resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none'});
      t.image = b; t.needsUpdate = true; if (im.close) im.close();} catch (e) {}})());
  }
  await Promise.all(RED.values());
  sc.traverse(o => {if (o.isMesh) {o.frustumCulled = false; const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const mt of ms) {if (mt.map) mt.map.anisotropy = 4; if (mt.transparent && mt.opacity > .95) {mt.transparent = false; mt.alphaTest = .5;}}}});
  const inner = new THREE.Group(); inner.add(sc);
  const av0 = devinerAvant(sc);
  const aile = !mixer ? deformer(sc, av0, id) : null;
  const yaw = rot(id) * Math.PI / 180;
  inner.rotation.y = yaw;
  const outer = new THREE.Group(); outer.add(inner); outer.visible = false; scene.add(outer); OUTERS.push(outer);
  const avant = av0.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).normalize();
  const lat = avant.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
  // cadre : au moins 168 × 168 px (2,35 u), assez large pour les grandes bêtes de la planche et l'élan de l'attaque
  const D = (typeof SPR3D !== 'undefined') && SPR3D[id];
  const FW = Math.max(168, Math.round((D ? D.w : 0) * 1.6)), FH = Math.max(168, Math.round((D ? D.h : 0) * 1.3)), U = FH / PXU;
  const cam = new THREE.OrthographicCamera(-U * FW / FH / 2, U * FW / FH / 2, U / 2, -U / 2, .1, 60);
  const cz = U * .38; cam.position.set(0, Math.sin(PITCH) * 12 + cz, Math.cos(PITCH) * 12); cam.lookAt(0, cz, 0); cam.updateMatrixWorld(true);
  const p = new THREE.Vector3(0, 0, 0).project(cam);
  // ~400 sommets (repère du modèle) pour poser au sol les poses penchées sans parcourir tout le maillage
  const ech = []; if (!mixer) {outer.updateMatrixWorld(true); const inv = inner.matrixWorld.clone().invert(); sc.traverse(o => {if (!o.isMesh) return; const a = o.geometry.attributes.position, pas = Math.max(1, Math.floor(a.count / 60));
    let bas = null; for (let i = 0; i < a.count; i++) {const v = new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); if (i % pas === 0) ech.push(v); if (!bas || v.y < bas.y) bas = v;} if (bas) ech.push(bas);});}   // + le plus bas de chaque maillage (sabot, griffe)
  // cadre élargi pour la mort (bête couchée : sa hauteur devient sa largeur, elle sortait du cadre et apparaissait coupée net)
  const FWm = Math.max(FW, Math.round(FH * 1.6)), camM = cam.clone(); camM.left = -U * FWm / FH / 2; camM.right = U * FWm / FH / 2; camM.updateProjectionMatrix(); camM.updateMatrixWorld(true);
  const pm = new THREE.Vector3(0, 0, 0).project(camM);
  const O = {outer, inner, avant, lat, mixer, clips, aile, ech, k: 2.0, cam, FW, FH, AX: (p.x + 1) / 2 * FW, AY: (1 - p.y) / 2 * FH, camM, FWm, AXm: (pm.x + 1) / 2 * FWm};
  O.k = await caler(id, O);
  // shaders compilés en parallèle (KHR_parallel_shader_compile) et textures envoyées une à une, chacune dans son image :
  // sinon le premier rendu de la créature compile et téléverse tout d'un bloc (images de ~1 s au début des combats sur le Mac)
  try {for (const o of OUTERS) o.visible = false; outer.visible = true;
    if (ren.compileAsync) await Promise.race([ren.compileAsync(scene, cam), new Promise(r => setTimeout(r, 3000))]);} catch (e) {} finally {outer.visible = false;}   // 3 s au plus : contexte perdu = compileAsync sans fin (relecture)
  if (perdu) throw new Error('contexte perdu');
  const texs = new Set(); for (const mt of mats) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap']) if (mt[k]) texs.add(mt[k]);
  let tt = performance.now(); for (const t of texs) {try {ren.initTexture(t);} catch (e) {} if (performance.now() - tt > 6) {await new Promise(r => requestAnimationFrame(r)); tt = performance.now();}}
  return O;
}

// taille : la silhouette de repos doit couvrir autant de pixels que l'image de repos de la planche pré-rendue (SPR3D,
// première case) ; l'aire plutôt que la hauteur, qui se laisse tromper par une lance ou une aile levée
function aire(px, n) {let a = 0; for (let i = 3; i < n * 4; i += 4) if (px[i] > 40) a++; return a;}
async function aireSprite(id) {
  const D = (typeof SPR3D !== 'undefined') && SPR3D[id]; if (!D) return 0;
  const im = await new Promise(r => {const x = new Image(); x.onload = () => r(x); x.onerror = () => r(null); x.src = D.img;}); if (!im) return 0;
  const c = document.createElement('canvas'); c.width = D.w; c.height = D.h; const g = c.getContext('2d', {willReadFrequently: true});
  g.drawImage(im, 0, 0, D.w, D.h, 0, 0, D.w, D.h); return aire(g.getImageData(0, 0, D.w, D.h).data, D.w * D.h);
}
async function caler(id, O) {
  if (CALES[id]) return CALES[id];   // facteur mesuré une fois pour toutes (outils/cre3d/cales.py) : pas de readPixels au chargement
  const cible = await aireSprite(id); const D = (typeof SPR3D !== 'undefined') && SPR3D[id];
  let k = D ? Math.max(.4, D.h / PXU) : 2.0; if (!cible) return k;   // départ : hauteur de la planche (pas de bête coupée par le cadre)
  const {FW, FH} = O;
  for (let it = 0; it < 4; it++) {
    poser(O, 'idle', 0, k); const y0 = taille(FW, FH);
    for (const o of OUTERS) o.visible = false; O.outer.visible = true;
    ren.setClearColor(0, 0); ren.clear(); ren.render(scene, O.cam); O.outer.visible = false;
    const gl = ren.getContext(), px = new Uint8Array(FW * FH * 4); gl.readPixels(0, y0, FW, FH, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const a = aire(px, FW * FH); if (!a) break;
    const f = Math.sqrt(cible / a); k *= Math.min(1.6, Math.max(.6, f)); if (Math.abs(f - 1) < .015) break;
  }
  return k;
}

const _b = new THREE.Box3(), _v = new THREE.Vector3();
// poses de remplacement (pose_remplacement de planche_sprites.py) : corps entier, reste posé au sol
// 03/12 (planche d'images sur le Mac : l'attaque se voyait à peine) : coup en trois temps — armer (recul, bras levé), frapper vite
// (bascule et fente vers l'avant), revenir. Renvoie [penchement en degrés (positif = vers l'avant), avancée en unités du modèle].
const QD = new THREE.Quaternion();   // mort : recul combiné à la bascule
const lisse = u => u * u * (3 - 2 * u);
function coupAtk(t) {
  if (t < .35) {const u = lisse(t / .35); return [-10 * u, -.05 * u];}
  if (t < .52) {const u = (t - .35) / .17; return [-10 + 34 * u, -.05 + .37 * u];}
  const u = lisse((t - .52) / .48); return [24 * (1 - u), .32 * (1 - u)];}
function brasAtk(t) {   // bras armé : levé en arrière, abattu vers l'avant, puis retour
  if (t < .35) return 1.1 * lisse(t / .35);
  if (t < .52) return 1.1 - 2.5 * ((t - .35) / .17);
  return -1.4 * (1 - lisse((t - .52) / .48));}
function poser(O, an, t, k = O.k) {
  const s = Math.sin(Math.PI * t), s2 = Math.sin(2 * Math.PI * t);
  O.inner.scale.set(k, k, k); O.outer.position.set(0, 0, 0); O.outer.quaternion.identity();
  if (O.aile) {O.aile.uPh.value = an === 'idle' ? Math.PI * 2 * t : an === 'atk' || an === 'marche' ? Math.PI * 4 * t : an === 'hit' ? Math.PI * 2 * t : Math.PI * .5 * Math.min(1, t);
    O.aile.uAm.value = an === 'marche' ? (O.aile.uQ.value ? .12 : .11) : 0; O.aile.uPm.value = Math.PI * 2 * t; O.aile.uBa.value = an === 'idle' ? .012 : 0;
    O.aile.uAng.value = an === 'atk' && O.aile.uCote.value ? brasAtk(t) : 0;}   // coup : bras armé levé en arrière puis abattu vers l'avant   // repos : le haut du corps se balance un peu
  if (O.mixer) {
    const c = O.clips[an] || O.clips.idle; O.mixer.stopAllAction();
    const anime = O.clips[an] && O.clips[an].fixe == null;   // vraie animation jouée (sinon image fixe)
    if (c) {c.reset().play(); O.mixer.setTime((anime ? Math.min(t, .999) : (c.fixe || 0)) * c.getClip().duration);}
    if (anime) {O.outer.updateMatrixWorld(true); return;}   // vraie animation : pas de mouvement ajouté
  }
  if (an === 'idle') O.inner.scale.set(k * (1 - .006 * s2), k * (1 + .015 * s2), k * (1 - .006 * s2));
  else if (an === 'atk') {const [pench, av] = coupAtk(t); O.outer.quaternion.setFromAxisAngle(O.lat, -pench * Math.PI / 180); O.outer.position.copy(O.avant).multiplyScalar(av * k);}
  else if (an === 'hit') {const u = Math.min(1, t * 3.2), a = (t < .31 ? Math.sin(Math.PI * .5 * u) : Math.cos((t - .31) / .69 * Math.PI * 1.5) * Math.exp(-(t - .31) * 3)) * 17;   // 03/12 : choc brusque en arrière puis retour amorti
    O.outer.quaternion.setFromAxisAngle(O.lat, a * Math.PI / 180); O.outer.position.copy(O.avant).multiplyScalar(-.1 * k * Math.max(0, a) / 17);}
  else if (an === 'die') {/* 03/12 : chancelle en arrière, bascule de plus en plus vite sur le flanc, petit rebond au sol (fin = couché à 88°) */
    const tt = Math.min(1, t), rec = tt < .18 ? 9 * Math.sin(Math.PI * .5 * tt / .18) : 9 * Math.max(0, 1 - (tt - .18) / .4),
      u = Math.max(0, Math.min(1, (tt - .18) / .62)), cote = tt < .8 ? 88 * u * u : 88 - 6 * Math.sin(Math.PI * (tt - .8) / .2);
    O.outer.quaternion.setFromAxisAngle(O.avant, cote * Math.PI / 180); QD.setFromAxisAngle(O.lat, rec * Math.PI / 180); O.outer.quaternion.multiply(QD);}
  else if (an === 'marche') {const g = Math.sin(2 * Math.PI * t); O.outer.quaternion.setFromAxisAngle(O.lat, 5 * g * Math.PI / 180); O.outer.position.y = .035 * k * Math.abs(Math.sin(2 * Math.PI * t));}   // héros au galop sur la carte
  O.outer.updateMatrixWorld(true);
  if (an !== 'idle' && an !== 'marche') {if (O.ech && !O.mixer) {O.outer.updateMatrixWorld(true); let mn = 1e9; const m = O.inner.matrixWorld; for (const v of O.ech) {_v.copy(v).applyMatrix4(m); if (_v.y < mn) mn = _v.y;} O.outer.position.y -= mn; O.outer.updateMatrixWorld(true); return;}
    _b.setFromObject(O.outer, !!O.mixer); O.outer.position.y -= _b.min.y; O.outer.updateMatrixWorld(true);}
}

function base(id) {return MODELES[id] !== undefined ? id : String(id).replace(/2$/, '');}
const peut = id => {if (!ren || perdu) return false; const b = base(id); if (!travail && ATT.length) ouvrier(); if (!OBJ[b]) {charger(b, b === 'cavalier'); return false;} return true;};

let tailleW = 0, tailleH = 0, perdu = false;
// toile de rendu à taille fixe (ne fait que grandir, par pas de 128 px) : chaque créature est rendue dans le coin haut-gauche
// (viewport) puis recopiée à sa taille. Redimensionner la toile WebGL à chaque créature coûtait ~17 ms sur le Mac (Iris Plus).
function taille(W, H) {
  if (W > tailleW || H > tailleH) {tailleW = Math.max(tailleW, Math.ceil(W / 128) * 128); tailleH = Math.max(tailleH, Math.ceil(H / 128) * 128); ren.setSize(tailleW, tailleH, false); STATS.redim++;}
  ren.setViewport(0, tailleH - H, W, H); return tailleH - H;
}
// image en cache la plus proche dans la même animation : servie quand le budget de rendus de cette image est épuisé,
// plutôt que de rebasculer sur la planche pré-rendue (clignotement)
function proche(id, an, qi, nq, rs) {
  for (let d = 1; d <= nq; d++) for (const q of [qi - d, qi + d]) {if (q < 0 || q > nq) continue; const e = CACHE.get(id + '|' + an + '|' + q + '|' + rs); if (e) return e;}
  return an !== 'idle' ? proche(id, 'idle', 0, 16, rs) : null;
}
function image(id0, an, t, ech, fond, forcer) {
  if (!ren || perdu) return null; const id = base(id0); const O = OBJ[id]; if (!O) {charger(id); return null;}
  const rs = Math.max(1, Math.min(2, Math.round(ech * 2) / 2)); if (!fond) O.rs = rs; const nq = an === 'idle' ? 16 : an === 'hit' || an === 'marche' ? 8 : 12; // instants par animation (assez pour un mouvement continu)
  const qi = Math.max(0, Math.min(nq, Math.round(t * nq)));
  const k = id + '|' + an + '|' + qi + '|' + rs;
  let e = CACHE.get(k); if (e) {CACHE.delete(k); CACHE.set(k, e); if (!fond) STATS.hits++; return e;}
  const now = performance.now(); if (now - budgetT > 30) {budgetT = now; budget = 0; budgetMs = 0;}
  if (!forcer && (budget >= (fond ? 1 : 2) || budgetMs > 6)) {if (fond) return null; const p = proche(id, an, qi, nq, rs); if (p) STATS.proches++; else STATS.nuls++; return p;} // au plus 2 rendus ou ~6 ms par image (02/12 : 4 rendus + retouches faisaient des images de 100-200 ms en début de combat sur le Mac)
  budget++;
  const mort = an === 'die', W = Math.round((mort ? O.FWm : O.FW) * rs), H = Math.round(O.FH * rs);
  const p0 = performance.now(); taille(W, H); const p1 = performance.now();
  for (const o of OUTERS) o.visible = false; O.outer.visible = true;
  poser(O, an, qi / nq); const p2 = performance.now();
  ren.setClearColor(0, 0); ren.clear(); ren.render(scene, mort ? O.camM : O.cam); const p3 = performance.now();
  O.outer.visible = false;
  let c; if (ren.domElement.transferToImageBitmap) {let oc = TOILES.get(W + 'x' + H); if (!oc) {oc = new OffscreenCanvas(W, H); TOILES.set(W + 'x' + H, oc); if (TOILES.size > 24) TOILES.delete(TOILES.keys().next().value);} oc.getContext('2d').drawImage(ren.domElement, 0, 0, W, H, 0, 0, W, H); c = oc.transferToImageBitmap();}
  else {c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(ren.domElement, 0, 0, W, H, 0, 0, W, H);}
  const p4 = performance.now(); STATS.msTaille += p1 - p0; STATS.msPose += p2 - p1; STATS.msRendu += p3 - p2; STATS.msCopie += p4 - p3;
  budgetMs += performance.now() - now; STATS.rendus++; STATS.msRendus += performance.now() - now;
  e = {c, w: W, h: H, ax: (mort ? O.AXm : O.AX) * rs, ay: O.AY * rs, pxu: PXU * rs};
  CACHE.set(k, e); cachePx += W * H;
  while (cachePx > MAXPX && CACHE.size > 1) {const [k0, e0] = CACHE.entries().next().value; CACHE.delete(k0); cachePx -= e0.w * e0.h; if (e0.c && e0.c.close) e0.c.close();}
  return e;
}
// armées des héros du joueur : chargées avant les gardes (elles seront de tous les combats)
const avancer = ids => {if (!ren || perdu) return; for (const id of new Set(ids.map(base))) if (MODELES[id] !== undefined && !OBJ[id]) charger(id, true);};
window.CRE3D = {pret, peut, image, preparer: preparerCombat, charge, urgent, avancer, etat: () => Object.assign({}, ETAT), stats: () => Object.assign({}, STATS, {cache: CACHE.size, cachePx, programmes: ren ? ren.info.programs.length : 0}), cales: () => Object.fromEntries(Object.entries(OBJ).map(([id, O]) => [id, +O.k.toFixed(4)]))};
