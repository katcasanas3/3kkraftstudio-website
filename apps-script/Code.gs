/* =====================================================================
   ORDER RECEIVER: Google Apps Script, bound to your orders Google Sheet.
   Saves uploads to Google Drive, adds one row per order, emails you.
   Setup steps are in README.md.
   ===================================================================== */

// ---- EDIT THESE -------------------------------------------------------
const OWNER_EMAIL = 'you@example.com'; // where order emails go (comma-separate for several)
const BUSINESS_NAME = '3K Kraft Studio';
// -----------------------------------------------------------------------

const SHEET_NAME = 'Orders';
const HEADERS = [
  'Timestamp', 'Order ID', 'Full name', 'Contact number', 'Address',
  'Shipping', 'Items', 'Item details', 'Invitation qty', 'Est. subtotal (PHP)',
  '50% downpayment (PHP)', 'Proof of payment', 'Order files folder', 'Notes', 'Status',
];
const COL = Object.fromEntries(HEADERS.map((h, i) => [h, i + 1]));
const MAX_FILES = 80;

/** Run once from the editor: creates the header row and the Drive folder, and asks for permissions. */
function setup() {
  const sheet = getSheet_();
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('FOLDER_ID')) {
    const folder = DriveApp.createFolder(BUSINESS_NAME + ' - Orders');
    props.setProperty('FOLDER_ID', folder.getId());
  }
  MailApp.getRemainingDailyQuota(); // triggers the email permission prompt
  Logger.log('Sheet ready: ' + sheet.getParent().getUrl());
  Logger.log('Orders folder: ' + DriveApp.getFolderById(props.getProperty('FOLDER_ID')).getUrl());
}

function doGet() {
  return json_({ ok: true, message: 'Order endpoint is running.' });
}

function doPost(e) {
  let data;
  let rowIndex = 0;
  let sheet;
  try {
    data = JSON.parse(e.postData.contents);
    validate_(data);
    sheet = getSheet_();

    // 1. Reserve a row under a lock so a double-tap or retry can never create two rows.
    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      if (findOrder_(sheet, data.orderId)) {
        return json_({ ok: true, orderId: data.orderId, duplicate: true });
      }
      const placeholder = HEADERS.map(() => '');
      placeholder[COL['Timestamp'] - 1] = new Date();
      placeholder[COL['Order ID'] - 1] = data.orderId;
      placeholder[COL['Full name'] - 1] = safe_(data.customer.fullName);
      placeholder[COL['Status'] - 1] = 'Processing...';
      sheet.appendRow(placeholder);
      rowIndex = sheet.getLastRow();
    } finally {
      lock.releaseLock();
    }

    // 2. Save uploaded files into a folder for this order.
    const root = DriveApp.getFolderById(getFolderId_());
    const folder = root.createFolder(data.orderId + ' - ' + clean_(data.customer.fullName));
    const saved = saveFiles_(folder, data.files || []);

    // 3. Fill in the full row.
    const row = buildRow_(data, saved, folder);
    sheet.getRange(rowIndex, 1, 1, row.length).setValues([row]);

    // 4. Email (an email problem must not lose the order).
    try {
      sendEmail_(data, saved, folder);
    } catch (mailErr) {
      console.error('Email failed', mailErr);
      sheet.getRange(rowIndex, COL['Status']).setValue('New (email failed)');
    }

    return json_({ ok: true, orderId: data.orderId });
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    if (sheet && rowIndex) {
      sheet.getRange(rowIndex, COL['Status']).setValue('ERROR: ' + String(err).slice(0, 200));
    }
    return json_({ ok: false, error: 'Sorry, something went wrong on our side (' + String(err.message || err).slice(0, 120) + ').' });
  }
}

/* ------------------------------------------------------------------ helpers */

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#F3EEE9');
    sheet.getRange('I:I').setWrap(true);
    sheet.setColumnWidth(COL['Item details'], 380);
  }
  return sheet;
}

function getFolderId_() {
  const id = PropertiesService.getScriptProperties().getProperty('FOLDER_ID');
  if (!id) throw new Error('Run setup() once in the Apps Script editor first');
  return id;
}

function validate_(d) {
  if (!d || typeof d !== 'object') throw new Error('Empty order');
  if (!/^ORD-\d{6}-[A-Z0-9]{4,8}$/.test(String(d.orderId || ''))) throw new Error('Bad order ID');
  const c = d.customer || {};
  ['fullName', 'contact', 'address'].forEach((k) => {
    if (!String(c[k] || '').trim()) throw new Error('Missing ' + k);
  });
  if (!Array.isArray(d.items) || !d.items.length) throw new Error('No items');
  if ((d.files || []).length > MAX_FILES) throw new Error('Too many files');
}

function findOrder_(sheet, orderId) {
  if (sheet.getLastRow() < 2) return false;
  return !!sheet.getRange(2, COL['Order ID'], sheet.getLastRow() - 1, 1)
    .createTextFinder(orderId).matchEntireCell(true).findNext();
}

function saveFiles_(folder, files) {
  const saved = {}; // key → [{ name, url }]
  files.forEach((f, i) => {
    const prefix = f.key === 'proof' ? 'proof-of-payment' : f.key.replace('/', '-');
    const name = prefix + '-' + (i + 1) + '-' + clean_(f.name || 'file');
    const blob = Utilities.newBlob(Utilities.base64Decode(f.data), f.mimeType || 'application/octet-stream', name);
    const file = folder.createFile(blob);
    (saved[f.key] = saved[f.key] || []).push({ name: f.name, url: file.getUrl(), label: f.label, product: f.product });
  });
  return saved;
}

function itemsSummary_(items) {
  return items.map((it) => it.name + ' x' + it.qty).join('; ');
}

function itemDetails_(items, saved) {
  return items.map((it) => {
    const head = it.name + ' x' + it.qty + (it.quoteOnly ? ' (to be quoted)' : ' = PHP ' + it.lineTotal);
    const lines = (it.details || []).map((d) => '  ' + d.label + ': ' + String(d.value).replace(/\n/g, ', '));
    Object.keys(saved).filter((k) => k.indexOf(it.id + '/') === 0).forEach((k) => {
      lines.push('  ' + saved[k][0].label + ' files: ' + saved[k].map((s) => s.url).join(' '));
    });
    return [head].concat(lines).join('\n');
  }).join('\n\n');
}

function buildRow_(d, saved, folder) {
  const inv = d.items.filter((it) => it.quoteOnly).reduce((s, it) => s + it.qty, 0);
  const row = HEADERS.map(() => '');
  const set = (h, v) => { row[COL[h] - 1] = v; };
  set('Timestamp', new Date(d.submittedAt || Date.now()));
  set('Order ID', d.orderId);
  set('Full name', safe_(d.customer.fullName));
  set('Contact number', safe_(d.customer.contact));
  set('Address', safe_(d.customer.address));
  set('Shipping', safe_(d.shipping));
  set('Items', safe_(itemsSummary_(d.items)));
  set('Item details', safe_(itemDetails_(d.items, saved)));
  set('Invitation qty', inv || '');
  set('Est. subtotal (PHP)', Number(d.subtotal) || 0);
  set('50% downpayment (PHP)', Number(d.downpayment) || 0);
  set('Proof of payment', (saved.proof || []).map((s) => s.url).join('\n'));
  set('Order files folder', folder.getUrl());
  set('Notes', safe_(d.notes || ''));
  set('Status', 'New');
  return row;
}

function sendEmail_(d, saved, folder) {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nl = (s) => esc(s).replace(/\n/g, '<br>');
  const peso = (n) => 'PHP ' + Number(n || 0).toLocaleString('en-US');
  const link = (s) => '<a href="' + esc(s.url) + '">' + esc(s.name) + '</a>';
  const td = 'style="padding:6px 10px;border-bottom:1px solid #eee;vertical-align:top"';

  const customerRows = [
    ['Name', d.customer.fullName], ['Contact', d.customer.contact],
    ['Address', d.customer.address], ['Shipping', d.shipping],
  ].map((r) => '<tr><td ' + td + '><b>' + r[0] + '</b></td><td ' + td + '>' + nl(r[1]) + '</td></tr>').join('');

  const itemBlocks = d.items.map((it) => {
    const details = (it.details || []).map((x) => '<tr><td ' + td + '>' + esc(x.label) + '</td><td ' + td + '>' + nl(x.value) + '</td></tr>').join('');
    const files = Object.keys(saved).filter((k) => k.indexOf(it.id + '/') === 0)
      .map((k) => '<tr><td ' + td + '>' + esc(saved[k][0].label) + '</td><td ' + td + '>' + saved[k].map(link).join('<br>') + '</td></tr>').join('');
    return '<h3 style="margin:22px 0 6px;font-size:16px">' + esc(it.name) + ' &times; ' + it.qty +
      ' <span style="font-weight:normal;color:#666">' + (it.quoteOnly ? 'to be quoted' : peso(it.lineTotal)) + '</span></h3>' +
      '<table style="border-collapse:collapse;width:100%;font-size:14px">' + details + files + '</table>';
  }).join('');

  const html =
    '<div style="font-family:Arial,sans-serif;color:#222;max-width:640px">' +
    '<h2 style="margin:0 0 4px">New order ' + esc(d.orderId) + '</h2>' +
    '<p style="margin:0 0 16px;color:#666">' + esc(new Date(d.submittedAt || Date.now()).toLocaleString('en-PH', { timeZone: 'Asia/Manila' })) + '</p>' +
    '<table style="border-collapse:collapse;width:100%;font-size:14px">' + customerRows + '</table>' +
    itemBlocks +
    '<p style="margin-top:22px;font-size:15px"><b>Estimated subtotal:</b> ' + peso(d.subtotal) +
    '<br><b>50% downpayment:</b> ' + peso(d.downpayment) +
    (d.hasQuoteItems ? '<br><i>Invitation still needs a quote.</i>' : '') + '</p>' +
    '<p><b>Proof of payment:</b> ' + ((saved.proof || []).map(link).join(', ') || 'none uploaded') + '</p>' +
    (d.notes ? '<p><b>Notes:</b><br>' + nl(d.notes) + '</p>' : '') +
    '<p><a href="' + esc(folder.getUrl()) + '">Open all files for this order in Google Drive</a></p>' +
    '</div>';

  MailApp.sendEmail({
    to: OWNER_EMAIL,
    subject: 'New order ' + d.orderId + ' - ' + d.customer.fullName + (d.hasQuoteItems ? ' (invitation quote needed)' : ''),
    htmlBody: html,
    name: BUSINESS_NAME + ' Order Form',
  });
}

/** Stops spreadsheet formula injection (e.g. a phone number starting with + or =). */
function safe_(v) {
  const s = String(v == null ? '' : v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function clean_(s) {
  return String(s || '').replace(/[\\/:*?"<>|#%\n\r\t]+/g, ' ').trim().slice(0, 60) || 'order';
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
