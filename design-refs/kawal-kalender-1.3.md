# Kalender tahap 1.3 (Figma "New KAWAL")

| Frame | Node |
|---|---|
| Kalender (gulir) | 15:119 (pegangan 15:359) |
| Kalender (detail jadwal) | 16:2080 (lembar 16:2204) |
| Kalender (hapus jadwal) | 16:2230 (dialog 16:2380) |
| Kalender (bentrok dan dipindah) | 34:1525 (kelompok bentrok 34:1714) |
| Kalender (atur bentrok) | 34:2021 (lembar 34:2305) |
| Kalender (dini hari tertutup / terbuka) | 45:4609 / 45:4732 (baris 45:4855, 45:4859) |

## Perilaku
- Kepala dan kartu kalender diam di atas; hanya agenda yang digulir.
- Gulir ke bawah: kalender menyusut jadi minggu dari tanggal terpilih. Tarik ke bawah saat sudah di paling atas, atau ketuk pegangan: terbuka lagi.
- Saat menyusut, geser kiri/kanan pindah minggu.
- Navbar (hanya Kalender) hilang setelah 2,5 detik tidak disentuh; tombol tambah tetap. Sentuhan atau gulir memunculkannya.
- Dini hari (sebelum 07:00) dilipat, default tertutup.
- "Hapus hari ini saja" menyimpan pengecualian `DELETED` (tidak tampil, beda dengan dibatalkan).

## Belum dibuat / berbeda dari frame
- "Ubah jadwal": belum ada fitur ubah jadwal di app.
- "Pindahkan" di lembar atur bentrok: fitur pindah pertemuan masuk tahap 1.4.
- "Batalkan hari ini" masih membuka lembar sesi lama (alasan, catatan, lihat matkul) sampai tahap 1.4.
- Ditambahkan di detail: baris Kategori dan Catatan (hanya bila ada isinya), agar info lama tidak hilang.
- Tap pada jadwal dibatalkan atau dipindah masih membuka lembar sesi lama.
