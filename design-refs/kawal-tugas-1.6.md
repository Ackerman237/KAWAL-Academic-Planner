# Tahap 1.6: detail tugas, filter, pencarian, arsip

Sumber: Figma "New KAWAL" (frame 23 Des). Keputusan pemilik: semua isi tambahan di frame dibuat; tombol filter berbunyi "Terapkan (jumlah hasil)".

| Bagian | Frame |
| --- | --- |
| Lembar detail tugas | 26:9992, 26:10154 |
| Lembar filter | 44:2228, 44:2692 |
| Hasil filter, hasil kosong | 44:1955, 44:2055 |
| Cari: dibuka, hasil, tidak ditemukan | 44:1916, 44:2532, 44:2601 |
| Pengaturan arsip | 26:10555 |

Angka ukuran ada di `src/theme/tokens.ts`: `KAWAL_DETAIL`, `KAWAL_FILTER`, `KAWAL_SEARCH`, `KAWAL_ARCHIVE`.

## Beda dari Figma, menunggu persetujuan pemilik

1. "Ubah Tanggal" di detail tugas masih memakai pemilih tanggal lama (diganti di tahap 2.1).
2. Edit catatan di tempat dengan tombol Batal dan Simpan (tidak ada di frame).
3. Tombol Reset di lembar filter memakai `surface`, bukan putih murni (tidak ada token putih).
4. Hasil filter kosong: bagian "{JENIS} TERDEKAT" hanya muncul jika filter jenis dipakai.
5. Diagram arsip mengikuti pilihan (7 atau 30 hari) dan disembunyikan saat "Jangan arsipkan".
6. Ringkasan dan tombol "Tambah tugas" di hasil cari muncul jika tepat satu mata kuliah cocok; kotak ujian hanya jika ada ujian mendatang.
7. Toast "Urungkan" setelah tugas diselesaikan masih memakai `UndoSnackbar` gaya lama (belum ada frame toast baru).
8. Alarm dijadwal ulang setelah tenggat diubah atau tugas diselesaikan.
