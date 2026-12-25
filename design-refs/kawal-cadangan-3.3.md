# Cadangan & Penyimpanan (tahap 3.3)

Figma "New KAWAL", Page 1: `26:12062` (terhubung), `26:12154` (belum terhubung), `26:12236` (sedang mencadangkan), `26:12329` (dialog). Angka ada di `KAWAL_BACKUP` (`src/theme/tokens.ts`).

## Keputusan pemilik (2026-12-24)
- Cadangan baru tidak dikunci kata sandi. Berkas lama yang terkunci tetap bisa dipulihkan lewat lembar "Buka Cadangan Terenkripsi".
- Tanggal dan ukuran cadangan terakhir disimpan permanen (`backup.lastMeta`), dicatat hanya setelah unggah atau berbagi berkas selesai.

## Tidak ada di frame, mengikuti gaya yang sama
- Lembar kata sandi lama: `AppSheet` + `AppField` + `AppButton`.
- Dialog hubungkan, berhasil terhubung, berkas siap, hasil pemulihan, tidak ada cadangan, dan bersihkan berkas: gaya dialog `26:12329` (`AppDialog` dengan `icon`).
- Bilah progres berjalan terus (tanpa persentase); diam kalau animasi dimatikan.
- Tombol nonaktif saat ada proses berkas memakai opasitas bawaan `AppButton`.

## Berbeda dari layar lama
- Dialog "Akun Belum Terhubung" tidak dipakai: saat belum terhubung, tombol cadangkan diganti tombol hubungkan.
- Label "BERHASIL DICADANGKAN" di tombol dibuang; dialog berhasil sudah mencukupi.
