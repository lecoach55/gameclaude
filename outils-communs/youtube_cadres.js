// Références visuelles et transcriptions depuis YouTube, dans le navigateur intégré du Mac (outil javascript_tool du navigateur).
// Mode d'emploi (01/12/2026, ce qui a marché) :
//  1. navigate vers https://www.youtube.com/watch?v=ID&t=1500s (le &t= évite les publicités que déclenche un saut dans la vidéo)
//  2. javascript_exec : coller le contenu de ce fichier une fois (il définit window.YT_REF), puis `await YT_REF.pret()`
//  3. Transcription (pour les vidéos « comment faire ») : `await YT_REF.transcription()` → texte horodaté (bouton « Afficher la
//     transcription » ; l'API timedtext rend un fichier vide sans jeton, ne pas la tenter)
//  4. Images : `await YT_REF.planche([300,900,1500,...])` = mosaïque de moments pour repérer les bonnes scènes, puis
//     `await YT_REF.image(2400)` (image entière) ou `YT_REF.tuile(0,1,2)` (quart en pleine définition), puis l'action zoom du
//     navigateur sur la zone [0,0,innerWidth,innerWidth*9/16] : la capture arrive dans le dossier des résultats d'outils
//     (/tmp/claude-tool-results/…/mcp-remote-devices-blob-*.png), à recopier dans /home/claude/refs/<jeu>/ (JAMAIS dans le dépôt).
//  5. Mesurer : python3 outils-communs/video_refs.py --mesurer image.png (luminance, contraste, saturation, couleurs).
// 15/12 (ce qui a marché, plus rapide) : chaque seekTo dans la vidéo relance une publicité → pour aller ailleurs, préférer
//  `navigate` vers …&t=XXXs puis `await YT_REF.ici()` (attend la fin des pubs, met en pause, image entière) ; le bouton
//  « Ignorer » est .ytp-skip-ad-button (son texte n'est pas toujours dans innerText) ; `YT_REF.recadre(x,y,l)` = zone en
//  fractions de l'image (ex. recadre(.3,.1,.4) = 40 % de la largeur à partir de 30 %/10 %) en pleine définition ; tout
//  ce qui dure > 45 s dans un même javascript_exec expire (planche de 9 moments : trop long, en faire 3 par appel).
// Pièges : la vue du navigateur ne fait que ≈ 480 px de large → tuile() pour le détail ; ne jamais viser un temps au-delà de la
// durée (la vidéo suivante démarre toute seule) ; une image noire = vidéo pas encore décodée : rejouer 3 s puis pause.
window.YT_REF = (() => {
  const P = () => document.querySelector('#movie_player'), V = () => document.querySelector('video');
  const dodo = ms => new Promise(r => setTimeout(r, ms));
  function toile() { let c = document.getElementById('ytRefC'); if (!c) { c = document.createElement('canvas'); c.id = 'ytRefC'; document.body.appendChild(c); }
    c.style.cssText = `position:fixed;left:0;top:0;z-index:999999;background:#000;width:${innerWidth}px;height:${Math.round(innerWidth * 9 / 16)}px`; return c; }
  async function sansPub(max = 60) { const p = P(); for (let i = 0; i < max / 2 && p.classList.contains('ad-showing'); i++) {
      const b = document.querySelector('.ytp-skip-ad-button') || [...document.querySelectorAll('button')].find(e => /Ignorer|Skip/i.test(e.innerText || '')); if (b) b.click(); p.playVideo(); await dodo(1500); }
    return !p.classList.contains('ad-showing'); }
  async function pret() { await dodo(3000); const p = P(); p.mute(); p.setPlaybackQualityRange && p.setPlaybackQualityRange('hd2160');
    const refus = [...document.querySelectorAll('button')].find(e => /Tout refuser|Reject all/i.test(e.innerText || '')); if (refus) refus.click();
    const ok = await sansPub(); return { titre: p.getVideoData().title, duree: p.getDuration(), pub: !ok }; }
  async function aller(t) { const p = P(); p.seekTo(Math.min(t, p.getDuration() - 2), true); p.playVideo(); await dodo(2500); await sansPub(); p.pauseVideo(); await dodo(600); }
  async function image(t) { if (t != null) await aller(t); const v = V(), c = toile(); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); return [v.videoWidth, P().getCurrentTime()]; }
  function tuile(i, j, n) { const v = V(), c = toile(); const sw = v.videoWidth / n, sh = v.videoHeight / n; c.width = Math.round(sw); c.height = Math.round(sh); c.getContext('2d').drawImage(v, i * sw, j * sh, sw, sh, 0, 0, c.width, c.height); return 'ok'; }
  async function planche(ts) { const v = V(), c = toile(), n = Math.ceil(Math.sqrt(ts.length)); c.width = 1920; c.height = 1080; const g = c.getContext('2d');
    for (let k = 0; k < ts.length; k++) { await aller(ts[k]); g.drawImage(v, (k % n) * 1920 / n, Math.floor(k / n) * 1080 / n, 1920 / n, 1080 / n); g.fillStyle = '#ff0'; g.font = '28px sans-serif'; g.fillText(String(ts[k]), (k % n) * 1920 / n + 8, Math.floor(k / n) * 1080 / n + 30); }
    return 'ok'; }
  async function transcription(max = 20000) { P().pauseVideo(); const b = [...document.querySelectorAll('button')].find(e => /Afficher la transcription|Show transcript/i.test(e.innerText || e.getAttribute('aria-label') || ''));
    if (b) b.click(); await dodo(4000); const s = [...document.querySelectorAll('ytd-transcript-segment-renderer, transcript-segment-view-model')];
    return s.map(e => e.innerText.replace(/\s+/g, ' ').trim()).join('\n').slice(0, max); }
  async function ici() { const p = P(), v = V(); p.mute(); await sansPub(); for (let k = 0; k < 20 && !(v.readyState >= 3 && v.currentTime > .5); k++) { p.playVideo(); await dodo(800); }
    await dodo(1200); p.pauseVideo(); await dodo(400); return image(); }
  function recadre(x, y, l) { const v = V(), c = toile(), W = v.videoWidth, H = v.videoHeight; c.width = Math.round(W * l); c.height = Math.round(H * l); c.getContext('2d').drawImage(v, W * x, H * y, W * l, H * l, 0, 0, c.width, c.height); return 'ok'; }
  function cacher() { const c = document.getElementById('ytRefC'); if (c) c.style.display = 'none'; }
  return { pret, aller, image, tuile, planche, transcription, cacher, sansPub, ici, recadre };
})(); 'YT_REF prêt';
