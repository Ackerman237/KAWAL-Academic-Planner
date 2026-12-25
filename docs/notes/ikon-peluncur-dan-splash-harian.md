# Ikon peluncur dan splash harian (usulan)

Dibuat 2026-12-20. Pemilik: ikon peluncur sekarang jelek, splash harian sekarang jelek dan tidak sesuai. Mau animasi "seperti kalender": jatuh, memantul, lalu bertransisi jadi kata.

## Ikon peluncur (frame Figma `Ikon peluncur` `22:6028`, x20400 y1900)
- Logo K kalender (master `Logo E master (kalender)`) di atas latar hijau tua #264236. Logo memenuhi ±40% kanvas dan muat di lingkaran aman 66dp dari kanvas adaptif 108dp (uji: bulat, kotak bulat, squircle).
- **Ikon bertema** (Android 13+, satu warna): kartu dan cincin satu warna, huruf K dilubangi. Versi terang dan gelap digambar.
- **Ikon notifikasi**: siluet putih satu warna, tanpa warna lain (aturan Android).
- Perubahan konfigurasi saat implementasi (`app.config.ts`): `icon` = `assets/icon.png` 1024 px (logo di atas hijau tua), `android.adaptiveIcon.foregroundImage` = `assets/adaptive-icon.png` (foreground transparan, logo di lingkaran aman), `android.adaptiveIcon.backgroundColor` dari `#F5F0E6` (krem) menjadi `#264236`, tambah `monochromeImage` untuk ikon bertema, dan `splash.backgroundColor` dari `#171717` menjadi `#264236` agar tidak berkedip saat splash asli Android tampil. Ikon notifikasi lewat plugin expo-notifications (putih, transparan).

## Splash harian baru (frame Figma `Storyboard splash harian (jatuh dan memantul)` `22:6109`, x20400 y2700)
Menggantikan storyboard harian sebelumnya (`22:5072`, hanya "muncul membal"). Konsep: kartu kalender K jatuh dari atas, memantul, lalu jadi kata.
| Detik | Adegan | Gerak |
|---|---|---|
| 0,00 | Di atas layar | kartu menunggu di luar tepi atas |
| 0,20 | Jatuh | memanjang vertikal (skala Y 1,14 / X 0,92), miring -4 derajat, bayangan jejak |
| 0,42 | Mendarat | pipih melebar (X 1,22 / Y 0,78), bayangan lantai melebar, debu kecil, cincin melentur |
| 0,60 | Pantul pertama | memanjang naik sampai separuh tinggi jatuh, bayangan mengecil |
| 0,80 | Mendarat lagi | pipih kecil (X 1,08 / Y 0,93), cincin berbunyi klik, huruf K distempel |
| 1,05 | Mengendap | logo utuh, ditahan sebentar |
| 1,30 | Jadi huruf K | kartu menyusut dan pudar, K menguning, cincin terlepas naik |
| 1,60 | Jadi kata | K mengecil ke kiri, A W A L tumbuh kenyal (sama seperti sekarang) |
| 2,00 | Kata membesar | KAWAL membesar sedikit lalu mengendap |
| 2,35 | Keluar | halaman hijau terangkat ke atas, kata ikut naik dan memudar, Beranda naik pelan |
**Aturan posisi huruf K (permintaan pemilik)**: huruf K tidak pernah keluar dari kartu kalender (selalu menempel di dalam tepinya, ikut bergerak dan ikut dipipihkan bersama kartu). Saat jatuh dan memantul, kartu boleh bergoyang (miring kiri-kanan, peredam makin kecil). Saat sudah diam, K harus TEPAT di tengah kartu (titik tengah K = titik tengah kartu; di master Figma sudah diperbaiki di semua salinan, margin K ke tepi kartu ±21 px atas-bawah dan ±29 px kiri-kanan dari kartu 104 px). Transisi jadi huruf K dimulai dari keadaan diam di tengah itu.
Total sekitar 2,9 detik. Kurva pegas/kenyal dengan pantulan; suara klik cincin dan thud pendaratan opsional (ada aset suara di `assets/sounds`, mis. `tap-klik.wav`, bisa dipakai; TANYA pemilik).
Perubahan kode nanti: `src/domain/splashDaily.ts` (ganti keyframe lama), `SplashKMark.tsx` (simbol baru), `SplashDaily.tsx`, `SplashCover.tsx`.
