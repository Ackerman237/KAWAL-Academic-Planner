# Rencana: Kayo di seluruh app

Dibuat 2026-12-25 dari permintaan pemilik. **Status: usulan, belum disetujui dan belum dikerjakan.**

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
- **Kayo memeluk**: terbuka setelah 50 tugas selesai. Badannya di belakang foto dan kedua sisinya menjepit lingkaran.
Wajah pengguna harus tetap terlihat: bagian yang tertutup paling banyak seperlima bawah foto. Dicek juga di ukuran kecil Beranda.

## HP lemah dan hemat gerak
Pose diam sama di semua HP. Hati, pantulan, dan dorongan isi dimatikan bila hemat gerak aktif.

## Urutan kerja
1. Lembar contoh semua pose, dua bingkai, dan sambungan pembuka untuk dinilai pemilik.
2. Komponen `KayoPose`, lalu isi data diri, pulihkan data, dan sambungan dua sisi.
3. Tur, tips, misi, Bantuan, layar kosong.
4. Gerak elus di Tentang.
5. Dua bingkai.
Tiap tahap diuji di HP dan di-commit sendiri.
