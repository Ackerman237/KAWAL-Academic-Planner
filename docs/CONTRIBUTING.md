# 🤝 Panduan Kontribusi KAWAL

Terima kasih telah berkontribusi pada pengembangan **KAWAL: Academic Planner**! Untuk menjaga basis kode tetap bersih, teruji, dan selaras dengan standar desain, harap ikuti panduan berikut.

---

## 1. Aturan Percabangan Git (Branching Strategy)

> ⚠️ **ATURAN MUTLAK:** Dilarang keras melakukan commit atau push langsung ke branch `main`. Branch `main` hanya digunakan untuk rilis produksi resmi.

- **`main`**: Khusus versi rilis yang sudah stabil dan teruji.
- **`dev`**: Basis pengembangan aktif utama.
- **`feat/<nama-fitur>`** atau **`fix/<nama-perbaikan>`**: Dibuat bercabang dari `dev` untuk pekerjaan fitur atau perbaikan bug spesifik, lalu digabungkan kembali ke `dev` melalui Pull Request (PR).

---

## 2. Aturan Desain & Kode Bersih (Clean Code Rules)

Semua kontributor dan AI agent wajib mematuhi aturan baku berikut:

1. **Sumber Kebenaran Desain (Single Source of Truth):**
   - Nilai token (warna, font, margin, padding, border width, radius) **wajib diimpor dari `src/theme/tokens.ts`**. Dilarang melakukan *hardcode* nilai warna atau ukuran acak di dalam file komponen/layar.
2. **Pemisahan Layar dan Style:**
   - Direktori `app/` hanya berfungsi sebagai pembungkus rute tipis (*thin route wrappers*), contoh: `export { default } from '../../src/screens/<feature>';`.
   - File implementasi layar diletakkan di `src/screens/<feature>/<Feature>Screen.tsx`.
   - File styling mandiri diletakkan di `src/screens/<feature>/<feature>.styles.ts` menggunakan `StyleSheet.create`.
   - Barrel export di `src/screens/<feature>/index.ts`.
3. **Pemusatan Logika Bisnis:**
   - Logika kalkulasi waktu, pemetaan data, dan query SQL diletakkan di `src/domain/` dan `src/data/repositories/`. Jangan menulis logika query SQL inline di dalam komponen layar.

---

## 3. Alur Verifikasi Kualitas (Quality Gates)

Sebelum membuat Pull Request atau melakukan commit, pastikan seluruh pemeriksaan berikut berhasil tanpa error:

```bash
# 1. Pengecekan Integritas Tipe TypeScript
npm run typecheck

# 2. Menjalankan Seluruh Automated Test Suite
npm test

# 3. Verifikasi Bundling Metro
npx expo export --platform android --no-bytecode
```

---

## 4. Konvensi Pesan Commit (Conventional Commits)

Gunakan format standar:
- `feat(jadwal): tambah deteksi bentrok ruangan kuliah`
- `fix(bundling): perbaiki resolusi ekstensi TabsLayoutScreen`
- `docs(arsitektur): perbarui diagram C4 level 2 container`
- `test(alarm): tambah unit test rekonsiliasi rolling window`
