# Inventaris layar dan catatan perilaku khusus (sebelum implementasi)

Dibuat 2026-12-20. Tujuan: menyiapkan SEMUA desain dan catatan yang perlu sebelum menulis kode. Hanya layar yang perlu; hal sepele tidak digambar (disamakan lewat kode dengan pola yang sudah ada).
Sumber daftar: rute `app/`, layar dan modal di `src/screens/`, kunci teks `id.ts`, dibandingkan dengan frame Figma yang sudah ada.

## A. Sudah didesain (Figma "New KAWAL")
Beranda (terang, gelap, profil, kosong, ada pembaruan), Kalender (bulan, gulir, tambah, detail jadwal, hapus jadwal, gelap), Tugas (aktif, mendesak, selesai, kosong, gelap), Mata kuliah/Pelajaran (+ kosong), Detail mata kuliah/pelajaran, Tambah tugas (+pemilih tanggal dan jam), Tambah jadwal (+bentrok), Tambah ujian, Pengaturan, Tampilan (+palet, font, gelap), Bahasa, Notifikasi (satu keadaan), Backup dan Penyimpanan (satu keadaan), Semester (+form, hapus), Tentang (+cek pembaruan, unduh), Popup pembaruan, Onboarding (9), Data diri (4+dialog), Jenjang (6), Tutorial (final dan kosong), Splash (storyboard harian dan pertama kali), Logo, ikon peluncur.

## B. Belum didesain, PERLU (usulan prioritas)
Ditemukan dari kode: layar-layar ini ada di app lama tetapi belum punya desain baru.
| # | Layar | Asal di kode | Kenapa perlu |
|---|---|---|---|
| 1 | **Layar alarm penuh** (saat pengingat berbunyi) dan tampilan notifikasi | `AlarmSoundScreen`, `AlarmReadinessCard` | Fitur inti dan paling sensitif waktu; belum ada desain baru |
| 2 | **Detail tugas** (+ubah, hapus, selesai) | `TaskDetailModal` | Dipakai setiap hari; belum didesain |
| 3 | **Tambah mata kuliah / pelajaran** (+ubah) | `AddCourseSheet` | Langkah wajib pertama bagi pengguna baru (Misi pertama dan tutorial) |
| 4 | **Kegiatan pribadi** (form) | `PersonalActivityFormView` | Salah satu dari empat jenis tambah |
| 5 | **Pencarian** | `KawalSearchOverlay` | Ikon cari ada di Beranda dan Tugas, layarnya belum ada |
| 6 | **Filter tugas** (lembar) | `TaskFilterModal` | Ikon filter di Tugas |
| 7 | **Kalender kosong** | `CalendarScreen` | Keadaan pengguna baru |
| 8 | **Backup: keadaan lengkap** (belum masuk, sedang proses, gagal, sheet password, konfirmasi pulihkan) | `BackupScreen`, `PasswordSheet` | Aksi berisiko data; perlu keadaan jelas |
| 9 | **Notifikasi: keadaan** (semua siap, izin ditolak, setelah tes) | `NotificationsScreen`, `AlarmReadinessCard` | Menentukan apakah pengingat berfungsi |
| 10 | **Nada dan layar alarm** (pengaturan) | `AlarmSoundScreen` | Pasangan layar alarm penuh |
| 11 | **Pengingat kustom** (lembar) dan mode **Ubah** pada form | `ReminderPicker`, form | Dipakai di tugas, jadwal, ujian |
| 12 | **Ujian: mode Praktikum dan keadaan galat** | `ExamFormView` | Varian form yang sering dipakai |
| 13 | **Jeda istirahat** (modal di Kalender) | `BreakConfigModal` | Pengaturan penanda istirahat di linimasa |
| 14 | **Arsip tugas selesai** (pengaturan) dan mode pilih/arsip di Tugas | `TaskArchiveScreen`, mode pilih | Fitur nyata, perlu pola pilih-banyak |
| 15 | Onboarding **pelajar** langkah 4 (sekolah dan NIS), pilihan **foto** (lembar), baris **Bantuan** di Pengaturan | rencana onboarding | Melengkapi alur yang sudah disetujui |

## C. Tidak digambar (sepele, disamakan lewat kode)
- Mode Performa HP, Efek Suara UI: baris pilihan di pola layar Tampilan/Bahasa.
- Toast, pesan galat umum, indikator memuat: pakai komponen yang ada (`CustomToast`), warna disesuaikan token.
- Layar pilih kelas/semester baru dan isi satu periode Riwayat: memakai tata letak onboarding dan layar Semester/Kalender.
- Semua layar lain dalam mode gelap: dibuat lewat token (sudah disetujui).
- Keadaan sangat kecil (mis. teks kosong pada pencarian tanpa hasil memakai pola keadaan kosong).

## D. Layar yang butuh catatan perilaku khusus
1. **Layar alarm penuh**
   - Muncul di atas layar kunci saat waktu pengingat tiba; suara dan getar mengikuti pilihan Nada; tombol **Tunda** (5/10 menit, bisa diatur) dan **Selesai/Matikan**; geser atau ketuk. Bila izin "tampil layar penuh" belum diberikan, jatuh ke notifikasi biasa (dengan penanda di Notifikasi).
   - Wajib tetap berbunyi setelah ponsel dinyalakan ulang (jadwal ulang saat boot) dan di Android 12+ butuh izin alarm tepat (`SCHEDULE_EXACT_ALARM`) dan Android 13+ `POST_NOTIFICATIONS`; penghemat baterai bisa menunda: tampilkan saran di Notifikasi.
   - Mode Jangan Ganggu dan volume nol: bunyi mengikuti saluran alarm sistem, bukan media.
2. **Jadwal berulang** (Kalender): hapus atau batalkan punya dua pilihan "hari ini saja" dan "semua pertemuan"; ubah jadwal berulang menanyakan lingkup; bentrok hanya peringatan, tidak memblokir simpan.
3. **Semester dan jenjang**: hapus semester meminta konfirmasi jumlah data; naik semester dan pindah jenjang MENGARSIPKAN (data tidak hilang), jadwal berulang dihentikan dan pengingat lama dibatalkan; pindah jenjang menggantikan istilah (Pelajaran/Mata kuliah, Guru/Dosen).
4. **Backup**: login Google Drive belum berfungsi (dijeda 2026-12-17); desain keadaan "belum masuk" dan "gagal" tetap disiapkan agar siap saat login jadi. Enkripsi: kehilangan password = data tidak dapat dipulihkan (peringatan keras, sheet password dua kali ketik). Pulihkan menimpa data sekarang: konfirmasi tegas dan tawaran cadangan lokal dulu.
5. **Onboarding dan profil**: nama panggilan wajib (tombol Lanjut mati sampai terisi); langkah opsional bisa dilewati; jawaban disimpan per langkah (bisa lanjut setelah app ditutup); nama panggilan tidak boleh dikosongkan di Data diri.
6. **Tutorial**: dua varian (kosong dan terisi) dipilih dari data; langkah interaktif menunggu tindakan asli pengguna; tips kontekstual maksimal satu per kunjungan layar, tidak bersamaan dengan dialog; semua penanda tersimpan per tips.
7. **Navigasi umum**: tombol kembali sistem menutup lembar/dialog/overlay dulu, baru layar; tab Mata kuliah mengingat posisi gulir; bilah tab menghilang sementara saat menggulir (keputusan lama, 2-3 detik); layar form menjaga isian bila tertutup tak sengaja (konfirmasi buang perubahan).
8. **Offline-first**: tidak ada spinner penuh layar untuk data lokal; keadaan "memuat" hanya untuk Drive, pembaruan, dan unduhan.
9. **Tampilan**: mode, palet, dan font berlaku langsung tanpa mulai ulang; font yang gagal dimuat kembali ke Bawaan.
10. **Pembaruan app**: titik merah hilang hanya setelah terpasang; popup buka-app tidak muncul bersamaan dengan tutorial atau onboarding.
11. **Splash**: dua jenis (harian dan pertama kali), pertama kali berakhir di tombol Mulai; tidak menampilkan spinner; mengikuti hemat gerak.
12. **Hapus dan data berisiko lainnya** (Hapus semester, Hapus data lama, Hapus jadwal): selalu dialog konfirmasi dengan aksi merah, kalimat tidak bisa dikembalikan hanya bila benar.

## E. Urutan menggambar yang diusulkan (satu kelompok per sesi)
1. Alarm: layar alarm penuh, notifikasi, Nada dan layar alarm, Notifikasi (keadaan).
2. Tugas: Detail tugas, Filter, mode pilih dan Arsip, Pencarian.
3. Pembuatan: Tambah mata kuliah, Kegiatan pribadi, Pengingat kustom, Ujian Praktikum, mode Ubah.
4. Backup (semua keadaan) dan Jeda istirahat.
5. Sisa: Kalender kosong, onboarding pelajar langkah 4, lembar foto, baris Bantuan.

## Pertanyaan untuk pemilik
1. Setuju daftar B (15 layar) sebagai batas "yang perlu"? Ada yang mau dikeluarkan atau ditambah?
2. Setuju urutan menggambar di E?
3. Catatan perilaku D: ada yang berbeda dari yang kamu maksud?
