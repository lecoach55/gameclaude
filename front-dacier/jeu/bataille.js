// Front d'Acier — simulation d'une bataille en temps réel (logique pure, sans affichage ; testable sous Node).
// Le rendu (rendu_bataille.js) lit B.unites[].el[] et vide B.evts à chaque image.
'use strict';
var FDA = typeof FDA !== 'undefined' ? FDA : require('./donnees.js');
(function (D) {
  var CEL = 20; // taille d'une case de la grille (m)
  D.PREC = 0.42; // précision générale : règle la durée des batailles (≈ 5-10 min)

  D.creerBataille = function (o) {
    var gt = o.graineTerrain || o.graine || 1; // terrain : graine propre à la province (même carte à chaque bataille) ; combat : o.graine
    var r = D.rng(gt), W = 2400, H = 1800, T = D.TERRAINS[o.terrain] || D.TERRAINS.plaine;
    var nx = W / CEL + 1, nz = H / CEL + 1, haut = new Float32Array(nx * nz), couv = new Uint8Array(nx * nz);
    var bh = D.bruit(gt * 7 + 3), bf = D.bruit(gt * 13 + 5);
    var obj = { x: W / 2 + (r() - 0.5) * 300 + (o.terrain === 'cote' ? 250 : 0), z: H * 0.36 + (r() - 0.5) * 120 };
    var route = { x0: r() * W * 0.3 + W * 0.35, x1: r() * W * 0.3 + W * 0.35 }; // route nord-sud passant par l'objectif
    var routeX = function (z) { var t = z / H; return z < obj.z ? route.x0 + (obj.x - route.x0) * (z / obj.z) : obj.x + (route.x1 - obj.x) * ((z - obj.z) / (H - obj.z)); };
    for (var j = 0; j < nz; j++) for (var i = 0; i < nx; i++) {
      var x = i * CEL, z = j * CEL, k = j * nx + i;
      var h = (bh(x / 700, z / 700, 5) - 0.5) * 2 * T.relief + (bh(x / 180 + 9, z / 180, 3) - 0.5) * T.relief * 0.25;
      // l'objectif est sur un replat
      var dO = Math.hypot(x - obj.x, z - obj.z); h *= Math.min(1, 0.35 + dO / 600);
      if (o.terrain === 'cote') { var cx = 520 + (bh(z / 400 + 30, 3, 3) - 0.5) * 500; if (x < cx) h = Math.min(h, -9 - (cx - x) * 0.09); else h = Math.max(h, -6 + (x - cx) * 0.05); }
      haut[k] = h;
      var f = bf(x / 260, z / 260, 4);
      var dR = Math.abs(x - routeX(z));
      if (dR < 9) couv[k] = 3;
      else if (dO < 170 * (0.6 + T.ville) && r() < 0.55 * (0.4 + T.ville) && dR > 18) couv[k] = 2;      // maisons du village
      else if (f > 1 - T.foret * 0.95 && dO > 140) couv[k] = 1;
      if (o.terrain === 'cote' && h < -8) couv[k] = 4;                                                  // eau
    }
    var B = { W: W, H: H, nx: nx, nz: nz, haut: haut, couv: couv, obj: obj, terrain: D.TERRAINS[o.terrain] ? o.terrain : 'plaine', t: 0, fin: null, duree: o.duree || 1200,
      unites: [], evts: [], obus: [], r: r, cpt: 0, ctrl: 0, ctrlCamp: null, fort: !!o.fort, camps: { att: o.att.fac, def: o.def.fac },
      ia: o.ia || { att: true, def: true }, graine: gt, graineCombat: o.graine || 1, routeX: routeX, cicatrices: o.cicatrices || null };
    if (o.graineTerrain) B.r = D.rng((o.graine || 1) * 3 + 11);
    var occ = []; B.pris = function (x, z) { return occ.some(function (p) { return Math.hypot(p[0] - x, p[1] - z) < 60; }); }; B.prendre = function (x, z) { occ.push([x, z]); };
    deployer(B, 'att', o.att.unites, o.att.fac, o.att.gen, o.att.tech);
    deployer(B, 'def', o.def.unites, o.def.fac, o.def.gen, o.def.tech);
    B.gen = { att: o.att.gen || null, def: o.def.gen || null };
    return B;
  };

  function hauteur(B, x, z) {
    var fx = Math.max(0, Math.min(B.nx - 1.001, x / CEL)), fz = Math.max(0, Math.min(B.nz - 1.001, z / CEL));
    var i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = B.nx, h = B.haut;
    var a = h[j * n + i], b = h[j * n + i + 1], c = h[(j + 1) * n + i], d = h[(j + 1) * n + i + 1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  D.hauteur = hauteur;
  function couvert(B, x, z) {
    var i = Math.round(x / CEL), j = Math.round(z / CEL);
    if (i < 0 || j < 0 || i >= B.nx || j >= B.nz) return 0;
    return B.couv[j * B.nx + i];
  }
  D.couvert = couvert;

  function deployer(B, camp, liste, fac, gen, tech) {
    var att = camp === 'att', rangs = { front: [], milieu: [], fond: [] };
    liste.forEach(function (u, idx) {
      var s = D.appliquerTechs(D.effetGeneral(D.stats(u.t, fac), gen), tech), n = Math.max(1, Math.round(s.nb * (u.ef == null ? 1 : u.ef)));
      var U = { id: B.unites.length, camp: camp, fac: fac, t: u.t, s: s, src: idx, xp: u.xp || 0, el: [], moral: s.moral, moralMax: s.moral, sup: 0,
        deroute: false, fui: false, ordre: { k: 'tenir' }, cible: null, cIa: B.r() * 2, revele: 0, dir: att ? -Math.PI / 2 : Math.PI / 2, nb0: n };
      for (var e = 0; e < n; e++) U.el.push({ x: 0, z: 0, y: 0, hp: s.pv, dir: U.dir, tour: 0, cd: s.armes.map(function () { return B.r() * 3; }), mun: s.armes.map(function (a) { return a.n ? a.n * 3 : 1e9; }), vivant: true, bouge: false, cible: null, tc: 0 });
      var rg = (u.t === 'art' || u.t === 'dca') ? 'fond' : (u.t === 'reco' || u.t === 'helico') ? 'milieu' : 'front';
      rangs[rg].push(U); B.unites.push(U);
    });
    var cx = att ? B.W / 2 : B.obj.x, prof = { front: att ? B.H - 280 : B.obj.z + 140, milieu: att ? B.H - 230 : B.obj.z + 20, fond: att ? B.H - 120 : Math.max(90, B.obj.z - 260) };
    ['front', 'milieu', 'fond'].forEach(function (rg) {
      var L = rangs[rg], esp = rg === 'front' ? 170 : 220;
      L.forEach(function (U, i) {
        var x = cx + (i - (L.length - 1) / 2) * esp, z = prof[rg] + (B.r() - 0.5) * 40;
        x = Math.max(B.terrain === 'cote' ? 900 : 120, Math.min(B.W - 120, x));
        if (!att && U.s.classe === 'inf') { // cherche un bois ou des maisons à moins de 300 m
          var best = null, bd = 1e9;
          for (var t = 0; t < 60; t++) { var xx = x + (B.r() - 0.5) * 600, zz = z + (B.r() - 0.5) * 400, cv = couvert(B, xx, zz); if ((cv === 1 || cv === 2) && !B.pris(xx, zz)) { var dd = Math.hypot(xx - x, zz - z); if (dd < bd) { bd = dd; best = [xx, zz]; } } }
          if (best) { x = best[0]; z = best[1]; B.prendre(x, z); }
        }
        placer(B, U, x, z, U.dir);
        U.ordre = { k: 'tenir' };
      });
    });
  }

  function ecartClasse(U) { return U.s.classe === 'inf' ? 11 : U.s.classe === 'air' ? 45 : 32; }
  function placer(B, U, x, z, dir) {
    var esp = ecartClasse(U), n = U.el.length, px = Math.cos(dir + Math.PI / 2), pz = Math.sin(dir + Math.PI / 2);
    U.el.forEach(function (e, i) {
      var k = i - (n - 1) / 2, rang = U.s.classe === 'inf' ? (i % 2) * 6 : 0;
      e.x = x + px * k * esp - Math.cos(dir) * rang; e.z = z + pz * k * esp - Math.sin(dir) * rang;
      e.dir = dir; e.tour = 0; e.y = hauteur(B, e.x, e.z) + (U.s.classe === 'air' ? (U.s.alt || 32) : 0);
    });
  }
  D.placer = placer;

  D.centre = function (U) {
    var x = 0, z = 0, n = 0;
    U.el.forEach(function (e) { if (e.vivant) { x += e.x; z += e.z; n++; } });
    return n ? { x: x / n, z: z / n, n: n } : null;
  };
  function vivants(U) { var n = 0; U.el.forEach(function (e) { if (e.vivant) n++; }); return n; }
  D.vivants = vivants;
  function actif(U) { return !U.fui && vivants(U) > 0; }

  // ordres donnés par le joueur ou l'IA
  D.ordonner = function (B, U, ordre) {
    if (!actif(U) || U.deroute) return;
    if (ordre.k === 'aller') {
      var c = D.centre(U); if (!c) return;
      var dir = ordre.dir != null ? ordre.dir : Math.atan2(ordre.z - c.z, ordre.x - c.x);
      U.ordre = { k: 'aller', x: clamp(ordre.x, 30, B.W - 30), z: clamp(ordre.z, 30, B.H - 30), dir: dir, course: !!ordre.course };
      U.cible = null;
    } else if (ordre.k === 'attaquer') { U.ordre = { k: 'attaquer', id: ordre.id }; U.cible = ordre.id; }
    else U.ordre = { k: 'tenir' };
  };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // --- vue : qui voit qui (par camp, toutes les 0,5 s) ---
  function ligneVue(B, ax, ay, az, bx, by, bz) {
    for (var k = 1; k < 7; k++) {
      var t = k / 7, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = ay + (by - ay) * t;
      if (hauteur(B, x, z) > y + 1) return false;
    }
    return true;
  }
  function majVue(B) {
    B.vus = { att: {}, def: {} };
    var U = B.unites;
    for (var a = 0; a < U.length; a++) {
      var A = U[a]; if (!actif(A)) continue;
      for (var b = 0; b < U.length; b++) {
        var Bb = U[b]; if (Bb.camp === A.camp || !actif(Bb) || B.vus[A.camp][Bb.id]) continue;
        var ca = D.centre(A), cb = D.centre(Bb);
        var cv = couvert(B, cb.x, cb.z), camo = Bb.revele > 0 ? 1 : Bb.s.classe === 'inf' ? (cv === 1 || cv === 2 ? 0.42 : 0.8) : Bb.s.classe === 'veh' ? (cv === 1 ? 0.65 : 1) : 1.2;
        if (A.s.thermique && camo < 1) camo = (camo + 1) / 2;
        var vis = A.s.vis * camo, d = Math.hypot(ca.x - cb.x, ca.z - cb.z);
        if (d > vis) continue;
        var ya = hauteur(B, ca.x, ca.z) + (A.s.classe === 'air' ? 32 : 3), yb = hauteur(B, cb.x, cb.z) + (Bb.s.classe === 'air' ? 32 : 2);
        if (A.s.classe === 'air' || Bb.s.classe === 'air' || ligneVue(B, ca.x, ya, ca.z, cb.x, yb, cb.z)) B.vus[A.camp][Bb.id] = 1;
      }
    }
  }
  D.estVu = function (B, camp, U) { return !!(B.vus && B.vus[camp] && B.vus[camp][U.id]); };

  // --- dégâts ---
  function degats(a, s) {
    if (s.classe === 'air') return a.aa || 0;
    if (s.classe === 'veh') return a.at >= 30 ? a.at * (1 - 0.05 * s.blind) : (a.at + a.ap * 0.12) * Math.max(0.04, 1 - 0.26 * s.blind);
    return a.ap;
  }
  D.degats = degats;
  function utile(a, s) { return degats(a, s) > 0.5; }

  function blesser(B, T, e, d, source) {
    if (!e.vivant) return;
    e.hp -= d; T.sup = Math.min(1, T.sup + (T.s.classe === 'inf' ? 0.12 : 0.05));
    T.moral -= d / (T.s.pv * T.nb0) * 25;
    if (e.hp <= 0) {
      e.vivant = false; e.hp = 0;
      T.moral -= 45 / T.nb0 + 3;
      B.evts.push({ k: 'mort', u: T.id, e: T.el.indexOf(e), x: e.x, y: e.y, z: e.z, classe: T.s.classe });
      if (source) source.tues = (source.tues || 0) + 1;
      // les unités voisines du même camp sont ébranlées
      B.unites.forEach(function (V) { if (V.camp === T.camp && V !== T && actif(V)) { var c = D.centre(V); if (c && Math.hypot(c.x - e.x, c.z - e.z) < 250) V.moral -= 3; } });
    }
  }

  function tirer(B, U, e, wi, T, te, dist) {
    var a = U.s.armes[wi];
    e.cd[wi] = a.cad * (0.85 + B.r() * 0.3); e.mun[wi]--; U.revele = 4; B.dernierTir = B.t;
    var ya = e.y + (U.s.classe === 'inf' ? 1.4 : 2), yb = te.y + (T.s.classe === 'inf' ? 1 : 1.5);
    if (a.ind) { // obus d'artillerie : vol puis impact dispersé
      var ang = B.r() * 6.283, dd = B.r() * a.disp * (0.5 + dist / a.portee);
      B.obus.push({ x: te.x + Math.cos(ang) * dd, z: te.z + Math.sin(ang) * dd, t: B.t + 2 + dist / 450, a: a, u: U.id, x0: e.x, z0: e.z });
      B.evts.push({ k: 'tir', u: U.id, e: U.el.indexOf(e), w: wi, x: e.x, y: ya, z: e.z, tx: te.x, ty: yb, tz: te.z, ind: 1, classe: U.s.classe });
      return;
    }
    var cv = couvert(B, te.x, te.z);
    var p = a.prec * D.PREC * (1 - 0.5 * dist / a.portee);
    if (T.s.classe === 'inf') p *= (cv === 2 ? 0.42 : cv === 1 ? 0.55 : 0.85) * (te.bouge ? 1.1 : 1);
    else if (T.s.classe === 'veh') p *= (cv === 1 ? 0.8 : 1) * (te.bouge ? 0.85 : 1);
    else p *= 0.85;
    if (T.camp === 'def' && B.fort) p *= 0.72;
    if (e.bouge) p *= U.s.classe === 'inf' ? 0.55 : 0.8;
    p *= 1 - U.sup * 0.5;
    p *= 1 + Math.min(0.25, U.xp * 0.05);
    var touche = B.r() < p, d = degats(a, T.s) * (0.8 + B.r() * 0.4);
    // les chars sont plus vulnérables de flanc et de dos
    if (touche && T.s.classe === 'veh' && T.s.blind >= 3) {
      var ang = Math.atan2(e.z - te.z, e.x - te.x), rel = Math.abs(((ang - te.dir) % 6.283 + 9.425) % 6.283 - 3.1416);
      if (rel > 1.2) d *= a.at >= 30 ? 1.5 : 2.2;
    }
    B.evts.push({ k: 'tir', u: U.id, e: U.el.indexOf(e), w: wi, x: e.x, y: ya, z: e.z, tx: te.x + (touche ? 0 : (B.r() - 0.5) * 16), ty: yb, tz: te.z + (touche ? 0 : (B.r() - 0.5) * 16),
      touche: touche, missile: a.at >= 40 || (a.aa || 0) >= 40, lourd: a.at >= 90, classe: U.s.classe, cible: T.s.classe });
    if (touche) blesser(B, T, te, d, U); else T.sup = Math.min(1, T.sup + 0.03);
  }

  function choisirCible(B, U, e) {
    var vus = B.vus[U.camp], meil = null, sc = 1e9, portee = 0;
    U.s.armes.forEach(function (a) { portee = Math.max(portee, a.portee); });
    for (var k = 0; k < B.unites.length; k++) {
      var T = B.unites[k];
      if (T.camp === U.camp || !actif(T) || !vus[T.id]) continue;
      var ok = false; U.s.armes.forEach(function (a) { if (utile(a, T.s)) ok = true; });
      if (!ok) continue;
      var prefere = (U.cible === T.id) ? 0.3 : 1;
      for (var m = 0; m < T.el.length; m++) {
        var te = T.el[m]; if (!te.vivant) continue;
        var d = Math.hypot(te.x - e.x, te.z - e.z); if (d > portee) continue;
        // priorité : ce qu'on blesse le mieux, au plus près
        var best = 0; U.s.armes.forEach(function (a) { if (d <= a.portee && (!a.min || d >= a.min)) best = Math.max(best, degats(a, T.s) / a.cad); });
        if (best <= 0) continue;
        var s = d / best * prefere;
        if (s < sc) { sc = s; meil = { T: T, te: te, d: d }; }
      }
    }
    return meil;
  }

  function vitesse(B, U, e) {
    var v = U.s.vit, cv = couvert(B, e.x, e.z);
    if (U.s.classe === 'veh') v *= cv === 1 ? 0.45 : cv === 2 ? 0.6 : cv === 3 ? 1.25 : 1;
    if (U.s.classe === 'inf') v *= cv === 1 ? 0.8 : 1;
    if (U.deroute) v *= 1.25;
    if (U.ordre && U.ordre.course && U.s.classe === 'inf') v *= 1.6;
    return v;
  }

  function bouger(B, U, dt) {
    var o = U.ordre, n = U.el.length;
    if (U.deroute) { o = { k: 'aller', x: D.centre(U).x, z: U.camp === 'att' ? B.H + 50 : -50, dir: U.camp === 'att' ? Math.PI / 2 : -Math.PI / 2 }; }
    U.el.forEach(function (e) { e.bouge = false; });
    if (o.k !== 'aller') return;
    var esp = ecartClasse(U), px = Math.cos(o.dir + Math.PI / 2), pz = Math.sin(o.dir + Math.PI / 2), tous = true;
    var vmin = 1e9; U.el.forEach(function (e) { if (e.vivant) vmin = Math.min(vmin, vitesse(B, U, e)); });
    var vivs = U.el.filter(function (e) { return e.vivant; });
    vivs.forEach(function (e, i) {
      var k = i - (vivs.length - 1) / 2, rang = U.s.classe === 'inf' ? (i % 2) * 6 : 0;
      var tx = o.x + px * k * esp - Math.cos(o.dir) * rang, tz = o.z + pz * k * esp - Math.sin(o.dir) * rang;
      var dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz);
      if (d < 1.5) { if (!U.deroute) { var dd = o.dir - e.dir; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); e.dir += clamp(dd, -dt * 1.5, dt * 1.5); } return; }
      tous = false;
      var v = Math.min(vitesse(B, U, e), vmin * 1.25), pas = Math.min(d, v * dt);
      // virage progressif (véhicules)
      var cap = Math.atan2(dz, dx), dd2 = Math.atan2(Math.sin(cap - e.dir), Math.cos(cap - e.dir));
      var tr = U.s.classe === 'veh' ? 1.2 : 4; e.dir += clamp(dd2, -tr * dt, tr * dt);
      if (Math.abs(dd2) > 1.2 && U.s.classe === 'veh' && d > 8) pas *= 0.3;
      var nx2 = e.x + dx / d * pas, nz2 = e.z + dz / d * pas;
      if (U.s.classe !== 'air' && couvert(B, nx2, nz2) === 4) { if (!U.deroute) return; }
      e.x = nx2; e.z = nz2; e.bouge = true;
      if (!U.deroute) { e.x = clamp(e.x, 5, B.W - 5); e.z = clamp(e.z, 5, B.H - 5); }
    });
    if (tous && !U.deroute) U.ordre = { k: 'tenir' };
  }

  function exploser(B, ob) {
    var a = ob.a;
    B.evts.push({ k: 'impact', x: ob.x, z: ob.z, y: hauteur(B, ob.x, ob.z), r: a.souffle });
    B.unites.forEach(function (T) {
      if (!actif(T) || T.s.classe === 'air') return;
      var touche = false;
      T.el.forEach(function (te) {
        if (!te.vivant) return;
        var d = Math.hypot(te.x - ob.x, te.z - ob.z); if (d > a.souffle * 2.2) return;
        touche = true; if (d > a.souffle) { T.sup = Math.min(1, T.sup + 0.1); return; }
        var f = 1 - d / a.souffle, cv = couvert(B, te.x, te.z);
        var dg = T.s.classe === 'inf' ? a.ap * f * (cv === 2 ? 0.45 : cv === 1 ? 0.6 : 1) * (T.camp === 'def' && B.fort ? 0.6 : 1) : a.at * f * Math.max(0.15, 1 - 0.2 * T.s.blind);
        var src = B.unites[ob.u];
        blesser(B, T, te, dg * (0.7 + B.r() * 0.6), src && src.camp !== T.camp ? src : null);
      });
      if (touche) { T.sup = Math.min(1, T.sup + 0.25); T.moral -= 2; }
    });
  }

  // --- IA (pour l'ennemi, et pour le joueur en résolution automatique) ---
  function ia(B, U) {
    if (U.deroute || !actif(U)) return;
    var c = D.centre(U), vus = B.vus[U.camp], ennemis = [], amis = [];
    B.unites.forEach(function (T) { if (!actif(T)) return; if (T.camp !== U.camp) { if (vus[T.id]) ennemis.push(T); } else if (T !== U) amis.push(T); });
    var proche = null, dp = 1e9;
    ennemis.forEach(function (T) { var ct = D.centre(T), d = Math.hypot(ct.x - c.x, ct.z - c.z); if (d < dp) { dp = d; proche = { T: T, c: ct, d: d }; } });
    var portee = 0; U.s.armes.forEach(function (a) { if (!a.ind) portee = Math.max(portee, a.portee); });
    var att = U.camp === 'att', obj = B.obj;
    var aller = function (x, z, course) { if (U.ordre.k === 'aller' && Math.hypot(U.ordre.x - x, U.ordre.z - z) < 60) return; D.ordonner(B, U, { k: 'aller', x: x, z: z, course: course }); };
    if (U.t === 'art') { if (proche && proche.d < 550) aller(c.x + (c.x - proche.c.x) * 0.8, c.z + (att ? 250 : -250)); return; }
    if (U.t === 'dca') { // suit le gros des troupes, en retrait
      var gx = 0, gz = 0, gn = 0; amis.forEach(function (A) { if (A.s.classe !== 'air' && A.t !== 'art') { var ca = D.centre(A); gx += ca.x; gz += ca.z; gn++; } });
      if (gn) { gx /= gn; gz /= gn; var bz = gz + (att ? 260 : -260); if (Math.hypot(bz - c.z, gx - c.x) > 200) aller(gx, bz); }
      return;
    }
    if (!att) { // défenseur : tient autour de l'objectif, contre-attaque à portée
      var dObj = Math.hypot(c.x - obj.x, c.z - obj.z);
      if (proche && proche.d < portee * 1.4 && Math.hypot(proche.c.x - obj.x, proche.c.z - obj.z) < 900 && proche.d > portee * 0.85 && U.s.classe !== 'inf') { var k1 = (proche.d - portee * 0.8) / proche.d; aller(c.x + (proche.c.x - c.x) * k1, c.z + (proche.c.z - c.z) * k1); }
      else if (dObj > 450 && !(proche && proche.d < portee)) aller(obj.x + (c.x - obj.x) * 0.3, obj.z + (c.z - obj.z) * 0.3);
      else if (B.ctrlCamp === 'att' && dObj > 80) aller(obj.x, obj.z, true);
      return;
    }
    // attaquant
    if (U.t === 'reco') { if (proche && proche.d < 700) aller(c.x, c.z + 150); else if (!proche || proche.d > 950) aller(c.x * 0.7 + obj.x * 0.3, c.z - 260); return; }
    if (U.s.classe === 'air') { if (proche) { var k2 = Math.max(0, (proche.d - portee * 0.85) / proche.d); if (k2 > 0.05) aller(c.x + (proche.c.x - c.x) * k2, c.z + (proche.c.z - c.z) * k2); } else aller(obj.x + (B.r() - 0.5) * 400, obj.z + 450); return; }
    if (proche && proche.d < portee * 0.85) {
      if (U.s.classe === 'inf' && proche.d > 180 && proche.T.s.classe !== 'air') aller(c.x + (proche.c.x - c.x) * 0.25, c.z + (proche.c.z - c.z) * 0.25, false);
      else U.ordre = { k: 'tenir' };
      return;
    }
    var cx = obj.x + (c.x - obj.x) * 0.25, cz = obj.z + 40;
    if (proche && proche.d < 1600) { var k3 = Math.max(0, (proche.d - portee * 0.75) / proche.d); cx = c.x + (proche.c.x - c.x) * k3; cz = c.z + (proche.c.z - c.z) * k3; }
    var dx = cx - c.x, dz = cz - c.z, dd = Math.hypot(dx, dz), pasMax = 350;
    if (dd > pasMax) { cx = c.x + dx / dd * pasMax; cz = c.z + dz / dd * pasMax; }
    aller(cx, cz, U.s.classe === 'inf' && !proche);
  }

  // --- un pas de simulation ---
  D.pas = function (B, dt) {
    if (B.fin) return;
    B.t += dt;
    var ti = Math.floor(B.t * 2) !== Math.floor((B.t - dt) * 2);
    if (ti || !B.vus) majVue(B);
    B.unites.forEach(function (U) {
      if (!actif(U)) return;
      U.revele = Math.max(0, U.revele - dt); U.sup = Math.max(0, U.sup - dt * 0.12);
      if (U.sup < 0.25) U.moral = Math.min(U.moralMax, U.moral + dt * (U.deroute ? 2.4 : 0.9) * (B.gen && B.gen[U.camp] && B.gen[U.camp].trait === 'meneur' ? 1.5 : 1));
      if (!U.deroute && U.moral < 22) { U.deroute = true; B.evts.push({ k: 'deroute', u: U.id }); }
      else if (U.deroute && U.moral > 58) { U.deroute = false; U.ordre = { k: 'tenir' }; B.evts.push({ k: 'ralliement', u: U.id }); }
      if (B.ia[U.camp]) { U.cIa -= dt; if (U.cIa <= 0) { U.cIa = 2 + B.r(); ia(B, U); } }
      bouger(B, U, dt);
      U.el.forEach(function (e) { if (e.vivant) e.y = hauteur(B, e.x, e.z) + (U.s.classe === 'air' ? (U.s.alt || 32) : 0); });
      if (U.deroute) { var c = D.centre(U); if (c && (c.z > B.H + 20 || c.z < -20)) { U.fui = true; B.evts.push({ k: 'fuite', u: U.id }); } return; }
      // tir
      U.el.forEach(function (e) {
        if (!e.vivant) return;
        for (var w = 0; w < e.cd.length; w++) e.cd[w] -= dt;
        e.tc -= dt;
        if (e.tc <= 0 || !e.cible || !e.cible.te.vivant) { e.tc = 0.5 + B.r() * 0.4; e.cible = choisirCible(B, U, e); }
        var C = e.cible; if (!C || !C.te.vivant || !actif(C.T)) return;
        var d = Math.hypot(C.te.x - e.x, C.te.z - e.z);
        // la tourelle (ou le soldat) se tourne vers la cible
        var ang = Math.atan2(C.te.z - e.z, C.te.x - e.x);
        if (U.s.classe === 'veh') { var rel = Math.atan2(Math.sin(ang - e.dir - e.tour), Math.cos(ang - e.dir - e.tour)); e.tour += clamp(rel, -dt * 1.4, dt * 1.4); }
        else if (!e.bouge || U.s.classe === 'air') { var rr = Math.atan2(Math.sin(ang - e.dir), Math.cos(ang - e.dir)); e.dir += clamp(rr, -dt * 3, dt * 3); }
        for (var wi = 0; wi < U.s.armes.length; wi++) {
          var a = U.s.armes[wi];
          if (e.cd[wi] > 0 || e.mun[wi] <= 0 || d > a.portee || (a.min && d < a.min) || !utile(a, C.T.s)) continue;
          if (a.at >= 40 && C.T.s.classe === 'inf') continue; // pas de missile sur un fantassin
          if (U.s.classe === 'veh' && !a.ind) { var rel2 = Math.atan2(Math.sin(ang - e.dir - e.tour), Math.cos(ang - e.dir - e.tour)); if (Math.abs(rel2) > 0.25) continue; }
          tirer(B, U, e, wi, C.T, C.te, d);
          break;
        }
      });
    });
    // obus en vol
    for (var i = B.obus.length - 1; i >= 0; i--) if (B.obus[i].t <= B.t) { exploser(B, B.obus[i]); B.obus.splice(i, 1); }
    // contrôle de l'objectif
    var pres = { att: 0, def: 0 };
    B.unites.forEach(function (U) { if (!actif(U) || U.deroute || U.s.classe === 'air') return; var tient = U.s.classe === 'inf' || U.t === 'vbci'; U.el.forEach(function (e) { if (e.vivant && Math.hypot(e.x - B.obj.x, e.z - B.obj.z) < 150) pres[U.camp] += tient ? 1 : 0.001; }); });
    if (pres.att >= 1 && pres.def < 1) B.ctrl = Math.min(90, B.ctrl + dt); else if (pres.def >= 1 && pres.att < 1) B.ctrl = Math.max(0, B.ctrl - dt * 2);
    B.ctrlCamp = pres.att >= 1 && pres.def < 1 ? 'att' : pres.def >= 1 && pres.att < 1 ? 'def' : null;
    D.verifierFin(B);
  };

  D.valeur = function (B, camp) {
    var v = 0; B.unites.forEach(function (U) { if (U.camp === camp && actif(U) && !U.deroute) v += vivants(U) / U.s.nb * U.s.cout; }); return v;
  };
  D.verifierFin = function (B) {
    var reste = { att: 0, def: 0 };
    B.unites.forEach(function (U) { if (actif(U) && !U.deroute) reste[U.camp]++; });
    if (!reste.att) B.fin = { vainqueur: 'def', raison: "L'assaillant est détruit ou en déroute." };
    else if (!reste.def) B.fin = { vainqueur: 'att', raison: 'Le défenseur est détruit ou en déroute.' };
    else if (B.ctrl >= 90) B.fin = { vainqueur: 'att', raison: "L'objectif est pris et tenu." };
    else if (B.t >= B.duree) B.fin = { vainqueur: 'def', raison: 'Le temps est écoulé : le défenseur tient ses positions.' };
    if (B.fin) B.fin.t = B.t;
  };

  // pertes à reporter sur la campagne : pour chaque unité d'origine, effectif restant (0-1) et expérience
  D.bilan = function (B) {
    var r = { att: [], def: [] };
    B.unites.forEach(function (U) {
      var v = vivants(U), ef = U.fui ? v / U.s.nb * 0.7 : v / U.s.nb;
      r[U.camp][U.src] = { ef: Math.round(ef * 100) / 100, tues: U.tues || 0, xp: U.xp + (U.tues ? Math.min(1, U.tues / 4) : 0.2) };
    });
    r.vainqueur = B.fin && B.fin.vainqueur; r.t = B.t; return r;
  };

  // bataille entièrement simulée (résolution automatique) ; pas plus grossier
  D.resoudre = function (o) {
    var B = D.creerBataille(Object.assign({}, o, { ia: { att: true, def: true } }));
    while (!B.fin) { D.pas(B, 0.25); B.evts.length = 0; }
    return D.bilan(B);
  };
})(FDA);
if (typeof module !== 'undefined') module.exports = FDA;
