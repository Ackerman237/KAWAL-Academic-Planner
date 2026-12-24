# Kalender tahap 1.3 (Figma "New KAWAL")

| Frame | Node |
|---|---|
| Kalender (gulir) | 15:119 (pegangan 15:359) |
| Kalender (detail jadwal) | 16:2080 (lembar 16:2204) |
| Kalender (hapus jadwal) | 16:2230 (dialog 16:2380) |
| Kalender (bentrok dan dipindah) | 34:1525 (kelompok bentrok 34:1714) |
| Kalender (atur bentrok) | 34:2021 (lembar 34:2305) |
| Kalender (dini hari tertutup / terbuka) | 45:4609 / 45:4732 (baris 45:4855, 45:4859) |

## Perilaku
- Kepala dan kartu kalender diam di atas; hanya agenda yang digulir.
- Tinggi kalender mengikuti posisi gulir agenda (diganti 2026-12-24): gulir ke bawah menyusutkannya jadi minggu dari tanggal terpilih, kembali ke paling atas membukanya. Dilepas di tengah jalan, ia meneruskan ke keadaan terdekat. Kartunya juga bisa ditarik langsung; ketuk pegangan membukanya.
- Setiap kali masuk Kalender, sebulan penuh terlihat lagi.
- Garis jam sekarang (tidak ada di Figma, disetujui 2026-12-24): titik, garis tipis, dan jam dengan warna utama palet, hanya hari ini.
- Jadwal hari ini yang jamnya sudah lewat diredupkan dan diberi centang "Selesai" (tidak ada di Figma, disetujui 2026-12-24); yang dibatalkan tidak.
- "Tambah jadwal" di Kalender kosong membuka menu tambah (+).
- Teknis: pakai `Animated` bawaan (hanya geseran). Reanimated di layar ini membuat Modal terbuka tetapi tidak terlihat.
- Saat menyusut, geser kiri/kanan pindah minggu.
- Navbar melayang (diubah 2026-12-25: berlaku di semua tab) turun setelah 30 detik tidak disentuh; tombol tambah tetap. Sentuhan di layar memunculkannya; tombol tambah dan menunya tidak.
- Dini hari (sebelum 07:00) dilipat, default tertutup.
- "Hapus hari ini saja" menyimpan pengecualian `DELETED` (tidak tampil, beda dengan dibatalkan).

## Belum dibuat / berbeda dari frame
- "Ubah jadwal": belum ada fitur ubah jadwal di app.
- "Pindahkan" di lembar atur bentrok: fitur pindah pertemuan masuk tahap 1.4.
- "Batalkan hari ini" masih membuka lembar sesi lama (alasan, catatan, lihat matkul) sampai tahap 1.4.
- Ditambahkan di detail: baris Kategori dan Catatan (hanya bila ada isinya), agar info lama tidak hilang.
- Tap pada jadwal dibatalkan atau dipindah masih membuka lembar sesi lama.
