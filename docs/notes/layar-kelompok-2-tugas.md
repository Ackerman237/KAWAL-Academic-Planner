# Layar kelompok 2: Tugas (usulan desain)

Dibuat 2026-12-20, mengikuti `inventaris-layar-dan-perilaku.md`. Figma baris y12000, x20400, jarak 430. Teks diambil dari `tasks.*`, `taskArchive.*`, `pickers.*` di `id.ts`.

| Layar | Id Figma | Isi |
|---|---|---|
| Tugas 1 Detail tugas | `26:9992` | lembar di atas daftar Tugas: pil jenis (TUGAS/LAPORAN/KUIS/PROYEK) dan PRIORITAS TINGGI, judul, tautan ke mata kuliah, kartu tenggat dengan keterangan "Terlambat 2 hari" dan tombol -1 Hari, Ubah Tanggal, +1 Hari (Tunda), catatan dengan tautan Ubah, tombol Tandai Selesai, tautan "Buka Layar Tugas →" |
| Tugas 2 Detail tugas (selesai) | `26:10154` | pil SELESAI, judul dan tenggat meredup, "Tidak ada catatan tambahan untuk tugas ini.", tombol "Buka Kembali Tugas" |
| Tugas 3 Filter dan urutkan | `26:10306` | lembar: Urutkan (Tenggat, Prioritas, Nama MK, Terbaru), Jenis tugas, Rentang waktu dan catatan (Kapan saja, Hari ini, 7 Hari ke depan, Punya Catatan), Prioritas, Mata kuliah; "Reset" dan "Terapkan (n)" |
| Tugas 4 Mode pilih dan arsip | `26:10482` | di atas tab Selesai: bilah atas "Batal", "n dipilih", "Pilih Semua"; kartu terpilih berbingkai hijau dengan centang; bilah bawah melayang "Arsipkan (n)" |
| Tugas 5 Arsip tugas selesai (pengaturan) | `26:10555` | tiga pilihan: 7 hari, 30 hari, Jangan arsipkan (dengan keterangan), catatan bahwa arsip tidak menghapus |
| Pencarian 1 Hasil | `26:10582` | kolom cari dengan tombol hapus dan "Batal"; hasil dikelompokkan: Tugas, Matkul, Jadwal (juga Praktikum, Ujian, Pribadi bila ada) |
| Pencarian 2 Tidak ditemukan | `26:10651` | kartu keadaan "Tidak ditemukan hasil untuk "…"" dengan saran kata lain |
Catatan: data contoh saja. Tombol Ubah catatan membuka kolom isian di tempat (pola sama dengan form), tidak digambar sendiri.

## Tambahan cari dan filter (2026-12-23, menunggu persetujuan pemilik)

Figma baris y23600, urut kiri ke kanan.

| Layar | Id Figma | Isi |
|---|---|---|
| Cari 1 Baru dibuka | `44:1916` | kolom cari kosong, "Batal", keterangan "Coba cari lewat" (chip hanya petunjuk) |
| Cari 2 Ada hasil | `44:2532` | salinan Pencarian 1 |
| Cari 3 Tidak ditemukan | `44:2601` | salinan Pencarian 2 |
| Filter 1 Lembar baru dibuka | `44:2228` | lembar dari bawah, pil pilihan awal (ada "Semua" di jenis dan prioritas), tombol "Terapkan" |
| Filter 2 Lembar sudah dipilih | `44:2692` | "7 Hari ke depan" terpilih, "Terapkan (2)" |
| Filter 3 Ada hasil | `44:1955` | titik pada ikon filter, chip filter aktif (ketuk x untuk melepas), jumlah hasil, daftar tersaring |
| Filter 4 Tidak ada hasil | `44:2055` | chip filter aktif, kartu "Tidak ada tugas sesuai filter", tombol "Reset filter" |

Isi tambahan untuk mengurangi ruang kosong (2026-12-23): Cari 1 memuat tenggat terdekat dan petak mata kuliah; Cari 2 memuat ujian, ringkasan angka, dan tombol "Tambah tugas" untuk matkul yang dicari; Cari 3 memuat petak mata kuliah; lembar filter memuat semua mata kuliah dan tombol Reset berbentuk pil putih; Filter 3 memuat tugas tersembunyi (diredupkan) dan "Tampilkan semua"; Filter 4 memuat kuis dan tenggat terdekat. Semua ini perilaku baru yang belum ada di kode.

Belum diputuskan: angka pada "Terapkan (n)" berarti jumlah hasil (catatan di bawah) atau jumlah filter aktif (kode sekarang).

## Catatan perilaku
- **Detail tugas** dibuka dari kartu di Tugas, Beranda, atau Kalender; tautan "Buka Layar Tugas →" hanya muncul bila dibuka dari luar layar Tugas. Menutup dengan geser turun, tombol X, atau tombol kembali sistem.
- **Tenggat**: +1 Hari dan +1 Minggu langsung menunda tenggat dan menjadwalkan ulang pengingatnya; tugas yang sudah terlambat dihitung dari hari ini (pemilik, 2026-12-26: -1 Hari dihapus karena tenggat hampir tidak pernah maju); "Ubah Tanggal" membuka pemilih tanggal dan jam yang sudah didesain. Tugas selesai tidak bisa diubah tenggatnya (tombol disembunyikan) sampai dibuka kembali.
- **Selesai** memindahkan tugas ke tab Selesai dan membatalkan pengingatnya; **Buka Kembali** mengembalikannya ke Aktif dan menjadwalkan ulang bila tenggat belum lewat. Setelah ditandai selesai ada toast dengan aksi "Batalkan".
- **Filter**: pilihan disimpan selama sesi (tidak permanen); tombol Terapkan menampilkan jumlah hasil; bila tidak ada hasil, daftar menampilkan "Tidak ada tugas sesuai filter" dengan tombol reset. Filter aktif ditandai titik pada ikon filter.
- **Mode pilih**: dimulai dari tekan lama kartu di tab Selesai (atau tombol "Pilih"); hanya tugas selesai yang bisa dipilih; "Arsipkan" memindahkan ke riwayat mata kuliah (bukan menghapus); batal mengembalikan tanpa perubahan; tombol kembali sistem keluar dari mode pilih dulu.
- **Arsip otomatis**: pilihan 7 hari, 30 hari, atau jangan arsipkan menentukan kapan tugas selesai hilang dari tab Selesai (tetap ada di riwayat mata kuliah). Mengubah pilihan berlaku untuk semua tugas selesai, termasuk yang lama.
- **Pencarian**: mencari di tugas, mata kuliah, dosen (guru), ruangan, ujian, praktikum, dan kegiatan pribadi; hasil muncul setelah ketik berhenti 250 ms; ketuk hasil membuka detailnya; tanpa riwayat pencarian (privasi, dan offline-first). Teks petunjuk memakai istilah jenjang (Dosen/Guru, Mata kuliah/Pelajaran).
- **Lembar filter baru (pemilik, 2026-12-26)**: pil berderet diganti. Urutan dan tenggat memakai jalur pilihan (`AppSegments`), jenis tugas kotak berikon, prioritas bertitik warna, mata kuliah dan catatan dalam satu kartu. Mengetuk pilihan aktif mengembalikannya ke Semua. Saringan tanpa hasil selalu Kayo berkaca pembesar, di tab mana pun.
