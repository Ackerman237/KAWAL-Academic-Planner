# Catatan redesain layar Kalender

Sumber: percakapan desain 2026-12-20. Referensi visual ada di file Figma "New KAWAL" (frame `Kalender` dan `Kalender (gulir)`).
Catatan ini berisi perilaku yang tidak terlihat di gambar diam. Detail yang belum diputuskan sengaja ditulis sebagai pertanyaan terbuka, jangan diisi dengan tebakan.

## Dua keadaan layar
1. **Kalender (awal)**: kalender bulan besar, di bawahnya judul agenda, chip filter, lalu timeline. Navbar penuh di bawah.
2. **Kalender (gulir)**: saat pengguna menggulir ke bawah, kalender menyusut jadi strip 1 minggu (minggu ini). Filter dan timeline naik. Navbar diganti tombol plus saja.

## Perilaku yang diminta pemilik
- **Plus tetap berarti "Tambah"** (sama seperti plus di navbar sekarang).
- **Navbar menghilang otomatis saat layar tidak disentuh** selama sekitar 2 sampai 3 detik. Yang tersisa hanya tombol plus, supaya layar bersih.
- **Begitu pengguna menyentuh layar lagi, navbar langsung muncul seketika** (tanpa jeda).
- Navbar juga muncul lagi saat menggulir sedikit ke atas.
- Pemicu "gulir" dan "diam" adalah dua mekanisme terpisah: gulir mengubah kalender, diam menyembunyikan navbar.

## Perilaku kalender expand / minimize (keputusan 2026-12-20)
- **Default: expand** (kalender bulan penuh).
- **Gulir ke bawah** -> kalender menyusut jadi strip 1 minggu (minggu ini).
- **Gulir kembali ke atas tapi belum mentok** -> kalender TETAP menyusut.
- **Sudah mentok di paling atas, lalu pengguna menarik/geser ke bawah lagi** -> kalender expand lagi.
- **Interaksi manual**: pengguna juga bisa expand atau minimize kalender sendiri kapan saja (ketuk strip atau panah kecil di bawah strip sebagai pegangan). Aksi manual tidak boleh bertentangan dengan aturan gulir di atas: keadaan terakhir yang dipilih pengguna dipakai sampai pemicu gulir berikutnya.
- Catatan tafsir: "geser ke bawah lagi setelah mentok" kutafsirkan sebagai tarik ke bawah (overscroll) di posisi paling atas. Konfirmasi ke pemilik sebelum dikode.

## Beranda: pendobelan kalender dihapus (keputusan 2026-12-20)
- Strip 7 hari di hero Beranda dan daftar "Kelas hari ini" dihapus karena menggandakan layar Kalender.
- Diganti satu kartu besar "Kelas berikutnya" (hijau tua): nama kelas, jam, ruang, hitung mundur, dan ringkasan "Setelah ini". "Tugas terdekat" tetap.
- Peran: Kalender menjawab "kapan saja jadwalku?", Beranda menjawab "sekarang aku harus ngapain?".
- Belum diputuskan: isi kartu bila hari ini tidak ada kelas (tampilkan kelas hari lain atau "Tidak ada kelas"); ketuk kartu menuju Kalender.

## Elemen yang dikurangi / ditambah (keputusan 2026-12-20, desain di Figma: "Beranda (hijau muda)", "Kalender", "Kalender (gulir)", "Kalender (tambah)")
- **Search di Beranda**: lingkaran latar dihapus, jadi ikon garis polos 20px (tanpa latar dan border). Fungsi tidak berubah.
- **Panah geser bulan di Kalender dihapus.** Ganti bulan dengan geser kalender kiri/kanan. Ketuk judul bulan membuka pemilih bulan (petunjuk visual belum digambar).
- **Pil "Hari ini"**: muncul hanya saat pengguna di bulan/minggu lain, hilang saat sudah kembali. Digambar sebagai spesifikasi terpisah di kanvas.
- **Tombol plus saat dibuka** ("Kalender (tambah)", revisi): plus berubah jadi tanda x. Latar hanya diredupkan lembut (scrim krem 80%, isi layar masih samar terlihat). Di atas plus mengambang satu panel kartu: judul "Tambah baru", keterangan konteks ("Untuk Minggu, 20 Desember", tanggal yang sedang dilihat jadi tanggal bawaan), lalu tiga baris: Tugas (tenggat dan pengingat), Jadwal kuliah (kelas rutin tiap minggu), Ujian (UTS, UAS, dan kuis), masing-masing dengan ubin ikon hijau muda. Ketuk x atau area luar untuk menutup. Panel punya **ekor runcing di sudut kanan bawah yang menunjuk ke tombol x/plus** (seperti balon chat), agar panel dan tombol terasa satu kesatuan.
- **Kartu profil** ("Beranda (profil)"): muncul saat avatar di Beranda diketuk, mengambang di bawah avatar dengan latar meredup. Isi dari atas: avatar besar (inisial atau foto), nama lengkap, NIM, program studi dan semester, tombol "Ganti foto", lalu menu: Pengaturan, Notifikasi, Cadangan data, Tentang KAWAL. Isi contoh (nama, NIM, prodi) adalah data karangan untuk mockup. Daftar menu adalah usulan; tanya pemilik menu mana yang benar-benar ada. Belum ada: tombol keluar/ganti akun (app berbasis lokal, belum jelas dibutuhkan), serta apa yang tampil bila NIM/prodi kosong.
- **Pengaturan TIDAK di plus dan TIDAK di navbar.** Dibuka lewat **avatar bulat di pojok kanan atas Beranda** (di sebelah ikon search).
- **Avatar**: awalnya inisial pengguna (huruf pertama nama) di lingkaran hijau tua. Pengguna bisa mengganti dengan fotonya sendiri (atur di Pengaturan > Profil). Foto tampil terpotong bulat menggantikan inisial. Belum digambar: layar ganti foto, dan perilaku bila nama kosong.
- Ukuran judul sapaan Beranda turun ke 26px agar muat di sebelah search dan avatar.

## Nama pengguna yang panjang (catatan 2026-12-20)
Contoh kasus: "Muhammad Syukron Abdullah" (3 kata), sedangkan panggilannya "Abdul". Satu kolom nama tidak cukup.

**Dua isian terpisah:**
- **Nama lengkap**: dipakai di kartu profil dan data resmi.
- **Nama panggilan**: dipakai di sapaan Beranda ("Selamat siang <panggilan>") dan inisial avatar.
- Saat pertama kali memakai app, tanyakan "Dipanggil apa?" dengan isian awal kata pertama nama lengkap yang bisa diubah. Jangan menebak otomatis: kata pertama sering bukan panggilan (Muhammad, Ahmad, dan sejenisnya). Panggilan bisa diganti kapan saja di Pengaturan > Profil.

**Aturan tampilan:**
- **Sapaan Beranda**: satu baris saja, hanya nama panggilan, dipotong dengan "..." bila terlalu panjang (batas wajar sekitar 12 karakter; ukuran judul tetap 26px). Judul tidak boleh turun ke baris kedua karena berbagi baris dengan ikon search dan avatar.
- **Kartu profil**: nama lengkap boleh turun baris, rata tengah, maksimal 2 baris, dipotong "..." setelah itu. Contoh: "Muhammad Syukron" di baris atas, "Abdullah" di bawah, dengan jeda baris di antara kata, tidak memotong kata. Tinggi kartu mengikuti isi. Nama lengkap utuh selalu terlihat di Pengaturan > Profil.
- **Inisial avatar**: satu huruf pertama dari nama panggilan (bukan nama lengkap), supaya "Abdul" menjadi "A", bukan "M".
- **Kasus tepi**: nama satu kata (tampil apa adanya), satu kata sangat panjang tanpa spasi (potong dengan "..."), huruf non-Latin (inisial memakai huruf pertama apa pun skripnya), nama panggilan kosong (jatuh ke kata pertama nama lengkap).
- **Belum didesain di Figma**: contoh kartu profil dengan nama 2 baris. Spesifikasi di atas yang jadi acuan.

## Layar Tugas (draf pertama, 2026-12-20)
Figma: frame `Tugas`. Isi mengikuti layar lama (tab Semua/Mendesak/Selesai, seksi Terlambat/Minggu ini/Nanti/Telah selesai, aksi cepat Jadwal ulang dan Selesai), dengan gaya baru krem + hijau tua.
- Header: judul "Tugas", subjudul ringkasan ("5 aktif · 2 terlambat"), ikon cari dan filter polos (tanpa latar), sama seperti Beranda.
- Chip filter bergaya sama dengan Kalender. Kartu tugas: lingkaran centang, badge mata kuliah, prioritas (teks), judul Poppins, tenggat berikon. Kartu terlambat punya dua tombol aksi.
- **Keputusan pemilik: warna per mata kuliah dihapus.** Semua badge matkul hijau muda seragam.
- **Nama mata kuliah di kartu: tulisan biasa tanpa latar badge** (DM Sans 12, warna muted).
- **Pil filter Tugas: Aktif / Mendesak / Selesai.** Tanpa angka dalam kurung. Hanya "Mendesak" memuat angka, berupa lencana lingkaran merah (`danger`, teks `on-primary`) di kanan label. Angka total sudah ada di subjudul header. Filter "Belum selesai" ditolak (tumpang tindih dengan Aktif). **Keputusan pemilik: seksi "Telah selesai" dipindah ke tab Selesai** (frame Figma `Tugas (selesai)`); tab Aktif hanya berisi Terlambat, Minggu ini, dan Nanti. Di tab Selesai kartu tampil penuh (tanpa dipucatkan 65%, hanya dicoret). Perilaku lama (Sembunyikan seksi, mode pilih arsip) perlu ditentukan ulang untuk tab Selesai; keadaan kosong tab Selesai belum digambar.
- **Definisi Mendesak (draf Figma `Tugas (mendesak)`)**: terlambat + tenggat dalam 48 jam ke depan. Ditampilkan sebagai **satu daftar rata tanpa judul seksi** (antrean kerja), beda dari tab Aktif yang berseksi waktu. Urutan sama dengan Aktif. Angka lencana merah dan subjudul header ("2 terlambat" vs lencana 3) memakai definisi ini; **keputusan pemilik: subjudul header Tugas disamakan menjadi "N aktif · M mendesak"** (M = angka lencana), satu istilah dan satu angka. **Batas 48 jam disetujui pemilik.** Kartu teratas tetap punya tombol Jadwal ulang. Keadaan kosong tab Mendesak belum digambar.
- **Lingkaran centang ada di SEMUA kartu** (konsisten). Kartu terlambat teratas hanya menambah satu tombol lebar: "Jadwal ulang" (aksi yang beda dari centang, jadi tidak ada duplikasi fungsi "selesai"). Versi sebelumnya (kartu fokus tanpa centang + tombol Selesai) dibatalkan setelah dinilai merusak konsistensi dan rawan salah ketuk. Kartu terlambat lain tidak punya tombol; aturan bila ingin jadwal ulang cepat untuk kartu lain belum ditentukan.
- **Kartu "Telah selesai"**: tetap berbentuk kartu (latar `surface` + garis, sama seperti kartu lain) dengan opasitas 65%, centang terisi hijau, judul dicoret dan muted. Latar `surface-sunken` ditolak karena nyaris sama dengan latar layar sehingga kartu tampak tidak terbungkus.
- **Lingkaran di kiri kartu adalah kotak centang (tandai selesai), bukan penanda warna.** Tetap netral.
- **Prioritas terbaca sekilas lewat warna, selain tulisan.** Cukup hurufnya yang diwarnai: teks "Tinggi/Sedang/Rendah" Bold 12 di pojok kanan atas kartu, tanpa latar pil. Tinggi = merah (`danger`), Sedang = kuning tua (`warning`), Rendah = hijau (`primary`; belum digambar). **Dilarang**: garis warna di tepi kiri kartu dan latar pil (pemilik menilai itu terkesan template AI). Tulisan tetap ada agar tidak bergantung pada warna saja.
- Tugas terlambat: teks tenggat dan ikon jamnya merah, label seksi "TERLAMBAT" merah. Terlambat dianggap berprioritas Tinggi.
- Token baru di Figma: `color/danger #B5473A`, `color/warning #8A6414` (varian `-soft` ikut dibuat tapi tidak terpakai; hapus bila tetap tidak dipakai). Nilai ini usulan saya, perlu disetujui pemilik, lalu masuk `tokens.ts`.
- Navbar mendapat varian baru `Aktif=Tugas`. Navbar tetap tampil di layar ini (aturan sembunyi-saat-diam masih terbuka).
- **Layar boleh memanjang ke bawah** (keputusan pemilik): frame Tugas setinggi 1280 px agar semua seksi muat, tidak harus 844. Navbar menempel di bagian bawah frame yang diperpanjang. Aturan ini berlaku untuk layar lain juga.
- Seksi yang sudah digambar: Terlambat (2), Minggu ini (2), Nanti (1; prioritas Rendah = huruf hijau tua `primary`), Telah selesai (1; latar `surface-sunken`, centang terisi hijau, judul dicoret dan muted).
- Data contoh (judul, tanggal) dari layar lama. Belum digambar: mode pilih arsip, tombol Sembunyikan seksi selesai, keadaan kosong, dan lembar detail tugas.

## Untuk semua pelajar: jenjang dan istilah (keputusan pemilik 2026-12-20)

- App bukan hanya untuk mahasiswa: juga siswa SD, SMP, SMA/SMK. Di awal pengguna **memilih jenjang** (layar pilih jenjang belum didesain).
- **Istilah mengikuti jenjang**: siswa memakai **"Pelajaran"** (atau "Mata pelajaran"), mahasiswa memakai **"Mata kuliah"**. Tab, judul layar, kartu, dan teks terkait berganti sesuai jenjang.
- Pilihan seperti **praktikum tidak dikunci per jenjang**: jenis jadwal bisa dinyalakan/dimatikan siapa pun (SMK TKJ punya praktikum, SMA biasa tidak; tidak semua mahasiswa teknik). SD/SMP: opsi tambah yang rumit disembunyikan atau diganti; mahasiswa mendapat opsi lebih banyak.
- Profil menyesuaikan jenjang (mis. NIM untuk mahasiswa, NISN untuk siswa) dan "SKS" hanya untuk mahasiswa. Daftar jenjang dan jenis jadwal belum ditetapkan: tanya pemilik.
- Dua layar di Figma: **`Mata kuliah`** (mahasiswa, detail penuh) dan **`Pelajaran`** (siswa SMA Kelas 11, lebih simpel). Gaya sama: judul + subjudul jumlah, ikon cari, pemilih periode + tombol Tambah, kartu tanpa warna per matkul, tanpa pita kiri, tanpa pil/badge, "N tugas aktif" teks `primary`.
- **Mata kuliah**: kode · kelas · SKS, nama, dosen, jadwal, tempat (gedung/ruang). Subjudul "N mata kuliah · M SKS".
- **Pelajaran (siswa)**: kategori singkat (Wajib/Peminatan), nama, guru, jadwal. **Tanpa kode, kelas, SKS, ruang/gedung** (siswa umumnya tetap di satu kelas). Subjudul memuat jenjang dan kelas ("SMA Kelas 11 · 4 pelajaran"). Pelajaran SMP memakai susunan yang sama.
- Navbar: varian baru `Aktif=Matkul` (tab keempat aktif). Label tab mengikuti jenjang: "Matkul" untuk mahasiswa, "Pelajaran" untuk siswa.

## Detail Mata kuliah dan Pelajaran (draf 2026-12-20, frame `Detail mata kuliah`, `Detail pelajaran`)

- Urutan keputusan pemilik: fokus fitur utama dulu. **Pilih jenjang, onboarding, logo, dan splash screen didesain belakangan, bersamaan.**
- Susunan (sama untuk dua jenjang): bilah atas (kembali, judul, ubah), kepala (keterangan kecil, nama Poppins 26, dosen/guru), kartu **Berikutnya** (latar `primary-soft`), seksi **Jadwal**, seksi **Ujian** (siswa: **Ulangan**), seksi **Tugas aktif**, tombol **Tambah tugas**, tautan **Riwayat jadwal dan tugas**.
- **Mata kuliah**: keterangan "kode · kelas · SKS", jadwal dengan gedung/ruang per baris, ujian (UTS/UAS) dengan tempat.
- **Pelajaran**: keterangan hanya kategori (Wajib/Peminatan), jadwal hanya hari + jam, ulangan hanya tanggal + jam. Tanpa tempat, kode, kelas, SKS.
- Prioritas tugas tetap huruf berwarna (Rendah `primary`, Sedang `warning`); kartu tugas tanpa pil dan tanpa garis kiri.
- Dari layar lama (course-detail) yang belum digambar: badge Praktikum, status jadwal Dibatalkan/Dipindah/Selesai di riwayat, keadaan "Sedang berlangsung", tanpa jadwal, tanpa tugas, hapus mata kuliah.

## Form Tambah tugas (draf 2026-12-20, frame `Tambah tugas`)

- Dari layar lama `tugas-baru.png`, gaya baru: bilah atas (kembali, "Tugas baru", Reset teks), Judul tugas*, Mata kuliah* (dropdown; siswa: "Pelajaran*"), Tenggat waktu* (kartu Tanggal + kartu Jam, ikon kalender/jam), kotak centang "Tanpa jam (sepanjang hari)", Prioritas (tiga pil Rendah/Sedang/Tinggi; yang dipilih berlatar `primary`), Catatan tambahan (area teks), Pengingat (pilihan Notif/Alarm + pil waktu 1 hari/3 jam/30 menit/Kustom; yang dipilih berlatar `primary`), tombol Simpan tugas.
- Tanpa titik warna matkul di dropdown (warna per matkul dihapus). Prioritas di form netral (bukan huruf berwarna), warna prioritas hanya di daftar/kartu.
- Pengingat dirapikan: empat pil waktu berukuran sama dalam grid 2x2 selebar kolom (tidak ada ruang kosong di kanan).
- **Pemilih tanggal** (`Tambah tugas (tanggal)`): sheet dari bawah di atas tirai 35%: judul "Pilih tanggal" + "Hari ini", panah bulan, grid Sen–Min, tanggal terpilih lingkaran `primary`, hari ini berbingkai `primary`, tanggal bulan lain muted, tombol Batal / Pilih tanggal.
- **Pemilih jam** (`Tambah tugas (jam)`): sheet dengan roda dua kolom jam : menit, nilai terpilih di tengah berlatar `primary-soft` dan lebih besar, label zona WIB, tombol Batal / Pilih jam.
- **Prioritas: tetap tiga pil (segmen), bukan geser. Disetujui pemilik.** Alasan: hanya tiga nilai terpisah, satu ketukan, semua pilihan terlihat; slider cocok untuk nilai kontinu dan lebih sulit diketuk tepat.
- Belum digambar: keadaan error/wajib terisi, sheet pilih matkul, sheet pengingat kustom, mode ubah tugas.

## Form Tambah jadwal (draf, frame `Tambah jadwal`)
- Dari form lama (kunci: course, day, time, room, frequency). Bilah atas (kembali, "Jadwal baru", Reset), Mata kuliah* (dropdown; siswa: "Pelajaran*"), Hari* (7 pil Sen–Min, satu terpilih), Waktu* (kartu Mulai + Selesai, ikon jam), Gedung / ruang, Pengulangan (pil Tiap minggu / Tiap 2 minggu), tombol Simpan jadwal.
- Siswa: kolom Gedung / ruang disembunyikan (pelajaran tanpa tempat). Jam di kartu Mulai/Selesai memakai pemilih jam yang sama dengan form tugas.
- **Peringatan bentrok** (frame `Tambah jadwal (bentrok)`): kotak sebaris di bawah kartu Waktu, muncul saat jam bertabrakan; latar `danger-soft`, ikon segitiga + judul "Bentrok terdeteksi!" berwarna `danger`, isi "Jadwal bertabrakan dengan <nama> (<hari, jam>) di <ruang>." Teks mengikuti kunci lama `scheduleForm.conflictTitle/conflictDesc/inRoom`. Tombol Simpan tetap aktif (kode lama tidak memblokir). Warna danger masih usulan, belum disetujui.
- Belum digambar: sheet pilih mata kuliah, jenis jadwal/praktikum, keadaan error.

## Pertanyaan terbuka (tanya pemilik sebelum dikode)
- Layar Tugas: setujui nilai warna merah dan kuning usulan? Aturan prioritas otomatis (tenggat dekat naik jadi Tinggi) tetap seperti layar lama?
- Batas karakter nama panggilan (usulan 12) dan apakah perlu dibatasi di kolom isian.
- Layar Pengaturan baru belum didesain; Kalender tidak punya jalan ke Pengaturan selain lewat Beranda. Cukup begitu?
- Apakah aksi di plus langsung membuka formnya, atau lewat lembar Tambah yang sudah ada?
- Apakah sembunyi-saat-diam berlaku hanya di layar Kalender, atau di semua layar?
- Apakah berlaku juga pada keadaan awal (kalender bulan terbuka), atau hanya keadaan gulir?
- Durasi pastinya 2 atau 3 detik?
- Animasi masuk/keluar navbar (durasi dan jenis gerak) belum ditentukan.
- Warna garis per jenis jadwal (kuliah, praktikum, ujian) belum diputuskan; token merah untuk ujian/bentrok belum ada.
- Detail jadwal yang diketuk sudah didraf (lihat bagian "Detail jadwal Kalender"). Belum ada: catatan jadwal, jadwal dibatalkan, bentrok.

## Form Tambah ujian (draf, frame `Tambah ujian`)
- Dari form lama (kunci `examForm.*`). Bilah atas (kembali, "Ujian baru", Reset), pilihan mode dua pil lebar sama (Ujian / Praktikum; terpilih = fill `primary`), Nama ujian*, Mata kuliah* (dropdown), Tanggal* (kartu tanggal + tiga pintasan Hari ini / Besok / Minggu depan), Waktu* (Mulai + Selesai), Gedung / ruang, tombol Simpan ujian.
- Pemilih tanggal dan jam memakai sheet yang sama dengan form tugas.
- Mode Praktikum (belum digambar): judul jadi "Praktikum baru", muncul pilihan pengulangan (Tiap minggu / Tiap 2 minggu / Sekali) menggantikan pintasan tanggal. Siswa: "Ulangan" menggantikan "Ujian", mata kuliah jadi "Pelajaran", ruang bisa disembunyikan.
- Belum digambar: mode Praktikum, error nama wajib, peringatan belum ada mata kuliah.

## Pengaturan (draf, frame `Pengaturan`)
- Dari layar lama `pengaturan.png`: enam baris menu yang sama dan berurutan: Tampilan, Bahasa, Notifikasi, Semester, Backup & Penyimpanan, Tentang; di bawah "Versi 0.1.0".
- Gaya baru: bilah atas (kembali + judul "Pengaturan" Poppins), tiap baris kartu `surface` berbingkai `line` radius 20, ikon di kotak `primary-soft` radius 14, judul Poppins + subjudul muted, panah kanan muted. Tanpa bayangan keras/bingkai hitam (gaya legacy).
- Subjudul "Tentang" diganti "KAWAL" (nama app; di layar lama "Academic Planner"). Tanyakan pemilik bila nama berbeda.
- Siswa: baris "Semester" jadi "Tahun ajaran" (usul, belum disetujui); mahasiswa tetap "Semester". Baris "Pilih jenjang" ditambahkan nanti bersama onboarding.
- Belum digambar: layar isi tiap baris (Tampilan, Bahasa, Notifikasi, Semester, Backup, Tentang). Layar lama Backup ada di `design-refs/screens/backup-penyimpanan.png`.

## Backup & Penyimpanan (draf, frame `Backup & Penyimpanan`)
- Dari layar lama `backup-penyimpanan.png`, isi sama: bilah atas (judul + "Kelola arsip data semester"), kartu "Cadangkan ke Google Drive" (ikon, subjudul, chip akun terhubung, kotak "Terakhir: tanggal, ukuran" + catatan cadangan manual, tombol utama "Cadangkan sekarang", tombol "Pulihkan dari Drive"), kartu "Enkripsi dengan password" (sakelar, kolom password tersamar + tombol Ubah, kotak peringatan `danger-soft`), catatan ukuran file.
- Gaya baru: kartu krem berbingkai `line` radius 24, kuning hilang: tombol utama `primary`, tombol kedua garis tipis, chip akun `primary-soft`. Sakelar nyala = `primary`. Email di chip hanya contoh ("nama@gmail.com").
- Belum digambar: keadaan belum masuk Google, sedang mencadangkan/memulihkan, berhasil/gagal, dialog masukkan password, dialog konfirmasi pulihkan. Login Drive belum berfungsi di kode (lihat catatan proyek), desain ini hanya tampilan.

## Tampilan (draf, frame `Tampilan`)
- Tiga pilihan satu-pilih: Terang, Gelap, Ikuti sistem. Kartu `surface` berbingkai `line`; terpilih = latar `primary-soft`, bingkai `primary` 1,5 px, lingkaran centang `primary` di kanan; belum terpilih = lingkaran kosong berbingkai. Catatan "Perubahan langsung aktif tanpa mulai ulang."
- Layar lama punya pilihan palet (Terang: Kertas Gading, Putih Langit, Sage Lembut, Monokrom Terang; Gelap: beberapa varian). Di redesain belum ada palet kedua, jadi pilihan palet tidak digambar.
- Pertanyaan terbuka: apakah pilihan palet dipertahankan? Mode Gelap membutuhkan palet gelap baru (belum didesain; tokens Figma baru hanya terang). Sampai itu ada, pilihan Gelap tidak boleh diaktifkan di kode.

## Notifikasi (draf, frame `Notifikasi`)
- Dari modal lama "Pengingat & Alarm" (kunci `notif.*`), dijadikan layar sendiri dari baris Notifikasi di Pengaturan. Tiga kartu: **Status alarm** (Izin notifikasi: Aktif; Tampil layar penuh: Perlu diatur + tombol "Atur"), **Pengingat yang akan datang** (teks otomatis 14 hari + "Pengingat aktif: N terjadwal"), **Tes alarm 1 menit** (penjelasan + tombol "Jadwalkan tes alarm").
- Baris status: ikon centang di `primary-soft` bila aktif, ikon netral abu bila perlu diatur. Teks sama dengan app lama. Alat developer (pratinjau layar alarm, pilih nada) tidak dimasukkan.
- Belum digambar: keadaan semua siap ("Semua siap..."), izin notifikasi ditolak, setelah tes dijadwalkan ("Alarm akan berbunyi sekitar pukul ..."), pilihan nada.

## Bahasa dan Tentang (draf, frame `Bahasa`, `Tentang`)
- **Bahasa**: pola sama dengan Tampilan (satu-pilih, terpilih = `primary-soft` + bingkai `primary` + centang): Indonesia (terpilih), English. Catatan "Perubahan langsung aktif tanpa mulai ulang." Hanya dua bahasa ada di kode (`id.ts`, `en.ts`).
- **Tentang**: bilah atas, identitas (slot logo kosong 72 px `primary-soft`, nama KAWAL, tagline "Kawal studimu, tuntas tepat waktu."), kartu deskripsi, kartu "Makna nama KAWAL", baris Repositori GitHub, baris Versi. Teks dari kunci `about.*`.
- Slot logo sengaja kosong sampai logo didesain (bersama splash/onboarding). Kartu "Filosofi Desain & Prinsip" dari layar lama TIDAK dimasukkan karena isinya menyebut Neo-Brutalisme (sudah usang); teks baru perlu ditulis pemilik. Mode developer (ketuk versi 7x) tetap ada di kode, tanpa tampilan khusus.

## Semester (draf, frame `Semester` `16:2784`, x11750)
- Dari kunci lama `semesterPage.*`: daftar kartu semester. Semester aktif di atas = kartu `primary-soft` bingkai `primary` + label "Aktif", dua kotak Mulai/Selesai, tombol "Ubah periode". Semester lain = kartu `surface` berbingkai `line`: subjudul tahun ajaran + rentang tanggal (atau "periode belum diatur"), tombol "Ubah periode"/"Atur periode" dan "Jadikan aktif" (pil hijau). Tombol bawah "Tambah semester baru" (pil berbingkai hijau).
- **Form Semester baru** (frame `Semester baru` `20:2848`, x12200, layar penuh bergaya form Tambah jadwal): Nama semester* (placeholder dari kode lama), Periode semester (kotak Mulai/Selesai, ketuk membuka pemilih tanggal yang sudah didesain), sakelar "Jadikan semester aktif saat ini" (hidup), tombol "Simpan semester". Tanggal contoh saja. Belum digambar: keadaan error (nama kosong/periode tidak valid, teks `invalidName`/`invalidPeriod`).
- **Dialog hapus semester** (frame `Semester (hapus)` `20:2874`, x12650): dialog di tengah di atas tirai 35% (pola sama dengan konfirmasi hapus jadwal). Judul "Hapus Semester 3?", isi dari `deleteWithData` (jumlah matkul dan tugas contoh; bila kosong pakai `deleteEmpty`), tombol merah "Hapus semester" (token danger usulan, belum disetujui) dan "Batal". Kalimat lama "Apakah Anda yakin…" dibuang karena judul sudah bertanya.
- Belum digambar: keadaan kosong ("Belum ada semester."). Cara memicu hapus: **tekan lama kartu semester (DISETUJUI pemilik)** → muncul dialog hapus. Di layar Semester ditambah petunjuk kecil di bawah tombol tambah: "Tekan lama kartu semester untuk menghapus" (ikon info, teks muted). Semester aktif tetap boleh dihapus? Belum ditanyakan (kode lama perlu dicek).
- Siswa: "Semester" → "Tahun ajaran" (usul, belum disetujui).

## Pembaruan app (draf; ide dari referensi app lain yang ditempel pemilik)
- **Popup saat buka app** (frame `Pembaruan (saat buka app)` `20:2935`, x13100): bila ada versi baru, muncul SEBELUM masuk Beranda: dialog di tengah di atas Beranda yang diredupkan. Isi: judul "Pembaruan tersedia" + tombol tutup (X), kartu catatan rilis (versi, chip "Terbaru", tanggal, 3 butir contoh), tombol hijau "Unduh & pasang (ukuran)", tautan "Buka di GitHub", kotak centang "Jangan tampilkan lagi". Fitur BARU (kode lama hanya memeriksa dari Pengaturan).
- **Titik merah** (warna danger usulan, belum disetujui) tampil selama ada pembaruan: di avatar Beranda, baris "Pengaturan" di kartu profil (`Beranda (ada pembaruan)` `20:2985`), baris "Tentang" di Pengaturan (`Pengaturan (ada pembaruan)` `20:3072`), dan baris "Periksa pembaruan" di Tentang (`Tentang (ada pembaruan)` `20:3152`, baris baru: ikon refresh, "v0.2.0 tersedia"). Titik hilang HANYA setelah pembaruan terpasang (DISETUJUI pemilik); melihat popup, menutupnya, atau "Nanti saja" tidak menghilangkannya.
- **Urutan baris di Tentang (DISETUJUI pemilik)**: Repositori GitHub, Periksa pembaruan, lalu Versi paling bawah.
- **Cek pembaruan dari Tentang** (frame `Tentang (cek pembaruan)` `20:3181`, x14900): bentuk BERBEDA dari popup buka-app: sheet dari bawah (tirai 35%): pegangan, ikon unduh, "Versi 0.2.0 tersedia", "Kamu memakai 0.1.0 · rilis …", daftar "Yang baru", dua tombol "Nanti saja" dan "Unduh (ukuran)", tautan GitHub. Tanpa kotak centang.
- **Keadaan unduh** (semua sheet dari bawah di atas Tentang, x15350/15800/16250): `Tentang (mengunduh)` `20:3350` (ikon unduh, "Mengunduh versi 0.2.0", "1,8 dari 3,5 MB · 52%", bilah progres hijau, catatan "Jangan tutup aplikasi…", tombol "Batalkan unduhan"); `Tentang (unduh gagal)` `20:3422` (ikon segitiga danger-soft, "Unduhan gagal", "Koneksi terputus di 52%", saran periksa internet, tombol "Tutup" dan "Coba lagi"); `Tentang (sudah terbaru)` `20:3494` (centang, "Sudah versi terbaru", "KAWAL 0.2.0 · dicek baru saja", tombol "Oke"; titik merah tidak ada). Setelah unduhan selesai: tombol "Pasang" (belum digambar). Angka MB/persen contoh. Warna danger-soft #F6E3DF belum jadi token.
- Belum digambar: keadaan unduhan selesai (tombol Pasang) dan teks catatan rilis asli (sekarang contoh). Soal logika: popup buka-app perlu tahu kapan terakhir dicek dan pilihan "Jangan tampilkan lagi" (per versi?). TANYA pemilik.
- Ide lain dari referensi (BELUM didesain, hanya dicatat): pilihan palet warna (Pengaturan Tampilan), mode gelap, layar penyimpanan (akses file, lokasi simpan, bersihkan cache), pengaturan umum (bahasa, kunci).

## Palet warna dan mode gelap (DELAPAN PALET DISETUJUI pemilik; set token lengkap tujuh palet selain Hutan dan layar mode gelap lain masih menunggu; frame `Tampilan (palet)` `20:3613` x16700, `Tampilan (gelap)` `20:3679` x17150)
- Layar Tampilan dilengkapi: "Mode tampilan" (tiga pil Terang/Gelap/Ikuti sistem; terpilih = pil hijau penuh) dan "Palet warna" (kotak 4x2, tiap kotak berisi lingkaran terbagi tiga: atas = primary, kiri-bawah = primary-soft, kanan-bawah = nada tengah; terpilih = bingkai 2 px primary; nama palet terpilih di kanan label). Ide dari referensi app lain, tapi memakai gaya KAWAL, BUKAN pilihan palet lama (Kertas Gading dll.).
- Delapan palet usulan (primary / primary-soft / nada tengah): Hutan #264236 / #D8DEC9 / #6F776B (bawaan, = token sekarang), Laut #2F5D6B / #CFE3E8 / #6B8A94, Zaitun #5E6B2E / #E0E5C2 / #8A9560, Mawar #8E4A57 / #F0D9DD / #B58891, Biru #2F5A8A / #D3E1F1 / #6E8DB3, Ungu #5B4B8A / #DDD7EF / #8B80B0, Jingga #A8632F / #F1DCC6 / #C79A74, Batu #3F4B57 / #D9DEE3 / #7C8791. Warna latar tiap palet (bg/surface/line) belum ditentukan, hanya Hutan yang lengkap. Perlu pemilik: jumlah dan nama palet, serta set token lengkap per palet.
- Mode gelap (usulan token, untuk palet Hutan): bg #141C18, surface #1D2823, line #2C3A33, text #EDEBE0, text-muted #9AA597, primary #A9C4A0 (di gelap primary jadi hijau muda), on-primary #14201A, primary-soft #2A3A31. Tiap palet punya versi gelapnya sendiri (swatch di frame gelap sudah memakai nada lebih terang).
- Belum digambar: layar lain dalam mode gelap (Beranda, Kalender, dst.), dan token danger/warning versi gelap. Implementasi nanti: `tokens.ts` perlu skema terang/gelap x palet.

## Spesifikasi font per elemen (daftar, BUKAN layar baru; permintaan pemilik 2026-12-20)
Mode gelap: DISETUJUI pemilik (pemetaan token di bagian bawah). Font: pemilik hanya minta daftar bentuk dan ukuran per elemen, tanpa menggambar ulang layar.

Peran teks yang dipakai desain sekarang (diukur dari Beranda, Kalender, Tugas) dan nilai BAWAAN (judul Poppins, isi DM Sans):
| Peran | Contoh | Bawaan |
|---|---|---|
| Judul layar besar | "Selamat siang Fifi", "Tugas" | Poppins SemiBold 26 |
| Judul bilah atas (layar isi/form) | "Tampilan", "Semester" | Poppins SemiBold 24 |
| Judul kartu utama | "Pemrograman Web" (Kelas berikutnya) | Poppins SemiBold 24 |
| Judul bulan | "Desember" | Poppins SemiBold 30 |
| Judul seksi | "Tugas terdekat" | Poppins SemiBold 20 |
| Judul item (daftar/kartu) | judul tugas, mata kuliah di agenda | Poppins SemiBold 16 (agenda 17) |
| Jam mulai di linimasa | "08:00" | Poppins SemiBold 14 |
| Teks isi/judul kartu kecil | "Laporan Praktikum…", angka tanggal | DM Sans SemiBold/Medium 15 |
| Teks sedang | jam, "Setelah ini: …" | DM Sans Medium 13–14 |
| Subjudul | "Minggu, 20 Desember" | DM Sans Regular 14 |
| Label kecil/chip/tab | "Kuliah", "1 jam 20 menit lagi", nama hari | DM Sans Medium/SemiBold/Regular 12 |
| Lencana angka | jumlah mendesak | DM Sans Bold 11 |
| Tombol | "Simpan", "Unduh" | DM Sans SemiBold 14–15 |
Ketidakkonsistenan lama SUDAH DIPERBAIKI (disetujui pemilik): judul "Desember" (30), judul agenda "Minggu, 20 Desember" (20), dan "Tugas terdekat" (20) tadinya Manrope; semuanya kini Poppins SemiBold di semua layar Figma (terang dan gelap).

Enam pilihan font (pasangan judul / isi) dan perubahan bentuk/ukuran:
| Pilihan | Judul | Isi | Bobot tersedia | Ukuran |
|---|---|---|---|---|
| Bawaan | Poppins | DM Sans | semua | sesuai tabel di atas |
| Nunito | Nunito Bold | Nunito Medium/SemiBold | semua | sama |
| Manrope | Manrope SemiBold | Manrope Medium/SemiBold | Medium, SemiBold, Bold | sama |
| Lora (berkait) | Lora SemiBold | Lora Regular/Medium/SemiBold/Bold; teks isi 12 ke bawah tetap DM Sans agar terbaca (disetujui pemilik 2026-12-25) | Regular, Medium, SemiBold, Bold | sama |
| Mono | JetBrains Mono Bold | JetBrains Mono Regular/Medium | Regular, Medium, Bold (SemiBold→Bold) | turun 1 pt untuk semua teks ≥ 13 (lebar huruf tetap); judul layar 26 → 24 |
| Mudah dibaca | Atkinson Hyperlegible Bold | Atkinson Hyperlegible Regular | Regular, Bold (Medium→Regular, SemiBold→Bold) | sama; teks isi minimal 13 |
Aturan penerapan: font hanya mengganti keluarga huruf (dan bobot terdekat); tata letak, jarak, dan radius tidak berubah. Nama panjang tetap dipotong sesuai aturan nama panjang. Pilihan font disimpan di pengaturan Tampilan dan berlaku di seluruh app.

## Layar mode gelap dan pilihan font (mode gelap DISETUJUI pemilik; kotak pilihan font di Tampilan sudah digambar, tidak ada layar font baru)
- **Layar gelap yang digambar**: `Beranda (gelap)` `20:3745` x17600, `Kalender (gelap)` `20:3832` x18050, `Tugas (gelap)` `20:4008` x18500 (klon dari layar terang, warna diganti lewat token). Pemetaan token terang → gelap (palet Hutan): bg #F3EFE4 → #141C18, surface #FBF9F3 → #1D2823, surface-sunken → #222F29, primary #264236 → #A9C4A0, primary-soft #D8DEC9 → #2A3A31, on-primary #F7F4EA → #14201A, text #1E2A23 → #EDEBE0, text-muted #6F776B → #9AA597, line #E2DDCD → #2C3A33, accent → #D9A066, danger → #E0867A, danger-soft → #3A2420, warning → #E0B45A, warning-soft → #3A3018. Di Figma token gelap ada di koleksi terpisah "KAWAL Gelap" (paket Figma ini hanya boleh 1 mode per koleksi); di kode cukup satu `tokens.ts` dengan skema terang/gelap.
- Ciri mode gelap: kartu "Kelas berikutnya" dan tombol utama menjadi hijau muda dengan teks gelap (bukan hijau tua), sehingga tetap menonjol di latar hijau-hitam. Kalau pemilik mau gelap yang lebih berbeda untuk fitur utama (mis. aksen lain), katakan.
- **Pilihan font** (di layar Tampilan, bagian "Font" di bawah palet; terang `20:3613`, gelap `20:3679`): enam kotak 3x2, tiap kotak "Aa" dengan fontnya sendiri + nama: Bawaan (Poppins + DM Sans), Nunito, Manrope, Lora (serif), Mono (JetBrains Mono), Mudah dibaca (Atkinson Hyperlegible, untuk keterbacaan). Terpilih = bingkai 2 px primary. Daftar font masih usulan; hanya mengganti font isi/judul, bukan ukuran. Perlu dipastikan lisensi dan bundel font di Expo (`expo-font`) saat implementasi.
- Belum digambar dalam gelap: layar lain (Mata kuliah, form, sheet, dialog, Pengaturan dll.) akan disamakan lewat kode.

## Logo dan splash (mulai 2026-12-20; logo dulu, splash menyusul)
- **Logo yang dipakai: "K penggaris" yang disetujui di Claude Design** (papan F, `design-refs/splash/Logo.dc.html`, aset `design-refs/svg/kawal-k-penggaris.svg`): batang penggaris kuning dengan empat garis ukur, lengan K menyambung tanpa celah dan SATU warna kuning (#FFD84D) yang sama dengan penggaris, titik merah (#FF705D) di ujung lengan atas. Emblem lama berwarna-warni (kotak biru periwinkle dengan lengan putih, `docs/assets/logo.svg`) TIDAK dipakai lagi.
- Digambar di Figma: frame `Logo KAWAL` `20:4209` (x19000): tampilan di latar terang, latar gelap, dan ukuran 96/64/40/24. Logo juga dipasang di layar Tentang (menggantikan kotak kosong). Garis ukur tetap hitam #171717 seperti SVG aslinya (aturan "SVG asli, jangan diubah").
- **Revisi dari pemilik (SUDAH tergambar di Figma, termasuk di layar Tentang)**: (1) latar panel gelap logo HITAM polos (#000000), bukan hijau-hitam; (2) bentuk K diganti jadi K biasa yang seimbang: lengan atas dan kaki bawah simetris terhadap tengah batang (sudut sama), bukan bentuk "<" yang tidak seimbang. Poligon K usulan: `360,455 500,220 680,220 507,510 680,800 500,800 360,565` (batang dan titik merah tetap).
- **Revisi kedua dari pemilik (SUDAH tergambar)**: titik merah DIHAPUS; K digambar sebagai SATU bentuk (satu poligon, bukan batang + lengan terpisah) seperti mengetik huruf K; lengan atas tidak lagi menjorok ke kanan. Poligon K (satu warna #FFD84D, sudut dibulatkan 10 px) di viewBox `200 210 420 600`: `210,220 360,220 360,430 470,220 620,220 468,510 620,800 470,800 360,590 360,800 210,800`; garis ukur hitam #171717 di batang (4 garis, x 242-306, y 330/450/570/690). Akibatnya logo cukup tampak seperti penggaris. SVG asli di `design-refs/svg/kawal-k-penggaris.svg` sudah TIDAK sama dengan desain ini (perlu diganti saat implementasi).
- **Revisi ketiga dari pemilik (SUDAH tergambar)**: sudut antara batang "|" dan lengan "<" dilebarkan (celah V lebih terbuka, sudut lengan ±36° dari batang) dan bentuk dibuat tidak kaku: tepi dalam dan luar lengan melengkung halus, sudut membulat. Jalur SVG satu bentuk di viewBox `196 206 470 608`: `M222 232 L350 232 L350 430 Q400 360 505 232 L640 232 Q530 372 440 510 Q530 648 640 788 L505 788 Q400 660 350 590 L350 788 L222 788 Z` (isi dan garis tepi #FFD84D tebal 24, join bulat). Garis ukur jadi enam, panjang-pendek bergantian (x 246-318 dan 246-284, y 320 sampai 720 tiap 80, tebal 14, #171717).
- **Revisi keempat dari pemilik (SUDAH tergambar; menggantikan jalur SVG revisi ketiga)**: sudut masih "ngotak", minta huruf yang lebih asik dan santai. K sekarang memakai huruf **Fredoka Bold** (bulat, ramah), diubah jadi vektor (outline) supaya tidak butuh font terpasang, satu warna #FFD84D, dengan enam garis ukur penggaris hitam (#171717, ujung bulat) panjang-pendek bergantian di batangnya. Dipilih dari empat kandidat (Fredoka, Baloo 2, Nunito Black, Quicksand). Master vektor ada di Figma sebagai `Logo K master` (di atas kanvas, x19450 y-400), ukuran 212 x 288. Implementasi: ekspor SVG dari master itu, JANGAN pakai font saat render. Lisensi Fredoka: SIL Open Font License (perlu dicek saat dipakai).
- Belum dikerjakan: ikon app (launcher) dari logo ini, wordmark KAWAL (di papan lama memakai Bricolage Grotesque 800), dan splash screen (daftar acuan lama: `design-refs/splash/Daily.dc.html`, `Story.dc.html`, bergaya neo-brutalism, perlu dipikir ulang). Pertanyaan: apakah titik merah dipertahankan, dan apakah berkas logo lama di repo (docs/assets, site/img, svg/) boleh dihapus.

## Detail jadwal Kalender (draf, frame `Kalender (detail jadwal)`)
- Sheet dari bawah di atas tirai 35% (gaya sama dengan pemilih tanggal/jam), Kalender tetap terlihat di belakang. Isi: pegangan, jenis (Kuliah/Praktikum/Ujian, teks muted), judul matkul, hari-tanggal + jam; baris Tempat, Dosen, Pengulangan (label muted kiri, nilai tebal kanan); tombol "Ubah jadwal" (primary), "Batalkan hari ini" (garis tipis), tautan "Hapus jadwal" (teks muted, kecil).
- Aksi mengikuti fitur lama (jadwal bisa dibatalkan per hari, diubah, dihapus). Siswa: baris Tempat disembunyikan, "Dosen" jadi "Guru".
- **Konfirmasi hapus** (frame `Kalender (hapus jadwal)`): dialog di tengah, di atas sheet detail yang diredupkan lagi. "Hapus jadwal ini?", ringkasan jadwal, tombol "Hapus hari ini saja" (garis tipis), "Hapus semua pertemuan" (merah `danger`, aksi tak bisa dibalik), "Batal" (teks muted). Untuk jadwal sekali (tidak berulang) cukup satu tombol hapus + Batal (belum digambar). Warna danger masih usulan.

## Catatan implementasi
- Urutan kerja menurut AGENTS.md: perbarui `src/theme/tokens.ts` dulu, lalu layar, satu layar per sesi.
- Token font dan bayangan belum ada di file Figma; judul sapaan Beranda memakai Poppins, teks kecil DM Sans. Nilai ukuran dan bayangan tanyakan ke pemilik.

## Pertemuan per mata kuliah (draf 2026-12-23, frame `Pertemuan 1` sampai `Pertemuan 5`, x0-1720 y18000)

Status: baru desain, menunggu persetujuan pemilik. Implementasi direncanakan terpisah.

- `Pertemuan 1`: Detail mata kuliah + seksi Pertemuan (dua terbaru, "Lihat semua pertemuan").
- `Pertemuan 2`: Daftar pertemuan (nomor, judul, tanggal, isi, penanda penting/selesai, tombol Tambah pertemuan).
- `Pertemuan 3`: Detail pertemuan (Penting, Tandai selesai, Catatan, Tautan, File di HP, Tugas, Tambah ke pertemuan).
- `Pertemuan 4`: Lembar tambah (File dari HP, Foto, Tautan, Tugas).
- `Pertemuan 5`: Hari Senin di Kalender (nomor pertemuan di kartu kelas, "Tugas jatuh tempo hari ini"; kalender dalam keadaan tersembunyi/digulir).

Rencana penyimpanan (pemilik, sementara): file lampiran disimpan di penyimpanan HP; cadangan Drive hanya data penting, file lampiran tidak ikut.

Belum diputuskan: apakah nomor pertemuan dibuat otomatis dari jadwal mingguan (usulan); apakah catatan dan tautan ikut cadangan (usulan: ikut).

Belum digambar: keadaan kosong, form tautan/catatan/pertemuan, hapus lampiran, versi Pelajaran (siswa), mode gelap.

### Ikon tautan menyesuaikan sumbernya (permintaan pemilik 2026-12-23)

Bentuk layar `Pertemuan 1` sampai `Pertemuan 5` sudah disetujui pemilik (2026-12-23).

Saat tautan ditempel, ikon dan nama sumbernya dipilih otomatis dari alamat (domain), tanpa internet:

| Alamat | Ikon | Label |
|---|---|---|
| `youtube.com`, `youtu.be` | logo YouTube | YouTube |
| `drive.google.com` | logo Google Drive | Google Drive |
| `docs.google.com/document`, `/spreadsheets`, `/presentation`, `/forms` | logo Docs, Sheets, Slides, Forms (usulan) | Google Docs, dst. |
| `google.com` dan layanan Google lain | logo Google | Google |
| selain di atas | ikon tautan biasa | nama domain |

- Cocokkan nama domain persis (atau subdomainnya), bukan sekadar teks yang terkandung, agar `youtube.com.situs-lain.com` tidak dianggap YouTube.
- Judul tautan bisa diisi atau diubah pengguna; ikon tetap mengikuti alamat.
- Logo merek dipakai sebagai file SVG resmi di `design-refs/svg/` (AGENTS.md aturan 5), tidak digambar ulang atau diwarnai ulang. File-nya belum ada; ikon di Figma masih pengganti.
- Belum diputuskan: sumber lain (mis. Google Classroom, Zoom, WhatsApp).

### Form dan keadaan kosong (2026-12-23, frame `Pertemuan 6` sampai `Pertemuan 9`, x0-1290 y19300)

- `Pertemuan 6`: form Tambah tautan (alamat, sumber terdeteksi otomatis, judul opsional, Simpan).
- `Pertemuan 7`: form Tulis catatan.
- `Pertemuan 8`: daftar pertemuan kosong.
- `Pertemuan 9`: detail pertemuan kosong.

Menunggu persetujuan pemilik. Polesan 2026-12-23: tombol Simpan menempel di bawah, kolom catatan mengisi layar, ikon sumber di ubin sendiri, keadaan kosong diberi chip Catatan, Tautan, File (hanya keterangan, bukan tombol). Tombol Reset disembunyikan di kedua form.

Belum digambar: keadaan galat (tautan kosong atau tidak valid), form tambah atau ubah pertemuan, hapus lampiran, versi Pelajaran (siswa), mode gelap.

### File gagal disimpan (permintaan pemilik 2026-12-23, frame `Pertemuan 10` dan `Pertemuan 11`, x0-430 y20300)

Lampiran disimpan di HP, jadi "upload" berarti menyalin file ke penyimpanan app.

- `Pertemuan 10`: detail pertemuan dengan baris file sedang disalin (bilah progres) dan baris gagal (Coba lagi, Hapus).
- `Pertemuan 11`: dialog penyimpanan HP penuh (Coba lagi, Batal).

Untuk implementasi (usulan): kalau gagal, salinan setengah jadi dihapus dan file asli tidak disentuh; isi lain di pertemuan tetap aman; baris gagal tidak dihitung di jumlah file; kalau app ditutup saat menyalin, baris muncul sebagai gagal saat dibuka lagi. Penyebab lain (file terlalu besar, izin ditolak) memakai baris gagal yang sama dengan teks berbeda.

Menunggu persetujuan pemilik.

## Gaya navigasi: dua pilihan (permintaan pemilik 2026-12-23, desain menunggu persetujuan)

- Figma baris y25000: `Navigasi 1 Pilih gaya` (`44:3009`, bagian "Gaya navigasi" di Tampilan), `Navigasi 2 Beranda menyatu` (`44:3099`), `Navigasi 3 Tugas menyatu` (`44:3149`), sumber `Navbar menyatu` (`44:3300`).
- Melayang: pil di bawah dengan tombol + di kanan (desain sekarang). Menyatu: bilah penuh menempel di bawah, tombol + di tengah menonjol.
- Gaya lain bisa ditambah nanti: simpan pilihan sebagai daftar gaya, bukan sakelar ya/tidak.
- Menggantikan usulan "satu gaya saja" di `Planing-next-update.md`.
- Belum diputuskan: gaya bawaan; apakah bilah menyatu juga sembunyi saat diam atau digulir.

### Tambahan 2026-12-23 (pilihan pemilik)

- Bentuk bilah menyatu: cekungan di bawah tombol + (pilihan A). Menggantikan bilah rata `44:3300`.
- Posisi tombol + bisa dipilih Kiri atau Kanan, khusus gaya Melayang (untuk pengguna kidal). Gaya Menyatu selalu di tengah. Pemilih ada di `44:3009`.
- Sumber: cekungan `44:3935` (celah diperlebar dan diberi bayangan lembut); Melayang tombol kiri `44:3809`. Contoh layar: menyatu `44:3099` dan `44:3149`, melayang kiri `44:3810`.
- Tab terpilih sama di semua gaya navbar: pil `primary` berisi ikon dan nama; tab lain ikon saja (permintaan pemilik 2026-12-23).
- Popup Tambah untuk tombol + di tengah (gaya Menyatu): `Navigasi 5 Tambah tombol tengah` (`44:4097`). Isi sama dengan `Kalender (tambah)`; panel di tengah, ekor menunjuk ke tombol x, navbar ikut diredupkan.
- Popup Tambah untuk Melayang dengan + di kiri: `Navigasi 6 Tambah tombol kiri` (`44:4333`), cermin dari popup kanan.
- Pratinjau di pemilih mengikuti pilihan: tombol di kiri saat Kiri dipilih (`Navigasi 1b`, `44:4497`); kartu Menyatu menggambar cekungan.
