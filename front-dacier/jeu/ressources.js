// Front d'Acier — chargement des ressources (textures, modèles sculptés dans Blender, imposteurs d'arbres).
// En développement : fichiers du dossier jeu/ ; dans la page construite : blocs <script type="text/plain" id="r-…"> en base64.
'use strict';
FDA.res = (function () {
  var TEX = {}, MOD = {}, IMG = {};
  function bloc(id) { var e = document.getElementById(id); return e ? e.textContent.trim() : null; }
  function url(chemin, mime) {
    var id = 'r-' + chemin.replace(/[\/\.]/g, '_'), b = bloc(id);
    return b ? 'data:' + mime + ';base64,' + b : chemin;
  }
  function image(chemin) {
    if (IMG[chemin]) return IMG[chemin];
    var mime = /\.png$/.test(chemin) ? 'image/png' : /\.webp$/.test(chemin) ? 'image/webp' : 'image/jpeg';
    return (IMG[chemin] = new Promise(function (ok) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = url(chemin, mime); }));
  }
  function texture(nom, rep) {
    var k = nom + (rep || '');
    if (TEX[k]) return TEX[k];
    var t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    t.anisotropy = 4;
    image('tex/' + nom + '.jpg').then(function (im) { if (im) { t.image = im; t.needsUpdate = true; } });
    return (TEX[k] = t);
  }
  function json(chemin) {
    var b = bloc('r-' + chemin.replace(/[\/\.]/g, '_'));
    if (b) return Promise.resolve(JSON.parse(b));
    return fetch(chemin).then(function (r) { return r.json(); });
  }
  function dec(b64) { var s = atob(b64), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  // modèle : parties { nom, geo (BufferGeometry), pivot [x,y,z] }
  function modele(nom) {
    if (MOD[nom]) return MOD[nom];
    return (MOD[nom] = json('mod/' + nom + '.json').then(function (d) {
      var parts = d.parties.map(function (p) {
        var q = new Int16Array(dec(p.pos).buffer), n = new Int8Array(dec(p.nor).buffer), c = dec(p.col);
        var pos = new Float32Array(q.length), nor = new Float32Array(n.length);
        for (var i = 0; i < q.length; i++) { pos[i] = q[i] / 32767 * p.ech; nor[i] = n[i] / 127; }
        var g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(c.buffer), 4, true));
        g.computeBoundingSphere();
        return { nom: p.nom, geo: g, pivot: p.pivot };
      });
      return { nom: nom, parts: parts, boite: d.boite, meta: d.meta || {}, tri: d.triangles };
    }));
  }
  return { texture: texture, image: image, json: json, modele: modele, url: url };
})();
