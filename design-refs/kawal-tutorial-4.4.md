# Tutorial dan Pusat bantuan (tahap 4.4)

Sumber: Figma "New KAWAL", deretan "Tutorial final" `23:8169` sampai `23:8868` dan "Tutorial kosong" `23:8998` sampai `23:9434`. Rencana dan alasannya: `docs/notes/tutorial-rencana.md`. Angka pasti ada di `src/theme/tokens.ts` (`KAWAL_TOUR`, `KAWAL_MISSION`, `KAWAL_HELP`).

## Isi
- **Tur awal**, 6 langkah: Beranda, Mata kuliah, Tambah, Kalender, Tugas, Profil. Sasaran dipilih dari data saat langkah tampil (`tourView` di `src/domain/tutorial.ts`): pengguna baru dan yang mengulang tur melihat sasaran berbeda.
- **Misi pertama** di Beranda sampai ketiga langkahnya selesai atau ditutup. Dihitung dari semua semester, dan tidak muncul lagi sesudahnya.
- **14 tips** kontekstual (`src/domain/tips.ts`): satu per kunjungan layar, dua per sesi aplikasi, tidak bersamaan dengan tur, lembar, dialog, atau keyboard. Hilang sendiri kalau pengguna sudah melakukan yang diajarkan.
- **Pusat bantuan** di Pengaturan: ulangi tur, enam topik, pencarian, atur ulang tips.

## Tidak digambar, pilihan saat implementasi
- Mengetuk topik membuka lembar berisi tips topik itu; sesudahnya bertanda centang.
- Teks langkah Beranda berisi, Kalender, Profil, menu tambah terbuka, dan 13 tips selain "Geser kartu ke atas".
- "Lewati" di langkah ketuk (mata kuliah pertama) melompati langkah itu saja; di langkah lain mengakhiri tur.
- Langkah terakhir memakai tombol "Selesai".

## Belum dibuat
- Bagian "Masukan" di Pusat bantuan (Laporkan masalah, Beri saran): sudah dibuat, lihat `kawal-masukan-4.7.md`.
- Tombol "?" di Kalender dan Tugas, serta tur "Apa yang baru": ada di rencana, belum pernah digambar.

## Jebakan
- `<Svg>` selalu diberi `viewBox`. Tanpa itu gambarnya mengecil di HP yang ukuran tampilannya diubah.
- Kembali ke tab dari layar di atasnya memakai `router.dismissTo`, bukan `navigate`: `navigate` menumpuk layar tab kedua, dan turnya jalan dobel.
