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
  const h1 = await p.textContent('h1').catch(() => null);
  expect('h1 headline', h1 && h1.trim() === 'Custom wedding stationery, handmade in Taytay, Rizal', h1);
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
    expect('shipping card lists options + Taytay', ship && opts.every((o) => ship.t.includes(o)) && ship.t.includes('Taytay, Rizal'), ship && ship.t);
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

  // ---- later tasks append their checks below ----

  return { pass: failures.length === 0, failures };
}
