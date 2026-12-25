# Layar onboarding dan "Lengkapi data diri" (usulan tampilan)

Dibuat 2026-12-20. Mengikuti rencana `onboarding-rencana.md`. Keputusan pemilik terbaru: **hanya nama panggilan yang wajib** (agar sapaan jalan). Nama lengkap TIDAK ditanya di onboarding; diisi nanti lewat "Lengkapi data diri" dari profil.

## Onboarding (9 layar, Figma baris y4000, x20400 dan seterusnya, jarak 430)
Gaya: latar krem, batang kemajuan 8 segmen, teks "Langkah n dari 8", judul Poppins SemiBold 28, kartu pilihan berbingkai (terpilih = latar primary-soft + bingkai primary), tombol utama pil hijau tua. Tombol Lewati (teks muted di kanan atas) hanya di langkah opsional; langkah wajib tanpa Lewati dan tombol Lanjut mati (abu) sampai terisi.
| Layar | Id Figma | Status |
|---|---|---|
| 1 Kamu siapa? (kartu Pelajar / Mahasiswa) | 22:6317 | Wajib, tanpa Lewati |
| 2a Kelas (pelajar: jenjang SD/SMP/SMA/SMK lalu kelas) | 22:6349 | Wajib |
| 2b Semester (mahasiswa: 1-14) | 22:6383 | Wajib |
| 3 Nama panggilan (keadaan kosong, tombol Lanjut mati, pratinjau sapaan) | 22:6430 | Wajib, tanpa Lewati |
| 4 Kampus, jurusan, NIM | 22:6458 | Opsional (Lewati) |
| 5 Periode semester ini (usulan otomatis) | 22:6498 | Opsional (Lewati) |
| 6 Foto profil (tanpa foto = inisial) | 22:6528 | Opsional (Lewati) |
| 7 Pengingat (notifikasi dan alarm layar penuh) | 22:6556 | Opsional ("Nanti saja") |
| 8 Siap, Fifi! (ringkasan, tombol Mulai) | 22:6590 | Wajib (Mulai) |
Pelajar dan mahasiswa berbeda hanya di langkah 2 dan teks langkah 4 ("Di mana kamu kuliah?" vs sekolah); layar 4 digambar versi mahasiswa. Layar pelajar lengkap (langkah 4 sekolah, NIS) dibuat saat implementasi dengan pola sama. Sapaan di layar 3 dan 8 memakai nama contoh "Fifi".

## Lengkapi data diri (4 layar, Figma baris y5000)
Dari kartu profil di Beranda (ketuk avatar): ada banner "Lengkapi data diri · 2 dari 7 terisi" dengan batang kemajuan, titik merah (token danger usulan), dan panah; banner ini hilang setelah semua data terisi.
| Layar | Id Figma | Isi |
|---|---|---|
| Profil 1 Popup (lengkapi data diri) | 22:6621 | kartu profil menampilkan nama panggilan dan "Mahasiswa · Semester 5" (belum ada NIM/prodi), banner di atas menu |
| Profil 2 Lengkapi data diri | 22:6742 | kartu kemajuan "2 dari 7 data terisi" dan tujuh baris: Nama panggilan (centang), Jenjang dan semester (centang), Nama lengkap, Kampus, Jurusan atau prodi, NIM, Foto profil; tiap yang belum terisi punya tombol kuning "Isi" |
| Profil 3 Isi nama lengkap | 22:6822 | kolom nama lengkap (2-60 karakter), tombol Simpan; mengisi ini tidak mengubah sapaan (tetap nama panggilan) |
| Profil 4 Data lengkap | 22:6838 | keadaan semua terisi: kartu kemajuan hijau tua "Semua data terisi" |
Layar isi untuk kampus, prodi, NIM, foto memakai pola layar 3 (satu kolom, Simpan); tidak digambar satu per satu. Jenjang dan semester diubah dari Pengaturan (ada peringatan istilah berubah).

## Mengubah data diri setelah semuanya terisi (pertanyaan pemilik)
Jawaban: bagian "Lengkapi data diri" adalah satu layar yang sama dengan "Data diri"; hanya judul, kartu kemajuan, dan isi baris yang berubah menurut keadaan.
- **Pintu masuk**: selama ada data kosong, kartu profil menampilkan banner "Lengkapi data diri · n dari 7 terisi" (titik merah). Begitu semua terisi, banner hilang dan diganti baris tetap **"Data diri"** (ikon orang) di paling atas menu profil, selalu bisa dibuka (Profil 5, Figma `23:6958`).
- **Layar Data diri** (Profil 4, `23:6880`): judul "Data diri", chip kecil "Semua data terisi", tujuh baris dengan nilai sekarang dan tanda panah; tidak ada tombol "Isi" karena semua sudah ada. Ketuk baris mana pun untuk mengubahnya.
- **Ubah satu data**: ketuk baris, masuk layar satu kolom dengan nilai sekarang dan tombol Simpan (pola sama dengan "Isi nama lengkap"). **Nama panggilan** (Profil 6, `23:7077`) tidak boleh dikosongkan (Simpan mati bila kosong; pratinjau sapaan ikut berubah). Data lain boleh dikosongkan (kembali jadi "Belum diisi" dan banner muncul lagi).
- **Ganti jenjang** (Pelajar/Mahasiswa): menampilkan dialog peringatan (Profil 7, `23:7095`): istilah akan berubah (Mata kuliah jadi Pelajaran, Semester jadi Tahun ajaran), jadwal dan tugas tidak dihapus; tombol "Ganti jenjang" dan "Batal". Pemilih jenjang dan kelas/semester memakai tata letak yang sama dengan layar onboarding 1 dan 2.
- **Foto**: ketuk baris Foto membuka pilihan "Pilih dari galeri", "Ambil foto", "Hapus foto (pakai inisial)" (lembar bawah; belum digambar, pola lembar yang sudah ada).
- Semester berjalan tetap diatur di layar Semester (Pengaturan), bukan di Data diri; baris "Jenjang dan semester" hanya mengubah nomor semester profil.

## Naik kelas, naik semester, dan pindah jenjang (pertanyaan pemilik; baris Figma y6000, x20400, jarak 430)
Sebelumnya hanya ada dialog "Ganti jenjang". Sekarang ada alur lengkap. Prinsip: **data lama tidak pernah hilang sendiri**; ada tiga niat berbeda yang dipisahkan: naik (lanjut periode), pindah jenjang (misal SMA ke kuliah), dan perbaiki pilihan (salah isi).
- **Pintu masuk**: Data diri, ketuk baris "Jenjang dan semester", membuka layar **Jenjang belajar** (Jenjang 1, `23:7184`). Juga ada pengingat otomatis di Beranda saat periode selesai (Jenjang 5).
- **Jenjang 1 Jenjang belajar**: kartu "Kamu sekarang: Pelajar · SMA Kelas 12" dan tiga aksi: **Lulus, lanjut kuliah** (disarankan bila kelas terakhir; untuk kelas lain tempat ini menjadi "Naik ke Kelas berikutnya"), **Pindah jenjang lain** (mis. pindah ke SMK), **Perbaiki pilihan** (ubah tanpa memulai periode baru).
- **Jenjang 2 Pindah ke mana?** (`23:7220`): pilih Mahasiswa, SMA/SMK, SMP, atau SD. Lalu pilih semester atau kelas baru (memakai tata letak onboarding 2a/2b; bawaan Semester 1).
- **Jenjang 3 Data lama** (`23:7262`): pilihan **Simpan di Riwayat (disarankan)** atau **Hapus data lama** (permanen, ada konfirmasi tambahan); info periode baru dimulai otomatis. Tombol "Pindah ke Kuliah".
- **Jenjang 4 Dialog konfirmasi** (`23:7294`): menjelaskan istilah berubah (Pelajaran jadi Mata kuliah, Kelas jadi Semester, Guru jadi Dosen) dan data SMA disimpan di Riwayat; "Ya, pindah" atau "Batal".
- **Jenjang 5 Naik semester** (`23:7334`): lembar di atas Beranda saat tanggal selesai periode lewat: "Semester 5 sudah selesai. Naik ke Semester 6?" (data semester lama ke Riwayat, semester baru jadi aktif); "Nanti saja" menunda (muncul lagi besok, maksimal sekali sehari); tautan ke Pengaturan jenjang.
- **Jenjang 6 Riwayat** (`23:7398`): daftar periode lama (mis. SMA Kelas 12, 11, 10) dengan jumlah pelajaran dan tugas, hanya bisa dilihat; dibuka dari layar Semester dan Data diri.
- **Perbaiki pilihan** memakai layar onboarding 1 dan 2 (tanpa periode baru, tanpa arsip) dengan peringatan istilah berubah (dialog Profil 7).
- Belum digambar: layar pilih kelas/semester baru (memakai tata letak onboarding), isi satu periode di Riwayat (memakai tata letak layar Semester/Kalender versi baca saja), dan konfirmasi tambahan "Hapus permanen".
- Catatan data: periode lama diberi tanda `archived`, tidak ikut Beranda, Kalender, Tugas aktif; jadwal berulang dihentikan; pengingat lama dibatalkan; backup tetap menyertakan riwayat.

## Catatan implementasi (belum dikerjakan)
- Model profil dan `profileRepo` di `src/domain/` dan `src/data/repositories/`; kolom `fullName`, `institution`, `major`, `idNumber`, `photoUri` boleh kosong; `nickname` wajib.
- Jumlah data untuk kemajuan: 7 (nama panggilan, jenjang+semester, nama lengkap, kampus, prodi, NIM, foto). Untuk pelajar, prodi diganti kelas/jurusan SMK (disesuaikan saat implementasi).
- Titik merah pada avatar/profil muncul bila ada data belum terisi (sama gaya dengan titik pembaruan); keputusan pemilik soal ini belum ada, usulan saja.
