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

  // ---- later tasks append their checks below ----

  return { pass: failures.length === 0, failures };
}
