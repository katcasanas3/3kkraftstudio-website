// Homepage checks. Run through the Playwright MCP browser (browser_run_code_unsafe
// with this file) against a local server serving docs/ on port 5180.
// Returns { pass, failures[] }.
async (page) => {
  const BASE = 'http://localhost:5180';
  const failures = [];
  const expect = (name, cond, got) => { if (!cond) failures.push(name + ' (got: ' + JSON.stringify(got) + ')'); };
  const browser = page.context().browser();

  // ---- Task 2: hero, products, footer (375px) ----
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/');
  expect('stays on the homepage (no redirect)', new URL(p.url()).pathname === '/', p.url());
  const h1 = await p.textContent('h1').then((t) => t.replace(/ /g, ' ')).catch(() => null);
  expect('h1 headline', h1 && h1.trim() === 'All your wedding paper, in one place 🤍', h1);
  const heroLinks = await p.$$eval('.hero a', (a) => a.map((x) => x.getAttribute('href'))).catch(() => []);
  expect('hero order button', heroLinks.includes('/order-form/'), heroLinks);
  expect('hero message button', heroLinks.includes('https://m.me/3kkraftstudio'), heroLinks);
  const cfgNames = await p.evaluate(() => (window.ORDER_CONFIG ? window.ORDER_CONFIG.products.map((x) => x.name) : []));
  const tiles = await p.$$eval('.ptile', (t) => t.map((x) => ({ href: x.getAttribute('href'), name: x.querySelector('.ptile__name').textContent, price: x.querySelector('.ptile__price').textContent, icon: !!x.querySelector('svg') })));
  expect('12 product tiles', tiles.length === 12 && cfgNames.length === 12, tiles.length);
  expect('tile names match config order', JSON.stringify(tiles.map((t) => t.name)) === JSON.stringify(cfgNames), tiles.map((t) => t.name));
  expect('first tile links to vow booklet', tiles[0] && tiles[0].href === '/order-form/?item=vow-booklet', tiles[0] && tiles[0].href);
  const inv = tiles.find((t) => t.name === 'Wedding invitation');
  expect('invitation tile price', inv && inv.price === 'From ₱120 each · min. 5 pcs', inv && inv.price);
  expect('every tile has an icon', tiles.length > 0 && tiles.every((t) => t.icon), tiles.filter((t) => !t.icon).map((t) => t.name));
  const foot = await p.$$eval('footer a', (a) => a.map((x) => x.getAttribute('href'))).catch(() => []);
  expect('footer facebook', foot.includes('https://www.facebook.com/3kkraftstudio/'), foot);
  expect('footer tiktok', foot.includes('https://www.tiktok.com/@3kkraftstudio'), foot);
  expect('no overflow at 375', !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), 'overflow');
  await p.setViewportSize({ width: 320, height: 700 });
  expect('no overflow at 320', !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), 'overflow');
  expect('no page errors', errs.length === 0, errs);
  await ctx.close();

  // ---- Task 3: services + how it works ----
  {
    const c = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const q = await c.newPage();
    await q.goto(BASE + '/');
    const cards = await q.$$eval('#services .scard', (s) => s.map((x) => ({ h: x.querySelector('h3').textContent.trim(), t: x.textContent })));
    expect('4 service cards', cards.length === 4, cards.length);
    expect('service headings', JSON.stringify(cards.map((x) => x.h)) === JSON.stringify(['Custom designs', 'Wedding invitations', 'Rush orders', 'Shipping']), cards.map((x) => x.h));
    const invCard = cards.find((x) => x.h === 'Wedding invitations');
    expect('invitation card price from config', invCard && invCard.t.includes('₱120') && invCard.t.includes('min. 5'), invCard && invCard.t);
    const ship = cards.find((x) => x.h === 'Shipping');
    const opts = await q.evaluate(() => window.ORDER_CONFIG.shippingOptions);
    expect('shipping card lists options', ship && opts.every((o) => ship.t.includes(o)), ship && ship.t);
    // No repetition: location only in the hero and footer; turnaround and rush once each.
    const all = await q.innerText('body');
    const count = (s) => all.split(s).length - 1;
    expect('"Taytay" appears once (footer only)', count('Taytay') === 1, count('Taytay'));
    expect('"3–7 days" appears once', count('3–7 days') === 1, count('3–7 days'));
    expect('rush mentioned once', count('ush orders') === 1, count('ush orders'));
    expect('"Start your order" appears twice (hero + closing)', count('Start your order') === 2, count('Start your order'));
    const steps = await q.$$eval('#how .how__step h3', (s) => s.map((x) => x.textContent.trim()));
    expect('how-it-works steps', JSON.stringify(steps) === JSON.stringify(['Choose your items', 'Add the details', 'Pay the 50% downpayment', 'We confirm everything', 'We make it (3–7 days)', 'We ship it']), steps);
    expect('no overflow (services)', !(await q.evaluate(() => document.documentElement.scrollWidth > innerWidth)), 'overflow');
    await c.close();
  }

  // ---- Task 4: gallery ----
  {
    const c = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const q = await c.newPage();
    await q.goto(BASE + '/');
    const ph = await q.$$eval('#gallery .gph', (x) => x.map((e) => e.textContent.trim()));
    expect('6 placeholders when no photos', ph.length === 6, ph.length);
    expect('placeholder label', ph.every((t) => t === 'Photos coming soon'), ph);
    expect('no gallery images when empty', (await q.$$eval('#gallery img', (x) => x.length)) === 0, 'imgs');
    await c.close();

    const c2 = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const q2 = await c2.newPage();
    await q2.route('**/gallery.js', (r) => r.fulfill({ contentType: 'text/javascript', body: "window.GALLERY = [{ src: '/order-form/assets/logo.png', alt: 'test photo' }];" }));
    await q2.goto(BASE + '/');
    const imgs = await q2.$$eval('#gallery img', (x) => x.map((e) => ({ alt: e.alt, lazy: e.getAttribute('loading') })));
    expect('one photo renders', imgs.length === 1 && imgs[0].alt === 'test photo' && imgs[0].lazy === 'lazy', imgs);
    expect('no placeholders with photos', (await q2.$$eval('#gallery .gph', (x) => x.length)) === 0, 'placeholders');
    await c2.close();
  }

  // ---- Task 5: meta, closing CTA, no-JS ----
  {
    const c = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const q = await c.newPage();
    await q.goto(BASE + '/');
    const meta = await q.evaluate(() => ({
      title: document.title,
      desc: document.querySelector('meta[name="description"]')?.content,
      ogTitle: document.querySelector('meta[property="og:title"]')?.content,
      ogDesc: document.querySelector('meta[property="og:description"]')?.content,
      ogImage: document.querySelector('meta[property="og:image"]')?.content,
      canonical: document.querySelector('link[rel="canonical"]')?.href,
    }));
    expect('title', meta.title === '3K Kraft Studio · Custom Wedding Stationery', meta.title);
    expect('description', !!meta.desc && meta.desc.includes('Taytay, Rizal'), meta.desc);
    expect('og:title', meta.ogTitle === '3K Kraft Studio · Custom Wedding Stationery', meta.ogTitle);
    expect('og:description', !!meta.ogDesc, meta.ogDesc);
    expect('og:image', meta.ogImage === 'https://3kkraftstudio.com/order-form/assets/logo.png', meta.ogImage);
    expect('canonical', meta.canonical === 'https://3kkraftstudio.com/', meta.canonical);
    const cta = await q.$$eval('.cta a', (a) => a.map((x) => x.getAttribute('href'))).catch(() => []);
    expect('closing CTA links to order form', cta.includes('/order-form/'), cta);
    await c.close();

    const c2 = await browser.newContext({ viewport: { width: 375, height: 812 }, javaScriptEnabled: false });
    const q2 = await c2.newPage();
    await q2.goto(BASE + '/');
    expect('no-JS: hero visible', await q2.isVisible('.hero h1'), false);
    expect('no-JS: order button visible', await q2.isVisible('.hero a[href="/order-form/"]'), false);
    expect('no-JS: footer facebook visible', await q2.isVisible('footer a[href="https://www.facebook.com/3kkraftstudio/"]'), false);
    const bodyText = await q2.innerText('body');
    expect('no-JS: product fallback text is shown', bodyText.includes('See all our products in the order form'), bodyText.slice(0, 200));
    expect('no-JS: "What we do" (needs JS) is hidden', !(await q2.isVisible('#services')), 'visible');
    expect('no-JS: "Our work" (needs JS) is hidden', !(await q2.isVisible('#gallery')), 'visible');
    await c2.close();
  }

  // ---- Final-review fix: homepage works if shared.js fails to load ----
  {
    const c = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const q = await c.newPage();
    const e2 = []; q.on('pageerror', (e) => e2.push(e.message));
    await q.route('**/order-form/shared.js', (r) => r.fulfill({ status: 404, body: '' }));
    await q.goto(BASE + '/');
    const n = await q.$$eval('.ptile', (t) => t.length);
    expect('homepage tiles without shared.js', n === 12, n);
    expect('no page errors without shared.js (home)', e2.length === 0, e2);
    await c.close();
  }

  // ---- Restyle: elegant hero, playful sections, animation ----
  {
    const c = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const q = await c.newPage();
    const e3 = []; q.on('pageerror', (e) => e3.push(e.message));
    await q.goto(BASE + '/');
    expect('hero accent "in one place"', (await q.textContent('.hero h1 em').catch(() => null)) === 'in one place', await q.textContent('.hero h1 em').catch(() => null));
    expect('hero wavy line', await q.isVisible('.hero .wave'), false);
    expect('services band has no card boxes', await q.$eval('#services .scard', (e) => getComputedStyle(e).borderTopWidth === '0px' && getComputedStyle(e).backgroundColor === 'rgba(0, 0, 0, 0)'), 'boxed');
    expect('product tiles are colour-tinted', new Set(await q.$$eval('.ptile', (t) => t.map((x) => getComputedStyle(x).backgroundColor))).size >= 5, 'not tinted');
    const ctaBg = await q.$eval('.cta', (e) => getComputedStyle(e).backgroundColor);
    expect('closing band is button pink', ctaBg === 'rgb(212, 42, 99)', ctaBg);
    // reveal-on-scroll: sections start hidden only when JS is on, and show once scrolled to
    const before = await q.$eval('#products', (e) => e.classList.contains('reveal') && !e.classList.contains('in'));
    expect('products waits to reveal', before, before);
    await q.$eval('#products', (e) => e.scrollIntoView());
    await q.waitForTimeout(900);
    const after = await q.$eval('#products', (e) => e.classList.contains('in') && getComputedStyle(e).opacity === '1');
    expect('products revealed after scroll', after, after);
    expect('no overflow (restyle 375)', !(await q.evaluate(() => document.documentElement.scrollWidth > innerWidth)), 'overflow');
    await q.setViewportSize({ width: 320, height: 700 });
    expect('no overflow (restyle 320)', !(await q.evaluate(() => document.documentElement.scrollWidth > innerWidth)), 'overflow');
    expect('no page errors (restyle)', e3.length === 0, e3);
    await c.close();

    // reduced motion: everything visible immediately, no animations
    const c2 = await browser.newContext({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });
    const q2 = await c2.newPage();
    await q2.goto(BASE + '/');
    const hidden = await q2.$$eval('main section', (s) => s.filter((x) => getComputedStyle(x).opacity !== '1').length);
    expect('reduced motion: nothing hidden', hidden === 0, hidden);
    await c2.close();

    // no JS: sections never hidden by the reveal styles
    const c3 = await browser.newContext({ viewport: { width: 375, height: 812 }, javaScriptEnabled: false });
    const q3 = await c3.newPage();
    await q3.goto(BASE + '/');
    const hid3 = await q3.$$eval('#how, #products, .cta', (s) => s.filter((x) => getComputedStyle(x).opacity !== '1').length);
    expect('no-JS: sections fully visible', hid3 === 0, hid3);
    await c3.close();
  }

  // ---- No orphan words: CSS where supported, nbsp fallback elsewhere ----
  {
    const c = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const q = await c.newPage();
    await q.goto(BASE + '/');
    const wraps = await q.evaluate(() => ['.hero__lead', '#services .scard p', '.cta p', '#gallery-title']
      .map((s) => getComputedStyle(document.querySelector(s)).textWrap || getComputedStyle(document.querySelector(s)).textWrapStyle));
    expect('text-wrap set on text (lead, card, cta, heading)', wraps.slice(0, 3).every((w) => /pretty/.test(w)) && /balance/.test(wraps[3]), wraps);
    for (const path of ['/order-form/']) {
      await q.goto(BASE + path);
      const w = await q.evaluate(() => getComputedStyle(document.querySelector('p')).textWrap || getComputedStyle(document.querySelector('p')).textWrapStyle);
      expect('order form paragraphs use text-wrap pretty', /pretty/.test(w), w);
    }
    await c.close();

    // Older browsers (no text-wrap): the last two words are joined with a non-breaking space
    const c2 = await browser.newContext({ viewport: { width: 375, height: 812 } });
    await c2.addInitScript(() => { const orig = CSS.supports.bind(CSS); CSS.supports = (a, b) => (/text-wrap/.test(a) ? false : orig(a, b)); });
    const q2 = await c2.newPage();
    const e4 = []; q2.on('pageerror', (e) => e4.push(e.message));
    await q2.goto(BASE + '/');
    await q2.waitForTimeout(300);
    const lead = await q2.textContent('.hero__lead');
    expect('fallback: lead ends "more!" glued', /and more!$/.test(lead), lead);
    const card = await q2.textContent('#services .scard p');
    expect('fallback: rendered card text glued', / \S+$/.test(card.trim()), card);
    await q2.goto(BASE + '/order-form/?item=invitation');
    await q2.click('#next-btn');
    await q2.waitForTimeout(300);
    const hint = await q2.textContent('[data-product="invitation"] .field-heading .field__hint');
    expect('fallback: order form text glued', / \S+$/.test(hint), hint);
    expect('fallback: no page errors', e4.length === 0, e4);
    await c2.close();
  }

  // ---- later tasks append their checks below ----

  return { pass: failures.length === 0, failures };
}
