# Rencana Mode Gelap

## Status
- **Tahap 0 selesai:** semua hex/rgba tersebar dipindah ke `src/theme/tokens.ts` (sisa hanya `#10B981` titik status hijau dan scrim hitam).
- **Tahap 1 selesai:** `LIGHT_COLORS`/`DARK_COLORS`, palet aktif dipilih saat app dibuka (`src/theme/scheme.ts`), StatusBar mengikuti, halaman Tampilan memberi tahu perlu buka ulang.
- Keputusan: restart dulu; layar tanpa desain gelap diturunkan dari token; aksen gelap diredupkan (tanpa putih/pastel terang), teks krem kontras >= 4.5:1 (diuji di `tests/darkPalette.test.ts`).
- **Revisi palet gelap "Tinta Malam":** emas/kuning dan merah-ungu dibuang (keruh di latar gelap). Latar biru-hitam, aksen utama teal, biru, hijau, merah bata; teks krem. Token baru `line` (border) dan `shadow` (bayangan) dipisah dari `ink`; di mode gelap keduanya diredupkan agar daftar tidak terlalu tegas, tetap 2px solid + bayangan keras tanpa blur.
- **Ganti tema menutup app otomatis:** modul native `AppControl` (`android/.../AppControlModule.kt`) mematikan proses, pengguna membuka lagi. Perlu build ulang APK; di build lama jatuh ke `BackHandler.exitApp()` (runtime JS mungkin tidak ikut mati).
- **Belum diverifikasi visual di HP.** Tahap 2 (ganti langsung tanpa restart) belum dikerjakan.

## Kondisi sekarang
- Pilihan Terang/Gelap/Sistem sudah tersimpan (`themeRepo`), tetapi **tidak ada yang memakainya**. Semua layar tetap terang.
- `resolveActiveTheme()` di `src/domain/theme.ts` sudah ada dan teruji, hanya belum dipanggil dari UI.
- Palet gelap ada di `COLORS.dark` (`src/theme/tokens.ts`): latar `#121316`, kartu `#1C1D22`, teks/border `#F2EDE0`.
- Satu-satunya desain gelap: `design-refs/code/beranda-dark-mode.html` (hanya Beranda, tanpa screenshot). Dari sana: teks sekunder `#D3CDBD`, bayangan keras krem `3px 3px 0 #F2EDE0`, teks di atas warna pastel/kuning tetap `#171717`.
- Konflik sumber: `SHADOWS.darkCard` di tokens memakai `#404040`, desain memakai `#F2EDE0`. Ikuti desain (prioritas export Stitch).

## Hambatan teknis
1. `THEME` adalah konstanta statis yang dibaca saat modul dimuat, dan 62 file memakainya di dalam `StyleSheet.create` tingkat modul. Warna tidak bisa berganti saat app berjalan tanpa mengubah cara style dibuat.
2. `THEME.colors.ink` dipakai untuk tiga hal berbeda: teks, border/bayangan, dan teks di atas warna aksen. Di mode gelap `ink` jadi krem, tetapi teks di atas tombol kuning harus tetap gelap. Perlu token terpisah (mis. `onAccent`), dan tiap pemakaian `ink` harus diperiksa konteksnya.
3. Ada sekitar 76 warna hex/rgba tertulis langsung di 16 file (kebanyakan `home.styles.ts`, `add.styles.ts`, `tabs.styles.ts`). Melanggar aturan AGENTS.md dan harus dipindah ke token dulu, apa pun pendekatannya.
4. Token turunan (`surfaceAlt`, `lineSand`, `tintYellow`, `tintCoral*`, `stoneDeep`, `muted*`) belum punya padanan gelap.
5. `StatusBar style="dark"` di `app/_layout.tsx` dan warna bar sistem harus ikut berubah.

## Pendekatan yang disarankan (bertahap)
**Tahap 0: fondasi token** (tanpa perubahan tampilan)
- Pindahkan semua hex/rgba tersebar ke `tokens.ts`.
- Tambah token semantik: `onAccent`, `textSecondary`, `border`, `shadow`, dan padanan gelap untuk token turunan.
- Putuskan konvensi: `ink` = teks/border pada permukaan; `onAccent` = teks di atas warna aksen.

**Tahap 1: tema ditentukan saat app dibuka** (murah, sedikit file)
- `COLORS`/`THEME` dihitung sekali saat start dari preferensi tersimpan + `Appearance.getColorScheme()`.
- Mengganti pilihan memunculkan pesan "Mulai ulang app untuk menerapkan".
- Tidak mengubah 62 file layar secara struktur; yang perlu dikerjakan hanya audit `ink` dan token baru.
- Kekurangan: tidak langsung berganti, dan mode Sistem tidak mengikuti perubahan saat app terbuka.

**Tahap 2: ganti langsung tanpa restart** (opsional, besar)
- `ThemeProvider` + `useTheme()`, dan style dibuat lewat `createStyles(theme)` yang di-memo per layar.
- Menyentuh hampir semua file layar dan komponen `ui/`; kerjakan per layar (satu layar per sesi) sesuai AGENTS.md.

## Urutan layar (setelah Tahap 0)
1. `components/ui/` (Card, Button, Input, Badge, Checkbox, modal): dipakai semua layar.
2. Beranda (ada desain acuan).
3. Pengaturan + sub-halaman (baru, sedikit warna).
4. Kalender, Tugas, Mata Kuliah, Detail MK, Tambah, Onboarding, Backup.

## Perlu keputusan pemilik (aturan 6)
- Hanya Beranda yang punya desain gelap. Layar lain: boleh diturunkan otomatis dari token yang sama, atau mau dibuatkan desain Stitch dulu?
- Tahap 1 (perlu restart) cukup untuk versi pertama, atau harus langsung ganti tanpa restart?
- Warna kategori mata kuliah (periwinkle, lilac, pink, dll.) tetap pastel di mode gelap seperti desain Beranda gelap?

## Verifikasi
- `tsc` + `npm test` (tambah tes: `resolveActiveTheme`, token gelap lengkap, tidak ada hex di luar `tokens.ts`).
- Cek tiap layar di mode gelap: kontras teks, bayangan krem terlihat, teks di atas kuning tetap terbaca, status bar benar.
- Bandingkan Beranda dengan `beranda-dark-mode.html`.
