# Audit posisi, ruang kosong, dan fitur pindah pertemuan (usulan)

Dibuat 2026-12-20, menanggapi koreksi pemilik atas kelompok 1 sampai 3.

## 1. Aturan posisi pil dan chip (berlaku semua layar)
- Satu baris pil selalu terisi penuh selebar area isi (20 sampai 370 px): lebar tiap pil bertambah rata, jarak antar pil 8 px, tinggi 36-40 px. Baris terakhir yang hanya memuat satu pil boleh tetap selebar teks.
- Pilihan yang jumlahnya tetap dan sedikit memakai segmen sama lebar (mis. Ujian/Praktikum, Ruang/Online, jadwal praktikum); deret hari 7 pil sama lebar (satu baris); SKS 1-6 sama lebar (satu baris); kategori dan filter boleh membungkus ke beberapa baris dengan lebar disebar.
- Jarak vertikal antar bagian seragam: label ke kolom 22 px, kolom ke label berikut 18 px; tidak ada celah kosong akibat baris pil yang batal.
- Diterapkan pada: Buat 1-8 (kelompok 3), Filter tugas, lembar Pengingat, dan layar Sesi baru. Celah 48 px sisa deret hari pada Buat 2 dan Buat 7 sudah dirapatkan.

## 2. Hasil pemeriksaan kelompok 1 sampai 3
- Kelompok 1 (Alarm): posisi pas; keadaan Notifikasi dibiarkan lega di bawah karena layar pengaturan memang berakhir di situ (tidak ada isi yang berguna untuk ditambah).
- Kelompok 2 (Tugas): detail tugas dan filter pas setelah chip disebar penuh; **Arsip tugas selesai** terlalu kosong di bawah (40 persen layar), diisi kartu "Begini cara kerjanya" (Selesai, 7 hari, Pindah ke Riwayat); **Pencarian tidak ditemukan** terlalu condong ke atas, kartu dipindah ke tengah optik dan ditambah chip "Coba cari lewat" (Mata kuliah, Nama tugas, Ruangan, Dosen).
- Kelompok 3 (Pembuatan): semua deret pil dirapikan (SKS, hari, kategori, Kustom); tombol Simpan sebaiknya tetap di dasar layar (sticky) saat form panjang digulir (catatan implementasi).

## 3. Konsep ruang kosong
1. **Biarkan kosong** bila itu akhir alami layar daftar atau pengaturan (Notifikasi, Pengaturan), atau keadaan kosong yang memang ingin tenang.
2. **Isi hanya dengan isi yang berguna dan kontekstual** (penjelasan, contoh, saran), bukan hiasan. Contoh: Arsip memperoleh diagram cara kerja; Pencarian kosong memperoleh saran.
3. **Keadaan kosong** berada di tengah optik (sekitar 40 persen dari atas), bukan menempel ke atas; satu ikon, satu judul, satu kalimat, dan satu aksi.
4. **Aksi utama** form dan lembar menempel di dasar (sticky), konten menggulir di atasnya.
5. **Lembar bawah** setinggi isi (maksimal sekitar 90 persen layar); tidak ada ruang kosong di dalam lembar.

## 4. Fitur yang belum masuk desain: memindahkan pertemuan
Di app sekarang sudah ada (data `EventException` bertipe `MOVED` dengan `newDate`, `newStartMin`, `newEndMin`, `newRoom`, `note`; modal "Pengaturan Jadwal Sesi" dengan alasan batal dan catatan). Desain sebelumnya (detail jadwal Kalender) hanya punya "Batalkan hari ini", jadi belum mencakup ini. Digambar di Figma (baris y14000, x20400, jarak 430):
| Layar | Id Figma | Isi |
|---|---|---|
| Sesi 1 Pengaturan jadwal sesi | `26:11503` | kartu sesi akademik; tombol **Pindahkan pertemuan ini**; bagian **Tandai Sesi Dibatalkan** dengan empat alasan (Dosen berhalangan hadir, Kelas pengganti menyusul, Hari libur / tanggal merah, Diganti tugas mandiri), catatan tambahan, tombol batal merah, "Lihat Mata Kuliah" |
| Sesi 2 Pindahkan pertemuan | `26:11719` | tanggal baru, waktu baru, Lokasi Ruang atau **Online** (platform atau tautan), catatan (mis. "Kelas online karena dosen dinas luar..."), Simpan Pemindahan, "Kembalikan ke jadwal semula" |
| Sesi 3 Kartu pertemuan (keadaan) | `26:11770` | normal, DIPINDAH (waktu dan ruang baru, "Semula ..."), ONLINE + DIPINDAH (dengan catatan), DIBATALKAN (judul dicoret, alasan, catatan), PENGGANTI |
| Sesi 4 Sesi sudah dipindahkan | `26:11809` | kartu sesi dengan chip tujuan pindah, catatan, "Ubah Pemindahan" dan "Kembalikan ke Jadwal Semula" |
Perilaku: pemindahan hanya berlaku untuk satu pertemuan (jadwal rutin tidak berubah); slot asli disembunyikan dan slot baru muncul di Kalender, Beranda ("Kelas berikutnya"), dan pengingat dijadwalkan ulang ke waktu baru; "Online" disimpan sebagai `newRoom` ("Online · Zoom") dan tautan atau catatan disimpan di `note` (tidak perlu kolom data baru); jika tanggal baru bentrok dengan jadwal lain, muncul peringatan bentrok yang sama (tidak memblokir); sesi yang sudah lewat tidak dapat dipindah (pesan: "Sesi ini telah berlalu dan tidak dapat diubah status pembatalannya."); batalkan dan pindahkan saling meniadakan; "Kembalikan" menghapus pengecualian. Layar Detail jadwal lama (`Kalender (detail jadwal)` dan `Kalender (hapus jadwal)`) tetap untuk mengubah atau menghapus jadwal rutin; "Batalkan hari ini" diganti oleh Sesi 1.
Untuk pelajar: alasan batal memakai "Guru berhalangan hadir"; istilah lain mengikuti jenjang.
