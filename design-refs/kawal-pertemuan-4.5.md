# Pertemuan per mata kuliah (tahap 4.5)

Sumber: Figma "New KAWAL", frame `Pertemuan 6` sampai `11` (`40:1176`, `41:1279`, `41:1316`, `41:1573` sampai `41:1694`, `41:1780`), kartu Kalender `41:1350`. Disetujui pemilik 2026-12-24. Angka pasti ada di `KAWAL_MEETING` (`src/theme/tokens.ts`). Frame 12-15 (kehadiran) tidak termasuk.

## Keputusan pemilik
- Nomor otomatis dari jadwal mingguan: yang dibatalkan tidak dihitung, yang dipindah tetap nomornya, kuliah dan praktikum dihitung terpisah.
- Cadangan memuat catatan dan tautan, tidak memuat file; sesudah dipulihkan daftar file kosong.
- Lembar "Tambah ke pertemuan" diawali pilihan Catatan.
- Hapus file dan tautan selalu dikonfirmasi.
- Ikon tautan memakai ikon umum sampai ada SVG resmi.
- Teks saat file disalin: "Mengupload · 60%" (di frame "Menyimpan ke HP · 60%").

## Belum digambar, mengikuti gaya yang ada
- Form "Tambah/Ubah pertemuan" (judul dan tanggal). Tanggal pertemuan dari jadwal tidak bisa diubah di sini.
- Tombol "Hapus pertemuan", hanya untuk pertemuan yang ditambah sendiri.
- Menu file (titik tiga) dan menu tautan (tekan lama).
- Pesan gagal karena aplikasi tertutup saat menyalin; baris praktikum ditulis "Praktikum 5".
- Baris "Dari pertemuan" di form tugas baru dan "Ubah tugas" (disetujui pemilik 2026-12-24): awalnya "Tidak ada", tidak otomatis; pertemuan terakhir di atas, yang akan datang di bawah. Pertemuan yang belakangan batal tetap tampil di tugas yang sudah memakainya.
- Tugas jatuh tempo di Kalender tetap di linimasa, tidak dibuat seksi terpisah seperti di `41:1350`.

## Perilaku file
- Disalin ke folder aplikasi `meetings/`; file asli tidak disentuh. Salinan dihapus bersama file, pertemuan, atau mata kuliahnya.
- `copyAsync` dan `getInfoAsync` antre di utas yang sama, jadi kemajuan dibaca lewat modul native `FileSystemNext`.
- Di atas 2 GB pemilih file Android memberi ukuran negatif: dianggap tidak diketahui, persen tidak ditampilkan.
- "Coba lagi" sesudah aplikasi ditutup bisa gagal karena izin baca file asli sudah habis; pilih ulang filenya.
