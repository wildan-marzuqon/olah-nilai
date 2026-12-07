# Brief & Technical Requirements — OlahNilai (Platform Pengolahan Nilai Siswa)

Dokumen ini disusun sebagai acuan lengkap bagi AI atau developer berikutnya yang akan melanjutkan, menyempurnakan, atau mengintegrasikan fitur tambahan pada aplikasi **OlahNilai**.

---

## 1. Latar Belakang & Masalah Pengguna
- **Target Pengguna:** Guru sekolah (pengguna awam / non-teknis).
- **Masalah Utama:**
  1. Guru kesulitan menentukan **nilai akhir siswa**, terutama untuk siswa yang nilainya masih di bawah **KKM** (berapa poin harus dinaikkan agar adil).
  2. Jika hanya siswa di bawah KKM yang dinaikkan (*katrol*), siswa yang nilainya sudah pas di atas KKM sering kali **kesalip** atau nilainya menjadi **sama** dengan siswa yang tadinya di bawah KKM.
  3. Siswa yang aktif/rajin dengan nilai ujian kurang harus mendapatkan perlakuan/penambahan skor yang berbeda dengan siswa yang pasif/kurang rajin.

---

## 2. Aturan Bisnis Mutlak (Non-Negotiable Rules)
1. **Tidak Boleh Ada Nilai Akhir < KKM:** Setiap siswa setelah proses generate wajib memiliki `Nilai Akhir >= KKM`.
2. **Diferensiasi Nilai (Tidak Seragam):** Nilai akhir satu kelas tidak boleh sama rata; harus mencerminkan kombinasi nilai akademik, kerajinan, dan catatan guru.
3. **Dorongan Proporsional (Anti-Kesalip):** Jika di dalam kelas ada siswa di bawah KKM yang dikatrol, siswa yang sudah `>= KKM` harus **ikut terdorong secara proporsional** (meruncing mendekati batas maksimal/cap) agar urutan keadilan terjaga.
4. **Alur Generate Eksplisit:** Kolom `Skor Tambah (AI)`, `Catatan AI`, dan `Nilai Akhir` **tidak muncul otomatis** saat input/upload nilai; ketiga kolom tersebut baru terisi setelah guru menekan tombol **"Generate Nilai (AI)"**. Jika ada perubahan nilai/catatan/formula setelahnya, sistem menampilkan indikator bahwa kelas perlu di-generate ulang.
5. **Transparansi Catatan AI:** Kolom `Catatan AI` harus menjelaskan alasan kenaikan secara jelas, termasuk menuliskan secara eksplisit jika nilai siswa **ikut terdorong secara proporsional** karena efek katrol kelas.

---

## 3. Struktur & Fitur Aplikasi (One-Page Static App)

### A. Sidebar Kiri (Collapsible)
- Dapat di-**minimize / sembunyikan** melalui tombol `«` di sidebar dan ditampilkan kembali lewat tombol `☰ Kelas` di header atas (status tersimpan di `localStorage`).
- Menampilkan daftar kelas yang sudah dibuat beserta jumlah siswa dan nilai KKM masing-masing.
- Mendukung **ubah nama/KKM kelas** (`✎`) dan **hapus kelas** (`×`, minimal 1 kelas harus tersisa).
- Tombol **+ Tambah Kelas** (input nama kelas dan KKM awal).
- Kartu status di bagian bawah menampilkan status **DB (Lokal / Google Sheets)** dan **AI (Lokal / Google AI Studio / OpenRouter)** beserta tombol **"Atur Koneksi GSheet & AI"**.

### B. Header Atas & Statistik
- Judul kelas aktif, badge KKM, badge mode AI aktif, dan indikator status perubahan (*Perlu Generate Ulang*).
- 3 Tombol aksi utama:
  - **Upload Nilai & KKM:** Pop-up untuk mengubah KKM kelas, mengunduh **Template Excel (`.xlsx`)**, dan mengunggah file Excel (`.xlsx` / `.xls` / `.csv`) untuk mengisi data siswa satu kelas sekaligus (menggunakan SheetJS di browser).
  - **Atur Formula:** Pop-up untuk mengubah konfigurasi bobot dan parameter dorongan AI (disimpan permanen di `localStorage` dan Google Sheets), lengkap dengan **penjelasan cara kerja & contoh simulasi kasus** agar mudah dipahami oleh guru.
  - **Generate Nilai (AI):** Menjalankan AI (Google AI Studio / OpenRouter jika API Key diisi, atau Mesin Pintar Lokal sebagai default/fallback) untuk seluruh siswa di kelas aktif.
- 4 Kartu Statistik Ringkas (masing-masing dengan warna pastel berbeda):
  - **Rata-rata Kelas** (Pastel Sky Blue)
  - **Nilai Tertinggi** (Pastel Mint)
  - **Nilai Terendah** (Pastel Amber)
  - **Jumlah Siswa Di Bawah KKM** (Pastel Coral)

### C. Tabel Utama (Inline Management)
Seluruh pengelolaan data dilakukan langsung di tabel tanpa perlu membuka pop-up per siswa (tooltip hover diperbolehkan untuk detail rincian skor).
- **Urutan Kolom:**
  `No` | `NIS` | `Nama Siswa` | `Tugas` | `Kerajinan` | `UTS` | `PAS` | `Nilai Asli` | `Catatan Guru` | `Skor Tambah (AI)` | `Catatan AI` | `Nilai Akhir` | `Aksi (Hapus)`
- **Inline Editing:** Nilai `Tugas`, `Kerajinan`, `UTS`, `PAS`, dan `Catatan Guru` dapat langsung diketik/diubah di dalam sel tabel.
- **Highlight Visual:**
  - **Di Bawah KKM (`Nilai Asli < KKM`):** Baris & badge coral pastel.
  - **Top 5 Tertinggi (`Nilai Akhir`):** Baris & badge mint pastel bertuliskan `Top 1` s.d. `Top 5`.
  - **Skor Tambah AI:** Badge lavender pastel dengan hover tooltip rincian perhitungan.
- **Pencarian, Filter, & Sorting:**
  - Search berdasarkan Nama atau NIS.
  - Quick Filter: `Semua`, `Di Bawah KKM`, `Top 5 Tertinggi`.
  - Sort: `Default`, `Di Bawah KKM Dulu`, `Nilai Akhir Tertinggi`, `Nilai Akhir Terendah`, `Nilai Asli Terendah`, `Nama (A–Z)`.
  - Tombol `Export Excel (.xlsx)` per kelas (berisi sheet rekap nilai rapi dengan header kelas, KKM, rata-rata kelas, serta sheet `Pengaturan_Formula`).

---

## 4. Pedoman Desain UI/UX
- **Tema:** Light mode dengan palet warna **pastel yang beragam namun tetap clean** (latar warm ivory `#FAF9F6`, sidebar `#F4F2EC`, aksen utama teal-emerald `#2A7B6F`, serta variasi pastel Sky Blue, Mint, Amber, Coral, dan Lavender pada kartu statistik dan badge).
- **Anti-AI-Slop:** Hindari gradien mencolok, neon glow, shadow berat, atau dekorasi berlebihan. Gunakan tipografi rapi (`Plus Jakarta Sans` + `tabular-nums` untuk angka) agar guru awam langsung nyaman membaca tabel.

---

## 5. Integrasi AI (Google AI Studio & OpenRouter) + Fallback Lokal
- Pengaturan dilakukan melalui modal **Atur Koneksi GSheet & AI**.
- **Pilihan Provider:**
  1. **Mode Pintar Lokal (Tanpa API Key):** Rule-based + analisis kata kunci sentimen catatan guru + kurva dorongan proporsional.
  2. **Google AI Studio (Gemini API):** Endpoint `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` (default model `gemini-2.5-flash`).
  3. **OpenRouter API:** Endpoint `https://openrouter.ai/api/v1/chat/completions` (default model `google/gemini-2.5-flash`).
- **Keamanan:** API Key **tidak pernah di-hardcode** di dalam `index.html`; disimpan hanya di `localStorage` browser pengguna sehingga aman untuk di-host di static hosting publik.
- **Guardrail Mutlak:** Hasil dari AI remote tetap divalidasi di sisi klien agar `Nilai Akhir >= KKM` dan `<= capMax`, serta otomatis fallback ke Mode Pintar Lokal jika API gagal/limit.

---

## 6. Deployment & Static Hosting
- Aplikasi ini berupa **single-file static HTML** (`index.html`) tanpa build step/bundler, sehingga siap langsung di-upload/deploy ke layanan static hosting seperti **Vercel**, **Cloudflare Pages**, **Netlify**, atau **GitHub Pages**.

---

## 7. Arsitektur Database Google Sheets
- File backend: [`Code.gs`](./Code.gs) (Google Apps Script Web App).
- Menggunakan 1 Google Spreadsheet dengan 3 tab:
  1. **`Kelas`**: `id`, `name`, `kkm`, `stale`
  2. **`Siswa_Nilai`**: `id`, `classId`, `nis`, `nama`, `tugas`, `kerajinan`, `uts`, `pas`, `catatanGuru`, `skorAI`, `catatanAI`, `nilaiAkhir`, `breakdown`
  3. **`Pengaturan_Formula`**: `key`, `value`

---

## 8. Daftar File Saat Ini
- `index.html` — Aplikasi web one-page lengkap (HTML + CSS + JS + SheetJS Excel).
- `Template_Nilai_OlahNilai.xlsx` — Template Excel siap isi untuk guru.
- `Code.gs` — Script backend Google Apps Script untuk Google Sheets.
- `BRIEF_REQUIREMENTS.md` — Dokumen brief & requirement ini.
