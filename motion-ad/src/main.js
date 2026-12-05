// KM Fotografía — motion ad 2026 · deterministic timeline: every frame is f(t)
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ================================================================ format */
const Q = new URLSearchParams(location.search);
const W = +(Q.get('w') || 1080), H = +(Q.get('h') || 1920);
const ASP = W / H;
const FMT = ASP < 0.8 ? 'portrait' : ASP > 1.25 ? 'landscape' : 'square';
const U = Math.min(W, H) / 100;
const S = W / 1080;                       // px scale for 2D effects
const DURATION = 30;
const root = document.documentElement.style;
root.setProperty('--W', W + 'px'); root.setProperty('--H', H + 'px'); root.setProperty('--u', U + 'px');
document.body.classList.add(FMT);
const F = (o) => o[FMT];

/* ================================================================ easing */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  lin: x => x,
  cubicIn: x => x * x * x,
  cubicOut: x => 1 - Math.pow(1 - x, 3),
  cubicInOut: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
  quintOut: x => 1 - Math.pow(1 - x, 5),
  quintInOut: x => x < .5 ? 16 * x ** 5 : 1 - Math.pow(-2 * x + 2, 5) / 2,
  expoOut: x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x),
  expoIn: x => x <= 0 ? 0 : Math.pow(2, 10 * x - 10),
  expoInOut: x => x <= 0 ? 0 : x >= 1 ? 1 : x < .5 ? Math.pow(2, 20 * x - 10) / 2 : (2 - Math.pow(2, -20 * x + 10)) / 2,
  sineInOut: x => -(Math.cos(Math.PI * x) - 1) / 2,
  backOut: x => { const s = 1.4; return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); },
};
// damped spring (stiffness ~300, damping ~20) — returns 0→1 with soft overshoot
function spring(dt, k = 300, c = 20) {
  if (dt <= 0) return 0;
  const w = Math.sqrt(k), z = c / (2 * w), wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * dt) * (Math.cos(wd * dt) + (z * w / wd) * Math.sin(wd * dt));
}
const mix = (a, b, k) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * k) : a + (b - a) * k;
// keyframes: [[time, value, ease?], ...]
function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e] = keys[i], [t0, v0] = keys[i - 1];
    if (t <= t1) return mix(v0, v1, (e || E.cubicInOut)((t - t0) / (t1 - t0)));
  }
  return keys[keys.length - 1][1];
}
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
const cop = n => '$' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/* ================================================================ renderer */
const glc = document.getElementById('gl');
glc.width = W; glc.height = H;
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
scene.environmentIntensity = 0.75;
const camera = new THREE.PerspectiveCamera(30, ASP, 0.1, 300);

const hemi = new THREE.HemisphereLight(0xffffff, 0xcfc3d8, 0.55); scene.add(hemi);
const key = new THREE.DirectionalLight(0xfff3e8, 2.1); key.position.set(-5, 7, 9); scene.add(key);
const rim = new THREE.DirectionalLight(0xd9e4ff, 1.3); rim.position.set(6, 4, -7); scene.add(rim);

/* ================================================================ textures */
const loadImg = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function tex(c, { srgb = true, aniso = 8 } = {}) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; }
function coverDraw(ctx, img, x, y, w, h, fy = .35, fx = .5) {
  const ir = img.width / img.height, r = w / h; let sw, sh, sx, sy;
  if (ir > r) { sh = img.height; sw = sh * r; sx = (img.width - sw) * fx; sy = 0; }
  else { sw = img.width; sh = sw / r; sx = 0; sy = (img.height - sh) * fy; }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}
function paperNoise(ctx, w, h, amt = 10, seed = 7) {
  const r = rng(seed), id = ctx.getImageData(0, 0, w, h), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - .5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(id, 0, 0);
}
const PH = {
  cover: 'a18_003c9bc5', p1: 'a03_b48485ee', p2L: 'a17_8bbe2129', p2R: 'a07_a27b3a93', p3L: 'a01_26bfd4ef', p3a: 'a15_3c18b416', p3b: 'a37_2498ec89',
  pr20: 'a04_35e8adf4', pr15: 'a30_177369c9', pr10: 'a12_f242b561', pol1: 'a35_967f8d47', pol2: 'a16_e25d340b', pol3: 'a13_1f2355ff',
  f1: 'a00_a98710f6', f2: 'a05_84a1bff5', f3: 'a29_2e525c7a', f4: 'a08_793862b8', f5: 'a02_384e5057', f6: 'a10_47c74fb0',
};
const IMG = {};

function photoSquare(img, fy) { const c = mkCanvas(1024, 1024), x = c.getContext('2d'); coverDraw(x, img, 0, 0, 1024, 1024, fy); return c; }
function pageCanvas(kind, a, b) {
  const c = mkCanvas(1024, 1024), x = c.getContext('2d');
  x.fillStyle = '#fbf8f3'; x.fillRect(0, 0, 1024, 1024); paperNoise(x, 1024, 1024, 6, 3);
  if (kind === 'bleed') coverDraw(x, a, 0, 0, 1024, 1024, .3);
  if (kind === 'inset') {
    coverDraw(x, a, 120, 110, 784, 704, .28);
    x.fillStyle = 'rgba(24,35,70,.55)'; x.font = '800 22px Manrope'; x.letterSpacing = '7px'; x.textAlign = 'center';
    x.fillText('KM. FOTOGRAFÍA', 512, 900);
  }
  if (kind === 'two') { coverDraw(x, a, 70, 150, 430, 640, .3); coverDraw(x, b, 524, 150, 430, 640, .3); }
  if (kind === 'endpaper') {
    x.fillStyle = 'rgba(24,35,70,.10)'; x.font = '160px "DM Serif Display"'; x.textAlign = 'center'; x.letterSpacing = '-12px';
    x.fillText('KM.', 512, 560);
  }
  return c;
}
function printCanvas(img, wcm, hcm, fy = .3) {
  const k = 60, w = wcm * k, h = hcm * k, b = Math.round(Math.min(w, h) * .045);
  const c = mkCanvas(w, h), x = c.getContext('2d');
  x.fillStyle = '#fdfbf7'; x.fillRect(0, 0, w, h); coverDraw(x, img, b, b, w - 2 * b, h - 2 * b, fy); return c;
}
function polaroidCanvas(img) {
  const c = mkCanvas(560, 680), x = c.getContext('2d');
  x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, 560, 680); paperNoise(x, 560, 680, 5, 11); coverDraw(x, img, 34, 34, 492, 492, .25); return c;
}
function fabricCanvas() {
  const n = 512, c = mkCanvas(n, n), x = c.getContext('2d'), r = rng(42);
  x.fillStyle = '#e8e8e8'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < n; i += 2) { x.fillStyle = `rgba(255,255,255,${.06 + r() * .08})`; x.fillRect(0, i, n, 1); x.fillStyle = `rgba(0,0,0,${.04 + r() * .06})`; x.fillRect(i, 0, 1, n); }
  paperNoise(x, n, n, 26, 9); return c;
}
function edgeCanvas() { // page block edges: fine stacked lines
  const c = mkCanvas(64, 256), x = c.getContext('2d'); x.fillStyle = '#f6f1ea'; x.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 256; i += 4) { x.fillStyle = 'rgba(120,100,90,.18)'; x.fillRect(0, i, 64, 1); }
  return c;
}
function shadowCanvas(rr = .18) {
  const n = 256, c = mkCanvas(n, n), x = c.getContext('2d');
  x.filter = 'blur(26px)'; x.fillStyle = '#000';
  const p = 60; x.beginPath(); x.roundRect(p, p, n - 2 * p, n - 2 * p, (n - 2 * p) * rr); x.fill(); return c;
}
function stampCardCanvas() {
  const w = 2048, h = 1152, c = mkCanvas(w, h), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#fdf7ee'); g.addColorStop(1, '#f1e3d3');
  x.fillStyle = g; x.fillRect(0, 0, w, h); paperNoise(x, w, h, 7, 5);
  x.textBaseline = 'alphabetic';
  x.fillStyle = '#1b2444'; x.font = '170px "DM Serif Display"'; x.letterSpacing = '-14px'; x.fillText('KM', 130, 250);
  const kmW = x.measureText('KM').width; x.fillStyle = '#ea6113'; x.fillText('.', 130 + kmW + 4, 250);
  x.fillStyle = '#1b2444'; x.font = '800 46px Manrope'; x.letterSpacing = '13px'; x.fillText('FOTOGRAFÍA', 130 + kmW + 70, 218);
  x.fillStyle = '#8b5a38'; x.font = '800 40px Manrope'; x.letterSpacing = '9px'; x.textAlign = 'right'; x.fillText('TARJETA DE SELLOS', w - 130, 218);
  x.textAlign = 'left'; x.fillStyle = 'rgba(27,36,68,.16)'; x.fillRect(130, 300, w - 260, 3);
  for (let i = 0; i < 5; i++) {
    const cx = 330 + i * 347, cy = 640;
    x.setLineDash([14, 12]); x.lineWidth = 6; x.strokeStyle = 'rgba(27,36,68,.28)'; x.beginPath(); x.arc(cx, cy, 138, 0, Math.PI * 2); x.stroke(); x.setLineDash([]);
    x.fillStyle = 'rgba(27,36,68,.32)'; x.font = '700 64px Manrope'; x.letterSpacing = '0px'; x.textAlign = 'center'; x.fillText(String(i + 1), cx, cy + 22);
  }
  x.textAlign = 'left'; x.fillStyle = '#1b2444'; x.font = 'italic 92px "DM Serif Display"'; x.letterSpacing = '-2px'; x.fillText('Sesión de regalo', 130, 1010);
  x.textAlign = 'right'; x.fillStyle = 'rgba(27,36,68,.66)'; x.font = '700 42px Manrope'; x.letterSpacing = '1px'; x.fillText('20 fotos al completar 5 sellos', w - 130, 1000);
  return c;
}
function stampCanvas(seed) {
  const n = 512, c = mkCanvas(n, n), x = c.getContext('2d'), r = rng(seed);
  x.strokeStyle = '#ea6113'; x.fillStyle = '#ea6113';
  x.lineWidth = 20; x.beginPath(); x.arc(256, 256, 218, 0, Math.PI * 2); x.stroke();
  x.lineWidth = 5; x.beginPath(); x.arc(256, 256, 186, 0, Math.PI * 2); x.stroke();
  x.font = '210px "DM Serif Display"'; x.letterSpacing = '-18px'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('KM.', 262, 268);
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900; i++) { x.globalAlpha = .25 + r() * .6; x.beginPath(); x.arc(r() * n, r() * n, r() * 3.2 + .4, 0, Math.PI * 2); x.fill(); }
  return c;
}
function noiseTile(seed) {
  const n = 256, c = mkCanvas(n, n), x = c.getContext('2d'), id = x.createImageData(n, n), r = rng(seed);
  for (let i = 0; i < id.data.length; i += 4) { const v = r() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  x.putImageData(id, 0, 0); return c;
}

/* ================================================================ materials & builders */
const M = {};
function photoMat(c, opts = {}) { return new THREE.MeshPhysicalMaterial({ map: tex(c), roughness: .42, clearcoat: .25, clearcoatRoughness: .3, ...opts }); }

const sweepMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uPos: { value: -1 }, uAmp: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 vUv; uniform float uPos; uniform float uAmp;
    void main(){ float d=(vUv.x*0.82+vUv.y*0.58)-uPos;
      float a=exp(-d*d*90.)*0.32+exp(-pow(d+0.1,2.)*1400.)*0.3;
      gl_FragColor=vec4(vec3(1.0,0.98,0.96)*a*uAmp,1.); }`,
});

const BW = 3, BH = 3, BC = .055, BP = .13, BT = BC + BP + BC, PAGE_N = 40;
function makeBook() {
  const g = new THREE.Group(); const center = new THREE.Group(); g.add(center);
  const fabric = M.fabric;
  const back = new THREE.Mesh(new RoundedBoxGeometry(BW + .05, BH + .07, BC, 3, .02), fabric); back.position.set(BW / 2 + .01, 0, BC / 2); center.add(back);
  const spine = new THREE.Mesh(new RoundedBoxGeometry(.09, BH + .07, BT + .004, 3, .035), fabric); spine.position.set(-.02, 0, BT / 2); center.add(spine);
  const block = new THREE.Mesh(new THREE.BoxGeometry(BW - .06, BH - .05, BP), [M.edgeSide, M.edgeSide, M.edgeTop, M.edgeTop, M.paperTop, M.paperTop]);
  block.position.set((BW - .06) / 2 + .01, 0, BC + BP / 2); center.add(block);
  // static third page (top of block)
  const pg3 = new THREE.Mesh(new THREE.PlaneGeometry(BW - .1, BH - .1), M.page3); pg3.position.set((BW - .1) / 2 + .02, 0, BC + BP + .0015); center.add(pg3);
  // flipping pages
  const pages = [];
  [[M.page1F, M.page1B], [M.page2F, M.page2B]].forEach(([mf, mb], i) => {
    const piv = new THREE.Group(); piv.position.set(.02, 0, BC + BP); center.add(piv);
    const geo = new THREE.PlaneGeometry(BW - .1, BH - .1, PAGE_N, 1);
    const fr = new THREE.Mesh(geo, mf), bk = new THREE.Mesh(geo, mb); piv.add(fr, bk);
    pages.push({ piv, geo, i }); bendPage(geo, 0, 0);
  });
  // cover
  const coverPiv = new THREE.Group(); coverPiv.position.set(0, 0, BC + BP); center.add(coverPiv);
  const cover = new THREE.Mesh(new RoundedBoxGeometry(BW + .05, BH + .07, BC, 3, .02), fabric); cover.position.set(BW / 2 + .01, 0, BC / 2); coverPiv.add(cover);
  const glass = new THREE.Mesh(new RoundedBoxGeometry(BW - .2, BH - .2, .022, 2, .008), [M.glassEdge, M.glassEdge, M.glassEdge, M.glassEdge, M.coverPhoto, M.glassEdge]);
  glass.position.set(BW / 2 + .02, 0, BC + .011); coverPiv.add(glass);
  const sweep = new THREE.Mesh(new THREE.PlaneGeometry(BW - .2, BH - .2), sweepMat()); sweep.position.set(BW / 2 + .02, 0, BC + .0235); coverPiv.add(sweep);
  const endp = new THREE.Mesh(new THREE.PlaneGeometry(BW - .02, BH), M.endpaper); endp.rotation.y = Math.PI; endp.position.set(BW / 2 + .01, 0, -.0012); coverPiv.add(endp);
  return { g, center, coverPiv, pages, sweep, glass };
}
function bendPage(geo, p, curl) {
  const pos = geo.attributes.position, Wp = BW - .1, N = PAGE_N, ds = Wp / N;
  const th0 = Math.PI * p, c = curl * Math.sin(Math.PI * p);
  const X = [0], Z = [0];
  for (let i = 1; i <= N; i++) { const s = (i - .5) / N; const a = th0 - c * Math.pow(s, 1.6); X[i] = X[i - 1] + Math.cos(a) * ds; Z[i] = Z[i - 1] + Math.sin(a) * ds; }
  for (let iy = 0; iy <= 1; iy++) for (let ix = 0; ix <= N; ix++) { const k = iy * (N + 1) + ix; pos.setX(k, X[ix]); pos.setZ(k, Z[ix]); }
  pos.needsUpdate = true; geo.computeVertexNormals();
}
function setBook(b, { open = 0, flips = [0, 0], center = 0 }) {
  b.center.position.set(lerp(-BW / 2, 0, center), 0, -BT / 2);
  b.coverPiv.rotation.y = -Math.PI * open;
  b.pages.forEach((pg, i) => {
    const p = flips[i];
    bendPage(pg.geo, p, .55);
    const offUn = [.0045, .003][i], offFl = [.003, .0045][i];
    pg.piv.position.z = BC + BP + lerp(offUn, offFl, p > .5 ? 1 : 0) + Math.sin(Math.PI * p) * .01;
    pg.piv.visible = open > .02;
  });
}
function blobShadow(w, h, color = 0x2a2350) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: M.shadowTex, color, transparent: true, opacity: .3, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.scale.set(w, h, 1); m.renderOrder = -1; return m;
}
function slab(w, h, d, front, side) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, side, side, front, side]); }

/* ================================================================ scene graph */
let hero, lay = {}, floaters, card, stamps = [];
const VIS = {};

async function build() {
  await Promise.all([
    document.fonts.load('800 40px Manrope'), document.fonts.load('700 40px Manrope'), document.fonts.load('600 40px Manrope'), document.fonts.load('500 40px Manrope'),
    document.fonts.load('40px "DM Serif Display"'), document.fonts.load('italic 40px "DM Serif Display"'),
  ]);
  await Promise.all(Object.entries(PH).map(async ([k, f]) => { IMG[k] = await loadImg(`assets/photos/${f}.jpg`); }));

  const fab = tex(fabricCanvas(), { srgb: false }); fab.wrapS = fab.wrapT = THREE.RepeatWrapping; fab.repeat.set(3, 3);
  M.fabric = new THREE.MeshPhysicalMaterial({ color: 0x0b6447, roughness: .78, sheen: 1, sheenRoughness: .38, sheenColor: new THREE.Color(0x58d6a6), bumpMap: fab, bumpScale: .6, map: fab });
  M.coverPhoto = new THREE.MeshPhysicalMaterial({ map: tex(photoSquare(IMG.cover, .2)), roughness: .12, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.1 });
  M.glassEdge = new THREE.MeshPhysicalMaterial({ color: 0xdff3ea, roughness: .05, metalness: 0, clearcoat: 1, transparent: true, opacity: .85 });
  const et = tex(edgeCanvas()); M.edgeSide = new THREE.MeshStandardMaterial({ map: et, roughness: .8 });
  const et2 = tex(edgeCanvas()); et2.rotation = Math.PI / 2; et2.center.set(.5, .5); M.edgeTop = new THREE.MeshStandardMaterial({ map: et2, roughness: .8 });
  M.paperTop = new THREE.MeshStandardMaterial({ color: 0xf8f4ee, roughness: .7 });
  const pm = (c, back) => { const t = tex(c); if (back) { t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; } return new THREE.MeshPhysicalMaterial({ map: t, roughness: .38, clearcoat: .35, clearcoatRoughness: .25, side: back ? THREE.BackSide : THREE.FrontSide }); };
  M.page1F = pm(pageCanvas('bleed', IMG.p1)); M.page1B = pm(pageCanvas('bleed', IMG.p2L), true);
  M.page2F = pm(pageCanvas('inset', IMG.p2R)); M.page2B = pm(pageCanvas('bleed', IMG.p3L), true);
  M.page3 = pm(pageCanvas('two', IMG.p3a, IMG.p3b));
  M.endpaper = new THREE.MeshStandardMaterial({ map: tex(pageCanvas('endpaper')), roughness: .85 });
  M.shadowTex = tex(shadowCanvas());
  M.white = new THREE.MeshStandardMaterial({ color: 0xfbf9f5, roughness: .6 });

  /* hero book (S1–S4, S8) */
  hero = makeBook(); scene.add(hero.g);
  hero.shadow = blobShadow(1, 1); scene.add(hero.shadow);

  /* flat lay (S5) */
  lay.g = new THREE.Group(); scene.add(lay.g);
  const tall = FMT === 'portrait';
  const P = tall ? {
    box: [-1.5, 2.45, -7], book: [1.55, 1.2, 9], p20: [-1.95, -2.05, 11], p15: [-.15, -2.95, -6], p10: [1.35, -3.75, 8],
    pol: [2.25, -2.0], card: [-.25, -.45, -4],
  } : {
    box: [-2.15, 1.55, -7], book: [1.45, 1.75, 8], p20: [-3.35, -1.75, 10], p15: [-1.3, -2.35, -6], p10: [.2, -2.75, 6],
    pol: [3.05, -1.6], card: [1.3, -.5, -4],
  };
  lay.P = P;
  const place = (obj, [x, y, r], h = 0) => { obj.position.set(x, h, -y); obj.rotation.y = r * Math.PI / 180; obj.userData.rest = { x, y, h, r }; };
  const items = [];
  // gift box with bow
  {
    const box = new THREE.Group();
    const mBox = new THREE.MeshPhysicalMaterial({ color: 0xc9b2c6, roughness: .72, sheen: .5, sheenColor: new THREE.Color(0xffffff), transparent: true });
    const mRib = new THREE.MeshPhysicalMaterial({ color: 0x0a7350, roughness: .3, sheen: 1, sheenColor: new THREE.Color(0x8ff0c8), sheenRoughness: .3, clearcoat: .4, transparent: true });
    const base = new THREE.Mesh(new RoundedBoxGeometry(3.15, .55, 3.15, 3, .05), mBox); base.position.y = .275; box.add(base);
    const lid = new THREE.Mesh(new RoundedBoxGeometry(3.3, .3, 3.3, 3, .06), mBox); lid.position.y = .66; box.add(lid);
    const r1 = new THREE.Mesh(new RoundedBoxGeometry(.42, .33, 3.34, 2, .03), mRib); r1.position.y = .665; box.add(r1);
    const r2 = new THREE.Mesh(new RoundedBoxGeometry(3.34, .33, .42, 2, .03), mRib); r2.position.y = .665; box.add(r2);
    [-1, 1].forEach(s => {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(.46, .12, 14, 48), mRib);
      loop.scale.set(1.15, 1, .62); loop.rotation.set(Math.PI / 2 - .32 * s * 0, 0, 0); loop.rotation.x = Math.PI / 2; loop.rotation.y = s * .28;
      loop.position.set(s * .52, .92, 0); box.add(loop);
      const tail = new THREE.Mesh(new RoundedBoxGeometry(.34, .04, 1.25, 2, .015), mRib); tail.position.set(s * .38, .83, .62); tail.rotation.y = s * .45; box.add(tail);
    });
    const knot = new THREE.Mesh(new RoundedBoxGeometry(.42, .26, .38, 3, .1), mRib); knot.position.y = .93; box.add(knot);
    place(box, P.box); box.userData.shadow = [3.9, 3.9, 0, .5]; box.userData.delay = 0; box.userData.label = 'tgBox'; box.userData.anchor = new THREE.Vector3(1.2, .8, 1.2);
    items.push(box);
  }
  // closed book
  {
    const b = makeBook(); setBook(b, {}); b.g.userData.book = b; const wrap = new THREE.Group(); b.g.rotation.x = -Math.PI / 2; b.g.position.y = BT / 2; wrap.add(b.g);
    place(wrap, P.book); wrap.userData.shadow = [3.7, 3.7, 0, .45]; wrap.userData.delay = .12; items.push(wrap); lay.book = b;
  }
  // prints
  const mkPrint = (img, w, h, fy, label, delay) => {
    const m = slab(w / 10, h / 10, .012, photoMat(printCanvas(img, w, h, fy), { transparent: true }), new THREE.MeshStandardMaterial({ color: 0xfdfbf7, roughness: .6, transparent: true }));
    m.rotation.x = -Math.PI / 2; m.position.y = .006; const wrap = new THREE.Group(); wrap.add(m);
    wrap.userData = { shadow: [w / 10 + .55, h / 10 + .55, 0, .38], delay, label, anchor: new THREE.Vector3(w / 20 * .7, 0, -h / 20 * .75) };
    return wrap;
  };
  const p20 = mkPrint(IMG.pr20, 20, 30, .25, 'tg20', .24); place(p20, P.p20); items.push(p20);
  const p15 = mkPrint(IMG.pr15, 15, 20, .2, 'tg15', .32); place(p15, P.p15); items.push(p15);
  const p10 = mkPrint(IMG.pr10, 10, 15, .3, 'tg10', .40); place(p10, P.p10); items.push(p10);
  // polaroids
  [[IMG.pol1, -16, -.55, .4], [IMG.pol2, -2, 0, .2], [IMG.pol3, 13, .55, -.05]].forEach(([img, r, dx, dy], i) => {
    const m = slab(.92, 1.12, .014, photoMat(polaroidCanvas(img), { transparent: true }), new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: .6, transparent: true }));
    m.rotation.x = -Math.PI / 2; m.position.y = .007 + i * .016; const wrap = new THREE.Group(); wrap.add(m);
    place(wrap, [P.pol[0] + dx, P.pol[1] + dy, r]); wrap.userData.shadow = [1.4, 1.6, 0, .32]; wrap.userData.delay = .48 + i * .07; items.push(wrap);
  });
  // stamp card (shared S5 → S6)
  {
    card = new THREE.Group();
    const cm = new THREE.Mesh(new RoundedBoxGeometry(2.4, 1.35, .03, 3, .012), [M.white, M.white, M.white, M.white, new THREE.MeshPhysicalMaterial({ map: tex(stampCardCanvas()), roughness: .55, clearcoat: .25, clearcoatRoughness: .4 }), M.white]);
    card.add(cm);
    for (let i = 0; i < 5; i++) {
      const sm = new THREE.Mesh(new THREE.PlaneGeometry(.42, .42), new THREE.MeshStandardMaterial({ map: tex(stampCanvas(31 + i * 7)), transparent: true, roughness: .7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      const u = (330 + i * 347) / 2048, v = 640 / 1152;
      sm.position.set((u - .5) * 2.4, (.5 - v) * 1.35, .0165); sm.userData.rot = [-.2, .15, -.08, .22, -.12][i];
      card.add(sm); stamps.push(sm);
    }
    card.userData.mesh = cm;
    scene.add(card);
    lay.cardShadow = blobShadow(1, 1); scene.add(lay.cardShadow);
  }
  items.forEach(it => { lay.g.add(it); const s = blobShadow(it.userData.shadow[0], it.userData.shadow[1]); s.material.opacity = it.userData.shadow[3]; lay.g.add(s); it.userData.sh = s; });
  lay.items = items;

  /* S7 floaters */
  floaters = new THREE.Group(); scene.add(floaters);
  const fl = [[IMG.f1, -3.4, 1.4, -6, .2], [IMG.f2, 3.5, 2.6, -7.5, -.25], [IMG.f3, -3.1, -4.2, -5.5, -.15], [IMG.f4, 3.2, -2.4, -6.5, .3]];
  fl.forEach(([img, x, y, z, r], i) => {
    const m = slab(1.6, 2.4, .02, photoMat(printCanvas(img, 20, 30, .25)), M.white);
    m.position.set(x, y, z); m.rotation.z = r; m.userData = { x, y, z, r, i }; floaters.add(m);
  });
}

/* ================================================================ DOM refs + split text */
const $ = id => document.getElementById(id);
const blocks = {};
function splitAll() {
  document.querySelectorAll('[data-split]').forEach(el => {
    const words = el.textContent.trim().split(/\s+/); el.textContent = '';
    words.forEach((w, i) => { const m = document.createElement('span'); m.className = 'm'; const s = document.createElement('span'); s.className = 'w'; s.textContent = w; m.appendChild(s); el.appendChild(m); if (i < words.length - 1) el.appendChild(document.createTextNode(' ')); });
  });
  document.querySelectorAll('.blk').forEach(b => { blocks[b.id] = { el: b, lines: [...b.querySelectorAll('[data-split]')].map(l => [...l.querySelectorAll('.w')]) }; });
}
function fitBlocks() {
  Object.values(blocks).forEach(({ el }) => {
    const maxW = el.clientWidth; let worst = 1;
    el.querySelectorAll('.h1,.h2,.sub,.sub2,.eyebrow,.stats').forEach(c => { const sw = c.scrollWidth; if (sw > maxW) worst = Math.min(worst, maxW / sw); });
    if (worst < 1) el.querySelectorAll('.h1,.h2,.sub,.sub2,.eyebrow,.num,.lbl').forEach(c => { c.style.fontSize = parseFloat(getComputedStyle(c).fontSize) * worst * .98 + 'px'; });
  });
}
// word-mask reveal: words rise in with expo-out + focus pull, leave upward
function lines(id, t, tIn, tOut, { st = .065, lg = .14, dur = .8, od = .42 } = {}) {
  const b = blocks[id]; let k = 0, last = 0;
  b.lines.forEach((ws, li) => ws.forEach((w, wi) => {
    const d = tIn + li * lg + wi * st;
    const pi = E.expoOut(prog(t, d, d + dur));
    const o0 = tOut + k * .028, po = tOut == null ? 0 : E.expoIn(prog(t, o0, o0 + od));
    last = Math.max(last, tOut == null ? 99 : o0 + od);
    const y = (1 - pi) * 112 - po * 112, bl = (1 - pi) * 1.1 + po * .8;
    w.style.transform = `translate3d(0,${y.toFixed(2)}%,0) rotate(${((1 - pi) * 7).toFixed(2)}deg)`;
    w.style.opacity = (clamp(pi * 1.6) * (1 - po)).toFixed(3);
    w.style.filter = bl > .02 ? `blur(${(bl * U * .9).toFixed(2)}px)` : 'none';
    k++;
  }));
  b.el.style.visibility = (t < tIn - .02 || t > last + .02) ? 'hidden' : 'visible';
}
function popEl(el, t, tIn, tOut, { from = 30, scale = .9 } = {}) {
  const pi = clamp(spring(t - tIn, 260, 22), 0, 1.2), po = tOut == null ? 0 : E.expoIn(prog(t, tOut, tOut + .35));
  const vis = t >= tIn && (tOut == null || t < tOut + .36);
  el.style.visibility = vis ? 'visible' : 'hidden';
  el.style.opacity = (clamp((t - tIn) / .18) * (1 - po)).toFixed(3);
  return { pi, po, vis, y: (1 - pi) * from * U / 10 - po * 20 * U / 10, s: lerp(scale, 1, pi) - po * .06 };
}

/* ================================================================ camera rig */
const tmpV = new THREE.Vector3(), tmpU = new THREE.Vector3();
const FOV = F({ portrait: 42, square: 32, landscape: 26 });
function setCam({ target, d, az = 0, el = 0, roll = 0, ax = .5, ay = .5, pos = null, up = null }) {
  if (pos) camera.position.copy(pos);
  else camera.position.set(target.x + d * Math.sin(az) * Math.cos(el), target.y + d * Math.sin(el), target.z + d * Math.cos(az) * Math.cos(el));
  if (up) camera.up.copy(up);
  else {
    const f = tmpV.copy(target).sub(camera.position).normalize();
    const u = tmpU.set(-Math.sin(az) * Math.sin(el), Math.cos(el), -Math.cos(az) * Math.sin(el));
    const fx = new THREE.Vector3().crossVectors(f, u);
    camera.up.copy(u.multiplyScalar(Math.cos(roll)).add(fx.multiplyScalar(Math.sin(roll))));
  }
  camera.fov = FOV; camera.aspect = ASP;
  camera.setViewOffset(W, H, (.5 - ax) * W, (.5 - ay) * H, W, H);
  camera.lookAt(target); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}
function toScreen(v) { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; }

/* ================================================================ backgrounds */
const BG = {
  paper: ['#ffffff', '#efe6dd', '#c9b7a8'],
  lavender: ['#a9b0e6', '#6d76b8', '#3c4380'],
  blush: ['#fbeef3', '#e2c3d2', '#8a5a74'],
  cream: ['#fffaf4', '#eadfd3', '#9c8270'],
  lilac: ['#f3eff8', '#d8cfe6', '#6c5f8a'],
  tangerine: ['#ffa24a', '#ea6113', '#9a3405'],
  cobalt: ['#6c82d6', '#2f3f86', '#18205a'],
};
const grad = (k, cx = 50, cy = 46) => `radial-gradient(120% 90% at ${cx}% ${cy}%, ${BG[k][0]} 0%, ${BG[k][1]} 100%)`;
function setBg(base, reveal, r, cx, cy) {
  $('bgBase').style.background = grad(base);
  const rv = $('bgReveal');
  if (reveal && r > 0) { rv.style.display = 'block'; rv.style.background = grad(reveal); rv.style.clipPath = `circle(${r.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`; }
  else rv.style.display = 'none';
  const tint = BG[r > Math.hypot(W, H) ? reveal : base][2];
  $('vignette').style.background = `radial-gradient(130% 100% at 50% 45%, transparent 55%, ${tint}38 100%)`;
}
const DIAG = Math.hypot(W, H);

/* ================================================================ 2D fx: iris, lines, sparks */
const fx = $('fx'); fx.width = W; fx.height = H; const fctx = fx.getContext('2d');
function iris(a, rot) { // a: 0 closed → 1 open
  if (a >= 1) return;
  const N = 7, R = a * DIAG * .62, cx = W / 2, cy = H / 2, BIG = DIAG * 2, P = [];
  for (let i = 0; i < N; i++) { const t = rot + i * Math.PI * 2 / N; P.push([cx + Math.cos(t) * R, cy + Math.sin(t) * R]); }
  const d = i => { const p = P[i], q = P[(i + 1) % N]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
  for (let i = 0; i < N; i++) {
    const p0 = P[i], p1 = P[(i + 1) % N], di = d(i), dp = d((i + N - 1) % N);
    const safe = R < 1 ? [Math.cos(rot + i * Math.PI * 2 / N + Math.PI / 2), Math.sin(rot + i * Math.PI * 2 / N + Math.PI / 2)] : null;
    const a1 = safe || di, a0 = safe ? [Math.cos(rot + (i - 1) * Math.PI * 2 / N + Math.PI / 2), Math.sin(rot + (i - 1) * Math.PI * 2 / N + Math.PI / 2)] : dp;
    fctx.beginPath(); fctx.moveTo(p0[0], p0[1]); fctx.lineTo(p1[0], p1[1]);
    fctx.lineTo(p1[0] + a1[0] * BIG, p1[1] + a1[1] * BIG); fctx.lineTo(p0[0] + a0[0] * BIG, p0[1] + a0[1] * BIG); fctx.closePath();
    const g = fctx.createLinearGradient(p0[0], p0[1], p0[0] + a0[0] * W * .8, p0[1] + a0[1] * W * .8);
    const l = i % 2 ? 0 : 1; g.addColorStop(0, l ? '#ff8a3d' : '#f77a2a'); g.addColorStop(1, l ? '#e2560c' : '#d84f0a');
    fctx.fillStyle = g; fctx.fill();
    fctx.strokeStyle = 'rgba(255,214,180,.55)'; fctx.lineWidth = 2.2 * S; fctx.beginPath(); fctx.moveTo(p1[0], p1[1]); fctx.lineTo(p1[0] + a1[0] * BIG, p1[1] + a1[1] * BIG); fctx.stroke();
  }
  // inner ring highlight
  if (R > 2) { fctx.strokeStyle = 'rgba(255,240,228,.5)'; fctx.lineWidth = 3 * S; fctx.beginPath(); P.forEach((p, i) => i ? fctx.lineTo(p[0], p[1]) : fctx.moveTo(p[0], p[1])); fctx.closePath(); fctx.stroke(); }
}
function sparks(t, t0, x, y, color, seed = 5, n = 22) {
  const k = t - t0; if (k < 0 || k > 1.1) return;
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, sp = (.5 + r()) * 340 * S, life = .55 + r() * .5; if (k > life) { r(); continue; }
    const e = E.expoOut(k / life), dist = sp * e, sz = (3 + r() * 6) * S * (1 - k / life);
    fctx.fillStyle = i % 3 ? color : '#ffffff'; fctx.globalAlpha = 1 - k / life;
    fctx.beginPath(); fctx.arc(x + Math.cos(a) * dist, y + Math.sin(a) * dist, sz, 0, Math.PI * 2); fctx.fill();
  }
  fctx.globalAlpha = 1;
}
function ring(t, t0, x, y, color, maxR = 260) {
  const k = prog(t, t0, t0 + .6); if (k <= 0 || k >= 1) return;
  fctx.strokeStyle = color; fctx.globalAlpha = 1 - k; fctx.lineWidth = (10 * (1 - k) + 1) * S;
  fctx.beginPath(); fctx.arc(x, y, E.expoOut(k) * maxR * S, 0, Math.PI * 2); fctx.stroke(); fctx.globalAlpha = 1;
}

/* ================================================================ depth of field (macro) */
const dof = $('dof'); dof.width = W / 2; dof.height = H / 2; const dctx = dof.getContext('2d');
function depthOfField(amt, fxp, fyp, r0, r1) {
  if (amt < .05) { dof.style.opacity = 0; return; }
  dctx.clearRect(0, 0, W / 2, H / 2); dctx.filter = `blur(${(amt * 9 * S).toFixed(1)}px)`; dctx.drawImage(glc, 0, 0, W / 2, H / 2); dctx.filter = 'none';
  const m = `radial-gradient(circle at ${fxp}px ${fyp}px, transparent ${r0}px, #000 ${r1}px)`;
  dof.style.webkitMaskImage = m; dof.style.maskImage = m; dof.style.opacity = 1;
}

/* ================================================================ grain */
const grain = $('grain'); grain.width = W; grain.height = H; const gctx = grain.getContext('2d');
let tiles = [];

/* ================================================================ timeline */
const whipBlur = $('whipBlur'), world = $('world');
const ORIGIN = new THREE.Vector3();
const dur = { s1: [0, 3], s2: [3, 6], s3: [6, 9], s4: [9, 13], s5: [13, 17], s6: [17, 21], s7: [21, 25.25], s8: [25.25, 30] };
const inS = (t, k) => t >= dur[k][0] && t < dur[k][1];

function heroPose(t) {
  // book transform across S1–S4 & S8
  const bob = Math.sin(t * 1.7) * .05;
  if (t < 9.6) {
    const ry = kf(t, [[0, -3.1], [1.8, -.62, E.expoOut], [3, -.5, E.sineInOut], [5.6, .05, E.sineInOut], [8.1, .12], [9.4, 0, E.cubicInOut]]);
    const rx = kf(t, [[0, .3], [1.6, .1, E.expoOut], [5.5, .02], [8.2, -.02], [9.4, -Math.PI / 2, E.cubicInOut]]);
    const rz = kf(t, [[0, .12], [1.6, -.03, E.expoOut], [6, 0], [8.2, 0], [9.4, -.06]]);
    const sc = kf(t, [[0, .78], [1.4, 1, E.expoOut]]);
    const y = kf(t, [[0, 0], [8.2, 0], [9.4, -.1]]) + bob * (1 - prog(t, 8.2, 9.2));
    return { ry, rx, rz, sc, y, open: 0, flips: [0, 0], center: 0 };
  }
  if (t < 13.1) {
    const open = E.cubicInOut(prog(t, 9.35, 10.35));
    const f1 = E.cubicInOut(prog(t, 10.55, 11.45)), f2 = E.cubicInOut(prog(t, 11.35, 12.3));
    return { ry: kf(t, [[9.4, 0], [13, .08]]), rx: -Math.PI / 2, rz: kf(t, [[9.4, -.06], [13, .02]]), sc: 1, y: -.1, open, flips: [f1, f2], center: E.cubicInOut(prog(t, 9.35, 10.35)) };
  }
  // S8 closing
  const ry = kf(t, [[25.25, -.95], [27.2, -.28, E.expoOut], [30, -.05, E.sineInOut]]);
  return { ry, rx: .05, rz: -.02, sc: F({ portrait: .92, square: .8, landscape: 1 }), y: bob, open: 0, flips: [0, 0], center: 0 };
}
const heroCenterWorld = new THREE.Vector3();
function bookLocalToWorld(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(hero.center.matrixWorld); }

function render(t) {
  t = clamp(t, 0, DURATION - 1e-4);
  fctx.clearRect(0, 0, W, H);
  let whipX = 0, whipY = 0;

  /* ---------- visibility ---------- */
  const heroOn = t < 13 || t >= 25.25;
  hero.g.visible = hero.shadow.visible = heroOn;
  lay.g.visible = t >= 13 && t < 17.4;
  card.visible = lay.cardShadow.visible = t >= 13 && t < 21;
  floaters.visible = t >= 21 && t < 25.25;

  /* ---------- hero book ---------- */
  if (heroOn) {
    const p = heroPose(t);
    hero.g.position.set(0, p.y, 0); hero.g.rotation.set(p.rx, p.ry, p.rz, 'YXZ'); hero.g.scale.setScalar(p.sc);
    setBook(hero, p); hero.g.updateMatrixWorld(true);
    // floor shadow
    const flat = prog(t, 8.4, 9.4) * (t < 13 ? 1 : 0);
    const openW = lerp(1, 2, p.center);
    hero.shadow.position.set(lerp(0, p.center * 0, 1), lerp(-2.05, -1.25, flat), 0);
    hero.shadow.scale.set(BW * 1.35 * p.sc * openW, lerp(BT * 6, BH * 1.25, flat) * p.sc, 1);
    hero.shadow.rotation.set(-Math.PI / 2, 0, -p.ry * (1 - flat), 'YXZ');
    hero.shadow.material.opacity = lerp(.26, .2, flat);
    hero.shadow.material.color.set(t < 3 ? 0x6b5a52 : t < 6 ? 0x2c2f6e : t < 9 ? 0x6e3a57 : t < 13 ? 0x6b5848 : 0x6b5a52);
    // glass light sweep
    const sw = t < 4 ? prog(t, 1.2, 2.6) : t < 9 ? prog(t, 6.3, 7.7) : prog(t, 27.0, 28.6);
    hero.sweep.material.uniforms.uPos.value = lerp(-.3, 1.75, E.sineInOut(sw));
    hero.sweep.material.uniforms.uAmp.value = sw > 0 && sw < 1 ? 1 : 0;
  }

  /* ---------- camera ---------- */
  let camState = null;
  if (t < 9.1) {
    // S1 → S2 orbit (world-space around book)
    const az = kf(t, [[0, 0], [3, .02], [5.6, .5, E.sineInOut]]);
    const el = kf(t, [[0, .16], [3, .12], [5.6, -.12, E.sineInOut]]);
    const d = kf(t, [[0, F({ portrait: 10.6, square: 11.6, landscape: 11.4 })], [3, F({ portrait: 9.0, square: 10.2, landscape: 9.8 }), E.cubicOut], [5.6, F({ portrait: 8.2, square: 9.2, landscape: 8.8 }), E.sineInOut]]);
    const ax = F({ portrait: .5, square: .5, landscape: .68 }), ay = F({ portrait: .6, square: .63, landscape: .5 });
    const orbitPos = new THREE.Vector3(d * Math.sin(az) * Math.cos(el), d * Math.sin(el), d * Math.cos(az) * Math.cos(el));
    camState = { target: ORIGIN.clone(), d, az, el, ax, ay };
    if (t >= 5.45) {
      // push-in (zoom-through) into the glass cover, then macro detail glide (S3)
      const n = bookLocalToWorld(0, 0, 1).sub(bookLocalToWorld(0, 0, 0)).normalize();
      const r = bookLocalToWorld(1, 0, 0).sub(bookLocalToWorld(0, 0, 0)).normalize();
      const u = bookLocalToWorld(0, 1, 0).sub(bookLocalToWorld(0, 0, 0)).normalize();
      const PA = bookLocalToWorld(BW * .78, BH * .12, BT * .6);
      const PB = bookLocalToWorld(BW * .7, -BH * .05, BT * .6);
      const k = prog(t, 6.0, 7.9), ke = E.cubicInOut(k);
      const tgt = PA.clone().lerp(PB, ke);
      const a = lerp(1.05, .72, ke), e = lerp(.34, .14, ke), dd = lerp(F({ portrait: 6.3, square: 8.4, landscape: 8.6 }), F({ portrait: 5.8, square: 7.8, landscape: 7.8 }), ke);
      const dir = n.clone().multiplyScalar(Math.cos(a) * Math.cos(e)).add(r.clone().multiplyScalar(Math.sin(a) * Math.cos(e))).add(u.clone().multiplyScalar(Math.sin(e)));
      const macroPos = tgt.clone().add(dir.multiplyScalar(dd));
      const ax3 = F({ portrait: .5, square: .5, landscape: .7 }), ay3 = F({ portrait: .655, square: .69, landscape: .52 });
      if (t < 6.0) {
        const kk = E.expoIn(prog(t, 5.45, 6.0));
        camState = { pos: orbitPos.lerp(macroPos, kk), target: ORIGIN.clone().lerp(tgt, kk), up: new THREE.Vector3(0, 1, 0).lerp(u, kk), ax: lerp(ax, ax3, kk), ay: lerp(ay, ay3, kk) };
      } else camState = { pos: macroPos, target: tgt, up: u.clone().applyAxisAngle(n.clone().cross(u).normalize().cross(u).normalize(), 0).applyAxisAngle(tgt.clone().sub(macroPos).normalize(), lerp(.1, -.04, ke)), ax: ax3, ay: ay3 };
      if (t >= 7.9) {
        // rise to S4 high angle
        const kk = E.cubicInOut(prog(t, 7.9, 9.1));
        const s4 = s4cam(9.1);
        const p4 = new THREE.Vector3(s4.target.x + s4.d * Math.sin(s4.az) * Math.cos(s4.el), s4.target.y + s4.d * Math.sin(s4.el), s4.target.z + s4.d * Math.cos(s4.az) * Math.cos(s4.el));
        const up4 = new THREE.Vector3(-Math.sin(s4.az) * Math.sin(s4.el), Math.cos(s4.el), -Math.cos(s4.az) * Math.sin(s4.el));
        camState = { pos: camState.pos.clone().lerp(p4, kk), target: camState.target.clone().lerp(s4.target, kk), up: camState.up.clone().lerp(up4, kk).normalize(), ax: lerp(camState.ax, s4.ax, kk), ay: lerp(camState.ay, s4.ay, kk) };
      }
    }
  } else if (t < 13) {
    camState = s4cam(t);
    const wk = E.expoIn(prog(t, 12.72, 13.0)); camState.target = camState.target.clone().add(new THREE.Vector3(wk * 7, 0, 0)); whipX = wk;
  } else if (t < 17) {
    camState = s5cam(t);
  } else if (t < 21) {
    camState = s6cam(t);
  } else if (t < 25.25) {
    camState = { target: new THREE.Vector3(0, 0, -2), d: 13, az: Math.sin(t * .6) * .04, el: .02, ax: F({ portrait: .5, square: .5, landscape: .5 }), ay: .5 };
  } else {
    const d = F({ portrait: 12.4, square: 13.4, landscape: 11.6 });
    camState = { target: ORIGIN.clone(), d: kf(t, [[25.25, d * .86], [28, d, E.expoOut]]), az: kf(t, [[25.25, -.2], [30, .08, E.sineInOut]]), el: .07, ax: F({ portrait: .5, square: .5, landscape: .72 }), ay: F({ portrait: .44, square: .44, landscape: .5 }) };
  }
  setCam(camState);

  /* ---------- flat lay (S5) & card (S6) ---------- */
  if (t >= 13 && t < 21) updateLay(t);
  if (t >= 21 && t < 25.25) updateFloaters(t);

  renderer.render(scene, camera);

  /* ---------- backgrounds ---------- */
  bgAt(t);

  /* ---------- depth of field for macro ---------- */
  if (t > 5.9 && t < 8.9) {
    const a = Math.min(prog(t, 5.95, 6.4), 1 - prog(t, 8.0, 8.8));
    const [sx, sy] = [camState.ax * W, camState.ay * H];
    depthOfField(a * .5, sx / 2, sy / 2, F({ portrait: 300, square: 260, landscape: 330 }) * S, F({ portrait: 700, square: 560, landscape: 760 }) * S);
  } else depthOfField(0);

  /* ---------- type & UI ---------- */
  typeAt(t);

  /* ---------- whip pans & iris ---------- */
  if (t >= 5.62 && t < 6.3) { const z = t < 6.0 ? E.expoIn(prog(t, 5.62, 6.0)) : 1 - E.expoOut(prog(t, 6.0, 6.3)); whipX = z * .32; whipY = z * .26; }
  if (t >= 13 && t < 13.34) whipX = -(1 - E.expoOut(prog(t, 13, 13.34)));
  if (t >= 20.66 && t < 21) whipY = E.expoIn(prog(t, 20.66, 21));
  if (t >= 21 && t < 21.36) whipY = -(1 - E.expoOut(prog(t, 21, 21.36)));
  const bx = Math.abs(whipX) * 70 * S, by = Math.abs(whipY) * 90 * S;
  if (bx > .4 || by > .4) { whipBlur.setAttribute('stdDeviation', `${bx.toFixed(1)} ${by.toFixed(1)}`); world.style.filter = 'url(#whip)'; }
  else world.style.filter = 'none';

  let ia = 1, irot = 0;
  if (t < .95) { ia = E.expoOut(prog(t, .06, .95)); irot = (1 - ia) * 1.2; }
  if (t >= 24.72 && t < 26.1) { const c = E.cubicIn(prog(t, 24.72, 25.22)), o = E.expoOut(prog(t, 25.3, 26.1)); ia = t < 25.3 ? 1 - c : o; irot = (1 - ia) * 1.2; }
  iris(ia, irot - Math.PI / 2);

  /* ---------- grain ---------- */
  const fi = Math.round(t * 30);
  gctx.save(); gctx.fillStyle = gctx.createPattern(tiles[fi % tiles.length], 'repeat');
  gctx.translate(-(fi * 53) % 256, -(fi * 97) % 256); gctx.fillRect(0, 0, W + 256, H + 256); gctx.restore();
}

function s4cam(t) {
  const portrait = FMT === 'portrait';
  return {
    target: new THREE.Vector3(kf(t, [[9.1, 0], [10.3, portrait ? .55 : .1], [13, portrait ? .75 : .25]]), -.1, kf(t, [[9.1, 0], [13, .1]])),
    d: kf(t, [[9.1, F({ portrait: 14.5, square: 15.5, landscape: 15 })], [10.4, F({ portrait: 13, square: 14.5, landscape: 14 }), E.cubicOut], [13, F({ portrait: 10.8, square: 12.6, landscape: 12 })]]),
    az: kf(t, [[9.1, -.42], [13, .06]]), el: kf(t, [[9.1, .98], [13, 1.1]]), roll: 0,
    ax: F({ portrait: .5, square: .5, landscape: .66 }), ay: F({ portrait: .6, square: .64, landscape: .52 }),
  };
}
function layH() { return F({ portrait: 17.2, square: 21.5, landscape: 20 }); }
function s5cam(t) {
  const P = lay.P, cardPos = new THREE.Vector3(P.card[0], .3, -P.card[1]);
  const ent = 1 - E.expoOut(prog(t, 13, 13.34));
  const base = new THREE.Vector3(-ent * 9, 0, 0);
  const dive = E.cubicInOut(prog(t, 16.15, 17.0));
  const target = base.lerp(cardPos, dive);
  const d = lerp(kf(t, [[13, layH() * 1.06], [16.15, layH() * .94, E.sineInOut]]), F({ portrait: 4.2, square: 3.3, landscape: 3.1 }), dive);
  const roll = lerp(kf(t, [[13, -.12], [16.15, .05, E.sineInOut]]), P.card[2] * Math.PI / 180 * -1, dive);
  return { target, d, az: 0, el: Math.PI / 2 - 1e-4, roll, ax: lerp(F({ portrait: .5, square: .5, landscape: .755 }), .5, dive), ay: lerp(F({ portrait: .6, square: .67, landscape: .5 }), .5, dive) };
}
const CARD_FLOAT = new THREE.Vector3();
function s6cam(t) {
  const P = lay.P; CARD_FLOAT.set(P.card[0], 2.4, -P.card[1]);
  const k = E.cubicInOut(prog(t, 17, 17.9));
  const el = lerp(Math.PI / 2 - 1e-4, .16, k);
  const d = lerp(F({ portrait: 4.2, square: 3.3, landscape: 3.1 }), F({ portrait: 6.9, square: 6.6, landscape: 6.8 }), k);
  const tgt = new THREE.Vector3(P.card[0], lerp(.3, 2.4, k), -P.card[1]);
  const wv = E.expoIn(prog(t, 20.66, 21)); tgt.y -= wv * 6;
  return { target: tgt, d, az: lerp(0, -.12, k) + Math.sin(t * .9) * .05 * k, el, roll: lerp(P.card[2] * Math.PI / 180 * -1, 0, k), ax: lerp(.5, F({ portrait: .5, square: .5, landscape: .73 }), k), ay: lerp(.5, F({ portrait: .55, square: .6, landscape: .47 }), k) };
}

function updateLay(t) {
  // items drop in (spring) — falling toward the table from the camera
  lay.items.forEach(it => {
    const r = it.userData.rest, d0 = 12.96 + it.userData.delay;
    const s = spring(t - d0, 220, 19), out = E.cubicIn(prog(t, 16.75, 17.25));
    const h = r.h + (1 - clamp(s, 0, 1.3)) * 6 + 0 - out * 3;
    it.position.set(r.x, Math.max(h, r.h - out * 3), -r.y);
    it.rotation.y = (r.r + (1 - s) * 24) * Math.PI / 180;
    it.visible = t >= d0;
    const op = (t >= d0 ? 1 : 0) * (1 - out);
    it.traverse(o => { if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.transparent = true; m.opacity = op; }); } });
    const sh = it.userData.sh; sh.visible = it.visible;
    sh.position.set(r.x + .12, .001, -r.y + .16); sh.rotation.z = it.rotation.y;
    const lift = clamp(1 - s, 0, 1);
    sh.scale.set(it.userData.shadow[0] * (1 + lift * .5), it.userData.shadow[1] * (1 + lift * .5), 1);
    sh.material.opacity = it.userData.shadow[3] * clamp(s) * (1 - lift * .6) * (1 - out);
  });
  // card: rests in the flat lay, then lifts & stands up (S6)
  const P = lay.P, d0 = 12.96 + .62, s = spring(t - d0, 220, 19);
  const lift = E.cubicInOut(prog(t, 17, 17.9));
  const wv = E.expoIn(prog(t, 20.66, 21));
  const restY = .3 + (1 - clamp(s, 0, 1.3)) * 6;
  card.position.set(P.card[0], lerp(restY, 2.4, lift) + Math.sin(t * 1.6) * .04 * lift, -P.card[1]);
  const rx = lerp(-Math.PI / 2, -.18, lift);
  card.rotation.set(rx, (P.card[2] + (1 - s) * 24) * Math.PI / 180 * (1 - lift) + lift * (.1 + Math.sin(t * .8) * .05), 0, 'YXZ');
  const csc = lerp(1, F({ portrait: 1.18, square: 1.15, landscape: 1.15 }), lift); card.scale.setScalar(csc);
  card.visible = t >= d0;
  // card impact shake for stamps
  let shake = 0;
  [17.5, 18, 18.5, 19, 19.5].forEach((ts, i) => {
    const st = stamps[i], k = t - ts;
    const sp = spring(k, 420, 22);
    const vis = k >= -.08;
    st.visible = vis;
    st.scale.setScalar(vis ? lerp(2.1, 1, clamp(sp, 0, 1.25)) : 1);
    st.material.opacity = clamp((k + .08) / .1);
    st.rotation.z = st.userData.rot + (1 - clamp(sp)) * .5;
    if (k > 0 && k < .4) shake += Math.exp(-k * 14) * Math.sin(k * 70) * .03;
  });
  card.position.y += shake; card.rotation.x += shake * .6;
  lay.cardShadow.visible = card.visible;
  lay.cardShadow.position.set(P.card[0] + .1, lerp(.002, -.3, lift), -P.card[1] + .12);
  lay.cardShadow.scale.set(2.9 * csc * (1 + lift * .3), lerp(1.8, .9, lift) * csc, 1);
  lay.cardShadow.rotation.set(-Math.PI / 2, 0, P.card[2] * Math.PI / 180 * (1 - lift));
  lay.cardShadow.material.opacity = (t < 17 ? .35 * clamp(s) : lerp(.35, 0, lift));
  // sparks on 5th stamp
  if (t > 17.4) {
    stamps.forEach((st, i) => { const ts = 17.5 + i * .5; if (t > ts && t < ts + 1.2) { const w = st.getWorldPosition(new THREE.Vector3()); const [x, y] = toScreen(w); ring(t, ts, x, y, 'rgba(255,255,255,.9)', 150); if (i === 4) { sparks(t, ts, x, y, '#ffffff', 9, 30); ring(t, ts + .08, x, y, 'rgba(255,236,220,.85)', 420); } } });
  }
}
function updateFloaters(t) {
  const ent = 1 - E.expoOut(prog(t, 21, 21.36));
  floaters.position.y = -ent * 10;
  floaters.children.forEach(m => {
    const u = m.userData, k = t - 21;
    m.position.set(u.x * F({ portrait: 1, square: 1.25, landscape: 1.25 }) + F({ portrait: 0, square: 0, landscape: 3.6 }) + Math.sin(k * .5 + u.i) * .15, u.y * F({ portrait: 1, square: .7, landscape: .62 }) + k * .22 + Math.cos(k * .4 + u.i) * .1, u.z);
    m.rotation.set(Math.sin(k * .5 + u.i) * .25, Math.cos(k * .45 + u.i * 2) * .35, u.r + k * .04);
  });
}

function bgAt(t) {
  const hb = toScreen(hero && hero.g.visible ? hero.g.position : ORIGIN);
  if (t < 3) setBg('paper');
  else if (t < 6) setBg('paper', 'lavender', E.quintInOut(prog(t, 3, 3.9)) * DIAG * 1.1, hb[0], hb[1]);
  else if (t < 8.6) setBg('lavender', 'blush', E.quintInOut(prog(t, 6.0, 6.8)) * DIAG * 1.15, W * F({ portrait: .5, square: .5, landscape: .7 }), H * F({ portrait: .655, square: .69, landscape: .52 }));
  else if (t < 13) setBg('blush', 'cream', E.quintInOut(prog(t, 8.6, 9.5)) * DIAG * 1.1, hb[0], hb[1]);
  else if (t < 17) setBg('lilac');
  else if (t < 21) { const [x, y] = toScreen(card.getWorldPosition(new THREE.Vector3())); setBg('lilac', 'tangerine', E.quintInOut(prog(t, 17, 17.75)) * DIAG * 1.1, x, y); }
  else if (t < 25.25) setBg('cobalt');
  else setBg('paper');
  // soft glow accents
  const glow = $('bgGlow');
  if (t >= 21 && t < 25.25) glow.style.background = `radial-gradient(40% 30% at ${30 + Math.sin(t) * 6}% 18%, rgba(191,169,186,.55), transparent 70%), radial-gradient(45% 35% at ${76 - Math.sin(t * .8) * 5}% 86%, rgba(234,97,19,.45), transparent 70%)`;
  else if (t >= 3 && t < 6) glow.style.background = `radial-gradient(50% 35% at 50% 30%, rgba(255,255,255,.28), transparent 70%)`;
  else glow.style.background = 'none';
}

/* ================================================================ typography & UI choreography */
function typeAt(t) {
  lines('s1a', t, .4, 1.28, { st: .07, od: .36 });
  lines('s1b', t, 1.66, 2.72, { st: .07 });
  lines('s2', t, 3.3, 5.2, { lg: .1 });
  lines('s3', t, 6.4, 7.95, { lg: .1 });
  // S4 stats
  {
    const b = blocks.s4a.el, pi = popEl(b, t, 9.45, 10.95, { from: 40 });
    b.style.transform = `translate3d(0,${pi.y}px,0) scale(${pi.s})`;
    $('c50').textContent = Math.round(50 * E.expoOut(prog(t, 9.5, 10.5)));
    $('c8').textContent = Math.round(8 * E.expoOut(prog(t, 9.6, 10.5)));
  }
  lines('s4b', t, 11.2, 12.42);
  lines('s5', t, 13.55, 16.0);
  // flat-lay tags
  [['tg20', 'p20', 14.5], ['tg15', 'p15', 14.62], ['tg10', 'p10', 14.74], ['tgBox', 'box', 14.38]].forEach(([id, key, t0]) => {
    const el = $(id), it = lay.items.find(i => i.userData.label === id);
    const pi = popEl(el, t, t0, 15.95, { from: 26, scale: .7 });
    if (!pi.vis || !it) return;
    const a = it.userData.anchor.clone().applyMatrix4(it.matrixWorld);
    const [x, y] = toScreen(a);
    el.style.transform = `translate3d(${(x - el.offsetWidth / 2).toFixed(1)}px,${(y - el.offsetHeight / 2 + pi.y).toFixed(1)}px,0) scale(${pi.s.toFixed(3)})`;
  });
  lines('s6', t, 17.3, 20.38);
  {
    const el = $('s6badge'), pi = popEl(el, t, 19.72, 20.4, { from: 40, scale: .6 });
    if (pi.vis) {
      const cb = card.localToWorld(new THREE.Vector3(0, -.95, 0)); const [x, y] = toScreen(cb);
      el.style.transform = `translate3d(${(x - el.offsetWidth / 2).toFixed(1)}px,${(y + pi.y).toFixed(1)}px,0) scale(${pi.s.toFixed(3)})`;
      el.style.left = '0';
    }
  }
  // S7 price + cotizador
  {
    const b = blocks.s7; lines('s7', t, 21.32, 24.7, { lg: .1 });
    const pe = $('s7price'), pi = E.expoOut(prog(t, 21.45, 22.25));
    pe.textContent = cop(79900 * pi);
    pe.style.transform = `translate3d(0,${(1 - E.expoOut(prog(t, 21.4, 22.1))) * 60 * S}px,0)`;
    pe.style.opacity = clamp((t - 21.4) / .25) * (1 - E.expoIn(prog(t, 24.62, 24.95)));
    pe.style.filter = t < 22 ? `blur(${((1 - E.expoOut(prog(t, 21.4, 22))) * 10 * S).toFixed(1)}px)` : 'none';
    b.el.style.visibility = t >= 21.3 && t < 25.25 ? 'visible' : 'hidden';
    const c3 = $('card3d'), cd = $('card');
    const lay7 = F({ portrait: { l: .06, w: .88, tp: .315, s: 1.2 }, square: { l: .2, w: .6, tp: .3, s: .74 }, landscape: { l: .54, w: .36, tp: .08, s: .9 } });
    c3.style.left = lay7.l * W + 'px'; c3.style.top = lay7.tp * H + 'px'; c3.style.width = lay7.w * W / lay7.s + 'px';
    c3.style.transformOrigin = '0 0';
    const enter = spring(t - 21.12, 170, 20), whipIn = 1 - E.expoOut(prog(t, 21, 21.36));
    const exitK = E.expoIn(prog(t, 24.55, 24.95));
    c3.style.transform = `translate3d(0,${((1 - clamp(enter, 0, 1.2)) * 260 * S + whipIn * H * .25 - exitK * 40 * S).toFixed(1)}px,0) scale(${lay7.s * (1 - exitK * .04)})`;
    c3.style.visibility = t >= 21.0 && t < 25.25 ? 'visible' : 'hidden';
    const rx = (1 - clamp(enter, 0, 1)) * 28 + Math.sin(t * 1.1) * 3.5, ry = Math.sin(t * .8 + 1) * 5 - (FMT === 'landscape' ? 6 : 0);
    cd.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    // interaction: finger → Premium row → total → WhatsApp button
    const rows = [0, 1, 2, 3].map(i => $('r' + i));
    rows.forEach((r, i) => { const e = spring(t - (21.35 + i * .08), 260, 22); r.style.transform = `translate3d(0,${((1 - clamp(e, 0, 1.2)) * 30 * S).toFixed(1)}px,0)`; r.style.opacity = clamp((t - 21.35 - i * .08) / .2); });
    const tap1 = 22.45, tap2 = 23.85;
    const sel = t >= tap1 + .02;
    rows[2].classList.toggle('sel', sel);
    const pr = spring(t - tap1, 400, 18); rows[2].style.transform += ` scale(${t >= tap1 ? lerp(.95, 1, clamp(pr, 0, 1.1)) : 1})`;
    $('total').textContent = cop(99900 * E.expoOut(prog(t, tap1 + .05, tap1 + .9)));
    const btn = $('cbtn'), rp = $('ripple');
    const bp = spring(t - tap2, 400, 16);
    btn.style.transform = `scale(${t >= tap2 ? lerp(.94, 1, clamp(bp, 0, 1.1)) : 1})`;
    const rk = prog(t, tap2, tap2 + .65);
    rp.style.transform = `scale(${(E.expoOut(rk) * 140 * S).toFixed(1)})`; rp.style.opacity = rk > 0 ? (1 - rk).toFixed(3) : 0;
    btn.style.background = t >= tap2 + .12 ? 'linear-gradient(120deg,#075b40,#0f8a62)' : '';
    btn.style.boxShadow = t >= tap2 + .12 ? `0 ${12 * U / 10}px ${32 * U / 10}px rgba(7,91,64,.45)` : '';
    $('btnLbl').innerHTML = t >= tap2 + .12 ? 'Enviar cotización por WhatsApp&nbsp;✓' : 'Enviar cotización por WhatsApp&nbsp;↗';
    // finger path from DOM rects
    const fg = $('finger');
    if (t >= 21.9 && t < 24.6 && c3.style.visibility === 'visible') {
      const rr = rows[2].getBoundingClientRect(), br = btn.getBoundingClientRect();
      const pA = [W * .88, H * .96], pB = [rr.left + rr.width * .72, rr.top + rr.height * .55], pC = [br.left + br.width * .6, br.top + br.height * .55];
      let p;
      if (t < tap1) p = mix(pA, pB, E.cubicInOut(prog(t, 21.9, tap1 - .05)));
      else if (t < 23.2) p = pB;
      else if (t < tap2) p = mix(pB, pC, E.cubicInOut(prog(t, 23.2, tap2 - .06)));
      else p = mix(pC, [pC[0] + 120 * S, pC[1] + 260 * S], E.cubicIn(prog(t, 24.2, 24.6)));
      const press = Math.max(Math.exp(-Math.pow((t - tap1) / .07, 2)), Math.exp(-Math.pow((t - tap2) / .07, 2)));
      fg.style.opacity = (clamp((t - 21.9) / .2) * (1 - prog(t, 24.3, 24.6))).toFixed(3);
      fg.style.transform = `translate3d(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px,0) scale(${(1 - press * .28).toFixed(3)})`;
      if (t > tap1 && t < tap1 + .6) ring(t, tap1, pB[0], pB[1], 'rgba(255,255,255,.9)', 70);
      if (t > tap2 && t < tap2 + .7) { ring(t, tap2, pC[0], pC[1], 'rgba(255,255,255,.95)', 110); sparks(t, tap2 + .05, pC[0], pC[1], '#9ff0cf', 21, 18); }
    } else fg.style.opacity = 0;
  }
  // S8 closing
  lines('s8a', t, 25.62, null, { lg: .16 });
  {
    const b = $('s8b'), on = t >= 26.45;
    b.style.visibility = on ? 'visible' : 'hidden';
    const pos = F({ portrait: { top: .58 }, square: { top: .645 }, landscape: { top: .5 } });
    b.style.top = pos.top * H + 'px';
    const logo = b.querySelector('.logo'), km = b.querySelector('.km'), lab = b.querySelector('.lab'), cta = $('cta'), hd = b.querySelector('.handle');
    const e1 = E.expoOut(prog(t, 26.45, 27.4));
    km.style.transform = `translate3d(0,${((1 - e1) * 40 * S).toFixed(1)}px,0) scale(${lerp(1.25, 1, e1).toFixed(3)})`; km.style.opacity = clamp((t - 26.45) / .3);
    km.style.filter = e1 < .98 ? `blur(${((1 - e1) * 14 * S).toFixed(1)}px)` : 'none';
    const e2 = E.expoOut(prog(t, 26.7, 27.5));
    lab.style.transform = `translate3d(${((1 - e2) * -30 * S).toFixed(1)}px,0,0)`; lab.style.opacity = clamp((t - 26.7) / .35);
    lab.style.clipPath = `inset(0 ${((1 - e2) * 100).toFixed(1)}% 0 0)`;
    const sc = spring(t - 27.0, 260, 20);
    cta.style.transform = `translate3d(0,${((1 - clamp(sc, 0, 1.2)) * 50 * S).toFixed(1)}px,0) scale(${lerp(.85, 1, clamp(sc, 0, 1.2)).toFixed(3)})`; cta.style.opacity = clamp((t - 27.0) / .2);
    hd.style.opacity = clamp((t - 27.3) / .4); hd.style.transform = `translate3d(0,${((1 - E.expoOut(prog(t, 27.3, 28))) * 20 * S).toFixed(1)}px,0)`;
    if (t > 26.5 && t < 27.7) { const r = km.getBoundingClientRect(); ring(t, 26.55, r.left + r.width * .5, r.top + r.height * .5, 'rgba(234,97,19,.55)', 380); }
    // CTA shimmer (attention cue) once in hold
    const shm = prog(t, 28.2, 29.0);
    cta.style.backgroundImage = shm > 0 && shm < 1 ? `linear-gradient(105deg, transparent ${shm * 140 - 40}%, rgba(255,255,255,.45) ${shm * 140 - 25}%, transparent ${shm * 140 - 10}%), linear-gradient(120deg,#ea6113,#ff7d32)` : '';
  }
}

/* ================================================================ boot */
async function boot() {
  splitAll();
  await document.fonts.ready;
  await build();
  fitBlocks();
  tiles = [noiseTile(1), noiseTile(2), noiseTile(3), noiseTile(4)];
  // layout specifics per format
  if (FMT === 'landscape') { $('s8a').style.top = H * .2 + 'px'; $('s8b').style.left = 8 * U + 'px'; $('s8b').style.alignItems = 'flex-start'; }
  if (FMT === 'square') { $('s8b').style.left = '0'; $('s8b').style.right = '0'; }
  if (FMT === 'portrait') { $('s8b').style.left = '0'; $('s8b').style.right = '0'; }
  window.__render = async (t) => { render(t); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return true; };
  window.__ready = true;
  if (!Q.has('capture')) live();
}

/* live preview: fits the window; click = pause/play, drag = scrub, ←/→ = ±1 s, space = pause */
function live() {
  const fit = () => { const k = Math.min(innerWidth / W, innerHeight / H); document.body.style.transformOrigin = '0 0'; document.body.style.transform = `translate(${(innerWidth - W * k) / 2}px,${(innerHeight - H * k) / 2}px) scale(${k})`; };
  document.documentElement.style.cssText += ';width:100vw;height:100vh;background:#182346;overflow:hidden';
  fit(); addEventListener('resize', fit);
  const bar = document.createElement('div');
  bar.style.cssText = 'position:absolute;left:0;bottom:0;height:6px;background:linear-gradient(90deg,#ea6113,#bfa9ba);z-index:9;width:0';
  document.body.appendChild(bar);
  let t = +(Q.get('t') || 0), playing = !Q.has('t') || Q.has('play'), last = performance.now(), drag = null;
  const xToT = e => clamp((e.clientX - (innerWidth - W * Math.min(innerWidth / W, innerHeight / H)) / 2) / (W * Math.min(innerWidth / W, innerHeight / H))) * DURATION;
  addEventListener('pointerdown', e => { drag = { x: e.clientX, moved: false }; });
  addEventListener('pointermove', e => { if (!drag) return; if (Math.abs(e.clientX - drag.x) > 6) drag.moved = true; if (drag.moved) { t = xToT(e); playing = false; } });
  addEventListener('pointerup', () => { if (drag && !drag.moved) playing = !playing; drag = null; });
  addEventListener('keydown', e => {
    if (e.code === 'Space') { playing = !playing; e.preventDefault(); }
    if (e.code === 'ArrowRight') t = Math.min(DURATION - .01, t + 1);
    if (e.code === 'ArrowLeft') t = Math.max(0, t - 1);
  });
  const loop = now => { if (playing) t = (t + (now - last) / 1000) % DURATION; last = now; render(t); bar.style.width = (t / DURATION * 100) + '%'; requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
boot().catch(e => { console.error(e); document.title = 'ERROR ' + e.message; });
