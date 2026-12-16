/* =========================================================
   Ngonaroid Digital Store — interactions
   ========================================================= */
(() => {
  'use strict';

  /* ---------- CONFIG: edit these ---------- */
  const CONFIG = {
    // WhatsApp admin number in international format, no "+" or spaces.
    whatsapp: '6285921513950',
    waMessage: 'Halo Ngonaroid Digital Store, saya tertarik jadi mitra PPOB. Boleh minta info pendaftarannya?',
    dayStart: 6,    // 06:00 → day theme
    nightStart: 18, // 18:00 → night theme
    // Live price list: the Pelangi Engine's public endpoint (IP Center setting "Daftar harga publik").
    priceApi: 'https://hth.ngonar.com/public/pricelist',
  };

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  };
  const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
  const num = new Intl.NumberFormat('id-ID');
  const rand = (a, b) => Math.random() * (b - a) + a;
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  /* =========================================================
     DAY / NIGHT ENGINE
     ========================================================= */
  const MODES = ['auto', 'day', 'night'];
  const MODE_LABEL = { auto: 'AUTO', day: 'SIANG', night: 'MALAM' };
  const MODE_ICON = { auto: '#i-auto', day: '#i-sun', night: '#i-moon' };
  // ?mode=day|night|auto in the URL overrides the saved choice (handy for sharing/previews)
  const urlMode = new URLSearchParams(location.search).get('mode');
  let mode = MODES.includes(urlMode) ? urlMode
    : MODES.includes(store.get('ngonaroid-mode')) ? store.get('ngonaroid-mode') : 'auto';

  const themeBtn = $('#themeBtn');
  const themeLabel = $('#themeLabel');
  const metaTheme = $('meta[name="theme-color"]');

  const timeTheme = (d = new Date()) => {
    const h = d.getHours();
    return h >= CONFIG.dayStart && h < CONFIG.nightStart ? 'day' : 'night';
  };

  function applyTheme(animate = false) {
    const theme = mode === 'auto' ? timeTheme() : mode;
    const changed = root.dataset.theme !== theme;
    root.dataset.theme = theme;
    metaTheme.setAttribute('content', theme === 'day' ? '#f5f2ff' : '#07060f');

    const stateWord = theme === 'day' ? 'SIANG' : 'MALAM';
    themeLabel.textContent = mode === 'auto' ? `AUTO · ${stateWord}` : MODE_LABEL[mode];
    $('use', themeBtn).setAttribute('href', MODE_ICON[mode]);
    themeBtn.setAttribute('aria-label',
      `Mode tampilan: ${mode === 'auto' ? 'otomatis mengikuti jam (' + stateWord.toLowerCase() + ')' : stateWord.toLowerCase()}. Klik untuk mengganti.`);

    if (changed) {
      if (animate && !reduceMotion) {
        const flash = document.createElement('div');
        flash.className = 'theme-flash';
        document.body.appendChild(flash);
        flash.addEventListener('animationend', () => flash.remove());
      }
      document.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
    }
  }

  themeBtn.addEventListener('click', () => {
    mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
    store.set('ngonaroid-mode', mode);
    applyTheme(true);
  });
  applyTheme();

  /* ---------- clock + greeting (also re-checks auto theme) ---------- */
  const clockEl = $('#clock');
  const greetEl = $('#greeting');
  let tzName = '';
  try {
    const part = new Intl.DateTimeFormat('id-ID', { timeZoneName: 'short' })
      .formatToParts(new Date()).find(p => p.type === 'timeZoneName');
    tzName = part ? part.value : '';
  } catch (e) { /* ignore */ }

  function greeting(h) {
    if (h >= 4 && h < 10) return 'SELAMAT PAGI';
    if (h >= 10 && h < 15) return 'SELAMAT SIANG';
    if (h >= 15 && h < 18) return 'SELAMAT SORE';
    return 'SELAMAT MALAM';
  }
  function tick() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    clockEl.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())} ${tzName}`.trim();
    greetEl.textContent = greeting(d.getHours());
    if (mode === 'auto' && d.getSeconds() === 0) applyTheme(true);
  }
  tick();
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && mode === 'auto') applyTheme(true); });

  $('#year').textContent = new Date().getFullYear();

  /* =========================================================
     SKYLINE (procedural SVG, seeded so it looks the same every visit)
     ========================================================= */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs) {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }
  function buildSkyline(svg, { seed, W, H, minW, maxW, minH, maxH, cls, windows }) {
    const r = mulberry32(seed);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const frag = document.createDocumentFragment();
    let x = -20;
    let signs = 0;
    while (x < W) {
      const bw = Math.round(minW + r() * (maxW - minW));
      const bh = Math.round(minH + r() * (maxH - minH));
      const by = H - bh;
      frag.appendChild(svgEl('rect', { x, y: by, width: bw, height: bh, class: cls }));

      // stepped roof
      if (r() > .6) {
        const sw = bw * (.4 + r() * .3);
        const sh = 10 + r() * 24;
        frag.appendChild(svgEl('rect', { x: x + (bw - sw) / 2, y: by - sh, width: sw, height: sh + 1, class: cls }));
        if (r() > .4) {
          const ax = x + bw / 2;
          const ah = 18 + r() * 40;
          frag.appendChild(svgEl('line', { x1: ax, y1: by - sh, x2: ax, y2: by - sh - ah, class: 'antenna' }));
          if (windows) frag.appendChild(svgEl('circle', { cx: ax, cy: by - sh - ah, r: 2.5, class: 'beacon' }));
        }
      }

      if (windows) {
        const cols = Math.max(1, Math.floor((bw - 8) / 10));
        const rows = Math.floor((bh - 16) / 14);
        const offX = x + (bw - cols * 10) / 2 + 3;
        for (let row = 0; row < rows; row++) {
          for (let c = 0; c < cols; c++) {
            const v = r();
            let wc = 'w';
            if (v > .93) wc += ' lit-c';
            else if (v > .88) wc += ' lit-m';
            else if (v > .62) wc += ' lit';
            if (wc !== 'w' && r() > .96) wc += ' flicker';
            frag.appendChild(svgEl('rect', { x: offX + c * 10, y: by + 10 + row * 14, width: 4, height: 7, class: wc }));
          }
        }
        // occasional vertical neon sign
        if (signs < 5 && bw > 60 && bh > 120 && r() > .55) {
          signs++;
          const sx = x + 6;
          const sy = by + 20;
          const sh = Math.min(bh - 50, 50 + r() * 50);
          frag.appendChild(svgEl('rect', { x: sx, y: sy, width: 12, height: sh, class: 'sign ' + (r() > .5 ? 'sign--c' : 'sign--m') }));
        }
      }
      x += bw + Math.round(r() * 6);
    }
    svg.appendChild(frag);
  }
  buildSkyline($('#skylineFar'), { seed: 7, W: 1600, H: 420, minW: 50, maxW: 120, minH: 140, maxH: 400, cls: 'b-far', windows: false });
  buildSkyline($('#skylineNear'), { seed: 2077, W: 1600, H: 330, minW: 48, maxW: 130, minH: 90, maxH: 310, cls: 'b-near', windows: true });

  /* =========================================================
     BACKGROUND FX: neon rain at night, drifting data at day
     ========================================================= */
  const canvas = $('#fx');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, DPR = 1, parts = [], rafId = 0;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    seedParticles();
  }
  function seedParticles() {
    const night = root.dataset.theme === 'night';
    const count = Math.round((W * H) / (night ? 9000 : 26000));
    parts = Array.from({ length: Math.min(count, 260) }, () => night ? newDrop(true) : newBit(true));
  }
  function newDrop(anywhere) {
    return { x: rand(0, W), y: anywhere ? rand(-H, H) : rand(-120, -20), len: rand(10, 32), v: rand(7, 15), c: Math.random() > .5 ? '0,240,255' : '255,43,214', a: rand(.12, .45) };
  }
  function newBit(anywhere) {
    return { x: rand(0, W), y: anywhere ? rand(0, H) : H + 20, s: rand(3, 9), v: rand(.15, .6), rot: rand(0, Math.PI), vr: rand(-.01, .01), c: Math.random() > .5 ? '196,0,127' : '0,122,148', a: rand(.08, .28) };
  }
  function frame() {
    ctx.clearRect(0, 0, W, H);
    const night = root.dataset.theme === 'night';
    if (night) {
      ctx.lineWidth = 1.2;
      for (const p of parts) {
        p.y += p.v; p.x -= p.v * .12;
        if (p.y > H) Object.assign(p, newDrop(false));
        ctx.strokeStyle = `rgba(${p.c},${p.a})`;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.len * .12, p.y - p.len); ctx.stroke();
      }
    } else {
      ctx.lineWidth = 1;
      for (const p of parts) {
        p.y -= p.v; p.rot += p.vr;
        if (p.y < -20) Object.assign(p, newBit(false));
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.strokeStyle = `rgba(${p.c},${p.a})`;
        ctx.strokeRect(-p.s / 2, -p.s / 2, p.s, p.s);
        ctx.restore();
      }
    }
    rafId = requestAnimationFrame(frame);
  }
  if (!reduceMotion) {
    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('themechange', seedParticles);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(rafId); else rafId = requestAnimationFrame(frame);
    });
    rafId = requestAnimationFrame(frame);
  }

  /* =========================================================
     HERO: typed words
     ========================================================= */
  const typedEl = $('#typed');
  const WORDS = ['Pulsa', 'Paket Data', 'Token PLN', 'Tagihan BPJS', 'Top Up E-Wallet', 'Voucher Game', 'Tagihan PDAM'];
  if (!reduceMotion) {
    let wi = 0, ci = WORDS[0].length, deleting = false;
    (function type() {
      const w = WORDS[wi];
      typedEl.textContent = w.slice(0, ci);
      let delay = deleting ? 45 : 85;
      if (deleting) {
        if (--ci < 0) { deleting = false; wi = (wi + 1) % WORDS.length; ci = 0; delay = 250; }
      } else if (++ci > WORDS[wi].length) { deleting = true; ci = WORDS[wi].length; delay = 1800; }
      setTimeout(type, delay);
    })();
  }

  /* =========================================================
     HERO: simulated live feed
     ========================================================= */
  const feed = $('#feed');
  const balanceEl = $('#deviceBalance');
  let balance = 2500000;
  const FEED_ITEMS = [
    { icon: '#i-phone', name: 'Pulsa Telkomsel', amounts: [10000, 20000, 50000], profit: [800, 1500] },
    { icon: '#i-data', name: 'Data XL 10GB', amounts: [55000, 65000], profit: [1500, 3000] },
    { icon: '#i-bolt', name: 'Token PLN', amounts: [20000, 50000, 100000], profit: [1000, 2500] },
    { icon: '#i-shield', name: 'BPJS Kesehatan', amounts: [42000, 70000, 150000], profit: [1500, 2500] },
    { icon: '#i-wallet', name: 'Top Up DANA', amounts: [50000, 100000], profit: [500, 1500] },
    { icon: '#i-wallet', name: 'Top Up GoPay', amounts: [25000, 50000], profit: [500, 1500] },
    { icon: '#i-game', name: 'Voucher Game', amounts: [15000, 30000, 75000], profit: [1000, 3000] },
    { icon: '#i-drop', name: 'Tagihan PDAM', amounts: [85000, 120000], profit: [1500, 2500] },
    { icon: '#i-phone', name: 'Pulsa Indosat', amounts: [10000, 25000], profit: [800, 1500] },
  ];
  function maskNum() { return `08${randInt(11, 99)}****${randInt(1000, 9999)}`; }
  function addFeed() {
    const it = pick(FEED_ITEMS);
    const amt = pick(it.amounts);
    const profit = Math.round(randInt(it.profit[0], it.profit[1]) / 50) * 50;
    const d = new Date();
    const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const li = document.createElement('li');
    li.innerHTML = `
      <span class="f-ico"><svg class="ico"><use href="${it.icon}"/></svg></span>
      <span class="f-main"><b>${it.name} ${num.format(amt / 1000)}rb</b><small>${maskNum()} · ${time}</small></span>
      <span class="f-ok">SUKSES<span>+${num.format(profit)}</span></span>`;
    feed.prepend(li);
    while (feed.children.length > 6) feed.lastElementChild.remove();
    balance = Math.max(300000, balance - amt + profit);
    if (balance < 500000) balance += 2000000; // simulate a top-up
    balanceEl.textContent = rupiah.format(balance);
  }
  for (let i = 0; i < 5; i++) addFeed();
  if (!reduceMotion) setInterval(() => { if (!document.hidden) addFeed(); }, 2600);

  /* =========================================================
     NAV: mobile menu + active section
     ========================================================= */
  const burger = $('#burger');
  const navLinks = $('#navLinks');
  burger.addEventListener('click', () => {
    const open = burger.getAttribute('aria-expanded') !== 'true';
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
    navLinks.classList.toggle('is-open', open);
  });
  $$('a', navLinks).forEach(a => a.addEventListener('click', () => {
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Buka menu');
    navLinks.classList.remove('is-open');
  }));

  const sectionLinks = new Map($$('a[href^="#"]', navLinks).map(a => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      sectionLinks.forEach(a => a.classList.remove('is-current'));
      const a = sectionLinks.get(e.target.id);
      if (a) a.classList.add('is-current');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sectionLinks.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });

  /* =========================================================
     WhatsApp links
     ========================================================= */
  const waUrl = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(CONFIG.waMessage)}`;
  $$('.js-wa').forEach(a => { a.href = waUrl; a.target = '_blank'; a.rel = 'noopener'; });

  /* =========================================================
     Reveal on scroll + counters
     ========================================================= */
  function countUp(el) {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    if (reduceMotion || target === 0) { el.textContent = num.format(target) + suffix; return; }
    const dur = 1400, t0 = performance.now();
    (function step(t) {
      const p = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = num.format(Math.round(target * eased)) + (p === 1 ? suffix : '');
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  root.classList.add('js-reveal'); // content stays visible if JS never runs
  const revealer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      $$('[data-count]', e.target).forEach(countUp);
      revealer.unobserve(e.target);
    });
  }, { threshold: .15 });
  $$('.reveal').forEach(el => revealer.observe(el));

  /* =========================================================
     Card tilt + spotlight
     ========================================================= */
  if (!reduceMotion && window.matchMedia('(hover: hover)').matches) {
    $$('.tilt').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        card.style.transform = `perspective(700px) rotateX(${(.5 - py) * 10}deg) rotateY(${(px - .5) * 12}deg) translateY(-4px)`;
        card.style.setProperty('--mx', `${px * 100}%`);
        card.style.setProperty('--my', `${py * 100}%`);
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }

  /* =========================================================
     Product filter
     ========================================================= */
  const filters = $$('.filter');
  const products = $$('.product');
  filters.forEach(btn => btn.addEventListener('click', () => {
    filters.forEach(b => { b.classList.toggle('is-active', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
    const f = btn.dataset.filter;
    products.forEach(p => {
      const show = f === 'all' || p.dataset.cat.split(' ').includes(f);
      p.classList.toggle('is-hidden', !show);
      p.classList.remove('is-entering');
      if (show) { void p.offsetWidth; p.classList.add('is-entering'); }
    });
  }));

  /* =========================================================
     DEMO TERMINAL
     ========================================================= */
  const OPERATORS = [
    { name: 'Telkomsel', p: ['0811', '0812', '0813', '0821', '0822', '0823', '0851', '0852', '0853'] },
    { name: 'Indosat', p: ['0814', '0815', '0816', '0855', '0856', '0857', '0858'] },
    { name: 'XL', p: ['0817', '0818', '0819', '0859', '0877', '0878'] },
    { name: 'Axis', p: ['0831', '0832', '0833', '0838'] },
    { name: 'Tri', p: ['0895', '0896', '0897', '0898', '0899'] },
    { name: 'Smartfren', p: ['0881', '0882', '0883', '0884', '0885', '0886', '0887', '0888', '0889'] },
  ];
  const PRODUCTS = {
    pulsa: { label: 'Pulsa', target: 'phone', items: [5000, 10000, 20000, 25000, 50000, 100000] },
    data: { label: 'Paket Data', target: 'phone', items: ['1GB/1hr', '3GB/7hr', '10GB/30hr', '25GB/30hr', '50GB/30hr', 'Unlim/1hr'] },
    pln: { label: 'Token PLN', target: 'meter', items: [20000, 50000, 100000, 200000, 500000, 1000000] },
    dana: { label: 'DANA', target: 'phone', items: [20000, 50000, 100000, 200000, 500000, 1000000] },
    ovo: { label: 'OVO', target: 'phone', items: [20000, 50000, 100000, 200000, 500000, 1000000] },
    gopay: { label: 'GoPay', target: 'phone', items: [20000, 50000, 100000, 200000, 500000, 1000000] },
  };
  const short = v => typeof v === 'number' ? (v >= 1000000 ? `${v / 1000000}jt` : `${v / 1000}rb`) : v;

  const form = $('#demoForm');
  const prodSel = $('#demoProduct');
  const targetIn = $('#demoTarget');
  const targetLbl = $('#demoTargetLabel');
  const hint = $('#demoHint');
  const badge = $('#opBadge');
  const nominals = $('#nominals');
  const term = $('#terminal');
  const submitBtn = $('#demoSubmit');

  const normalize = v => {
    let d = v.replace(/\D/g, '');
    if (d.startsWith('62')) d = '0' + d.slice(2);
    else if (d.startsWith('8')) d = '0' + d;
    return d;
  };
  const detectOp = d => d.length >= 4 ? (OPERATORS.find(o => o.p.includes(d.slice(0, 4))) || null) : null;

  function renderNominals() {
    const p = PRODUCTS[prodSel.value];
    nominals.innerHTML = p.items.map((v, i) => `
      <label><input type="radio" name="nominal" value="${i}" ${i === 2 ? 'checked' : ''}><span>${short(v)}</span></label>`).join('');
    const isMeter = p.target === 'meter';
    targetLbl.textContent = isMeter ? 'ID Pelanggan / No. Meter' : 'Nomor HP';
    targetIn.placeholder = isMeter ? '5123 4567 8901' : '0812 3456 7890';
    targetIn.maxLength = isMeter ? 15 : 16;
    setHint();
    updateBadge();
  }
  function setHint(msg, isError = false) {
    const p = PRODUCTS[prodSel.value];
    hint.textContent = msg || (p.target === 'meter' ? '11 atau 12 digit, tertera di meteran / struk PLN.' : 'Contoh: 0812…, 0857…, 0878…');
    hint.classList.toggle('is-error', isError);
    targetIn.classList.toggle('is-invalid', isError);
  }
  function updateBadge() {
    const p = PRODUCTS[prodSel.value];
    if (p.target === 'meter') {
      const d = targetIn.value.replace(/\D/g, '');
      badge.hidden = d.length < 11;
      badge.textContent = 'PLN';
      return;
    }
    const op = detectOp(normalize(targetIn.value));
    badge.hidden = !op;
    if (op) badge.textContent = op.name.toUpperCase();
  }
  prodSel.addEventListener('change', renderNominals);
  targetIn.addEventListener('input', () => { setHint(); updateBadge(); });
  renderNominals();

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mask = d => d.length > 8 ? d.slice(0, 4) + '****' + d.slice(-4) : d;
  const digits = n => Array.from({ length: n }, () => randInt(0, 9)).join('');

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (submitBtn.disabled) return;
    const key = prodSel.value;
    const p = PRODUCTS[key];
    const item = p.items[Number((form.querySelector('input[name="nominal"]:checked') || {}).value || 0)];
    let target, opName;

    if (p.target === 'meter') {
      target = targetIn.value.replace(/\D/g, '');
      if (target.length < 11 || target.length > 12) { setHint('Nomor meter/ID pelanggan harus 11–12 digit.', true); targetIn.focus(); return; }
      opName = 'PLN';
    } else {
      target = normalize(targetIn.value);
      if (!/^08\d{8,11}$/.test(target)) { setHint('Nomor HP tidak valid. Gunakan format 08xx, minimal 10 digit.', true); targetIn.focus(); return; }
      const op = detectOp(target);
      if ((key === 'pulsa' || key === 'data') && !op) { setHint('Prefix operator tidak dikenali. Coba 0812, 0857, 0878, 0896…', true); targetIn.focus(); return; }
      opName = key === 'pulsa' || key === 'data' ? op.name : p.label;
    }
    setHint();

    const trxId = 'NGN-' + Date.now().toString(36).toUpperCase().slice(-6) + randInt(10, 99);
    const prodName = key === 'pulsa' ? `Pulsa ${opName} ${num.format(item)}`
      : key === 'data' ? `Data ${opName} ${item}`
      : key === 'pln' ? `Token PLN ${num.format(item)}`
      : `Top Up ${p.label} ${num.format(item)}`;

    const lines = [
      `<span class="t-c2">$</span> ppob --trx ${esc(key)} --to ${esc(mask(target))}`,
      `<span class="t-dim">[${new Date().toLocaleTimeString('id-ID')}]</span> INIT TRANSAKSI <span class="t-c1">#${trxId}</span>`,
      `  PRODUK   : ${esc(prodName)}`,
      `  TUJUAN   : ${esc(mask(target))} <span class="t-c3">[${esc(opName)}]</span>`,
      `  CEK SALDO ............... <span class="t-ok">OK</span>`,
      `  ROUTING KE BILLER ....... <span class="t-ok">OK</span>`,
      `  MENUNGGU RESPON ......... <span class="t-ok">${randInt(800, 2900)} ms</span>`,
    ];
    if (key === 'pln') {
      const token = digits(20).match(/.{4}/g).join('-');
      lines.push(
        `  NAMA     : PELANGGAN DEMO`,
        `  TARIF    : R1 / 1300 VA`,
        `  KWH      : ±${(item / 1450).toFixed(1).replace('.', ',')} (perkiraan)`,
        `  TOKEN    : <span class="t-c3">${token}</span>`
      );
    } else {
      lines.push(`  SN       : <span class="t-c3">${digits(4)}${digits(4)}${digits(4)}${digits(4)}</span>`);
    }
    lines.push(
      `  STATUS   : <span class="t-ok">✔ SUKSES</span>`,
      `<span class="t-dim">// ini simulasi — tidak ada transaksi atau biaya sungguhan.</span>`,
      `<span class="t-c2">$</span> <span class="caret">_</span>`
    );

    submitBtn.disabled = true;
    term.innerHTML = '';
    let i = 0;
    const delay = reduceMotion ? 0 : 260;
    (function next() {
      if (i >= lines.length) { submitBtn.disabled = false; return; }
      term.insertAdjacentHTML('beforeend', (i ? '\n' : '') + lines[i]);
      term.scrollTop = term.scrollHeight;
      i++;
      setTimeout(next, i === 7 ? delay * 3 : delay);
    })();
  });

  /* =========================================================
     APP DOWNLOAD: QR code to the Google Play listing
     ========================================================= */
  const appLink = $('#appLink');
  const qrBox = $('#appQr');
  if (appLink && qrBox) {
    if (typeof window.QRCode === 'function') {
      new window.QRCode(qrBox, {
        text: appLink.href, width: 116, height: 116,
        colorDark: '#07060f', colorLight: '#ffffff',
        correctLevel: window.QRCode.CorrectLevel.M,
      });
      qrBox.removeAttribute('title'); // the library sets the raw URL as a tooltip
    } else {
      qrBox.closest('.app__qr').style.display = 'none'; // CDN blocked: the button still works
    }
  }

  /* =========================================================
     MODE KIOS demo (vending-machine style, QRIS)
     ========================================================= */
  const kScreen = $('#kioskScreen');
  if (kScreen) {
    const kStates = $$('.kstate', kScreen);
    const kQr = $('#kQr');
    let kTimer = 0, kAuto = 0, kQrObj = null;
    const show = name => kStates.forEach(st => st.classList.toggle('is-active', st.dataset.state === name));
    const stopTimers = () => { clearInterval(kTimer); clearTimeout(kAuto); };
    const reset = () => { stopTimers(); show('menu'); };
    let current = null;

    $$('.kitem', kScreen).forEach(btn => btn.addEventListener('click', () => {
      current = { name: btn.dataset.name, price: Number(btn.dataset.price), kind: btn.dataset.kind };
      $('#kName').textContent = current.name;
      $('#kAmount').textContent = rupiah.format(current.price);
      // Demo QR: encodes a plain notice, never a payable QRIS string.
      const text = `CONTOH QRIS NGONAROID - BUKAN PEMBAYARAN SUNGGUHAN - ${current.name}`;
      if (typeof window.QRCode === 'function') {
        if (!kQrObj) {
          kQrObj = new window.QRCode(kQr, { text, width: 140, height: 140, colorDark: '#07060f', colorLight: '#ffffff', correctLevel: window.QRCode.CorrectLevel.M });
        } else {
          kQrObj.makeCode(text);
        }
        kQr.removeAttribute('title');
      }
      show('pay');
      let left = 120;
      const tEl = $('#kTimer');
      const fmt = n => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
      tEl.textContent = fmt(left);
      stopTimers();
      kTimer = setInterval(() => { left--; tEl.textContent = fmt(Math.max(left, 0)); if (left <= 0) reset(); }, 1000);
      $('#kPaid').focus({ preventScroll: true });
    }));

    $('#kCancel').addEventListener('click', reset);
    $('#kPaid').addEventListener('click', () => {
      if (!current) return;
      stopTimers();
      show('wait');
      setTimeout(() => {
        const isToken = current.kind === 'token';
        $('#kDoneName').textContent = current.name;
        $('#kCodeLabel').textContent = isToken ? 'TOKEN LISTRIK' : 'SN';
        $('#kCode').textContent = isToken ? digits(20).match(/.{4}/g).join('-') : digits(16);
        show('done');
        kAuto = setTimeout(reset, 10000);
      }, reduceMotion ? 300 : 1600);
    });
    $('#kDone').addEventListener('click', reset);
  }

  /* =========================================================
     PROFIT CALCULATOR
     ========================================================= */
  const rTrx = $('#rTrx'), rMargin = $('#rMargin'), rDays = $('#rDays');
  const oTrx = $('#oTrx'), oMargin = $('#oMargin'), oDays = $('#oDays');
  const outMonth = $('#outMonth'), outDay = $('#outDay'), outYear = $('#outYear'), outCount = $('#outCount');
  const meter = $('#meter');
  const MAX_MONTH = Number(rTrx.max) * Number(rMargin.max) * Number(rDays.max);
  let shownMonth = 0, animId = 0;

  function fill(r) { r.style.setProperty('--p', `${((r.value - r.min) / (r.max - r.min)) * 100}%`); }
  function animateMonth(to) {
    cancelAnimationFrame(animId);
    if (reduceMotion) { shownMonth = to; outMonth.textContent = rupiah.format(to); return; }
    const from = shownMonth, t0 = performance.now(), dur = 500;
    (function step(t) {
      const p = Math.min(1, (t - t0) / dur);
      shownMonth = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      outMonth.textContent = rupiah.format(shownMonth);
      if (p < 1) animId = requestAnimationFrame(step);
    })(t0);
  }
  function calc() {
    const trx = Number(rTrx.value), margin = Number(rMargin.value), days = Number(rDays.value);
    [rTrx, rMargin, rDays].forEach(fill);
    oTrx.textContent = num.format(trx);
    oMargin.textContent = rupiah.format(margin);
    oDays.textContent = days;
    const day = trx * margin, month = day * days;
    outDay.textContent = rupiah.format(day);
    outYear.textContent = rupiah.format(month * 12);
    outCount.textContent = num.format(trx * days);
    meter.style.width = `${Math.max(2, Math.sqrt(month / MAX_MONTH) * 100)}%`;
    animateMonth(month);
  }
  [rTrx, rMargin, rDays].forEach(r => r.addEventListener('input', calc));
  $$('[data-preset]').forEach(b => b.addEventListener('click', () => {
    const [t, m, d] = b.dataset.preset.split(',');
    rTrx.value = t; rMargin.value = m; rDays.value = d;
    calc();
  }));
  calc();
  /* =========================================================
     DAFTAR HARGA: live from the Pelangi Engine (/public/pricelist),
     every product with its price, filtered by category and paged
     ========================================================= */
  (() => {
    const rows = $('#priceRows');
    if (!rows) return;
    const updated = $('#pricesUpdated');
    const filter = $('#priceCat');
    const pager = $('#pricePager');
    const PER_PAGE = 10;
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const message = text => { rows.innerHTML = `<tr><td colspan="3" class="price-table__msg">${esc(text)}</td></tr>`; };

    // What a product costs, as shown in the price column.
    const priceOf = p => {
      if (p.tipe === 'PASCA') return `Tagihan + admin ${rupiah.format(p.admin_per_bulan || 0)}/bulan`;
      if (p.nominal_bebas) {
        const lim = p.nominal_min || p.nominal_max
          ? `<small>Nominal ${rupiah.format(p.nominal_min || 0)}${p.nominal_max ? ` – ${rupiah.format(p.nominal_max)}` : ' ke atas'}</small>` : '';
        return `Nominal + biaya ${rupiah.format(p.harga)}${lim}`;
      }
      return rupiah.format(p.harga);
    };

    let products = [];   // OPEN products, in category order then by price
    let names = {};      // category code → name
    let page = 1;

    const render = () => {
      const cat = filter ? filter.value : '';
      const list = cat ? products.filter(p => p.kategori === cat) : products;
      const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
      page = Math.min(Math.max(1, page), pages);
      const from = (page - 1) * PER_PAGE;
      const shown = list.slice(from, from + PER_PAGE);

      rows.innerHTML = shown.map(p =>
        `<tr><td>${esc(names[p.kategori] || p.kategori)}</td><td>${esc(p.nama)}</td><td>${priceOf(p)}</td></tr>`).join('');

      if (!pager) return;
      if (pages === 1) { pager.hidden = true; pager.innerHTML = ''; return; }
      pager.hidden = false;
      // Page numbers: first, last, and two either side of the current page.
      const nums = [];
      for (let i = 1; i <= pages; i++) {
        if (i === 1 || i === pages || Math.abs(i - page) <= 2) nums.push(i);
        else if (nums[nums.length - 1] !== '…') nums.push('…');
      }
      const btn = (label, to, attrs = '') => `<button type="button" class="pager__btn" data-page="${to}" ${attrs}>${label}</button>`;
      pager.innerHTML =
        btn('‹', page - 1, `aria-label="Halaman sebelumnya"${page === 1 ? ' disabled' : ''}`) +
        nums.map(n => n === '…' ? '<span class="pager__gap">…</span>'
          : btn(n, n, n === page ? 'aria-current="page"' : `aria-label="Halaman ${n}"`)).join('') +
        btn('›', page + 1, `aria-label="Halaman berikutnya"${page === pages ? ' disabled' : ''}`) +
        `<span class="pager__info">${num.format(from + 1)}–${num.format(from + shown.length)} dari ${num.format(list.length)} produk</span>`;
    };

    if (pager) pager.addEventListener('click', e => {
      const b = e.target.closest('button[data-page]');
      if (!b || b.disabled) return;
      page = Number(b.dataset.page);
      render();
      const top = $('#harga .prices');
      if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    if (filter) filter.addEventListener('change', () => { page = 1; render(); });

    fetch(CONFIG.priceApi, { cache: 'no-cache' })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(d => {
        if (!d || d.mata_uang !== 'IDR' || !Array.isArray(d.produk)) throw new Error('format');
        const order = {};
        (d.kategori || []).forEach((c, i) => { names[c.kode] = c.nama; order[c.kode] = i; });
        products = d.produk
          .filter(p => p.status === 'OPEN')
          .sort((a, b) => ((order[a.kategori] ?? 1e9) - (order[b.kategori] ?? 1e9))
            || a.kategori.localeCompare(b.kategori) || (a.harga - b.harga) || a.nama.localeCompare(b.nama));
        if (!products.length) throw new Error('kosong');

        if (filter) {
          const cats = [...new Set(products.map(p => p.kategori))];
          filter.innerHTML = '<option value="">Semua kategori</option>' +
            cats.map(c => `<option value="${esc(c)}">${esc(names[c] || c)}</option>`).join('');
          filter.closest('.prices__tools').hidden = false;
        }
        render();
        if (updated) {
          const when = new Date(d.diperbarui);
          updated.textContent = `${num.format(products.length)} produk aktif` +
            (isNaN(when) ? '' : ` · diperbarui ${when.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}`);
        }
      })
      .catch(() => message('Daftar harga sedang tidak dapat dimuat. Harga setiap produk tampil di aplikasi Ngonaroid sebelum Anda membayar.'));
  })();
})();
