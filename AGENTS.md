# AGENTS.md: Aturan Desain (WAJIB)

Desain di folder `/design-refs/` adalah SATU-SATUNYA sumber kebenaran untuk tampilan app ini.
Tugasmu meniru desain itu semirip mungkin. Kamu BUKAN desainer di proyek ini.

## Sumber kebenaran (urutan prioritas)
1. Kode export Stitch di `/design-refs/code/` (angka pasti: warna, padding, radius, font)
2. File SVG di `/design-refs/svg/` (logo dan ikon khas)
3. Screenshot di `/design-refs/screens/` (acuan layout dan tata letak)
4. `DESIGN.md` (ringkasan yang sudah disetujui pemilik)

Jika sumber bertentangan, ikuti urutan di atas.

## Aturan keras
1. Jangan menebak. Nilai warna, ukuran, spasi, radius, border, dan font harus diambil dari export Stitch, bukan dari perkiraan screenshot.
2. Jangan berimprovisasi. Jangan menambah, mengurangi, atau "memperbaiki" elemen desain, warna, atau gaya.
3. Jangan hardcode nilai desain di file layar. Semua nilai warna, font, spasi, radius, dan border diimpor dari `src/theme/tokens.ts`.
4. Komponen dipakai ulang. Card, tombol, input, badge, dan sheet dibuat sekali di `src/components/ui/`, lalu dipakai di semua layar. Jangan membuat versi custom di layar.
5. Logo dan ikon khas memakai SVG asli dari `/design-refs/svg/`. Jangan diganti ikon library.
6. Jika ada detail yang tidak jelas atau tidak ada di desain (state, perilaku, ukuran), TANYA pemilik. Jangan mengarang.
7. Pemisahan Style dan Skrip (Clean Code - WAJIB): DILARANG MENULIS `StyleSheet.create` atau script logika panjang di dalam file route `app/`. Folder `app/` HANYA berfungsi sebagai route wrapper tipis (`export { default } from '../../src/screens/<feature>';`). Seluruh implementasi layar dan styling wajib diletakkan di `src/screens/<feature>/` dengan struktur terpisah:
   - `<Feature>Screen.tsx`: Murni deklarasi UI, JSX, dan state layar.
   - `<feature>.styles.ts`: File style mandiri (`StyleSheet.create`) berdampingan dengan komponen layarnya.
   - `index.ts`: Barrel export.
   - Sub-komponen spesifik layar diletakkan di folder `src/screens/<feature>/components/`.
8. Tidak ada pendobelan penulisan kode: Logika kalkulasi, query data, dan dataset mock dipusatkan di `src/domain/` dan `src/data/`, dilarang diduplikasi atau ditulis inline di file layar.
9. Jiwa dan Karakter Neo-Brutalism (WAJIB): Desain aplikasi ini berakar kuat pada estetika Neo-Brutalism yang tegas, industrial, dan berani:
   - **Border Tegas & Solid**: Semua card, tombol, badge, input, modal, dan container wajib menggunakan border hitam solid (`#171717` atau `THEME.colors.ink`) dengan ketebalan standar 2px (`THEME.shapes.border.width`) atau minimal 1.5px. DILARANG membuat elemen tanpa border (borderless), border tipis 0.5px/1px, atau border transparan pudar.
   - **Mechanical Hard Drop Shadows (Bayangan Mati)**: Seluruh elevasi visual wajib berupa bayangan mekanikal mati tanpa blur (`shadowColor: THEME.colors.ink`, `shadowOffset: { width: 2, height: 2 }` hingga `{ width: 4, height: 4 }`, `shadowOpacity: 1`, `shadowRadius: 0`, `elevation: 2-4`). DILARANG memakai soft blur shadow atau glassmorphism yang menghilangkan jiwa brutalist.
   - **Divider & Sumbu Grid Tegas**: Garis penanda jam, sumbu vertikal linimasa (*timeline vertical spine*), dan batas seksi wajib berupa garis solid kontras tinggi (minimal 2px solid `#DCDAD4` atau hitam solid `#171717`), DILARANG menggunakan garis abu-abu samar pudar 10-15% yang membuat layar terkesan polos seperti kertas catatan biasa.
   - **Tipografi Berani & Micro-Badging**: Judul dan angka wajib memakai font tegas (`THEME.typography.fonts.headline` dengan `fontWeight: '700'` atau `'800'`). Badge status harus tegas berbingkai hitam dengan warna pastel/fungsional yang kontras.

## Cara kerja
- Kerjakan satu hal per sesi (satu langkah, atau satu layar).
- Sebelum menulis kode: baca referensi yang relevan, lalu sebutkan apa yang akan kamu tiru.
- Setelah selesai: bandingkan hasil dengan referensi, lalu laporkan semua perbedaan yang kamu temukan. Jangan bilang "sudah sama" tanpa memeriksa.

## Aturan Git & Manajemen Branch Otomatis (WAJIB)
Pemilik proyek mengerjakan perbaikan secara organik lintas layar (*multi-screen*). Tugas agent adalah **mengklasifikasi file yang disentuh secara otomatis dan mendistribusikan commit/push ke branch yang sesuai** tanpa perlu diminta atau diingatkan manual oleh pemilik.

### Pemetaan Branch Resmi Proyek
1. `screen/home`:
   - `src/screens/home/` (HomeScreen, home.styles.ts, homeUtils, sub-komponen home)
   - Route `app/(tabs)/index.tsx`
2. `screen/calendar`:
   - `src/screens/calendar/` (CalendarScreen, calendar.styles.ts)
   - `src/screens/modals/` (ConflictWarningModal, dsb.)
   - Route `app/(tabs)/calendar.tsx`, `app/modals/`
3. `screen/tasks`:
   - `src/screens/tasks/` (TasksScreen, TaskDetailModal, tasks.styles.ts)
   - Route `app/(tabs)/tasks.tsx`
4. `screen/courses`:
   - `src/screens/courses/` (CoursesScreen, courses.styles.ts)
   - `src/screens/course-detail/` (CourseDetailScreen, courseDetail.styles.ts)
   - Route `app/(tabs)/courses.tsx`, `app/course/`
5. `screen/add`:
   - `src/screens/add/` (AddActionSheetScreen, TaskFormView, ScheduleFormView, ExamFormView)
   - Komponen modal pemilih khusus form (`KawalDatePickerModal`, `KawalTimePickerModal`, `KawalCourseDropdownModal`, `KawalConfirmModal`)
   - Route `app/(tabs)/add.tsx`
6. `dev`:
   - Branch integrasi utama tempat semua screen yang sudah lolos uji (`tsc` & `npm test`) disatukan secara komprehensif.
   - Perubahan fondasi bersama (`src/domain/`, `src/data/`, `src/theme/`, `src/components/ui/`, konfigurasi root, docs) diintegrasikan ke `dev`.

### Prosedur Commit & Push Otomatis oleh Agent
1. **Analisa Diff**: Periksa seluruh file yang dimodifikasi (`git status`).
2. **Klasifikasi Perubahan**: Pisahkan staged files sesuai pemetaan layar di atas.
3. **Commit & Push Presisi**:
   - Berikan commit message konvensional (`feat(...)`, `fix(...)`, `refactor(...)`) yang deskriptif.
   - Kirim ke branch spesifik layarnya dan sinkronkan ke branch integrasi `dev`.
   - Dilarang menumpuk semua modifikasi layar lain ke satu branch saja (seperti `screen/home`).
