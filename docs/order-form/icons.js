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
    'money-envelope': `
      <rect x="5" y="12" width="38" height="25" rx="3" fill="${T.pink}"/>
      <path d="M6 14l18 12.5L42 14"/>
      <circle cx="24" cy="27" r="3.6" fill="#fff"/>`,
    'note-card': `
      <path d="M14 8l-4.5 3.2v30.3L14 38.5z" fill="#fff"/>
      <rect x="14" y="8" width="22" height="30.5" rx="2" fill="${T.aqua}"/>
      <path d="M19.5 18c2.5-2.5 6.5-2.5 9 0M20 24h8M21.5 28.5h5"/>`,
    'place-card': `
      <path d="M8 31.5l-3 5h38l-3-5" fill="${T.silver}"/>
      <rect x="8" y="17" width="32" height="14.5" rx="2" fill="${T.sun}"/>
      <path d="M15 24.3h18"/>`,
    'place-card-photo': `
      <path d="M8 31.5l-3 5h38l-3-5" fill="${T.silver}"/>
      <rect x="8" y="15" width="32" height="16.5" rx="2" fill="${T.tangerine}"/>
      <rect x="12" y="18.5" width="9.5" height="9.5" rx="1.2" fill="#fff"/>
      <path d="M12.5 27l3-3.2 2.2 2.2 1.6-1.6 2.2 2.6"/>
      <path d="M25 21.5h10.5M25 25.5h7.5"/>`,
    'postcard': `
      <rect x="5" y="11" width="38" height="26" rx="2.5" fill="${T.aqua}"/>
      <rect x="32" y="15" width="7" height="8" rx="1" fill="#fff"/>
      <path d="M26 16v17M9.5 20h12M9.5 25h12M9.5 30h8M29.5 28h9.5M29.5 32h7"/>`,
    'scratch-card': `
      <rect x="5" y="12" width="38" height="24" rx="3" fill="${T.sage}"/>
      <rect x="12" y="19" width="24" height="10" rx="5" fill="${T.silver}"/>
      <path d="M17 26.5l3.5-5M22 26.5l3.5-5M27 26.5l3.5-5"/>
      <path d="M38.5 7v4M36.5 9h4"/>`,
    'thank-you-card': `
      <rect x="12" y="6" width="24" height="36" rx="2.5" fill="${T.blush}"/>
      ${heart(24, 19.5, 4, '#fff')}
      <path d="M18 30h12M20 34.5h8"/>`,
    'wedding-fan': `
      <path d="M24 37L6.8 19.7A24.4 24.4 0 0 1 41.2 19.7z" fill="${T.sun}"/>
      <path d="M24 37L13.5 14M24 37l0-25.5M24 37l10.5-23"/>
      <path d="M24 37v6.5"/>
      <circle cx="24" cy="37" r="1.6" fill="#fff"/>`,
    'invitation': `
      <rect x="11" y="6" width="26" height="22" rx="1.5" fill="#fff"/>
      ${heart(24, 14.5, 3, T.pink)}
      <path d="M17 21h14"/>
      <path d="M6 20.5v17.5a2 2 0 0 0 2 2h32a2 2 0 0 0 2-2V20.5L24 32z" fill="${T.pink}"/>
      <path d="M6 38.5l13-10M42 38.5l-13-10"/>`,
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
