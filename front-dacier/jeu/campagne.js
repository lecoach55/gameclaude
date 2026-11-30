// Front d'Acier — campagne au tour par tour (logique pure, testable sous Node) : carte, provinces, armées, économie, IA.
'use strict';
var FDA = typeof FDA !== 'undefined' ? FDA : require('./donnees.js');
(function (D) {
  var CW = 160, CH = 110; // grille de la carte (cases de 10 km)
  D.CARTE = { CW: CW, CH: CH, W: 1600, H: 1100 };

  D.nouvelleCampagne = function (o) {
    var graine = o.graine || (Date.now() % 1e9), r = D.rng(graine), br = D.bruit(graine + 17);
    var G = { v: 1, graine: graine, tour: 1, joueur: o.joueur || 'val', diff: o.diff || 'normal', provinces: [], armees: [], budget: {}, journal: [], nId: 1, fini: null };
    // points de départ (grille secouée)
    var pts = [], nxp = 7, nyp = 5;
    for (var j = 0; j < nyp; j++) for (var i = 0; i < nxp; i++) pts.push({ x: (i + 0.5 + (r() - 0.5) * 0.7) / nxp * CW, y: (j + 0.5 + (r() - 0.5) * 0.7) / nyp * CH });
    // mer au sud-ouest, lac au hasard
    var cases = new Int16Array(CW * CH), mer = function (x, y) { var n = br(x / 22, y / 22, 4); return (x / CW * 0.9 + (1 - y / CH) * 0.7) + (n - 0.5) * 0.5 < 0.42; };
    for (var y = 0; y < CH; y++) for (var x = 0; x < CW; x++) {
      if (mer(x, y)) { cases[y * CW + x] = -1; continue; }
      var m = 1e9, k = 0, px = x + (br(x / 9 + 50, y / 9, 3) - 0.5) * 14, py = y + (br(x / 9, y / 9 + 50, 3) - 0.5) * 14;
      for (var p = 0; p < pts.length; p++) { var d = (pts[p].x - px) * (pts[p].x - px) + (pts[p].y - py) * (pts[p].y - py); if (d < m) { m = d; k = p; } }
      cases[y * CW + x] = k;
    }
    // provinces réelles (assez de terre)
    var cnt = pts.map(function () { return { n: 0, sx: 0, sy: 0, mer: 0 }; });
    for (var c = 0; c < cases.length; c++) { var v = cases[c]; if (v >= 0) { cnt[v].n++; cnt[v].sx += c % CW; cnt[v].sy += Math.floor(c / CW); } }
    var map = {}, noms = D.NOMS_VILLES.slice(); for (var q = noms.length - 1; q > 0; q--) { var s = Math.floor(r() * (q + 1)), tmp = noms[q]; noms[q] = noms[s]; noms[s] = tmp; }
    cnt.forEach(function (o2, i) {
      if (o2.n < 90) return;
      var id = G.provinces.length; map[i] = id;
      var cx = o2.sx / o2.n, cy = o2.sy / o2.n, h = br(cx / 30 + 7, cy / 30 + 3, 3);
      G.provinces.push({ id: id, nom: noms[id % noms.length], cx: cx, cy: cy, n: o2.n, terrain: h > 0.66 ? 'montagne' : h > 0.56 ? 'colline' : r() < 0.3 ? 'foret' : 'plaine', prop: 'neu', capitale: null, niv: 1 + (r() < 0.35 ? 1 : 0), bat: {}, constr: null, voisins: [], garnison: null });
    });
    for (var c2 = 0; c2 < cases.length; c2++) cases[c2] = cases[c2] >= 0 && map[cases[c2]] != null ? map[cases[c2]] : -1;
    // voisinages et côtes
    var vois = G.provinces.map(function () { return {}; });
    for (var y2 = 0; y2 < CH; y2++) for (var x2 = 0; x2 < CW; x2++) {
      var a = cases[y2 * CW + x2]; if (a < 0) continue;
      [[1, 0], [0, 1]].forEach(function (dv) { var xx = x2 + dv[0], yy = y2 + dv[1]; if (xx >= CW || yy >= CH) return; var b = cases[yy * CW + xx]; if (b === -1) { G.provinces[a].cote = 1; } else if (b !== a) { vois[a][b] = 1; vois[b][a] = 1; } });
    }
    G.provinces.forEach(function (P, i) { P.voisins = Object.keys(vois[i]).map(Number); if (P.cote && P.terrain === 'plaine') P.terrain = 'cote'; });
    G.cases = Array.from(cases);
    // factions : capitales aux quatre coins des terres
    var coins = [[CW, 0], [CW, CH], [CW * 0.35, 0], [CW * 0.62, CH * 0.55]];
    var facs = D.JOUABLES.slice(); var ji = facs.indexOf(G.joueur); facs.splice(ji, 1); facs.unshift(G.joueur);
    var pris = {};
    facs.forEach(function (f, i) {
      var best = null, bd = 1e9; G.provinces.forEach(function (P) { if (pris[P.id]) return; var d = Math.hypot(P.cx - coins[i][0], P.cy - coins[i][1]); var proche = P.voisins.some(function (v) { return pris[v]; }); if (proche) d += 200; if (d < bd) { bd = d; best = P; } });
      best.prop = f; best.capitale = f; best.niv = 3; best.terrain = 'ville'; best.bat = { caserne: 1, usine: 1 }; pris[best.id] = 1;
      var n2 = 0; best.voisins.forEach(function (v) { if (n2 < 2 && !pris[v]) { var P2 = G.provinces[v]; P2.prop = f; pris[v] = 1; n2++; if (n2 === 1) P2.bat = { caserne: 1 }; } });
      G.budget[f] = f === G.joueur ? 600 : (G.diff === 'difficile' ? 750 : G.diff === 'facile' ? 450 : 600);
      var u = ['inf', 'inf', 'at', 'vbci', 'char', 'reco', 'art'];
      if (f === 'esk') u[5] = 'helico'; if (f === 'kor') u.push('art');
      G.armees.push({ id: G.nId++, fac: f, prov: best.id, nom: D.NOMS_ARMEES[i * 3], gen: D.nouveauGeneral(r), unites: u.map(function (t) { return { t: t, ef: 1, xp: 0 }; }), bouge: 0 });
    });
    // milices des provinces neutres
    G.provinces.forEach(function (P) { if (P.prop === 'neu') { P.garnison = []; var n3 = 3 + Math.floor(r() * 4); for (var k2 = 0; k2 < n3; k2++) P.garnison.push({ t: r() < 0.7 ? 'inf' : r() < 0.5 ? 'at' : 'vbci', ef: 0.7 + r() * 0.3, xp: 0 }); } });
    G.ordre = facs; G.tech = {}; D.JOUABLES.forEach(function (f) { G.tech[f] = {}; });
    journal(G, 'La guerre éclate. Les quatre puissances de la région se disputent les provinces de la plaine de Vardanie.');
    return G;
  };

  function de(n) { return /^[AEIOUÉÈÊaeiouéèê]/.test(n) ? "d'" + n : 'de ' + n; }
  D.de = de;
  function journal(G, t, fac) { G.journal.unshift({ tour: G.tour, t: t, fac: fac || null }); if (G.journal.length > 60) G.journal.length = 60; }
  D.journal = journal;

  D.revenu = function (G, f) {
    var s = 0;
    G.provinces.forEach(function (P) { if (P.prop !== f) return; s += 14 + P.niv * 9 + (P.capitale === f ? 25 : 0); if (P.bat.usine) s += D.BATIMENTS.usine.revenu; if (P.bat.raffinerie) s += D.BATIMENTS.raffinerie.revenu; if (P.terrain === 'cote') s += 6; });
    if (f === G.joueur && G.fierte >= G.tour) s += 20;
    return s;
  };
  D.entretien = function (G, f) { var s = 0; G.armees.forEach(function (A) { if (A.fac === f) { var e = 0; A.unites.forEach(function (u) { e += D.stats(u.t, f).entr; }); s += A.gen && A.gen.trait === 'logisticien' ? e * 0.8 : e; } }); if (f === G.joueur && G.stock >= G.tour) s *= 0.5; return Math.round(s); };
  D.force = function (G, liste, f) { var s = 0; liste.forEach(function (u) { s += D.stats(u.t, f).cout * (u.ef == null ? 1 : u.ef) * (1 + (u.xp || 0) * 0.1); }); return s; };

  // cessez-le-feu entre deux factions (jusqu'au tour indiqué)
  function clePaix(a, b) { return a < b ? a + '-' + b : b + '-' + a; }
  D.enPaix = function (G, a, b) { return !!(G.paix && G.paix[clePaix(a, b)] >= G.tour); };
  D.forceTotale = function (G, f) { var s = 0; G.armees.forEach(function (A) { if (A.fac === f) s += D.force(G, A.unites, f); }); return s; };
  // l'IA accepte si elle est plus faible, ou menacée ailleurs ; jamais deux fois de suite sans pause
  D.proposerPaix = function (G, f) {
    G.paix = G.paix || {}; G.refus = G.refus || {};
    if (f === 'neu') return { ok: false, texte: 'Les milices locales ne négocient pas.' };
    if (D.enPaix(G, G.joueur, f)) return { ok: false, texte: 'Un cessez-le-feu est déjà en vigueur.' };
    if (G.sansPaix >= G.tour) return { ok: false, texte: 'Votre accord avec la puissance étrangère interdit toute négociation jusqu\'au tour ' + G.sansPaix + '.' };
    if (G.refus[f] && G.refus[f] > G.tour - 3) return { ok: false, texte: D.FACTIONS[f].court + ' refuse de vous recevoir avant le tour ' + (G.refus[f] + 3) + '.' };
    var moi = D.forceTotale(G, G.joueur), lui = D.forceTotale(G, f), prov = G.provinces.filter(function (P) { return P.prop === f; }).length;
    var ok = lui < moi * 0.85 || prov <= 2 || (lui < moi * 1.15 && D.rng(G.graine + G.tour)() < 0.5);
    if (!ok) { G.refus[f] = G.tour; return { ok: false, texte: D.FACTIONS[f].court + ' rejette votre proposition : ses généraux se croient plus forts.' }; }
    G.paix[clePaix(G.joueur, f)] = G.tour + 10;
    journal(G, 'Cessez-le-feu signé avec ' + D.FACTIONS[f].nom + ' jusqu\'au tour ' + (G.tour + 10) + '.', G.joueur);
    return { ok: true, texte: D.FACTIONS[f].court + ' accepte un cessez-le-feu de 10 tours.' };
  };

  D.armeesEn = function (G, pid) { return G.armees.filter(function (A) { return A.prov === pid && A.unites.length; }); };
  // défenseurs d'une province : armées présentes + garnison (milice locale ou garde de ville)
  D.defenseurs = function (G, P) {
    var L = [], fac = P.prop;
    D.armeesEn(G, P.id).forEach(function (A) { if (A.fac === P.prop || !fac) { fac = A.fac; A.unites.forEach(function (u) { L.push(u); }); } });
    if (P.garnison) P.garnison.forEach(function (u) { L.push(u); });
    else if (P.prop !== 'neu') {
      var n = P.niv + 1, g = function (t) { L.push({ t: t, ef: 1, xp: 0, garde: 1 }); };
      for (var i = 0; i < n; i++) g('inf');
      if (P.bat.caserne) g('at'); if (P.bat.usine) g('vbci'); if (P.capitale === P.prop) g('art');
      if (P.bat.defenses) { g('inf'); g('inf'); g('at'); }
    }
    var gA = D.armeesEn(G, P.id).filter(function (A) { return A.fac === P.prop && A.gen; })[0];
    return { fac: P.prop, unites: L.slice(0, 14), gen: gA ? gA.gen : null };
  };

  D.peutRecruter = function (G, P, t, f) {
    var s = D.stats(t, f), req = s.req;
    if (P.prop !== f) return 'Province hors de votre contrôle';
    if (!P.bat[req]) return 'Il faut : ' + D.BATIMENTS[req].nom;
    if (G.budget[f] < s.cout) return 'Budget insuffisant';
    var A = D.armeesEn(G, P.id).filter(function (x) { return x.fac === f; })[0];
    if (A && A.unites.length >= 12) return 'Armée complète (12 unités)';
    return null;
  };
  D.recruter = function (G, P, t, f) {
    var e = D.peutRecruter(G, P, t, f); if (e) return e;
    var s = D.stats(t, f); G.budget[f] -= s.cout;
    var A = D.armeesEn(G, P.id).filter(function (x) { return x.fac === f; })[0];
    if (!A) { A = { id: G.nId++, fac: f, prov: P.id, nom: D.NOMS_ARMEES[(G.nId * 5) % D.NOMS_ARMEES.length], gen: D.nouveauGeneral(D.rng(G.graine + G.nId * 31)), unites: [], bouge: 1 }; G.armees.push(A); }
    A.unites.push({ t: t, ef: 0.6, xp: 0, neuve: 1 });
    return null;
  };
  D.construire = function (G, P, b, f) {
    var B = D.BATIMENTS[b];
    if (P.prop !== f) return 'Province hors de votre contrôle';
    if (P.bat[b]) return 'Déjà construit';
    if (P.batSuspendu === b) return 'Usine en grève jusqu\'au tour ' + (P.greve + 1);
    if (P.constr) return 'Un chantier est déjà en cours';
    if (G.budget[f] < B.cout) return 'Budget insuffisant';
    G.budget[f] -= B.cout; P.constr = { b: b, t: B.tours }; return null;
  };

  // déplacement d'une armée vers une province voisine ; rend éventuellement une bataille à livrer
  D.deplacer = function (G, A, pid) {
    var P = G.provinces[A.prov], Q = G.provinces[pid];
    if (A.bouge) return { err: 'Cette armée a déjà bougé ce tour-ci.' };
    if (Q.prop !== A.fac && D.enPaix(G, A.fac, Q.prop)) return { err: 'Un cessez-le-feu vous lie à ' + D.FACTIONS[Q.prop].court + '.' };
    if (P.voisins.indexOf(pid) < 0) return { err: 'Province non voisine.' };
    var ennemis = D.armeesEn(G, pid).filter(function (x) { return x.fac !== A.fac; });
    A.bouge = 1;
    if (Q.prop !== A.fac || ennemis.length) {
      var def = D.defenseurs(G, Q);
      if (!def.unites.length) { prendre(G, Q, A); return { pris: Q }; }
      return { bataille: { att: A, prov: Q, def: def } };
    }
    A.prov = pid; fusionner(G, A); return { ok: 1 };
  };
  function fusionner(G, A) {
    D.armeesEn(G, A.prov).forEach(function (B) {
      if (B === A || B.fac !== A.fac) return;
      while (B.unites.length && A.unites.length < 12) A.unites.push(B.unites.shift());
    });
    G.armees = G.armees.filter(function (B) { return B.unites.length; });
  }
  D.fusionner = fusionner;
  // une bataille calculée en début de tour IA peut être périmée quand vient son tour : on la remet à jour
  D.revaliderBataille = function (G, bt) {
    if (!bt) return null;
    var A = bt.att, Q = bt.prov;
    if (!A.unites.length || G.armees.indexOf(A) < 0) return null;
    if (Q.prop === A.fac && !D.armeesEn(G, Q.id).some(function (x) { return x.fac !== A.fac; })) { A.prov = Q.id; fusionner(G, A); return null; }
    if (Q.prop !== A.fac && D.enPaix(G, A.fac, Q.prop)) return null;
    bt.def = D.defenseurs(G, Q);
    if (!bt.def.unites.length) { prendre(G, Q, A); return null; }
    return bt;
  };
  function prendre(G, Q, A) {
    if (Q.batSuspendu) { Q.bat[Q.batSuspendu] = 1; delete Q.batSuspendu; delete Q.greve; }
    var ancien = Q.prop; Q.prop = A.fac; Q.garnison = null; Q.constr = null; A.prov = Q.id;
    if (Q.capitale && ancien !== A.fac) journal(G, D.FACTIONS[A.fac].court + ' prend ' + Q.nom + ', capitale ' + de(D.FACTIONS[Q.capitale].court) + ' !', A.fac);
    else journal(G, D.FACTIONS[A.fac].court + ' prend ' + Q.nom + (ancien === 'neu' ? ' aux milices.' : ' à ' + D.FACTIONS[ancien].court + '.'), A.fac);
    fusionner(G, A);
    finCampagne(G);
  }

  // applique le résultat d'une bataille (bilan de D.bilan) à la campagne
  D.appliquerBataille = function (G, bt, res) {
    var A = bt.att, Q = bt.prov, defL = bt.def.unites;
    A.unites.forEach(function (u, i) { var b = res.att[i]; if (b) { u.ef = Math.min(1, u.ef * 0 + b.ef); u.xp = Math.min(5, b.xp); delete u.neuve; } });
    A.unites = A.unites.filter(function (u) { return u.ef > 0.12; });
    defL.forEach(function (u, i) { var b = res.def[i]; if (b) { u.ef = b.ef; u.xp = Math.min(5, b.xp); } });
    D.armeesEn(G, Q.id).forEach(function (B) { if (B.fac !== A.fac) B.unites = B.unites.filter(function (u) { return u.ef > 0.12; }); });
    if (Q.garnison) Q.garnison = Q.garnison.filter(function (u) { return u.ef > 0.12; });
    var nomA = D.FACTIONS[A.fac].court, nomD = D.FACTIONS[bt.def.fac].court;
    if (res.vainqueur === 'att') {
      // les défenseurs survivants se replient dans une province amie voisine, sinon ils sont détruits
      D.armeesEn(G, Q.id).forEach(function (B) {
        if (B.fac === A.fac) return;
        var rep = Q.voisins.map(function (v) { return G.provinces[v]; }).filter(function (P) { return P.prop === B.fac; })[0];
        if (rep) { B.prov = rep.id; B.bouge = 1; fusionner(G, B); } else B.unites = [];
      });
      G.armees = G.armees.filter(function (B) { return B.unites.length; });
      if (!A.unites.length) journal(G, 'Victoire à la Pyrrhus ' + de(nomA) + ' à ' + Q.nom + '.', A.fac); promouvoir(G, A.gen, A.fac);
      if (A.unites.length) prendre(G, Q, A);
    } else {
      journal(G, nomD + (bt.def.fac === 'neu' ? ' repoussent' : ' repousse') + ' l\'assaut ' + de(nomA) + ' sur ' + Q.nom + '.', bt.def.fac); promouvoir(G, bt.def.gen, bt.def.fac);
      G.armees = G.armees.filter(function (B) { return B.unites.length; });
    }
    finCampagne(G);
  };

  function promouvoir(G, gen, f) {
    if (!gen) return; gen.vic = (gen.vic || 0) + 1;
    if (gen.grade < 5 && gen.vic >= gen.grade * 2) { gen.grade++; if (f === G.joueur) journal(G, 'Le général ' + gen.nom + ' est promu (' + '★'.repeat(gen.grade) + ').', f); }
  }
  // anciennes campagnes : champs ajoutés depuis la v1
  // brouillard de guerre : on voit ses provinces, leurs voisines et les alentours de ses armées
  D.provVisibles = function (G, f) {
    f = f || G.joueur; var v = G.provinces.map(function () { return false; });
    function voir(P) { v[P.id] = true; P.voisins.forEach(function (i) { v[i] = true; }); }
    G.provinces.forEach(function (P) { if (P.prop === f) voir(P); });
    G.armees.forEach(function (A) { if (A.fac === f) voir(G.provinces[A.prov]); });
    return v;
  };
  D.completer = function (G) {
    (G.provinces || []).forEach(function (P) { if (P.cicatrices && G.tour - P.cicatrices.tour > 12) delete P.cicatrices; });
    G.armees.forEach(function (A) { if (!A.gen) A.gen = D.nouveauGeneral(D.rng(G.graine + A.id * 31)); });
    G.paix = G.paix || {}; G.refus = G.refus || {}; G.tech = G.tech || {}; D.JOUABLES.forEach(function (f) { G.tech[f] = G.tech[f] || {}; });
    return G;
  };

  // événements de campagne pour le joueur (≈ un tour sur trois), toujours avec un choix
  D.EVENEMENTS = [
    { id: 'greve', titre: 'Grève à l\'arsenal', texte: 'Les ouvriers de l\'usine de {p} réclament une prime de risque.', si: function (G, P) { return P.bat.usine; },
      choix: [{ t: 'Payer la prime (−40 M€)', f: function (G) { G.budget[G.joueur] -= 40; } }, { t: 'Refuser : l\'usine est fermée 3 tours (plus de revenu ni de véhicules)', f: function (G, P) { P.constr = P.constr || null; P.greve = G.tour + 2; delete P.bat.usine; P.batSuspendu = 'usine'; } }] },
    { id: 'aide', titre: 'Aide d\'un pays allié', texte: 'Une puissance étrangère propose une aide militaire, contre l\'accès à vos ports.', si: function () { return true; },
      choix: [{ t: 'Accepter (+90 M€, mais aucun cessez-le-feu possible pendant 10 tours)', f: function (G) { G.budget[G.joueur] += 90; G.sansPaix = G.tour + 10; } }, { t: 'Refuser : l\'opinion salue votre indépendance (souscription nationale : +20 M€ par tour pendant 5 tours)', f: function (G) { G.fierte = G.tour + 5; } }] },
    { id: 'volontaires', titre: 'Volontaires', texte: 'Des volontaires affluent dans les bureaux de recrutement de {p}.', si: function (G, P) { return D.armeesEn(G, P.id).some(function (A) { return A.fac === G.joueur && A.unites.length < 12; }); },
      choix: [{ t: 'Les équiper (−20 M€, +1 section d\'infanterie)', f: function (G, P) { var A = D.armeesEn(G, P.id).filter(function (A) { return A.fac === G.joueur; })[0]; if (A) { G.budget[G.joueur] -= 20; A.unites.push({ t: 'inf', ef: 0.8, xp: 0 }); } } }, { t: 'Les renvoyer chez eux', f: function () {} }] },
    { id: 'sabotage', titre: 'Sabotage', texte: 'Un réseau ennemi a saboté le chantier de {p}.', si: function (G, P) { return !!P.constr; },
      choix: [{ t: 'Renforcer la garde (−30 M€, chantier sauvé)', f: function (G) { G.budget[G.joueur] -= 30; } }, { t: 'Laisser faire (chantier retardé d\'un tour)', f: function (G, P) { if (P.constr) P.constr.t++; } }] },
    { id: 'presse', titre: 'La presse s\'inquiète', texte: 'Les journaux dénoncent le coût de la guerre.', si: function () { return true; },
      choix: [{ t: 'Discours à la nation (gratuit)', f: function () {} }, { t: 'Baisse des impôts (−35 M€, les généraux sont confiants : +1 victoire pour chaque général)', f: function (G) { G.budget[G.joueur] -= 35; G.armees.forEach(function (A) { if (A.fac === G.joueur && A.gen) A.gen.vic++; }); } }] },
    { id: 'petrole', titre: 'Cours du pétrole', texte: 'Le baril s\'envole : vos raffineries tournent à plein.', si: function (G) { return G.provinces.some(function (P) { return P.prop === G.joueur && P.bat.raffinerie; }); },
      choix: [{ t: 'Vendre (+60 M€)', f: function (G) { G.budget[G.joueur] += 60; } }, { t: 'Stocker pour l\'armée (entretien −50 % pendant 3 tours)', f: function (G) { G.stock = G.tour + 3; } }] },
    { id: 'mercenaires', titre: 'Compagnie privée', texte: 'Une société militaire privée propose ses services à {p} : un escadron de chars aguerri.', si: function (G, P) { return D.armeesEn(G, P.id).some(function (A) { return A.fac === G.joueur && A.unites.length < 12; }) && G.budget[G.joueur] >= 280; },
      choix: [{ t: 'Engager (−280 M€, chars à pleine force, 2 étoiles)', f: function (G, P) { var A = D.armeesEn(G, P.id).filter(function (A) { return A.fac === G.joueur; })[0]; if (A) { G.budget[G.joueur] -= 280; A.unites.push({ t: 'char', ef: 1, xp: 2 }); } } }, { t: 'Décliner', f: function () {} }] },
    { id: 'espion', titre: 'Un transfuge', texte: 'Un officier ennemi passe la frontière avec des plans de recherche.', si: function (G) { var t = G.tech[G.joueur] || {}; return Object.keys(D.TECHS).some(function (k) { return !t[k]; }); },
      choix: [{ t: 'L\'exploiter (un programme de recherche à moitié prix)', f: function (G) { G.rabais = 0.5; } }, { t: 'Le livrer en échange d\'une rançon (+70 M€)', f: function (G) { G.budget[G.joueur] += 70; } }] },
    { id: 'bombardement', titre: 'Frappe de missiles', texte: 'Des missiles de croisière visent les infrastructures de {p}.', si: function (G, P) { return Object.keys(P.bat).length > 0; },
      choix: [{ t: 'Payer la défense antimissile d\'urgence (−70 M€)', f: function (G) { G.budget[G.joueur] -= 70; } }, { t: 'Encaisser : un bâtiment est détruit', f: function (G, P) { var b = Object.keys(P.bat); if (b.length) delete P.bat[b[b.length - 1]]; } }] }
  ];
  D.tirerEvenement = function (G) {
    var r = D.rng(G.graine + G.tour * 977); if (G.tour < 3 || r() > 0.34) return null;
    var mes = G.provinces.filter(function (P) { return P.prop === G.joueur; }); if (!mes.length) return null;
    var P = mes[Math.floor(r() * mes.length)], L = D.EVENEMENTS.filter(function (e) { return e.si(G, P); });
    if (!L.length) return null; var e = L[Math.floor(r() * L.length)];
    return { e: e, P: P, texte: e.texte.replace('{p}', P.nom) };
  };

  function finCampagne(G) {
    if (G.fini) return;
    var j = G.joueur, mes = G.provinces.filter(function (P) { return P.prop === j; }).length;
    var caps = G.provinces.filter(function (P) { return P.capitale && P.capitale !== j; }), capsPrises = caps.filter(function (P) { return P.prop === j; }).length;
    if (!mes) G.fini = { gagne: false, texte: 'Votre dernière province est tombée : ' + D.FACTIONS[j].nom.replace(/^(La |Le |L\')?/, function (m) { return m ? m.toLowerCase() : ''; }) + ' a perdu la guerre.' };
    else if (capsPrises === caps.length || mes >= G.provinces.length * 0.75) G.fini = { gagne: true, texte: capsPrises === caps.length ? 'Les capitales ennemies sont tombées : la guerre est gagnée.' : 'Vous tenez les trois quarts des provinces : la guerre est gagnée.' };
  }
  D.finCampagne = finCampagne;

  // --- IA d'une faction : recrute, construit, attaque. Rend la liste des batailles qu'elle provoque. ---
  D.rechercher = function (G, f, k) {
    var T = D.TECHS[k]; G.tech = G.tech || {}; G.tech[f] = G.tech[f] || {};
    if (!T) return 'Inconnu'; if (G.tech[f][k]) return 'Déjà acquis'; if (G.budget[f] < T.cout * (f === G.joueur && G.rabais ? G.rabais : 1)) return 'Budget insuffisant';
    var cout = T.cout; if (f === G.joueur && G.rabais) { cout = Math.round(cout * G.rabais); G.rabais = 0; }
    G.budget[f] -= cout; G.tech[f][k] = 1; if (f === G.joueur) journal(G, 'Programme « ' + T.nom + ' » terminé.', f); return null;
  };
  D.tourIA = function (G, f) {
    var r = D.rng(G.graine + G.tour * 101 + f.charCodeAt(0)), batailles = [];
    var mes = G.provinces.filter(function (P) { return P.prop === f; }); if (!mes.length) return batailles;
    var bonus = G.diff === 'difficile' ? 1.2 : G.diff === 'facile' ? 0.85 : 1;
    // constructions : usine, puis raffinerie, puis défenses aux frontières
    mes.forEach(function (P) {
      if (P.constr) return;
      var front = P.voisins.some(function (v) { return G.provinces[v].prop !== f; });
      var b = !P.bat.caserne ? 'caserne' : P.niv >= 2 && !P.bat.usine ? 'usine' : f === 'esk' && P.capitale === f && !P.bat.aeroport ? 'aeroport' : !P.bat.raffinerie && r() < 0.4 ? 'raffinerie' : front && !P.bat.defenses && r() < 0.3 ? 'defenses' : P.capitale && !P.bat.aeroport && r() < 0.3 ? 'aeroport' : null;
      if (b && G.budget[f] > D.BATIMENTS[b].cout + 150) D.construire(G, P, b, f);
    });
    // recherche : une doctrine de temps en temps quand la caisse est pleine
    if (G.budget[f] > 500 && r() < 0.35) { var ks = Object.keys(D.TECHS).filter(function (k) { return !(G.tech && G.tech[f] && G.tech[f][k]); }); if (ks.length) D.rechercher(G, f, ks[Math.floor(r() * ks.length)]); }
    // recrutement : là où une armée existe, sinon à la capitale
    var tries = 0;
    var reserve = G.budget[f] > 400 ? 60 : 160;
    while (G.budget[f] > reserve && tries++ < 12) {
      var P = mes.filter(function (P) { return P.bat.caserne || P.bat.usine; }).sort(function (a, b) {
        var fa = a.voisins.some(function (v) { return G.provinces[v].prop !== f; }) ? 0 : 1, fb = b.voisins.some(function (v) { return G.provinces[v].prop !== f; }) ? 0 : 1; return fa - fb || (b.capitale === f) - (a.capitale === f);
      })[0];
      if (!P) break;
      var DOC = { val: ['char', 'char', 'vbci', 'vbci', 'at', 'inf', 'art', 'dca', 'reco', 'drone'], kor: ['art', 'art', 'char', 'vbci', 'inf', 'at', 'dca', 'reco', 'drone'], sar: ['inf', 'at', 'at', 'vbci', 'vbci', 'char', 'art', 'dca', 'drone'], esk: ['helico', 'helico', 'char', 'vbci', 'dca', 'at', 'drone', 'inf', 'art'] };
      var choix = (DOC[f] || DOC.val).filter(function (t) { return !D.peutRecruter(G, P, t, f); });
      if (!choix.length) break;
      D.recruter(G, P, choix[Math.floor(r() * choix.length)], f);
    }
    // mouvements
    G.armees.filter(function (A) { return A.fac === f && !A.bouge && A.unites.length; }).forEach(function (A) {
      var P = G.provinces[A.prov], fA = D.force(G, A.unites, f) * bonus, best = null, bs = 0;
      if (P.capitale === f && D.armeesEn(G, P.id).filter(function (x) { return x.fac === f; }).length === 1 && P.voisins.some(function (v) { return D.armeesEn(G, v).some(function (x) { return x.fac !== f && !D.enPaix(G, f, x.fac); }); })) return; // la capitale menacée garde son armée
      P.voisins.forEach(function (v) {
        var Q = G.provinces[v]; if (Q.prop === f && !D.armeesEn(G, v).some(function (x) { return x.fac !== f; })) return;
        if (Q.prop !== f && D.enPaix(G, f, Q.prop)) return;
        var def = D.defenseurs(G, Q), fD = D.force(G, def.unites, def.fac) * (Q.bat.defenses ? 1.3 : 1);
        var armeeEnnemie = D.armeesEn(G, v).some(function (x) { return x.fac !== f; });
        var s = (Q.capitale ? 3 : 1) * (Q.niv + (Q.bat.usine ? 1 : 0)) * (fA / (fD + 1)) * (def.fac === G.joueur ? 1.1 : 1) * (armeeEnnemie ? 1.5 : 1) * (0.8 + r() * 0.4);
        if (fA > fD * 1.25 && s > bs) { bs = s; best = Q; }
      });
      if (best) { var res = D.deplacer(G, A, best.id); if (res.bataille) batailles.push(res.bataille); return; }
      // sinon, se rapprocher du front si la province est à l'arrière
      if (!P.voisins.some(function (v) { return G.provinces[v].prop !== f; })) {
        var cible = P.voisins.map(function (v) { return G.provinces[v]; }).filter(function (Q) { return Q.prop === f; }).sort(function (a, b) { return frontDist(G, a, f) - frontDist(G, b, f); })[0];
        if (cible && frontDist(G, cible, f) < frontDist(G, P, f)) D.deplacer(G, A, cible.id);
      }
    });
    return batailles;
  };
  function frontDist(G, P, f) {
    var vus = {}, file = [[P.id, 0]]; vus[P.id] = 1;
    while (file.length) { var c = file.shift(), Q = G.provinces[c[0]]; if (Q.prop !== f) return c[1]; Q.voisins.forEach(function (v) { if (!vus[v]) { vus[v] = 1; file.push([v, c[1] + 1]); } }); }
    return 99;
  }

  // fin du tour d'une faction : revenus, entretien, renforts, chantiers
  D.finTourFaction = function (G, f) {
    var rev = D.revenu(G, f), ent = D.entretien(G, f);
    G.budget[f] = Math.round(G.budget[f] + rev - ent);
    if (G.budget[f] < 0) { // faillite : les unités se débandent
      var A = G.armees.filter(function (x) { return x.fac === f && x.unites.length; })[0];
      if (A) { var u = A.unites.pop(); if (f === G.joueur) journal(G, 'Faute de crédits, une unité (' + D.UNITES[u.t].court + ') est dissoute.', f); }
      G.budget[f] = 0;
    }
    G.armees.forEach(function (A) {
      if (A.fac !== f) return; A.bouge = 0;
      var P = G.provinces[A.prov], chez = P.prop === f;
      A.unites.forEach(function (u) { u.ef = Math.min(1, u.ef + (chez ? (P.bat.caserne || P.bat.usine ? 0.25 : 0.15) : 0.05)); delete u.neuve; });
    });
    G.provinces.forEach(function (P) { if (P.prop === f && P.batSuspendu && P.greve < G.tour + 1) { P.bat[P.batSuspendu] = 1; delete P.batSuspendu; delete P.greve; if (f === G.joueur) journal(G, 'La grève est finie à ' + P.nom + '.', f); } });
    G.provinces.forEach(function (P) {
      if (P.prop !== f || !P.constr) return;
      if (--P.constr.t <= 0) { P.bat[P.constr.b] = 1; if (f === G.joueur) journal(G, D.BATIMENTS[P.constr.b].nom + ' achevée à ' + P.nom + '.', f); P.constr = null; }
    });
    G.armees = G.armees.filter(function (A) { return A.unites.length; });
  };
})(FDA);
if (typeof module !== 'undefined') module.exports = FDA;
