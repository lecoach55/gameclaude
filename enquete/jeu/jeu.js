// Écluse n°3 — moteur et interface. Dépend de regles.js, contenu.js, (testkit.js), IMAGES (images.js, construit).
'use strict';
const CLE = 'ecluse3-v1';
const $ = s => document.querySelector(s);
const el = (t, cls, html) => { const e = document.createElement(t); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
let G = null, TK = null, MODE_TEST = false;
const hasard = { r: Math.random };

// ------------------------------------------------------------------ état
function nouvellePartie(attrs, sig) {
  return { v: 1, attrs, sig, pts: {}, xp: 0, niv: 1, libres: 1, pv: 0, mo: 0, j: 1, h: 510, r: 0, lieu: 'chambre',
    f: {}, ind: {}, obj: {}, porte: {}, pens: {}, slots: 3, cv: { poing: 0, poigne: 0, marche: 0, mesure: 0 }, taches: {},
    fil: [], dial: null, une: {}, blanc: {}, fin: null, vus: {}, tags: {}, stats: { jets: 0, reussis: 0 } };
}
function completer(g) {   // anciennes sauvegardes : champs ajoutés plus tard
  g.stats = g.stats || { jets: 0, reussis: 0 }; g.tags = g.tags || {};
  g.vus = g.vus || {}; g.blanc = g.blanc || {}; g.une = g.une || {};
  if (g.dial && !D[g.dial.id]) g.dial = null;   // nœud retiré dans une version plus récente
  return g;
}
function sauver() { if (MODE_TEST || !G) return; try { localStorage.setItem(CLE, JSON.stringify(G)); } catch (e) {} }
function charger() { try { const s = localStorage.getItem(CLE); return s ? completer(JSON.parse(s)) : null; } catch (e) { return null; } }

// ------------------------------------------------------------------ compétences
function bonusDe(k) {
  let b = 0, src = [];
  for (const o in G.porte) if (G.porte[o] && OBJETS[o] && OBJETS[o].bonus && OBJETS[o].bonus[k]) { b += OBJETS[o].bonus[k]; src.push([OBJETS[o].nom, OBJETS[o].bonus[k]]); }
  for (const p in G.pens) {
    const e = G.pens[p], P = PENSEES[p];
    const eff = e.etat === 'acquise' ? P.fin : e.etat === 'reflexion' ? P.pend : null;
    if (eff && eff[k]) { b += eff[k]; src.push([P.nom + (e.etat === 'reflexion' ? ' (en réflexion)' : ''), eff[k]]); }
  }
  return [b, src];
}
function base(k) { const a = COMP[k].a; return G.attrs[a] + (G.sig === k ? 1 : 0) + (G.pts[k] || 0); }
function val(k) { return Math.max(1, base(k) + bonusDe(k)[0]); }
function plafond(k) { return G.attrs[COMP[k].a] + (G.sig === k ? 1 : 0); }
function pvMax() { return Math.max(2, val('endurance') + 1); }
function moMax() { return Math.max(2, val('volonte') + 1); }

// probabilité de réussir 2d6 + bonus ≥ d (double 1 rate toujours, double 6 réussit toujours)
function proba(bonus, d) {
  let ok = 0;
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) {
    if (a === 1 && b === 1) continue;
    if ((a === 6 && b === 6) || a + b + bonus >= d) ok++;
  }
  return ok / 36;
}

// ------------------------------------------------------------------ expressions
const _cache = {};
function evalue(expr) {
  if (!expr) return true;
  const fn = _cache[expr] || (_cache[expr] = new Function('f', 'i', 'h', 'j', 'c', 'o', 'pv', 'mo', 'r', 'G', 'return (' + expr + ')'));
  try { return !!fn(G.f, x => !!G.ind[x], G.h, G.j, val, x => !!G.obj[x], G.pv, G.mo, G.r, G); }
  catch (e) { console.error('condition', expr, e); return false; }
}

// ------------------------------------------------------------------ fil de texte
function ajouteFil(item) {
  G.fil.push(item);
  if (G.fil.length > 160) G.fil.splice(0, G.fil.length - 160);
  dessineLigne(item, true);
}
function parleur(qui) {
  if (COMP[qui]) return { nom: COMP[qui].nom.toUpperCase(), coul: ATTRS[COMP[qui].a].coul, comp: 1 };
  const p = PERSOS[qui]; if (!p) return { nom: qui.toUpperCase(), coul: '#ddd' };
  if (qui === 'narr') return { nom: '', coul: '' };
  if (qui === 'toi') return { nom: 'TOI', coul: '#e8d9b8' };
  return { nom: p.nom.toUpperCase(), coul: '#f0c27a' };
}
function lisLigne(brut) {
  if (typeof brut === 'object') { if (!evalue(brut.si)) return null; brut = brut.l; }
  const i = brut.indexOf('|'); let qui = brut.slice(0, i), txt = brut.slice(i + 1), test = null;
  if (qui[0] === '?') { const [c, d] = qui.slice(1).split(':'); qui = c; test = { c, d: +d }; }
  return { qui, txt, test };
}

// ------------------------------------------------------------------ effets
function appliqueFx(fx) {
  if (!fx) return;
  if (fx.f) for (const k in fx.f) G.f[k] = fx.f[k];
  if (fx.plus) for (const k in fx.plus) G.f[k] = (G.f[k] || 0) + fx.plus[k];
  if (fx.oublie) for (const k in G.une) if (k.startsWith(fx.oublie)) delete G.une[k];
  if (fx.i) for (const k of fx.i) if (!G.ind[k]) { G.ind[k] = G.h + G.j * 1440; ajouteFil({ t: 'note', txt: 'Nouvel indice : <b>' + esc(INDICES[k].t) + '</b>' }); gagneXp(5); }
  if (fx.obj) { G.obj[fx.obj] = (G.obj[fx.obj] || 0) + (fx.n || 1); ajouteFil({ t: 'note', txt: 'Objet : <b>' + esc(OBJETS[fx.obj].nom) + '</b>' + (fx.n > 1 ? ' ×' + fx.n : '') }); }
  if (fx.porte) { G.porte[fx.porte] = true; }
  if (fx.r) { G.r = Math.max(0, G.r + fx.r); ajouteFil({ t: 'note', txt: (fx.r > 0 ? '+' : '') + fx.r + ' réal' + (Math.abs(fx.r) > 1 ? 's' : '') }); }
  if (fx.pv) blesse('pv', fx.pv);
  if (fx.mo) blesse('mo', fx.mo);
  if (fx.th) offrePensee(fx.th);
  if (fx.cv) conviction(fx.cv);
  if (fx.tache) { const [id, t] = fx.tache; if (!G.taches[id]) { G.taches[id] = { t, fait: false }; ajouteFil({ t: 'note', txt: 'Tâche : <b>' + esc(t) + '</b>' }); } }
  if (fx.use) soigne(fx.use);
  if (fx.xp) gagneXp(fx.xp);
  if (fx.fin) termine(fx.fin);
  majHud();
}
function blesse(k, n) {
  const max = k === 'pv' ? pvMax() : moMax();
  G[k] = Math.min(max, G[k] + n);
  ajouteFil({ t: 'note', cls: n < 0 ? 'mal' : 'bien', txt: (k === 'pv' ? 'Santé ' : 'Moral ') + (n > 0 ? '+' : '') + n });
  flash(k, n);
  if (G[k] <= 0 && !G.fin) {
    G[k] = 0; G.dial = null;
    const soins = k === 'pv' ? ['aspirine'] : ['cigarettes', 'flasque'];
    const reste = soins.some(o => G.obj[o]);
    setTimeout(() => ouvre(reste ? 'agonie_' + k : (k === 'pv' ? 'mort_pv' : 'mort_mo')), MODE_TEST ? 0 : 400);
  }
}
function gagneXp(n) {
  G.xp += n;
  while (G.xp >= G.niv * 100) { G.niv++; G.libres++; ajouteFil({ t: 'note', cls: 'bien', txt: 'Niveau ' + G.niv + ' — un point de compétence à dépenser (fiche, touche C)' }); }
}
function offrePensee(id) {
  if (G.pens[id]) return;
  G.pens[id] = { etat: 'dispo', t: 0 };
  ajouteFil({ t: 'note', cls: 'pensee', txt: 'Nouvelle pensée : <b>' + esc(PENSEES[id].nom) + '</b> (Grenier, touche T)' });
}
function conviction(cv) {
  G.cv[cv]++;
  ajouteFil({ t: 'note', txt: 'Conviction : ' + CONVICTIONS[cv] + ' +1' });
  if (cv === 'marche' && G.pens.marche && G.pens.marche.etat === 'acquise') appliqueFx({ r: 1 });
  if (G.cv[cv] >= 2) offrePensee(cv);
}
function avanceTemps(m) {
  G.h += m;
  for (const id in G.pens) {
    const e = G.pens[id];
    if (e.etat !== 'reflexion') continue;
    e.t = (e.t || 0) + m;
    if (e.t >= PENSEES[id].duree) {
      e.etat = 'acquise';
      ajouteFil({ t: 'pensee', nom: PENSEES[id].nom, txt: PENSEES[id].r });
      const p = PENSEES[id];
      if (p.fin.endurance || p.fin.volonte) majHud();
    }
  }
  G.pv = Math.min(G.pv, pvMax()); G.mo = Math.min(G.mo, moMax());
}

// ------------------------------------------------------------------ dialogue
function ouvre(id, depuisZone) {
  if (id === 'fin') return fermeDialogue();
  if (id[0] === '@') { fermeDialogue(); return va(id.slice(1)); }
  if (id[0] === '!') return special(id.slice(1));
  const n = D[id];
  if (!n) { console.error('nœud absent', id); return fermeDialogue(); }
  G.dial = { id };
  G.vus[id] = (G.vus[id] || 0) + 1;
  ajouteFil({ t: 'sep' });
  for (const brut of n.t) {
    const l = lisLigne(brut); if (!l) continue;
    if (typeof brut === 'object') { const m = /!f\.(mr_\w+)/.exec(brut.si || ''); if (m) G.f[m[1]] = 1; }   // remarque dite une seule fois
    if (l.test) {
      const ok = val(l.test.c) + 6 >= l.test.d;
      if (!ok) continue;
      ajouteFil({ t: 'ligne', qui: l.qui, txt: l.txt, passif: nomDiff(l.test.d) });
    } else ajouteFil({ t: 'ligne', qui: l.qui, txt: l.txt });
  }
  if (n.fx) appliqueFx(n.fx);
  const p = persoDu(n); if (p) montrePortrait(p); else if (!depuisZone) {}
  if (G.fin) return;
  majChoix(); sauver();
}
function persoDu(n) {
  for (const b of n.t) { const l = lisLigne(b); if (l && PERSOS[l.qui] && PERSOS[l.qui].portrait) return l.qui; }
  return null;
}
function fermeDialogue() { G.dial = null; montrePortrait(null); majChoix(); dessineScene(); sauver(); verifieHeure(); }
function optionsDe(id) {
  const n = D[id]; if (!n || !n.o) return [];
  return n.o.map((o, k) => ({ o, k, cle: id + '#' + k })).filter(({ o, cle }) => evalue(o.si) && !(o.une && G.une[cle]));
}
function choisit(x) {
  const { o, cle } = x;
  if (o.une && !(o.chk && !o.chk.rouge)) G.une[cle] = 1;   // test blanc « une fois » : consommé seulement s'il réussit
  ajouteFil({ t: 'choix', txt: o.t });
  avanceTemps(o.temps || 3);
  if (o.fx) appliqueFx(o.fx);
  if (G.fin) return;
  if (o.chk) return jet(o.chk, cle, o.une);
  ouvre(o.go);
}
function modsDe(chk) {
  const out = [];
  for (const [e, v, lib] of chk.mod || []) if (evalue(e)) out.push([lib, v]);
  return out;
}
function jet(chk, cle, une) {
  const v = val(chk.c), mods = modsDe(chk), tot = v + mods.reduce((s, m) => s + m[1], 0);
  const a = 1 + Math.floor(hasard.r() * 6), b = 1 + Math.floor(hasard.r() * 6);
  const ok = !(a === 1 && b === 1) && ((a === 6 && b === 6) || a + b + tot >= chk.d);
  G.stats.jets++; if (ok) G.stats.reussis++;
  if (chk.rouge) G.une[cle] = 1;
  else if (!ok) G.blanc[cle] = tot; else { delete G.blanc[cle]; if (une) G.une[cle] = 1; }
  son('des');
  ajouteFil({ t: 'jet', c: chk.c, d: chk.d, a, b, v, mods, ok, rouge: !!chk.rouge });
  if (ok) gagneXp(chk.rouge ? 15 : 10);
  setTimeout(() => ouvre(ok ? chk.ok : chk.ko), MODE_TEST ? 0 : 450);
}
function special(s) {
  if (s === 'dormir' || s === 'lendemain') {
    if (s === 'dormir') return coucher();
    return lendemain();
  }
}
function coucher() {
  G.dial = null;
  if (G.f.paye_j) ouvre('nuit_pension');
  else if (G.r >= 10) { appliqueFx({ r: -10 }); G.f.paye_j = 1; ajouteFil({ t: 'note', txt: 'Odile encaisse dix réals pour la nuit.' }); ouvre('nuit_pension'); }
  else { G.f.peniche = 1; ouvre('nuit_peniche'); }
}
function lendemain() {
  G.j++; G.h = 8 * 60;
  const peniche = G.f.peniche; G.f.paye_j = 0; G.f.peniche = 0;
  G.pv = Math.min(pvMax(), G.pv + 1); G.mo = Math.min(moMax(), G.mo + 1);
  G.lieu = peniche ? 'piquet' : 'chambre';
  ajouteFil({ t: 'jour', txt: 'JOUR ' + G.j + ' — ' + ['', 'lundi', 'mardi', 'mercredi', 'jeudi'][G.j] });
  dessineScene();
  ouvre(G.j === 2 ? 'reve_2' : G.j === 3 ? 'reve_3' : 'fin');
}
function verifieHeure() {
  if (G.fin || G.dial) return;
  if (G.j >= 3 && G.h >= 1200) return ouvre('fin_delai');
  const q = quartiers().pleins;   // l'horloge avance : le monde bouge sans toi
  for (const [k, id] of [[2, 'ev_affiche'], [4, 'ev_voiture'], [6, 'ev_vigiles']])
    if (q >= k && !G.f[id] && D[id] && G.h < 1380) { G.f[id] = 1; son('horloge'); return ouvre(id); }
  if (G.h >= 1380) { ajouteFil({ t: 'note', txt: 'Il est tard. Tes jambes te ramènent au Phare Borgne.' }); G.lieu = 'bar'; dessineScene(); coucher(); }
}
const IRIS_LIEU = {
  quai: 'Le corps n\'a pas bougé. Personne n\'a voulu y toucher. C\'est le genre de quartier où on attend que la marée décide.',
  piquet: 'Ils me regardent comme si j\'étais la Compagnie en jupe. Parlez, vous. Moi je note.',
  syndicat: 'Restez poli avec Morel. Ici, un flic qui élève la voix, c\'est une grève qui devient une émeute.',
  gazette: 'La seule maison du port où on imprime ce qu\'on veut. Enfin. Ce que le rédacteur en chef veut.',
  maison: 'C\'est propre. Trop propre. Les gens qui ont mal rangent beaucoup.',
  bar: 'Votre bar. Enfin, votre ardoise. Odile m\'a déjà montré le montant.',
  chambre: 'Je vous attends en bas. Mettez une chemise.',
};
function va(lieu) {
  if (lieu === G.lieu) return;
  const de = G.lieu; G.lieu = lieu; const paire = [lieu, de].sort().join('-');
  avanceTemps(lieu === 'syndicat' || de === 'syndicat' ? 15 : paire === 'maison-quai' ? 1 : paire === 'piquet-quai' ? 3 : 6);
  ajouteFil({ t: 'lieu', txt: LIEUX[lieu].nom, desc: LIEUX[lieu].desc });
  // Iris commente un lieu la première fois qu'elle y entre avec toi (une ligne, sans ouvrir de dialogue)
  const ir = IRIS_LIEU[lieu];
  if (ir && G.f.iris && G.h >= 480 && G.h < 1320 && !G.f['iv_' + lieu]) { G.f['iv_' + lieu] = 1; ajouteFil({ t: 'ligne', qui: 'iris', txt: ir }); }
  const cadre = $('#cadre'); if (cadre && !MODE_TEST) { cadre.classList.remove('fondu'); void cadre.offsetWidth; cadre.classList.add('fondu'); }
  dessineScene(); majChoix(); sauver(); son('pas'); ambiance(LIEUX[lieu].amb); verifieHeure();
}
// Ce que pense Iris : bilan de fin, à la façon du « bilan de Kim » de Disco Elysium (tiré de l'état de la partie, sans jauge cachée)
function bilanIris(fin) {
  const f = G.f, L = [];
  if (!f.iris) return [];
  const nInd = Object.keys(G.ind).length, conf = Object.keys(G.tagsOk || {}).length;
  if (['publie', 'arrete', 'marche', 'fuite'].includes(fin)) L.push(nInd >= 15 ? 'Vous avez tout ramassé. Chaque bout de papier, chaque flaque. Je ne savais pas qu\'un homme pouvait avoir une gueule de bois aussi méthodique.' : nInd >= 10 ? 'Vous avez trouvé l\'essentiel, et vous avez su vous arrêter là. C\'est plus rare qu\'on ne croit.' : 'Vous avez trouvé avec peu. C\'est soit du génie, soit de la chance. Je mettrai « génie » dans le rapport.');
  else L.push('On s\'est trompés de porte, vous et moi. Ça arrive. Ce qui m\'inquiète, c\'est qu\'on ne le saura peut-être jamais.');
  if (f.reconst_ok) L.push('Votre reconstitution, je l\'ai gardée. Je la relirai le jour où je douterai de mon métier.');
  else if (conf >= 3) L.push('Votre tableau en liège tenait mieux que vous ne le pensiez.');
  if (f.cabane_fouillee && !f.marthe_invite) L.push('La serrure de la maison de l\'éclusière. Je n\'ai rien vu. Je n\'aurais pas dû avoir à ne rien voir.');
  else if (f.marthe_invite) L.push('Vous avez mangé sa soupe. Je crois que c\'est la seule fois de la semaine où quelqu\'un l\'a regardée comme une personne.');
  if (f.bu) L.push('Vous avez bu pendant l\'enquête. Je ne dirai rien. Mais je l\'ai noté, dans le carnet que je ne montre à personne.');
  else if (f.sobre) L.push('Vous n\'avez pas touché à un verre. Je sais ce que ça coûte.');
  if (f.lulu_fache) L.push('Le gamin aux journaux ne vous dira plus bonjour. Il faudra réparer ça, un jour.');
  if ((G.cv.poing || 0) >= 2) L.push('Vous parlez comme les dockers. Faites attention : la colère, c\'est un bon moteur et un mauvais volant.');
  if ((G.cv.poigne || 0) >= 2) L.push('« Ordre », « fermeté »… Vous les dites bien, ces mots-là. Trop bien.');
  if (f.gazette_franc) L.push('Vous avez dit à une journaliste que vous ne vous souveniez de rien. C\'était la chose la plus honnête que j\'aie vu un flic faire.');
  if (G.mo <= 1) L.push('Rentrez dormir, Valette. Pas au Phare. Ailleurs. Quelque part où on ne vous connaît pas encore.');
  return L.slice(0, 5);
}
function termine(fin) {
  G.fin = fin; G.dial = null; sauver();
  const titres = { accident: 'Affaire classée', morel: 'Le bouc émissaire', castagne: 'Le mur de la Compagnie', publie: 'La vérité imprimée',
    marche: 'Le marché', arrete: 'La coupable', fuite: 'Les mouettes', delai: 'Trop tard', mort: 'Fin de service', abandon: 'Le premier train' };
  setTimeout(() => {
    const m = modal('fin');
    const IMG_FIN = { publie: G.f.gazette_ok ? 'gazette' : 'syndicat', arrete: 'maison', marche: 'bar', fuite: 'quai', castagne: 'bar', morel: 'syndicat', accident: 'quai', delai: 'piquet', mort: 'chambre', abandon: typeof IMAGES !== 'undefined' && IMAGES.quai_jour ? 'quai_jour' : 'piquet' };
    m.classList.add('fin-illus'); m.style.setProperty('--fond', 'url(' + img(IMG_FIN[fin] || 'quai') + ')');
    m.innerHTML = '<h2>FIN — ' + esc(titres[fin] || fin) + '</h2><p>Jour ' + G.j + ', ' + heure() + '. Indices trouvés : ' + Object.keys(G.ind).length + ' sur ' + Object.keys(INDICES).length +
      '. Jets de dés : ' + G.stats.reussis + ' réussis sur ' + G.stats.jets + '.</p>' +
      (bilanIris(fin).length ? '<div class="bilan-iris"><img src="' + img('p_iris') + '" alt=""><div><b>CE QUE PENSE IRIS</b>' + bilanIris(fin).map(l => '<p>« ' + esc(l) + ' »</p>').join('') + '</div></div>' : '') +
      (['publie', 'arrete', 'marche', 'fuite'].includes(fin) ? '<p>Tu as trouvé qui avait tourné la manivelle.</p>' : '<p>La vérité était ailleurs. Une autre enquête, avec un autre toi, la trouvera peut-être.</p>') +
      '<div class="bts"><button id="b-rejouer">Nouvelle enquête</button><button id="b-relire">Relire le fil</button></div>';
    $('#b-rejouer').onclick = () => { try { localStorage.removeItem(CLE); } catch (e) {} location.reload(); };
    $('#b-relire').onclick = () => ferme();
  }, MODE_TEST ? 0 : 1200);
}
const heure = (h = G.h) => String(Math.floor(h / 60) % 24).padStart(2, '0') + ' h ' + String(h % 60).padStart(2, '0');

// ------------------------------------------------------------------ interface : scène
const IMG = {};
function img(nom) { return (typeof IMAGES !== 'undefined' && IMAGES[nom]) || ('img/' + nom + (nom.startsWith('p_') || nom.includes('_') ? '.webp' : '.jpg')); }
let montrerZones = false;
// extérieurs : un décor de jour (matin gris) entre 7 h et 17 h 30, s'il a été rendu ; la nuit sinon
function sufJour(lieu) {
  if (!G) return '';
  const L = LIEUX[lieu || G.lieu], h = G.h % 1440;
  if (!L || typeof IMAGES === 'undefined') return '';
  if (L.amb === 'quai') return h >= 420 && h < 1050 && IMAGES[L.img + '_jour'] ? '_jour' : '';
  return (h >= 1110 || h < 420) && IMAGES[L.img + '_nuit'] ? '_nuit' : '';   // intérieurs : version de nuit (vitrine noire) après 18 h 30
}
function dessineScene() {
  const L = LIEUX[G.lieu], sc = $('#scene-img'), suf = sufJour(), cle = G.lieu + suf, fond = img(L.img + suf);
  if (sc.dataset.lieu !== cle) { sc.src = fond; sc.dataset.lieu = cle; $('#scene-flou').style.backgroundImage = 'url(' + fond + ')'; $('#col-flou').style.backgroundImage = 'url(' + fond + ')'; }
  const cq = $('#calques'); cq.innerHTML = '';
  for (const c of (typeof CALQUES !== 'undefined' && CALQUES[G.lieu]) || []) {
    const z = c.zone && L.zones.find(z => z.id === c.zone);
    const vis = c.zone ? (z && evalue(z.si)) : evalue(c.si);
    if (vis) { const nomc = suf && IMAGES[c.img.replace(L.img + '_', L.img + suf + '_')] ? c.img.replace(L.img + '_', L.img + suf + '_') : c.img; const im = el('img'); im.src = img(nomc); im.dataset.calque = c.img; cq.appendChild(im); }
  }
  const zs = $('#zones'); zs.innerHTML = '';
  const tri = L.zones.slice().sort((a, b) => b.l * b.h - a.l * a.h);   // les petites zones par-dessus les grandes
  for (const z of tri) {
    if (!evalue(z.si)) continue;
    const b = el('button', 'zone' + (z.sortie ? ' sortie' : '') + (z.perso ? ' perso' : '') + (z.x < 12 ? ' g' : z.x + z.l > 88 ? ' d' : '') + (z.y < 6 ? ' bas' : ''));
    b.style.left = z.x + '%'; b.style.top = z.y + '%'; b.style.width = z.l + '%'; b.style.height = z.h + '%';
    b.dataset.zone = z.id;
    b.innerHTML = '<span>' + esc(z.t) + '</span>';
    b.onclick = () => { if (G.dial || G.fin) return; avanceTemps(2); if (z.sortie) va(z.sortie); else ouvre(z.go, true); };
    zs.appendChild(b);
  }
  for (const ob of ORBES[G.lieu] || []) {
    if (G.f[ob.une] || val(ob.c) + 6 < ob.d) continue;
    const b = el('button', 'orbe');
    b.style.left = ob.x + '%'; b.style.top = ob.y + '%';
    b.style.setProperty('--c', ATTRS[COMP[ob.c].a].coul);
    b.title = COMP[ob.c].nom; b.dataset.orbe = ob.c;
    b.onclick = () => { if (G.dial || G.fin) return; G.f[ob.une] = 1; ouvre(ob.go, true); };
    zs.appendChild(b);
  }
  zs.classList.toggle('montrer', montrerZones);
  $('#lieu-nom').textContent = L.nom;
  ajusteScene(); majHud();
}
function ajusteScene() {
  const box = $('#scene'), w = box.clientWidth, h = box.clientHeight, r = 1.6;
  let W = w, H = w / r; if (H > h) { H = h; W = h * r; }
  const c = $('#cadre'); c.style.width = W + 'px'; c.style.height = H + 'px';
  c.style.left = (w - W) / 2 + 'px'; c.style.top = (h - H) / 2 + 'px';
  const cv = $('#vivant'); if (cv.width !== Math.round(W)) { cv.width = Math.round(W); cv.height = Math.round(H); }
}
// lumière du jour sur les extérieurs (les décors sont rendus en fin d'après-midi de pluie)
const TEINTES = [[0, '#2d3b6a', .5], [390, '#2d3b6a', .5], [450, '#7f8fbf', .32], [540, '#ffffff', 0], [1020, '#ffffff', 0], [1110, '#d9905e', .32], [1200, '#5a68a0', .42], [1290, '#2d3b6a', .5], [1440, '#2d3b6a', .5]];
function majTeinte() {
  const t = $('#teinte'); if (!t || !G) return;
  const sc = $('#scene-img'); if (sc && sc.dataset.lieu && sc.dataset.lieu !== G.lieu + sufJour()) dessineScene();   // le jour se lève / tombe pendant qu'on est là
  if (LIEUX[G.lieu].amb !== 'quai') { t.style.opacity = 0; return; }
  const h = G.h % 1440; let k = 0; while (k < TEINTES.length - 2 && TEINTES[k + 1][0] <= h) k++;
  const [h0, c0, o0] = TEINTES[k], [h1, c1, o1] = TEINTES[k + 1], f = (h - h0) / Math.max(1, h1 - h0);
  const mix = (a, b) => Math.round(parseInt(a, 16) * (1 - f) + parseInt(b, 16) * f).toString(16).padStart(2, '0');
  t.style.backgroundColor = '#' + mix(c0.slice(1, 3), c1.slice(1, 3)) + mix(c0.slice(3, 5), c1.slice(3, 5)) + mix(c0.slice(5, 7), c1.slice(5, 7));
  t.style.opacity = (o0 * (1 - f) + o1 * f).toFixed(2);
}
function majPistes() {
  const silence = !G.pistes;   // ancienne partie : on remplit le carnet sans inonder le fil
  G.pistes = G.pistes || {};
  for (const p of (typeof PISTES !== 'undefined' ? PISTES : [])) {
    const e = G.pistes[p.id];
    if (!e && evalue(p.si)) { G.pistes[p.id] = { fait: evalue(p.fait) }; if (!G.pistes[p.id].fait && !MODE_TEST && !silence) ajouteFil({ t: 'note', cls: 'piste', txt: 'Nouvelle piste : <b>' + esc(p.t) + '</b>' }); }
    else if (e && !e.fait && evalue(p.fait)) { e.fait = true; if (!silence) ajouteFil({ t: 'note', cls: 'piste', txt: 'Piste suivie : <s>' + esc(p.t) + '</s>' }); }
  }
}
function majHud() {
  if (!G) return;
  if (!G.fin) majPistes();
  majTeinte(); majEtat();
  $('#jour').textContent = 'Jour ' + G.j + ' · ' + heure();
  $('#reals').textContent = G.r + ' réal' + (G.r > 1 ? 's' : '');
  const barre = (id, v, m) => { const b = $(id); b.innerHTML = ''; for (let k = 0; k < m; k++) b.appendChild(el('i', k < v ? 'plein' : '')); };
  barre('#b-pv', G.pv, pvMax()); barre('#b-mo', G.mo, moMax());
  const soins = $('#soins'); soins.innerHTML = '';
  for (const k of ['aspirine', 'cigarettes', 'flasque']) {
    if (!G.obj[k]) continue;
    const b = el('button', 'soin', esc(OBJETS[k].nom.split(' ')[0]) + ' ×' + G.obj[k]);
    b.title = OBJETS[k].desc; b.onclick = () => soigne(k); soins.appendChild(b);
  }
  $('#b-fiche').classList.toggle('alerte', G.libres > 0);
  $('#b-grenier').classList.toggle('alerte', Object.values(G.pens).some(e => e.etat === 'dispo'));
  const irisLa = !!(G.f.iris && G.h >= 480 && G.h < 1320 && !G.fin);
  $('#iris-hud').hidden = !irisLa;
  horloge();
}
function soigne(k) {
  if (!G.obj[k] || G.fin) return;
  G.obj[k]--; if (!G.obj[k]) delete G.obj[k];
  const s = OBJETS[k].soin; ajouteFil({ t: 'note', txt: 'Tu utilises : ' + esc(OBJETS[k].nom) });
  if (s.pv) blesse('pv', s.pv); if (s.mo) blesse('mo', s.mo);
  majHud(); sauver();
}
// Horloge de la Compagnie (façon « clocks » de Blades in the Dark) : 8 quartiers jusqu'au jour 3, 20 h
function quartiers() {
  const total = 2 * 1440 + 1200 - 510, ecoule = Math.max(0, (G.j - 1) * 1440 + G.h - 510);
  return { total, ecoule, pleins: Math.min(8, Math.floor(ecoule / total * 8 + 1e-9)) };
}
function horloge() {
  const { total, ecoule, pleins } = quartiers(), n = 8;
  let svg = '<svg viewBox="-12 -12 24 24" class="horl">';
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * 2 * Math.PI - Math.PI / 2, a1 = ((k + 1) / n) * 2 * Math.PI - Math.PI / 2;
    const p = (a, r) => (Math.cos(a) * r).toFixed(2) + ' ' + (Math.sin(a) * r).toFixed(2);
    svg += '<path d="M0 0 L' + p(a0, 10) + ' A10 10 0 0 1 ' + p(a1, 10) + 'Z" class="' + (k < pleins ? 'plein' : '') + '"/>';
  }
  svg += '</svg>';
  const reste = Math.max(0, total - ecoule), hh = Math.floor(reste / 60);
  const h = $('#horloge'); h.innerHTML = svg + '<span><b>La Compagnie reprend le quai</b><br>dans ' + (hh >= 24 ? Math.floor(hh / 24) + ' j ' + (hh % 24) + ' h' : hh + ' h ' + String(reste % 60).padStart(2, '0')) + '</span>';
  h.classList.toggle('urgent', pleins >= 6);
}
let flashT = 0;
function flash(k, n) { const e = $('#flash'); e.className = (n < 0 ? 'mal ' : 'bien ') + k; e.style.opacity = .55; clearTimeout(flashT); flashT = setTimeout(() => e.style.opacity = 0, 260); }

// ------------------------------------------------------------------ interface : colonne
function dessineLigne(it, anime) {
  const fil = $('#fil'); let d;
  if (it.t === 'sep') { d = el('div', 'sep'); }
  else if (it.t === 'ligne') {
    const p = parleur(it.qui);
    d = el('p', 'ligne' + (p.comp ? ' voix' : '') + (it.qui === 'narr' ? ' narr' : '') + (PERSOS[it.qui] && PERSOS[it.qui].portrait ? ' p-' + it.qui : ''));
    d.innerHTML = (p.comp ? '<img class="cmini" src="' + img('c_' + it.qui) + '" alt="">' : '') + (p.nom ? '<b style="color:' + p.coul + '">' + esc(p.nom) + (it.passif ? ' <small>[' + esc(it.passif) + ' : réussite]</small>' : '') + '</b> — ' : '') + '<span class="txt">' + esc(it.txt) + '</span>';
  }
  else if (it.t === 'choix') { d = el('p', 'echo', '— ' + esc(it.txt)); }
  else if (it.t === 'jet') {
    const C = COMP[it.c], coul = ATTRS[C.a].coul;
    d = el('div', 'jet' + (it.ok ? ' ok' : ' rate') + (it.rouge ? ' rouge' : ''));
    d.innerHTML = '<span class="des">' + de(it.a) + de(it.b) + '</span> <b style="color:' + coul + '">' + esc(C.nom.toUpperCase()) + '</b> ' + it.v +
      it.mods.map(m => ' <small>' + (m[1] > 0 ? '+' : '') + m[1] + ' ' + esc(m[0]) + '</small>').join('') +
      ' + ' + (it.a + it.b) + ' contre ' + it.d + ' (' + nomDiff(it.d) + ') → <b>' + (it.ok ? 'RÉUSSITE' : 'ÉCHEC') + '</b>';
  }
  else if (it.t === 'note') { d = el('p', 'note ' + (it.cls || ''), it.txt); }
  else if (it.t === 'pensee') { d = el('div', 'note pensee', '<b>Pensée intériorisée : ' + esc(it.nom) + '</b><br>' + esc(it.txt)); }
  else if (it.t === 'lieu') { d = el('div', 'lieu', '<b>' + esc(it.txt) + '</b><br><i>' + esc(it.desc) + '</i>'); }
  else if (it.t === 'jour') { d = el('div', 'jourfil', esc(it.txt)); }
  if (!d) return;
  if (anime && !MODE_TEST) d.classList.add('neuf');
  fil.appendChild(d);
  while (fil.children.length > 200) fil.removeChild(fil.firstChild);
  defile();
}
let defileT = 0;
function defile() { cancelAnimationFrame(defileT); defileT = requestAnimationFrame(() => { const f = $('#fil'); f.scrollTop = f.scrollHeight; }); }
function de(n) {
  const P = { 1: [[5, 5]], 2: [[3, 3], [7, 7]], 3: [[3, 3], [5, 5], [7, 7]], 4: [[3, 3], [7, 3], [3, 7], [7, 7]], 5: [[3, 3], [7, 3], [5, 5], [3, 7], [7, 7]], 6: [[3, 3], [7, 3], [3, 5], [7, 5], [3, 7], [7, 7]] }[n];
  return '<svg viewBox="0 0 10 10" class="de"><rect x=".5" y=".5" width="9" height="9" rx="2"/>' + P.map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="1"/>').join('') + '</svg>';
}
function majEtat() {   // rêves : scène floutée et violacée ; santé ou moral au bord du gouffre : vignette rouge ou bleue qui bat
  const sc = $('#scene'); if (!sc || !G) return;
  sc.classList.toggle('reve', !!(G.dial && /^reve_/.test(G.dial.id)));
  sc.classList.toggle('blesse', G.pv <= 1 && !G.fin);
  sc.classList.toggle('abattu', G.mo <= 1 && !G.fin);
}
function majDossier() {
  const d = $('#dossier'); if (!d) return;
  const en = G && G.dial && /^(rap_|rapport|marthe_aveu|marthe_nie)/.test(G.dial.id);
  d.hidden = !en; if (!en) return;
  const f = G.f, tr = n => n ? '|'.repeat(Math.min(n, 6)).split('').join(' ') : '—';
  const L = [['Marthe Kerjean', f.m_marthe, 0], ['Bastien Morel', f.m_morel, f.morel_blanchi], ['Hélène Castagne', f.m_castagne, f.castagne_blanchie], ['Un accident', f.m_accident, 0]];
  const faits = [[f.r_noyade, 'noyé, vivant'], [f.r_heure, '1 h 47'], [f.r_chaine, 'chaîne décrochée'], [f.r_vidange, 'sas vidé à la manivelle'], [f.r_loic, 'Loïc, le fils'], [f.r_silence, 'Leduc savait']].filter(x => x[0]).map(x => x[1]);
  d.innerHTML = '<h4>RAPPORT — AFFAIRE LEDUC</h4>' + L.map(([n, v, b]) => '<div class="l' + (b ? ' barre' : '') + '"><span>' + n + '</span><span class="m">' + tr(v) + '</span></div>').join('') +
    (faits.length ? '<div class="faits">Établi : ' + faits.join(' · ') + '</div>' : '');
}
function majChoix() {
  majDossier(); majEtat();
  const ch = $('#choix'); ch.innerHTML = '';
  if (G.fin) { ch.appendChild(el('p', 'aide', 'L\'enquête est terminée.')); return; }
  if (!G.dial) {
    ch.appendChild(el('p', 'aide', 'Clique sur un endroit ou une personne du décor. <kbd>Tab</kbd> montre les points d\'intérêt.'));
    return;
  }
  const opts = optionsDe(G.dial.id);
  if (!opts.length) { const b = el('button', 'opt', '<span class="n">1.</span> Continuer'); b.onclick = () => fermeDialogue(); ch.appendChild(b); return; }
  opts.forEach((x, i) => {
    const { o, cle } = x; let pre = '', cls = 'opt', bloque = false;
    if (o.chk) {
      const v = val(o.chk.c), mods = modsDe(o.chk), tot = v + mods.reduce((s, m) => s + m[1], 0), p = Math.round(proba(tot, o.chk.d) * 100);
      const C = COMP[o.chk.c];
      if (!o.chk.rouge && G.blanc[cle] != null && tot <= G.blanc[cle]) { bloque = true; }
      pre = '<span class="chk ' + (o.chk.rouge ? 'rouge' : 'blanc') + '" style="--c:' + ATTRS[C.a].coul + '">[' + esc(C.nom) + ' — ' + nomDiff(o.chk.d) + ' ' + o.chk.d + ' : ' + p + ' %]</span> ';
      cls += o.chk.rouge ? ' rouge' : ' blanc';
      if (bloque) cls += ' bloque';
    }
    const b = el('button', cls, '<span class="n">' + (i + 1) + '.</span> ' + pre + esc(o.t) + (bloque ? ' <small>(raté — reviens quand ta ' + esc(COMP[o.chk.c].nom) + ' sera plus haute ou la situation différente)</small>' : ''));
    if (o.chk) b.title = infoJet(o.chk);
    b.disabled = bloque;
    b.onclick = () => { if (b.disabled) return; ch.querySelectorAll('button').forEach(x => x.disabled = true); choisit(x); };
    ch.appendChild(b);
  });
}
function infoJet(chk) {
  const v = val(chk.c), [, src] = bonusDe(chk.c);
  let s = COMP[chk.c].nom + ' ' + v + ' (base ' + base(chk.c) + src.map(([n, b]) => ', ' + (b > 0 ? '+' : '') + b + ' ' + n).join('') + ')';
  for (const [l, m] of modsDe(chk)) s += '\n' + (m > 0 ? '+' : '') + m + ' ' + l;
  s += '\n2d6 + total ≥ ' + chk.d + '. Double 1 : échec, double 6 : réussite.' + (chk.rouge ? '\nTest ROUGE : une seule tentative.' : '\nTest blanc : on peut réessayer plus tard.');
  return s;
}
let portraitActuel = null;
function montrePortrait(qui) {
  const box = $('#portrait');
  if (qui === portraitActuel) return; portraitActuel = qui;
  if (!qui) { box.classList.remove('vu'); return; }
  const p = PERSOS[qui];
  box.querySelector('img').src = img('p_' + p.portrait);
  box.querySelector('b').textContent = p.nom;
  box.classList.add('vu');
}

// ------------------------------------------------------------------ fenêtres : fiche, grenier, carnet
let modalOuvert = null;
function modal(nom) { ferme(); const f = el('div', 'fond'); const m = el('div', 'modal ' + nom); f.appendChild(m); f.onclick = e => { if (e.target === f && nom !== 'fin') ferme(); }; document.body.appendChild(f); modalOuvert = f; return m; }
function ferme() { if (modalOuvert) modalOuvert.remove(); modalOuvert = null; if (G) { dessineScene(); majChoix(); } }
function fiche() {
  const m = modal('fiche');
  let h = '<div class="fiche-tete"><img class="fiche-portrait" alt="" src="' + img('p_heros') + '"><div><h2>Lazare Valette' + (G.f.nom ? '' : ' <small>(c\'est ce que dit la carte)</small>') + '</h2><p class="sous">Niveau ' + G.niv + ' · expérience ' + G.xp + ' / ' + G.niv * 100 + ' · <b>' + G.libres + ' point' + (G.libres > 1 ? 's' : '') + ' à dépenser</b></p></div></div>';
  h += '<div class="attrs">';
  for (const a in ATTRS) {
    h += '<div class="attr" style="--c:' + ATTRS[a].coul + '"><div class="anom"><b>' + ATTRS[a].nom + '</b> ' + G.attrs[a] + '<small>' + esc(ATTRS[a].desc) + '</small></div><div class="comps">';
    for (const k of ORDRE[a]) {
      const v = val(k), [b] = bonusDe(k), peut = G.libres > 0 && (G.pts[k] || 0) < G.attrs[a];
      h += '<div class="comp' + (G.sig === k ? ' sig' : '') + '" data-c="' + k + '" title="' + esc(COMP[k].desc) + '"><img class="cvig" src="' + img('c_' + k) + '" alt=""><span class="v">' + v + '</span><span class="cn">' + esc(COMP[k].nom) + (b ? ' <small>(' + (b > 0 ? '+' : '') + b + ')</small>' : '') + '</span>' +
        (peut ? '<button data-k="' + k + '">+</button>' : '') + '</div>';
    }
    h += '</div></div>';
  }
  h += '</div><h3>Vêtements</h3><div class="habits">';
  for (const o in G.obj) if (OBJETS[o].type === 'habit') {
    const b = OBJETS[o].bonus; h += '<label><input type="checkbox" data-h="' + o + '"' + (G.porte[o] ? ' checked' : '') + '> ' + esc(OBJETS[o].nom) + ' <small>' + Object.entries(b).map(([k, v]) => (v > 0 ? '+' : '') + v + ' ' + COMP[k].nom).join(', ') + '</small></label>';
  }
  h += '</div><h3>Poches</h3><p class="poches">' + (Object.keys(G.obj).filter(o => OBJETS[o].type !== 'habit').map(o => esc(OBJETS[o].nom) + (G.obj[o] > 1 ? ' ×' + G.obj[o] : '')).join(' · ') || 'Rien.') + '</p>';
  h += '<p class="sous">Santé max = Endurance ; Moral max = Volonté. Un point dans une compétence ne peut pas dépasser la valeur de son attribut.</p><div class="bts"><button class="fermer">Fermer</button></div>';
  m.innerHTML = h;
  m.querySelectorAll('button[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; G.pts[k] = (G.pts[k] || 0) + 1; G.libres--; if (k === 'endurance') G.pv++; if (k === 'volonte') G.mo++; sauver(); fiche(); });
  m.querySelectorAll('input[data-h]').forEach(c => c.onchange = () => { G.porte[c.dataset.h] = c.checked; G.pv = Math.min(G.pv, pvMax()); G.mo = Math.min(G.mo, moMax()); sauver(); fiche(); });
  m.querySelector('.fermer').onclick = ferme;
  m.querySelectorAll('.comp[data-c]').forEach(c => c.onclick = e => { if (e.target.tagName !== 'BUTTON') carteComp(c.dataset.c); });
}
function carteComp(k) {
  const C = COMP[k], A = ATTRS[C.a], [b, srcs] = bonusDe(k);
  const m = modal('cartec');
  m.innerHTML = '<div class="cartec" style="--c:' + A.coul + '"><img src="' + img('c_' + k) + '" alt=""><div><small>' + A.nom + '</small><h2>' + esc(C.nom) + ' <span>' + val(k) + '</span></h2><p>' + esc(C.desc) + '</p>' +
    '<p class="sous">' + A.nom + ' ' + G.attrs[C.a] + (G.pts[k] ? ' · points investis +' + G.pts[k] : '') + (srcs.length ? ' · ' + srcs.map(x => esc(x[0]) + ' ' + (x[1] > 0 ? '+' : '') + x[1]).join(', ') : '') + (G.sig === k ? ' · compétence signature' : '') + '</p></div></div><div class="bts"><button class="retour">Retour</button></div>';
  m.querySelector('.retour').onclick = fiche;
}
function grenier() {
  const m = modal('grenier');
  const enCours = Object.values(G.pens).filter(e => e.etat === 'reflexion' || e.etat === 'acquise').length;
  let h = '<h2>Le Grenier</h2><p class="sous">Les idées qui te trottent dans la tête. Pour y réfléchir, il faut une place libre (' + enCours + ' / ' + G.slots + ' occupées). Une pensée mûrit avec le temps qui passe.</p>';
  // les cases du grenier, façon cabinet des pensées : anneau de maturation, cases verrouillées
  const occ = Object.keys(G.pens).filter(id => G.pens[id].etat === 'reflexion' || G.pens[id].etat === 'acquise');
  h += '<div class="cases">';
  for (let k = 0; k < 6; k++) {
    const id = occ[k], e = id && G.pens[id], P = id && PENSEES[id];
    if (k >= G.slots) { h += '<div class="case ferme"><svg viewBox="0 0 40 40"><rect x="13" y="18" width="14" height="11" rx="2"/><path d="M15 18v-4a5 5 0 0 1 10 0v4" fill="none"/></svg><span>Verrouillée</span></div>'; continue; }
    if (!id) { h += '<div class="case vide"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15"/></svg><span>Libre</span></div>'; continue; }
    const pr = e.etat === 'acquise' ? 1 : Math.min(1, (e.t || 0) / P.duree), L = 2 * Math.PI * 15;
    h += '<div class="case ' + e.etat + '"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" class="fond"/><circle cx="20" cy="20" r="15" class="arc" stroke-dasharray="' + (L * pr).toFixed(1) + ' ' + L.toFixed(1) + '" transform="rotate(-90 20 20)"/>' +
      '<text x="20" y="24" text-anchor="middle">' + esc(P.nom.replace(/^(L[ea]s?|Un|Une|Les|L')\s*/i, '').slice(0, 1).toUpperCase()) + '</text></svg><span>' + esc(P.nom) + '</span>' + (e.etat === 'reflexion' ? '<small>' + Math.round(pr * 100) + ' %</small>' : '<small>acquise</small>') + '</div>';
  }
  h += '</div>';
  if (G.slots < 6) h += '<p><button id="b-place"' + (G.libres > 0 ? '' : ' disabled') + '>Ouvrir une place (1 point de compétence)</button></p>';
  const ord = { reflexion: 0, dispo: 1, acquise: 2 };
  const ids = Object.keys(G.pens).filter(id => G.pens[id].etat !== 'oubliee').sort((a, b) => ord[G.pens[a].etat] - ord[G.pens[b].etat]);
  if (!ids.length) h += '<p><i>Pas encore d\'idée fixe. Ça viendra.</i></p>';
  for (const id of ids) {
    const P = PENSEES[id], e = G.pens[id];
    const eff = o => Object.entries(o).map(([k, v]) => (v > 0 ? '+' : '') + v + ' ' + COMP[k].nom).join(', ');
    h += '<div class="pens ' + e.etat + '"><b>' + esc(P.nom) + '</b>';
    if (e.etat === 'acquise') h += '<p>' + esc(P.r) + '</p><small>Effet : ' + eff(P.fin) + '</small>';
    else {
      h += '<p><i>' + esc(P.q) + '</i></p><small>Pendant la réflexion : ' + eff(P.pend) + ' · Durée : ' + Math.round(P.duree / 60 * 10) / 10 + ' h</small>';
      if (e.etat === 'reflexion') h += '<div class="prog"><i style="width:' + Math.min(100, (e.t || 0) / P.duree * 100) + '%"></i></div><button data-o="' + id + '">Abandonner</button>';
      else h += '<button data-r="' + id + '"' + (enCours < G.slots ? '' : ' disabled') + '>Réfléchir</button>';
    }
    h += '</div>';
  }
  h += '<div class="bts"><button class="fermer">Fermer</button></div>';
  m.innerHTML = h;
  m.querySelectorAll('button[data-r]').forEach(b => b.onclick = () => { G.pens[b.dataset.r].etat = 'reflexion'; sauver(); grenier(); });
  m.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { const e = G.pens[b.dataset.o]; e.etat = 'dispo'; e.t = 0; sauver(); grenier(); });
  const bp = m.querySelector('#b-place'); if (bp) bp.onclick = () => { if (G.libres > 0) { G.libres--; G.slots++; sauver(); grenier(); } };
  m.querySelector('.fermer').onclick = ferme;
}
function carnet() {
  const m = modal('carnet');
  G.tags = G.tags || {};
  const SUS = { '': '—', marthe: 'Marthe', morel: 'Morel', castagne: 'Castagne', accident: 'Accident', autre: 'Autre piste' };
  let h = '<h2>Carnet</h2>';
  const ps = (typeof PISTES !== 'undefined' ? PISTES : []).filter(p => G.pistes && G.pistes[p.id]);
  if (ps.length) h += '<h3>Pistes</h3><ul class="pistes">' + ps.sort((a, b) => G.pistes[a.id].fait - G.pistes[b.id].fait).map(p => '<li class="' + (G.pistes[p.id].fait ? 'faite' : '') + '">' + esc(p.t) + '</li>').join('') + '</ul>';
  h += '%%REC%%<h3>Tâches</h3>';
  const ts = Object.values(G.taches);
  h += ts.length ? '<ul>' + ts.map(t => '<li>' + esc(t.t) + '</li>').join('') + '</ul>' : '<p><i>Rien d\'écrit.</i></p>';
  const ids = Object.keys(G.ind).sort((a, b) => G.ind[a] - G.ind[b]);
  // tableau en liège : tes propres rattachements (le jeu ne les juge pas)
  const parSus = {};
  for (const k of ids) { const t = G.tags[k]; if (t) (parSus[t] = parSus[t] || []).push(k); }
  if (Object.keys(parSus).length) {
    h += '<h3>Ton tableau</h3><div class="liege">' + Object.keys(SUS).filter(x => parSus[x]).map(x => '<div class="colonne"><b>' + SUS[x] + '</b>' +
      parSus[x].map(k => '<span class="punaise' + (G.tagsOk && G.tagsOk[k] ? ' sure' : '') + '">' + esc(INDICES[k].t) + '</span>').join('') + '</div>').join('') + '</div>';
    if (G.tagsOk && Object.keys(G.tagsOk).length) h += '<p class="sous">Punaises rouges : rattachements confirmés (le carnet les confirme trois par trois, sans dire lesquels étaient faux).</p>';
  }
  h += '<h3>Indices (' + ids.length + ')</h3><p class="sous">Rattache chaque indice à la personne qu\'il concerne vraiment. Quand trois rattachements de plus sont justes, ils sont confirmés — sans te dire lesquels.</p>';
  h += ids.length ? ids.map(k => '<div class="ind"><b>' + esc(INDICES[k].t) + '</b><br>' + esc(INDICES[k].d) +
    '<br><label class="tag">Piste : <select data-tag="' + k + '"' + (G.tagsOk && G.tagsOk[k] ? ' disabled' : '') + '>' + Object.entries(SUS).map(([v, n]) => '<option value="' + v + '"' + ((G.tags[k] || '') === v ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label></div>').join('') : '<p><i>Aucun pour l\'instant.</i></p>';
  // reconstitution à trous (affichée juste après les pistes)
  let recH = '';
  if (G.f.corps_vu && typeof RECONST !== 'undefined') {
    G.rec = G.rec || {};
    const dispo = RECONST.mots.filter(w => evalue(w.par));
    let txt = esc(RECONST.texte).replace(/\{(\d)\}/g, (_, n) => {
      const opts = dispo.filter(w => w.type === RECONST.types[n]);
      if (G.f.reconst_ok) return '<b class="trou ok">' + esc(RECONST.juste[n]) + '</b>';
      return '<select class="trou" data-trou="' + n + '"><option value="">……</option>' + opts.map(w => '<option' + (G.rec[n] === w.m ? ' selected' : '') + '>' + esc(w.m) + '</option>').join('') + '</select>';
    });
    recH = '<h3>Reconstitution</h3><div class="reconst' + (G.f.reconst_ok ? ' tient' : '') + '"><p>' + txt + '</p>' +
      (G.f.reconst_ok ? '<div class="tampon">ÇA TIENT</div>' : '<p class="sous">Chaque indice te donne des mots — et des fausses pistes. Vérifier coûte dix minutes de réflexion.</p><div class="bts"><button id="b-verif">Vérifier</button></div>' + (G.f.reconst_msg ? '<p class="verdict">' + esc(G.f.reconst_msg) + '</p>' : '')) + '</div>';
  }
  const cv = Object.entries(G.cv).filter(([, v]) => v > 0);
  if (cv.length) h += '<h3>Convictions</h3><p>' + cv.map(([k, v]) => esc(CONVICTIONS[k]) + ' : ' + v).join(' · ') + '</p>';
  h = h.replace('%%REC%%', recH) + '<div class="bts"><button class="fermer">Fermer</button></div>';
  m.innerHTML = h; m.querySelector('.fermer').onclick = ferme;
  const garde = () => { const y = m.scrollTop; carnet(); modalOuvert.querySelector('.modal').scrollTop = y; };
  m.querySelectorAll('select[data-tag]').forEach(sl => sl.onchange = () => { if (sl.value) G.tags[sl.dataset.tag] = sl.value; else delete G.tags[sl.dataset.tag]; regleDeTrois(); sauver(); garde(); });
  m.querySelectorAll('select[data-trou]').forEach(sl => sl.onchange = () => { G.rec[sl.dataset.trou] = sl.value; delete G.f.reconst_msg; sauver(); });
  const bv = m.querySelector('#b-verif');
  if (bv) bv.onclick = () => {
    const faux = RECONST.juste.filter((j, n) => G.rec[n] !== j).length;
    avanceTemps(10);
    if (!faux) { G.f.reconst_ok = 1; delete G.f.reconst_msg; gagneXp(40); son('horloge'); ajouteFil({ t: 'ligne', qui: 'geometrie', txt: 'Les pièces s\'emboîtent. Une heure, un geste, une manivelle. Tu vois la nuit entière, comme si tu y étais.' }); }
    else G.f.reconst_msg = faux <= 2 ? 'Presque. Deux trous au plus sont faux.' : 'Ça ne tient pas encore. Plus de deux trous sont faux.';
    sauver(); majHud(); garde();
  };
}
function regleDeTrois() {   // Obra Dinn : on ne confirme que par groupes de trois justes de plus
  if (typeof PISTE_JUSTE === 'undefined') return;
  G.tagsOk = G.tagsOk || {};
  const justes = Object.keys(G.tags).filter(k => PISTE_JUSTE[k] && G.tags[k] === PISTE_JUSTE[k] && !G.tagsOk[k]);
  if (justes.length >= 3) {
    for (const k of justes) G.tagsOk[k] = 1;
    son('horloge');
    ajouteFil({ t: 'note', cls: 'piste', txt: '<b>Le tableau se resserre</b> : ' + justes.length + ' rattachements tiennent. Ils sont punaisés en rouge.' });
    gagneXp(10 * justes.length);
  }
}
function menu() {
  const m = modal('menu');
  m.innerHTML = '<h2>Menu</h2><div class="bts col"><button id="m-son">' + (sonActif ? 'Couper le son' : 'Activer le son') + '</button><button id="m-aide">Comment jouer</button><button id="m-recommencer">Recommencer une enquête</button>' +
    '<button id="m-transfert">Transférer la partie (en ligne ⇄ Mac)</button><button id="m-signaler">Signaler un problème à Claude</button><button class="fermer">Reprendre</button></div><p class="sous">La partie est enregistrée automatiquement ' + (window.ECLUSE_MAC ? 'sur ce Mac.' : 'dans ce navigateur.') + '</p>';
  $('#m-son').onclick = () => { basculeSon(); menu(); };
  $('#m-aide').onclick = aide;
  $('#m-transfert').onclick = transfert;
  $('#m-recommencer').onclick = e => { const b = e.currentTarget; if (b.dataset.sur || window.__autoOui) { try { localStorage.removeItem(CLE); } catch (x) {} location.reload(); } else { b.dataset.sur = 1; b.textContent = 'Sûr ? Cliquer encore pour tout effacer'; } };
  $('#m-signaler').onclick = async () => { if (TK) { const ok = await TK.signaler(); $('#m-signaler').textContent = ok ? 'Envoyé, merci !' : 'Envoi impossible (rapport ouvert)'; if (!ok && TK.dernier) TK.rapport(TK.dernier, 'Signalement'); } };
  m.querySelector('.fermer').onclick = ferme;
}
// code de partie : la même enquête se poursuit dans l'app Mac ou dans la version en ligne (deux sauvegardes séparées)
function transfert() {
  const m = modal('menu'); let code = '';
  try { code = 'ECL3:' + btoa(unescape(encodeURIComponent(JSON.stringify(G)))); } catch (e) {}
  m.innerHTML = '<h2>Transférer la partie</h2><p class="sous">Copie ce code, puis colle-le dans l\'autre version du jeu (Menu → Transférer la partie).</p>' +
    '<textarea id="t-code" readonly rows="4" style="width:100%;font-size:11px">' + esc(code) + '</textarea><div class="bts"><button id="t-copier">Copier</button></div>' +
    '<p class="sous">Ou colle ici un code venu de l\'autre version :</p><textarea id="t-colle" rows="3" style="width:100%;font-size:11px" placeholder="ECL3:…"></textarea>' +
    '<div class="bts"><button id="t-charger">Charger ce code</button><button class="fermer">Retour</button></div><p class="sous" id="t-msg"></p>';
  $('#t-copier').onclick = async () => { const t = $('#t-code'); t.select(); let ok = false; try { await navigator.clipboard.writeText(code); ok = true; } catch (e) { try { ok = document.execCommand('copy'); } catch (x) {} } $('#t-msg').textContent = ok ? 'Code copié.' : 'Sélectionne le code et copie-le (Cmd+C).'; };
  $('#t-charger').onclick = e => {
    let g = null;
    try { const c = $('#t-colle').value.trim().replace(/^ECL3:/, ''); g = completer(JSON.parse(decodeURIComponent(escape(atob(c))))); } catch (x) {}
    if (!g || typeof g.h !== 'number' || !g.lieu || !LIEUX[g.lieu]) { $('#t-msg').textContent = 'Ce code n\'est pas une partie d\'Écluse n°3.'; return; }
    const b = e.currentTarget;
    if (!b.dataset.sur && !window.__autoOui) { b.dataset.sur = 1; b.textContent = 'Sûr ? La partie en cours sera remplacée'; $('#t-msg').textContent = 'Partie trouvée : jour ' + (g.j || 1) + ', ' + LIEUX[g.lieu].nom + '.'; return; }
    try { localStorage.setItem(CLE, JSON.stringify(g)); } catch (x) {}
    location.reload();
  };
  m.querySelector('.fermer').onclick = menu;
}
function aide() {
  const m = modal('aide');
  m.innerHTML = '<h2>Comment jouer</h2><ul>' +
    '<li>Clique sur les gens et les choses du décor. <kbd>Tab</kbd> montre tous les points d\'intérêt.</li>' +
    '<li>Tes 24 compétences sont des <b>voix intérieures</b> : elles commentent, conseillent, se trompent parfois.</li>' +
    '<li><b>Tests</b> : 2 dés à six faces + ta compétence contre une difficulté. Le pourcentage est affiché. Un test <b>blanc</b> raté peut être retenté quand ta compétence monte ou que la situation change ; un test <b>rouge</b> ne se tente qu\'une fois.</li>' +
    '<li>Les <b>orbes</b> colorés dans le décor : une de tes voix a remarqué quelque chose.</li>' +
    '<li><b>Santé</b> (Endurance) et <b>Moral</b> (Volonté) : à zéro, c\'est fini. Aspirine, cigarettes et sommeil soignent.</li>' +
    '<li>Le <b>Grenier</b> (T) : fais mûrir des pensées pour changer ta personnalité. La <b>fiche</b> (C) : dépense tes points. Le <b>carnet</b> (J) : indices et tâches.</li>' +
    '<li>Le temps avance quand tu parles et que tu te déplaces. Tu as trois jours. La nuit coûte 10 réals.</li>' +
    '<li>Quand tu penses savoir, parle à Iris : « Faisons le point ».</li></ul><div class="bts"><button class="fermer">Compris</button></div>';
  m.querySelector('.fermer').onclick = ferme;
}

// ------------------------------------------------------------------ couche vivante (pluie, brume, lueurs)
const VIV = { quai: { pluie: 1, brume: .5, eau: { poly: [[22, 70], [66, 100], [0, 100], [0, 82]], dir: [.92, .39] }, lueurs: [[73.8, 43.1, 1], [21.3, 99.3, .8]] }, piquet: { pluie: 1, brume: .5, feux: [[76.7, 40.5, 1]], lueurs: [[76.7, 41.1, 1.3], [12.8, 76.9, .8]] },
  chambre: { poussiere: 1, lueurs: [[54, 17.1, .6], [4.1, 22.1, .5]] }, bar: { poussiere: 1, lueurs: [[26.7, 22.6, .6], [54.2, 38.6, .8], [74.9, 50.6, .8], [28.4, 10, .5]] },
  syndicat: { poussiere: 1, lueurs: [[90.3, 23.5, .6], [39.7, 40.1, .7]] },
  gazette: { poussiere: 1, lueurs: [[64, 57, .7], [88, 59, .7], [69, 94, .8], [50, 25, .4]] },
  maison: { poussiere: 1, vapeurs: [[54.5, 40, 1]], lueurs: [[84, 61, 1.1], [52, 42, .8], [68, 25, .4], [4, 31, .5]] } };
let parts = [], tPrec = 0, vivActif = true;
function vivant(t) {
  requestAnimationFrame(vivant);
  if (!vivActif || document.hidden || t - tPrec < 33) return;
  const dt = Math.min(.1, (t - tPrec) / 1000); tPrec = t;
  const cv = $('#vivant'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
  g.clearRect(0, 0, W, H);
  const V = VIV[G ? G.lieu : 'quai'] || {};
  const nuit = 1 + 2.2 * (+($('#teinte').style.opacity) || 0);   // la nuit, les lampes comptent davantage
  for (const [x, y, f] of (sufJour() === '_jour' ? (V.feux || []).map(([x, y]) => [x, y + .6, 1.1]) : V.lueurs || [])) {   // de jour : plus de halos de réverbères, seul le braséro rougeoie
    const fl = .75 + .25 * Math.sin(t / 370 + x) * Math.sin(t / 913 + y);
    const r = H * .09 * f * (1 + (nuit - 1) * .4), gr = g.createRadialGradient(x / 100 * W, y / 100 * H, 0, x / 100 * W, y / 100 * H, r);
    gr.addColorStop(0, 'rgba(255,190,110,' + Math.min(.6, .16 * fl * f * nuit) + ')'); gr.addColorStop(1, 'rgba(255,190,110,0)');
    g.fillStyle = gr; g.fillRect(x / 100 * W - r, y / 100 * H - r, 2 * r, 2 * r);
  }
  if (V.eau) {   // l'eau du sas bouge : reflets qui glissent le long du mur (le décor ne doit pas être « un JPEG qu'on fait défiler »)
    const E = V.eau, [dx, dy] = E.dir;
    g.save(); g.beginPath(); E.poly.forEach(([x, y], k) => k ? g.lineTo(x / 100 * W, y / 100 * H) : g.moveTo(x / 100 * W, y / 100 * H)); g.closePath(); g.clip();
    const n = 40;
    g.lineWidth = 2; g.lineCap = 'round'; g.strokeStyle = 'rgba(150,190,200,' + (.07 + .03 * Math.sin(t / 900)).toFixed(3) + ')'; g.beginPath();
    for (let k = 0; k < n; k++) {   // un seul tracé pour tous les reflets (léger sur la puce Intel)
      const u = ((k * 0.6180339 + t / 26000 * (0.6 + (k % 5) * .15)) % 1), v = (k * 0.381966) % 1;
      const x = (u * 1.3 - .15) * W * .7, y = H * (.66 + v * .36), L = W * (.012 + (k % 4) * .006);
      g.moveTo(x - dx * L, y - dy * L); g.lineTo(x + dx * L, y + dy * L);
    }
    g.stroke();
    g.restore();
  }
  if (V.brume) {
    for (let k = 0; k < 3; k++) {
      const x = ((t / 90000 * (k + 1) + k * .37) % 1.4 - .2) * W, y = H * (.12 + k * .22);
      const r = W * .35, gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(190,195,200,' + (.07 * V.brume) + ')'); gr.addColorStop(1, 'rgba(190,195,200,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  }
  // étincelles du braséro et vapeur de la soupe : le décor respire
  for (const [x, y, k] of V.feux || []) {
    const cx = x / 100 * W, cy = y / 100 * H;
    for (let i = 0; i < 22; i++) {
      const ph = ((t / 1600 + i * .137) % 1), dx = Math.sin(i * 12.9 + t / 700) * 10 * ph * k;
      g.fillStyle = 'rgba(255,' + (150 + 80 * (1 - ph) | 0) + ',60,' + ((1 - ph) * .85).toFixed(2) + ')';
      g.fillRect(cx + dx + (i % 3 - 1) * 4, cy - ph * H * .12 * k, 3, 3);
    }
  }
  for (const [x, y, k] of V.vapeurs || []) {
    const cx = x / 100 * W, cy = y / 100 * H;
    for (let i = 0; i < 6; i++) {
      const ph = ((t / 3800 + i / 6) % 1), r = (4 + ph * 16) * k;
      const gr = g.createRadialGradient(cx + Math.sin(t / 900 + i) * 6 * ph, cy - ph * H * .07, 0, cx + Math.sin(t / 900 + i) * 6 * ph, cy - ph * H * .07, r);
      gr.addColorStop(0, 'rgba(235,230,220,' + (.16 * (1 - ph)).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(235,230,220,0)');
      g.fillStyle = gr; g.fillRect(cx - 40, cy - H * .1, 80, H * .11);
    }
  }
  if (V.pluie) {
    while (parts.length < 140) parts.push({ x: Math.random() * W, y: Math.random() * H, v: .8 + Math.random() * .6 });
    g.strokeStyle = 'rgba(200,210,225,.22)'; g.lineWidth = 1; g.beginPath();
    for (const p of parts) {
      p.y += H * 1.3 * dt * p.v; p.x -= H * .25 * dt * p.v;
      if (p.y > H) { p.y = -10; p.x = Math.random() * W * 1.2; }
      g.moveTo(p.x, p.y); g.lineTo(p.x + H * .006, p.y - H * .03);
    }
    g.stroke();
  } else if (V.poussiere) {
    while (parts.length < 40) parts.push({ x: Math.random() * W, y: Math.random() * H, v: Math.random() });
    g.fillStyle = 'rgba(255,230,190,.25)';
    for (const p of parts) { p.y += Math.sin(t / 2000 + p.v * 9) * .15; p.x += Math.cos(t / 3000 + p.v * 7) * .12; g.fillRect(p.x % W, p.y % H, 1.5, 1.5); }
  }
}

// ------------------------------------------------------------------ sons (générés)
let AC = null, sonActif = false, ambNoeuds = null;
function initSon() { if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
function bruit(sec) { const b = AC.createBuffer(1, AC.sampleRate * sec, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
function ambiance(type) {
  if (!sonActif || !AC) return;
  if (ambNoeuds) { for (const n of ambNoeuds) try { n.stop ? n.stop() : n.disconnect(); } catch (e) {} ambNoeuds = null; }
  const out = AC.createGain(); out.gain.value = .0; out.connect(AC.destination); out.gain.linearRampToValueAtTime(.5, AC.currentTime + 2);
  const src = AC.createBufferSource(); src.buffer = bruit(4); src.loop = true;
  const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = type === 'quai' ? 1800 : 500;
  const gb = AC.createGain(); gb.gain.value = type === 'quai' ? .09 : .04;
  src.connect(f); f.connect(gb); gb.connect(out); src.start();
  const os = [];
  for (const [fr, v] of [[55, .05], [82.4, .03], [110, .015]]) {
    const o = AC.createOscillator(); o.type = 'sine'; o.frequency.value = fr * (type === 'bar' ? 1.5 : 1);
    const g = AC.createGain(); g.gain.value = v; o.connect(g); g.connect(out); o.start(); os.push(o);
    const l = AC.createOscillator(); l.frequency.value = .05 + Math.random() * .1; const lg = AC.createGain(); lg.gain.value = v * .6; l.connect(lg); lg.connect(g.gain); l.start(); os.push(l);
  }
  ambNoeuds = [src, ...os, out];
  musique(type);
}
// musique générative : piano électrique feutré dans une réverbération, accords mineurs lents (façon jazz de port, la nuit)
let musiqueMinuteur = null, reverb = null;
function musique(type) {
  if (musiqueMinuteur) { clearTimeout(musiqueMinuteur); musiqueMinuteur = null; }
  if (!sonActif || !AC) return;
  if (!reverb) {
    reverb = AC.createConvolver(); const n = AC.sampleRate * 3.2, ir = AC.createBuffer(2, n, AC.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
    reverb.buffer = ir; const rg = AC.createGain(); rg.gain.value = .55; reverb.connect(rg); rg.connect(AC.destination);
  }
  const GRILLES = {   // accords (demi-tons au-dessus de ré 2), un par mesure
    quai: [[0, 3, 7, 10], [5, 8, 12, 15], [-2, 2, 5, 9], [3, 7, 10, 14]],
    bar: [[0, 3, 7, 10], [5, 9, 12, 15], [-2, 2, 5, 9], [7, 10, 14, 17], [3, 7, 10, 14], [-4, 0, 3, 7]],
    interieur: [[0, 3, 7, 10], [-2, 2, 5, 9], [-4, 0, 3, 7], [-5, -1, 2, 5]],
  };
  const grille = GRILLES[type] || GRILLES.quai, base = 73.42, densite = type === 'bar' ? .75 : type === 'quai' ? .45 : .35;
  let mesure = 0;
  const note = (demi, t, dur, vol) => {
    const f = base * Math.pow(2, demi / 12), o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), filt = AC.createBiquadFilter();
    o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 2.001;
    filt.type = 'lowpass'; filt.frequency.value = 1400;
    const g2 = AC.createGain(); g2.gain.value = .25; o2.connect(g2); g2.connect(g); o.connect(g); g.connect(filt);
    filt.connect(AC.destination); filt.connect(reverb);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.start(t); o2.start(t); o.stop(t + dur + .05); o2.stop(t + dur + .05);
  };
  const tour = () => {
    if (!sonActif) return;
    const t = AC.currentTime + .05, acc = grille[mesure++ % grille.length], temps = type === 'bar' ? 2.4 : 3.6;
    note(acc[0] - 12, t, temps * 1.6, .05);                                           // basse
    if (Math.random() < .8) acc.slice(1).forEach((d, k) => note(d + 12, t + .03 * k, temps * 1.3, .018));   // accord égrené
    for (let k = 0; k < 4; k++) if (Math.random() < densite * .5) {                     // mélodie clairsemée dans la gamme de l'accord
      const d = acc[Math.floor(Math.random() * 4)] + 24 + (Math.random() < .3 ? 2 : 0);
      note(d, t + temps * (k / 4) + Math.random() * .08, temps * .9, .022);
    }
    musiqueMinuteur = setTimeout(tour, temps * 1000);
  };
  musiqueMinuteur = setTimeout(tour, 1500);
}
function son(type) {
  if (!sonActif || !AC) return;
  const t = AC.currentTime;
  if (type === 'des') for (let k = 0; k < 3; k++) {
    const s = AC.createBufferSource(); s.buffer = bruit(.05); const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2500 + k * 700;
    const g = AC.createGain(); g.gain.setValueAtTime(.25, t + k * .08); g.gain.exponentialRampToValueAtTime(.001, t + k * .08 + .05);
    s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t + k * .08);
  }
  if (type === 'horloge') for (let k = 0; k < 3; k++) {   // cloche de port, trois coups graves
    const o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain();
    o.frequency.value = 196; o2.frequency.value = 196 * 2.76; o.connect(g); o2.connect(g); g.connect(AC.destination);
    g.gain.setValueAtTime(.0001, t + k * 1.1); g.gain.exponentialRampToValueAtTime(.18, t + k * 1.1 + .01); g.gain.exponentialRampToValueAtTime(.0001, t + k * 1.1 + 1.0);
    o.start(t + k * 1.1); o2.start(t + k * 1.1); o.stop(t + k * 1.1 + 1.05); o2.stop(t + k * 1.1 + 1.05);
  }
  if (type === 'pas') for (let k = 0; k < 4; k++) {
    const s = AC.createBufferSource(); s.buffer = bruit(.08); const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400;
    const g = AC.createGain(); g.gain.setValueAtTime(.3, t + k * .28); g.gain.exponentialRampToValueAtTime(.001, t + k * .28 + .08);
    s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t + k * .28);
  }
}
function basculeSon() { initSon(); sonActif = !sonActif; try { localStorage.setItem(CLE + '-son', sonActif ? '1' : '0'); } catch (e) {} if (sonActif) { AC.resume(); ambiance(LIEUX[G ? G.lieu : 'quai'].amb); } else { if (ambNoeuds) { for (const n of ambNoeuds) try { n.stop ? n.stop() : n.disconnect(); } catch (e) {} ambNoeuds = null; } if (musiqueMinuteur) { clearTimeout(musiqueMinuteur); musiqueMinuteur = null; } } }

// ------------------------------------------------------------------ titre et création du personnage
function titre() {
  const t = $('#titre'); t.hidden = false; $('#jeu').hidden = true;
  const s = charger();
  t.innerHTML = '<div id="titre-fond" class="affiche" style="background-image:url(' + img(typeof IMAGES !== 'undefined' && !IMAGES.titre ? 'quai' : 'titre') + ')"></div><canvas id="titre-pluie"></canvas><div class="titre-boite"><h1>ÉCLUSE N°3</h1><p class="accroche">Un policier sans mémoire. Un noyé dans un sas. Trois jours avant que la Compagnie ferme le dossier.</p>' +
    '<div class="bts col">' + (s && !s.fin ? '<button id="t-cont">Reprendre l\'enquête <small>(jour ' + s.j + ', ' + heure(s.h) + ')</small></button>' : '') +
    '<button id="t-neuf">Nouvelle enquête</button><button id="t-aide">Comment jouer</button><button id="t-test" class="discret">Mode test (mesure de fluidité)</button></div>' +
    '<p class="credits">Un jeu de rôle d\'enquête inspiré du système de Disco Elysium (ZA/UM) — histoire, personnages et lieux originaux. Décors et portraits : 3D Blender repeinte · corps MakeHuman (CC0) · textures Poly Haven (CC0) · polices Libre Baskerville, Oswald, Special Elite, Caveat (SIL OFL).</p></div>';
  pluieTitre();
  if ($('#t-cont')) $('#t-cont').onclick = () => { G = s; lance(); };
  $('#t-neuf').onclick = creation;
  $('#t-aide').onclick = aide;
  $('#t-test').onclick = modeTest;
}
function pluieTitre() {   // pluie fine sur l'écran titre (s'arrête quand on quitte le titre)
  const cv = $('#titre-pluie'); if (!cv || MODE_TEST) return;
  const g = cv.getContext('2d'), gouttes = Array.from({ length: 140 }, () => [Math.random(), Math.random(), .4 + Math.random() * .6]);
  const pas = () => {
    if (!document.body.contains(cv) || $('#titre').hidden) return;
    cv.width = innerWidth; cv.height = innerHeight; g.strokeStyle = 'rgba(190,205,230,.35)'; g.lineWidth = 1; g.beginPath();
    for (const d of gouttes) { d[1] = (d[1] + .012 * d[2]) % 1.05; const x = d[0] * cv.width, y = d[1] * cv.height; g.moveTo(x, y); g.lineTo(x - 3 * d[2], y + 14 * d[2]); }
    g.stroke(); requestAnimationFrame(pas);
  };
  pas();
}
function creation() {
  const t = $('#titre');
  let choix = 'penseur', attrs = Object.assign({}, ARCHETYPES.penseur.a), sig = ARCHETYPES.penseur.sig;
  const rend = () => {
    const tot = Object.values(attrs).reduce((a, b) => a + b, 0);
    let h = '<div id="titre-fond" style="background-image:url(' + img('chambre') + ')"></div><div class="titre-boite large"><h2>Qui étais-tu, avant ?</h2><p class="sous">Choisis ce qu\'il reste de toi. Chaque attribut fixe la valeur de départ de ses six compétences et leur plafond.</p><div class="archs">';
    const vign = (coul) => '<span class="arch-v" style="background-image:linear-gradient(' + coul + ',' + coul + '),url(' + img('p_heros') + ')"></span>';   // le même visage, sous une autre lumière
    for (const k in ARCHETYPES) { const dom = Object.keys(ARCHETYPES[k].a).reduce((x, y) => ARCHETYPES[k].a[y] > ARCHETYPES[k].a[x] ? y : x); h += '<button class="arch' + (choix === k ? ' choisi' : '') + '" data-a="' + k + '">' + vign(ATTRS[dom].coul) + '<b>' + esc(ARCHETYPES[k].nom) + '</b><small>' + esc(ARCHETYPES[k].desc) + '</small></button>'; }
    h += '<button class="arch' + (choix === 'perso' ? ' choisi' : '') + '" data-a="perso">' + vign(ATTRS.geste.coul) + '<b>Sur mesure</b><small>12 points à répartir, de 1 à 6.</small></button></div><div class="attrs-crea">';
    for (const a in ATTRS) h += '<div class="ac" style="--c:' + ATTRS[a].coul + '"><b>' + ATTRS[a].nom + '</b>' + (choix === 'perso' ? '<button data-m="' + a + '">−</button>' : '') + '<span>' + attrs[a] + '</span>' + (choix === 'perso' ? '<button data-p="' + a + '">+</button>' : '') + '<div class="mini-cartes">' + ORDRE[a].map(k => '<img src="' + img('c_' + k) + '" title="' + esc(COMP[k].nom + ' — ' + COMP[k].desc) + '" alt="">').join('') + '</div><small>' + ORDRE[a].map(k => COMP[k].nom).join(' · ') + '</small></div>';
    h += '</div><p class="sous">Total : ' + tot + ' / 12. Compétence fétiche (+1, plafond +1) : <select id="sig">' + Object.keys(COMP).map(k => '<option value="' + k + '"' + (k === sig ? ' selected' : '') + '>' + COMP[k].nom + '</option>').join('') + '</select></p>' +
      '<div class="bts"><button id="c-ret">Retour</button><button id="c-go"' + (tot > 12 || tot < 4 ? ' disabled' : '') + '>Ouvrir les yeux</button></div></div>';
    t.innerHTML = h;
    t.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { choix = b.dataset.a; if (ARCHETYPES[choix]) { attrs = Object.assign({}, ARCHETYPES[choix].a); sig = ARCHETYPES[choix].sig; } rend(); });
    t.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const a = b.dataset.p; if (attrs[a] < 6 && tot < 12) attrs[a]++; rend(); });
    t.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const a = b.dataset.m; if (attrs[a] > 1) attrs[a]--; rend(); });
    $('#sig').onchange = e => { sig = e.target.value; };
    $('#c-ret').onclick = titre;
    $('#c-go').onclick = () => { G = nouvellePartie(attrs, sig); G.pv = pvMax(); G.mo = moMax(); G.obj.aspirine = 2; lance(true); };
  };
  rend();
}
function lance(neuve) {
  $('#titre').hidden = true; $('#jeu').hidden = false;
  $('#fil').innerHTML = '';
  $('#moi').style.backgroundImage = 'url(' + img('p_heros') + ')';
  $('#iris-hud').style.backgroundImage = 'url(' + img('p_iris') + ')';
  for (const it of G.fil.slice(-80)) dessineLigne(it, false);
  ajusteScene(); dessineScene();
  try { if (localStorage.getItem(CLE + '-son') === '1') { basculeSon(); } } catch (e) {}
  if (neuve) { ajouteFil({ t: 'jour', txt: 'JOUR 1 — lundi' }); ajouteFil({ t: 'lieu', txt: LIEUX.chambre.nom, desc: LIEUX.chambre.desc }); ouvre('reveil'); }
  else { if (G.dial) { const p = persoDu(D[G.dial.id]); if (p) montrePortrait(p); } majChoix(); if (G.fin) termine(G.fin); }
  majHud();
}
function modeTest() {
  MODE_TEST = true; if (TK) TK.modeTest();
  G = nouvellePartie({ esprit: 4, ame: 3, chair: 3, geste: 2 }, 'deduction'); G.pv = pvMax(); G.mo = moMax(); G.f.iris = 1;
  lance(false); G.lieu = 'quai'; dessineScene();
  const m = modal('test');
  m.innerHTML = '<h2>Mode test</h2><p class="sous">Partie séparée, jamais enregistrée. Le banc mesure la fluidité de chaque lieu (5 s chacun) et envoie le résultat à Claude.</p><div class="bts col"><button id="bt-banc">Lancer le banc</button><button class="fermer">Jouer en mode test</button></div><pre id="bt-res"></pre>';
  m.querySelector('.fermer').onclick = ferme;
  $('#bt-banc').onclick = async () => {
    $('#bt-banc').disabled = true; $('#bt-res').textContent = 'Mesure en cours…';
    const sc = Object.keys(LIEUX).map(l => ({ nom: l, preparer: async () => { G.lieu = l; dessineScene(); } }));
    const r = TK ? await TK.banc(sc, 5000) : { res: 'trousse absente' };
    $('#bt-res').textContent = JSON.stringify(r.res, null, 1) + '\nEnregistré : ' + (r.enregistre ? 'oui' : 'non (' + (r.base || '?') + ')');
  };
}

// ------------------------------------------------------------------ démarrage
function demarre() {
  if (typeof Testkit !== 'undefined') {
    try { TK = Testkit({ jeu: 'ecluse3', canvas: () => $('#vivant'), capture: () => window.domCapture ? domCapture(document.body) : '', secours: true,
      etat: () => G ? { j: G.j, h: G.h, lieu: G.lieu, dial: G.dial, ind: Object.keys(G.ind), niv: G.niv, pv: G.pv, mo: G.mo, fin: G.fin, ecran: innerWidth + 'x' + innerHeight } : null }); } catch (e) { console.error(e); }
  }
  $('#b-fiche').onclick = () => G && !G.fin && fiche();
  $('#b-grenier').onclick = () => G && !G.fin && grenier();
  $('#b-carnet').onclick = () => G && carnet();
  $('#b-menu').onclick = () => G && menu();
  $('#b-zones').onclick = () => { montrerZones = !montrerZones; dessineScene(); };
  $('#b-iris').onclick = () => { if (G && !G.dial && !G.fin) ouvre('iris_conseil'); };
  $('#iris-hud').onclick = () => { if (G && !G.dial && !G.fin) ouvre('iris_conseil'); };
  addEventListener('resize', () => { if (G) ajusteScene(); });
  addEventListener('keydown', e => {
    if (!G || $('#jeu').hidden) return;
    if (e.key === 'Escape') { if (modalOuvert) ferme(); else menu(); return; }
    if (modalOuvert) return;
    if (e.key === 'Tab') { e.preventDefault(); montrerZones = !montrerZones; dessineScene(); return; }
    const k = e.key.toLowerCase();
    if (k === 'c') return fiche(); if (k === 't') return grenier(); if (k === 'j') return carnet();
    if (/^[1-9]$/.test(e.key)) { const b = document.querySelectorAll('#choix button.opt')[+e.key - 1]; if (b && !b.disabled) b.click(); }
  });
  addEventListener('pointerdown', () => { if (sonActif && AC && AC.state === 'suspended') AC.resume(); }, { passive: true });
  requestAnimationFrame(vivant);
  titre();
}
window.addEventListener('DOMContentLoaded', demarre);
// accès pour les robots de test
window.__jeu = { get G() { return G; }, set G(v) { G = v; }, ouvre, choisit, optionsDe, va, val, proba, lance, dessineScene, termine, avanceTemps, hasard, setTest: v => MODE_TEST = v };
