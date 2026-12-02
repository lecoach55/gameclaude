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
  gobelin: 61, orque: 61, ogre: 61, cyclope: {r: 30, clips: {idle: 'Idle'}}, roc: -60, behemoth: 61};
// {r, clips} : modèle animé (squelette gardé dans le GLB) — les poses nommées jouent les vraies animations, les autres
// prennent la première image de « idle » plus le mouvement du corps entier
const rot = id => typeof MODELES[id] === 'number' ? MODELES[id] : MODELES[id].r;
const PITCH = .42, PXU = 168 / 2.35; // 71,5 px par unité, comme toutes les planches (pack.py)
let ren = null, scene = null;
const OBJ = {}, CACHE = new Map(), MAXPX = 30e6; // cache borné en pixels (~120 Mo, ×3 avec les versions retouchée et ombre de sprites.js) : les grandes bêtes ont de grandes images
let cachePx = 0;
let budget = 0, budgetT = 0, budgetMs = 0;

const b64 = s => {const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer;};

const pret = (async () => {
  try {
    const els = Object.keys(MODELES).map(id => [id, document.getElementById('c3r-' + id)]).filter(x => x[1]);
    if (!els.length || /[?&]viv=0/.test(location.search)) return false; // viv=0 : ni décodage ni calage (démarrage plus rapide)
    ren = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
    ren.setPixelRatio(1); ren.outputColorSpace = THREE.SRGBColorSpace; ren.toneMapping = THREE.ACESFilmicToneMapping;
    ren.toneMappingExposure = 1.45;
    // contexte WebGL perdu (veille, pilote) : plus de rendus vides mis en cache, retour aux planches
    ren.domElement.addEventListener('webglcontextlost', ev => {ev.preventDefault(); perdu = true; CACHE.clear(); cachePx = 0;});
    scene = new THREE.Scene(); const pm = new THREE.PMREMGenerator(ren);
    // ciel uniforme chaud comme le monde Blender des planches (bpy_outils.lumieres_studio : (.60, .58, .52) × .6) :
    // les métaux y prennent des reflets dorés au lieu de l'argent froid d'une pièce blanche
    const ciel = new THREE.Scene(); ciel.add(new THREE.Mesh(new THREE.SphereGeometry(10, 16, 8), new THREE.MeshBasicMaterial({color: new THREE.Color(.60, .58, .52).multiplyScalar(.9), side: THREE.BackSide})));
    const rm = new RoomEnvironment(); rm.scale.setScalar(.6); ciel.add(rm);
    scene.environment = pm.fromScene(ciel, .04).texture;
    scene.add(new THREE.HemisphereLight(0xfff2dc, 0x3a2c20, .9));
    // lumières de bpy_outils.lumieres_studio (positions Three.js) : clé chaude, contre-jour froid, appoint chaud
    const key = new THREE.DirectionalLight(0xffe6c8, 3.0); key.position.set(-3, 5, 4); scene.add(key);
    const rim = new THREE.DirectionalLight(0xa8c6ff, 2.2); rim.position.set(3, 3, -4); scene.add(rim);
    const fill = new THREE.DirectionalLight(0xffd8a8, .8); fill.position.set(4, 1, 3); scene.add(fill);
    const L = new GLTFLoader();
    for (const [id, el] of els) {
      try {
        const g = await L.parseAsync(b64(el.textContent.trim()), ''); el.textContent = '';
        OBJ[id] = await preparer(id, g.scene, g.animations || []);
      } catch (e) {console.warn('créature 3D', id, e);}
    }
    return Object.keys(OBJ).length > 0;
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
    for (const an in cfg) {const c = anims.find(a => a.name === cfg[an]); if (c) clips[an] = mixer.clipAction(c);}
    if (clips.idle) {clips.idle.play(); mixer.setTime(0);}
  }
  // modèle animé : remis à l'échelle ici (pieds à l'origine, hauteur 1), les modèles figés l'ont été dans Blender
  if (mixer) {sc.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(sc, true), h = Math.max(1e-6, b.max.y - b.min.y);
    const n = new THREE.Group(); n.add(sc); sc.scale.multiplyScalar(1 / h); sc.position.set(-(b.min.x + b.max.x) / 2 / h, -b.min.y / h, -(b.min.z + b.max.z) / 2 / h);
    sc = n;}
  sc.traverse(o => {if (o.isMesh) {o.frustumCulled = false; const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const mt of ms) {if (mt.map) mt.map.anisotropy = 4; if (mt.transparent && mt.opacity > .95) {mt.transparent = false; mt.alphaTest = .5;}}}});
  const inner = new THREE.Group(); inner.add(sc);
  const av0 = devinerAvant(sc);
  const yaw = rot(id) * Math.PI / 180;
  inner.rotation.y = yaw;
  const outer = new THREE.Group(); outer.add(inner); outer.visible = false; scene.add(outer);
  const avant = av0.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).normalize();
  const lat = avant.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
  // cadre : au moins 168 × 168 px (2,35 u), assez large pour les grandes bêtes de la planche et l'élan de l'attaque
  const D = (typeof SPR3D !== 'undefined') && SPR3D[id];
  const FW = Math.max(168, Math.round((D ? D.w : 0) * 1.6)), FH = Math.max(168, Math.round((D ? D.h : 0) * 1.3)), U = FH / PXU;
  const cam = new THREE.OrthographicCamera(-U * FW / FH / 2, U * FW / FH / 2, U / 2, -U / 2, .1, 60);
  const cz = U * .38; cam.position.set(0, Math.sin(PITCH) * 12 + cz, Math.cos(PITCH) * 12); cam.lookAt(0, cz, 0); cam.updateMatrixWorld(true);
  const p = new THREE.Vector3(0, 0, 0).project(cam);
  const O = {outer, inner, avant, lat, mixer, clips, k: 2.0, cam, FW, FH, AX: (p.x + 1) / 2 * FW, AY: (1 - p.y) / 2 * FH};
  O.k = await caler(id, O);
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
  const cible = await aireSprite(id); let k = 2.0; if (!cible) return k;
  const {FW, FH} = O;
  for (let it = 0; it < 4; it++) {
    poser(O, 'idle', 0, k); taille(FW, FH);
    for (const x in OBJ) OBJ[x].outer.visible = false; O.outer.visible = true;
    ren.setClearColor(0, 0); ren.clear(); ren.render(scene, O.cam); O.outer.visible = false;
    const gl = ren.getContext(), px = new Uint8Array(FW * FH * 4); gl.readPixels(0, 0, FW, FH, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const a = aire(px, FW * FH); if (!a) break;
    const f = Math.sqrt(cible / a); k *= Math.min(1.6, Math.max(.6, f)); if (Math.abs(f - 1) < .015) break;
  }
  return k;
}

const _b = new THREE.Box3();
// poses de remplacement (pose_remplacement de planche_sprites.py) : corps entier, reste posé au sol
function poser(O, an, t, k = O.k) {
  const s = Math.sin(Math.PI * t), s2 = Math.sin(2 * Math.PI * t);
  O.inner.scale.set(k, k, k); O.outer.position.set(0, 0, 0); O.outer.quaternion.identity();
  if (O.mixer) {
    const c = O.clips[an] || O.clips.idle; O.mixer.stopAllAction();
    if (c) {c.reset().play(); O.mixer.setTime(O.clips[an] ? Math.min(t, .999) * c.getClip().duration : 0);}
    if (O.clips[an]) {O.outer.updateMatrixWorld(true); return;}   // vraie animation : pas de mouvement ajouté
    if (an === 'idle') {O.outer.updateMatrixWorld(true); return;}
  }
  if (an === 'idle') O.inner.scale.set(k * (1 - .006 * s2), k * (1 + .015 * s2), k * (1 - .006 * s2));
  else if (an === 'atk') {O.outer.quaternion.setFromAxisAngle(O.lat, -14 * s * Math.PI / 180); O.outer.position.copy(O.avant).multiplyScalar(.14 * k * s);}
  else if (an === 'hit') {O.outer.quaternion.setFromAxisAngle(O.lat, 10 * s * Math.PI / 180); O.outer.position.copy(O.avant).multiplyScalar(-.06 * k * s);}
  else if (an === 'die') O.outer.quaternion.setFromAxisAngle(O.avant, 88 * Math.pow(Math.min(1, t), 1.5) * Math.PI / 180);
  O.outer.updateMatrixWorld(true);
  if (an !== 'idle') {_b.setFromObject(O.outer, !!O.mixer); O.outer.position.y -= _b.min.y; O.outer.updateMatrixWorld(true);}
}

function base(id) {return OBJ[id] ? id : String(id).replace(/2$/, '');}
const peut = id => !!ren && !!OBJ[base(id)];

let tailleW = 0, tailleH = 0, perdu = false;
function taille(W, H) {if (W !== tailleW || H !== tailleH) {ren.setSize(W, H, false); tailleW = W; tailleH = H;}}
// image en cache la plus proche dans la même animation : servie quand le budget de rendus de cette image est épuisé,
// plutôt que de rebasculer sur la planche pré-rendue (clignotement)
function proche(id, an, qi, nq, rs) {
  for (let d = 1; d <= nq; d++) for (const q of [qi - d, qi + d]) {if (q < 0 || q > nq) continue; const e = CACHE.get(id + '|' + an + '|' + q + '|' + rs); if (e) return e;}
  return an !== 'idle' ? proche(id, 'idle', 0, 16, rs) : null;
}
function image(id0, an, t, ech) {
  if (!ren || perdu) return null; const id = base(id0); const O = OBJ[id]; if (!O) return null;
  const rs = Math.max(1, Math.min(2, Math.round(ech * 2) / 2)); const nq = an === 'idle' ? 16 : an === 'hit' ? 8 : 12; // instants par animation (assez pour un mouvement continu)
  const qi = Math.max(0, Math.min(nq, Math.round(t * nq)));
  const k = id + '|' + an + '|' + qi + '|' + rs;
  let e = CACHE.get(k); if (e) {CACHE.delete(k); CACHE.set(k, e); return e;}
  const now = performance.now(); if (now - budgetT > 30) {budgetT = now; budget = 0; budgetMs = 0;}
  if (budget >= 4 || budgetMs > 7) return proche(id, an, qi, nq, rs); // au plus 4 rendus ou ~7 ms par image : pas d'à-coup
  budget++;
  const W = Math.round(O.FW * rs), H = Math.round(O.FH * rs);
  taille(W, H);
  for (const x in OBJ) OBJ[x].outer.visible = x === id;
  poser(O, an, qi / nq);
  ren.setClearColor(0, 0); ren.clear(); ren.render(scene, O.cam);
  O.outer.visible = false;
  const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(ren.domElement, 0, 0);
  budgetMs += performance.now() - now;
  e = {c, w: W, h: H, ax: O.AX * rs, ay: O.AY * rs, pxu: PXU * rs};
  CACHE.set(k, e); cachePx += W * H;
  while (cachePx > MAXPX && CACHE.size > 1) {const [k0, e0] = CACHE.entries().next().value; CACHE.delete(k0); cachePx -= e0.w * e0.h;}
  return e;
}
window.CRE3D = {pret, peut, image};
