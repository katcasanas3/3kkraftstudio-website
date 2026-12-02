/* Order form logic. Products, prices and fields live in products.js;
   you normally don't need to edit this file. */
(function () {
  'use strict';

  const C = window.ORDER_CONFIG;
  const MB = 1024 * 1024;
  const MAX_PAYLOAD = 40 * MB; // Apps Script accepts ~50 MB per request
  // shared.js formats prices; the fallbacks keep the form working if that file
  // fails to load (e.g. a phone holding an older cached copy right after an update).
  const peso = window.orderPeso || ((n) => '₱' + Number(n).toLocaleString('en-PH', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }));
  const $ = (id) => document.getElementById(id);

  const form = $('order-form');
  const checks = [];        // every validatable field: { key, el, label, run(), focus(), active() }
  const products = new Map(); // product id → { p, checkbox, qty, fields: [{ f, ctrl }] }
  let customer = {};          // customer field id → ctrl
  let proofCtrl;
  let orderId = newOrderId();
  let submitting = false;
  let dirty = false;
  let pendingUploads = 0;

  /* ------------------------------------------------------------ helpers */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid != null && kid !== false) el.append(kid);
    }
    return el;
  }

  const icon = {
    x: () => svg('<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>', 18),
    upload: () => svg('<path d="M12 16V4m0 0l-4.5 4.5M12 4l4.5 4.5M5 15v3.5A1.5 1.5 0 006.5 20h11a1.5 1.5 0 001.5-1.5V15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>', 20),
  };
  function svg(inner, size) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('width', size);
    s.setAttribute('height', size);
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = inner;
    return s;
  }

  function newOrderId() {
    const d = new Date();
    const ymd = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const rnd = crypto.getRandomValues(new Uint32Array(5));
    return 'ORD-' + ymd + '-' + Array.from(rnd, (n) => chars[n % chars.length]).join('');
  }

  function todayISO() {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }

  function prettyDate(v) {
    if (!v) return '';
    const d = new Date(v + 'T00:00:00');
    return isNaN(d) ? v : d.toLocaleDateString('en-PH', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function prettyTime(v) {
    const m = /^(\d{1,2}):(\d{2})/.exec(v || '');
    if (!m) return v || '';
    const hr = +m[1];
    return ((hr % 12) || 12) + ':' + m[2] + (hr < 12 ? ' AM' : ' PM');
  }

  function requiredMsg(f) {
    if (f.error) return f.error;
    // Generic wording that reads well for any label (the label sits right above the message).
    if (f.type === 'design') return 'Please choose a design.';
    if (f.type === 'select' || f.type === 'radio') return 'Please choose one.';
    if (f.type === 'date') return 'Please choose a date.';
    if (f.type === 'time') return 'Please choose a time.';
    if (f.type === 'file') return 'Please add a file.';
    return 'Please fill this in.';
  }

  /* Field wrapper: label/legend + hint + control + error message. */
  function shell(key, f, control, group) {
    const hintId = f.hint ? key + '-hint' : null;
    const errId = key + '-err';
    const labelKids = [f.label, f.required || f.requiredUnless ? null : h('span', { class: 'optional' }, ' (optional)')];
    const el = h(group ? 'fieldset' : 'div', { class: 'field', 'data-key': key },
      group ? h('legend', null, labelKids) : h('label', { class: 'field__label', for: key }, labelKids),
      f.hint ? h('p', { class: 'field__hint', id: hintId }, f.hint) : null,
      f.link ? h('a', { class: 'field__link', href: f.link.url, target: '_blank', rel: 'noopener' },
        f.link.text, h('span', { class: 'visually-hidden' }, ' (opens in a new tab)'), h('span', { 'aria-hidden': 'true' }, ' ↗')) : null,
      control,
      h('p', { class: 'field-error', id: errId }));
    const described = [hintId, errId].filter(Boolean).join(' ');
    if (group) el.setAttribute('aria-describedby', described);
    else {
      const input = el.querySelector('#' + CSS.escape(key));
      if (input) input.setAttribute('aria-describedby', described);
    }
    return el;
  }

  /* ------------------------------------------------------------ field types */
  function simpleField(key, f) {
    let input;
    if (f.type === 'textarea') {
      input = h('textarea', { id: key, name: key, rows: f.rows || 4, placeholder: f.placeholder, autocomplete: f.autocomplete });
    } else if (f.type === 'select') {
      input = h('select', { id: key, name: key }, h('option', { value: '' }, 'Select…'), f.options.map((o) => h('option', { value: o }, o)));
    } else {
      const type = ['tel', 'url', 'date', 'time', 'number'].includes(f.type) ? f.type : 'text';
      input = h('input', {
        id: key, name: key, type, placeholder: f.placeholder,
        autocomplete: f.autocomplete || 'off',
        inputmode: { number: 'numeric', tel: 'tel', url: 'url' }[f.type] || null,
        min: f.type === 'date' ? todayISO() : f.min,
        autocapitalize: f.type === 'url' ? 'none' : f.autocapitalize,
        spellcheck: f.type === 'url' ? 'false' : null,
      });
    }
    if (f.type === 'url' && !f.validate) {
      f = { ...f, validate: (v) => (/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(v) ? '' : 'Please paste the full link, starting with https://') };
    }
    const el = shell(key, f, input, false);
    const value = () => input.value.trim();
    return {
      el,
      focus: () => input,
      value,
      display: () => (f.type === 'date' ? prettyDate(value()) : f.type === 'time' ? prettyTime(value()) : value()),
      validate() {
        const v = value();
        if (!v) return f.required ? requiredMsg(f) : '';
        return f.validate ? f.validate(v) : '';
      },
    };
  }

  function radioField(key, f) {
    const group = h('div', { class: 'choices' }, f.options.map((o, i) =>
      h('label', { class: 'choice' },
        h('input', { type: 'radio', name: key, id: i === 0 ? key : key + '-' + i, value: o }),
        h('span', null, o))));
    const el = shell(key, f, group, true);
    const checked = () => group.querySelector('input:checked');
    return {
      el,
      focus: () => checked() || group.querySelector('input'),
      value: () => (checked() ? checked().value : ''),
      display: () => (checked() ? checked().value : ''),
      validate: () => (!checked() && f.required ? requiredMsg(f) : ''),
    };
  }

  function designField(key, f) {
    const opts = f.options || [];
    const grid = h('div', { class: 'designs' }, opts.map((o, i) =>
      h('label', { class: 'design' },
        h('input', { type: 'radio', name: key, id: i === 0 ? key : key + '-' + i, value: o.label }),
        h('span', { class: 'design__thumb' },
          o.image
            ? h('img', { src: o.image, alt: '', loading: 'lazy' })
            : h('span', { class: 'design__swatch', style: o.color ? 'background:' + o.color : null }, o.label.charAt(0))),
        h('span', { class: 'design__name' }, o.label))));
    const el = shell(key, f, grid, true);
    const checked = () => grid.querySelector('input:checked');
    return {
      el,
      focus: () => checked() || grid.querySelector('input'),
      value: () => (checked() ? checked().value : ''),
      display: () => (checked() ? checked().value : ''),
      validate: () => (!checked() && f.required ? requiredMsg(f) : ''),
    };
  }

  const SURNAME_PARTICLES = ['de', 'dela', 'del', 'delos', 'de los', 'de la', 'san', 'sta.', 'sto.', 'santa', 'santo', 'van', 'von', 'da', 'di'];

  function parseName(line, titles) {
    let s = line.replace(/\s+/g, ' ').trim();
    if (!s) return null;
    let title = '';
    let first = '';
    let surname = '';
    const lowerTitles = titles.map((t) => t.toLowerCase().replace(/\.$/, ''));
    const firstTok = s.split(' ')[0].toLowerCase().replace(/\.$/, '');
    const ti = lowerTitles.indexOf(firstTok);
    if (ti !== -1 && s.includes(' ')) {
      title = titles[ti];
      s = s.slice(s.indexOf(' ') + 1);
    }
    if (s.includes(',')) { // "Dela Cruz, Juan"
      const [a, b] = s.split(',');
      surname = a.trim();
      first = (b || '').trim();
    } else {
      const toks = s.split(' ');
      if (toks.length === 1) first = toks[0];
      else {
        let cut = toks.length - 1;
        while (cut > 1 && SURNAME_PARTICLES.includes(toks[cut - 1].toLowerCase())) cut--;
        if (cut > 1 && SURNAME_PARTICLES.includes(toks.slice(cut - 2, cut).join(' ').toLowerCase())) cut -= 2;
        first = toks.slice(0, cut).join(' ');
        surname = toks.slice(cut).join(' ');
      }
    }
    return { title, first, surname };
  }

  function repeatField(key, f, onChange) {
    const cols = f.columns;
    const titleCol = cols.find((c) => c.type === 'select');
    const itemName = f.itemName || 'item';
    const rowsEl = h('div', { class: 'repeat__rows' });
    const countEl = h('span', { class: 'repeat__count', 'aria-live': 'polite' });
    let rowSeq = 0;

    function addRow(values, focus) {
      rowSeq++;
      const n = rowSeq;
      const row = h('div', { class: 'repeat__row' });
      cols.forEach((c, ci) => {
        const id = key + '-' + n + '-' + c.id;
        const cls = 'c-' + c.id;
        let input;
        if (c.type === 'select') {
          input = h('select', { id, class: cls, 'data-col': c.id }, c.options.map((o) => h('option', { value: o === 'None' ? '' : o }, o === 'None' ? '—' : o)));
        } else {
          input = h('input', { id, class: cls, type: 'text', placeholder: c.label, autocomplete: 'off', autocapitalize: 'words', 'data-col': c.id });
        }
        input.value = (values && values[c.id]) || ''; // blank title = "—", not "Mr."
        input.setAttribute('aria-label', c.label + ', ' + itemName + ' ' + n);
        if (ci === 0) input.setAttribute('aria-describedby', key + '-err');
        row.append(input);
      });
      row.append(h('button', {
        type: 'button', class: 'icon-btn c-remove', 'aria-label': 'Remove ' + itemName + ' ' + n,
        onclick: () => { row.remove(); if (!rowsEl.children.length) addRow(); refresh(); },
      }, icon.x()));
      rowsEl.append(row);
      if (focus) row.querySelector('[data-col="' + (cols.find((c) => c.required) || cols[0]).id + '"]').focus();
      return row;
    }

    function rows() {
      return Array.from(rowsEl.children).map((row) => {
        const o = {};
        row.querySelectorAll('[data-col]').forEach((inp) => { o[inp.dataset.col] = inp.value.trim(); });
        return o;
      }).filter((o) => cols.some((c) => c.type !== 'select' && o[c.id]));
    }

    function refresh() {
      const n = rows().length;
      countEl.textContent = n ? n + ' ' + itemName + (n === 1 ? '' : 's') : '';
      if (onChange) onChange(n);
    }

    const pasteArea = h('textarea', { rows: 5, id: key + '-paste', placeholder: 'Mr. Juan Dela Cruz\nMs. Maria Santos\nAna Reyes' });
    const paste = h('details', { class: 'paste' },
      h('summary', null, 'Paste a list instead'),
      h('div', { class: 'paste__body' },
        h('label', { class: 'field__hint', for: key + '-paste' }, 'One person per line. We\'ll split each line into title, first name and surname for you to check.'),
        pasteArea,
        h('button', {
          type: 'button', class: 'btn btn--ghost btn--small',
          onclick: () => {
            const parsed = pasteArea.value.split(/\r?\n/).map((l) => parseName(l, titleCol ? titleCol.options : [])).filter(Boolean);
            if (!parsed.length) return;
            // drop a single empty starter row before adding
            Array.from(rowsEl.children).forEach((r) => {
              if (Array.from(r.querySelectorAll('input')).every((i) => !i.value.trim())) r.remove();
            });
            parsed.forEach((v) => addRow(v));
            pasteArea.value = '';
            paste.open = false;
            refresh();
            rowsEl.lastElementChild.querySelector('input').focus();
          },
        }, 'Add to list')));

    const control = h('div', { class: 'repeat' },
      rowsEl,
      h('div', { class: 'repeat__tools' },
        h('button', { type: 'button', class: 'btn btn--ghost btn--small', onclick: () => { addRow(null, true); } }, '+ ' + (f.addLabel || 'Add row')),
        countEl),
      paste);
    rowsEl.addEventListener('input', refresh);
    rowsEl.addEventListener('change', refresh);
    addRow();

    const el = shell(key, f, control, true);
    return {
      el,
      focus: () => rowsEl.querySelector('input'),
      count: () => rows().length,
      value: rows,
      display: () => rows().map((r) => cols.map((c) => r[c.id]).filter(Boolean).join(' ')).join('\n'),
      validate() {
        const rs = rows();
        if (!rs.length) return f.required ? 'Please add at least one ' + itemName + '.' : '';
        const req = cols.filter((c) => c.required);
        const bad = rs.findIndex((r) => req.some((c) => !r[c.id]));
        if (bad !== -1) return 'Please add the ' + req.map((c) => c.label.toLowerCase()).join(' and ') + ' for every ' + itemName + '.';
        return '';
      },
    };
  }

  /* Photos are resized in the browser so uploads stay small on mobile data. */
  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => resolve({ img, url });
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode')); };
      img.src = url;
    });
  }

  async function processFile(file) {
    const max = (C.upload.maxFileMB || 10) * MB;
    const isImage = /^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type) || /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name);
    if (isImage) {
      try {
        const { img, url } = await loadImage(file);
        URL.revokeObjectURL(url);
        const px = C.upload.maxImagePx || 1600;
        const scale = Math.min(1, px / Math.max(img.naturalWidth, img.naturalHeight));
        if (scale < 1 || file.size > 1.5 * MB || /heic|heif/i.test(file.type)) {
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.naturalWidth * scale);
          canvas.height = Math.round(img.naturalHeight * scale);
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#fff'; // transparent PNGs (QR codes, logos) get a white background
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', C.upload.jpegQuality || 0.82));
          if (blob) {
            const name = file.name.replace(/\.[^.]+$/, '') + '.jpg';
            if (blob.size > max) throw new Error(file.name + ' is too large even after resizing.');
            return { name, type: 'image/jpeg', blob, isImage: true };
          }
        }
        if (file.size > max) throw new Error(file.name + ' is larger than ' + C.upload.maxFileMB + ' MB.');
        return { name: file.name, type: file.type || 'image/jpeg', blob: file, isImage: true };
      } catch (err) {
        if (err.message !== 'decode') throw err;
        // browser can't decode it (e.g. HEIC on some phones): fall through and send as-is
      }
    }
    if (file.size > max) throw new Error(file.name + ' is larger than ' + C.upload.maxFileMB + ' MB.');
    return { name: file.name, type: file.type || 'application/octet-stream', blob: file, isImage: false };
  }

  function fileField(key, f) {
    let files = [];
    const input = h('input', { type: 'file', id: key, class: 'upload__input', accept: f.accept || 'image/*', multiple: f.multiple ? true : null });
    const btnText = h('span', null, f.multiple ? 'Add photos' : 'Choose file');
    const status = h('p', { class: 'upload__status', 'aria-live': 'polite' });
    const list = h('ul', { class: 'thumbs' });

    function render() {
      list.replaceChildren(...files.map((fl, i) =>
        h('li', { class: 'thumb' },
          fl.isImage ? h('img', { src: fl.url, alt: fl.name }) : h('div', { class: 'thumb__file' }, fl.name),
          h('button', {
            type: 'button', class: 'thumb__remove', 'aria-label': 'Remove ' + fl.name,
            onclick: () => { URL.revokeObjectURL(fl.url); files.splice(i, 1); render(); input.focus(); markDirty(input); },
          }, icon.x()))));
      btnText.textContent = files.length ? (f.multiple ? 'Add more photos' : 'Replace file') : (f.multiple ? 'Add photos' : 'Choose file');
      if (files.length && !status.dataset.busy) status.textContent = files.length + ' file' + (files.length === 1 ? '' : 's') + ' added';
      else if (!status.dataset.busy) status.textContent = '';
    }

    input.addEventListener('change', async () => {
      const picked = Array.from(input.files || []);
      input.value = '';
      if (!picked.length) return;
      pendingUploads++;
      status.dataset.busy = '1';
      status.textContent = 'Preparing ' + picked.length + ' file' + (picked.length === 1 ? '' : 's') + '…';
      const problems = [];
      for (const file of picked) {
        try {
          const out = await processFile(file);
          out.url = URL.createObjectURL(out.blob);
          if (f.multiple) files.push(out);
          else { files.forEach((x) => URL.revokeObjectURL(x.url)); files = [out]; }
        } catch (err) {
          problems.push(err.message);
        }
      }
      delete status.dataset.busy;
      pendingUploads--;
      render();
      if (problems.length) status.textContent = problems.join(' ');
      markDirty(input);
      revalidate(input);
    });

    const control = h('div', { class: 'upload' },
      input,
      h('label', { class: 'upload__btn', for: key }, icon.upload(), btnText),
      status,
      list);
    const el = shell(key, f, control, false);
    return {
      el,
      focus: () => input,
      files: () => files,
      value: () => files.map((x) => x.name),
      display: () => (files.length ? files.length + ' file' + (files.length === 1 ? '' : 's') + ' uploaded' : ''),
      validate: () => (f.required && !files.length ? requiredMsg({ ...f, type: 'file' }) : ''),
    };
  }

  function textFileField(key, f) {
    const text = simpleField(key, { label: f.label, type: 'text', placeholder: f.placeholder || 'e.g. J & M' });
    const file = fileField(key + '-file', { label: 'Upload monogram', accept: f.accept || 'image/*,application/pdf' });
    const textInput = text.el.querySelector('input');
    const fileUpload = file.el.querySelector('.upload');
    const control = h('div', { class: 'textfile' }, textInput, h('p', { class: 'textfile__or' }, 'or'), fileUpload);
    const el = shell(key, f, control, false);
    return {
      el,
      focus: () => textInput,
      files: file.files,
      value: () => textInput.value.trim(),
      display: () => [textInput.value.trim(), file.display()].filter(Boolean).join(' · '),
      validate: () => (f.required && !textInput.value.trim() && !file.files().length ? 'Please type your monogram or upload a file.' : ''),
    };
  }

  function buildField(key, f, onChange) {
    switch (f.type) {
      case 'radio': return radioField(key, f);
      case 'design': return designField(key, f);
      case 'repeat': return repeatField(key, f, onChange);
      case 'file': return fileField(key, f);
      case 'textfile': return textFileField(key, f);
      default: return simpleField(key, f);
    }
  }

  /* ------------------------------------------------------------ validation */
  function register(ctrl, label, active) {
    const check = { key: ctrl.el.dataset.key, el: ctrl.el, label, ctrl, active: active || (() => true) };
    checks.push(check);
    return check;
  }

  function setError(check, msg) {
    const err = $(check.key + '-err');
    if (err) err.textContent = msg;
    check.el.classList.toggle('has-error', !!msg);
    const target = check.ctrl.focus();
    if (target) {
      if (msg) target.setAttribute('aria-invalid', 'true');
      else target.removeAttribute('aria-invalid');
    }
    return msg;
  }

  function checkFor(node) {
    const wrapper = node.closest('[data-key]');
    return wrapper ? checks.find((c) => c.el === wrapper) : null;
  }

  function markDirty(node) {
    dirty = true;
    const w = node.closest('[data-key]');
    if (w) w.dataset.touched = '1';
  }

  function revalidate(node) {
    const c = checkFor(node);
    if (c && c.active()) setError(c, c.ctrl.validate());
  }

  form.addEventListener('input', (e) => {
    markDirty(e.target);
    const c = checkFor(e.target);
    if (c && c.el.classList.contains('has-error')) setError(c, c.ctrl.validate()); // clear as soon as fixed
  });
  form.addEventListener('change', (e) => {
    markDirty(e.target);
    const c = checkFor(e.target);
    if (c && (c.el.classList.contains('has-error') || e.target.type === 'radio')) setError(c, c.ctrl.validate());
  });
  form.addEventListener('focusout', (e) => {
    const c = checkFor(e.target);
    if (!c || !c.active() || !c.el.dataset.touched) return;
    if (e.relatedTarget && c.el.contains(e.relatedTarget)) return; // still inside this field
    setError(c, c.ctrl.validate());
  });

  /* ------------------------------------------------------------ products */
  // "From ₱600 · to be quoted" when a starting price is known, else "To be quoted"
  function quoteLine(p, qty) {
    return p.fromPrice && qty ? 'From ' + peso(p.fromPrice * qty) + ' · to be quoted' : 'To be quoted';
  }

  const priceLabel = window.orderPriceLabel // shared.js
    || ((p) => (p.quoteOnly ? (p.fromPrice ? 'From ' + peso(p.fromPrice) + ' each' : 'Price on request') : peso(p.price) + ' each'));

  function renderProducts() {
    const grid = $('product-grid');
    const pages = $('item-pages');
    C.products.forEach((p) => {
      const minQ = Math.max(1, p.min || 1);
      const cbId = 'sel-' + p.id;
      const checkbox = h('input', { type: 'checkbox', id: cbId, class: 'tile__input' });
      const tile = h('label', { class: 'tile', for: cbId },
        checkbox,
        h('span', { class: 'tile__check', 'aria-hidden': 'true' }),
        window.orderIcon ? h('span', { class: 'tile__icon' }, window.orderIcon(p, 40)) : null,
        h('span', { class: 'tile__name' }, p.name),
        h('span', { class: 'tile__price' }, priceLabel(p)));
      grid.append(tile);

      // quantity
      const qtyKey = p.id + '__qty';
      const qtyInput = h('input', { type: 'number', id: qtyKey, inputmode: 'numeric', min: minQ, step: 1, value: minQ, pattern: '[0-9]*' });
      const dec = h('button', { type: 'button', 'aria-label': 'Decrease quantity of ' + p.name }, '−');
      const inc = h('button', { type: 'button', 'aria-label': 'Increase quantity of ' + p.name }, '+');
      const lineTotal = h('span', { class: 'qty-line__total', 'aria-live': 'polite' });
      const qtyNote = h('p', { class: 'field__hint' });
      const step = (d) => {
        const v = Math.max(minQ, (parseInt(qtyInput.value, 10) || 0) + d);
        qtyInput.value = v;
        qtyInput.dataset.manual = '1';
        qtyInput.dispatchEvent(new Event('input', { bubbles: true }));
      };
      dec.addEventListener('click', () => step(-1));
      inc.addEventListener('click', () => step(1));
      const qtyField = {
        el: shell(qtyKey, { label: 'Quantity', required: true, hint: p.min > 1 ? 'Minimum ' + p.min + ' pcs.' : null },
          h('div', { class: 'qty-line' }, h('div', { class: 'qty' }, dec, qtyInput, inc), lineTotal), false),
        focus: () => qtyInput,
        validate() {
          const raw = qtyInput.value.trim();
          const v = Number(raw);
          if (!raw) return 'Please enter a quantity.';
          if (!Number.isInteger(v) || v < 1) return 'Please enter a whole number.';
          if (v < minQ) return 'The minimum order is ' + minQ + ' pcs.';
          return '';
        },
      };
      qtyField.el.append(qtyNote);

      const entry = { p, checkbox, qtyInput, fields: [] };
      const page = h('div', { class: 'item-page', hidden: true, 'data-product': p.id },
        h('div', { class: 'item-page__head' },
          window.orderIcon ? h('span', { class: 'item-page__icon' }, window.orderIcon(p, 36)) : null,
          h('h3', null, p.name),
          h('span', { class: 'item-page__price' }, priceLabel(p))),
        p.priceNote ? h('p', { class: 'price-note' }, p.priceNote) : null,
        h('p', { class: 'autofill-note', hidden: true, role: 'status' },
          'We filled in some details from your other items. Change them if they\'re different.'),
        qtyField.el);
      const active = () => checkbox.checked;
      register(qtyField, p.name + ': quantity', active);

      const itemFields = C.itemNote && p.itemNote !== false
        ? p.fields.concat({ id: 'note', type: 'textarea', rows: 3, required: false, ...C.itemNote })
        : p.fields;
      itemFields.forEach((f) => {
        if (f.type === 'heading') { // a small section title inside the item, not a question
          page.append(h('div', { class: 'field-heading' }, h('h3', null, f.label), f.hint ? h('p', { class: 'field__hint' }, f.hint) : null));
          return;
        }
        const key = p.id + '__' + f.id;
        const onChange = p.qtyFrom === f.id ? (n) => syncQty(entry, n) : null;
        const ctrl = buildField(key, f, onChange);
        entry.fields.push({ f, ctrl });
        page.append(ctrl.el);
        register(ctrl, p.name + ': ' + f.label, active);
      });

      // "requiredUnless": e.g. postcard photos are needed unless a photo link is given
      entry.fields.forEach(({ f, ctrl }) => {
        if (!f.requiredUnless) return;
        const other = entry.fields.find((x) => x.f.id === f.requiredUnless);
        const own = ctrl.validate;
        ctrl.validate = () => {
          if (other && other.ctrl.value()) return '';
          const empty = ctrl.files ? !ctrl.files().length : !ctrl.value();
          return empty ? f.error || requiredMsg(f) : own();
        };
        if (other) {
          other.ctrl.el.addEventListener('input', () => {
            const c = checks.find((x) => x.ctrl === ctrl);
            if (c && c.el.classList.contains('has-error')) setError(c, ctrl.validate());
          });
        }
      });

      entry.qtyNote = qtyNote;
      entry.minQ = minQ;
      entry.page = page;
      pages.append(page);
      products.set(p.id, entry);

      const updateQty = () => {
        const q = getQty(entry);
        dec.disabled = q <= minQ;
        lineTotal.textContent = p.quoteOnly ? quoteLine(p, q) : q ? '= ' + peso(q * p.price) : '';
        if (p.qtyFrom) syncNote(entry);
        updateTotals();
      };
      qtyInput.addEventListener('input', (e) => { if (e.isTrusted) qtyInput.dataset.manual = '1'; updateQty(); });
      qtyInput.addEventListener('blur', () => { if (!qtyInput.value.trim() || Number(qtyInput.value) < 1) { qtyInput.value = minQ; updateQty(); } });

      checkbox.addEventListener('change', () => {
        tile.classList.toggle('is-selected', checkbox.checked);
        if (checkbox.checked) setError(productsCheck, '');
        updateQty();
      });
      updateQty();
    });
  }

  function getQty(entry) {
    const v = parseInt(entry.qtyInput.value, 10);
    return Number.isFinite(v) && v > 0 ? v : 0;
  }

  function syncQty(entry, count) {
    if (!entry.qtyInput.dataset.manual) {
      entry.qtyInput.value = Math.max(entry.minQ, count || entry.minQ);
      entry.qtyInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
    syncNote(entry, count);
  }

  function syncNote(entry, count) {
    const f = entry.fields.find((x) => x.f.id === entry.p.qtyFrom);
    const n = count != null ? count : f.ctrl.count();
    const q = getQty(entry);
    const name = f.f.itemName || 'item';
    if (!n) entry.qtyNote.textContent = '';
    else if (n === q) entry.qtyNote.textContent = 'Matches your ' + n + ' ' + name + (n === 1 ? '' : 's') + '.';
    else {
      entry.qtyNote.replaceChildren(
        'You listed ' + n + ' ' + name + (n === 1 ? '' : 's') + ' but ordered ' + q + '. ',
        h('button', {
          type: 'button', class: 'linklike',
          onclick: () => { entry.qtyInput.value = n; delete entry.qtyInput.dataset.manual; entry.qtyInput.dispatchEvent(new Event('input', { bubbles: true })); },
        }, 'Use ' + n));
    }
  }

  const productsCheck = {
    key: 'products', el: $('products-field'), label: 'Choose at least one item',
    active: () => true,
    ctrl: {
      focus: () => $('product-grid').querySelector('input'),
      validate: () => (selectedItems().length ? '' : 'Please choose at least one item.'),
    },
  };
  checks.push(productsCheck);

  function selectedItems() {
    return Array.from(products.values()).filter((e) => e.checkbox.checked).map((e) => ({ e, p: e.p, qty: getQty(e) }));
  }

  /* ------------------------------------------------------------ totals */
  function totals() {
    const items = selectedItems();
    const subtotal = items.reduce((s, it) => s + (it.p.quoteOnly ? 0 : it.p.price * it.qty), 0);
    return { items, subtotal, downpayment: Math.round(subtotal * (C.downpaymentRate || 0.5) * 100) / 100, hasQuote: items.some((it) => it.p.quoteOnly) };
  }

  // "invitation to be quoted", "others to be quoted", or "2 items to be quoted"
  function quoteText(items) {
    const q = items.filter((it) => it.p.quoteOnly);
    if (q.length === 1) return q[0].p.name.replace(/^Wedding /, '').toLowerCase() + ' to be quoted';
    return q.length + ' items to be quoted';
  }

  function updateTotals() {
    const t = totals();
    const lines = $('summary-lines');
    lines.replaceChildren(...(t.items.length
      ? t.items.map((it, i) => h('li', { class: it.p.quoteOnly ? 'is-quote' : null },
          h('span', null, it.p.name + ' × ' + it.qty, ' ',
            h('button', { type: 'button', class: 'linklike summary__edit', 'aria-label': 'Edit ' + it.p.name, onclick: () => go(1, i) }, 'Edit')),
          h('span', null, it.p.quoteOnly ? quoteLine(it.p, it.qty) : peso(it.p.price * it.qty))))
      : [h('li', { class: 'is-empty' }, 'No items yet.')]));
    $('sum-subtotal').textContent = peso(t.subtotal);
    $('sum-dp').textContent = peso(t.downpayment);

    $('bar-subtotal').textContent = t.items.length ? peso(t.subtotal) : '₱0';
    $('bar-meta').textContent = !t.items.length
      ? 'Tap the items you need'
      : (t.subtotal ? '50% DP ' + peso(t.downpayment) : '') + (t.hasQuote ? (t.subtotal ? ' · ' : '') + quoteText(t.items) : '');
    $('bar-count').textContent = t.items.length ? t.items.length + ' item' + (t.items.length === 1 ? '' : 's') + ($('bar-meta').textContent ? ' ·' : '') : '';

    // Only invitation (quote) selected → nothing to pay yet, proof not required.
    const needsPayment = t.subtotal > 0 || !t.items.length;
    $('no-payment-note').hidden = needsPayment;
    if (proofCtrl) {
      proofCtrl.el.hidden = !needsPayment;
      if (!needsPayment) setError(proofCheck, '');
    }
  }

  /* ------------------------------------------------------------ customer + payment */
  let proofCheck;
  function renderCustomer() {
    const mount = $('customer-fields');
    const defs = [
      { id: 'fullName', label: 'Full name', type: 'text', required: true, autocomplete: 'name', autocapitalize: 'words', error: 'Please enter your full name.' },
      {
        id: 'contact', label: 'Contact number', type: 'tel', required: true, autocomplete: 'tel', placeholder: '0917 123 4567', error: 'Please enter your contact number.',
        validate: (v) => {
          const d = v.replace(/[\s\-().]/g, '');
          if (/^(\+?63|0)9\d{9}$/.test(d)) return '';
          if (/^\+\d{8,15}$/.test(d)) return ''; // overseas number
          return 'Please enter a mobile number like 0917 123 4567.';
        },
      },
      { id: 'address', label: 'Complete address', type: 'textarea', rows: 3, required: true, autocomplete: 'street-address', hint: 'House no., street, barangay, city or municipality, province, ZIP code.', error: 'Please enter your complete address.' },
      { id: 'shipping', label: 'Shipping mode', type: 'radio', options: C.shippingOptions, required: true, error: 'Please choose a shipping mode.' },
    ];
    defs.forEach((f) => {
      const ctrl = buildField(f.id, f);
      customer[f.id] = ctrl;
      mount.append(ctrl.el);
      register(ctrl, f.label);
    });
    if (C.shippingNote) {
      // Shown right under the shipping choices, so customers see it while picking.
      customer.shipping.el.append(h('p', { class: 'shipping-note' }, C.shippingNote));
    }

    $('qr').src = C.payment.qrImage;
    $('qr').alt = C.payment.qrAlt;
    $('pay-steps').replaceChildren(...C.payment.instructions.map((s) => h('li', null, s)));
    $('total-note').textContent = C.totalNote;
    document.querySelectorAll('[data-production-note]').forEach((el) => { el.textContent = C.productionNote || ''; el.hidden = !C.productionNote; });

    proofCtrl = fileField('proof', { label: 'Proof of payment', required: !!C.payment.proofRequired, multiple: true, accept: 'image/*,application/pdf', hint: 'Upload a screenshot of your payment confirmation.' });
    $('proof-mount').append(proofCtrl.el);
    proofCheck = register(proofCtrl, 'Proof of payment', () => !proofCtrl.el.hidden);
  }

  /* ------------------------------------------------------------ steps */
  const stepEls = Array.from(document.querySelectorAll('.step[data-step]'));
  const progressBtns = Array.from(document.querySelectorAll('.progress__btn'));
  let step = 0;
  let item = 0;
  let maxStep = 0;

  const selectedEntries = () => selectedItems().map((it) => it.e);

  /* ---- auto-fill: details typed once (groom, bride, wedding date) are
     copied into the same empty fields of the customer's other items. ---- */
  const SHARED_IDS = ['groom', 'bride', 'date'];
  const shared = {}; // field id → latest value the customer typed

  form.addEventListener('input', (e) => {
    if (e.target.dataset) delete e.target.dataset.autofilled; // the customer owns this value now
    const m = /__([A-Za-z]+)$/.exec(e.target.id || '');
    if (m && SHARED_IDS.includes(m[1])) shared[m[1]] = e.target.value.trim();
  });

  function autofill(entry) {
    let filled = false;
    entry.fields.forEach(({ f, ctrl }) => {
      const input = ctrl.focus && ctrl.focus();
      if (!input || !('value' in input) || input.type === 'file') return;
      // refresh earlier auto-filled values too, in case the customer changed them since
      if (input.value.trim() && !input.dataset.autofilled) return;
      let v = '';
      if (SHARED_IDS.includes(f.id)) v = shared[f.id] || '';
      else if (f.prefill === 'couple' && shared.groom && shared.bride) v = shared.groom + ' & ' + shared.bride;
      if (v && v !== input.value) {
        input.value = v;
        input.dataset.autofilled = '1';
      }
      if (input.dataset.autofilled) filled = true;
    });
    entry.page.querySelector('.autofill-note').hidden = !filled;
  }

  function render() {
    stepEls.forEach((el, i) => { el.hidden = i !== step; });
    $('intro').hidden = step !== 0;

    progressBtns.forEach((b, i) => {
      b.classList.toggle('is-current', i === step);
      b.classList.toggle('is-done', i < maxStep && i !== step || i < step);
      b.disabled = i > maxStep || i === step;
      if (i === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    $('progress-fill').style.width = ((step + 1) / stepEls.length * 100) + '%';

    const sel = selectedEntries();
    if (step === 1) {
      item = Math.max(0, Math.min(item, sel.length - 1));
      products.forEach((e) => { e.page.hidden = e !== sel[item]; });
      if (sel[item]) autofill(sel[item]);
      $('item-count').textContent = 'Item ' + (item + 1) + ' of ' + sel.length;
      $('item-chips').replaceChildren(...sel.map((e, i) => h('button', {
        type: 'button',
        class: 'chip' + (i === item ? ' is-current' : '') + (e.done && i !== item ? ' is-done' : ''),
        'aria-current': i === item ? 'true' : null,
        onclick: () => { if (i !== item) go(1, i); },
      }, e.p.name)));
      $('item-chips').hidden = sel.length < 2;
    }

    $('back-btn').hidden = step === 0;
    const label = [
      'Next: item details',
      item < sel.length - 1 ? 'Next item' : 'Next: your details',
      'Next: review order',
      'Submit order',
    ][step];
    $('next-btn').querySelector('.btn__label').textContent = label;
  }

  function go(s, i, push) {
    step = s;
    item = i || 0;
    maxStep = Math.max(maxStep, s);
    render();
    if (push !== false) history.pushState({ s: step, i: item }, '');
    window.scrollTo(0, 0);
    const heading = stepEls[step].querySelector('h2');
    if (heading) heading.focus({ preventScroll: true });
  }

  function validateWithin(container) {
    const failed = [];
    for (const c of checks) {
      if (!container.contains(c.el)) continue;
      if (!c.active() || c.el.closest('[hidden]')) { setError(c, ''); continue; }
      const msg = setError(c, c.ctrl.validate());
      if (msg) failed.push({ c, msg });
    }
    if (failed.length) goTo(failed[0].c);
    return failed.length === 0;
  }

  function next() {
    if (submitting) return;
    if (step === 0) {
      if (validateWithin(stepEls[0])) go(1, 0);
    } else if (step === 1) {
      const sel = selectedEntries();
      const e = sel[item];
      if (!e) { go(0); return; }
      if (!validateWithin(e.page)) return;
      e.done = true;
      if (item < sel.length - 1) go(1, item + 1);
      else go(2);
    } else if (step === 2) {
      if (validateWithin(stepEls[2])) go(3);
    } else {
      form.requestSubmit();
    }
  }

  $('next-btn').addEventListener('click', next);
  $('back-btn').addEventListener('click', () => history.back());
  progressBtns.forEach((b, i) => b.addEventListener('click', () => go(i, 0)));
  window.addEventListener('popstate', (e) => {
    if (!$('done-view').hidden) return;
    const st = e.state || { s: 0, i: 0 };
    go(st.s, st.i, false);
  });

  /* Jump to the step (and item) that holds a failed field. */
  function reveal(c) {
    const s = stepEls.findIndex((el) => el.contains(c.el));
    if (s === 1) {
      const idx = selectedEntries().findIndex((e) => e.page.contains(c.el));
      go(1, Math.max(0, idx));
    } else if (s !== step) {
      go(s);
    }
    goTo(c);
  }

  /* ------------------------------------------------------------ submit */
  function validateAll() {
    const failed = [];
    for (const c of checks) {
      if (!c.active()) { setError(c, ''); continue; }
      const msg = setError(c, c.ctrl.validate());
      if (msg) failed.push({ c, msg });
    }
    return failed;
  }

  function goTo(c) {
    const target = c.ctrl.focus();
    c.el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    if (target) target.focus({ preventScroll: true });
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(',')[1] || '');
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
  }

  async function buildPayload() {
    const t = totals();
    const fileJobs = [];
    const items = t.items.map(({ e, p, qty }) => {
      const details = [];
      e.fields.forEach(({ f, ctrl }) => {
        const v = ctrl.display();
        if (v) details.push({ label: f.reportLabel || f.label, value: v });
        if (ctrl.files) ctrl.files().forEach((fl) => fileJobs.push({ key: p.id + '/' + f.id, product: p.name, label: f.label, fl }));
      });
      return {
        id: p.id, name: p.name, qty,
        unitPrice: p.quoteOnly ? null : p.price,
        lineTotal: p.quoteOnly ? null : p.price * qty,
        quoteOnly: !!p.quoteOnly,
        details,
      };
    });
    if (!proofCtrl.el.hidden) proofCtrl.files().forEach((fl) => fileJobs.push({ key: 'proof', product: '', label: 'Proof of payment', fl }));

    const files = [];
    let size = 0;
    for (const job of fileJobs) {
      const data = await blobToBase64(job.fl.blob);
      size += data.length;
      files.push({ key: job.key, product: job.product, label: job.label, name: job.fl.name, mimeType: job.fl.type, data });
    }
    if (size > MAX_PAYLOAD) {
      throw new Error('Your photos add up to more than we can receive in one order. Please remove a few, or send the rest to us on Messenger.');
    }

    return {
      orderId,
      submittedAt: new Date().toISOString(),
      customer: {
        fullName: customer.fullName.value(),
        contact: customer.contact.value(),
        address: customer.address.value(),
      },
      shipping: customer.shipping.value(),
      notes: $('notes').value.trim(),
      items,
      subtotal: t.subtotal,
      downpayment: t.downpayment,
      hasQuoteItems: t.hasQuote,
      files,
    };
  }

  async function send(payload) {
    if (!C.scriptUrl) {
      console.info('[preview mode] Order payload:', { ...payload, files: payload.files.map(({ data, ...rest }) => ({ ...rest, kb: Math.round(data.length * 0.75 / 1024) })) });
      await new Promise((r) => setTimeout(r, 1200));
      return { ok: true, orderId: payload.orderId, preview: true };
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 150000);
    try {
      const res = await fetch(C.scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // "simple" request: no CORS preflight
        body: JSON.stringify(payload),
        redirect: 'follow',
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function setLoading(on, text) {
    const btn = $('next-btn');
    btn.disabled = on;
    $('back-btn').disabled = on;
    btn.classList.toggle('is-loading', on);
    btn.setAttribute('aria-busy', String(on));
    btn.querySelector('.btn__label').textContent = on ? (text || 'Sending your order…') : 'Submit order';
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (step < 3) { next(); return; } // Enter key on an earlier step = Next
    $('form-error').hidden = true;

    const failed = validateAll();
    if (failed.length) { reveal(failed[0].c); return; }

    submitting = true;
    setLoading(true, pendingUploads ? 'Preparing photos…' : 'Sending your order…');
    try {
      while (pendingUploads > 0) await new Promise((r) => setTimeout(r, 200));
      setLoading(true, 'Sending your order…');
      const payload = await buildPayload();
      const res = await send(payload);
      if (!res || !res.ok) throw new Error((res && res.error) || 'Something went wrong on our side.');
      showDone(res.orderId || orderId);
    } catch (err) {
      const msg = err.name === 'AbortError' || err instanceof TypeError
        ? 'We couldn\'t send your order. Please check your internet connection and try again. Everything you entered is still here.'
        : err.message + ' Everything you entered is still here. Please try again.';
      const box = $('form-error');
      box.textContent = msg;
      box.hidden = false;
      box.scrollIntoView({ block: 'center' });
    } finally {
      submitting = false;
      setLoading(false);
    }
  });

  function showDone(ref) {
    dirty = false;
    $('order-view').hidden = true;
    $('actionbar').hidden = true;
    document.body.classList.remove('has-bar');
    $('done-title').textContent = C.confirmation.title;
    $('done-message').textContent = C.confirmation.message;
    $('done-ref').textContent = ref;
    const done = $('done-view');
    done.hidden = false;
    window.scrollTo(0, 0);
    done.focus();
  }

  $('again-btn').addEventListener('click', () => { window.location.replace(window.location.pathname); });

  window.addEventListener('beforeunload', (e) => {
    if (dirty && !submitting && $('done-view').hidden) { e.preventDefault(); e.returnValue = ''; }
  });

  /* ------------------------------------------------------------ init */
  const logo = $('logo');
  logo.src = C.logo.src;
  logo.alt = C.logo.alt || C.businessName;
  document.title = 'Order Form · ' + C.businessName;
  $('preview-banner').hidden = !!C.scriptUrl;
  renderProducts();
  // Links like /order-form/?item=scratch-card (from the homepage) pre-pick that item.
  const preselect = C.products.find((p) => p.id === new URLSearchParams(location.search).get('item'));
  if (preselect) {
    const cb = $('sel-' + preselect.id);
    cb.checked = true;
    cb.dispatchEvent(new Event('change', { bubbles: true }));
    dirty = false; // arriving from a link isn't unsaved work: no "leave site?" prompt
  }
  renderCustomer();
  updateTotals();
  history.replaceState({ s: 0, i: 0 }, '');
  render();
})();
