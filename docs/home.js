/* Homepage: builds the product grid (and later sections) from the order form's
   settings, so products, prices and icons always match /order-form/. */
(function () {
  'use strict';
  const C = window.ORDER_CONFIG;
  const $ = (id) => document.getElementById(id);

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* One tile per product: icon, name, price. Tapping opens the order form with it picked. */
  function renderProducts(mount) {
    C.products.forEach((p) => {
      const a = el('a', 'ptile');
      a.href = '/order-form/?item=' + encodeURIComponent(p.id);
      const icon = window.orderIcon && window.orderIcon(p, 48);
      if (icon) { const wrap = el('span', 'ptile__icon'); wrap.append(icon); a.append(wrap); }
      a.append(el('span', 'ptile__name', p.name), el('span', 'ptile__price', window.orderPriceLabel(p)));
      mount.append(a);
    });
  }

  if (C) renderProducts($('product-tiles'));
  $('year').textContent = new Date().getFullYear();
})();
