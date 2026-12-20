# Layar kelompok 4: Backup dan Jeda istirahat (usulan)

Digambar 2026-12-20 di Figma "New KAWAL", Page 1, baris y15000 (x20400, jarak 430). Teks mengikuti `src/i18n/locales/id.ts` (blok `backup` dan `breakCfg`). Email contoh: nama@gmail.com.

| # | Layar | Id Figma | Isi |
|---|---|---|---|
| 1 | Backup 1 Terhubung (lengkap) | `26:12062` | kartu Google Drive (akun, terakhir, Cadangkan sekarang, Pulihkan dari Drive), kartu Cadangan ke berkas (.kbk), kartu Ruang yang dipakai |
| 2 | Backup 2 Belum terhubung | `26:12154` | tombol "+ Hubungkan Google Drive", "Belum ada cadangan", Pulihkan dinonaktifkan |
| 3 | Backup 3 Sedang mencadangkan | `26:12236` | "MENYINKRONKAN..." dengan bilah progres, kedua tombol redup |
| 4 | Backup 4 Dialog (kumpulan) | `26:12329` | berhasil unggah, gagal, pulihkan?, konfirmasi timpa, akun belum terhubung, putuskan Drive |
| 7 | Jeda 1 Pengaturan | `26:12623` | sakelar tampilkan penanda, jam reguler, khusus Jumat, label preset + kustom |
| 8 | Jeda 2 Galat | `26:12849` | selesai lebih awal dari mulai: kolom merah + pesan |
| 9 | Jeda 3 Nonaktif | `26:13076` | hanya sakelar, lembar pendek |

**Keputusan pemilik (2026-12-20): fitur enkripsi dan password cadangan DIHAPUS seluruhnya** (kartu "Enkripsi dengan password", sakelar, tombol Ubah, peringatan password hilang, lembar buat/buka password, "terenkripsi" pada subjudul Drive, dan sebutan enkripsi di tutorial). Kode memang tidak pernah mengenkripsi (`encrypted:false`, toggle dekoratif), jadi saat implementasi: buang kartu enkripsi dan `PasswordSheet` dari `BackupScreen`, kunci i18n `backup.encryption*`, `pwd*`, `change*`, `lostWarning`, `cancelPwd*`, `savedTitle/Msg`; ganti subjudul jadi "Penyimpanan awan"; hapus kata "terenkripsi" di `connectMsg` ("...menyimpan cadangan ke folder Google Drive pribadi") dan `localEncrypted/localPlain`; sesuaikan README dan ARCHITECTURE. Nomor layar 5 dan 6 dilewati.

Catatan:
- Kartu "Cadangan ke berkas" diberi teks bantu "Tanpa akun dan tanpa internet..." (teks baru, perlu kunci `backup.localHint`); sisanya memakai teks yang sudah ada.
- Login Google Drive belum berfungsi di app (dijeda 2026-12-17); desain tetap dibuat lengkap.
- Dialog memakai satu gaya: ikon bulat lembut, judul Poppins, tombol utama hijau, tombol bahaya merah (timpa data, putuskan akun).
- Jeda istirahat hanya mengubah penanda di linimasa Kalender; tidak mengubah jadwal.
