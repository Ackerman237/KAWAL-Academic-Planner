# Penilaian UI dan UX KAWAL (2026-12-25)

Status: A1 sampai A5 sudah dikerjakan (bila mata kuliahnya hanya satu, tetap terpilih sendiri). B1, B6, B7, dan B8 juga sudah, 2026-12-25 bersama empat palet baru (`design-refs/kawal-tampilan-4.6.md`). Angka di bawah adalah keadaan sebelum itu. Usulan lain belum dikerjakan.

Sasaran dari pemilik: rapi dan estetik untuk mahasiswa Gen Z, tidak norak, tetap nyaman untuk milenial, mata minus, dan buta warna. Dukungan penuh untuk tunanetra dan tuli adalah rencana ke depan.

## Cara menilai
- Layar asli di HP (aplikasi debug, palet Zaitun, mode terang): Beranda, Kalender, Tugas dan detailnya, Mata kuliah dan detailnya, empat form, menu tambah, dan sebagian Pengaturan.
- Kontras dihitung dari `tokens.ts` untuk 8 palet, terang dan gelap.
- Buta warna disimulasikan dengan model Machado 2009 (protan, deutan, tritan), selisih warna dengan CIEDE2000. Batas 10 yang dipakai di sini adalah patokan kerja, bukan standar resmi.
- Mata minus ditiru dengan mengaburkan screenshot. Ini gambaran kasar, bukan ukuran dioptri.

Dasar: **[W]** WCAG 2.2, **[A]** panduan Android/Material, **[N]** Nielsen Norman Group, **[U]** hasil ukur atau kode, **[P]** pendapat.

## Yang sudah baik (pertahankan)
- Beranda punya satu pusat perhatian: kalimat besar di kepala berwarna. Saat dikaburkan, bagian ini masih terbaca (uji menyipitkan mata, [N]).
- Warna teks utama dan tombol utama kontrasnya aman di hampir semua palet; mode gelap lolos untuk semua teks biasa yang dihitung [W][U].
- Keterangan penting umumnya ditulis, bukan hanya diwarnai ("Terlambat", "Tinggi", "Bentrok"), jadi tetap terbaca oleh pengguna buta warna [W 1.4.1].
- Centang tugas digambar 22 dp, tetapi area ketuknya sudah dilebarkan jadi 44 dp [U].
- Palet kalem, sudut membulat, dan sapaan santai sudah pas untuk Gen Z tanpa berlebihan [P].

## A. Mengganggu pemakaian (kerjakan dulu)
| # | Temuan | Dasar | Usulan |
|---|---|---|---|
| A1 | Tombol kembali HP tidak menutup menu tambah (+). Di Beranda, penangan "tekan sekali lagi untuk keluar" yang menerima ketukannya. | [U] dicoba di HP; `TabsLayoutScreen.tsx` tidak punya `BackHandler` | Kembali menutup menu dulu |
| A2 | "Reset" di form tugas, jadwal, dan ujian langsung mengosongkan isian tanpa bertanya, padahal letaknya di pojok yang mudah tersentuh | [N] menyarankan menghindari tombol Reset; [U] `onAction={reset}` | Hapus tombolnya; dialog keluar sudah menjaga isian |
| A3 | Mata kuliah pertama terpilih otomatis di form tugas, jadwal, dan ujian. Tugas mudah masuk ke mata kuliah yang salah tanpa disadari | [U] `availableCourses[0]` | Mulai dari "Pilih mata kuliah", kecuali form dibuka dari mata kuliah itu |
| A4 | "Jadwal baru" langsung menampilkan "Bentrok terdeteksi!" sebelum apa pun diisi, karena isian awalnya Senin 08:00 | [U] | Tampilkan setelah hari atau jam disentuh |
| A5 | Beranda menulis "1 tugas masih menunggu" dan "3 tugas" bersamaan. Angka 1 sebenarnya tugas terlambat | [U] `home.hello.overdue` a1 sampai a3 | Sebut "terlambat" di semua kalimat keadaan ini |
| A6 | Tugas yang tenggatnya hari ini masuk kelompok "Minggu ini" | [U] `buildTasksViewData` | Tambah kelompok "Hari ini" |
| A7 | Aktif 3, Mendesak 3: semua tugas prioritas tinggi dianggap mendesak, termasuk yang tenggatnya seminggu lagi | [U] | Mendesak = terlambat atau tenggat dekat; prioritas cukup jadi label |
| A8 | Menu tambah tidak punya "Jadwal kuliah". Form jadwalnya ada, tetapi hanya dibuka dari Misi pertama; selain itu harus lewat ubah mata kuliah | [U] | Tambah baris "Jadwal kuliah" |

## B. Warna dan keterbacaan
| # | Temuan | Dasar | Usulan |
|---|---|---|---|
| B1 | Teks redup mode terang gagal di semua palet: 4,04 sampai 4,44 di latar dan kartu, 3,3 sampai 3,4 di atas warna lembut. Batasnya 4,5. Dipakai untuk label form, keterangan, jam, dan ruang | [W 1.4.3] | Gelapkan sedikit (tabel di bawah); di atas warna lembut pakai warna `text` |
| B2 | Sakelar mati nyaris tidak kelihatan: 1,17 (terang) dan 1,09 (gelap). Batasnya 3 | [W 1.4.11] | Beri garis tepi yang jelas |
| B3 | Lingkaran pilihan kosong (nada alarm): 1,29 | [W 1.4.11] | Pakai warna garis centang tugas |
| B4 | Kotak isian hanya ditandai garis 1,3 dan warna yang mirip latar | [W 1.4.11] bila garis itu satu-satunya penanda | Garis lebih tegas dan penanda saat kolom aktif |
| B5 | Keterangan pada jadwal selesai: 2,06. Judulnya 3,5 | [W 1.4.3] | Jangan pudarkan seluruh kartu; cukup tanda "Selesai" |
| B6 | Merah di atas merah muda 3,98 dan kuning di atas kuning muda 4,21, padahal hurufnya kecil | [W 1.4.3] | Gelapkan keduanya |
| B7 | Jingga terang: tulisan tombol 4,25, dan warna utama di atas warna lembut 3,52 | [W 1.4.3] | Gelapkan warna utama Jingga |
| B8 | Kartu tugas terlambat di "Tugas terdekat" memakai warna utama palet, sama seperti tugas biasa di urutan pertama | [U] `taskCardFirst` | Warna bahaya ditambah ikon peringatan |
| B9 | Contoh isian memakai warna yang sama dengan label, jadi kolom kosong mirip sudah terisi | [U] | Bedakan label dan contoh |

Usulan teks redup terang (campuran terkecil ke warna teks yang lolos 4,5 di latar, kartu, dan bidang cekung):

| Hutan | Laut | Zaitun | Mawar | Biru | Ungu | Jingga | Batu |
|---|---|---|---|---|---|---|---|
| `#616A5F` | `#536E77` | `#676F46` | `#855D65` | `#596B81` | `#6B618A` | `#7C6553` | `#5F6972` |

### Buta warna merah-hijau
Di luar negeri tercatat sekitar 8% laki-laki keturunan Eropa dan 4 sampai 6,5% laki-laki Tionghoa dan Jepang; angka Indonesia tidak dicari.
- **Merah bahaya dan warna utama** nyaris sama di Zaitun terang (7 dan 6; mata normal 41) dan Jingga terang (9 dan 4; mata normal hanya 15). Mawar dan Jingga gelap juga dekat.
- **Merah dan kuning peringatan** nyaris sama untuk deutan di semua palet terang (5).
- **Merah dan teks redup** nyaris sama untuk protan di mode gelap semua palet (7).
- **Latar bentrok** kehilangan warna merahnya: tampak abu-abu.
- Biru, Ungu, Laut, dan Batu paling aman.

Kesimpulan: jangan mengandalkan merah. Terlambat, bentrok, dan gagal selalu memakai ikon dan kata [W 1.4.1]. "Tinggi" di kartu tugas sebaiknya juga diberi ikon.

## C. Layout dan tingkatan huruf
| # | Temuan | Dasar | Usulan |
|---|---|---|---|
| C1 | 19 ukuran huruf, dan 13 sampai 20 terisi hampir tiap angka. Selisih 1 tidak terbaca sebagai tingkatan | [N] 2 sampai 3 ukuran per desain | Rapikan ke sekitar 6 peran: 30, 24, 18, 16, 14, 12. Angkanya usulan [P] |
| C2 | Teks 10 sampai 11,5 dipakai di beberapa tempat | [P] sulit untuk mata minus; WCAG tidak menetapkan ukuran minimum | Paling kecil 12 |
| C3 | Tiga gaya kepala layar: judul di samping panah, judul di bawah panah (Data diri, Bantuan), judul di tengah (form, detail). Form mata kuliah berbeda dari form lain | [N] konsistensi | Dua gaya: halaman dan form |
| C4 | Label bagian kadang HURUF BESAR (Tugas, Bantuan, Alarm), kadang biasa (Pengaturan, Tampilan) | [N] konsistensi | Pilih huruf biasa |
| C5 | "Tandai Selesai" di sebelah "Ubah tugas"; "Simpan Mata Kuliah" tetapi "Simpan tugas" | [N] konsistensi | Huruf besar hanya di awal |
| C6 | "Reset" dan "Notif" di antara teks Indonesia; menu "Notifikasi" membuka "Izin & Status Pengingat"; Cadangan bertuliskan "Kelola arsip data semester" | [N] konsistensi | Samakan istilah |
| C7 | Di Kalender, kartu bulan memakan sekitar sepertiga layar, sehingga hanya satu kelompok jadwal terlihat | [U] | Buka dalam tampilan minggu. Ini membalik keputusan 2026-12-24, jadi perlu dibahas |
| C8 | Cadangan: daftar centang berada di atas, tombol "Cadangkan sekarang" terdorong ke tepi bawah | [N] yang terpenting paling menonjol | Tukar urutan kartu |
| C9 | Judul panjang terpotong di kartu Beranda, dan jam ketiga terpotong di kartu mata kuliah | [U] | Beri ruang satu baris lagi |
| C10 | Kartu besok diberi label "Hari ini sudah selesai" di atas nama kelasnya, sehingga terbaca seolah kelas itu yang selesai | [U] | "Besok" atau "Jadwal berikutnya" |

## D. Umpan balik dan sentuhan
- **D1** Tombol tidak berubah saat ditekan; satu-satunya umpan balik bersama adalah suara (`KawalPressable`). Saat HP senyap, dan bagi teman tuli, tidak ada tanda sama sekali. Panduan Android memakai riak sebagai tanda tekan [A]. Usulan: riak atau meredup sedikit. Satu perbaikan untuk semua tombol.
- **D2** Area ketuk banyak 44 dp dan chip 37 dp. Lolos batas WCAG 24, tetapi di bawah anjuran Android 48 [W 2.5.8][A].

## Arah gaya
Tidak ditemukan penelitian yang bisa dipakai soal selera Gen Z, jadi bagian ini pendapat [P]:
- Karakter cukup di tiga tempat: kepala Beranda, palet, dan animasi pembuka. Layar kerja (Tugas, form, Kalender) tetap tenang.
- Jangan menambah hiasan. Kesan estetik di sini lebih banyak datang dari jarak, ukuran huruf, dan istilah yang konsisten.

## Urutan yang disarankan
1. A1, A2, A3, A4, A5: perbaikan kecil yang langsung terasa.
2. B1 sampai B9 dan D1: hampir semuanya di token dan komponen bersama.
3. A6, A7, A8: menyentuh logika.
4. C1 sampai C10: perlu persetujuan karena mengubah hasil dari Figma.

## Belum dinilai
Huruf sistem diperbesar, pembaca layar (TalkBack), mode gelap di HP (baru angkanya), HP berlayar pendek, Pencarian, Pertemuan, dan pengujian dengan pengguna sungguhan. Jawaban situs survei tidak dibaca: hanya bisa dilihat dari akun Supabase pemilik, dan pertanyaannya soal desain lama.

## Sumber
- WCAG 2.2: [kontras teks](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [kontras bukan teks](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html), [ukuran target](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), [standar lengkap](https://www.w3.org/TR/WCAG22/)
- Android: [aplikasi yang lebih mudah diakses](https://developer.android.com/guide/topics/ui/accessibility/apps)
- NN/G: [hierarki visual](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/), [prinsip desain visual](https://www.nngroup.com/articles/principles-visual-design/), [tombol Reset dan Cancel](https://www.nngroup.com/articles/reset-and-cancel-buttons/)
- Buta warna: [tinjauan prevalensi 2012](https://pubmed.ncbi.nlm.nih.gov/22472762/)
