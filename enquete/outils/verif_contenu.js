// Vérifie le contenu d'Écluse n°3 sans navigateur : cibles des options, conditions, effets, compétences, indices.
// Usage : node outils/verif_contenu.js   (code 1 si une erreur)
const fs = require('fs'), path = require('path'), vm = require('vm');
const J = path.join(__dirname, '..', 'jeu');
const ctx = {}; vm.createContext(ctx);
for (const f of ['regles.js', 'contenu.js']) vm.runInContext(fs.readFileSync(path.join(J, f), 'utf8').replace(/^const /gm, 'var '), ctx);
const { D, COMP, INDICES, PENSEES, OBJETS, LIEUX, ORBES, PERSOS, CALQUES } = ctx;
const err = [], av = [];
const exprOk = (e, ou) => { try { new Function('f', 'i', 'h', 'j', 'c', 'o', 'pv', 'mo', 'r', 'G', 'return (' + e + ')'); } catch (x) { err.push(ou + ' : condition invalide « ' + e + ' »'); } };
const cible = (g, ou) => { if (!g) return err.push(ou + ' : option sans cible'); if (g === 'fin' || g[0] === '!') return; if (g[0] === '@') { if (!LIEUX[g.slice(1)]) err.push(ou + ' : lieu ' + g); return; } if (!D[g]) err.push(ou + ' : nœud absent ' + g); };
const fx = (x, ou) => { if (!x) return;
  for (const k of x.i || []) if (!INDICES[k]) err.push(ou + ' : indice inconnu ' + k);
  if (x.th && !PENSEES[x.th]) err.push(ou + ' : pensée inconnue ' + x.th);
  if (x.obj && !OBJETS[x.obj]) err.push(ou + ' : objet inconnu ' + x.obj);
  if (x.porte && !OBJETS[x.porte]) err.push(ou + ' : habit inconnu ' + x.porte); };
const atteint = new Set(['agonie_pv', 'agonie_mo', 'reveil', 'mort_pv', 'mort_mo', 'fin_delai', 'nuit_pension', 'nuit_peniche', 'reve_2', 'reve_3', 'iris_conseil', 'ev_affiche', 'ev_voiture', 'ev_vigiles']);
for (const [id, n] of Object.entries(D)) {
  if (!Array.isArray(n.t)) err.push(id + ' : t absent');
  for (const l of n.t) {
    const s = typeof l === 'object' ? (exprOk(l.si, id), l.l) : l;
    const q = s.slice(0, s.indexOf('|'));
    if (s.indexOf('|') < 0) err.push(id + ' : ligne sans « | » : ' + s.slice(0, 40));
    const qui = q[0] === '?' ? q.slice(1).split(':')[0] : q;
    if (!COMP[qui] && !PERSOS[qui]) err.push(id + ' : locuteur inconnu ' + qui);
  }
  fx(n.fx, id);
  if (!n.o && !(n.fx && n.fx.fin)) av.push(id + ' : pas d\'option (sera « Continuer »)');
  (n.o || []).forEach((o, k) => {
    const ou = id + '#' + k; exprOk(o.si, ou); fx(o.fx, ou);
    if (o.chk) { if (!COMP[o.chk.c]) err.push(ou + ' : compétence ' + o.chk.c); cible(o.chk.ok, ou + ' ok'); cible(o.chk.ko, ou + ' ko'); atteint.add(o.chk.ok); atteint.add(o.chk.ko); for (const m of o.chk.mod || []) exprOk(m[0], ou); }
    else { cible(o.go, ou); atteint.add(o.go); }
  });
}
for (const [l, L] of Object.entries(LIEUX)) for (const z of L.zones) { exprOk(z.si, l + '/' + z.id); if (z.go) { cible(z.go, l + '/' + z.id); atteint.add(z.go); } if (z.sortie && !LIEUX[z.sortie]) err.push(l + '/' + z.id + ' : sortie ' + z.sortie); }
for (const [l, os] of Object.entries(ORBES)) for (const o of os) { if (!COMP[o.c]) err.push('orbe ' + l + ' ' + o.c); cible(o.go, 'orbe ' + l); atteint.add(o.go); }
for (const id in D) if (!atteint.has(id)) av.push('nœud jamais atteint : ' + id);
for (const [l, cs] of Object.entries(CALQUES || {})) for (const c of cs) { if (!LIEUX[l]) err.push('calque : lieu ' + l); else if (c.zone && !LIEUX[l].zones.find(z => z.id === c.zone)) err.push('calque ' + l + ' : zone ' + c.zone); if (c.si) exprOk(c.si, 'calque ' + l); }
console.log(Object.keys(D).length + ' nœuds, ' + Object.keys(INDICES).length + ' indices, ' + Object.keys(PENSEES).length + ' pensées');
for (const a of av) console.log('  avertissement : ' + a);
for (const e of err) console.log('  ERREUR : ' + e);
console.log(err.length ? err.length + ' erreur(s)' : 'contenu OK');
process.exit(err.length ? 1 : 0);
