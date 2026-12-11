# LabaKu — Kalkulator HPP & Laporan Keuangan Bisnis

**LabaKu** adalah aplikasi Android untuk membantu pemilik toko, kuliner, dan UMKM menghitung Harga Pokok Penjualan (HPP) secara otomatis dan presisi—baik untuk produk olahan berbasis resep maupun barang dagang beli-jual—sekaligus mencatat transaksi penjualan, beban operasional, menyajikan laporan laba rugi dengan grafik analisis profit interaktif, dan mengekspor seluruh laporan ke file Excel (`.xlsx`) asli.

## User Review & Critical Decisions

> [!IMPORTANT]
> Seluruh preferensi utama dari sesi klarifikasi telah dikunci di bawah ini. Saat Anda menyetujui rencana ini untuk mulai dibangun, akan muncul **dialog konfirmasi aktivasi Firebase** sekali agar database cloud dan autentikasi Google dapat disiapkan secara otomatis.

- **Metode Perhitungan HPP (Terkonfirmasi)**: Mendukung **keduanya** — produk olahan berbasis resep bahan baku (BOM) dan produk dagang beli-jual (retail) dalam satu katalog terpadu.
- **Penyimpanan & Akun (Terkonfirmasi)**: **Sinkronisasi cloud otomatis dengan login Google** (Firebase Authentication + Cloud Firestore), sehingga data aman tersimpan per akun dan tersinkron lintas perangkat sekaligus tetap responsif saat sinyal lemah berkat cache offline bawaan.
- **Identitas Visual (Terkonfirmasi)**: **Profesional biru navy dan abu-abu** (tampilan terang bersih sebagai default dengan dukungan mode gelap navy opsional di Pengaturan).
- **Cakupan Laporan Keuangan (Terkonfirmasi)**: **Lengkap** — meliputi transaksi penjualan, beban operasional berkategori, laporan laba rugi terstruktur, analisis titik impas (BEP), dan grafik keuntungan visual.
- **Rekomendasi Default Tambahan**:
  - **Nama Aplikasi**: **LabaKu** (singkat, ramah layar utama Android, dengan subjudul *Kalkulator HPP & Laba Rugi*).
  - **Format Export Excel**: File **`.xlsx` asli multi-sheet** (5 lembar kerja terpisah dengan format angka ribuan, persentase, dan header navy) yang bisa langsung disimpan lewat pemilih folder Android atau dibagikan ke WhatsApp/Email/Drive tanpa meminta izin akses penyimpanan menyeluruh.
  - **Keadaan Awal Bersih**: Akun baru dimulai dengan kondisi kosong yang ramah (tanpa data bisnis fiktif) disertai panduan langkah cepat menambah bahan baku, produk pertama, dan transaksi.

---

## 1. Overview & Core Concept

- **What It Does**: Menyatukan kalkulator HPP otomatis, master bahan baku dengan konversi satuan, pencatatan transaksi kasir ringkas (penjualan & beban usaha), laporan laba rugi otomatis, grafik interaktif analisis profitabilitas, serta export Excel `.xlsx` multi-sheet dalam satu alur kerja yang cepat dan saling terhubung.
- **Target Audience / Persona**: Pemilik usaha kuliner/produksi rumahan, pengelola toko retail/kelontong, dan usaha hybrid (menjual menu olahan sekaligus barang kulakan) yang membutuhkan angka modal dan laba bersih yang akurat tanpa harus merakit rumus spreadsheet secara manual setiap kali harga bahan berubah.
- **Key Value**:
  1. **Zero rumus manual & anti salah hitung**: Ubah satu harga beli bahan baku, maka HPP serta margin seluruh produk resep terkait ikut dihitung ulang secara otomatis.
  2. **Harga jual terproteksi**: Simulator harga jual real-time langsung memperhitungkan target margin, markup, hingga potongan komisi aplikasi/marketplace sehingga toko tidak merugi diam-diam.
  3. **Laporan historis tetap akurat**: Setiap transaksi penjualan mengunci nilai HPP pada saat transaksi dicatat, sehingga kenaikan harga kulakan di bulan depan tidak merusak laporan laba rugi bulan lalu.
  4. **Siap audit & dibagi**: Sekali ketuk menghasilkan file `.xlsx` rapi yang langsung siap dibuka di Microsoft Excel, Google Sheets, atau dikirim ke rekan bisnis/akuntan.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Masuk Akun & Inisialisasi**:
   - Pengguna baru melihat layar selamat datang bernuansa biru navy profesional dengan ilustrasi geometris keuangan, ringkasan 3 manfaat inti, dan tombol jelas **Masuk dengan Google**.
   - Pengguna lama otomatis masuk secara senyap jika sesi Google masih aktif. Setelah masuk, seluruh data dimuat real-time khusus untuk akun tersebut.
2. **Menyusun Master Bahan Baku** *(untuk produk resep)*:
   - Pengguna membuka tab **Produk** → sub-tab **Bahan Baku** → ketuk `+ Bahan`.
   - Isi nama bahan, harga beli kulakan, jumlah isi kemasan, dan satuan (`kg`, `g`, `L`, `ml`, `pcs`, `lusin`, `pack`, `box`). Aplikasi otomatis menghitung **biaya per satuan pakai terkecil** (contoh: gula Rp 18.000 / 1 kg → Rp 18 per gram).
   - Ketika harga beli bahan diperbarui di lain waktu, aplikasi menampilkan preview jumlah produk resep yang terdampak lalu menyinkronkan ulang HPP-nya otomatis.
3. **Menghitung & Menyimpan HPP Produk**:
   - Ketuk `+ Produk` dari Beranda atau tab **Produk**, lalu pilih mode:
     - **Mode Resep Bahan**: Pilih bahan dari master (atau buat bahan cepat langsung dari dialog) dengan takaran satuan pakai fleksibel (konversi otomatis `kg ↔ g`, `L ↔ ml`), tambahkan biaya kemasan per batch/unit, tenaga kerja langsung (BTKL), overhead produksi (gas/listrik/air), persentase susut/waste opsional, dan jumlah hasil produksi (yield batch).
     - **Mode Beli-Jual**: Masukkan harga kulakan (satuan atau per dus/pack dibagi isi), ongkos kirim masuk, biaya admin/pajak, kemasan plastik, dan diskon pembelian. Tersedia alat bantu hitung **HPP Rata-Rata Tertimbang** untuk stok baru dengan harga beli berbeda.
   - **Panel Ringkasan & Simulator Harga Jual Live**: Selalu terlihat selama mengisi form—menampilkan HPP/unit, tombol/input dua arah antara **Target Margin (%)**, **Target Markup (%)**, dan **Harga Jual (Rp)**, opsi simulasi **Komisi Marketplace/Promo (%)**, profit bersih per unit, serta status kesehatan margin (`Sehat ≥ 30%`, `Cukup 15–29%`, `Tipis < 15%`).
4. **Mencatat Penjualan & Beban Operasional**:
   - Di tab **Transaksi**, pengguna beralih antara **Penjualan** dan **Beban Usaha**.
   - **Penjualan Cepat**: Pilih satu atau beberapa produk dari katalog, atur jumlah dengan tombol `−` / `+` besar ramah jempol, masukkan diskon transaksi opsional, tanggal, catatan, dan metode bayar (`Tunai`, `QRIS`, `Transfer`, `E-Wallet`). Ringkasan otomatis memperlihatkan total bayar, total HPP terkunci, dan estimasi laba kotor transaksi sebelum disimpan.
   - **Beban Usaha**: Pilih kategori operasional (`Sewa Tempat`, `Listrik & Air`, `Gaji Karyawan`, `Pemasaran`, `Kemasan Umum`, `Transportasi`, `Lainnya`), nominal, tanggal, metode bayar, dan keterangan.
5. **Membaca Dashboard, Laporan Laba Rugi & Grafik**:
   - **Beranda**: Menampilkan kartu utama **Laba Bersih** untuk filter periode terpilih (`Hari Ini`, `7 Hari`, `Bulan Ini`, `Tahun Ini`, `Semua`), tiga angka kunci sejajar (**Omzet**, **Total HPP**, **Beban Usaha**), 4 pintasan cepat (`+ Jual`, `+ Beban`, `+ HPP`, `Excel`), grafik tren omzet vs biaya & laba, daftar produk paling menguntungkan, serta peringatan jika ada produk bermargin tipis.
   - **Laporan**: Menyajikan kartu **Laporan Laba Rugi** bergaya akuntansi ringkas (Penjualan Kotor − Diskon = Penjualan Bersih − HPP = Laba Kotor − Beban Operasional per kategori = **Laba Bersih**, lengkap dengan `% Margin` dan **Titik Impas / BEP Omzet**), diikuti 3 grafik visual interaktif yang dapat disentuh untuk membaca angka detail:
     1. Grafik batang/tren perbandingan **Omzet, HPP, Beban, dan Laba**.
     2. Grafik donat **Komposisi Biaya** (proporsi HPP vs kategori beban operasional).
     3. Grafik batang horizontal **Top Produk Paling Menguntungkan** & rasio marginnya.
6. **Export Laporan ke Excel (`.xlsx`)**:
   - Ketuk **Export Excel** dari Beranda atau tab Laporan.
   - Muncul bottom sheet konfirmasi untuk memilih periode dan mencentang lembar kerja yang ingin disertakan (`Ringkasan Laba Rugi`, `Daftar HPP Produk`, `Master Bahan Baku`, `Transaksi Penjualan`, `Beban Operasional`).
   - Pilih **Simpan ke Perangkat** (langsung ke lokasi pilihan pengguna) atau **Bagikan `.xlsx`** (mengirim langsung ke WhatsApp, Email, atau Google Drive).
7. **Pengaturan & Profil Toko**:
   - Diakses dari ikon profil/pengaturan di bilah atas Beranda: edit nama usaha (ikut tercetak di kop laporan Excel), atur target margin default (%), ubah tema tampilan (`Ikuti Sistem`, `Terang`, `Gelap`), lihat status akun Google & sinkronisasi, serta tombol **Keluar**.

### Visual Identity & Theme

- **Aesthetic Direction**: *Precision Financial Ledger* — tegas, lapang, tepercaya, dan nyaman dipindai cepat saat melayani transaksi maupun mengevaluasi laba bulanan. Menggunakan hierarki permukaan terang-abu sejuk yang kontras dengan kartu ringkasan biru navy bergradasi halus.
- **Color Palette & Mood** *(Material 3 ColorScheme)*:
  - *Mode Terang (Default)*:
    - `primary`: Deep Executive Navy (`#0F2744`) — kartu hero laba bersih, aksi primer, indikator aktif.
    - `secondary`: Steel Slate Navy (`#2B4C73`) — aksi sekunder, aksen grafik HPP/perbandingan.
    - `tertiary`: Precision Cobalt (`#2563EB`) — garis sorotan, tautan, focus ring, highlight tab.
    - `background`: Cool Alabaster Slate (`#F3F5F9`) — kanvas utama agar kartu putih bersih terpisah jelas tanpa bayangan berat.
    - `surface`: Crisp White (`#FFFFFF`) & `surfaceVariant`: Soft Mist Gray (`#E6EBF2`).
    - `onSurface`: Ink Slate (`#0F172A`) & `onSurfaceVariant`: Muted Slate (`#475569`).
    - `outline`: Hairline Cool Gray (`#CBD5E1`).
  - *Mode Gelap (Opsional)*: Midnight Navy canvas (`#0B1422`), Elevated Slate Navy card (`#132136`), Ice Slate text (`#F1F5F9`), dan aksen Sky Cobalt (`#60A5FA`).
  - *Warna Semantik Keuangan (Terkendali & Konsisten)*:
    - Laba / Margin Sehat: Emerald (`#0E8A5F`, latar lembut `#E6F4EF`).
    - Margin Cukup / Peringatan: Amber (`#B45309`, latar lembut `#FEF3C7`).
    - Beban / Rugi / Margin Tipis: Crimson (`#BE123C`, latar lembut `#FFE4E6`).
- **Typography & Hierarchy**:
  - **UI & Heading**: *Plus Jakarta Sans* (di-bundle lokal agar cepat dan bebas gagal muat) untuk judul tegas (`SemiBold`/`Bold`), subjudul terstruktur, dan label navigasi yang ramah dibaca.
  - **Angka & Nominal Keuangan**: *JetBrains Mono* (dengan angka tabular sejajar) pada nilai Rupiah utama, subtotal laporan laba rugi, HPP per unit, dan rasio persentase agar digit ribuan mudah dibandingkan secara vertikal.
- **Component Styling & Layout**:
  - Material Design 3 edge-to-edge dengan manajemen `WindowInsets` aman untuk notch dan bilah navigasi gestur/3-tombol.
  - Grid spasi konsisten kelipatan `8dp`, sudut kartu modern (`16dp`–`20dp`), border hairline tipis alih-alih bayangan berlapis yang ramai, serta ukuran area sentuh minimum `48dp × 48dp` pada seluruh tombol, stepper qty, dan chip filter.
  - **Adaptif Ponsel & Tablet Kasir**: Pada layar ponsel (*Compact*) menggunakan bottom `NavigationBar` 4 tab (`Beranda`, `Produk`, `Transaksi`, `Laporan`); pada layar lebar (*Medium/Expanded*) beralih ke `NavigationRail` di samping dengan tata letak dua kolom terukur agar tetap proporsional.

### Interactive Feedback & Motion

- Animasi spring ringan (< 300ms) saat berpindah filter periode, membuka rincian kategori beban di Laporan Laba Rugi, serta menggambar ulang batang/busur grafik saat data atau periode berubah.
- Seluruh nilai pada simulator HPP & harga jual bereaksi langsung per ketikan tanpa tombol "Hitung" terpisah yang menghambat.
- Tooltip mengambang pada grafik saat pengguna mengetuk titik/batang tertentu.
- Keadaan loading menggunakan shimmer/indikator non-blocking yang bersih; keadaan kosong menampilkan ikon ramah dan tombol aksi langsung; kesalahan validasi input muncul tepat di bawah kolom terkait; serta snackbar konfirmasi untuk setiap simpan, hapus, atau export `.xlsx` (termasuk pesan pemulihan jika koneksi gagal).

---

## 3. Key Product Decisions & Trade-Offs

- **1. Mesin HPP Ganda (Resep Bahan + Beli-Jual) dengan Konversi Satuan Otomatis**
  - *Chosen Approach*: Satu model produk yang dibedakan oleh tipe `RECIPE` atau `RESELL`, masing-masing dengan formulir biaya khusus yang tetap menghasilkan output seragam (`hppPerUnit`, `sellingPrice`, `profitPerUnit`, `marginPercent`, `markupPercent`).
  - *Why*: Menjawab kebutuhan usaha hybrid tanpa membingungkan pengguna—penjual kopi bisa menghitung resep *Es Kopi Susu* dari gram biji kopi & ml susu sekaligus menghitung kulakan *Air Mineral Botol* plus ongkir dalam satu laporan laba rugi.
  - *Alternatives Considered*: Memisahkan ke dua aplikasi/tab berbeda (ditolak karena memecah pencatatan penjualan dan analisis perbandingan profit antar produk).

- **2. Snapshot HPP pada Setiap Transaksi Penjualan**
  - *Chosen Approach*: Saat penjualan disimpan, `unitHppSnapshot` dan `unitPrice` disalin ke dalam item transaksi tersebut. Sementara pembaruan harga bahan hanya menghitung ulang HPP pada katalog produk aktif.
  - *Why*: Menjaga integritas pembukuan akuntansi—kenaikan harga telur minggu ini tidak akan mengubah laba bersih bulan lalu secara retroaktif.
  - *Alternatives Considered*: Menghitung HPP laporan secara dinamis dari katalog produk saat ini (ditolak karena menyebabkan distorsi laba historis).

- **3. Generator Excel (`.xlsx`) Native Ringan Multi-Sheet**
  - *Chosen Approach*: Menyusun paket file OpenXML `.xlsx` standar secara langsung menggunakan kompresi ZIP bawaan Android (dengan XML ter-escape, sanitasi karakter awal formula spreadsheet, format angka ribuan & persen, serta lebar kolom otomatis) dan mengekspor lewat Android Storage Access Framework / `FileProvider`.
  - *Why*: Menghasilkan file `.xlsx` sungguhan dengan 5 sheet terpisah yang ringan (tidak membengkakkan ukuran APK seperti library desktop Apache POI yang kerap bermasalah di Android API rendah), bebas crash, dan **tidak memerlukan izin akses penyimpanan berbahaya**.
  - *Alternatives Considered*: Export CSV tunggal (ditolak karena tidak mendukung multi-sheet dan sering berantakan pemisah komanya di Excel regional Indonesia) atau Apache POI penuh (ditolak karena ukuran APK besar dan konflik dependensi Android).

- **4. Sinkronisasi Cloud Firestore dengan Isolasi Per Akun Google**
  - *Chosen Approach*: Seluruh data bisnis disimpan di bawah ruang milik masing-masing pengguna (`/users/{userId}/...`) pada named Firestore database, hanya dapat diakses setelah pengguna masuk via Google Sign-In (Jetpack Credential Manager).
  - *Why*: Data finansial dan resep HPP adalah rahasia dagang; arsitektur per-user memastikan tidak ada kebocoran lintas akun sekaligus menyediakan backup otomatis dan cache offline bawaan.
  - *Alternatives Considered*: Penyimpanan lokal SQLite saja (ditolak karena pengguna memilih sinkronisasi cloud lintas perangkat).

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                        Antarmuka Jetpack Compose                        │
│  ┌──────────────┐   ┌────────────────────────────────────────────────┐  │
│  │  AuthScreen  │   │  AppShell (NavigationBar / NavigationRail)     │  │
│  │ Google Login │   │  ┌─────────┐ ┌────────┐ ┌───────────┐ ┌──────┐ │  │
│  └──────┬───────┘   │  │ Beranda │ │ Produk │ │ Transaksi │ │Lapor.│ │  │
│         │           │  └────┬────┘ └───┬────┘ └─────┬─────┘ └──┬───┘ │  │
│         │           │       │          │            │          │     │  │
│         │           │  Editor HPP & Bahan │ Input Jual/Beban │ Sheet │  │
│         │           │  Simulator Margin   │ & Pengaturan     │ Excel │  │
│         │           └──────────┴──────────┴─────────┴──────────┴─────┘  │
└─────────┼───────────────────────────────────┼───────────────────────────┘
          │ Auth State (uid)                  │ StateFlow (UiState)
          ▼                                   ▼
┌─────────────────────┐             ┌─────────────────────────────────────┐
│   AuthController    │             │       BusinessViewModel (MVVM)      │
│ Credential Manager  │             │  • Filter periode, cari & urut      │
│ • Silent Auto-Login │             │  • Reactive flow gabungan stream    │
│ • Interactive Button│             │  • Validasi input & error mapping   │
└─────────┬───────────┘             └───────┬──────────────────┬──────────┘
          │                                 │                  │
          │                       ┌─────────▼────────┐  ┌──────▼──────────┐
          │                       │  Domain Engines  │  │  XlsxExporter   │
          │                       │ • HppCalculator  │  │ • 5-Sheet OOXML │
          │                       │ • UnitConverter  │  │ • Format & Style│
          │                       │ • ProfitAnalyzer │  │ • SAF / Share   │
          │                       └─────────┬────────┘  └─────────────────┘
          │                                 │
          ▼                                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                   FirestoreRepository (User-Scoped)                     │
│  • Snapshot listeners real-time (aktif hanya saat uid valid)            │
│  • Batch atomic recalculation saat harga bahan baku berubah             │
│  • Penulisan serverTimestamp() & Result<T> error handling               │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ Named Database ID
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│             Firebase Auth & Cloud Firestore (Zero-Trust)                │
│  /users/{uid}/profile/store      /users/{uid}/ingredients/{id}          │
│  /users/{uid}/products/{id}      /users/{uid}/sales/{id}                │
│  /users/{uid}/expenses/{id}      + Aturan keamanan teruji emulator      │
└─────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State

Seluruh koleksi berada di bawah `users/{userId}/` agar kepemilikan data terisolasi penuh:

- **Store Profile**: Nama usaha, mata uang (`IDR`), target margin default (`%`), preferensi tema (`SYSTEM` / `LIGHT` / `DARK`), serta stempel waktu pembaruan.
- **Ingredient (Bahan Baku)**: Nama, kategori/supplier opsional, harga beli kemasan, kuantitas isi kemasan, satuan beli (`KG`, `GRAM`, `LITER`, `ML`, `PCS`, `LUSIN`, `PACK`, `BOX`), satuan dasar, biaya per satuan dasar (terhitung), dan stempel waktu.
- **Product (Produk HPP)**: Nama, SKU opsional, kategori, tipe (`RECIPE` atau `RESELL`), daftar komponen resep (referensi ID bahan, nama snapshot, jumlah pakai, satuan pakai, biaya snapshot per baris — untuk `RECIPE`), rincian biaya produksi (kemasan, BTKL, overhead, persentase susut/waste, hasil produksi batch), rincian biaya dagang (harga kulakan, isi kemasan beli, ongkir masuk, biaya admin/pajak, diskon beli, kemasan — untuk `RESELL`), komisi marketplace opsional (`%`), HPP/unit final, harga jual final, laba bersih/unit, margin (`%`), markup (`%`), dan stempel waktu.
- **Sale Transaction (Transaksi Penjualan)**: Tanggal transaksi (epoch millis untuk filter rentang akurat), daftar item terjual (ID produk, nama snapshot, tipe produk, qty, harga jual satuan, **HPP/unit snapshot**), subtotal omzet, diskon transaksi, total bersih, total HPP, total laba kotor, metode bayar (`TUNAI`, `QRIS`, `TRANSFER`, `EWALLET`), catatan, dan stempel waktu server.
- **Expense Transaction (Beban Operasional)**: Tanggal transaksi, kategori (`SEWA`, `UTILITAS`, `GAJI`, `PEMASARAN`, `KEMASAN`, `TRANSPORTASI`, `LAINNYA`), deskripsi, nominal, metode bayar, catatan, dan stempel waktu server.
- **Derived UI State (`StateFlow`)**: Menggabungkan seluruh aliran data real-time dengan filter periode aktif secara reaktif untuk menghasilkan `DashboardSummary`, `ProfitLossReport`, daftar seri grafik (tren, komposisi biaya, top produk), serta status operasi (`Loading`, `Success`, `Error`, dan pesan snackbar satu kali).

### Interactive Component & State Mapping

- **Filter Periode Global (`Hari Ini`, `7 Hari`, `Bulan Ini`, `Tahun Ini`, `Semua`)**: Memperbarui batas tanggal di `BusinessViewModel`, yang seketika menghitung ulang kartu ringkasan Beranda, Laporan Laba Rugi, BEP, grafik visual, dan jangkauan data Excel.
- **Editor Bahan Baku**: Memvalidasi nama tidak kosong, harga beli `> 0`, dan isi kemasan `> 0`. Saat harga bahan berubah dan disimpan, repository menjalankan batch update atomik untuk memperbarui biaya baris resep, `hppPerUnit`, `profitPerUnit`, `marginPercent`, dan `markupPercent` pada setiap produk `RECIPE` yang merujuk bahan tersebut.
- **Editor & Kalkulator HPP Produk**: Menyimpan draft lokal saat pengguna mengetik; `HppCalculator` dan `UnitConverter` memperbarui pratinjau biaya dan simulator margin secara sinkron di memori. Perubahan pada *Target Margin* menghitung *Harga Jual*, perubahan pada *Target Markup* menghitung *Harga Jual*, dan perubahan pada *Harga Jual* langsung memperbarui *Margin* & *Markup* (termasuk memperhitungkan potongan komisi `%`). Menyertakan validasi satuan kompatibel (massa↔massa, volume↔volume, unit↔unit) serta mencegah pembagian nol.
- **Dialog Rata-Rata Tertimbang (Mode Beli-Jual)**: Menerima stok lama, HPP lama, stok masuk baru, dan harga beli baru (termasuk ongkir) → menerapkan hasil HPP rata-rata langsung ke kolom harga kulakan produk.
- **Sheet Input Penjualan**: Memilih produk dari katalog aktif, menyesuaikan kuantitas dengan validasi `qty >= 1`, menghitung total omzet, diskon (`0 <= diskon <= subtotal`), HPP terkunci, dan laba kotor secara langsung, lalu menyimpan transaksi atomik ke Firestore.
- **Sheet Input Beban**: Memvalidasi deskripsi tidak kosong dan nominal `> 0`, memilih kategori & metode bayar, lalu menyimpan ke koleksi beban.
- **Grafik Visual Interaktif**: Menangani gestur tap untuk menentukan indeks batang/titik/irisan terdekat dan menampilkan label tooltip dengan nominal Rupiah lengkap tanpa memicu recomposition berat.
- **Sheet Export Excel**: Menjalankan pembuatan file `.xlsx` di thread latar belakang (`Dispatchers.IO`) dengan indikator progres; pengguna memilih simpan via pemilih dokumen sistem atau berbagi lewat intent aman `FileProvider`, dengan penanganan kegagalan tulis/disk penuh yang ramah.

### Keamanan & Integritas Data

- **Akses Terlindungi & Terisolasi**: Seluruh layar utama dan pembacaan data hanya aktif setelah pengguna berhasil masuk dengan akun Google; aturan keamanan Firestore memverifikasi kepemilikan `userId`, tipe data, batas angka non-negatif, dan stempel waktu di sisi server, serta akan diuji terhadap emulator Firestore lokal sebelum diterapkan.
- **Perlindungan File Export & Input**: Semua input teks divalidasi sebelum disimpan ke cloud, dan setiap sel teks yang ditulis ke file Excel `.xlsx` di-escape serta dinetralkan dari awalan karakter formula berbahaya (`=`, `+`, `-`, `@`) agar aman saat dibuka di aplikasi spreadsheet mana pun.
- **Minim Izin & Tanpa Kredensial Tertanam**: Aplikasi hanya memanfaatkan izin jaringan standar (tanpa izin penyimpanan luas karena menggunakan Storage Access Framework & `FileProvider`) dan seluruh konfigurasi Firebase berasal dari file hasil provisioning resmi.
