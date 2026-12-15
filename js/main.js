/* رَاد | RAD: حكاية التمرير والتبديلات. بدون مكتبات. */
(() => {
  'use strict';
  const root = document.documentElement;
  const D = JSON.parse(document.getElementById('site-data').textContent);
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const lerp = (a, b, t) => a + (b - a) * t;
  const eS = (t) => (1 - Math.cos(Math.PI * t)) / 2; // جيبي ناعم، أقصى سرعة 1.57
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = root.classList.contains('motion');

  /* ---------- اللغة ---------- */
  let lang = root.lang === 'en' ? 'en' : 'ar';
  let onLang = null;
  let onMapLang = null;
  const langBtn = $('[data-lang-toggle]');
  function applyLang(l, persist) {
    lang = l;
    root.lang = l;
    root.dir = l === 'ar' ? 'rtl' : 'ltr';
    for (const el of $$('[data-t]')) {
      const v = D.t[el.dataset.t];
      if (v) el.textContent = v[l];
    }
    for (const el of $$('[data-t-attr]')) {
      for (const pair of el.dataset.tAttr.split(';')) {
        const [attr, key] = pair.split(':');
        if (D.t[key]) el.setAttribute(attr, D.t[key][l]);
      }
    }
    document.title = D.t['meta.title'][l];
    const md = $('meta[name=description]');
    if (md) md.content = D.t['meta.description'][l];
    langBtn.setAttribute('lang', l === 'ar' ? 'en' : 'ar');
    if (persist) {
      try { localStorage.setItem('rad-lang', l); } catch (e) { /* خاص */ }
      const u = new URL(location.href);
      if (l === 'en') u.searchParams.set('lang', 'en'); else u.searchParams.delete('lang');
      history.replaceState(history.state, '', u);
    }
    if (onLang) onLang();
    if (onMapLang) onMapLang();
  }
  if (lang === 'en') applyLang('en', false);
  langBtn.addEventListener('click', () => applyLang(lang === 'ar' ? 'en' : 'ar', true));

  /* ---------- الفروع ---------- */
  for (const a of $$('[data-visit]')) {
    a.addEventListener('click', () => {
      const r = document.getElementById('br-' + a.dataset.visit);
      if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
    });
  }

  /* ---------- أمثلة الكوب ---------- */
  const EXS = D.examples;
  const N = EXS.length;
  // حدود الجسم داخل كل صورة (يسار، أعلى، يمين، أسفل) كنسبة، مقاسة من قناة الشفافية
  const BBOX = { daily: [0.205, 0.138, 0.793, 0.863], espresso: [0.153, 0.048, 0.827, 0.971], dessert: [0.114, 0.036, 0.874, 0.975] };
  const heroObj = $('#hero-obj');
  const heroImgs = $$('.hero-img');
  const cards = $$('.card');
  const picks = $$('.card-pick');
  const dots = $$('.dot');
  const labelSpan = $('.pick-label span');
  const cardsWrap = $('.cards');
  let sel = 0;
  function footFor(ex) {
    const a = ex.w / ex.h, b = BBOX[ex.id];
    let rw, rh, oy;
    if (a <= 1) { rh = 1; rw = a; oy = 0; } else { rw = 1; rh = 1 / a; oy = 1 - rh; }
    return { foot: oy + b[3] * rh - 0.006, wid: (b[2] - b[0]) * rw * 0.84 };
  }
  function select(i, focusEl) {
    sel = (i + N) % N;
    const ex = EXS[sel];
    heroImgs.forEach((img) => img.classList.toggle('on', img.dataset.ex === ex.id));
    picks.forEach((b, j) => b.setAttribute('aria-pressed', String(j === sel)));
    dots.forEach((b, j) => b.setAttribute('aria-pressed', String(j === sel)));
    labelSpan.dataset.t = `ex.${ex.id}.label`;
    labelSpan.textContent = D.t[labelSpan.dataset.t][lang];
    const f = footFor(ex);
    heroObj.style.setProperty('--foot', f.foot.toFixed(4));
    heroObj.style.setProperty('--cwid', f.wid.toFixed(4));
    if (focusEl === 'card') picks[sel].focus({ preventScroll: true });
    if (focusEl === 'dot') dots[sel].focus({ preventScroll: true });
    if (cardsWrap.scrollWidth > cardsWrap.clientWidth + 4) {
      const c = cards[sel];
      const target = c.offsetLeft - (cardsWrap.clientWidth - c.offsetWidth) / 2;
      // scrollLeft في RTL سالب في المتصفحات الحديثة
      const rtlNeg = getComputedStyle(cardsWrap).direction === 'rtl';
      const max = cardsWrap.scrollWidth - cardsWrap.clientWidth;
      const left = rtlNeg ? -(max - clamp(target, 0, max)) : clamp(target, 0, max);
      cardsWrap.scrollTo({ left, behavior: reduce.matches ? 'auto' : 'smooth' });
    }
  }
  picks.forEach((b, j) => b.addEventListener('click', () => select(j)));
  dots.forEach((b, j) => b.addEventListener('click', () => select(j)));
  $('.pk-prev').addEventListener('click', () => select(sel - 1));
  $('.pk-next').addEventListener('click', () => select(sel + 1));
  function keyNav(e, kind) {
    const rtl = root.dir === 'rtl';
    let d = 0;
    if (e.key === 'ArrowLeft') d = rtl ? 1 : -1;
    else if (e.key === 'ArrowRight') d = rtl ? -1 : 1;
    else if (e.key === 'Home') d = -sel;
    else if (e.key === 'End') d = N - 1 - sel;
    else return;
    e.preventDefault();
    select(sel + d, kind);
  }
  cardsWrap.addEventListener('keydown', (e) => { if (e.target.classList.contains('card-pick')) keyNav(e, 'card'); });
  $('.dots').addEventListener('keydown', (e) => keyNav(e, 'dot'));
  // سحب باللمس أو بالمؤشر على الكوب
  let sx = null, sy = 0;
  heroObj.style.touchAction = 'pan-y';
  heroObj.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
  heroObj.addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      let d = dx < 0 ? 1 : -1;
      if (root.dir === 'rtl') d = -d;
      select(sel + d);
    }
  });
  heroObj.addEventListener('pointercancel', () => { sx = null; });
  heroImgs.forEach((i) => { i.draggable = false; });
  select(0);

  /* ---------- خريطة الفرعين: Leaflet يُحمَّل فقط عند الاقتراب من القسم ---------- */
  (() => {
    const box = $('#branch-map');
    if (!box) return;
    const tabs = $$('[data-map-focus]');
    const BR = D.branches.filter((b) => Array.isArray(b.geo));
    const LEAF = 'https://unpkg.com/leaflet@1.9.4/dist/';
    let map = null, LF = null, markers = {}, focus = 'all';
    const tx = (k) => (D.t[k] ? D.t[k][lang] : '');
    const escH = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const fail = () => { box.innerHTML = '<p class="map-msg" data-t="map.fail">' + escH(tx('map.fail')) + '</p>'; };
    function popup(b) {
      const hours = Array.from({ length: b.hours }, (_, i) => '<span>' + escH(tx('br.' + b.id + '.hours.' + i)) + '</span>').join('');
      return '<div class="pop" dir="' + (lang === 'ar' ? 'rtl' : 'ltr') + '"><strong>' + escH(tx('br.' + b.id + '.name')) + '</strong>'
        + '<em>' + escH(tx('br.' + b.id + '.city')) + '</em>' + hours
        + '<a href="' + escH(b.maps) + '" target="_blank" rel="noopener noreferrer">' + escH(tx('visit.maps')) + ' ↗</a></div>';
    }
    function icon(b) {
      return LF.divIcon({ className: 'rad-pin', html: '<span class="dot"></span><span class="tag">' + escH(tx('br.' + b.id + '.name')) + '</span>', iconSize: [0, 0], iconAnchor: [0, 0] });
    }
    function show(id, animate) {
      focus = id;
      tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.mapFocus === id)));
      if (!map) return;
      map.closePopup();
      if (id === 'all') {
        map.flyToBounds(LF.latLngBounds(BR.map((b) => b.geo)), { padding: [56, 56], duration: animate ? 0.9 : 0, animate });
      } else {
        const b = BR.find((x) => x.id === id);
        map.flyTo(b.geo, 14, { duration: animate ? 1.1 : 0, animate });
        map.once('moveend', () => markers[id] && markers[id].openPopup());
      }
    }
    function build() {
      LF = window.L;
      box.textContent = '';
      const touch = matchMedia('(pointer:coarse)').matches;
      map = LF.map(box, { scrollWheelZoom: false, dragging: !touch, tap: false, zoomSnap: 0.25, attributionControl: true });
      map.attributionControl.setPrefix(false);
      LF.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>' }).addTo(map);
      for (const b of BR) {
        markers[b.id] = LF.marker(b.geo, { icon: icon(b), keyboard: true, title: tx('br.' + b.id + '.name') }).addTo(map).bindPopup(popup(b), { closeButton: true, autoPanPadding: [24, 24] });
        markers[b.id].on('click', () => tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.mapFocus === b.id))));
      }
      show(focus, false);
      new ResizeObserver(() => map.invalidateSize()).observe(box);
    }
    onMapLang = () => {
      if (!map) return;
      for (const b of BR) { markers[b.id].setIcon(icon(b)); markers[b.id].setPopupContent(popup(b)); }
    };
    tabs.forEach((t) => t.addEventListener('click', () => show(t.dataset.mapFocus, !reduce.matches)));
    function load() {
      if (window.L && window.L.map) return build();
      const css = document.createElement('link');
      css.rel = 'stylesheet'; css.href = LEAF + 'leaflet.css';
      css.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='; css.crossOrigin = '';
      document.head.appendChild(css);
      const js = document.createElement('script');
      js.src = LEAF + 'leaflet.js';
      js.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo='; js.crossOrigin = '';
      js.onload = () => { try { build(); } catch (e) { fail(); } };
      js.onerror = fail;
      document.head.appendChild(js);
    }
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { io.disconnect(); load(); }
    }, { rootMargin: '600px 0px' });
    io.observe(box);
  })();

  if (!motion) {
    reduce.addEventListener?.('change', () => location.reload());
    return;
  }
  reduce.addEventListener?.('change', () => location.reload());

  /* ---------- تمرير ناعم لعجلة الفأرة ----------
     العجلة تقفز 100px لكل نقرة، فنحوّلها إلى انزلاق متصل. اللمس والكيبورد وشريط التمرير تبقى أصلية. */
  let wheelAt = -1e9;
  (() => {
    const root = document.scrollingElement || document.documentElement;
    let target = 0, cur = 0, active = false, last = 0;
    const maxY = () => root.scrollHeight - innerHeight;
    const ownScroll = (el) => {
      for (; el && el !== document.body && el !== root; el = el.parentElement) {
        if (el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowY)) return true;
      }
      return false;
    };
    function tick(now) {
      if (!active) return;
      // تمرير من مصدر آخر (شريط التمرير، الكيبورد، رابط): نتوقف ونتركه
      if (Math.abs(window.scrollY - cur) > 4) { active = false; return; }
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      cur += (target - cur) * (1 - Math.exp(-dt / 0.1));
      if (Math.abs(target - cur) < 0.4) { cur = target; active = false; }
      window.scrollTo(0, cur);
      if (active) requestAnimationFrame(tick);
    }
    window.addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (ownScroll(e.target)) return;
      const k = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1;
      e.preventDefault();
      wheelAt = performance.now();
      if (!active) { cur = target = window.scrollY; last = 0; }
      target = clamp(target + e.deltaY * k, 0, maxY());
      if (!active) { active = true; requestAnimationFrame(tick); }
    }, { passive: false });
  })();

  /* ---------- المسرح ---------- */
  const story = $('#story');
  const stage = $('#stage');
  const header = $('.site-header');
  const grinderEl = $('.grinder');
  const grinderImg = $('.grinder img');
  const dial = $('.dial');
  const halves = $('.halves');
  const beansWrap = $('.beans');
  const brewer = $('.brewer');
  const kettle = $('.kettle');
  const canvas = $('.grounds');
  const ctx = canvas.getContext('2d');
  const svg = $('.water');
  const ring = $('.water .ring');
  const stream = $('.water .stream');
  const streamHi = $('.water .stream-hi');
  const drop = $('.drop');
  const ch2text = $('.ch2-text');
  const ch3head = $('.ch3-head');
  const pickerNav = $('.picker-nav');
  const ch3note = $('.ch3-note');
  const chapLinks = $$('.chap');
  const countNow = $('.count-now');
  const nextCh = $('.next-ch');
  const CHAP_P = [0, 0.6, 1];

  // مولّد عشوائي ثابت حتى تتكرر الحركة نفسها
  let seed = 7;
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd();

  const BEANS = [];
  for (let i = 0; i < 18; i++) {
    const img = new Image();
    img.src = 'images/bean.webp';
    img.alt = '';
    img.decoding = 'async';
    beansWrap.appendChild(img);
    const intro = i < 8;
    BEANS.push({
      el: img, intro, vis: false,
      delay: intro ? i * 0.17 + rr(0, 0.08) : 0, dur: rr(0.78, 1.02),
      a: 0.012 + (i - 8) * 0.021, len: 0.075,
      dx: rr(-0.13, 0.13), sx: rr(-0.05, 0.05), y0f: rr(0, 0.07),
      r0: rr(0, 360), rv: rr(-320, 320), sz: rr(0.8, 1.2),
    });
  }
  const FN = 300;
  const F = { s0: new Float32Array(FN), r: new Float32Array(FN), ph: new Float32Array(FN), sz: new Float32Array(FN), sh: new Uint8Array(FN), spray: new Uint8Array(FN) };
  for (let i = 0; i < FN; i++) {
    F.s0[i] = rnd(); F.r[i] = (rnd() + rnd() + rnd() - 1.5) / 1.5; F.ph[i] = rr(0, Math.PI * 2);
    F.sz[i] = rr(0.8, 2.2); F.sh[i] = Math.floor(rnd() * 3); F.spray[i] = i % 6 === 0 ? 1 : 0;
  }
  const SHADES = ['rgba(52,28,21,', 'rgba(88,55,38,', 'rgba(126,84,57,'];

  let L = null;
  let PS = -1;
  let lastT = 0;
  let introT0 = Infinity;
  let seekP = null;
  let running = false;
  let chap = -1;
  let interactive = null;
  let groundsDirty = false;
  const visState = new Map();
  const vis = (el, on) => { if (visState.get(el) !== on) { el.style.visibility = on ? 'visible' : 'hidden'; visState.set(el, on); } };

  function layout() {
    const vw = stage.clientWidth, vh = stage.clientHeight;
    const stacked = vw <= 700 || vw / vh < 1.05;
    stage.dataset.mode = stacked ? 'stacked' : 'wide';
    const hdr = header.offsetHeight;
    const storyTop = story.getBoundingClientRect().top + window.scrollY;
    const range = Math.max(1, story.offsetHeight - vh);

    // المطحنة
    let gh = stacked ? Math.min(vh * 0.62, vw * 1.3) : Math.min(vh * 0.88, (vw * 0.9 * 1120) / 747);
    const gw = (gh * 747) / 1120;
    const gx = (vw - gw) / 2;
    grinderEl.style.width = gw + 'px';
    grinderEl.style.height = gh + 'px';
    const ds = gw * 0.254, dl = gw * 0.5 - ds / 2, dt = gh * 0.54 - ds / 2;
    Object.assign(dial.style, { width: ds + 'px', height: ds + 'px', left: dl + 'px', top: dt + 'px', backgroundSize: `${gw}px ${gh}px`, backgroundPosition: `${-dl}px ${-dt}px` });
    stage.style.setProperty('--hgap', gw * (0.468 + 0.05) + 'px');
    stage.style.setProperty('--tuck', '0px');
    const hh = halves.offsetHeight;
    const gTop0 = stacked ? Math.max(vh * 0.3, hdr + hh + 10 - gh * 0.085) : vh * 0.2;
    const hBase = stacked ? hdr + vh * 0.015 : gTop0 + gh * 0.37 - hh / 2;
    const chuteT = stacked ? hdr + vh * 0.05 : vh * 0.1;

    // القمع
    const c2h = ch2text.offsetHeight;
    let bh = stacked ? Math.min(vh * 0.46, (vw * 0.92 * 1120) / 1072) : vh * 0.56;
    let bTop;
    if (stacked) {
      const top = hdr + c2h + 6;
      bh = Math.min(bh, (vh - top - 74) / 0.9);
      bTop = top - bh * 0.07 + (vh - top - 74 - bh * 0.9) * 0.85;
    } else bTop = vh - bh - vh * 0.035;
    const bw = (bh * 1072) / 1120;
    const bx = vw / 2 - 0.46 * bw;
    const bedX = vw / 2, bedY = bTop + bh * 0.19;
    brewer.style.width = bw + 'px';
    brewer.style.height = bh + 'px';

    // شعار رَاد يمين القمع ويساره: الحجم يُضبط ليتسع في المساحة الفارغة على كل جانب
    let c2y = 0;
    if (!stacked) {
      const side = Math.min(bx + bw * 0.167, vw - (bx + bw * 0.869)) - Math.max(vw * 0.05, 28) - vw * 0.025;
      let fs = Math.min(vh * 0.2, 180);
      ch2text.style.fontSize = fs + 'px';
      const widest = Math.max(...$$('.mk', ch2text).map((m) => m.offsetWidth));
      if (widest > side) { fs *= side / widest; ch2text.style.fontSize = fs + 'px'; }
      c2y = bTop + bh * 0.6 - ch2text.offsetHeight / 2;
    } else ch2text.style.fontSize = '';

    // الإبريق: يدور حول طرف الصنبور (3.7%، 24.5%)
    const kw = stacked ? Math.min(vw * 0.6, vh * 0.34) : Math.min((vh * 0.34 * 1120) / 747, vw * 0.4);
    const kh = (kw * 747) / 1120;
    const kpx = kw * 0.037, kpy = kh * 0.245;
    kettle.style.width = kw + 'px';
    kettle.style.height = kh + 'px';
    kettle.style.transformOrigin = `${kpx}px ${kpy}px`;
    const S = { x: bedX + bw * (stacked ? 0.12 : 0.1), y: Math.max(hdr + 8, bedY - (stacked ? vh * 0.12 : vh * 0.24)) };
    if (stacked) S.y = Math.max(S.y, hdr + c2h + kh * 0.55);

    // الكوب والبطاقات
    const c3h = ch3head.offsetHeight;
    stage.style.setProperty('--cw', clamp(vw * 0.14, 150, 220) + 'px');
    let cb, cupCY, railTop = 0;
    if (stacked) {
      const railH = cardsWrap.offsetHeight;
      const top0 = hdr + vh * 0.014 + c3h + 4;
      cb = Math.min(vh * 0.34, vw * 0.66, vh - 116 - railH - top0);
      cupCY = top0 + cb / 2;
      railTop = top0 + cb + 2;
      stage.style.setProperty('--railTop', railTop + 'px');
    } else {
      cb = Math.min(vh * 0.46, vw * 0.32);
      cupCY = Math.max(vh * 0.7, hdr + vh * 0.03 + c3h + cb * 0.5 - cb * 0.1);
    }
    heroObj.style.width = cb + 'px';
    heroObj.style.height = cb + 'px';
    const cardSz = cards.map((c) => [c.offsetWidth, c.offsetHeight]);
    // البطاقتان اليساريتان متباعدتان رأسيًا حتى لا تغطي إحداهما نص الأخرى (مع هامش للميلان)
    const H0 = cardSz[0][1], H1 = cardSz[1][1], H2 = cardSz[2][1];
    const cy1 = Math.min(vh * 0.73, vh - 74 - H1 * 0.55);
    const cy0 = Math.max(hdr + 12 + H0 * 0.55, Math.min(vh * 0.37, cy1 - (H0 + H1) * 0.55 - 30));
    const CARD_POS = [
      { x: 0.17, y: cy0 / vh, rot: -5, s: 0.95, side: -1 },
      { x: 0.29, y: cy1 / vh, rot: 4, s: 1.02, side: -1 },
      { x: 0.81, y: Math.min(0.56, (vh - 74 - H2 * 0.55) / vh), rot: -3, s: 1, side: 1 },
    ];

    // الطبقات
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    svg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
    const rx = bw * 0.065, ry = bw * 0.019;
    ring.setAttribute('cx', bedX); ring.setAttribute('cy', bedY);
    ring.setAttribute('rx', rx); ring.setAttribute('ry', ry);
    const sw = stacked ? 1.8 : 2.4;
    stream.style.strokeWidth = sw;
    const bs = Math.max(9, gw * 0.05);
    for (const b of BEANS) { b.el.style.width = b.el.style.height = bs * b.sz + 'px'; }

    L = { vw, vh, stacked, hdr, storyTop, range, gh, gw, gx, gTop0, hBase, chuteT, bh, bw, bx, bTop, bedX, bedY, kw, kh, kpx, kpy, S, cb, cupCY, cardSz, CARD_POS, rx, ry, c2h, c2y, bs };
    PS = -1;
    render(seekP ?? currentP(), performance.now() / 1000);
  }

  let layoutQueued = false;
  function requestLayout() {
    if (layoutQueued) return;
    layoutQueued = true;
    requestAnimationFrame(() => { layoutQueued = false; layout(); });
  }

  const currentP = () => (L ? clamp((window.scrollY - L.storyTop) / L.range) : 0);

  function drawGrounds(A, B, head, tail, t) {
    const { vw, vh } = L;
    if (groundsDirty) { ctx.clearRect(0, 0, vw, vh); groundsDirty = false; }
    if (!(head > tail + 0.002) || B.y <= A.y + 4) return;
    groundsDirty = true;
    const dx = B.x - A.x, dy = B.y - A.y;
    const w0 = L.gw * 0.06, w1 = Math.max(3, L.bw * 0.024);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, A.y, vw, Math.max(0, dy)); // القص عند الحافة القريبة لسطح البن
    ctx.clip();
    for (let i = 0; i < FN; i++) {
      const s = (F.s0[i] + t * 0.72) % 1;
      const sp = s * s * 0.55 + s * 0.45; // تسارع الجاذبية
      if (sp < tail || sp > head) continue;
      const w = lerp(w0, w1, Math.pow(sp, 0.6));
      const ang = F.ph[i] + sp * 10 - t * 3.2;
      const depth = Math.sin(ang);
      let off = F.r[i] * w * 0.5 * Math.cos(ang);
      if (F.spray[i] && sp < 0.12) off *= 1 + (0.12 - sp) * 14;
      const sway = Math.sin(sp * 3.1 + t * 1.2) * w * 0.35 * sp;
      const x = A.x + dx * sp + off + sway, y = A.y + dy * sp;
      const size = F.sz[i] * (1 + depth * 0.25);
      ctx.fillStyle = SHADES[F.sh[i]] + (0.55 + depth * 0.35).toFixed(2) + ')';
      ctx.fillRect(x - size / 2, y - size / 2, size, size * 1.25);
    }
    ctx.restore();
  }

  function render(p, t) {
    if (!L) return;
    const { vw, vh, gw, gh, gx, bh, bw, bx, cb, stacked } = L;

    /* الخط الزمني (p من 0 إلى 1). كل جسم يتحرك على مسافة تمرير كافية حتى لا يقفز. */
    /* المطحنة */
    let gy;
    if (p < 0.26) gy = L.gTop0 - vh * 0.02 * eS(p / 0.26);
    else if (p < 0.44) gy = lerp(L.gTop0 - vh * 0.02, L.chuteT - 0.7 * gh, eS(seg(p, 0.26, 0.44)));
    else gy = lerp(L.chuteT - 0.7 * gh, -gh * 1.04, eS(seg(p, 0.44, 0.56)));
    const gOn = gy > -gh;
    vis(grinderEl, gOn);
    if (gOn) {
      grinderEl.style.transform = `translate3d(${gx}px,${gy}px,0)`;
      dial.style.transform = `rotate(${p * 540}deg)`;
    }
    const h1 = 1 - eS(seg(p, 0.15, 0.25));
    vis(halves, h1 > 0);
    if (h1 > 0) {
      halves.style.opacity = h1;
      const drift = stacked ? 0 : (gy - L.gTop0) * 0.5;
      halves.style.transform = `translate3d(0,${L.hBase + drift - (1 - h1) * 14}px,0)`;
    }

    /* الحبوب */
    const bedG = gy + gh * 0.25;
    for (const b of BEANS) {
      const tt = b.intro ? (t - introT0 - b.delay) / b.dur : (p - b.a) / b.len;
      const on = tt > 0 && tt < 1;
      if (on) {
        const x1 = gx + gw * (0.5 + b.dx), x0 = x1 + b.sx * gw;
        const y0 = L.hdr - L.bs * 1.4 - b.y0f * vh;
        const x = lerp(x0, x1, tt), y = lerp(y0, bedG, tt * tt);
        const s = L.bs * b.sz;
        b.el.style.transform = `translate3d(${x - s / 2}px,${y - s / 2}px,0) rotate(${b.r0 + b.rv * tt}deg)`;
      }
      if (on !== b.vis) { b.el.style.opacity = on ? 1 : 0; b.vis = on; }
    }

    /* القمع: يصعد من الأسفل على نفس المحور، ثم يخرج للأعلى مع تلاشٍ */
    let by, bo = 1;
    if (p < 0.27) by = vh + 20;
    else if (p < 0.46) by = lerp(vh + 20, L.bTop, eS(seg(p, 0.27, 0.46)));
    else if (p < 0.67) by = L.bTop;
    else {
      by = lerp(L.bTop, L.bTop - vh * 0.55, eS(seg(p, 0.67, 0.79)));
      bo = 1 - eS(seg(p, 0.72, 0.79));
    }
    const bOn = by < vh && bo > 0.01;
    vis(brewer, bOn);
    if (bOn) { brewer.style.transform = `translate3d(${bx}px,${by}px,0)`; brewer.style.opacity = bo; }

    /* عمود البن */
    const A = { x: gx + 0.5 * gw, y: gy + 0.7 * gh };
    const B = { x: bx + 0.46 * bw, y: by + 0.19 * bh };
    drawGrounds(A, B, eS(seg(p, 0.28, 0.34)), eS(seg(p, 0.41, 0.47)), t);

    /* عنوان الفصل الثاني */
    const c2 = eS(seg(p, 0.49, 0.545)) * (1 - eS(seg(p, 0.655, 0.705)));
    vis(ch2text, c2 > 0);
    if (c2 > 0) {
      ch2text.style.opacity = c2;
      ch2text.style.transform = `translate3d(0,${(stacked ? 0 : L.c2y) + (1 - c2) * 14}px,0)`;
    }

    /* الإبريق: يدخل من اليمين، يميل حول طرف الصنبور، يخرج قبل أن يظهر الكوب */
    const enter = eS(seg(p, 0.42, 0.55)), exit = eS(seg(p, 0.65, 0.78));
    const tip = eS(seg(p, 0.535, 0.565)) * (1 - eS(seg(p, 0.64, 0.665)));
    const ko = Math.min(eS(seg(p, 0.42, 0.475)), 1 - eS(seg(p, 0.7, 0.78)));
    const kOn = ko > 0.01;
    vis(kettle, kOn);
    if (kOn) {
      const off = (1 - enter + exit) * (vw - L.S.x + L.kpx + 8);
      const sc = stacked ? 0.78 + 0.22 * enter * (1 - exit) : 1;
      kettle.style.opacity = ko;
      kettle.style.transform = `translate3d(${L.S.x - L.kpx + off}px,${L.S.y - L.kpy}px,0) rotate(${-24 * tip}deg) scale(${sc})`;
    }

    /* الماء: ينمو بعد توقف البن، يرسم دائرة صغيرة، ثم ينسحب قبل خروج الإبريق */
    const grow = seg(p, 0.565, 0.59), circ = seg(p, 0.59, 0.628), retr = seg(p, 0.628, 0.648);
    const wOn = grow > 0 && retr < 1;
    const ringO = circ > 0 ? 0.9 * (1 - eS(seg(p, 0.64, 0.69))) : 0;
    vis(svg, wOn || ringO > 0);
    if (wOn) {
      const ang = eS(circ) * Math.PI * 2;
      const T = { x: L.bedX + L.rx * Math.cos(ang), y: L.bedY + L.ry * Math.sin(ang) };
      const S = L.S;
      const c = { x: T.x + (S.x - T.x) * 0.22, y: S.y + (T.y - S.y) * 0.08 };
      const d = `M${S.x.toFixed(1)} ${S.y.toFixed(1)}Q${c.x.toFixed(1)} ${c.y.toFixed(1)} ${T.x.toFixed(1)} ${T.y.toFixed(1)}`;
      stream.setAttribute('d', d);
      streamHi.setAttribute('d', d);
      const u1 = eS(grow), u0 = eS(retr);
      const da = `${Math.max(0, u1 - u0).toFixed(4)} 2`, doff = (-u0).toFixed(4);
      stream.style.strokeDasharray = streamHi.style.strokeDasharray = da;
      stream.style.strokeDashoffset = streamHi.style.strokeDashoffset = doff;
      stream.style.opacity = streamHi.style.opacity = 1;
    } else {
      stream.style.opacity = streamHi.style.opacity = 0;
    }
    ring.style.opacity = ringO;
    ring.style.strokeDasharray = `${eS(circ).toFixed(4)} 2`;

    /* الكوب: يصعد بهدوء من أسفل الشاشة */
    const ci = eS(seg(p, 0.72, 0.87));
    const cupTop = lerp(vh + cb * 0.05, L.cupCY - cb / 2, ci);
    vis(heroObj, ci > 0);
    if (ci > 0) heroObj.style.transform = `translate3d(${(vw - cb) / 2}px,${cupTop}px,0)`;

    /* القطرة الأخيرة: تسقط من القمع إلى الكوب */
    const dp = seg(p, 0.69, 0.84);
    const dOn = dp > 0 && dp < 1;
    vis(drop, dOn);
    if (dOn) {
      const tipY = by + 0.45 * bh;
      const intoY = Math.min(vh - 6, cupTop + cb * 0.2);
      const y = lerp(tipY, intoY, eS(dp));
      drop.style.transform = `translate3d(${L.bedX - 4.5}px,${y}px,0)`;
      drop.style.opacity = Math.min(eS(seg(dp, 0, 0.1)), 1 - eS(seg(dp, 0.85, 1)));
    }

    /* رأس الفصل الثالث والبطاقات */
    const o3 = eS(seg(p, 0.8, 0.89));
    vis(ch3head, o3 > 0);
    ch3head.style.opacity = o3;
    ch3head.style.transform = `translate3d(0,${(1 - o3) * 14}px,0)`;
    pickerNav.style.opacity = o3;
    vis(pickerNav, o3 > 0);
    ch3note.style.opacity = o3 * 0.65;
    if (stacked) {
      cardsWrap.style.opacity = o3;
      cardsWrap.style.transform = `translate3d(0,${(1 - o3) * 20}px,0)`;
      vis(cardsWrap, o3 > 0);
    } else {
      cardsWrap.style.opacity = '';
      cardsWrap.style.transform = '';
      vis(cardsWrap, true);
      cards.forEach((c, i) => {
        const k = eS(seg(p, 0.79 + i * 0.025, 0.9 + i * 0.025));
        const P0 = L.CARD_POS[i], [cw, chh] = L.cardSz[i];
        vis(c, k > 0);
        if (k <= 0) return;
        const bob = Math.sin(t * 1.1 + i * 2.1) * 3 * k * (reduce.matches ? 0 : 1);
        const x = clamp(P0.x * vw - cw / 2 + P0.side * vw * 0.05 * (1 - k), 12, vw - cw - 12);
        const y = P0.y * vh - chh / 2 + bob + (1 - k) * 24;
        c.style.opacity = k;
        c.style.transform = `translate3d(${x}px,${y}px,0) rotate(${P0.rot * (0.4 + 0.6 * k)}deg) scale(${P0.s})`;
      });
    }
    const inter = o3 > 0.55;
    if (inter !== interactive) {
      interactive = inter;
      for (const el of [ch3head, cardsWrap, pickerNav]) el.inert = !inter;
    }

    /* عدّاد الفصول */
    const c = p < 0.46 ? 0 : p < 0.72 ? 1 : 2;
    if (c !== chap) {
      chap = c;
      countNow.textContent = '0' + (c + 1);
      chapLinks.forEach((a, i) => { if (i === c) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
      nextCh.setAttribute('href', c < 2 ? `#ch${c + 2}` : '#menu');
    }
  }

  function frame(now) {
    if (!running || seekP !== null) return;
    const t = now / 1000;
    const dt = Math.min(0.1, lastT ? t - lastT : 0.016);
    lastT = t;
    const p = currentP();
    if (PS < 0) PS = p;
    else {
      // العجلة منعّمة مسبقًا فيكفي تأخير خفيف، واللمس يحتاج أكثر قليلًا
      const tau = now - wheelAt < 800 ? 0.07 : 0.14;
      PS += (p - PS) * (1 - Math.exp(-dt / tau));
      if (Math.abs(p - PS) < 1e-4) PS = p;
    }
    render(PS, t);
    requestAnimationFrame(frame);
  }
  function start() { if (!running) { running = true; lastT = 0; requestAnimationFrame(frame); } }
  function stop() { running = false; }

  /* أزرار الفصول */
  const go = (i) => {
    if (!L) return;
    window.scrollTo({ top: L.storyTop + CHAP_P[i] * L.range, behavior: reduce.matches ? 'auto' : 'smooth' });
  };
  chapLinks.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); go(i); }));
  nextCh.addEventListener('click', (e) => { if (chap < 2) { e.preventDefault(); go(chap + 1); } });

  /* فحص بصري فقط: ?debug يسمح برسم لحظة محددة */
  if (new URLSearchParams(location.search).has('debug')) {
    window.__radSeek = (p) => { stop(); seekP = p; PS = p; render(p, performance.now() / 1000); };
  }

  /* التحميل */
  onLang = requestLayout;
  layout();
  new ResizeObserver(requestLayout).observe(stage);
  window.addEventListener('resize', requestLayout);
  document.fonts?.ready.then(requestLayout);
  new IntersectionObserver((ents) => { ents[0].isIntersecting ? start() : stop(); }).observe(story);
  const beginIntro = () => { introT0 = performance.now() / 1000 + 0.15; };
  (grinderImg.decode ? grinderImg.decode() : Promise.resolve()).then(beginIntro, beginIntro);
  // فك ترميز بقية الطبقات قبل دخولها
  const later = [brewer, kettle, ...heroImgs, ...$$('.card-img img')];
  const decodeRest = () => later.forEach((img) => { img.loading = 'eager'; img.decode?.().catch(() => {}); });
  (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(decodeRest);
})();
