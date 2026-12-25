# Onboarding (tahap 4.3)

Sumber: Figma "New KAWAL", baris y4000. Perilaku: `docs/notes/onboarding-layar.md`. Angka ada di `KAWAL_ONBOARDING` (`src/theme/tokens.ts`).

| Langkah | Frame |
|---|---|
| 1 Kamu siapa? | `22:6317` |
| 2a Kelas (pelajar) | `22:6349` |
| 2b Semester | `22:6383` |
| 3 Nama panggilan | `22:6430` |
| 4 Kampus / Sekolah | `22:6458` / `31:1191` |
| 5 Periode | `22:6498` |
| 6 Foto profil | `22:6528` |
| 7 Pengingat | `22:6556` |
| 8 Siap | `22:6590` |

## Keputusan pemilik (2026-12-24)
- Periode usulan ikut kalender umum, semuanya bisa diubah.
  - Mahasiswa: Ganjil Senin pertama September sampai 15 Januari; Genap Senin pertama Februari sampai 30 Juni.
  - Pelajar: Ganjil Senin ketiga Juli sampai 20 Desember; Genap Senin pertama Januari sampai 25 Juni.
  - Dipakai periode pertama yang belum berakhir.
- Istilah Pelajaran, Guru, dan Tahun ajaran di layar lain menyusul. Onboarding, kartu profil, dan Data diri sudah menyesuaikan pelajar.
- Onboarding dikerjakan dulu; splash cerita `22:5774` menyusul.

## Beda dari Figma
- Jarak antar kotak kelas memakai jarak kotak semester (10), bukan ±1 seperti di frame.
- Langkah 4 pelajar: tombol Lanjut mati sampai ada isian, sama dengan versi mahasiswa (frame `31:1191` menggambarnya hijau).
- Langkah 8 tanpa izin pengingat: "Belum aktif" (tidak digambar).
