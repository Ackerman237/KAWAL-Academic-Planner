# Rencana tutorial KAWAL

**Sudah dibuat 2026-12-24 (tahap 4.4).** Yang jadi dan yang belum: `design-refs/kawal-tutorial-4.4.md`.

Dibuat 2026-12-20. Diagram: frame Figma `Peta tutorial (rencana)` `23:7461` (x20400 y7000).

**DISETUJUI pemilik (2026-12-20)**: pembagian tiga lapis (tur awal ±7 fitur, tips kontekstual ±14, bantuan selalu ada) dan Misi pertama.

## Status layar contoh: GAMBARAN KASAR SAJA (keputusan pemilik 2026-12-20)
Pemilik setuju layar di bawah sebagai gambaran kasar, TIDAK setuju sebagai desain final: sorotan tidak rapi, kartu masih banyak kekurangan. Jangan dijadikan acuan visual saat implementasi. Desain final tutorial harus digambar ulang dengan standar lebih tinggi. Daftar yang harus dibenahi pada versi final:
- Sorotan: lubang mengikuti bentuk asli elemen (lingkaran untuk +, kapsul untuk tab), tepi lubang halus (bukan empat persegi tirai), cincin tipis dengan cahaya lembut, denyut pelan; tirai satu lapis utuh dengan lubang sungguhan.
- Kartu: hierarki jelas (penanda langkah berupa titik, judul, isi, tombol), ukuran dan jarak konsisten dengan komponen `ui/`, panah/ekor yang menempel ke sorotan, tidak menutupi elemen yang disorot, ada ilustrasi atau ikon kecil bila perlu.
- Penanda kemajuan berbentuk titik atau batang kecil, bukan hanya teks "Langkah n dari 6".
- Variasi posisi kartu (atas atau bawah) sesuai ruang, dan keadaan terang dan gelap.
- Tombol: Lanjut sebagai utama, Lewati tur sebagai tautan, tombol kembali pada langkah 2 ke atas.
- Gelembung tips: lebih ringkas, ekor halus, ikon kecil, animasi masuk; Misi pertama dan Pusat bantuan juga dirapikan.

## Desain tutorial versi final (usulan, menunggu persetujuan; Figma baris y9000, x20400, jarak 430)
Menggantikan layar kasar di bawah. Perbaikan utama: lubang sorotan sungguhan (tirai satu lapis dengan lubang hasil pengurangan bentuk, bukan empat persegi), mengikuti bentuk elemen (persegi sangat membulat untuk kartu, kapsul untuk tab, lingkaran untuk tombol +), cincin kuning dengan cahaya lembut dan cincin denyut tipis; kartu bergaya komponen app (radius 28, bayangan lembut, ikon dalam kotak primary-soft, penanda kemajuan berupa titik panjang-pendek, judul Poppins, isi DM Sans, tombol Lanjut berpanah, tombol kembali bulat, tautan Lewati tur); ekor kecil yang menempel ke sorotan; kartu diletakkan di atas atau di bawah sasaran agar tidak menutupinya.
| Layar | Id Figma |
|---|---|
| Tutorial final 1 Tur: Kelas berikutnya (kartu di bawah sorotan) | `23:8169` |
| Tutorial final 2 Tur: Mata kuliah (kartu di atas sorotan tab, ada tombol kembali) | `23:8245` |
| Tutorial final 3 Tur: Tombol + (sorotan lingkaran) | `23:8325` |
| Tutorial final 4 Tur gelap: Mata kuliah | `23:8405` |
| Tutorial final 5 Tips: Kalender (gelembung hijau tua, ikon geser, pegangan kartu menyala, tombol "Mengerti", titik 1 dari 2) | `23:8589` |
| Tutorial final 6 Beranda baru: Misi pertama (cincin kemajuan 1/3, tiga butir, butir aktif disorot dengan tombol Mulai, tombol tutup) dan keadaan kosong | `23:8779` |
| Tutorial final 7 Pusat bantuan (pencarian, kartu Ulangi tur awal, topik berkelompok dengan penanda Baru dan centang) | `23:8868` |
Catatan: ekor di sorotan bawah-ke-atas masih tipis; panah ditunjukkan terutama oleh letak kartu dan cincin; animasi (masuk kartu, denyut cincin 1,2 detik, gelembung muncul dari ekor) ditentukan saat implementasi dengan sistem gerak splash/UI. Baris "Bantuan" di Pengaturan belum digambar.

## Tutorial saat data masih kosong dan saat diulang (pertanyaan pemilik; cara dua varian DISETUJUI pemilik 2026-12-20)
Masalah: tur awal berjalan saat semua kosong (tidak ada kartu untuk disorot), sedangkan "Ulangi tur awal" berjalan saat data sudah ada. Konsepnya sama, tetapi sasaran sorotan, bentuk lubang, dan teksnya berbeda.
**Prinsip**: satu daftar langkah, dua varian per langkah (kosong dan terisi), dipilih otomatis dari data saat langkah tampil. Tidak membuat data palsu; yang disorot selalu elemen asli yang ada di layar pada saat itu (kartu isi, atau kartu keadaan kosong).
| Langkah | Varian kosong (pengguna baru) | Varian terisi (ulangi tur) |
|---|---|---|
| 1 Beranda | sorot kartu **Misi pertama** (kartu besar membulat); teks "Mulai dari misi pertama" | sorot kartu **Kelas berikutnya** (atau kartu Tugas terdekat bila tidak ada kelas hari ini) |
| 2 Mata kuliah | buka layar Mata kuliah kosong; sorot tombol **Tambah mata kuliah** (kapsul); langkah ketuk, tur menunggu sampai mata kuliah pertama tersimpan | sorot **kartu mata kuliah pertama** dan tombol tambah; langkah tombol Lanjut |
| 3 Tombol + | sorot panel menu dengan butir bergembok (Tugas, Jadwal, Ujian terkunci, Kegiatan pribadi terbuka) | sorot panel menu semua terbuka |
| 4 Kalender | sorot kartu bulan polos dan keadaan "belum ada kegiatan" | sorot hari bertitik dan item linimasa pertama |
| 5 Tugas | sorot kartu **Belum ada tugas** (kartu besar) | sorot kartu tugas pertama dan kotak centangnya |
| 6 Profil dan Pengaturan | sama (avatar/menu selalu ada) | sama |
**Mesin**: tiap langkah mendefinisikan `targets: { empty: id, filled: id }` dan salinan teks `body.empty` / `body.filled`; pemilih varian membaca jumlah data (mata kuliah, jadwal, tugas) lewat repositori (bukan di layar). Bila sasaran varian terpilih tidak ada di layar (belum terpasang atau tergulir), langkah menunggu 300 ms lalu mengulang ukur; jika tetap tidak ada, langkah dilewati dan dicatat. Bentuk lubang mengikuti bentuk elemen hasil ukur (kartu membulat, kapsul, lingkaran), sehingga otomatis berbeda antar varian. Setelah pengguna menambah data di tengah tur (mis. mata kuliah pertama), langkah berikutnya otomatis memakai varian terisi.
**Layar kosong versi akhir (Figma baris y10000, x20400, jarak 430)**: `Tutorial kosong 1 Beranda: Misi pertama` `23:8998`; `Tutorial kosong 2 Mata kuliah: tombol tambah` `23:9117` (layar Mata kuliah kosong baru, kartu kosong dengan ikon, teks, dan tombol "Tambah mata kuliah"; langkah ketuk memakai chip "Ketuk yang menyala" menggantikan tombol Lanjut); `Tutorial kosong 3 Menu tambah terkunci` `23:9299`; `Tutorial kosong 4 Tugas` `23:9434` (kartu "Belum ada tugas"). Keadaan kosong Mata kuliah dan Tugas ini BARU (sebelumnya belum didesain). Kalender kosong belum digambar.
Tour ulang (terisi) memakai layar final bagian atas (kartu Kelas berikutnya, tab Mata kuliah, tombol +, Kalender, Tugas).

## Layar contoh kasar (DIGANTIKAN oleh versi final di atas; Figma baris y8000, x20400, jarak 430)
- `Tutorial 1 Tur awal: Mata kuliah` `23:7603`: tirai gelap 62% dengan lubang di tab Mata kuliah, cincin kuning, kartu langkah ("Langkah 2 dari 6", judul, isi, "Lewati tur", tombol Lanjut).
- `Tutorial 2 Tur awal: Tombol +` `23:7666`: sorotan di tombol +; teks mengajak menekan (langkah interaktif).
- `Tutorial 3 Beranda pengguna baru (Misi pertama)` `23:7729`: kartu "Misi pertama" (1 dari 3 selesai, batang kemajuan, tiga butir, tombol tutup) dan keadaan kosong "Belum ada kelas hari ini". Keadaan kosong Beranda ini BARU (sebelumnya belum didesain).
- `Tutorial 4 Tips kontekstual (Kalender)` `23:7803`: gelembung hijau tua berpanah di atas Kalender: "Geser kartu ke atas", tombol kuning "Mengerti", "1 dari 2".
- `Tutorial 5 Pusat bantuan` `23:7986`: tombol "Ulangi tur awal", daftar topik (yang sudah dibaca bercentang, abu), "Atur ulang semua tips".
Catatan: baris "Bantuan" perlu ditambahkan ke layar Pengaturan (belum digambar). Panah kartu di tur awal belum rapi (hanya sorotan dan kartu); detail panah ditentukan saat implementasi.

## Kondisi sekarang (dari kode)
- `src/domain/tutorial.ts`: satu tur 7 langkah sorotan (Beranda, tombol header, Agenda, tombol +, menu tambah, Tugas, Mata kuliah), teks satu kalimat per langkah, satu penanda "sudah lihat" (`tutorialRepo`, kunci `app_has_seen_tutorial_v1`). Sorotan memakai ukuran asli elemen (`tutorialTargets.ts`) dan sebagian langkah meminta pengguna menekan elemen aslinya (`route`, `menuOpen`).
- Masalah: hanya sebagian fitur tersentuh, teksnya terlalu pendek untuk menjelaskan "kenapa", tidak ada tur untuk fitur yang muncul belakangan (Mendesak, bentrok, pengulangan, pengingat, backup, semester), tidak bisa dibuka lagi per topik, dan menu tambah punya bagian bergembok ("terbuka setelah ada mata kuliah") yang membuat pengguna baru buntu.

## Gagasan: tiga lapis, bukan satu tur panjang
Dari kira-kira 22 fitur, hanya yang dibutuhkan agar app bisa dipakai diajarkan di awal (±7). Sisanya diajarkan sekali, saat pertama kali pengguna membuka atau memakainya (±14). Sisanya selalu bisa dibaca ulang.

### Lapis 1: Tur awal (sekali, ±70 detik)
Muncul setelah onboarding, saat pertama masuk Beranda. Urutan memperhitungkan fitur bergembok: mata kuliah dulu.
1. **Beranda**: kelas berikutnya dan tugas terdekat.
2. **Mata kuliah / Pelajaran**: mulai dari sini; pengguna langsung menambah satu (langkah interaktif, bukan hanya membaca).
3. **Tombol +**: tambah jadwal, tugas, ujian (sorot tombol asli; tekan untuk lanjut seperti sekarang).
4. **Kalender**: lihat jadwal per tanggal.
5. **Tugas**: centang yang selesai.
6. **Profil dan Pengaturan**: lengkapi data diri, atur tampilan.
Ditambah **Misi pertama**: kartu kecil di Beranda dengan tiga butir (tambah mata kuliah, tambah jadwal, tambah tugas) dan batang kemajuan; hilang sendiri bila selesai atau ditutup. Ini mengganti kebingungan "lalu harus apa" dengan tindakan nyata.

### Lapis 2: Tips kontekstual (sekali per fitur, pemicu otomatis)
Gelembung kecil dengan panah, tanpa menggelapkan layar, satu atau dua kalimat, tombol "Mengerti". Pemicu dan isi:
1. Kalender pertama dibuka: geser kartu bulan untuk beralih minggu dan bulan.
2. Ketuk jadwal pertama: ubah, batalkan hari ini, hapus.
3. Pindah bulan: tombol "Hari ini" muncul.
4. Tugas pertama dibuka: arti Aktif, Mendesak (terlambat atau tenggat 48 jam), Selesai.
5. Centang tugas pertama: bisa dibatalkan.
6. Form jadwal pertama dibuka: pengulangan, dan peringatan bentrok.
7. Bentrok pertama terjadi: cara menyelesaikannya.
8. Form ujian pertama dibuka: mode Ujian atau Praktikum.
9. Form tugas pertama dibuka: prioritas dan pengingat.
10. Detail mata kuliah pertama dibuka: jadwal dan tugas per mata kuliah.
11. Pengingat pertama aktif: izin notifikasi dan alarm layar penuh.
12. Backup pertama dibuka: cadangan ke Drive atau berkas (enkripsi dihapus 2026-12-20).
13. Semester pertama dibuka: tekan lama untuk hapus, jadikan aktif.
14. Tampilan pertama dibuka: mode, palet warna, font.
Fitur yang cukup jelas sendiri tidak diberi tutorial (mis. tombol kembali, Bahasa).

### Lapis 3: Bantuan (selalu ada)
- **Pusat bantuan** di Pengaturan: semua topik tur dan tips, bisa dibaca ulang.
- Tombol **?** kecil di layar yang rumit (Kalender, Tugas) membuka tips layar itu.
- **Ulangi tur awal** dan **Atur ulang semua tips** (Pengaturan).
- **Apa yang baru**: setelah pembaruan, hanya fitur baru yang diajarkan (tur kecil), tidak mengulang yang lama.

## Aturan agar tidak mengganggu
- Tur awal hanya setelah onboarding selesai dan Beranda tampil; tidak pernah saat splash atau onboarding.
- Tips kontekstual: maksimal satu tips per kunjungan layar, maksimal dua per sesi aplikasi, tidak muncul bersamaan dengan dialog, lembar, atau pemilih tanggal; bila bertabrakan, ditunda ke kunjungan berikutnya.
- Setelah "Mengerti" tidak muncul lagi (disimpan per tips); menutup dengan geser dihitung sama.
- Selalu bisa dilewati; "Lewati tur" pada tur awal, tidak ada penalti.
- Hemat gerak: tanpa animasi panah; teks tetap.
- Teks: judul maksimal 4 kata, isi maksimal 2 kalimat, menjelaskan manfaat ("Biar tidak lupa…"), bukan sekadar nama tombol. Istilah mengikuti jenjang (Pelajaran/Mata kuliah, Guru/Dosen).

## Data dan kode (belum dikerjakan)
- `src/domain/tutorial.ts`: daftar tips sebagai data (id, lapisan, pemicu: `screen-first-open`, `first-use`, `event`, prioritas, kunci teks), bukan if di layar. `TUTORIAL_STEPS` tetap untuk tur awal dan diperluas (langkah profil/pengaturan, mata kuliah interaktif).
- `tutorialRepo`: penanda per tips (`tutorial_seen_<id>`) dan kemajuan Misi pertama; tetap kompatibel dengan kunci lama (pengguna lama dianggap sudah melihat tur awal).
- Komponen tips (gelembung) di `src/components/ui/` dipakai ulang; `KawalCoachmark.tsx` tetap untuk tur awal.
- Tampilan: gelembung berbingkai gaya baru (krem, bingkai tipis, panah kecil), tombol "Mengerti" teks hijau; tur awal tetap sorotan gelap seperti sekarang tetapi dengan warna hijau tua.
- Teks di `id.ts` dan `en.ts`.

## Pertanyaan untuk pemilik
1. Setuju pembagian tiga lapis (±7 fitur di awal, ±14 kontekstual, sisanya bantuan)?
2. Misi pertama di Beranda (tiga butir) mau dipakai?
3. Mau saya gambar layar contoh: sorotan tur awal, gelembung tips, kartu Misi pertama, dan Pusat bantuan?
