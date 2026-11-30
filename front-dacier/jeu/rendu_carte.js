// Front d'Acier — carte de campagne en 3D (relief, provinces peintes, villes, forêts, armées).
'use strict';
FDA.RC = (function () {
  var D = FDA, R = null, CW = D.CARTE.CW, CH = D.CARTE.CH, K = 10; // 1 case = 10 unités
  var SOL = new THREE.Vector3(-0.5, 0.75, 0.35).normalize();

  // poids de relief par case (montagne, colline, terre/mer), lissés pour que les provinces se fondent sans falaise
  function poids(G) {
    if (R.poids) return R.poids;
    var m = new Float32Array(CW * CH), c = new Float32Array(CW * CH), t = new Float32Array(CW * CH);
    for (var k = 0; k < CW * CH; k++) { var P = G.cases[k]; if (P < 0) { t[k] = 0; continue; } t[k] = 1; var tt = G.provinces[P].terrain; m[k] = tt === 'montagne' ? 1 : 0; c[k] = tt === 'colline' ? 1 : 0; }
    function flou(a, r) { for (var pass = 0; pass < 3; pass++) { var b = new Float32Array(CW * CH); for (var y = 0; y < CH; y++) for (var x = 0; x < CW; x++) { var s = 0, n = 0; for (var d = -r; d <= r; d++) { var X = x + d; if (X >= 0 && X < CW) { s += a[y * CW + X]; n++; } } b[y * CW + x] = s / n; } var c2 = new Float32Array(CW * CH); for (var y2 = 0; y2 < CH; y2++) for (var x2 = 0; x2 < CW; x2++) { var s2 = 0, n2 = 0; for (var d2 = -r; d2 <= r; d2++) { var Y = y2 + d2; if (Y >= 0 && Y < CH) { s2 += b[Y * CW + x2]; n2++; } } c2[y2 * CW + x2] = s2 / n2; } a = c2; } return a; }
    R.poids = { m: flou(m, 3), c: flou(c, 3), t: flou(t, 1) };
    return R.poids;
  }
  function bil(a, x, y) { x = Math.max(0, Math.min(CW - 1.001, x)); y = Math.max(0, Math.min(CH - 1.001, y)); var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; return a[j * CW + i] * (1 - u) * (1 - v) + a[j * CW + i + 1] * u * (1 - v) + a[(j + 1) * CW + i] * (1 - u) * v + a[(j + 1) * CW + i + 1] * u * v; }
  function haut(G, x, y) { // x,y en cases
    var br = R.br, W = poids(G), n = br(x / 14, y / 14, 5), terre = bil(W.t, x, y);
    var h = 3 + n * 10;
    h += Math.pow(br(x / 6 + 3, y / 6, 4), 1.5) * 70 * bil(W.m, x, y);
    h += br(x / 5, y / 5 + 9, 3) * 20 * bil(W.c, x, y);
    h = h * Math.min(1, terre * 1.6) - (1 - Math.min(1, terre * 2)) * (6 + n * 6);
    var bd = Math.min(x, CW - x, y, CH - y) + (br(x / 7 + 40, y / 7, 2) - 0.5) * 4 + (br(x / 3 + 11, y / 3 + 5, 2) - 0.5) * 2.5; if (bd < 5) h = h * Math.max(0, bd) / 5 - (5 - bd) * 1.6;
    return h;
  }
  function provAt(G, x, y) { x = Math.max(0, Math.min(CW - 1, Math.round(x))); y = Math.max(0, Math.min(CH - 1, Math.round(y))); return G.cases[y * CW + x]; }

  function construire(G, cv, opts) {
    var rd = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
    rd.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); rd.toneMapping = THREE.ACESFilmicToneMapping; rd.outputColorSpace = THREE.SRGBColorSpace;
    rd.shadowMap.enabled = true; rd.shadowMap.type = THREE.PCFSoftShadowMap; rd.shadowMap.autoUpdate = false;
    var scene = new THREE.Scene(), ciel = new THREE.Color('#9fb3c2'); scene.background = ciel; scene.fog = new THREE.Fog(ciel, 950, 2200);
    var cam = new THREE.PerspectiveCamera(40, 1, 5, 8000);
    scene.add(new THREE.HemisphereLight('#d6e2ea', '#4c4636', 1.15));
    var sol = new THREE.DirectionalLight('#fff0d8', 2.4); sol.position.copy(SOL).multiplyScalar(1500).add(new THREE.Vector3(800, 0, 550)); sol.target.position.set(800, 0, 550);
    sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); var sc = sol.shadow.camera; sc.left = -1000; sc.right = 1000; sc.top = 800; sc.bottom = -800; sc.far = 4000; sol.shadow.bias = -0.0008;
    scene.add(sol, sol.target);
    R = { ombresJusqua: performance.now() + 6000, G: G, rd: rd, scene: scene, cam: cam, br: D.bruit(G.graine + 99), opts: opts, cible: new THREE.Vector3(800, 0, 550), dist: 820, yaw: 0, sel: null, armSel: null, etq: [], cles: {} };
    // relief
    var g = new THREE.PlaneGeometry(CW * K, CH * K, CW * 2, CH * 2); g.rotateX(-Math.PI / 2); g.translate(CW * K / 2, 0, CH * K / 2);
    var p = g.attributes.position;
    for (var i = 0; i < p.count; i++) p.setY(i, haut(G, p.getX(i) / K, p.getZ(i) / K));
    g.computeVertexNormals();
    R.calque = document.createElement('canvas'); R.calque.width = CW * 4; R.calque.height = CH * 4;
    R.texCalque = new THREE.CanvasTexture(R.calque); R.texCalque.colorSpace = THREE.SRGBColorSpace; R.texCalque.flipY = false;
    var mat = new THREE.MeshStandardMaterial({ map: D.res.texture('pre', 1), roughness: 0.95 });
    var U = { tCalque: { value: R.texCalque }, tForet: { value: D.res.texture('foret', 1) }, tRoche: { value: D.res.texture('terre', 1) }, tSable: { value: D.res.texture('sable', 1) } };
    mat.userData.uniforms = U;
    mat.onBeforeCompile = function (sh) {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM; varying vec3 vN;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvM=(modelMatrix*vec4(transformed,1.)).xyz; vN=normal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vM; varying vec3 vN; uniform sampler2D tCalque,tForet,tRoche,tSable;')
        .replace('#include <map_fragment>', [
          'vec2 uv = vM.xz/60.0; vec3 c = texture2D(map, uv).rgb; c = mix(c, vec3(dot(c,vec3(.3,.59,.11)))*vec3(1.25,1.6,.7)*1.2, .75);',
          'c = mix(c, texture2D(tRoche, uv*0.7).rgb*vec3(.9,.88,.85), smoothstep(30.,60.,vM.y)*0.8 + smoothstep(.25,.5,1.-vN.y)*0.6);',
          'c = mix(c, vec3(.92,.93,.95), smoothstep(62.,80.,vM.y));',
          'float bordC = smoothstep(0.5, 4.5, min(min(vM.x, ' + (CW * K) + '.-vM.x), min(vM.z, ' + (CH * K) + '.-vM.z))/' + K + '.);',
          'c = mix(c, texture2D(tSable, uv*2.).rgb, smoothstep(4.,0.5,vM.y)*bordC); c = mix(c, vec3(.12,.2,.22), smoothstep(1.5,-3.,vM.y)*(1.-bordC));',
          'vec4 k = texture2D(tCalque, vM.xz/vec2(' + (CW * K) + '.,' + (CH * K) + '.));',
          'c = mix(c, k.rgb, k.a);',
          'diffuseColor.rgb *= c*1.1;'].join('\n'));
    };
    R.ter = new THREE.Mesh(g, mat); R.ter.receiveShadow = true; scene.add(R.ter);
    // mer
    // mer : hauts-fonds clairs près des côtes, bleu profond au large (masque des terres flouté)
    var pr = new Float32Array(CW * CH); for (var q = 0; q < CW * CH; q++) pr[q] = G.cases[q] >= 0 ? 1 : 0;
    for (var pass = 0; pass < 4; pass++) { var nv = new Float32Array(CW * CH); for (var yy = 0; yy < CH; yy++) for (var xx = 0; xx < CW; xx++) { var sm = 0, nn = 0; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) { var X = xx + dx, Y = yy + dy; if (X < 0 || Y < 0 || X >= CW || Y >= CH) { nn++; continue; } sm += pr[Y * CW + X]; nn++; } nv[yy * CW + xx] = Math.max(pr[yy * CW + xx] * 0, sm / nn); } pr = nv; }
    var pd = new Uint8Array(CW * CH * 4); for (var q2 = 0; q2 < CW * CH; q2++) { pd[q2 * 4] = Math.min(255, pr[q2] * 400); pd[q2 * 4 + 3] = 255; }
    var tPr = new THREE.DataTexture(pd, CW, CH); tPr.magFilter = tPr.minFilter = THREE.LinearFilter; tPr.needsUpdate = true;
    var matEau = new THREE.MeshStandardMaterial({ color: '#28566a', roughness: 0.22, metalness: 0.1, transparent: true, opacity: 0.94 });
    var UE = { tPr: { value: tPr }, tailleC: { value: new THREE.Vector2(CW * K, CH * K) } }; matEau.userData.uniforms = UE;
    matEau.onBeforeCompile = function (sh) {
      Object.assign(sh.uniforms, UE);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMe;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvMe=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMe; uniform sampler2D tPr; uniform vec2 tailleC;')
        .replace('#include <color_fragment>', '#include <color_fragment>\nvec2 uvE = vMe.xz/tailleC; float pres = (uvE.x<0.||uvE.y<0.||uvE.x>1.||uvE.y>1.) ? 0. : texture2D(tPr, uvE).r; pres *= smoothstep(0.004, 0.03, min(min(uvE.x, 1.-uvE.x), min(uvE.y, 1.-uvE.y))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36,.6,.6), smoothstep(.05,.6,pres)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8,.85,.8), smoothstep(.62,.8,pres)*0.5);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec2 qv = vMe.xz; vec2 hv = vec2(sin(qv.x*0.11+qv.y*0.05)+0.6*sin(qv.x*0.31-qv.y*0.23)+0.35*sin(qv.y*0.57+qv.x*0.13), cos(qv.y*0.09-qv.x*0.04)+0.6*cos(qv.y*0.27+qv.x*0.19)+0.35*cos(qv.x*0.61-qv.y*0.17)); normal = normalize(normal + (viewMatrix*vec4(hv.x*0.09, 0., hv.y*0.09, 0.)).xyz);');
    };
    var eau = new THREE.Mesh(new THREE.PlaneGeometry(CW * K * 5, CH * K * 5), matEau);
    eau.rotation.x = -Math.PI / 2; eau.position.set(CW * K / 2, 0.8, CH * K / 2); scene.add(eau);
    villesEtForets(G, scene);
    R.armeesObj = new THREE.Group(); scene.add(R.armeesObj);
    D.res.modele('char').then(function (md) { R.modeleChar = md; majArmees(); });
    peindre();
    entrees(cv);
    window.addEventListener('resize', redim); redim();
    var t0 = performance.now();
    (function boucle(now) { if (!R || R.rd !== rd) return; var dt = Math.min(0.1, (now - t0) / 1000); t0 = now; image(dt); R.raf = requestAnimationFrame(boucle); })(t0);
  }

  function villesEtForets(G, scene) {
    var r = D.rng(G.graine + 5), maisons = [], tours = [], arbres = [];
    G.provinces.forEach(function (P) {
      var n = P.niv * 9 + (P.capitale ? 16 : 0);
      for (var i = 0; i < n; i++) {
        var a = r() * 6.283, d = Math.sqrt(r()) * (8 + P.niv * 7), x = (P.cx + 0.5) * K + Math.cos(a) * d, z = (P.cy + 0.5) * K + Math.sin(a) * d;
        var h = haut(G, x / K, z / K); if (h < 1) continue;
        (P.capitale && d < 14 && r() < 0.6 ? tours : maisons).push([x, h, z, r()]);
      }
    });
    for (var y = 0; y < CH; y++) for (var x = 0; x < CW; x++) {
      var pid = G.cases[y * CW + x]; if (pid < 0) continue;
      var t = G.provinces[pid].terrain, dens = t === 'foret' ? 0.55 : t === 'montagne' ? 0.25 : t === 'colline' ? 0.2 : 0.06;
      var n = R.br(x / 4 + 20, y / 4, 3); if (n < 1 - dens) continue;
      for (var k = 0; k < 2; k++) { var px = (x + r()) * K, pz = (y + r()) * K, h2 = haut(G, px / K, pz / K); if (h2 > 1.5 && h2 < 60) arbres.push([px, h2, pz, r()]); }
    }
    var M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), C = new THREE.Color();
    function inst(geo, mat, L, f) { if (!L.length) return; var im = new THREE.InstancedMesh(geo, mat, L.length); L.forEach(function (o, i) { f(o, i, im); im.setMatrixAt(i, M); }); im.castShadow = im.receiveShadow = true; scene.add(im); return im; }
    // maisons et immeubles sculptés dans Blender, à l'échelle de la carte
    var matB = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
    [['maison', maisons, 0.55], ['immeuble', tours, 0.42]].forEach(function (d) {
      if (!d[1].length) return;
      D.res.modele(d[0]).then(function (md) {
        md.parts.forEach(function (p) {
          var im = new THREE.InstancedMesh(p.geo, matB, d[1].length);
          d[1].forEach(function (o, i) { Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), o[3] * 6.28); var s = d[2] * (0.85 + o[3] * 0.3); M.compose(V.set(o[0], o[1] - 0.3, o[2]), Q, S.set(s, s * (d[0] === 'immeuble' ? 1 + o[3] : 1), s)); im.setMatrixAt(i, M); C.setHSL(0.08, 0.12, 0.78 + o[3] * 0.2); im.setColorAt(i, C); });
          im.castShadow = im.receiveShadow = true; scene.add(im);
        });
      });
    });
    // arbres : imposteurs Poly Haven face à la caméra (comme sur le champ de bataille)
    D.res.json('imp/imp.json').then(function (info) {
      ['feuillu_a_h', 'sapin_a_h', 'feuillu_b_h'].forEach(function (ty, ti) {
        var L = arbres.filter(function (o, i) { return i % 3 === ti; }); if (!L.length) return;
        var I = info[ty], hm = 9, lm = hm * I.w / I.h;
        var geo = new THREE.PlaneGeometry(lm, hm); geo.translate((0.5 - I.px / I.w) * lm, hm / 2 - hm * (1 - I.py / I.h), 0);
        var nrm = geo.attributes.normal; for (var q = 0; q < nrm.count; q++) nrm.setXYZ(q, 0, 1, 0);
        var tex = new THREE.Texture(); tex.colorSpace = THREE.SRGBColorSpace;
        D.res.image('imp/' + ty + '.webp').then(function (imj) { if (imj) { tex.image = imj; tex.needsUpdate = true; } });
        var mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.45, side: THREE.DoubleSide });
        mat.onBeforeCompile = function (sh) {
          sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', ['vec3 cI = (instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float sI = length(instanceMatrix[0].xyz);', 'vec3 camR = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]));', 'vec3 wp = cI + camR*position.x*sI + vec3(0.,1.,0.)*position.y*sI;', 'vec4 mvPosition = viewMatrix*vec4(wp,1.0); gl_Position = projectionMatrix*mvPosition;'].join('\n'));
        };
        var im = new THREE.InstancedMesh(geo, mat, L.length);
        L.forEach(function (o, i) { var s = 0.65 + o[3] * 0.5; M.makeScale(s, s, s); M.setPosition(o[0], o[1] - 0.3, o[2]); im.setMatrixAt(i, M); C.setHSL(0.22, 0.12, 0.45 + o[3] * 0.2); im.setColorAt(i, C); });
        im.frustumCulled = false; scene.add(im);
      });
    });
  }

  // calque des provinces (couleur du propriétaire, frontières, sélection, cibles possibles)
  function peindre() {
    var G = R.G, c = R.calque, g = c.getContext('2d'), w = c.width, h = c.height, img = g.createImageData(w, h), d = img.data;
    var coul = {}; Object.keys(D.FACTIONS).forEach(function (f) { var x = new THREE.Color(D.FACTIONS[f].coul); coul[f] = [x.r * 255, x.g * 255, x.b * 255]; });
    var cibles = {}; if (R.armSel) G.provinces[R.armSel.prov].voisins.forEach(function (v) { cibles[v] = 1; });
    var ids = R.ids;
    if (!ids) { ids = R.ids = new Int16Array(w * h); for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var j = (R.br(x / 9, y / 9, 2) - 0.5) * 2.2; ids[y * w + x] = provAt(G, x / 4 - 0.5 + j, y / 4 - 0.5 + j * 0.7); } }
    for (var y2 = 0; y2 < h; y2++) for (var x2 = 0; x2 < w; x2++) {
      var k = y2 * w + x2, id = ids[k], o = k * 4; if (id < 0) { d[o + 3] = 0; continue; }
      var P = G.provinces[id], cc = coul[P.prop], a = P.prop === 'neu' ? 0.05 : 0.13;
      var bord = (x2 < w - 1 && ids[k + 1] !== id) || (y2 < h - 1 && ids[k + w] !== id) || (x2 > 0 && ids[k - 1] !== id) || (y2 > 0 && ids[k - w] !== id);
      var bord2 = !bord && P.prop !== 'neu' && ((x2 < w - 2 && ids[k + 2] !== id) || (y2 < h - 2 && ids[k + 2 * w] !== id) || (x2 > 1 && ids[k - 2] !== id) || (y2 > 1 && ids[k - 2 * w] !== id));
      var bord3 = !bord && !bord2 && P.prop !== 'neu' && ((x2 < w - 4 && ids[k + 4] !== id) || (y2 < h - 4 && ids[k + 4 * w] !== id) || (x2 > 3 && ids[k - 4] !== id) || (y2 > 3 && ids[k - 4 * w] !== id));
      var autreProp = bord && [k + 1, k + w, k - 1, k - w].some(function (q) { var v = ids[q]; return v >= 0 && G.provinces[v] && G.provinces[v].prop !== P.prop; });
      if (bord) { d[o] = autreProp ? cc[0] * 0.7 : 30; d[o + 1] = autreProp ? cc[1] * 0.7 : 30; d[o + 2] = autreProp ? cc[2] * 0.7 : 30; d[o + 3] = autreProp ? 235 : 110; }
      else if (bord2) { d[o] = cc[0] * 0.85 + 30; d[o + 1] = cc[1] * 0.85 + 30; d[o + 2] = cc[2] * 0.85 + 30; d[o + 3] = 150; }
      else if (bord3) { d[o] = cc[0]; d[o + 1] = cc[1]; d[o + 2] = cc[2]; d[o + 3] = 60; }
      else { d[o] = cc[0]; d[o + 1] = cc[1]; d[o + 2] = cc[2]; d[o + 3] = a * 255; }
      if (R.sel === id) { // sélection façon Crusader Kings : liseré blanc lumineux, intérieur à peine éclairci
        var bS = bord || (x2 < w - 2 && ids[k + 2] !== id) || (y2 < h - 2 && ids[k + 2 * w] !== id) || (x2 > 1 && ids[k - 2] !== id) || (y2 > 1 && ids[k - 2 * w] !== id);
        var bS2 = !bS && ((x2 < w - 4 && ids[k + 4] !== id) || (y2 < h - 4 && ids[k + 4 * w] !== id) || (x2 > 3 && ids[k - 4] !== id) || (y2 > 3 && ids[k - 4 * w] !== id));
        if (bS) { d[o] = 250; d[o + 1] = 248; d[o + 2] = 238; d[o + 3] = 250; }
        else if (bS2) { d[o] = 245; d[o + 1] = 240; d[o + 2] = 215; d[o + 3] = 120; }
        else { d[o] = d[o] * 0.7 + 255 * 0.3; d[o + 1] = d[o + 1] * 0.7 + 245 * 0.3; d[o + 2] = d[o + 2] * 0.7 + 215 * 0.3; d[o + 3] = Math.max(d[o + 3], 60); }
      }
      if (cibles[id] && !bord) { var ennemi = P.prop !== R.armSel.fac; d[o] = ennemi ? 235 : 150; d[o + 1] = ennemi ? 120 : 210; d[o + 2] = ennemi ? 90 : 140; d[o + 3] = 70; }
    }
    g.putImageData(img, 0, 0);
    // routes entre les villes voisines (courbes douces), dessinées par-dessus
    var fait = {}, rr = D.rng(G.graine + 3);
    g.lineCap = 'round';
    G.provinces.forEach(function (P) { P.voisins.forEach(function (v) {
      var k = Math.min(P.id, v) + '-' + Math.max(P.id, v); if (fait[k]) return; fait[k] = 1;
      var Q = G.provinces[v], x0 = (P.cx + 0.5) * 4, y0 = (P.cy + 0.5) * 4, x1 = (Q.cx + 0.5) * 4, y1 = (Q.cy + 0.5) * 4;
      var mx = (x0 + x1) / 2 + (rr() - 0.5) * 24, my = (y0 + y1) / 2 + (rr() - 0.5) * 24;
      var autoroute = P.capitale || Q.capitale;
      g.strokeStyle = 'rgba(40,32,22,.35)'; g.lineWidth = autoroute ? 2.2 : 1.5; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke();
      g.strokeStyle = autoroute ? 'rgba(150,135,105,.75)' : 'rgba(130,115,90,.5)'; g.lineWidth = autoroute ? 1.1 : 0.7; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke();
    }); });
    // flèches de mouvement façon Total War : rouge = attaque, vert = déplacement
    if (R.armSel && !R.armSel.bouge) {
      var P0 = G.provinces[R.armSel.prov], sx = (P0.cx + 0.5) * 4, sy = (P0.cy + 0.5) * 4;
      P0.voisins.forEach(function (v) {
        var Q = G.provinces[v], ex = (Q.cx + 0.5) * 4, ey = (Q.cy + 0.5) * 4, dx = ex - sx, dy = ey - sy, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
        var a0x = sx + ux * 14, a0y = sy + uy * 14, a1x = ex - ux * 16, a1y = ey - uy * 16, mx = (a0x + a1x) / 2 - uy * L * 0.12, my = (a0y + a1y) / 2 + ux * L * 0.12;
        var hostile = Q.prop !== R.armSel.fac || D.armeesEn(G, v).some(function (x) { return x.fac !== R.armSel.fac; });
        var paix = Q.prop !== R.armSel.fac && D.enPaix && D.enPaix(G, R.armSel.fac, Q.prop);
        var coul = paix ? 'rgba(200,200,200,.55)' : hostile ? 'rgba(215,60,40,.92)' : 'rgba(110,200,110,.9)';
        g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 7; g.beginPath(); g.moveTo(a0x, a0y); g.quadraticCurveTo(mx, my, a1x, a1y); g.stroke();
        g.strokeStyle = coul; g.lineWidth = 4.5; g.beginPath(); g.moveTo(a0x, a0y); g.quadraticCurveTo(mx, my, a1x, a1y); g.stroke();
        var tx = a1x - mx, ty = a1y - my, tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
        g.fillStyle = coul; g.beginPath(); g.moveTo(a1x + tx * 9, a1y + ty * 9); g.lineTo(a1x - ty * 7 - tx * 3, a1y + tx * 7 - ty * 3); g.lineTo(a1x + ty * 7 - tx * 3, a1y - tx * 7 - ty * 3); g.closePath(); g.fill();
      });
    }
    R.texCalque.needsUpdate = true;
    majNuages();
    etiquettes();
  }
  // brouillard de guerre façon Rome II : des nuages couvrent ce que l'on ne voit pas
  function majNuages() {
    var G = R.G; R.vis = D.provVisibles ? D.provVisibles(G) : null; if (!R.vis) return;
    if (!R.nuages) {
      var c = document.createElement('canvas'); c.width = CW; c.height = CH; R.nuagesCv = c;
      var t = new THREE.CanvasTexture(c); t.flipY = false; t.magFilter = t.minFilter = THREE.LinearFilter;
      var nb = document.createElement('canvas'); nb.width = nb.height = 256; var ng = nb.getContext('2d'), nd = ng.createImageData(256, 256), br = D.bruit(G.graine + 555);
      for (var yy = 0; yy < 256; yy++) for (var xx = 0; xx < 256; xx++) { var o2 = (yy * 256 + xx) * 4; nd.data[o2] = br(xx / 40, yy / 40, 5) * 255; nd.data[o2 + 1] = br(xx / 18 + 50, yy / 18, 4) * 255; nd.data[o2 + 2] = br(xx / 8 + 90, yy / 8, 3) * 255; nd.data[o2 + 3] = 255; }
      ng.putImageData(nd, 0, 0); var tN = new THREE.CanvasTexture(nb); tN.wrapS = tN.wrapT = THREE.MirroredRepeatWrapping;
      var U = { tVis: { value: t }, tBr: { value: tN }, uT: { value: 0 }, taille: { value: new THREE.Vector2(CW * K, CH * K) } };
      var m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fog: false,
        vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
        fragmentShader: ['uniform sampler2D tVis, tBr; uniform float uT; uniform vec2 taille; varying vec3 vW;',
          'void main(){ vec2 uv = vW.xz / taille; float cache = (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) ? 1. : 1. - texture2D(tVis, uv).r;',
          ' vec2 q = vW.xz; float n = texture2D(tBr, q / 900. + vec2(uT * .004, uT * .002)).r * .55 + texture2D(tBr, q / 700. - vec2(uT * .006, 0.)).g * .3 + texture2D(tBr, q / 500. + vec2(0., uT * .008)).b * .15;',
          ' n = smoothstep(.38, .66, n);',
          ' float a = smoothstep(.12, .85, cache) * (.4 + .5 * n);',
          ' vec3 col = mix(vec3(.58,.58,.6), vec3(.94,.9,.82), n);',
          ' gl_FragColor = vec4(col, a * .95); }'].join('\n') });
      var pl = new THREE.Mesh(new THREE.PlaneGeometry(CW * K * 3, CH * K * 3), m); pl.rotation.x = -Math.PI / 2; pl.position.set(CW * K / 2, 95, CH * K / 2); pl.renderOrder = 5;
      m.userData.uniforms = { tVis: U.tVis, tBr: U.tBr }; R.scene.add(pl); R.nuages = { m: m, U: U, t: t };
    }
    var g = R.nuagesCv.getContext('2d'), img = g.createImageData(CW, CH);
    for (var y = 0; y < CH; y++) for (var x = 0; x < CW; x++) { var id = G.cases[y * CW + x], o = (y * CW + x) * 4, v = id >= 0 && R.vis[id] ? 255 : 0; img.data[o] = img.data[o + 1] = img.data[o + 2] = v; img.data[o + 3] = 255; }
    var tmp = document.createElement('canvas'); tmp.width = CW; tmp.height = CH; tmp.getContext('2d').putImageData(img, 0, 0);
    g.clearRect(0, 0, CW, CH); g.filter = 'blur(3px)'; g.drawImage(tmp, 0, 0); g.filter = 'none';
    R.nuages.t.needsUpdate = true;
  }

  function etiquettes() {
    var cont = document.getElementById('etiquettes'); cont.innerHTML = ''; R.etq = [];
    R.G.provinces.forEach(function (P) {
      var e = document.createElement('div'); e.className = 'etq' + (P.capitale ? ' cap' : ''); if (R.vis && !R.vis[P.id]) e.style.opacity = '.45';
      e.innerHTML = (P.capitale ? '★ ' : '') + P.nom + '<small>' + D.TERRAINS[P.terrain].nom + (P.constr ? ' · chantier' : '') + '</small>';
      cont.appendChild(e); R.etq.push({ el: e, x: (P.cx + 0.5) * K, z: (P.cy + 0.5) * K + 22, y: haut(R.G, P.cx, P.cy + 2) + 4 });
    });
    R.G.armees.forEach(function (A) {
      if (R.vis && !R.vis[A.prov]) return;
      var P = R.G.provinces[A.prov], idx = R.G.armees.filter(function (B) { return B.prov === A.prov; }).indexOf(A);
      var e = document.createElement('div'); e.className = 'arm' + (R.armSel === A ? ' sel' : '');
      var f = D.FACTIONS[A.fac];
      e.innerHTML = '<div class="pl" style="background:' + f.coul + 'cc"><img class="emb" src="' + D.res.url('img/emb_' + A.fac + '.webp', 'image/webp') + '">' + A.unites.length + ' u.' + (A.bouge && A.fac === R.G.joueur ? ' ·' : '') + '</div><div class="mt"></div>';
      e.title = A.nom + ' — ' + f.court;
      e.onclick = function (ev) { ev.stopPropagation(); if (R.opts.clicArmee) R.opts.clicArmee(A); };
      cont.appendChild(e);
      var x = (P.cx + 0.5) * K + (idx - 0.5) * 42 + 14, z = (P.cy + 0.5) * K - 8;
      R.etq.push({ el: e, x: x, z: z, y: haut(R.G, x / K, z / K) + 26 });
    });
    majArmees();
  }

  function majArmees() {
    if (!R || !R.modeleChar) return;
    var sig = R.G.armees.filter(function (A) { return !R.vis || R.vis[A.prov]; }).map(function (A) { return A.id + ':' + A.prov + ':' + A.fac; }).join('|');
    if (sig === R.sigArmees) return; R.sigArmees = sig; R.ombresJusqua = performance.now() + 1500;
    R.armeesObj.clear();
    R.partage = R.partage || { mats: {}, drapG: new THREE.PlaneGeometry(9, 6), matG: new THREE.CylinderGeometry(0.3, 0.3, 18, 5), matM: new THREE.MeshStandardMaterial({ color: '#ccc' }) };
    var PT = R.partage;
    R.G.armees.forEach(function (A) {
      if (R.vis && !R.vis[A.prov]) return;
      var P = R.G.provinces[A.prov], idx = R.G.armees.filter(function (B) { return B.prov === A.prov; }).indexOf(A);
      var grp = new THREE.Group(), f = D.FACTIONS[A.fac];
      if (!PT.mats[A.fac]) PT.mats[A.fac] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, color: new THREE.Color(f.peinture[0] * 2.4, f.peinture[1] * 2.4, f.peinture[2] * 2.4) });
      R.modeleChar.parts.forEach(function (p) {
        var m = new THREE.Mesh(p.geo, PT.mats[A.fac]);
        m.position.set(p.pivot[0], p.pivot[1], p.pivot[2]); m.castShadow = true; grp.add(m);
      });
      var x = (P.cx + 0.5) * K + (idx - 0.5) * 42 + 14, z = (P.cy + 0.5) * K - 8;
      grp.scale.setScalar(3.6); var cib = new THREE.Vector3(x, haut(R.G, x / K, z / K), z); R.anc = R.anc || {}; grp.position.copy(R.anc[A.id] || cib); grp.userData.cible = cib; R.anc[A.id] = cib.clone();
      if (grp.position.distanceTo(cib) > 1) grp.lookAt(cib.x, grp.position.y, cib.z);
      else grp.rotation.y = A.fac === R.G.joueur ? Math.PI : 0;
      R.texDrap = R.texDrap || {};
      if (!R.texDrap[A.fac]) { (function (fac, F) { var c = document.createElement('canvas'); c.width = 96; c.height = 64; var g = c.getContext('2d'); g.fillStyle = F.coul; g.fillRect(0, 0, 96, 64); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 56, 96, 8); var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; R.texDrap[fac] = t; PT.mats['d' + fac] = new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide }); D.res.image('img/emb_' + fac + '.webp').then(function (im) { if (im) { g.drawImage(im, 26, 10, 44, 44); t.needsUpdate = true; } }); })(A.fac, f); }
      var drap = new THREE.Mesh(PT.drapG, PT.mats['d' + A.fac]); drap.position.set(4.5, 21, 0); grp.add(drap);
      var mt = new THREE.Mesh(PT.matG, PT.matM); mt.position.set(0, 13, 0); grp.add(mt);
      R.armeesObj.add(grp); grp.userData.A = A;
    });
  }

  function redim() { if (!R) return; var c = R.rd.domElement, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight; R.rd.setSize(w, h, false); R.cam.aspect = w / h; R.cam.updateProjectionMatrix(); }

  function image(dt) {
    var c = R.cles, v = R.dist * dt;
    var f = new THREE.Vector3(Math.sin(R.yaw), 0, -Math.cos(R.yaw)), dd = new THREE.Vector3(Math.cos(R.yaw), 0, Math.sin(R.yaw));
    if (c.ArrowUp || c.KeyW || c.KeyZ) R.cible.addScaledVector(f, v); if (c.ArrowDown || c.KeyS) R.cible.addScaledVector(f, -v);
    if (c.ArrowLeft || c.KeyA) R.cible.addScaledVector(dd, -v); if (c.ArrowRight || c.KeyD) R.cible.addScaledVector(dd, v);
    if (c.KeyQ) R.yaw -= dt; if (c.KeyE) R.yaw += dt;
    R.cible.x = Math.max(0, Math.min(CW * K, R.cible.x)); R.cible.z = Math.max(0, Math.min(CH * K, R.cible.z));
    var ang = 0.48 + 0.55 * Math.min(1, Math.max(0, (R.dist - 300) / 1800));
    R.cam.position.set(R.cible.x - Math.sin(R.yaw) * Math.cos(ang) * R.dist, Math.sin(ang) * R.dist, R.cible.z + Math.cos(R.yaw) * Math.cos(ang) * R.dist);
    R.cam.lookAt(R.cible);
    var bouge = performance.now() < (R.ombresJusqua || 0);
    R.armeesObj.children.forEach(function (g) { var c = g.userData.cible; if (c && g.position.distanceTo(c) > 0.5) { bouge = true; g.position.lerp(c, Math.min(1, dt * 1.6)); g.position.y = haut(R.G, g.position.x / K, g.position.z / K); } });
    R.armeesObj.children.forEach(function (g, i) { var m = g.children[g.children.length - 2]; if (m) m.rotation.y = Math.sin(performance.now() / 500 + i) * 0.25; });
    R.rd.shadowMap.needsUpdate = bouge;
    if (R.nuages) R.nuages.U.uT.value = performance.now() / 1000;
    R.rd.render(R.scene, R.cam);
    var w = R.rd.domElement.clientWidth, h = R.rd.domElement.clientHeight, V = new THREE.Vector3();
    R.etq.forEach(function (e) { V.set(e.x, e.y, e.z).project(R.cam); var vis = V.z < 1 && V.x > -1.1 && V.x < 1.1 && V.y > -1.1 && V.y < 1.1; e.el.style.display = vis ? '' : 'none'; if (vis) { e.el.style.left = ((V.x + 1) / 2 * w) + 'px'; e.el.style.top = ((1 - V.y) / 2 * h) + 'px'; } });
  }

  var ray = new THREE.Raycaster();
  function provSous(x, y) {
    var r = R.rd.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1), R.cam);
    var hit = ray.intersectObject(R.ter, false)[0]; if (!hit) return -1;
    return provAt(R.G, hit.point.x / K - 0.5, hit.point.z / K - 0.5);
  }
  function entrees(cv) {
    var bas = null, doigts = {};
    cv.oncontextmenu = function (e) { e.preventDefault(); };
    cv.onpointerdown = function (e) { cv.setPointerCapture(e.pointerId); doigts[e.pointerId] = { x: e.clientX, y: e.clientY }; var ks = Object.keys(doigts); if (ks.length === 2) { R.pince = { d: Math.hypot(doigts[ks[0]].x - doigts[ks[1]].x, doigts[ks[0]].y - doigts[ks[1]].y), dist: R.dist }; bas = null; return; } bas = { x: e.clientX, y: e.clientY, c: R.cible.clone(), b: e.button, yaw: R.yaw }; };
    cv.onpointermove = function (e) {
      if (doigts[e.pointerId]) doigts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (R.pince) { var ks = Object.keys(doigts); if (ks.length === 2) R.dist = Math.max(250, Math.min(2600, R.pince.dist * R.pince.d / Math.hypot(doigts[ks[0]].x - doigts[ks[1]].x, doigts[ks[0]].y - doigts[ks[1]].y))); return; }
      if (!bas) return; var dx = e.clientX - bas.x, dy = e.clientY - bas.y;
      if (bas.b === 1 || bas.b === 2) { R.yaw = bas.yaw + dx * 0.005; bas.glisse = true; return; }
      if (Math.hypot(dx, dy) > 6) bas.glisse = true;
      if (bas.glisse) { var s = R.dist / 900; var f = new THREE.Vector3(Math.sin(R.yaw), 0, -Math.cos(R.yaw)), dd = new THREE.Vector3(Math.cos(R.yaw), 0, Math.sin(R.yaw)); R.cible.copy(bas.c).addScaledVector(dd, -dx * s).addScaledVector(f, dy * s); }
    };
    cv.onpointerup = function (e) {
      delete doigts[e.pointerId]; if (R.pince) { if (!Object.keys(doigts).length) R.pince = null; return; }
      var b = bas; bas = null; if (!b || b.glisse) return;
      var id = provSous(e.clientX, e.clientY); if (id < 0) return;
      if (R.opts.clicProvince) R.opts.clicProvince(R.G.provinces[id], b.b === 2);
    };
    cv.onwheel = function (e) { e.preventDefault(); R.dist = Math.max(250, Math.min(2600, R.dist * (1 + Math.sign(e.deltaY) * 0.1))); };
  }

  return {
    ouvrir: function (G, opts) { this.fermer(); construire(G, document.getElementById('cvCarte'), opts); },
    fermer: function () { if (!R) return; if (R.partage) { R.partage.drapG.dispose(); R.partage.matG.dispose(); Object.keys(R.partage.mats).forEach(function (k) { R.partage.mats[k].dispose(); }); R.partage.matM.dispose(); } cancelAnimationFrame(R.raf); window.removeEventListener('resize', redim); D.res.liberer(R.scene); if (R.texDrap) Object.keys(R.texDrap).forEach(function (k) { R.texDrap[k].dispose(); }); R.texCalque.dispose(); var cv = R.rd.domElement; ['oncontextmenu', 'onpointerdown', 'onpointermove', 'onpointerup', 'onwheel'].forEach(function (k) { cv[k] = null; }); R.rd.renderLists.dispose(); R.rd.dispose(); R = null; },
    peindre: function () { if (R) peindre(); },
    selection: function (pid, A) { if (!R) return; R.sel = pid; R.armSel = A || null; peindre(); },
    centrer: function (P) { if (R) R.cible.set((P.cx + 0.5) * K, 0, (P.cy + 0.5) * K); },
    clavier: function (e, d) { if (R) R.cles[e.code] = d; },
    actif: function () { return !!R; }, etat: function () { return R; }
  };
})();
