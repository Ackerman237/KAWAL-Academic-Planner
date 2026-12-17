<div align="center">

  <img src="docs/assets/logo.svg" alt="KAWAL Logo" width="128" height="128" />

  # KAWAL: Academic Planner
  ### Kalender & Jadwal Akademik
  *Kawal studimu, tuntas tepat waktu.*

  <p align="center">
    Aplikasi manajemen jadwal perkuliahan, agenda akademik, dan pelacak tugas berbasis <i>Academic Neo-Brutalism</i> dengan arsitektur <i>Offline-First</i>.
  </p>

  <p align="center">
    <img src="https://img.shields.io/badge/Platform-Android-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Android" />
    <img src="https://img.shields.io/badge/React_Native-0.76.6-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React Native" />
    <img src="https://img.shields.io/badge/Expo-SDK_52-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo" />
    <img src="https://img.shields.io/badge/TypeScript-5.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/SQLite-Offline_First-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
    <img src="https://img.shields.io/badge/Tests-172%2F172_Passing-brightgreen?style=for-the-badge&logo=vitest&logoColor=white" alt="Tests" />
  </p>

  <p align="center">
    <a href="#tentang-kawal">Tentang</a> •
    <a href="#tangkapan-layar">Preview</a> •
    <a href="#fitur-utama">Fitur</a> •
    <a href="#filosofi-desain-academic-neo-brutalism">Desain</a> •
    <a href="#arsitektur--teknologi">Arsitektur</a> •
    <a href="#panduan-instalasi--menjalankan">Instalasi</a> •
    <a href="#dokumentasi-teknis">Dokumentasi</a>
  </p>
</div>

---

## Tangkapan Layar

> Tangkapan layar asli dari aplikasi yang berjalan di HP. Antarmuka mengacu pada standar **Academic Neo-Brutalism**: kontras tegas, border tebal, dan bayangan mekanis tanpa blur.

| Beranda | Agenda | Tugas |
|:---:|:---:|:---:|
| <img src="docs/screenshots/01-beranda.png" width="240" alt="Beranda"/> | <img src="docs/screenshots/02-agenda.png" width="240" alt="Agenda"/> | <img src="docs/screenshots/03-tugas.png" width="240" alt="Tugas"/> |

| Mata Kuliah | Tambah Baru |
|:---:|:---:|
| <img src="docs/screenshots/04-mata-kuliah.png" width="240" alt="Mata Kuliah"/> | <img src="docs/screenshots/05-tambah.png" width="240" alt="Tambah Baru"/> |
---:|:---:|:---:|
| <img src="design-refs/screens/kalender-kamis-bentrok.png" width="240" alt="Kalender & Bentrok"/> | <img src="design-refs/screens/mata-kuliah.png" width="240" alt="Mata Kuliah"/> | <img src="design-refs/screens/tugas.png" width="240" alt="Tugas"/> |

| Setelan & Profil | Backup & Sinkronisasi | Onboarding |
|:---:|:---:|:---:|
| <img src="design-refs/screens/pengaturan.png" width="240" alt="Pengaturan"/> | <img src="design-refs/screens/backup-penyimpanan.png" width="240" alt="Backup"/> | <img src="design-refs/screens/onboarding.png" width="240" alt="Onboarding"/> |

---

## Tentang KAWAL

Kata **"KAWAL"** berakar dari kultur perjuangan mahasiswa Indonesia—bermakna mendampingi, mengawasi target agar tidak melenceng, dan memastikan seluruh rencana studi tuntas hingga garis akhir.

Aplikasi ini dibangun untuk mahasiswa yang membutuhkan aplikasi jadwal yang cepat, bebas iklan, tidak bergantung terus-menerus pada koneksi internet, dan menyajikan informasi akademik secara tegas. **KAWAL** hadir dengan filosofi **Offline-First**, data tersimpan 100% di perangkat pengguna secara aman.

### Visi
> Menjadi pendamping digital utama bagi mahasiswa dalam merencanakan, memantau, dan menuntaskan setiap tahapan studi secara terstruktur, disiplin, dan bebas dari ketertinggalan informasi akademik.

### Misi
- **Menyederhanakan Manajemen Jadwal:** Mengintegrasikan jadwal kuliah, sesi praktikum, dan tenggat tugas dalam satu antarmuka yang bersih dan dapat dipindai seketika.
- **Membangun Disiplin Akademik:** Sistem alarm pengingat berbasis kalkulasi waktu lokal yang proaktif dan presisi.
- **Transparansi Beban Studi:** Memantau alokasi SKS, absensi, dan target kelulusan semester secara terukur.
- **Fokus Tanpa Distraksi:** Tampilan fungsional, performa native instan, dan bebas dari fitur bloatware.

---

## Fitur Utama

1. **Beranda Ringkas**: tanggal hari ini, banner tugas terlambat, strip minggu berjalan, kegiatan hari ini, dan tenggat terdekat dalam satu layar.
2. **Agenda & Kalender Lengkap**: tampilan minggu dan bulan, penanda kegiatan per hari, serta deteksi bentrok jadwal secara instan.
3. **Jadwal Kuliah Berulang**: jadwal mingguan per mata kuliah (hari, jam, ruang) dengan pengecualian untuk libur, kelas pengganti, dan kuliah ditiadakan.
4. **Pelacak Tugas & Deadline**: tugas, laporan, kuis, dan PR dikelompokkan menurut urgensi, ada hitung mundur, penanda terlambat, dan perpanjangan cepat +1 hari.
5. **Ujian & Praktikum**: agenda khusus satu kali yang tampil bersama jadwal dan ikut dicek bentrok.
6. **Aktivitas Pribadi**: belajar mandiri, rapat, atau organisasi, dengan pengingat bawaan 30 menit sebelum mulai.
7. **Pengingat Alarm Lokal**: alarm terjadwal di perangkat, sesuai zona waktu lokal, dengan rekonsiliasi jendela 14 hari agar kuota alarm sistem aman.
8. **Mata Kuliah & Semester**: kartu mata kuliah dengan dosen, ruang, dan SKS, total SKS per semester, pilihan semester, serta salin rencana semester.
9. **Offline-First & Cadangan**: semua data di SQLite pada perangkat tanpa iklan dan pelacak, cadangan berkas .kbk, ditambah tema terang/gelap dan mode hemat untuk HP lawas. Cadangan Google Drive masih dalam pengembangan.
---

## Filosofi Desain: Academic Neo-Brutalism

KAWAL tidak menggunakan gradien warna lembut atau animasi mengambang yang memperlambat pemindaian visual. Pendekatan **Academic Neo-Brutalism** mencakup:
- **Borders & Outlines:** Garis tepi tegas (`1.5px` - `2px` Solid Black `#000000`).
- **Mechanical Shadows:** Bayangan keras tanpa blur (`offset-x: 2px - 4px, offset-y: 2px - 4px`).
- **Information Density:** Hierarki tipografi grotesk yang dirancang agar ruangan kuliah, jam, dan dosen dapat ditangkap dalam hitungan detik.
- **Aksesibilitas & Motion:** Mendukung mode Terang, Gelap, serta kepatuhan **WCAG 2.3.3 Tier-2 Gentle Fade** pada preferensi *reduced-motion*.

---

## Arsitektur & Teknologi

Proyek ini dibangun menggunakan arsitektur bersih (*Clean Architecture*) berlapis:

```mermaid
graph TD
    UI[Presentation Layer: Screens & Components] --> Domain[Domain Logic: AlarmPlan, Backup, Recurrence]
    Domain --> Repo[Repository Layer: Transactions & Queries]
    Repo --> SQLite[(Local SQLite Database: 7 Tables)]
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
| **Pengujian** | Node.js Test Runner / Vitest | 172 tes otomatis (100% lolos) |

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
├── design-refs/         # Sumber kebenaran UI (Screenshots, SVG icons, tokens)
├── docs/                # Dokumentasi teknis mendalam
│   ├── ARCHITECTURE.md  # Dokumentasi arsitektur & alur data
│   ├── DATABASE.md      # Skema relasional SQLite & kamus data
│   ├── CONTRIBUTING.md  # Panduan kontribusi, clean code, & branching
│   └── assets/          # Logo dan grafis pendukung
├── src/
│   ├── components/ui/   # Komponen UI Neo-Brutalist yang dapat digunakan ulang
│   ├── config/          # brand.ts (identitas merek), driveConfig.ts, dll.
│   ├── data/            # SQLite client, skema database, migrasi, dan repositories
│   ├── domain/          # Logika murni: alarm planner, kalkulasi bentrok, backup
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

---

## Lisensi & Dedikasi

Dikembangkan dengan dedikasi untuk mendukung produktivitas dan kedisiplinan mahasiswa Indonesia.

**KAWAL: Academic Planner** — *Kawal studimu, tuntas tepat waktu.*
