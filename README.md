<div align="center">

  <img src="docs/assets/logo.svg" alt="KAWAL Logo" width="128" height="128" />

  # 🛡️ KAWAL
  ### **Kalender & Jadwal Akademik**
  *Kawal studimu, tuntas tepat waktu.*

  <p align="center">
    <b>Aplikasi manajemen jadwal perkuliahan, agenda akademik, dan pelacak tugas berbasis <i>Academic Neo-Brutalism</i> & arsitektur <i>Offline-First</i> yang tangguh.</b>
  </p>

  <p align="center">
    <img src="https://img.shields.io/badge/Platform-Android-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Android" />
    <img src="https://img.shields.io/badge/React_Native-0.76.6-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React Native" />
    <img src="https://img.shields.io/badge/Expo-SDK_52-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo" />
    <img src="https://img.shields.io/badge/TypeScript-5.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/SQLite-Offline_First-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
    <img src="https://img.shields.io/badge/Tests-63%2F63_Passing-brightgreen?style=for-the-badge&logo=vitest&logoColor=white" alt="Tests" />
  </p>

  <p align="center">
    <a href="#-tentang-kawal">Tentang</a> •
    <a href="#-tangkapan-layar-preview">Preview</a> •
    <a href="#-fitur-utama">Fitur</a> •
    <a href="#-filosofi-desain">Desain</a> •
    <a href="#-arsitektur--teknologi">Arsitektur</a> •
    <a href="#-panduan-instalasi--menjalankan">Instalasi</a> •
    <a href="#-dokumentasi-lengkap">Dokumentasi</a>
  </p>
</div>

---

## 📱 Tangkapan Layar (Preview)

> *Desain antarmuka mengacu pada standar **Academic Neo-Brutalism** dengan kontras tegas, border tebal, struktur grid presisi, dan bayangan mekanis tanpa blur.*

| 📅 Jadwal & Bentrok | 📚 Manajemen Mata Kuliah | 📝 Daftar Tugas & Deadline |
|:---:|:---:|:---:|
| <img src="design-refs/screens/kalender-kamis-bentrok.png" width="240" alt="Kalender & Bentrok"/> | <img src="design-refs/screens/mata-kuliah.png" width="240" alt="Mata Kuliah"/> | <img src="design-refs/screens/tugas.png" width="240" alt="Tugas"/> |

| ⚙️ Setelan & Profil | ☁️ Backup & Sinkronisasi | 🚀 Onboarding |
|:---:|:---:|:---:|
| <img src="design-refs/screens/pengaturan.png" width="240" alt="Pengaturan"/> | <img src="design-refs/screens/backup-penyimpanan.png" width="240" alt="Backup"/> | <img src="design-refs/screens/onboarding.png" width="240" alt="Onboarding"/> |

---

## 🎯 Tentang KAWAL

Kata **"KAWAL"** berakar dari kultur perjuangan mahasiswa Indonesia—bermakna mendampingi, mengawasi target agar tidak melenceng, dan memastikan seluruh rencana studi tuntas hingga garis akhir. 

Aplikasi ini dibangun untuk mahasiswa yang lelah dengan aplikasi jadwal yang terlalu rumit, lambat, penuh iklan, atau bergantung terus-menerus pada koneksi internet. **KAWAL** hadir dengan filosofi **Offline-First**, data tersimpan 100% di perangkat Anda, cepat, dan tegas dalam penyajian informasi.

### 🌟 Visi
> Menjadi pendamping digital utama bagi mahasiswa dalam merencanakan, memantau, dan menuntaskan setiap tahapan studi secara terstruktur, disiplin, dan bebas dari ketertinggalan informasi akademik.

### 🧭 Misi
- ⚡ **Menyederhanakan Manajemen Jadwal:** Mengintegrasikan jadwal kuliah, sesi praktikum, dan tenggat tugas dalam satu antarmuka yang bersih dan dapat dipindai dalam hitungan detik.
- ⏰ **Membangun Disiplin Akademik:** Sistem alarm pengingat berbasis kalkulasi waktu lokal yang proaktif dan presisi.
- 📊 **Menjaga Transparansi Beban Studi:** Memantau alokasi SKS, absensi, dan target kelulusan semester secara terukur.
- 🧘 **Pengalaman Tanpa Distraksi:** Tampilan fungsional, performa native instan, dan bebas dari fitur-fitur bloatware.

---

## ⚡ Fitur Utama

- 🗓️ **Kalender Akademik & Deteksi Bentrok Otomatis**
  - Grid jadwal mingguan & harian dengan visualisasi bentrok (*conflict detection*) secara instan.
  - Penanganan kelas pengganti, libur nasional, dan kuliah ditiadakan (*event exceptions*).

- 🔔 **Mesin Alarm Presisi (Local Alarm Engine)**
  - Penjadwalan alarm independen yang diselaraskan dengan zona waktu lokal (WIB/WITA/WIT).
  - Algoritma rekonsiliasi otomatis *rolling window 14-hari* untuk memastikan kuota alarm sistem operasi tetap aman dan tepat waktu.

- 📝 **Pelacak Tugas & Praktikum (Deadline Guard)**
  - Pengelompokan tugas berdasarkan urgensi waktu (*Hari ini*, *Besok*, *Minggu ini*, *Mendatang*).
  - Fitur perpanjangan cepat (+1 Hari) yang langsung tersimpan persisten ke basis data lokal.

- 🎓 **Manajemen Mata Kuliah & Semester**
  - Kalkulator akumulasi SKS semester berjalan.
  - Fitur *Copy Semester Plan* untuk menduplikasi kerangka jadwal ke semester baru tanpa perlu input ulang dari nol.

- 🛡️ **Offline-First & Pencadangan Aman (Google Drive)**
  - Database lokal menggunakan **SQLite** berperforma tinggi dengan integritas foreign key dan transaksi atomik (`BEGIN IMMEDIATE`).
  - Cadangan data terenkripsi format `.kbk` dengan opsi sinkronisasi ke folder privat Google Drive pengguna (*Zero third-party tracking*).

---

## 🎨 Filosofi Desain: Academic Neo-Brutalism

KAWAL tidak menggunakan gradien warna lembut atau animasi mengambang yang memperlambat pemindaian mata. Kami menerapkan **Academic Neo-Brutalisme**:
- ⬛ **Borders & Outlines:** Garis tepi tegas (`1.5px` - `2px` Solid Black `#000000`).
- 📐 **Mechanical Shadows:** Bayangan keras tanpa blur (`offset-x: 2px - 4px, offset-y: 2px - 4px`).
- 🗂️ **Information Density:** Hierarki tipografi grotesk yang dirancang agar mata mahasiswa dapat menangkap ruangan kuliah, jam, dan dosen dalam 1 detik.
- 🌓 **Aksesibilitas & Motion:** Mendukung mode Terang, Gelap, serta kepatuhan **WCAG 2.3.3 Tier-2 Gentle Fade** pada preferensi *reduced-motion*.

---

## 🛠️ Arsitektur & Teknologi

Proyek ini dibangun menggunakan arsitektur bersih (*Clean Architecture*) berlapis yang terdokumentasi dalam **C4 Model**:

```mermaid
C4Context
    title Diagram Konteks Sistem - KAWAL

    Person(user, "Mahasiswa", "Mengelola jadwal perkuliahan & tugas harian")
    System(app, "KAWAL App", "Aplikasi Android Offline-First dengan Local SQLite & Exact Alarm")
    System_Ext(os, "Android OS", "AlarmManager (SCHEDULE_EXACT_ALARM) & Notifikasi")
    System_Ext(drive, "Google Drive", "Penyimpanan privat untuk cadangan database (.kbk)")

    Rel(user, app, "Interaksi UI Jadwal & Tugas")
    Rel(app, os, "Pendaftaran Alarm & Notifikasi")
    Rel(app, drive, "Ekspor / Impor Cadangan Terenkripsi")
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
| **Pengujian** | Node.js Test Runner / Vitest | 63 Unit & Repository tests (100% Pass) |

---

## 🚀 Panduan Instalasi & Menjalankan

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

# 2. Menjalankan 63 Automated Test Suite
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

## 📂 Struktur Direktori

```text
├── android/             # Konfigurasi native Android (Gradle, Manifest, Keystore)
├── app/                 # Expo Router file-based route wrappers tipis
├── design-refs/         # Sumber kebenaran UI (Screenshots, SVG icons, tokens)
├── docs/                # Dokumentasi teknis mendalam
│   ├── ARCHITECTURE.md  # Dokumentasi C4 Model & alur data
│   ├── DATABASE.md      # Skema relasional SQLite & kamus data
│   ├── CONTRIBUTING.md  # Panduan kontribusi, clean code, & branching
│   └── assets/          # Tempat menyimpan logo dan grafis
├── src/
│   ├── components/ui/   # Komponen UI Neo-Brutalist yang dapat digunakan ulang
│   ├── config/          # brand.ts (identitas merek), driveConfig.ts, dll.
│   ├── data/            # SQLite client, skema database, migrasi, dan repositories
│   ├── domain/          # Logika murni: alarm planner, kalkulasi bentrok, backup
│   ├── screens/         # Implementasi UI layar dan file .styles.ts terpisah
│   ├── services/        # Service Google Drive, notifikasi, dan deep link
│   └── theme/           # tokens.ts (Warna, Tipografi, Spasi, Border, Radius)
└── tests/               # 63 unit test suite komprehensif
```

---

## 📚 Dokumentasi Lengkap

Untuk panduan teknis yang lebih terperinci, silakan baca dokumentasi berikut:
- 🏛️ [**Dokumentasi Arsitektur (C4 Model)**](docs/ARCHITECTURE.md)
- 🗄️ [**Dokumentasi Skema Basis Data (ERD & Indeks)**](docs/DATABASE.md)
- 🤝 [**Panduan Kontribusi & Aturan Clean Code**](docs/CONTRIBUTING.md)

---

## 📄 Lisensi & Dedikasi

Dikembangkan dengan dedikasi untuk mendukung produktivitas dan kedisiplinan mahasiswa Indonesia.

**KAWAL: Academic Planner** — *Kawal studimu, tuntas tepat waktu.* 🎓
