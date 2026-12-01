/* Homepage: builds the product grid (and later sections) from the order form's
   settings, so products, prices and icons always match /order-form/. */
(function () {
  'use strict';
  const C = window.ORDER_CONFIG;
  const $ = (id) => document.getElementById(id);
  // shared.js formats prices; fall back to a simple label if it fails to load.
  const priceLabel = window.orderPriceLabel
    || ((p) => (p.quoteOnly ? (p.fromPrice ? 'From ₱' + p.fromPrice + ' each' : 'Price on request') : '₱' + p.price + ' each'));

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* One tile per product: icon, name, price. Tapping opens the order form with it picked. */
  function renderProducts(mount) {
    C.products.forEach((p, i) => {
      const a = el('a', 'ptile');
      a.style.setProperty('--i', i); // staggers the pop-in animation
      a.href = '/order-form/?item=' + encodeURIComponent(p.id);
      const icon = window.orderIcon && window.orderIcon(p, 48);
      if (icon) { const wrap = el('span', 'ptile__icon'); wrap.append(icon); a.append(wrap); }
      a.append(el('span', 'ptile__name', p.name), el('span', 'ptile__price', priceLabel(p)));
      mount.append(a);
    });
  }

  /* Small line icons for the service cards, in the same style as the product icons. */
  const SERVICE_ICONS = {
    design: '<path d="M10 38l4-12L32 8l8 8-18 18z" fill="#FBD5E2"/><path d="M28 12l8 8M10 38l12-4"/><path d="M39 30v6M36 33h6M33 40v3M31.5 41.5h3"/>',
    rush: '<circle cx="24" cy="26" r="15" fill="#FEEDB0"/><path d="M24 17v9l6 4M20 6h8M24 6v5"/>',
    shipping: '<path d="M5 14h24v20H5z" fill="#CFEDEC"/><path d="M29 20h8l6 7v7H29z" fill="#fff"/><circle cx="13" cy="36" r="3.5" fill="#fff"/><circle cx="36" cy="36" r="3.5" fill="#fff"/>',
  };
  function svgIcon(body) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('width', 44); s.setAttribute('height', 44);
    s.setAttribute('aria-hidden', 'true'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', '#3A2E33');
    s.setAttribute('stroke-width', '1.8'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
    s.innerHTML = body;
    return s;
  }

  /* Service cards. Invitation price and shipping options come from the order form settings. */
  function renderServices(mount) {
    const inv = C.products.find((p) => p.id === 'invitation');
    const ship = C.shippingOptions || [];
    const cards = [
      { icon: svgIcon(SERVICE_ICONS.design), title: 'Custom designs', text: 'Send us your inspiration photos and we\'ll design around them.' },
      { icon: inv && window.orderIcon ? window.orderIcon(inv, 44) : null, title: 'Wedding invitations',
        text: 'Designed for your wedding and quoted per order.' + (inv ? ' ' + priceLabel(inv) + '.' : '') },
      { icon: svgIcon(SERVICE_ICONS.rush), title: 'Rush orders', text: 'Need it sooner? We can rush it, subject to availability.' },
      { icon: svgIcon(SERVICE_ICONS.shipping), title: 'Shipping',
        text: 'We ship via ' + ship.join(' or ') + '. The shipping fee depends on your location.' },
    ];
    cards.forEach((c) => {
      const card = el('article', 'scard');
      const ic = el('span', 'scard__icon');
      if (c.icon) ic.append(c.icon);
      card.append(ic, el('h3', null, c.title), el('p', null, c.text));
      mount.append(card);
    });
  }

  /* Gallery from gallery.js; until photos are added, show "coming soon" tiles. */
  function renderGallery(mount) {
    const photos = (window.GALLERY || []).filter((g) => g && g.src);
    if (photos.length) {
      photos.forEach((g) => {
        const fig = el('figure', 'gitem');
        const img = el('img');
        img.src = g.src; img.alt = g.alt || ''; img.loading = 'lazy'; img.decoding = 'async';
        fig.append(img);
        mount.append(fig);
      });
      return;
    }
    const sample = ['money-envelope', 'invitation', 'place-card', 'scratch-card', 'thank-you-tag', 'vow-booklet'];
    const tints = ['#FBD5E2', '#DCE6C6', '#CFEDEC', '#FEEDB0', '#FDD9A3', '#FBD5E2'];
    sample.forEach((id, i) => {
      const tile = el('div', 'gph');
      tile.style.background = tints[i];
      const p = C && C.products.find((x) => x.id === id);
      const icon = p && window.orderIcon ? window.orderIcon(p, 56) : null;
      if (icon) tile.append(icon);
      tile.append(el('span', null, 'Photos coming soon'));
      mount.append(tile);
    });
  }

  if (C) {
    renderProducts($('product-tiles'));
    renderServices($('service-cards'));
  }
  renderGallery($('gallery-grid'));

  /* Scroll reveal: sections below the fold fade up as they come into view.
     Skipped for reduced-motion users and browsers without IntersectionObserver;
     sections already on screen are left alone so nothing flickers. */
  (function reveal() {
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    document.querySelectorAll('main > section').forEach((s) => {
      if (s.getBoundingClientRect().top < innerHeight) return; // already visible
      s.classList.add('reveal');
      io.observe(s);
    });
  })();
  $('year').textContent = new Date().getFullYear();
})();
