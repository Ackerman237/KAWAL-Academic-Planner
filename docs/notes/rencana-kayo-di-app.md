# Rencana: Kayo di seluruh app

Dibuat 2026-12-25 dari permintaan pemilik. **Status: disetujui 2026-12-25, dipasang bertahap menurut urutan kerja.**

## Permintaan pemilik
- Kayo hadir di tutorial, misi, informasi, isi data diri, dan pilihan pulihkan data. Gambar diam cukup, ekspresi dan bendanya berganti sesuai langkah.
- Di Tentang KAWAL, geraknya lebih dari satu: digosok kiri kanan seperti dielus, diketuk melompat.
- Bingkai foto Kayo sebagai hadiah misi, boleh menimpa sebagian foto.
- Pembuka dan layar isian boleh saling menyesuaikan, tidak hanya logonya yang menyesuaikan.
- Tanpa menambah library, ukuran app dijaga, HP lemah boleh dipangkas.

## Dasar
Satu komponen `KayoPose` (SVG dari bentuk logo yang sudah ada) dengan dua pilihan: ekspresi dan benda. Tidak memakai PNG: tajam di semua ukuran, ringan, dan bisa dipakai ulang.
- Ekspresi: biasa, senang, semangat, berpikir, kaget, mengantuk, bangga.
- Kayo tidak punya tangan, jadi bendanya dipakai, ditaruh di samping, atau disandarkan.

## 1. Pembuka menyambung ke isi data diri (dua sisi)
Sekarang kata KAWAL mengecil jadi judul 104 titik, dan layar isian hanya muncul.
- Halaman hijau tidak naik sampai habis. Ia berhenti sebagai kepala hijau di langkah 1, seperti kepala Beranda.
- Kata KAWAL cukup naik dan mengecil sedikit, lalu menetap di kepala itu.
- Tepi hijau yang berhenti mendorong isi layar: kartu pilihan terpental kecil, lalu Kayo muncul dari balik tepi hijau.
- Saat "Lanjut" ditekan, kepala hijau menciut jadi judul kecil yang sekarang, supaya langkah berikutnya lega.

- Tiap pindah langkah, Kayo sembunyi lalu muncul dengan benda baru; tiap pilihan membuatnya melompat senang. Lihat bagian 1 di `design-refs/kayo/contoh-pose.html` (dipoles 2026-12-25 atas permintaan pemilik).
- Di tur, mata Kayo melihat ke arah yang disorot. Benda punya sisi bawah lebih gelap dan bayangan di badan Kayo; topi hanya menutup gantungan kanan.

## 2. Kayo di tiap layar
| Tempat | Ekspresi dan benda |
|---|---|
| 1 Kamu siapa? | senang; topi sekolah atau toga sesuai kartu yang dipilih |
| 2 Jenjang dan kelas / semester | berpikir; tumpukan buku |
| 3 Nama panggilan | semangat; balon "Hai, ...!" ikut terisi nama yang diketik |
| 4 Sekolah / kampus | biasa; gedung kecil |
| 5 Periode | berpikir; lembar kalender |
| 6 Foto | senang; kamera |
| 7 Pengingat | kaget; lonceng |
| 8 Selesai | bangga; bendera dan kertas warna |
| Selamat datang kembali | senang; kotak arsip, dengan pola Kayo samar di latar atas |
| Tur awal (6 langkah) | mengintip dari tepi atas gelembung; benda mengikuti langkah |
| Tips layar | kepala Kayo kecil menggantikan kotak ikon |
| Misi pertama | di samping judul; makin senang tiap langkah, bangga saat selesai |
| Bantuan | berpikir; kaca pembesar, juga saat topik tidak ditemukan |
| Layar kosong (jadwal, tugas, pertemuan) | mengantuk atau santai |

Tidak dipasang di: daftar yang sudah berisi, formulir tambah, alarm, dialog hapus, dan pesan gagal. Saat keyboard terbuka, Kayo disembunyikan supaya isian tidak terdesak.

## 3. Gerak di Tentang KAWAL
Memakai `PanResponder` dan `Animated` bawaan React Native.
- Ketuk: melompat (sudah ada). Ketuk cepat berkali-kali: pusing sebentar.
- Gosok kiri kanan: badan miring mengikuti jari, mata terpejam senang, gantungannya bergoyang. Kalau diteruskan muncul hati kecil.
- Tahan: gepeng ditekan, lalu membal saat dilepas.
- Didiamkan: mengantuk, bangun saat disentuh.
Gerakan naik turun tetap untuk menggulir layar.

**Catatan pemilik (2026-12-25), belum dikerjakan:** tulisan di Tentang KAWAL masih rata kiri, ubah jadi rata kiri kanan. Hanya untuk paragraf panjang; judul dan teks pendek tetap. Cek jarak antarkata di HP, id dan en.

## 4. Bingkai foto Kayo
Memakai sistem bingkai yang ada (lapisan belakang dan depan, dialog hadiah).
- **Kayo mengintip**: terbuka setelah tiga langkah Misi pertama selesai. Kayo muncul dari pojok kanan bawah, sedikit miring, dan menimpa sedikit foto (dipilih pemilik 2026-12-25; gambarnya `corner` di `design-refs/kayo/contoh-pose.html`). Pengguna lama yang datanya sudah memenuhi langsung mendapatkannya.
- **Kayo memeluk**: terbuka setelah 50 tugas selesai. Badannya di belakang foto, kedua lengannya melingkar di depan sambil memegang hati.
- **Kayo pembawa api**: terbuka saat Api Kayo menyala 30 hari berturut-turut. Kayo di kanan atas, lidah api makin besar ke arahnya.

Bingkai berbentuk benda (ide pemilik 2026-12-25), syaratnya masih usulan:
- **Kaca pembesar**, gagang miring ke kanan bawah: 10 tugas sah dalam 7 hari.
- **Jam weker**: 20 tugas berturut-turut selesai sebelum tenggat.
- **Kamera**: foto lampiran di 10 pertemuan berbeda.
- **Lampu ide**: catatan terisi di 20 pertemuan berbeda.

Digambar ulang 2026-12-25 supaya setara dengan bingkai Kucing dan Burung Hantu. Khusus di bingkai, Kayo boleh punya tangan kecil untuk berpegangan.
Wajah pengguna harus tetap terlihat: bagian yang tertutup paling banyak seperlima bawah foto. Dicek juga di ukuran kecil Beranda.

## 5. Runtutan (streak)
Namanya "Runtutan" ("Streak" di bahasa Inggris) sejak 2026-12-25 atas permintaan pemilik; sebelumnya "Api Kayo". Gambarnya tetap api.

**Konsep, gambar, dan bingkainya disetujui pemilik 2026-12-25; termasuk Pelindung. Pemasangan dimulai.** Contohnya di bagian 6 `design-refs/kayo/contoh-pose.html`.

Yang sudah ada: app diam-diam menghitung hari berturut-turut dibuka (`nextStreak` di `src/domain/avatarFrame.ts`) untuk bingkai Tunas 3, Kucing 7, Burung Hantu 14 hari. Hitungan itu dilanjutkan jadi Api Kayo, bukan dibuat hitungan kedua.

Api hari ini menyala bila salah satu terjadi (masukan pemilik 2026-12-25):
- menyelesaikan satu tugas; atau
- memakai app 2 menit. Dijumlah dari beberapa kali buka, berhenti menghitung bila app di latar atau layar tidak disentuh 30 detik.

**Lahirnya api** (usul pemilik 2026-12-25, seperti di TikTok): hari 1 dan 2 berturut-turut baru percikan di kepala Kayo ("2 hari lagi jadi api"), tanpa aura dan tanpa warna penguat. Auranya menyala mulai hari ke-3, bersamaan dengan bingkai Tunas. Kalau putus, mulai lagi dari percikan.

Hari libur: hari tanpa kelas di jadwal dan tanpa tenggat. Tidak dibuka pun hitungan tidak putus (tetap, tidak bertambah). Dibuka lalu menekan "Cek besok", hitungan bertambah. App belum punya data tanggal merah, jadi dikenali dari jadwal; berlaku hanya bila pengguna sudah punya jadwal.

Penguat harian (ide pemilik): ukuran api dari jumlah hari, warna dari tugas sah yang beres hari itu.
| Tugas beres hari itu | Api |
|---|---|
| 1 atau 2 | jingga (biru mulai hari ke-100) |
| 3 | merah membara, sedikit lebih besar |
| 5 | ungu, lebih besar, berpetir |
Warna kembali biasa besoknya. Ukuran naik di hari 7, 30, dan 100.

**Tugas sah**, untuk penguat dan bingkai: dibuat paling lambat sehari sebelum diselesaikan, selesai sebelum tenggat, tidak dihapus. Dibaca dari `createdAt`, `completedAt`, dan `dueAt`. Menyalakan api cukup tugas apa saja. Karena app bekerja tanpa server, kecurangan hanya bisa dipersulit, tidak bisa dicegah penuh.

**Penangkal akal-akalan** (diminta pemilik 2026-12-25). Hadiah dihitung ulang dari keadaan tugas, bukan dari angka yang hanya bertambah:
- Tugas yang dibuat berdekatan (selisih di bawah 10 menit) **dan** dicentang berdekatan dihitung sebagai satu. Mengisi banyak tugas di awal semester lalu menyelesaikannya di hari berbeda tetap dihitung penuh; mencentang malam hari beberapa tugas yang dibuat di hari berbeda juga penuh.
- Centang dibatalkan atau tugasnya dihapus di hari yang sama: warna api langsung turun. Bila syarat hari itu jadi tidak terpenuhi, api hari itu ikut padam dan hitungannya mundur satu.
- Bingkai dan bonus Pelindung baru diberikan esok harinya, dari tugas yang masih tercentang.
- Dibatalkan atau dihapus dalam 7 hari sesudahnya: Pelindung bonus ditarik. Kalau sudah terpakai, Pelindung bonus berikutnya yang dipotong; api yang sudah lewat tidak diputus.
- Lewat 7 hari semuanya tetap, supaya merapikan tugas lama tidak menghilangkan hadiah. Bingkai yang sudah terbuka tidak ditarik.
- Tidak ada tuduhan curang di layar. Tulisannya netral, misalnya "Apimu menyesuaikan tugas hari ini."
Bentuk api: aura yang menyelimuti Kayo, tiga lapis bentuk yang sama. Hanya skala, geser, dan miring yang dianimasikan supaya ringan; di HP lemah auranya diam.
Supaya tidak menekan pengguna:
- Pelindung (disetujui 2026-12-25):
  - Jatah gratis: 1 tiap Senin. Pengguna baru langsung punya 1.
  - Bonus, paling banyak 1 per minggu, dari salah satu: semua tugas yang jatuh tempo minggu itu selesai tepat waktu (minimal 2 tugas sah); atau catatan terisi di 3 pertemuan berbeda, masing-masing pada hari kelasnya.
  - Simpan paling banyak 3. Satu Pelindung menutup satu hari terlewat dan terpakai sendiri.
  - Tidak memakai lama waktu di app: bisa dipenuhi dengan membiarkan layar menyala, dan menahan orang di app tanpa guna.
  - Batas mingguan yang menjaga dari kecurangan: tugas palsu sebanyak apa pun tetap hanya memberi 1.
- Libur semester (tidak ada semester berjalan): api tidur, hitungan tidak putus.
- Pengingat malam boleh bercerita Kayo sedih atau kedinginan (permintaan pemilik 2026-12-25), tetapi tidak menyalahkan pengguna.
- Api padam: Kayo tidak sedih atau marah, rekor tetap tersimpan, bingkai yang terbuka tidak hilang.
- Pengingat paling banyak sekali sehari, sore atau malam, hanya bila api belum menyala, dan bisa dimatikan.

Dipasang 2026-12-25: aturan di `src/domain/flame.ts`, simpanan di `flameRepo.ts`, gambar di `src/theme/flameArt.ts`, lembar di `FlameSheet.tsx`, pengingat jam 19.00 di `flameReminder.ts` (hanya hari ini dan besok). Angka apinya jadi keping pertama di baris bawah kepala Beranda, karena baris atas sudah terisi pencarian dan foto.

Tampilan: angka api kecil di kepala Beranda (abu-abu sebelum menyala), dan lembar bawah berisi Kayo, tujuh hari, rekor, serta Pelindung. Lembar muncul sendiri hanya sekali sehari saat api menyala. Lembar muncul lagi saat tugas sah ke-3 dan ke-5.

Saat dipasang: pengguna lama meneruskan hitungan yang ada; hitungan, rekor, dan Pelindung ikut cadangan; pakai tanggal setempat; tes untuk hari terlewat, Pelindung, libur, dan gabung cadangan.

## HP lemah dan hemat gerak
Pose diam sama di semua HP. Hati, pantulan, dan dorongan isi dimatikan bila hemat gerak aktif.

## Urutan kerja
1. Lembar contoh semua pose, dua bingkai, dan sambungan pembuka untuk dinilai pemilik.
2. Komponen `KayoPose`, lalu isi data diri, pulihkan data, dan sambungan dua sisi.
3. Tur, tips, misi, Bantuan, layar kosong.
4. Gerak elus di Tentang.
5. Tujuh bingkai: tiga Kayo dan empat berbentuk benda.
6. Api Kayo, setelah aturannya disetujui.
Tiap tahap diuji di HP dan di-commit sendiri.
