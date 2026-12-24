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
- `textMuted`: rona nada tengah, digelapkan sampai kontrasnya sama dengan Hutan (4,04).
- Warna status (danger, warning, info) dan `onPrimary` sama untuk semua palet.

## Tidak digambar, pilihan saat implementasi
- Kepala hijau tua di Beranda memakai `primary` terang dari palet terpilih, di kedua mode. Splash dan alarm tetap hijau merek; splash harian berubah warna saat menyambung ke Beranda.
- Teks di atas kuning (avatar, sisi tiket) tetap hijau tua supaya terbaca di semua palet.
- "Posisi tombol +" diredupkan dan tidak bisa ditekan saat Menyatu dipilih.
- Mudah dibaca: teks isi 12 naik ke 13; lencana angka 10-11 tetap karena kotaknya berukuran pasti.
- Tab di bilah Menyatu: jarak dan lebar sisi kanan mencerminkan sisi kiri.
