# Tahap 3.1: Pengaturan, Tampilan, Bahasa, kartu profil

## Frame acuan (Figma "New KAWAL")
| Frame | Isi | Status |
|---|---|---|
| `16:2689` | Bahasa | Selesai dikode |
| `31:1345` | Pengaturan (7 baris, termasuk Bantuan) | Selesai dikode |
| `20:3613`, `20:3679` | Tampilan terang dan gelap (palet dan font = tahap 4.6) | Selesai dikode |
| `15:662`, `23:7009` | Kartu profil (data diri = tahap 4.2) | Selesai dikode |

## Keputusan pemilik (2026-12-24)
1. Kartu profil: menu saja, ikon avatar dan semester aktif. Identitas (nama, NIM, prodi, foto, "Data diri") di tahap 4.2.
2. Efek suara, Mode performa, Nada alarm, Arsip tugas tetap ada sebagai baris bergaya baru di atas Bantuan dan Tentang. "Bantuan" sementara memutar ulang tur yang ada.
3. Palet, varian, dan aksen lama dihilangkan dari layar Tampilan; palet baru di tahap 4.6. Pilihan lama yang tersimpan masih dipakai layar legacy.

## Angka
- Layar: tepi 20, jarak antar blok 12. Bilah atas 44, judul Poppins SemiBold 24.
- Label seksi: DM Sans SemiBold 13, muted.
- Kartu pilihan / baris menu: `surface`, bingkai `line` 1, radius 20, padding 14, jarak 14, teks berjarak 2.
  Terpilih: `primary-soft`, bingkai `primary` 1,5, bulatan 24 `primary` berisi centang 14.
- Judul Poppins SemiBold 16, subjudul DM Sans Medium 13 muted.
- Catatan: latar `#E9E5D8` (gelap `#1E2A23`), radius 16, padding 14, ikon info 18, jarak 10, DM Sans Medium 13.
- Baris menu: ubin ikon 44, radius 14, `primary-soft`, ikon 22; panah 18 muted. Versi: jarak atas 24.
- Pil mode: tinggi 46, jarak 8, radius penuh, DM Sans SemiBold 14; terpilih isi `primary`.
- Kartu profil: lebar 270, radius 24, padding 16/14/12, jarak 10, bayangan 0 14 36 (20%), tirai `bg` 35%; avatar 56; baris menu 38, ikon 20, DM Sans SemiBold 14.

## Kelompok (keputusan pemilik, 2026-12-25)
Menggantikan urutan frame `31:1345`. Empat kelompok, tiap kelompok satu kartu dengan garis pemisah antar baris, di atasnya label seksi:
Akademik (Semester, Arsip tugas), Pengingat & suara (Notifikasi, Nada alarm, Efek suara), Tampilan (Tampilan, Bahasa, Mode performa), Data & bantuan (Cadangan, Bantuan).
