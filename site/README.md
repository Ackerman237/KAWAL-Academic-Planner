# Situs masukan KAWAL

Situs statis (HTML, CSS, JS) tanpa proses build. Satu halaman per fitur, jawaban dikirim ke Supabase setelah pengguna menekan Kirim.

## Struktur
- `index.html`: pengantar dan cara mengisi.
- `masukan.html?f=<id>`: satu halaman per fitur (daftar fitur di `js/data.js`).
- `selesai.html`: ringkasan dan pengiriman.
- `js/config.js`: URL dan anon key Supabase.
- `supabase/schema.sql`: tabel dan aturan keamanan.

## Menyambungkan Supabase (sekali saja)
1. Buat proyek di https://supabase.com.
2. SQL Editor -> jalankan isi `supabase/schema.sql`.
3. Project Settings -> API: salin **Project URL** dan **anon public key** ke `js/config.js`.
4. Jangan pernah memakai `service_role` key di situs ini.

Hasil masukan dibaca di Supabase -> Table Editor -> `masukan`.

## Uji lokal
```powershell
cd site
python -m http.server 8080
```
Buka http://localhost:8080.

## Menayangkan
Otomatis lewat GitHub Actions (`.github/workflows/pages.yml`): setiap perubahan di `site/` pada branch `main` ditayangkan ke GitHub Pages.
Alamat: https://vkaxfyfimlgs.me/KAWAL-Academic-Planner/ (cek di Settings -> Pages bila berubah).
Tiap rilis, tambahkan versinya ke `versi` di `js/config.js`: daftar itu yang dipilih pengisi di langkah terakhir.
Tambahkan `?v=<versi>` pada link dari aplikasi (mis. `index.html?v=1.0.0`) agar versi aplikasi ikut tercatat.

