# Splash harian: animasi baru (konsep tetap, usulan)

Dibuat 2026-12-20. Konsep sama dengan sekarang (`src/domain/splashDaily.ts`):
**logo > menjadi huruf K > menjadi kata KAWAL > membesar > keluar menyingkap Beranda.**
Yang diganti: cara logo muncul, animasi masuk, animasi keluar. Logo memakai K kalender (lihat `logo-brief-kawal.md`).
Storyboard visual: frame Figma `Storyboard splash harian` `22:5072` (x20400). Semua angka di bawah adalah USULAN, belum disetujui.

## Perbandingan dengan yang sekarang
| Tahap | Sekarang | Usulan baru |
|---|---|---|
| Latar awal | gelap, K penggaris kuning dirakit (batang naik, lengan tumbuh), titik merah jatuh memantul | hijau tua #264236 penuh; logo kalender muncul membal, cincin jatuh dan klik, K distempel |
| Logo jadi huruf | titik merah melebar jadi lingkaran krem, K jadi hitam | kartu kalender menyusut dan pudar, warna kuning mengalir ke huruf K, cincin terlepas naik |
| Huruf jadi kata | K mengecil dan geser kiri, A W A L tumbuh penyet | sama gerakannya (dipertahankan), K kuning di hijau tua |
| Membesar | tidak ada | kata KAWAL membesar 12% lalu mengendap (detak) |
| Keluar | huruf naik memudar, tiga riak (krem, kuning, biru) | halaman hijau terangkat ke atas dengan tepi bawah melengkung, kata ikut naik dan memudar, Beranda naik pelan |
Titik merah, riak tiga warna, dan cincin kejut dihapus (titik merah tidak ada lagi di logo).

## Garis waktu (detik, total sekitar 2,9)
| Mulai | Durasi | Elemen | Gerak | Kurva (usul) |
|---|---|---|---|---|
| 0,00 | - | Latar | hijau tua polos, bilah status gelap | - |
| 0,10 | 0,45 | Kartu kalender | skala 0,55 ke 1,06 ke 1, opacity 0 ke 1 (membal) | pegas lembut (overshoot kecil) |
| 0,28 | 0,30 | Dua cincin | jatuh dari 14 px di atas posisi, berhenti dengan pantulan kecil, bergiliran 60 ms | percepat lalu pantul |
| 0,45 | 0,30 | Huruf K (hijau tua) | skala 1,3 ke 1, putar -6 derajat ke 0, opacity 0 ke 1 (stempel) | ease-out cepat |
| 0,75 | 0,35 | Jeda | logo utuh ditahan | - |
| 1,00 | 0,40 | Kartu | skala 1 ke 0,8, opacity 1 ke 0 | ease-in |
| 1,00 | 0,40 | Warna K | hijau tua ke kuning #FFD84D (silang pudar) | linear |
| 1,00 | 0,30 | Cincin | naik 26 px, opacity 1 ke 0 | ease-in |
| 1,25 | 0,45 | K | dari ukuran panggung (skala 2,4) mengecil ke ukuran kata dan bergeser kiri | sama seperti sekarang (`kPlace`) |
| 1,45 | 0,46 per huruf | A, W, A, L | tumbuh dari garis dasar, memanjang lalu menekan, jeda antarhuruf 60 ms | sama seperti sekarang (`letter`) |
| 1,95 | 0,30 | Kata KAWAL | skala 1 ke 1,12 ke 1,06 (detak), kuning tetap | pegas |
| 2,30 | - | Tahan | kata ditahan sebentar | - |
| 2,35 | 0,55 | Halaman hijau | geser ke atas 100% tinggi layar, tepi bawah melengkung (radius ±44 satuan) | ease-in-out kuat |
| 2,35 | 0,45 | Kata | ikut naik 40%, skala 1,06 ke 1,4, opacity 1 ke 0 | ease-in |
| 2,45 | 0,45 | Beranda | geser naik 24 px ke 0, opacity 0,6 ke 1 | ease-out |
| 2,90 | - | Selesai | splash dilepas | - |
Hemat gerak (HP ringan atau reduce motion): langsung tampilan kata KAWAL (detik 2,0) lalu pudar ke Beranda 0,25 detik.

## Yang perlu diubah di kode (saat diminta mengimplementasikan)
- `src/domain/splashDaily.ts`: ganti keyframe `stem`, `arms`, `dotDrop`, `dot`, `pings`, `darkHole`, `inkFill`, `holes` dengan keyframe kartu, cincin, stempel K, silang warna, detak, dan angkat halaman. `kPlace` dan `letter` dipertahankan.
- `src/screens/splash/components/SplashKMark.tsx`: simbol baru (kartu, dua cincin, huruf K vektor) menggantikan K penggaris.
- `SplashDaily.tsx`, `SplashCover.tsx`: lapisan angkat halaman menggantikan tiga lapisan riak.
- Logo vektor diambil dari master Figma `Logo E master (kalender)`; warna latar splash mengikuti token (hijau tua), bukan hitam/krem seperti sekarang.
- Cerita pertama kali buka (`splashStory.ts`, papan E) belum dibahas; perlu keputusan sendiri.

## Keputusan pemilik (2026-12-20)
- **Latar splash: hijau tua #264236** (disetujui; pemilik mengganti branding ke warna hijau).

## Splash pertama kali buka (usulan; frame Figma `Storyboard splash pertama kali` `22:5130`, x20400 y600)
Menggantikan cerita lama (deadline menumpuk, jadwal bentrok, penggaris jadi K; `splashStory.ts`, ±8,3 detik). Permintaan pemilik: dari kalender bertanggal, mengecil jadi logo KAWAL (kalender), lalu jadi tulisan KAWAL; keluarnya terserah.
| Detik | Adegan | Gerak |
|---|---|---|
| 0,20 | Kalender muncul | kartu kalender Desember 2026 penuh tanggal di tengah, krem di atas hijau tua, tanggal 20 disorot kuning (selaras tanggal contoh di desain) |
| 0,90 | Tanggal menyingkir | tanggal lain memudar bergelombang menjauhi angka 20 |
| 1,40 | Mengecil jadi logo | kartu mengecil ke ukuran logo dan menguning, angka 20 berubah jadi huruf K hijau, dua cincin jatuh dan klik |
| 2,00 | Logo utuh | logo K kalender ditahan, berdetak sekali |
| 2,70 | Jadi huruf lalu kata | sama seperti splash harian: kartu pudar, K kuning geser kiri, A W A L tumbuh kenyal |
| 3,50 | Kata + tagline | KAWAL membesar sedikit; tagline "Kawal studimu, tuntas tepat waktu." muncul kata per kata |
| 4,30 | Keluar (pilihan saya) | kotak-kotak tanggal krem tumbuh bergelombang dari pojok kanan bawah menutup layar (gema kalender dari awal cerita) |
| 4,80 | Selesai | layar krem penuh, lalu layar tujuan (pilih jenjang/onboarding) muncul |
Total sekitar 4,8 detik (lebih pendek dari cerita lama; harian tetap ±2,9). Hemat gerak: tampilkan kata KAWAL + tagline lalu pudar ke layar tujuan.
Perubahan kode nanti: `splashStory.ts` dan komponen `SplashStory.tsx`, `StoryEmblem.tsx` ditulis ulang; adegan kalender perlu data tanggal Desember 2026 contoh (jangan ambil dari tanggal sungguhan agar tetap sama tiap pembukaan, atau pakai bulan berjalan: TANYA pemilik).

## Pertanyaan untuk pemilik
1. (selesai) Latar hijau tua.
- Kalender di awal memakai bulan berjalan (sesuai hari pengguna) atau selalu Desember 2026?
- Keluar dengan kotak tanggal krem menutup layar: cocok?
2. Detak (membesar 12%) cukup, atau mau lebih besar sampai memenuhi layar?
3. Keluar dengan halaman terangkat: cocok, atau mau gaya lain (mis. kata mengecil masuk ke ikon)?
4. Lanjut ke splash cerita pertama kali buka?
