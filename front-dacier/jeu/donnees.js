// Front d'Acier — données du jeu (unités, factions, bâtiments, noms). Logique pure, chargée aussi sous Node.
'use strict';
var FDA = typeof FDA !== 'undefined' ? FDA : {};
(function (D) {
  // arme : at = dégâts contre blindés, ap = contre cibles molles, aa = contre aéronefs, portee (m), cad (s entre tirs),
  // prec = précision à portée nulle, ind = tir indirect (artillerie), souffle = rayon (m)
  D.UNITES = {
    inf: { nom: "Section d'infanterie", court: 'Infanterie', classe: 'inf', modele: 'soldat', nb: 8, pv: 10, blind: 0, vit: 3.6, vis: 650,
      armes: [{ nom: 'Fusils et mitrailleuse', ap: 3.2, at: 0.25, aa: 0.15, portee: 380, cad: 1.6, prec: 0.55 },
              { nom: 'Roquette antichar', ap: 4, at: 22, portee: 260, cad: 9, prec: 0.45, n: 2 }],
      cout: 40, entr: 4, req: 'caserne', taille: 0.5, desc: "Tient les bois et les maisons, voit loin, coûte peu. Fragile à découvert." },
    at: { nom: 'Section antichar', court: 'Antichar', classe: 'inf', modele: 'soldat', nb: 6, pv: 10, blind: 0, vit: 3.2, vis: 650,
      armes: [{ nom: 'Missiles filoguidés', ap: 3, at: 48, portee: 900, cad: 12, prec: 0.75, n: 2 },
              { nom: 'Fusils', ap: 2.2, at: 0, portee: 330, cad: 1.8, prec: 0.5 }],
      cout: 70, entr: 6, req: 'caserne', taille: 0.5, desc: "Embusquée dans un bois, elle détruit les chars de loin. Sans défense contre l'infanterie." },
    reco: { nom: 'Peloton de reconnaissance', court: 'Reconnaissance', classe: 'veh', modele: 'reco', nb: 3, pv: 45, blind: 1, vit: 17, vis: 1100,
      armes: [{ nom: 'Mitrailleuse 12,7', ap: 5, at: 1.5, aa: 0.6, portee: 600, cad: 1.4, prec: 0.5 }],
      cout: 55, entr: 5, req: 'usine', taille: 1.2, desc: "Rapide et discrète : elle révèle l'ennemi à 1 100 m pour l'artillerie et les chars." },
    vbci: { nom: 'Compagnie mécanisée', court: 'Mécanisée', classe: 'veh', modele: 'vbci', nb: 3, pv: 80, blind: 2, vit: 13, vis: 750,
      armes: [{ nom: 'Canon de 25 mm', ap: 9, at: 7, aa: 2.5, portee: 900, cad: 1.2, prec: 0.6 },
              { nom: 'Missile antichar', ap: 4, at: 40, portee: 1000, cad: 16, prec: 0.7, n: 2 }],
      cout: 110, entr: 9, req: 'usine', taille: 1.8, desc: "Polyvalente : le canon de 25 mm hache l'infanterie et les blindés légers." },
    char: { nom: 'Escadron de chars', court: 'Chars', classe: 'veh', modele: 'char', nb: 3, pv: 160, blind: 4, vit: 11, vis: 800,
      armes: [{ nom: 'Canon de 120 mm', ap: 18, at: 95, portee: 1300, cad: 6, prec: 0.72 },
              { nom: 'Mitrailleuse coaxiale', ap: 6, at: 0, portee: 600, cad: 1.2, prec: 0.5 }],
      cout: 190, entr: 16, req: 'usine', taille: 2.4, desc: "Le poing blindé : très résistant de face, détruit tout ce qu'il voit. Craint les missiles et les hélicoptères." },
    art: { nom: "Batterie d'artillerie", court: 'Artillerie', classe: 'veh', modele: 'artillerie', nb: 2, pv: 55, blind: 1, vit: 9, vis: 500,
      armes: [{ nom: 'Obusier de 155 mm', ap: 34, at: 30, portee: 4000, min: 400, cad: 9, prec: 1, ind: 1, souffle: 32, disp: 35 }],
      cout: 150, entr: 12, req: 'usine', taille: 2.2, desc: "Frappe partout sur le champ de bataille, si quelqu'un voit la cible. À garder loin du front." },
    dca: { nom: 'Batterie antiaérienne', court: 'Antiaérien', classe: 'veh', modele: 'dca', nb: 2, pv: 70, blind: 2, vit: 11, vis: 1600,
      armes: [{ nom: 'Missiles sol-air', ap: 0, at: 0, aa: 70, portee: 1500, cad: 7, prec: 0.8 },
              { nom: 'Mitrailleuse', ap: 4, at: 1, aa: 1, portee: 500, cad: 1.4, prec: 0.45 }],
      cout: 120, entr: 9, req: 'usine', taille: 2, desc: "Interdit le ciel : sans elle, les hélicoptères ennemis règnent." },
    helico: { nom: "Escadrille d'hélicoptères", court: 'Hélicoptères', classe: 'air', modele: 'helico', nb: 2, pv: 70, blind: 1, vit: 42, vis: 1000,
      armes: [{ nom: 'Missiles antichar', ap: 6, at: 75, portee: 1100, cad: 7, prec: 0.78, n: 2 },
              { nom: 'Canon de 30 mm', ap: 10, at: 6, aa: 3, portee: 800, cad: 1.1, prec: 0.55 }],
      cout: 230, entr: 20, req: 'aeroport', taille: 2.5, desc: "Chasseur de chars volant, très rapide. Vulnérable aux batteries antiaériennes." },
    drone: { nom: 'Escadrille de drones armés', court: 'Drones', classe: 'air', modele: 'drone', nb: 3, pv: 22, blind: 0, vit: 32, vis: 1500, alt: 70,
      armes: [{ nom: 'Missiles guidés légers', ap: 6, at: 34, portee: 1100, cad: 16, prec: 0.6, n: 1 }],
      cout: 120, entr: 9, req: 'usine', taille: 1.6, desc: "Œil volant qui voit à 1 500 m pour toute l'armée, et frappe trois fois. Fragile face à la défense antiaérienne." }
  };
  D.ROLE = { inf: ['infanterie, depuis bois et maisons ; tient l\'objectif', 'chars, artillerie'], at: ['chars, blindés', 'infanterie, artillerie'], reco: ['véhicules légers (et il guide l\'artillerie)', 'tout ce qui tire'], drone: ['blindés, qu\'il repère de loin', 'antiaérien'],
    vbci: ['infanterie, véhicules légers', 'chars, antichars'], char: ['blindés, infanterie à découvert', 'antichars embusqués, hélicoptères'], art: ['tout ce qui est repéré', 'contre-attaques rapides'], dca: ['hélicoptères, drones', 'chars, infanterie'], helico: ['chars (ne tient pas l\'objectif)', 'antiaérien'] };
  D.ORDRE_UNITES = ['inf', 'at', 'reco', 'drone', 'vbci', 'char', 'art', 'dca', 'helico'];

  D.BATIMENTS = {
    caserne: { nom: 'Caserne', cout: 60, tours: 1, desc: "Recrute l'infanterie." },
    usine: { nom: "Usine d'armement", cout: 140, tours: 2, revenu: 12, desc: 'Construit les véhicules ; +12 M€ par tour.' },
    aeroport: { nom: 'Base aérienne', cout: 200, tours: 2, desc: 'Recrute les hélicoptères.' },
    raffinerie: { nom: 'Raffinerie', cout: 120, tours: 2, revenu: 22, desc: '+22 M€ par tour.' },
    defenses: { nom: 'Ligne fortifiée', cout: 90, tours: 1, desc: 'Tranchées et casemates : les défenseurs sont plus difficiles à toucher.' }
  };

  // peinture : couleur multipliée sur les parties peintes des véhicules ; drapeau : couleurs du fanion
  D.FACTIONS = {
    val: { nom: 'République de Valmont', court: 'Valmont', coul: '#3f78b8', peinture: [0.33, 0.36, 0.26], drap: ['#2f5f9a', '#e8e4d8', '#2f5f9a'],
      bonus: 'Chars : blindage renforcé (+1).', mod: { char: { blind: 1 } } },
    kor: { nom: 'Fédération de Korvane', court: 'Korvane', coul: '#b8463b', peinture: [0.30, 0.34, 0.25], drap: ['#a83a30', '#1f1f1f', '#d9b24a'],
      bonus: 'Artillerie 20 % moins chère, portée +15 %.', mod: { art: { coutX: 0.8, porteeX: 1.15 } } },
    sar: { nom: 'Royaume de Sarnie', court: 'Sarnie', coul: '#4f8f55', peinture: [0.42, 0.44, 0.42], drap: ['#3f7d46', '#f0ead8', '#3f7d46'],
      bonus: 'Infanterie aguerrie : moral +25 %, précision +10 %.', mod: { inf: { moralX: 1.25, precX: 1.1 }, at: { moralX: 1.25, precX: 1.1 } } },
    esk: { nom: "Ligue d'Eskar", court: 'Eskar', coul: '#c9a043', peinture: [0.62, 0.54, 0.40], drap: ['#c9a043', '#7a3b22', '#c9a043'],
      bonus: 'Hélicoptères 15 % moins chers et plus rapides.', mod: { helico: { coutX: 0.85, vitX: 1.15 } } },
    neu: { nom: 'Milices locales', court: 'Milices', coul: '#8a8577', peinture: [0.45, 0.43, 0.36], drap: ['#6b675c', '#bdb6a3', '#6b675c'], bonus: '', mod: {} }
  };
  D.JOUABLES = ['val', 'kor', 'sar', 'esk'];

  D.TERRAINS = {
    plaine: { nom: 'Plaine agricole', foret: 0.12, relief: 25, ville: 0.25 },
    foret: { nom: 'Forêt', foret: 0.42, relief: 35, ville: 0.15 },
    colline: { nom: 'Collines', foret: 0.22, relief: 75, ville: 0.2 },
    montagne: { nom: 'Montagne', foret: 0.25, relief: 140, ville: 0.12 },
    ville: { nom: 'Agglomération', foret: 0.08, relief: 20, ville: 0.8 },
    cote: { nom: 'Côte', foret: 0.1, relief: 30, ville: 0.3 }
  };

  D.NOMS_VILLES = ['Valcourt', 'Brenhaven', 'Saint-Oriel', 'Korvask', 'Lindmark', 'Varenne', 'Ostrova', 'Halden', 'Montclair', 'Drevna',
    'Fallbrück', 'Esk-sur-Lare', 'Marvel', 'Tarnow', 'Aubrac', 'Kestrel', 'Novagard', 'Belmonte', 'Riedal', 'Sorvik', 'Castelnau',
    'Pravka', 'Gellin', 'Ravenna-Nord', 'Thalberg', 'Corvin', 'Lusine', 'Stravo', 'Mirande', 'Volkhov', 'Ardenne', 'Brisach'];
  D.NOMS_ARMEES = ['1re Division blindée', '2e Brigade mécanisée', '3e Corps', '4e Brigade aéromobile', '5e Division', '6e Brigade légère',
    '7e Division blindée', '8e Brigade', '9e Groupement', '10e Division', '11e Brigade', '12e Corps'];

  // programmes de recherche (doctrines) : achetés en campagne, appliqués en bataille
  D.TECHS = {
    composite: { nom: 'Blindage composite', cout: 220, desc: 'Chars et blindés mécanisés : blindage +1.', f: function (u) { if (u.classe === 'veh' && u.blind >= 2) u.blind += 1; } },
    thermique: { nom: 'Optiques thermiques', cout: 160, desc: 'Toutes les unités voient 30 % plus loin et repèrent mieux dans les bois.', f: function (u) { u.vis *= 1.3; u.thermique = 1; } },
    guidees: { nom: 'Munitions guidées', cout: 180, desc: 'Armes antichars : précision +12 %.', f: function (u) { u.armes.forEach(function (a) { if (a.at >= 30) a.prec = Math.min(0.95, a.prec * 1.12); }); } },
    precision: { nom: 'Artillerie de précision', cout: 170, desc: 'Artillerie : dispersion −35 %, portée +10 %.', f: function (u) { u.armes.forEach(function (a) { if (a.ind) { a.disp *= 0.65; a.portee *= 1.1; } }); } },
    gilets: { nom: 'Équipement du fantassin', cout: 140, desc: 'Infanterie : points de vie +25 %, moral +10 %.', f: function (u) { if (u.classe === 'inf') { u.pv *= 1.25; u.moral *= 1.1; } } },
    rotors: { nom: 'Aviation légère', cout: 200, desc: 'Hélicoptères et drones : vitesse +15 %, points de vie +40 %, une salve de missiles en plus.', f: function (u) { if (u.classe === 'air') { u.vit *= 1.15; u.pv *= 1.4; u.armes.forEach(function (a) { if (a.n) a.n += 1; }); } } }
  };
  D.appliquerTechs = function (u, techs) { if (techs) Object.keys(techs).forEach(function (k) { if (techs[k] && D.TECHS[k]) D.TECHS[k].f(u); }); return u; };

  D.TRAITS = {
    tacticien: { nom: 'Tacticien', desc: 'Précision de toutes les unités +10 %.' },
    meneur: { nom: "Meneur d'hommes", desc: 'Moral +15 %, ralliement plus rapide.' },
    logisticien: { nom: 'Logisticien', desc: "Entretien de l'armée −20 %." },
    blinde: { nom: 'Cavalier blindé', desc: 'Chars et blindés : vitesse +15 %.' },
    artilleur: { nom: 'Artilleur', desc: 'Artillerie : précision et cadence +20 %.' }
  };
  D.PRENOMS = ['Armand', 'Viktor', 'Lena', 'Hugo', 'Mira', 'Pavel', 'Claire', 'Anton', 'Elsa', 'Marek', 'Sofia', 'Jonas', 'Irène', 'Bastien', 'Katya', 'Oskar'];
  D.NOMS = ['Delcourt', 'Varga', 'Moreau', 'Kessler', 'Novak', 'Laurent', 'Strand', 'Orlov', 'Brunner', 'Valois', 'Hartmann', 'Sorel', 'Dragan', 'Lindqvist'];
  D.nouveauGeneral = function (r) {
    var t = Object.keys(D.TRAITS);
    return { nom: D.PRENOMS[Math.floor(r() * D.PRENOMS.length)] + ' ' + D.NOMS[Math.floor(r() * D.NOMS.length)], grade: 1, vic: 0, trait: t[Math.floor(r() * t.length)] };
  };
  // effet du général sur les statistiques d'une unité en bataille
  D.effetGeneral = function (u, gen) {
    if (!gen) return u;
    u.moral *= 1 + (gen.grade - 1) * 0.05;
    u.armes.forEach(function (a) { a.prec = Math.min(0.95, a.prec * (1 + (gen.grade - 1) * 0.03)); });
    if (gen.trait === 'tacticien') u.armes.forEach(function (a) { a.prec = Math.min(0.95, a.prec * 1.1); });
    if (gen.trait === 'meneur') u.moral *= 1.15;
    if (gen.trait === 'blinde' && u.classe === 'veh') u.vit *= 1.15;
    if (gen.trait === 'artilleur') u.armes.forEach(function (a) { if (a.ind) { a.prec *= 1.2; a.cad /= 1.2; } });
    return u;
  };

  // statistiques d'une unité pour une faction (bonus appliqués)
  D.stats = function (type, fac) {
    var u = JSON.parse(JSON.stringify(D.UNITES[type]));
    var m = (D.FACTIONS[fac] && D.FACTIONS[fac].mod && D.FACTIONS[fac].mod[type]) || {};
    if (m.blind) u.blind += m.blind;
    if (m.coutX) u.cout = Math.round(u.cout * m.coutX);
    if (m.vitX) u.vit *= m.vitX;
    if (m.porteeX) u.armes.forEach(function (a) { a.portee *= m.porteeX; });
    if (m.precX) u.armes.forEach(function (a) { a.prec = Math.min(0.95, a.prec * m.precX); });
    u.moral = 100 * (m.moralX || 1);
    return u;
  };

  // générateur pseudo-aléatoire à graine (mulberry32)
  D.rng = function (s) {
    s = s >>> 0;
    return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };
  // bruit de valeur 2D lissé (pour reliefs et forêts)
  D.bruit = function (graine) {
    var r = D.rng(graine), P = new Float32Array(256 * 256);
    for (var i = 0; i < P.length; i++) P[i] = r();
    function v(x, y) { var xi = x & 255, yi = y & 255; return P[yi * 256 + xi]; }
    function n(x, y) {
      var x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      var a = v(x0, y0), b = v(x0 + 1, y0), c = v(x0, y0 + 1), d = v(x0 + 1, y0 + 1);
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    }
    return function (x, y, oct) {
      var s = 0, amp = 1, f = 1, t = 0; oct = oct || 4;
      for (var k = 0; k < oct; k++) { s += n(x * f + k * 31.7, y * f + k * 17.3) * amp; t += amp; amp *= 0.5; f *= 2; }
      return s / t;
    };
  };
})(FDA);
if (typeof module !== 'undefined') module.exports = FDA;
