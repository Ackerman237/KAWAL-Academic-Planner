# KAWAL — Checklist Testing di HP

Cara lapor: tulis ID item + hasil (OK / GAGAL / ANEH) + keterangan singkat (screenshot kalau bisa).
Contoh: `T-04 GAGAL — tugas tidak muncul di Beranda setelah disimpan`.

Prasyarat: HP tersambung USB ke PC, Metro berjalan (`npx expo start --dev-client`), `adb reverse tcp:8081 tcp:8081` aktif.
Kalau layar merah/putih: goyang HP -> Reload.

## Fitur yang SUDAH DIKETAHUI belum berfungsi (jangan dilaporkan sebagai bug baru, cukup konfirmasi)
- Alarm/notifikasi native: belum ada. "Tes Alarm 1 Menit" hanya menulis antrean, HP tidak akan berbunyi.
- Backup: tidak terenkripsi, bukan ke Google Drive sungguhan (simulasi lokal), tidak ada file keluar HP.
- Ganti bahasa dan dark mode: kontrol ada, tetapi belum berefek ke tampilan.
- Pilihan semester aktif mungkin tidak tersimpan setelah app ditutup.

---

## A. Pertama kali buka & Onboarding
- A-01 Splash tampil lalu masuk Onboarding (data baru) atau Beranda (sudah pernah).
- A-02 Onboarding 3 langkah: Lanjut, Kembali, dan Selesai berfungsi.
- A-03 Tombol Back di langkah 1 keluar dari app.
- A-04 Tap "Selesai" dua kali cepat: tidak error / tidak lompat ganda.
- A-05 Tutup paksa app saat onboarding, buka lagi: perilaku wajar.
- A-06 Setelah selesai, buka ulang app: langsung ke Beranda (tidak onboarding lagi).
- A-07 Font (Space Grotesk / Inter) tampil, bukan font sistem polos.

## B. Navigasi umum
- B-01 Tab bar: Beranda, Kalender, Tugas, Mata Kuliah berpindah lancar.
- B-02 Tombol tengah (+) membuka popover aksi dan membuka form yang benar.
- B-03 Tombol Back Android di tiap layar kembali ke layar yang masuk akal.
- B-04 Rotasi: app tetap portrait.
- B-05 Gaya Neo-Brutalism konsisten: border hitam tebal, bayangan keras, tidak ada elemen tanpa border.
- B-06 Teks tidak terpotong di layar kecil / ukuran font sistem besar.
- B-07 Status bar dan area gesture/notch tidak menutup konten.

## C. Beranda
- C-01 Sapaan dan tanggal hari ini benar.
- C-02 Agenda hari ini menampilkan kelas sesuai jadwal hari ini (urut jam).
- C-03 Strip minggu: tap hari lain mengganti agenda.
- C-04 Daftar tugas terdekat tampil dan urutannya benar (paling mendesak dulu).
- C-05 Centang tugas selesai: muncul snackbar Undo.
- C-06 Undo dalam ~4 detik mengembalikan tugas.
- C-07 Centang tugas lalu pindah tab sebelum 4 detik: status tersimpan benar.
- C-08 Centang tugas lalu tutup paksa app: cek apakah selesai tersimpan atau hilang.
- C-09 Pencarian: cari nama MK / tugas, hasil relevan, kosong ditangani.
- C-10 Hari tanpa agenda: tampilan kosong yang wajar.
- C-11 Toast/notifikasi dalam app tampil dan hilang sendiri.

## D. Kalender
- D-01 Mode minggu dan bulan bisa ganti.
- D-02 Navigasi minggu/bulan maju-mundur, termasuk pergantian bulan dan tahun.
- D-03 Titik penanda agenda muncul di tanggal yang benar.
- D-04 Tap tanggal menampilkan agenda tanggal itu.
- D-05 Filter (jenis agenda) bekerja.
- D-06 Pencarian di kalender bekerja.
- D-07 Penanda bentrok muncul untuk dua jadwal yang bertabrakan.
- D-08 Tap sesi kelas membuka menu aksi: Batalkan / Pindahkan / Pulihkan.
- D-09 Batalkan satu pertemuan: hanya tanggal itu yang berubah, minggu lain tidak.
- D-10 Pulihkan pertemuan yang dibatalkan.
- D-11 Pindahkan pertemuan ke tanggal/jam lain: tampil di tempat baru.
- D-12 Konfigurasi libur/jeda (BreakConfig): atur dan hasilnya tercermin di jadwal.
- D-13 Jadwal berulang (interval minggu) muncul di minggu yang tepat.

## E. Tambah (tombol +) — 4 form
### E1. Tugas
- E1-01 Simpan dengan judul saja berhasil.
- E1-02 Judul kosong: ada validasi, tidak crash.
- E1-03 Pilih mata kuliah (dropdown), tanggal, jam, prioritas, tipe, catatan.
- E1-04 Tanggal lampau dan "seharian" (due akhir hari).
- E1-05 Pengingat (reminder) bisa ditambah dan disimpan.
- E1-06 Tugas baru muncul di Beranda, Tugas, dan Detail MK.
- E1-07 Input sangat panjang / emoji / karakter aneh di judul dan catatan.
### E2. Jadwal kuliah
- E2-01 Pilih MK, hari/tanggal, jam mulai-selesai, ruang, reminder.
- E2-02 Jam selesai lebih awal dari jam mulai: divalidasi.
- E2-03 Jadwal bentrok memunculkan modal peringatan bentrok.
- E2-04 Di modal: "Batal" tidak menyimpan, "Tetap Simpan" menyimpan.
- E2-05 Pengulangan mingguan berfungsi.
- E2-06 Date picker dan time picker (modal khusus) bisa dipakai dan hasilnya benar.
### E3. Ujian
- E3-01 Simpan ujian (judul, MK, tanggal, jam, ruang).
- E3-02 Ujian tampil di Kalender dan Beranda pada tanggalnya.
- E3-03 Validasi input kosong / durasi tidak masuk akal.
### E4. Aktivitas pribadi
- E4-01 Simpan aktivitas pribadi dan tampil di Kalender.
- E4-02 Validasi dan batas input.
### Umum form
- E-X1 Tombol Simpan ditekan dua kali cepat: tidak membuat data ganda.
- E-X2 Tutup form tanpa simpan: ada konfirmasi (KawalConfirmModal) bila ada isian.
- E-X3 Keyboard tidak menutupi kolom/tombol.

## F. Tugas
- F-01 Tab filter ALL / URGENT / DONE menampilkan isi yang benar.
- F-02 Filter lanjutan (TaskFilterModal) bekerja.
- F-03 Tap tugas membuka detail (TaskDetailModal): semua field tampil benar.
- F-04 Ubah status selesai / belum selesai di layar ini.
- F-05 Undo penyelesaian.
- F-06 Edit dan hapus tugas.
- F-07 Badge status dan urgensi (warna, teks) sesuai tenggat.
- F-08 Daftar panjang (>30 tugas) tetap lancar saat scroll.
- F-09 Konsistensi: selesaikan tugas di Tugas, cek tampil di Beranda (dan sebaliknya).

## G. Mata Kuliah
- G-01 Daftar MK dan total SKS benar.
- G-02 Tambah MK (AddCourseSheet): nama, SKS, dosen, ruang, validasi.
- G-03 Mode pilih massal dan hapus beberapa MK, ada konfirmasi.
- G-04 Modal Semester: lihat daftar, buat semester baru, pilih semester.
- G-05 Setelah ganti semester, data MK/jadwal/tugas berganti sesuai semester.
- G-06 Tutup app lalu buka: semester terpilih tetap atau kembali ke default (catat).
- G-07 Tap MK membuka Detail MK.

## H. Detail Mata Kuliah
- H-01 Info MK, jadwal, dan daftar tugas MK tampil.
- H-02 Pertemuan: tombol + / − mengubah jumlah, tidak bisa di bawah 0.
- H-03 Edit MK menyimpan perubahan.
- H-04 Hapus MK: ada konfirmasi, jadwal dan tugas terkait ikut terhapus / tertangani.
- H-05 Back kembali ke daftar MK dengan posisi wajar.

## I. Pengaturan
- I-01 Mode performa HP: siklus berganti dan teks berubah.
- I-02 Tema (ThemeSettingsModal): opsi bisa dipilih. Catat apakah tampilan berubah (diketahui belum).
- I-03 Bahasa (LanguageSettingsModal): opsi bisa dipilih. Catat apakah teks berubah (diketahui belum).
- I-04 Pengaturan notifikasi: toggle dan waktu tersimpan; "Tes Alarm 1 Menit" (diketahui belum bunyi).
- I-05 Tentang / versi app tampil.
- I-06 Semua baris pengaturan bisa dibuka dan ditutup tanpa crash.

## J. Backup & Restore
- J-01 Layar Backup terbuka; status akun tampil.
- J-02 "Backup Sekarang" menghasilkan entri baru di riwayat.
- J-03 Riwayat versi tampil rapi (tanggal, ukuran).
- J-04 Restore: ada dua langkah konfirmasi dan peringatan data akan diganti.
- J-05 Setelah restore, data kembali ke kondisi backup (buat 1 tugas baru, backup, hapus tugas, restore, cek tugas muncul lagi).
- J-06 Toggle enkripsi dan password: catat perilakunya (diketahui dekoratif).

## K. Ketahanan & data
- K-01 Tutup paksa (swipe dari recent apps), buka lagi: semua data masih ada.
- K-02 Mode pesawat / tanpa internet: semua fitur inti tetap jalan (setelah app termuat).
- K-03 Ubah jam/tanggal sistem HP lalu buka app: Beranda dan tenggat menyesuaikan.
- K-04 Biarkan app di background 10+ menit, buka lagi: tidak reset / crash.
- K-05 Buat banyak data (20 MK, 50 tugas): tidak lambat.
- K-06 Cabut USB / matikan Metro: catat (build debug butuh Metro; ini normal).
- K-07 Perhatikan kedipan, lag, atau frame turun saat animasi dan scroll.

## L. Hal yang perlu dicatat saat melapor
- Layar mana, langkah yang dilakukan, hasil yang diharapkan vs yang terjadi.
- Screenshot / rekam layar bila memungkinkan.
- Apakah bisa diulang (selalu / kadang-kadang).
