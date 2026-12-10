# Invoice Tritunggal Lancar

Aplikasi web sederhana untuk membuat invoice Tritunggal Lancar. Dibangun menggunakan HTML, CSS, dan JavaScript tanpa framework, backend, atau database. Data invoice dapat diedit langsung di halaman browser.

Tersedia **2 template** yang dipilih lewat tombol di bagian atas halaman:

| Template | Untuk | Tautan langsung |
| --- | --- | --- |
| **Advertising** | Invoice jasa sablon, percetakan, konveksi (template awal) | `index.html` atau `index.html#advertising` |
| **FusionProject Studio** | Nota pembelian laptop / komputer di toko komputer, lengkap dengan garansi | `index.html#fusionproject` |

Website: [Invoice Tritunggal Lancar](https://fusionprojectid.github.io/inv-ttl/).

## Fitur bersama (kedua template)

- Tabel item dengan baris otomatis, subtotal, dan total yang dihitung otomatis.
- **Print** dan **Download PDF** (`Invoice-YYYY-MM-DD-Nama Klien.pdf`) selalu memakai template yang sedang aktif.

## Template Advertising

Nomor invoice otomatis `TTL-YYMMDD-001` (nomor order dapat diedit), tanggal otomatis dengan kalender, contoh isian klien abu-abu yang tidak ikut tercetak, serta pilihan **Tampilkan tanda tangan dan nama** (bila dimatikan, garis dan ruang tanda tangan tetap tersedia untuk tanda tangan manual).

Header Tritunggal Lancar Advertising, data klien (Kepada, Jabatan, Instansi, Alamat), item dengan Harga × Qty, **DP**, informasi pembayaran transfer BCA, dan tanda tangan.

```text
Total Tagihan = maksimum(0, Subtotal − DP)
```

## Template FusionProject Studio

Invoice penjualan laptop/komputer atas nama FusionProject Studio. Struktur dan gaya tabel sama dengan Advertising, tetapi warna mengikuti logo FusionProject (biru tua `#273f95`, biru `#1d69b4`, cyan `#20a5e0`; warna diatur lewat variabel di `.sheet-computer` pada `style.css`). Isi tabel dan ringkasan mengikuti format invoice toko komputer yang diberikan pemilik, dan seluruh isian dapat diedit manual:

- **Bagian atas** sama dengan Advertising: No. Invoice (`FPS-YYMMDD-001`, nomor order dapat diedit), Tanggal (kalender), Kepada, Jabatan, Instansi, Alamat.
- **Tabel barang** (gaya tabel sama dengan Advertising): Kode, Deskripsi Barang, Qty, Satuan, Harga, Diskon, Total, Nomor Seri, Garansi, Kelengkapan. Baris baru muncul otomatis saat baris terakhir diisi, atau lewat **Tambah Item**.
- **Catatan** (contoh: *Pembayaran Cash.*) dan dua butir **ketentuan garansi** (dapat diedit).
- Tanda tangan **Penjual** (gambar tanda tangan + nama Ardian Kustomo) dan **Pelanggan** (nama otomatis mengikuti kolom **Kepada**).
- **Ringkasan**: Sub Total, Diskon, Biaya Lain - Lain, Sudah dibayar, Sisa, dan Total.
- Kolom uang otomatis diberi titik ribuan setelah selesai diketik.
- Baris contoh (laptop ASUS TUF Gaming, Rp13.000.000) dapat ditimpa; **Sudah dibayar** juga diisi manual.

```text
Total item        = Harga × Qty − Diskon item
Sub Total         = jumlah seluruh Total item
Total             = maksimum(0, Sub Total − Diskon + Biaya Lain - Lain)
Sisa              = maksimum(0, Total − Sudah dibayar)
```

Pilihan "Tampilkan tanda tangan dan nama" berlaku untuk tanda tangan Penjual di kedua template; bila dimatikan, ruang dan garis tetap tersedia untuk tanda tangan manual.

## Struktur file

```text
inv-ttl/
├── index.html         # Dua lembar invoice (Advertising & FusionProject Studio) + pemilih template
├── style.css          # Tampilan bersama, gaya khusus FusionProject Studio, dan aturan cetak
├── script.js          # Logika per lembar (setupInvoice), pemilih template, terbilang, ekspor PDF
├── TTL logo.png       # Logo Advertising
├── FusionProject Studio.png   # Logo FusionProject Studio
├── ttd dian.png       # Gambar tanda tangan
└── README.md
```

## Menjalankan aplikasi

Tidak diperlukan build. Buka `index.html` di browser. Untuk ekspor PDF, gunakan server lokal agar pemuatan gambar lebih konsisten:

```powershell
python -m http.server 8080 --bind 127.0.0.1
```

Buka `http://127.0.0.1:8080` (atau `http://127.0.0.1:8080/#computer`). Koneksi internet diperlukan untuk memuat Font Awesome 6.5.0 dan html2pdf.js 0.10.1 dari CDN.

## Mengubah tampilan dan informasi

- Identitas perusahaan, rekening, dan nama penanda tangan ada di `index.html` (cari `sheetAdvertising` dan `sheetComputer`). Header FusionProject Studio: alamat sama dengan Advertising (Pakis, Kab. Malang dan Temas, Kota Batu); fusionprojecti.d@gmail.com; WhatsApp +6281 331 421 031; Instagram @fusionproject.id. Tanda tangan Penjual masih Ardian Kustomo.
- Warna ada di `:root` pada `style.css`; gaya khusus FusionProject Studio berada di bagian `TEMPLATE TTL COMPUTER`.
- Item contoh dan awalan nomor invoice tiap template diatur di bagian bawah `script.js` (objek `invoices`).
- Template baru dapat ditambah dengan menyalin salah satu `div.sheet` di `index.html`, menambah tombol di `.template-switch`, dan mendaftarkannya di objek `invoices` serta `TITLES`.

## Keterbatasan saat ini

- Data hanya berada di halaman yang sedang dibuka; memuat ulang menghapus perubahan. Data kedua template juga tidak saling berbagi.
- Belum ada tombol hapus baris; kosongkan isinya bila tidak diperlukan.
- Validasi angka belum lengkap (qty desimal dipotong, nilai negatif belum ditolak). Masukkan harga tanpa pecahan desimal.
- Tata letak menggunakan lebar A4 dan belum dioptimalkan untuk layar ponsel.
- Saat memperbarui GitHub Pages, unggah `index.html`, `style.css`, dan `script.js` bersama-sama dan naikkan parameter versi `?v=` pada HTML.
- Ekspor PDF bergantung pada CDN; bila gagal, gunakan **Print** lalu **Save as PDF**.

## Pemeriksaan manual

1. Ganti template lewat tombol atas; pastikan URL berubah menjadi `#advertising` / `#computer`.
2. **Advertising**: harga `100000`, Qty `2` → subtotal Rp200.000; DP `50000` → total Rp150.000.
3. **FusionProject Studio**: awalnya Sub Total, Sudah dibayar, dan Total sama-sama 13.000.000 dan Sisa 0. Isi Diskon item `500000` → Sub Total 12.500.000; isi Biaya Lain - Lain `50000` → Total 12.550.000; isi Sudah dibayar `10000000` → Sisa 2.550.000.
4. Isi **Kepada** pada template FusionProject Studio → nama otomatis muncul di bawah tanda tangan Pelanggan.
5. Isi kode pada baris terakhir → baris kosong baru muncul.
6. Cetak/Download PDF dan pastikan invoice tetap satu halaman A4 serta contoh isian abu-abu tidak tercetak.
