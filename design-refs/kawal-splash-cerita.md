# Splash cerita pertama kali: benang kusut jadi garis lurus

**DIGANTIKAN 2026-12-25** oleh cerita Kayo (`design-refs/kayo/`). Isi di bawah tinggal riwayat; kode benang, pulpen, gunting, dan penggaris sudah dihapus.

Sumber: Figma "New KAWAL" frame `22:5774` (panel 1-11, digambar 1/3 dari bingkai 390 x 844).
Konsep dan garis waktu: `docs/notes/splash-harian-animasi-baru.md`.

## Diambil dari Figma
- Bentuk garis: `vectorPaths` node 22:5779, 5786, 5825, 5853, 5860, 5907, 5932, 5958, 5960, 6024.
- Posisi tag, teks, tombol: properti node panel. Kemiringan tag diukur dari ekspor gambar panel.
- Font: Poppins SemiBold (teks adegan), DM Sans (tag, jam, tagline, tombol), Fredoka Bold (kata KAWAL, sebagai path).

## Masukan pemilik (2026-12-24), menggantikan frame Figma untuk hal berikut
- Tanpa garis putus-putus: batang kemajuan, slot putus-putus, dan jejak di adegan "tertunda" dibuang.
- Gerak harus terasa alami dan lebih bervariasi, bukan elemen ditumpuk, dan tidak patah-patah.
- Tombol akhir beda antara pertama buka dan putar ulang. Tirai keluar penuh dan tembus ke layar tujuan.
- Pemilik mengizinkan pengembangan dari ide yang ada ("kembangkan").

## Hasil pengembangan
- Benang: 79 ruas View yang hanya digeser/diputar/diskala (bukan path SVG yang dilukis ulang), dihentak seperti pegas, terus bergelombang, dan melendut oleh beban.
- Barang jadwal menggantung pada tali dan berayun: jatuh mendarat, talinya putus, ikut terombang-ambing, lalu terbang masuk ke kartu. Bentuk dan ikon per jenis; ada jenis baru "Ujian".
- Pertama buka: "Lewati" di kanan atas, tombol akhir "Mulai". Putar ulang: "Tutup", tombol "Selesai", dan "Putar lagi".
- Keluar: seluruh halaman ditarik ke kanan dengan tepi bergelombang; layar tujuan terlihat langsung.

## Penyesuaian
- Angka di kartu logo memakai tanggal hari ini.
- Hemat gerak: tampilan akhir diam dengan tombol akhir saja.
- Subjudul baris putar ulang "Tonton lagi animasi perkenalan" tidak ada di Figma.
- Baris "Putar cerita pembuka" di Tentang: keputusan pemilik 2026-12-24.

## Masukan kedua (2026-12-24)
- Kusut terlalu menumpuk: simpul dibuat berjajar, hanya lima barang.
- Lurus ke kotak masih kaku: garis ditekuk jadi busur, lingkaran, lalu persegi membulat; kartu logo muncul dari dalamnya.
- Angka tanggal di kartu kurang kelihatan: diganti centang besar yang digores lalu berubah jadi huruf K.
- Terlalu cepat (hanya tampil sekali): sekitar 23,6 detik; bisa dilewati, diketuk maju, atau ditahan.
- Huruf KAWAL: tegak dari Poppins SemiBold (tinggi rata, ujung lurus, sudut dilembutkan, jarak antar huruf longgar). Berlaku juga untuk splash harian. Logo K kalender tidak diubah.
- Tagline didekatkan ke kata KAWAL.

## Masukan ketiga (2026-12-24): jangan hanya benang
- Pulpen menggambar benang di awal, gunting memotong tali barang yang tertunda, penggaris meluruskan di adegan "atur rencana".
- Kelancaran: benang dan tali digambar dalam satu kanvas SVG (bukan puluhan View). Di aplikasi debug, median bingkai turun dari 117 ms ke sekitar 30 ms.

## Masukan keempat (2026-12-24)
Menggantikan bagian di atas bila berbeda. Sekitar 37 detik.
- Benang tetap di ketinggian yang sama; kusut bergulung di tempat, tidak bergerak ke atas.
- Barang tidak lagi jatuh lalu nyangkut: empat ditarik masuk dari samping seperti jemuran, tiga talinya digambar pulpen lalu barangnya mekar di ujung.
- Semua tali yang putus dipotong gunting (tiga kali): ancang-ancang membuka lebar, mengatup cepat, tali tertarik kencang, serpihan terlempar, benang membal, gunting terpental sedikit. Tiap barang jatuh dengan cara berbeda.
- Putaran penuh hanya sekali di seluruh cerita (pulpen sesudah mencentang).
- Penggaris berdiri menyapu benang kusut sampai lurus, lalu rebah jadi alas; pulpen mengetuk empat jam dan mencentang kartu.
- Centang, K logo, dan K kata adalah satu bentuk yang ditekuk (`src/domain/kMorph.ts`), tanpa pudar. Kartu dan gantungannya mengecil sebagai satu benda.
- Jarak huruf KAWAL disetel untuk mata; kartu logo cerita 140, tombol 176 x 50.
