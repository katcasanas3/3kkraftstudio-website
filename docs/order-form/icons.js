/* Line icons for each product, keyed by product id (or a product's `icon` setting).
   Drawn on a 48×48 grid; the outline uses the text colour and the soft fill uses a
   tint of the logo colours. A product without an icon here simply shows none. */
(function () {
  'use strict';
  const T = {
    blush: '#FBD5E2', sage: '#DCE6C6', aqua: '#CFEDEC',
    sun: '#FEEDB0', tangerine: '#FDD9A3', pink: '#F8B7CB', silver: '#E4DFDA',
  };
  const heart = (x, y, s, fill) =>
    `<path d="M${x} ${y + s * 0.9}c-${s * 1.3}-${s * 0.85}-${s * 1.9}-${s * 1.45}-${s * 1.9}-${s * 2.15}a${s * 0.9} ${s * 0.9} 0 0 1 ${s * 1.9}-${s * 0.5}a${s * 0.9} ${s * 0.9} 0 0 1 ${s * 1.9} ${s * 0.5}c0 ${s * 0.7}-${s * 0.6} ${s * 1.3}-${s * 1.9} ${s * 2.15}z" fill="${fill}"/>`;

  window.ORDER_ICONS = {
    'vow-booklet': `
      <path d="M24 13c-4.5-3-10.5-3.6-17-2.6v26c6.5-1 12.5-.4 17 2.6 4.5-3 10.5-3.6 17-2.6v-26c-6.5-1-12.5-.4-17 2.6z" fill="${T.blush}"/>
      <path d="M24 13v26"/>
      <path d="M11 18.5c3.5-.4 6.5 0 9 1.2M11 23.5c3.5-.4 6.5 0 9 1.2M11 28.5c3.5-.4 6.5 0 9 1.2"/>
      ${heart(32.5, 22, 3, '#fff')}`,
    'menu-card': `
      <rect x="13" y="5" width="22" height="38" rx="2.5" fill="${T.sage}"/>
      <path d="M19 12h10M24 17v0"/>
      <path d="M18 22h12M19.5 27h9M18 32h12M20.5 37h7"/>`,
    // Tall, slim money envelope with line-art couple and "with love" script (as on the real product)
    'money-envelope': `
      <rect x="13" y="4" width="22" height="40" rx="1.5" fill="${T.blush}"/>
      <path d="M13 9.5h22"/>
      <circle cx="29.5" cy="17" r="2.3"/>
      <path d="M29.5 19.5c-1.6 2.6-1.4 5.6.3 7.6-1.4 4.6-4.2 8.6-8.6 11.6 4-.9 8-1.1 12.3-.7"/>
      <path d="M16.5 26.5h5M16.8 31.5c1-1.6 2.4-1.6 2.2.2-.2 1.5 1.3 1 2-.2.7 1.2 1.9 1.3 2.8 0"/>`,
    'note-card': `
      <path d="M14 8l-4.5 3.2v30.3L14 38.5z" fill="#fff"/>
      <rect x="14" y="8" width="22" height="30.5" rx="2" fill="${T.aqua}"/>
      <path d="M19.5 18c2.5-2.5 6.5-2.5 9 0M20 24h8M21.5 28.5h5"/>`,
    // Folded tent place card: capitals first name + script surname (as on the real product)
    'place-card': `
      <path d="M8 18l4-6h28l-1 6" fill="${T.silver}"/>
      <path d="M8 18h31l2 18H6z" fill="${T.sun}"/>
      <path d="M13 24.5h21"/>
      <path d="M19 30.5c1-1.8 2.6-1.8 2.4 0-.2 1.6 1.4 1.1 2.1-.2.8 1.3 2 1.4 3 0 .7 1.2 1.8 1.2 2.6.2"/>`,
    'place-card-photo': `
      <path d="M8 18l4-6h28l-1 6" fill="${T.silver}"/>
      <path d="M8 18h31l2 18H6z" fill="${T.tangerine}"/>
      <rect x="11.5" y="21.5" width="9" height="10" rx="1" fill="#fff"/>
      <path d="M12 31l2.8-3 2 2 1.4-1.4 2.3 2.4"/>
      <path d="M24 25h12M24.5 30c1-1.6 2.3-1.6 2.1 0-.2 1.4 1.2 1 1.9-.2.7 1.2 1.8 1.2 2.5 0"/>`,
    'postcard': `
      <rect x="5" y="11" width="38" height="26" rx="2.5" fill="${T.aqua}"/>
      <rect x="32" y="15" width="7" height="8" rx="1" fill="#fff"/>
      <path d="M26 16v17M9.5 20h12M9.5 25h12M9.5 30h8M29.5 28h9.5M29.5 32h7"/>`,
    // Portrait scratch card with rounded corners, script heading and a gold scratch circle
    'scratch-card': `
      <rect x="11" y="5" width="26" height="38" rx="4.5" fill="${T.sage}"/>
      <path d="M15.5 11.5c1.2-1.6 2.8-1.6 2.6 0-.2 1.5 1.4 1.1 2.1-.2.8 1.3 2 1.4 3 0M18 15.5c1-1.4 2.5-1.4 2.3 0-.2 1.3 1.3 1 2-.2.7 1.2 2 1.3 3 0 .8 1 2 1 3 0"/>
      <circle cx="24" cy="25" r="6" fill="#F6D46B"/>
      <path d="M17.5 35h13M20.5 38.5h7"/>`,
    // Gift tag with clipped corners, eyelet, ribbon and "thank you" script (as on the real product)
    'thank-you-tag': `
      <path d="M16 13l4-5h8l4 5v29a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 16 42z" fill="${T.sage}"/>
      <circle cx="24" cy="12.5" r="2" fill="#fff"/>
      <path d="M24 10.5c-2-3.5-6-5-9-3.5M24 10.5c3-2.5 7.5-3 10-1" stroke="#3E7A55"/>
      <circle cx="24" cy="22" r="4.2" fill="#fff"/>
      <path d="M19.5 31c1-1.6 2.4-1.6 2.2 0-.2 1.4 1.3 1 2-.2.7 1.2 1.9 1.3 2.8 0 .6 1 1.6 1 2.3 0M20.5 36h7"/>`,
    'wedding-fan': `
      <path d="M24 37L6.8 19.7A24.4 24.4 0 0 1 41.2 19.7z" fill="${T.sun}"/>
      <path d="M24 37L13.5 14M24 37l0-25.5M24 37l10.5-23"/>
      <path d="M24 37v6.5"/>
      <circle cx="24" cy="37" r="1.6" fill="#fff"/>`,
    // Open envelope holding layered arch-shaped cards (as on the real product)
    'invitation': `
      <path d="M5 21L24 7l19 14v19H5z" fill="#E6DDF3"/>
      <path d="M13.5 36V22a10.5 10.5 0 0 1 21 0v14z" fill="${T.aqua}"/>
      <path d="M17 36V23a7 7 0 0 1 14 0v13z" fill="${T.pink}"/>
      <path d="M20.5 36V24.5a3.5 3.5 0 0 1 7 0V36z" fill="${T.sage}"/>
      <path d="M5 27.5l19 10 19-10V40H5z" fill="#E6DDF3"/>`,
    // "Others": a blank card with a plus, for anything not listed
    'others': `
      <rect x="9" y="8" width="30" height="32" rx="3" fill="${T.aqua}"/>
      <circle cx="24" cy="24" r="7.5" fill="#fff"/>
      <path d="M24 20v8M20 24h8"/>
      <path d="M37 5.5v4M35 7.5h4M11.5 38.5v3M10 40h3"/>`,
  };

  /* Returns an <svg> element for a product, or null. */
  window.orderIcon = function (product, size) {
    const body = window.ORDER_ICONS[product.icon || product.id];
    if (!body) return null;
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 48 48');
    s.setAttribute('width', size || 40);
    s.setAttribute('height', size || 40);
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('fill', 'none');
    s.setAttribute('stroke', '#3A2E33');
    s.setAttribute('stroke-width', '1.8');
    s.setAttribute('stroke-linecap', 'round');
    s.setAttribute('stroke-linejoin', 'round');
    s.innerHTML = body;
    return s;
  };
})();
