<div align="center">

  <img src="docs/assets/logo.png" alt="KAWAL Logo" width="128" height="128" />

  # KAWAL: Academic Planner
  ### Kalender & Jadwal Akademik
  *Kawal studimu, tuntas tepat waktu.*

  <p align="center">
    Jadwal, tugas, dan pengingat untuk mahasiswa dan pelajar. Tenang dilihat, jalan tanpa internet, dan ditemani Kayo.
  </p>

  <p align="center">
    <img src="https://img.shields.io/badge/Platform-Android-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Android" />
    <img src="https://img.shields.io/badge/React_Native-0.76.6-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React Native" />
    <img src="https://img.shields.io/badge/Expo-SDK_52-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo" />
    <img src="https://img.shields.io/badge/TypeScript-5.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/SQLite-Offline_First-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
    <img src="https://img.shields.io/badge/Tests-360%2F360_Passing-brightgreen?style=for-the-badge&logo=vitest&logoColor=white" alt="Tests" />
  </p>

  <p align="center">
    <a href="#tentang-kawal">Tentang</a> •
    <a href="#tangkapan-layar">Preview</a> •
    <a href="#fitur-utama">Fitur</a> •
    <a href="#desain">Desain</a> •
    <a href="#arsitektur--teknologi">Arsitektur</a> •
    <a href="#panduan-instalasi--menjalankan">Instalasi</a> •
    <a href="#dokumentasi-teknis">Dokumentasi</a>
  </p>
</div>

---

## Tangkapan Layar

> Diambil langsung dari aplikasi di HP Android, memakai data contoh dan palet bawaan (Hutan).

### Mulai dan jadwal harian
| Cerita pembuka | Beranda | Kalender | Tugas |
|:---:|:---:|:---:|:---:|
| <img src="gambar-preview/kayo.jpeg" width="200" alt="Akhir cerita pembuka: Kayo menyapa di bawah tulisan KAWAL"/> | <img src="gambar-preview/beranda.jpeg" width="200" alt="Beranda dengan sapaan, kartu ujian terdekat, dan tugas terdekat"/> | <img src="gambar-preview/kalender.jpeg" width="200" alt="Kalender bulan dan linimasa kegiatan hari ini"/> | <img src="gambar-preview/tugas.jpeg" width="200" alt="Daftar tugas aktif menurut tenggat dan prioritas"/> |

### Mata kuliah dan pengaturan
| Mata kuliah | Detail mata kuliah | Pengaturan | Tampilan |
|:---:|:---:|:---:|:---:|
| <img src="gambar-preview/mata-kuliah.jpeg" width="200" alt="Daftar mata kuliah dengan dosen, ruang, jam, dan SKS"/> | <img src="gambar-preview/detail-mata-kuliah.jpeg" width="200" alt="Detail Basis Data: jadwal berikutnya, pertemuan, dan tugas"/> | <img src="gambar-preview/pengaturan.jpeg" width="200" alt="Pengaturan yang dikelompokkan menurut keperluan"/> | <img src="gambar-preview/tampilan.jpeg" width="200" alt="Pilihan mode, palet warna, dan font"/> |

---
## Tentang KAWAL

Kata **"KAWAL"** berakar dari kultur perjuangan mahasiswa Indonesia—bermakna mendampingi, mengawasi target agar tidak melenceng, dan memastikan seluruh rencana studi tuntas hingga garis akhir.

Namanya juga singkatan dari **KA**lender dan jad**WAL**. Aplikasi ini dibangun untuk mahasiswa dan pelajar yang membutuhkan jadwal yang cepat, bebas iklan, tidak bergantung terus-menerus pada koneksi internet, dan mudah dibaca. **KAWAL** hadir dengan filosofi **Offline-First**, data tersimpan 100% di perangkat pengguna secara aman.

### Visi
> Menjadi pendamping digital utama bagi mahasiswa dalam merencanakan, memantau, dan menuntaskan setiap tahapan studi secara terstruktur, disiplin, dan bebas dari ketertinggalan informasi akademik.

### Misi
- **Menyederhanakan Manajemen Jadwal:** Mengintegrasikan jadwal kuliah, sesi praktikum, dan tenggat tugas dalam satu antarmuka yang bersih dan dapat dipindai seketika.
- **Membangun Disiplin Akademik:** Sistem alarm pengingat berbasis kalkulasi waktu lokal yang proaktif dan presisi.
- **Transparansi Beban Studi:** Memantau alokasi SKS, absensi, dan target kelulusan semester secara terukur.
- **Fokus Tanpa Distraksi:** Tampilan yang tenang, performa ringan sampai HP lawas, dan tanpa iklan.

---

## Fitur Utama

1. **Beranda**: sapaan menurut jam, kartu geser berisi kelas berikutnya, ujian dekat, dan progres minggu ini, serta tugas terdekat.
2. **Kalender**: tampilan minggu dan bulan, linimasa per hari dengan garis jam sekarang, filter per jenis, dan peringatan jadwal bentrok.
3. **Jadwal berulang**: jadwal mingguan per mata kuliah. Satu pertemuan bisa dibatalkan atau dipindah tanpa mengubah jadwal lainnya, lengkap dengan tautan kelas online.
4. **Pertemuan**: tiap pertemuan punya catatan, tautan, file, dan tugasnya sendiri.
5. **Tugas**: dibagi jadi Aktif, Mendesak, dan Selesai, dengan prioritas, penanda terlambat, dan jadwal ulang.
6. **Ujian, praktikum, dan kegiatan pribadi**: tampil bersama jadwal kuliah dan ikut dicek bentrok.
7. **Pengingat dan alarm**: alarm layar penuh atau notifikasi biasa, terjadwal di HP untuk 14 hari ke depan, dengan pilihan nada.
8. **Kayo dan Runtutan**: maskot KAWAL menemani cerita pembuka, tur, dan tips. Selesaikan satu tugas atau pakai aplikasi 2 menit tiap hari supaya runtutanmu makin kuat.
9. **Profil**: data diri, foto, serta cincin dan bingkai foto yang terbuka lewat pencapaian.
10. **Tampilan pilihanmu**: mode terang dan gelap, 12 palet warna, 6 pilihan font, dan 2 gaya navigasi.
11. **Cadangan**: ke berkas `.kbk` atau Google Drive milikmu sendiri, dengan pilihan isi yang ikut dicadangkan.
12. **Bantuan dan masukan**: Pusat bantuan yang bisa dicari, dan kirim masukan langsung dari aplikasi.

Perubahan di tiap versi ditulis di [docs/release-notes](docs/release-notes). Yang akan masuk ke rilis berikutnya ada di [BERIKUTNYA.md](docs/release-notes/BERIKUTNYA.md).

---

## Desain

Semua layar didesain ulang supaya tenang dan mudah dibaca sekilas:
- **Warna yang punya arti**: di semua palet, merah berarti terlambat atau gagal, kuning tenggat dalam 24 jam, dan hijau berhasil.
- **Bentuk lembut**: kartu bersudut bulat dengan garis tepi tipis, tombol berbentuk pil, dan navbar melayang.
- **Tipografi**: Poppins untuk judul dan DM Sans untuk isi, bisa diganti dengan lima font lain, termasuk Atkinson Hyperlegible yang mudah dibaca.
- **Gerak yang bisa dikurangi**: animasi mengikuti setelan hemat gerak di HP dan Mode performa di aplikasi.
- **Satu sumber token**: semua warna, ukuran, dan jarak ada di `src/theme/tokens.ts`.

---
## Arsitektur & Teknologi

Proyek ini dibangun menggunakan arsitektur bersih (*Clean Architecture*) berlapis:

```mermaid
graph TD
    UI[Presentation Layer: Screens & Components] --> Domain[Domain Logic: AlarmPlan, Backup, Recurrence]
    Domain --> Repo[Repository Layer: Transactions & Queries]
    Repo --> SQLite[(Local SQLite Database: 10 Tables)]
    Repo --> MMKV[(Fast Storage MMKV: Theme & Preferences)]
    Repo --> Drive[(Google Drive REST API: Cloud Backup)]
```

### Stack Teknologi:
| Komponen | Teknologi | Keterangan |
|---|---|---|
| **Framework** | [React Native](https://reactnative.dev/) `0.76.6` | Arsitektur native modern |
| **Tooling** | [Expo](https://expo.dev/) `SDK 52` | Bare workflow prebuild |
| **Bahasa** | [TypeScript](https://www.typescriptlang.org/) `5.3` | Type safety ketat |
| **Local Database** | [expo-sqlite](https://docs.expo.dev/versions/latest/sdk/sqlite/) | SQLite native dengan PRAGMA WAL |
| **Fast Storage** | [react-native-mmkv](https://github.com/mrousavy/react-native-mmkv) | Penyimpanan preferensi instan C++ |
| **Compiler Native** | Kotlin `1.9.25` / AGP `8.6.0` | Kompatibel dengan Compose Compiler 1.5.15 |
| **Pengujian** | Node.js Test Runner / Vitest | 360 tes otomatis |

---

## Panduan Instalasi & Menjalankan

### 1. Prasyarat Sistem
- **Node.js:** Versi `>= 20.x` (Direkomendasikan Node LTS `20.x` / `22.x` / `24.x`)
- **Android Studio & SDK:** Android SDK Platform API 34+
- **JDK:** JBR / OpenJDK 17

### 2. Kloning & Instalasi Dependensi
```bash
git clone https://github.com/Ackerman237/KAWAL-Academic-Planner.git
cd KAWAL-Academic-Planner
npm install
```

### 3. Konfigurasi Lingkungan (`.env`)
Salin berkas contoh konfigurasi:
```bash
cp .env.example .env
```
Isi variabel OAuth Google Cloud (opsional, hanya diperlukan untuk fitur Google Drive Backup):
```env
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=your-android-client-id.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
```

### 4. Menjalankan Pengujian & Verifikasi Bundling
```bash
# 1. Pengecekan tipe TypeScript
npm run typecheck

# 2. Menjalankan seluruh tes otomatis
npm test

# 3. Uji Metro Bundler
npx expo export --platform android --no-bytecode
```

### 5. Menjalankan di Android Emulator / Device
```bash
# Membangun dan menjalankan versi debug langsung di perangkat/emulator
npx expo run:android
```

---

## Struktur Direktori

```text
├── android/             # Konfigurasi native Android (Gradle, Manifest, Keystore)
├── app/                 # Expo Router file-based route wrappers tipis
├── design-refs/         # Acuan desain tiap layar
├── gambar-preview/      # Tangkapan layar di README ini
├── site/                # Situs KAWAL dan form masukan
├── docs/                # Dokumentasi teknis mendalam
│   ├── ARCHITECTURE.md  # Dokumentasi arsitektur & alur data
│   ├── DATABASE.md      # Skema relasional SQLite & kamus data
│   ├── CONTRIBUTING.md  # Panduan kontribusi, clean code, & branching
│   ├── RELEASE.md       # Cara merilis
│   ├── release-notes/   # Catatan tiap versi
│   └── assets/          # Logo dan grafis pendukung
├── src/
│   ├── components/ui/   # Komponen UI bersama (KAWAL)
│   ├── config/          # brand.ts (identitas merek), driveConfig.ts, dll.
│   ├── data/            # SQLite client, skema database, migrasi, dan repositories
│   ├── domain/          # Logika murni: alarm planner, kalkulasi bentrok, backup
│   ├── features/        # Fitur lintas layar: alarm, Kayo, profil, suara, tur, dll.
│   ├── i18n/            # Teks bahasa Indonesia dan Inggris
│   ├── screens/         # Implementasi UI layar dan file .styles.ts terpisah
│   ├── services/        # Service Google Drive, notifikasi, dan deep link
│   └── theme/           # tokens.ts (Warna, Tipografi, Spasi, Border, Radius)
└── tests/               # Tes otomatis komprehensif
```

---

## Dokumentasi Teknis

Untuk panduan teknis yang lebih terperinci:
- [Dokumentasi Arsitektur](docs/ARCHITECTURE.md)
- [Dokumentasi Skema Basis Data (ERD & Indeks)](docs/DATABASE.md)
- [Panduan Kontribusi & Aturan Clean Code](docs/CONTRIBUTING.md)
- [Cara Merilis](docs/RELEASE.md)

---

## Lisensi & Dedikasi

Dikembangkan dengan dedikasi untuk mendukung produktivitas dan kedisiplinan mahasiswa dan pelajar Indonesia.

**KAWAL: Academic Planner** — *Kawal studimu, tuntas tepat waktu.*
