# Splash harian: animasi baru (konsep tetap, usulan)

Dibuat 2026-12-20. Konsep sama dengan sekarang (`src/domain/splashDaily.ts`):
**logo > menjadi huruf K > menjadi kata KAWAL > membesar > keluar menyingkap Beranda.**
Yang diganti: cara logo muncul, animasi masuk, animasi keluar. Logo memakai K kalender (lihat `logo-brief-kawal.md`).
Storyboard visual: frame Figma `Storyboard splash harian` `22:5072` (x20400). Semua angka di bawah adalah USULAN, belum disetujui.

## YANG BERLAKU SEKARANG (2026-12-25, disetujui pemilik)
Menggantikan garis waktu usulan di bawah dan versi 2026-12-24. Angka pasti ada di `src/domain/splashDaily.ts`. Total sekitar 3,6 detik (sebelumnya 4,0).
Prinsipnya: tiap gerak punya sebab. Jatuh selalu makin cepat, dan yang kena hentakan ikut bergerak.
1. Kartu logo jatuh miring dengan garis laju di belakangnya. Sudut kiri kena lantai dulu (debu terpental dari situ, gantungan terlonjak), memantul rendah ke sudut kanan, bergoyang, lalu diam.
2. Kartu jongkok lalu melompat setengah putaran seperti koin. Tepat menyamping ia tinggal garis setinggi huruf K, dan sisi baliknya membuka sebagai huruf K. Kartu TIDAK menciut masuk ke huruf K (ditolak pemilik).
3. Hentakan K memunculkan A, W, A, L bergiliran.
4. Huruf melompat keluar satu per satu, halaman hijau terangkat dengan tepi melengkung, lalu berhenti tepat sebesar kepala Beranda (mulai 2,3). Bilah status ikut berganti warna.
5. Isi sapaan jatuh: label, kalimat, lalu tanggal dan tombol. Berhenti tepat di tempatnya dan memantul kecil ke atas, tidak pernah turun melewatinya. Tepi hijau dan isi Beranda ikut terdorong sedikit.

Cerita pembuka dan pembuka sebelum isi data diri memakai putaran kartu ke K yang sama, tetapi tokohnya Kayo; lihat `design-refs/kayo/README.md`.
Hemat gerak: sapaan langsung tampil di tempatnya.
Catatan teknis: `HeroRow` memakai View beranimasi hanya selama turun, lalu kembali ke View biasa. Saat View beranimasi dibiarkan terpasang, kartu profil (Modal) terbuka tetapi tidak terlihat. Dorongan ke isi Beranda karena itu memakai Animated bawaan (`heroPush`).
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

## Splash pertama kali buka, VERSI PALING BARU: "benang kusut jadi garis lurus" (DISETUJUI konsepnya oleh pemilik; frame Figma `Storyboard splash pertama kali (benang jadi lurus)` `22:5774`, x20400 y1200)
Pemilik minta tidak terpaku pada kalender dari awal. Dipilih ide A (hasil skill intro-stories): SATU garis kuning jadi benang merah cerita. Kalender baru muncul sebagai hasil penyelesaian.
| Detik | Adegan | Gerak (hero) |
|---|---|---|
| 0,3 | Garis kuning masuk | garis meliuk pelan dari kiri, menggambar dirinya |
| 1,3 | "Jadwal padat?" | tag jadwal (Kuis, Praktik, Tugas, Rapat...) jatuh dan menggantung di garis, garis melengkung berat |
| 2,6 | "Jadwal tertunda?" | satu tag terdorong lepas, jatuh miring; garis tersentak; bekas tag jadi garis putus |
| 3,9 | "Susah atur waktu?" | garis membelit jadi simpul, tag menumpuk miring di tengah |
| 5,1 | Menarik napas | gerak melambat; dua ujung garis mulai ditarik, simpul mengencang (teks: "Mulai dari membagi waktu.") |
| 6,1 | Ditarik lurus | garis lurus, tag berurutan rapi dengan jam 07.30, 10.00, 13.00, 19.00 (teks: "Lalu atur rencananya.") |
| 7,4 | Melipat jadi kartu | garis lurus melipat jadi tepi kartu kalender, tag masuk jadi kotak di dalamnya, cincin muncul |
| 8,4 | Jadi logo | kartu menguning, angka hari ini jadi huruf K hijau, cincin jatuh |
| 9,4 | Huruf K lalu kata | kartu pudar, K kuning geser kiri, A W A L tumbuh kenyal (sama seperti splash harian) |
| 10,4 | Kata + tagline, keluar | KAWAL membesar sedikit, tagline muncul; keluar: garis kuning menyapu dari kiri dan layar krem terbuka |
Total sekitar 11,5 detik. Aturan intro-stories yang ikut: batang kemajuan per adegan di atas, tombol "Lewati" selalu terlihat, ketuk kanan/kiri untuk maju/mundur, tahan untuk jeda, hemat gerak = kartu diam dengan tombol Lanjut, tampil sekali (flag tersimpan) dan bisa diputar ulang dari Pengaturan/Tentang. **DISETUJUI pemilik: adegan terakhir berhenti pada tombol "Mulai" (kuning, teks hijau tua) menuju pilih jenjang; cerita tidak hilang sendiri.** Di bawah tombol ada tautan kecil "Lewati" (opacity 60%). Digambar sebagai panel 10 (kata, tagline, tombol) dan panel 11 (ketuk Mulai: garis kuning menyapu dari kiri, layar krem terbuka). Total sekitar 11,9 detik sampai tombol muncul; sesudahnya menunggu ketukan. Tag jadwal hanya hiasan, bukan data pengguna. Mulus karena satu garis yang sama berubah bentuk tanpa ganti layar. Kalender bulan berjalan (keputusan sebelumnya) dipakai saat garis melipat jadi kartu.

Catatan 2026-12-24: gerak dan bentuknya sudah dikembangkan lagi atas masukan pemilik; lihat `design-refs/kawal-splash-cerita.md` (itu yang berlaku).

## Versi kalender di awal (DIGANTIKAN; frame `22:5302` diberi nama "versi kalender"; masalah ke solusi ke KAWAL; frame Figma `Storyboard splash pertama kali (masalah ke solusi)` `22:5302`, x20400 y600)
Permintaan pemilik: jangan sekadar kalender. Mulai dari MASALAH (jadwal padat, jadwal tertunda, susah atur waktu), lalu CARA MENYELESAIKAN (bagi waktu, atur rencana), baru KAWAL diperkenalkan. Transisi harus mulus, tidak terasa ganti cerita drastis. Kalender memakai BULAN BERJALAN (DISETUJUI; storyboard memakai Desember 2026 sebagai contoh).
Prinsip mulus: (1) satu kartu kalender bulan ini hadir sepanjang cerita dan berubah bentuk, tidak pernah diganti layar; (2) teks atas berganti lewat silang pudar sambil bergeser 8 px (lama naik memudar, baru naik masuk), tumpang tindih 0,3 detik; (3) setiap adegan mulai 0,4 detik SEBELUM adegan sebelumnya selesai; (4) warna kotak kegiatan bergeser pelan dari kuning/merah muda (resah) ke hijau (tenang), tidak berganti mendadak; (5) kecepatan melambat sebelum titik balik (detik 5,0) supaya terasa seperti menarik napas.
| Detik | Adegan | Gerak |
|---|---|---|
| 0,3 | Kalender bulan berjalan | kartu muncul tenang (pudar dan membesar 4%), nama bulan dan tanggal terbaca |
| 1,4 | "Jadwal padat?" | kotak kegiatan berwarna-warni jatuh pelan dan menumpuk di beberapa tanggal |
| 2,7 | "Jadwal tertunda?" | sebagian kotak bergeser mundur ke hari berikutnya, bekasnya tersisa garis putus |
| 4,0 | "Susah atur waktu?" | kotak makin banyak, miring, tanggal meredup; ketegangan memuncak lalu semua melambat dan berhenti |
| 5,3 | Membagi waktu (teks: "Mulai dari membagi waktu.") | kotak menyebar pelan, mencari jalur per hari |
| 6,5 | Mengatur rencana (teks: "Lalu atur rencananya.") | kotak rapi seragam hijau, centang kuning kecil muncul, tanggal hari ini disorot kuning |
| 7,6 | Mengecil jadi logo | kartu yang sama mengecil dan menguning, angka hari ini jadi huruf K hijau, cincin jatuh; teks memudar |
| 8,6 | Huruf K lalu kata | kartu pudar, K kuning geser kiri, A W A L tumbuh kenyal (sama seperti splash harian) |
| 9,6 | Kata + tagline | KAWAL membesar sedikit, tagline "Kawal studimu, tuntas tepat waktu." muncul kata per kata |
| 10,6 | Keluar | kotak tanggal krem menutup layar dari pojok kanan bawah, lalu layar tujuan (pilih jenjang) |
Total sekitar 11 detik. Karena panjang, perlu cara lewati (ketuk layar = lompat ke kata KAWAL). Hemat gerak: tampilkan hanya kalender yang rapi lalu logo dan kata, tanpa gerak jatuh. Kopi teks masalah (usulan, ubah bila perlu): "Jadwal padat?", "Jadwal tertunda?", "Susah atur waktu?", "Mulai dari membagi waktu.", "Lalu atur rencananya."
Perubahan kode nanti: `splashStory.ts`, `SplashStory.tsx`, `StoryEmblem.tsx` ditulis ulang; kartu kalender bulan berjalan butuh data tanggal dari perangkat; kotak kegiatan hanya hiasan (bukan data pengguna).

## Splash pertama kali buka, versi sebelumnya (DIGANTIKAN oleh versi di atas; frame lama dihapus)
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
