# Tentang dan pembaruan (tahap 3.4)

Figma "New KAWAL", Page 1: `20:3152` (Tentang), `20:2935` (popup saat buka app), `20:3181` (cek), `20:3350` (mengunduh), `20:3422` (gagal), `20:3494` (sudah terbaru). Angka ada di `KAWAL_ABOUT` dan `KAWAL_UPDATE`.

## Keputusan pemilik (2026-12-24)
Pemasang Android tetap terbuka otomatis. Kalau ditutup, lembar menampilkan "Unduhan selesai" dengan tombol Pasang (tanpa unduh ulang).

## Tidak ada di frame, mengikuti gaya yang sama
- Lembar "Unduhan selesai".
- Gagal selain jaringan memakai pesan galatnya sendiri plus tautan GitHub.
- "Unduh & pasang" di popup menutup popup dan menampilkan lembar mengunduh.
- Gagal memeriksa (offline/galat) hanya tampil di subjudul baris.

## Berbeda dari frame
- Logo dipasang sebagai PNG ekspor frame `20:3160` (`assets/logo-kalender.png`), bukan SVG: ekspor SVG lewat FigCraft tidak mengembalikan isinya. Ganti di tahap 4.1.
- Latar ikon gagal memakai token `dangerSoft` (#F2D9D2), bukan #F6E3DF.
- Jarak bawah lembar 24 (frame 28), mengikuti `AppSheet`.
- Kartu "Filosofi Desain" lama dibuang (sesuai catatan redesain).
