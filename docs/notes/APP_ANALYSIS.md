# APP_ANALYSIS.md — KAWAL: Academic Planner

> **⚠️ Koreksi bertanggal (20 Nov 2026, setelah Tahap 3):** Dua klaim gate di dokumen ini **sudah tidak berlaku**.
> - `npm test` → **82 pass / 0 fail** (dokumen ini mencatat 70 pass / 1 fail).
> - `npm run typecheck` → **exit 0, tanpa error** (dokumen ini mencatat 4 error di `KawalSemesterModal.tsx:326` dan `TabsLayoutScreen.tsx:157,175,201,219`).
>
> `tests/schema.test.ts:30` sekarang berisi `assert.equal(SCHEMA_VERSION, 4, ...)` dan `SCHEMA_VERSION = 4` di `src/data/db/client.ts:27`, jadi keduanya konsisten. Temuan di bawah dipertahankan sebagai catatan historis; **verifikasi ulang sebelum mengutipnya sebagai status sekarang.** Ringkasan eksekutif §0 baris 3 ("gate sedang merah") adalah yang paling perlu dibaca ulang.
>
> **Status:** Tahap 1 selesai (analisis read-only).
> Tidak ada file lain yang dibuat/diubah. Tahap 2 (rekomendasi skill/MCP) dan Tahap 3 (penulisan skill) **belum dimulai** dan menunggu konfirmasi pemilik.
>
> Metode: membaca konfigurasi build, manifest, seluruh rute `app/`, layar `src/screens/*`, domain `src/domain/*`, repository `src/data/repositories/*`, storage, i18n, theme, serta `docs/` dan `README.md`. Verifikasi perilaku nyata dilakukan dengan `npm test` dan `npm run typecheck`. Tidak membaca isi `.env` dan tidak menyentuh keystore.

---

## 0. Ringkasan Eksekutif (temuan paling penting)

| # | Temuan | Bukti | Dampak |
|---|---|---|---|
| 1 | Klaim "alarm & notifikasi native" **tidak ada implementasinya**. Tidak ada `expo-notifications`, tidak ada `BroadcastReceiver`/`Service` di manifest, dan "Tes Alarm 1 Menit" hanya menulis baris ke tabel `alarm_queue`. | `package.json:17-39`, `AndroidManifest.xml:17-33`, `alarmQueueRepo.ts:134-194`, `NotificationSettingsModal.tsx:45-56` | Fitur nilai jual utama tidak berfungsi; UI memberi janji palsu. |
| 2 | Backup **tidak terenkripsi** dan **tidak ke Google Drive**. Toggle enkripsi + password hanya dekoratif; envelope selalu `encrypted:false`; "Drive" adalah penyimpanan MMKV lokal dengan akun hardcoded dan `isConnected:true`. | `backup.ts:52-65`, `backupRepo.ts:41-67`, `driveService.ts:22-28`, `driveConfig.ts:18-19`, `BackupScreen.tsx:58-59,196-228` | Risiko kehilangan data (pengguna mengira ada salinan cloud) + klaim keamanan menyesatkan. |
| 3 | Gate kualitas sedang **merah**: `npm test` gagal 1 dari 71, `npm run typecheck` gagal 4 error. README mengklaim "63/63 Passing". | `tests/schema.test.ts:30`, `KawalSemesterModal.tsx:326`, `TabsLayoutScreen.tsx:157,175,201,219`, `README.md:19` | Aturan proyek sendiri melarang commit bila gate merah. |
| 4 | Test data-layer **tidak benar-benar menyentuh SQLite**: `getDb()` gagal karena `require` tidak tersedia di ESM Node, lalu fallback ke mock. | Log `npm test`: `ReferenceError: require is not defined` di `client.ts:40` | 70 test "lulus" tidak membuktikan query/migrasi/transaksi DB aman. |
| 5 | Isolasi semester rapuh: hampir semua repository default ke `'sem-5'`, semester baru dibuat `isActive:false`, dan pilihan semester tidak dipersistensikan. | `coursesRepo.ts:31`, `calendarRepo.ts:12`, `tasksRepo.ts:22`, `searchRepo.ts:18`, `KawalSemesterModal.tsx:42-64`, `CoursesScreen.tsx:71-81` | Data bisa tampil di semester yang salah; pengguna tidak bisa benar-benar berpindah semester aktif. |
| 6 | Dua kontrol pengaturan **tidak berefek**: ganti bahasa (tidak ada satu pun `useTranslation`) dan dark mode (`resolveActiveTheme` tidak pernah dipanggil). | grep `useTranslation` = 0 hasil; `domain/theme.ts:21` hanya definisi | UX menyesatkan; tes dark mode/locale akan "gagal" secara desain. |

---

## 1. Konsep Aplikasi

**KAWAL** adalah aplikasi *offline-first* untuk mahasiswa Indonesia yang menggabungkan:

1. **Jadwal kuliah mingguan** (event berulang per `weekday` + interval minggu, dengan pengecualian per tanggal: `CANCELLED` / `MOVED`).
2. **Kalender akademik** (minggu/bulan, penanda titik agenda, deteksi bentrok antar-jadwal, pencarian).
3. **Manajemen tugas & deadline** (status, prioritas, tipe, catatan, urgensi, undo penyelesaian).
4. **Ujian & aktivitas pribadi** (form terpisah di alur Tambah).
5. **Mata kuliah & semester** (SKS, dosen, ruang, daftar tugas per MK, detail pertemuan).
6. **Pengingat** (rencana antrean alarm rolling-window 14 hari, kapasitas 60) — *belum terhubung ke OS*.
7. **Backup/restore** JSON ber-magic-header `.kbk` — *belum terenkripsi & belum cloud*.

Filosofi desain: **Restrained Neo-Brutalist Academic** — kertas gading, border hitam tebal, bayangan keras tanpa blur, aksen kuning listrik/coral/mint. Sumber kebenaran desain ada di `design-refs/` (kode Stitch, SVG, screenshot) dan `AGENTS.md`.

Arsitektur: berlapis (`app/` route tipis → `src/screens` UI + styles terpisah → `src/domain` logika murni → `src/data/repositories` query SQLite/MMKV). Stack: Expo SDK 52, React Native 0.76.6 (Hermes, New Architecture aktif), TypeScript 5.3, expo-router 4, expo-sqlite 15 + Drizzle, MMKV 3, i18next, bottom-sheet, reanimated, lucide, react-native-svg. Android: `applicationId com.syukron.academicplanner`, minSdk 24, targetSdk 34, compileSdk 35, portrait-only, `launchMode=singleTask`.

---

## 2. Target Pengguna (asumsi — belum dikonfirmasi)

> Bagian ini **asumsi** berdasarkan copy di README/onboarding, bukan hasil wawancara pengguna.

- **Primer:** mahasiswa S1 Indonesia semester 1–8, memakai Android mid-range (RAM 3–6 GB), sering di lingkungan kampus dengan sinyal tidak stabil, butuh jadwal + deadline tanpa bergantung internet.
- **Kebutuhan utama:** tahu "kelas apa berikutnya", "tugas apa yang paling mendesak", dan "apakah ada jadwal bentrok".
- **Gaya pemakaian yang diasumsikan:** input cepat satu tangan saat di kelas; sering membuka aplikasi pagi hari; mengandalkan notifikasi/alarm (asumsi ini bertabrakan dengan temuan #1).
- **Kemampuan teknis:** rendah–menengah; tidak akan membaca log atau menyiapkan backup manual.
- **Bahasa:** Indonesia sebagai default; Inggris sebagai opsi (fitur saat ini belum berfungsi).

Implikasi QA: prioritas pada **alur cepat**, **keterbacaan di layar kecil**, **kondisi tanpa internet**, **kondisi aplikasi dibunuh OS**, dan **data yang tidak boleh hilang**.

---

## 3. Inventaris Layar & Alur Kritis

### 3.1 Peta rute (`app/`)

| Rute | Layar sumber | Peran |
|---|---|---|
| `app/_layout.tsx` | — | Root Stack, splash, redirect onboarding, StatusBar |
| `app/(tabs)/_layout.tsx` | `src/screens/tabs/TabsLayoutScreen.tsx` | Tab bar kustom + FAB tengah + popover aksi |
| `app/(tabs)/index.tsx` | `src/screens/home/HomeScreen.tsx` | Beranda: sapaan, agenda hari ini, tugas terdekat, strip minggu, pencarian |
| `app/(tabs)/calendar.tsx` | `src/screens/calendar/CalendarScreen.tsx` | Kalender minggu/bulan, filter, pencarian, bentrok, exception |
| `app/(tabs)/tasks.tsx` | `src/screens/tasks/TasksScreen.tsx` | Daftar tugas (ALL/URGENT/DONE), detail modal, undo |
| `app/(tabs)/courses.tsx` | `src/screens/courses/CoursesScreen.tsx` | Daftar MK, total SKS, pilih massal/hapus, modal semester |
| `app/(tabs)/add.tsx` | `src/screens/add/AddActionSheetScreen.tsx` | 4 mode form: Tugas, Jadwal, Ujian, Aktivitas Pribadi |
| `app/course/[id].tsx` | `src/screens/course-detail/CourseDetailScreen.tsx` | Detail MK: jadwal, pertemuan (+/−), tugas MK, edit/hapus |
| `app/settings/index.tsx` | `src/screens/settings/SettingsScreen.tsx` | Performa HP, tema, bahasa, notifikasi, semester, backup, tentang |
| `app/settings/backup.tsx` | `src/screens/backup/BackupScreen.tsx` | Akun "Drive", backup sekarang, riwayat versi, restore, enkripsi (dekoratif) |
| `app/onboarding/index.tsx` | `src/screens/onboarding/OnboardingScreen.tsx` | 3 langkah perkenalan + penanda selesai |
| `app/modals/conflict-warning.tsx` | `src/screens/modals/conflictWarning.styles.ts` (+ modal) | `transparentModal` peringatan bentrok |

**Komponen layar penting (bukan rute):** `TaskDetailModal`, `KawalSemesterModal`, `KawalDatePickerModal`, `KawalTimePickerModal`, `KawalCourseDropdownModal`, `KawalConfirmModal`, `NotificationSettingsModal`, `ThemeSettingsModal`, `LanguageSettingsModal`, `UndoSnackbar`, `AddCourseSheet`.

### 3.2 Alur kritis (7)

**F1 — Onboarding → Beranda.** Splash ditahan sampai status MMKV terbaca; 3 langkah; Back di langkah 1 keluar aplikasi; selesai → `/(tabs)`. Risiko: status setengah jadi, double-tap "Selesai", proses mati di tengah onboarding.

**F2 — Tambah jadwal kuliah + deteksi bentrok.** Tab Tambah → Jadwal → pilih MK/tanggal/jam/ruang/reminder → cek bentrok (`conflictGate`) → modal peringatan → "Tetap Simpan" (`forceSaveRef`) → insert event + reconcile alarm.

**F3 — Tambah tugas / ujian / aktivitas pribadi.** Masing-masing punya form dan validasi sendiri (umumnya hanya judul wajib). Menyimpan memicu `reconcileAlarmQueue()`. Risiko: input ekstrem, tanggal lampau, durasi 0/negatif, reminder ganda.

**F4 — Selesaikan tugas + undo.** Di Beranda, penyelesaian dibatch selama ±4 detik lalu di-*flush* (juga saat blur/unmount); snackbar undo tersedia. Di layar Tugas, status ditulis langsung tanpa batch. Risiko: semantik berbeda antar layar, undo setelah navigasi, app dibunuh saat batch pending.

**F5 — Kalender: navigasi minggu, filter, pencarian, batalkan/pulihkan kelas.** Termasuk exception `CANCELLED`/`MOVED`, penanda bentrok, dan aksi pulihkan. Risiko: konsistensi tanggal lokal vs UTC, minggu yang melintasi bulan/tahun, label aksesibilitas sel tanggal.

**F6 — Detail mata kuliah & semester.** Pertemuan +/−, daftar tugas MK, edit/hapus MK, buka modal semester (buat semester baru, pilih semester). Risiko: semester baru tidak aktif, pilihan tidak tersimpan, data lintas semester.

**F7 — Pengaturan & backup/restore.** Siklus mode performa, tema, bahasa, modal notifikasi + tes alarm, backup "Drive", restore dua langkah. Risiko: kontrol yang tidak berefek, restore yang menghapus seluruh data, klaim enkripsi.

---

## 4. Sumber Data, Dependensi Eksternal, Izin

### 4.1 Penyimpanan lokal

- **SQLite** `app.db` — 7 tabel: `semesters`, `courses`, `events`, `event_exceptions`, `tasks`, `reminders`, `alarm_queue`. PRAGMA: `journal_mode=WAL`, `foreign_keys=ON`, `synchronous=NORMAL`. `SCHEMA_VERSION = 4` dengan migrasi inkremental (`prev_status`, `events.category`, `tasks.series_id`) dijalankan dalam satu transaksi `BEGIN IMMEDIATE`.
- **Seed:** hanya saat DB kosong — semester contoh `sem-5` beserta MK/jadwal/tugas dari `src/data/mockData.ts`. Semua repository bisa fallback ke mock yang sama bila `getDb()` mengembalikan `null`.
- **MMKV** (preferensi): tema, bahasa, status onboarding, device tier, simulasi berkas "Drive".
- **Tidak ada file backup di filesystem**: ekspor hanya menghasilkan string JSON; tidak ada `expo-file-system`, `expo-sharing`, atau document picker. Backup tidak bisa dibawa keluar perangkat.

### 4.2 Dependensi eksternal (riil vs klaim)

| Dependensi | Status riil | Bukti |
|---|---|---|
| Google Drive (OAuth/REST) | **Belum ada.** `DRIVE_CONFIG.apiBaseUrl` kosong → fallback MMKV; akun & email hardcoded; `isConnected` awal `true`. | `driveService.ts:22-28`, `driveConfig.ts:18-19` |
| Android AlarmManager / notifikasi | **Belum ada.** Tidak ada modul native, receiver, service, atau dependensi notifikasi. | `AndroidManifest.xml:17-33`, `package.json` |
| Ikon | `lucide-react-native` (bukan SVG khas design-refs) | `package.json:29`; SVG asli ada di `design-refs/svg/` |
| Font | Token memakai `SpaceGrotesk-*` / `Inter-*`, tetapi **tidak ada file font** dan **tidak ada `expo-font`/`useFonts`** → jatuh ke font sistem. | `tokens.ts:76-83`; grep `useFonts|expo-font` = 0; glob `*.ttf/*.otf` = 0 |
| Analytics/tracker | Tidak ada (sesuai klaim privasi) | `package.json` |

### 4.3 Izin Android (`AndroidManifest.xml`)

`INTERNET`, `POST_NOTIFICATIONS`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `RECEIVE_BOOT_COMPLETED`, `SCHEDULE_EXACT_ALARM`, `SYSTEM_ALERT_WINDOW`, `VIBRATE`.

Catatan:
- Tiga izin fitur alarm (`POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `SCHEDULE_EXACT_ALARM`) **belum dipakai kode**.
- `SYSTEM_ALERT_WINDOW` (overlay) dan storage legacy berpotensi menyulitkan distribusi Play Store.
- `allowBackup="true"` pada `<application>` → data aplikasi (termasuk SQLite berisi jadwal) dapat ikut auto-backup/`adb backup`.
- Portrait-only (`android:screenOrientation="portrait"`), sehingga skenario rotasi tidak relevan kecuali diubah; **multi-window / layar terlipat** tetap relevan.

### 4.4 Build, tes, dan lingkungan

- Build Android sudah *prebuilt*: `android/gradlew.bat` dan `android/local.properties` ada; `adb` di `D:\Android\Sdk\platform-tools\adb.exe`; `ANDROID_HOME=D:\Android\Sdk`; JDK dari Android Studio tersedia.
- `android/gradle.properties`: `newArchEnabled=true`, `hermesEnabled=true`, arsitektur `armeabi-v7a,arm64-v8a,x86,x86_64`.
- Release **ditandatangani debug keystore** dan Proguard mati (`app/build.gradle:97-117`).
- `npm test` = `node --test tests/**/*.test.ts` (71 test: 70 lulus, 1 gagal). `npm run typecheck` = `tsc --noEmit` (4 error). `npm test` juga mencatat kegagalan init SQLite lalu fallback mock.
- `git` **tidak tersedia di PATH** meskipun folder `.git` ada; alur branch di `AGENTS.md` belum bisa dijalankan dari sesi ini.
- `.agents/skills/` sudah berisi 29 skill (termasuk `qa-methodology`, `playwright`, `ponytail`, dll.). Lokasi skill baru masih perlu diputuskan.

---

## 5. Area Paling Berisiko (urut prioritas)

### R1 — Janji alarm/notifikasi tidak terpenuhi · **Kritis**
**Bukti:** tidak ada dependensi notifikasi; manifest hanya berisi `MainActivity`; `createTestAlarm` hanya `INSERT` ke `alarm_queue`; UI menyatakan alarm akan "membangunkan layar" dan berbunyi setelah 1 menit. Dokumen `docs/ARCHITECTURE.md` justru menggambarkan `AlarmManager`, `BOOT_COMPLETED`, dan pendaftaran ke OS.
**Mengapa berisiko:** ini fitur inti produk; pengguna bisa melewatkan kelas/deadline karena mempercayai pengingat yang tidak pernah ada. Skenario "tunggu 1 menit" adalah tes yang paling mudah membuktikannya.
**Uji nanti:** jadwalkan tes alarm → tunggu > 60 detik (foreground, background, layar kunci, setelah reboot) → cek notifikasi, suara, dan `dumpsys alarm`.

### R2 — Backup menyesatkan (tidak terenkripsi, bukan cloud) · **Kritis**
**Bukti:** `encrypted` selalu `false`; tidak ada kode kripto; toggle & password hanya UI; upload menulis ke MMKV; email akun hardcoded; restore selalu memakai berkas "terbaru" tanpa pemilih berkas.
**Mengapa berisiko:** pengguna dapat menghapus aplikasi/data dengan keyakinan punya cadangan cloud terenkripsi. Ini risiko kehilangan data + privasi sekaligus, dan berpotensi menjadi masalah kepatuhan.
**Uji nanti:** backup → periksa isi "berkas" (plaintext?), restart aplikasi, restore, bandingkan jumlah entitas; uji restore dengan data korup/versi skema lebih baru; uji dua semester aktif pada berkas backup (indeks unik parsial `ux_semesters_one_active`).

### R3 — Isolasi semester & fallback `'sem-5'` · **Tinggi**
**Bukti:** default `'sem-5'` tersebar di repository dan form; semester baru dibuat `isActive:false`; pilihan semester hanya `useState` di `CoursesScreen`; `copySemesterPlan` tidak dipanggil dari UI mana pun.
**Mengapa berisiko:** tugas/jadwal bisa tersimpan atau tampil pada semester yang salah, dan tidak ada cara resmi mengaktifkan semester baru. Ini juga membuat data uji sulit diprediksi.
**Uji nanti:** buat semester baru → tambah MK/tugas → restart → cek semester mana yang dipakai; buat dua semester aktif lewat restore.

### R4 — Matematika waktu, tanggal, dan alarm · **Tinggi**
**Bukti:** `localMidnightEpoch`, `localTodayStr`, konversi `date` (YYYY-MM-DD) vs epoch, `occurrences` dengan `MOVED`/`CANCELLED`, perencanaan alarm `fireAt`.
**Mengapa berisiko:** satu jam pergeseran saja membuat alarm/tugas muncul di hari yang salah; perilaku berubah saat zona waktu perangkat diubah atau melewati tengah malam; waktu uji di test menggunakan epoch tetap sehingga tidak menangkap kasus nyata.
**Uji nanti:** ubah zona waktu & waktu perangkat; kasus 23:59 → 00:01; jadwal lintas tahun; alarm tepat di batas jendela 14 hari; DST di zona non-Indonesia (jika didukung).

### R5 — Kegagalan DB tidak terlihat (silent fallback ke mock) · **Tinggi**
**Bukti:** `getDb()` menangkap semua error, mencetak log, lalu `return null`; seluruh repo kemudian mengembalikan data mock. Di production, layar tetap tampak berisi data padahal penulisan mungkin gagal.
**Mengapa berisiko:** pengguna mengira data tersimpan, padahal hilang setelah restart; QA bisa salah menyimpulkan "aplikasi jalan" saat memakai data mock.
**Uji nanti:** isi storage penuh, korupsi DB, cache bersih, upgrade skema; cek `logcat` untuk `Failed to initialize SQLite`.

### R6 — Rilis tidak siap distribusi · **Tinggi**
**Bukti:** release memakai debug keystore, Proguard/shrink mati, `allowBackup=true`, izin overlay/storage legacy.
**Mengapa berisiko:** tidak bisa diperbarui dengan aman di Play Store, ukuran/keamanan tidak optimal, data dapat diekstrak.
**Uji nanti:** build release, verifikasi tanda tangan, cek `aapt dump permissions`, uji upgrade versi.

### R7 — Kontrol pengaturan mati (bahasa & tema) · **Sedang-Tinggi**
**Bukti:** kamus i18n lengkap tetapi tidak ada pemakaian `useTranslation`; `resolveActiveTheme` tidak dipanggil; semua layar memakai `THEME.colors` statis; `StatusBar style="dark"` tetap.
**Mengapa berisiko:** pengguna mengubah bahasa/tema dan tidak terjadi apa pun — persepsi "aplikasi rusak". Tes dark mode/locale harus diperlakukan sebagai **bug yang sudah diketahui**, bukan kegagalan acak.
**Uji nanti:** ganti bahasa → periksa seluruh teks; ganti tema → periksa warna & status bar; restart → apakah preferensi bertahan.

### R8 — Tipografi tidak sesuai design-refs · **Sedang**
**Bukti:** token menyebut Space Grotesk/Inter, tetapi tidak ada font yang dibundel/dimuat.
**Mengapa berisiko:** tampilan menyimpang dari sumber kebenaran desain; tinggi baris/lebar teks berubah → potensi teks terpotong.
**Uji nanti:** bandingkan screenshot dengan `design-refs/screens/`; uji font scale besar.

### R9 — Gate kualitas merah & lingkungan git · **Sedang**
**Bukti:** 1 test gagal (`schema.test.ts` mengharapkan versi 3, aktual 4), 4 error TS; README mengklaim 63/63; `git` tidak ada di PATH.
**Mengapa berisiko:** aturan proyek mewajibkan `tsc` + test hijau sebelum commit; laporan QA akan bercampur dengan kegagalan gate yang sudah ada.
**Uji nanti:** jalankan gate sebelum/sesudah setiap sesi QA; pisahkan "pre-existing failure" dari "regresi".

### R10 — Semantik undo & penyelesaian tugas tidak konsisten · **Sedang**
**Bukti:** Beranda membatch 4 detik dan flush saat blur/unmount; layar Tugas menulis langsung.
**Mengapa berisiko:** pengguna bisa melihat status berbeda antar layar bila berpindah cepat, atau undo tidak tersedia lagi setelah navigasi.
**Uji nanti:** selesaikan 3 tugas → pindah tab → kembali; bunuh app saat batch pending; tekan undo berkali-kali (rage tap).

### R11 — Testabilitas & aksesibilitas · **Sedang**
**Bukti:** banyak `accessibilityLabel` (baik), tetapi **nol `testID`** di seluruh `src/`; beberapa kontrol hanya ikon.
**Mengapa berisiko:** otomasi harus bergantung pada teks/label yang bisa berubah; elemen tanpa label tidak bisa diuji tanpa menebak koordinat (dan menebak koordinat dilarang).
**Uji nanti:** audit label pada semua `Pressable`; gunakan Maestro berbasis teks/label; catat elemen tanpa label sebagai temuan.

---

## 6. Pertanyaan Terbuka untuk Pemilik

1. **Alarm:** apakah mesin notifikasi native memang belum dikerjakan (dianggap *known limitation*), atau seharusnya sudah ada dan ini regresi? Apakah skill QA boleh melaporkannya sebagai bug P0?
2. **Backup:** apakah enkripsi + Google Drive masih placeholder yang direncanakan? Apakah klaim di UI/README perlu diturunkan dulu, atau QA cukup menandainya?
3. **Cakupan QA:** semua layar, atau fokus dulu ke Home/Calendar/Tasks/Courses/Add? Apakah Settings/Backup/Onboarding ikut diuji di iterasi pertama?
4. **Semester:** perilaku yang diharapkan saat membuat semester baru — langsung aktif, atau tetap non-aktif? Apakah fitur salin semester (`copySemesterPlan`) termasuk scope?
5. **Bahasa & tema:** apakah dua fitur ini akan diimplementasikan, atau sebaiknya disembunyikan sampai siap?
6. **Lokasi skill:** pakai `.agents/skills/android-qa-ux-reviewer/` (mengikuti 29 skill yang sudah ada) atau tetap `.agent/skills/...` seperti permintaan awal?
7. **Data uji:** apakah akun/email hardcoded (`raditya.pratama@gmail.com`) dan data `sem-5` boleh dipakai sebagai dummy, atau perlu data uji khusus?
8. **Perangkat uji:** emulator/API level mana yang jadi acuan? Apakah ada perangkat fisik? (Saat ini `adb` tersedia; `emulator` tidak ada di PATH.)
9. **Git:** `git` tidak dikenali di lingkungan ini. Apakah akan dipasang/diarahkan, atau prosedur branch di `AGENTS.md` ditunda untuk sesi QA?
10. **Release:** apakah penandatanganan release (keystore asli) sudah disiapkan? Ini memengaruhi apakah QA boleh menguji build release.

---

## Lampiran A — Perbedaan Dokumentasi vs Kode

| Klaim dokumen | Kondisi kode |
|---|---|
| "Alarm exact, BOOT_COMPLETED, AlarmManager" (`docs/ARCHITECTURE.md`) | Tidak ada implementasi native; hanya tabel `alarm_queue`. |
| "Backup terenkripsi `.kbk`" (`README.md`, `docs/ARCHITECTURE.md`) | JSON plaintext, `encrypted:false`, tanpa kripto. |
| "Google Drive OAuth/REST" | MMKV lokal + akun hardcoded; backend kosong. |
| "63/63 tests passing" (`README.md:19`) | 71 test, 70 lulus, 1 gagal; typecheck 4 error. |
| "Font Space Grotesk/Inter" (`tokens.ts`) | Tidak ada font dimuat. |
| "Dark mode & bahasa" (`app.config.ts:10`, Settings) | Preferensi tersimpan, tetapi tidak diterapkan ke UI. |

## Lampiran B — Perintah verifikasi yang sudah dijalankan

```powershell
npm test          # 71 test: 70 pass, 1 fail (tests/schema.test.ts:30)
npm run typecheck # 4 error (KawalSemesterModal.tsx:326, TabsLayoutScreen.tsx:157/175/201/219)
Test-Path android\gradlew.bat   # True
adb.exe                          # D:\Android\Sdk\platform-tools\adb.exe
```

**Yang belum diverifikasi (butuh perangkat/emulator):** build `installDebug`, perilaku runtime (alarm, backup, restore, tema, bahasa), crash/ANR, dan kesesuaian visual dengan `design-refs/`.
