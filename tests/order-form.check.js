// Order form checks. Run through the Playwright MCP browser (browser_run_code_unsafe
// with this file) against a local server serving docs/ on port 5180.
// Returns { pass, failures[] }.
async (page) => {
  const BASE = 'http://localhost:5180';
  const failures = [];
  const expect = (name, cond, got) => { if (!cond) failures.push(name + ' (got: ' + JSON.stringify(got) + ')'); };
  const ctx = await page.context().browser().newContext({ viewport: { width: 375, height: 812 } });
  const open = async (path) => {
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(BASE + path);
    await p.waitForSelector('.tile');
    return { p, errs };
  };

  // ?item=<id> pre-selects that product
  {
    const { p, errs } = await open('/order-form/?item=scratch-card');
    const checked = await p.isChecked('#sel-scratch-card');
    expect('item=scratch-card is checked', checked, checked);
    const sub = (await p.textContent('#bar-subtotal')).trim();
    expect('subtotal is ₱10', sub === '₱10', sub);
    expect('no page errors (scratch-card)', errs.length === 0, errs);
    await p.close();
  }
  // ?item=invitation respects min 5
  {
    const { p, errs } = await open('/order-form/?item=invitation');
    expect('invitation is checked', await p.isChecked('#sel-invitation'), false);
    await p.click('#next-btn');
    const q = await p.inputValue('#invitation__qty').catch(() => null);
    expect('invitation qty is 5', q === '5', q);
    const line = await p.textContent('[data-product="invitation"] .qty-line__total').catch(() => null);
    expect('invitation line From ₱600', line === 'From ₱600 · to be quoted', line);
    expect('no page errors (invitation)', errs.length === 0, errs);
    await p.close();
  }
  // invitation fields: sections, time, entourage, no duplicate notes box
  {
    const { p, errs } = await open('/order-form/?item=invitation');
    await p.click('#next-btn');
    const pg = '[data-product="invitation"]';
    const heads = await p.$$eval(pg + ' .field-heading h3', (h) => h.map((x) => x.textContent));
    expect('invitation section headings', JSON.stringify(heads) === JSON.stringify(['The finer details', 'The entourage']), heads);
    for (const id of ['time', 'ceremony', 'reception', 'website', 'motif', 'monogram', 'dresscode', 'gifts', 'additional',
      'groomparents', 'brideparents', 'principal', 'bestman', 'maidofhonor', 'secondary', 'groomsmen', 'bridesmaids',
      'ringbearer', 'biblebearer', 'coinbearer', 'flowergirls', 'littlegroom', 'littlebride']) {
      expect('invitation has field ' + id, await p.$(pg + ' [data-key="invitation__' + id + '"]') !== null, id);
    }
    expect('time is a time input', (await p.getAttribute('#invitation__time', 'type', { timeout: 2000 }).catch(() => null)) === 'time', null);
    expect('no generic notes box on invitation', (await p.$('[data-key="invitation__note"]')) === null, 'present');
    await p.fill('#invitation__groom', 'Juan'); await p.fill('#invitation__bride', 'Maria');
    await p.fill('#invitation__date', '2027-06-12'); await p.fill('#invitation__time', '15:30');
    await p.fill('#invitation__ceremony', 'St. Jerome Parish'); await p.fill('#invitation__reception', 'Hacienda Isabella');
    await p.click('#next-btn');
    const onCustomer = await p.isVisible('#fullName').catch(() => false);
    expect('entourage optional: can continue', onCustomer, onCustomer);
    // submit (backend stubbed) and read what would be emailed
    let body = null;
    await p.route('https://script.google.com/**', (r) => { body = JSON.parse(r.request().postData()); r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"orderId":"T1"}' }); });
    await p.fill('#fullName', 'Ana Cruz'); await p.fill('#contact', '09171234567'); await p.fill('#address', '1 Rizal Ave, Taytay, Rizal');
    await p.check('input[name="shipping"] >> nth=0');
    await p.click('#next-btn');
    await p.click('#next-btn');
    await p.waitForSelector('#done-view:not([hidden])', { timeout: 15000 }).catch(() => {});
    const det = body ? Object.fromEntries(body.items[0].details.map((d) => [d.label, d.value])) : {};
    expect('time sent as 3:30 PM', det['Wedding time'] === '3:30 PM', det['Wedding time']);
    expect('ceremony sent', det['Ceremony venue'] === 'St. Jerome Parish', det['Ceremony venue']);
    expect('no page errors (invitation fields)', errs.length === 0, errs);
    await p.close();
  }
  // unknown id selects nothing, no errors
  {
    const { p, errs } = await open('/order-form/?item=nope');
    const n = await p.$$eval('.tile__input:checked', (x) => x.length);
    expect('unknown item selects nothing', n === 0, n);
    expect('no page errors (unknown)', errs.length === 0, errs);
    await p.close();
  }
  // shared price labels still render the same
  {
    const { p } = await open('/order-form/');
    const labels = await p.$$eval('.tile', (t) => Object.fromEntries(t.map((x) => [x.getAttribute('for'), x.querySelector('.tile__price').textContent])));
    expect('place card label', labels['sel-place-card'] === '₱10 each', labels['sel-place-card']);
    expect('invitation label', labels['sel-invitation'] === 'From ₱120 each · min. 5 pcs', labels['sel-invitation']);
    expect('others label', labels['sel-others'] === 'Price on request', labels['sel-others']);
    await p.close();
  }
  // shared.js missing (stale cache / failed request): the form must still work
  {
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.route('**/order-form/shared.js', (r) => r.fulfill({ status: 404, body: '' }));
    await p.goto(BASE + '/order-form/');
    const n = await p.$$eval('.tile', (t) => t.length).catch(() => 0);
    expect('form renders without shared.js', n === 12, n);
    const label = await p.textContent('label[for="sel-place-card"] .tile__price').catch(() => null);
    expect('price label without shared.js', label === '₱10 each', label);
    expect('no page errors without shared.js', errs.length === 0, errs);
    await p.close();
  }
  await ctx.close();
  return { pass: failures.length === 0, failures };
}
