// Appliquer dans un jeu la LUT fabriquée par outils-communs/etalonnage_ref.py (lut.png : bande N×N tuiles, R en x, G en y, B = tuile).
// Deux usages :
//  1) Image calculée une fois (fond de combat, panorama, carte peinte) : Etalonnage.canvas(canvas, lutImg, force) — coût unique.
//  2) Three.js (chaque image) : const u = Etalonnage.uniforms(THREE, lutImg, force) ; dans onBeforeCompile d'un matériau,
//     shader.uniforms = {...shader.uniforms, ...u} ; shader.fragmentShader = Etalonnage.glsl(shader.fragmentShader) — la couleur finale
//     (après tone mapping et sRGB) passe dans la LUT : 2 lectures de texture par pixel. Mesurer avec banc.py avant d'en faire le défaut.
// La LUT s'embarque dans la page en base64 (≈ 15-30 Ko en PNG).
(function (racine) {
  function charger(src) { return new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ko; im.src = src; }); }
  function table(lutImg) { // Float32Array [b][g][r][3] lue une fois
    const n = lutImg.height, c = document.createElement('canvas'); c.width = n * n; c.height = n; const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(lutImg, 0, 0); const d = g.getImageData(0, 0, n * n, n).data, t = new Float32Array(n * n * n * 3);
    for (let b = 0; b < n; b++) for (let gg = 0; gg < n; gg++) for (let r = 0; r < n; r++) { const o = (gg * n * n + b * n + r) * 4, k = ((b * n + gg) * n + r) * 3; t[k] = d[o]; t[k + 1] = d[o + 1]; t[k + 2] = d[o + 2]; }
    return { n, t };
  }
  const CACHE = new WeakMap();
  function canvas(cv, lutImg, force = 1) {
    let T = CACHE.get(lutImg); if (!T) { T = table(lutImg); CACHE.set(lutImg, T); }
    const { n, t } = T, g = cv.getContext('2d'), im = g.getImageData(0, 0, cv.width, cv.height), d = im.data, m = n - 1;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const R = d[i] / 255 * m, G = d[i + 1] / 255 * m, B = d[i + 2] / 255 * m;
      const r0 = Math.min(m - 1, R | 0), g0 = Math.min(m - 1, G | 0), b0 = Math.min(m - 1, B | 0), fr = R - r0, fg = G - g0, fb = B - b0;
      for (let c = 0; c < 3; c++) {
        const v = (bb, gg, rr) => t[(((b0 + bb) * n + g0 + gg) * n + r0 + rr) * 3 + c];
        const x00 = v(0, 0, 0) + (v(0, 0, 1) - v(0, 0, 0)) * fr, x01 = v(0, 1, 0) + (v(0, 1, 1) - v(0, 1, 0)) * fr;
        const x10 = v(1, 0, 0) + (v(1, 0, 1) - v(1, 0, 0)) * fr, x11 = v(1, 1, 0) + (v(1, 1, 1) - v(1, 1, 0)) * fr;
        const y0 = x00 + (x01 - x00) * fg, y1 = x10 + (x11 - x10) * fg, val = y0 + (y1 - y0) * fb;
        d[i + c] = d[i + c] + force * (val - d[i + c]);
      }
    }
    g.putImageData(im, 0, 0); return cv;
  }
  function uniforms(THREE, lutImg, force = 1) {
    const tx = new THREE.Texture(lutImg); tx.needsUpdate = true; tx.minFilter = tx.magFilter = THREE.LinearFilter; tx.generateMipmaps = false; tx.colorSpace = THREE.NoColorSpace; tx.flipY = false;
    return { etLut: { value: tx }, etN: { value: lutImg.height }, etForce: { value: force } };
  }
  const GLSL_FN = `uniform sampler2D etLut;uniform float etN;uniform float etForce;
vec3 etalonner(vec3 c){c=clamp(c,0.,1.);float m=etN-1.;float b=c.b*m;float b0=floor(b),b1=min(b0+1.,m);vec2 uv=vec2((c.r*m+.5)/(etN*etN),(c.g*m+.5)/etN);
 vec3 a=texture2D(etLut,uv+vec2(b0/etN,0.)).rgb,d=texture2D(etLut,uv+vec2(b1/etN,0.)).rgb;return mix(c,mix(a,d,b-b0),etForce);}
`;
  function glsl(src) { // à la fin du fragment shader d'un matériau Three.js r150+ (après <colorspace_fragment>)
    return src.replace('void main() {', GLSL_FN + 'void main() {').replace(/#include <colorspace_fragment>/, '#include <colorspace_fragment>\n gl_FragColor.rgb=etalonner(gl_FragColor.rgb);');
  }
  racine.Etalonnage = { charger, canvas, uniforms, glsl, GLSL_FN };
})(typeof window !== 'undefined' ? window : globalThis);
