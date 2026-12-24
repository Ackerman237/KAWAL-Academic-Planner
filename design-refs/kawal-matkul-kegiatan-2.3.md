# Tahap 2.3: form mata kuliah dan aktivitas pribadi

## Frame acuan (Figma "New KAWAL")
| Frame | Isi |
|---|---|
| `26:10939` | Tambah mata kuliah |
| `26:10991` | Galat kolom, jadwal terbuka (hari, mulai, selesai) |
| `26:11052` | Ubah mata kuliah, tautan "Hapus mata kuliah" |
| `26:11109` | Aktivitas pribadi |
| `26:11160` | Dialog "Batalkan aktivitas ini?" |

## Keputusan pemilik yang dipakai
- "Warna Label" dibuang dari form (2026-12-20). Warna tetap diisi otomatis di data untuk layar lama.

## Perilaku
- Sakelar jadwal mati saat dibuka (mengikuti frame; form lama menyala).
- Dua hari atau lebih menghasilkan satu jadwal per hari.
- Di "Ubah mata kuliah", sakelar **menambah** jadwal; jadwal yang ada diubah lewat detail jadwalnya.
- Ganti nama mata kuliah ikut mengganti judul jadwal dan pengingatnya.
- Ikon di detail mata kuliah jadi pensil; hapus mata kuliah ada di dalam form ubah.
- "Ubah jadwal" kini ada untuk aktivitas pribadi yang tidak berulang.

## Disusun tanpa frame, disetujui pemilik (2026-12-24)
1. Bidang "Pengingat" (hanya notifikasi) tetap ada di form aktivitas pribadi, di bawah Catatan. Di frame tidak digambar.
2. Judul "Ubah aktivitas", tombol "Simpan perubahan".
3. Judul dialog keluar "Batalkan pengisian mata kuliah?".
4. Bentrok di form mata kuliah: kotak peringatan dan dialog konfirmasi seperti form jadwal (2.2).
5. Galat "Pilih minimal satu hari."
6. Pintasan "Hari ini / Besok / Minggu depan" dan tombol Reset dibuang dari aktivitas pribadi (tidak ada di frame).

## Belum dikerjakan
- Istilah dan isian untuk pelajar ("Tambah Pelajaran", jam pelajaran per minggu): tahap 4.2.
- 2026-12-24, keputusan pemilik: di "Tambah mata kuliah" sakelar jadwal **menyala** saat dibuka dengan hari belum terpilih (menggantikan "mati" di atas). Di "Ubah" tetap mati.

## Jadwal selesai (2026-12-24, keputusan pemilik; tidak ada di Figma)
Di detail mata kuliah tiap jadwal berlabel "Kuliah" atau "Praktikum". Jadwal mingguan punya sakelar: dimatikan berarti selesai (pertemuan berikutnya hilang dari Kalender, Beranda, dan pengingat; yang sudah lewat tetap), dinyalakan berarti berlaku lagi sampai akhir semester (`src/domain/scheduleActive.ts`).
