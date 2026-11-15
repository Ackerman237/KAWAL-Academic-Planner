# 🏛️ Arsitektur Sistem KAWAL

Aplikasi **KAWAL: Academic Planner** dibangun dengan prinsip *Clean Architecture* berlapis untuk menjamin sistem yang modular, mudah diuji, dan tangguh secara *Offline-First*.

---

## 1. Ikhtisar Arsitektur Berlapis (Layered Clean Architecture)

Diagram alur berikut memperlihatkan pemisahan tanggung jawab (*separation of concerns*) di dalam aplikasi:

```mermaid
graph TD
    UI[📱 Presentation Layer: Screens & Components] --> Domain[🧠 Domain Logic: AlarmPlan, Backup, Recurrence]
    Domain --> Repo[🗄️ Repository Layer: Transactions & Queries]
    Repo --> SQLite[(💾 Local SQLite Database: 7 Tables)]
    Repo --> MMKV[(⚡ MMKV Storage: Theme & App State)]
    Repo --> Drive[(☁️ Google Drive REST API: Cloud Backup)]
```

---

## 2. C4 Level 1: System Context Diagram

Diagram ini mengilustrasikan posisi aplikasi **KAWAL** terhadap pengguna utama (Mahasiswa) dan sistem eksternal yang berinteraksi dengannya.

```mermaid
C4Context
    title C4 Level 1: Diagram Konteks Sistem - KAWAL Academic Planner

    Person(mahasiswa, "Mahasiswa", "Pengguna utama yang mengelola jadwal kuliah, tugas, dan target semester.")
    System(kawal, "KAWAL Mobile App", "Aplikasi Android native/Expo untuk kalender akademik, manajemen tugas, dan alarm presisi.")
    
    System_Ext(androidOS, "Android OS (AlarmManager & Notifikasi)", "Mengatur eksekusi alarm exact, boot receiver, dan saluran notifikasi sistem.")
    System_Ext(googleDrive, "Google Drive API (App Data)", "Ruang penyimpanan cloud privat milik pengguna untuk pencadangan terenkripsi (.kbk).")

    Rel(mahasiswa, kawal, "Mencatat jadwal, memantau tugas, mengekspor backup", "Touch UI")
    Rel(kawal, androidOS, "Menjadwalkan alarm tepat waktu & menayangkan notifikasi", "Android Native Intent / Exact Alarm")
    Rel(androidOS, mahasiswa, "Membunyikan alarm kuliah & deadline tugas", "Audio / Notification Tray")
    Rel(kawal, googleDrive, "Mengunggah & mengunduh cadangan database terenkripsi", "OAuth 2.0 / REST API v3")
```

---

## 3. C4 Level 2: Container Diagram

Diagram ini memperlihatkan batas runtime internal aplikasi KAWAL, teknologi yang digunakan, serta bagaimana data mengalir di dalam perangkat secara terisolasi.

```mermaid
C4Container
    title C4 Level 2: Diagram Container - Arsitektur Internal KAWAL

    Person(user, "Mahasiswa", "Interaksi pengguna melalui antarmuka mobile.")

    Container_Boundary(kawalApp, "KAWAL Application Runtime") {
        Container(router, "Presentation Layer (Expo Router & UI)", "React Native 0.76.6, Expo Router v4, Neo-Brutalist Theme", "Menampilkan antarmuka jadwal, bottom sheet tugas, modal bentrok, dan setelan.")
        Container(domain, "Domain Logic Engines", "TypeScript Pure Logic", "Menangani deteksi bentrok jadwal, perhitungan jendela alarm 14 hari, dan serialisasi backup.")
        Container(repos, "Data Repository Layer", "TypeScript Repositories", "Menjembatani domain logic dengan query SQL atomik dan cache state.")
        ContainerDb(sqlite, "Local SQLite Database", "expo-sqlite, PRAGMA WAL", "Penyimpanan persisten 7 tabel: Semester, Mata Kuliah, Jadwal/Event, Tugas, dan Antrean Alarm.")
        ContainerDb(mmkv, "Fast Key-Value Storage", "react-native-mmkv", "Penyimpanan instan preferensi tema, status onboarding, dan token otentikasi.")
        Container(driveClient, "Cloud Backup Client", "Google Drive REST API Service", "Pengelola otentikasi Google Cloud OAuth 2.0 dan transfer berkas .kbk.")
    }

    Rel(user, router, "Melihat dan mengedit jadwal", "React Native Components")
    Rel(router, domain, "Memvalidasi input & menghitung jadwal", "Function Calls")
    Rel(domain, repos, "Meminta/menyimpan entitas data", "Method Invocations")
    Rel(repos, sqlite, "Membaca & menulis data transaksional", "SQL Statements (BEGIN IMMEDIATE)")
    Rel(repos, mmkv, "Membaca & memperbarui preferensi", "C++ Native JSI Calls")
    Rel(repos, driveClient, "Memicu sinkronisasi cadangan", "Async Promisified Service")
    Rel(driveClient, googleDrive, "Transfer file backup terenkripsi", "HTTPS REST API v3")
```

---

## 4. C4 Level 3: Component Deep-Dive

### 4.1. Mesin Antrean Alarm Lokal (Rolling Window 14-Hari)
Untuk mencegah kehabisan kuota sistem operasi Android (*OS Alarm Quota Limitation*), KAWAL menerapkan pola **Rolling Window 14-Hari**:

```mermaid
sequenceDiagram
    autonumber
    participant UI as Layar Kalender/Tugas
    participant Repo as AlarmQueueRepo
    participant Engine as AlarmPlanner (Domain)
    participant DB as SQLite (alarm_queue)
    participant Native as Android AlarmManager

    UI->>Repo: Tambah / Ubah Jadwal Kuliah
    Repo->>Engine: planAlarms(events, tasks, windowStart, windowEnd=14 hari)
    Engine-->>Repo: Daftar entri alarm spesifik (fireAt epoch ms)
    Repo->>DB: BEGIN IMMEDIATE; Rekonsiliasi tabel alarm_queue; COMMIT;
    Repo->>Native: Batalkan alarm usang & Daftarkan alarm aktif ke OS
    Native-->>UI: Alarm exact terdaftar sukses (SCHEDULE_EXACT_ALARM)
```

**Karakteristik Kunci:**
1. **Idempoten:** Entri diidentifikasi melalui `occurrenceKey` unik (`{targetId}_{date}_{offsetMin}`).
2. **Kompensasi Booting:** Layanan mendengarkan `RECEIVE_BOOT_COMPLETED` untuk menjadwalkan ulang antrean dari database lokal saat perangkat dinyalakan kembali.

### 4.2. Integritas Transaksional Offline-First
Seluruh manipulasi data jadwal dan tugas dieksekusi secara lokal menggunakan jaminan ACID:
- **`PRAGMA foreign_keys = ON;`**: Mencegah data yatim (*orphan records*) saat semester atau mata kuliah dihapus.
- **`PRAGMA journal_mode = WAL;`**: Mengaktifkan *Write-Ahead Logging* agar pembacaan antarmuka UI tidak terblokir oleh operasi penulisan latar belakang.
- **`PRAGMA synchronous = NORMAL;`**: Menyeimbangkan durabilitas data dengan efisiensi baterai ponsel.

---

## 5. Model Keamanan & Privasi

1. **Zero External Tracking:** Aplikasi tidak menyematkan pustaka analitik pihak ketiga atau pelacak iklan.
2. **Isolasi Berkas Cadangan:** Cadangan Google Drive disimpan di direktori terisolasi `appDataFolder` milik aplikasi, sehingga tidak dapat diakses atau diubah sembarangan oleh aplikasi lain di Google Drive pengguna.
3. **Format Cadangan Mandiri (`.kbk`):** Berkas cadangan merupakan arsip JSON terstruktur yang memuat checksum integritas untuk mendeteksi korupsi data sebelum proses impor dilakukan.
