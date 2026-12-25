# Tahap 3.2: Semester dan Jeda istirahat

## Frame acuan (Figma "New KAWAL")
| Frame | Isi |
|---|---|
| `16:2784` | Semester |
| `20:2848` | Semester baru |
| `20:2874` | Dialog hapus semester |
| `26:12623`, `26:12849`, `26:13076` | Jeda istirahat: pengaturan, galat, nonaktif (dibuka dari Kalender) |

## Keputusan pemilik (2026-12-24)
1. "Ubah periode" / "Atur periode": layar penuh bergaya form "Semester baru", berisi Mulai, Selesai, dan Simpan.
2. Semester aktif tidak bisa dihapus. Yang lain lewat tekan lama kartunya.
3. Subjudul tahun ajaran dihitung dari tanggal mulai: Juli sampai Desember = Ganjil Y/Y+1, Januari sampai Juni = Genap Y-1/Y. Tanpa tanggal: "periode belum diatur".
4. Tanggal tetap opsional; tautan kecil "Kosongkan" di bawah kotak yang terisi.

## Perilaku yang tidak tergambar
- Jeda istirahat: frame nonaktif tidak punya tombol simpan, jadi sakelar utama langsung tersimpan. Isian lain tersimpan lewat "Simpan Pengaturan".
- Jeda istirahat (diminta pemilik 2026-12-25): tiga pilihan label ditumpuk selebar lembar, bukan berjejer membungkus.
- Galat nama dan periode tampil di bawah kolom, bukan dialog.
- Petunjuk "Tekan lama..." hanya tampil bila ada semester yang bisa dihapus.

## Angka
- Layar: tepi 20, atas 24, jarak antar blok 14 (form 16).
- Kartu semester: radius 24, padding 18, jarak 14. Aktif: `primarySoft`, bingkai `primary` 1,5. Lainnya: `surface`, bingkai `line` 1.
- Nama Poppins SemiBold 18, subjudul DM Sans Medium 13 muted, pil "Aktif" DM Sans SemiBold 12.
- Kotak tanggal di kartu: radius 14, padding 12, label 11, nilai 14. Di form: tinggi 68, radius 16, padding 14, label 12, nilai 15.
- Tombol tambah: bingkai `primary` 1,5, padding 15, ikon 18.
- Sakelar form 44x26 (bulatan 20); sakelar Jeda 46x28 (bulatan 22).
- Lembar Jeda: judul Poppins 20, tombol tutup 32, deskripsi 12,5/18; kartu sakelar radius 22 tinggi 88 dengan ubin 40; kartu Jumat radius 20 tinggi 60; chip tinggi 38, bingkai 1,2; kolom kustom tinggi 50; tombol padding 18.

## Belum dicek
Tampilan belum dibandingkan di HP atau emulator. Gaya teks galat Jeda memakai gaya galat form yang sudah ada (plugin Figma terputus sebelum angkanya terbaca).
