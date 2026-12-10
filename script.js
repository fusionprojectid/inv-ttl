'use strict';

const idr = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
const num = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
const qtyFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });

const PDF_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
const STORE_KEY = 'inv-ttl:v1';

/* ====================================================
   UTILITAS
   ==================================================== */
const pad2 = (n) => String(n).padStart(2, '0');
const toDateValue = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

function fromDateValue(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date();
}

// Awalan nomor invoice mengikuti tanggal invoice, format YYMMDD.
function formatInvoicePrefix(prefix, date) {
  return `${prefix}${String(date.getFullYear()).slice(-2)}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}-`;
}

/* Angka gaya Indonesia: titik = ribuan, koma = desimal.
   "1.500.000" -> 1500000, "1,5" -> 1.5, "1.5" -> 1.5, "Rp 2.000" -> 2000.
   Tanda minus dan huruf tidak pernah dihitung, jadi nilai tidak bisa negatif. */
function parseNumber(text) {
  let t = String(text ?? '').replace(/[^\d.,]/g, '');
  if (!t) return 0;
  if (t.includes(',')) {
    t = t.replace(/\./g, '').replace(',', '.').replace(/,/g, '');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(t)) {
    t = t.replace(/\./g, '');
  } else if (t.split('.').length > 2) {
    t = t.replace(/\./g, '');
  }
  const n = Number(t);
  return Number.isFinite(n) && n > 0 ? n : 0;
}
const parseMoney = (text) => Math.round(parseNumber(text));
// Kompatibel dengan nama lama.
const parseCurrency = parseMoney;

/* ====================================================
   PESAN STATUS (pengganti alert, juga untuk status simpan)
   ==================================================== */
const statusEl = document.getElementById('saveStatus');
let statusTimer = null;
function setStatus(message, tone = 'info', sticky = false) {
  if (!statusEl) return;
  statusEl.textContent = message;
  statusEl.dataset.tone = tone;
  clearTimeout(statusTimer);
  if (!sticky) statusTimer = setTimeout(showSavedStatus, 6000);
}

/* ====================================================
   KOLOM ANGKA: hanya angka positif, koma untuk desimal
   Atribut data-num: "money" | "money-rp" | "qty"
   ==================================================== */
const NUM_ALLOWED = /^[\d.,]*$/;

function flashInvalid(cell) {
  cell.classList.remove('num-invalid');
  void cell.offsetWidth; // ulangi animasi
  cell.classList.add('num-invalid');
  setStatus('Kolom ini hanya menerima angka positif. Gunakan koma untuk desimal, mis. 1,5.', 'warn');
}

function formatNumberCell(cell) {
  const raw = cell.textContent.trim();
  const kind = cell.dataset.num;
  if (raw === '') {
    if (kind === 'money-rp') cell.textContent = idr.format(0);
    return;
  }
  if (kind === 'qty') cell.textContent = qtyFormat.format(parseNumber(raw));
  else if (kind === 'money-rp') cell.textContent = idr.format(parseMoney(raw));
  else cell.textContent = num.format(parseMoney(raw));
}

document.addEventListener('beforeinput', (e) => {
  const cell = e.target instanceof Element && e.target.closest('[data-num]');
  if (!cell) return;
  if (e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak') {
    e.preventDefault();
    return;
  }
  if (typeof e.data === 'string' && !NUM_ALLOWED.test(e.data)) {
    e.preventDefault();
    flashInvalid(cell);
  }
});

document.addEventListener('paste', (e) => {
  const cell = e.target instanceof Element && e.target.closest('[data-num]');
  if (!cell) return;
  e.preventDefault();
  const text = (e.clipboardData || window.clipboardData).getData('text/plain') || '';
  const clean = text.replace(/[^\d.,]/g, '');
  if (/-|[a-z]/i.test(text.replace(/rp/ig, ''))) flashInvalid(cell);
  document.execCommand('insertText', false, clean);
});

document.addEventListener('drop', (e) => {
  if (e.target instanceof Element && e.target.closest('[data-num]')) e.preventDefault();
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  if (e.target instanceof Element && e.target.closest('[data-num], .js-order')) e.preventDefault();
});

// Rapikan angka (titik ribuan / Rp) saat selesai mengetik.
document.addEventListener('focusout', (e) => {
  const cell = e.target instanceof Element && e.target.closest('[data-num]');
  if (cell) {
    formatNumberCell(cell);
    const inv = Object.values(invoices).find((i) => i.root.contains(cell));
    if (inv) inv.calculate();
  }
});

/* ====================================================
   PEMBUAT SEL TABEL
   ==================================================== */
function makeCell(className, text = '', opts = {}) {
  const td = document.createElement('td');
  td.className = className;
  if (opts.editable !== false) td.contentEditable = 'plaintext-only';
  if (opts.num) {
    td.dataset.num = opts.num;
    td.inputMode = opts.num === 'qty' ? 'decimal' : 'numeric';
  }
  td.textContent = text;
  return td;
}

function makeDeleteCell(onDelete) {
  const td = document.createElement('td');
  td.className = 'row-tools';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'row-del';
  btn.title = 'Hapus baris';
  btn.setAttribute('aria-label', 'Hapus baris');
  btn.textContent = '×';
  btn.addEventListener('click', onDelete);
  td.appendChild(btn);
  return td;
}

const text = (root, selector) => (root.querySelector(selector)?.textContent ?? '').trim();

/* ====================================================
   BAGIAN BERSAMA: nomor invoice, tanggal, data klien
   ==================================================== */
const DOC_TYPES = ['invoice', 'nota'];

// Watermark LUNAS hanya bisa disembunyikan di mode Nota Penjualan.
// Di mode Invoice tidak ada tombolnya, jadi watermark selalu otomatis.
function stampForcedOff(root) {
  return root.dataset.doc === 'nota' && root.dataset.stamp === 'off';
}

function setupMeta(root, prefix) {
  const $ = (selector) => root.querySelector(selector);
  const invoiceDate = $('.js-date');
  const order = $('.js-order');

  root.querySelectorAll('.client-field').forEach((field) => {
    field.addEventListener('input', () => updatePlaceholder(field));
    updatePlaceholder(field);
  });

  const syncInvoiceDate = () => {
    if (!invoiceDate.value) invoiceDate.value = toDateValue(new Date());
    $('.date-output').textContent = invoiceDate.value;
    $('.js-prefix').textContent = formatInvoicePrefix(prefix, fromDateValue(invoiceDate.value));
  };
  invoiceDate.value = toDateValue(new Date());
  syncInvoiceDate();
  invoiceDate.addEventListener('input', syncInvoiceDate);
  invoiceDate.addEventListener('change', syncInvoiceDate);
  invoiceDate.addEventListener('click', () => {
    if (typeof invoiceDate.showPicker === 'function') {
      try { invoiceDate.showPicker(); } catch { /* Pemilih bawaan tetap tersedia melalui ikon kalender. */ }
    }
  });

  return {
    get: () => ({ order: order.textContent.trim(), date: invoiceDate.value, doc: root.dataset.doc }),
    set(meta = {}) {
      if (DOC_TYPES.includes(meta.doc)) root.dataset.doc = meta.doc;
      if (meta.order) order.textContent = meta.order;
      if (meta.date) invoiceDate.value = meta.date;
      syncInvoiceDate();
    },
    // Invoice baru: tanggal hari ini; nomor urut naik bila tanggalnya sama.
    next() {
      const today = toDateValue(new Date());
      const prev = parseInt(order.textContent.replace(/\D/g, ''), 10) || 0;
      order.textContent = String(invoiceDate.value === today ? prev + 1 : 1).padStart(3, '0');
      invoiceDate.value = today;
      syncInvoiceDate();
    }
  };
}

function updatePlaceholder(field) {
  field.dataset.empty = String(field.textContent.trim() === '');
}

/* ====================================================
   TEMPLATE 1 : ADVERTISING
   ==================================================== */
const ADVERTISING_SAMPLE = [{ desc: 'Desain & Produksi', price: '1.500.000', qty: '1' }];

function setupAdvertising(root, saved) {
  const $ = (selector) => root.querySelector(selector);
  const tBody = $('tbody');
  const sumSubtotal = $('.js-subtotal');
  const sumGrand = $('.js-grand');
  const deduct = $('.js-deduct'); // DP
  const stamp = $('.js-stamp');
  const meta = setupMeta(root, 'TTL-');

  function refreshNumbers() {
    tBody.querySelectorAll('tr').forEach((tr, i) => {
      tr.querySelector('.col-no').textContent = i + 1;
    });
  }

  function makeRow(d = {}) {
    const tr = document.createElement('tr');
    tr.append(
      makeCell('col-no', '-', { editable: false }),
      makeCell('col-desc', d.desc ?? ''),
      makeCell('col-price', d.price ?? '', { num: 'money' }),
      makeCell('col-qty', d.qty ?? '1', { num: 'qty' }),
      makeCell('col-sub', idr.format(0), { editable: false }),
      makeDeleteCell(() => deleteRow(tr))
    );
    tBody.appendChild(tr);
    refreshNumbers();
    return tr;
  }

  function deleteRow(tr) {
    tr.remove();
    if (!tBody.querySelector('tr')) makeRow();
    refreshNumbers();
    calculateTotal();
    saveSoon();
  }

  function calculateTotal() {
    let sub = 0;
    tBody.querySelectorAll('tr').forEach((tr) => {
      const p = parseMoney(tr.querySelector('.col-price').textContent);
      const q = parseNumber(tr.querySelector('.col-qty').textContent);
      const s = Math.round(p * q);
      sub += s;
      tr.querySelector('.col-sub').textContent = idr.format(s);
    });
    sumSubtotal.textContent = idr.format(sub);
    const dp = parseMoney(deduct.textContent);
    sumGrand.textContent = idr.format(Math.max(0, sub - dp));
    // DP >= Subtotal -> watermark LUNAS di kolom pembayaran.
    stamp.hidden = !(sub > 0 && dp >= sub) || stampForcedOff(root);
  }

  function isRowFilled(tr) {
    const desc = tr.querySelector('.col-desc').textContent.trim();
    return desc.length > 0 || parseMoney(tr.querySelector('.col-price').textContent) > 0;
  }

  tBody.addEventListener('input', (e) => {
    calculateTotal();
    const rows = tBody.querySelectorAll('tr');
    const lastRow = rows[rows.length - 1];
    if (lastRow && lastRow.contains(e.target) && isRowFilled(lastRow)) makeRow();
  });
  deduct.addEventListener('input', calculateTotal);

  function loadRows(rows) {
    tBody.textContent = '';
    rows.forEach((r) => makeRow(r));
    const last = tBody.lastElementChild;
    if (!last || isRowFilled(last)) makeRow();
  }

  function getState() {
    return {
      ...meta.get(),
      rows: [...tBody.querySelectorAll('tr')].map((tr) => ({
        desc: tr.querySelector('.col-desc').textContent,
        price: tr.querySelector('.col-price').textContent,
        qty: tr.querySelector('.col-qty').textContent
      })),
      deduct: deduct.textContent,
      stamp: root.dataset.stamp !== 'off'
    };
  }

  function setState(state) {
    meta.set(state);
    root.dataset.stamp = state.stamp === false ? 'off' : 'on';
    loadRows(Array.isArray(state.rows) ? state.rows : []);
    deduct.textContent = state.deduct || idr.format(0);
    calculateTotal();
  }

  if (saved) setState(saved);
  else { loadRows(ADVERTISING_SAMPLE); formatNumberCell(deduct); calculateTotal(); }

  return {
    root,
    calculate: calculateTotal,
    addRow() {
      makeRow().querySelector('.col-desc').focus();
    },
    clientName: () => $('.js-client').textContent,
    getState,
    reset() {
      meta.next();
      loadRows([]);
      deduct.textContent = idr.format(0);
      calculateTotal();
    }
  };
}

/* ====================================================
   TEMPLATE 2 : FUSIONPROJECT STUDIO
   Kolom: Kode | Deskripsi Barang | Qty | Satuan | Harga | Diskon | Total |
          Nomor Seri | Garansi | Kelengkapan
   Ringkasan: Sub Total, Diskon, Biaya Lain - Lain, Uang Muka, Sisa, Status, Total
   ==================================================== */
const COMPUTER_SAMPLE = {
  kode: '110935',
  desc: 'LAPTOP ASUS TUF GAMING A15 FA506NFRR725B1T-OM (AMD RYZEN 7-7435HS/8GB DDR5/512GB PCIE NVME M.2 SSD/NVIDIA GEFORCE RTX2050 4GB/15.6 INCH FHD IPS 144HZ/CAMERA/BACKLIT KEYBOARD RGB/WI-FI 6/BLUETOOTH 5.3/WIN11+OHS21/RESMI) GRAPHITE BLACK',
  qty: '1',
  satuan: 'UNIT',
  harga: '13.000.000',
  diskon: '0',
  garansi: '2 TH DISTRI (3 HR GANTI BARU)'
};
// Kunci data baris -> kelas sel tabel.
const COMPUTER_COLS = {
  kode: 'c-kode', desc: 'c-desc', qty: 'c-qty', satuan: 'c-sat', harga: 'c-harga',
  diskon: 'c-diskon', sn: 'c-sn', garansi: 'c-garansi', lengkap: 'c-lengkap'
};

function setupComputer(root, saved) {
  const $ = (selector) => root.querySelector(selector);
  const tBody = $('tbody');
  const el = {
    subtotal: $('.js-subtotal'), deduct: $('.js-deduct'), fee: $('.js-fee'),
    paid: $('.js-paid'), sisa: $('.js-sisa'), grand: $('.js-grand'),
    status: $('.js-status'), stamp: $('.js-stamp'),
    note: $('.c-note-text'), terms: $('.c-terms')
  };
  const moneyFields = [el.deduct, el.fee, el.paid];
  const meta = setupMeta(root, 'FPS-');

  // Nama pelanggan otomatis muncul di bawah kolom tanda tangan Pelanggan.
  const buyerName = $('.js-buyer-name');
  const client = $('.js-client');
  const syncBuyer = () => { buyerName.textContent = client.textContent.trim(); };
  client.addEventListener('input', syncBuyer);
  syncBuyer();

  function makeRow(d = {}) {
    const tr = document.createElement('tr');
    tr.append(
      makeCell('c-kode', d.kode ?? ''),
      makeCell('c-desc', d.desc ?? ''),
      makeCell('c-qty', d.qty ?? '1', { num: 'qty' }),
      makeCell('c-sat', d.satuan ?? ''),
      makeCell('c-harga', d.harga ?? '', { num: 'money' }),
      makeCell('c-diskon', d.diskon ?? '0', { num: 'money' }),
      makeCell('c-total', '0', { editable: false }),
      makeCell('c-sn', d.sn ?? ''),
      makeCell('c-garansi', d.garansi ?? ''),
      makeCell('c-lengkap', d.lengkap ?? ''),
      makeDeleteCell(() => deleteRow(tr))
    );
    tBody.appendChild(tr);
    return tr;
  }

  function deleteRow(tr) {
    tr.remove();
    if (!tBody.querySelector('tr')) makeRow();
    calculate();
    saveSoon();
  }

  function calculate() {
    let sub = 0;
    tBody.querySelectorAll('tr').forEach((tr) => {
      const harga = parseMoney(tr.querySelector('td.c-harga').textContent);
      const qty = parseNumber(tr.querySelector('td.c-qty').textContent);
      const diskon = parseMoney(tr.querySelector('td.c-diskon').textContent);
      const total = Math.max(0, Math.round(harga * qty) - diskon);
      sub += total;
      tr.querySelector('td.c-total').textContent = num.format(total);
    });
    const total = Math.max(0, sub - parseMoney(el.deduct.textContent) + parseMoney(el.fee.textContent));
    el.subtotal.textContent = num.format(sub);
    el.grand.textContent = num.format(total);
    // Uang Muka >= Total -> otomatis LUNAS.
    const paid = parseMoney(el.paid.textContent);
    el.sisa.textContent = num.format(Math.max(0, total - paid));
    const lunas = total > 0 && paid >= total;
    el.status.textContent = total > 0 ? (lunas ? 'LUNAS' : 'BELUM LUNAS') : '-';
    el.status.dataset.state = total > 0 ? (lunas ? 'lunas' : 'belum') : '';
    el.stamp.hidden = !lunas || stampForcedOff(root);
  }

  const isRowFilled = (tr) =>
    ['td.c-kode', 'td.c-desc', 'td.c-harga'].some((s) => tr.querySelector(s).textContent.trim() !== '');

  tBody.addEventListener('input', (e) => {
    calculate();
    const rows = tBody.querySelectorAll('tr');
    const lastRow = rows[rows.length - 1];
    if (lastRow && lastRow.contains(e.target) && isRowFilled(lastRow)) makeRow();
  });
  moneyFields.forEach((field) => field.addEventListener('input', calculate));

  function loadRows(rows) {
    tBody.textContent = '';
    rows.forEach((r) => makeRow(r));
    const last = tBody.lastElementChild;
    if (!last || isRowFilled(last)) makeRow();
  }

  // Ketentuan garansi disimpan sebagai daftar baris teks.
  const getTerms = () => [...el.terms.querySelectorAll('li')].map((li) => li.textContent.trim()).filter(Boolean);
  function setTerms(lines) {
    const ol = document.createElement('ol');
    lines.forEach((line) => {
      const li = document.createElement('li');
      li.textContent = line;
      ol.appendChild(li);
    });
    el.terms.replaceChildren(ol);
  }

  function getState() {
    return {
      ...meta.get(),
      rows: [...tBody.querySelectorAll('tr')].map((tr) => Object.fromEntries(
        Object.entries(COMPUTER_COLS).map(([key, cls]) => [key, tr.querySelector(`td.${cls}`).textContent])
      )),
      deduct: el.deduct.textContent,
      fee: el.fee.textContent,
      paid: el.paid.textContent,
      note: el.note.textContent,
      terms: getTerms(),
      stamp: root.dataset.stamp !== 'off'
    };
  }

  function setState(state) {
    meta.set(state);
    root.dataset.stamp = state.stamp === false ? 'off' : 'on';
    loadRows(Array.isArray(state.rows) ? state.rows : []);
    el.deduct.textContent = state.deduct || '0';
    el.fee.textContent = state.fee || '0';
    el.paid.textContent = state.paid || '0';
    if (typeof state.note === 'string') el.note.textContent = state.note;
    if (Array.isArray(state.terms) && state.terms.length) setTerms(state.terms);
    calculate();
  }

  if (saved) setState(saved);
  else { loadRows([COMPUTER_SAMPLE]); calculate(); }

  return {
    root,
    calculate,
    addRow() {
      makeRow().querySelector('td.c-kode').focus();
    },
    clientName: () => $('.js-client').textContent,
    getState,
    reset() {
      meta.next();
      loadRows([]);
      moneyFields.forEach((f) => { f.textContent = '0'; });
      calculate();
    }
  };
}

/* ====================================================
   PENYIMPANAN OTOMATIS (localStorage, hanya di browser ini)
   ==================================================== */
const storage = {
  read() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || null; } catch { return null; }
  },
  write(data) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); return true; } catch { return false; }
  }
};

const saved = storage.read();
const savedSheets = (saved && saved.sheets) || {};

const invoices = {
  advertising: setupAdvertising(document.getElementById('sheetAdvertising'), savedSheets.advertising),
  fusionproject: setupComputer(document.getElementById('sheetComputer'), savedSheets.fusionproject)
};

const COMPANIES = {
  advertising: 'Tritunggal Lancar Advertising',
  fusionproject: 'FusionProject Studio'
};
const DOC_LABELS = { invoice: 'Invoice', nota: 'Nota Penjualan' };
const docOf = (name) => invoices[name].root.dataset.doc === 'nota' ? 'nota' : 'invoice';

/* ---------- Data klien dipakai bersama oleh kedua template ---------- */
const clientFields = () => document.querySelectorAll('.client-field[data-field]');

function setClientField(key, value) {
  clientFields().forEach((field) => {
    if (field.dataset.field === key && field.textContent !== value) {
      field.textContent = value;
      updatePlaceholder(field);
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
}

clientFields().forEach((field) => {
  field.addEventListener('input', () => setClientField(field.dataset.field, field.textContent));
});

function getClient() {
  const data = {};
  document.querySelectorAll('#sheetAdvertising .client-field[data-field]').forEach((f) => {
    data[f.dataset.field] = f.textContent;
  });
  return data;
}

if (saved && saved.client) {
  Object.entries(saved.client).forEach(([key, value]) => setClientField(key, String(value ?? '')));
}

/* ---------- Simpan ---------- */
const showSignature = document.getElementById('showSignature');
if (saved && typeof saved.showSignature === 'boolean') showSignature.checked = saved.showSignature;

let saveTimer = null;
let lastSavedAt = saved && saved.savedAt ? new Date(saved.savedAt) : null;
let storageOk = true;

function saveNow() {
  clearTimeout(saveTimer);
  saveTimer = null;
  const data = {
    v: 1,
    savedAt: new Date().toISOString(),
    showSignature: showSignature.checked,
    client: getClient(),
    sheets: Object.fromEntries(Object.entries(invoices).map(([k, inv]) => [k, inv.getState()]))
  };
  storageOk = storage.write(data);
  if (storageOk) lastSavedAt = new Date();
  showSavedStatus();
}

function saveSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 400);
}

function showSavedStatus() {
  if (!statusEl) return;
  if (!storageOk) {
    statusEl.textContent = 'Browser ini tidak mengizinkan penyimpanan otomatis (mis. mode privat). Data hilang bila halaman dimuat ulang.';
    statusEl.dataset.tone = 'warn';
    return;
  }
  statusEl.dataset.tone = 'info';
  statusEl.textContent = lastSavedAt
    ? `Tersimpan otomatis di browser ini · ${pad2(lastSavedAt.getHours())}.${pad2(lastSavedAt.getMinutes())}`
    : 'Perubahan tersimpan otomatis di browser ini.';
}

const appEl = document.querySelector('.app');
appEl.addEventListener('input', saveSoon);
appEl.addEventListener('change', saveSoon);
appEl.addEventListener('focusout', saveSoon);
window.addEventListener('pagehide', () => { if (saveTimer) saveNow(); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && saveTimer) saveNow();
});
showSavedStatus();

/* ====================================================
   PILIHAN TEMPLATE
   ==================================================== */
let activeTemplate = 'advertising';
const templateButtons = document.querySelectorAll('.template-switch button');

function showTemplate(name, updateHash = true) {
  if (!invoices[name]) name = 'advertising';
  activeTemplate = name;
  Object.entries(invoices).forEach(([key, inv]) => { inv.root.hidden = key !== name; });
  templateButtons.forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.template === name));
  });
  appEl.dataset.template = name;
  refreshDocType();
  refreshStampBtn();
  if (updateHash) {
    // Bisa ditolak di iframe/pratinjau terbatas; pergantian template tetap berjalan.
    try { history.replaceState(null, '', `#${name}`); } catch { /* abaikan */ }
  }
}
templateButtons.forEach((button) => {
  button.addEventListener('click', () => showTemplate(button.dataset.template));
});

/* ---------- Jenis dokumen: Invoice (Tagihan) atau Nota Penjualan ----------
   Dipilih terpisah untuk tiap template dan ikut tersimpan otomatis. */
const docButtons = document.querySelectorAll('.doctype-switch button');

function refreshDocType() {
  const doc = docOf(activeTemplate);
  docButtons.forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.doc === doc));
  });
  document.title = `${DOC_LABELS[doc]} – ${COMPANIES[activeTemplate]}`;
}
docButtons.forEach((button) => {
  button.addEventListener('click', () => {
    invoices[activeTemplate].root.dataset.doc = button.dataset.doc;
    refreshDocType();
    refreshStampBtn();
    invoices[activeTemplate].calculate();
    saveSoon();
  });
});
/* ---------- Watermark LUNAS: tampil / sembunyi (hanya mode Nota Penjualan) ----------
   Dipilih terpisah untuk tiap template dan ikut tersimpan otomatis. Watermark hanya
   muncul bila syarat LUNAS terpenuhi DAN tombol ini "Tampil". Di mode Invoice
   tombol disembunyikan dan watermark tetap otomatis. */
const stampBtn = document.getElementById('stampBtn');
const stampBtnLabel = document.getElementById('stampBtnLabel');

function refreshStampBtn() {
  stampBtn.hidden = docOf(activeTemplate) !== 'nota';
  if (stampBtn.hidden) return;
  const on = invoices[activeTemplate].root.dataset.stamp !== 'off';
  stampBtn.setAttribute('aria-pressed', String(on));
  stampBtnLabel.textContent = `Watermark LUNAS: ${on ? 'Tampil' : 'Sembunyi'}`;
}
stampBtn.addEventListener('click', () => {
  const inv = invoices[activeTemplate];
  inv.root.dataset.stamp = inv.root.dataset.stamp === 'off' ? 'on' : 'off';
  inv.calculate();
  refreshStampBtn();
  saveSoon();
  if (inv.root.dataset.stamp === 'on') {
    setStatus('Watermark LUNAS aktif; muncul otomatis saat pembayaran lunas.', 'info');
  } else {
    setStatus('Watermark LUNAS disembunyikan (tidak tampil di layar, cetak, maupun PDF).', 'info');
  }
});

// Tautan langsung: index.html#fusionproject membuka template FusionProject Studio.
showTemplate(location.hash.slice(1), false);
window.addEventListener('hashchange', () => showTemplate(location.hash.slice(1), false));

/* ====================================================
   TAMPILAN PONSEL: lembar A4 diperkecil agar pas di layar
   ==================================================== */
const A4_WIDTH_PX = 210 * 96 / 25.4;
function fitSheets() {
  const available = document.documentElement.clientWidth - 16;
  const fit = Math.min(1, available / A4_WIDTH_PX);
  document.documentElement.style.setProperty('--fit', fit.toFixed(4));
}
fitSheets();
window.addEventListener('resize', fitSheets);

/* ====================================================
   TANDA TANGAN PENJUAL (kedua template)
   ==================================================== */
const syncSignature = () => {
  document.querySelectorAll('.signature').forEach((signature) => {
    signature.hidden = false;
    signature.classList.toggle('manual-signature', !showSignature.checked);
    signature.querySelectorAll('.sig-pad img, .signature-name').forEach((element) => {
      element.style.visibility = showSignature.checked ? 'visible' : 'hidden';
    });
  });
};
showSignature.addEventListener('change', syncSignature);
syncSignature();

/* ====================================================
   TOMBOL AKSI
   ==================================================== */
document.getElementById('addItemBtn').addEventListener('click', () => {
  invoices[activeTemplate].addRow();
  saveSoon();
});

// Invoice Baru: klik dua kali untuk konfirmasi (tanpa dialog bawaan browser).
const newInvoiceBtn = document.getElementById('newInvoiceBtn');
let confirmTimer = null;
newInvoiceBtn.addEventListener('click', () => {
  if (!newInvoiceBtn.classList.contains('confirming')) {
    newInvoiceBtn.classList.add('confirming');
    newInvoiceBtn.textContent = 'Klik lagi untuk mengosongkan';
    setStatus('Item, DP/diskon/uang muka, dan data klien akan dikosongkan. Nomor urut naik bila tanggalnya sama.', 'warn');
    confirmTimer = setTimeout(() => {
      newInvoiceBtn.classList.remove('confirming');
      newInvoiceBtn.textContent = 'Invoice Baru';
    }, 4000);
    return;
  }
  clearTimeout(confirmTimer);
  newInvoiceBtn.classList.remove('confirming');
  newInvoiceBtn.textContent = 'Invoice Baru';
  invoices[activeTemplate].reset();
  ['nama', 'jabatan', 'instansi', 'alamat'].forEach((key) => setClientField(key, ''));
  saveNow();
  setStatus('Invoice baru siap diisi.', 'info');
});

document.getElementById('printBtn').addEventListener('click', () => {
  invoices[activeTemplate].calculate();
  saveNow();
  try { window.print(); } catch { setStatus('Browser ini menolak perintah cetak.', 'warn'); }
});

function getInvoiceFilename(date, clientName, docName = 'Invoice') {
  const client = clientName.trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g, '')
    .replace(/\s+/g, ' ').replace(/[. ]+$/g, '').slice(0, 100).trim();
  return `${docName}-${toDateValue(date)}-${client || 'Tanpa Nama Klien'}.pdf`;
}

// html2pdf disimpan di folder vendor/. Bila file itu tidak ada, coba CDN sebagai cadangan.
function ensurePdfLibrary() {
  if (typeof html2pdf === 'function') return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = PDF_CDN;
    s.onload = () => resolve(typeof html2pdf === 'function');
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });
}

document.getElementById('exportPDF').addEventListener('click', async (event) => {
  const button = event.currentTarget;
  const originalLabel = button.textContent;
  button.disabled = true;
  button.textContent = 'Memproses PDF…';

  if (!(await ensurePdfLibrary())) {
    button.disabled = false;
    button.textContent = originalLabel;
    setStatus('Pustaka PDF tidak bisa dimuat. Gunakan Print lalu pilih "Save as PDF".', 'warn', true);
    return;
  }

  const invoice = invoices[activeTemplate];
  invoice.calculate();
  saveNow();
  const el = invoice.root;
  const originalHeight = el.style.height;
  el.style.height = 'auto';
  el.classList.add('exporting');

  const opt = {
    margin: 0,
    filename: getInvoiceFilename(fromDateValue(invoice.getState().date), invoice.clientName(),
      docOf(activeTemplate) === 'nota' ? 'Nota-Penjualan' : 'Invoice'),
    image: { type: 'jpeg', quality: 1 },
    html2canvas: {
      useCORS: true, scrollY: 0, scrollX: 0, scale: 2, backgroundColor: '#ffffff',
      windowWidth: Math.max(document.documentElement.clientWidth, Math.ceil(A4_WIDTH_PX) + 40),
      onclone: (doc) => {
        doc.body.style.background = '#ffffff';
        doc.documentElement.style.setProperty('--fit', '1');
        const overlay = doc.querySelector('.html2pdf__overlay');
        if (overlay) overlay.style.background = '#ffffff';
      }
    },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    pagebreak: { mode: ['css', 'legacy'] }
  };
  try {
    // Ukur dan tangkap salinan pada posisi yang sama. Container bawaan
    // html2pdf berada di tengah viewport; perubahan viewport saat capture
    // dapat menggeser hasil dan memotong sisi kiri invoice.
    const worker = html2pdf().set(opt).from(el).toContainer();
    await worker.get('container').then((container) => {
      Object.assign(container.style, {
        position: 'absolute', left: '0', top: '0', right: 'auto',
        margin: '0', transform: 'none', backgroundColor: '#ffffff'
      });
      Object.assign(container.parentElement.style, {
        left: '0', top: '0', margin: '0', padding: '0',
        transform: 'none', backgroundColor: '#ffffff'
      });
    });
    await worker.toCanvas().toPdf().save();
    setStatus('PDF selesai dibuat.', 'info');
  } catch (error) {
    console.error('Ekspor PDF gagal:', error);
    setStatus('PDF gagal dibuat. Coba lagi, atau gunakan Print lalu pilih "Save as PDF".', 'warn', true);
  } finally {
    el.style.height = originalHeight;
    el.classList.remove('exporting');
    button.disabled = false;
    button.textContent = originalLabel;
  }
});
