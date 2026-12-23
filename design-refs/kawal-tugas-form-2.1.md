# Tahap 2.1: form tugas, pemilih tanggal dan jam, pengingat

## Frame acuan (Figma "New KAWAL")
| Frame | Isi |
|---|---|
| `16:1581` | Tambah tugas |
| `16:1653` | Lembar pilih tanggal |
| `16:1725` | Lembar pilih jam |
| `26:11219` | Lembar pengingat |
| `26:10991` | Gaya galat kolom (dari form mata kuliah) |
| `34:1745` | Tombol "Ubah tugas" dan "Hapus tugas" di detail |

## Keputusan pemilik (2026-12-24)
- Tugas berulang dipertahankan.
- "Ubah tugas" memakai form yang sama (judul "Ubah tugas", tombol "Simpan perubahan").

## Disusun tanpa frame, menunggu persetujuan
1. Tugas berulang: kotak centang di bawah catatan, lalu chip "Tiap Minggu / 2 Minggu Sekali", penghitung, dan keterangan. Tidak muncul saat mengubah tugas.
2. Pilih mata kuliah: lembar bawah berisi daftar, yang terpilih bertanda centang.
3. Dialog "keluar", "butuh mata kuliah", "gagal", dan "tersimpan" memakai gaya dialog redesain.
4. Bidang pengingat: sakelar Notif/Alarm mengubah semua pengingat sekaligus (mati keduanya kalau campur). Pengingat di luar tiga pilihan cepat tampil sebagai chip tambahan. "+ Kustom" membuka lembar pengingat.
5. Lembar jam: angka tengah bisa diketuk untuk diketik (fitur lama dipertahankan).
6. "Ubah tugas" tidak tampil untuk tugas yang sudah selesai; "Hapus tugas" jadi selebar penuh.

## Yang hilang dibanding form lama (tidak ada di frame)
- Tombol cepat tenggat "Hari ini / Besok / +7 hari".
- Preset jam "Pagi / Siang / Sore / Malam".
- Pilihan cepat pengingat "2 hari" (masih bisa lewat "Atur waktu sendiri").

## Belum didesain ulang
Pemilih tanggal dan jam di form jadwal, ujian, kegiatan, dan mata kuliah masih gaya lama (tahap 2.2 dan 2.3).
