# Layar kelompok 1: Alarm dan Notifikasi (usulan desain)

Dibuat 2026-12-20, mengikuti `inventaris-layar-dan-perilaku.md` (kelompok 1 dari urutan menggambar). Figma baris y11000, x20400, jarak 430. Teks diambil dari kunci `notif.*`, `alarmSound.*` di `id.ts`.

| Layar | Id Figma | Isi |
|---|---|---|
| Alarm 1 Layar alarm penuh (kuliah) | `24:9648` | latar hijau tua, logo kecil dan chip "Pengingat", jam besar 07:30, tanggal, gelombang berlapis dengan ikon lonceng kuning, "Kuliah Pagi", mata kuliah dan ruang, chip "Mulai 08:00 · 30 menit lagi"; tombol utama **Matikan**; **Tunda 5 mnt** dan **Buka Jadwal** |
| Alarm 2 Layar alarm penuh (tenggat tugas) | `24:9678` | sama, chip "Tenggat tugas", ikon bendera, "Tunda 10 mnt", "Lihat tugas" |
| Alarm 3 Notifikasi Android | `24:9708` | dua kartu notifikasi: saluran Pengingat (aksi "Tunda 5 mnt", "Buka Jadwal") dan saluran Alarm (aksi "Lihat"); ikon kecil logo KAWAL |
| Alarm 4 Nada dan layar alarm | `24:9742` | kartu pratinjau (07:30, badge PRATINJAU, ketuk untuk layar penuh), sakelar "Suara KAWAL" dengan enam pilihan (Bel Kampus terpilih, tombol putar tiap baris), bagian "Dari HP-mu" (Bawaan HP, Nada dering HP, File suaraku maks. 2 MB dan 30 detik) |
| Alarm 5 Notifikasi (semua siap) | `24:9836` | status alarm: dua baris bercentang "Aktif", pesan "Semua siap. Alarm akan berbunyi dan tampil penuh tepat waktu." |
| Alarm 6 Notifikasi (izin ditolak) | `24:9876` | kedua baris "Perlu diatur" dengan tombol Atur, dan dialog "Notifikasi Belum Diizinkan" (Buka Info Aplikasi di HP, Nanti saja) |
| Alarm 7 Notifikasi (panduan baterai) | `24:9933` | kartu "Pastikan Pengingat Tidak Terlambat": tombol "Lihat panduan per merek HP", pilihan merek (Xiaomi, Oppo, Vivo, Samsung), tips per merek, "Buka Setelan Baterai HP" dan "Buka Info Aplikasi di HP" |

## Catatan perilaku (khusus kelompok ini)
- **Layar alarm penuh** tampil di atas layar kunci (izin `USE_FULL_SCREEN_INTENT`); layar menyala dan getar mengikuti pengaturan; bunyi lewat saluran ALARM (bukan media), jadi tetap berbunyi walau volume media nol, tetapi menghormati volume alarm sistem dan mode Jangan Ganggu bila pengguna mengatur demikian.
- **Matikan** menghentikan bunyi dan menandai pengingat selesai; **Tunda N mnt** menjadwalkan ulang N menit (lama tunda bisa diatur: 5 untuk kuliah, 10 untuk tugas, usulan); **Buka Jadwal/Lihat tugas** menutup alarm dan membuka layar terkait. Tidak ada gestur geser agar tidak mematikan tidak sengaja.
- Tanpa tindakan, alarm berbunyi maksimal 60 detik lalu menjadi notifikasi biasa dengan aksi Tunda dan Buka (usulan).
- Jika izin layar penuh belum diberikan: jatuh ke notifikasi biasa (Alarm 3) dan Notifikasi menampilkan "Perlu diatur" (Alarm 6).
- Notifikasi dua saluran: **Pengingat** (kuliah, ujian; prioritas tinggi) dan **Alarm** (tenggat; prioritas tinggi dengan suara alarm). Teks tidak memuat data pribadi sensitif di layar kunci (opsi menyembunyikan isi, usulan).
- Setelah ponsel dinyalakan ulang atau waktu sistem berubah, semua pengingat dijadwalkan ulang (receiver boot). Android 12+: izin alarm tepat; Android 13+: izin notifikasi; panduan baterai per merek ditampilkan di Notifikasi bila terdeteksi.
- Pratinjau di Nada dan layar alarm memakai layar alarm penuh dengan badge PRATINJAU dan tombol yang hanya menutup.
- Pilihan suara: enam suara KAWAL (satu terpilih, dengan tombol putar sekali), Bawaan HP, Nada dering HP, File suaraku (maks. 2 MB, 30 detik; galat berkas ditampilkan dialog). Mengganti suara langsung berlaku untuk alarm berikutnya.
- Kayo menggantikan ikon lonceng (2026-12-25): memanggil, mengetuk kaca, dan bereaksi saat alarm dimatikan atau ditunda; lingkaran latar jadi riak air.
- Izin layar penuh Android hanya bisa diberikan lewat Setelan HP. Toggle "Alarm layar penuh" membuka halaman itu dan baru menyala bila izinnya ada; Beranda mengajak sekali saja saat sudah ada alarm terjadwal. Mematikan toggle tidak mencabut izin, KAWAL hanya berhenti memakainya.
- Mode gelap: layar alarm sudah gelap (hijau tua); kartu Notifikasi mengikuti token.
