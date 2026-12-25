# Acuan Beranda (tahap 1.1)

File Figma "New KAWAL", dibaca lewat FigCraft.

| Frame | Id |
|---|---|
| Beranda (hijau muda) | 11:52 |
| Beranda (profil) | 15:564 |
| Beranda (tidak ada kelas) | 34:2336 |
| Beranda (pengingat terlewat) | 34:2386 |
| Beranda (ada pembaruan) | 20:2985 |
| Kartu keadaan kosong (dari tutorial) | 23:9079 |

Belum dibuat karena datanya belum ada:

- Nama panggilan di sapaan, inisial di avatar, dan kartu profil: tahap 4.2. Sementara avatar berikon orang dan membuka Pengaturan.
- Kartu "Pengingat terlewat" (34:2536): app belum mencatat pengingat yang gagal berbunyi.

## Sambutan baru (2026-12-24, keputusan pemilik; tidak ada di Figma)
Kartu hijau tua (warna layar alarm) berisi tanggal, tombol cari dan profil (avatar kuning), kalimat 30/38 dengan bagian sorot kuning, dan paling banyak dua label ringkas. Menggantikan sambutan 11:52.
Kalimat bergantung keadaan (belum ada matkul, terlambat, tenggat hari ini, ada tugas, masih ada kelas, beres) dan berupa gabungan keterangan + ajakan yang berganti tiap 3 menit dengan pudar (`src/domain/homeGreeting.ts`, `home.hello` di kamus).
Baris atas (2026-12-25, keputusan pemilik): sapaan menurut jam dengan nama ("Selamat malam, Abdul"; 00.00-04.00 "Masih terjaga, Abdul?"), tanggal di bawahnya.
## Bingkai foto (2026-12-25, keputusan pemilik; tidak ada di Figma)
Sepuluh cincin (Emas bawaan, Perak, Senja, Laut, Daun, Aurora, Sakura, Malam, Pita, Manik) atau tanpa, semuanya langsung terbuka, dan 16 bentuk di sekeliling avatar. Dipilih dari kartu profil, tombol Bingkai. Syaratnya di `src/domain/avatarFrame.ts`, gambarnya di `src/theme/frameArt.ts`.
- Gaya gambar: cincin ikut jadi bagian gambar, ada lapisan di belakang dan di depan foto, tiap warna punya sisi terang dan gelap. Bentuk yang cincinnya sudah jadi gambar tidak memakai pilihan warna cincin.
- Toga khusus lulus kuliah (pengakuan pengguna lewat kartu Toga), selesai satu semester membuka Puncak. Yang sudah punya toga tidak kehilangan.
- Urutan di layar pilihan (keputusan pemilik): dari yang ringan ke pencapaian terbesar. Puncak kedua dari bawah, Toga paling bawah.
- Khas jenjang: Roket (SD), Pesawat kertas (SMP), Headphone (SMA), Roda gigi (SMK), Toga (kuliah). Yang khas jenjang lain disembunyikan kecuali sudah terbuka.
- Nyala dan Rasi memakai jumlah hari yang tidak harus berurutan, supaya libur tidak menghanguskan hitungan. Fajar dihitung pukul 04.00-08.00 supaya begadang tidak dihargai.
- Bingkai yang baru terbuka dirayakan dengan dialog di Beranda (`FrameRewardDialog`), bukan toast.

## Kartu geser (2026-12-24, keputusan pemilik; tidak ada di Figma)
Menggantikan kartu hijau tua "Kelas berikutnya". Paling banyak tiga kartu, dipilih menurut keadaan (`src/domain/homeCards.ts`): kelas (selalu pertama), ujian 7 hari lagi atau kurang, tugas terlambat, jadwal besok (mulai 18.00), progres tugas minggu ini (cincin), kesibukan minggu ini (grafik batang), progres semester (pengisi).
- Kartu kelas bergaya tiket: jam di sisi kuning. Sesudah kelas hari ini selesai berganti ke jadwal terdekat, sisi hijau muda berisi hari dan tanggal.
- Berganti sendiri tiap 6 detik; berhenti begitu disentuh, saat kelas berlangsung atau mulai 60 menit lagi, dan di mode kurangi gerak.
- Tanpa jadwal dan tanpa tugas: tetap kartu ajakan "Tambah Mata Kuliah".
