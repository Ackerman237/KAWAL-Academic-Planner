# Rencana redesain KAWAL (usulan, menunggu persetujuan)

Dibuat 2026-12-23. Sumber desain: Figma "New KAWAL" (dibaca lewat plugin FigCraft) dan catatan di `docs/notes/`, terutama `kalender-redesign-catatan.md` dan `inventaris-layar-dan-perilaku.md`.

## Kondisi sekarang
- **Figma**: variabel warna terang (`KAWAL Tokens`) dan gelap (`KAWAL Gelap`), jarak 4 sampai 24, radius 12/20/28/999. Tidak ada text style; ukuran huruf ada di tabel "Spesifikasi font" pada `kalender-redesign-catatan.md`. Bayangan diambil per node.
- **Kode**: token lama (Neo-Brutalism) dipakai di puluhan file lewat `src/theme/tokens.ts`; ganti nama token sekaligus akan memecahkan semua layar.
- **Font**: Poppins dan DM Sans (bawaan desain baru) belum terpasang.

## Prinsip kerja
1. Ganti tampilan dulu, fitur baru belakangan. Layar lama tetap berfungsi di setiap tahap.
2. Token baru (nama mengikuti Figma) ditambah **berdampingan** dengan token lama. Token lama dihapus setelah layar terakhir pindah.
3. Komponen baru dibuat di `src/components/ui/` tanpa mengubah komponen lama yang masih dipakai layar lama, supaya tidak ada layar bercampur dua gaya.
4. Satu layar per sesi: baca frame Figma, simpan acuan ke `design-refs/`, kode, `tsc` + test terkait, cek di HP, commit.
5. Kerja di branch baru `redesign/hijau` dari `feat/v1-polish`. Tidak merge ke `dev` dan tidak rilis sampai diminta.

## Tahap

### 0. Fondasi
| # | Pekerjaan |
|---|---|
| 0.1 | Branch, token terang dan gelap, jarak, radius, tipografi; pasang Poppins + DM Sans; perbarui `AGENTS.md` (sumber kebenaran = Figma, aturan 9 hanya legacy) |
| 0.2 | Komponen dasar: tombol, kartu, chip/segmen, input, bilah atas, lembar bawah, dialog |
| 0.3 | Navbar melayang + tombol tambah + panel "Tambah baru" |

### 1. Layar utama
| # | Layar |
|---|---|
| 1.1 | Beranda (kartu "Kelas berikutnya", tugas terdekat, kosong, tidak ada kelas, pengingat terlewat) |
| 1.2 | Kalender: tampilan bulan, timeline, keadaan kosong |
| 1.3 | Kalender: menyusut saat digulir, navbar sembunyi saat diam (2,5 detik), dini hari, detail jadwal, hapus, atur bentrok |
| 1.4 | Sesi: batalkan dan pindahkan pertemuan |
| 1.5 | Tugas (Aktif, Mendesak, Selesai) |
| 1.6 | Detail tugas, filter, pencarian, arsip |
| 1.7 | Mata kuliah dan detailnya |

### 2. Form
| # | Layar |
|---|---|
| 2.1 | Tambah tugas, pemilih tanggal dan jam, pengingat |
| 2.2 | Tambah jadwal (+bentrok), tambah ujian dan praktikum, "Ubah jadwal" dari detail jadwal (ditunda dari 1.3) |
| 2.3 | Tambah mata kuliah, kegiatan pribadi |

### 3. Pengaturan
| # | Layar |
|---|---|
| 3.1 | Pengaturan, Tampilan (terang/gelap), Bahasa, kartu profil |
| 3.2 | Semester, Jeda istirahat |
| 3.3 | Backup dan Penyimpanan (login Drive masih belum berfungsi) |
| 3.4 | Tentang dan pembaruan |
| 3.5 | Notifikasi, Nada alarm, layar alarm penuh (bagian native Android) |

### 4. Fitur baru (perlu data atau logika baru, tiap baris direncanakan lagi)
| # | Fitur |
|---|---|
| 4.1 | Logo, ikon peluncur, splash (splash cerita dan harian disetujui pemilik 2026-12-24) |
| 4.2 | Jenjang (SD sampai kuliah), istilah Pelajaran/Mata kuliah, data diri, foto |
| 4.3 | Onboarding baru |
| 4.4 | Tutorial dan Pusat bantuan: **dibuat 2026-12-24**, acuan `design-refs/kawal-tutorial-4.4.md` |
| 4.5 | Pertemuan per mata kuliah (catatan, tautan, file): **dibuat 2026-12-24**, acuan `design-refs/kawal-pertemuan-4.5.md` |
| 4.6 | Pilihan 8 palet, 6 font, gaya navbar Menyatu: **dibuat 2026-12-24**, acuan `design-refs/kawal-tampilan-4.6.md` |
| 4.7 | Masukan (saran dan laporan masalah). Selesai 2026-12-24; pengiriman ke server menyusul setelah aplikasi selesai |

### 5. Penutup
Hapus token dan komponen lama, uji di HP (terang dan gelap), naikkan versi, baru rilis.

- **2026-12-24**: token, komponen, dan tiga font lama sudah dihapus. Semua layar memakai `theme.kawal`. Sisa: naikkan versi (nomor belum diputuskan) dan rilis.
- `src/domain/semesterCopy.ts` (salin semester) belum dipakai layar mana pun; menunggu keputusan pemilik.

## Perlu keputusan pemilik
| Kapan | Pertanyaan | Usulan |
|---|---|---|
| Sebelum 0.1 | Urutan: ganti tampilan dulu, fitur baru belakangan? | Ya |
| Sebelum 0.1 | Palet dan font awal | Hutan + Poppins/DM Sans dulu, sisanya di 4.6 |
| Sebelum 0.1 | Pilihan palet, varian, dan warna aksen lama di app dihapus? | Dihapus setelah 4.6 siap, diganti palet baru |
| Sebelum 0.3 | Gaya navbar bawaan; sembunyi saat diam berlaku di layar mana, 2 atau 3 detik | Melayang; hanya Kalender; 2,5 detik |
| Sebelum 1.3 | Kalender membesar lagi lewat tarik ke bawah di posisi paling atas? | Ya |
| Sebelum 4.5 | Setujui frame `Pertemuan 6` sampai `11` | |
| Sebelum 4.4 | Setujui tutorial versi final | Pemilik meminta langsung dikerjakan 2026-12-24 |
