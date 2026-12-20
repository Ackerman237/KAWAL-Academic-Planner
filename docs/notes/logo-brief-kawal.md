# Rencana logo KAWAL (brief, mengikuti skill logo-design)

Dibuat 2026-12-20 dengan templat `.agents/skills/logo-design/references/discovery-brief.md`.
Ini rencana, bukan keputusan akhir. Bagian "Asumsi" menunggu koreksi pemilik.

## Brief desain: KAWAL

**Ringkasan**: aplikasi jadwal, tugas, dan ujian untuk pelajar Indonesia (siswa SD sampai mahasiswa), bekerja offline dan menjaga pengguna tuntas tepat waktu.
**Tagline**: "Kawal studimu, tuntas tepat waktu."
**Audiens**: pelajar dan mahasiswa. Logo dilihat di ikon peluncur ponsel, splash, layar Tentang, notifikasi, halaman toko aplikasi, dan situs.
**Kata sifat merek**: ramah, tertib, hangat, tenang, tepat waktu.
**Hindari kesan**: kaku/industrial (gaya neo-brutalism lama), ramai warna-warni, korporat dingin.
**Gagasan besar**: penggaris adalah ukuran waktu yang tepat; huruf K adalah penjaga ("kawal") yang berdiri tegak seperti penggaris.
**Peta kata**: kawal -> jaga, dampingi, tegak (batang) | jadwal -> waktu, ukuran, garis (penggaris) | tuntas -> selesai, centang | ramah -> bulat, hangat, kuning.
**Wilayah persaingan**: aplikasi kalender/tugas umumnya biru, hijau-centang, atau hitam-putih minimal. Wilayah kosong: huruf K kuning hangat yang berbentuk penggaris.
**Hipotesis jenis tanda**: huruf tunggal (monogram K) dengan satu detail penggaris; tulisan KAWAL pendamping (lockup). Lihat `references/mark-types.md` di skill.
**Harus berfungsi di**: ikon peluncur Android (adaptif), ikon notifikasi monokrom, splash, layar Tentang, favicon situs, latar hitam, ukuran 16 sampai 24 px, satu warna.
**Batasan (sudah diputuskan pemilik)**: satu bentuk huruf K (bukan dua elemen), kuning #FFD84D satu warna, tanpa titik merah, huruf bulat santai (Fredoka Bold diubah jadi vektor), panel logo berlatar hitam polos, ada garis ukur penggaris di batang.
**Kriteria sukses**: terbaca sebagai K pada 24 px; tetap terlihat seperti penggaris pada 48 px; bisa satu warna; beda jelas dari ikon kalender umum.
**Pengambil keputusan**: pemilik proyek. **Hasil akhir**: SVG master, varian kecil, monokrom, ikon peluncur adaptif, favicon, lockup dengan tulisan, panduan singkat.

## Masalah nyata yang ditemukan pada logo sekarang (perlu keputusan)
1. **Kontras kuning di latar terang rendah.** #FFD84D di atas krem #FBF9F3 hanya sekitar 1,4 banding 1, jadi huruf K hampir lenyap di layar terang (mis. Tentang). Pilihan: selalu ditaruh di kotak/lingkaran hitam (selaras latar hitam yang diminta), atau beri tepi gelap tipis, atau pakai versi hijau tua di latar terang.
2. **Garis ukur hilang di ukuran kecil.** Enam garis tidak terbaca di bawah sekitar 32 px. Perlu varian kecil: 3 garis lebih tebal, atau tanpa garis (siluet K).
3. **Ikon notifikasi Android harus siluet satu warna** (tanpa garis ukur hitam). Perlu varian monokrom.
4. **Ikon peluncur adaptif**: huruf harus muat zona aman (sekitar dua pertiga dari kanvas). Latar ikon: hitam (usul, selaras keinginan pemilik) atau hijau tua #264236 (selaras app). TANYA pemilik.
5. **SVG di repo sudah usang**: `design-refs/svg/kawal-k-penggaris.svg` masih bentuk lama bersudut dengan titik merah; perlu diganti saat implementasi.

## Keputusan pemilik (2026-12-20)
- **Latar ikon peluncur dan wadah logo di layar terang: hijau tua #264236** (bukan hitam). Kuning di atas hijau tua kontrasnya tinggi, dan selaras warna app. Masalah nomor 1 dan 4 di atas selesai dengan ini.
- Panel logo berlatar hitam polos tetap ada sebagai satu tampilan lain (permintaan sebelumnya). Digambar di Figma: frame `Logo KAWAL` kini punya panel terang, hitam, hijau tua, dan deretan ukuran; layar Tentang memakai kotak hijau tua berisi logo (sudut bulat 22).

## Alternatif logo (permintaan pemilik; frame Figma `Alternatif logo` `22:4855`, x19900)
Semua di kotak hijau tua dan kuning #FFD84D, ide dari brief (penggaris = ukuran waktu, K = penjaga):
- **A. K bulat bergaris (saat ini)**: huruf Fredoka Bold + enam garis ukur di batang.
- **B. K dari batang bulat**: K dibangun dari tiga batang bertepi bulat (batang tegak dan dua lengan), garis ukur di batang. Paling geometris dan mudah digambar ulang di ukuran kecil.
- **C. K garis tunggal**: K dari garis tipis bertepi bulat, garis ukur kuning di sisi kiri batang. Paling ringan dan modern, tapi paling lemah di ukuran kecil dan di latar terang.
- **D. K di atas penggaris**: huruf K tebal tanpa garis di batang, penggaris pendek-panjang di bawahnya. Penggaris terbaca jelas, K tetap sederhana.
- **E. K kalender**: K hijau di kartu kuning berbentuk halaman kalender dengan dua cincin. Paling langsung bercerita "jadwal", tapi mirip ikon kalender umum.
**DIPILIH pemilik: E (K kalender)** ("bagus banget untuk kalender"). Logo K penggaris sebelumnya (A) diganti. Digambar rapi di Figma sebagai `Logo E master (kalender)` (di atas kanvas, x19900 y-400, 104 x 118): kartu kuning #FFD84D bersudut 24, dua cincin kuning dengan lubang hijau #264236, huruf K Fredoka Bold (vektor) hijau tua #264236 di tengah. Sudah dipasang di frame `Logo KAWAL` (panel terang, hitam, hijau tua, deretan ukuran) dan di layar Tentang (kotak hijau tua).
Hal yang perlu diperhatikan: kartu kuning di atas krem terang kontrasnya rendah, jadi logo selalu ditaruh di kotak hijau tua atau hitam (ikon peluncur, Tentang, splash). Garis ukur penggaris tidak dipakai lagi di logo ini (konsep penggaris digantikan konsep kalender). Mirip ikon kalender umum, dibedakan oleh huruf K dan warna kuning-hijau tua.
Sisa pekerjaan: varian kecil (≤24 px; cincin disederhanakan), monokrom/siluet untuk ikon notifikasi, ikon peluncur adaptif, favicon, lockup dengan tulisan KAWAL. Catatan teknis (untuk sketsa lama): B, C, D, E masih sketsa; yang dipilih perlu digambar ulang rapi dan diuji (16/24/48 px, satu warna).

## Langkah yang direncanakan
1. Pemilik menyetujui brief ini dan menjawab pertanyaan nomor 1 dan 4 di atas.
2. Bangun varian: utama, kecil (3 garis), monokrom/siluet, terbalik (latar hitam), dengan skrip skill `export_variants.py` setelah master diekspor sebagai SVG dari Figma (`Logo K master`).
3. Uji dengan `svg_audit.py` dan `preview_sheet.py` (16/32 px, satu warna, kabur, latar berbeda).
4. Ikon peluncur adaptif (foreground, background, monokrom) dan favicon.
5. Tulisan KAWAL pendamping dan lockup (font ramah serasi dengan K; di papan lama Bricolage Grotesque 800, bisa diganti Fredoka agar serasi).
6. Panduan singkat (ruang aman, ukuran minimum, larangan).
7. Setelah logo final: baru splash screen (harian dan cerita pertama kali), desain ulang bukan neo-brutalism.

## Asumsi yang saya buat (mohon koreksi)
- Audiens utama pelajar dan mahasiswa umum, bukan merek korporat.
- Warna logo tetap kuning satu warna dan latar logo hitam.
- Tulisan KAWAL pendamping memakai huruf bulat yang serasi dengan K.
