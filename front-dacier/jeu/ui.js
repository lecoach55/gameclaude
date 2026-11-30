// Front d'Acier — interface : écrans, campagne, batailles, sauvegarde.
'use strict';
(function () {
  var D = FDA, $ = function (id) { return document.getElementById(id); };
  var G = null, ECRAN = 'accueil', TEST = false, TK = null, CLE = 'fda-v1', choixFac = 'val', choixDiff = 'normal', provSel = null, armSel = null, batEnCours = null;
  var img = function (m) { return D.res.url('mod/' + m + '.webp', 'image/webp'); };

  function ecran(n) { ECRAN = n; document.querySelectorAll('.ecran').forEach(function (e) { e.classList.toggle('on', e.id === n); }); }
  function toast(t, ms) { var e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(function () { e.classList.remove('on'); }, ms || 2600); }
  function modal(html, actions) {
    $('modalBoite').innerHTML = html + '<div class="actions"></div>';
    var a = $('modalBoite').querySelector('.actions');
    (actions || [{ t: 'Fermer' }]).forEach(function (b) { var x = document.createElement('button'); x.className = 'btn ' + (b.c || ''); x.textContent = b.t; x.onclick = function () { $('modal').classList.remove('on'); if (b.f) b.f(); }; a.appendChild(x); });
    $('modal').classList.add('on');
  }
  function drap(f) { return 'background:url(' + D.res.url('img/emb_' + f + '.webp', 'image/webp') + ') center/contain no-repeat;border:none'; }
  function meur(v) { return Math.round(v) + ' M€'; }

  // ---------- sauvegarde ----------
  var enFinTour = false;
  function sauver() {
    if (!G || TEST || enFinTour) return;
    G.sauveLe = Date.now();
    try { localStorage.setItem(CLE, JSON.stringify(G)); } catch (e) {}
    if (NUAGE) NUAGE.push();
  }
  var NUAGE = null;
  try { NUAGE = SauvegardeEnLigne({ etat: function () { return JSON.stringify(G); }, meta: function () { return { tour: G.tour, fac: G.joueur }; }, coupe: function () { return TEST || !G; } }); } catch (e) {}
  function charger() { try { var s = localStorage.getItem(CLE); return s ? D.completer(JSON.parse(s)) : null; } catch (e) { return null; } }

  // ---------- accueil ----------
  function accueil() {
    ecran('accueil'); D.sons.musique('campagne');
    var s = charger(); $('bContinuer').style.display = s && !s.fini ? '' : 'none';
    if (s) $('bContinuer').textContent = 'Continuer — ' + D.FACTIONS[s.joueur].court + ', tour ' + s.tour;
    D.res.image('img/accueil.jpg').then(function (im) { if (im) document.querySelector('.fond-acc').style.backgroundImage = 'linear-gradient(90deg,rgba(10,12,14,.92) 0%,rgba(10,12,14,.55) 45%,rgba(10,12,14,.1) 75%),url(' + im.src + ')'; $('vitrine').style.display = 'none'; });
    var v = $('vitrine'); v.innerHTML = '';
    [['char', 'Chars de combat'], ['helico', "Hélicoptères d'attaque"], ['vbci', 'Infanterie mécanisée'], ['artillerie', 'Artillerie'], ['dca', 'Défense antiaérienne'], ['reco', 'Reconnaissance']].forEach(function (m) {
      var f = document.createElement('figure'); f.innerHTML = '<img src="' + img(m[0]) + '" alt=""><figcaption>' + m[1] + '</figcaption>'; v.appendChild(f);
    });
    if (NUAGE) NUAGE.get().then(function (m) { var l = s ? 0 : 0; if (m && (!s || m.t > (s.sauveLe || 0)) && m.tour) { $('nuageInfo').innerHTML = 'Partie en ligne trouvée (tour ' + m.tour + ') : <a href="#" id="lienNuage" style="color:#d9b45a">la reprendre</a>'; $('lienNuage').onclick = function (e) { e.preventDefault(); TEST = false; NUAGE.full(m).then(function (t) { if (t) { G = D.completer(JSON.parse(t)); campagne(); } }); }; } });
  }
  $('bContinuer').onclick = function () { TEST = false; G = charger(); if (G) campagne(); };
  $('bNouvelle').onclick = function () { nouvelle(); };
  $('bRapide').onclick = function () { batailleRapide(); };
  $('bAide').onclick = function () {
    modal('<h2>Comment jouer</h2><p><b>La campagne</b> se joue au tour par tour. Chaque tour, vos provinces rapportent un budget ; vos armées coûtent un entretien. Cliquez une province pour y <b>construire</b> (caserne, usine, base aérienne, raffinerie, ligne fortifiée) et <b>recruter</b> des unités. Cliquez une armée (son fanion), puis une province voisine pour l\'y envoyer : si elle est ennemie, une bataille s\'engage.</p>' +
      '<p><b>La bataille</b> se joue en temps réel. Placez vos unités dans la zone bleue, puis lancez l\'assaut. Prenez et tenez l\'objectif (le cercle doré) pendant 90 secondes, ou détruisez l\'ennemi. Le défenseur gagne s\'il tient jusqu\'à la fin du temps.</p>' +
      '<p><b>Conseils.</b> L\'infanterie est presque invisible dans les bois et les maisons. Les chars sont très solides de face mais fragiles de flanc. Les missiles antichars et les hélicoptères tuent les chars ; la défense antiaérienne protège du ciel. L\'artillerie frappe tout ce que vos autres unités voient : la reconnaissance est ses yeux.</p>' +
      '<p><b>Commandes.</b> Clic gauche : choisir une unité, cadre : plusieurs. Clic droit : avancer (glisser pour orienter la ligne) ou attaquer une unité ennemie. Maj + clic droit : au pas de course. Molette : zoom. ZQSD ou flèches : déplacer la vue, A/E : pivoter. Espace : pause. Au doigt : toucher une unité, puis toucher le sol.</p>');
  };
  $('bTest').onclick = function () { TEST = true; if (TK) TK.modeTest(); G = D.nouvelleCampagne({ graine: 12345, joueur: 'val' }); campagne(); toast('Mode test : partie d\'essai, jamais sauvegardée'); };

  // ---------- nouvelle campagne ----------
  function nouvelle() {
    ecran('nouvelle');
    var c = $('choixFac'); c.innerHTML = '';
    D.JOUABLES.forEach(function (f) {
      var F = D.FACTIONS[f], d = document.createElement('div'); d.className = 'fac-carte' + (f === choixFac ? ' sel' : '');
      d.innerHTML = '<h3><span class="drap" style="' + drap(f) + '"></span>' + F.nom + '</h3><p>' + F.bonus + '</p>';
      d.onclick = function () { choixFac = f; nouvelle(); }; c.appendChild(d);
    });
  }
  document.querySelectorAll('[data-diff]').forEach(function (b) { b.onclick = function () { choixDiff = b.dataset.diff; document.querySelectorAll('[data-diff]').forEach(function (x) { x.classList.toggle('sel', x === b); }); }; });
  $('bRetourN').onclick = accueil;
  $('bLancer').onclick = function () { TEST = false; G = D.nouvelleCampagne({ joueur: choixFac, diff: choixDiff }); sauver(); campagne(); };

  // ---------- campagne ----------
  // un événement tiré reste en attente dans la sauvegarde jusqu'au choix (recharger la page ne permet plus de l'esquiver)
  function montrerEvenement(ev) {
    if (!ev) return;
    modal('<h2>' + ev.e.titre + '</h2><p>' + ev.texte + '</p>', ev.e.choix.map(function (c, i) { return { t: c.t, c: i === 0 ? 'or' : '', f: function () { delete G.evtAttente; c.f(G, ev.P); D.journal(G, ev.e.titre + ' : ' + c.t.split(' (')[0] + '.', G.joueur); barre(); sauver(); if (armSel) panneauArmee(armSel); if (provSel != null) panneauProvince(G.provinces[provSel]); } }; }));
  }
  function campagne() {
    ecran('campagne'); provSel = null; armSel = null; D.sons.musique('campagne');
    D.RC.ouvrir(G, { clicProvince: clicProvince, clicArmee: clicArmee });
    var cap = G.provinces.filter(function (P) { return P.capitale === G.joueur; })[0] || G.provinces.filter(function (P) { return P.prop === G.joueur; })[0];
    if (cap) D.RC.centrer({ cx: cap.cx * 0.65 + D.CARTE.CW * 0.35 / 2, cy: cap.cy * 0.65 + D.CARTE.CH * 0.35 / 2 });
    barre(); $('panProv').style.display = 'none'; $('panArmee').style.display = 'none';
    if (G.fini) finCampagne();
    else if (G.evtAttente) { var E = D.EVENEMENTS.filter(function (e) { return e.id === G.evtAttente.id; })[0], PE = G.provinces[G.evtAttente.prov]; if (E && PE) montrerEvenement({ e: E, P: PE, texte: E.texte.replace('{p}', PE.nom) }); else delete G.evtAttente; }
    else if (G.tour === 1 && !G.guideVu) {
      G.guideVu = 1;
      var A0 = G.armees.filter(function (a) { return a.fac === G.joueur; })[0], P0 = A0 && G.provinces[A0.prov];
      modal('<h2>' + D.FACTIONS[G.joueur].nom + '</h2><p>La guerre commence. Votre armée, la <b>' + (A0 ? A0.nom : '') + '</b> du général ' + (A0 && A0.gen ? A0.gen.nom : '') + ', stationne à <b>' + (P0 ? P0.nom : '') + '</b>.</p>' +
        '<p><b>Pour bien commencer :</b> cliquez le fanion de votre armée, puis une province voisine tenue par les milices (en gris) : elles sont faibles, prenez-les pour augmenter vos revenus. Cliquez une de vos provinces pour construire une <b>raffinerie</b> ou une <b>usine</b>, et recruter.</p>' +
        '<p><b>Pour gagner :</b> prenez les capitales ennemies (★) ou les trois quarts des provinces. Bonus de votre nation : ' + D.FACTIONS[G.joueur].bonus + '</p>', [{ t: 'Aux armes', c: 'or' }]);
    }
  }
  function barre() {
    var f = G.joueur, rev = D.revenu(G, f) - D.entretien(G, f);
    $('cDrap').setAttribute('style', drap(f)); $('cNom').textContent = D.FACTIONS[f].nom; $('cTour').textContent = 'Tour ' + G.tour + (TEST ? ' · essai' : '');
    $('cBudget').textContent = meur(G.budget[f]); $('cRev').textContent = (rev >= 0 ? '+' : '') + rev + ' / tour'; $('cRev').style.color = rev >= 0 ? '' : 'var(--rouge)';
    $('cProv').textContent = G.provinces.filter(function (P) { return P.prop === f; }).length + ' / ' + G.provinces.length;
  }
  function clicArmee(A) {
    if (A.fac === G.joueur) { armSel = A; provSel = A.prov; D.RC.selection(A.prov, A); panneauArmee(A); panneauProvince(G.provinces[A.prov]); }
    else { panneauArmee(A); panneauProvince(G.provinces[A.prov]); D.RC.selection(A.prov, null); armSel = null; }
  }
  function clicProvince(P) {
    if (armSel && armSel.fac === G.joueur && G.provinces[armSel.prov].voisins.indexOf(P.id) >= 0) { envoyer(armSel, P); return; }
    provSel = P.id; armSel = null; D.RC.selection(P.id, null); panneauProvince(P);
    var vis = D.provVisibles(G), A = vis[P.id] ? D.armeesEn(G, P.id)[0] : null; if (A) panneauArmee(A); else $('panArmee').style.display = 'none';
  }
  function envoyer(A, P) {
    if (A.bouge) { toast('Cette armée a déjà bougé ce tour-ci.'); return; }
    var hostile = P.prop !== A.fac || D.armeesEn(G, P.id).some(function (x) { return x.fac !== A.fac; });
    if (!hostile) { D.deplacer(G, A, P.id); D.RC.selection(P.id, null); armSel = null; panneauProvince(P); panneauArmee(A); D.RC.peindre(); sauver(); return; }
    var def = D.defenseurs(G, P), fa = D.force(G, A.unites, A.fac), fd = D.force(G, def.unites, def.fac) * (P.bat.defenses ? 1.3 : 1), ch = Math.round(100 * fa / (fa + fd));
    modal('<h2>Attaquer ' + P.nom + ' ?</h2><p>' + D.TERRAINS[P.terrain].nom + (P.bat.defenses ? ' · ligne fortifiée' : '') + (P.capitale ? ' · capitale' : '') + '</p>' +
      '<div class="versus"><div><b>' + A.nom + '</b><br>' + resume(A.unites) + '</div><div class="vs">contre</div><div><b>' + D.FACTIONS[def.fac].court + '</b><br>' + resume(def.unites) + '</div></div>' +
      '<div>Rapport de forces : ' + ch + ' %</div><div id="estim">Estimation d\'état-major en cours…</div><div class="chances"><i style="width:' + ch + '%"></i></div>',
      [{ t: 'Annuler' }, { t: 'Résolution automatique', f: function () { lancerBataille(A, P, true); } }, { t: 'Commander la bataille', c: 'or', f: function () { lancerBataille(A, P, false); } }]);
    var el = document.getElementById('estim'); if (el) estimation(A, P, el);
  }
  function estimation(A, P, el) { // batailles simulées avec des graines différentes, une à la fois pour ne pas figer la page
    var n = 6, v = 0, pe = 0, i = 0, B = null, bt = { att: A, prov: P, def: D.defenseurs(G, P) }, o = optsBataille(bt), g0 = o.graine;
    function un() {
      if (!el.isConnected) return;
      try {
        if (!B) { o.graine = g0 + i * 977; B = D.creerBataille(Object.assign({}, o, { ia: { att: true, def: true } })); }
        var t0 = performance.now(); while (!B.fin && performance.now() - t0 < 8) { D.pas(B, 0.25); B.evts.length = 0; }
        if (!B.fin) { setTimeout(un, 0); return; } // bataille découpée en tranches pour ne pas figer la page
        var r = D.bilan(B), att = r.att, s = 0, k = 0; B = null; if (r.vainqueur === 'att') v++; for (var j in att) { s += att[j].ef; k++; } pe += k ? 1 - s / k : 0;
      } catch (e) { el.textContent = 'estimation indisponible'; return; }
      i++; el.innerHTML = 'Estimation d\'état-major : <b>' + v + ' victoire' + (v > 1 ? 's' : '') + ' sur ' + i + '</b> simulation' + (i > 1 ? 's' : '') + ' · pertes probables ' + Math.round(100 * pe / i) + ' %' + (i < n ? ' …' : '');
      var c = el.nextElementSibling && el.nextElementSibling.firstChild; if (c) c.style.width = Math.round(100 * v / i) + '%';
      if (i < n) setTimeout(un, 30);
    }
    setTimeout(un, 60);
  }
  function resume(L) { var c = {}; L.forEach(function (u) { c[u.t] = (c[u.t] || 0) + 1; }); return Object.keys(c).map(function (t) { return c[t] + ' × ' + D.UNITES[t].court; }).join('<br>') || 'aucune unité'; }

  function panneauProvince(P) {
    var p = $('panProv'), mien = P.prop === G.joueur, F = D.FACTIONS[P.prop];
    var h = '<h3><span class="drap" style="' + drap(P.prop) + '"></span>' + P.nom + '</h3><div class="sous">' + (P.capitale ? 'Capitale de ' + D.FACTIONS[P.capitale].court + ' · ' : '') + D.TERRAINS[P.terrain].nom + ' · ' + F.court + ' · ville ' + ['', 'petite', 'moyenne', 'grande'][P.niv] + '</div>';
    if (mien) {
      h += '<h4>Bâtiments</h4><div class="grille-bat">';
      Object.keys(D.BATIMENTS).forEach(function (b) {
        var B = D.BATIMENTS[b], ok = P.bat[b], ch = P.constr && P.constr.b === b;
        h += '<div class="bat' + (ok ? ' ok' : '') + '"><b>' + B.nom + '</b><br><span style="color:var(--doux)">' + B.desc + '</span>' + (ok ? '' : ch ? '<br>En chantier (' + P.constr.t + ' tour' + (P.constr.t > 1 ? 's' : '') + ')' : '<button class="btn mini" data-b="' + b + '"' + (P.constr || G.budget[G.joueur] < B.cout ? ' disabled' : '') + '>' + B.cout + ' M€</button>') + '</div>';
      });
      h += '</div><h4>Recruter</h4>';
      D.ORDRE_UNITES.forEach(function (t) {
        var s = D.stats(t, G.joueur), e = D.peutRecruter(G, P, t, G.joueur);
        h += '<div class="recrue' + (e ? ' non' : '') + '" data-t="' + t + '" title="' + (e || s.desc) + '"><img src="' + img(s.modele) + '"><div class="nm">' + s.nom + '<br><span style="color:var(--doux);font-size:12px">' + (e || s.desc) + (!e && D.ROLE[t] ? '<br><span style="font-size:11px"><span style="color:#8fc78a">fort contre</span> ' + D.ROLE[t][0] + ' · <span style="color:#d99a7a">faible contre</span> ' + D.ROLE[t][1] + '</span>' : '') + '</span></div><div class="px">' + s.cout + '</div></div>';
      });
    } else {
      var def = D.defenseurs(G, P);
      var vu = D.provVisibles(G)[P.id];
      h += vu ? '<h4>Défenseurs connus</h4><div>' + resume(def.unites) + '</div>' : '<h4>Défenseurs</h4><div style="color:var(--doux)">Inconnus : la province est dans le brouillard de guerre.</div>' + (P.bat.defenses ? '<p style="margin-top:6px;color:var(--or)">Ligne fortifiée</p>' : '');
      if (P.prop !== 'neu') h += '<h4>Diplomatie</h4><div style="color:var(--doux);font-size:13px">' + D.FACTIONS[P.prop].nom + ' · force ' + Math.round(D.forceTotale(G, P.prop)) + ' (vous : ' + Math.round(D.forceTotale(G, G.joueur)) + ')' + (D.enPaix(G, G.joueur, P.prop) ? '<br><b style="color:var(--vert)">Cessez-le-feu jusqu\'au tour ' + G.paix[[G.joueur, P.prop].sort().join('-')] + '</b>' : '') + '</div>' + (D.enPaix(G, G.joueur, P.prop) ? '' : '<button class="btn mini" id="bPaix" style="margin-top:6px">Proposer un cessez-le-feu</button>');
    }
    p.innerHTML = h; p.style.display = 'block';
    if ($('bPaix')) $('bPaix').onclick = function () { var r = D.proposerPaix(G, P.prop); toast(r.texte, 4000); sauver(); panneauProvince(P); };
    p.querySelectorAll('[data-b]').forEach(function (b) { b.onclick = function () { var e = D.construire(G, P, b.dataset.b, G.joueur); if (e) toast(e); else { toast(D.BATIMENTS[b.dataset.b].nom + ' en chantier'); sauver(); } barre(); panneauProvince(P); D.RC.peindre(); }; });
    p.querySelectorAll('.recrue:not(.non)').forEach(function (r) { r.onclick = function () { var e = D.recruter(G, P, r.dataset.t, G.joueur); if (e) toast(e); else { toast(D.UNITES[r.dataset.t].nom + ' recrutée'); sauver(); } barre(); panneauProvince(P); var A = D.armeesEn(G, P.id).filter(function (x) { return x.fac === G.joueur; })[0]; if (A) panneauArmee(A); D.RC.peindre(); }; });
  }
  function carteUnite(u, f) {
    var s = D.stats(u.t, f);
    return '<div class="ucarte" title="' + s.nom + '"><span class="xp">' + '★'.repeat(Math.floor(u.xp || 0)) + '</span><img src="' + img(s.modele) + '"><div class="nm">' + s.court + '</div><div class="ef"><i style="width:' + Math.round(u.ef * 100) + '%"></i></div></div>';
  }
  function panneauArmee(A) {
    var p = $('panArmee'), mien = A.fac === G.joueur;
    p.innerHTML = '<div class="tete"><span class="drap" style="' + drap(A.fac) + '"></span><b>' + A.nom + '</b><span style="color:var(--doux)">' + D.FACTIONS[A.fac].court + ' · ' + A.unites.length + ' unités · force ' + Math.round(D.force(G, A.unites, A.fac)) + (mien ? (A.bouge ? ' · a déjà bougé' : ' · prête à bouger : cliquez une province voisine') : '') + '</span>' + (A.gen ? '<span class="gen" title="' + D.TRAITS[A.gen.trait].desc + '">Général ' + A.gen.nom + ' <b style="color:var(--or)">' + '★'.repeat(A.gen.grade) + '</b> · ' + D.TRAITS[A.gen.trait].nom + '</span>' : '') + '</div><div class="ucartes">' + A.unites.map(function (u) { return carteUnite(u, A.fac); }).join('') + '</div>';
    p.style.display = 'block';
  }
  $('bRecherche').onclick = function () {
    var f = G.joueur, T = (G.tech && G.tech[f]) || {};
    modal('<h2>Programmes de recherche</h2><p>Chaque programme améliore toutes vos unités en bataille, pour toute la guerre.</p>' + Object.keys(D.TECHS).map(function (k) { var t = D.TECHS[k]; return '<div class="recrue' + (T[k] ? ' non' : '') + '" data-k="' + k + '"><div class="nm"><b>' + t.nom + '</b><br><span style="color:var(--doux);font-size:12px">' + t.desc + '</span></div><div class="px">' + (T[k] ? 'acquis' : (G.rabais ? Math.round(t.cout * G.rabais) : t.cout) + ' M€') + '</div></div>'; }).join(''), [{ t: 'Fermer' }]);
    document.querySelectorAll('#modalBoite .recrue:not(.non)').forEach(function (d) { d.onclick = function () { var e = D.rechercher(G, f, d.dataset.k); toast(e || D.TECHS[d.dataset.k].nom + ' : acquis'); if (!e) { sauver(); barre(); $('modal').classList.remove('on'); } }; });
  };
  $('bJournal').onclick = function () { var j = $('panJournal'); if (j.style.display === 'none') { j.innerHTML = '<h3>Journal de guerre</h3>' + G.journal.map(function (e) { return '<p><i>Tour ' + e.tour + '</i>' + e.t + '</p>'; }).join(''); j.style.display = 'block'; } else j.style.display = 'none'; };
  $('bMenuC').onclick = function () { modal('<h2>Menu</h2><p>La campagne est sauvegardée à chaque action.</p>', [{ t: 'Reprendre' }, { t: D.sons.actif() ? 'Couper le son' : 'Rétablir le son', f: function () { D.sons.basculer(); } }, { t: "Retour à l'accueil", f: function () { D.RC.fermer(); accueil(); } }]); };

  // fin de tour : les IA jouent, leurs attaques contre le joueur demandent une décision
  $('bFinTour').onclick = function () {
    if (G.fini) return;
    $('bFinTour').disabled = true; enFinTour = true;
    D.finTourFaction(G, G.joueur);
    var file = G.ordre.filter(function (f) { return f !== G.joueur; }).slice();
    var nb = 0;
    function suivante() {
      if (!file.length) { enFinTour = false; var nouv = G.journal.filter(function (e) { return e.tour === G.tour; }); nouv = nouv.filter(function (e) { return e.fac === G.joueur || e.t.indexOf(D.FACTIONS[G.joueur].court) >= 0; }).concat(nouv.filter(function (e) { return !(e.fac === G.joueur || e.t.indexOf(D.FACTIONS[G.joueur].court) >= 0); })).slice(0, 10); G.tour++; $('bFinTour').disabled = false; var ev = D.tirerEvenement(G); if (ev) G.evtAttente = { id: ev.e.id, prov: ev.P.id }; var montrerEv = function () { montrerEvenement(ev); };
        if (nouv.length) modal('<h2>Rapport du tour ' + (G.tour - 1) + '</h2>' + nouv.map(function (e) { var moi = e.fac === G.joueur || e.t.indexOf(D.FACTIONS[G.joueur].court) >= 0; return '<p' + (moi ? ' style="color:#f0dca0"' : '') + '>' + e.t + '</p>'; }).join(''), [{ t: 'Tour suivant', c: 'or', f: montrerEv }]); else montrerEv(); armSel = null; provSel = null; $('panArmee').style.display = 'none'; $('panProv').style.display = 'none'; D.RC.selection(null, null); barre(); sauver(); toast('Tour ' + G.tour + ' — budget ' + meur(G.budget[G.joueur])); if (G.fini) finCampagne(); return; }
      var f = file.shift(), bs = D.tourIA(G, f);
      (function bataille() {
        if (!bs.length) { D.finTourFaction(G, f); D.RC.peindre(); setTimeout(suivante, 60); return; }
        var bt = D.revaliderBataille(G, bs.shift()); nb++; if (!bt) { bataille(); return; }
        var fa = D.force(G, bt.att.unites, bt.att.fac), fd = D.force(G, bt.def.unites, bt.def.fac) * (bt.prov.bat.defenses ? 1.3 : 1);
        var tient = bt.att.unites.some(function (u) { return u.t === 'inf' || u.t === 'vbci'; });
        if (bt.def.fac === G.joueur && ((fa > fd * 4 && tient) || fd > fa * 4)) { // issue certaine : réglée sans interrompre le joueur, mentionnée au rapport
          var r0 = D.resoudre(optsBataille(bt)); D.appliquerBataille(G, bt, r0);
          G.journal[0].t += ' (rapport de forces écrasant : résolution automatique)';
          bataille(); return;
        }
        if (bt.def.fac === G.joueur) {
          D.RC.centrer(bt.prov); D.RC.peindre();
          modal('<h2>' + D.FACTIONS[f].court + ' attaque ' + bt.prov.nom + ' !</h2><div class="versus"><div><b>' + bt.att.nom + '</b><br>' + resume(bt.att.unites) + '</div><div class="vs">contre</div><div><b>Vos défenseurs</b><br>' + resume(bt.def.unites) + '</div></div>',
            [{ t: 'Résolution automatique', f: function () { resoudre(bt, true, bataille); } }, { t: 'Commander la défense', c: 'or', f: function () { resoudre(bt, false, bataille); } }]);
        } else { var res = D.resoudre(optsBataille(bt)); D.appliquerBataille(G, bt, res); bataille(); }
      })();
    }
    setTimeout(suivante, 30);
  };
  function optsBataille(bt) { var ci = bt.prov.cicatrices; return { graine: G.graine + G.tour * 131 + bt.prov.id * 7 + Math.floor(Math.random() * 1000), graineTerrain: G.graine + bt.prov.id * 7919 + 13, cicatrices: ci && G.tour - ci.tour <= 12 ? ci : null, terrain: bt.prov.terrain, fort: !!bt.prov.bat.defenses, att: { fac: bt.att.fac, unites: bt.att.unites, gen: bt.att.gen, tech: G.tech && G.tech[bt.att.fac] }, def: { fac: bt.def.fac, unites: bt.def.unites, gen: bt.def.gen, tech: G.tech && G.tech[bt.def.fac] } }; }
  function lancerBataille(A, P, auto) {
    var res = D.deplacer(G, A, P.id);
    if (res.err) { toast(res.err); return; }
    if (res.pris) { toast(P.nom + ' est prise sans combat'); D.RC.selection(P.id, null); barre(); sauver(); return; }
    resoudre(res.bataille, auto, function () { D.RC.selection(P.id, null); barre(); sauver(); });
  }
  function resoudre(bt, auto, suite) {
    var o = optsBataille(bt), camp = bt.att.fac === G.joueur ? 'att' : 'def';
    if (auto) {
      var r = D.resoudre(o); D.appliquerBataille(G, bt, r);
      var gagne = r.vainqueur === camp;
      modal('<h2>' + (gagne ? 'Victoire' : 'Défaite') + ' à ' + bt.prov.nom + '</h2><p>Résolution automatique.</p>', [{ t: 'Continuer', c: 'or', f: function () { D.RC.peindre(); barre(); sauver(); suite && suite(); } }]);
      return;
    }
    batEnCours = { bt: bt, suite: suite };
    D.RC.fermer();
    o.ia = { att: camp !== 'att', def: camp !== 'def' };
    bataille(D.creerBataille(o), camp, function (B) {
      try { var ci = D.RB.cicatrices(); if (ci && ci.cr.length + ci.ep.length > 0) { ci.tour = G.tour; bt.prov.cicatrices = ci; } } catch (e) {}
      var r = D.bilan(B); D.appliquerBataille(G, bt, r); batEnCours = null;
      campagne(); sauver(); D.RC.centrer(bt.prov);
      suite && suite();
    });
  }

  function finCampagne() {
    modal('<h2>' + (G.fini.gagne ? 'Victoire !' : 'Défaite') + '</h2><p>' + G.fini.texte + '</p><p>Tour ' + G.tour + ' · ' + G.provinces.filter(function (P) { return P.prop === G.joueur; }).length + ' provinces.</p>',
      [{ t: 'Voir la carte' }, { t: "Retour à l'accueil", c: 'or', f: function () { D.RC.fermer(); if (!TEST) { try { localStorage.removeItem(CLE); } catch (e) {} } accueil(); } }]);
  }

  // ---------- bataille ----------
  var RBopts = null;
  function batailleRapide() {
    TEST = TEST || false;
    var r = Math.random, terrains = ['plaine', 'foret', 'colline', 'ville'], att = ['inf', 'inf', 'at', 'vbci', 'vbci', 'char', 'char', 'reco', 'drone', 'art', 'dca', 'helico'], def = ['inf', 'inf', 'inf', 'at', 'vbci', 'char', 'char', 'art', 'dca', 'reco'];
    var tq = (location.hash.match(/terrain=(\w+)/) || [])[1]; var B = D.creerBataille({ graine: Math.floor(r() * 1e6), terrain: tq || terrains[Math.floor(r() * 4)], att: { fac: 'val', unites: att.map(function (t) { return { t: t, ef: 1 }; }) }, def: { fac: 'kor', unites: def.map(function (t) { return { t: t, ef: 1 }; }) }, ia: { att: false, def: true } });
    bataille(B, 'att', function (B2) { accueil(); });
  }
  function bataille(B, camp, fin) {
    ecran('bataille'); D.sons.musique('bataille');
    var A = B.camps.att, Df = B.camps.def;
    $('bDrapA').setAttribute('style', drap(A)); $('bDrapD').setAttribute('style', drap(Df));
    $('bNomA').textContent = D.FACTIONS[A].court + (camp === 'att' ? ' (vous)' : ''); $('bNomD').textContent = D.FACTIONS[Df].court + (camp === 'def' ? ' (vous)' : '');
    $('deploiement').style.display = 'flex'; $('annonces').innerHTML = ''; try { var qc = localStorage.getItem('fda-q') || 'auto'; $('bQual').textContent = qc === 'auto' ? 'Auto' : D.RB.nomsQ[+qc]; } catch (e) {}
    if (B.cicatrices) setTimeout(function () { annonce('Le terrain garde les traces des combats du tour ' + B.cicatrices.tour + ' : cratères et carcasses.'); }, 1500);
    var v0 = { att: D.valeur(B, 'att'), def: D.valeur(B, 'def') };
    cartesBataille(B, camp);
    D.RB.ouvrir(B, {
      camp: camp,
      annonce: annonce, alerte: function () {},
      selection: function () { majCartes(); },
      info: function (U) { infoUnite(U); },
      image: function (R) { hud(B, R, v0); },
      fin: function (B2) { finBataille(B2, camp, fin); }, finCb: fin
    });
    var R = D.RB.etat();
    R.U.pret.then(function () { D.RB.selectionner(B.unites.filter(function (U) { return U.camp === camp; }), false); });
  }
  $('bGo').onclick = function () { var R = D.RB.etat(); if (!R) return; R.deploiement = false; $('deploiement').style.display = 'none'; annonce('La bataille commence !', 'bien'); D.sons.jouer('ordre'); };
  $('bPause').onclick = function () { var R = D.RB.etat(); if (R) { R.pause = !R.pause; $('bPause').textContent = R.pause ? '▶' : '⏸'; } };
  ['bV1', 'bV2', 'bV4'].forEach(function (id, i) { $(id).onclick = function () { var R = D.RB.etat(); if (R) { R.vitesse = [1, 2, 4][i]; R.pause = false; $('bPause').textContent = '⏸'; } }; });
  $('bRetraite').onclick = function () {
    var R = D.RB.etat(); if (!R || R.B.fin) return;
    modal('<h2>Ordonner la retraite ?</h2><p>La bataille est perdue, mais les unités encore debout se replient.</p>', [{ t: 'Continuer le combat' }, { t: 'Retraite', c: 'or', f: function () { var B = R.B; B.fin = { vainqueur: R.camp === 'att' ? 'def' : 'att', raison: 'Vous avez ordonné la retraite.', t: B.t }; R.fini = true; finBataille(B, R.camp, R.opts.finCb); } }]);
  };
  $('bQual').onclick = function () { var ordre = ['auto', '2', '1', '0'], c = 'auto'; try { c = localStorage.getItem('fda-q') || 'auto'; } catch (e) {} var n = ordre[(ordre.indexOf(c) + 1) % 4]; $('bQual').textContent = D.RB.qualite(n); };
  $('bSon').onclick = function () { $('bSon').textContent = D.sons.basculer() ? '🔊' : '🔇'; };
  function annonce(t, cl) { var d = document.createElement('div'); d.className = cl || ''; d.textContent = t; $('annonces').prepend(d); setTimeout(function () { d.remove(); }, 6100); while ($('annonces').children.length > 5) $('annonces').lastChild.remove(); }
  function cartesBataille(B, camp) {
    var c = $('cartesUnites'); c.innerHTML = '';
    B.unites.filter(function (U) { return U.camp === camp; }).forEach(function (U) {
      var d = document.createElement('div'); d.className = 'ucarte'; d.dataset.id = U.id;
      d.innerHTML = '<span class="xp">' + '★'.repeat(Math.floor(U.xp)) + '</span><img src="' + img(U.s.modele) + '"><div class="nm">' + U.s.court + '</div><div class="ef"><i></i></div><div class="mo"><i></i></div>';
      d.onclick = function (e) { var R = D.RB.etat(); if (!R) return; if (R.sel.length === 1 && R.sel[0] === U) D.RB.centrer(U); D.RB.selectionner([U], e.shiftKey); infoUnite(U); };
      c.appendChild(d);
    });
  }
  function majCartes() {
    var R = D.RB.etat(); if (!R) return;
    $('cartesUnites').querySelectorAll('.ucarte').forEach(function (d) {
      var U = R.B.unites[+d.dataset.id], v = D.vivants(U);
      d.classList.toggle('sel', R.sel.indexOf(U) >= 0); d.classList.toggle('mort', v === 0 || U.fui); d.classList.toggle('deroute', U.deroute);
      d.querySelector('.ef i').style.width = (v / U.s.nb * 100) + '%'; d.querySelector('.mo i').style.width = Math.max(0, U.moral / U.moralMax * 100) + '%';
    });
  }
  function infoUnite(U) {
    var e = $('infoUnite'), v = D.vivants(U);
    e.innerHTML = '<h4>' + U.s.nom + '</h4><div style="color:var(--doux)">' + D.FACTIONS[U.fac].court + ' · ' + v + ' / ' + U.s.nb + ' · blindage ' + U.s.blind + ' · vitesse ' + Math.round(U.s.vit * 3.6) + ' km/h · vue ' + U.s.vis + ' m</div>' +
      U.s.armes.map(function (a) { return '<div class="arme">• ' + a.nom + ' — portée ' + Math.round(a.portee) + ' m' + (a.at >= 30 ? ' · antichar' : '') + ((a.aa || 0) >= 30 ? ' · antiaérien' : '') + (a.ind ? ' · tir indirect' : '') + '</div>'; }).join('') +
      '<p style="margin-top:6px">' + U.s.desc + '</p>';
    e.style.display = 'block'; clearTimeout(e._t); e._t = setTimeout(function () { e.style.display = 'none'; }, 7000);
  }
  var hudT = 0;
  function hud(B, R, v0) {
    var t = Math.floor(B.t); $('bTemps').textContent = (R.deploiement ? 'Déploiement' : String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0') + ' / ' + Math.floor(B.duree / 60) + ':00');
    $('bCtrl').style.width = (B.ctrl / 90 * 100) + '%';
    if (!R.deploiement && !B.fin && !B.figeVu && B.t > 60 && B.t - (B.dernierTir || 0) > 75 && B.ctrl < 1) { // front figé : personne ne tire et l'objectif n'est pas pris
      B.figeVu = true;
      modal('<h2>Le front est figé</h2><p>Plus un coup de feu depuis plus d\'une minute et personne ne tient l\'objectif. Vous pouvez reprendre l\'initiative, ou laisser votre état-major conclure à vitesse rapide.</p>',
        [{ t: 'Reprendre la main' }, { t: 'Laisser l\'état-major conclure', c: 'or', f: function () { B.ia = { att: true, def: true }; var b4 = $('bV4'); if (b4) b4.click(); annonce('L\'état-major prend le commandement.'); } }]);
    }
    $('bForceA').style.width = Math.min(100, D.valeur(B, 'att') / v0.att * 100) + '%'; $('bForceD').style.width = Math.min(100, D.valeur(B, 'def') / v0.def * 100) + '%';
    D.sons.ecouter(R.cible.x, R.cible.z);
    // icônes au-dessus des unités
    var cont = $('drapeaux'); if (!cont._m) cont._m = {};
    var vus = {};
    B.unites.forEach(function (U) {
      var c = D.centre(U), mien = U.camp === R.camp; if (!c || U.fui) return;
      if (!mien && !D.estVu(B, R.camp, U)) return;
      var y = D.hauteur(B, c.x, c.z) + (U.s.classe === 'air' ? 44 : U.s.classe === 'inf' ? 9 : 14), p = D.RB.ecran(c.x, y, c.z); if (!p || p.z > 1) return;
      vus[U.id] = 1;
      var e = cont._m[U.id]; if (!e) { e = document.createElement('div'); e.className = 'uicone'; e.innerHTML = '<div class="sym"></div><div class="pv"><i></i></div>'; cont.appendChild(e); cont._m[U.id] = e; e.querySelector('.sym').innerHTML = symboleOTAN(U.t, !mien, D.FACTIONS[U.fac].coul); }
      e.style.display = ''; e.style.left = p.x + 'px'; e.style.top = p.y + 'px';
      e.className = 'uicone' + (mien ? '' : ' ennemi') + (U.deroute ? ' deroute' : '') + (R.sel.indexOf(U) >= 0 ? ' sel' : '');
      e.querySelector('.pv i').style.width = (D.vivants(U) / U.s.nb * 100) + '%';
    });
    Object.keys(cont._m).forEach(function (k) { if (!vus[k]) cont._m[k].style.display = 'none'; });
    if (performance.now() - hudT > 400) { hudT = performance.now(); majCartes(); }
  }
  // symboles militaires façon OTAN (APP-6) : rectangle = ami, losange = ennemi ; le dessin intérieur dit le type
  function symboleOTAN(t, ennemi, coul) {
    var w = 30, h = 20, cad = ennemi ? '<path d="M15 1 L29 13 L15 25 L1 13 Z" fill="' + coul + '" stroke="#fff" stroke-width="1.6"/>' : '<rect x="1" y="1" width="28" height="18" fill="' + coul + '" stroke="#fff" stroke-width="1.6"/>';
    var cy = ennemi ? 13 : 10, L = 'stroke="#fff" stroke-width="1.5" fill="none"', x0 = ennemi ? 8 : 1, x1 = ennemi ? 22 : 29, y0 = ennemi ? 6 : 1, y1 = ennemi ? 20 : 19;
    var d = {
      inf: '<path d="M' + x0 + ' ' + y0 + ' L' + x1 + ' ' + y1 + ' M' + x1 + ' ' + y0 + ' L' + x0 + ' ' + y1 + '" ' + L + '/>',
      at: '<path d="M' + x0 + ' ' + y1 + ' L15 ' + y0 + ' L' + x1 + ' ' + y1 + '" ' + L + '/>',
      reco: '<path d="M' + x0 + ' ' + y1 + ' L' + x1 + ' ' + y0 + '" ' + L + '/>',
      char: '<rect x="7" y="' + (cy - 4) + '" width="16" height="8" rx="4" ' + L + '/>',
      vbci: '<path d="M' + x0 + ' ' + y0 + ' L' + x1 + ' ' + y1 + ' M' + x1 + ' ' + y0 + ' L' + x0 + ' ' + y1 + '" stroke="#fff" stroke-width="1" fill="none"/><rect x="8" y="' + (cy - 3.5) + '" width="14" height="7" rx="3.5" ' + L + '/>',
      art: '<circle cx="15" cy="' + cy + '" r="3" fill="#fff"/>',
      dca: '<path d="M7 ' + (cy + 4) + ' Q15 ' + (cy - 8) + ' 23 ' + (cy + 4) + '" ' + L + '/>',
      helico: '<path d="M8 ' + (cy - 4) + ' L22 ' + (cy + 4) + ' L22 ' + (cy - 4) + ' L8 ' + (cy + 4) + ' Z" ' + L + '/>',
      drone: '<path d="M8 ' + (cy - 3) + ' L15 ' + (cy + 3) + ' L22 ' + (cy - 3) + '" ' + L + '/>'
    }[t] || '';
    return '<svg width="' + w + '" height="' + (ennemi ? 26 : h) + '" viewBox="0 0 30 ' + (ennemi ? 26 : 20) + '">' + cad + d + '</svg>';
  }
  function finBataille(B, camp, fin) {
    var gagne = B.fin.vainqueur === camp, pertes = { att: 0, def: 0 }, tot = { att: 0, def: 0 };
    B.unites.forEach(function (U) { tot[U.camp] += U.s.nb; pertes[U.camp] += U.s.nb - D.vivants(U); });
    var moi = camp, lui = camp === 'att' ? 'def' : 'att';
    var mes = B.unites.filter(function (U) { return U.camp === moi; }), mvp = mes.slice().sort(function (a, b) { return (b.tues || 0) - (a.tues || 0); })[0];
    var tableau = '<table class="bilan-u">' + mes.map(function (U) { var v = D.vivants(U); return '<tr' + (U === mvp && mvp.tues ? ' class="mvp"' : '') + '><td><img src="' + img(U.s.modele) + '"></td><td>' + U.s.court + (U === mvp && mvp.tues ? ' ★' : '') + '</td><td>' + v + ' / ' + U.s.nb + '</td><td>' + (U.tues || 0) + ' ennemi' + ((U.tues || 0) > 1 ? 's' : '') + ' détruit' + ((U.tues || 0) > 1 ? 's' : '') + '</td></tr>'; }).join('') + '</table>';
    modal('<h2>' + (gagne ? 'Victoire' : 'Défaite') + '</h2><p>' + B.fin.raison + '</p>' + tableau + '<p>Durée : ' + Math.floor(B.t / 60) + ' min ' + Math.floor(B.t % 60) + ' s.<br>Vos pertes : ' + pertes[moi] + ' sur ' + tot[moi] + ' véhicules et soldats.<br>Pertes ennemies : ' + pertes[lui] + ' sur ' + tot[lui] + '.</p>',
      [{ t: 'Continuer', c: 'or', f: function () { D.RB.fermer(); $('drapeaux').innerHTML = ''; $('drapeaux')._m = null; fin && fin(B); } }]);
  }

  // ---------- clavier ----------
  addEventListener('keydown', function (e) {
    if (ECRAN === 'bataille') { if ((e.ctrlKey || e.metaKey) && (e.key === 'a' || e.key === 'A')) { e.preventDefault(); var R = D.RB.etat(); if (R) D.RB.selectionner(R.B.unites.filter(function (U) { return U.camp === R.camp && !U.fui && D.vivants(U); }), false); return; } D.RB.clavier(e, true); if (e.code === 'Space') { e.preventDefault(); $('bPause').click(); } }
    else if (ECRAN === 'campagne') D.RC.clavier(e, true);
  });
  addEventListener('blur', function () { var R = D.RB.etat(); if (R) R.cles = {}; var C = D.RC.etat(); if (C) C.cles = {}; });
  addEventListener('keyup', function (e) { D.RB.clavier(e, false); D.RC.clavier(e, false); });
  addEventListener('pointerdown', function () { D.sons.init(); });
  addEventListener('visibilitychange', function () { if (document.hidden && G && !TEST && !enFinTour && NUAGE) NUAGE.push(true); });

  // ---------- trousse de test ----------
  try {
    TK = Testkit({ jeu: 'front-dacier', canvas: function () { return ECRAN === 'bataille' ? $('cvBataille') : $('cvCarte'); },
      etat: function () { var R = D.RB.etat(); return { ecran: ECRAN, test: TEST, tour: G && G.tour, joueur: G && G.joueur, bataille: R ? { t: R.B.t, unites: R.B.unites.length, fin: R.B.fin } : null, taille: innerWidth + 'x' + innerHeight }; } });
  } catch (e) {}
  window.FDA_UI = { etat: function () { return { ecran: ECRAN, G: G }; }, envoyer: function (A, P) { envoyer(A, P); }, clicArmee: function (A) { clicArmee(A); }, batailleRapide: batailleRapide, campagne: function (g) { G = g; campagne(); } };
  accueil();
})();
