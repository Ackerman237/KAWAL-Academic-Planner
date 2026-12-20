# Layar kelompok 4: Backup dan Jeda istirahat (usulan)

Digambar 2026-12-20 di Figma "New KAWAL", Page 1, baris y15000 (x20400, jarak 430). Teks mengikuti `src/i18n/locales/id.ts` (blok `backup` dan `breakCfg`). Email contoh: nama@gmail.com.

| # | Layar | Id Figma | Isi |
|---|---|---|---|
| 1 | Backup 1 Terhubung (lengkap) | `26:12062` | kartu Google Drive (akun, terakhir, Cadangkan sekarang, Pulihkan dari Drive), kartu Cadangan ke berkas (.kbk), kartu Enkripsi, kartu Ruang yang dipakai |
| 2 | Backup 2 Belum terhubung | `26:12154` | tombol "+ Hubungkan Google Drive", "Belum ada cadangan", Pulihkan dinonaktifkan |
| 3 | Backup 3 Sedang mencadangkan | `26:12236` | "MENYINKRONKAN..." dengan bilah progres, kedua tombol redup |
| 4 | Backup 4 Dialog (kumpulan) | `26:12329` | berhasil unggah, gagal, pulihkan?, konfirmasi timpa, akun belum terhubung, putuskan Drive |
| 5 | Backup 5 Sheet password (buat) | `26:12393` | peringatan password tidak disimpan, Password + Konfirmasi, "Enkripsi & Simpan" |
| 6 | Backup 6 Sheet password (buka) | `26:12513` | "Buka Cadangan Terenkripsi", galat "Password salah. Coba lagi." |
| 7 | Jeda 1 Pengaturan | `26:12623` | sakelar tampilkan penanda, jam reguler, khusus Jumat, label preset + kustom |
| 8 | Jeda 2 Galat | `26:12849` | selesai lebih awal dari mulai: kolom merah + pesan |
| 9 | Jeda 3 Nonaktif | `26:13076` | hanya sakelar, lembar pendek |

Catatan:
- Kartu "Cadangan ke berkas" diberi teks bantu "Tanpa akun dan tanpa internet..." (teks baru, perlu kunci `backup.localHint`); sisanya memakai teks yang sudah ada.
- Login Google Drive belum berfungsi di app (dijeda 2026-12-17); desain tetap dibuat lengkap.
- Dialog memakai satu gaya: ikon bulat lembut, judul Poppins, tombol utama hijau, tombol bahaya merah (timpa data, putuskan akun).
- Jeda istirahat hanya mengubah penanda di linimasa Kalender; tidak mengubah jadwal.
