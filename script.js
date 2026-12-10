const idr = new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0});
const num = new Intl.NumberFormat('id-ID',{maximumFractionDigits:0});

/* ---------- Utilitas ---------- */
function parseCurrency(t){
  if(!t) return 0;
  // Hapus karakter non-angka
  const n = (' '+t).replace(/[^0-9]/g,'');
  return Number(n||0);
}

const pad2 = (n) => String(n).padStart(2, '0');
const toDateValue = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

// Gunakan tanggal lokal saat invoice dibuka, dengan format YYMMDD.
function formatInvoicePrefix(prefix, date) {
  return `${prefix}${String(date.getFullYear()).slice(-2)}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}-`;
}

/* Bagian bersama: nomor invoice, tanggal, data klien (kedua template) */
function setupMeta(root, prefix) {
  const $ = (selector) => root.querySelector(selector);
  // Contoh isian klien: abu-abu saat kosong, hitam saat diisi.
  root.querySelectorAll('.client-field').forEach((field) => {
    const updatePlaceholder = () => {
      field.dataset.empty = String(field.textContent.trim() === '');
    };
    field.addEventListener('input', updatePlaceholder);
    updatePlaceholder();
  });

  // Nomor invoice + tanggal
  const openedAt = new Date();
  $('.js-prefix').textContent = formatInvoicePrefix(prefix, openedAt);
  $('.js-order').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') event.preventDefault();
  });

  const invoiceDate = $('.js-date');
  invoiceDate.value = toDateValue(openedAt);
  const syncInvoiceDate = () => {
    $('.date-output').textContent = invoiceDate.value;
  };
  syncInvoiceDate();
  invoiceDate.addEventListener('input', syncInvoiceDate);
  invoiceDate.addEventListener('change', syncInvoiceDate);
  invoiceDate.addEventListener('click', () => {
    if (typeof invoiceDate.showPicker === 'function') {
      try { invoiceDate.showPicker(); } catch { /* Pemilih bawaan tetap tersedia melalui ikon kalender. */ }
    }
  });
}

/* ====================================================
   TEMPLATE 1 : ADVERTISING
   ==================================================== */
function setupAdvertising(root) {
  const $ = (selector) => root.querySelector(selector);
  const tBody = $('tbody');
  const sumSubtotal = $('.js-subtotal');
  const sumGrand = $('.js-grand');
  const deduct = $('.js-deduct'); // DP

  setupMeta(root, 'TTL-');

  function refreshNumbers() {
    let i = 1;
    tBody.querySelectorAll('tr').forEach((tr) => {
      tr.querySelector('.col-no').textContent = i++;
    });
  }

  function makeRow(desc = '', price = 0, qty = 1) {
    const tr = document.createElement('tr');
    const displayPrice = price === 0 ? '' : price;
    const subTotal = price * qty;
    const displaySub = subTotal === 0 ? 'Rp0' : idr.format(subTotal);
    tr.innerHTML = `<td class="col-no">-</td>
                <td class="col-desc" contenteditable placeholder="Deskripsi item...">${desc}</td>
                <td class="col-price" contenteditable>${displayPrice}</td>
                <td class="col-qty" contenteditable>${qty}</td>
                <td class="col-sub">${displaySub}</td>`;
    tBody.appendChild(tr);
    refreshNumbers();
    return tr;
  }

  function calculateTotal() {
    let sub = 0;
    tBody.querySelectorAll('tr').forEach((tr) => {
      const p = parseCurrency(tr.querySelector('.col-price').textContent);
      const q = parseInt(tr.querySelector('.col-qty').textContent) || 0;
      const s = p * q;
      sub += s;
      tr.querySelector('.col-sub').textContent = idr.format(s);
    });
    sumSubtotal.textContent = idr.format(sub);
    const dp = parseCurrency(deduct.textContent);
    sumGrand.textContent = idr.format(Math.max(0, sub - dp));
  }

  function isRowFilled(tr) {
    const desc = tr.querySelector('.col-desc').textContent.trim();
    const priceText = tr.querySelector('.col-price').textContent.trim();
    return desc.length > 0 || (priceText.length > 0 && priceText !== '0');
  }

  tBody.addEventListener('input', (e) => {
    calculateTotal();
    const rows = tBody.querySelectorAll('tr');
    const lastRow = rows[rows.length - 1];
    if (lastRow && lastRow.contains(e.target) && isRowFilled(lastRow)) makeRow('', 0, 1);
  });
  deduct.addEventListener('input', calculateTotal);

  makeRow('Desain & Produksi', 1500000, 1);
  makeRow('', 0, 1);
  calculateTotal();

  return {
    root,
    calculate: calculateTotal,
    addRow() {
      const row = makeRow('', 0, 1);
      row.querySelector('.col-desc').focus();
    },
    clientName: () => $('.js-client').textContent
  };
}

/* ====================================================
   TEMPLATE 2 : FUSIONPROJECT STUDIO
   Kolom: Kode | Deskripsi Barang | Qty | Satuan | Harga | Diskon | Total |
          Nomor Seri | Garansi | Kelengkapan
   Ringkasan: Sub Total, Diskon, Biaya Lain - Lain, Sudah dibayar, Sisa, Total
   ==================================================== */
const COMPUTER_SAMPLE = {
  kode: '110935',
  desc: 'LAPTOP ASUS TUF GAMING A15 FA506NFRR725B1T-OM (AMD RYZEN 7-7435HS/8GB DDR5/512GB PCIE NVME M.2 SSD/NVIDIA GEFORCE RTX2050 4GB/15.6 INCH FHD IPS 144HZ/CAMERA/BACKLIT KEYBOARD RGB/WI-FI 6/BLUETOOTH 5.3/WIN11+OHS21/RESMI) GRAPHITE BLACK',
  qty: 1,
  satuan: 'UNIT',
  harga: 13000000,
  diskon: 0,
  garansi: '2 TH DISTRI (3 HR GANTI BARU)'
};

function setupComputer(root) {
  const $ = (selector) => root.querySelector(selector);
  const tBody = $('tbody');
  const el = {
    subtotal: $('.js-subtotal'), deduct: $('.js-deduct'), fee: $('.js-fee'),
    paid: $('.js-paid'), sisa: $('.js-sisa'), grand: $('.js-grand')
  };
  const moneyFields = [el.deduct, el.fee, el.paid];

  setupMeta(root, 'FPS-');
  // Nama pelanggan otomatis muncul di bawah kolom tanda tangan Pelanggan.
  const buyerName = $('.js-buyer-name');
  const client = $('.js-client');
  const syncBuyer = () => { buyerName.textContent = client.textContent.trim(); };
  client.addEventListener('input', syncBuyer);
  syncBuyer();

  function makeRow(d = {}) {
    const tr = document.createElement('tr');
    const money = (v) => (v === undefined || v === '' ? '' : num.format(v));
    tr.innerHTML = `<td class="c-kode" contenteditable>${d.kode ?? ''}</td>
      <td class="c-desc" contenteditable>${d.desc ?? ''}</td>
      <td class="c-qty" contenteditable>${d.qty ?? 1}</td>
      <td class="c-sat" contenteditable>${d.satuan ?? ''}</td>
      <td class="c-harga" contenteditable>${money(d.harga)}</td>
      <td class="c-diskon" contenteditable>${money(d.diskon ?? 0)}</td>
      <td class="c-total">0</td>
      <td class="c-sn" contenteditable></td>
      <td class="c-garansi" contenteditable>${d.garansi ?? ''}</td>
      <td class="c-lengkap" contenteditable></td>`;
    tBody.appendChild(tr);
    return tr;
  }

  function calculate() {
    let sub = 0;
    tBody.querySelectorAll('tr').forEach((tr) => {
      const harga = parseCurrency(tr.querySelector('td.c-harga').textContent);
      const qty = parseInt(tr.querySelector('td.c-qty').textContent) || 0;
      const diskon = parseCurrency(tr.querySelector('td.c-diskon').textContent);
      const total = Math.max(0, harga * qty - diskon);
      sub += total;
      tr.querySelector('td.c-total').textContent = num.format(total);
    });
    const total = Math.max(0, sub - parseCurrency(el.deduct.textContent) + parseCurrency(el.fee.textContent));
    el.subtotal.textContent = num.format(sub);
    el.grand.textContent = num.format(total);
    el.sisa.textContent = num.format(Math.max(0, total - parseCurrency(el.paid.textContent)));
  }

  const isRowFilled = (tr) =>
    ['td.c-kode', 'td.c-desc', 'td.c-harga'].some((s) => tr.querySelector(s).textContent.trim() !== '');

  tBody.addEventListener('input', (e) => {
    calculate();
    const rows = tBody.querySelectorAll('tr');
    const lastRow = rows[rows.length - 1];
    if (lastRow && lastRow.contains(e.target) && isRowFilled(lastRow)) makeRow({ qty: 1 });
  });
  moneyFields.forEach((field) => field.addEventListener('input', calculate));

  // Rapikan angka (titik ribuan) saat selesai mengetik di kolom uang.
  root.addEventListener('focusout', (e) => {
    const cell = e.target;
    if (!(cell instanceof HTMLElement)) return;
    const isMoney = cell.matches('td.c-harga, td.c-diskon') || moneyFields.includes(cell);
    if (isMoney && cell.textContent.trim() !== '') {
      cell.textContent = num.format(parseCurrency(cell.textContent));
    }
  });

  makeRow(COMPUTER_SAMPLE);
  makeRow({ qty: 1 });
  calculate();

  return {
    root,
    calculate,
    addRow() {
      const row = makeRow({ qty: 1 });
      row.querySelector('td.c-kode').focus();
    },
    clientName: () => $('.js-client').textContent
  };
}

const invoices = {
  advertising: setupAdvertising(document.getElementById('sheetAdvertising')),
  fusionproject: setupComputer(document.getElementById('sheetComputer'))
};

const TITLES = {
  advertising: 'Invoice – Tritunggal Lancar Advertising',
  fusionproject: 'Invoice – FusionProject Studio'
};

/* ---------- Pilihan template ---------- */
let activeTemplate = 'advertising';
const templateButtons = document.querySelectorAll('.template-switch button');

function showTemplate(name, updateHash = true) {
  if (!invoices[name]) name = 'advertising';
  activeTemplate = name;
  Object.entries(invoices).forEach(([key, inv]) => { inv.root.hidden = key !== name; });
  templateButtons.forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.template === name));
  });
  document.querySelector('.app').dataset.template = name;
  document.title = TITLES[name];
  if (updateHash) {
    // Bisa ditolak di iframe/pratinjau terbatas; pergantian template tetap berjalan.
    try { history.replaceState(null, '', `#${name}`); } catch { /* abaikan */ }
  }
}
templateButtons.forEach((button) => {
  button.addEventListener('click', () => showTemplate(button.dataset.template));
});
// Tautan langsung: index.html#fusionproject membuka template FusionProject Studio.
showTemplate(location.hash.slice(1), false);
window.addEventListener('hashchange', () => showTemplate(location.hash.slice(1), false));

/* ---------- Tanda tangan penjual (kedua template) ---------- */
const showSignature = document.getElementById('showSignature');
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

/* ---------- Tombol aksi ---------- */
document.getElementById('addItemBtn').addEventListener('click', () => {
  invoices[activeTemplate].addRow();
});

document.getElementById('printBtn').addEventListener('click', () => {
  invoices[activeTemplate].calculate();
  window.print();
});

function getInvoiceFilename(date, clientName) {
  const client = clientName.trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g, '')
    .replace(/\s+/g, ' ').replace(/[. ]+$/g, '').slice(0, 100).trim();
  return `Invoice-${toDateValue(date)}-${client || 'Tanpa Nama Klien'}.pdf`;
}

document.getElementById('exportPDF').addEventListener('click', async (event) => {
  if (typeof html2pdf !== 'function') {
    alert('Pustaka PDF belum tersedia. Periksa koneksi internet atau gunakan Print lalu Save as PDF.');
    return;
  }
  const invoice = invoices[activeTemplate];
  invoice.calculate();
  const button = event.currentTarget;
  const originalLabel = button.textContent;
  button.disabled = true;
  button.textContent = 'Memproses PDF…';
  const el = invoice.root;
  const originalHeight = el.style.height;
  el.style.height = 'auto';
  el.classList.add('exporting');

  const opt = {
    margin: 0,
    filename: getInvoiceFilename(new Date(), invoice.clientName()),
    image: { type: 'jpeg', quality: 1 },
    html2canvas: {
      useCORS: true, scrollY: 0, scrollX: 0, scale: 2, backgroundColor: '#ffffff',
      onclone: (doc) => {
        doc.body.style.background = '#ffffff';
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
  } catch (error) {
    console.error('Ekspor PDF gagal:', error);
    alert('PDF gagal dibuat. Silakan coba lagi atau gunakan Print lalu Save as PDF.');
  } finally {
    el.style.height = originalHeight;
    el.classList.remove('exporting');
    button.disabled = false;
    button.textContent = originalLabel;
  }
});
