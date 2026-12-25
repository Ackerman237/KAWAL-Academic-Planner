# Tampilan: palet, font, dan gaya navigasi (tahap 4.6)

Sumber: Figma "New KAWAL". Layar Tampilan `20:3613` (terang) dan `20:3679` (gelap); gaya navigasi `44:3396` (pemilih), `44:3935` (bilah cekung), `44:3809` (melayang, + di kiri), popup `44:4097` (tengah) dan `44:4333` (kiri). Spesifikasi font: `docs/notes/kalender-redesign-catatan.md`. Angka pasti ada di `src/theme/tokens.ts` (`KAWAL_PALETTES`, `KAWAL_FONT_SETS`, `KAWAL_NAV`, `KAWAL_SETTINGS`).

## Keputusan pemilik (2026-12-24)
- Desain gaya navigasi disetujui. Bawaan: Melayang dengan + di kanan.
- Navbar Menyatu tidak ikut hilang saat Kalender didiamkan; Melayang tetap begitu.
- Enam font dipakai semuanya.
- Kartu, garis, dan teks tujuh palet lain diturunkan dari Hutan. Mode gelap memakai latar yang sama untuk semua palet.
- Tirai menu + harus sampai ke bilah jam.
- Isi cekungan harus menyatu dengan latar layar: bayangan bilah mengikuti lekukan, bukan boxShadow lurus.
- Navbar Melayang: jarak bilah ke tombol + sama dengan jaraknya ke tepi layar (20), di semua tab. Layar di bawah 360: jarak itu menyusut sampai 7. Di bawah 380: jarak dalam tab terpilih lebih rapat.

## Cara warna diturunkan
- Dari Figma: latar (warna kotak contoh), `primary`, `primarySoft`, dan nada tengah.
- `surface`, `surfaceSunken`, `line`, `noteBg`: selisih terang dari latar sama dengan Hutan, rona ikut latar palet.
- `textMuted`: rona nada tengah, digelapkan sampai kontrasnya minimal 4,5 di latar, kartu, bidang cekung, dan `primarySoft` (sejak 2026-12-25; sebelumnya 4,04).
- Warna status (danger, warning, success, info) dan `onPrimary` sama untuk semua palet.

## Warna berarti dan palet tambahan (2026-12-25)
Permintaan pemilik: warna langsung memberi arti sebelum tulisannya dibaca, pilihan palet lebih banyak, dan tanpa label untuk siapa palet itu dibuat. Angka dihitung dari token, belum dilihat di HP.
- Merah: bahaya, terlambat, gagal. Kuning: segera (tenggat dalam 24 jam) atau perlu perhatian. Hijau (`success`): berhasil atau selesai. Ketiganya tidak ikut warna palet. Tulisan dan ikon tetap ada sebagai penegas.
- Hijau berhasil condong ke biru supaya beda dari merah bagi buta warna merah-hijau (selisih 15 sampai 19; mata normal 52 sampai 53). Latar lembut merah dan hijau hanya 6 sampai 9, jadi jangan dipakai tanpa ikon atau kata.
- Palet baru: Tosca, Langit, Malam, Anggur. Dirancang lewat hitungan, tidak ada di Figma. Warna utamanya berjarak minimal 18 dari merah bahaya di semua simulasi.
- Warna sorot (`KAWAL_SPOT`) diganti atas permintaan pemilik karena "1 tugas" di sapaan nyaris sama dengan tulisan putihnya. Selisih dari putih kini 22 sampai 27 (tadinya 6 sampai 22), kontras tetap minimal 4,5. Latar sedang hanya menyisakan kuning, jingga muda, dan hijau muda sebagai warna yang cukup terang sekaligus beda dari putih, jadi kuning tidak lagi khusus Hutan.
- Jingga terang digelapkan dan warna lembut Zaitun serta Jingga dimudakan supaya lolos 4,5.
- Masih dekat dengan merah bahaya bagi buta warna: Zaitun, Jingga, Mawar gelap, Hutan gelap. Dibiarkan karena itu ciri paletnya.
- `tests/kawalLook.test.ts` menjaga kontras 4,5 untuk semua pasangan ini di 12 palet, terang dan gelap.

## Tidak digambar, pilihan saat implementasi
- Kepala hijau tua di Beranda memakai `primary` terang dari palet terpilih, di kedua mode. Splash dan alarm tetap hijau merek; splash harian berubah warna saat menyambung ke Beranda.
- Teks di atas kuning (avatar, sisi tiket) tetap hijau tua supaya terbaca di semua palet.
- "Posisi tombol +" diredupkan dan tidak bisa ditekan saat Menyatu dipilih.
- Mudah dibaca: teks isi 12 naik ke 13; lencana angka 10-11 tetap karena kotaknya berukuran pasti.
- Tab di bilah Menyatu: jarak dan lebar sisi kanan mencerminkan sisi kiri.
