# Brief & Technical Requirements — OlahNilai v3 (Platform Pengolahan Nilai Siswa)

Dokumen ini menjadi acuan lengkap bagi AI atau developer berikutnya yang akan melanjutkan atau mengembangkan aplikasi **OlahNilai**.

---

## 1. Latar Belakang & Aturan Bisnis Mutlak
- **Target Pengguna:** Guru sekolah (pengguna awam / non-teknis).
- **Aturan Mutlak:**
  1. **Wajib $\ge$ KKM:** Setelah proses generate, tidak boleh ada siswa dengan `Nilai Akhir < KKM`.
  2. **Proporsional (Anti-Sama di KKM):** Siswa dengan nilai asli `50` dan siswa dengan nilai asli `70` tidak boleh berakhir sama-sama di angka KKM (`75`). Kenaikan harus proporsional mengikuti jarak nilai aslinya.
  3. **Anti-Kesalip:** Siswa yang sudah tuntas ($\ge$ KKM) ikut terdorong halus secara proporsional agar tidak kesalip oleh siswa yang dikatrol.
  4. **Pemisahan Akademik vs Non-Akademik:**
     - **Nilai Asli** dihitung murni dari **Nilai Akademik** (`Tugas`, `STS`, `SAS`).
     - **Tambahan Nilai** berasal dari **Blok Non-Akademik** (`Kehadiran`, `Keaktifan`, `Kerajinan` dengan pilihan `Tinggi / Sedang / Rendah`) dan **Catatan Guru (Opsional)** yang bobot persentasenya dapat diatur.
  5. **Generate Eksplisit:** Kolom `Skor Tambah`, `Catatan Sistem / AI`, dan `Nilai Akhir` baru terisi setelah klik tombol **Generate Nilai (AI)**.

---

## 2. Algoritma Kurva Proporsional 2-Segmen + Non-Akademik

### Tahap A — Kurva Proporsional Nilai Akademik
Jika terdapat siswa di kelas dengan `Nilai Asli < KKM` (misal nilai terendah `minRaw`, `KKM = 75`, `Ruang Geser KKM = 5`, `Batas Maksimal = 98`):
- **Segmen Bawah (`Nilai Asli < KKM`):**
  $$\text{Kurva} = \text{KKM} + \frac{\text{Nilai Asli} - \text{minRaw}}{\text{KKM} - \text{minRaw}} \times \text{Ruang Geser}$$
  - Contoh: `50` $\rightarrow$ `75.0`, `70` $\rightarrow$ `79.0`.
- **Segmen Atas (`Nilai Asli} \ge \text{KKM`):**
  $$\text{Kurva} = (\text{KKM} + \text{Ruang Geser}) + \frac{\text{Nilai Asli} - \text{KKM}}{\text{CapMax} - \text{KKM}} \times (\text{CapMax} - (\text{KKM} + \text{Ruang Geser}))$$
  - Contoh: `75` $\rightarrow$ `80.0`, `76` $\rightarrow$ `80.8`, `92` $\rightarrow$ `93.3`.

### Tahap B — Tambahan Non-Akademik & Catatan Guru (Opsional)
1. **Non-Akademik:** Menjumlahkan poin dari `Kehadiran`, `Keaktifan`, dan `Kerajinan` sesuai tingkatan (`Tinggi / Sedang / Rendah`; default `1.5 / 0.5 / 0`).
2. **Catatan Guru (Opsional):** Jika diaktifkan, kuota maksimalnya adalah `Total Maks. Non-Akademik × (Bobot Catatan % / 100)` (default `30%`). Kata positif memberi `75%–100%`, netral `20%`, negatif `0%`.
3. **Nilai Akhir:** `round(Kurva + Non-Akademik + Catatan Guru)`, dibatasi minimal `KKM` dan maksimal `CapMax`.

---

## 3. Struktur UI & Fitur Utama (One-Page Static App)
- **Sidebar Kiri (Collapsible):** Minimize (`«`) / Expand (`☰ Kelas`), daftar kelas, tambah kelas, edit nama/KKM, hapus kelas, status & modal **Atur Koneksi GSheet & AI**, serta tombol **Panduan Penggunaan** (1 halaman penuh berisi alur 4 langkah, penjelasan algoritma sederhana, contoh kasus 5 siswa, dan daftar kata kunci aktif/pasif yang dapat diedit).
- **Tabel Utama (Grouped Header 2 Blok + Blok Hasil):**
  - **Data Siswa:** `No`, `NIS`, `Nama Siswa` (badge `< KKM` & `Top 1–5`).
  - **Blok Nilai Akademik (Sky Blue):** `Tugas`, `STS`, `SAS`, `Nilai Asli`.
  - **Blok Non-Akademik & Catatan (Lavender):** `Kehadiran`, `Keaktifan`, `Kerajinan` (dropdown pill inline `Tinggi / Sedang / Rendah`), `Catatan Guru (Opsional)`.
  - **Blok Hasil Olahan (Teal):** `Skor Tambah` (hover tooltip rincian), `Catatan Sistem / AI`, `Nilai Akhir`.
- **Pop-up Formula (Redesign 3 Blok + Prefilled + Live Simulasi):**
  - Blok 1: Bobot Akademik (`Tugas 34%`, `STS 33%`, `SAS 33%`).
  - Blok 2: Poin Non-Akademik (`Tinggi / Sedang / Rendah`) + Toggle & Bobot % Catatan Guru.
  - Blok 3: `Ruang Geser KKM`, `Batas Maksimal`, serta **Simulasi Langsung 4 Siswa** yang update real-time saat angka diubah.
- **Excel Upload & Export:** Download template `.xlsx`, upload `.xlsx`/`.csv`, dan **Export Excel (.xlsx)** rapi (2 sheet: rekap kelas + `Pengaturan_Formula`).

---

## 4. Database Google Sheets (`Code.gs`)
Menggunakan 1 Google Spreadsheet dengan 4 tab otomatis:
1. **`Kelas`**: `id`, `name`, `kkm`, `stale`
2. **`Siswa_Nilai`**: `id`, `classId`, `nis`, `nama`, `tugas`, `sts`, `sas`, `kehadiran`, `keaktifan`, `kerajinan`, `catatanGuru`, `skorAI`, `catatanAI`, `nilaiAkhir`, `breakdown`
3. **`Pengaturan_Formula`**: `key`, `value`
4. **`Kata_Kunci`**: `type`, `word`

---

## 5. Daftar File
- `index.html` — Aplikasi web one-page (siap deploy di Vercel / Cloudflare Pages / GitHub Pages).
- `Code.gs` — Backend Google Apps Script Web App.
- `Template_Nilai_OlahNilai.xlsx` — Template Excel terbaru (`Tugas, STS, SAS, Kehadiran, Keaktifan, Kerajinan, Catatan Guru`).
- `BRIEF_REQUIREMENTS.md` — Dokumen brief & requirement ini.
