// Front d'Acier — bruitages synthétisés (Web Audio, aucun fichier) : armes, explosions, ordres, ambiance.
'use strict';
FDA.sons = (function () {
  var ctx = null, maitre = null, bruit = null, coupe = false, ecoute = { x: 0, z: 0 }, dernier = {};
  try { coupe = localStorage.getItem('fda-son') === '0'; } catch (e) {}
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    if (coupe) return;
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
  // musique générative : nappes de cordes graves en ré mineur, bourdon, pulsation ; tambours graves en bataille
  var M = { on: false, mode: 'campagne', t: 0, pas: 0, bus: null };
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function busMus() {
    if (M.bus) return M.bus;
    M.bus = ctx.createGain(); M.bus.gain.value = 0; var rev = ctx.createConvolver(), n = Math.floor(ctx.sampleRate * 3), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (var c = 0; c < 2; c++) { var d = b.getChannelData(c); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5); }
    rev.buffer = b; var wet = ctx.createGain(); wet.gain.value = 0.45; M.bus.connect(maitre); M.bus.connect(rev); rev.connect(wet); wet.connect(maitre); return M.bus;
  }
  function nappe(t, notes, d, v) {
    var g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 0.4;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * 0.4); g.gain.linearRampToValueAtTime(0, t + d * 1.05);
    notes.forEach(function (m) { [-7, 7].forEach(function (dt) { var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = dt; o.connect(f); o.start(t); o.stop(t + d * 1.1); }); });
    f.connect(g); g.connect(M.bus);
  }
  function grave(t, m, v, dur) { var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = hz(m); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.8); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(g); g.connect(M.bus); o.start(t); o.stop(t + dur + 0.1); }
  function tambour(t, v) { var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.3); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5); o.connect(g); g.connect(M.bus); o.start(t); o.stop(t + 0.55); }
  var ACC = [[50, 57, 62, 65], [46, 53, 58, 62], [41, 48, 53, 57], [48, 55, 60, 64]]; // Rém, Si♭, Fa, Do
  function tic() {
    if (!M.on || !ctx) return;
    var actifM = !coupe && M.mode; M.bus.gain.setTargetAtTime(actifM ? (M.mode === 'bataille' ? 0.22 : 0.3) : 0, ctx.currentTime, 0.8);
    if (!actifM) return;
    var mes = 4.8; // une mesure
    while (M.t < ctx.currentTime + 1.5) {
      var a = ACC[Math.floor(M.pas / 2) % 4];
      if (M.pas % 2 === 0) { nappe(M.t, a.slice(1), mes * 2, 0.05); grave(M.t, a[0] - 12, 0.12, mes * 2); }
      if (M.mode === 'bataille') for (var k = 0; k < 8; k++) tambour(M.t + k * mes / 8, k % 4 === 0 ? 0.5 : k % 2 ? 0.18 : 0.3);
      else tambour(M.t, 0.12);
      M.t += mes; M.pas++;
    }
  }
  function musique(mode) {
    if (coupe) { M.mode = mode; return; }
    init(); if (!ctx) return; busMus(); M.mode = mode;
    if (!M.on) { M.on = true; M.t = ctx.currentTime + 0.3; setInterval(tic, 300); }
  }
  return {
    jouer: jouer, init: init, musique: musique,
    ecouter: function (x, z) { ecoute.x = x; ecoute.z = z; },
    basculer: function () { coupe = !coupe; try { localStorage.setItem('fda-son', coupe ? '0' : '1'); } catch (e) {} if (!coupe) init(); return !coupe; },
    actif: function () { return !coupe; }
  };
})();
