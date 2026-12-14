/* MAISON — storefront: state, catalogue, smart search, product viewer, reviews, favourites and bag. */
(() => {
  'use strict';
  const M = window.Maison;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ico = id => `<svg class="ico" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const nf = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  const money = v => nf.format(v);
  const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const later = window.requestIdleCallback ? fn => requestIdleCallback(fn, { timeout: 400 }) : fn => setTimeout(fn, 40);

  const mqReduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mqWide = matchMedia('(min-width: 1180px)');
  const mqCompact = matchMedia('(max-width: 819.98px)');
  const calm = () => mqReduced.matches;

  const VIEWS = [['front', 'Front'], ['back', 'Back'], ['side', 'Side'], ['model', 'On model'], ['detail', 'Detail']];
  const FIT = { s: 'Runs small', t: 'True to size', l: 'Runs large' };
  const CAT = Object.fromEntries(M.CATEGORIES.map(c => [c.k, c.n]));
  const FAM = Object.fromEntries(M.COLOR_FAMILIES.map(c => [c.k, c]));
  const FABRICS = [...new Set(M.PRODUCTS.map(p => p.fabric))].sort();
  const BAND = Object.fromEntries(M.PRICE_BANDS.map(b => [b.k, b]));
  const FREE_SHIP = 250, STD = 9, EXP = 18, MAX_QTY = 5;
  const P = id => M.byId[id];

  /* ---------- persistence ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('maison.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('maison.' + k, JSON.stringify(v)); } catch { /* private mode: keep in memory */ } }
  };

  const blank = sort => ({ cat: 'all', q: '', colors: [], sizes: [], price: [], fabrics: [], sale: false, min: 0, max: Infinity, hint: [], sort: sort || 'featured' });
  const S = {
    pid: null, view: 0, zoom: false,
    color: store.get('colors', {}), size: {},
    f: blank(),
    bag: store.get('bag', []), favs: store.get('favs', []),
    mine: store.get('reviews', {}), votes: store.get('votes', {}), helped: new Set(store.get('helpful', [])),
    recent: store.get('recent', []), viewed: store.get('viewed', []), measure: store.get('measure', null),
    rev: { star: 0, sort: 'recent', all: false }, posted: null,
    step: 'bag', ship: 'std', order: null, listY: 0, fromList: false
  };

  /* ---------- elements ---------- */
  const E = Object.fromEntries(['hdr', 'cats', 'search', 'q', 'sugg', 'searchToggle', 'favBtn', 'favCount', 'bagBtn', 'bagCount', 'main', 'browse',
    'browseTitle', 'resultCount', 'filterToggle', 'filterN', 'sort', 'filters', 'fColors', 'fSizes', 'fPrice', 'fFabric', 'fSale', 'clearAll',
    'activeChips', 'grid', 'empty', 'emptyTitle', 'emptyText', 'emptyActs', 'detail', 'backBtn', 'backLabel', 'bento', 'thumbs', 'stage', 'track',
    'zoomLayer', 'prevView', 'nextView', 'stageLabel', 'zoomBtn', 'buy', 'crumbs', 'pName', 'price', 'ratingLink', 'colorName', 'colorRow', 'sizeSet',
    'sizeName', 'sizeRow', 'sizeMsg', 'fitHint', 'addBtn', 'favToggle', 'perkShip', 'fitVerdict', 'fitScale', 'fitMark', 'fitBars', 'voteBtns',
    'lookNote', 'lookList', 'reviews', 'revAvg', 'revStars', 'revN', 'dist', 'revShowing', 'revSort', 'revList', 'revMore', 'infoTabs', 'mbar',
    'mbarName', 'mbarPrice', 'mbarAdd', 'toasts', 'bag', 'bagTitle', 'bagBody', 'bagFoot', 'favs', 'favTitle', 'favBody', 'sizeGuide', 'sgFor',
    'sgRows', 'finder', 'finderErr', 'finderRes', 'reviewDlg', 'rvFor', 'rform'].map(id => [id, document.getElementById(id)]));

  /* ---------- product facts ---------- */
  const stockOf = (p, ck, sz) => (p.stock[ck] && p.stock[ck][sz]) || 0;
  const reviewsOf = p => [...(S.mine[p.id] || []), ...p.reviews];
  function stats(p) {
    const rs = reviewsOf(p), n = rs.length, dist = [0, 0, 0, 0, 0, 0], fit = { s: 0, t: 0, l: 0 };
    let sum = 0;
    rs.forEach(r => { sum += r.rating; dist[r.rating]++; fit[r.fit]++; });
    const vote = S.votes[p.id]; if (vote) fit[vote]++;
    const fn = fit.s + fit.t + fit.l;
    return { n, avg: n ? sum / n : 0, dist, fit, fn, lean: fn ? (fit.l - fit.s) / fn : 0 };
  }
  function verdict(st) {
    const f = st.fit, k = !st.fn || (f.t >= f.s && f.t >= f.l) ? 't' : f.s >= f.l ? 's' : 'l';
    const share = st.fn ? f[k] : 0;
    if (k === 's') return { k, share, label: 'Runs small', advice: 'Between sizes? Take the larger one.' };
    if (k === 'l') return { k, share, label: 'Runs large', advice: 'For a closer fit, try a size down.' };
    return { k, share, label: 'True to size', advice: 'Take your usual size.' };
  }
  const pickColor = (p, k) => p.colors.find(c => c.k === k);
  function colorOf(p) {
    const own = pickColor(p, S.color[p.id]);
    if (own) return own;
    const f = S.f;
    if (f.colors.length) {
      const ok = c => f.colors.includes(c.fam);
      return p.colors.find(c => ok(c) && f.hint.includes(c.n.toLowerCase())) || p.colors.find(ok) || p.colors[0];
    }
    return p.colors[0];
  }
  const swatchBg = c => c.stripe ? `repeating-linear-gradient(90deg, ${c.h} 0 4px, ${c.stripe} 4px 6.5px)`
    : c.pin ? `repeating-linear-gradient(90deg, ${c.h} 0 5px, ${c.pin} 5px 6px)` : c.h;
  const priceHTML = p => p.was
    ? `<span class="sale"><span class="vh">Now </span>${money(p.price)}</span> <s><span class="vh">was </span>${money(p.was)}</s>`
    : money(p.price);
  const img = (p, ck, view, extra = '') => `<img src="${M.garmentURL(p, ck, view)}" alt="" width="800" height="1000" decoding="async" ${extra}>`;

  /* ---------- smart search ---------- */
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '');
  const words = s => norm(s).split(/[^a-z0-9]+/).filter(Boolean);
  const STOP = new Set('a an the in for with and of to my me i im women womens woman ladies something piece pieces look looking want need show find all some any please that this'.split(' '));
  const CATW = { dress: 'dresses', dresses: 'dresses', knit: 'knitwear', knits: 'knitwear', knitwear: 'knitwear', top: 'tops', tops: 'tops', shirts: 'tops',
    tailoring: 'tailoring', tailored: 'tailoring', trousers: 'trousers', trouser: 'trousers', pants: 'trousers', skirt: 'skirts', skirts: 'skirts',
    outerwear: 'outerwear', coat: 'outerwear', coats: 'outerwear' };
  const COLW = { noir: 'black', cream: 'white', offwhite: 'white', beige: 'neutral', sand: 'neutral', nude: 'neutral', tan: 'brown', gray: 'grey',
    burgundy: 'red', wine: 'red', claret: 'red', maroon: 'red', khaki: 'green', sage: 'green', espresso: 'brown', denim: null };
  M.COLOR_FAMILIES.forEach(c => { COLW[c.k] = c.k; });
  M.PRODUCTS.forEach(p => p.colors.forEach(c => { const w = words(c.n); if (w.length === 1 && !(w[0] in COLW)) COLW[w[0]] = c.fam; }));
  const FABW = { merino: 'Wool', woollen: 'Wool', satin: null, poplin: 'Cotton', jersey: null };
  FABRICS.forEach(f => { FABW[norm(f)] = f; });
  const SYN = { sweater: ['jumper', 'crew', 'cardigan', 'turtleneck'], jumper: ['crew', 'sweater', 'cardigan'], tee: ['tank', 'top'], vest: ['tank'],
    jeans: ['denim', 'jeans'], denim: ['jeans', 'denim'], jacket: ['jacket', 'blazer'], suit: ['blazer'], blouse: ['blouse', 'shirt'], rollneck: ['turtleneck'],
    gown: ['dress'], midi: ['midi'], cardi: ['cardigan'] };

  const INDEX = new Map();
  M.PRODUCTS.forEach(p => {
    const m = new Map();
    const add = (s, w) => words(s).forEach(x => { if (x.length > 1 && (m.get(x) || 0) < w) m.set(x, w); });
    add(`${p.desc} ${p.details.join(' ')} ${p.composition}`, 1);
    add(`${CAT[p.cat]} ${p.fabric} ${p.colors.map(c => c.n).join(' ')}`, 2);
    add(p.name, 3);
    INDEX.set(p.id, [...m]);
  });
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i]; let best = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  const scoreCache = new Map();
  function textScore(p, q) {
    if (!q) return 1;
    const key = p.id + '|' + q;
    if (scoreCache.has(key)) return scoreCache.get(key);
    let total = 0;
    for (const t of words(q)) {
      const alts = [t, ...(SYN[t] || [])];
      let best = 0;
      for (const [w, wt] of INDEX.get(p.id)) {
        for (const a of alts) {
          let s = 0;
          if (w === a) s = 3; else if (a.length > 1 && w.startsWith(a)) s = 2;
          else if (a.length >= 4 && lev(a, w, a.length >= 7 ? 2 : 1) <= (a.length >= 7 ? 2 : 1)) s = 1;
          if (s * wt > best) best = s * wt;
        }
      }
      if (!best) { scoreCache.set(key, 0); return 0; }
      total += best;
    }
    scoreCache.set(key, total);
    return total;
  }
  function parse(raw) {
    const out = { cat: null, colors: [], hint: [], fabrics: [], sizes: [], sale: false, isNew: false, min: 0, max: Infinity, text: '', bits: [] };
    let s = ' ' + norm(raw).replace(/€/g, ' € ') + ' ';
    const num = '€?\\s*(\\d{2,4})\\s*(?:€|eur|euros?)?';
    const take = (re, fn) => { s = s.replace(re, (...m) => { fn(m); return ' '; }); };
    take(new RegExp(`\\s(?:between\\s+)?${num}\\s*(?:-|to|and)\\s*${num}(?=\\s)`, 'g'), m => { out.min = Math.min(+m[1], +m[2]); out.max = Math.max(+m[1], +m[2]); });
    take(new RegExp(`\\s(?:under|below|less than|up to|max|cheaper than|<)\\s*${num}(?=\\s)`, 'g'), m => { out.max = +m[1]; });
    take(new RegExp(`\\s(?:over|above|more than|from|min|>)\\s*${num}(?=\\s)`, 'g'), m => { out.min = +m[1]; });
    take(/\s(?:in\s+)?size\s+(xs|s|m|l|xl)(?=\s)/g, m => out.sizes.push(m[1].toUpperCase()));
    take(/\s(xs|xl)(?=\s)/g, m => out.sizes.push(m[1].toUpperCase()));
    take(/\s(?:on sale|sale|reduced|discount(?:ed)?|offers?|markdowns?)(?=\s)/g, () => { out.sale = true; });
    take(/\snew(?:\s+in|\s+arrivals?)?(?=\s)/g, () => { out.isNew = true; });
    const text = [];
    for (const w of s.split(/[^a-z0-9]+/).filter(Boolean)) {
      if (STOP.has(w)) continue;
      if (CATW[w] && !out.cat) { out.cat = CATW[w]; continue; }
      if (COLW[w]) { if (!out.colors.includes(COLW[w])) out.colors.push(COLW[w]); out.hint.push(w); continue; }
      if (FABW[w]) { if (!out.fabrics.includes(FABW[w])) out.fabrics.push(FABW[w]); continue; }
      text.push(w);
    }
    if (out.isNew && !out.cat) out.cat = 'new';
    out.text = text.join(' ');
    out.sizes = [...new Set(out.sizes)];
    if (out.text) out.bits.push(`“${out.text}”`);
    if (out.cat) out.bits.push(CAT[out.cat]);
    out.colors.forEach(c => out.bits.push(FAM[c].n));
    out.fabrics.forEach(f => out.bits.push(f));
    out.sizes.forEach(z => out.bits.push('size ' + z));
    if (out.min || out.max < Infinity) out.bits.push(rangeLabel(out.min, out.max));
    if (out.sale) out.bits.push('reduced');
    return out;
  }
  const rangeLabel = (min, max) => min && max < Infinity ? `${money(min)} to ${money(max)}` : max < Infinity ? `under ${money(max)}` : `over ${money(min)}`;
  const parsedFilters = (r, sort) => Object.assign(blank(sort), { cat: r.cat || 'all', q: r.text, colors: r.colors, hint: r.hint, fabrics: r.fabrics, sizes: r.sizes, sale: r.sale, min: r.min, max: r.max });

  /* ---------- filtering ---------- */
  const inBand = (v, k) => v >= BAND[k].min && v <= BAND[k].max;
  function pass(p, f, skip) {
    if (skip !== 'cat' && f.cat !== 'all' && (f.cat === 'new' ? !p.isNew : p.cat !== f.cat)) return false;
    if (skip !== 'q' && f.q && !textScore(p, f.q)) return false;
    if (skip !== 'colors' && f.colors.length && !p.colors.some(c => f.colors.includes(c.fam))) return false;
    if (skip !== 'sizes' && f.sizes.length) {
      const cols = f.colors.length ? p.colors.filter(c => f.colors.includes(c.fam)) : p.colors;
      if (!f.sizes.some(sz => cols.some(c => stockOf(p, c.k, sz) > 0))) return false;
    }
    if (skip !== 'price' && f.price.length && !f.price.some(k => inBand(p.price, k))) return false;
    if (skip !== 'range' && (p.price < f.min || p.price > f.max)) return false;
    if (skip !== 'fabrics' && f.fabrics.length && !f.fabrics.includes(p.fabric)) return false;
    if (skip !== 'sale' && f.sale && !p.was) return false;
    return true;
  }
  const SORTS = {
    featured: (a, b) => a.order - b.order,
    new: (a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) || a.order - b.order,
    'price-asc': (a, b) => a.price - b.price || a.order - b.order,
    'price-desc': (a, b) => b.price - a.price || a.order - b.order,
    rating: (a, b) => { const x = stats(a), y = stats(b); return y.avg - x.avg || y.n - x.n; }
  };
  function results(f = S.f) {
    const list = M.PRODUCTS.filter(p => pass(p, f));
    if (f.q && f.sort === 'featured') return list.sort((a, b) => textScore(b, f.q) - textScore(a, f.q) || a.order - b.order);
    return list.sort(SORTS[f.sort] || SORTS.featured);
  }
  function activeFilters(f = S.f) {
    const out = [];
    if (f.q) out.push({ k: 'q', label: `“${f.q}”`, aria: `search ${f.q}` });
    f.colors.forEach(v => out.push({ k: 'colors', v, label: FAM[v].n }));
    f.sizes.forEach(v => out.push({ k: 'sizes', v, label: 'Size ' + v }));
    f.price.forEach(v => out.push({ k: 'price', v, label: BAND[v].n }));
    if (f.min || f.max < Infinity) { const l = rangeLabel(f.min, f.max); out.push({ k: 'range', label: l[0].toUpperCase() + l.slice(1) }); }
    f.fabrics.forEach(v => out.push({ k: 'fabrics', v, label: v }));
    if (f.sale) out.push({ k: 'sale', label: 'Reduced' });
    return out;
  }
  function without(f, a) {
    const g = Object.assign({}, f, { colors: [...f.colors], sizes: [...f.sizes], price: [...f.price], fabrics: [...f.fabrics] });
    if (a.k === 'q') g.q = '';
    else if (a.k === 'range') { g.min = 0; g.max = Infinity; }
    else if (a.k === 'sale') g.sale = false;
    else if (a.k === 'cat') g.cat = 'all';
    else g[a.k] = g[a.k].filter(x => x !== a.v);
    return g;
  }

  /* ---------- toasts ---------- */
  function toast(text, opt = {}) {
    const dlg = $('dialog[open]');
    let host = E.toasts;
    if (dlg) { host = $('.toasts', dlg); if (!host) { host = document.createElement('div'); host.className = 'toasts'; host.setAttribute('role', 'status'); dlg.append(host); } }
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `${opt.img ? `<img src="${opt.img}" alt="" width="36" height="45">` : ''}<p>${esc(text)}</p>${opt.action ? `<button type="button">${esc(opt.action.label)}</button>` : ''}`;
    let timer;
    const dismiss = () => {
      clearTimeout(timer);
      if (!t.isConnected || t.classList.contains('out')) return;
      t.classList.add('out');
      setTimeout(() => t.remove(), calm() ? 0 : 260);
    };
    const arm = ms => { clearTimeout(timer); timer = setTimeout(dismiss, ms); };
    if (opt.action) t.querySelector('button').addEventListener('click', () => { opt.action.fn(); dismiss(); });
    t.addEventListener('pointerenter', () => clearTimeout(timer));
    t.addEventListener('pointerleave', () => arm(2200));
    t.addEventListener('focusin', () => clearTimeout(timer));
    t.addEventListener('focusout', () => arm(2200));
    host.append(t);
    while (host.children.length > 3) host.firstElementChild.remove();
    arm(opt.ms || (opt.action ? 5200 : 3200));
  }
  const bump = el => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); };

  /* ---------- header, nav, filters ---------- */
  function renderNav() {
    E.cats.innerHTML = M.CATEGORIES.map(c => `<li><a href="#" data-cat="${c.k}"${S.f.cat === c.k ? ' aria-current="page"' : ''}>${esc(c.n)}</a></li>`).join('');
  }
  const syncNav = () => $$('a', E.cats).forEach(a => { if (a.dataset.cat === S.f.cat) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });

  function facetCounts(facet, opts, match) {
    const base = M.PRODUCTS.filter(p => pass(p, S.f, facet));
    return opts.map(o => base.filter(p => match(p, o)).length);
  }
  function renderFilters() {
    const f = S.f;
    const scope = p => f.colors.length ? p.colors.filter(c => f.colors.includes(c.fam)) : p.colors;
    const colorN = facetCounts('colors', M.COLOR_FAMILIES, (p, o) => p.colors.some(c => c.fam === o.k));
    E.fColors.innerHTML = M.COLOR_FAMILIES.map((c, i) => {
      const on = f.colors.includes(c.k);
      return `<button type="button" class="fsw" data-f="colors" data-v="${c.k}" aria-pressed="${on}" style="--c:${c.h}"${!colorN[i] && !on ? ' disabled' : ''}><i></i>${esc(c.n)}<span class="n">${colorN[i]}</span></button>`;
    }).join('');
    const chips = (el, facet, opts, label, match) => {
      const n = facetCounts(facet, opts, match);
      el.innerHTML = opts.map((o, i) => {
        const v = o.k || o, on = f[facet].includes(v);
        return `<button type="button" class="chip" data-f="${facet}" data-v="${esc(v)}" aria-pressed="${on}"${!n[i] && !on ? ' disabled' : ''}>${esc(label(o))}<span class="n">${n[i]}</span></button>`;
      }).join('');
    };
    chips(E.fSizes, 'sizes', M.SIZES, o => o, (p, o) => scope(p).some(c => stockOf(p, c.k, o) > 0));
    chips(E.fPrice, 'price', M.PRICE_BANDS, o => o.n, (p, o) => inBand(p.price, o.k));
    chips(E.fFabric, 'fabrics', FABRICS, o => o, (p, o) => p.fabric === o);
    E.fSale.checked = f.sale;
    const act = activeFilters().filter(a => a.k !== 'q');
    E.filterN.hidden = !act.length;
    E.filterN.textContent = act.length;
    E.filterToggle.setAttribute('aria-label', act.length ? `Filter, ${act.length} active` : 'Filter');
    const all = activeFilters();
    E.activeChips.innerHTML = all.map(a => `<li><button type="button" data-rm="${a.k}" data-v="${esc(a.v || '')}" aria-label="Remove filter: ${esc(a.aria || a.label)}">${esc(a.label)}${ico('close')}</button></li>`).join('')
      + (all.length > 1 ? `<li><button type="button" data-rm="all">Clear all</button></li>` : '');
    E.clearAll.hidden = !all.length;
  }
  function setFiltersOpen(open) {
    E.filters.classList.toggle('open', open);
    E.filters.inert = !open;
    E.filterToggle.setAttribute('aria-expanded', open);
  }

  /* ---------- catalogue grid ---------- */
  const cards = new Map();
  function makeCard(p) {
    const li = document.createElement('li');
    li.className = 'pcard';
    li.dataset.id = p.id;
    const tag = p.was ? `<span class="tag sale">−${Math.round((1 - p.price / p.was) * 100)}%</span>` : p.isNew ? '<span class="tag">New</span>' : '';
    li.innerHTML = `<div class="media">
        <img class="a" alt="" width="800" height="1000" loading="lazy" decoding="async">
        <img class="b" alt="" width="800" height="1000" decoding="async">
        ${tag}
        <button class="fav" type="button" aria-pressed="false" aria-label="Save ${esc(p.name)} to favourites">${ico('heart')}</button>
      </div>
      <a class="plink" href="#${p.id}">${esc(p.name)}</a>
      <div class="row">
        <span class="pr">${priceHTML(p)}</span>
        <div class="dots" role="group" aria-label="Colours of ${esc(p.name)}">${p.colors.map(c => `<button type="button" class="dot" data-c="${c.k}" aria-label="${esc(c.n)}" aria-pressed="false" style="--c:${swatchBg(c)}"><i></i></button>`).join('')}</div>
      </div>`;
    return li;
  }
  function syncCard(p) {
    const li = cards.get(p.id);
    if (!li) return;
    const c = colorOf(p);
    const a = $('.a', li), b = $('.b', li), u = M.garmentURL(p, c.k, 'front');
    if (a.getAttribute('src') !== u) a.src = u;
    if (b.hasAttribute('src')) b.src = M.garmentURL(p, c.k, 'back');
    $$('.dot', li).forEach(d => d.setAttribute('aria-pressed', d.dataset.c === c.k));
    const fav = isFav(p.id), fb = $('.fav', li);
    fb.setAttribute('aria-pressed', fav);
    fb.setAttribute('aria-label', `${fav ? 'Remove' : 'Save'} ${p.name} ${fav ? 'from' : 'to'} favourites`);
    if (S.pid === p.id && detailShown()) li.setAttribute('aria-current', 'true'); else li.removeAttribute('aria-current');
  }
  function renderGrid(animate) {
    const list = results();
    const apply = () => {
      const want = list.map(p => { let li = cards.get(p.id); if (!li) { li = makeCard(p); cards.set(p.id, li); } syncCard(p); return li; });
      const fresh = want.filter(li => !li.isConnected);
      want.forEach((li, i) => { if (E.grid.children[i] !== li) E.grid.insertBefore(li, E.grid.children[i] || null); });
      while (E.grid.children.length > want.length) E.grid.lastElementChild.remove();
      return fresh;
    };
    const canScoped = animate && !calm() && 'startViewTransition' in Element.prototype && E.grid.offsetParent;
    if (canScoped) {
      const name = li => { li.style.viewTransitionName = 'pc-' + li.dataset.id; };
      [...E.grid.children].forEach(name);
      vt(() => { apply(); [...E.grid.children].forEach(name); }, E.grid).finished.then(() => cards.forEach(li => { li.style.viewTransitionName = ''; }));
    } else {
      const fresh = apply();
      if (animate && !calm()) fresh.slice(0, 12).forEach((li, i) => {
        li.classList.add('enter'); li.style.animationDelay = i * 24 + 'ms';
        li.addEventListener('animationend', () => { li.classList.remove('enter'); li.style.animationDelay = ''; }, { once: true });
      });
    }
    E.resultCount.textContent = plural(list.length, 'piece', 'pieces');
    E.browseTitle.textContent = S.f.q ? `Results for “${S.f.q}”` : CAT[S.f.cat];
    E.empty.hidden = list.length > 0;
    if (!list.length) renderEmpty();
    prefetchBacks(list);
  }
  function renderEmpty() {
    const acts = activeFilters();
    if (S.f.cat !== 'all') acts.push({ k: 'cat', label: CAT[S.f.cat] });
    const opts = acts.map(a => ({ a, n: results(without(S.f, a)).length })).filter(o => o.n).sort((x, y) => y.n - x.n).slice(0, 3);
    E.emptyTitle.textContent = S.f.q && acts.length === 1 ? `Nothing matches “${S.f.q}”` : 'No pieces match all of these filters';
    E.emptyText.textContent = opts.length ? 'Remove one filter to see the closest matches.' : 'Try a colour, fabric or category, such as black wool or silk dress.';
    E.emptyActs.innerHTML = opts.map(o => `<button type="button" class="btn ghost sm" data-rm="${o.a.k}" data-v="${esc(o.a.v || '')}">Remove ${esc(o.a.label)}, ${plural(o.n, 'piece', 'pieces')}</button>`).join('')
      + `<button type="button" class="btn primary sm" data-rm="all">Show everything</button>`;
  }
  let prefetchToken = 0;
  function prefetchBacks(list) {
    const token = ++prefetchToken, queue = list.slice();
    const step = deadline => {
      if (token !== prefetchToken) return;
      while (queue.length && (!deadline || deadline.timeRemaining() > 6)) {
        const p = queue.shift(), li = cards.get(p.id);
        if (li) { const b = $('.b', li); if (!b.hasAttribute('src')) b.src = M.garmentURL(p, colorOf(p).k, 'back'); }
        if (!deadline) break;
      }
      if (queue.length) later(step);
    };
    later(step);
  }
  function filtersChanged(opt = {}) {
    scoreCache.clear();
    if (opt.colorsChanged) for (const id of Object.keys(S.color)) {
      const p = P(id), c = p && pickColor(p, S.color[id]);
      if (id !== S.pid && c && S.f.colors.length && !S.f.colors.includes(c.fam)) delete S.color[id];
    }
    syncNav();
    renderFilters();
    renderGrid(opt.animate !== false);
    if (opt.toList && !mqWide.matches && E.main.dataset.view === 'detail') goBrowse({ keepScroll: false });
    if (opt.toList && mqWide.matches) E.browse.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
  }
  function setCategory(k, toList = true) {
    if (S.f.cat === k && !(toList && !mqWide.matches && E.main.dataset.view === 'detail')) return;
    S.f.cat = k;
    filtersChanged({ toList });
  }

  /* ---------- favourites & bag state ---------- */
  const isFav = id => S.favs.some(f => f.pid === id);
  const bagCount = () => S.bag.reduce((a, l) => a + l.qty, 0);
  function syncBadges(bumpWhich) {
    const n = bagCount(), f = S.favs.length;
    E.bagCount.hidden = !n; E.bagCount.textContent = n;
    E.favCount.hidden = !f; E.favCount.textContent = f;
    E.bagBtn.setAttribute('aria-label', n ? `Bag, ${plural(n, 'item', 'items')}` : 'Bag, empty');
    E.favBtn.setAttribute('aria-label', f ? `Favourites, ${plural(f, 'piece', 'pieces')}` : 'Favourites');
    if (bumpWhich === 'bag') bump(E.bagCount);
    if (bumpWhich === 'fav') bump(E.favCount);
  }
  function toggleFav(pid, btn) {
    const p = P(pid), i = S.favs.findIndex(f => f.pid === pid);
    const added = i < 0;
    if (added) S.favs.unshift({ pid, color: (pid === S.pid ? detailColor(p) : colorOf(p)).k });
    else S.favs.splice(i, 1);
    store.set('favs', S.favs);
    if (btn && !calm()) { btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); }
    syncFavs(added ? 'fav' : null);
    if (added) toast(`Saved ${p.name} to favourites`, { action: { label: 'View', fn: openFavs } });
  }
  function syncFavs(bumpIt) {
    syncBadges(bumpIt);
    M.PRODUCTS.forEach(syncCard);
    if (S.pid) syncFavToggle();
    if (E.favs.open) renderFavs();
  }
  function saveBag() { store.set('bag', S.bag); }
  function addToBag(pid, ck, sz, opt = {}) {
    const p = P(pid), c = pickColor(p, ck), max = Math.min(MAX_QTY, stockOf(p, ck, sz));
    const key = `${pid}|${ck}|${sz}`;
    const line = S.bag.find(l => l.key === key);
    if (!max) { toast(`${sz} is sold out in ${c.n}`); return false; }
    if (line && line.qty >= max) { toast(max < MAX_QTY ? `Only ${max} left in ${sz}, and they’re all in your bag` : `You can order up to ${MAX_QTY} of each piece`); return false; }
    if (line) line.qty++; else S.bag.unshift({ key, pid, color: ck, size: sz, qty: 1 });
    saveBag();
    syncBadges('bag');
    if (E.bag.open) renderBag();
    if (!opt.quiet) toast(`Added ${p.name}, ${c.n}, size ${sz}`, { img: M.garmentURL(p, ck, 'front'), action: { label: 'View bag', fn: openBag } });
    return true;
  }

  /* ---------- detail ---------- */
  const detailColor = p => pickColor(p, S.color[p.id]) || colorOf(p);
  const detailShown = () => mqWide.matches || E.main.dataset.view === 'detail';
  function renderDetail() {
    const p = P(S.pid);
    if (!p) return;
    if (!pickColor(p, S.color[p.id])) S.color[p.id] = colorOf(p).k;
    if (S.size[p.id] && !stockOf(p, S.color[p.id], S.size[p.id])) delete S.size[p.id];
    S.view = 0; S.rev = { star: 0, sort: S.rev.sort, all: false };
    setZoom(false);
    buildViewer(); buildBuy(); renderFit(); renderLook(); renderReviews(); renderInfo();
    E.backLabel.textContent = S.f.q ? 'Search results' : S.f.cat === 'all' ? 'All products' : CAT[S.f.cat];
    document.title = `${p.name} | MAISON`;
    syncMbar();
  }

  /* viewer */
  let imgToken = 0;
  function buildViewer() {
    E.thumbs.innerHTML = VIEWS.map(([k, n], i) => `<button class="thumb" role="tab" type="button" id="tab-${k}" aria-controls="track" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-i="${i}"><span class="tm"><img alt="" width="800" height="1000" decoding="async" data-v="${k}"></span>${n}</button>`).join('');
    E.track.innerHTML = VIEWS.map(([k, n], i) => `<div class="slide" role="group" aria-roledescription="slide" aria-label="${n}, ${i + 1} of ${VIEWS.length}" data-i="${i}"><img width="800" height="1000" decoding="async" draggable="false" data-v="${k}" alt=""${i === 0 ? ' fetchpriority="high"' : ''}></div>`).join('');
    E.track.scrollLeft = 0;
    setImages();
    syncViewUI();
  }
  function setImages(fade) {
    const p = P(S.pid), c = detailColor(p), token = ++imgToken, cur = VIEWS[S.view][0];
    const all = $$('img[data-v]', E.thumbs).concat($$('img[data-v]', E.track));
    const set = el => {
      const v = el.dataset.v, u = M.garmentURL(p, c.k, v);
      if (el.getAttribute('src') === u) return;
      el.src = u;
      if (el.closest('.slide')) el.alt = `${p.name} in ${c.n}, ${VIEWS.find(x => x[0] === v)[1].toLowerCase()} view`;
      if (fade && v === cur && !calm()) el.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
    };
    all.filter(el => el.dataset.v === cur || el.dataset.v === 'front').forEach(set);
    later(() => { if (token === imgToken) all.forEach(set); });
  }
  function syncViewUI() {
    const i = S.view;
    $$('.thumb', E.thumbs).forEach((t, j) => { t.setAttribute('aria-selected', i === j); t.tabIndex = i === j ? 0 : -1; });
    E.stageLabel.textContent = `${VIEWS[i][1]}, ${i + 1} of ${VIEWS.length}`;
    E.prevView.disabled = i === 0;
    E.nextView.disabled = i === VIEWS.length - 1;
    if (S.zoom) setZoomImage();
  }
  function goView(i, opt = {}) {
    i = Math.max(0, Math.min(VIEWS.length - 1, i));
    if (i !== S.view) { S.view = i; syncViewUI(); setImages(); }
    E.track.scrollTo({ left: i * E.track.clientWidth, behavior: calm() || opt.instant ? 'instant' : 'smooth' });
    if (opt.focusThumb) $$('.thumb', E.thumbs)[i].focus();
  }
  function onTrackSettled() {
    const w = E.track.clientWidth;
    if (!w) return;
    const i = Math.round(E.track.scrollLeft / w);
    if (i !== S.view && i >= 0 && i < VIEWS.length) { S.view = i; syncViewUI(); setImages(); }
  }
  function setZoom(on, pt) {
    S.zoom = on;
    E.zoomLayer.hidden = !on;
    E.zoomBtn.setAttribute('aria-pressed', on);
    E.zoomBtn.innerHTML = on ? `${ico('unzoom')}<span>Exit zoom</span>` : `${ico('zoom')}<span>Zoom</span>`;
    if (on) { setZoomImage(); pan(pt ? pt.x : .5, pt ? pt.y : .4); }
  }
  function setZoomImage() {
    const p = P(S.pid);
    if (p) E.zoomLayer.style.backgroundImage = `url("${M.garmentURL(p, detailColor(p).k, VIEWS[S.view][0])}")`;
  }
  let zx = .5, zy = .4;
  function pan(x, y) {
    zx = Math.max(0, Math.min(1, x)); zy = Math.max(0, Math.min(1, y));
    E.zoomLayer.style.backgroundPosition = `${(zx * 100).toFixed(1)}% ${(zy * 100).toFixed(1)}%`;
  }
  const relPt = (e, el) => { const r = el.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };

  /* buy panel */
  function buildBuy() {
    const p = P(S.pid);
    E.crumbs.innerHTML = `<a href="#" data-cat="${p.cat}">${esc(CAT[p.cat])}</a>${p.isNew ? '<span class="tagline">New in</span>' : ''}${p.was ? `<span class="tagline sale">${Math.round((1 - p.price / p.was) * 100)}% off</span>` : ''}`;
    E.pName.textContent = p.name;
    E.price.innerHTML = priceHTML(p);
    $('#pDesc').textContent = p.desc;
    E.colorRow.innerHTML = p.colors.map(c => `<label class="sw" title="${esc(c.n)}"><input type="radio" name="color" value="${c.k}" aria-label="${esc(c.n)}"><span style="--c:${swatchBg(c)}"></span></label>`).join('');
    E.sizeRow.innerHTML = M.SIZES.map(sz => `<label class="sz"><input type="radio" name="size" value="${sz}"><span>${sz}<i class="low" hidden></i></span><span class="vh" data-note></span></label>`).join('');
    E.sizeMsg.classList.remove('err');
    E.sizeMsg.textContent = '';
    syncBuy();
  }
  function syncBuy(msg) {
    const p = P(S.pid);
    if (!p) return;
    const c = detailColor(p), sz = S.size[p.id], st = stats(p);
    E.colorName.textContent = c.n;
    $$('input', E.colorRow).forEach(i => { i.checked = i.value === c.k; });
    const out = [];
    $$('.sz', E.sizeRow).forEach(l => {
      const i = $('input', l), n = stockOf(p, c.k, i.value);
      i.disabled = !n;
      i.checked = i.value === sz;
      $('.low', l).hidden = !(n > 0 && n <= 2);
      $('[data-note]', l).textContent = !n ? ', sold out' : n <= 2 ? `, only ${n} left` : '';
      if (!n) out.push(i.value);
    });
    E.sizeName.textContent = sz ? `${sz}, EU ${M.SIZE_CHART[sz].eu}` : '';
    if (msg) { E.sizeMsg.textContent = msg; }
    else if (!E.sizeMsg.classList.contains('err') || sz) {
      E.sizeMsg.classList.remove('err');
      const n = sz ? stockOf(p, c.k, sz) : 0;
      if (sz && n <= 2) E.sizeMsg.textContent = `Only ${n} left in ${sz}`;
      else if (!sz && out.length) {
        const other = p.colors.find(x => x.k !== c.k && out.every(z => stockOf(p, x.k, z) > 0));
        E.sizeMsg.textContent = `${out.join(' and ')} sold out in ${c.n}${other ? `, available in ${other.n}` : ''}`;
      } else E.sizeMsg.textContent = sz ? 'In stock, ships within 1 working day' : '';
    }
    E.ratingLink.innerHTML = st.n ? `<span class="stars sm" style="--v:${st.avg.toFixed(2)}" aria-hidden="true"></span><span>${st.avg.toFixed(1)} from ${plural(st.n, 'review', 'reviews')}</span>` : 'No reviews yet';
    E.ratingLink.setAttribute('aria-label', st.n ? `Rated ${st.avg.toFixed(1)} out of 5 from ${plural(st.n, 'review', 'reviews')}. Go to reviews` : 'No reviews yet. Go to reviews');
    renderFitHint();
    syncFavToggle();
    E.perkShip.textContent = p.price >= FREE_SHIP ? 'Free standard delivery on this piece' : `Free delivery over ${money(FREE_SHIP)}`;
    syncMbar();
  }
  function renderFitHint() {
    const p = P(S.pid), st = stats(p), v = verdict(st);
    const rec = S.measure && recommend(S.measure, p);
    const model = `The model is ${p.model.h} cm and wears ${p.model.size}.`;
    E.fitHint.innerHTML = rec
      ? `<strong>Your size is likely ${rec.size}</strong>, based on your measurements and ${plural(st.fn, 'fit review', 'fit reviews')}. ${esc(model)}`
      : st.fn ? `<strong>${v.label}</strong>, say ${v.share} of ${plural(st.fn, 'reviewer', 'reviewers')}. ${esc(model)}` : esc(model);
  }
  function syncFavToggle() {
    const p = P(S.pid), on = isFav(p.id);
    E.favToggle.setAttribute('aria-pressed', on);
    E.favToggle.setAttribute('aria-label', on ? `Remove ${p.name} from favourites` : `Save ${p.name} to favourites`);
  }
  function setColor(pid, k) {
    const p = P(pid), c = pickColor(p, k);
    if (!c) return;
    S.color[pid] = k;
    store.set('colors', S.color);
    let msg;
    if (S.size[pid] && !stockOf(p, k, S.size[pid])) { msg = `${S.size[pid]} is sold out in ${c.n}. Choose another size.`; delete S.size[pid]; }
    syncCard(p);
    if (pid === S.pid) {
      setImages(true);
      if (msg) E.sizeMsg.classList.remove('err');
      syncBuy(msg);
      if (S.zoom) setZoomImage();
    }
    if (E.favs.open) renderFavs();
  }
  function sizeError() {
    E.sizeMsg.textContent = 'Choose a size to add this to your bag';
    E.sizeMsg.classList.add('err');
    E.sizeSet.classList.remove('shake'); void E.sizeSet.offsetWidth; E.sizeSet.classList.add('shake');
    const r = E.sizeSet.getBoundingClientRect();
    if (r.top < 70 || r.bottom > innerHeight - 80) E.sizeSet.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
    const first = $('input:not(:disabled)', E.sizeRow);
    if (first) first.focus({ preventScroll: true });
  }
  let addTimer;
  function onAdd() {
    const p = P(S.pid), sz = S.size[p.id], c = detailColor(p);
    if (!sz) { sizeError(); return; }
    if (!addToBag(p.id, c.k, sz)) return;
    fly();
    E.addBtn.classList.add('done');
    E.addBtn.innerHTML = `<span class="add-l">${ico('check')}Added</span>`;
    clearTimeout(addTimer);
    addTimer = setTimeout(() => { E.addBtn.classList.remove('done'); E.addBtn.innerHTML = '<span class="add-l">Add to bag</span>'; }, 1800);
    syncBuy();
  }
  function fly() {
    if (calm()) return;
    const slide = E.track.children[S.view], src = slide && $('img', slide);
    if (!src || !src.src) return;
    const r = E.stage.getBoundingClientRect(), t = E.bagBtn.getBoundingClientRect();
    const w = Math.min(160, r.width * .4), h = w * 1.25;
    const x0 = r.left + r.width / 2 - w / 2, y0 = Math.max(8, Math.min(innerHeight - h - 8, r.top + r.height / 2 - h / 2));
    const g = document.createElement('img');
    g.src = src.src; g.alt = ''; g.className = 'fly';
    Object.assign(g.style, { left: x0 + 'px', top: y0 + 'px', width: w + 'px', height: h + 'px' });
    document.body.append(g);
    const dx = t.left + t.width / 2 - (x0 + w / 2), dy = t.top + t.height / 2 - (y0 + h / 2);
    g.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * .45}px, ${dy * .45 - 40}px) scale(.55)`, opacity: 1, offset: .5 },
      { transform: `translate(${dx}px, ${dy}px) scale(.12)`, opacity: .2 }
    ], { duration: 680, easing: 'cubic-bezier(.45,0,.2,1)' }).finished.then(() => g.remove(), () => g.remove());
  }

  /* fit */
  function renderFit() {
    const p = P(S.pid), st = stats(p), v = verdict(st), mine = S.votes[p.id];
    E.fitVerdict.innerHTML = `${v.label}<small>${esc(v.advice)} From ${plural(st.fn, 'fit rating', 'fit ratings')}${mine ? ', including yours' : ''}.</small>`;
    E.fitMark.style.setProperty('--pos', `${(50 + st.lean * 45).toFixed(1)}%`);
    E.fitScale.setAttribute('aria-label', `Fit scale: ${v.label.toLowerCase()}`);
    E.fitBars.innerHTML = ['s', 't', 'l'].map(k => {
      const pct = st.fn ? Math.round(st.fit[k] / st.fn * 100) : 0;
      return `<li><span>${FIT[k]}</span><b aria-hidden="true"><i style="--w:${pct}%"></i></b><span>${pct}%</span></li>`;
    }).join('');
    $$('button', E.voteBtns).forEach(b => b.setAttribute('aria-pressed', b.dataset.vote === mine));
  }

  /* complete the look */
  function renderLook() {
    const p = P(S.pid), items = p.pair.map(P).filter(Boolean);
    E.lookList.innerHTML = items.map(x => `<li><a class="look-item" href="#${x.id}"><span class="media">${img(x, colorOf(x).k, 'front', 'loading="lazy"')}</span><span>${esc(x.name)}</span><span class="pr">${priceHTML(x)}</span></a></li>`).join('');
    E.lookNote.textContent = `Full look ${money(items.reduce((a, x) => a + x.price, p.price))}`;
  }

  /* reviews */
  const REV_SORT = {
    recent: (a, b) => b.date.localeCompare(a.date),
    helpful: (a, b) => helpfulN(b) - helpfulN(a) || b.date.localeCompare(a.date),
    high: (a, b) => b.rating - a.rating || b.date.localeCompare(a.date),
    low: (a, b) => a.rating - b.rating || b.date.localeCompare(a.date)
  };
  const helpfulN = r => (r.helpful || 0) + (S.helped.has(r.id) ? 1 : 0);
  function renderReviews() {
    const p = P(S.pid), st = stats(p), all = reviewsOf(p);
    E.revAvg.textContent = st.n ? st.avg.toFixed(1) : '–';
    E.revStars.style.setProperty('--v', st.avg.toFixed(2));
    E.revStars.setAttribute('aria-label', `${st.avg.toFixed(1)} out of 5 stars`);
    E.revN.textContent = st.n ? `Based on ${plural(st.n, 'review', 'reviews')}` : 'No reviews yet';
    E.dist.innerHTML = [5, 4, 3, 2, 1].map(r => {
      const n = st.dist[r], pct = st.n ? Math.round(n / st.n * 100) : 0;
      return `<li><button type="button" data-star="${r}" aria-pressed="${S.rev.star === r}"${n ? '' : ' disabled'} aria-label="${r} star, ${plural(n, 'review', 'reviews')}${S.rev.star === r ? ', showing only these' : ''}"><span>${r} star</span><b aria-hidden="true"><i style="--w:${pct}%"></i></b><span>${n}</span></button></li>`;
    }).join('');
    const list = all.filter(r => !S.rev.star || r.rating === S.rev.star).sort(REV_SORT[S.rev.sort]);
    const shown = S.rev.all ? list : list.slice(0, 4);
    E.revSort.value = S.rev.sort;
    E.revShowing.textContent = S.rev.star ? `${plural(list.length, `${S.rev.star}-star review`, `${S.rev.star}-star reviews`)}` : list.length ? `Showing ${shown.length} of ${list.length}` : '';
    E.revList.innerHTML = shown.map(r => {
      const mine = !!r.mine, has = S.helped.has(r.id);
      return `<li class="rev${r.id === S.posted ? ' new' : ''}" id="rv-${esc(r.id)}">
        <div class="rev-top"><span class="stars sm" style="--v:${r.rating}" role="img" aria-label="${r.rating} out of 5 stars"></span><span class="rev-title">${esc(r.title || FIT[r.fit])}</span></div>
        <p>${esc(r.text)}</p>
        <p class="rev-meta"><span>${esc(r.name)}</span><span>${dateFmt.format(new Date(r.date + 'T12:00:00'))}</span><span>Bought ${esc(r.size)}</span>${r.height ? `<span>${r.height} cm tall</span>` : ''}<span>${FIT[r.fit]}</span>${mine ? '<span>Your review</span>' : r.verified ? '<span class="ver">Verified buyer</span>' : ''}</p>
        ${mine ? '' : `<div class="rev-foot"><button class="helpful" type="button" data-helpful="${esc(r.id)}" aria-pressed="${has}">Helpful, ${helpfulN(r)}</button></div>`}
      </li>`;
    }).join('');
    E.revMore.hidden = list.length <= 4;
    E.revMore.textContent = S.rev.all ? 'Show fewer reviews' : `Show all ${list.length} reviews`;
    E.revMore.setAttribute('aria-expanded', S.rev.all);
  }

  /* info tabs */
  function renderInfo() {
    const p = P(S.pid);
    $('#p-details').innerHTML = `<ul class="bullets" role="list">${p.details.map(d => `<li>${esc(d)}</li>`).join('')}</ul><ul class="facts" role="list"><li><strong>Composition</strong><span>${esc(p.composition)}</span></li><li><strong>Origin</strong><span>${esc(p.origin)}</span></li></ul>`;
    $('#p-care').innerHTML = `<ul class="bullets" role="list">${p.care.map(c => `<li>${esc(c)}</li>`).join('')}</ul>`;
  }
  function selectTab(tab, focus) {
    $$('[role=tab]', E.infoTabs).forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  }

  /* mobile buy bar */
  let addVisible = true;
  function syncMbar() {
    const p = P(S.pid);
    const show = !!p && mqCompact.matches && E.main.dataset.view === 'detail' && !addVisible;
    E.mbar.hidden = !show;
    if (!p) return;
    const c = detailColor(p), sz = S.size[p.id];
    E.mbarName.textContent = p.name;
    E.mbarPrice.textContent = `${money(p.price)}, ${c.n}${sz ? `, size ${sz}` : ''}`;
  }

  /* ---------- routing between list and product ---------- */
  function vt(update, scope) {
    const t = (scope || document).startViewTransition(update);
    t.ready.catch(() => {});
    return { done: t.updateCallbackDone.catch(() => {}), finished: t.finished.catch(() => {}) };
  }
  let pending = null;
  const hashId = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } };
  function rememberViewed(id) {
    S.viewed = [id, ...S.viewed.filter(x => x !== id)].slice(0, 6);
    store.set('viewed', S.viewed);
  }
  function scrollRailTo(id) {
    const li = cards.get(id);
    if (!li || !li.isConnected || !mqWide.matches) return;
    const bar = $('.bar', E.browse).offsetHeight, top = li.offsetTop, h = li.offsetHeight, st = E.browse.scrollTop, vh = E.browse.clientHeight;
    if (top < st + bar || top + h > st + vh) E.browse.scrollTo({ top: Math.max(0, top - bar - 12), behavior: calm() ? 'auto' : 'smooth' });
  }
  function openProduct(id, opt = {}) {
    const p = P(id);
    if (!p) return;
    const same = S.pid === id, narrow = !mqWide.matches, fromBrowse = narrow && E.main.dataset.view === 'browse';
    if (same && !fromBrowse && E.main.dataset.view === 'detail') return;
    if (pending === id) return;
    if (fromBrowse) S.listY = scrollY;
    if (!same && !pickColor(p, S.color[id])) S.color[id] = colorOf(p).k;
    const prev = S.pid;
    const update = () => {
      if (!same) { S.pid = id; renderDetail(); }
      E.main.dataset.view = 'detail';
      if (prev) { const o = P(prev); if (o) syncCard(o); }
      syncCard(p);
      if (fromBrowse) window.scrollTo(0, 0);
      syncMbar();
    };
    const card = cards.get(id), media = card && card.isConnected ? $('.media', card) : null;
    if (fromBrowse && opt.animate !== false && document.startViewTransition && !calm()) {
      if (media) media.style.viewTransitionName = 'hero';
      pending = id;
      const t = vt(() => { if (media) media.style.viewTransitionName = ''; update(); E.stage.style.viewTransitionName = 'hero'; });
      t.done.then(() => { pending = null; if (opt.focus !== false) E.pName.focus({ preventScroll: true }); });
      t.finished.then(() => { E.stage.style.viewTransitionName = ''; });
    } else {
      update();
      if (!same && opt.animate !== false && !narrow && !calm()) E.bento.animate([{ opacity: .3, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.75,.25,1)' });
      if (opt.focus !== false && !same) E.pName.focus({ preventScroll: true });
      if (!narrow && !same && opt.animate !== false) {
        const top = E.detail.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr-h')) || 100) - 14;
        if (scrollY > top + 40) window.scrollTo({ top: Math.max(0, top), behavior: calm() ? 'auto' : 'smooth' });
      }
    }
    if (!same) rememberViewed(id);
    if (opt.scrollRail !== false) scrollRailTo(id);
  }
  function closeProduct() {
    if (mqWide.matches) return;
    if (E.main.dataset.view === 'browse' || pending === '') return;
    const id = S.pid, li = cards.get(id), media = li && li.isConnected ? $('.media', li) : null;
    const update = () => {
      E.main.dataset.view = 'browse';
      document.title = 'MAISON';
      window.scrollTo(0, S.listY);
      if (media) { E.stage.style.viewTransitionName = ''; media.style.viewTransitionName = 'hero'; }
      setZoom(false);
      syncMbar();
      if (id) syncCard(P(id));
    };
    const focusCard = () => { const a = li && li.isConnected ? $('.plink', li) : null; (a || E.browseTitle).focus({ preventScroll: true }); };
    if (document.startViewTransition && !calm() && media) {
      E.stage.style.viewTransitionName = 'hero';
      pending = '';
      const t = vt(update);
      t.done.then(() => { pending = null; focusCard(); });
      t.finished.then(() => { media.style.viewTransitionName = ''; });
    } else { update(); focusCard(); }
  }
  function go(id) {
    if (hashId() !== id) { history.pushState({ maison: 1, fromList: E.main.dataset.view === 'browse' }, '', '#' + id); S.fromList = !mqWide.matches && E.main.dataset.view === 'browse'; }
    openProduct(id);
  }
  function goBrowse(opt = {}) {
    if (opt.keepScroll === false) S.listY = 0;
    if (S.fromList && history.state && history.state.maison) { S.fromList = false; history.back(); return; }
    if (location.hash) history.pushState({ maison: 1 }, '', location.pathname + location.search);
    if (opt.keepScroll === false) S.listY = 0;
    closeProduct();
  }
  function route() {
    const id = hashId();
    if (P(id)) openProduct(id, { scrollRail: true });
    else if (!id) { if (!mqWide.matches) closeProduct(); }
  }
  function defaultProduct() {
    const list = results();
    return S.viewed.find(id => list.some(p => p.id === id)) || (list[0] || M.PRODUCTS[0]).id;
  }
  function onLayoutChange() {
    if (mqWide.matches) {
      if (!S.pid) { S.pid = P(hashId()) ? hashId() : defaultProduct(); renderDetail(); }
      E.main.dataset.view = 'detail';
      M.PRODUCTS.forEach(syncCard);
    } else if (!P(hashId())) { E.main.dataset.view = 'browse'; M.PRODUCTS.forEach(syncCard); }
    syncMbar();
  }

  /* ---------- search box ---------- */
  let opts = [], active = -1, suggOpen = false;
  const POPULAR = ['Silk dress', 'Camel coat', 'Black tailoring', 'Cashmere', 'Wide-leg trousers'];
  function mark(name, text) {
    let html = esc(name);
    words(text).forEach(t => { if (t.length > 1) html = html.replace(new RegExp(`\\b(${t})`, 'i'), '<mark>$1</mark>'); });
    return html;
  }
  function renderSugg() {
    const raw = E.q.value.trim();
    opts = [];
    const html = [];
    const opt = (inner, fn, cls = '') => { opts.push(fn); const i = opts.length - 1; return `<div class="opt-row ${cls}" role="option" id="opt-${i}" aria-selected="false" data-i="${i}">${inner}</div>`; };
    const group = (title, rows) => { if (!rows.length) return; const id = 'sg-' + html.length; html.push(`<div role="group" aria-labelledby="${id}"><div class="sugg-h" id="${id}" role="presentation">${title}</div>${rows.join('')}</div>`); };
    const prodRow = (p, text, f) => {
      const ok = c => f && f.colors.includes(c.fam);
      const want = f && f.colors.length ? p.colors.find(c => ok(c) && f.hint.includes(c.n.toLowerCase())) || p.colors.find(ok) : null;
      const c = want || colorOf(p);
      return opt(`<img src="${M.garmentURL(p, c.k, 'front')}" alt="" width="40" height="50"><span class="t">${mark(p.name, text || '')}<small>${esc(CAT[p.cat])}, ${esc(c.n)}</small></span><span class="p">${money(p.price)}</span>`, () => {
        closeSugg(true);
        if (want) { S.color[p.id] = want.k; store.set('colors', S.color); syncCard(p); if (S.pid === p.id) setColor(p.id, want.k); }
        go(p.id);
      });
    };
    if (!raw) {
      group('Recent searches', S.recent.slice(0, 4).map(r => opt(`${ico('clock')}<span class="t">${esc(r)}</span>`, () => applySearch(r)))
        .concat(S.recent.length ? [opt(`${ico('close')}<span class="t"><small>Clear recent searches</small></span>`, () => { S.recent = []; store.set('recent', []); renderSugg(); E.q.focus(); })] : []));
      group('Recently viewed', S.viewed.slice(0, 3).map(P).filter(Boolean).map(p => prodRow(p)));
      group('Popular', POPULAR.filter(x => !S.recent.includes(x)).slice(0, S.recent.length ? 3 : 5).map(r => opt(`${ico('search')}<span class="t">${esc(r)}</span>`, () => applySearch(r))));
    } else {
      const r = parse(raw), f = parsedFilters(r, S.f.sort), list = results(f);
      if (list.length) {
        const smart = r.bits.length > 1 || (r.bits.length === 1 && !r.text);
        group(smart ? 'Smart filters' : 'Search', [opt(`${ico(smart ? 'sparkle' : 'search')}<span class="t">Show ${plural(list.length, 'piece', 'pieces')}<small>${esc(r.bits.join(', ') || raw)}</small></span>${ico('right')}`, () => applySearch(raw), 'smart')]);
        group('Pieces', list.slice(0, 5).map(p => prodRow(p, r.text, f)));
      } else {
        html.push(`<p class="sugg-empty">Nothing matches “${esc(raw)}”. Try a colour, fabric or category, such as black wool or silk dress.</p>`);
      }
      const t = words(raw).filter(w => w.length > 1);
      const cats = M.CATEGORIES.filter(c => c.k !== 'all' && c.k !== r.cat && t.some(w => words(c.n).some(cw => cw.startsWith(w))));
      group('Categories', cats.slice(0, 2).map(c => opt(`${ico('right')}<span class="t">${esc(c.n)}<small>${plural(results(Object.assign(blank(), { cat: c.k })).length, 'piece', 'pieces')}</small></span>`, () => { closeSugg(true); E.q.value = ''; S.f = blank(S.f.sort); S.f.cat = c.k; filtersChanged({ toList: true, colorsChanged: true }); })));
    }
    E.sugg.innerHTML = html.join('');
    active = -1;
    E.q.removeAttribute('aria-activedescendant');
    if (!html.length) closeSugg(); else openSugg();
  }
  function openSugg() { suggOpen = true; E.sugg.hidden = false; E.q.setAttribute('aria-expanded', 'true'); }
  function closeSugg(blurMobile) {
    suggOpen = false; E.sugg.hidden = true; E.q.setAttribute('aria-expanded', 'false'); E.q.removeAttribute('aria-activedescendant'); active = -1;
    if (blurMobile && mqCompactHeader()) setSearching(false);
  }
  const mqCompactHeader = () => matchMedia('(max-width: 719.98px)').matches;
  function moveActive(d) {
    if (!opts.length) return;
    active = active < 0 ? (d > 0 ? 0 : opts.length - 1) : (active + d + opts.length) % opts.length;
    $$('.opt-row', E.sugg).forEach(o => o.setAttribute('aria-selected', +o.dataset.i === active));
    const el = document.getElementById('opt-' + active);
    E.q.setAttribute('aria-activedescendant', 'opt-' + active);
    el.scrollIntoView({ block: 'nearest' });
  }
  function applySearch(raw) {
    raw = raw.trim();
    if (!raw) return;
    const r = parse(raw);
    S.f = parsedFilters(r, S.f.sort);
    S.recent = [raw, ...S.recent.filter(x => norm(x) !== norm(raw))].slice(0, 6);
    store.set('recent', S.recent);
    E.q.value = '';
    closeSugg(true);
    E.q.blur();
    filtersChanged({ toList: true, colorsChanged: true });
    const n = results().length;
    setTimeout(() => { E.resultCount.textContent = plural(n, 'piece', 'pieces') + (r.bits.length ? ` for ${r.bits.join(', ')}` : ''); }, 30);
    if (!mqWide.matches) E.browseTitle.focus({ preventScroll: true });
  }
  function setSearching(on) {
    E.hdr.classList.toggle('searching', on);
    E.searchToggle.setAttribute('aria-expanded', on);
    if (on) E.q.focus();
  }

  /* ---------- dialogs ---------- */
  function openDialog(d) { if (!d.open) d.showModal(); }
  function openBag() { $$('dialog[open]').forEach(d => d !== E.bag && d.close()); if (S.step === 'done') S.step = 'bag'; renderBag(); openDialog(E.bag); }
  function openFavs() { $$('dialog[open]').forEach(d => d !== E.favs && d.close()); renderFavs(); openDialog(E.favs); }

  function totals() {
    const sub = S.bag.reduce((a, l) => a + P(l.pid).price * l.qty, 0);
    const ship = S.ship === 'exp' ? EXP : sub >= FREE_SHIP ? 0 : STD;
    return { sub, ship, total: sub + ship, n: bagCount() };
  }
  function lineHTML(l) {
    const p = P(l.pid), c = pickColor(p, l.color) || p.colors[0], max = Math.min(MAX_QTY, stockOf(p, l.color, l.size));
    return `<li class="line" data-key="${esc(l.key)}">
      <a class="media" href="#${p.id}" tabindex="-1" aria-hidden="true">${img(p, c.k, 'front')}</a>
      <div class="line-b">
        <p class="line-t"><a href="#${p.id}">${esc(p.name)}</a><span>${money(p.price * l.qty)}</span></p>
        <p class="line-m">${esc(c.n)}${l.qty > 1 ? `, ${money(p.price)} each` : ''}${max <= 2 ? `, only ${max} left` : ''}</p>
        <div class="line-c">
          <label class="select sm"><span class="vh">Size of ${esc(p.name)}</span><select data-size>${M.SIZES.map(z => { const n = stockOf(p, l.color, z); return `<option value="${z}"${z === l.size ? ' selected' : ''}${n ? '' : ' disabled'}>Size ${z}${n ? '' : ', sold out'}</option>`; }).join('')}</select>${ico('down')}</label>
          <div class="qty" role="group" aria-label="Quantity of ${esc(p.name)}">
            <button type="button" data-dec aria-label="One fewer"${l.qty <= 1 ? ' disabled' : ''}>${ico('minus')}</button>
            <output aria-live="polite">${l.qty}</output>
            <button type="button" data-inc aria-label="One more"${l.qty >= max ? ' disabled' : ''}>${ico('plus')}</button>
          </div>
          <button class="rm" type="button" data-rm>Remove</button>
        </div>
      </div></li>`;
  }
  function keepFocus(root, render) {
    const a = document.activeElement, line = a && root.contains(a) ? a.closest('[data-key]') : null;
    const key = line && line.dataset.key, attr = a && ['data-inc', 'data-dec', 'data-rm', 'data-size', 'data-fsize', 'data-fadd', 'data-frm'].find(x => a.hasAttribute(x));
    const idx = line ? $$('[data-key]', root).indexOf(line) : -1;
    render();
    if (!key) return;
    const nl = $(`[data-key="${CSS.escape(key)}"]`, root);
    if (nl) {
      const el = attr && $(`[${attr}]`, nl);
      if (el && !el.disabled) return el.focus();
      const alt = $('button:not(:disabled), select', nl);
      if (alt) return alt.focus();
    }
    const lines = $$('[data-key]', root), next = lines[Math.min(idx, lines.length - 1)];
    const t = next ? $('.line-t a, select, button:not(:disabled)', next) : $('button, a[href]', root.closest('dialog'));
    if (t) t.focus();
  }
  function renderBag() {
    const t = totals();
    E.bagTitle.innerHTML = `Bag${t.n ? `<small>${plural(t.n, 'item', 'items')}</small>` : ''}`;
    if (S.step === 'done' && S.order) {
      const o = S.order;
      E.bagTitle.textContent = 'Order placed';
      E.bagBody.innerHTML = `<div class="placed">${ico('check')}<h3 tabindex="-1" id="doneH">Thank you, your order is in</h3><p>Order ${esc(o.no)}: ${plural(o.n, 'piece', 'pieces')}, ${money(o.total)} including ${o.ship ? money(o.ship) : 'free'} ${o.exp ? 'express' : 'standard'} delivery, arriving ${esc(o.eta)}.</p><p>This is a demo store, so nothing has been charged or shipped.</p></div>`;
      E.bagFoot.innerHTML = '<button class="btn primary" type="button" data-close>Continue shopping</button>';
      return;
    }
    if (!S.bag.length) {
      S.step = 'bag';
      E.bagBody.innerHTML = `<div class="empty-bag"><p>Your bag is empty.</p>${S.favs.length ? `<button class="btn primary" type="button" data-open-favs>Shop your ${plural(S.favs.length, 'favourite', 'favourites')}</button>` : ''}<button class="btn ghost" type="button" data-close>Continue shopping</button></div>`;
      E.bagFoot.innerHTML = '';
      return;
    }
    const left = FREE_SHIP - t.sub;
    const shipBar = `<div class="ship"><p>${left > 0 ? `Add ${money(left)} more for free standard delivery` : 'Free standard delivery on this order'}</p><b aria-hidden="true"><i style="--w:${Math.min(100, t.sub / FREE_SHIP * 100).toFixed(1)}%"></i></b></div>`;
    const sum = (rows) => `<dl class="sum">${rows.map(([k, v, cls]) => `<div${cls ? ` class="${cls}"` : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
    if (S.step === 'checkout') {
      const free = t.sub >= FREE_SHIP;
      E.bagBody.innerHTML = `<button class="step-back" type="button" data-step="bag">${ico('arrow-left')}Back to bag</button>
        <fieldset class="delivery"><legend class="opt-l">Delivery</legend>
          <label class="radio-card"><input type="radio" name="ship" value="std"${S.ship === 'std' ? ' checked' : ''}><span><strong>Standard</strong><small>2 to 4 working days</small></span><strong>${free ? 'Free' : money(STD)}</strong></label>
          <label class="radio-card"><input type="radio" name="ship" value="exp"${S.ship === 'exp' ? ' checked' : ''}><span><strong>Express</strong><small>Next working day if you order by 2 pm</small></span><strong>${money(EXP)}</strong></label>
        </fieldset>
        <ul role="list" class="facts" style="margin-top:18px">${S.bag.map(l => { const p = P(l.pid), c = pickColor(p, l.color); return `<li><strong>${esc(p.name)}${l.qty > 1 ? `, ${l.qty} pieces` : ''}</strong><span>${esc(c.n)}, size ${l.size}, ${money(p.price * l.qty)}</span></li>`; }).join('')}</ul>`;
      E.bagFoot.innerHTML = sum([['Subtotal', money(t.sub)], ['Delivery', t.ship ? money(t.ship) : 'Free'], ['Total', money(t.total), 'tot']])
        + `<button class="btn primary" type="button" data-place>Place demo order, ${money(t.total)}</button><p class="card-note">Demo checkout: no payment details are needed and nothing is charged.</p>`;
      return;
    }
    E.bagBody.innerHTML = `<ul role="list">${S.bag.map(lineHTML).join('')}</ul>`;
    E.bagFoot.innerHTML = shipBar + sum([['Subtotal', money(t.sub)], ['Delivery', t.sub >= FREE_SHIP ? 'Free' : `${money(STD)}, or free over ${money(FREE_SHIP)}`]])
      + `<button class="btn primary" type="button" data-step="checkout">Checkout, ${money(t.sub)}</button>`;
  }
  function placeOrder() {
    const t = totals(), d = new Date();
    d.setDate(d.getDate() + (S.ship === 'exp' ? 1 : 3));
    while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
    S.order = { no: 'MA-' + String(Math.floor(100000 + Math.random() * 900000)), n: t.n, total: t.total, ship: t.ship, exp: S.ship === 'exp', eta: new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(d) };
    S.bag = []; saveBag(); S.step = 'done';
    syncBadges();
    renderBag();
    const h = $('#doneH'); if (h) h.focus();
  }
  function bagLine(key) { return S.bag.find(l => l.key === key); }
  function removeLine(key) {
    const i = S.bag.findIndex(l => l.key === key);
    if (i < 0) return;
    const [l] = S.bag.splice(i, 1);
    saveBag(); syncBadges();
    keepFocus(E.bagBody, renderBag);
    const p = P(l.pid);
    toast(`Removed ${p.name}`, { action: { label: 'Undo', fn: () => { S.bag.splice(Math.min(i, S.bag.length), 0, l); saveBag(); syncBadges(); if (E.bag.open) renderBag(); } } });
  }

  function favLineHTML(f) {
    const p = P(f.pid), c = pickColor(p, f.color) || p.colors[0];
    return `<li class="line" data-key="${p.id}">
      <a class="media" href="#${p.id}" tabindex="-1" aria-hidden="true">${img(p, c.k, 'front')}</a>
      <div class="line-b">
        <p class="line-t"><a href="#${p.id}">${esc(p.name)}</a><span>${priceHTML(p)}</span></p>
        <p class="line-m">${esc(c.n)}</p>
        <div class="line-c">
          <label class="select sm"><span class="vh">Size of ${esc(p.name)}</span><select data-fsize><option value="">Choose size</option>${M.SIZES.map(z => { const n = stockOf(p, c.k, z); return `<option value="${z}"${n ? '' : ' disabled'}>Size ${z}${n ? '' : ', sold out'}</option>`; }).join('')}</select>${ico('down')}</label>
          <button class="btn primary sm" type="button" data-fadd>Add to bag</button>
          <button class="rm" type="button" data-frm>Remove</button>
        </div>
        <p class="err" data-ferr></p>
      </div></li>`;
  }
  function renderFavs() {
    E.favTitle.innerHTML = `Favourites${S.favs.length ? `<small>${S.favs.length}</small>` : ''}`;
    const kept = {};
    $$('[data-key]', E.favBody).forEach(l => { const s = $('[data-fsize]', l); if (s && s.value) kept[l.dataset.key] = s.value; });
    E.favBody.innerHTML = S.favs.length ? `<ul role="list">${S.favs.map(favLineHTML).join('')}</ul>`
      : `<div class="empty-bag"><p>Nothing saved yet. Tap the heart on any piece to keep it here.</p><button class="btn ghost" type="button" data-close>Browse the collection</button></div>`;
    Object.entries(kept).forEach(([k, v]) => { const s = $(`[data-key="${CSS.escape(k)}"] [data-fsize]`, E.favBody); if (s && !s.querySelector(`option[value="${v}"]`).disabled) s.value = v; });
  }

  /* size guide & finder */
  function recommend(m, p) {
    const bottoms = p && (p.cat === 'trousers' || p.cat === 'skirts');
    const keys = bottoms ? ['waist', 'hip'] : p && p.spec.kind !== 'dress' ? ['bust', 'waist'] : ['bust', 'waist', 'hip'];
    let idx = 0, used = 0, over = false;
    keys.forEach(k => {
      const v = m[k];
      if (!v) return;
      used++;
      let i = M.SIZES.findIndex(z => v <= M.SIZE_CHART[z][k][1]);
      if (i < 0) { i = M.SIZES.length - 1; over = true; }
      idx = Math.max(idx, i);
    });
    if (!used) return null;
    const notes = [];
    if (p) {
      const v = verdict(stats(p));
      if (v.k === 's' && idx < M.SIZES.length - 1) { idx++; notes.push('One size up, because reviewers say it runs small.'); }
      else if (v.k === 'l' && idx > 0) notes.push(`It runs large, so ${M.SIZES[idx - 1]} could work for a closer fit.`);
    }
    if (over) notes.push('Your measurements are above our chart, so this is our most generous size.');
    return { size: M.SIZES[idx], note: notes.join(' ') };
  }
  function guideProduct() { return detailShown() && S.pid ? P(S.pid) : null; }
  function openSizeGuide() {
    const p = guideProduct(), rec = S.measure && recommend(S.measure, p);
    E.sgFor.textContent = p ? `${p.name}: ${verdict(stats(p)).label.toLowerCase()}, according to reviewers. The model is ${p.model.h} cm and wears ${p.model.size}. Body measurements in centimetres.` : 'Body measurements in centimetres. Each piece adds its own ease for its fit.';
    E.sgRows.innerHTML = M.SIZES.map(z => { const c = M.SIZE_CHART[z]; return `<tr${rec && rec.size === z ? ' class="hl"' : ''}><th scope="row">${z}</th><td>${c.eu}</td><td>${c.uk}</td><td>${c.us}</td><td>${c.bust.join('–')}</td><td>${c.waist.join('–')}</td><td>${c.hip.join('–')}</td></tr>`; }).join('');
    const fm = E.finder.elements;
    ['bust', 'waist', 'hip'].forEach(k => { fm[k].value = S.measure && S.measure[k] ? S.measure[k] : ''; fm[k].removeAttribute('aria-invalid'); });
    E.finderErr.textContent = '';
    showFinder(rec, p);
    $$('dialog[open]').forEach(d => d.close());
    openDialog(E.sizeGuide);
  }
  function showFinder(rec, p) {
    E.finderRes.hidden = !rec;
    if (!rec) return;
    const ck = p && detailColor(p).k, n = p ? stockOf(p, ck, rec.size) : 0;
    E.finderRes.innerHTML = `<p><strong>${rec.size}</strong> ${p ? `is your size in ${esc(p.name)}.` : 'is your size in our chart.'} ${esc(rec.note)}</p>`
      + (p ? (n ? `<button class="btn primary sm" type="button" data-pick="${rec.size}">Select ${rec.size}</button>` : `<p class="err">${rec.size} is sold out in ${esc(detailColor(p).n)}</p>`) : '');
    $$('tr', E.sgRows).forEach((tr, i) => tr.classList.toggle('hl', M.SIZES[i] === rec.size));
  }

  /* review form */
  function openReview() {
    const p = guideProduct() || P(S.pid);
    if (!p) return;
    E.rform.reset();
    E.rvFor.textContent = `For ${p.name}`;
    E.rform.elements.size.value = S.size[p.id] || p.model.size;
    $$('.err', E.rform).forEach(e => { e.textContent = ''; });
    $$('[aria-invalid]', E.rform).forEach(e => e.removeAttribute('aria-invalid'));
    $$('dialog[open]').forEach(d => d.close());
    openDialog(E.reviewDlg);
  }
  function submitReview(e) {
    e.preventDefault();
    const fm = E.rform.elements, p = P(S.pid);
    const rating = +(E.rform.querySelector('input[name=rating]:checked') || {}).value || 0;
    const name = fm.name.value.trim(), text = fm.text.value.trim();
    const errs = [];
    const set = (id, field, msg) => { $('#' + id).textContent = msg; if (field) { if (msg) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid'); } if (msg) errs.push(field || $('#r1')); };
    set('e-rating', null, rating ? '' : 'Choose a star rating.');
    set('e-name', fm.name, name ? '' : 'Add the name to show with your review.');
    set('e-text', fm.text, text.length >= 20 ? '' : `Write at least 20 characters${text.length ? `, ${20 - text.length} more to go` : ''}.`);
    if (errs.length) { errs[0].focus(); return; }
    const h = parseInt(fm.height.value, 10);
    const today = new Date(), iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const r = { id: 'u-' + Date.now().toString(36), name: name.slice(0, 40), date: iso, rating, fit: fm.fit.value || 't', size: fm.size.value, height: h >= 120 && h <= 220 ? h : null, title: fm.title.value.trim().slice(0, 60), text: text.slice(0, 800), helpful: 0, mine: true };
    (S.mine[p.id] = S.mine[p.id] || []).unshift(r);
    store.set('reviews', S.mine);
    S.posted = r.id;
    S.rev = { star: 0, sort: 'recent', all: S.rev.all };
    E.reviewDlg.close();
    renderReviews(); renderFit(); syncBuy();
    if (S.f.sort === 'rating') renderGrid(true);
    toast('Thanks, your review is posted');
    const el = document.getElementById('rv-' + r.id);
    if (el) { el.tabIndex = -1; el.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); el.focus({ preventScroll: true }); }
  }

  /* ---------- events ---------- */
  // header
  E.hdr.addEventListener('click', e => {
    const cat = e.target.closest('[data-cat]');
    if (cat) { e.preventDefault(); setCategory(cat.dataset.cat); return; }
    if (e.target.closest('#logo')) {
      e.preventDefault();
      S.f = blank(S.f.sort); E.sort.value = S.f.sort;
      filtersChanged({ toList: true, colorsChanged: true });
      if (!mqWide.matches && E.main.dataset.view === 'browse') window.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
    }
  });
  E.searchToggle.addEventListener('click', () => setSearching(!E.hdr.classList.contains('searching')));
  E.favBtn.addEventListener('click', openFavs);
  E.bagBtn.addEventListener('click', openBag);
  E.q.addEventListener('input', renderSugg);
  E.q.addEventListener('focus', renderSugg);
  E.q.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!suggOpen) renderSugg(); moveActive(e.key === 'ArrowDown' ? 1 : -1); }
    else if (e.key === 'Enter') { e.preventDefault(); if (active >= 0 && opts[active]) opts[active](); else applySearch(E.q.value); }
    else if (e.key === 'Escape') {
      if (suggOpen) { e.preventDefault(); closeSugg(); }
      else if (E.q.value) E.q.value = '';
      else if (E.hdr.classList.contains('searching')) { setSearching(false); E.searchToggle.focus(); }
    }
  });
  E.search.addEventListener('submit', e => { e.preventDefault(); applySearch(E.q.value); });
  E.search.addEventListener('focusout', e => { if (!E.search.contains(e.relatedTarget)) setTimeout(() => { if (!E.search.contains(document.activeElement)) { closeSugg(); if (!E.q.value && mqCompactHeader()) setSearching(false); } }, 120); });
  E.sugg.addEventListener('pointerdown', e => e.preventDefault());
  E.sugg.addEventListener('click', e => { const o = e.target.closest('[role=option]'); if (o && opts[+o.dataset.i]) opts[+o.dataset.i](); });

  // filters
  E.filterToggle.addEventListener('click', () => setFiltersOpen(!E.filters.classList.contains('open')));
  E.sort.addEventListener('change', () => { S.f.sort = E.sort.value; renderGrid(true); });
  E.filters.addEventListener('click', e => {
    const b = e.target.closest('[data-f]');
    if (!b) return;
    const k = b.dataset.f, v = b.dataset.v, arr = S.f[k];
    S.f[k] = arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];
    if (k === 'colors') S.f.hint = [];
    filtersChanged({ colorsChanged: k === 'colors' });
    const again = $(`[data-f="${k}"][data-v="${CSS.escape(v)}"]`, E.filters);
    if (again) again.focus();
  });
  E.fSale.addEventListener('change', () => { S.f.sale = E.fSale.checked; filtersChanged(); });
  E.clearAll.addEventListener('click', () => { S.f = blank(S.f.sort); filtersChanged({ colorsChanged: true }); E.filterToggle.focus(); });
  E.browse.addEventListener('click', e => {
    const rm = e.target.closest('[data-rm]');
    if (!rm) return;
    const k = rm.dataset.rm;
    if (k === 'all') S.f = blank(S.f.sort);
    else S.f = without(S.f, { k, v: rm.dataset.v });
    filtersChanged({ colorsChanged: true });
    const chips = $$('button', E.activeChips);
    (chips[0] || E.filterToggle).focus();
  });

  // grid
  E.grid.addEventListener('click', e => {
    const li = e.target.closest('.pcard');
    if (!li) return;
    const id = li.dataset.id;
    const dot = e.target.closest('.dot');
    if (dot) { setColor(id, dot.dataset.c); return; }
    const fav = e.target.closest('.fav');
    if (fav) { toggleFav(id, fav); return; }
    const a = e.target.closest('.plink');
    if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) { e.preventDefault(); go(id); }
  });
  E.grid.addEventListener('pointerover', e => {
    const li = e.target.closest('.pcard');
    if (!li || e.pointerType === 'touch') return;
    const b = $('.b', li), p = P(li.dataset.id);
    if (!b.hasAttribute('src')) b.src = M.garmentURL(p, colorOf(p).k, 'back');
  });

  // detail
  E.backBtn.addEventListener('click', () => goBrowse());
  E.detail.addEventListener('click', e => {
    const cat = e.target.closest('[data-cat]');
    if (cat) { e.preventDefault(); S.f = blank(S.f.sort); S.f.cat = cat.dataset.cat; filtersChanged({ toList: true, colorsChanged: true }); return; }
    const look = e.target.closest('.look-item');
    if (look && !e.metaKey && !e.ctrlKey) { e.preventDefault(); go(look.getAttribute('href').slice(1)); }
  });
  E.thumbs.addEventListener('click', e => { const t = e.target.closest('.thumb'); if (t) goView(+t.dataset.i); });
  E.thumbs.addEventListener('keydown', e => {
    const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Home: -99, End: 99 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    goView(keys[e.key] === -99 ? 0 : keys[e.key] === 99 ? VIEWS.length - 1 : S.view + keys[e.key], { focusThumb: true });
  });
  E.prevView.addEventListener('click', () => goView(S.view - 1));
  E.nextView.addEventListener('click', () => goView(S.view + 1));
  if ('onscrollend' in window) E.track.addEventListener('scrollend', onTrackSettled);
  else { let st; E.track.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(onTrackSettled, 120); }, { passive: true }); }
  new ResizeObserver(() => { if (E.track.clientWidth) E.track.scrollLeft = S.view * E.track.clientWidth; }).observe(E.track);
  E.track.setAttribute('tabindex', '0');
  E.track.setAttribute('aria-label', 'Product views. Use the arrow keys to change view, Enter to zoom.');
  E.track.addEventListener('click', e => { if (e.target.closest('.slide')) setZoom(true, relPt(e, E.stage)); });
  E.zoomBtn.addEventListener('click', () => setZoom(!S.zoom));
  let zDown = null;
  E.zoomLayer.addEventListener('pointerdown', e => { zDown = { x: e.clientX, y: e.clientY, moved: false }; E.zoomLayer.setPointerCapture(e.pointerId); });
  E.zoomLayer.addEventListener('pointermove', e => {
    if (zDown && Math.hypot(e.clientX - zDown.x, e.clientY - zDown.y) > 6) zDown.moved = true;
    if (e.pointerType === 'mouse' || zDown) { const pt = relPt(e, E.zoomLayer); pan(pt.x, pt.y); }
  });
  E.zoomLayer.addEventListener('pointerup', () => { const tap = zDown && !zDown.moved; zDown = null; if (tap) { setZoom(false); E.zoomBtn.focus({ preventScroll: true }); } });
  E.zoomLayer.addEventListener('pointercancel', () => { zDown = null; });
  E.stage.addEventListener('keydown', e => {
    if (e.target.closest('button') && (e.key === 'Enter' || e.key === ' ')) return;
    if (S.zoom) {
      const d = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key];
      if (d) { e.preventDefault(); pan(zx + d[0], zy + d[1]); return; }
      if (e.key === 'Escape') { e.preventDefault(); setZoom(false); E.zoomBtn.focus(); return; }
    }
    if (e.target !== E.track) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); goView(S.view + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); goView(S.view - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setZoom(!S.zoom); }
  });
  E.colorRow.addEventListener('change', e => { if (e.target.name === 'color') setColor(S.pid, e.target.value); });
  E.sizeRow.addEventListener('change', e => {
    if (e.target.name !== 'size') return;
    S.size[S.pid] = e.target.value;
    E.sizeMsg.classList.remove('err');
    syncBuy();
  });
  E.addBtn.addEventListener('click', onAdd);
  E.mbarAdd.addEventListener('click', onAdd);
  E.favToggle.addEventListener('click', () => toggleFav(S.pid, E.favToggle));
  E.ratingLink.addEventListener('click', e => { e.preventDefault(); E.reviews.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }); E.reviews.focus({ preventScroll: true }); });
  E.voteBtns.addEventListener('click', e => {
    const b = e.target.closest('[data-vote]');
    if (!b) return;
    const v = b.dataset.vote, had = S.votes[S.pid] === v;
    if (had) delete S.votes[S.pid]; else S.votes[S.pid] = v;
    store.set('votes', S.votes);
    renderFit(); renderFitHint();
    toast(had ? 'Fit rating removed' : `Thanks, you said it ${FIT[v] === 'True to size' ? 'fits true to size' : FIT[v].toLowerCase()}`);
  });
  E.dist.addEventListener('click', e => {
    const b = e.target.closest('[data-star]');
    if (!b || b.disabled) return;
    const r = +b.dataset.star;
    S.rev.star = S.rev.star === r ? 0 : r; S.rev.all = false;
    renderReviews();
    $(`[data-star="${r}"]`, E.dist).focus();
  });
  E.revSort.addEventListener('change', () => { S.rev.sort = E.revSort.value; renderReviews(); });
  E.revMore.addEventListener('click', () => { S.rev.all = !S.rev.all; renderReviews(); E.revMore.focus(); });
  E.revList.addEventListener('click', e => {
    const b = e.target.closest('[data-helpful]');
    if (!b) return;
    const id = b.dataset.helpful;
    if (S.helped.has(id)) S.helped.delete(id); else S.helped.add(id);
    store.set('helpful', [...S.helped]);
    const r = reviewsOf(P(S.pid)).find(x => x.id === id);
    b.setAttribute('aria-pressed', S.helped.has(id));
    b.textContent = `Helpful, ${helpfulN(r)}`;
  });
  E.infoTabs.addEventListener('click', e => { const t = e.target.closest('[role=tab]'); if (t) selectTab(t); });
  E.infoTabs.addEventListener('keydown', e => {
    const tabs = $$('[role=tab]', E.infoTabs), i = tabs.indexOf(document.activeElement);
    const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (j === undefined || i < 0) return;
    e.preventDefault();
    selectTab(tabs[(j + tabs.length) % tabs.length], true);
  });

  // global actions
  document.addEventListener('click', e => {
    const act = e.target.closest('[data-act]');
    if (act) {
      const a = act.dataset.act;
      if (a === 'size-guide') openSizeGuide();
      else if (a === 'write-review') openReview();
      else if (a === 'delivery') { $$('dialog[open]').forEach(d => d.close()); openDialog(delDlg); }
      else if (a === 'open-favs') openFavs();
      else if (a === 'open-bag') openBag();
      return;
    }
    const close = e.target.closest('[data-close]');
    if (close) { const d = close.closest('dialog'); if (d) d.close(); }
  });

  // bag
  E.bag.addEventListener('click', e => {
    const t = e.target;
    const link = t.closest('a[href^="#"]');
    if (link) { e.preventDefault(); E.bag.close(); go(link.getAttribute('href').slice(1)); return; }
    if (t.closest('[data-open-favs]')) { openFavs(); return; }
    const step = t.closest('[data-step]');
    if (step) { S.step = step.dataset.step; renderBag(); const f = $(S.step === 'checkout' ? '.step-back' : '[data-step="checkout"]', E.bag); if (f) f.focus(); return; }
    if (t.closest('[data-place]')) { placeOrder(); return; }
    const line = t.closest('[data-key]');
    if (!line) return;
    const l = bagLine(line.dataset.key);
    if (!l) return;
    if (t.closest('[data-rm]')) { removeLine(l.key); return; }
    const inc = t.closest('[data-inc]'), dec = t.closest('[data-dec]');
    if (inc || dec) {
      const max = Math.min(MAX_QTY, stockOf(P(l.pid), l.color, l.size));
      l.qty = Math.max(1, Math.min(max, l.qty + (inc ? 1 : -1)));
      saveBag(); syncBadges(); keepFocus(E.bagBody, renderBag);
    }
  });
  E.bag.addEventListener('change', e => {
    if (e.target.name === 'ship') { S.ship = e.target.value; const v = e.target.value; renderBag(); $(`input[name=ship][value="${v}"]`, E.bag).focus(); return; }
    if (!e.target.matches('[data-size]')) return;
    const line = e.target.closest('[data-key]'), l = bagLine(line.dataset.key), sz = e.target.value;
    const key = `${l.pid}|${l.color}|${sz}`, other = bagLine(key);
    if (other && other !== l) {
      other.qty = Math.min(Math.min(MAX_QTY, stockOf(P(l.pid), l.color, sz)), other.qty + l.qty);
      S.bag.splice(S.bag.indexOf(l), 1);
      toast(`Merged with the size ${sz} already in your bag`);
    } else { l.size = sz; l.key = key; l.qty = Math.min(l.qty, stockOf(P(l.pid), l.color, sz)); }
    saveBag(); syncBadges(); renderBag();
    const s = $(`[data-key="${CSS.escape(key)}"] [data-size]`, E.bag); if (s) s.focus();
  });
  E.bag.addEventListener('close', () => { if (S.step === 'done') { S.step = 'bag'; S.order = null; } else if (S.step === 'checkout' && !S.bag.length) S.step = 'bag'; });

  // favourites
  E.favs.addEventListener('click', e => {
    const t = e.target;
    const link = t.closest('a[href^="#"]');
    if (link) { e.preventDefault(); E.favs.close(); go(link.getAttribute('href').slice(1)); return; }
    const line = t.closest('[data-key]');
    if (!line) return;
    const pid = line.dataset.key, f = S.favs.find(x => x.pid === pid);
    if (!f) return;
    if (t.closest('[data-frm]')) {
      const i = S.favs.indexOf(f);
      S.favs.splice(i, 1); store.set('favs', S.favs);
      keepFocus(E.favBody, () => syncFavs());
      toast(`Removed ${P(pid).name}`, { action: { label: 'Undo', fn: () => { S.favs.splice(Math.min(i, S.favs.length), 0, f); store.set('favs', S.favs); syncFavs(); } } });
      return;
    }
    if (t.closest('[data-fadd]')) {
      const sel = $('[data-fsize]', line), err = $('[data-ferr]', line);
      if (!sel.value) { err.textContent = 'Choose a size first.'; sel.setAttribute('aria-invalid', 'true'); sel.focus(); return; }
      if (addToBag(pid, f.color, sel.value)) { err.textContent = ''; sel.removeAttribute('aria-invalid'); }
    }
  });
  E.favs.addEventListener('change', e => {
    if (!e.target.matches('[data-fsize]')) return;
    const line = e.target.closest('[data-key]');
    e.target.removeAttribute('aria-invalid');
    $('[data-ferr]', line).textContent = '';
  });

  // size guide
  E.finder.addEventListener('submit', e => {
    e.preventDefault();
    const fm = E.finder.elements, m = {};
    let bad = null;
    ['bust', 'waist', 'hip'].forEach(k => {
      const raw = fm[k].value.trim().replace(',', '.');
      fm[k].removeAttribute('aria-invalid');
      if (!raw) return;
      const v = parseFloat(raw);
      if (!(v >= 50 && v <= 170)) { bad = bad || fm[k]; fm[k].setAttribute('aria-invalid', 'true'); return; }
      m[k] = Math.round(v);
    });
    if (bad) { E.finderErr.textContent = 'Enter measurements in centimetres, between 50 and 170.'; E.finderRes.hidden = true; bad.focus(); return; }
    if (!Object.keys(m).length) { E.finderErr.textContent = 'Enter at least one measurement.'; E.finderRes.hidden = true; fm.bust.focus(); return; }
    E.finderErr.textContent = '';
    S.measure = m; store.set('measure', m);
    const p = guideProduct();
    showFinder(recommend(m, p), p);
    if (S.pid) renderFitHint();
  });
  E.finderRes.addEventListener('click', e => {
    const b = e.target.closest('[data-pick]');
    if (!b) return;
    S.size[S.pid] = b.dataset.pick;
    E.sizeGuide.close();
    E.sizeMsg.classList.remove('err');
    syncBuy();
    toast(`Size ${b.dataset.pick} selected`);
  });

  // review form
  E.rform.addEventListener('submit', submitReview);
  E.rform.addEventListener('input', e => {
    const f = e.target;
    if (f.name === 'rating') $('#e-rating').textContent = '';
    if (f.getAttribute('aria-invalid') && f.value.trim().length >= (f.name === 'text' ? 20 : 1)) { f.removeAttribute('aria-invalid'); const d = f.getAttribute('aria-describedby'); if (d) $('#' + d).textContent = ''; }
  });

  // delivery dialog, built from the same facts as the product tab
  const delDlg = document.createElement('dialog');
  delDlg.className = 'modal'; delDlg.id = 'deliveryDlg';
  delDlg.setAttribute('aria-labelledby', 'dlTitle'); delDlg.setAttribute('closedby', 'any');
  delDlg.innerHTML = `<div class="modal-h"><h2 id="dlTitle">Delivery &amp; returns</h2><button class="ibtn" type="button" data-close aria-label="Close">${ico('close')}</button></div><div class="modal-b">${$('#p-delivery').innerHTML}</div>`;
  document.body.append(delDlg);

  // light dismiss where closedby is not supported yet
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    $$('dialog').forEach(d => {
      let downOutside = false;
      const outside = e => { const r = d.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
      d.addEventListener('pointerdown', e => { downOutside = e.target === d && outside(e); });
      d.addEventListener('click', e => { if (downOutside && e.target === d && outside(e)) d.close(); downOutside = false; });
    });
  }

  // keyboard shortcut and escape
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !$('dialog[open]')) {
      const t = e.target;
      if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      e.preventDefault();
      if (mqCompactHeader()) setSearching(true); else E.q.focus();
    } else if (e.key === 'Escape' && S.zoom && !$('dialog[open]') && !E.stage.contains(e.target)) setZoom(false);
  });

  // routing
  addEventListener('popstate', () => { S.fromList = !!(history.state && history.state.fromList); route(); });
  addEventListener('hashchange', route);
  mqWide.addEventListener('change', onLayoutChange);
  const orient = () => E.thumbs.setAttribute('aria-orientation', mqCompact.matches ? 'horizontal' : 'vertical');
  orient();
  mqCompact.addEventListener('change', () => { orient(); syncMbar(); });
  new IntersectionObserver(([en]) => { addVisible = en.isIntersecting; syncMbar(); }).observe(E.addBtn);
  new ResizeObserver(() => document.documentElement.style.setProperty('--hdr-h', E.hdr.offsetHeight + 'px')).observe(E.hdr);

  // other tabs: keep bag, favourites and reviews in step
  addEventListener('storage', e => {
    if (!e.key || !e.key.startsWith('maison.')) return;
    const k = e.key.slice(7);
    if (k === 'bag') { S.bag = store.get('bag', []); syncBadges(); if (E.bag.open) renderBag(); }
    else if (k === 'favs') { S.favs = store.get('favs', []); syncFavs(); }
    else if (k === 'reviews' || k === 'votes') { S.mine = store.get('reviews', {}); S.votes = store.get('votes', {}); if (S.pid) { renderReviews(); renderFit(); syncBuy(); } }
  });

  /* ---------- start ---------- */
  renderNav();
  renderFilters();
  renderGrid(false);
  syncBadges();
  E.sort.value = S.f.sort;
  const first = hashId();
  if (P(first)) { history.replaceState({ maison: 1 }, ''); openProduct(first, { animate: false, focus: false }); }
  else if (mqWide.matches) { S.pid = defaultProduct(); renderDetail(); E.main.dataset.view = 'detail'; M.PRODUCTS.forEach(syncCard); }
  else E.main.dataset.view = 'browse';
  syncMbar();
})();
