# Invoice Tritunggal Lancar

Aplikasi web sederhana untuk membuat invoice Tritunggal Lancar. Dibangun menggunakan HTML, CSS, dan JavaScript tanpa framework, backend, atau database. Data invoice dapat diedit langsung di halaman browser.

Tersedia **2 template** yang dipilih lewat tombol di bagian atas halaman:

| Template | Untuk | Tautan langsung |
| --- | --- | --- |
| **Advertising** | Invoice jasa sablon, percetakan, konveksi (template awal) | `index.html` atau `index.html#advertising` |
| **FusionProject Studio** | Nota pembelian laptop / komputer di toko komputer, lengkap dengan garansi | `index.html#fusionproject` |

Website: [Invoice Tritunggal Lancar](https://fusionprojectid.github.io/inv-ttl/).

## Jenis dokumen: Invoice (Tagihan) atau Nota Penjualan

Di bawah pilihan template ada tombol **Cetak sebagai: Invoice (Tagihan) | Nota Penjualan**. Pilihan ini berlaku untuk template yang sedang aktif dan **disimpan terpisah per template** (bawaan: Advertising = Invoice, FusionProject Studio = Nota Penjualan).

| Pilihan | Judul lembar | Label nomor | Nama file PDF | Judul tab browser |
| --- | --- | --- | --- | --- |
| Invoice (Tagihan) | INVOICE | Invoice No. | `Invoice-YYYY-MM-DD-Nama Klien.pdf` | Invoice – *nama usaha* |
| Nota Penjualan | NOTA PENJUALAN | Nota No. | `Nota-Penjualan-YYYY-MM-DD-Nama Klien.pdf` | Nota Penjualan – *nama usaha* |

Isi tabel, perhitungan, dan nomor tidak berubah; hanya judul, label nomor, dan nama file yang mengikuti pilihan.

## Watermark LUNAS

Cap **LUNAS** berupa watermark besar, transparan, dan miring, ditampilkan di **kolom pembayaran** (bukan lagi di bawah judul). Cap tidak menghalangi klik/pengetikan dan ikut tercetak serta masuk PDF, baik untuk Invoice maupun Nota Penjualan.

- **Advertising**: muncul di blok *PEMBAYARAN* bila Subtotal > 0 dan **DP ≥ Subtotal** (Total Tagihan Rp0).
- **FusionProject Studio**: muncul di kotak ringkasan (Sub Total sampai Total) bila Total > 0 dan **Uang Muka ≥ Total** (Status = LUNAS).

### Tombol Watermark LUNAS (hanya mode Nota Penjualan)

Saat **Cetak sebagai: Nota Penjualan** dipilih, muncul tombol **Watermark LUNAS: Tampil / Sembunyi** di barisan tombol bawah. Tombol ini berlaku untuk template yang sedang aktif, disimpan terpisah per template, dan ikut tersimpan otomatis di browser (bawaan: Tampil). Di mode **Invoice (Tagihan)** tombol tidak muncul dan watermark tetap otomatis.

- **Tampil**: watermark muncul otomatis saat syarat LUNAS terpenuhi (perilaku seperti biasa).
- **Sembunyi**: watermark tidak tampil di layar, Print, maupun PDF, walaupun sudah lunas. Pilihan ini hanya berlaku selama mode Nota Penjualan; bila pindah ke mode Invoice, watermark kembali otomatis.
- Tombol tidak bisa memaksa watermark muncul bila belum lunas.
- Baris **Status** di FusionProject Studio tetap menulis LUNAS / BELUM LUNAS; tombol hanya mengatur cap watermark-nya.

## Fitur bersama (kedua template)

- Tabel item dengan baris otomatis, subtotal, dan total yang dihitung otomatis.
- **Tersimpan otomatis** di browser (localStorage): memuat ulang halaman tidak menghapus isian. Status penyimpanan tampil di bawah tombol.
- **Data klien dipakai bersama**: Kepada, Jabatan, Instansi, dan Alamat yang diisi di satu template langsung muncul di template lain.
- **Hapus baris** lewat tombol × di kanan tiap baris (tidak ikut tercetak).
- **Invoice Baru** (klik dua kali untuk konfirmasi): mengosongkan item, DP/diskon, dan data klien template aktif; tanggal jadi hari ini dan nomor urut naik bila tanggalnya sama. Catatan dan ketentuan garansi tetap.
- **Kolom angka** hanya menerima angka positif. Format Indonesia: titik = ribuan, koma = desimal (Qty `1,5` atau `1.5`). Harga berdesimal dibulatkan ke rupiah terdekat. Huruf dan tanda minus ditolak dengan tanda merah singkat.
- **Layar ponsel**: lembar A4 diperkecil otomatis agar pas di layar; hasil cetak dan PDF tetap A4.
- **Print** dan **Download PDF** (tanggal mengikuti tanggal invoice) selalu memakai template dan jenis dokumen yang sedang aktif.

## Template Advertising

Nomor invoice otomatis `TTL-YYMMDD-001` (YYMMDD mengikuti tanggal invoice; nomor order dapat diedit), tanggal otomatis dengan kalender, contoh isian klien abu-abu yang tidak ikut tercetak, serta pilihan **Tampilkan tanda tangan dan nama** (bila dimatikan, garis dan ruang tanda tangan tetap tersedia untuk tanda tangan manual).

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
- Judul lembar mengikuti pilihan **Cetak sebagai** (bawaan: **NOTA PENJUALAN**).
- **Ringkasan**: Sub Total, Diskon, Biaya Lain - Lain, **Uang Muka** (diisi manual), Sisa, **Status**, dan Total.
- **Status LUNAS otomatis**: bila Uang Muka sama dengan (atau lebih dari) Total, Status menjadi LUNAS dan watermark LUNAS muncul di kotak ringkasan; selain itu BELUM LUNAS.
- Kolom uang otomatis diberi titik ribuan setelah selesai diketik.
- Baris contoh (laptop ASUS TUF Gaming, Rp13.000.000) dapat ditimpa.

```text
Total item        = Harga × Qty − Diskon item
Sub Total         = jumlah seluruh Total item
Total             = maksimum(0, Sub Total − Diskon + Biaya Lain - Lain)
Sisa              = maksimum(0, Total − Uang Muka)
Status            = LUNAS bila Total > 0 dan Uang Muka ≥ Total, selain itu BELUM LUNAS
```

Pilihan "Tampilkan tanda tangan dan nama" berlaku untuk tanda tangan Penjual di kedua template; bila dimatikan, ruang dan garis tetap tersedia untuk tanda tangan manual.

## Struktur file

```text
inv-ttl/
├── index.html         # Dua lembar invoice (Advertising & FusionProject Studio) + pemilih template
├── style.css          # Tampilan bersama, gaya khusus FusionProject Studio, dan aturan cetak
├── script.js          # Logika per lembar, simpan otomatis, validasi angka, pemilih template, ekspor PDF
├── vendor/            # html2pdf.js 0.10.1 & Font Awesome 6.5.0 (lokal, tanpa CDN)
├── .github/workflows/pages.yml  # Deploy GitHub Pages + versi aset otomatis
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

Buka `http://127.0.0.1:8080` (atau `http://127.0.0.1:8080/#fusionproject`). Font Awesome dan html2pdf.js sudah ada di folder `vendor/`, jadi ikon dan PDF tetap jalan tanpa internet. Bila folder `vendor/` tidak ikut terunggah, tombol PDF otomatis mencoba memuat html2pdf.js dari CDN.

## Memperbarui GitHub Pages

Repositori sudah berisi workflow `.github/workflows/pages.yml`. Aktifkan sekali di **Settings → Pages → Build and deployment → Source: GitHub Actions**. Setelah itu:

- Setiap commit ke branch `main`/`master` otomatis dideploy, dan penanda `?v=__BUILD__` di `index.html` diganti kode commit. Browser selalu memuat `style.css` dan `script.js` terbaru; tidak perlu menaikkan versi manual.
- Unggah semua file yang berubah dalam **satu commit** (lewat *Add file → Upload files* bisa memilih banyak file sekaligus), termasuk folder `vendor/` pada unggahan pertama.
- Jangan mengganti tulisan `__BUILD__` di `index.html`.

## Mengubah tampilan dan informasi

- Identitas perusahaan, rekening, dan nama penanda tangan ada di `index.html` (cari `sheetAdvertising` dan `sheetComputer`). Header FusionProject Studio: alamat sama dengan Advertising (Pakis, Kab. Malang dan Temas, Kota Batu); fusionproject.id@gmail.com; WhatsApp +6281 331 421 031; Instagram @fusionproject.id. Tanda tangan Penjual masih Ardian Kustomo.
- Warna ada di `:root` pada `style.css`; gaya khusus FusionProject Studio berada di bagian `TEMPLATE FUSIONPROJECT STUDIO`.
- Item contoh diatur di `script.js` (`ADVERTISING_SAMPLE`, `COMPUTER_SAMPLE`); awalan nomor invoice di `setupMeta(root, 'TTL-')` / `'FPS-'`. Contoh hanya muncul saat belum ada data tersimpan.
- Template baru dapat ditambah dengan menyalin salah satu `div.sheet` di `index.html`, menambah tombol di `.template-switch`, dan mendaftarkannya di objek `invoices` serta `TITLES`.

## Keterbatasan saat ini

- Data tersimpan hanya di browser dan perangkat yang dipakai; tidak tersinkron ke perangkat lain, dan hilang bila data situs/browser dihapus. Mode privat bisa menolak penyimpanan (ada peringatan di bawah tombol).
- Hanya satu invoice aktif per template; invoice lama tidak diarsipkan. Simpan PDF-nya sebelum menekan **Invoice Baru**.
- Di ponsel, tampilan lembar diperkecil (bukan ditata ulang), jadi perbesar layar dengan dua jari bila tulisan terlalu kecil.

## Pemeriksaan manual

1. Ganti template lewat tombol atas; pastikan URL berubah menjadi `#advertising` / `#fusionproject`.
2. **Advertising**: harga `100000`, Qty `2` → subtotal Rp 200.000; DP `50000` → total Rp 150.000. Qty `1,5` → subtotal Rp 150.000. Ketik `-` atau huruf di Harga → ditolak.
3. **FusionProject Studio**: awalnya Sub Total, Uang Muka, dan Total sama-sama 13.000.000, Sisa 0, Status LUNAS. Isi Diskon item `500000` → Sub Total 12.500.000; isi Biaya Lain - Lain `50000` → Total 12.550.000; isi Uang Muka `10000000` → Sisa 2.550.000 dan Status BELUM LUNAS.
4. Isi **Kepada** pada template FusionProject Studio → nama otomatis muncul di bawah tanda tangan Pelanggan.
5. Isi kode pada baris terakhir → baris kosong baru muncul.
6. Isi **Kepada** di Advertising → nama yang sama muncul di FusionProject Studio.
7. Muat ulang halaman → semua isian masih ada. Tekan × pada baris → baris hilang dan nomor urut dirapikan.
8. Buka di ponsel (atau lebar jendela < 820px) → lembar pas di layar tanpa geser ke samping.
9. Klik **Nota Penjualan** / **Invoice (Tagihan)** → judul, label nomor ("Nota No." / "Invoice No."), dan judul tab berubah; muat ulang halaman → pilihan tetap tersimpan, dan pilihan Advertising tidak mengubah FusionProject (dan sebaliknya).
10. Advertising: isi DP sama dengan Subtotal → watermark LUNAS muncul di blok PEMBAYARAN; kurangi DP → hilang. FusionProject: Uang Muka ≥ Total → watermark di kotak ringkasan.
    Pilih **Nota Penjualan** → tombol **Watermark LUNAS** muncul; tekan hingga *Sembunyi* → watermark hilang. Pilih **Invoice (Tagihan)** → tombol hilang dan watermark kembali otomatis. Muat ulang halaman → pilihan Nota tetap tersimpan.
11. Cetak/Download PDF dan pastikan invoice tetap satu halaman A4, tombol × dan contoh isian abu-abu tidak tercetak.
