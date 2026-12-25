# Tahap 2.2: form jadwal, ujian, praktikum, dan "Ubah jadwal"

## Frame acuan (Figma "New KAWAL")
| Frame | Isi |
|---|---|
| `16:1943` | Tambah jadwal |
| `16:2007` | Tambah jadwal (bentrok), kotak `16:2071` |
| `16:2391` | Tambah ujian |
| `26:11365` | Praktikum (pengulangan dan pilihan hari) |
| `26:11419` | Galat kolom dan peringatan tanpa mata kuliah |
| `16:2204` | Tombol "Ubah jadwal" di detail jadwal |

## Keputusan pemilik (2026-12-24)
- "Ubah jadwal" untuk jadwal berulang berlaku **mulai hari ini**; riwayat tetap.
- Judul "Ujian baru" / "Praktikum baru" (gaya `16:2391`, bukan "Ujian / Praktikum").

## Perilaku "Ubah jadwal"
- Jadwal lama ditutup kemarin; penggantinya ber-id `<id lama>@<tanggal ubah>` (tanpa kolom baru di database).
- Pengingat ikut pindah. Pembatalan dan pemindahan yang akan datang ikut kalau hari dan pengulangannya sama.
- Versi lama tidak muncul di daftar mata kuliah, pencarian, cek bentrok, salin semester, dan tidak ikut diperpanjang saat periode semester diubah.
- "Hapus semua pertemuan" menghapus semua versi, termasuk riwayatnya.

## Disusun tanpa frame, menunggu persetujuan
1. Judul "Ubah jadwal" / "Ubah ujian" / "Ubah praktikum", tombol "Simpan perubahan"; pilihan Ujian/Praktikum disembunyikan saat mengubah.
2. Simpan saat bentrok tetap meminta konfirmasi (perilaku lama), memakai gaya dialog redesain.
3. Tombol "Ubah jadwal" belum ada untuk kegiatan pribadi (tahap 2.3).
4. Praktikum: label "Nama agenda *", tombol "Simpan praktikum".
5. Dialog keluar kini juga muncul di form ujian bila isian belum disimpan.

## Belum berubah
- Pengingat jadwal dan ujian tetap otomatis (kuliah dan praktikum 30 menit, ujian alarm 1 jam); di frame tidak ada bidang pengingat.
