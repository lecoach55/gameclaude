'use strict';
/* =========================================================
   SEDES PETRI — scènes d'événements « enluminées » (v19)
   Panneaux gothiques comme les portraits : fond d'or poinçonné sous arcature, modelé des drapés,
   personnages (papes, évêques, rois, moines, foule), décors de pierre. Pas de hasard de jeu :
   les variations (couleurs, sens) viennent d'une graine à part (mulberry), la partie n'en dépend pas.
   Les scènes non redessinées passent par sceneSVG0 (art.js) et reçoivent seulement le cadre doré.
   ========================================================= */
const SCN_INK = '#1d140c';
const SCN_PAL = { verm: '#b2352a', lapis: '#2d4f8f', vert: '#3f7a5c', ocre: '#b98a34', rose: '#a8566a', viol: '#5b3a6e', brun: '#6b4a2e', blanc: '#ece5d2', noir: '#2c2622', gris: '#77736a', pourpre: '#7a1f3a' };
const SCN_SKIN = ['#e9c6a2', '#dfb58e', '#d4a57c', '#ecd0b2', '#c99670'];

function sceneSVG(k, seed) {
 const NEW = SCENES_ENL[k];
 if (!NEW) return scnCadre(sceneSVG0(k, seed));
 const id = 'se' + (++_uid), sd = seed === undefined ? 0 : seed >>> 0, rng = mulberry(sd * 2654435761 + 17), R = () => rng(), P = a => a[Math.floor(R() * a.length)];
 const ctx = scnCtx(id, R, P);
 let body = NEW(ctx, sd);
 const flip = sd % 2 === 1 && !NEW.fixe;
 if (flip) body = `<g transform="translate(600 0) scale(-1 1)">${body}</g>`;
 return `<svg viewBox="0 0 600 200" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">${ctx.defs()}${body}${ctx.finition()}</svg>`;
}
/* Cadre doré + vignettage ajoutés aux anciennes scènes (cohérence avec les nouvelles). */
function scnCadre(svg) {
 const id = 'sf' + (++_uid);
 return svg.replace(/<\/svg>$/, `<defs><radialGradient id="${id}" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1a0c04" stop-opacity=".5"/></radialGradient></defs><rect width="600" height="200" fill="url(#${id})"/>${scnBord()}</svg>`);
}
function scnBord() {
 return `<rect x="2" y="2" width="596" height="196" fill="none" stroke="#c9a04a" stroke-width="4"/><rect x="6" y="6" width="588" height="188" fill="none" stroke="${SCN_INK}" stroke-width="1" opacity=".55"/>`;
}

function scnCtx(id, R, P) {
 const f = v => (+v).toFixed(1);
 const C = { id, R, P, f, ink: SCN_INK };
 /* --- dégradés communs --- */
 C.defs = () => `<defs>
<linearGradient id="${id}o" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#f6dc8e"/><stop offset=".35" stop-color="#dcae4a"/><stop offset=".75" stop-color="#b8862c"/><stop offset="1" stop-color="#8a6020"/></linearGradient>
<linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#1a0a02" stop-opacity=".18"/><stop offset="1" stop-color="#1a0a02" stop-opacity=".5"/></linearGradient>
<radialGradient id="${id}h" cx=".38" cy=".35" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#3a1a08" stop-opacity=".35"/></radialGradient>
<linearGradient id="${id}k" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#1a0a02" stop-opacity=".35"/></linearGradient>
<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sky1 || '#3e5f86'}"/><stop offset=".7" stop-color="${C.sky2 || '#d9c08a'}"/><stop offset="1" stop-color="${C.sky3 || '#e8d2a0'}"/></linearGradient>
<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sol1 || '#8a7448'}"/><stop offset="1" stop-color="${C.sol2 || '#4a3a22'}"/></linearGradient>
<radialGradient id="${id}v" cx=".5" cy=".45" r=".75"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1a0c04" stop-opacity=".55"/></radialGradient>
<radialGradient id="${id}l" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff1b8" stop-opacity=".9"/><stop offset=".4" stop-color="#f4c050" stop-opacity=".5"/><stop offset="1" stop-color="#f4a030" stop-opacity="0"/></radialGradient>
<linearGradient id="${id}fl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff2a8"/><stop offset=".35" stop-color="#f6b13a"/><stop offset=".75" stop-color="#d2501e"/><stop offset="1" stop-color="#8a1e0e" stop-opacity="0"/></linearGradient>
</defs>`;
 C.finition = () => `<rect width="600" height="200" fill="url(#${id}v)"/>${scnBord()}`;
 /* --- fonds --- */
 C.ciel = (c1, c2, c3) => { C.sky1 = c1; C.sky2 = c2; C.sky3 = c3 || c2; return `<rect width="600" height="200" fill="url(#${id}s)"/>`; };
 C.nuages = (n, op) => [...Array(n)].map((_, i) => { const x = 40 + R() * 520, y = 18 + R() * 50, w = 40 + R() * 60; return `<path d="M${f(x)} ${f(y)}q${f(w * .2)} -12 ${f(w * .45)} -4q${f(w * .25)} -10 ${f(w * .5)} 2q${f(w * .2)} 2 ${f(w * .1)} 8H${f(x - w * .15)}q-8 -4 ${f(w * .15)} -6Z" fill="#fff8e6" opacity="${op || .55}"/>`; }).join('');
 C.oiseaux = (n) => `<g fill="none" stroke="#2a1a0c" stroke-width="1.3" opacity=".7">${[...Array(n)].map(() => { const x = 60 + R() * 480, y = 20 + R() * 50, w = 4 + R() * 4; return `<path d="M${f(x)} ${f(y)}q${f(w)} -${f(w)} ${f(w * 2)} 0q${f(w)} -${f(w)} ${f(w * 2)} 0"/>`; }).join('')}</g>`;
 /* fond d'or poinçonné (panneau gothique) */
 C.or = () => {
  let s = `<rect width="600" height="200" fill="url(#${id}o)"/><g stroke="#fff3c4" stroke-width=".5" opacity=".14">`;
  for (let i = -8; i < 30; i++) s += `<path d="M${i * 24} 200L${i * 24 + 110} 0"/>`;
  return s + `</g>`;
 };
 /* arcature : n arcs brisés trilobés, écoinçons d'azur semés d'or */
 C.arcature = (n, haut, bas, coul) => {
  const w = 600 / n, a = haut || 10, b = bas || 64; coul = coul || '#1f3566';
  let p = `M0 0H600V${b}`, arcs = '', dots = '';
  for (let i = n - 1; i >= 0; i--) {
   const x0 = i * w + 5, x1 = (i + 1) * w - 5, m = (x0 + x1) / 2;
   p += `L${f(x1)} ${b}Q${f(x1)} ${f(a + 14)} ${f(m)} ${a}Q${f(x0)} ${f(a + 14)} ${f(x0)} ${b}`;
   arcs += `<path d="M${f(x0)} ${b}Q${f(x0)} ${f(a + 14)} ${f(m)} ${a}Q${f(x1)} ${f(a + 14)} ${f(x1)} ${b}" fill="none" stroke="#f3d98a" stroke-width="2.2"/><path d="M${f(x0 + 5)} ${b}Q${f(x0 + 5)} ${f(a + 18)} ${f(m)} ${a + 6}Q${f(x1 - 5)} ${f(a + 18)} ${f(x1 - 5)} ${b}" fill="none" stroke="#7a5418" stroke-width=".8" opacity=".7"/>`;
   for (let t = 0.08; t < 0.95; t += 0.06) { const q = t < .5 ? t * 2 : (1 - t) * 2, xx = x0 + (x1 - x0) * t, yy = b - (b - a - 6) * Math.sqrt(q) + 6; dots += `<circle cx="${f(xx)}" cy="${f(yy)}" r=".9"/>`; }
  }
  p += `L0 ${b}Z`;
  let ros = '';
  for (let i = 0; i <= n; i++) { const x = i * 600 / n; ros += `<circle cx="${f(x)}" cy="${f(b * .45)}" r="5" fill="#d9b04a" stroke="#6b4a10" stroke-width=".8"/><circle cx="${f(x)}" cy="${f(b * .45)}" r="1.8" fill="${GU}"/>`; }
  let semis = ''; for (let i = 0; i < 26; i++) { const x = R() * 600, y = 3 + R() * (a + 8); semis += `<path d="M${f(x)} ${f(y - 2)}l.8 1.6 1.6 .4 -1.6 .4 -.8 1.6 -.8 -1.6 -1.6 -.4 1.6 -.4Z" fill="#e8c35a" opacity=".8"/>`; }
  const cols = [...Array(n + 1)].map((_, i) => { const x = Math.min(595, Math.max(5, i * 600 / n)); return `<rect x="${f(x - 3)}" y="${b}" width="6" height="${200 - b}" fill="#d0a748" stroke="#6b4a10" stroke-width=".7"/><rect x="${f(x - 6)}" y="${b - 3}" width="12" height="6" fill="#e6c26a" stroke="#6b4a10" stroke-width=".7"/>`; }).join('');
  return `<path d="${p}" fill="${coul}" stroke="#6b4a10" stroke-width="1"/>${semis}<g fill="#7a5418" opacity=".6">${dots}</g>${arcs}${ros}${cols}`;
 };
 C.sol = (y, c1, c2) => { C.sol1 = c1; C.sol2 = c2; return `<path d="M0 ${y}Q150 ${y - 6} 300 ${y - 2}T600 ${y - 4}V200H0Z" fill="url(#${id}g)"/>`; };
 C.dallage = (y, c1, c2) => { let s = `<rect x="0" y="${y}" width="600" height="${200 - y}" fill="${c1}"/>`; for (let i = -12; i <= 24; i++) s += `<path d="M${300 + i * 34} 200L${300 + i * 12} ${y}" stroke="${c2}" stroke-width="1" opacity=".6"/>`; for (let j = 0; j < 4; j++) { const yy = y + (200 - y) * (j * j + 1) / 18; s += `<path d="M0 ${f(yy)}H600" stroke="${c2}" stroke-width="1" opacity=".5"/>`; } return s + `<rect x="0" y="${y}" width="600" height="6" fill="#000" opacity=".18"/>`; };
 C.collines = (y, c1, c2) => `<path d="M0 ${y}C80 ${y - 28} 170 ${y - 8} 250 ${y - 22}C340 ${y - 40} 430 ${y - 6} 520 ${y - 26}C560 ${y - 32} 590 ${y - 22} 600 ${y - 18}V200H0Z" fill="${c1}"/><path d="M0 ${y + 18}C120 ${y} 220 ${y + 14} 330 ${y + 4}C430 ${y - 4} 520 ${y + 12} 600 ${y + 6}V200H0Z" fill="${c2}"/>`;
 C.arbre = (x, y, s, t) => t === 'cypres'
  ? `<path d="M${f(x)} ${f(y)}C${f(x - 7 * s)} ${f(y - 20 * s)} ${f(x - 5 * s)} ${f(y - 46 * s)} ${f(x)} ${f(y - 58 * s)}C${f(x + 5 * s)} ${f(y - 46 * s)} ${f(x + 7 * s)} ${f(y - 20 * s)} ${f(x)} ${f(y)}Z" fill="#2f4630" stroke="${SCN_INK}" stroke-width=".8"/><path d="M${f(x)} ${f(y - 4)}C${f(x - 4 * s)} ${f(y - 22 * s)} ${f(x - 3 * s)} ${f(y - 44 * s)} ${f(x)} ${f(y - 54 * s)}" fill="none" stroke="#6a8a5a" stroke-width="${f(1.4 * s)}" opacity=".6"/>`
  : `<path d="M${f(x)} ${f(y)}V${f(y - 16 * s)}" stroke="#4a3220" stroke-width="${f(3 * s)}"/><ellipse cx="${f(x)}" cy="${f(y - 26 * s)}" rx="${f(14 * s)}" ry="${f(13 * s)}" fill="#4a6a38" stroke="${SCN_INK}" stroke-width=".8"/><ellipse cx="${f(x - 4 * s)}" cy="${f(y - 30 * s)}" rx="${f(7 * s)}" ry="${f(6 * s)}" fill="#7a9a5a" opacity=".55"/>`;
 /* --- architecture --- */
 C.maison = (x, y, w, h, o) => {
  o = o || {}; const pierre = o.c || P(['#d8c49a', '#cdb48a', '#e0cfa8', '#c8a88a', '#d6bfa0']), toit = o.toit || P(['#9a4a2e', '#8a3e28', '#a85a34', '#6a5a52']);
  let s = `<path d="M${x} ${y}V${y - h}H${x + w}V${y}Z" fill="${pierre}" stroke="${SCN_INK}" stroke-width="1.2"/><path d="M${x} ${y}V${y - h}H${x + w}V${y}Z" fill="url(#${id}k)"/>`;
  if (o.colombage) s += `<path d="M${x} ${y - h * .5}H${x + w}M${x + w * .33} ${y - h}V${y}M${x + w * .66} ${y - h}V${y}M${x} ${y - h}L${x + w * .33} ${y - h * .5}M${x + w} ${y - h}L${x + w * .66} ${y - h * .5}" stroke="#4a2e1a" stroke-width="2.2"/>`;
  s += `<path d="M${x - 4} ${y - h}L${x + w / 2} ${y - h - w * .55}L${x + w + 4} ${y - h}Z" fill="${toit}" stroke="${SCN_INK}" stroke-width="1.2"/><path d="M${x + w / 2} ${y - h - w * .55}L${x + w + 4} ${y - h}H${x + w / 2}Z" fill="#000" opacity=".2"/>`;
  const nf = Math.max(1, Math.floor(w / 18));
  for (let i = 0; i < nf; i++) { const fx = x + (i + .5) * w / nf - 3; s += `<path d="M${f(fx)} ${y - h * .4}V${y - h * .7}Q${f(fx + 3)} ${f(y - h * .78)} ${f(fx + 6)} ${y - h * .7}V${y - h * .4}Z" fill="${o.nuit ? '#f2c96a' : '#3a2a1c'}" stroke="${SCN_INK}" stroke-width=".6"/>`; }
  if (o.porte) s += `<path d="M${x + w / 2 - 5} ${y}V${y - 13}Q${x + w / 2} ${y - 19} ${x + w / 2 + 5} ${y - 13}V${y}Z" fill="#4a2e1a" stroke="${SCN_INK}" stroke-width=".8"/>`;
  return s;
 };
 C.tour = (x, y, w, h, o) => {
  o = o || {}; const pierre = o.c || '#cdb88e';
  let s = `<path d="M${x} ${y}V${y - h}H${x + w}V${y}Z" fill="${pierre}" stroke="${SCN_INK}" stroke-width="1.2"/><path d="M${x} ${y}V${y - h}H${x + w}V${y}Z" fill="url(#${id}k)"/>`;
  const nm = Math.max(2, Math.round(w / 9)); for (let i = 0; i < nm; i++) if (i % 2 === 0) s += `<rect x="${f(x + i * w / nm)}" y="${y - h - 7}" width="${f(w / nm)}" height="7" fill="${pierre}" stroke="${SCN_INK}" stroke-width="1"/>`;
  s += `<path d="M${x + w / 2 - 3} ${y - h * .55}V${y - h * .72}Q${x + w / 2} ${y - h * .78} ${x + w / 2 + 3} ${y - h * .72}V${y - h * .55}Z" fill="${o.nuit ? '#f2c96a' : '#2a1c10'}"/>`;
  for (let j = 1; j < 5; j++) s += `<path d="M${x} ${f(y - h * j / 5)}H${x + w}" stroke="#7a6040" stroke-width=".5" opacity=".5"/>`;
  if (o.flamme) s += `<path d="M${x + w / 2} ${y - h - 7}V${y - h - 30}" stroke="${SCN_INK}" stroke-width="1.6"/><path d="M${x + w / 2} ${y - h - 30}H${x + w / 2 + 20}L${x + w / 2 + 14} ${y - h - 25}L${x + w / 2 + 20} ${y - h - 20}H${x + w / 2}Z" fill="${o.flamme}" stroke="${SCN_INK}" stroke-width=".7"/>`;
  return s;
 };
 C.eglise = (x, y, s) => {
  const p = '#ddcaa0';
  let g = `<g transform="translate(${x} ${y}) scale(${s})">`;
  g += `<path d="M-70 0V-70H70V0Z" fill="${p}" stroke="${SCN_INK}" stroke-width="1.4"/><path d="M-70 0V-70H70V0Z" fill="url(#${id}k)"/>`;
  g += `<path d="M-74 -70L0 -112L74 -70Z" fill="#cdb88e" stroke="${SCN_INK}" stroke-width="1.4"/><path d="M0 -112L74 -70H0Z" fill="#000" opacity=".15"/>`;
  g += `<circle cx="0" cy="-82" r="14" fill="#2d4f8f" stroke="${SCN_INK}" stroke-width="1.4"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<path d="M0 -82L${f(Math.cos(i * .785) * 14)} ${f(-82 + Math.sin(i * .785) * 14)}" stroke="#d9b04a" stroke-width="1.2"/>`).join('')}<circle cx="0" cy="-82" r="4" fill="${GU}" stroke="#d9b04a"/>`;
  g += `<path d="M-16 0V-36Q0 -58 16 -36V0Z" fill="#4a2e1a" stroke="${SCN_INK}" stroke-width="1.4"/><path d="M-22 0V-38Q0 -66 22 -38V0" fill="none" stroke="#a8925c" stroke-width="3"/>`;
  g += `<path d="M-56 -14V-44Q-48 -54 -40 -44V-14ZM40 -14V-44Q48 -54 56 -44V-14Z" fill="#2a3a5a" stroke="${SCN_INK}"/>`;
  g += `<path d="M78 0V-120H104V0Z" fill="${p}" stroke="${SCN_INK}" stroke-width="1.4"/><path d="M78 0V-120H104V0Z" fill="url(#${id}k)"/><path d="M74 -120L91 -160L108 -120Z" fill="#8a3e28" stroke="${SCN_INK}" stroke-width="1.4"/><path d="M85 -96V-110Q91 -116 97 -110V-96Z" fill="#2a1c10"/><path d="M91 -160V-174M86 -168H96" stroke="${OR}" stroke-width="2.4"/>`;
  return g + `</g>`;
 };
 C.flammes = (x, y, w, h) => { let s = ''; const n = Math.max(3, Math.round(w / 14)); for (let i = 0; i < n; i++) { const fx = x + i * w / n + R() * 4, fh = h * (.55 + R() * .5); s += `<path d="M${f(fx)} ${y}C${f(fx - 6)} ${f(y - fh * .4)} ${f(fx + 8)} ${f(y - fh * .6)} ${f(fx + 4)} ${f(y - fh)}C${f(fx + 16)} ${f(y - fh * .6)} ${f(fx + 20)} ${f(y - fh * .3)} ${f(fx + w / n + 4)} ${y}Z" fill="url(#${id}fl)"/>`; } return `<ellipse cx="${f(x + w / 2)}" cy="${f(y - h * .4)}" rx="${f(w * .8)}" ry="${f(h * .8)}" fill="url(#${id}l)" opacity=".6"/>` + s; };
 C.fumee = (x, y, h, c) => `<path d="M${x} ${y}C${x - 20} ${y - h * .3} ${x + 30} ${y - h * .5} ${x + 6} ${y - h * .7}C${x - 16} ${y - h * .85} ${x + 30} ${y - h} ${x + 50} ${y - h * 1.05}" stroke="${c || '#3a3430'}" stroke-width="${f(h * .32)}" fill="none" stroke-linecap="round" opacity=".45"/>`;
 C.nimbe = (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${id}o)" stroke="#7a5418" stroke-width=".9"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * .78)}" fill="none" stroke="#7a5418" stroke-width=".7" stroke-dasharray="1 1.6" opacity=".8"/>`;
 /* --- personnages : pieds en (x, y), hauteur h, regard d = 1 (droite) ou -1 --- */
 C.perso = (x, y, h, o) => scnPerso(C, x, y, h, o || {});
 C.foule = (x0, x1, y, h, n, opts) => { let s = ''; for (let i = 0; i < n; i++) { const t = n === 1 ? .5 : i / (n - 1), x = x0 + (x1 - x0) * t + (R() - .5) * 8, hh = h * (.9 + R() * .18); s += C.perso(x, y + (i % 2) * 3, hh, Object.assign({ c: P([SCN_PAL.brun, SCN_PAL.gris, SCN_PAL.ocre, SCN_PAL.vert, SCN_PAL.rose, SCN_PAL.lapis, SCN_PAL.verm, '#5a5048']), hd: P(['nu', 'nu', 'capuche', 'voile', 'bonnet', 'nu']), d: R() < .5 ? 1 : -1, pose: P(['bas', 'bas', 'prie', 'tient']) }, typeof opts === 'function' ? opts(i, R) : opts)); } return s; };
 /* cavalier sur cheval caparaçonné : sabots en (x, y), échelle sc ; o.housse, o.bord, o.it, o.galop */
 C.cheval = (x, y, sc, o) => {
  o = o || {}; const d = o.d || 1, robe = o.robe || P(['#5a3a24', '#3a2a1e', '#8a6a4a', '#d8d0c0']), hs = o.housse || GU, bd = o.bord || OR;
  const jambe = (x0, a) => `<path d="M${x0} -40L${f(x0 + a * .5)} -20L${f(x0 + a)} -2" stroke="${robe}" stroke-width="5.5" stroke-linecap="round" fill="none"/><path d="M${x0} -40L${f(x0 + a * .5)} -20L${f(x0 + a)} -2" stroke="${SCN_INK}" stroke-width=".7" fill="none" opacity=".6"/><path d="M${f(x0 + a - 3)} 0H${f(x0 + a + 4)}" stroke="#1d140c" stroke-width="3"/>`;
  const g = o.galop ? [[-30, -14], [-22, -6], [28, 16], [38, 22]] : [[-30, -4], [-22, 4], [30, 6], [38, -2]];
  let s = `<ellipse cx="0" cy="0" rx="52" ry="4" fill="#000" opacity=".25"/>` + g.map(([a, b]) => jambe(a, b)).join('');
  s += `<path d="M-42 -56C-58 -48 -60 -26 -52 -14C-50 -30 -46 -44 -38 -50Z" fill="${shade(robe, -.25)}" stroke="${SCN_INK}" stroke-width=".8"/>`;
  s += `<path d="M30 -58L48 -88Q52 -94 58 -92L74 -76Q76 -70 70 -70L58 -76L48 -48Z" fill="${robe}" stroke="${SCN_INK}" stroke-width="1.1"/><path d="M30 -58L48 -88Q52 -94 58 -92L74 -76Q76 -70 70 -70L58 -76L48 -48Z" fill="url(#${id}h)"/><path d="M50 -90L52 -98L56 -92Z" fill="${robe}" stroke="${SCN_INK}" stroke-width=".7"/><circle cx="60" cy="-84" r="1.1" fill="#111"/>`;
  s += `<path d="M-42 -58C-46 -42 -34 -36 -10 -38H30C44 -40 48 -54 40 -62C20 -70 -22 -70 -42 -58Z" fill="${robe}" stroke="${SCN_INK}" stroke-width="1.1"/>`;
  s += scnPerso(C, 0, -40, 70, { c: o.c || '#8a8a86', m: hs, orfroi: bd, hd: o.hd || 'heaume', pose: 'tient', it: o.it || 'lance', fanion: o.fanion || hs, fanion2: o.fanion2 || bd, d: 1, barbe: o.barbe });
  s += `<path d="M-10 -58L-12 -30L-4 -26" stroke="#6a6a66" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  // housse (caparaçon) festonnée, avec un blason simplifié
  const house = `M-46 -62C-30 -72 30 -72 44 -64L56 -56L52 -22L44 -28L36 -20L28 -28L20 -20L12 -28L4 -20L-4 -28L-12 -20L-20 -28L-28 -20L-36 -28L-44 -20L-50 -28Z`;
  s += `<path d="${house}" fill="${hs}" stroke="${SCN_INK}" stroke-width="1.1"/><path d="${house}" fill="url(#${id}f)"/><path d="M-50 -28L-44 -20L-36 -28L-28 -20L-20 -28L-12 -20L-4 -28L4 -20L12 -28L20 -20L28 -28L36 -20L44 -28L52 -22" stroke="${bd}" stroke-width="2.4" fill="none"/>`;
  s += `<path d="M-20 -58H-4V-44Q-12 -36 -20 -44Z" fill="${bd}" stroke="${SCN_INK}" stroke-width=".7"/><path d="M50 -84L66 -72" stroke="${hs}" stroke-width="4"/>`;
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(sc * d)} ${f(sc)})">${s}</g>`;
 };
 return C;
}

function scnPerso(C, x, y, h, o) {
 const { f, R, P, id } = C, ink = SCN_INK;
 const u = h / 100, d = o.d || 1, c = o.c || SCN_PAL.brun, skin = o.peau || P(SCN_SKIN), cheveux = o.cheveux || P(['#2a1a10', '#4a3020', '#6b4a2a', '#8a6236', '#b8b2a8']);
 const kneel = o.pose === 'genou', dy = kneel ? 24 : 0, dc = shade(c, -.28);
 let s = `<ellipse cx="0" cy="0" rx="22" ry="3.2" fill="#000" opacity=".28"/>`;
 // robe (et genou si agenouillé)
 const robe = kneel ? `M-9 -50C-16 -46 -18 -30 -20 -12L-21 0H26Q28 -8 18 -13L13 -28C12 -42 11 -48 9 -50Q0 -54 -9 -50Z`
  : `M-9 -74C-16 -70 -18 -50 -20 -20L-24 0Q0 4 24 0L20 -20C18 -50 16 -70 9 -74Q0 -78 -9 -74Z`;
 s += `<path d="${robe}" fill="${c}" stroke="${ink}" stroke-width="1.2"/><path d="${robe}" fill="url(#${id}f)"/>`;
 s += kneel ? `<path d="M-12 -30Q-14 -14 -16 0M-2 -40Q-3 -20 -4 0M6 -16Q14 -12 22 -6" stroke="#000" stroke-opacity=".3" stroke-width="1.1" fill="none"/>`
  : `<path d="M-12 -44Q-14 -22 -16 0M-3 -52Q-4 -26 -6 1M7 -46Q9 -22 12 0" stroke="#000" stroke-opacity=".3" stroke-width="1.2" fill="none"/><path d="M-8 -62Q-10 -32 -11 0" stroke="#fff" stroke-opacity=".2" stroke-width="1" fill="none"/>`;
 if (o.ourle) s += kneel ? `<path d="M-21 0H26" stroke="${o.ourle}" stroke-width="2.6"/>` : `<path d="M-24 0Q0 4 24 0" stroke="${o.ourle}" stroke-width="3" fill="none"/>`;
 if (o.ceinture) s += `<path d="M-14 ${-46 + dy}Q0 ${-43 + dy} 14 ${-46 + dy}" stroke="${o.ceinture}" stroke-width="2" fill="none"/>`;
 // manteau / chape (deux pans, bord d'orfroi)
 if (o.m) {
  const top = -74 + dy, bot = kneel ? -2 : -3;
  const pans = `M-10 ${top}Q-26 ${top + 30} -25 ${bot}L-9 ${bot - 3}Q-6 ${top + 30} -2 ${top + 4}ZM10 ${top}Q26 ${top + 30} 25 ${bot}L9 ${bot - 3}Q6 ${top + 30} 2 ${top + 4}Z`;
  s += `<path d="${pans}" fill="${o.m}" stroke="${ink}" stroke-width="1.1"/><path d="${pans}" fill="url(#${id}f)"/>`;
  if (o.orfroi !== false) s += `<path d="M-2 ${top + 4}Q-6 ${top + 30} -9 ${bot - 3}M2 ${top + 4}Q6 ${top + 30} 9 ${bot - 3}" stroke="${o.orfroi || OR}" stroke-width="2.6" fill="none"/>`;
  if (o.hermine) s += `<path d="M-12 ${top + 2}Q0 ${top + 9} 12 ${top + 2}L10 ${top - 3}Q0 ${top + 2} -10 ${top - 3}Z" fill="#f4f0e6" stroke="${ink}" stroke-width=".6"/>${[-6, 0, 6].map(k => `<path d="M${k} ${top + 1}l.8 2 -.8 1.4 -.8 -1.4z" fill="#111"/>`).join('')}`;
 }
 // tête et bras (décalés vers le bas si à genoux)
 let t = '';
 const hy = -86;
 // bras
 const pose = o.pose || 'bas';
 const manche = shade(o.m && pose !== 'prie' ? o.m : c, -.12);
 let main = null;
 if (pose === 'prie' || pose === 'genou') { t += `<path d="M-6 -70Q-4 -56 4 -54L8 -58Q2 -62 1 -70Z" fill="${manche}" stroke="${ink}" stroke-width=".9"/><path d="M5 -55L9 -66L11 -56Z" fill="${skin}" stroke="${shade(skin, -.4)}" stroke-width=".6"/>`; }
 else if (pose === 'leve') { t += `<path d="M5 -72Q14 -80 15 -96L20 -95Q20 -76 9 -66Z" fill="${manche}" stroke="${ink}" stroke-width=".9"/><path d="M15 -96Q14 -103 17 -105Q20 -104 20 -98Z" fill="${skin}" stroke="${shade(skin, -.4)}" stroke-width=".6"/>`; main = [17.5, -104]; }
 else if (pose === 'tient') { t += `<path d="M2 -72Q8 -60 14 -54L17 -58Q12 -64 8 -72Z" fill="${manche}" stroke="${ink}" stroke-width=".9"/><circle cx="16" cy="-56" r="2.4" fill="${skin}" stroke="${shade(skin, -.4)}" stroke-width=".6"/>`; main = [16, -56]; }
 else if (pose === 'offre') { t += `<path d="M2 -70Q10 -64 20 -66L20 -61Q10 -58 0 -62Z" fill="${manche}" stroke="${ink}" stroke-width=".9"/><circle cx="21.5" cy="-63.5" r="2.6" fill="${skin}" stroke="${shade(skin, -.4)}" stroke-width=".6"/>`; main = [22, -64]; }
 else { t += `<path d="M6 -70Q11 -56 10 -44L6 -44Q6 -56 2 -68Z" fill="${manche}" stroke="${ink}" stroke-width=".8"/>`; }
 // objet tenu
 const it = o.it;
 if (it && main) {
  const [mx, my] = main;
  if (it === 'crosse') t += `<path d="M${mx} ${-dy}V${my - 44}" stroke="${OR}" stroke-width="2.2"/><path d="M${mx} ${my - 44}Q${mx} ${my - 56} ${mx + 7} ${my - 54}Q${mx + 11} ${my - 49} ${mx + 5} ${my - 46}" stroke="${OR}" stroke-width="2.4" fill="none"/>`;
  else if (it === 'croix') t += `<path d="M${mx} ${-dy}V${my - 50}M${mx - 6} ${my - 42}H${mx + 6}" stroke="${OR}" stroke-width="2.4"/>`;
  else if (it === 'lance') t += `<path d="M${mx} ${-dy}V${my - 62}" stroke="#5a3a1e" stroke-width="2"/><path d="M${mx - 2} ${my - 62}L${mx} ${my - 72}L${mx + 2} ${my - 62}Z" fill="#cfcac0" stroke="${ink}" stroke-width=".5"/><path d="M${mx} ${my - 60}H${mx + 16}L${mx + 10} ${my - 55}L${mx + 16} ${my - 50}H${mx}Z" fill="${o.fanion || GU}" stroke="${ink}" stroke-width=".6"/>`;
  else if (it === 'banniere') t += `<path d="M${mx} ${-dy}V${my - 64}M${mx - 2} ${my - 62}H${mx + 26}" stroke="#5a3a1e" stroke-width="2"/><path d="M${mx} ${my - 62}H${mx + 24}V${my - 30}L${mx + 18} ${my - 36}L${mx + 12} ${my - 30}L${mx + 6} ${my - 36}L${mx} ${my - 30}Z" fill="${o.fanion || GU}" stroke="${ink}" stroke-width=".9"/><path d="M${mx} ${my - 62}H${mx + 24}V${my - 30}L${mx + 18} ${my - 36}L${mx + 12} ${my - 30}L${mx + 6} ${my - 36}L${mx} ${my - 30}Z" fill="url(#${id}f)"/><path d="M${mx + 12} ${my - 56}V${my - 40}M${mx + 6} ${my - 50}H${mx + 18}" stroke="${o.fanion2 || OR}" stroke-width="2.4"/>`;
  else if (it === 'livre') t += `<path d="M${mx - 3} ${my - 4}L${mx + 9} ${my - 7}L${mx + 10} ${my + 5}L${mx - 2} ${my + 7}Z" fill="${GU}" stroke="${ink}" stroke-width=".8"/><path d="M${mx} ${my - 3}L${mx + 7} ${my - 5}" stroke="${OR}" stroke-width="1"/>`;
  else if (it === 'epee') t += `<path d="M${mx} ${my}L${mx + 2} ${my - 46}" stroke="#d8d4c8" stroke-width="2.6"/><path d="M${mx - 5} ${my - 2}L${mx + 6} ${my - 3}" stroke="${OR}" stroke-width="2.4"/>`;
  else if (it === 'torche') t += `<path d="M${mx} ${my + 4}L${mx + 2} ${my - 16}" stroke="#4a2e1a" stroke-width="2.4"/><ellipse cx="${mx + 2}" cy="${my - 22}" rx="14" ry="14" fill="url(#${id}l)"/><path d="M${mx - 2} ${my - 16}Q${mx} ${my - 30} ${mx + 3} ${my - 34}Q${mx + 8} ${my - 24} ${mx + 6} ${my - 16}Z" fill="url(#${id}fl)"/>`;
  else if (it === 'bulle') t += `<path d="M${mx - 2} ${my - 6}H${mx + 14}V${my + 14}H${mx - 2}Z" fill="#efe2bf" stroke="${ink}" stroke-width=".8"/>${[0, 1, 2, 3].map(k => `<path d="M${mx + 1} ${my - 2 + k * 4}H${mx + 11}" stroke="#7a5a30" stroke-width=".7"/>`).join('')}<path d="M${mx + 6} ${my + 14}V${my + 20}" stroke="${GU}" stroke-width="1"/><circle cx="${mx + 6}" cy="${my + 22}" r="3" fill="#a3171c" stroke="${ink}" stroke-width=".5"/>`;
  else if (it === 'cierge') t += `<rect x="${mx - 1.4}" y="${my - 18}" width="2.8" height="18" fill="#f3ead2" stroke="${ink}" stroke-width=".5"/><ellipse cx="${mx}" cy="${my - 24}" rx="7" ry="8" fill="url(#${id}l)"/><path d="M${mx} ${my - 19}Q${mx - 2} ${my - 23} ${mx} ${my - 27}Q${mx + 2} ${my - 23} ${mx} ${my - 19}Z" fill="#ffd86a"/>`;
  else if (it === 'couronne') t += `<path d="M${mx - 7} ${my - 2}V${my - 9}L${mx - 3.5} ${my - 6}L${mx} ${my - 11}L${mx + 3.5} ${my - 6}L${mx + 7} ${my - 9}V${my - 2}Z" fill="${OR}" stroke="#6b4a10" stroke-width=".7"/>`;
  else if (it === 'bourse') t += `<path d="M${mx - 5} ${my + 2}Q${mx - 7} ${my + 14} ${mx} ${my + 14}Q${mx + 7} ${my + 14} ${mx + 5} ${my + 2}Q${mx} ${my - 1} ${mx - 5} ${my + 2}Z" fill="#7a5a30" stroke="${ink}" stroke-width=".7"/>`;
  else if (it === 'seau') t += `<path d="M${mx - 5} ${my + 2}H${mx + 5}L${mx + 4} ${my + 12}H${mx - 4}Z" fill="#6b4a2e" stroke="${ink}" stroke-width=".7"/><path d="M${mx - 5} ${my + 2}Q${mx} ${my - 4} ${mx + 5} ${my + 2}" stroke="${ink}" stroke-width=".6" fill="none"/>`;
  else if (it === 'baton') t += `<path d="M${mx} ${-dy}V${my - 16}" stroke="#5a3a1e" stroke-width="2.2"/>`;
 }
 // cou, cheveux, tête
 t += `<path d="M-3 -79H4V-73H-3Z" fill="${shade(skin, -.2)}"/>`;
 if (o.nimbe) t += C.nimbe(0, hy, 12);
 const hd = o.hd || 'nu';
 if (hd === 'nu' || hd === 'calotte' || hd === 'couronne' || hd === 'galero') t += `<path d="M-7 -90Q-8 -97 0 -97Q7 -97 7 -92L4 -91Q1 -94 -3 -92L-4 -80Q-8 -82 -7 -90Z" fill="${cheveux}" stroke="${ink}" stroke-width=".5"/>`;
 t += `<ellipse cx="0.5" cy="${hy}" rx="6.2" ry="7.6" fill="${skin}" stroke="${shade(skin, -.5)}" stroke-width=".7"/><ellipse cx="0.5" cy="${hy}" rx="6.2" ry="7.6" fill="url(#${id}h)"/>`;
 // visage de trois quarts vers la droite : œil, sourcil, nez, bouche, oreille
 t += `<path d="M5.6 ${hy - 2}L8 ${hy + 2.4}L5.8 ${hy + 3}" fill="${skin}" stroke="${shade(skin, -.45)}" stroke-width=".7"/><circle cx="3.4" cy="${hy - 1.4}" r=".85" fill="#1d140c"/><path d="M1.6 ${hy - 3.4}Q3.6 ${hy - 4.4} 5.4 ${hy - 3.2}" stroke="${shade(cheveux, -.1)}" stroke-width=".8" fill="none"/><path d="M3 ${hy + 4.6}H5.4" stroke="#6a2a20" stroke-width=".8"/><ellipse cx="-3.2" cy="${hy}" rx="1.3" ry="2" fill="${shade(skin, -.12)}" stroke="${shade(skin, -.45)}" stroke-width=".5"/>`;
 if (o.barbe) t += `<path d="M-4 ${hy + 1}Q-3 ${hy + 10} 2 ${hy + 11}Q7 ${hy + 10} 6.6 ${hy + 4}Q4 ${hy + 6} 1 ${hy + 4.5}Z" fill="${o.barbe === true ? cheveux : o.barbe}" stroke="${ink}" stroke-width=".4"/>`;
 // coiffes
 if (hd === 'mitre') t += `<path d="M-6 -91L-5.5 -107L0 -101L5.5 -109L7 -91Z" fill="#f4efe2" stroke="#7a5418" stroke-width=".9"/><path d="M0.5 -91V-104M-6 -93H7" stroke="${OR}" stroke-width="2"/><path d="M-5 -91L-7 -80M-3 -91L-5 -80" stroke="${OR}" stroke-width="1.3"/>`;
 else if (hd === 'tiare') t += `<path d="M-6 -91C-7 -104 -3 -111 0.5 -112C4 -111 8 -104 7 -91Z" fill="#f6f1e2" stroke="#7a5418" stroke-width=".9"/><path d="M-6 -93H7M-5.5 -99Q0.5 -97 6.4 -99M-4 -105Q0.5 -103 5 -105" stroke="${OR}" stroke-width="1.8" fill="none"/><path d="M0.5 -112V-117M-1.5 -115H2.5" stroke="${OR}" stroke-width="1.3"/>`;
 else if (hd === 'couronne') t += `<path d="M-6.4 -91V-99L-3.4 -95.5L0.5 -101L4.4 -95.5L7.4 -99V-91Z" fill="${OR}" stroke="#6b4a10" stroke-width=".8"/><circle cx="0.5" cy="-93.5" r="1.1" fill="${GU}"/>`;
 else if (hd === 'capuche') { const hc = o.hc || c; t += `<path d="M-8.5 -78C-11 -96 -3 -101 2 -100C8 -99 10 -92 8.4 -86L6 -88C6 -93 3 -95 0 -95C-4 -95 -5 -89 -4.5 -80Z" fill="${hc}" stroke="${ink}" stroke-width=".9"/><path d="M-8.5 -78C-11 -96 -3 -101 2 -100" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="1.2"/>`; }
 else if (hd === 'voile') { const vc = o.vc || P(['#ece5d2', '#2d4f8f', '#ece5d2', '#6b5a7a']); t += `<path d="M-9 -76C-11 -96 -2 -101 3 -99C8 -98 9.5 -92 8.6 -88L6 -90C5 -94 2 -95 -1 -94C-5 -93 -5.5 -86 -4.5 -76Z" fill="${vc}" stroke="${ink}" stroke-width=".8"/><path d="M-4.5 -80Q1 -76 6 -80" stroke="#ece5d2" stroke-width="2.2" fill="none"/>`; }
 else if (hd === 'heaume') t += `<path d="M-7.6 -88Q-8 -99 0.5 -99.5Q9 -99 8.6 -88Z" fill="#9a9a96" stroke="${ink}" stroke-width=".9"/><path d="M-10 -88H11" stroke="#6a6a66" stroke-width="2.2"/><path d="M-6 -96Q-2 -99 3 -98" stroke="#fff" stroke-opacity=".5" stroke-width="1" fill="none"/>`;
 else if (hd === 'bonnet') t += `<path d="M-7 -90Q-6 -99 1 -99Q9 -98 8 -90Z" fill="${o.bc || P(['#8a2a22', '#3a5a3a', '#5a4a3a', '#2d4f8f'])}" stroke="${ink}" stroke-width=".8"/>`;
 else if (hd === 'calotte') t += `<path d="M-5 -92Q0.5 -97 6 -92Z" fill="${o.cc || '#a3171c'}" stroke="${ink}" stroke-width=".6"/>`;
 else if (hd === 'galero') t += `<ellipse cx="0.5" cy="-92" rx="12" ry="2.6" fill="#b51d24" stroke="#4a0a0a" stroke-width=".8"/><path d="M-6 -92Q0.5 -101 7 -92Z" fill="#b51d24" stroke="#4a0a0a" stroke-width=".8"/><path d="M-10 -91Q-12 -82 -10 -74M11 -91Q13 -82 11 -74" stroke="#b51d24" stroke-width=".8" fill="none"/>`;
 else if (hd === 'tonsure') t += `<path d="M-7 -88Q-8 -94 -4 -95L-3 -92Q-5 -90 -4.6 -84Z" fill="${cheveux}"/>`;
 else if (hd === 'turban') t += `<ellipse cx="0.5" cy="-93" rx="8.6" ry="5.4" fill="#f0ebe0" stroke="${ink}" stroke-width=".8"/><path d="M-7 -93Q0 -89 8 -96" stroke="#bdb5a0" stroke-width="1" fill="none"/>`;
 s += kneel ? `<g transform="translate(0 ${dy})">${t}</g>` : t;
 return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(u * d)} ${f(u)})">${s}</g>`;
}

/* ---------- Les scènes redessinées ---------- */
const SCENES_ENL = {
 /* Couronnement : l'archevêque (ou le pape) pose la couronne sur un roi agenouillé, sous l'arcature d'or */
 crown(C) {
  let s = C.or() + C.dallage(150, '#8a6a4a', '#5a4030') + C.arcature(3, 10, 62);
  s += `<path d="M230 152V140H372V152Z" fill="#6a2a22" stroke="${C.ink}"/><path d="M240 140V132H362V140Z" fill="#7a3a2a" stroke="${C.ink}"/>`;
  s += C.perso(130, 172, 96, { c: SCN_PAL.gris, hd: 'heaume', pose: 'tient', it: 'banniere', fanion: GU, fanion2: OR, d: 1, barbe: true });
  s += C.perso(180, 176, 100, { c: SCN_PAL.vert, m: SCN_PAL.verm, hd: 'nu', pose: 'tient', it: 'epee', d: 1, barbe: true });
  s += C.perso(286, 152, 104, { c: '#5b2a6e', m: SCN_PAL.verm, hermine: true, orfroi: OR, hd: 'nu', pose: 'genou', d: 1, barbe: C.P([true, false]) });
  s += C.perso(340, 140, 112, { c: SCN_PAL.blanc, m: '#c9a13a', orfroi: GU, hd: 'mitre', pose: 'offre', it: 'couronne', d: -1, barbe: '#c8c2b8', cheveux: '#c8c2b8' });
  s += C.perso(400, 176, 98, { c: SCN_PAL.blanc, hd: 'tonsure', pose: 'tient', it: 'croix', d: -1 });
  s += C.perso(450, 178, 96, { c: SCN_PAL.lapis, m: SCN_PAL.ocre, hd: 'voile', vc: '#ece5d2', pose: 'prie', d: -1 });
  s += C.perso(500, 176, 100, { c: SCN_PAL.verm, hd: 'nu', pose: 'tient', it: 'lance', fanion: AZ, d: -1, barbe: true });
  return s;
 },
 /* Mariage : l'évêque unit deux princes sous le portail */
 wedding(C) {
  let s = C.or() + C.dallage(156, '#7a5a3e', '#4a3424') + C.arcature(3, 10, 62);
  s += C.perso(80, 180, 92, { c: SCN_PAL.vert, hd: 'bonnet', pose: 'prie', d: 1 }) + C.perso(130, 178, 98, { c: SCN_PAL.ocre, m: SCN_PAL.lapis, hd: 'nu', pose: 'bas', d: 1, barbe: true });
  s += C.perso(250, 176, 110, { c: SCN_PAL.lapis, m: SCN_PAL.verm, hermine: true, hd: 'couronne', pose: 'offre', d: 1, barbe: C.P([true, false]) });
  s += C.perso(300, 168, 118, { c: SCN_PAL.blanc, m: '#c9a13a', orfroi: GU, hd: 'mitre', pose: 'leve', d: 1, cheveux: '#b8b2a8' });
  s += C.perso(352, 176, 106, { c: SCN_PAL.verm, m: '#f2ead6', orfroi: OR, hd: 'voile', vc: '#f4efe4', pose: 'offre', d: -1, peau: '#ecd0b2' });
  s += C.perso(470, 178, 98, { c: SCN_PAL.rose, hd: 'voile', vc: '#ece5d2', pose: 'prie', d: -1 }) + C.perso(520, 180, 94, { c: SCN_PAL.brun, m: SCN_PAL.vert, hd: 'nu', pose: 'bas', d: -1, barbe: true });
  return s;
 },
 /* Évêque devant sa cathédrale, chanoines d'un côté, homme d'armes du roi de l'autre */
 bishop(C) {
  let s = C.ciel('#4a6a90', '#e4cf9c') + C.nuages(3) + C.collines(150, '#7a8a5c', '#5e6e44') + C.eglise(300, 168, .95);
  s += C.maison(60, 170, 46, 50, {}) + C.arbre(130, 170, 1, 'cypres') + C.tour(470, 170, 40, 80, {});
  s += C.sol(168, '#9a8458', '#5a4628');
  s += C.perso(150, 186, 92, { c: SCN_PAL.blanc, m: SCN_PAL.noir, orfroi: false, hd: 'tonsure', pose: 'prie', d: 1 }) + C.perso(196, 188, 94, { c: SCN_PAL.blanc, hd: 'tonsure', pose: 'tient', it: 'livre', d: 1 });
  s += C.perso(268, 190, 114, { c: SCN_PAL.blanc, m: '#7a2a6a', orfroi: OR, hd: 'mitre', pose: 'tient', it: 'crosse', d: 1, cheveux: '#8a8278' });
  s += C.perso(392, 188, 104, { c: SCN_PAL.lapis, hd: 'heaume', pose: 'tient', it: 'lance', fanion: OR, d: -1, barbe: true });
  s += C.perso(440, 190, 100, { c: SCN_PAL.verm, m: SCN_PAL.ocre, hd: 'bonnet', bc: '#2a2a2a', pose: 'offre', it: 'bulle', d: -1, barbe: true });
  return s;
 },
 /* Savants : un maître en chaire, des étudiants, livres et verrière */
 book(C) {
  let s = `<rect width="600" height="200" fill="#5a4636"/>`;
  for (let i = 0; i < 4; i++) { const x = 40 + i * 150; s += `<path d="M${x} 150V58Q${x + 35} 14 ${x + 70} 58V150Z" fill="#cdb88e" stroke="${C.ink}" stroke-width="1.4"/><path d="M${x + 12} 140V62Q${x + 35} 30 ${x + 58} 62V140Z" fill="#2d4f8f" stroke="${C.ink}"/>${[0, 1, 2].map(j => `<path d="M${x + 12} ${80 + j * 22}H${x + 58}" stroke="#6b4a10" stroke-width="1.6"/>`).join('')}<path d="M${x + 35} 140V44" stroke="#6b4a10" stroke-width="1.6"/>${[[20, 70, GU], [46, 92, OR], [24, 114, VE], [50, 128, GU], [36, 56, OR]].map(([dx, dy, c]) => `<rect x="${x + dx}" y="${dy}" width="8" height="10" fill="${c}" opacity=".85"/>`).join('')}<path d="M${x + 12} 140V62Q${x + 35} 30 ${x + 58} 62V140Z" fill="#fff6c8" opacity=".12"/>`; }
  s += C.dallage(150, '#6a4e36', '#3a2a1c');
  s += `<path d="M250 168V112H296V168Z" fill="#6b4a2e" stroke="${C.ink}" stroke-width="1.4"/><path d="M244 112L302 104V114L244 120Z" fill="#8a6a42" stroke="${C.ink}" stroke-width="1.2"/><path d="M252 108Q262 100 272 108Q282 100 292 108" fill="#efe2bf" stroke="${C.ink}"/><path d="M250 168V112H296V168Z" fill="url(#${C.id}k)"/>`;
  s += C.perso(284, 120, 92, { c: SCN_PAL.noir, m: SCN_PAL.verm, orfroi: '#e9dcc0', hd: 'bonnet', bc: '#a3171c', pose: 'leve', d: -1, barbe: '#b8b2a8', cheveux: '#b8b2a8' });
  s += `<rect x="352" y="140" width="46" height="34" fill="#6b4a2e" stroke="${C.ink}"/><rect x="352" y="140" width="46" height="34" fill="url(#${C.id}k)"/>${[0, 1, 2, 3, 4].map(i => `<rect x="${356 + i * 8}" y="${124 + (i % 2) * 3}" width="7" height="${16 - (i % 2) * 3}" fill="${[GU, AZ, '#6b4a2e', VE, OR][i]}" stroke="${C.ink}" stroke-width=".6"/>`).join('')}`;
  s += C.foule(110, 210, 186, 76, 3, (i) => ({ hd: 'capuche', c: [SCN_PAL.brun, SCN_PAL.gris, SCN_PAL.lapis][i], d: 1, pose: i === 1 ? 'tient' : 'prie', it: 'livre' }));
  s += C.foule(410, 520, 188, 78, 3, (i) => ({ hd: i ? 'capuche' : 'tonsure', c: [SCN_PAL.blanc, SCN_PAL.noir, SCN_PAL.vert][i], d: -1, pose: 'tient', it: 'livre' }));
  s += `<ellipse cx="380" cy="130" rx="30" ry="22" fill="url(#${C.id}l)" opacity=".5"/>`;
  return s;
 },
 /* La bulle : le pape en majesté remet une bulle scellée à un envoyé agenouillé ; un scribe écrit */
 scroll(C) {
  let s = C.or() + C.dallage(150, '#7a2a22', '#4a1610') + C.arcature(3, 10, 62);
  s += `<path d="M262 160V96H338V160Z" fill="#6a2a22" stroke="${C.ink}" stroke-width="1.4"/><path d="M256 96Q300 62 344 96" fill="none" stroke="${OR}" stroke-width="4"/><path d="M250 168V158H350V168Z" fill="#8a6a42" stroke="${C.ink}"/><path d="M262 160V96H338V160Z" fill="url(#${C.id}k)"/>`;
  s += C.perso(300, 160, 100, { c: SCN_PAL.blanc, m: SCN_PAL.verm, orfroi: OR, hd: 'tiare', pose: 'offre', it: 'bulle', d: -1, cheveux: '#c8c2b8' });
  s += C.perso(232, 182, 98, { c: SCN_PAL.ocre, m: SCN_PAL.lapis, hd: 'nu', pose: 'genou', d: 1, barbe: true });
  s += C.perso(392, 184, 98, { c: SCN_PAL.verm, hd: 'galero', pose: 'prie', d: -1 }) + C.perso(150, 184, 96, { c: SCN_PAL.verm, hd: 'galero', pose: 'tient', it: 'livre', d: 1 });
  s += `<path d="M450 182V150H508V182Z" fill="#6b4a2e" stroke="${C.ink}"/><path d="M446 150L512 144V152L446 156Z" fill="#8a6a42" stroke="${C.ink}"/><path d="M462 150L488 146L490 150L464 154Z" fill="#efe2bf"/>`;
  s += C.perso(520, 186, 88, { c: SCN_PAL.noir, hd: 'tonsure', pose: 'offre', d: -1 });
  s += `<path d="M486 136L480 150" stroke="#f4efe2" stroke-width="1.4"/>`;
  return s;
 },
 /* Prédicateur : sur un tertre, croix levée ; la foule écoute, certains à genoux */
 people(C) {
  let s = C.ciel('#566e8a', '#e8c890') + C.nuages(4) + C.oiseaux(4) + C.collines(140, '#8a8a5c', '#6a6c44');
  s += C.maison(20, 160, 48, 40, { colombage: true }) + C.maison(470, 160, 52, 46, {}) + C.tour(530, 160, 34, 78, {}) + C.arbre(90, 158, .9, 'cypres') + C.arbre(440, 160, .8);
  s += C.sol(158, '#a08a5a', '#5a4628');
  s += `<path d="M220 176Q300 132 380 176Z" fill="#8a7448" stroke="${C.ink}" stroke-width="1"/>`;
  s += C.perso(300, 156, 112, { c: '#7a6a52', hd: 'nu', pose: 'leve', d: C.P([1, -1]), barbe: '#6b5a48', cheveux: '#5a4a38', ceinture: '#d8c49a' });
  s += `<path d="M318 156V58M308 74H328" stroke="#4a2e1a" stroke-width="3.2"/>`;
  s += C.foule(60, 200, 190, 82, 5, (i) => ({ d: 1, pose: i % 2 ? 'genou' : C.P(['prie', 'bas']) }));
  s += C.foule(400, 560, 192, 84, 5, (i) => ({ d: -1, pose: i === 1 ? 'genou' : C.P(['prie', 'bas', 'leve']) }));
  return s;
 },
 /* Procession : croix, bannières, cardinaux, le pape sous le dais, pèlerins */
 procession(C) {
  let s = C.ciel('#4e6c92', '#ead2a0') + C.nuages(3) + C.collines(132, '#8a8a62', '#6a6a48');
  s += `<path d="M0 150V104H600V150Z" fill="#cdb88e" stroke="${C.ink}" stroke-width="1.2"/><path d="M0 150V104H600V150Z" fill="url(#${C.id}k)" opacity=".5"/>${[...Array(30)].map((_, i) => i % 2 ? '' : `<rect x="${i * 20}" y="96" width="20" height="8" fill="#cdb88e" stroke="${C.ink}" stroke-width=".8"/>`).join('')}`;
  s += C.tour(90, 150, 38, 84, {}) + C.tour(470, 150, 38, 90, { flamme: GU }) + C.eglise(300, 150, .55);
  s += C.sol(160, '#a68e5e', '#5a4628');
  s += C.perso(60, 186, 90, { c: SCN_PAL.blanc, hd: 'tonsure', pose: 'tient', it: 'croix', d: 1 });
  s += C.perso(110, 188, 92, { c: SCN_PAL.noir, hd: 'capuche', pose: 'tient', it: 'banniere', fanion: '#f2d680', fanion2: GU, d: 1 });
  s += C.perso(160, 186, 92, { c: SCN_PAL.verm, hd: 'galero', pose: 'prie', d: 1 }) + C.perso(205, 188, 92, { c: SCN_PAL.verm, hd: 'galero', pose: 'tient', it: 'livre', d: 1 });
  // dais porté
  s += `<path d="M246 188V96M354 188V96" stroke="#6b4a2e" stroke-width="3"/><path d="M240 96H360L354 84H246Z" fill="${GU}" stroke="${C.ink}"/><path d="M240 96H360V104L350 98L340 104L330 98L320 104L310 98L300 104L290 98L280 104L270 98L260 104L250 98L240 104Z" fill="${OR}" stroke="${C.ink}" stroke-width=".6"/>`;
  s += C.perso(300, 190, 102, { c: SCN_PAL.blanc, m: SCN_PAL.verm, orfroi: OR, hd: 'tiare', pose: 'leve', d: 1, cheveux: '#c8c2b8' });
  s += C.perso(390, 188, 90, { c: SCN_PAL.blanc, m: '#c9a13a', hd: 'mitre', pose: 'tient', it: 'crosse', d: 1 });
  s += C.perso(440, 190, 88, { c: SCN_PAL.brun, hd: 'capuche', pose: 'tient', it: 'cierge', d: 1 }) + C.perso(486, 188, 86, { c: SCN_PAL.lapis, hd: 'voile', pose: 'tient', it: 'cierge', d: 1 }) + C.perso(530, 190, 88, { c: SCN_PAL.gris, hd: 'bonnet', pose: 'tient', it: 'baton', d: 1 });
  return s;
 },
 /* Conclave : cardinaux dans leurs stalles, l'urne sur l'autel, fumée par la lucarne */
 conclave(C) {
  let s = C.or() + C.dallage(148, '#6a5a4a', '#3a2e22') + C.arcature(4, 10, 58, '#4a1414');
  s += `<path d="M478 58V20Q500 -4 522 20V58Z" fill="#7a9ab4" stroke="#f3d98a" stroke-width="2.2"/><path d="M500 58V8M478 34H522" stroke="#4a1414" stroke-width="2"/>`;
  s += `<path d="M498 58C490 40 512 30 500 14C494 6 506 -2 512 -6" stroke="#f8f6ee" stroke-width="14" stroke-linecap="round" fill="none" opacity=".85"/>`;
  s += `<path d="M262 170V140H338V170Z" fill="#e9dcc0" stroke="${C.ink}" stroke-width="1.2"/><path d="M262 140H338" stroke="${OR}" stroke-width="3"/><path d="M292 140V124Q300 116 308 124V140Z" fill="${OR}" stroke="#6b4a10"/><path d="M300 116V108M296 112H304" stroke="${OR}" stroke-width="1.6"/>`;
  const card = (x, d, p) => C.perso(x, 176, 96, { c: SCN_PAL.verm, m: '#a3171c', orfroi: '#f4efe2', hd: C.P(['galero', 'calotte', 'calotte']), pose: p, it: 'livre', d, cheveux: C.P(['#b8b2a8', '#e8e4dc', '#4a3020', '#8a7a68']) });
  s += [60, 120, 180, 232].map((x, i) => card(x, 1, ['prie', 'tient', 'bas', 'prie'][i])).join('') + [368, 420, 480, 540].map((x, i) => card(x, -1, ['prie', 'bas', 'tient', 'prie'][i])).join('');
  return s;
 },
 /* Concile : le pape en majesté, évêques mitrés de part et d'autre */
 mitres(C) {
  let s = C.or() + C.dallage(150, '#5a4a3a', '#33281c') + C.arcature(5, 10, 54);
  s += `<path d="M270 150V100H330V150Z" fill="#6a2a22" stroke="${C.ink}" stroke-width="1.4"/><path d="M264 100Q300 70 336 100" fill="none" stroke="${OR}" stroke-width="4"/><path d="M250 158V148H350V158Z" fill="#8a6a42" stroke="${C.ink}"/>`;
  s += C.perso(300, 150, 96, { c: SCN_PAL.blanc, m: SCN_PAL.verm, orfroi: OR, hd: 'tiare', pose: 'leve', d: 1, cheveux: '#c8c2b8' });
  const ev = (x, y, d, h) => C.perso(x, y, h, { c: SCN_PAL.blanc, m: C.P(['#c9a13a', '#7a2a6a', '#2d4f8f', '#a3171c', '#3f7a5c']), orfroi: OR, hd: 'mitre', pose: C.P(['prie', 'tient', 'bas']), it: C.P(['crosse', 'livre']), d, cheveux: C.P(['#b8b2a8', '#4a3020', '#e8e4dc']), barbe: C.P([false, false, true]) });
  s += [40, 90, 140, 190].map(x => ev(x, 164, 1, 78)).join('') + [410, 460, 510, 560].map(x => ev(x, 164, -1, 78)).join('');
  s += [65, 120, 175, 228].map(x => ev(x, 194, 1, 86)).join('') + [372, 428, 484, 540].map(x => ev(x, 194, -1, 86)).join('');
  return s;
 },
 /* Abbaye : cloître à arcades, moines, clocher, cyprès */
 monastery(C) {
  let s = C.ciel('#5a7898', '#ecd8a8') + C.nuages(3) + C.oiseaux(3) + C.collines(118, '#7a8a5c', '#5e6e44');
  s += `<path d="M60 120V70H420V120Z" fill="#d8c49a" stroke="${C.ink}" stroke-width="1.2"/><path d="M54 70L240 42L426 70Z" fill="#8a3e28" stroke="${C.ink}" stroke-width="1.2"/><path d="M240 42L426 70H240Z" fill="#000" opacity=".15"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<path d="M${84 + i * 42} 108V88Q${90 + i * 42} 80 ${96 + i * 42} 88V108Z" fill="#2a3a5a" stroke="${C.ink}" stroke-width=".7"/>`).join('')}`;
  s += C.tour(440, 130, 44, 104, {}) + `<path d="M436 26L462 -8L488 26Z" fill="#8a3e28" stroke="${C.ink}" stroke-width="1.2"/><path d="M462 -8V-20" stroke="${OR}" stroke-width="2"/>`;
  s += C.arbre(520, 150, 1.3, 'cypres') + C.arbre(560, 152, 1.1, 'cypres') + C.arbre(30, 140, 1);
  s += `<path d="M0 132H600V200H0Z" fill="#5a6a3a"/><path d="M0 132H600V200H0Z" fill="url(#${C.id}g)" opacity=".4"/>`;
  s += `<path d="M0 124H420V136H0Z" fill="#cdb88e" stroke="${C.ink}"/>`;
  for (let i = 0; i < 8; i++) { const x = 10 + i * 52; s += `<path d="M${x} 136V198H${x + 8}V136Z" fill="#e0cfa8" stroke="${C.ink}"/><path d="M${x + 8} 136Q${x + 30} 108 ${x + 52} 136" fill="none" stroke="#cdb88e" stroke-width="5"/><path d="M${x - 2} 136H${x + 10}" stroke="${C.ink}" stroke-width="3"/>`; }
  s += `<path d="M0 194H600V200H0Z" fill="#8a7a5a"/>`;
  s += C.perso(120, 194, 92, { c: SCN_PAL.noir, hd: 'capuche', pose: 'tient', it: 'livre', d: 1, ceinture: '#d8c49a' }) + C.perso(176, 196, 94, { c: SCN_PAL.noir, hd: 'tonsure', pose: 'prie', d: 1 });
  s += C.perso(300, 194, 98, { c: SCN_PAL.blanc, m: SCN_PAL.noir, orfroi: false, hd: 'tonsure', pose: 'tient', it: 'crosse', d: -1, cheveux: '#b8b2a8', barbe: '#b8b2a8' });
  s += C.perso(372, 196, 92, { c: '#7a6a52', hd: 'capuche', pose: 'tient', it: 'seau', d: -1 }) + C.perso(470, 196, 90, { c: SCN_PAL.noir, hd: 'capuche', pose: 'prie', d: -1 });
  return s;
 },
 /* Peste : ville en deuil, linceuls, le prêtre porte le viatique, une femme se lamente */
 plague(C) {
  let s = C.ciel('#3e4038', '#9a9070', '#a89a78') + C.oiseaux(6) + C.collines(130, '#5a5a44', '#4a4a36');
  s += C.maison(20, 160, 56, 60, { colombage: true, c: '#b8a888' }) + C.maison(80, 160, 44, 76, { c: '#a89878' }) + C.tour(130, 160, 30, 96, { c: '#a89878' });
  s += C.maison(440, 160, 50, 64, { c: '#a89878', colombage: true }) + C.maison(494, 160, 60, 52, { c: '#b8a888' }) + C.eglise(380, 160, .45);
  s += C.sol(158, '#7a6a4a', '#3a3020');
  [[180, 182], [232, 188], [470, 186]].forEach(([x, y]) => { s += `<path d="M${x} ${y}Q${x + 2} ${y - 10} ${x + 14} ${y - 10}H${x + 44}Q${x + 52} ${y - 8} ${x + 50} ${y}Z" fill="#e4dcc8" stroke="${C.ink}" stroke-width="1.1"/><path d="M${x + 14} ${y - 10}Q${x + 16} ${y - 4} ${x + 14} ${y}M${x + 30} ${y - 10}Q${x + 32} ${y - 4} ${x + 30} ${y}" stroke="#8a826e" stroke-width=".9" fill="none"/>`; });
  s += C.perso(330, 190, 104, { c: SCN_PAL.blanc, m: SCN_PAL.viol, orfroi: OR, hd: 'tonsure', pose: 'tient', it: 'croix', d: -1 }) + C.perso(372, 192, 90, { c: SCN_PAL.blanc, hd: 'tonsure', pose: 'tient', it: 'cierge', d: -1 });
  s += C.perso(290, 192, 94, { c: SCN_PAL.noir, hd: 'voile', vc: '#2c2622', pose: 'genou', d: 1 });
  s += C.perso(560, 190, 92, { c: SCN_PAL.brun, hd: 'capuche', pose: 'tient', it: 'baton', d: -1 });
  s += `<rect width="600" height="200" fill="#3a4a2a" opacity=".12"/>`;
  return s;
 },
 /* Miracle : rayons d'or, un saint nimbé en prière, un infirme se relève, des pèlerins */
 miracle(C) {
  let s = C.ciel('#2c3f6e', '#e8c98a', '#f0d8a0') + C.collines(150, '#8a7a52', '#6a5a3a');
  s += `<g opacity=".5">${[...Array(13)].map((_, i) => `<path d="M300 0L${i * 50 - 10} 200L${i * 50 + 14} 200Z" fill="#fff3c4" opacity="${i % 2 ? .25 : .45}"/>`).join('')}</g>`;
  s += `<ellipse cx="300" cy="10" rx="120" ry="26" fill="#fff8e0" opacity=".7"/>` + C.nimbe(300, 14, 18);
  s += C.maison(30, 166, 50, 50, {}) + C.eglise(520, 166, .5);
  s += C.sol(164, '#a68e5e', '#5a4628');
  s += C.perso(250, 192, 100, { c: SCN_PAL.brun, m: SCN_PAL.ocre, orfroi: false, hd: 'tonsure', pose: 'genou', nimbe: true, d: 1, barbe: true });
  s += C.perso(340, 192, 98, { c: '#8a7a62', hd: 'nu', pose: 'leve', d: -1, barbe: true, ceinture: '#5a3a1e' }) + `<path d="M366 192L376 150M372 150H382" stroke="#5a3a1e" stroke-width="2.4"/>`;
  s += C.foule(90, 180, 190, 84, 3, (i) => ({ d: 1, pose: i === 1 ? 'genou' : 'prie' }));
  s += C.foule(410, 500, 192, 86, 3, (i) => ({ d: -1, pose: i ? 'prie' : 'genou' }));
  return s;
 },
 /* Incendie / bûcher : maisons à colombage en feu, fumée, on fuit et on porte de l'eau, un frère lève la croix */
 fire(C) {
  let s = C.ciel('#2a0e08', '#b0481e', '#d8782e') + C.fumee(160, 120, 160) + C.fumee(380, 110, 150, '#2a2420');
  s += C.maison(60, 160, 60, 62, { colombage: true, c: '#c8a878', nuit: true }) + C.maison(126, 160, 50, 80, { c: '#b89870', nuit: true }) + C.maison(330, 160, 64, 58, { colombage: true, c: '#c8a878', nuit: true }) + C.maison(400, 160, 46, 74, { c: '#b89870', nuit: true }) + C.tour(470, 160, 36, 96, { c: '#a88a68', nuit: true });
  s += C.flammes(56, 126, 124, 90) + C.flammes(326, 130, 124, 84) + C.flammes(180, 162, 70, 46);
  s += C.sol(160, '#6a4a2a', '#2a1a10');
  s += `<rect width="600" height="200" fill="#e86a2a" opacity=".1"/>`;
  s += C.perso(260, 190, 98, { c: SCN_PAL.brun, hd: 'capuche', pose: 'tient', it: 'seau', d: -1 }) + C.perso(228, 192, 88, { c: SCN_PAL.verm, hd: 'bonnet', pose: 'tient', it: 'seau', d: -1 });
  s += C.perso(300, 192, 106, { c: SCN_PAL.noir, m: SCN_PAL.blanc, orfroi: false, hd: 'tonsure', pose: 'tient', it: 'croix', d: 1 });
  s += C.perso(520, 192, 92, { c: SCN_PAL.lapis, hd: 'voile', pose: 'bas', d: 1 }) + C.perso(556, 190, 70, { c: SCN_PAL.ocre, hd: 'nu', pose: 'bas', d: 1 }) + C.perso(30, 192, 94, { c: SCN_PAL.gris, hd: 'heaume', pose: 'tient', it: 'lance', d: -1 });
  return s;
 },
 /* Tombeau d'un saint : gisant de marbre, cierges, pèlerins agenouillés, le pape bénit */
 tomb(C) {
  let s = C.or() + C.dallage(148, '#5a4a3a', '#33281c') + C.arcature(3, 10, 60, '#2a1a2e');
  s += `<path d="M190 176V136H410V176Z" fill="#e2d8c4" stroke="${C.ink}" stroke-width="1.4"/><path d="M190 176V136H410V176Z" fill="url(#${C.id}k)"/>${[0, 1, 2, 3, 4].map(i => `<path d="M${204 + i * 40} 172V150Q${216 + i * 40} 138 ${228 + i * 40} 150V172Z" fill="#b8ac94" stroke="#7a6a52" stroke-width=".8"/>`).join('')}<path d="M180 136L188 124H412L420 136Z" fill="#cfc4ae" stroke="${C.ink}" stroke-width="1.2"/>`;
  s += `<path d="M214 124Q212 112 226 112H372Q384 112 384 124Z" fill="#f2ece0" stroke="${C.ink}" stroke-width="1"/><rect x="212" y="110" width="22" height="8" rx="3" fill="#a3171c" stroke="${C.ink}" stroke-width=".7"/><ellipse cx="228" cy="109" rx="6.5" ry="5" fill="#ece6da" stroke="${C.ink}" stroke-width=".8"/><path d="M240 116Q300 106 372 116" stroke="#b8ac94" stroke-width="1" fill="none"/><path d="M262 112L268 104L274 112" fill="#ece6da" stroke="#b8ac94" stroke-width="1"/>`;
  [168, 432].forEach(x => { s += `<path d="M${x} 176V122" stroke="${OR}" stroke-width="3"/><path d="M${x - 6} 176H${x + 6}" stroke="${OR}" stroke-width="3"/><rect x="${x - 2}" y="104" width="4" height="18" fill="#f3ead2"/><ellipse cx="${x}" cy="98" rx="12" ry="14" fill="url(#${C.id}l)"/><path d="M${x} 104Q${x - 3} 98 ${x} 92Q${x + 3} 98 ${x} 104Z" fill="#ffd86a"/>`; });
  s += C.perso(70, 186, 96, { c: SCN_PAL.blanc, m: SCN_PAL.verm, orfroi: OR, hd: 'tiare', pose: 'leve', d: 1, cheveux: '#c8c2b8' }) + C.perso(124, 188, 90, { c: SCN_PAL.verm, hd: 'galero', pose: 'prie', d: 1 });
  s += C.perso(470, 192, 92, { c: SCN_PAL.brun, hd: 'capuche', pose: 'genou', d: -1 }) + C.perso(520, 192, 92, { c: SCN_PAL.lapis, hd: 'voile', pose: 'genou', d: -1 }) + C.perso(566, 190, 92, { c: SCN_PAL.gris, hd: 'nu', pose: 'tient', it: 'baton', d: -1, barbe: true });
  return s;
 },
 /* Argent : la table du changeur, balance, piles de pièces, un clerc reçoit la bourse */
 coins(C) {
  let s = `<rect width="600" height="200" fill="#5a4432"/>`;
  for (let i = 0; i < 3; i++) { const x = 40 + i * 200; s += `<path d="M${x + 30} 140V70Q${x + 60} 46 ${x + 90} 70V140Z" fill="#6a8aa4" stroke="${C.ink}"/><path d="M${x + 60} 140V60M${x + 30} 104H${x + 90}" stroke="${C.ink}" stroke-width="2"/>`; }
  s += C.dallage(148, '#6a5038', '#3a2a1c') + C.arcature(3, 10, 60, '#2a1c12');
  s += `<path d="M150 150H450V160H150Z" fill="#2f5a3a" stroke="${C.ink}" stroke-width="1.2"/><path d="M150 160H450L440 186H160Z" fill="#244a2e" stroke="${C.ink}" stroke-width="1.2"/><path d="M160 186V196M440 186V196" stroke="#4a2e1a" stroke-width="5"/>`;
  [[200, 4], [222, 6], [244, 3], [380, 5], [402, 3]].forEach(([x, n]) => { for (let j = 0; j < n; j++) s += `<ellipse cx="${x}" cy="${149 - j * 2.6}" rx="8" ry="2.6" fill="${OR}" stroke="#6b4a10" stroke-width=".7"/>`; });
  s += `<path d="M300 148V108M282 112H318" stroke="#8a6a3a" stroke-width="2"/><path d="M282 112L276 128H288ZM318 112L312 126H324Z" fill="none" stroke="#8a6a3a" stroke-width="1"/><path d="M274 128Q282 134 290 128ZM310 126Q318 132 326 126Z" fill="${OR}" stroke="#6b4a10" stroke-width=".7"/>`;
  s += `<path d="M476 190V160H540V190Z" fill="#6b4a2e" stroke="${C.ink}" stroke-width="1.2"/><path d="M476 160Q508 146 540 160" fill="#7a5a3a" stroke="${C.ink}"/><path d="M476 172H540M508 160V190" stroke="#3a2a1a" stroke-width="2.4"/><rect x="503" y="168" width="10" height="8" fill="${OR}"/>`;
  s += C.perso(250, 150, 80, { c: SCN_PAL.vert, m: SCN_PAL.verm, orfroi: OR, hd: 'bonnet', bc: '#2a2a2a', pose: 'tient', it: 'bourse', d: 1, barbe: true });
  s += C.perso(350, 150, 80, { c: SCN_PAL.noir, m: SCN_PAL.viol, orfroi: OR, hd: 'calotte', cc: '#7a2a6a', pose: 'offre', d: -1, cheveux: '#8a8278' });
  s += C.perso(100, 192, 98, { c: SCN_PAL.ocre, m: SCN_PAL.lapis, hd: 'nu', pose: 'tient', it: 'bourse', d: 1, barbe: true }) + C.perso(52, 190, 92, { c: SCN_PAL.gris, hd: 'capuche', pose: 'bas', d: 1 });
  return s;
 },
 /* Église : frères mendiants et suppliants devant le portail */
 church(C) {
  let s = C.ciel('#4e6e94', '#e6d2a2') + C.nuages(3) + C.oiseaux(3) + C.collines(150, '#7a8a5c', '#5e6e44');
  s += C.maison(40, 168, 50, 56, { colombage: true }) + C.arbre(110, 168, 1, 'cypres') + C.eglise(300, 168, 1) + C.maison(470, 168, 56, 48, {}) + C.arbre(545, 168, 1);
  s += C.sol(166, '#a08a5a', '#5a4628');
  s += C.perso(160, 190, 98, { c: '#6b5a44', hd: 'capuche', pose: 'tient', it: 'baton', d: 1, ceinture: '#e9dcc0' }) + C.perso(206, 192, 96, { c: SCN_PAL.gris, hd: 'tonsure', pose: 'offre', d: 1, ceinture: '#e9dcc0', barbe: true });
  s += C.perso(262, 194, 104, { c: SCN_PAL.blanc, m: SCN_PAL.noir, orfroi: false, hd: 'tonsure', pose: 'leve', d: -1, cheveux: '#8a8278' });
  s += C.perso(380, 192, 92, { c: SCN_PAL.brun, hd: 'nu', pose: 'genou', d: -1, barbe: true }) + C.perso(420, 192, 94, { c: SCN_PAL.lapis, hd: 'voile', pose: 'genou', d: -1 }) + C.perso(470, 194, 98, { c: SCN_PAL.verm, m: SCN_PAL.ocre, hd: 'bonnet', pose: 'offre', it: 'bulle', d: -1, barbe: true });
  return s;
 },
 /* Palais fortifié (Anagni, Avignon) : tours, hommes d'armes, cardinal */
 tower(C) {
  let s = C.ciel('#4a6890', '#e2c894') + C.nuages(3) + C.oiseaux(4) + C.collines(146, '#7a8a5c', '#5e6e44');
  s += `<path d="M150 160V78H470V160Z" fill="#d6c094" stroke="${C.ink}" stroke-width="1.3"/><path d="M150 160V78H470V160Z" fill="url(#${C.id}k)"/>${[...Array(16)].map((_, i) => i % 2 ? '' : `<rect x="${150 + i * 20}" y="70" width="20" height="8" fill="#d6c094" stroke="${C.ink}" stroke-width=".8"/>`).join('')}${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${190 + i * 46} 150V110Q${200 + i * 46} 90 ${210 + i * 46} 110V150" fill="none" stroke="#a8925c" stroke-width="3"/><path d="M${196 + i * 46} 104V92Q${200 + i * 46} 86 ${204 + i * 46} 92V104Z" fill="#2a1c10"/>`).join('')}`;
  s += C.tour(110, 162, 52, 128, { flamme: '#f2d680' }) + C.tour(452, 162, 56, 116, { flamme: GU }) + C.tour(290, 160, 44, 140, {});
  s += `<path d="M290 160V134Q312 116 334 134V160Z" fill="#3a2414" stroke="${C.ink}"/>`;
  s += C.sol(160, '#9a8458', '#4a3a22');
  s += C.perso(170, 192, 102, { c: SCN_PAL.gris, hd: 'heaume', pose: 'tient', it: 'lance', fanion: '#f2d680', d: 1 }) + C.perso(214, 194, 100, { c: SCN_PAL.gris, m: SCN_PAL.lapis, orfroi: false, hd: 'heaume', pose: 'tient', it: 'epee', d: 1, barbe: true });
  s += C.perso(312, 194, 108, { c: SCN_PAL.verm, m: '#a3171c', orfroi: '#f4efe2', hd: 'galero', pose: 'leve', d: -1, cheveux: '#b8b2a8' });
  s += C.perso(400, 194, 100, { c: SCN_PAL.gris, hd: 'heaume', pose: 'tient', it: 'lance', fanion: GU, d: -1 }) + C.perso(446, 192, 96, { c: SCN_PAL.noir, hd: 'tonsure', pose: 'prie', d: -1 });
  return s;
 },
 /* Pèlerins sur la route, croix de chemin, reliquaire porté */
 cross(C) {
  let s = C.ciel('#506e94', '#ecd6a6') + C.nuages(4) + C.oiseaux(3) + C.collines(132, '#8a9462', '#6e7a4a');
  s += C.eglise(510, 140, .5) + C.arbre(60, 150, 1.1, 'cypres') + C.arbre(90, 150, .9, 'cypres') + C.arbre(420, 148, .9);
  s += C.sol(150, '#a89060', '#5a4628') + `<path d="M0 196Q260 150 600 160L600 176Q300 168 90 200Z" fill="#c8b07a" opacity=".7"/>`;
  s += `<path d="M150 182V100M128 120H172" stroke="#8a7650" stroke-width="7"/><path d="M150 182V100M128 120H172" stroke="${C.ink}" stroke-width="1" fill="none"/><path d="M138 184H162V176H138Z" fill="#a89070" stroke="${C.ink}"/>`;
  // reliquaire sur brancard
  s += `<path d="M268 160H392" stroke="#6b4a2e" stroke-width="4"/><path d="M304 160V140L330 124L356 140V160Z" fill="${OR}" stroke="#6b4a10" stroke-width="1.2"/><path d="M304 160V140L330 124L356 140V160Z" fill="url(#${C.id}k)"/><circle cx="330" cy="146" r="4" fill="${GU}"/><path d="M330 124V114M326 118H334" stroke="${OR}" stroke-width="2"/>`;
  s += C.perso(276, 190, 92, { c: SCN_PAL.blanc, hd: 'tonsure', pose: 'offre', d: 1 }) + C.perso(388, 192, 92, { c: SCN_PAL.blanc, hd: 'tonsure', pose: 'offre', d: 1 });
  s += C.perso(210, 192, 96, { c: '#7a6a52', m: '#5a4a3a', orfroi: false, hd: 'bonnet', bc: '#4a3a2a', pose: 'tient', it: 'baton', d: 1, barbe: true }) + C.perso(180, 194, 90, { c: SCN_PAL.lapis, hd: 'voile', pose: 'prie', d: 1 });
  s += C.perso(450, 192, 96, { c: SCN_PAL.brun, m: SCN_PAL.ocre, orfroi: false, hd: 'nu', pose: 'tient', it: 'baton', d: 1, barbe: true }) + C.perso(496, 194, 92, { c: SCN_PAL.rose, hd: 'voile', pose: 'tient', it: 'cierge', d: 1 }) + C.perso(30, 194, 94, { c: SCN_PAL.gris, hd: 'capuche', pose: 'genou', d: 1 });
  return s;
 },
 /* Ville marchande : tours de familles, étals, banquiers et marchands */
 city(C) {
  let s = C.ciel('#4e6e96', '#ecd2a0') + C.nuages(3) + C.oiseaux(3);
  [[30, 40, 120], [110, 30, 150], [200, 34, 104], [380, 30, 160], [470, 36, 128], [548, 30, 110]].forEach(([x, w, h]) => { s += C.tour(x, 160, w, h, { c: C.P(['#d0b48a', '#c8a47a', '#dcc49a']) }); });
  s += C.maison(60, 162, 60, 56, { colombage: true, porte: true }) + C.maison(250, 162, 70, 64, { porte: true }) + C.maison(330, 162, 54, 70, { colombage: true }) + C.maison(500, 162, 60, 52, { porte: true });
  s += C.dallage(160, '#a08a64', '#6a5a40');
  [[96, GU], [418, AZ]].forEach(([x, c]) => { s += `<path d="M${x} 172V150H${x + 80}V172Z" fill="#6b4a2e" stroke="${C.ink}"/><path d="M${x - 6} 150L${x + 4} 134H${x + 76}L${x + 86} 150Z" fill="${c}" stroke="${C.ink}"/><path d="M${x - 6} 150L${x + 4} 134H${x + 76}L${x + 86} 150Z" fill="url(#${C.id}k)"/>${[0, 1, 2, 3].map(i => `<path d="M${x + 4 + i * 20} 150v-16" stroke="#f4efe2" stroke-width="4" opacity=".6"/>`).join('')}${[0, 1, 2, 3, 4].map(i => `<ellipse cx="${x + 12 + i * 14}" cy="148" rx="6" ry="2" fill="${[OR, '#c88a3a', VE, OR, '#a8562a'][i]}" stroke="${C.ink}" stroke-width=".5"/>`).join('')}`; });
  s += C.perso(130, 192, 96, { c: SCN_PAL.vert, m: SCN_PAL.verm, orfroi: OR, hd: 'bonnet', bc: '#2a2a2a', pose: 'offre', it: 'bourse', d: 1, barbe: true }) + C.perso(180, 194, 94, { c: SCN_PAL.ocre, hd: 'nu', pose: 'tient', it: 'livre', d: -1 });
  s += C.perso(300, 194, 100, { c: SCN_PAL.lapis, m: SCN_PAL.pourpre, orfroi: OR, hd: 'bonnet', bc: '#7a1a1a', pose: 'tient', it: 'bulle', d: 1, barbe: true }) + C.perso(346, 192, 92, { c: SCN_PAL.rose, hd: 'voile', pose: 'bas', d: -1 });
  s += C.perso(460, 194, 94, { c: SCN_PAL.brun, hd: 'capuche', pose: 'tient', it: 'seau', d: -1 }) + C.perso(540, 192, 96, { c: SCN_PAL.noir, hd: 'tonsure', pose: 'prie', d: -1 });
  return s;
 },
 /* Disette : champs nus, arbre mort, paysans aux paniers vides, un moine distribue le pain */
 harvest(C) {
  let s = C.ciel('#7a6a52', '#d8b880', '#e0c48a') + C.oiseaux(5) + C.collines(132, '#9a8452', '#7a6a42');
  s += `<path d="M0 150L600 140V200H0Z" fill="#8a6a3a"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M0 ${156 + i * 7}L600 ${146 + i * 9}" stroke="#5a4020" stroke-width="1.4" opacity=".55"/>`).join('')}`;
  s += C.maison(40, 146, 44, 34, { toit: '#7a6a52' }) + `<path d="M500 170V86M500 112L470 82M500 128L534 96M500 86L488 62M500 86L516 64" stroke="#3a2a1a" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  [[110, 176], [150, 172]].forEach(([x, y]) => { s += `<path d="M${x} ${y}L${x + 10} ${y - 30}L${x + 20} ${y}Z" fill="#b8963e" stroke="${C.ink}" stroke-width="1.4"/><path d="M${x + 4} ${y - 14}H${x + 16}" stroke="${C.ink}" stroke-width="1.6"/>`; });
  s += C.perso(260, 192, 100, { c: SCN_PAL.noir, hd: 'tonsure', pose: 'offre', d: 1, cheveux: '#8a8278' }) + `<path d="M276 130Q286 124 292 130Q286 136 276 130Z" fill="#c8964a" stroke="${C.ink}" stroke-width=".7"/>`;
  s += C.perso(312, 194, 90, { c: '#7a6a52', hd: 'nu', pose: 'offre', d: -1, barbe: true }) + C.perso(354, 192, 70, { c: '#8a7a5a', hd: 'nu', pose: 'bas', d: -1 }) + C.perso(392, 194, 92, { c: SCN_PAL.gris, hd: 'voile', vc: '#a8a090', pose: 'prie', d: -1 }) + C.perso(436, 192, 88, { c: SCN_PAL.brun, hd: 'capuche', pose: 'tient', it: 'baton', d: -1 });
  s += `<rect width="600" height="200" fill="#a88a4a" opacity=".1"/>`;
  return s;
 },
 /* Les clefs de Pierre : armes pontificales en majesté, deux cardinaux agenouillés */
 keys(C) {
  let s = C.or() + C.dallage(154, '#7a2a22', '#4a1610') + C.arcature(3, 10, 62);
  s += `<g transform="translate(230 34) scale(1.15)">${key(-35, OR)}${key(35, '#e8e6e0')}</g>`;
  s += `<g transform="translate(300 40)"><path d="M-16 0C-18 -24 -8 -38 0 -40C8 -38 18 -24 16 0Z" fill="#f6f1e2" stroke="#7a5418" stroke-width="1.4"/><path d="M-15 -4H15M-14 -16Q0 -12 14 -16M-10 -28Q0 -25 10 -28" stroke="${OR}" stroke-width="3" fill="none"/><path d="M0 -40V-48M-3 -45H3" stroke="${OR}" stroke-width="2"/></g>`;
  s += C.perso(200, 184, 100, { c: SCN_PAL.verm, m: '#a3171c', orfroi: '#f4efe2', hd: 'galero', pose: 'genou', d: 1 }) + C.perso(400, 184, 100, { c: SCN_PAL.verm, m: '#a3171c', orfroi: '#f4efe2', hd: 'galero', pose: 'genou', d: -1 });
  s += C.perso(100, 186, 96, { c: SCN_PAL.noir, hd: 'tonsure', pose: 'tient', it: 'bulle', d: 1 }) + C.perso(500, 186, 96, { c: SCN_PAL.blanc, hd: 'tonsure', pose: 'tient', it: 'croix', d: -1 });
  return s;
 },
 /* Hiver : village sous la neige, voyageurs encapuchonnés, un frère porte du bois */
 snow(C) {
  let s = C.ciel('#6a7a90', '#d8dde2', '#e8ecef') + C.collines(140, '#e6eaee', '#d4dae0');
  const neige = (x, y, w, h, o) => C.maison(x, y, w, h, Object.assign({ toit: '#eef2f4' }, o));
  s += neige(40, 164, 56, 56, { colombage: true, nuit: true }) + neige(110, 164, 46, 70, { nuit: true }) + C.eglise(300, 164, .62) + neige(440, 164, 60, 54, { colombage: true, nuit: true }) + C.tour(520, 164, 40, 92, { c: '#c8bca0' });
  s += C.arbre(200, 164, 1, 'cypres') + C.arbre(400, 166, .9, 'cypres');
  s += `<path d="M0 162Q300 150 600 160V200H0Z" fill="#eef2f4"/><path d="M0 182Q300 172 600 186" stroke="#c8d0d8" stroke-width="3" fill="none"/>`;
  s += C.perso(180, 194, 96, { c: '#5a4a3a', m: '#4a3a2e', orfroi: false, hd: 'capuche', hc: '#4a3a2e', pose: 'tient', it: 'baton', d: 1 }) + C.perso(226, 192, 90, { c: SCN_PAL.lapis, m: '#3a3a4a', orfroi: false, hd: 'voile', vc: '#3a3a4a', pose: 'prie', d: 1 });
  s += C.perso(400, 194, 96, { c: SCN_PAL.noir, hd: 'capuche', pose: 'tient', it: 'torche', d: -1 });
  s += [...Array(70)].map(() => `<circle cx="${C.f(C.R() * 600)}" cy="${C.f(C.R() * 200)}" r="${C.f(.8 + C.R() * 1.8)}" fill="#fff" opacity=".85"/>`).join('');
  return s;
 },

 /* Guerre / tournoi : deux osts face à face, lances et bannières */
 swords(C) {
  let s = C.ciel('#5a4a5a', '#d89a5a', '#e2b070') + C.nuages(3, .35) + C.oiseaux(4) + C.collines(140, '#7a7a52', '#5e5e3e');
  s += C.tour(40, 150, 36, 70, { flamme: GU }) + C.tour(530, 150, 36, 66, { flamme: AZ });
  [[150, GU], [420, AZ]].forEach(([x, c]) => { s += `<path d="M${x} 152L${x + 22} 118L${x + 44} 152Z" fill="${c}" stroke="${C.ink}" stroke-width="1.1"/><path d="M${x + 22} 118L${x + 44} 152H${x + 22}Z" fill="#000" opacity=".2"/><path d="M${x + 22} 118V108" stroke="${C.ink}"/>`; });
  s += C.sol(158, '#8a7a4a', '#4a3a22');
  const ost = (x, d, c1, c2) => [3, 2, 1, 0].map(i => C.perso(x - d * i * 36, 190 + (i % 2) * 2, 98 - i * 3, { c: '#8a8a86', m: i % 2 ? c1 : undefined, orfroi: false, hd: 'heaume', pose: 'tient', it: i === 1 ? 'banniere' : 'lance', fanion: c1, fanion2: c2, d, barbe: i === 2 })).join('');
  s += ost(250, 1, GU, OR) + ost(350, -1, AZ, OR);
  s += `<path d="M268 132L332 120M268 120L332 132" stroke="#d8d4c8" stroke-width="3"/>`;
  return s;
 },
 /* Navire : une nef sous voile, équipage, côte et ville lointaines */
 ship(C) {
  let s = C.ciel('#4a6e96', '#e6d4a4') + C.nuages(4) + C.oiseaux(4);
  s += `<path d="M0 132C60 122 120 128 180 120V136H0Z" fill="#7a8a5c"/>` + `<g transform="translate(40 132) scale(.5)">${C.tour(0, 0, 30, 60, {})}${C.tour(40, 0, 24, 44, {})}${C.maison(70, 0, 40, 30, {})}</g>`;
  s += `<rect x="0" y="134" width="600" height="66" fill="#2f5a78"/><rect x="0" y="134" width="600" height="66" fill="url(#${C.id}f)" opacity=".4"/>`;
  for (let j = 0; j < 6; j++) s += `<path d="M0 ${144 + j * 10}${[...Array(12)].map((_, i) => `q12 -4 25 0t25 0`).join('')}" stroke="#cfe0ea" stroke-width="1.2" fill="none" opacity="${.5 - j * .05}" transform="translate(${(j * 17) % 50} 0)"/>`;
  s += `<path d="M190 150H430L410 182Q310 192 214 182Z" fill="#6b4a2e" stroke="${C.ink}" stroke-width="1.6"/><path d="M190 150H430L410 182Q310 192 214 182Z" fill="url(#${C.id}k)"/><path d="M200 162H424M206 172H416" stroke="#3a2414" stroke-width="1.4"/><path d="M180 132H238V152H190Z M384 140H440L430 152H384Z" fill="#7a5a3a" stroke="${C.ink}" stroke-width="1.2"/>`;
  s += `<path d="M310 150V28" stroke="#4a2e1a" stroke-width="5"/><path d="M262 40H358" stroke="#4a2e1a" stroke-width="4"/><path d="M264 42Q310 34 356 42Q366 90 354 124Q310 132 266 124Q254 90 264 42Z" fill="#efe6cf" stroke="${C.ink}" stroke-width="1.4"/><path d="M264 42Q310 34 356 42Q366 90 354 124Q310 132 266 124Q254 90 264 42Z" fill="url(#${C.id}f)"/><path d="M302 56H318V112H302ZM282 76H338V90H282Z" fill="${GU}"/><path d="M310 28L330 32L310 36Z" fill="${GU}"/><path d="M310 40L196 134M310 40L428 142" stroke="#3a2414" stroke-width=".8"/>`;
  s += C.perso(206, 134, 40, { c: SCN_PAL.verm, hd: 'bonnet', pose: 'bas', d: 1 }) + C.perso(226, 134, 40, { c: SCN_PAL.lapis, hd: 'nu', pose: 'leve', d: 1, barbe: true }) + C.perso(400, 142, 40, { c: SCN_PAL.brun, hd: 'capuche', pose: 'prie', d: -1 }) + C.perso(352, 152, 40, { c: SCN_PAL.gris, hd: 'heaume', pose: 'tient', it: 'lance', d: 1 });
  return s;
 },

 /* Seigneur en armes devant son château, bannière levée */
 castle(C) {
  let s = C.ciel('#4a6a90', '#e4cf9c') + C.nuages(4) + C.oiseaux(3) + C.collines(140, '#7a8a5c', '#5e6e44');
  s += `<path d="M150 150V96H450V150Z" fill="#c4ae84" stroke="${C.ink}" stroke-width="1.2"/><path d="M150 150V96H450V150Z" fill="url(#${C.id}k)"/>${[...Array(15)].map((_, i) => i % 2 ? '' : `<rect x="${150 + i * 20}" y="88" width="20" height="8" fill="#c4ae84" stroke="${C.ink}" stroke-width=".8"/>`).join('')}`;
  s += C.tour(130, 152, 44, 96, { flamme: C.P([GU, AZ, VE]) }) + C.tour(428, 152, 44, 90, {}) + C.tour(272, 150, 56, 120, { flamme: GU });
  s += `<path d="M286 150V128Q300 114 314 128V150Z" fill="#3a2414" stroke="${C.ink}"/><path d="M288 130H312M288 138H312M294 126V150M300 124V150M306 126V150" stroke="#1d140c" stroke-width="1"/>`;
  s += C.arbre(70, 160, 1) + C.arbre(530, 162, 1.1, 'cypres') + C.arbre(560, 160, .9, 'cypres');
  s += C.sol(160, '#9a8458', '#4a3a22');
  s += C.perso(150, 192, 100, { c: SCN_PAL.gris, hd: 'heaume', pose: 'tient', it: 'lance', fanion: OR, d: 1 }) + C.perso(196, 194, 100, { c: SCN_PAL.gris, hd: 'heaume', pose: 'tient', it: 'lance', fanion: GU, d: 1 });
  s += C.perso(300, 194, 110, { c: '#8a8a86', m: C.P([SCN_PAL.verm, SCN_PAL.lapis, SCN_PAL.vert]), orfroi: OR, hd: 'nu', pose: 'tient', it: 'banniere', fanion: C.P([GU, AZ]), fanion2: OR, d: 1, barbe: true });
  s += C.perso(420, 192, 96, { c: SCN_PAL.blanc, m: SCN_PAL.noir, orfroi: false, hd: 'tonsure', pose: 'offre', it: 'bulle', d: -1 }) + C.perso(470, 194, 98, { c: SCN_PAL.verm, hd: 'calotte', pose: 'prie', d: -1 });
  return s;
 } ,
 /* Rome : le Tibre, le pont et le château Saint-Ange, la vieille basilique Saint-Pierre et le Colisée ; Romains sur la rive */
 rome(C) {
  const { f, ink } = C;
  let s = C.ciel('#4a6890', '#ecd09a', '#f0d8a6') + C.nuages(3) + C.oiseaux(4) + C.collines(118, '#8a9468', '#7a845a');
  // Colisée (à gauche, au loin)
  s += `<path d="M30 132V82Q80 72 116 76L122 90L134 88L140 100L150 104V132Z" fill="#d6be8e" stroke="${ink}" stroke-width="1.2"/><path d="M30 132V82Q80 72 116 76L122 90L134 88L140 100L150 104V132Z" fill="url(#${C.id}k)"/>`;
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const x = 36 + i * 12.6, y = 128 - r * 15; s += `<path d="M${f(x)} ${y}V${y - 9}Q${f(x + 4.2)} ${y - 14} ${f(x + 8.4)} ${y - 9}V${y}Z" fill="#4a3424" opacity=".85"/>`; }
  // Saint-Pierre (basilique constantinienne) et campanile, au centre-droit
  s += `<path d="M330 130V78H470V130Z" fill="#e0cfa6" stroke="${ink}" stroke-width="1.2"/><path d="M330 130V78H470V130Z" fill="url(#${C.id}k)"/><path d="M324 78L400 46L476 78Z" fill="#a85a34" stroke="${ink}" stroke-width="1.2"/><path d="M400 46L476 78H400Z" fill="#000" opacity=".18"/>`;
  s += [0, 1, 2, 3, 4].map(i => `<path d="M${346 + i * 24} 124V100Q${352 + i * 24} 92 ${358 + i * 24} 100V124Z" fill="#2d4f8f" stroke="${ink}" stroke-width=".8"/><path d="M${352 + i * 24} 94V124" stroke="#d9b04a" stroke-width=".8"/>`).join('');
  s += `<circle cx="400" cy="64" r="7" fill="#2d4f8f" stroke="${ink}"/><path d="M400 46V34M394 39H406" stroke="${OR}" stroke-width="2.2"/>`;
  s += C.tour(482, 130, 26, 88, { c: '#d6c29a' }) + `<path d="M478 42L495 20L512 42Z" fill="#8a3e28" stroke="${ink}" stroke-width="1.1"/>`;
  s += C.arbre(300, 132, .8, 'cypres') + C.arbre(316, 132, .65, 'cypres') + C.arbre(540, 134, 1, 'cypres') + C.arbre(560, 136, .8);
  // Château Saint-Ange (tambour rond) et l'ange
  s += `<path d="M190 138V96H270V138Z" fill="#b8a07a" stroke="${ink}" stroke-width="1.2"/><path d="M190 138V96H270V138Z" fill="url(#${C.id}k)"/><path d="M204 96V74H256V96Z" fill="#c8b088" stroke="${ink}" stroke-width="1.1"/>${[0, 1, 2, 3, 4, 5, 6].map(i => i % 2 ? '' : `<rect x="${190 + i * 11.4}" y="90" width="11.4" height="6" fill="#b8a07a" stroke="${ink}" stroke-width=".7"/>`).join('')}<path d="M230 74V58" stroke="${ink}" stroke-width="1.4"/><path d="M230 58L222 50L230 54L238 50Z" fill="${OR}" stroke="#6b4a10" stroke-width=".6"/><path d="M226 120V106Q230 100 234 106V120Z" fill="#2a1c10"/>`;
  // le Tibre et le pont aux arches
  s += `<path d="M0 140Q300 132 600 142V160Q300 152 0 162Z" fill="#4f7890"/><path d="M0 140Q300 132 600 142V160Q300 152 0 162Z" fill="url(#${C.id}f)" opacity=".5"/>`;
  for (let j = 0; j < 3; j++) s += `<path d="M${20 + j * 30} ${146 + j * 5}${[...Array(10)].map(() => 'q14 -3 28 0t28 0').join('')}" stroke="#d2e2ea" stroke-width="1" fill="none" opacity=".45"/>`;
  s += `<path d="M150 138H300V146H150Z" fill="#c8b48a" stroke="${ink}" stroke-width="1"/>${[0, 1, 2, 3, 4].map(i => `<path d="M${156 + i * 28} 152V146Q${168 + i * 28} 136 ${180 + i * 28} 146V152Z" fill="#3a5a6a" stroke="${ink}" stroke-width=".8"/>`).join('')}`;
  // rive et personnages
  s += `<path d="M0 162Q300 152 600 160V200H0Z" fill="url(#${C.id}g)"/>`; C.sol1 = '#a08a5a'; C.sol2 = '#5a4628';
  s += C.perso(110, 194, 96, { c: SCN_PAL.verm, m: SCN_PAL.ocre, orfroi: OR, hd: 'bonnet', bc: '#2a2a2a', pose: 'leve', d: 1, barbe: true }) + C.perso(160, 192, 90, { c: SCN_PAL.vert, hd: 'voile', pose: 'prie', d: 1 });
  s += C.perso(330, 194, 92, { c: SCN_PAL.brun, hd: 'capuche', pose: 'tient', it: 'baton', d: -1 }) + C.perso(380, 192, 96, { c: SCN_PAL.noir, hd: 'tonsure', pose: 'tient', it: 'croix', d: -1 }) + C.perso(430, 194, 90, { c: SCN_PAL.rose, hd: 'voile', vc: '#ece5d2', pose: 'bas', d: -1 }) + C.perso(476, 192, 94, { c: SCN_PAL.lapis, m: SCN_PAL.pourpre, orfroi: OR, hd: 'nu', pose: 'tient', it: 'banniere', fanion: GU, fanion2: OR, d: -1, barbe: true });
  return s;
 },
 /* Comète : nuit d'encre, l'étoile chevelue au-dessus de la ville ; un astrologue et des clercs l'observent depuis la terrasse */
 star(C) {
  const { f, ink } = C;
  let s = C.ciel('#070c22', '#1c2650', '#3a3c6a');
  s += [...Array(70)].map(() => { const x = C.R() * 600, y = C.R() * 140, r = C.R() < .12 ? 1.5 : .6 + C.R() * .5; return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#fff" opacity="${f(.5 + C.R() * .45)}"/>`; }).join('');
  // comète : chevelure en éventail dorée
  s += `<g><path d="M440 36L150 112L170 126Z" fill="#fff0c0" opacity=".16"/><path d="M440 36L190 98L200 112Z" fill="#fff4d0" opacity=".3"/><path d="M440 36L240 92" stroke="#fffbe8" stroke-width="2.2" opacity=".7"/><circle cx="442" cy="35" r="20" fill="url(#${C.id}l)"/><circle cx="442" cy="35" r="5.5" fill="#fffdf0"/></g>`;
  // ville endormie, fenêtres allumées
  s += C.collines(150, '#1a1e34', '#14182a');
  s += `<g opacity=".95">` + C.tour(30, 160, 30, 84, { nuit: true, c: '#3a3a52' }) + C.maison(66, 160, 50, 46, { nuit: true, c: '#44425a', toit: '#2a2838' }) + C.eglise(190, 160, .5).replace(/#ddcaa0|#cdb88e/g, '#4a4862') + C.maison(500, 160, 46, 52, { nuit: true, c: '#44425a', toit: '#2a2838' }) + C.tour(552, 160, 30, 96, { nuit: true, c: '#3a3a52' }) + `</g>`;
  // terrasse au premier plan, balustrade
  s += `<path d="M260 170H600V200H260Z" fill="#5a4e46" stroke="${ink}"/><path d="M260 170H600V200H260Z" fill="url(#${C.id}k)"/><path d="M260 170H600" stroke="#8a7a66" stroke-width="3"/><path d="M0 182Q120 176 260 178V200H0Z" fill="#1a1826"/>`;
  // astrolabe sur trépied
  s += `<g transform="translate(470 120)"><path d="M0 0L-14 52M0 0L14 52M0 0V52" stroke="#5a3a1e" stroke-width="2"/><circle r="15" fill="none" stroke="${OR}" stroke-width="2.6"/><circle r="10" fill="none" stroke="${OR}" stroke-width="1"/><path d="M-15 0H15M0 -15V15" stroke="${OR}" stroke-width="1"/><path d="M-12 8L12 -8" stroke="#f3d98a" stroke-width="1.8"/></g>`;
  // lueur de la comète sur les visages
  s += `<rect width="600" height="200" fill="#f0d890" opacity=".04"/>`;
  s += C.perso(330, 196, 100, { c: SCN_PAL.viol, m: SCN_PAL.noir, orfroi: OR, hd: 'bonnet', bc: '#1a1a2a', pose: 'leve', d: 1, barbe: '#c8c2b8', cheveux: '#c8c2b8' });
  s += C.perso(386, 198, 94, { c: SCN_PAL.verm, hd: 'calotte', pose: 'tient', it: 'livre', d: 1 }) + C.perso(530, 198, 96, { c: SCN_PAL.noir, hd: 'capuche', pose: 'tient', it: 'cierge', d: -1 }) + C.perso(574, 196, 90, { c: SCN_PAL.brun, hd: 'tonsure', pose: 'prie', d: -1 });
  return s;
 },
 /* Chevauchée : une troupe de cavaliers caparaçonnés au galop, lances et bannières, poussière et village en flammes au loin */
 horse(C) {
  const { f, ink } = C;
  let s = C.ciel('#5a4a52', '#d89a62', '#e8b878') + C.nuages(3, .3) + C.collines(132, '#8a7a50', '#6e6240');
  s += C.maison(470, 132, 40, 30, { toit: '#6a4a3a' }) + C.tour(520, 132, 24, 46, {}) + C.flammes(462, 132, 70, 36) + C.fumee(500, 100, 80);
  s += C.sol(150, '#a08a58', '#5a4628');
  s += `<path d="M0 176Q120 150 260 168T520 176V200H0Z" fill="#c8a878" opacity=".35"/>`;
  const coul = [[GU, OR], [AZ, OR], ['#f3efe4', GU], [VE, OR], [GU, '#f3efe4']];
  const k = C.P([0, 1, 3]);
  const cav = (x, y, sc, i, it) => C.cheval(x, y, sc, { housse: coul[(k + i) % 5][0], bord: coul[(k + i) % 5][1], it, fanion: coul[(k + i) % 5][0], fanion2: coul[(k + i) % 5][1], galop: (i % 2) });
  s += cav(80, 166, .62, 3, 'lance') + cav(170, 170, .66, 1, 'banniere') + cav(250, 166, .62, 4, 'lance');
  s += cav(120, 192, .82, 2, 'lance') + cav(250, 196, .86, 0, 'banniere') + cav(380, 194, .84, 1, 'epee');
  s += `<path d="M0 200Q60 180 140 196" fill="#c8a878" opacity=".3"/>`;
  return s;
 },
 /* Forêt : chemin sous les grands arbres, brigands surgissant devant des pèlerins ; feu de camp */
 forest(C) {
  const { f, ink } = C;
  let s = C.ciel('#24303a', '#5a6a5a', '#7a8a6a');
  const sapin = (x, y, h, c) => `<path d="M${f(x)} ${f(y)}L${f(x - h * .22)} ${f(y - h * .25)}H${f(x - h * .1)}L${f(x - h * .18)} ${f(y - h * .5)}H${f(x - h * .07)}L${f(x)} ${f(y - h)}L${f(x + h * .07)} ${f(y - h * .5)}H${f(x + h * .18)}L${f(x + h * .1)} ${f(y - h * .25)}H${f(x + h * .22)}Z" fill="${c}" stroke="${ink}" stroke-width=".8"/>`;
  for (let i = 0; i < 16; i++) s += sapin(i * 40 + C.R() * 20, 150, 90 + C.R() * 50, '#2a3a30');
  s += `<rect y="0" width="600" height="200" fill="#5a6a5a" opacity=".25"/>`;
  // grands troncs au premier plan
  [[30, 22], [96, 16], [520, 24], [580, 18]].forEach(([x, w]) => { s += `<path d="M${x} 200V0H${x + w}V200Z" fill="#3a2a1e" stroke="${ink}"/><path d="M${x} 200V0H${x + w}V200Z" fill="url(#${C.id}k)"/><path d="M${x + 4} 40q4 10 0 20M${x + 8} 110q-4 12 0 24" stroke="#1a120a" stroke-width="1.2" fill="none"/>`; });
  s += `<path d="M0 0H600V30Q520 50 440 30T280 36T120 30T0 40Z" fill="#2e4228"/><path d="M0 0H600V18Q500 34 400 20T200 24T0 26Z" fill="#3e5634"/>`;
  s += C.sol(160, '#5a5a3a', '#2e2a1a') + `<path d="M180 200Q260 170 300 160Q360 168 440 200Z" fill="#8a7a54" opacity=".6"/>`;
  // feu de camp
  s += `<ellipse cx="300" cy="172" rx="60" ry="26" fill="url(#${C.id}l)" opacity=".6"/><path d="M286 176L314 170M288 170L312 176" stroke="#3a2414" stroke-width="3.4"/>` + C.flammes(288, 172, 26, 26);
  // brigands (gauche) et pèlerins (droite)
  s += C.perso(170, 194, 98, { c: '#4a4438', m: '#5a3a2a', orfroi: false, hd: 'capuche', hc: '#3a3028', pose: 'tient', it: 'epee', d: 1, barbe: true }) + C.perso(222, 196, 94, { c: '#6a5a3a', hd: 'bonnet', bc: '#5a2a1a', pose: 'leve', d: 1, barbe: true }) + C.perso(130, 190, 90, { c: '#5a5048', hd: 'heaume', pose: 'tient', it: 'lance', fanion: '#3a3028', d: 1 });
  s += C.perso(380, 194, 94, { c: SCN_PAL.gris, m: SCN_PAL.brun, orfroi: false, hd: 'capuche', pose: 'tient', it: 'baton', d: -1, barbe: true }) + C.perso(424, 196, 90, { c: SCN_PAL.lapis, hd: 'voile', vc: '#ece5d2', pose: 'prie', d: -1 }) + C.perso(466, 194, 92, { c: SCN_PAL.noir, hd: 'tonsure', pose: 'tient', it: 'croix', d: -1 });
  return s;
 },
 /* Séisme : campanile effondré, colonnes rompues, fissure dans le sol, poussière ; moines et fidèles en prière */
 ruins(C) {
  const { f, ink } = C;
  let s = C.ciel('#7a6a5a', '#d8b88a', '#e2c494') + C.nuages(2, .3) + C.collines(132, '#9a8a62', '#84744e');
  // église éventrée : nef sans toit, campanile brisé et ses pierres
  s += `<path d="M200 150V86L240 70L262 86L280 78V150Z" fill="#ddcaa0" stroke="${ink}" stroke-width="1.3"/><path d="M200 150V86L240 70L262 86L280 78V150Z" fill="url(#${C.id}k)"/><path d="M220 150V112Q232 98 244 112V150Z" fill="#3a2a1c" stroke="${ink}"/><path d="M252 104L262 120L254 132" stroke="${ink}" stroke-width="1.2" fill="none"/>`;
  s += `<path d="M300 150V60L312 52L318 64L326 48L332 58V150Z" fill="#d6c29a" stroke="${ink}" stroke-width="1.3"/><path d="M300 150V60L312 52L318 64L326 48L332 58V150Z" fill="url(#${C.id}k)"/><path d="M310 92V80Q316 74 322 80V92Z" fill="#2a1c10"/><path d="M304 110L318 118L312 132" stroke="${ink}" stroke-width="1.2" fill="none"/>`;
  s += `<g transform="translate(372 146) rotate(-74)"><path d="M0 0V-28H26V0Z" fill="#d6c29a" stroke="${ink}" stroke-width="1.2"/><path d="M-4 -28L13 -52L30 -28Z" fill="#8a3e28" stroke="${ink}" stroke-width="1.2"/></g>`;
  // colonnes antiques rompues
  [[90, 70], [126, 44], [440, 58], [480, 34]].forEach(([x, h]) => { s += `<path d="M${x} 152V${152 - h}L${x + 6} ${148 - h}L${x + 14} ${154 - h}V152Z" fill="#e6dcc4" stroke="${ink}" stroke-width="1"/><path d="M${x + 4} 150V${156 - h}M${x + 9} 150V${156 - h}" stroke="#a89878" stroke-width=".8"/><rect x="${x - 3}" y="150" width="20" height="5" fill="#d0c4a8" stroke="${ink}" stroke-width=".8"/>`; });
  s += C.sol(154, '#a08a5c', '#5a4628');
  // éboulis
  for (let i = 0; i < 22; i++) { const x = 180 + C.R() * 260, y = 150 + C.R() * 16, w = 5 + C.R() * 10; s += `<path d="M${f(x)} ${f(y)}l${f(w)} -2l2 ${f(w * .5)}l${f(-w)} 2Z" fill="${C.P(['#d6c29a', '#c8b088', '#b89c70'])}" stroke="${ink}" stroke-width=".6"/>`; }
  s += `<path d="M150 200L176 184L168 176L200 166L194 160L226 156" stroke="#1a120a" stroke-width="2.4" fill="none"/>`;
  s += `<ellipse cx="300" cy="120" rx="160" ry="40" fill="#e8d8b8" opacity=".3"/>`;
  s += C.perso(60, 194, 96, { c: SCN_PAL.noir, hd: 'tonsure', pose: 'genou', d: 1 }) + C.perso(110, 194, 92, { c: SCN_PAL.rose, hd: 'voile', pose: 'genou', d: 1 });
  s += C.perso(470, 194, 98, { c: SCN_PAL.blanc, m: SCN_PAL.viol, orfroi: OR, hd: 'mitre', pose: 'tient', it: 'crosse', d: -1 }) + C.perso(520, 192, 92, { c: SCN_PAL.brun, hd: 'capuche', pose: 'prie', d: -1 }) + C.perso(560, 194, 88, { c: SCN_PAL.vert, hd: 'nu', pose: 'leve', d: -1, barbe: true });
  return s;
 }

};
SCENES_ENL.conclave.fixe = true; // la fumée sort toujours du même côté
