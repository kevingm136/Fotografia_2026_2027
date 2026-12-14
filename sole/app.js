import { PRODUCTS, REVIEWS, VIEWS, CATEGORIES, FAMILIES, SIZES, SIZE_GUIDE } from './data.js';

{
  /* ---------- Helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const money = (n) => '$' + n.toLocaleString('en-US');
  const src = (pid, cid, view, size) => `assets/shoes/${pid}/${cid}/${view}${size ? '-' + size : ''}.webp`;
  const byId = (id) => PRODUCTS.find((p) => p.id === id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer: fine)');
  const stacked = matchMedia('(max-width: 960px)');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const viewLabel = (v) => VIEWS.find((x) => x.id === v).label;

  const store = {
    get(k, d) { try { const v = localStorage.getItem('sole:' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('sole:' + k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
  };

  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    import('https://unpkg.com/@oddbird/popover-polyfill@0.7.3/dist/popover.min.js').catch(() => {});
  }

  /* ---------- Elements ---------- */
  const el = Object.fromEntries([
    'q', 'results', 'favsBtn', 'favCount', 'bagBtn', 'bagCount',
    'infoBody', 'pCat', 'pTag', 'pName', 'pSub', 'pPrice', 'ratingBtn', 'pStars', 'pRating', 'pCount', 'pDesc', 'pDesc2',
    'colorName', 'colors', 'sizes', 'sizeMsg', 'addBtn', 'addLabel', 'addPrice', 'favToggle', 'specs', 'guideRows',
    'viewer', 'stage', 'shoe', 'hotspots', 'lens', 'vName', 'vMeta', 'macroBtn', 'fsBtn', 'fsIcon', 'hint', 'hintText', 'angles',
    'detail', 'dTitle', 'dText', 'dClose',
    'tabs', 'resultCount', 'filterBtn', 'filterBadge', 'prevBtn', 'nextBtn', 'track', 'empty', 'emptyReset',
    'filters', 'filterForm', 'priceOut', 'maxPrice', 'familyChips', 'sizeChips', 'filterApply',
    'bag', 'bagLines', 'bagEmpty', 'bagFoot', 'subtotal', 'shipping', 'total', 'shipNote', 'checkoutBtn', 'checkoutMsg',
    'favs', 'favLines', 'favEmpty',
    'reviews', 'revTitle', 'revAvg', 'revStars', 'revCount', 'revBars', 'fitText', 'fitDot', 'revSort', 'revList',
    'toast', 'toastText', 'toastAction',
  ].map((id) => [id, document.getElementById(id)]));

  /* ---------- State ---------- */
  const validKey = (pid, cid) => !!byId(pid)?.colors.some((c) => c.id === cid);
  let favs = store.get('favs', []).filter((k) => typeof k === 'string' && validKey(...k.split('/')));
  let bag = store.get('bag', []).filter((l) => l && validKey(l.pid, l.cid) && SIZES.includes(l.size) && l.qty > 0);

  const hashId = location.hash.slice(1);
  const last = store.get('last', {});
  const start = byId(hashId) ? { pid: hashId } : validKey(last.pid, last.cid) ? last : { pid: 'aero' };

  const state = {
    pid: start.pid,
    cid: start.cid && validKey(start.pid, start.cid) ? start.cid : byId(start.pid).colors[0].id,
    view: 'side',
    size: null,
    cat: 'All',
    sort: 'featured',
    maxPrice: 200,
    families: new Set(),
    fsize: null,
    macro: false,
    zoom: null,
    hintSeen: store.get('hint', false),
  };
  const product = () => byId(state.pid);
  const color = () => product().colors.find((c) => c.id === state.cid);
  const soldOut = (p, cid, size) => (p.soldOut[cid] || []).includes(size);

  /* ---------- Image cache ---------- */
  const cache = new Map();
  function preload(url) {
    if (!cache.has(url)) {
      const im = new Image();
      im.decoding = 'async';
      im.src = url;
      cache.set(url, im.decode().catch(() => {}));
    }
    return Promise.race([cache.get(url), wait(1600)]);
  }
  const idle = (fn) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 400));
  function warmCurrent() {
    idle(() => VIEWS.forEach((v) => preload(src(state.pid, state.cid, v.id))));
  }

  /* ---------- Transitions ---------- */
  let vtToken = 0;
  async function transition(kind, update) {
    const canVT = document.startViewTransition && !reduced.matches && !document.fullscreenElement;
    if (!canVT) {
      await update();
      if (!reduced.matches) fallbackAnim(kind);
      return;
    }
    const token = ++vtToken;
    document.documentElement.dataset.vt = kind;
    const t = document.startViewTransition(update);
    try { await t.finished; } catch { /* skipped */ }
    if (token === vtToken) delete document.documentElement.dataset.vt;
  }
  function fallbackAnim(kind) {
    const cls = kind === 'next' ? 'in-next' : kind === 'prev' ? 'in-prev' : 'in-fade';
    el.shoe.classList.remove('in-next', 'in-prev', 'in-fade');
    void el.shoe.offsetWidth;
    el.shoe.classList.add(cls);
    if (kind === 'next' || kind === 'prev') {
      el.infoBody.classList.remove('in');
      void el.infoBody.offsetWidth;
      el.infoBody.classList.add('in');
    }
  }
  el.shoe.addEventListener('animationend', () => el.shoe.classList.remove('in-next', 'in-prev', 'in-fade'));
  el.infoBody.addEventListener('animationend', (e) => { if (e.target === el.infoBody) el.infoBody.classList.remove('in'); });

  /* ---------- Stars ---------- */
  const starRow = '<svg viewBox="0 0 100 20">' + [0, 1, 2, 3, 4].map((i) => `<use href="#i-star" x="${i * 20 + 1}" y="1" width="18" height="18"/>`).join('') + '</svg>';
  const stars = (node, rating) => { node.innerHTML = `${starRow}<span class="on" style="width:${(rating / 5) * 100}%">${starRow}</span>`; };

  /* ---------- Info card ---------- */
  function buildProduct() {
    const p = product();
    el.pCat.textContent = p.category;
    el.pTag.textContent = p.tag;
    el.pName.textContent = p.name;
    el.pSub.textContent = p.sub;
    el.pPrice.textContent = money(p.price);
    el.addPrice.textContent = money(p.price);
    stars(el.pStars, p.rating);
    el.pRating.textContent = p.rating.toFixed(1);
    el.pCount.textContent = `${p.count} reviews`;
    el.ratingBtn.setAttribute('aria-label', `Rated ${p.rating.toFixed(1)} out of 5 from ${p.count} reviews. Read reviews`);
    el.pDesc.textContent = p.desc;
    el.pDesc2.textContent = p.desc;
    el.colors.innerHTML = p.colors.map((c) => `
      <label class="swatch" title="${esc(c.name)}">
        <input type="radio" name="color" value="${c.id}" aria-label="${esc(c.name)}">
        <span><img src="${src(p.id, c.id, 'side', 'xs')}" alt="" width="200" height="94"></span>
      </label>`).join('');
    el.sizes.innerHTML = SIZES.map((s) => `
      <label class="size"><input type="radio" name="size" value="${s}"><span>${s}</span></label>`).join('');
    el.specs.innerHTML = p.specs.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    el.angles.innerHTML = VIEWS.map((v) => `
      <label class="angle" title="${v.label}">
        <input type="radio" name="view" value="${v.id}" aria-label="${v.label}">
        <span><img alt="" width="200" height="94"></span>
      </label>`).join('');
    el.vName.textContent = p.name;
    el.hotspots.innerHTML = p.hotspots.map((h, i) => `
      <button class="hotspot" type="button" data-i="${i}" aria-label="Detail: ${esc(h.title)}" tabindex="-1">
        <svg class="ico" aria-hidden="true"><use href="#i-plus"/></svg>
      </button>`).join('');
    el.hotspots.querySelectorAll('.hotspot').forEach((b) => { b.tabIndex = state.macro ? 0 : -1; });
  }

  function applyColor() {
    const p = product();
    const c = color();
    el.colorName.textContent = c.name;
    for (const input of el.colors.querySelectorAll('input')) input.checked = input.value === c.id;
    for (const input of el.sizes.querySelectorAll('input')) {
      const s = Number(input.value);
      const out = soldOut(p, c.id, s);
      input.disabled = out;
      input.setAttribute('aria-label', `US ${s}${out ? ', sold out' : ''}`);
    }
    if (state.size != null && soldOut(p, c.id, state.size)) {
      el.sizeMsg.textContent = `US ${state.size} is sold out in ${c.name}.`;
      state.size = null;
    }
    for (const input of el.sizes.querySelectorAll('input')) input.checked = Number(input.value) === state.size;
    for (const im of el.angles.querySelectorAll('img')) {
      const v = im.closest('label').querySelector('input').value;
      im.src = src(p.id, c.id, v, 'xs');
    }
    syncFav();
    updateCard();
  }

  function applyView() {
    const p = product();
    const c = color();
    const [w, h] = p.dims[state.view];
    el.shoe.width = w;
    el.shoe.height = h;
    el.shoe.src = src(p.id, c.id, state.view);
    el.shoe.alt = `${p.name} in ${c.name}, ${viewLabel(state.view).toLowerCase()} view`;
    el.vMeta.textContent = `${c.name} · ${viewLabel(state.view)}`;
    for (const input of el.angles.querySelectorAll('input')) input.checked = input.value === state.view;
    el.viewer.classList.toggle('has-spots', state.view === 'side');
    el.hotspots.hidden = state.view !== 'side';
    layoutHotspots();
  }

  /* ---------- Selection ---------- */
  function persist() {
    store.set('last', { pid: state.pid, cid: state.cid });
    try { history.replaceState(null, '', '#' + state.pid); } catch { /* sandboxed */ }
  }

  async function selectProduct(pid, opts = {}) {
    const p = byId(pid);
    if (!p) return;
    const cid = opts.color && p.colors.some((c) => c.id === opts.color) ? opts.color : pid === state.pid ? state.cid : p.colors[0].id;
    if (pid === state.pid) {
      if (cid !== state.cid) selectColor(cid);
      return;
    }
    const order = PRODUCTS.map((x) => x.id);
    const dir = order.indexOf(pid) > order.indexOf(state.pid) ? 'next' : 'prev';
    resetZoom(false);
    hideDetail();
    const vr = el.viewer.getBoundingClientRect();
    if (stacked.matches && vr.bottom < vr.height * 0.6) {
      window.scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' });
      await wait(reduced.matches ? 0 : 380);
    }
    await preload(src(pid, cid, state.view));
    await transition(dir, async () => {
      state.pid = pid;
      state.cid = cid;
      state.size = null;
      el.sizeMsg.textContent = '';
      el.sizeMsg.classList.remove('warn');
      buildProduct();
      applyColor();
      applyView();
      markActive();
      await el.shoe.decode().catch(() => {});
    });
    persist();
    revealCard();
    warmCurrent();
    if (opts.focus) el.pName.focus({ preventScroll: true });
  }

  async function selectColor(cid) {
    if (cid === state.cid) return;
    resetZoom(false);
    await preload(src(state.pid, cid, state.view));
    await transition('color', async () => {
      state.cid = cid;
      applyColor();
      applyView();
      await el.shoe.decode().catch(() => {});
    });
    persist();
    warmCurrent();
  }

  async function setView(view, animate = true) {
    if (view === state.view) return;
    resetZoom(false);
    hideDetail();
    if (!animate) {
      state.view = view;
      applyView();
    } else {
      await preload(src(state.pid, state.cid, view));
      await transition('angle', async () => {
        state.view = view;
        applyView();
        await el.shoe.decode().catch(() => {});
      });
    }
    seenHint();
  }
  const stepView = (d, animate) => {
    const i = VIEWS.findIndex((v) => v.id === state.view);
    setView(VIEWS[(i + d + VIEWS.length) % VIEWS.length].id, animate);
  };

  el.colors.addEventListener('change', (e) => selectColor(e.target.value));
  el.angles.addEventListener('change', (e) => setView(e.target.value));
  el.sizes.addEventListener('change', (e) => {
    state.size = Number(e.target.value);
    el.sizeMsg.classList.remove('warn');
    el.sizeMsg.textContent = 'In stock. Ships in 1 to 2 days.';
  });

  /* ---------- Viewer geometry ---------- */
  function contentRect() {
    const bw = el.shoe.clientWidth;
    const bh = el.shoe.clientHeight;
    const nw = el.shoe.naturalWidth || el.shoe.width;
    const nh = el.shoe.naturalHeight || el.shoe.height;
    const s = Math.min(bw / nw, bh / nh);
    const w = nw * s;
    const h = nh * s;
    return { x: el.shoe.offsetLeft + (bw - w) / 2, y: el.shoe.offsetTop + (bh - h) / 2, w, h, ox: (bw - w) / 2, oy: (bh - h) / 2, bw, bh };
  }
  function layoutHotspots() {
    if (state.view !== 'side') return;
    const r = contentRect();
    const p = product();
    el.hotspots.querySelectorAll('.hotspot').forEach((b) => {
      const h = p.hotspots[Number(b.dataset.i)];
      b.style.left = `${r.x + (h.x / 100) * r.w}px`;
      b.style.top = `${r.y + (h.y / 100) * r.h}px`;
    });
  }
  el.shoe.addEventListener('load', layoutHotspots);
  const stageObserver = new ResizeObserver(() => {
    layoutHotspots();
    if (state.zoom) resetZoom(false);
  });
  stageObserver.observe(el.stage);

  /* ---------- Zoom & macro ---------- */
  function clampZoom(z, tx, ty) {
    const r = contentRect();
    const fit = (t, o, size, box) => {
      if (size * z <= box) return (box - (2 * o + size) * z) / 2;
      return Math.min(-o * z, Math.max(box - (o + size) * z, t));
    };
    return { z, tx: fit(tx, r.ox, r.w, r.bw), ty: fit(ty, r.oy, r.h, r.bh) };
  }
  function applyZoom(animate) {
    el.viewer.classList.toggle('zooming', !!animate);
    const zm = state.zoom;
    el.shoe.style.transform = zm ? `translate(${zm.tx}px, ${zm.ty}px) scale(${zm.z})` : '';
    el.viewer.classList.toggle('zoomed', !!zm);
  }
  function zoomAt(px, py, z = 2.4) {
    const ix = px - el.shoe.offsetLeft;
    const iy = py - el.shoe.offsetTop;
    state.zoom = clampZoom(z, el.shoe.clientWidth / 2 - ix * z, el.shoe.clientHeight / 2 - iy * z);
    el.lens.hidden = true;
    applyZoom(true);
  }
  function resetZoom(animate = true) {
    if (!state.zoom) return;
    state.zoom = null;
    applyZoom(animate && !reduced.matches);
    hideDetail();
  }
  function showDetail(h) {
    el.dTitle.textContent = h.title;
    el.dText.textContent = h.text;
    el.detail.hidden = false;
  }
  function hideDetail() { el.detail.hidden = true; }
  el.dClose.addEventListener('click', () => resetZoom());

  function toggleMacro(force) {
    state.macro = typeof force === 'boolean' ? force : !state.macro;
    el.viewer.classList.toggle('macro', state.macro);
    el.macroBtn.setAttribute('aria-pressed', String(state.macro));
    el.hotspots.querySelectorAll('.hotspot').forEach((b) => { b.tabIndex = state.macro ? 0 : -1; });
    if (!state.macro) {
      resetZoom();
      el.lens.hidden = true;
    }
    updateHint();
  }
  el.macroBtn.addEventListener('click', () => toggleMacro());

  el.hotspots.addEventListener('click', (e) => {
    const b = e.target.closest('.hotspot');
    if (!b || !state.macro) return;
    const h = product().hotspots[Number(b.dataset.i)];
    zoomAt(b.offsetLeft, b.offsetTop, 2.6);
    showDetail(h);
  });

  function moveLens(e) {
    if (!state.macro || state.zoom || e.pointerType !== 'mouse') { el.lens.hidden = true; return; }
    const sr = el.stage.getBoundingClientRect();
    const px = e.clientX - sr.left;
    const py = e.clientY - sr.top;
    const r = contentRect();
    const inside = px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
    if (!inside || e.target.closest('.hotspot')) { el.lens.hidden = true; return; }
    const Z = 2.2;
    el.lens.hidden = false;
    el.lens.style.left = `${px}px`;
    el.lens.style.top = `${py}px`;
    el.lens.style.backgroundImage = `url("${el.shoe.currentSrc || el.shoe.src}")`;
    el.lens.style.backgroundSize = `${r.w * Z}px ${r.h * Z}px`;
    el.lens.style.backgroundPosition = `${100 - (px - r.x) * Z}px ${100 - (py - r.y) * Z}px`;
  }
  el.stage.addEventListener('pointerleave', () => { el.lens.hidden = true; });

  /* ---------- Drag to turn, pan, tap to zoom ---------- */
  let drag = null;
  el.stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('.hotspot')) return;
    drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, acc: 0, moved: false, id: e.pointerId };
    el.stage.setPointerCapture(e.pointerId);
  });
  el.stage.addEventListener('pointermove', (e) => {
    moveLens(e);
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
    if (!drag.moved) return;
    if (state.zoom) {
      el.viewer.classList.add('panning');
      state.zoom = clampZoom(state.zoom.z, state.zoom.tx + dx, state.zoom.ty + dy);
      applyZoom(false);
      return;
    }
    if (state.macro) return;
    el.stage.classList.add('dragging');
    drag.acc += dx;
    const step = Math.max(36, el.stage.clientWidth / 12);
    if (Math.abs(drag.acc) >= step) {
      stepView(drag.acc < 0 ? 1 : -1, false);
      drag.acc = 0;
    }
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const wasClick = !drag.moved && e.type === 'pointerup';
    drag = null;
    el.stage.classList.remove('dragging');
    el.viewer.classList.remove('panning');
    if (!wasClick) return;
    if (state.zoom) resetZoom();
    else if (state.macro) {
      const sr = el.stage.getBoundingClientRect();
      const px = e.clientX - sr.left;
      const py = e.clientY - sr.top;
      const r = contentRect();
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) zoomAt(px, py, 2.4);
    }
  };
  el.stage.addEventListener('pointerup', endDrag);
  el.stage.addEventListener('pointercancel', endDrag);
  el.stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      stepView(e.key === 'ArrowRight' ? 1 : -1, true);
    }
  });

  function seenHint() {
    if (!state.hintSeen) {
      state.hintSeen = true;
      store.set('hint', true);
    }
    updateHint();
  }
  function updateHint() {
    const text = state.macro ? (fine.matches ? 'Move to magnify, click to zoom' : 'Tap to zoom') : 'Drag to turn';
    el.hintText.textContent = text;
    el.hint.classList.toggle('gone', !state.macro && state.hintSeen);
  }

  /* ---------- Fullscreen ---------- */
  const isFull = () => !!document.fullscreenElement || el.viewer.classList.contains('is-max');
  function syncFull() {
    const on = isFull();
    el.fsBtn.setAttribute('aria-pressed', String(on));
    el.fsBtn.setAttribute('aria-label', on ? 'Exit fullscreen' : 'Fullscreen');
    el.fsIcon.setAttribute('href', on ? '#i-collapse' : '#i-expand');
    requestAnimationFrame(layoutHotspots);
  }
  async function toggleFull() {
    if (isFull()) return exitFull();
    if (el.viewer.requestFullscreen) {
      try {
        await el.viewer.requestFullscreen({ navigationUI: 'hide' });
        el.stage.focus({ preventScroll: true });
        return;
      } catch { /* refused: use the in-page fallback */ }
    }
    el.viewer.classList.add('is-max');
    el.stage.focus({ preventScroll: true });
    syncFull();
  }
  function exitFull() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    el.viewer.classList.remove('is-max');
    syncFull();
  }
  el.fsBtn.addEventListener('click', toggleFull);
  document.addEventListener('fullscreenchange', syncFull);

  /* ---------- Favourites ---------- */
  const favKey = () => `${state.pid}/${state.cid}`;
  function syncFav() {
    const on = favs.includes(favKey());
    el.favToggle.setAttribute('aria-pressed', String(on));
    el.favToggle.setAttribute('aria-label', on ? `Remove ${product().name} ${color().name} from favourites` : `Save ${product().name} ${color().name} to favourites`);
  }
  function setCount(node, n) {
    const changed = node.textContent !== String(n);
    node.textContent = n;
    node.hidden = n === 0;
    if (changed && n > 0 && !reduced.matches) {
      node.classList.remove('bump');
      void node.offsetWidth;
      node.classList.add('bump');
    }
  }
  function syncCounts() {
    setCount(el.favCount, favs.length);
    el.favsBtn.setAttribute('aria-label', `Favourites, ${favs.length} saved`);
    const items = bag.reduce((n, l) => n + l.qty, 0);
    setCount(el.bagCount, items);
    el.bagBtn.setAttribute('aria-label', `Bag, ${items} item${items === 1 ? '' : 's'}`);
  }
  el.favToggle.addEventListener('click', () => {
    const k = favKey();
    const on = favs.includes(k);
    favs = on ? favs.filter((x) => x !== k) : [k, ...favs];
    store.set('favs', favs);
    syncFav();
    syncCounts();
    el.favToggle.classList.remove('pop');
    void el.favToggle.offsetWidth;
    if (!on) el.favToggle.classList.add('pop');
    toast(on ? 'Removed from favourites' : `Saved ${product().name}, ${color().name}`);
  });

  function renderFavs() {
    el.favEmpty.hidden = favs.length > 0;
    el.favLines.hidden = favs.length === 0;
    el.favLines.innerHTML = favs.map((k) => {
      const [pid, cid] = k.split('/');
      const p = byId(pid);
      const c = p.colors.find((x) => x.id === cid);
      return `<li class="line">
        <button class="l-img" type="button" data-view="${k}" aria-label="View ${esc(p.name)} in ${esc(c.name)}"><img src="${src(pid, cid, 'side', 'xs')}" alt="" width="200" height="94"></button>
        <div><b>${esc(p.name)}</b><span class="small">${esc(c.name)} · ${esc(p.category)}</span><br><span class="num">${money(p.price)}</span></div>
        <div class="l-side">
          <button class="pill" type="button" data-view="${k}">View</button>
          <button class="remove" type="button" data-unfav="${k}">Remove</button>
        </div>
      </li>`;
    }).join('');
  }
  el.favLines.addEventListener('click', (e) => {
    const view = e.target.closest('[data-view]');
    const rem = e.target.closest('[data-unfav]');
    if (view) {
      const [pid, cid] = view.dataset.view.split('/');
      el.favs.close();
      selectProduct(pid, { color: cid, focus: true });
    } else if (rem) {
      favs = favs.filter((x) => x !== rem.dataset.unfav);
      store.set('favs', favs);
      renderFavs();
      syncFav();
      syncCounts();
      if (!favs.length) el.favs.querySelector('.sheet-empty button').focus();
    }
  });
  el.favsBtn.addEventListener('click', () => { renderFavs(); el.favs.showModal(); });

  /* ---------- Bag ---------- */
  function saveBag() { store.set('bag', bag); syncCounts(); }
  el.addBtn.addEventListener('click', () => {
    if (state.size == null) {
      el.sizeMsg.textContent = 'Choose a size first.';
      el.sizeMsg.classList.add('warn');
      el.sizes.classList.remove('shake');
      void el.sizes.offsetWidth;
      el.sizes.classList.add('shake');
      el.sizes.querySelector('input:not(:disabled)')?.focus();
      return;
    }
    const line = bag.find((l) => l.pid === state.pid && l.cid === state.cid && l.size === state.size);
    if (line) line.qty = Math.min(9, line.qty + 1);
    else bag.unshift({ pid: state.pid, cid: state.cid, size: state.size, qty: 1 });
    saveBag();
    el.addBtn.classList.add('done');
    el.addLabel.textContent = 'Added to bag';
    clearTimeout(el.addBtn._t);
    el.addBtn._t = setTimeout(() => { el.addBtn.classList.remove('done'); el.addLabel.textContent = 'Add to bag'; }, 1800);
    toast(`${product().name}, ${color().name}, US ${state.size} added`, true);
  });
  el.sizes.addEventListener('animationend', () => el.sizes.classList.remove('shake'));

  function renderBag() {
    const items = bag.length;
    el.bagEmpty.hidden = items > 0;
    el.bagLines.hidden = items === 0;
    el.bagFoot.hidden = items === 0;
    el.checkoutMsg.textContent = '';
    el.bagLines.innerHTML = bag.map((l, i) => {
      const p = byId(l.pid);
      const c = p.colors.find((x) => x.id === l.cid);
      return `<li class="line">
        <button class="l-img" type="button" data-open="${i}" aria-label="View ${esc(p.name)} in ${esc(c.name)}"><img src="${src(l.pid, l.cid, 'side', 'xs')}" alt="" width="200" height="94"></button>
        <div><b>${esc(p.name)}</b><span class="small">${esc(c.name)} · US ${l.size}</span><br><span class="num">${money(p.price * l.qty)}</span></div>
        <div class="l-side">
          <div class="stepper" role="group" aria-label="Quantity for ${esc(p.name)}">
            <button type="button" data-dec="${i}" aria-label="Decrease quantity"${l.qty <= 1 ? ' disabled' : ''}><svg class="ico" aria-hidden="true"><use href="#i-minus"/></svg></button>
            <span aria-live="polite">${l.qty}</span>
            <button type="button" data-inc="${i}" aria-label="Increase quantity"${l.qty >= 9 ? ' disabled' : ''}><svg class="ico" aria-hidden="true"><use href="#i-plus"/></svg></button>
          </div>
          <button class="remove" type="button" data-rm="${i}">Remove</button>
        </div>
      </li>`;
    }).join('');
    const sub = bag.reduce((n, l) => n + byId(l.pid).price * l.qty, 0);
    const ship = sub >= 150 || sub === 0 ? 0 : 8;
    el.subtotal.textContent = money(sub);
    el.shipping.textContent = ship ? money(ship) : 'Free';
    el.total.textContent = money(sub + ship);
    el.shipNote.textContent = ship ? `Add ${money(150 - sub)} more for free delivery.` : 'Free delivery included.';
  }
  el.bagLines.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const { dec, inc, rm, open } = b.dataset;
    if (open != null) {
      const l = bag[Number(open)];
      el.bag.close();
      selectProduct(l.pid, { color: l.cid, focus: true });
      return;
    }
    if (dec != null) bag[Number(dec)].qty = Math.max(1, bag[Number(dec)].qty - 1);
    if (inc != null) bag[Number(inc)].qty = Math.min(9, bag[Number(inc)].qty + 1);
    if (rm != null) bag.splice(Number(rm), 1);
    saveBag();
    const sel = b.dataset.dec != null ? `[data-dec="${dec}"]` : b.dataset.inc != null ? `[data-inc="${inc}"]` : null;
    renderBag();
    const again = sel && el.bagLines.querySelector(sel);
    if (again && !again.disabled) again.focus();
    else if (!bag.length) el.bag.querySelector('.sheet-empty button').focus();
    else el.bagLines.querySelector('button')?.focus();
  });
  el.checkoutBtn.addEventListener('click', () => {
    el.checkoutMsg.textContent = 'This is a demo store, so checkout is turned off. Your bag stays saved on this device.';
  });
  const openBag = () => { renderBag(); el.bag.showModal(); };
  el.bagBtn.addEventListener('click', openBag);

  /* ---------- Reviews ---------- */
  const fmtDate = (d) => { const [y, m, day] = d.split('-').map(Number); return new Date(y, m - 1, day).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };
  function distribution(r) {
    const hi = [0.84, 0.12, 0.02, 0.01, 0.01];
    const lo = [0.62, 0.24, 0.08, 0.03, 0.03];
    const t = Math.max(0, Math.min(1, (r - 4.4) / 0.4));
    return hi.map((h, i) => lo[i] + (h - lo[i]) * t);
  }
  function renderReviews() {
    const p = product();
    el.revTitle.textContent = `${p.name} reviews`;
    el.revAvg.textContent = p.rating.toFixed(1);
    stars(el.revStars, p.rating);
    el.revCount.textContent = `${p.count} reviews`;
    el.revBars.innerHTML = distribution(p.rating).map((s, i) => `
      <li><span>${5 - i}</span><span class="bar"><span style="width:${(s * 100).toFixed(1)}%"></span></span><span>${Math.round(s * p.count)}</span></li>`).join('');
    el.revBars.setAttribute('aria-label', 'Rating breakdown');
    el.fitText.textContent = p.fit < 0.42 ? 'Runs slightly small' : p.fit > 0.58 ? 'Runs slightly large' : 'True to size';
    el.fitDot.style.left = `${p.fit * 100}%`;
    renderReviewList();
  }
  function renderReviewList() {
    const list = [...(REVIEWS[state.pid] || [])];
    const by = el.revSort.value;
    list.sort((a, b) => (by === 'high' ? b.rating - a.rating : by === 'low' ? a.rating - b.rating : 0) || b.date.localeCompare(a.date));
    el.revList.innerHTML = list.map((r) => `
      <li>
        <div class="rev-head"><span class="stars" role="img" aria-label="${r.rating} out of 5">${starRow}<span class="on" style="width:${r.rating * 20}%">${starRow}</span></span><span>${fmtDate(r.date)}</span></div>
        <b>${esc(r.title)}</b>
        <p>${esc(r.text)}</p>
        <p class="small muted">${esc(r.name)} · Bought US ${r.size}</p>
      </li>`).join('');
  }
  el.revSort.addEventListener('change', renderReviewList);
  el.ratingBtn.addEventListener('click', () => { renderReviews(); el.reviews.showModal(); });

  /* light dismiss where closedby is missing */
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, d) => { const r = d.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
    for (const d of document.querySelectorAll('dialog[closedby="any"]')) {
      let down = false;
      d.addEventListener('pointerdown', (e) => { down = outside(e, d); });
      d.addEventListener('pointerup', (e) => { if (down && outside(e, d)) d.close(); });
    }
  }

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(text, withBag = false) {
    el.toastText.textContent = text;
    el.toastAction.hidden = !withBag;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 3200);
  }
  el.toastAction.addEventListener('click', () => { el.toast.classList.remove('show'); openBag(); });
  el.toast.addEventListener('pointerenter', () => clearTimeout(toastTimer));
  el.toast.addEventListener('pointerleave', () => { toastTimer = setTimeout(() => el.toast.classList.remove('show'), 1600); });

  /* ---------- Collection rail ---------- */
  function matches(p) {
    if (state.cat !== 'All' && p.category !== state.cat) return false;
    if (p.price > state.maxPrice) return false;
    if (state.families.size && !p.colors.some((c) => state.families.has(c.family))) return false;
    if (state.fsize != null && !p.colors.some((c) => !soldOut(p, c.id, state.fsize))) return false;
    return true;
  }
  function filtered() {
    const list = PRODUCTS.filter(matches);
    if (state.sort === 'low') list.sort((a, b) => a.price - b.price);
    if (state.sort === 'high') list.sort((a, b) => b.price - a.price);
    if (state.sort === 'rating') list.sort((a, b) => b.rating - a.rating || b.count - a.count);
    return list;
  }
  function cardColor(p) {
    if (state.families.size) {
      const c = p.colors.find((x) => state.families.has(x.family));
      if (c) return c.id;
    }
    return p.id === state.pid ? state.cid : p.colors[0].id;
  }
  function renderRail() {
    const list = filtered();
    el.track.innerHTML = list.map((p) => `
      <li><button class="card" type="button" data-id="${p.id}" aria-current="${p.id === state.pid}">
        <span class="c-img"><img src="${src(p.id, cardColor(p), 'side', 'sm')}" alt="" width="640" height="300"></span>
        <span class="c-row"><span class="c-name">${esc(p.name)}</span><span class="c-price">${money(p.price)}</span></span>
        <span class="c-meta"><span>${esc(p.category)}</span><span class="dots" aria-label="${p.colors.length} colours">${p.colors.map((c) => `<i style="background:${c.swatch}"></i>`).join('')}</span></span>
      </button></li>`).join('');
    const n = list.length;
    el.resultCount.textContent = `${n} model${n === 1 ? '' : 's'}`;
    el.filterApply.textContent = `Show ${n} model${n === 1 ? '' : 's'}`;
    el.empty.hidden = n > 0;
    el.track.hidden = n === 0;
    const active = (state.maxPrice < 200 ? 1 : 0) + state.families.size + (state.fsize != null ? 1 : 0) + (state.sort !== 'featured' ? 1 : 0);
    el.filterBadge.hidden = active === 0;
    el.filterBadge.textContent = active;
    el.filterBtn.setAttribute('aria-label', active ? `Filter, ${active} active` : 'Filter');
    el.track.scrollLeft = 0;
    requestAnimationFrame(railNav);
  }
  function markActive() {
    el.track.querySelectorAll('.card').forEach((b) => b.setAttribute('aria-current', String(b.dataset.id === state.pid)));
    updateCard();
  }
  function updateCard() {
    const b = el.track.querySelector(`.card[data-id="${state.pid}"]`);
    if (b && !state.families.size) b.querySelector('img').src = src(state.pid, state.cid, 'side', 'sm');
  }
  function revealCard() {
    const b = el.track.querySelector('.card[aria-current="true"]');
    if (!b) return;
    const tr = el.track.getBoundingClientRect();
    const r = b.getBoundingClientRect();
    const behavior = reduced.matches ? 'auto' : 'smooth';
    if (r.left < tr.left) el.track.scrollBy({ left: r.left - tr.left - 2, behavior });
    else if (r.right > tr.right) el.track.scrollBy({ left: r.right - tr.right + 2, behavior });
  }
  function railNav() {
    const max = el.track.scrollWidth - el.track.clientWidth - 2;
    const scrollable = max > 0 && !el.track.hidden;
    el.prevBtn.hidden = !scrollable;
    el.nextBtn.hidden = !scrollable;
    el.prevBtn.disabled = el.track.scrollLeft <= 2;
    el.nextBtn.disabled = el.track.scrollLeft >= max;
    if (document.activeElement === el.prevBtn && el.prevBtn.disabled) el.nextBtn.focus();
    if (document.activeElement === el.nextBtn && el.nextBtn.disabled) el.prevBtn.focus();
  }
  let railTick = 0;
  el.track.addEventListener('scroll', () => { cancelAnimationFrame(railTick); railTick = requestAnimationFrame(railNav); }, { passive: true });
  const railObserver = new ResizeObserver(railNav);
  railObserver.observe(el.track);
  const scrollRail = (d) => {
    const card = el.track.querySelector('li');
    if (!card) return;
    el.track.scrollBy({ left: d * (card.offsetWidth + 8), behavior: reduced.matches ? 'auto' : 'smooth' });
  };
  el.prevBtn.addEventListener('click', () => scrollRail(-1));
  el.nextBtn.addEventListener('click', () => scrollRail(1));
  el.track.addEventListener('click', (e) => {
    const b = e.target.closest('.card');
    if (b) selectProduct(b.dataset.id, { color: state.families.size ? cardColor(byId(b.dataset.id)) : undefined });
  });

  /* Tabs */
  el.tabs.innerHTML = CATEGORIES.map((c) => `<button class="tab" type="button" role="tab" id="tab-${c}" aria-controls="track" aria-selected="${c === state.cat}" tabindex="${c === state.cat ? 0 : -1}">${c}</button>`).join('');
  function setCat(cat, focus) {
    state.cat = cat;
    el.tabs.querySelectorAll('.tab').forEach((t) => {
      const on = t.textContent === cat;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    el.track.setAttribute('aria-labelledby', `tab-${cat}`);
    renderRail();
  }
  el.tabs.addEventListener('click', (e) => { const t = e.target.closest('.tab'); if (t) setCat(t.textContent); });
  el.tabs.addEventListener('keydown', (e) => {
    const i = CATEGORIES.indexOf(state.cat);
    const n = CATEGORIES.length;
    const map = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 };
    if (e.key in map) { e.preventDefault(); setCat(CATEGORIES[map[e.key]], true); }
  });

  /* Filters */
  el.familyChips.innerHTML = FAMILIES.map((f) => `<label class="chip"><input type="checkbox" name="family" value="${f.id}"><span><i style="background:${f.swatch}"></i>${f.label}</span></label>`).join('');
  el.sizeChips.innerHTML = `<label class="chip size-chip"><input type="radio" name="fsize" value="" checked><span>Any</span></label>` +
    SIZES.map((s) => `<label class="chip size-chip"><input type="radio" name="fsize" value="${s}"><span>${s}</span></label>`).join('');
  function readFilters() {
    const f = new FormData(el.filterForm);
    state.sort = f.get('sort') || 'featured';
    state.maxPrice = Number(f.get('maxPrice'));
    state.families = new Set(f.getAll('family'));
    state.fsize = f.get('fsize') ? Number(f.get('fsize')) : null;
    el.priceOut.textContent = state.maxPrice >= 200 ? 'Any price' : `Up to ${money(state.maxPrice)}`;
    renderRail();
  }
  el.filterForm.addEventListener('input', readFilters);
  el.filterForm.addEventListener('reset', () => setTimeout(readFilters));
  el.filterForm.addEventListener('submit', (e) => e.preventDefault());
  el.emptyReset.addEventListener('click', () => { el.filterForm.reset(); setCat('All'); });

  /* ---------- Search ---------- */
  let hits = [];
  let active = -1;
  function search(text) {
    const tokens = text.toLowerCase().split(/\s+/).filter(Boolean);
    const out = [];
    for (const p of PRODUCTS) {
      const hay = [p.name, p.sub, p.category, p.tag, ...p.colors.map((c) => `${c.name} ${c.family}`)].join(' ').toLowerCase();
      if (!tokens.every((t) => hay.includes(t))) continue;
      const c = p.colors.find((x) => tokens.some((t) => `${x.name} ${x.family}`.toLowerCase().includes(t))) || p.colors[0];
      out.push({ p, c });
    }
    return out;
  }
  function openResults() {
    hits = search(el.q.value);
    active = hits.length && el.q.value.trim() ? 0 : -1;
    el.results.innerHTML = hits.length
      ? hits.map(({ p, c }, i) => `
        <li role="option" id="opt-${i}" data-i="${i}" aria-selected="${i === active}">
          <img src="${src(p.id, c.id, 'side', 'xs')}" alt="" width="200" height="94">
          <span><b>${esc(p.name)}</b><span class="small muted">${esc(p.category)} · ${esc(c.name)}</span></span>
          <span class="num">${money(p.price)}</span>
        </li>`).join('')
      : `<li class="none" role="option" aria-disabled="true">No sneakers match “${esc(el.q.value.trim())}”.</li>`;
    el.results.hidden = false;
    el.q.setAttribute('aria-expanded', 'true');
    syncActive();
  }
  function closeResults() {
    el.results.hidden = true;
    el.q.setAttribute('aria-expanded', 'false');
    el.q.removeAttribute('aria-activedescendant');
    active = -1;
  }
  function syncActive() {
    el.results.querySelectorAll('[role="option"][data-i]').forEach((o) => o.setAttribute('aria-selected', String(Number(o.dataset.i) === active)));
    if (active >= 0) {
      el.q.setAttribute('aria-activedescendant', `opt-${active}`);
      document.getElementById(`opt-${active}`)?.scrollIntoView({ block: 'nearest' });
    } else el.q.removeAttribute('aria-activedescendant');
  }
  function choose(i) {
    const hit = hits[i];
    if (!hit) return;
    closeResults();
    el.q.value = '';
    selectProduct(hit.p.id, { color: hit.c.id, focus: true });
    if (hit.p.id === state.pid) el.pName.focus({ preventScroll: true });
  }
  el.q.addEventListener('focus', openResults);
  el.q.addEventListener('input', openResults);
  el.q.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (el.results.hidden) openResults();
      if (!hits.length) return;
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
      syncActive();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(active >= 0 ? active : 0);
    } else if (e.key === 'Escape') {
      if (!el.results.hidden) { e.stopPropagation(); closeResults(); } else el.q.value = '';
    } else if (e.key === 'Tab') closeResults();
  });
  el.results.addEventListener('pointerdown', (e) => e.preventDefault());
  el.results.addEventListener('click', (e) => { const o = e.target.closest('[data-i]'); if (o) choose(Number(o.dataset.i)); });
  el.q.addEventListener('blur', () => setTimeout(closeResults, 120));

  /* ---------- Global keys & hash ---------- */
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); el.q.focus(); return; }
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (document.querySelector('dialog:modal')) return;
    const t = e.target;
    const typing = t.matches('input:not([type="radio"]):not([type="checkbox"]):not([type="range"]), select, textarea');
    if (typing) return;
    if (e.key === '/') { e.preventDefault(); el.q.focus(); }
    else if (e.key === 'f' || e.key === 'F') toggleFull();
    else if (e.key === 'm' || e.key === 'M') toggleMacro();
    else if (e.key === 'Escape') {
      if (state.zoom) resetZoom();
      else if (el.viewer.classList.contains('is-max')) exitFull();
      else if (state.macro) toggleMacro(false);
    }
  });
  addEventListener('hashchange', () => {
    const id = location.hash.slice(1);
    if (byId(id) && id !== state.pid) selectProduct(id);
  });
  addEventListener('storage', (e) => {
    if (e.key === 'sole:favs') { favs = store.get('favs', []).filter((k) => validKey(...k.split('/'))); syncFav(); syncCounts(); }
    if (e.key === 'sole:bag') { bag = store.get('bag', []).filter((l) => l && validKey(l.pid, l.cid)); syncCounts(); }
  });

  /* ---------- Boot ---------- */
  el.guideRows.innerHTML = SIZE_GUIDE.map((r) => `<tr>${r.map((v) => `<td>${v}</td>`).join('')}</tr>`).join('');
  buildProduct();
  applyColor();
  applyView();
  renderRail();
  syncCounts();
  updateHint();
  persist();
  revealCard();
  warmCurrent();
  idle(() => PRODUCTS.forEach((p) => preload(src(p.id, p.colors[0].id, 'side'))));
}
