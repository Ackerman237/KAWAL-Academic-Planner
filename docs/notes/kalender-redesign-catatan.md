# Catatan redesain layar Kalender

Sumber: percakapan desain 2026-12-20. Referensi visual ada di file Figma "New KAWAL" (frame `Kalender` dan `Kalender (gulir)`).
Catatan ini berisi perilaku yang tidak terlihat di gambar diam. Detail yang belum diputuskan sengaja ditulis sebagai pertanyaan terbuka, jangan diisi dengan tebakan.

## Dua keadaan layar
1. **Kalender (awal)**: kalender bulan besar, di bawahnya judul agenda, chip filter, lalu timeline. Navbar penuh di bawah.
2. **Kalender (gulir)**: saat pengguna menggulir ke bawah, kalender menyusut jadi strip 1 minggu (minggu ini). Filter dan timeline naik. Navbar diganti tombol plus saja.

## Perilaku yang diminta pemilik
- **Plus tetap berarti "Tambah"** (sama seperti plus di navbar sekarang).
- **Navbar menghilang otomatis saat layar tidak disentuh** selama sekitar 2 sampai 3 detik. Yang tersisa hanya tombol plus, supaya layar bersih.
- **Begitu pengguna menyentuh layar lagi, navbar langsung muncul seketika** (tanpa jeda).
- Navbar juga muncul lagi saat menggulir sedikit ke atas.
- Strip minggu bisa diketuk untuk membuka kalender bulan lagi; ada panah kecil di bawahnya sebagai petunjuk.
- Pemicu "gulir" dan "diam" adalah dua mekanisme terpisah: gulir mengubah kalender, diam menyembunyikan navbar.

## Pertanyaan terbuka (tanya pemilik sebelum dikode)
- Apakah sembunyi-saat-diam berlaku hanya di layar Kalender, atau di semua layar?
- Apakah berlaku juga pada keadaan awal (kalender bulan terbuka), atau hanya keadaan gulir?
- Durasi pastinya 2 atau 3 detik?
- Animasi masuk/keluar navbar (durasi dan jenis gerak) belum ditentukan.
- Warna garis per jenis jadwal (kuliah, praktikum, ujian) belum diputuskan; token merah untuk ujian/bentrok belum ada.
- Desain kartu jadwal yang diketuk (detail dosen, catatan, tombol aksi) belum dibuat.

## Catatan implementasi
- Urutan kerja menurut AGENTS.md: perbarui `src/theme/tokens.ts` dulu, lalu layar, satu layar per sesi.
- Token font dan bayangan belum ada di file Figma; judul sapaan Beranda memakai Poppins, teks kecil DM Sans. Nilai ukuran dan bayangan tanyakan ke pemilik.
