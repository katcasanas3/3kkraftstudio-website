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

  /* No orphan words in browsers without CSS text-wrap (e.g. older iPhones):
     join the last two words of each text block with a non-breaking space.
     Also covers text the pages add later (item pages, error messages). */
  (function noOrphans() {
    if (window.CSS && CSS.supports && CSS.supports('text-wrap', 'pretty')) return;
    const BLOCKS = 'h1, h2, h3, h4, p, li, dd, dt, label, legend, figcaption';
    const NBSP = ' ';
    function glue(block) {
      if (block.textContent.trim().split(/\s+/).length < 4) return; // short labels/buttons: leave alone
      const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
      let last = null;
      for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.nodeValue.trim()) last = n;
      if (!last || new RegExp(NBSP + '\\S+\\s*$').test(last.nodeValue)) return; // already joined
      const v = last.nodeValue.replace(/ (\S+\s*)$/, NBSP + '$1');
      if (v !== last.nodeValue) last.nodeValue = v;
    }
    function run(root) {
      if (!root || root.nodeType !== 1) return;
      if (root.matches(BLOCKS)) glue(root);
      root.querySelectorAll(BLOCKS).forEach(glue);
    }
    function start() {
      run(document.body);
      new MutationObserver((list) => list.forEach((m) => {
        const el = m.target.nodeType === 1 ? m.target : m.target.parentElement;
        const block = el && el.closest(BLOCKS);
        if (block) glue(block);
        m.addedNodes.forEach(run);
      })).observe(document.body, { childList: true, subtree: true, characterData: true });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  })();
})();
