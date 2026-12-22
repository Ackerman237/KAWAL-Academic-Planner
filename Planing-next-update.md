# Rencana Update V2 (revisi)

## Prinsip
KAWAL menyelesaikan satu masalah: **jadwal kuliah, tugas, dan ujian mahasiswa tetap terkawal di satu tempat**.
Setiap fitur baru harus lolos tiga pertanyaan:
1. Dipakai mahasiswa hampir setiap minggu?
2. Menyambung langsung ke jadwal, tugas, atau ujian?
3. Bisa dibuat kecil dulu, lalu ditambah kalau terbukti dipakai?

Kalau salah satu jawabannya "tidak", fitur ditunda atau dibuang.

Rilis dipecah supaya tidak jadi satu rilis raksasa: **2.0 → 2.1 → 2.2 → website dan iklan**.

---

## V2.0: Bersih-bersih (murah, dampak jelas)

1. **Perbaiki pencadangan Google Drive**
   - Selesaikan dulu login-nya (OAuth/SHA-1 untuk keystore rilis). Tanpa ini fitur tidak jalan.
   - Hapus enkripsi cadangan.
   - Pakai scope `drive.appdata` saja (folder tersembunyi milik app, tanpa verifikasi Google).
   - Manfaat lain dari login Google dibatasi: nama/foto di Pengaturan dan pulihkan data di HP baru. Tidak menambah fitur lain.
2. **Pilah ulasan pengguna** → layak / tidak layak. Hasilnya dipakai untuk mengecek ulang prioritas 2.1.
3. **Hapus kalender di Beranda** (duplikat dengan tab Agenda, boros tempat).
4. **Rapikan Pengaturan**
   - Sudah: satu kartu per kategori, urutan Akademik → Pengingat → Tampilan → Bantuan.
   - Opsional: gabung Suara dan Suara Alarm; pindahkan Performa ke bagian lanjutan.
5. **Perbarui halaman Tentang KAWAL**: 3–4 kalimat yang langsung menjelaskan filosofi, tanpa daftar panjang.

## V2.1: Fitur inti (versi kecil)

1. **Pertemuan per mata kuliah**
   - Tiap mata kuliah punya daftar pertemuan ke-1, ke-2, dan seterusnya.
   - Isi pertemuan: catatan, tautan (termasuk YouTube), lampiran file, kolom ringkasan, tanda "penting".
   - Status selesai + badge.
2. **Membuka materi**
   - Tautan YouTube dan web dibuka di dalam app lewat WebView (butuh internet).
   - File PDF/PPT/DOCX/XLSX dibuka dengan aplikasi bawaan HP. Tidak membuat pembaca dokumen sendiri.
3. **Lampiran di detail tugas**: foto, file, atau tautan. Soal dari Drive/Classroom masuk lewat Share ke KAWAL atau tempel tautan.

**Tidak dikerjakan (dengan alasan):**
- Stabilo dan anotasi dokumen: seperti membuat aplikasi PDF reader, berat dan rawan. Diganti kolom ringkasan dan tanda "penting".
- Kalkulator: tidak berhubungan dengan jadwal/tugas, HP sudah punya.
- Integrasi Classroom lewat API: butuh scope terbatas dan verifikasi Google, tidak sebanding manfaatnya.

## V2.2: Tema dan navigasi

### Langkah 0 (WAJIB sebelum tema diubah): dokumentasi tampilan lama
Tampilan Neo-Brutalism akan hilang, dan dibutuhkan untuk video iklan transformasi "UI lama → UI baru". Jadi sebelum satu baris tema pun diubah:
1. Isi data contoh yang realistis: semester aktif, beberapa mata kuliah, jadwal, tugas (selesai dan belum), ujian, aktivitas pribadi.
2. Screenshot **semua** layar dan fitur: Beranda, Agenda, Tugas (termasuk detail dan filter), Mata Kuliah (termasuk detail), menu tambah (+) dan semua formulirnya, modal peringatan bentrok, Pengaturan dan semua sub-layarnya, Tentang, tutorial, splash/onboarding.
3. Ambil dua versi tema jika ada (terang dan gelap).
4. Simpan di folder proyek ini, misalnya `docs/media/ui-lama/` (satu file per layar, nama jelas, mis. `01-beranda.png`).
5. Tandai commit/tag sebelum perombakan (mis. `ui-neo-brutalism-final`) supaya tampilan lama bisa dijalankan lagi untuk rekaman video.

### Perombakan tema
1. **Tema clean dan minimalis** (menggantikan Neo-Brutalism). Alasan: gaya brutalist dirasa kurang cocok dengan karakter app. Saat ini hanya perencanaan, belum dikerjakan.
   - Aturan di `AGENTS.md` (aturan 9) perlu diganti dulu sebelum mulai.
   - Semua nilai desain tetap lewat `src/theme/tokens.ts`, jadi perombakan terpusat di token dan komponen `src/components/ui/`.
   - Hapus dulu nilai yang tertulis langsung di file layar (mis. warna kaca navbar).
2. **Navbar floating pill.** Lihat bagian di bawah.

### Navbar: kondisi kode saat ini
Branch `feat/v2-floating-navbar`, commit `43a2b6f` ("floating glassmorphism navbar & FAB kanan"). Catatan commitnya: khusus v2, jangan masuk build v1. Belum ada di `feat/v1-polish`.

Yang sudah ada:
- Pill mengambang (`CurvedTabBar` di `src/screens/tabs/TabsLayoutScreen.tsx`), posisi di atas inset bawah.
- Efek kaca memakai gradasi semi-transparan SVG, bukan blur sungguhan. Ini ringan dan tidak butuh library blur.
- Tab aktif melebar dan menampilkan label; tab lain hanya ikon.
- Tombol + bulat di kanan pill, tetap membuka popover menu tambah.
- Ukuran menyesuaikan lebar layar (`navScale`), tab bar disembunyikan saat keyboard muncul.
- Tap tab yang sedang aktif tetap scroll ke atas, dan target tutorial tetap terdaftar.

Yang belum ada:
- **Geser antar tab.** Belum ada sama sekali (tidak ada gesture di file itu).
- **Pilihan di Pengaturan.** Pill ini langsung menggantikan tab bar lama, tidak bisa dipilih atau dimatikan.
- Warna kaca dan border masih tertulis langsung di file layar (`rgba(...)`, `#000000`, border 1.75). Perlu dipindah ke token tema saat tema baru dibuat.
- `package.json` sudah punya `react-native-gesture-handler` dan `react-native-reanimated`, jadi geser bisa dibuat tanpa dependensi baru.

### Navbar: keputusan yang disarankan
- **Satu gaya saja**: floating pill. Drawer tidak dibuat (tiga mode navigasi berarti tiga kali pengujian di tiap layar).
- **Geser dibatasi pada pill**: sentuh dan geser jari di atas pill untuk pindah tab. Tidak mengganti pager antar-layar. Ini murah dan tetap memenuhi "bisa tekan, bisa geser".
- **Satu saklar di Pengaturan** (bagian Tampilan): "Geser untuk pindah tab" nyala/mati. Tanpa pilihan jenis navbar.
- Kaca tetap gradasi SVG. Jangan pakai blur sungguhan agar aman di HP kelas bawah (sudah ada Mode Performa).
- Merge ke `dev` hanya saat mulai V2.2, bukan sebelumnya.

---

## Website dan promosi (setelah app stabil)

1. **Website masukan dan dashboard pemantauan**: ditunda sampai V2.1 rilis. Butuh backend kecil yang harus dirawat.
2. **Website unduh**: halaman statis berisi tombol unduh dan changelog, supaya tidak perlu membuka GitHub.
   - Iklan di halaman unduh diputuskan belakangan: pendapatannya kecil dan bisa menurunkan kepercayaan.
   - Video promosi KAWAL boleh dipasang.
3. **Iklan V2**: terakhir, setelah rilis stabil. Isinya penjelasan perubahan dan transisi tampilan lama → baru, fokus pada fitur yang benar-benar ada.

---

## Urutan kerja ringkas
1. V2.0: Drive → ulasan → hapus kalender Beranda → Pengaturan → Tentang
2. V2.1: pertemuan per mata kuliah → lampiran tugas
3. V2.2: tema clean → navbar pill (+ geser pada pill, + saklar)
4. Website unduh → website masukan → iklan

## Tanggal semester dan sistem blok (permintaan pemilik 2026-12-23, belum dikerjakan)

- Tanggal awal dan akhir semester opsional. Default kosong, pengguna boleh menambahkan (kalender akademik tiap kampus dan sekolah berbeda). Semester baru sudah dibuat tanpa tanggal; yang belum ada adalah tempat mengisinya.
- Boleh diisi salah satu saja. `updateSemesterPeriodInDb` sekarang mewajibkan keduanya.
- Sistem blok (contoh Farmasi), usulan: tanggal mulai dan selesai opsional per mata kuliah. Kosong berarti ikut semester.
- Perhatikan: mengubah periode semester menimpa `valid_until` semua jadwal mata kuliah, jadi tanggal blok harus dikecualikan.

## Absensi mandiri (permintaan pemilik 2026-12-23, desain saja, belum dikerjakan)

Figma `Pertemuan 12` sampai `Pertemuan 15` (x0-1290 y21300): menu titik tiga, aktifkan absensi, tombol absen di kelas berlangsung, rekap kehadiran.

- Opsional per mata kuliah, default mati. Catatan pribadi, bukan absensi resmi.
- Status: Hadir, Sakit, Izin, Alfa. Belum diisi tetap "Belum dicatat", tidak otomatis Alfa. Kelas libur atau dibatalkan tidak dihitung.
- Batas minimal kehadiran opsional, default kosong.
- Laporan CSV dengan tulisan "dicatat mandiri"; PDF menyusul bila perlu.
- Sakit dan Izin dihitung hadir atau tidak diatur sendiri per mata kuliah (keputusan pemilik 2026-12-23), dua sakelar terpisah. Default mati, jadi hanya Hadir (12 dari 14 = 86%).
- Tutorial (permintaan pemilik 2026-12-23): absensi mandiri punya tutorial sendiri, bukan bagian tutorial utama (onboarding) APK. Usulan, belum disetujui: muncul sekali saat pertama kali diaktifkan, bisa dilewati, dan bisa dibuka lagi dari lembar absensi. Desain: Figma `Tutorial absensi 1` sampai `3` (x0-860 y22300), menunggu persetujuan.
