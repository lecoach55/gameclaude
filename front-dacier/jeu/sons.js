// Front d'Acier — bruitages synthétisés (Web Audio, aucun fichier) : armes, explosions, ordres, ambiance.
'use strict';
FDA.sons = (function () {
  var ctx = null, maitre = null, bruit = null, coupe = false, ecoute = { x: 0, z: 0 }, dernier = {};
  try { coupe = localStorage.getItem('fda-son') === '0'; } catch (e) {}
  function init() {
    if (ctx || coupe) return;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    maitre = ctx.createGain(); maitre.gain.value = 0.55; maitre.connect(ctx.destination);
    var n = ctx.sampleRate * 1.5; bruit = ctx.createBuffer(1, n, ctx.sampleRate); var d = bruit.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  function souffle(dur, freq, q, vol, type, delai) {
    var t = ctx.currentTime + (delai || 0), s = ctx.createBufferSource(); s.buffer = bruit; s.playbackRate.value = 0.6 + Math.random() * 0.5;
    var f = ctx.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = freq; f.Q.value = q || 0.7;
    var g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(maitre); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  function grave(dur, f0, f1, vol, delai) {
    var t = ctx.currentTime + (delai || 0), o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    var g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(maitre); o.start(t); o.stop(t + dur + 0.05);
  }
  function jouer(nom, x, z) {
    if (coupe) return; init(); if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    var now = performance.now(), lim = { fusil: 35, mitrailleuse: 45, canon: 60, explosion: 70, missile: 120, obusier: 90 }[nom] || 0;
    if (dernier[nom] && now - dernier[nom] < lim) return; dernier[nom] = now;
    var d = x == null ? 0 : Math.hypot(x - ecoute.x, z - ecoute.z), att = Math.max(0.05, 1 / (1 + d / 350)), ret = Math.min(0.6, d / 1100);
    if (nom === 'fusil') souffle(0.12, 2600, 0.8, 0.16 * att, 'bandpass', ret);
    else if (nom === 'mitrailleuse') { for (var i = 0; i < 4; i++) souffle(0.09, 1800, 0.9, 0.18 * att, 'bandpass', ret + i * 0.07); }
    else if (nom === 'canon') { souffle(0.6, 900, 0.5, 0.5 * att, 'lowpass', ret); grave(0.5, 90, 35, 0.5 * att, ret); }
    else if (nom === 'obusier') { souffle(1.1, 700, 0.5, 0.6 * att, 'lowpass', ret); grave(0.9, 70, 25, 0.6 * att, ret); }
    else if (nom === 'missile') souffle(1.2, 1200, 2, 0.14 * att, 'bandpass', ret);
    else if (nom === 'explosion') { souffle(1.6, 500, 0.4, 0.7 * att, 'lowpass', ret); grave(1.2, 60, 22, 0.7 * att, ret); }
    else if (nom === 'ordre') { var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = 880; g.gain.setValueAtTime(0.04, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08); o.connect(g); g.connect(maitre); o.start(t); o.stop(t + 0.1); }
    else if (nom === 'clic') { souffle(0.04, 3000, 1, 0.08, 'highpass'); }
  }
  return {
    jouer: jouer, init: init,
    ecouter: function (x, z) { ecoute.x = x; ecoute.z = z; },
    basculer: function () { coupe = !coupe; try { localStorage.setItem('fda-son', coupe ? '0' : '1'); } catch (e) {} if (!coupe) init(); return !coupe; },
    actif: function () { return !coupe; }
  };
})();
