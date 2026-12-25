# Layar kelompok 3: Pembuatan data (usulan desain)

Dibuat 2026-12-20, mengikuti `inventaris-layar-dan-perilaku.md`. Figma baris y13000, x20400, jarak 430. Teks dari `addCourse.*`, `personalForm.*`, `reminderPicker.*`, `examForm.*`, `taskForm.*` di `id.ts`. Gaya form sama dengan Tambah tugas, Tambah jadwal, dan Tambah ujian yang sudah disetujui.

| Layar | Id Figma | Isi |
|---|---|---|
| Buat 1 Tambah mata kuliah | `26:10939` | Nama (wajib), Kode (opsional), Bobot SKS 1-6, Dosen pengampu, Kelas/Ruang, sakelar "Tambahkan jadwal kuliah ke kalender", tombol Simpan Mata Kuliah |
| Buat 2 Tambah mata kuliah (galat) | `26:10991` | nama kosong ("Nama mata kuliah wajib diisi."), jadwal terbuka dengan pilihan hari dan jam, galat "Jam selesai harus setelah jam mulai.", petunjuk "Otomatis: 3 SKS × 50 menit." |
| Buat 3 Ubah mata kuliah | `26:11052` | terisi, judul "Ubah Mata Kuliah", tombol "Simpan Perubahan", tautan merah "Hapus mata kuliah" |
| Buat 4 Aktivitas pribadi | `26:11109` | Nama aktivitas, Kategori (Pribadi, Komunitas, Belajar, Kepanitiaan, Olahraga, Kerja, Lainnya), Tanggal, Mulai, Selesai, Lokasi (opsional), Catatan (opsional), Simpan Aktivitas |
| Buat 5 Dialog batalkan pengisian | `26:11160` | dialog "Batalkan aktivitas ini?" dengan "Ya, keluar" (merah) dan "Lanjut mengisi"; pola sama untuk semua form saat ditutup dengan isian belum disimpan |
| Buat 6 Pengingat (lembar) | `26:11219` | pilihan cepat (Tepat waktu, 10 mnt, 30 mnt, 1 jam, 1 hari, 1 mgg), kotak **Kustom** (jumlah dengan tombol kurang-tambah, satuan Menit/Jam/Hari/Minggu, tombol Tambah), daftar terpilih dengan pilihan Notif atau Alarm dan tombol hapus, "Maksimal 5 pengingat.", tombol Selesai |
| Buat 7 Ujian atau Praktikum (praktikum) | `26:11365` | mode Praktikum: Nama agenda, Mata kuliah, **Jadwal Praktikum** (Tanggal tertentu, Tiap minggu, 2 minggu sekali), Hari, Waktu, Ruang |
| Buat 8 Ujian (galat dan tanpa mata kuliah) | `26:11419` | kartu peringatan "Semester ini belum memiliki mata kuliah terdaftar…" (agenda umum tetap boleh), galat "Nama agenda wajib diisi!", "Jam selesai harus setelah jam mulai." |

**Keputusan pemilik (2026-12-20): "Warna Label" DIHAPUS dari form mata kuliah** karena tidak dipakai (desain baru menampilkan mata kuliah sebagai tulisan biasa, tanpa penanda warna per mata kuliah). Saat implementasi: buang bidang warna dari `AddCourseSheet` dan teks `addCourse.color*` (enam nama warna); kode lama masih memakai `color` mata kuliah di beberapa layar (Kalender, Tugas, Beranda, Detail, form jadwal/ujian/tugas, `coursesRepo`, `types.ts`), jadi pemakaiannya harus ditelusuri dan diganti dengan warna netral dari token (atau bidang `color` dibuang lewat migrasi data) agar tidak ada warna acak yang muncul.

## Catatan perilaku
- **Pola umum form (semua)**: kolom wajib diberi tanda, galat tampil di bawah kolom dengan bingkai merah (bukan pop-up) dan menggulir ke kolom pertama yang salah; tombol Simpan tidak dimatikan (galat muncul setelah ditekan); tombol kembali atau X dengan isian belum disimpan memunculkan dialog buang perubahan (Buat 5); layar Ubah memakai nilai sekarang, tombol "Simpan Perubahan", dan tautan merah Hapus yang meminta konfirmasi (menyebut jumlah data terkait, mis. jadwal dan tugas mata kuliah itu).
- **Tambah mata kuliah**: SKS menentukan durasi otomatis (SKS × 50 menit) yang bisa diubah manual (petunjuk berganti "Disesuaikan manual (1j 40m)"); jadwal opsional dan, bila diisi, langsung membuat jadwal berulang tiap minggu di Kalender; dua hari atau lebih menghasilkan dua jadwal; bentrok hanya diperingatkan. Untuk pelajar: judul "Tambah Pelajaran", "Guru Pengampu", tanpa SKS (diganti "Jam pelajaran per minggu" opsional), dan "Kelas/Ruang" tetap.
- **Pengingat**: maksimal 5 per item; jumlah kustom bilangan bulat 1 sampai batas 4 minggu (galat: "Isi angka bulat minimal 1, maksimal 4 minggu."); setiap pengingat punya jenis Notif (notifikasi biasa) atau Alarm (layar penuh, lihat kelompok 1); pengingat duplikat digabung; pengingat yang waktunya sudah lewat saat disimpan dilewati tanpa galat. Lembar ini sama untuk tugas, jadwal, dan ujian.
- **Ujian atau Praktikum**: Praktikum menambah "Jadwal Praktikum": tanggal tertentu (satu kali), tiap minggu, atau 2 minggu sekali (pemilih hari muncul untuk dua pilihan berulang); tanpa mata kuliah (semester kosong) agenda umum tetap boleh disimpan, mata kuliah menjadi opsional dan muncul kartu peringatan; jam selesai harus setelah jam mulai.
- **Aktivitas pribadi**: tidak terhubung ke mata kuliah, ikut bentrok dan linimasa Kalender dengan lencana PRIBADI; lokasi dan catatan opsional; kategori hanya label warna.
- **Tugas berseri** (`savedSeries`): form Tambah tugas bisa membuat seri tugas untuk satu mata kuliah; layar pengaturan seri belum digambar (memakai pola form), konfirmasi memakai toast "Seri n tugas … berhasil disimpan!".
- **Mode Ubah** untuk tugas, jadwal, dan ujian memakai pola yang sama dengan Ubah mata kuliah (Buat 3); tidak digambar satu per satu.
