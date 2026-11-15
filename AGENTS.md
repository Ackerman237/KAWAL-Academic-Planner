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

## Cara kerja
- Kerjakan satu hal per sesi (satu langkah, atau satu layar).
- Sebelum menulis kode: baca referensi yang relevan, lalu sebutkan apa yang akan kamu tiru.
- Setelah selesai: bandingkan hasil dengan referensi, lalu laporkan semua perbedaan yang kamu temukan. Jangan bilang "sudah sama" tanpa memeriksa.
