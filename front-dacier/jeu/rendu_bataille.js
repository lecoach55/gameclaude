// Front d'Acier — rendu 3D d'une bataille (Three.js r160) et commandes du joueur.
'use strict';
FDA.RB = (function () {
  var D = FDA, R = null, R_haies = null, R_champsRT = null, R_solRT = null; // état du rendu courant
  var SOLEIL = new THREE.Vector3(-0.55, 0.62, 0.42).normalize();

  // ---------- textures dessinées ----------
  function canvasTex(w, h, dessin, srgb) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; dessin(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c); if (srgb !== false) t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function texPuff() {
    return canvasTex(64, 64, function (g) {
      var d = g.createRadialGradient(32, 32, 2, 32, 32, 31); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.45, 'rgba(255,255,255,.55)'); d.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = d; g.fillRect(0, 0, 64, 64);
    }, false);
  }
  function texFacade(im, fenetres, w, h) {
    return canvasTex(256, 256, function (g) {
      if (im) { g.drawImage(im, 0, 0, 256, 256); } else { g.fillStyle = '#a99a85'; g.fillRect(0, 0, 256, 256); }
      g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 0, 256, 256);
      for (var y = 0; y < fenetres[1]; y++) for (var x = 0; x < fenetres[0]; x++) {
        var fx = (x + 0.5) * 256 / fenetres[0], fy = (y + 0.5) * 256 / fenetres[1], fw = 256 / fenetres[0] * 0.42, fh = 256 / fenetres[1] * 0.5;
        g.fillStyle = 'rgba(235,228,212,.9)'; g.fillRect(fx - fw / 2 - 2, fy - fh / 2 - 2, fw + 4, fh + 4);
        g.fillStyle = Math.random() < 0.2 ? '#3c3a33' : '#1d2428'; g.fillRect(fx - fw / 2, fy - fh / 2, fw, fh);
        g.fillStyle = 'rgba(160,190,210,.25)'; g.fillRect(fx - fw / 2, fy - fh / 2, fw, fh * 0.35);
      }
      var gr = g.createLinearGradient(0, 200, 0, 256); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(40,30,20,.45)'); g.fillStyle = gr; g.fillRect(0, 200, 256, 56);
    });
  }

  // ---------- terrain ----------
  function terrain(B, rd, solDir) {
    var g = new THREE.PlaneGeometry(B.W, B.H, B.nx - 1, B.nz - 1); g.rotateX(-Math.PI / 2); g.translate(B.W / 2, 0, B.H / 2);
    var p = g.attributes.position;
    for (var i = 0; i < p.count; i++) p.setY(i, D.hauteur(B, p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    // carte du couvert (R bois, G village, B route) lissée
    var n = B.nx * B.nz, data = new Uint8Array(n * 4);
    // canal alpha : creux et crêtes (hauteur moins la moyenne à ~70 m) → fonds de vallon plus sombres, crêtes plus claires
    var hc = new Float32Array(n); for (var k0 = 0; k0 < n; k0++) hc[k0] = D.hauteur(B, (k0 % B.nx) * 20, Math.floor(k0 / B.nx) * 20);
    for (var k = 0; k < n; k++) {
      var c = B.couv[k]; data[k * 4] = c === 1 ? 255 : 0; data[k * 4 + 1] = c === 2 ? 255 : 0; data[k * 4 + 2] = c === 3 ? 255 : 0;
      var ci = k % B.nx, cj = Math.floor(k / B.nx), sm = 0, nb = 0;
      for (var dj = -3; dj <= 3; dj++) for (var di = -3; di <= 3; di++) { var ii = ci + di, jj = cj + dj; if (ii < 0 || jj < 0 || ii >= B.nx || jj >= B.nz) continue; sm += hc[jj * B.nx + ii]; nb++; }
      data[k * 4 + 3] = Math.max(0, Math.min(255, 128 + (hc[k] - sm / nb) * 9));
    }
    var tc = new THREE.DataTexture(data, B.nx, B.nz); tc.magFilter = tc.minFilter = THREE.LinearFilter; tc.needsUpdate = true; tc.flipY = false;
    // champs : motif de parcelles (voronoï grossier)
    var r = D.rng(B.graine * 3 + 1), bn = 160, dn = new Uint8Array(bn * bn * 4), pts = [], champs = [];
    for (var q = 0; q < 96; q++) { pts.push([r() * bn, r() * bn, r(), 0.6 + r() * 1.2]); champs.push(new THREE.Vector4(pts[q][0] / bn * B.W, pts[q][1] / bn * B.H, pts[q][2], pts[q][3])); }
    for (var y = 0; y < bn; y++) for (var x = 0; x < bn; x++) {
      var m = 1e9, m2 = 1e9, v = 0; for (var s = 0; s < pts.length; s++) { var dx = Math.abs(pts[s][0] - x), dy = Math.abs(pts[s][1] - y); var d = Math.max(dx * pts[s][3], dy) + (dx + dy) * 0.25; if (d < m) { m2 = m; m = d; v = pts[s][2]; } else if (d < m2) m2 = d; }
      var o = (y * bn + x) * 4; dn[o] = v * 255; dn[o + 1] = Math.max(0, 255 - (m2 - m) * 120); dn[o + 3] = 255;
    }
    R_haies = { d: dn, n: bn };
    var rt = new THREE.WebGLRenderTarget(2048, 1536, { type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    var mC = new THREE.ShaderMaterial({ uniforms: { champs: { value: champs }, echC: { value: B.W / bn }, taille: { value: new THREE.Vector2(B.W, B.H) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: ['uniform vec4 champs[96]; uniform float echC; uniform vec2 taille; varying vec2 vUv;',
        'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
        'void main(){ vec2 w = vUv*taille; vec2 wp = w + vec2(n(w/60.)-.5, n(w/60.+17.)-.5)*14.;',
        ' float m1=1e9, m2=1e9, ch=0.; for(int i=0;i<96;i++){ vec2 dd=abs(champs[i].xy-wp)/echC; float d=max(dd.x*champs[i].w, dd.y)+(dd.x+dd.y)*.25; if(d<m1){m2=m1;m1=d;ch=champs[i].z;} else if(d<m2) m2=d; }',
        ' gl_FragColor = vec4(ch, 1.0 - smoothstep(0.12, 0.42, m2-m1), 0., 1.); }'].join('\n') });
    var sC = new THREE.Scene(), qC = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mC); qC.frustumCulled = false; sC.add(qC);
    var avantRT = rd.getRenderTarget(); rd.setRenderTarget(rt); rd.render(sC, new THREE.Camera()); rd.setRenderTarget(avantRT);
    mC.dispose(); qC.geometry.dispose();
    R_champsRT = rt;
    var mat = new THREE.MeshStandardMaterial({ map: D.res.texture('pre', 1), roughness: 0.95, metalness: 0 });
    // peinture du sol cuite UNE fois dans une texture (champs, haies, bois, village, variations) : le shader par pixel reste léger
    var rtSol = new THREE.WebGLRenderTarget(2048, 1536, { type: (rd.extensions.has('EXT_color_buffer_float') || rd.extensions.has('EXT_color_buffer_half_float')) ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false });
    R_solRT = rtSol;
    var U = { tCouv: { value: tc }, tTerre: { value: D.res.texture('terre', 1) }, tForet: { value: D.res.texture('foret', 1) },
      tRoute: { value: D.res.texture('route', 1) }, tBeton: { value: D.res.texture('beton', 1) }, tPre: { value: D.res.texture('herbe', 1) }, taille: { value: new THREE.Vector2(B.W, B.H) },
      uTemps: { value: 0 }, route: { value: new THREE.Vector4(B.routeX(0), B.obj.x, B.obj.z, B.routeX(B.H)) }, tChamps2: { value: rt.texture }, tSol: { value: rtSol.texture }, map: { value: D.res.texture('pre', 1) }, uChemins: { value: (function () { var rr = D.rng(B.graine * 29 + 3), L = []; for (var c = 0; c < 2; c++) { var x0 = rr() * B.W, z0 = c ? 0 : B.H, x1 = rr() * B.W, z1 = c ? B.H : 0, cx = B.W * (0.2 + rr() * 0.6), cz = B.H * (0.3 + rr() * 0.4), prev = null; if (c === 1) { z0 = rr() * B.H; x0 = 0; z1 = rr() * B.H; x1 = B.W; } for (var k = 0; k <= 12; k++) { var t = k / 12, x = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * cx + t * t * x1, z = (1 - t) * (1 - t) * z0 + 2 * t * (1 - t) * cz + t * t * z1; if (prev) L.push(new THREE.Vector4(prev[0], prev[1], x, z)); prev = [x, z]; } } return L; })() }, uOmbre: { value: (function () { var d = solDir || [-0.55, 0.62, 0.42], l = Math.hypot(d[0], d[2]) || 1, L = Math.min(38, 15 * l / Math.max(0.15, d[1])); return new THREE.Vector3(d[0] / l * L, d[2] / l * L, d[1] < 0.3 ? 0.42 : 0.32); })() }, uZone: { value: new THREE.Vector4(0, 0, -1, -1) } };
    var peinture = [
      'vec2 uvM = vMonde.xz/taille; vec2 uvT = vMonde.xz/22.0;',
      'vec4 cv = texture2D(tCouv, uvM);',
      'vec2 fc = texture2D(tChamps2, uvM).rg; float ch = fc.r; float haie = fc.g;',
      'vec3 herbe = texture2D(map, uvT).rgb; vec3 pre = texture2D(tPre, uvT*0.8).rgb; vec3 terre = texture2D(tTerre, uvT*0.9).rgb;',
      'float det = dot(herbe, vec3(.3,.59,.11))/0.27; det = mix(1.0, det, 0.7); float det2 = dot(pre, vec3(.3,.59,.11))/0.25;',
      'float sillons = 0.5;',
      'vec3 sol;',
      'if(ch<0.3) sol = vec3(.26,.35,.135)*det;',
      'else if(ch<0.48) sol = vec3(.34,.45,.17)*mix(1.,det2,.6);',
      'else if(ch<0.62) sol = vec3(.60,.53,.30)*det*(0.93+0.07*sillons);',
      'else if(ch<0.86) sol = vec3(.68,.56,.29)*det*(0.85+0.15*sillons);',
      'else sol = mix(terre, vec3(dot(terre,vec3(.33))), .45)*vec3(.82,.76,.68)*(0.85+0.15*sillons);',
      'float varC = texture2D(tPre, vMonde.xz/380. + vec2(ch*5.3, ch*2.1)).g; sol *= 0.9 + 0.2*smoothstep(0.15, 0.65, varC);',
      'sol = mix(sol, vec3(.33,.38,.17)*det, smoothstep(.3,.55,haie)*(1.-smoothstep(.55,.9,haie))*0.55*(1.-cv.g));',
      'sol *= 1.6; float macro = (texture2D(tTerre, uvM*7.0).g*0.35+0.85) * (0.88 + 0.24*texture2D(tPre, vMonde.xz/260.).g);',
      'sol = mix(sol, vec3(.16,.22,.08)*det, smoothstep(.55,.9,haie)*(1.-cv.g));', 'vec3 foret = mix(texture2D(tForet, uvT*1.3).rgb*0.6, vec3(.09,.14,.05)*det*1.6, .65); sol = mix(sol, foret, smoothstep(.25,.7,cv.r));',
      'float bl = texture2D(tTerre, vMonde.xz/55.).g; vec3 canope = vec3(.07,.11,.045)*(0.65+0.7*smoothstep(.25,.75,bl))*mix(1.0, det, .5); sol = mix(sol, canope, smoothstep(.35,.75,cv.r));',
      'float dch = 1e9; for (int q = 0; q < 24; q++) { vec2 a = uChemins[q].xy, b = uChemins[q].zw, pa = vMonde.xz - a, ba = b - a; float hq = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); dch = min(dch, length(pa - ba * hq)); }',
      'float chem = (1. - smoothstep(1.4, 2.6, dch)) * (1. - smoothstep(.3, .6, cv.r)) * (1. - smoothstep(.2,.5,cv.g)); sol = mix(sol, mix(terre * vec3(.95,.9,.82), vec3(.42,.37,.28), .5) * (0.85 + 0.3 * smoothstep(.6, 1.4, abs(dch - 0.)) ), chem); sol = mix(sol, sol * 1.12, (1. - smoothstep(2.6, 4.5, dch)) * (1. - chem) * 0.6);',
      'float omb = 0.; for (int q = 1; q <= 3; q++) { vec2 po = vMonde.xz + uOmbre.xy * (float(q) / 3.); vec2 uo = po / taille; omb += smoothstep(.3,.7, texture2D(tCouv, uo).r) + smoothstep(.62,.95, texture2D(tChamps2, uo).g) * 0.3; } omb = clamp(omb / 3., 0., 1.) * (1. - smoothstep(.4,.8,cv.r)); sol *= 1. - omb * uOmbre.z * 0.85;',
      'vec3 beton = texture2D(tBeton, uvT*1.6).rgb*vec3(.92,.9,.86); sol = mix(sol, beton, smoothstep(.2,.6,cv.g)*0.85);',
      'sol *= macro; sol *= 1.0 + (cv.a - 0.5) * 0.55;'].join('\n');
    var entete = 'uniform sampler2D tCouv,tTerre,tForet,tRoute,tBeton,tPre,tChamps2,tSol,map; uniform vec2 taille; uniform vec4 route; uniform float uTemps; uniform vec4 uZone; uniform vec3 uOmbre; uniform vec4 uChemins[24];';
    var mCuit = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: entete + '\nvarying vec2 vUv;\nvoid main(){ vec3 vMonde = vec3(vUv.x*taille.x, 0., vUv.y*taille.y);\n' + peinture + '\ngl_FragColor = vec4(sol, cv.g < .3 && cv.r < .3 && haie < .5 ? (ch >= 0.86 ? 1. : ch >= 0.48 ? 0.5 : 0.) : 0.); }' });
    var cuire = function () {
      var sC2 = new THREE.Scene(), q2 = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mCuit); q2.frustumCulled = false; sC2.add(q2);
      var av = rd.getRenderTarget(); rd.setRenderTarget(rtSol); rd.render(sC2, new THREE.Camera()); rd.setRenderTarget(av); q2.geometry.dispose();
    };
    cuire();
    Promise.all(['pre', 'herbe', 'terre', 'foret', 'beton'].map(function (n) { return D.res.image('tex/' + n + '.jpg'); })).then(function () { setTimeout(function () { if (R_solRT === rtSol) { cuire(); mCuit.dispose(); } }, 30); });
    mat.userData.uniforms = U;
    mat.onBeforeCompile = function (sh) {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMonde; varying vec3 vNorm;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvMonde = (modelMatrix*vec4(transformed,1.0)).xyz; vNorm = normal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMonde; varying vec3 vNorm; ' + entete.replace(',map;', ';'))
        .replace('#include <map_fragment>', [
          'vec2 uvM = vMonde.xz/taille; vec2 uvT = vMonde.xz/22.0;',
          'vec4 bk = texture2D(tSol, uvM); vec3 herbe = texture2D(map, uvT).rgb; vec3 terre = texture2D(tTerre, uvT*0.9).rgb;',
          'vec3 sol = bk.rgb * mix(1.0, dot(herbe, vec3(.3,.59,.11))/0.27, 0.35);',
          'float loin = 1.0 - smoothstep(120., 520., distance(cameraPosition, vMonde));',
          'float chP = texture2D(tChamps2, uvM).r; vec2 dirS = vec2(cos(chP*41.), sin(chP*41.));',
          'if (bk.a > 0.75 && loin > 0.0) sol *= mix(1.0, (0.7+0.3*(0.5+0.5*sin(dot(vMonde.xz, dirS)*1.6)))/0.85, loin);',
          'else if (bk.a > 0.25 && loin > 0.0) sol *= mix(1.0, 0.93+0.14*smoothstep(-0.3,0.6,sin(dot(vMonde.xz, dirS)*1.15)), loin);',
          'float rx = vMonde.z < route.z ? mix(route.x, route.y, vMonde.z/route.z) : mix(route.y, route.w, (vMonde.z-route.z)/(taille.y-route.z));',
          'float dr = abs(vMonde.x - rx); vec3 rt = texture2D(tRoute, uvT*2.0).rgb*0.85;',
          'sol = mix(sol, terre*0.9, (1.-smoothstep(5.,7.,dr))*0.45); sol = mix(sol, rt, 1.-smoothstep(4.,5.,dr));',
          'sol = mix(sol, vec3(.85,.83,.75), (1.-smoothstep(.1,.25,abs(dr-3.6)))*0.6);',
          'float pente = 1.0-vNorm.y; sol = mix(sol, terre*0.85, smoothstep(.12,.3,pente));',
          'float nuage = smoothstep(.45,.75, texture2D(tTerre, (vMonde.xz + vec2(uTemps*6., uTemps*2.5))/900.).r); diffuseColor.rgb *= sol*(1.0 - 0.28*nuage);',
          'if (uZone.z > uZone.x) { vec2 dz = min(vMonde.xz - uZone.xy, uZone.zw - vMonde.xz); float dedans = step(0., min(dz.x, dz.y)); float bordZ = dedans * (1. - smoothstep(2., 5., min(dz.x, dz.y))); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.8, 0.95, 1.35), dedans * 0.55); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.78, 1.0), bordZ * 0.85); }'].join('\n'));
    };
    var m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.U = U;
    return m;
  }

  // ---------- arbres (imposteurs Poly Haven pré-rendus, toujours face à la caméra) ----------
  function arbres(B, scene, dense) {
    var types = ['feuillu_a_h', 'feuillu_b_h', 'sapin_a_h', 'sapin_b_h', 'jeune_a_h', 'arbuste_a_h'], r = D.rng(B.graine * 5 + 2), pos = types.map(function () { return []; });
    for (var j = 0; j < B.nz; j++) for (var i = 0; i < B.nx; i++) {
      var c = B.couv[j * B.nx + i];
      var hv = 0; if (R_haies && c === 0) { var hx = Math.floor(i * 20 / B.W * R_haies.n), hz = Math.floor(j * 20 / B.H * R_haies.n); hv = R_haies.d[(Math.min(R_haies.n - 1, hz) * R_haies.n + Math.min(R_haies.n - 1, hx)) * 4 + 1]; }
      var lisiere = c === 1 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (d) { var ii = i + d[0], jj = j + d[1]; return ii >= 0 && jj >= 0 && ii < B.nx && jj < B.nz && B.couv[jj * B.nx + ii] !== 1; });
      var n = c === 1 ? (lisiere && dense ? 6 : 4) : (c === 0 && hv > 150) ? (dense ? 6 : 3) : (c === 0 && r() < 0.012) ? 1 : (c === 2 && r() < 0.15) ? 1 : 0;
      for (var k = 0; k < n; k++) {
        var x = i * 20 + (r() - 0.5) * 20, z = j * 20 + (r() - 0.5) * 20;
        if (Math.abs(x - B.routeX(z)) < 14) continue;
        var t = c === 1 ? (lisiere && r() < 0.3 ? 4 + Math.floor(r() * 2) : Math.floor(r() * 4)) : hv > 150 ? (r() < 0.6 ? 5 : r() < 0.6 ? 0 : 4) : (r() < 0.5 ? 4 : 0);
        var ech = c === 1 ? 0.65 + Math.pow(r(), 1.5) * 1.05 : hv > 150 ? (t === 5 ? 0.7 + r() * 0.5 : 0.8 + r() * 0.7) : 0.85 + r() * 0.5;
        pos[t].push([x, D.hauteur(B, x, z) - 0.4, z, ech * 1.2]);
      }
    }
    var info = null, mats = [], meshes = [];
    D.res.json('imp/imp.json').then(function (inf) {
      info = inf;
      types.forEach(function (ty, ti) {
        if (!pos[ti].length) return;
        var I = info[ty], hm = I.haut * 1.45, lm = hm * I.w / I.h;
        var geo = new THREE.PlaneGeometry(lm, hm); geo.translate((0.5 - I.px / I.w) * lm, hm * (1 - I.py / I.h) + hm / 2 - hm * 0 , 0);
        geo.translate(0, -hm * (1 - I.py / I.h), 0);
        var nrm = geo.attributes.normal; for (var q = 0; q < nrm.count; q++) nrm.setXYZ(q, 0, 1, 0);
        var tex = new THREE.Texture(); tex.colorSpace = THREE.SRGBColorSpace;
        D.res.image('imp/' + ty + '.webp').then(function (im) { if (im) { tex.image = im; tex.needsUpdate = true; } });
        var mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.45, side: THREE.DoubleSide });
        mat.onBeforeCompile = function (sh) {
          sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', [
            'vec3 cI = (instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float sI = length(instanceMatrix[0].xyz);',
            'vec3 camR = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]));',
            'vec3 wp = cI + camR*position.x*sI + vec3(0.,1.,0.)*position.y*sI;',
            'vec4 mvPosition = viewMatrix*vec4(wp,1.0); gl_Position = projectionMatrix*mvPosition;'].join('\n'));
        };
        var im = new THREE.InstancedMesh(geo, mat, pos[ti].length), M = new THREE.Matrix4(), col = new THREE.Color();
        pos[ti].forEach(function (p, k) { M.makeScale(p[3], p[3], p[3]); M.setPosition(p[0], p[1], p[2]); im.setMatrixAt(k, M); col.setHSL(0.22 + r() * 0.06, 0.08, 0.5 + r() * 0.42); im.setColorAt(k, col); });
        im.frustumCulled = false; scene.add(im); meshes.push(im);
      });
    });
    return meshes;
  }

  // ---------- village : bâtiments sculptés dans Blender ----------
  function village(B, scene) {
    var r = D.rng(B.graine * 11 + 7), L = [], occ = {}, ville = B.terrain === 'ville';
    var cle = function (i, j) { return i + ',' + j; };
    var TAILLE = { maison: 1, pavillon: 1, immeuble: 2, grange: 2, eglise: 2, hangar: 3, silo: 1 };
    var egl = false;
    for (var j = 0; j < B.nz; j++) for (var i = 0; i < B.nx; i++) if (B.couv[j * B.nx + i] === 2 && !occ[cle(i, j)]) {
      var x = i * 20, z = j * 20, dO = Math.hypot(x - B.obj.x, z - B.obj.z), dR = x - B.routeX(z);
      var t = !egl && dO < 90 ? 'eglise' : ville && dO < 260 && r() < 0.55 ? 'immeuble' : dO > 170 && r() < 0.12 ? (r() < 0.5 ? 'grange' : r() < 0.6 ? 'hangar' : 'silo') : r() < 0.35 ? 'pavillon' : 'maison';
      var k = TAILLE[t]; if (k > 1) { var libre = true; for (var a = 0; a < k; a++) for (var b2 = 0; b2 < k; b2++) if (occ[cle(i + a, j + b2)] || B.couv[(j + b2) * B.nx + i + a] !== 2) libre = false; if (!libre) { t = 'maison'; k = 1; } }
      if (t === 'eglise') egl = true;
      for (var a2 = 0; a2 < k; a2++) for (var b3 = 0; b3 < k; b3++) occ[cle(i + a2, j + b3)] = 1;
      var cx = x + (k - 1) * 10, cz = z + (k - 1) * 10;
      var rot = Math.abs(dR) < 40 ? (dR > 0 ? -Math.PI / 2 : Math.PI / 2) : Math.floor(r() * 4) * Math.PI / 2 + (r() - 0.5) * 0.1;
      L.push({ t: t, x: cx + (r() - 0.5) * 3, z: cz + (r() - 0.5) * 3, rot: rot, teinte: r() });
    }
    if (!L.length) return [];
    var mat = matUnite(true), out = [], types = {};
    L.forEach(function (b) { (types[b.t] = types[b.t] || []).push(b); });
    var M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), Vv = new THREE.Vector3(), C = new THREE.Color();
    var murs = ['#d8cdb8', '#cbbba0', '#e2dccf', '#b9a58a', '#c9c2b5', '#a9a49a'];
    Object.keys(types).forEach(function (t) {
      D.res.modele(t).then(function (md) {
        md.parts.forEach(function (p) {
          var im = new THREE.InstancedMesh(p.geo, mat, types[t].length);
          types[t].forEach(function (b, k) {
            Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.rot); Vv.set(b.x, D.hauteur(B, b.x, b.z) - 0.3, b.z);
            M.compose(Vv, Q, S); M.multiply(new THREE.Matrix4().makeTranslation(p.pivot[0], p.pivot[1], p.pivot[2])); im.setMatrixAt(k, M);
            C.set(t === 'hangar' || t === 'silo' ? '#b8b8b2' : t === 'immeuble' ? ['#a9a59c', '#b9a58e', '#9c9f9f', '#b5aa98'][Math.floor(b.teinte * 4)] : murs[Math.floor(b.teinte * murs.length)]); C.multiplyScalar(t === 'immeuble' ? 0.95 : 1.1); im.setColorAt(k, C);
          });
          im.castShadow = im.receiveShadow = true; scene.add(im); out.push(im);
        });
      }).catch(function () {});
    });
    return out;
  }

  // ---------- éoliennes : une rangée sur une hauteur à l'écart du combat, pales qui tournent ----------
  function eoliennes(B, scene) {
    var r = D.rng(B.graine * 23 + 9), L = [];
    if (B.terrain === 'ville' || r() < 0.3) return null;
    var best = null, bh = -1e9;
    for (var t = 0; t < 40; t++) {
      var x = r() < 0.5 ? 330 + r() * 300 : B.W - 330 - r() * 300, z = 450 + r() * (B.H - 900), ok = true;
      for (var q = 0; q < 3; q++) { var zz = z + (q - 1) * 190; if (D.couvert(B, x, zz) !== 0 || Math.abs(x - B.routeX(zz)) < 60 || Math.hypot(x - B.obj.x, zz - B.obj.z) < 450) ok = false; }
      var h = D.hauteur(B, x, z); if (ok && h > bh) { bh = h; best = [x, z]; }
    }
    if (!best) return null;
    var cap = r() * 6.28;
    for (var q2 = 0; q2 < 3; q2++) { var z2 = best[1] + (q2 - 1) * 190 + (r() - 0.5) * 30, x2 = best[0] + (r() - 0.5) * 40; L.push({ x: x2, y: D.hauteur(B, x2, z2) - 0.5, z: z2, a: r() * 6.28, v: 1.3 + r() * 0.4 }); }
    var E = { L: L, cap: cap, pales: [] }, mat = matUnite(true), Y = new THREE.Vector3(0, 1, 0);
    D.res.modele('eolienne').then(function (md) { md.parts.forEach(function (p) {
      var im = new THREE.InstancedMesh(p.geo, mat, L.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
      L.forEach(function (o, k) { Q.setFromAxisAngle(Y, cap); M.compose(new THREE.Vector3(o.x, o.y, o.z), Q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(k, M); im.setColorAt(k, new THREE.Color(1, 1, 1)); });
      im.castShadow = true; im.receiveShadow = true; scene.add(im);
    }); }).catch(function () {});
    D.res.modele('pales').then(function (md) { md.parts.forEach(function (p) {
      var im = new THREE.InstancedMesh(p.geo, mat, L.length); L.forEach(function (o, k) { im.setColorAt(k, new THREE.Color(1, 1, 1)); });
      im.castShadow = true; scene.add(im); E.pales.push(im); E.maj(0);
    }); }).catch(function () {});
    var M2 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), P = new THREE.Vector3(), U1 = new THREE.Vector3(1, 1, 1);
    E.maj = function (dt) {
      if (!E.pales.length) return;
      Q1.setFromAxisAngle(Y, cap);
      L.forEach(function (o, k) {
        o.a += o.v * dt; Q2.setFromAxisAngle(Z, o.a);
        P.set(0, 81.6, 5.3).applyQuaternion(Q1).add(new THREE.Vector3(o.x, o.y, o.z));
        M2.compose(P, Q1.clone().multiply(Q2), U1); E.pales.forEach(function (im) { im.setMatrixAt(k, M2); im.instanceMatrix.needsUpdate = true; });
      });
    };
    return E;
  }

  // ---------- herbe haute près de la caméra (qualité haute) : touffes en quads croisés, posées sur le relief dans le shader ----------
  // Un carré de 220 m qui suit la caméra par repliement (chaque touffe garde sa place dans le monde), masqué hors des prés.
  function herbe(B, scene, U) {
    var N = 7000, RAY = 110;
    var hd = new Float32Array(B.nx * B.nz); for (var k = 0; k < hd.length; k++) hd[k] = B.haut[k];
    var tH = new THREE.DataTexture(hd, B.nx, B.nz, THREE.RedFormat, THREE.FloatType); tH.magFilter = tH.minFilter = THREE.NearestFilter; tH.needsUpdate = true;
    var base = new THREE.BufferGeometry(), P = [], UV = [], IDX = [];
    for (var q = 0; q < 2; q++) { var a = q * Math.PI / 2, cx = Math.cos(a) * 0.65, cz = Math.sin(a) * 0.65, o = P.length / 3;
      P.push(-cx, 0, -cz, cx, 0, cz, cx, 0.6, cz, -cx, 0.6, -cz); UV.push(0, 0, 1, 0, 1, 1, 0, 1); IDX.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    base.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); base.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    base.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(P.length / 3).fill(0).flatMap(function () { return [0, 1, 0]; }), 3)); base.setIndex(IDX);
    var g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.attributes = base.attributes; g.instanceCount = N;
    var r = D.rng(B.graine * 41 + 7), off = new Float32Array(N * 4);
    for (var i = 0; i < N; i++) { off[i * 4] = (r() - 0.5) * 2 * RAY; off[i * 4 + 1] = (r() - 0.5) * 2 * RAY; off[i * 4 + 2] = r() * 6.28; off[i * 4 + 3] = 0.7 + r() * 0.7; }
    g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4));
    var tex = canvasTex(64, 64, function (c) { c.clearRect(0, 0, 64, 64); for (var b = 0; b < 22; b++) { var x = 4 + Math.random() * 56, h = 30 + Math.random() * 32, l = (Math.random() - 0.5) * 14; var lg = 0.8 + Math.random() * 0.4; c.strokeStyle = 'rgb(' + (78 * lg | 0) + ',' + (92 * lg | 0) + ',' + (44 * lg | 0) + ')'; c.lineWidth = 1.5 + Math.random() * 1.5; c.beginPath(); c.moveTo(x, 64); c.quadraticCurveTo(x + l * 0.3, 64 - h * 0.6, x + l, 64 - h); c.stroke(); } });
    tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    var mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
    var UH = { tH: { value: tH }, uN: { value: new THREE.Vector2(B.nx, B.nz) }, uC: { value: new THREE.Vector3() }, tCv: { value: U.tCouv.value }, tCh: { value: U.tChamps2.value }, taille: { value: new THREE.Vector2(B.W, B.H) }, uT: { value: 0 } }; mat.userData.uniforms = { tH: UH.tH };
    mat.onBeforeCompile = function (sh) {
      Object.assign(sh.uniforms, UH);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aOff; uniform sampler2D tH, tCv, tCh; uniform vec2 uN, taille; uniform vec3 uC; uniform float uT;\nfloat hP(vec2 c){ vec2 f = clamp(c / 20., vec2(0.), uN - 1.001); vec2 i = floor(f), u = f - i; vec2 t = (i + .5) / uN, d = 1. / uN; float a = texture2D(tH, t).r, b = texture2D(tH, t + vec2(d.x, 0.)).r, cc = texture2D(tH, t + vec2(0., d.y)).r, dd = texture2D(tH, t + d).r; return a + (b - a) * u.x + (cc - a) * u.y + (a - b - cc + dd) * u.x * u.y; }')
        .replace('#include <begin_vertex>', [
          'vec2 wp = uC.xy + mod(aOff.xy - uC.xy + 110., 220.) - 110.;',
          'vec2 uvm = wp / taille; vec4 cv = texture2D(tCv, uvm); float ch = texture2D(tCh, uvm).r;',
          'float pre = (1. - step(.3, cv.r)) * (1. - step(.25, cv.g)) * (1. - step(.25, cv.b)) * (ch < .48 ? 1. : 0.) * step(0., wp.x) * step(0., wp.y) * step(wp.x, taille.x) * step(wp.y, taille.y);',
          'float dcam = length(wp - uC.xy); float ech = aOff.w * pre * (1. - smoothstep(70., 105., dcam)) * step(fract(aOff.z * 7.3), pre > .5 ? 1. : .45);',
          'float cs = cos(aOff.z), sn = sin(aOff.z); vec3 transformed = vec3(position.x * cs - position.z * sn, position.y, position.x * sn + position.z * cs) * ech;',
          'transformed.x += sin(uT * 1.7 + wp.x * .15 + wp.y * .1) * .12 * position.y * ech;',
          'transformed += vec3(wp.x, hP(wp) - 0.05, wp.y);'].join('\n'));
      sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);');
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHaut;').replace('#include <project_vertex>', '#include <project_vertex>\nvHaut = normalize(normalMatrix * vec3(0., 1., 0.));');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHaut;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vHaut);');
    };
    var m = new THREE.Mesh(g, mat); m.frustumCulled = false; scene.add(m);
    return { maj: function (t) { if (!R) return; UH.uC.value.set(R.cible.x, R.cible.z, 0); UH.uT.value = t; m.visible = R.dist < 280; } };
  }

  // ---------- ligne électrique le long de la route : poteaux en bois et fils qui pendent ----------
  function ligneElectrique(B, scene) {
    var L = [], dz = 46, off = 11;
    for (var z = 30; z < B.H - 30; z += dz) {
      var x = B.routeX(z) + off, c = D.couvert(B, x, z);
      if (c === 1 || c === 4 || Math.hypot(x - B.obj.x, z - B.obj.z) < 60) { L.push(null); continue; }
      var x2 = B.routeX(z + 1) + off, a = Math.atan2(x2 - x, 1); L.push({ x: x, y: D.hauteur(B, x, z) - 0.2, z: z, a: a });
    }
    var ok = L.filter(Boolean); if (!ok.length) return;
    var Y = new THREE.Vector3(0, 1, 0), mat = matUnite(true);
    D.res.modele('poteau').then(function (md) { md.parts.forEach(function (p) {
      var im = new THREE.InstancedMesh(p.geo, mat, ok.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
      ok.forEach(function (o, k) { Q.setFromAxisAngle(Y, o.a); M.compose(new THREE.Vector3(o.x, o.y, o.z), Q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(k, M); im.setColorAt(k, new THREE.Color(1, 1, 1)); });
      im.castShadow = true; scene.add(im);
    }); }).catch(function () {});
    var pts = [];
    for (var i = 0; i + 1 < L.length; i++) { var A = L[i], C = L[i + 1]; if (!A || !C) continue;
      [-0.8, 0, 0.8].forEach(function (dx) {
        var hA = dx === 0 ? 9.0 : 8.75, prev = null;
        for (var s = 0; s <= 6; s++) { var t = s / 6, sag = 1.1 * 4 * t * (1 - t), p = [A.x + dx * Math.cos(A.a) + (C.x - A.x) * t, A.y + (C.y - A.y) * t + hA - sag, A.z - dx * Math.sin(A.a) + (C.z - A.z) * t]; if (prev) pts.push(prev[0], prev[1], prev[2], p[0], p[1], p[2]); prev = p; }
      });
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    var fil = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x1c1c1c, transparent: true, opacity: 0.7 })); scene.add(fil);
  }

  // ---------- ligne fortifiée (province avec « defenses ») : sacs de sable et hérissons ----------
  function fortifications(B, scene) {
    if (!B.fort) return;
    var r = D.rng(B.graine * 17 + 5), mat = matUnite(true), Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
    var sacs = [], her = [];
    for (var i = 0; i < 18; i++) { var a = Math.PI * (0.05 + 0.9 * i / 17), rr = 190 + r() * 40; var x = B.obj.x + Math.cos(a) * rr * 1.4, z = B.obj.z + Math.sin(a) * rr; if (D.couvert(B, x, z) === 4) continue; sacs.push([x, z, -a + Math.PI / 2 + Math.PI]); }
    for (var k = 0; k < 60; k++) { var x2 = B.obj.x + (r() - 0.5) * 900, z2 = B.obj.z + 300 + r() * 160; if (Math.abs(x2 - B.routeX(z2)) < 12 || D.couvert(B, x2, z2) === 4) continue; her.push([x2, z2, r() * 6.28]); }
    [['sacs', sacs], ['herisson', her]].forEach(function (d) {
      if (!d[1].length) return;
      D.res.modele(d[0]).then(function (md) { md.parts.forEach(function (p) {
        var im = new THREE.InstancedMesh(p.geo, mat, d[1].length);
        d[1].forEach(function (o, j) { Q.setFromAxisAngle(Y, o[2]); Mx.compose(new THREE.Vector3(o[0], D.hauteur(B, o[0], o[1]) - 0.1, o[1]), Q, S); im.setMatrixAt(j, Mx); im.setColorAt(j, new THREE.Color(1, 1, 1)); });
        im.castShadow = im.receiveShadow = true; scene.add(im);
      }); });
    });
  }

  // ---------- unités ----------
  function matUnite(sansCamo) {
    var m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: sansCamo ? 0.9 : 0.82, metalness: sansCamo ? 0 : 0.05 });
    m.customProgramCacheKey = function () { return sansCamo ? 'decor' : 'unite'; }; // sinon three réutilise le même programme pour les deux variantes
    m.onBeforeCompile = function (sh) {
      sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', [
        '#if defined( USE_COLOR_ALPHA )',
        '  vColor = vec4(color.rgb, 1.0);',
        '  #ifdef USE_INSTANCING_COLOR',
        '    vColor.rgb *= mix(vec3(1.0), instanceColor.rgb, color.a);',
        '    vColor.rgb *= instanceColor.r < 0.06 ? 0.25 : 1.0;',
        '  #endif',
        '  vMasque = color.a;',
        '#endif',
        'vObj = position;', 'vVar = fract(sin(float(gl_InstanceID) * 12.9898) * 43758.5453);'].join('\n')).replace('#include <common>', '#include <common>\nvarying float vMasque; varying vec3 vObj; varying float vVar; attribute vec2 aMarche;')
        .replace('#include <begin_vertex>', ['#include <begin_vertex>',
          // jambes et bras des fantassins en marche (aMarche = phase, amplitude ; absent = 0 pour les autres modèles)
          'if (aMarche.y > 0.0) { float sw = sin(aMarche.x); float cote = sign(position.x + 0.0001);',
          '  if (position.y < 0.95) transformed.z += sw * cote * aMarche.y * (0.95 - position.y) * 0.62;',
          '  else if (position.y < 1.45 && abs(position.x) > 0.17) transformed.z -= sw * cote * aMarche.y * (1.45 - position.y) * 0.5; }'].join('\n'));
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMasque; varying vec3 vObj; varying float vVar;\nfloat hC(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}\nfloat nC(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hC(i),hC(i+vec3(1,0,0)),f.x),mix(hC(i+vec3(0,1,0)),hC(i+vec3(1,1,0)),f.x),f.y),mix(mix(hC(i+vec3(0,0,1)),hC(i+vec3(1,0,1)),f.x),mix(hC(i+vec3(0,1,1)),hC(i+vec3(1,1,1)),f.x),f.y),f.z);}')
        .replace('#include <color_fragment>', '#include <color_fragment>\nif(vMasque>0.5 && ' + (sansCamo ? 'false' : 'true') + '){ float n=nC(vObj*0.38+vVar*7.0)*0.5+nC(vObj*2.4)*0.5; vec3 base=diffuseColor.rgb; diffuseColor.rgb = n<0.43 ? base*vec3(0.38,0.4,0.33) : n>0.57 ? vec3(0.25,0.2,0.13)*(0.85+0.3*vVar) : base; }' + (sansCamo ? '' : '\nfloat sale=smoothstep(1.3,0.15,vObj.y)*(0.35+0.3*nC(vObj*3.1)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2,0.17,0.12), sale);') + (sansCamo ? '\nif(vMasque<0.5) diffuseColor.rgb *= mix(vec3(0.72,0.78,0.86), vec3(1.15,1.0,0.88), vVar);' : ''));
    };
    return m;
  }

  function preparerUnites(B, scene) {
    // un InstancedMesh par (modèle, partie) pour toutes les unités des deux camps
    var parModele = {};
    B.unites.forEach(function (U) { var m = U.s.modele; parModele[m] = (parModele[m] || 0) + U.el.length; if (m === 'soldat') ['soldat_genou', 'soldat_couche'].forEach(function (q) { parModele[q] = (parModele[q] || 0) + U.el.length; }); });
    var mat = matUnite(), MOD = {};
    var pr = Object.keys(parModele).map(function (nom) {
      return D.res.modele(nom).then(function (md) {
        MOD[nom] = { md: md, im: md.parts.map(function (p) {
          var geo = p.geo.clone(); geo.setAttribute('aMarche', new THREE.InstancedBufferAttribute(new Float32Array(parModele[nom] * 2), 2)); // à zéro hors soldat
          var im = new THREE.InstancedMesh(geo, mat, parModele[nom]);
          im.castShadow = true; im.frustumCulled = false; im.count = 0;
          for (var k = 0; k < parModele[nom]; k++) im.setColorAt(k, new THREE.Color(1, 1, 1));
          scene.add(im); return { im: im, part: p };
        }) };
      });
    });
    // marque de camp au sol sous chaque véhicule (lisibilité façon Regiments) : un disque doux bleu ou rouge
    var nV = 0; B.unites.forEach(function (U) { if (U.s.classe === 'veh') nV += U.el.length; });
    var tx = canvasTex(64, 64, function (g) { var d = g.createRadialGradient(32, 32, 4, 32, 32, 31); d.addColorStop(0, 'rgba(255,255,255,.9)'); d.addColorStop(.7, 'rgba(255,255,255,.45)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); }, false);
    var marque = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), Math.max(1, nV));
    marque.count = 0; marque.frustumCulled = false; marque.renderOrder = 2; scene.add(marque);
    return { MOD: MOD, pret: Promise.all(pr), marque: marque };
  }

  var _MR = new THREE.Matrix4(), _M = new THREE.Matrix4(), _M2 = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _V = new THREE.Vector3(), _S = new THREE.Vector3(1, 1, 1), _Y = new THREE.Vector3(0, 1, 0), _C = new THREE.Color(), _E = new THREE.Euler();
  function majUnites(dt) {
    var B = R.B, MOD = R.U.MOD, cpt = {};
    Object.keys(MOD).forEach(function (k) { cpt[k] = 0; });
    var joueur = R.camp, t = R.horloge;
    B.unites.forEach(function (U) {
      var mo0 = MOD[U.s.modele]; if (!mo0) return;
      var visible = U.camp === joueur || D.estVu(B, joueur, U) || B.fin;
      var fac = D.FACTIONS[U.fac], pe = fac.peinture;
      U.el.forEach(function (e, ei) {
        if (!visible && e.vivant) return;
        if (!e.vivant && U.s.classe === 'inf' && (e.tMort || 0) + 40 < t) return;
        // fantassins : debout en marche, à genou ou couchés à l'arrêt (couchés aussi quand ils tombent)
        var nomM = U.s.modele;
        if (nomM === 'soldat' && MOD.soldat_genou && MOD.soldat_couche) nomM = !e.vivant ? 'soldat_couche' : e.bouge ? 'soldat' : (U.sup > 0.3 || ei % 3 === 0) ? 'soldat_couche' : 'soldat_genou';
        var mo = MOD[nomM], k = cpt[nomM]++;
        if (nomM === 'soldat') { var am = mo.im[0].im.geometry.attributes.aMarche; if (am) { am.array[k * 2] = t * (e.course ? 12 : 8.5) + ei * 1.7; am.array[k * 2 + 1] = e.vivant && e.bouge ? 1 : 0; am.needsUpdate = true; } }
        // inclinaison sur la pente
        var lisse = e.rd == null ? (e.rd = e.dir) : (e.rd += Math.atan2(Math.sin(e.dir - e.rd), Math.cos(e.dir - e.rd)) * Math.min(1, dt * 8));
        var yaw = -lisse + Math.PI / 2;
        _Q.setFromAxisAngle(_Y, yaw);
        var y = e.y, bob = 0;
        if (U.s.classe === 'inf' && e.vivant && e.bouge) bob = Math.abs(Math.sin(t * 8.5 + ei * 1.7)) * 0.06;
        if (U.s.classe === 'air') y += Math.sin(t * 1.3 + ei) * 0.6;
        if (!e.vivant) {
          if (U.s.classe === 'inf' && nomM !== 'soldat_couche') { _E.set(-Math.PI / 2, yaw, 0, 'YXZ'); _Q.setFromEuler(_E); y += 0.15; }
          else if (U.s.classe === 'air') { y = D.hauteur(B, e.x, e.z) + 0.3; _E.set(0.25, yaw, 0.5, 'YXZ'); _Q.setFromEuler(_E); }
        } else if (U.s.classe === 'veh') {
          var h1 = D.hauteur(B, e.x + Math.cos(e.dir) * 3, e.z + Math.sin(e.dir) * 3), h0 = D.hauteur(B, e.x - Math.cos(e.dir) * 3, e.z - Math.sin(e.dir) * 3);
          _E.set(-Math.atan2(h1 - h0, 6), yaw, 0, 'YXZ'); _Q.setFromEuler(_E);
        } else if (U.s.classe === 'air' && e.bouge) { _E.set(0.12, yaw, 0, 'YXZ'); _Q.setFromEuler(_E); }
        _V.set(e.x, y + bob, e.z);
        var ek = U.s.classe === 'inf' ? 1.3 : 1.45; _S.set(ek, ek, ek);
        _M.compose(_V, _Q, _S);
        if (!e.vivant) _C.setRGB(0.05, 0.05, 0.05); else _C.setRGB(pe[0] * 0.95, pe[1] * 0.95, pe[2] * 0.95);
        mo.im.forEach(function (o) {
          var p = o.part, piv = p.pivot;
          _M2.makeTranslation(piv[0], piv[1], piv[2]);
          if (p.nom === 'tourelle' && !mo.md.meta.tourelle_fixe) _M2.multiply(_MR.makeRotationY(-e.tour));
          else if (p.nom === 'rotor') _M2.multiply(mo.md.meta.helice ? _MR.makeRotationZ(e.vivant ? t * 40 : 0) : _MR.makeRotationY(e.vivant ? t * 24 : 0));
          else if (p.nom === 'anticouple') _M2.multiply(_MR.makeRotationX(e.vivant ? t * 40 : 0));
          _M2.premultiply(_M);
          o.im.setMatrixAt(k, _M2); o.im.setColorAt(k, _C);
        });
      });
    });
    var mq = R.U.marque, nm = 0, MQ = new THREE.Matrix4(), CQ = new THREE.Color();
    if (mq) { B.unites.forEach(function (U) { if (U.s.classe !== 'veh') return; var vis = U.camp === joueur || D.estVu(B, joueur, U); if (!vis) return; CQ.set(U.camp === joueur ? '#5aa0ff' : '#ff5a4a');
      U.el.forEach(function (e) { if (!e.vivant || nm >= mq.instanceMatrix.count) return; MQ.makeScale(6.5, 1, 6.5); MQ.setPosition(e.x, e.y + 0.25, e.z); mq.setMatrixAt(nm, MQ); mq.setColorAt(nm, CQ); nm++; }); });
      mq.count = nm; mq.instanceMatrix.needsUpdate = true; if (mq.instanceColor) mq.instanceColor.needsUpdate = true; }
    Object.keys(MOD).forEach(function (k) { MOD[k].im.forEach(function (o) { o.im.count = cpt[k]; o.im.instanceMatrix.needsUpdate = true; if (o.im.instanceColor) o.im.instanceColor.needsUpdate = true; }); });
  }

  // ---------- particules (fumée, feu, poussière) ----------
  function Particules(scene, n, additif, tex) {
    var g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), att = new Float32Array(n * 4);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aData', new THREE.BufferAttribute(att, 4));
    var m = new THREE.ShaderMaterial({ uniforms: { tex: { value: tex }, ech: { value: 600 } }, transparent: true, depthWrite: false, blending: additif ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: 'attribute vec4 aData; varying vec4 vD; uniform float ech; void main(){ vD=aData; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize = aData.w>0.0 ? aData.x*ech/-mv.z : 0.0; }',
      vertexColors: false,
      fragmentShader: 'uniform sampler2D tex; varying vec4 vD; void main(){ vec4 t=texture2D(tex,gl_PointCoord); float a=t.a*vD.w; vec3 c = vD.y<0.5 ? mix(vec3(.25,.24,.22),vec3(.62,.6,.56),vD.y*2.0) : mix(vec3(1.,.85,.4),vec3(1.,.35,.08),(vD.y-.5)*2.0); if(vD.z>0.5) c = vec3(.55,.48,.36); gl_FragColor=vec4(c, a); if(a<0.01) discard; }' });
    var pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
    var P = []; for (var i = 0; i < n; i++) P.push({ vie: 0 });
    var curseur = 0;
    return {
      obj: pts, mat: m,
      emettre: function (x, y, z, o) {
        var p = P[curseur]; curseur = (curseur + 1) % n;
        p.x = x; p.y = y; p.z = z; p.vx = o.vx || 0; p.vy = o.vy || 0; p.vz = o.vz || 0; p.vie = p.max = o.vie || 2; p.t0 = o.t0 || 2; p.t1 = o.t1 || 6; p.coul = o.coul || 0; p.a = o.a || 0.6; p.pous = o.pous ? 1 : 0; p.mont = o.mont || 0;
      },
      maj: function (dt) {
        for (var i = 0; i < n; i++) {
          var p = P[i];
          if (p.vie <= 0) { att[i * 4 + 3] = 0; continue; }
          p.vie -= dt; var f = 1 - p.vie / p.max;
          p.x += p.vx * dt; p.y += (p.vy + p.mont) * dt; p.z += p.vz * dt; p.vx *= 0.97; p.vy *= 0.95; p.vz *= 0.97;
          pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
          att[i * 4] = p.t0 + (p.t1 - p.t0) * Math.sqrt(f); att[i * 4 + 1] = p.coul; att[i * 4 + 2] = p.pous; att[i * 4 + 3] = p.vie > 0 ? p.a * (1 - f) * Math.min(1, f * 8) : 0;
        }
        g.attributes.position.needsUpdate = true; g.attributes.aData.needsUpdate = true;
      }
    };
  }

  // traçantes et missiles
  function Traits(scene, n) {
    var g = new THREE.BufferGeometry(), pos = new Float32Array(n * 6), col = new Float32Array(n * 6);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var m = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    var L = new THREE.LineSegments(g, m); L.frustumCulled = false; scene.add(L);
    var T = [], cur = 0; for (var i = 0; i < n; i++) T.push({ t: 1, d: 0 });
    return {
      tirer: function (a, b, vit, coul, len) {
        var p = T[cur]; cur = (cur + 1) % n; p.a = a; p.b = b; p.d = a.distanceTo(b); p.t = 0; p.vit = vit; p.c = coul; p.len = len || 12; return p;
      },
      maj: function (dt) {
        for (var i = 0; i < n; i++) {
          var p = T[i];
          if (p.d === 0 || p.t * p.vit > p.d) { pos.fill(0, i * 6, i * 6 + 6); continue; }
          p.t += dt; var s = Math.min(p.d, p.t * p.vit), s0 = Math.max(0, s - p.len);
          var ax = p.a.x + (p.b.x - p.a.x) * s / p.d, ay = p.a.y + (p.b.y - p.a.y) * s / p.d, az = p.a.z + (p.b.z - p.a.z) * s / p.d;
          var bx = p.a.x + (p.b.x - p.a.x) * s0 / p.d, by = p.a.y + (p.b.y - p.a.y) * s0 / p.d, bz = p.a.z + (p.b.z - p.a.z) * s0 / p.d;
          pos.set([ax, ay, az, bx, by, bz], i * 6); col.set([p.c[0], p.c[1], p.c[2], p.c[0] * 0.2, p.c[1] * 0.2, p.c[2] * 0.2], i * 6);
        }
        g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
      }
    };
  }

  // ---------- effets d'une bataille ----------
  function effets(dt) {
    var B = R.B, F = R.fx, ev = B.evts;
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i], U = B.unites[e.u];
      var visible = !U || U.camp === R.camp || D.estVu(B, R.camp, U);
      if (e.k === 'tir') {
        var a = new THREE.Vector3(e.x, e.y, e.z), b = new THREE.Vector3(e.tx, e.ty, e.tz);
        if (visible) {
          F.feu.emettre(e.x, e.y, e.z, { vie: 0.12, t0: e.lourd ? 8 : e.ind ? 14 : 2.5, t1: e.lourd ? 10 : e.ind ? 18 : 3, coul: 0.7, a: 0.9 });
          if (e.lourd || e.ind) for (var q = 0; q < 4; q++) F.fumee.emettre(e.x, e.y, e.z, { vx: (Math.random() - 0.5) * 6, vy: 1, vz: (Math.random() - 0.5) * 6, vie: 3, t0: 5, t1: 16, coul: 0.42, a: 0.45, pous: e.ind });
        }
        if (e.ind) { D.sons.jouer('obusier', e.x, e.z); continue; }
        var vit = e.missile ? 260 : e.lourd ? 1600 : 900;
        if (e.missile) { R.missiles.push({ a: a, b: b, d: a.distanceTo(b), t: 0, vit: vit, touche: e.touche }); D.sons.jouer('missile', e.x, e.z); }
        else { R.fx.traits.tirer(a, b, vit, e.lourd ? [1, 0.75, 0.35] : [1, 0.85, 0.5], e.lourd ? 18 : 8); D.sons.jouer(e.lourd ? 'canon' : e.classe === 'inf' ? 'fusil' : 'mitrailleuse', e.x, e.z); }
        if (!e.missile) R.impacts.push({ x: e.tx, y: e.ty, z: e.tz, t: a.distanceTo(b) / vit, lourd: e.lourd, touche: e.touche, cible: e.cible });
      } else if (e.k === 'impact') {
        R.explosion(e.x, e.y, e.z, 1.6, true); R.crateres.push([e.x, e.z]); D.sons.jouer('explosion', e.x, e.z);
      } else if (e.k === 'mort') {
        if (e.classe !== 'inf') { R.explosion(e.x, e.y + 1.5, e.z, 1.3, false); R.epaves.push({ x: e.x, y: e.y + 2, z: e.z, t: 70 }); D.sons.jouer('explosion', e.x, e.z); }
        var el = U && U.el[e.e]; if (el) el.tMort = R.horloge;
        if (U && U.camp === R.camp) R.alerte(U, e.classe === 'inf' ? 'perd un homme' : 'perd un véhicule');
      } else if (e.k === 'deroute') { if (U) R.annonce(U.camp === R.camp ? U.s.court + ' bat en retraite !' : 'Une unité ennemie (' + U.s.court + ') fuit !', U.camp === R.camp ? 'mal' : 'bien'); }
      else if (e.k === 'ralliement') { if (U && U.camp === R.camp) R.annonce(U.s.court + ' se rallie.', 'bien'); }
    }
    ev.length = 0;
  }

  // ---------- ouverture ----------
  function ouvrir(B, opts) {
    fermer();
    var cv = document.getElementById('cvBataille');
    var rd = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    var leger = window.matchMedia && matchMedia('(pointer:coarse)').matches;
    var qChoix = 'auto'; try { qChoix = localStorage.getItem('fda-q') || 'auto'; } catch (e) {}
    var qNiv = qChoix === 'auto' ? (+(localStorage.getItem('fda-q-auto') || 2)) : +qChoix; if (leger) qNiv = Math.min(qNiv, 1);
    rd.setPixelRatio(ratioQualite(qNiv));
    rd.shadowMap.enabled = true; rd.shadowMap.type = THREE.PCFSoftShadowMap; rd.shadowMap.autoUpdate = false;
    rd.toneMapping = THREE.ACESFilmicToneMapping; rd.toneMappingExposure = 1.05; rd.outputColorSpace = THREE.SRGBColorSpace;
    var scene = new THREE.Scene();
    var AMB = { jour: { sol: [-0.55, 0.62, 0.42], cs: '#fff1dc', is: 2.6, ih: 1.1, brume: '#c6d3de', f0: 800, f1: 3200, teinte: [1, 1, 1] },
      aube: { sol: [-0.75, 0.2, 0.62], cs: '#ffc48e', is: 2.4, ih: 0.85, brume: '#d4bfa6', f0: 600, f1: 3000, teinte: [1.05, 0.9, 0.78] },
      couvert: { sol: [-0.4, 0.8, 0.3], cs: '#d8dde0', is: 1.1, ih: 1.55, brume: '#a7aeb1', f0: 450, f1: 2600, teinte: [0.8, 0.84, 0.88] },
      soir: { sol: [0.7, 0.24, -0.55], cs: '#ff9e63', is: 2.5, ih: 0.95, brume: '#c49a80', f0: 600, f1: 3000, teinte: [1.08, 0.82, 0.68] },
      pluie: { sol: [-0.3, 0.85, 0.3], cs: '#c9d0d6', is: 0.7, ih: 1.35, brume: '#8f979b', f0: 250, f1: 1800, teinte: [0.62, 0.66, 0.7], pluie: 1 } };
    var amb = AMB[opts.ambiance || (location.hash.match(/amb=(\w+)/) || [])[1]] || AMB[['jour', 'jour', 'aube', 'couvert', 'soir', 'pluie'][(B.graineCombat || B.graine) % 6]];
    SOLEIL = new THREE.Vector3().fromArray(amb.sol).normalize();
    var ciel = new THREE.Color(amb.brume); scene.background = ciel; scene.fog = new THREE.Fog(ciel, amb.f0, amb.f1);
    var cam = new THREE.PerspectiveCamera(45, 1, 2, 6000);
    var hemi = new THREE.HemisphereLight('#cfdbe6', '#5b5340', amb.ih); scene.add(hemi);
    var sol = new THREE.DirectionalLight(amb.cs, amb.is); sol.castShadow = true;
    sol.shadow.mapSize.set(leger ? 1024 : 2048, leger ? 1024 : 2048); var sc = sol.shadow.camera; sc.left = sc.bottom = -320; sc.right = sc.top = 320; sc.near = 10; sc.far = 1600; sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.6;
    scene.add(sol); scene.add(sol.target);
    // ciel dégradé (dôme)
    var dome = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { tCiel: { value: D.res.texture('ciel') }, teinte: { value: new THREE.Vector3().fromArray(amb.teinte) } },
      vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform sampler2D tCiel; uniform vec3 teinte; varying vec3 vP; void main(){ vec3 d=normalize(vP); float h=d.y; vec2 uv=vec2(atan(d.z,d.x)/6.2832+0.5, asin(clamp(h,-1.,1.))/3.1416+0.5); vec3 c=texture2D(tCiel,uv).rgb; vec3 g=mix(vec3(.74,.78,.80), vec3(.36,.52,.70), smoothstep(0.,.5,h)); c = h<0.02 ? mix(vec3(.72,.76,.78), vec3(.6,.6,.55), smoothstep(0.02,-.2,h)) : mix(g, c, smoothstep(0.0,0.08,h)); if(h<0.02) c=pow(c,vec3(2.2)); else c=mix(pow(g,vec3(2.2)),c,smoothstep(0.0,0.08,h)); c*=teinte; gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }));
    scene.add(dome);
    // horizon : campagne qui continue au-delà de la carte, puis une ligne de collines et de montagnes bleutées au loin (réf. Regiments)
    (function () {
      var cx = B.W / 2, cz = B.H / 2, br = D.bruit(B.graine * 3 + 77);
      var loin = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000), new THREE.MeshBasicMaterial({ color: new THREE.Color('#5d6c47').lerp(new THREE.Color(amb.brume), 0.35), fog: false }));
      // anneau seulement HORS de la carte (un plan plein inondait les vallées), à la hauteur moyenne du bord
      var sh = new THREE.Shape([new THREE.Vector2(-8000, -8000), new THREE.Vector2(8000, -8000), new THREE.Vector2(8000, 8000), new THREE.Vector2(-8000, 8000)]);
      sh.holes.push(new THREE.Path([new THREE.Vector2(-cx + 2, -cz + 2), new THREE.Vector2(-cx + 2, cz - 2), new THREE.Vector2(cx - 2, cz - 2), new THREE.Vector2(cx - 2, -cz + 2)]));
      loin.geometry.dispose(); loin.geometry = new THREE.ShapeGeometry(sh);
      var hb = 0, nbB = 0; for (var e = 0; e <= 40; e++) { var t = e / 40; [[t * B.W, 0], [t * B.W, B.H], [0, t * B.H], [B.W, t * B.H]].forEach(function (q) { hb += D.hauteur(B, q[0], q[1]); nbB++; }); }
      loin.rotation.x = -Math.PI / 2; loin.position.set(cx, hb / nbB - 4, cz); scene.add(loin);
      var N = 160, P = [], C = [], I = [], brume = new THREE.Color(amb.brume), roc = new THREE.Color('#4a5246');
      for (var i = 0; i <= N; i++) {
        var a = i / N * Math.PI * 2, n = br(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 4), n2 = br(Math.cos(a) * 9 + 40, Math.sin(a) * 9, 3);
        var hM = 50 + Math.pow(n, 2.0) * 420 + n2 * 60, r0 = 2600, r1 = 3900 + n * 600, r2 = 5200;
        [[r0, -40, 0], [r1 * 0.9, hM * 0.35, 0.4], [r1, hM, 1], [r2, hM * 0.5, 0.7]].forEach(function (q) { P.push(cx + Math.cos(a) * q[0], q[1], cz + Math.sin(a) * q[0]); var col = roc.clone().lerp(brume, 0.52 - q[2] * 0.14); C.push(col.r, col.g, col.b); });
      }
      for (var j = 0; j < N; j++) for (var k = 0; k < 3; k++) { var a0 = j * 4 + k, b0 = (j + 1) * 4 + k; I.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1); }
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
      var mont = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); scene.add(mont);
    })();
    var ter = terrain(B, rd, amb.sol); scene.add(ter);
    if (B.terrain === 'cote') {
      var eau = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshStandardMaterial({ color: '#2b5160', roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.92 }));
      eau.rotation.x = -Math.PI / 2; eau.position.set(B.W / 2 - 3500, -8, B.H / 2); scene.add(eau);
    }
    var hmin = 1e9; for (var q = 0; q < B.haut.length; q++) hmin = Math.min(hmin, B.haut[q]); if (B.terrain === 'cote') hmin = 0;
    var jupe = new THREE.Mesh(new THREE.RingGeometry(1500, 9000, 48, 1), new THREE.MeshStandardMaterial({ color: '#56653a', roughness: 1 }));
    jupe.rotation.x = -Math.PI / 2; jupe.position.set(B.W / 2, hmin - 1, B.H / 2); if (B.terrain !== 'cote') scene.add(jupe);
    var bord = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200), new THREE.MeshStandardMaterial({ color: '#56653a', roughness: 1 }));
    bord.rotation.x = -Math.PI / 2; bord.position.set(B.W / 2, hmin - 1.2, B.H / 2); if (B.terrain !== 'cote') scene.add(bord);
    var puff = texPuff();
    R = { B: B, rd: rd, scene: scene, cam: cam, sol: sol, dome: dome, ter: ter, camp: opts.camp, opts: opts, horloge: 0, vitesse: 1, pause: false, sel: [], missiles: [], impacts: [], epaves: [], crateres: [], tousCrat: [], fini: false,
      cible: new THREE.Vector3(B.W / 2, 0, opts.camp === 'att' ? B.H - 420 : B.obj.z + 200), dist: 1700, intro: { t: 0, d0: 1700, d1: 430 }, yaw: opts.camp === 'att' ? 0 : Math.PI, tang: 0.66,
      fx: { fumee: Particules(scene, 2600, false, puff), feu: Particules(scene, 900, true, puff), traits: Traits(scene, 260) }, cles: {}, deploiement: true, qNiv: qNiv, qChoix: qChoix, tImg: [], nImgO: 0 };
    R.arbres = arbres(B, scene, qNiv >= 1); R.maisons = village(B, scene); fortifications(B, scene); R.eol = eoliennes(B, scene); ligneElectrique(B, scene); if (qNiv >= 2) { try { R.herbe = herbe(B, scene, ter.userData.U); } catch (e) { R.herbe = null; } }
    R.U = preparerUnites(B, scene);
    // objectif : drapeau + cercle
    var anneau = new THREE.Mesh(new THREE.RingGeometry(146, 152, 64), new THREE.MeshBasicMaterial({ color: '#f3d27a', transparent: true, opacity: 0.55, depthWrite: false }));
    anneau.rotation.x = -Math.PI / 2; anneau.position.set(B.obj.x, D.hauteur(B, B.obj.x, B.obj.z) + 2.5, B.obj.z); scene.add(anneau); R.anneau = anneau;
    var mat = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 14, 6), new THREE.MeshStandardMaterial({ color: '#777' })); mat.position.set(B.obj.x, anneau.position.y + 5, B.obj.z); scene.add(mat);
    R.drapeau = new THREE.Mesh(new THREE.PlaneGeometry(5, 3), new THREE.MeshStandardMaterial({ color: D.FACTIONS[B.camps.def].coul, side: THREE.DoubleSide })); R.drapeau.position.set(B.obj.x + 2.5, anneau.position.y + 10.5, B.obj.z); scene.add(R.drapeau);
    // zone de déploiement
    var zw = B.W, zh = 480, zz = R.camp === 'att' ? B.H - zh / 2 - 10 : B.obj.z + 60;
    R.zone = new THREE.Mesh(new THREE.PlaneGeometry(R.camp === 'att' ? zw - 40 : 1100, R.camp === 'att' ? zh : 900), new THREE.MeshBasicMaterial({ color: '#7fb0e8', transparent: true, opacity: 0.12, depthWrite: false }));
    R.zone.rotation.x = -Math.PI / 2; R.zone.position.set(R.camp === 'att' ? B.W / 2 : B.obj.x, 80, R.camp === 'att' ? zz : B.obj.z + 60); // plus ajoutée à la scène : la zone est peinte sur le sol (un plan à 80 m coupait les collines)
    R.zoneRect = R.camp === 'att' ? { x0: 20, x1: B.W - 20, z0: B.H - zh - 10, z1: B.H - 10 } : { x0: B.obj.x - 550, x1: B.obj.x + 550, z0: B.obj.z - 390, z1: B.obj.z + 510 };
    // cratères (décalcomanies)
    R.cratereIM = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, function (g) { var d = g.createRadialGradient(32, 32, 2, 32, 32, 31); d.addColorStop(0, 'rgba(20,16,12,.85)'); d.addColorStop(.6, 'rgba(50,40,30,.5)'); d.addColorStop(1, 'rgba(60,50,40,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), 400);
    R.cratereIM.count = 0; R.cratereIM.frustumCulled = false; scene.add(R.cratereIM);
    // cicatrices des batailles précédentes dans cette province : cratères et carcasses restent (comme dans Regiments)
    if (B.cicatrices) {
      (B.cicatrices.cr || []).forEach(function (c) { R.crateres.push([c[0], c[1]]); });
      var parM = {}; (B.cicatrices.ep || []).forEach(function (e) { (parM[e[3]] = parM[e[3]] || []).push(e); });
      var mE = matUnite(true);
      Object.keys(parM).forEach(function (nom) { D.res.modele(nom).then(function (md) { if (!R || R.scene !== scene) return; md.parts.forEach(function (p) {
        var L = parM[nom], im = new THREE.InstancedMesh(p.geo, mE, L.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(1.45, 1.45, 1.45);
        L.forEach(function (e, k) { Q.setFromAxisAngle(Y, -e[2] + Math.PI / 2); M.compose(new THREE.Vector3(e[0], D.hauteur(B, e[0], e[1]), e[1]), Q, S); M.multiply(new THREE.Matrix4().makeTranslation(p.pivot[0], p.pivot[1], p.pivot[2])); im.setMatrixAt(k, M); im.setColorAt(k, new THREE.Color(0.07, 0.065, 0.06)); });
        im.castShadow = im.receiveShadow = true; scene.add(im);
      }); }).catch(function () {}); });
    }
    // traces au sol
    R.nTraces = 0;
    R.tracesIM = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(32, 32, function (g) { g.fillStyle = 'rgba(40,32,24,.0)'; g.fillRect(0, 0, 32, 32); var gr = g.createLinearGradient(0, 0, 32, 0); [[0, 0], [0.12, .22], [0.32, .22], [0.42, 0], [0.58, 0], [0.68, .22], [0.88, .22], [1, 0]].forEach(function (q) { gr.addColorStop(q[0], 'rgba(48,38,28,' + q[1] + ')'); }); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), 1500);
    R.tracesIM.count = 0; R.tracesIM.frustumCulled = false; scene.add(R.tracesIM);
    // anneaux de sélection
    R.anneaux = new THREE.InstancedMesh(new THREE.RingGeometry(0.88, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false, depthTest: false }), 400);
    R.anneaux.count = 0; R.anneaux.renderOrder = 5; R.anneaux.frustumCulled = false; scene.add(R.anneaux);
    R.ligne = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.7, depthTest: false }));
    R.ligne.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(400 * 6), 3)); R.ligne.geometry.setDrawRange(0, 0);
    R.ligne.renderOrder = 6; R.ligne.frustumCulled = false; scene.add(R.ligne);
    R.lueur = new THREE.PointLight('#ffb060', 0, 160, 1.6); scene.add(R.lueur);
    if (amb.pluie) {
      var ng = 2200, gp = new Float32Array(ng * 6), gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3));
      R.gouttes = { n: ng, p: gp, g: gg, l: new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: '#c8d2da', transparent: true, opacity: 0.35, depthWrite: false })) };
      for (var q = 0; q < ng; q++) { gp[q * 6] = (Math.random() - 0.5) * 500; gp[q * 6 + 1] = Math.random() * 220; gp[q * 6 + 2] = (Math.random() - 0.5) * 500; }
      R.gouttes.l.frustumCulled = false; scene.add(R.gouttes.l);
    }
    R.explosion = function (x, y, z, f, pous) {
      if (f >= 0.9 && (!R.lueurT || R.lueurT < 0.3)) { R.lueur.position.set(x, y + 4, z); R.lueurT = 1; R.lueurF = f; }
      for (var i = 0; i < 10 * f; i++) R.fx.feu.emettre(x, y + 1, z, { vx: (Math.random() - 0.5) * 18 * f, vy: Math.random() * 14 * f, vz: (Math.random() - 0.5) * 18 * f, vie: 0.5 + Math.random() * 0.4, t0: 6 * f, t1: 14 * f, coul: 0.5 + Math.random() * 0.5, a: 0.9 });
      for (var k = 0; k < 14 * f; k++) R.fx.fumee.emettre(x, y + 1, z, { vx: (Math.random() - 0.5) * 12 * f, vy: 3 + Math.random() * 8 * f, vz: (Math.random() - 0.5) * 12 * f, vie: 3 + Math.random() * 3, t0: 6 * f, t1: 26 * f, coul: pous ? 0.35 : 0.1 + Math.random() * 0.2, a: 0.6, pous: pous && Math.random() < 0.6, mont: 1.5 });
      var dc = Math.hypot(x - R.cible.x, z - R.cible.z); if (dc < 400 && f > 1) R.secousse = Math.max(R.secousse || 0, (1 - dc / 400) * 1.2);
    };
    R.annonce = opts.annonce || function () {}; R.alerte = opts.alerte || function () {};
    entrees(cv);
    R.U.pret.then(function () { redim(); });
    window.addEventListener('resize', redim);
    var t0 = performance.now();
    function boucle(now) {
      if (!R || R.rd !== rd) return;
      var dtr0 = (now - t0) / 1000, dtr = Math.min(0.1, dtr0); t0 = now;
      if (!document.hidden && dtr0 < 1 && !R.intro) { R.tImg.push(dtr0 * 1000); if (R.tImg.length >= 90) { var t2 = R.tImg.slice().sort(function (a, b) { return a - b; }), med = t2[45]; R.tImg = []; if (R.qChoix === 'auto' && med > 27 && R.qNiv > 0) { qualite(R.qNiv - 1, true); R.annonce('Qualité graphique abaissée : ' + NOMS_Q[R.qNiv] + ' (fluidité)', ''); } else if (R.qChoix === 'auto' && med < 13 && R.qNiv < 2 && !R.qMonte) { R.qMonte = 1; qualite(R.qNiv + 1, true); } } }
      image(dtr);
      R.raf = requestAnimationFrame(boucle);
    }
    R.raf = requestAnimationFrame(boucle);
    return R;
  }

  function ratioQualite(n) { var dpr = window.devicePixelRatio || 1; return n >= 2 ? Math.min(dpr, 1.5) : n === 1 ? Math.min(dpr, 1) : Math.min(dpr, 0.75); }
  var NOMS_Q = ['Économie', 'Normale', 'Haute'];
  function qualite(n, auto) {
    if (!R) return; R.qNiv = Math.max(0, Math.min(2, n)); R.rd.setPixelRatio(ratioQualite(R.qNiv)); redim();
    try { if (auto) localStorage.setItem('fda-q-auto', R.qNiv); } catch (e) {}
  }
  function redim() {
    if (!R) return;
    var cv = R.rd.domElement, w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight;
    R.rd.setSize(w, h, false); R.cam.aspect = w / h; R.cam.updateProjectionMatrix();
    R.fx.fumee.mat.uniforms.ech.value = R.fx.feu.mat.uniforms.ech.value = h * 0.9;
  }

  function camera(dt) {
    if (R.intro) { R.intro.t += dt / 3.2; var k = Math.min(1, R.intro.t), e = 1 - Math.pow(1 - k, 3); R.dist = R.intro.d0 + (R.intro.d1 - R.intro.d0) * e; R.yaw0 = R.yaw0 == null ? R.yaw : R.yaw0; R.yaw = R.yaw0 + (1 - e) * 0.6; if (k >= 1) { R.intro = null; } }
    var c = R.cles, v = R.dist * 0.9 * dt, f = new THREE.Vector3(Math.sin(R.yaw), 0, -Math.cos(R.yaw)), d = new THREE.Vector3(Math.cos(R.yaw), 0, Math.sin(R.yaw));
    if (c.ArrowUp || c.KeyW || c.KeyZ) R.cible.addScaledVector(f, v);
    if (c.ArrowDown || c.KeyS) R.cible.addScaledVector(f, -v);
    if (c.ArrowLeft || c.KeyA || c.KeyQ && false) R.cible.addScaledVector(d, -v);
    if (c.ArrowRight || c.KeyD) R.cible.addScaledVector(d, v);
    if (c.KeyQ) R.yaw -= dt * 1.2; if (c.KeyE) R.yaw += dt * 1.2;
    if (R.bord) { R.cible.addScaledVector(d, R.bord.x * v); R.cible.addScaledVector(f, -R.bord.y * v); }
    R.cible.x = Math.max(0, Math.min(R.B.W, R.cible.x)); R.cible.z = Math.max(0, Math.min(R.B.H, R.cible.z));
    R.cible.y = D.hauteur(R.B, R.cible.x, R.cible.z);
    var dist = R.dist, ang = R.tang * (0.55 + 0.45 * Math.min(1, dist / 900));
    var off = new THREE.Vector3(-Math.sin(R.yaw) * Math.cos(ang), Math.sin(ang), Math.cos(R.yaw) * Math.cos(ang)).multiplyScalar(dist);
    R.cam.position.copy(R.cible).add(off);
    var hs = D.hauteur(R.B, R.cam.position.x, R.cam.position.z) + 12; if (R.cam.position.y < hs) R.cam.position.y = hs;
    if (R.secousse > 0) { R.cam.position.x += (Math.random() - 0.5) * R.secousse * 3; R.cam.position.y += (Math.random() - 0.5) * R.secousse * 3; R.secousse -= dt * 2; }
    R.cam.lookAt(R.cible);
    // l'ombre suit le regard
    R.sol.position.copy(R.cible).addScaledVector(SOLEIL, 700); R.sol.target.position.copy(R.cible);
    var s = Math.min(700, Math.max(220, dist * 0.75)), sc = R.sol.shadow.camera; if (Math.abs(sc.right - s) > 30) { sc.left = sc.bottom = -s; sc.right = sc.top = s; sc.updateProjectionMatrix(); }
    R.dome.position.copy(R.cam.position);
  }

  function image(dtr) {
    var B = R.B; R.rect = R.rd.domElement.getBoundingClientRect();
    camera(dtr);
    var dt = R.pause || R.deploiement ? 0 : dtr * R.vitesse;
    if (dt > 0 && !B.fin) {
      var n = Math.ceil(dt / 0.1); for (var i = 0; i < n; i++) D.pas(B, dt / n);
      if (B.fin && !R.fini) { R.fini = true; setTimeout(function () { R && R.opts.fin && R.opts.fin(B); }, 1800); }
    }
    R.horloge += dt; if (R.ter.userData.U) R.ter.userData.U.uTemps.value += dtr;
    effets(dt);
    // missiles et impacts
    for (var m = R.missiles.length - 1; m >= 0; m--) {
      var M = R.missiles[m]; M.t += dt; var s = Math.min(1, M.t * M.vit / M.d);
      var x = M.a.x + (M.b.x - M.a.x) * s, y = M.a.y + (M.b.y - M.a.y) * s + Math.sin(s * Math.PI) * M.d * 0.03, z = M.a.z + (M.b.z - M.a.z) * s;
      if (dt > 0) { R.fx.fumee.emettre(x, y, z, { vie: 1.6, t0: 1.2, t1: 4, coul: 0.48, a: 0.35 }); R.fx.feu.emettre(x, y, z, { vie: 0.05, t0: 1.6, t1: 1.6, coul: 0.6, a: 1 }); }
      if (s >= 1) { R.missiles.splice(m, 1); R.explosion(x, y, z, M.touche ? 0.9 : 0.6, !M.touche); D.sons.jouer('explosion', x, z); }
    }
    for (var k = R.impacts.length - 1; k >= 0; k--) {
      var I = R.impacts[k]; I.t -= dt; if (I.t > 0) continue; R.impacts.splice(k, 1);
      if (I.lourd) R.explosion(I.x, I.y, I.z, 0.6, !I.touche);
      else if (!I.touche || I.cible !== 'inf') { for (var q = 0; q < 2; q++) R.fx.fumee.emettre(I.x, I.y, I.z, { vy: 2, vie: 0.8, t0: 1, t1: 3, coul: 0.4, a: 0.5, pous: 1 }); if (I.cible !== 'inf' && I.touche) R.fx.feu.emettre(I.x, I.y, I.z, { vie: 0.08, t0: 1.5, t1: 2, coul: 0.6, a: 1 }); }
    }
    // épaves qui brûlent
    if (R.eol && dt > 0) R.eol.maj(dt);
    if (R.herbe) R.herbe.maj(R.horloge);
    R.epaves.forEach(function (E) { if (E.t > 0 && dt > 0) { E.t -= dt; if (Math.random() < dt * 6) R.fx.fumee.emettre(E.x + (Math.random() - .5) * 2, E.y, E.z + (Math.random() - .5) * 2, { vy: 4, vx: 1.5, vie: 6, t0: 3, t1: 16, coul: 0.05, a: 0.55, mont: 1 }); if (E.t > 50 && Math.random() < dt * 8) R.fx.feu.emettre(E.x, E.y, E.z, { vy: 3, vie: 0.5, t0: 2, t1: 4, coul: 0.8, a: 0.8 }); } });
    // traces de chenilles et de roues (décalcomanies qui s'effacent)
    if (dt > 0) B.unites.forEach(function (U) { if (U.s.classe !== 'veh') return; U.el.forEach(function (e) {
      if (!e.vivant || !e.bouge) return; if (e.dTrace != null && Math.hypot(e.x - e.tx0, e.z - e.tz0) < 3.5) return;
      e.tx0 = e.x; e.tz0 = e.z; var k = R.nTraces++ % 1500, M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -e.dir + Math.PI / 2);
      M4.compose(new THREE.Vector3(e.x, D.hauteur(B, e.x, e.z) + 0.12, e.z), Q4, new THREE.Vector3(U.t === 'char' || U.t === 'dca' ? 3.4 : 2.6, 1, 4)); R.tracesIM.setMatrixAt(k, M4); e.dTrace = 1;
      R.tracesIM.count = Math.min(1500, R.nTraces); R.tracesIM.instanceMatrix.needsUpdate = true; }); });
    // poussière des véhicules en mouvement
    if (dt > 0) B.unites.forEach(function (U) { if (U.s.classe !== 'veh') return; if (U.camp !== R.camp && !D.estVu(B, R.camp, U)) return; U.el.forEach(function (e) { if (e.vivant && e.bouge && Math.random() < dt * 5) R.fx.fumee.emettre(e.x - Math.cos(e.dir) * 4, e.y + 0.5, e.z - Math.sin(e.dir) * 4, { vy: 1.2, vie: 2.5, t0: 2, t1: 8, coul: 0.4, a: 0.3, pous: 1 }); }); });
    if (R.lueurT > 0) { R.lueurT = Math.max(0, R.lueurT - dtr * 3.5); R.lueur.intensity = R.lueurT * R.lueurT * 3000 * R.lueurF; }
    while (R.crateres.length) { var c = R.crateres.shift(), M4 = new THREE.Matrix4(), s2 = 5 + Math.random() * 3; M4.makeScale(s2, 1, s2); M4.setPosition(c[0], D.hauteur(B, c[0], c[1]) + 0.3, c[1]); R.nCrat = (R.nCrat || 0) + 1; R.tousCrat.push([Math.round(c[0]), Math.round(c[1])]); R.cratereIM.setMatrixAt((R.nCrat - 1) % 400, M4); R.cratereIM.count = Math.min(400, R.nCrat); R.cratereIM.instanceMatrix.needsUpdate = true; }
    R.fx.fumee.maj(dtr * (dt > 0 ? R.vitesse : 0.15)); R.fx.feu.maj(dtr * (dt > 0 ? R.vitesse : 0.15)); R.fx.traits.maj(dt);
    majUnites(dtr);
    majAnneaux();
    if (R.drapeau) { R.drapeau.material.color.set(B.ctrl > 45 ? D.FACTIONS[B.camps.att].coul : D.FACTIONS[B.camps.def].coul); R.drapeau.rotation.y = Math.sin(R.horloge * 2) * 0.2; }
    R.zone.visible = R.deploiement;
    var zr = R.zoneRect, uz = R.ter && R.ter.userData.U && R.ter.userData.U.uZone; if (uz) { if (R.deploiement) uz.value.set(zr.x0, zr.z0, zr.x1, zr.z1); else uz.value.set(0, 0, -1, -1); }
    if (R.gouttes) { var G2 = R.gouttes, gp2 = G2.p, cx = R.cible.x, cy = R.cible.y, cz = R.cible.z; for (var q = 0; q < G2.n; q++) { var o = q * 6, y = gp2[o + 1] - dtr * 70; if (y < 0) y += 220; gp2[o + 1] = y; gp2[o + 3] = gp2[o] + 0.6; gp2[o + 4] = y + 3.2; gp2[o + 5] = gp2[o + 2]; } G2.l.position.set(cx, cy, cz); G2.g.attributes.position.needsUpdate = true; }
    if (!(R.nImg = (R.nImg || 0) + 1) || R.nImg % 8 === 0) miniCarte();
    R.nImgO++; R.rd.shadowMap.needsUpdate = R.nImgO < 30 || ((R.pause || R.deploiement) ? R.nImgO % 15 === 0 : R.nImgO % 2 === 0);
    R.rd.render(R.scene, R.cam);
    if (R.opts.image) R.opts.image(R);
  }

  function miniCarte() {
    var cv = document.getElementById('miniCarte'); if (!cv) return;
    var g = cv.getContext('2d'), B = R.B, w = cv.width, h = cv.height, sx = w / B.W, sz = h / B.H;
    if (!R.fondMini) {
      var c = document.createElement('canvas'); c.width = w; c.height = h; var gc = c.getContext('2d'), im = gc.createImageData(w, h);
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var wx = x / sx, wz = y / sz, cv2 = D.couvert(B, wx, wz), hh = D.hauteur(B, wx, wz), o = (y * w + x) * 4, l = 1 + hh / 220;
        var col = cv2 === 4 ? [44, 82, 98] : cv2 === 1 ? [40, 62, 30] : cv2 === 2 ? [150, 140, 125] : cv2 === 3 ? [70, 70, 70] : [96, 112, 62];
        if (Math.abs(wx - B.routeX(wz)) < 6) col = [60, 60, 60];
        im.data[o] = col[0] * l; im.data[o + 1] = col[1] * l; im.data[o + 2] = col[2] * l; im.data[o + 3] = 255;
      }
      gc.putImageData(im, 0, 0); R.fondMini = c;
      cv.onclick = function (e) { var r = cv.getBoundingClientRect(); R.cible.x = (e.clientX - r.left) / r.width * B.W; R.cible.z = (e.clientY - r.top) / r.height * B.H; };
    }
    g.drawImage(R.fondMini, 0, 0);
    g.strokeStyle = '#f3d27a'; g.beginPath(); g.arc(B.obj.x * sx, B.obj.z * sz, 150 * sx, 0, 7); g.stroke();
    B.unites.forEach(function (U) {
      if (U.fui) return; var mien = U.camp === R.camp; if (!mien && !D.estVu(B, R.camp, U)) return;
      g.fillStyle = mien ? (R.sel.indexOf(U) >= 0 ? '#ffe9a8' : '#7fb0e8') : '#ff6b5b';
      U.el.forEach(function (e) { if (e.vivant) g.fillRect(e.x * sx - 1.5, e.z * sz - 1.5, 3, 3); });
    });
    // champ de vision de la caméra
    var p = [[0, 0], [1, 0], [1, 1], [0, 1]].map(function (q) { var r = R.rd.domElement.getBoundingClientRect(), s2 = solSous(r.left + q[0] * r.width, r.top + q[1] * r.height); return s2; });
    if (p.every(function (q) { return q; })) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.beginPath(); p.forEach(function (q, i) { (i ? g.lineTo : g.moveTo).call(g, q.x * sx, q.z * sz); }); g.closePath(); g.stroke(); }
  }

  function majAnneaux() {
    var B = R.B, k = 0, M4 = new THREE.Matrix4(), col = new THREE.Color(), pos = [];
    B.unites.forEach(function (U) {
      if (U.fui) return;
      var mien = U.camp === R.camp, vu = mien || D.estVu(B, R.camp, U); if (!vu) return;
      var sel = R.sel.indexOf(U) >= 0, survol = R.survol === U;
      if (!sel && !survol && !(mien && R.deploiement)) return;
      var r = U.s.classe === 'inf' ? 1.6 : U.s.classe === 'air' ? 9 : 5.5;
      col.set(mien ? (sel ? '#ffe39a' : '#7fb0e8') : '#ff6b5b');
      U.el.forEach(function (e) { if (!e.vivant || k >= 400) return; M4.makeScale(r, 1, r); M4.setPosition(e.x, D.hauteur(B, e.x, e.z) + 0.6, e.z); R.anneaux.setMatrixAt(k, M4); R.anneaux.setColorAt(k, col); k++; });
      if (sel && mien && U.ordre.k === 'aller') { var c = D.centre(U); if (c) pos.push(c.x, D.hauteur(B, c.x, c.z) + 2, c.z, U.ordre.x, D.hauteur(B, U.ordre.x, U.ordre.z) + 2, U.ordre.z); }
    });
    R.anneaux.count = k; R.anneaux.instanceMatrix.needsUpdate = true; if (R.anneaux.instanceColor) R.anneaux.instanceColor.needsUpdate = true;
    var lp = R.ligne.geometry.attributes.position; lp.array.set(pos.slice(0, lp.array.length)); lp.needsUpdate = true; R.ligne.geometry.setDrawRange(0, Math.min(pos.length, lp.array.length) / 3);
  }

  // ---------- souris, clavier, toucher ----------
  var ray = new THREE.Raycaster();
  function solSous(x, y) {
    var r = R.rd.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1), R.cam);
    var h = ray.intersectObject(R.ter, false)[0]; return h ? h.point : null;
  }
  function ecran(x, y, z) { var v = new THREE.Vector3(x, y, z).project(R.cam), r = R.rect || (R.rect = R.rd.domElement.getBoundingClientRect()); return { x: (v.x + 1) / 2 * r.width + r.left, y: (1 - v.y) / 2 * r.height + r.top, z: v.z }; }
  function uniteSous(x, y) {
    var best = null, bd = 30;
    R.B.unites.forEach(function (U) {
      if (U.fui || D.vivants(U) === 0) return;
      if (U.camp !== R.camp && !D.estVu(R.B, R.camp, U)) return;
      U.el.forEach(function (e) { if (!e.vivant) return; var p = ecran(e.x, e.y + (U.s.classe === 'inf' ? 1 : 2), e.z); if (p.z > 1) return; var d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = U; } });
    });
    return best;
  }
  function selectionner(L, ajout) { if (!ajout) R.sel = []; L.forEach(function (U) { if (R.sel.indexOf(U) < 0) R.sel.push(U); }); if (R.opts.selection) R.opts.selection(R.sel); }

  function ordreAller(p, dir) {
    var L = R.sel.filter(function (U) { return U.camp === R.camp && D.vivants(U) > 0 && !U.fui; }); if (!L.length) return;
    var gx = 0, gz = 0; L.forEach(function (U) { var c = D.centre(U); gx += c.x; gz += c.z; }); gx /= L.length; gz /= L.length;
    var d = dir != null ? dir : Math.atan2(p.z - gz, p.x - gx), px = Math.cos(d + Math.PI / 2), pz = Math.sin(d + Math.PI / 2);
    // les unités se rangent côte à côte, chacune garde sa place relative
    var tri = L.slice().sort(function (a, b) { var ca = D.centre(a), cb = D.centre(b); return (ca.x - gx) * px + (ca.z - gz) * pz - ((cb.x - gx) * px + (cb.z - gz) * pz); });
    var larg = tri.map(function (U) { return D.vivants(U) * (U.s.classe === 'inf' ? 11 : U.s.classe === 'air' ? 45 : 32) + 30; }), tot = larg.reduce(function (a, b) { return a + b; }, 0), x0 = -tot / 2;
    tri.forEach(function (U, i) {
      var o = x0 + larg[i] / 2; x0 += larg[i];
      var tx = p.x + px * o, tz = p.z + pz * o;
      if (R.deploiement) { var Z = R.zoneRect; tx = Math.max(Z.x0, Math.min(Z.x1, tx)); tz = Math.max(Z.z0, Math.min(Z.z1, tz)); D.placer(R.B, U, tx, tz, d); U.ordre = { k: 'tenir' }; U.el.forEach(function (e) { e.rd = d; }); }
      else D.ordonner(R.B, U, { k: 'aller', x: tx, z: tz, dir: d, course: R.cles.ShiftLeft || R.course });
    });
    // repère au sol
    for (var q = 0; q < 6; q++) R.fx.feu.emettre(p.x, D.hauteur(R.B, p.x, p.z) + 2, p.z, { vie: 0.6, t0: 6, t1: 14, coul: 0.2, a: 0.25 });
    D.sons.jouer('ordre');
  }
  function ordreAttaque(T) {
    R.sel.forEach(function (U) { if (U.camp === R.camp) D.ordonner(R.B, U, { k: 'attaquer', id: T.id }); });
    // ceux qui sont trop loin s'approchent
    R.sel.forEach(function (U) {
      if (U.camp !== R.camp || R.deploiement) return; var c = D.centre(U), ct = D.centre(T); if (!c || !ct) return;
      var po = 0; U.s.armes.forEach(function (a) { po = Math.max(po, a.portee); }); var d = Math.hypot(ct.x - c.x, ct.z - c.z);
      if (d > po * 0.9) { var k = (d - po * 0.8) / d; D.ordonner(R.B, U, { k: 'aller', x: c.x + (ct.x - c.x) * k, z: c.z + (ct.z - c.z) * k }); U.cible = T.id; }
    });
    D.sons.jouer('ordre');
  }

  function entrees(cv) {
    var bas = null, boite = document.getElementById('boiteSel'), toucheIds = {};
    cv.oncontextmenu = function (e) { e.preventDefault(); };
    cv.onpointerdown = function (e) {
      cv.setPointerCapture(e.pointerId);
      if (e.pointerType === 'touch') { toucheIds[e.pointerId] = { x: e.clientX, y: e.clientY }; if (Object.keys(toucheIds).length === 2) { var ks = Object.keys(toucheIds); R.pince = { d: Math.hypot(toucheIds[ks[0]].x - toucheIds[ks[1]].x, toucheIds[ks[0]].y - toucheIds[ks[1]].y), dist: R.dist }; bas = null; return; } }
      bas = { x: e.clientX, y: e.clientY, b: e.button, t: performance.now(), sol: solSous(e.clientX, e.clientY), cible: R.cible.clone(), yaw: R.yaw, touch: e.pointerType === 'touch' };
    };
    cv.onpointermove = function (e) {
      if (e.pointerType === 'mouse') { var r = cv.getBoundingClientRect(), m = 6; R.bord = { x: e.clientX < r.left + m ? -1 : e.clientX > r.right - m ? 1 : 0, y: e.clientY < r.top + m ? -1 : e.clientY > r.bottom - m ? 1 : 0 }; }
      if (toucheIds[e.pointerId]) { toucheIds[e.pointerId] = { x: e.clientX, y: e.clientY }; if (R.pince) { var ks = Object.keys(toucheIds); if (ks.length === 2) { var d = Math.hypot(toucheIds[ks[0]].x - toucheIds[ks[1]].x, toucheIds[ks[0]].y - toucheIds[ks[1]].y); R.dist = Math.max(90, Math.min(1800, R.pince.dist * R.pince.d / d)); } return; } }
      if (!bas) { R.survol = uniteSous(e.clientX, e.clientY); return; }
      var dx = e.clientX - bas.x, dy = e.clientY - bas.y;
      if (bas.b === 1 || (bas.b === 0 && e.altKey)) { R.yaw = bas.yaw + dx * 0.006; R.tang = Math.max(0.35, Math.min(1.35, R.tang - e.movementY * 0.004)); return; }
      if (bas.touch && !R.sel.length || bas.b === 0 && bas.touch) { // un doigt : déplacer la vue
        var s = R.dist / 600; var f = new THREE.Vector3(Math.sin(R.yaw), 0, -Math.cos(R.yaw)), dd = new THREE.Vector3(Math.cos(R.yaw), 0, Math.sin(R.yaw));
        R.cible.copy(bas.cible).addScaledVector(dd, -dx * s).addScaledVector(f, dy * s); bas.glisse = true; return;
      }
      if (bas.b === 0 && Math.hypot(dx, dy) > 8) { boite.style.display = 'block'; boite.style.left = Math.min(bas.x, e.clientX) + 'px'; boite.style.top = Math.min(bas.y, e.clientY) + 'px'; boite.style.width = Math.abs(dx) + 'px'; boite.style.height = Math.abs(dy) + 'px'; bas.boite = true; }
      if (bas.b === 2 && Math.hypot(dx, dy) > 20) bas.oriente = true;
    };
    cv.onpointerup = function (e) {
      delete toucheIds[e.pointerId]; if (R.pince) { if (!Object.keys(toucheIds).length) R.pince = null; return; }
      if (!bas) return; var b = bas; bas = null; boite.style.display = 'none';
      if (b.b === 1 || b.glisse && !b.boite) return;
      if (b.b === 0 && b.boite) {
        var x0 = Math.min(b.x, e.clientX), x1 = Math.max(b.x, e.clientX), y0 = Math.min(b.y, e.clientY), y1 = Math.max(b.y, e.clientY);
        selectionner(R.B.unites.filter(function (U) { if (U.camp !== R.camp || U.fui) return false; var c = D.centre(U); if (!c) return false; var p = ecran(c.x, D.hauteur(R.B, c.x, c.z), c.z); return p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1; }), e.shiftKey);
        return;
      }
      var U = uniteSous(e.clientX, e.clientY);
      if (b.b === 2 || (b.touch && R.sel.length && (!U || U.camp !== R.camp))) {
        if (U && U.camp !== R.camp && !R.deploiement) ordreAttaque(U);
        else { var p = b.sol || solSous(e.clientX, e.clientY); if (!p) return; var dir = null; if (b.oriente) { var p2 = solSous(e.clientX, e.clientY); if (p2) dir = Math.atan2(p2.z - p.z, p2.x - p.x); } ordreAller(p, dir); }
        return;
      }
      if (U && U.camp === R.camp) {
        if (performance.now() - (R.dernierClic || 0) < 320 && R.dernierU === U) { var c = D.centre(U); R.cible.set(c.x, 0, c.z); }
        R.dernierClic = performance.now(); R.dernierU = U;
        selectionner([U], e.shiftKey);
      } else if (!U) selectionner([], false);
      else if (U) { R.survol = U; if (R.opts.info) R.opts.info(U); }
    };
    cv.onwheel = function (e) { e.preventDefault(); R.intro = null; R.dist = Math.max(90, Math.min(1800, R.dist * (1 + Math.sign(e.deltaY) * 0.12))); };
    cv.onpointerleave = function () { R.bord = null; };
    R.clavier = function (e, down) { R.cles[e.code] = down; };
  }
  function clavier(e, down) { if (R && R.clavier) R.clavier(e, down); }

  function fermer() {
    if (!R) return;
    cancelAnimationFrame(R.raf); window.removeEventListener('resize', redim);
    D.res.liberer(R.scene);
    if (R_champsRT) { R_champsRT.dispose(); R_champsRT = null; }
    if (R_solRT) { R_solRT.dispose(); R_solRT = null; }
    var cv = R.rd.domElement; ['oncontextmenu', 'onpointerdown', 'onpointermove', 'onpointerup', 'onwheel', 'onpointerleave'].forEach(function (k) { cv[k] = null; });
    var mc = document.getElementById('miniCarte'); if (mc) mc.onclick = null;
    try { DERN_CIC = cicatrices(); } catch (e) { DERN_CIC = null; } // lu par l'interface après la fermeture
    R.rd.renderLists.dispose(); R.rd.dispose(); R = null;
  }
  var DERN_CIC = null;

  function cicatrices() {
    if (!R) return DERN_CIC; var ep = [];
    R.B.unites.forEach(function (U) { if (U.s.classe !== 'veh') return; U.el.forEach(function (e) { if (!e.vivant) ep.push([Math.round(e.x), Math.round(e.z), Math.round(e.dir * 100) / 100, U.s.modele]); }); });
    var anc = R.B.cicatrices || {};
    return { cr: (anc.cr || []).concat(R.tousCrat.filter(function (c, i) { return i >= (anc.cr || []).length; })).slice(-120), ep: (anc.ep || []).concat(ep).slice(-24) };
  }
  return { cicatrices: cicatrices, qualite: function (choix) { if (!R) return; R.qChoix = choix; try { localStorage.setItem('fda-q', choix); } catch (e) {} qualite(choix === 'auto' ? 2 : +choix); return choix === 'auto' ? 'Auto' : NOMS_Q[+choix]; }, nomsQ: NOMS_Q, ouvrir: ouvrir, fermer: fermer, clavier: clavier, etat: function () { return R; }, ecran: function (x, y, z) { return R ? ecran(x, y, z) : null; },
    selectionner: function (L, a) { if (R) selectionner(L, a); }, centrer: function (U) { var c = D.centre(U); if (c && R) R.cible.set(c.x, 0, c.z); },
    ordreAller: function (p, d) { if (R) ordreAller(p, d); } };
})();
