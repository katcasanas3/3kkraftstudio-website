/* Price formatting shared by the order form and the homepage,
   so both always show prices the same way. */
(function () {
  'use strict';
  const pesoWhole = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 });
  const pesoCents = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /* ₱10, ₱92.50 */
  window.orderPeso = (n) => (Number.isInteger(n) ? pesoWhole : pesoCents).format(n);

  /* "₱10 each", "From ₱120 each · min. 5 pcs", "Quote · min. 5 pcs", "Price on request" */
  window.orderPriceLabel = function (p) {
    if (p.quoteOnly) {
      const min = p.min > 1 ? 'min. ' + p.min + ' pcs' : '';
      if (p.fromPrice) return 'From ' + window.orderPeso(p.fromPrice) + ' each' + (min ? ' · ' + min : '');
      return min ? 'Quote · ' + min : 'Price on request';
    }
    return window.orderPeso(p.price) + ' each';
  };
})();
