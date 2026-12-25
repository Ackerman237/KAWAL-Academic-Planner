# Widget layar utama

Enam belas widget dalam enam bagian (Jadwal, Tugas, Foto dan bingkai, Runtutan, Tambah cepat, Kombinasi). Daftarnya ada di `WIDGET_SECTIONS` (`src/domain/widget.ts`), galerinya di Pengaturan > Widget. Storyboard awal: `design-refs/widget/contoh-widget.html`.

## Cara kerja
1. App merangkum datanya jadi satu potret JSON (`src/features/widget/widgetSnapshot.ts`): jadwal 14 hari, tugas, profil, runtutan, warna terang dan gelap, teks, dan gambar SVG. Dikirim saat app dibuka dan saat ditinggalkan (`useWidgetSync.ts`).
2. Android menyimpannya di `files/widget/snapshot.json`, lalu menggambar tiap widget jadi satu gambar (`android/.../widget/WidgetDesigns.kt`), supaya font, Kayo, dan bingkai foto sama persis dengan app.
3. Yang bergantung waktu (kelas berikutnya, terlambat, sapaan) dihitung Android sendiri. Widget digambar ulang tepat saat isinya berubah: kelas mulai atau selesai, tenggat lewat, ganti sapaan, tengah malam. Kalau app tidak dibuka lebih dari 14 hari, jadwalnya habis sampai app dibuka lagi.

## Alur ketukan
Aturannya: ketukan membuka tempat yang menjelaskan lebih lanjut apa yang diketuk. Mencentang dan mencatat tugas selesai di layar utama tanpa membuka app; jenis lain butuh form lengkap.

| Bagian | Yang diketuk | Yang terbuka |
|---|---|---|
| Jadwal | Berikutnya, Berikutnya mini | Kalender di tanggal kelas itu |
| Jadwal | Hari ini | Kalender hari ini |
| Tugas | Judul widget, Sisa tugas | Daftar tugas |
| Tugas | Nama tugas | Tugas itu |
| Tugas | Lingkaran | Tidak membuka app: dicentang, bisa diurungkan 5 detik |
| Tugas | Tombol plus | Jendela kecil "Catat tugas" di atas layar utama |
| Foto dan bingkai | Kartu saya, Foto berbingkai, foto di Sapaan dan Ringkasan | Profil |
| Foto dan bingkai | Kelas di Sapaan | Kalender di tanggal kelas itu |
| Foto dan bingkai | Bingkai berikutnya | Pilihan bingkai |
| Runtutan | Keduanya, juga pil api di Kartu saya dan Ringkasan | Lembar runtutan di Beranda |
| Tambah cepat | Tugas, Catat tugas | Jendela kecil "Catat tugas" |
| Tambah cepat | Praktikum, Ujian, Pribadi | Form isiannya |
| Tambah cepat | Kayo | Menu Tambah |
| Semua | Salam | Beranda |
| Semua | "Isi jadwalmu dulu" | Form mata kuliah |
| Semua | "Buka KAWAL untuk mengisi widget ini" | Beranda |

Tautannya ada di awal `WidgetDesigns.kt`. "/?open=flame" dibaca Beranda, "/?add=..." dibaca `TabsLayoutScreen`.

## Mencentang tugas dari widget
- Ketuk lingkaran: tugas dicoret dan bisa diurungkan 5 detik. Setelah itu barisnya hilang dan pengingatnya dibatalkan.
- Basis data TIDAK ditulis dari Kotlin, karena berkasnya dipegang SQLite milik app. Centangnya antre di `WidgetDone` dan dicatat app saat dibuka, dengan jam mencentang yang sebenarnya.
- Api runtutan di widget langsung menyala; app menghitung ulang saat dibuka.

## Membuka app dari widget
- Animasi pembuka harian dilewati (`skipsSplash`): app langsung ke layar tujuan. Onboarding dan cerita pembuka pertama tetap tampil.
- `MainActivity.onNewIntent` menyimpan tautan terbaru, supaya app yang dihidupkan ulang Android tidak membuka layar lama.
- Efek yang memanggil `router` saat layar baru dipasang wajib menunggu `useRouterReady`; saat app dihidupkan dari widget, navigasi belum siap dan expo-router melempar galat.
- Pergantian palet, font, dan mode dikirim ke widget begitu dipilih, bukan saat app ditinggalkan.

## Mencatat tugas dari widget
- `QuickAddActivity` hanya meminta nama dan tenggat. Bawaannya sama dengan form "Tugas baru": pukul 23:59, prioritas sedang, pengingat 3 jam sebelumnya. Mata kuliahnya kosong dan bisa dilengkapi di app.
- Tugasnya antre di `WidgetAdded` dan langsung tampil di widget. App memasukkannya ke basis data seketika bila masih hidup di latar belakang, atau saat dibuka.
- Selama masih antre, pengingatnya dikirim Android sendiri (`WidgetAdded.remind`).
- Tanpa semester aktif, tombolnya membuka app.

## Menambah atau mengubah widget
Perbarui bersama: `src/domain/widget.ts`, `WidgetKinds.kt`, `WidgetDesigns.kt`, `res/xml/widget_*.xml`, `AndroidManifest.xml`, `widget_strings.xml` (ID dan EN, sama dengan `widget` di `src/i18n/locales`), dan gambar contohnya. `tests/domain/widget.test.ts` memeriksa semuanya cocok.

Jangan ganti nama kelas `...Widget` di Kotlin setelah rilis: widget yang sudah dipasang pengguna akan hilang.

## Gambar contoh di daftar widget HP
Ada di `res/drawable-nodpi/widget_preview_*.webp`, digambar app debug dari data contoh:
1. `JAM=2026-12-28T08:20 node --experimental-strip-types design-refs/widget/contoh-data.mjs penuh` menghasilkan potret contoh.
2. Taruh di `files/widget/snapshot.json` lewat `adb shell run-as com.syukron.academicplanner.debug`, selagi app terbuka.
3. Buka Pengaturan > Widget. Gambarnya muncul di `cache/widget/`; ambil dan ubah ke WebP.

Keadaan lain untuk diuji: `ramai` (judul panjang, terlambat, ujian), `kosong`, dan `baru` (belum ada mata kuliah).
