/* MAISON — parametric garment renderer.
   Draws every product as a "ghost mannequin" SVG in five views (front, back,
   side, on-model, detail) from a small spec, recoloured per colourway.
   Images are cached as blob: URLs so <img> can lazy-load and decode off the
   main thread. All coordinates live in one body space: 1000 units = figure. */
(() => {
  'use strict';
  const M = (window.Maison = window.Maison || {});

  /* ---------- colour ---------- */
  const rgb = h => { const v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
  const hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v + (B[i] - v) * t)); };
  const lum = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };

  function palette(base) {
    const L = lum(base), dark = L < .05, light = L > .55;
    return {
      base, L, dark, light,
      hi: mix(base, '#ffffff', dark ? .14 : light ? .55 : .18),
      lo: mix(base, '#000000', dark ? .35 : light ? .1 : .2),
      deep: mix(base, '#120d09', dark ? .55 : light ? .34 : .5),
      edge: mix(base, '#000000', dark ? .55 : light ? .2 : .34),
      thread: dark ? mix(base, '#ffffff', .22) : mix(base, '#000000', light ? .3 : .38),
      shadeA: dark ? .5 : light ? .17 : .3,
      hiA: dark ? .1 : light ? .45 : .16
    };
  }

  /* ---------- geometry helpers ---------- */
  const r1 = v => Math.round(v * 10) / 10;
  const n = (x, y, c) => ({ p: [x, y], c: !!c });
  function interp(t, y) {
    if (y <= t[0][0]) return t[0][1];
    for (let i = 1; i < t.length; i++) if (y <= t[i][0]) { const [y0, v0] = t[i - 1], [y1, v1] = t[i]; return v0 + (v1 - v0) * (y - y0) / (y1 - y0); }
    return t[t.length - 1][1];
  }
  function cat(p) {
    let d = '';
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += `C${r1(b[0] + (c[0] - a[0]) / 6)} ${r1(b[1] + (c[1] - a[1]) / 6)} ${r1(c[0] - (e[0] - b[0]) / 6)} ${r1(c[1] - (e[1] - b[1]) / 6)} ${r1(c[0])} ${r1(c[1])}`;
    }
    return d;
  }
  function loop(nodes) {
    let k = nodes.findIndex(q => q.c); if (k < 0) k = 0;
    const a = nodes.slice(k).concat(nodes.slice(0, k)); a.push(a[0]);
    let d = `M${r1(a[0].p[0])} ${r1(a[0].p[1])}`, run = [a[0].p];
    for (let i = 1; i < a.length; i++) {
      run.push(a[i].p);
      if (a[i].c || i === a.length - 1) { d += run.length === 2 ? `L${r1(run[1][0])} ${r1(run[1][1])}` : cat(run); run = [a[i].p]; }
    }
    return d + 'Z';
  }
  const sym = R => R.concat(R.slice(1, -1).reverse().map(q => ({ p: [-q.p[0], q.p[1]], c: q.c })));
  const mxn = N => N.map(q => ({ p: [-q.p[0], q.p[1]], c: q.c })).reverse();
  const line = p => `M${r1(p[0][0])} ${r1(p[0][1])}` + (p.length === 2 ? `L${r1(p[1][0])} ${r1(p[1][1])}` : cat(p));
  const mx = p => p.map(([x, y]) => [-x, y]);
  const poly = p => 'M' + p.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L') + 'Z';

  /* ---------- body model ---------- */
  const BODY = [[236, 80], [262, 80], [300, 69], [340, 60], [385, 76], [430, 88], [480, 90]];
  const PF = [[104, 12], [150, 16], [172, 30], [220, 54], [262, 66], [300, 54], [340, 40], [385, 42], [430, 46], [480, 44], [560, 42], [690, 28], [790, 24], [930, 14]];
  const PB = [[104, -20], [150, -22], [172, -34], [220, -42], [262, -44], [300, -40], [340, -38], [385, -50], [430, -62], [480, -58], [560, -50], [690, -26], [790, -34], [930, -13]];
  const NW = { crew: 30, scoop: 42, boat: 56, v: 33, wrap: 33, turtle: 28, mock: 28, collar: 30, band: 29, lapel: 31, shawl: 31, strap: 0 };
  const TEX = { knit: .22, rib: .24, cashmere: .14, wool: .14, twill: .18, poplin: .12, denim: .34, crepe: .14, silk: 0, quilt: 1 };
  const BTN = { horn: '#4b3a2e', pearl: '#ECE7DE', gold: '#B79452', black: '#1f1d1c', tort: '#5a3d26' };

  const isBottom = s => s.kind === 'trousers' || s.kind === 'skirt';

  function geo(s) {
    const fit = Object.assign({ sh: 4, bust: 8, waist: 12, hip: 10 }, s.fit || {});
    const drop = s.drop || 0, g = { s, fit, drop, len: s.len };
    g.nw = NW[s.neck] ?? 30;
    g.w = y => interp(BODY, y) + interp([[236, fit.bust], [262, fit.bust], [340, fit.waist], [430, fit.hip], [480, fit.hip]], y);
    if (isBottom(s)) {
      g.wW = 62 + (fit.waist > 6 ? 6 : fit.waist);
      g.hipW = 88 + fit.hip;
    } else if (s.neck === 'strap') { g.U = [78 + fit.bust, 246]; }
    else if (!s.sleeve) { g.S = [g.nw + (s.strapW || 24), 156]; g.U = [78 + fit.bust, 238]; }
    else { g.S = [92 + fit.sh + drop, 169 + drop * 1.05]; g.U = [79 + fit.bust + drop * .35, 236 + drop * .7]; }
    g.hemW = s.hem ?? (isBottom(s) && s.kind === 'skirt'
      ? g.w(Math.min(s.len, 430)) + Math.max(0, s.len - 430) * (s.flare || 0)
      : g.w(Math.min(s.len, 480)) + Math.max(0, s.len - 450) * (s.flare || 0));
    g.sag = 5 + g.hemW * .05;
    return g;
  }

  function sleeveGeo(g) {
    const s = g.s, e = s.sleeveW ?? 6, [Sx, Sy] = g.S, U = g.U, d = g.drop;
    const L = { cap: 214, short: 272, elbow: 352, three: 432, long: 508 }[s.sleeve] ?? 508;
    const sh = Math.max(0, U[0] - 86) * .85, puff = s.puff ? 12 : 0;
    const O = [[Sy, Sx], [262, 107 + e + sh + d * .25 + puff], [362, 116 + e * .8 + sh], [505, 120 + e * .6 + sh * .9]];
    const I = [[U[1], U[0]], [362, 92 - e * .8 + sh], [505, 102 - e * .6 + sh * .9]];
    return { L, O, I, ox: interp(O, L), ix: interp(I, L), e };
  }

  /* ---------- svg context ---------- */
  function ctx(spec, col, view, extra = {}) {
    const pal = palette(col.h);
    const C = {
      s: spec, col, pal, view, out: [], sil: [], defs: new Set(), uid: 0,
      texOp: (TEX[spec.texture] ?? .1) * (view === 'detail' ? 1.6 : 1),
      lining: spec.lining ? mix(spec.lining, col.h, .35) : pal.deep,
      ...extra
    };
    C.id = p => p + (++C.uid);
    return C;
  }

  function texDef(C) {
    const t = C.pal.thread, s = C.s;
    let pat = '';
    switch (s.texture) {
      case 'knit': case 'cashmere': {
        const k = s.texture === 'knit' ? 5 : 3.6;
        pat = `<pattern id="tx" width="${k}" height="${k * .9}" patternUnits="userSpaceOnUse"><path d="M0 0L${k / 2} ${k * .8}L${k} 0" fill="none" stroke="${t}" stroke-width="${k * .16}"/></pattern>`; break;
      }
      case 'rib': pat = `<pattern id="tx" width="4" height="10" patternUnits="userSpaceOnUse"><rect width="1.7" height="10" fill="${t}"/></pattern>`; break;
      case 'wool': pat = `<pattern id="tx" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width=".9" height="2.6" fill="${t}"/></pattern>`; break;
      case 'twill': pat = `<pattern id="tx" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)"><rect width="1.2" height="3.2" fill="${t}"/></pattern>`; break;
      case 'denim': pat = `<pattern id="tx" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><rect width="1.3" height="3" fill="${t}"/><rect x="1.6" width=".5" height="3" fill="#ffffff" opacity=".5"/></pattern>`; break;
      case 'poplin': pat = `<pattern id="tx" width="2.4" height="2.4" patternUnits="userSpaceOnUse"><path d="M0 1.2H2.4M1.2 0V2.4" stroke="${t}" stroke-width=".45"/></pattern>`; break;
      case 'crepe': pat = `<pattern id="tx" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="1" cy="2" r=".6" fill="${t}"/><circle cx="4.5" cy="5.5" r=".5" fill="${t}"/><circle cx="5.5" cy="1.4" r=".4" fill="${t}"/><circle cx="2.6" cy="5" r=".35" fill="#fff" opacity=".6"/></pattern>`; break;
      case 'quilt': pat = `<radialGradient id="qg" r=".75"><stop offset="0" stop-color="#fff" stop-opacity="${C.pal.dark ? .05 : .08}"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${C.pal.dark ? .3 : .1}"/></radialGradient><pattern id="tx" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="26" height="26" fill="url(#qg)"/><path d="M0 .5H26M.5 0V26" stroke="${C.pal.edge}" stroke-width="1.1" opacity=".75"/><path d="M0 .5H26M.5 0V26" stroke="${t}" stroke-width=".6" stroke-dasharray="2 1.6" opacity=".7" transform="translate(.8 .8)"/></pattern>`; break;
      default: pat = `<pattern id="tx" width="10" height="10" patternUnits="userSpaceOnUse"></pattern>`;
    }
    let stripe = '';
    if (C.col.stripe) stripe = `<pattern id="st" width="7" height="10" patternUnits="userSpaceOnUse"><rect width="2.1" height="10" fill="${C.col.stripe}"/></pattern>`;
    if (C.col.pin) stripe = `<pattern id="st" width="11" height="10" patternUnits="userSpaceOnUse"><rect width=".7" height="10" fill="${C.col.pin}"/></pattern>`;
    const A = C.pal.shadeA, H = C.pal.hiA;
    return pat + stripe +
      `<linearGradient id="cy" x1="0" x2="1"><stop offset="0" stop-opacity="${A}"/><stop offset=".13" stop-opacity="${A * .28}"/><stop offset=".4" stop-color="#fff" stop-opacity="${H}"/><stop offset=".6" stop-color="#fff" stop-opacity="${H * .3}"/><stop offset=".86" stop-opacity="${A * .32}"/><stop offset="1" stop-opacity="${A * 1.1}"/></linearGradient>` +
      `<linearGradient id="vt" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${H * .5}"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-opacity="${A * .45}"/></linearGradient>` +
      `<filter id="fb" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.6"/></filter>` +
      `<filter id="fc" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>` +
      `<filter id="fs" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>`;
  }

  /* draw one shaded fabric part. folds: [{d, w, op, hi}] */
  function part(C, d, o = {}) {
    const P = C.pal, fill = o.fill || P.base;
    C.sil.push(d);
    let s = `<path d="${d}" fill="${fill}"/>`;
    if (C.col.stripe || C.col.pin) s += `<path d="${d}" fill="url(#st)" opacity=".9"/>`;
    if (C.texOp && !o.noTex) s += `<path d="${d}" fill="url(#tx)" opacity="${Math.min(1, C.texOp * (o.texK || 1))}"/>`;
    s += `<path d="${d}" fill="url(#cy)"/><path d="${d}" fill="url(#vt)"/>`;
    if (o.folds && o.folds.length) {
      const id = C.id('k');
      C.defs.add(`<clipPath id="${id}"><path d="${d}"/></clipPath>`);
      const fp = f => `<path d="${f.d}" stroke="${f.hi ? '#fff' : '#000'}" stroke-opacity="${r1(f.op * (f.hi ? (P.dark ? .5 : P.light ? .9 : .7) : (P.light ? .6 : 1)) * 100) / 100}" stroke-width="${f.w}"/>`;
      const crisp = o.folds.filter(f => !f.soft), soft = o.folds.filter(f => f.soft);
      s += `<g clip-path="url(#${id})" fill="none" stroke-linecap="round">` +
        (crisp.length ? `<g filter="url(#fb)">${crisp.map(fp).join('')}</g>` : '') +
        (soft.length ? `<g filter="url(#fc)">${soft.map(fp).join('')}</g>` : '') + '</g>';
    }
    s += `<path d="${d}" fill="none" stroke="${P.edge}" stroke-opacity="${o.edgeOp ?? .5}" stroke-width=".9" stroke-linejoin="round"/>`;
    C.out.push(s);
  }
  const flat = (C, d, fill, op = 1) => C.out.push(`<path d="${d}" fill="${fill}"${op < 1 ? ` opacity="${op}"` : ''}/>`);
  const stroke = (C, d, col, w = 1, op = 1, extra = '') => C.out.push(`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-opacity="${op}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`);
  const stitch = (C, d, op = .6) => stroke(C, d, C.pal.thread, .7, op, ' stroke-dasharray="2.2 1.8"');
  function button(C, x, y, r = 4.2, kind) {
    const col = kind ? BTN[kind] : C.s.btn ? BTN[C.s.btn] : mix(C.pal.base, '#000', .25);
    C.out.push(`<circle cx="${r1(x)}" cy="${r1(y + .8)}" r="${r}" fill="#000" opacity=".18"/><circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="${col}"/><circle cx="${r1(x)}" cy="${r1(y)}" r="${r * .72}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width=".5"/><circle cx="${r1(x - r * .3)}" cy="${r1(y - r * .32)}" r="${r * .34}" fill="#fff" opacity=".42"/>`);
  }

  /* ---------- necklines ---------- */
  function neckDepth(s) {
    return { crew: 177, turtle: 166, mock: 166, scoop: 222, boat: 166, v: s.vDepth || 252, wrap: s.vDepth || 262, collar: 184, band: 172, lapel: s.brk || 338, shawl: s.brk || 360, strap: 258 }[s.neck] ?? 177;
  }
  function neckNodes(g, view) {
    const s = g.s, nw = g.nw, dep = neckDepth(s);
    if (view === 'back') {
      if (s.neck === 'strap') return [n(0, 247), n(42, 243), n(g.U[0], 249, 1)];
      return [n(0, s.neck === 'boat' ? 162 : 159), n(nw * .62, 156), n(nw, 150, 1)];
    }
    switch (s.neck) {
      case 'scoop': return [n(0, dep), n(26, dep - 7), n(39, 186), n(nw, 152, 1)];
      case 'v': case 'wrap': case 'lapel': case 'shawl': return [n(0, dep, 1), n(nw * .5, (dep + 151) / 2 - 4), n(nw, 151, 1)];
      case 'strap': return [n(0, dep, 1), n(22, 240), n(40, 228, 1), n(60, 237), n(g.U[0], g.U[1], 1)];
      default: return [n(0, dep), n(nw * .58, dep - 4 - (dep - 150) * .12), n(nw, 150, 1)];
    }
  }
  const frontNeckY = (s, nw, x) => {
    const dep = neckDepth(s), t = Math.min(1, Math.abs(x) / nw);
    return ['v', 'wrap', 'lapel', 'shawl'].includes(s.neck) ? dep - (dep - 151) * t : dep - (dep - 150) * t ** 1.7;
  };

  function hemNodes(g, view) {
    const s = g.s, len = s.len, W = g.hemW, sag = g.sag;
    if (s.hemStyle === 'shirttail') return [n(W, len - 26, 1), n(W * .72, len - 12), n(W * .32, len + 2), n(0, len + 5)];
    if (s.hemStyle === 'cutaway' && view === 'front') return [n(W, len, 1), n(W * .55, len + sag * .7), n(15, len + 2, 1), n(0, len - 18, 1)];
    return [n(W, len, 1), n(W * .52, len + sag * .82), n(0, len + sag)];
  }
  const hemCurve = (g, off, wk = 1) => {
    const s = g.s, W = g.hemW * wk, len = s.len - off, sag = g.sag;
    if (s.hemStyle === 'shirttail') return [[-W + 2, len - 26], [-W * .72, len - 12], [-W * .32, len + 2], [0, len + 5], [W * .32, len + 2], [W * .72, len - 12], [W - 2, len - 26]];
    return [[-W + 2, len], [-W * .52, len + sag * .82], [0, len + sag], [W * .52, len + sag * .82], [W - 2, len]];
  };

  /* ---------- torso garments: front / back ---------- */
  function torsoFolds(g, view) {
    const s = g.s, F = [], W = g.hemW, len = s.len, U = g.U;
    // drag lines from the underarm towards the bust
    if (s.sleeve) F.push({ d: line([[U[0] - 4, U[1] + 10], [U[0] - 18, U[1] + 34], [U[0] - 34, U[1] + 52]]), w: 5, op: .16 });
    if (s.fit && s.fit.waist <= 10 && len > 360) F.push({ d: line([[g.w(340) - 2, 332], [g.w(340) - 16, 340], [g.w(340) - 30, 344]]), w: 4, op: .14 }, { d: line([[-g.w(340) + 2, 332], [-g.w(340) + 16, 340], [-g.w(340) + 30, 344]]), w: 4, op: .14 });
    // drape: a few irregular folds falling to the hem (dresses and coats only)
    if (len > 540) {
      const rnd = seed(len * 7 + W * 13), top = s.kind === 'coat' ? 400 : (s.flare || 0) >= .1 ? 372 : 440, k = s.folds || 4;
      for (let i = 0; i < k; i++) {
        const t = (i + .5) / k * 2 - 1 + (rnd() - .5) * .3, xt = t * g.w(top) * .55, xb = t * W * .8 + (rnd() - .5) * 12;
        const ym = top + (len - top) * (.42 + rnd() * .12), xm = (xt + xb) / 2 + (rnd() - .5) * 10;
        F.push({ d: line([[xt, top + rnd() * 40], [xm, ym], [xb, len + g.sag]]), w: 10 + rnd() * 10, op: .07 + rnd() * .06, soft: 1 });
        if (s.sheen) F.push({ d: line([[xt + 11, top + 50], [xm + 13, ym], [xb + 16, len]]), w: 9 + rnd() * 8, op: .26 + rnd() * .12, hi: 1, soft: 1 });
      }
    }
    if (s.sheen) F.push({ d: line([[-28, 200], [-34, 280], [-26, 360]]), w: 14, op: .5, hi: 1 });
    if (view === 'back') F.push({ d: line([[0, 170], [0, 260]]), w: 10, op: .06 });
    return F;
  }
  function seed(v) { let x = Math.floor(v) % 2147483647 || 7; return () => (x = x * 16807 % 2147483647) / 2147483647; }

  function sleeveNodes(g, sg) {
    const { L, O, I, ox, ix } = sg, [Sx, Sy] = g.S, U = g.U;
    const N = [n(Sx, Sy, 1)];
    O.slice(1).forEach(([y, x]) => { if (y < L - 10) N.push(n(x, y)); });
    N.push(n(ox, L, 1), n((ox + ix) / 2, L + 4.5), n(ix, L + 1, 1));
    I.slice(1).reverse().forEach(([y, x]) => { if (y < L - 10) N.push(n(x, y)); });
    N.push(n(U[0], U[1], 1));
    return N;
  }

  function drawSleeves(C, g) {
    const s = g.s, sg = sleeveGeo(g), cuffH = s.cuff === 'shirt' ? 24 : s.cuff === 'rib' ? 30 : s.cuff === 'turn' ? 18 : 0;
    const R = sleeveNodes(g, Object.assign({}, sg, { L: sg.L - (s.cuff === 'shirt' ? cuffH : 0), ox: interp(sg.O, sg.L - (s.cuff === 'shirt' ? cuffH : 0)), ix: interp(sg.I, sg.L - (s.cuff === 'shirt' ? cuffH : 0)) }));
    const folds = [];
    if (sg.L > 400) folds.push(
      { d: line([[interp(sg.I, 356) + 2, 350], [interp(sg.I, 360) + 12, 358], [interp(sg.I, 366) + 22, 362]]), w: 3.5, op: .25 },
      { d: line([[interp(sg.I, 372) + 2, 372], [interp(sg.I, 376) + 14, 378]]), w: 3, op: .2 },
      { d: line([[interp(sg.O, 300) - 6, 290], [interp(sg.O, 330) - 14, 330]]), w: 6, op: .18, hi: 1 });
    if (sg.L > 480) folds.push({ d: line([[interp(sg.I, 470) + 3, 466], [interp(sg.I, 474) + 16, 476]]), w: 3, op: .2 }, { d: line([[interp(sg.I, 440) + 3, 438], [interp(sg.I, 444) + 18, 450]]), w: 3, op: .16 });
    for (const side of [1, -1]) {
      const N = side > 0 ? R : mxn(R);
      part(C, loop(N), { folds: side > 0 ? folds : folds.map(f => ({ ...f, d: f.d.replace(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g, (m, x, y) => `${-x} ${y}`) })) });
      const L = sg.L, o = interp(sg.O, L), i = interp(sg.I, L);
      const ox = side * o, ix = side * i;
      if (s.cuff === 'shirt') {
        const cx = (o + i) / 2, cw = Math.min((o - i) / 2, 13.5);
        const cuff = poly([[side * (cx + cw + 1), L - cuffH], [side * (cx + cw), L], [side * (cx - cw), L + 1.5], [side * (cx - cw - 1), L - cuffH + 1.5]]);
        part(C, cuff, { edgeOp: .7 });
        stitch(C, line([[side * (cx + cw - 1), L - cuffH + 4], [side * (cx - cw), L - cuffH + 5.5]]));
        if (C.view !== 'back') button(C, side * (cx - cw * .45), L - cuffH / 2 + .5, 3);
      } else if (s.cuff === 'rib') {
        const cuff = poly([[ox, L - cuffH], [ox - side * 3, L], [ix + side * 3, L + 1.5], [ix, L - cuffH + 1]]);
        part(C, cuff, { texK: 1.5, edgeOp: .6 });
      } else if (s.cuff === 'turn') {
        const cuff = poly([[side * (o + 2), L - cuffH], [side * (o + 1.5), L], [side * (i - 1.5), L + 1.5], [side * (i - 2), L - cuffH + 1]]);
        part(C, cuff, { fill: mix(C.pal.base, '#ffffff', .04), edgeOp: .7 });
      } else if (s.cuff === 'strap') {
        const y = L - 46;
        const st = poly([[side * (interp(sg.O, y) + 1), y], [side * (interp(sg.O, y + 9) + 1), y + 9], [side * (interp(sg.I, y + 11) - 1), y + 11], [side * (interp(sg.I, y + 2) - 1), y + 2]]);
        part(C, st, { edgeOp: .8 });
        button(C, side * (interp(sg.I, y + 6) + 6), y + 6, 2.8);
      } else {
        stitch(C, line([[ox - side * 1.5, L - 7], [(ox + ix) / 2, L - 3], [ix + side * 1.5, L - 6]]));
      }
      // shadow of the sleeve opening
      if (sg.L < 450 && !s.cuff) C.out.push(`<path d="M${r1(ox)} ${r1(L)}Q${r1((ox + ix) / 2)} ${r1(L + 9)} ${r1(ix)} ${r1(L + 1)}Q${r1((ox + ix) / 2)} ${r1(L + 4)} ${r1(ox)} ${r1(L)}Z" fill="${C.pal.deep}" opacity=".85"/>`);
    }
  }

  function torso(C, g, view) {
    const s = g.s, nw = g.nw, U = g.U, len = s.len, dep = neckDepth(s);
    // 1. inside of the garment seen through the neck opening
    if (view === 'front') {
      if (s.neck === 'strap') {
        flat(C, loop([n(-U[0] + 3, 250, 1), n(-40, 236), n(0, 240), n(40, 236), n(U[0] - 3, 250, 1), n(30, 262), n(0, 272, 1), n(-30, 262)]), C.pal.deep);
        for (const sd of [1, -1]) stroke(C, line([[sd * 46, 160], [sd * 45, 200], [sd * 40, 244]]), mix(C.pal.deep, C.pal.base, .3), 4.4);
      } else {
        const fy = x => frontNeckY(s, nw, x) + 14;
        const isOpen = ['lapel', 'shawl'].includes(s.neck);
        flat(C, loop([n(-nw, 150, 1), n(-nw * .6, 157), n(0, 160), n(nw * .6, 157), n(nw, 150, 1), n(nw * .5, fy(nw * .5)), n(0, fy(0) + (isOpen ? 4 : 0), isOpen), n(-nw * .5, fy(nw * .5))]), isOpen ? C.lining : C.pal.deep);
        if (isOpen) { // lining seam + label
          stroke(C, line([[0, 164], [0, dep]]), '#000', .8, .25);
          C.out.push(`<rect x="-9" y="168" width="18" height="9" rx="1" fill="#f3efe8" opacity=".85"/>`);
        } else if (!['turtle', 'mock'].includes(s.neck)) C.out.push(`<rect x="-7.5" y="160" width="15" height="7" rx="1" fill="#f3efe8" opacity=".8"/>`);
      }
    } else if (s.neck !== 'strap') {
      flat(C, `M${-nw} 150C${-nw * .4} 145 ${nw * .4} 145 ${nw} 150C${nw * .5} 156 ${-nw * .5} 156 ${-nw} 150Z`, C.pal.deep);
    } else {
      flat(C, loop([n(-U[0] + 3, 250, 1), n(-42, 230), n(-20, 244), n(0, 250), n(20, 244), n(42, 230), n(U[0] - 3, 250, 1), n(0, 262, 1)]), C.pal.deep);
    }
    // 2. sleeves sit behind the body
    if (s.sleeve) drawSleeves(C, g);
    // 3. body
    const R = [...neckNodes(g, view)];
    if (s.neck !== 'strap') {
      R.push(n(g.S[0], g.S[1], 1));
      R.push(n(g.S[0] - (s.sleeve ? 5 + g.drop * .3 : -3), (g.S[1] + U[1]) / 2 + (s.sleeve ? 2 : 6)));
      R.push(n(U[0], U[1], 1));
    }
    for (const y of [300, 340, 430]) if (y > U[1] + 22 && y < len - 36) R.push(n(g.w(y), y));
    if (len > 560) R.push(n((g.w(430) + g.hemW) / 2 + 2, (430 + len) / 2));
    R.push(...hemNodes(g, view));
    const body = loop(sym(R));
    part(C, body, { folds: torsoFolds(g, view) });
    // 4. details
    if (s.hemStyle === 'rib') {
      const W = g.hemW, y = len, sg = g.sag;
      part(C, loop([n(-W, y - 30, 1), n(0, y - 30 + sg * .85), n(W, y - 30, 1), n(W - 3, y, 1), n((W - 3) * .52, y + sg * .8), n(0, y + sg), n(-(W - 3) * .52, y + sg * .8), n(-W + 3, y, 1)]), { texK: 1.4, edgeOp: .55 });
    } else if (!['knit', 'rib', 'cashmere', 'quilt'].includes(s.texture)) stitch(C, line(hemCurve(g, 8)), .55);
    if (s.slit && view === 'front') stroke(C, line([[g.hemW * .55, len + g.sag * .7], [g.hemW * .5, len - 90]]), C.pal.edge, 1.2, .7);
    if ((s.hemStyle === 'vent' || s.vent) && view === 'back') { stroke(C, line([[0, len + g.sag], [0, len - 110]]), C.pal.edge, 1.3, .7); stroke(C, line([[9, len + g.sag - .5], [9, len - 110], [0, len - 120]]), C.pal.edge, 1, .5); }
    if (view === 'front') frontDetails(C, g); else backDetails(C, g);
  }

  function collarStand(C, nw, top, fill) {
    part(C, loop([n(-nw - 1, 151, 1), n(-nw + 3, top + 4), n(0, top, 0), n(nw - 3, top + 4), n(nw + 1, 151, 1), n(0, 161)]), { fill, edgeOp: .6 });
  }

  function lapels(C, g, shawl) {
    const brk = neckDepth(g.s), nw = g.nw, P = C.pal;
    const R = shawl
      ? [n(24, 141, 1), n(54, 176), n(68, 238), n(48, (brk + 238) / 2), n(3, brk, 1), n(16, (brk + 151) / 2), n(nw - 2, 154, 1)]
      : g.s.peak
        ? [n(24, 141, 1), n(56, 186, 1), n(50, 204, 1), n(80, 196, 1), n(56, 262), n(3, brk, 1), n(16, (brk + 151) / 2 - 4), n(nw - 2, 155, 1)]
        : [n(24, 141, 1), n(58, 190, 1), n(47, 205, 1), n(72, 214, 1), n(50, 264), n(3, brk, 1), n(16, (brk + 151) / 2 - 4), n(nw - 2, 155, 1)];
    for (const side of [1, -1]) {
      const N = side > 0 ? R : mxn(R), d = loop(N);
      // lapel shadow on the body
      C.out.push(`<path d="${d}" fill="#000" opacity="${P.dark ? .45 : .2}" filter="url(#fb)" transform="translate(${side * 3} 3)"/>`);
      part(C, d, { fill: mix(P.base, '#ffffff', P.dark ? .06 : .05), edgeOp: .75, folds: [{ d: line([[side * 8, brk - 30], [side * 20, (brk + 151) / 2], [side * 28, 170]]), w: 7, op: .35, hi: 1 }] });
      if (!shawl) stitch(C, loop(N.map(q => ({ p: [q.p[0] - side * 3.2, q.p[1] + (q.p[1] < 200 ? 2 : -1)], c: q.c }))), .35);
    }
  }

  function frontDetails(C, g) {
    const s = g.s, nw = g.nw, len = s.len, P = C.pal, dep = neckDepth(s);
    // necklines
    if (s.neck === 'crew' && ['knit', 'rib', 'cashmere'].includes(s.texture)) {
      const b = loop([n(-nw - 1, 150, 1), n(-nw * .58, dep - 8), n(0, dep + 1), n(nw * .58, dep - 8), n(nw + 1, 150, 1), n(nw + 7, 152, 1), n(nw * .62, dep + 4), n(0, dep + 11), n(-nw * .62, dep + 4), n(-nw - 7, 152, 1)]);
      part(C, b, { texK: 1.5, edgeOp: .55, noTex: s.texture === 'quilt' });
    }
    if (s.neck === 'crew' && s.texture === 'quilt') stroke(C, line([[-nw, 151], [-nw * .58, dep - 4], [0, dep + 1], [nw * .58, dep - 4], [nw, 151]]), s.binding || P.deep, 4);
    if (s.neck === 'scoop') stitch(C, line([[-nw + 3, 154], [-39 + 3, 188], [-26, dep - 12], [0, dep - 5], [26, dep - 12], [36, 188], [nw - 3, 154]]), .45);
    if (s.neck === 'turtle' || s.neck === 'mock') {
      const top = s.neck === 'turtle' ? 104 : 124;
      C.out.push(`<ellipse cx="0" cy="${top + 1}" rx="25" ry="6" fill="${P.deep}"/>`);
      part(C, loop([n(-25, top, 1), n(0, top + 5), n(25, top, 1), n(28, (top + 160) / 2), n(31, 162, 1), n(0, 168), n(-31, 162, 1), n(-28, (top + 160) / 2)]), { texK: 1.6, edgeOp: .55, folds: [{ d: line([[-14, top + 14], [-10, 150]]), w: 4, op: .18 }, { d: line([[12, top + 10], [8, 152]]), w: 4, op: .14 }] });
      if (s.neck === 'turtle') stroke(C, line([[-26, 134], [0, 139], [26, 134]]), P.edge, 1.2, .55);
    }
    if (s.neck === 'collar') {
      collarStand(C, nw, 133, P.deep);
      const leaf = [n(2, 190, 1), n(25, 143, 1), n(58, 163, 1), n(53, 186), n(44, 213, 1)];
      for (const side of [1, -1]) {
        const N = side > 0 ? leaf : mxn(leaf), d = loop(N);
        C.out.push(`<path d="${d}" fill="#000" opacity=".22" filter="url(#fb)" transform="translate(${side * 2} 3)"/>`);
        part(C, d, { fill: mix(P.base, '#ffffff', .04), edgeOp: .7 });
        stitch(C, line(N.slice(2).map(q => [q.p[0] - side * 3, q.p[1] - 1.5])), .5);
      }
    }
    if (s.neck === 'band') {
      collarStand(C, nw, 130, P.deep);
      for (const side of [1, -1]) {
        const N = [n(2, 172, 1), n(2, 152, 1), n(nw * .6, 146), n(nw + 2, 134, 1), n(nw + 1, 151, 1), n(nw * .58, 166)];
        part(C, loop(side > 0 ? N : mxn(N)), { edgeOp: .7 });
      }
      if (s.tie) { // pussy-bow
        const d1 = `M0 176C-26 166 -40 180 -30 192C-22 200 -8 188 0 178Z`, d2 = `M0 176C26 166 40 180 30 192C22 200 8 188 0 178Z`;
        part(C, d1, { edgeOp: .6 }); part(C, d2, { edgeOp: .6 });
        part(C, `M-3 178C-12 210 -20 250 -16 290L-6 292C-6 250 -2 210 3 180Z`, { edgeOp: .5, folds: [{ d: 'M-8 200L-12 280', w: 3, op: .25 }] });
        part(C, `M3 178C14 214 24 246 22 284L12 286C12 246 6 214 -1 180Z`, { edgeOp: .5 });
        part(C, `M-6 172h12v11h-12z`, { edgeOp: .7 });
      }
    }
    if (s.neck === 'lapel' || s.neck === 'shawl') {
      collarStand(C, nw + 2, 128, mix(P.base, '#000', .08));
      lapels(C, g, s.neck === 'shawl');
    }
    if (s.neck === 'strap') {
      for (const sd of [1, -1]) {
        stroke(C, line([[sd * 40, 230], [sd * 43, 195], [sd * 46, 160]]), P.base, 4.6);
        stroke(C, line([[sd * 39.2, 229], [sd * 42.2, 194], [sd * 45, 161]]), '#fff', 1.2, P.dark ? .18 : .4);
      }
      stitch(C, line([[-g.U[0] + 4, 250], [-60, 241], [-40, 232], [-22, 244], [0, 262], [22, 244], [40, 232], [60, 241], [g.U[0] - 4, 250]]), .4);
    }
    if (s.neck === 'wrap') {
      const wx = g.w(345);
      C.out.push(`<path d="M0 ${dep}C-12 ${dep + 26} -34 ${dep + 56} ${-wx + 2} 346" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="5" filter="url(#fb)"/>`);
      stroke(C, `M0 ${dep}C-12 ${dep + 26} -34 ${dep + 56} ${-wx + 2} 346`, P.edge, 1.1, .8);
    }
    // closures
    const bx = s.closure;
    if (bx === 'buttons') {
      stitch(C, line([[-7, dep + 6], [-7, len - 4]]), .45); stitch(C, line([[7, dep + 6], [7, len - 2]]), .45);
      const y0 = s.neck === 'collar' ? 200 : s.neck === 'band' ? (s.tie ? 300 : 184) : dep + 14;
      for (let y = y0; y < len - 30; y += s.btnStep || 54) button(C, 0, y, 3.6);
    }
    if (bx === 'cardigan') {
      const edge = line([[-nw, 152], [-nw * .5, (dep + 151) / 2 - 4], [0, dep], [0, len + g.sag]]);
      const edge2 = line([[nw, 152], [nw * .5, (dep + 151) / 2 - 4], [0, dep]]);
      for (const e of [edge, edge2]) { stroke(C, e, P.base, 11); C.out.push(`<path d="${e}" fill="none" stroke="url(#tx)" stroke-width="11" opacity="${C.texOp * 1.4}"/>`); stroke(C, e, P.edge, 11, .14); }
      stroke(C, line([[0, dep + 2], [0, len + g.sag]]), P.edge, .9, .7);
      for (let y = dep - 30; y < len - 10; y += 34) if (y > 170) button(C, y < dep ? -((dep - y) / (dep - 151)) * nw * .95 - 1.5 : -1.5, y, 3.4);
    }
    if (bx === 'sb') { button(C, 2, dep + 8, 5); if (!s.oneBtn) button(C, 2, dep + 62, 5); }
    if (bx === 'db') {
      const ex = -30;
      C.out.push(`<path d="M0 ${dep}L${ex} ${dep + 12}L${ex} ${len + 2}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="5" filter="url(#fb)" transform="translate(-2 0)"/>`);
      stroke(C, `M0 ${dep}L${ex} ${dep + 12}L${ex} ${len + 2}`, P.edge, 1.2, .85);
      for (const y of [dep + 14, dep + 64]) { button(C, -22, y, 4.8); button(C, 22, y, 4.8); }
      button(C, -26, dep - 40, 4.4); button(C, 26, dep - 40, 4.4);
    }
    if (bx === 'snaps') {
      stroke(C, line([[0, dep + 2], [0, len + g.sag]]), s.binding || P.deep, 3.5);
      for (let y = dep + 26; y < len - 10; y += 62) { C.out.push(`<circle cx="0" cy="${y}" r="3.6" fill="${BTN.gold}"/><circle cx="-1" cy="${y - 1}" r="1.4" fill="#fff" opacity=".5"/>`); }
    }
    if (s.binding) { stroke(C, line(hemCurve(g, 1.5)), s.binding, 4); }
    // pockets
    if (s.pockets === 'flap') {
      for (const sd of [1, -1]) {
        const y = 448, x0 = 26, x1 = 80;
        C.out.push(`<path d="M${sd * x0} ${y + 16}L${sd * x1} ${y + 12}" stroke="#000" stroke-opacity=".3" stroke-width="5" filter="url(#fb)"/>`);
        part(C, poly([[sd * x0, y + 1], [sd * x1, y - 3], [sd * (x1 + .5), y + 13], [sd * (x0 + .5), y + 17]]), { edgeOp: .8 });
        stitch(C, line([[sd * (x0 + 3), y + 13.5], [sd * (x1 - 3), y + 9.5]]), .4);
      }
      if (s.chestWelt) { part(C, poly([[36, 266], [66, 262], [66.5, 267], [36.5, 271]]), { edgeOp: .8 }); }
    }
    if (s.pockets === 'chest') {
      const d = 'M30 222L62 222L62 262L46 270L30 262Z';
      C.out.push(`<path d="${d}" fill="#000" opacity=".14" filter="url(#fb)" transform="translate(1 2)"/>`);
      part(C, d, { edgeOp: .55 }); stitch(C, 'M30 227L62 227', .45);
    }
    if (s.pockets === 'patch') {
      for (const sd of [1, -1]) { const d = poly([[sd * 34, 470], [sd * 84, 466], [sd * 86, 530], [sd * 38, 534]]); part(C, d, { edgeOp: .7 }); stitch(C, line([[sd * 35, 477], [sd * 84.5, 473]]), .45); }
    }
    if (s.pockets === 'welt') {
      for (const sd of [1, -1]) { stroke(C, line([[sd * 44, 400], [sd * 64, 452]]), P.deep, 3.4); stroke(C, line([[sd * 46, 398], [sd * 66, 450]]), '#fff', .8, .3); }
    }
    // waist
    if (s.waist === 'seam') stroke(C, line([[-g.w(340), 338], [0, 343], [g.w(340), 338]]), P.edge, 1, .7);
    if (s.waist === 'belt' || s.waist === 'buckle' || s.waist === 'tie') {
      const w = g.w(342) + 2, y = s.beltY || 336;
      const band = loop([n(-w, y, 1), n(0, y + 5), n(w, y, 1), n(w, y + 16, 1), n(0, y + 21), n(-w, y + 16, 1)]);
      C.out.push(`<path d="${band}" fill="#000" opacity=".25" filter="url(#fb)" transform="translate(0 3)"/>`);
      part(C, band, { fill: mix(P.base, '#000', .05), edgeOp: .8 });
      stitch(C, line([[-w + 2, y + 3.5], [0, y + 8.5], [w - 2, y + 3.5]]), .4); stitch(C, line([[-w + 2, y + 12.5], [0, y + 17.5], [w - 2, y + 12.5]]), .4);
      if (s.waist === 'buckle') {
        C.out.push(`<rect x="-13" y="${y - 1}" width="22" height="23" rx="3" fill="none" stroke="${mix(P.base, '#000', .3)}" stroke-width="4"/><rect x="-13" y="${y - 1}" width="22" height="23" rx="3" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="1"/>`);
        part(C, poly([[8, y + 6], [32, y + 14], [36, y + 78], [26, y + 82], [20, y + 22]]), { edgeOp: .7 });
      } else if (s.waist === 'belt') {
        part(C, `M-6 ${y + 2}C-4 ${y + 30} -12 ${y + 70} -20 ${y + 120}L-6 ${y + 122}C2 ${y + 76} 8 ${y + 34} 6 ${y + 4}Z`, { edgeOp: .6, folds: [{ d: `M-2 ${y + 20}L-12 ${y + 100}`, w: 3, op: .25 }] });
        part(C, `M2 ${y + 2}C8 ${y + 36} 12 ${y + 64} 16 ${y + 104}L28 ${y + 100}C22 ${y + 60} 16 ${y + 30} 10 ${y + 4}Z`, { edgeOp: .6 });
        part(C, `M-10 ${y - 3}C-12 ${y + 8} -8 ${y + 22} 0 ${y + 24}C9 ${y + 22} 12 ${y + 8} 10 ${y - 3}C4 ${y - 7} -4 ${y - 7} -10 ${y - 3}Z`, { edgeOp: .7 });
      }
    }
    if (s.waist === 'wrap') {
      const x = -g.w(345) + 18, y = 344;
      part(C, `M${x} ${y}C${x - 16} ${y - 14} ${x - 34} ${y - 6} ${x - 30} ${y + 8}C${x - 24} ${y + 18} ${x - 10} ${y + 8} ${x} ${y + 2}Z`, { edgeOp: .65 });
      part(C, `M${x} ${y}C${x + 14} ${y - 16} ${x + 32} ${y - 10} ${x + 28} ${y + 6}C${x + 22} ${y + 16} ${x + 8} ${y + 8} ${x} ${y + 2}Z`, { edgeOp: .65 });
      part(C, `M${x - 3} ${y + 2}C${x - 8} ${y + 40} ${x - 14} ${y + 80} ${x - 22} ${y + 118}L${x - 12} ${y + 121}C${x - 4} ${y + 84} ${x + 1} ${y + 44} ${x + 3} ${y + 4}Z`, { edgeOp: .55 });
      part(C, `M${x + 1} ${y + 2}C${x + 8} ${y + 34} ${x + 12} ${y + 70} ${x + 12} ${y + 104}L${x + 22} ${y + 102}C${x + 20} ${y + 66} ${x + 14} ${y + 32} ${x + 5} ${y + 2}Z`, { edgeOp: .55 });
      part(C, `M${x - 7} ${y - 6}h14v14h-14z`, { edgeOp: .75 });
    }
    if (s.epaulettes) {
      for (const sd of [1, -1]) {
        const a = [sd * (nw + 10), 152], b = [sd * (g.S[0] - 6), g.S[1] - 1];
        part(C, poly([[a[0], a[1] - 4], [b[0], b[1] - 5], [b[0], b[1] + 5], [a[0], a[1] + 5]]), { edgeOp: .75 });
        button(C, a[0] + sd * 6, a[1] + .5, 2.6);
      }
    }
  }

  function backDetails(C, g) {
    const s = g.s, len = s.len, P = C.pal;
    if (s.neck === 'lapel' || s.neck === 'shawl') {
      const nw = g.nw + 4;
      part(C, loop([n(-nw - 1, 151, 1), n(-nw * .5, 141), n(0, 138), n(nw * .5, 141), n(nw + 1, 151, 1), n(nw + 20, 163, 1), n(nw * .5, 175), n(0, 178), n(-nw * .5, 175), n(-nw - 20, 163, 1)]), { fill: mix(P.base, '#ffffff', .03), edgeOp: .7 });
      stitch(C, line([[-nw - 14, 162], [-nw * .5, 171], [0, 174], [nw * .5, 171], [nw + 14, 162]]), .35);
    }
    if (s.neck === 'collar') {
      part(C, loop([n(-31, 151, 1), n(-28, 134, 1), n(0, 131), n(28, 134, 1), n(31, 151, 1), n(44, 160, 1), n(0, 172), n(-44, 160, 1)]), { fill: mix(P.base, '#ffffff', .04), edgeOp: .7 });
    }
    if (s.neck === 'band') part(C, loop([n(-30, 152, 1), n(-27, 131, 1), n(0, 129), n(27, 131, 1), n(30, 152, 1), n(0, 160)]), { edgeOp: .7 });
    if (s.neck === 'turtle' || s.neck === 'mock') {
      const top = s.neck === 'turtle' ? 104 : 124;
      part(C, loop([n(-25, top, 1), n(0, top - 2), n(25, top, 1), n(28, (top + 160) / 2), n(31, 160, 1), n(0, 162), n(-31, 160, 1), n(-28, (top + 160) / 2)]), { texK: 1.6, edgeOp: .55 });
      if (s.neck === 'turtle') stroke(C, line([[-26, 134], [0, 131], [26, 134]]), P.edge, 1.2, .55);
    }
    if (s.neck === 'crew' && ['knit', 'rib', 'cashmere'].includes(s.texture)) part(C, loop([n(-g.nw - 1, 150, 1), n(0, 159), n(g.nw + 1, 150, 1), n(g.nw + 7, 152, 1), n(0, 167), n(-g.nw - 7, 152, 1)]), { texK: 1.5, edgeOp: .55 });
    if (s.neck === 'strap') for (const sd of [1, -1]) { stroke(C, line([[sd * 46, 160], [sd * 44, 200], [sd * 41, 246]]), P.base, 4.6); stroke(C, line([[sd * 45.2, 161], [sd * 43.2, 200], [sd * 40.2, 245]]), '#fff', 1.1, P.dark ? .16 : .35); }
    if (s.back === 'zip' || ((s.kind === 'dress') && !s.back)) {
      stroke(C, line([[0, s.neck === 'strap' ? 250 : 160], [0, 450]]), P.edge, 1.4, .8);
      C.out.push(`<rect x="-2.6" y="${s.neck === 'strap' ? 251 : 161}" width="5.2" height="11" rx="1.6" fill="${mix(P.base, '#000', .35)}"/>`);
    }
    if (s.back === 'yoke') {
      stroke(C, line([[-g.S[0] + 4, 204], [0, 208], [g.S[0] - 4, 204]]), P.edge, 1, .7);
      stitch(C, line([[-g.S[0] + 6, 209], [0, 213], [g.S[0] - 6, 209]]), .4);
      stroke(C, line([[-10, 208], [-12, 270]]), P.edge, 1, .45); stroke(C, line([[10, 208], [12, 270]]), P.edge, 1, .45);
    }
    if (s.kind === 'jacket' || s.kind === 'coat') stroke(C, line([[0, 172], [0, 340], [0, len - (s.hemStyle === 'vent' || s.vent ? 110 : 0)]]), P.edge, 1, .55);
    if (s.waist === 'belt' || s.waist === 'buckle' || s.waist === 'tie') {
      const w = g.w(342) + 2, y = s.beltY || 336;
      const band = loop([n(-w, y, 1), n(0, y + 5), n(w, y, 1), n(w, y + 16, 1), n(0, y + 21), n(-w, y + 16, 1)]);
      part(C, band, { fill: mix(P.base, '#000', .05), edgeOp: .8 });
      for (const x of [-w * .7, w * .7]) part(C, poly([[x - 4, y - 5], [x + 4, y - 5], [x + 4, y + 25], [x - 4, y + 25]]), { edgeOp: .7 });
    }
    if (s.waist === 'seam' || s.waist === 'wrap') stroke(C, line([[-g.w(340), 338], [0, 343], [g.w(340), 338]]), P.edge, 1, .6);
    if (s.epaulettes) stroke(C, line([[-g.S[0] + 10, 230], [-20, 240], [0, 244], [20, 240], [g.S[0] - 10, 230]]), P.edge, 1, .5);
  }

  /* ---------- bottoms ---------- */
  const LEGS = {
    wide: { o: [[430, 96], [560, 100], [690, 106], [960, 116]], i: [[488, 6], [560, 9], [690, 10], [960, 6]] },
    straight: { o: [[430, 92], [560, 86], [690, 79], [960, 77]], i: [[488, 6], [560, 12], [690, 22], [960, 27]] },
    tapered: { o: [[430, 91], [560, 82], [690, 67], [960, 56]], i: [[488, 6], [560, 11], [690, 24], [960, 31]] }
  };
  function trousers(C, g, view) {
    const s = g.s, len = s.len, P = C.pal, L = LEGS[s.leg || 'straight'], wW = g.wW;
    const ox = y => interp(L.o, y) + (s.fit?.hip || 0) * .3, ix = y => interp(L.i, y);
    // inside back of the waistband
    if (view === 'front') flat(C, `M${-wW} 324C${-wW * .5} 314 ${wW * .5} 314 ${wW} 324C${wW * .5} 330 ${-wW * .5} 330 ${-wW} 324Z`, P.deep);
    const R = [n(0, 328), n(wW * .55, 326.5), n(wW, 324, 1), n(g.hipW - 2, 420)];
    for (const y of [560, 690]) if (y < len - 40) R.push(n(ox(y), y));
    R.push(n(ox(len), len, 1), n((ox(len) + ix(len)) / 2, len + 4), n(ix(len), len + 1, 1));
    for (const y of [690, 560]) if (y < len - 40) R.push(n(ix(y), y));
    R.push(n(7, 494), n(0, 486, 1));
    const folds = [];
    for (const sd of [1, -1]) {
      const cx = sd * (ox(700) + ix(700)) / 2;
      folds.push({ d: line([[cx, 400], [cx, 700], [sd * (ox(len) + ix(len)) / 2, len]]), w: 2.4, op: .2, hi: 1 });
      folds.push({ d: line([[cx + sd * 4, 420], [cx + sd * 4, 700], [sd * ((ox(len) + ix(len)) / 2 + 4), len]]), w: 3, op: .1 });
      folds.push({ d: line([[sd * ix(520), 500], [sd * (ix(520) + 22), 530]]), w: 4, op: .16 });
      if (s.leg === 'wide') folds.push({ d: line([[sd * (ox(600) - 12), 620], [sd * (ox(len) - 14), len]]), w: 8, op: .14 }, { d: line([[sd * (ix(600) + 14), 620], [sd * (ix(len) + 18), len]]), w: 7, op: .12 });
      folds.push({ d: line([[sd * (ix(len) + 4), len - 36], [sd * ((ox(len) + ix(len)) / 2), len - 30], [sd * (ox(len) - 4), len - 40]]), w: 4, op: .14 });
    }
    part(C, loop(sym(R)), { folds });
    // waistband
    const wb = loop([n(-wW, 324, 1), n(0, 330), n(wW, 324, 1), n(wW + .5, 346, 1), n(0, 352), n(-wW - .5, 346, 1)]);
    part(C, wb, { fill: mix(P.base, '#ffffff', .02), edgeOp: .75 });
    stitch(C, line([[-wW + 2, 343], [0, 348.5], [wW - 2, 343]]), .45);
    const loops = s.jeans ? [-50, -18, 18, 50] : [-46, 46];
    for (const x of loops) part(C, poly([[x - 3, 322], [x + 3, 322], [x + 3, 352], [x - 3, 352]]), { edgeOp: .7 });
    if (view === 'front') {
      if (s.jeans) button(C, 0, 336, 4.4, 'gold'); else if (s.hook !== false) C.out.push(`<rect x="-2" y="333" width="4" height="7" rx="1" fill="${P.deep}"/>`);
      stroke(C, `M8 352L8 430C8 446 4 458 0 466`, P.edge, 1, .6);
      if (s.jeans) {
        const th = '#C69A57';
        stroke(C, `M8 352L8 430C8 446 4 458 0 466`, th, .8, .9, ' stroke-dasharray="2.4 1.6"');
        for (const sd of [1, -1]) {
          stroke(C, `M${sd * 30} 352C${sd * 34} 378 ${sd * 52} 392 ${sd * (g.hipW - 6)} 396`, P.edge, 1.2, .8);
          stroke(C, `M${sd * 34} 352C${sd * 38} 374 ${sd * 54} 386 ${sd * (g.hipW - 6)} 390`, th, .8, .9, ' stroke-dasharray="2.4 1.6"');
          C.out.push(`<circle cx="${sd * (g.hipW - 8)}" cy="393" r="2" fill="${BTN.gold}"/>`);
        }
        stroke(C, 'M-48 356L-48 378L-66 380', th, .8, .9, ' stroke-dasharray="2.4 1.6"');
      } else {
        for (const sd of [1, -1]) {
          stroke(C, `M${sd * (wW - 14)} 352C${sd * (wW - 6)} 378 ${sd * (g.hipW - 12)} 400 ${sd * (g.hipW - 2)} 418`, P.edge, 1.2, .75);
          for (let k = 0; k < (s.pleats || 0); k++) stroke(C, line([[sd * (22 + k * 14), 352], [sd * (23 + k * 14), 380], [sd * (26 + k * 14), 410]]), P.edge, 1, .55);
        }
      }
    } else {
      stroke(C, 'M0 352L0 486', P.edge, 1.2, .7);
      for (const sd of [1, -1]) {
        if (s.jeans) {
          const d = poly([[sd * 18, 378], [sd * 64, 372], [sd * 66, 424], [sd * 44, 440], [sd * 22, 428]]);
          part(C, d, { edgeOp: .7 }); stroke(C, `M${sd * 18} 360L${sd * 74} 352`, P.edge, 1, .6);
        } else { stroke(C, line([[sd * 26, 382], [sd * 62, 378]]), P.deep, 3); C.out.push(`<circle cx="${sd * 44}" cy="388" r="2.4" fill="${mix(P.base, '#000', .3)}"/>`); }
      }
    }
    stitch(C, line([[-ox(len) + 2, len - 5], [-ix(len) - 2, len - 4]]), .45); stitch(C, line([[ox(len) - 2, len - 5], [ix(len) + 2, len - 4]]), .45);
    if (s.hemSlit && view === 'front') for (const sd of [1, -1]) stroke(C, line([[sd * ox(len), len], [sd * (ox(len) - 1), len - 40]]), P.edge, 1.2, .8);
  }

  function skirt(C, g, view) {
    const s = g.s, len = s.len, P = C.pal, wW = g.wW, W = g.hemW, sag = g.sag;
    if (view === 'front') flat(C, `M${-wW} 324C${-wW * .5} 314 ${wW * .5} 314 ${wW} 324C${wW * .5} 330 ${-wW * .5} 330 ${-wW} 324Z`, P.deep);
    const R = [n(0, 328), n(wW * .55, 326.5), n(wW, 324, 1), n(g.hipW, 425)];
    if (len > 600) R.push(n((g.hipW + W) / 2 + 3, (425 + len) / 2));
    R.push(n(W, len, 1), n(W * .52, len + sag * .82), n(0, len + sag));
    const folds = [];
    const k = s.style === 'pleated' ? 0 : (s.folds || 5), rnd = seed(len * 11 + W);
    for (let i = 0; i < k; i++) {
      const t = (i + .5) / k * 2 - 1 + (rnd() - .5) * .3, ym = 380 + (len - 380) * (.45 + rnd() * .1);
      const xt = t * wW * .7, xm = t * W * .5 + (rnd() - .5) * 10, xb = t * W * .86 + (rnd() - .5) * 12;
      folds.push({ d: line([[xt, 372 + rnd() * 40], [xm, ym], [xb, len + sag]]), w: 10 + rnd() * 10, op: .08 + rnd() * .07, soft: 1 });
      if (s.sheen) folds.push({ d: line([[xt + 11, 400], [xm + 13, ym], [xb + 16, len]]), w: 9 + rnd() * 8, op: .3 + rnd() * .15, hi: 1, soft: 1 });
    }
    const body = loop(sym(R));
    part(C, body, { folds });
    if (s.style === 'pleated') {
      const id = C.id('k'); C.defs.add(`<clipPath id="${id}"><path d="${body}"/></clipPath>`);
      let pl = '';
      const m = 22;
      for (let i = 0; i < m; i++) {
        const a = i / m * 2 - 1, b = (i + 1) / m * 2 - 1, c = (a + b) / 2;
        const top = y => y, xa = a * wW, xb = b * wW, ha = a * W, hb = b * W, hc = c * W;
        const yh = x => len + sag * (1 - (x / W) ** 2);
        pl += `<path d="M${r1(xa)} 346L${r1(ha)} ${r1(yh(ha))}L${r1(hc)} ${r1(yh(hc) + 2)}L${r1((xa + xb) / 2)} 346Z" fill="#000" opacity="${P.light ? .06 : .14}"/>`;
        pl += `<path d="M${r1((xa + xb) / 2)} 346L${r1(hc)} ${r1(yh(hc) + 2)}L${r1(hb)} ${r1(yh(hb))}L${r1(xb)} 346Z" fill="#fff" opacity="${P.dark ? .05 : .12}"/>`;
        pl += `<path d="M${r1(xa)} 346L${r1(ha)} ${r1(yh(ha))}" stroke="${P.edge}" stroke-opacity=".35" stroke-width=".6"/>`;
        void top;
      }
      C.out.push(`<g clip-path="url(#${id})">${pl}</g>`);
      // zig-zag hem edge
      let zz = '';
      for (let i = 0; i <= m; i++) { const x = (i / m * 2 - 1) * W; zz += `${i ? 'L' : 'M'}${r1(x)} ${r1(len + sag * (1 - (x / W) ** 2) + (i % 2 ? 2.5 : 0))}`; }
      stroke(C, zz, P.edge, .9, .5);
    }
    if (s.style !== 'slip') {
      const wb = loop([n(-wW, 324, 1), n(0, 330), n(wW, 324, 1), n(wW + .5, 344, 1), n(0, 350), n(-wW - .5, 344, 1)]);
      part(C, wb, { fill: mix(P.base, '#ffffff', .03), edgeOp: .75, noTex: s.style === 'pleated' });
    } else {
      stitch(C, line([[-wW + 2, 333], [0, 338.5], [wW - 2, 333]]), .4);
      if (view === 'front') for (let x = -wW + 8; x < wW - 4; x += 9) stroke(C, line([[x, 327 + (1 - (x / wW) ** 2) * 5], [x + 1, 342 + (1 - (x / wW) ** 2) * 5]]), P.edge, .8, .22);
    }
    if (view === 'back') { stroke(C, 'M0 344L0 450', P.edge, 1.3, .8); C.out.push(`<rect x="-2.4" y="345" width="4.8" height="10" rx="1.5" fill="${mix(P.base, '#000', .35)}"/>`); }
    if (s.style !== 'pleated') stitch(C, line(hemCurve(g, 8)), .5);
  }

  /* ---------- side view ---------- */
  function side(C, g) {
    const s = g.s, len = s.len, P = C.pal, f = g.fit, ease = (s.fit && s.fit.bust) || 8;
    const fl = s.flare || 0;
    const bottom = isBottom(s);
    const eF = y => y < 300 ? ease * .6 : y < 380 ? f.waist * .55 : f.hip * .5;
    const eB = y => y < 300 ? ease * .4 + g.drop * .3 : y < 380 ? f.waist * .45 : f.hip * .5;
    const fx = y => interp(PF, y) + eF(y), bx = y => interp(PB, y) - eB(y);
    const R = [];
    if (s.kind === 'trousers') {
      const L = { wide: [62, -60, 60, -60], straight: [40, -38, 36, -36], tapered: [32, -30, 25, -23] }[s.leg || 'straight'];
      R.push(n(bx(328), 322, 1), n(fx(328), 326, 1), n(fx(430) + 2, 430), n(fx(560) + 4, 560), n(L[0], 700), n(L[2], len, 1), n(0, len + 3), n(L[3], len, 1), n(L[1], 700), n(bx(560) - 2, 560), n(bx(430) - 2, 430));
      part(C, loop(R), { folds: [{ d: line([[fx(430) - 8, 400], [L[0] - 8, 700], [L[2] - 6, len]]), w: 2.4, op: .2, hi: 1 }, { d: line([[bx(470) + 10, 470], [L[1] + 10, 700]]), w: 10, op: .1, soft: 1 }] });
      part(C, loop([n(bx(328), 322, 1), n(fx(328), 326, 1), n(fx(330) + .5, 348, 1), n(bx(330) - .5, 344, 1)]), { edgeOp: .75 });
      stroke(C, line([[-2, 348], [-1, 600], [0, len]]), P.edge, 1, .45);
      stroke(C, line([[fx(340) - 18, 348], [fx(400) - 2, 404]]), P.edge, 1.1, .7);
      part(C, poly([[-5, 320], [1, 320], [1, 350], [-5, 350]]), { edgeOp: .7 });
      return;
    }
    if (s.kind === 'skirt') {
      R.push(n(bx(328), 322, 1), n(fx(328), 326, 1), n(fx(430) + 2, 430), n(fx(430) + 6 + (len - 430) * fl * .9, len, 1), n(0, len + 4), n(bx(430) - 6 - (len - 430) * fl * .9, len, 1), n(bx(430) - 2, 430));
      const folds = [];
      for (let i = 0; i < 3; i++) { const t = i - 1; folds.push({ d: line([[t * 26, 400], [t * 60 + 6, len]]), w: 12, op: .1, soft: 1 }); if (s.sheen) folds.push({ d: line([[t * 26 + 12, 410], [t * 60 + 20, len]]), w: 10, op: .35, hi: 1, soft: 1 }); }
      const body = loop(R);
      part(C, body, { folds });
      if (s.style === 'pleated') { let pl = ''; for (let i = -6; i <= 6; i++) pl += `<path d="M${i * 7} 346L${i * 15} ${len}" stroke="${P.edge}" stroke-opacity=".35" stroke-width=".7"/>`; C.out.push(pl); }
      if (s.style !== 'slip') part(C, loop([n(bx(328), 322, 1), n(fx(328), 326, 1), n(fx(330) + .5, 346, 1), n(bx(330) - .5, 342, 1)]), { edgeOp: .75 });
      return;
    }
    // torso garments
    const dep = neckDepth(s);
    const strap = s.neck === 'strap', open = ['lapel', 'shawl'].includes(s.neck);
    const topF = strap ? [fx(252), 252] : open ? [fx(178) + 4, 178] : [fx(Math.min(dep, 300)), Math.min(dep, 300)];
    const topB = strap ? [bx(246), 244] : [bx(156) - 2, 154];
    R.push(n(topB[0], topB[1], 1));
    if (!strap) R.push(n(-6, 150), n(4, 150 + (topF[1] - 150) * .2));
    else R.push(n(0, 252));
    R.push(n(topF[0], topF[1], 1));
    for (const y of [262, 300, 340, 430]) if (y > topF[1] + 12 && y < len - 30) R.push(n(fx(y), y));
    const hemF = fx(Math.min(len, 480)) + Math.max(0, len - 450) * fl * .9, hemB = bx(Math.min(len, 480)) - Math.max(0, len - 450) * fl * .9;
    if (len > 560) R.push(n((fx(480) + hemF) / 2 + 2, (480 + len) / 2));
    const hl = s.hemStyle === 'shirttail' ? -16 : 0;
    R.push(n(hemF, len + hl, 1), n((hemF + hemB) / 2, len + 4), n(hemB, len + hl, 1));
    if (len > 560) R.push(n((bx(480) + hemB) / 2 - 2, (480 + len) / 2));
    for (const y of [430, 340, 300, 220]) if (y < len - 30 && y > topB[1] + 20) R.push(n(bx(y), y));
    // neck opening seen edge-on
    if (!strap) flat(C, `M${topB[0]} ${topB[1]}C${-4} ${146} ${topF[0] - 10} ${topF[1] - 18} ${topF[0]} ${topF[1]}C${topF[0] - 14} ${topF[1] - 8} 0 ${158} ${topB[0]} ${topB[1]}Z`, open ? C.lining : P.deep);
    const folds = [];
    if (len > 540) for (let i = 0; i < 3; i++) { const t = i - 1; folds.push({ d: line([[t * 24, 420], [t * 56 + 4, len]]), w: 12, op: .09, soft: 1 }); if (s.sheen) folds.push({ d: line([[t * 24 + 12, 430], [t * 56 + 18, len]]), w: 10, op: .32, hi: 1, soft: 1 }); }
    if (s.sheen) folds.push({ d: line([[40, 220], [50, 300]]), w: 12, op: .5, hi: 1 });
    const body = loop(R);
    part(C, body, { folds });
    if (strap) {
      flat(C, `M${bx(250)} 246C-20 236 20 236 ${fx(252)} 250C30 246 -16 244 ${bx(250)} 246Z`, P.deep);
      stroke(C, line([[fx(252) - 14, 249], [8, 196], [0, 166], [-9, 166], [-16, 200], [bx(250) + 10, 247]]), P.base, 3.6);
      C.out.push(`<ellipse cx="2" cy="268" rx="20" ry="5" fill="${P.deep}" opacity=".5"/>`);
    } else if (!s.sleeve) {
      C.out.push(`<path d="M-24 196C-22 230 -4 246 18 238C30 222 22 190 4 176C-10 172 -22 180 -24 196Z" fill="${P.deep}"/>`);
      stitch(C, 'M-27 196C-25 234 -4 250 21 240', .4);
    }
    if (s.neck === 'turtle' || s.neck === 'mock') { const top = s.neck === 'turtle' ? 104 : 124; part(C, loop([n(-26, top + 2, 1), n(14, top, 1), n(22, 162, 1), n(-28, 158, 1)]), { texK: 1.6, edgeOp: .55 }); }
    if (s.neck === 'collar' || s.neck === 'band') { part(C, loop([n(-30, 152, 1), n(-26, 130, 1), n(12, 136, 1), n(20, 160, 1)]), { edgeOp: .7 }); if (s.neck === 'collar') part(C, loop([n(-4, 140, 1), n(16, 140, 1), n(34, 190, 1), n(14, 174)]), { edgeOp: .7 }); }
    if (open) {
      const lp = loop([n(-26, 152, 1), n(-22, 132, 1), n(6, 134), n(fx(200) + 4, 200), n(fx(dep) + 3, dep, 1), n(fx(dep) - 8, dep - 14), n(fx(230) - 14, 230), n(-6, 160)]);
      C.out.push(`<path d="${lp}" fill="#000" opacity=".22" filter="url(#fb)" transform="translate(-3 3)"/>`);
      part(C, lp, { fill: mix(P.base, '#fff', .04), edgeOp: .75 });
    }
    if (s.hemStyle === 'rib') part(C, loop([n(hemF - 1, len - 30, 1), n(hemF - 3, len, 1), n((hemF + hemB) / 2, len + 4), n(hemB + 3, len, 1), n(hemB + 1, len - 30, 1), n((hemF + hemB) / 2, len - 26)]), { texK: 1.4, edgeOp: .55 });
    else if (!['knit', 'rib', 'cashmere', 'quilt'].includes(s.texture)) stitch(C, line([[hemF - 3, len + hl - 7], [(hemF + hemB) / 2, len - 3], [hemB + 3, len + hl - 7]]), .5);
    if (s.waist === 'belt' || s.waist === 'buckle' || s.waist === 'tie') {
      const y = s.beltY || 336; part(C, loop([n(bx(y) - 2, y, 1), n(fx(y) + 2, y + 2, 1), n(fx(y + 16) + 2, y + 18, 1), n(bx(y + 16) - 2, y + 16, 1)]), { fill: mix(P.base, '#000', .05), edgeOp: .8 });
      part(C, poly([[-6, y - 5], [2, y - 5], [2, y + 23], [-6, y + 23]]), { edgeOp: .7 });
    }
    if (s.waist === 'wrap') part(C, `M${fx(344) - 6} 344c10 4 14 40 8 110l-9 1c4-50 2-90-5-108z`, { edgeOp: .6 });
    if (s.pockets === 'flap' || s.pockets === 'patch' || s.pockets === 'welt') part(C, poly([[4, 446], [fx(446) - 4, 444], [fx(446) - 3, 460], [5, 462]]), { edgeOp: .8 });
    if (s.closure === 'sb' || s.closure === 'db' || s.closure === 'snaps' || s.closure === 'cardigan' || s.closure === 'buttons') {
      for (const y of s.closure === 'sb' ? [dep + 8, dep + 62] : s.closure === 'db' ? [dep + 14, dep + 64] : [dep + 30, dep + 90]) if (y < len - 20) button(C, fx(y) - 5, y, s.closure === 'buttons' ? 3 : 4, s.closure === 'snaps' ? 'gold' : undefined);
    }
    if (s.sleeve) {
      const e = s.sleeveW ?? 6, Ls = sleeveGeo(g).L;
      const A = [[182, -2], [362, -6], [505, 6]];
      const w0 = 24 + e + g.drop * .3, w1 = 19 + e * .8, w2 = 14 + e * .6;
      const fwd = y => interp(A, y) + interp([[182, w0], [362, w1], [505, w2]], y), bwd = y => interp(A, y) - interp([[182, w0 + 2], [362, w1], [505, w2]], y);
      const SN = [n(-w0 - 2, 196, 1), n(-w0 * .7, 172), n(0, 164 + g.drop * .4), n(w0 * .75, 172), n(fwd(220), 220)];
      for (const y of [362]) if (y < Ls - 10) SN.push(n(fwd(y), y));
      SN.push(n(fwd(Ls), Ls, 1), n(interp(A, Ls), Ls + 4), n(bwd(Ls), Ls, 1));
      for (const y of [362]) if (y < Ls - 10) SN.push(n(bwd(y), y));
      SN.push(n(bwd(250), 250));
      C.out.push(`<path d="${loop(SN)}" fill="#000" opacity=".25" filter="url(#fb)" transform="translate(-3 2)"/>`);
      part(C, loop(SN), { folds: Ls > 400 ? [{ d: line([[fwd(350) - 4, 346], [interp(A, 362), 362], [bwd(372) + 6, 372]]), w: 3, op: .25 }, { d: line([[fwd(300) - 8, 280], [fwd(340) - 10, 330]]), w: 6, op: .4, hi: 1 }] : [] });
      if (s.cuff === 'rib' || s.cuff === 'shirt' || s.cuff === 'turn') {
        const h = s.cuff === 'rib' ? 30 : s.cuff === 'shirt' ? 24 : 18, y = Ls - h;
        part(C, loop([n(fwd(y) - (s.cuff === 'rib' ? 1 : 0), y, 1), n(fwd(Ls) - (s.cuff === 'rib' ? 3 : 0), Ls, 1), n(interp(A, Ls), Ls + 4), n(bwd(Ls) + (s.cuff === 'rib' ? 3 : 0), Ls, 1), n(bwd(y), y, 1)]), { texK: s.cuff === 'rib' ? 1.4 : 1, edgeOp: .65 });
        if (s.cuff === 'shirt') button(C, interp(A, Ls) + 3, Ls - 12, 2.8);
      } else stitch(C, line([[fwd(Ls) - 1, Ls - 6], [interp(A, Ls), Ls - 2], [bwd(Ls) + 1, Ls - 6]]), .5);
    }
  }

  /* ---------- on-model figure ---------- */
  const SKIN = ['#EBCDB6', '#D9AE90', '#B98463', '#8C5D40', '#5F3D2A'];
  const HAIR = ['#2A1E17', '#171312', '#5B3B27', '#A88458', '#3B2A20'];

  function figure(C, look) {
    const skin = SKIN[look.skin ?? 1], hair = HAIR[look.hair ?? 0], sk = palette(skin);
    const shade = mix(skin, '#3a2418', .14), lite = mix(skin, '#ffffff', .1);
    const defs = `<linearGradient id="sk" x1="0" x2="1"><stop offset="0" stop-color="${shade}"/><stop offset=".35" stop-color="${lite}"/><stop offset=".7" stop-color="${skin}"/><stop offset="1" stop-color="${shade}"/></linearGradient>`;
    C.defs.add(defs);
    const o = [];
    const fillS = 'url(#sk)';
    // long hair behind shoulders
    if (look.style === 'long') o.push(`<path d="M-46 70C-60 140 -66 200 -60 238L60 238C66 200 60 140 46 70Z" fill="${hair}"/>`);
    // legs
    for (const sd of [1, -1]) {
      const leg = [[88, 440], [80, 560], [62, 690], [64, 780], [50, 930], [46, 950], [34, 950], [32, 930], [27, 790], [22, 690], [16, 560], [4, 482]];
      const pts = leg.map(([x, y]) => [sd * x, y]);
      o.push(`<path d="${line(pts)}Z" fill="${fillS}"/>`);
      o.push(`<path d="M${sd * 44} 684C${sd * 48} 690 ${sd * 52} 690 ${sd * 56} 686" fill="none" stroke="${shade}" stroke-width="1.6" opacity=".6"/>`);
      const shoe = look.shoe || '#1e1c1b';
      o.push(`<path d="M${sd * 32} 938C${sd * 31} 962 ${sd * 36} 990 ${sd * 42} 1004C${sd * 49} 990 ${sd * 54} 962 ${sd * 50} 938C${sd * 46} 944 ${sd * 37} 944 ${sd * 32} 938Z" fill="${shoe}"/><path d="M${sd * 37} 948C${sd * 38} 970 ${sd * 40} 986 ${sd * 42} 996" stroke="#fff" stroke-opacity=".22" stroke-width="1.6" fill="none"/>`);
    }
    // torso
    const T = [n(0, 146), n(22, 150, 1), n(60, 157), n(92, 172), n(98, 196), n(84, 238, 1), n(80, 262), n(64, 340), n(86, 425), n(88, 448), n(40, 478), n(0, 486)];
    o.push(`<path d="${loop(sym(T))}" fill="${fillS}"/>`);
    o.push(`<path d="M-20 214C-10 224 10 224 20 214" stroke="${shade}" stroke-width="2" fill="none" opacity=".35"/>`);
    // arms
    for (const sd of [1, -1]) {
      const A = [[90, 168], [106, 196], [110, 262], [116, 362], [120, 500], [125, 532], [122, 566], [113, 584], [104, 566], [102, 532], [103, 500], [94, 362], [86, 272], [82, 236]];
      o.push(`<path d="${line(A.map(([x, y]) => [sd * x, y]))}Z" fill="${fillS}"/>`);
    }
    // neck & head
    o.push(`<path d="M-16 112L-19 152C-10 160 10 160 19 152L16 112Z" fill="${fillS}"/><path d="M-17 126C-8 138 8 138 17 126L17 116 -17 116Z" fill="${shade}" opacity=".5"/>`);
    o.push(`<ellipse cx="-40" cy="82" rx="6" ry="11" fill="${skin}"/><ellipse cx="40" cy="82" rx="6" ry="11" fill="${skin}"/>`);
    o.push(`<path d="M0 18C26 18 42 40 42 72C42 104 26 128 0 132C-26 128 -42 104 -42 72C-42 40 -26 18 0 18Z" fill="${skin}"/><path d="M0 18C26 18 42 40 42 72C42 104 26 128 0 132C10 118 18 100 18 72C18 46 10 26 0 18Z" fill="#000" opacity=".06"/>`);
    // hair
    o.push(`<path d="M-45 92C-50 40 -28 12 0 12C28 12 50 40 45 92C42 70 34 50 18 40C10 34 4 30 0 30C-4 30 -10 34 -18 40C-34 50 -42 70 -45 92Z" fill="${hair}"/>`);
    if (look.style === 'bob') o.push(`<path d="M-45 66C-52 100 -50 126 -42 138L-30 134C-37 114 -40 94 -38 70Z" fill="${hair}"/><path d="M45 66C52 100 50 126 42 138L30 134C37 114 40 94 38 70Z" fill="${hair}"/>`);
    if (look.style === 'bun') o.push(`<ellipse cx="0" cy="12" rx="17" ry="12" fill="${hair}"/>`);
    void sk;
    C.out.push(o.join(''));
    C.hairFront = look.style === 'long' ? `<path d="M-45 80C-50 140 -54 190 -60 226L-46 230C-40 196 -36 150 -36 100Z" fill="${hair}"/><path d="M45 80C50 140 54 190 60 226L46 230C40 196 36 150 36 100Z" fill="${hair}"/>` : '';
  }

  /* ---------- assembly ---------- */
  function render(C, g, view) {
    const s = g.s;
    if (s.kind === 'trousers') trousers(C, g, view === 'side' ? 'front' : view);
    else if (s.kind === 'skirt') skirt(C, g, view);
    else torso(C, g, view);
  }

  function bbox(s, g, view) {
    if (view === 'side') {
      const top = isBottom(s) ? 316 : s.neck === 'turtle' ? 100 : s.neck === 'mock' ? 120 : 124;
      const sw = Math.max(110, 70 + Math.max(0, s.len - 450) * (s.flare || 0) * .9 + 16);
      return [-sw, top, sw, s.len + 14];
    }
    let xmax = g.hemW + 4, top;
    if (isBottom(s)) { top = 312; if (s.kind === 'trousers') xmax = Math.max(interp(LEGS[s.leg || 'straight'].o, s.len), g.hipW) + 6; }
    else {
      top = s.neck === 'turtle' ? 100 : s.neck === 'mock' ? 120 : ['lapel', 'shawl', 'collar', 'band'].includes(s.neck) ? 124 : s.neck === 'strap' ? 154 : 140;
      if (g.S) xmax = Math.max(xmax, g.S[0] + 4);
      if (s.sleeve) { const sg = sleeveGeo(g); xmax = Math.max(xmax, sg.O.reduce((m, [y, x]) => y <= sg.L ? Math.max(m, x) : m, 0), sg.ox) + 6; }
    }
    return [-xmax, top, xmax, s.len + g.sag + 8];
  }

  function frame([x0, y0, x1, y1], pad = .07, ratio = .8) {
    let w = x1 - x0, h = y1 - y0;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    w *= 1 + pad * 2; h *= 1 + pad * 2;
    if (w / h > ratio) h = w / ratio; else w = h * ratio;
    return [cx - w / 2, cy - h / 2, w, h].map(r1);
  }

  function svgDoc(C, vb) {
    const sh = C.sil.length && C.view !== 'model' && C.view !== 'detail' ? `<g transform="translate(0 9)" opacity="${C.pal.light ? .2 : .26}" filter="url(#fs)" fill="#3a2c20">${C.sil.map(d => `<path d="${d}"/>`).join('')}</g>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" width="800" height="1000"><defs>${C.base}${[...C.defs].join('')}</defs>${sh}${C.under || ''}${C.out.join('')}${C.hairFront || ''}</svg>`;
  }

  const DETAIL = {
    neck: g => [0, isBottom(g.s) ? 360 : 190, 230],
    cuff: g => { const sg = sleeveGeo(g); return [(sg.ox + sg.ix) / 2, sg.L - 40, 200]; },
    waist: g => [isBottom(g.s) ? 30 : 10, isBottom(g.s) ? 372 : 352, 220],
    hem: g => isBottom(g.s) && g.s.kind === 'trousers' ? [(interp(LEGS[g.s.leg || 'straight'].o, g.s.len) + interp(LEGS[g.s.leg || 'straight'].i, g.s.len)) / 2, g.s.len - 50, 200] : [g.hemW * .45, g.s.len - 50, 230],
    pocket: g => isBottom(g.s) ? [52, 386, 190] : g.s.pockets === 'chest' ? [40, 236, 180] : [52, 452, 200],
    buttons: g => [0, neckDepth(g.s) + 30, 240]
  };

  function build(spec, col, view, look) {
    const g = geo(spec);
    const C = ctx(spec, col, view);
    C.base = texDef(C);
    if (view === 'model') {
      // the figure, styling layers, then the product
      figure(C, look);
      const layers = look.layers || [];
      const outs = [];
      for (const L of layers) {
        const LC = ctx(L.spec, { h: L.color }, 'front');
        LC.base = ''; LC.uid = 100 + outs.length * 50;
        // styling layers get their own defs ids
        const gl = geo(L.spec);
        const tex = texDef(LC).replace(/id="(tx|st|cy|vt|fb|fc|fs|qg)"/g, `id="$1${outs.length}"`).replace(/url\(#(tx|st|cy|vt|fb|fc|fs|qg)\)/g, `url(#$1${outs.length})`);
        render(LC, gl, 'front');
        const k = outs.length;
        C.defs.add(tex + [...LC.defs].join(''));
        outs.push({ order: L.order, html: LC.out.join('').replace(/url\(#(tx|st|cy|vt|fb|fc|fs|qg)\)/g, `url(#$1${k})`) });
      }
      render(C, g, 'front');
      const prod = C.out.splice(1).join('');
      const fig = C.out.join('');
      const below = outs.filter(l => l.order < 0).map(l => l.html).join(''), above = outs.filter(l => l.order > 0).map(l => l.html).join('');
      C.out = [fig, below, prod, above];
      C.out.push(`<ellipse cx="0" cy="1008" rx="92" ry="8" fill="#3a2c20" opacity=".16" filter="url(#fs)"/>`);
      return svgDoc(C, frame([-150, 6, 150, 1014], .035));
    }
    const v = view === 'detail' ? 'front' : view;
    if (view === 'side') side(C, g); else render(C, g, v);
    let vb;
    if (view === 'detail') { const [cx, cy, h] = (DETAIL[spec.detail] || DETAIL.neck)(g); vb = [cx - h * .4, cy - h / 2, h * .8, h].map(r1); }
    else vb = frame(bbox(spec, g, view));
    return svgDoc(C, vb);
  }

  /* ---------- public api: cached blob URLs ---------- */
  const cache = new Map();
  M.garmentURL = function (product, colorKey, view) {
    const key = product.id + '|' + colorKey + '|' + view;
    let u = cache.get(key);
    if (u) return u;
    const col = product.colors.find(c => c.k === colorKey) || product.colors[0];
    const look = view === 'model' ? M.styleLook(product, col) : null;
    const svg = build(product.spec, col, view, look);
    u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    cache.set(key, u);
    return u;
  };
  M.garmentSVG = (product, colorKey, view) => {
    const col = product.colors.find(c => c.k === colorKey) || product.colors[0];
    return build(product.spec, col, view, view === 'model' ? M.styleLook(product, col) : null);
  };
  M.mix = mix; M.lum = lum;

  /* the stylist: what the figure wears with each product */
  const TEE = { kind: 'top', neck: 'crew', sleeve: 'long', cuff: 'rib', len: 352, fit: { sh: 1, bust: 3, waist: 5, hip: 4 }, texture: 'knit', hemStyle: 'plain' };
  const TROUSER = { kind: 'trousers', leg: 'straight', len: 930, fit: { waist: 2, hip: 4 }, texture: 'wool', pleats: 0 };
  M.styleLook = function (p, col) {
    const s = p.spec, dark = lum(col.h) < .12, layers = [];
    const top = dark ? '#ECE7DD' : '#222122', bottom = dark ? '#CDC4B5' : '#232224';
    if (s.kind === 'trousers' || s.kind === 'skirt') layers.push({ spec: TEE, color: dark ? '#EDE8DF' : (lum(col.h) > .45 ? '#262526' : '#EDE8DF'), order: -1 });
    else if (s.kind === 'top') layers.push({ spec: TROUSER, color: bottom, order: -1 });
    else if (s.kind === 'jacket' || s.kind === 'coat') { layers.push({ spec: TROUSER, color: bottom, order: -1 }); layers.push({ spec: Object.assign({}, TEE, { len: 470, sleeve: null, neck: 'scoop', cuff: null, strapW: 24 }), color: top, order: -1 }); }
    const looks = p.look || {};
    return { skin: looks.skin ?? 1, hair: looks.hair ?? 0, style: looks.style || 'bun', shoe: lum(col.h) > .4 && !dark ? '#2a2725' : '#1e1c1b', layers };
  };
})();
