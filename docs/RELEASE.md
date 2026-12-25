# Rilis KAWAL (GitHub dan persiapan Play Store)

## Tiga APK
| Berkas | Isi | Untuk |
|---|---|---|
| `KAWAL-vX.Y.Z-universal.apk` | arm64-v8a + armeabi-v7a | Tidak tahu tipe HP, atau ragu |
| `KAWAL-vX.Y.Z-kuat-arm64.apk` | arm64-v8a saja | HP 64-bit modern (hampir semua HP sejak ~2018), lebih kecil |
| `KAWAL-vX.Y.Z-ringan-armv7.apk` | armeabi-v7a saja | HP lama 32-bit / RAM kecil |

Ketiganya memakai kode dan tanda tangan yang sama. Mode performa di dalam app (Pengaturan) tetap berlaku.

## Satu kali: buat keystore
Satu keystore dipakai selamanya. Kalau hilang atau berganti, pengguna harus uninstall untuk memperbarui.
Simpan salinan di tempat aman (di luar repo) dan catat passwordnya sendiri.

```powershell
& "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe" -genkeypair -v `
  -keystore D:\kunci\kawal-release.keystore -alias kawal -keyalg RSA -keysize 2048 -validity 10000
```

Lalu buat `android\keystore.properties` (sudah di-ignore git):

```
KAWAL_STORE_FILE=D:/kunci/kawal-release.keystore
KAWAL_STORE_PASSWORD=...
KAWAL_KEY_ALIAS=kawal
KAWAL_KEY_PASSWORD=...
```

Atau isi empat variabel lingkungan dengan nama yang sama.

## Build
```powershell
powershell -File scripts\build-release.ps1          # 3 APK ke release-out\
powershell -File scripts\build-release.ps1 -Aab     # plus AAB untuk Play Store
```
Tanpa keystore, build berhenti dengan pesan jelas. `-LocalDebugSigning` hanya untuk uji lokal.

## Naikkan versi tiap rilis
- `app.config.ts` -> `version`
- `src/config/appVersion.ts` -> `APP_VERSION` (dibandingkan dengan rilis GitHub oleh popup pembaruan)
- `android/app/build.gradle` -> `versionCode` (harus naik tiap rilis, kalau tidak update ditolak Android) dan `versionName`
- `site/js/config.js` -> tambah versinya di `versi` (pilihan di form masukan website)

`tests/appUpdate.test.ts` gagal bila `APP_VERSION`, `version`, dan `versionName` tidak sama.

## GitHub Release
### Catatan rilis (wajib, permintaan pemilik 2026-12-24)
Setiap pembaruan harus memberi tahu pengguna apa yang baru, diubah, dan diperbaiki. Isi di GitHub dan di aplikasi selalu
sama, karena aplikasi membaca deskripsi GitHub Release.
1. **Selama mengerjakan**: tiap perubahan yang terasa oleh pengguna langsung ditulis di `docs/release-notes/BERIKUTNYA.md`,
   di commit yang sama. Kalimat untuk pengguna, bukan istilah kode.
2. **Kelompok**: hanya tiga judul ini yang dikenali aplikasi: `## Fitur baru`, `## Yang diubah`, `## Yang diperbaiki`.
   Judul tanpa isi dihapus. Maksimal 40 butir, 400 huruf per butir.
3. **Saat rilis**: ganti nama berkas itu jadi `vX.Y.Z.md` dan judulnya jadi `# KAWAL vX.Y.Z`, lalu tempel seluruh isinya ke
   deskripsi GitHub Release tanpa diubah. Buat `BERIKUTNYA.md` baru yang kosong untuk rilis sesudahnya.

`tests/releaseNotes.test.ts` gagal bila versi aplikasi tidak punya catatan, atau ada butir di luar tiga kelompok.

Buat tag `vX.Y.Z`, lalu unggah tiga APK dari `release-out\`. Pengguna memperbarui dengan mengunduh APK baru
dan menimpa pemasangan lama (tanda tangan harus sama).

### Popup pembaruan di dalam app
App yang terhubung internet membaca rilis terbaru lewat `api.github.com/repos/<repo>/releases/latest`
(maksimal sekali sehari; tanpa internet tidak ada yang tampil). Agar popup bekerja:
- Rilis harus **Published** (bukan draft/pre-release) dan tag berbentuk `vX.Y.Z` yang lebih tinggi dari versi terpasang.
- **Isi rilis (description)** ditampilkan sebagai daftar perubahan. Tulis satu poin per baris, mis.
  `- **Mode Gelap**: Tampilan gelap untuk malam hari.` (judul tebal opsional).
- Nama APK wajib memuat `universal`, `arm64`, atau `armv7` (sudah begitu di `build-release.ps1`);
  app memilih APK sesuai CPU HP, lalu cadangan ke universal.
- Unduhan hanya diterima dari `github.com/<repo>/releases/download/`. Android menolak pemasangan bila tanda tangan beda.
- Izin `REQUEST_INSTALL_PACKAGES` dipakai untuk membuka pemasang bawaan. Saat pertama kali, Android meminta pengguna
  mengizinkan "pasang aplikasi dari sumber ini" untuk KAWAL.
- Versi lama yang sudah dibagikan (sebelum fitur ini) tidak punya popup; pembaruan pertama harus dipasang manual.

## Menuju Play Store (supaya tidak kerja dua kali)
- Unggah **AAB** (`-Aab`), bukan APK. Play membagi per CPU sendiri.
- Pakai keystore yang sama sebagai *upload key*. Kalau ingin APK GitHub dan versi Play bisa saling menimpa,
  daftarkan keystore ini sebagai *app signing key* saat pertama kali membuat app di Play Console
  (pilih "Upload a key from Java keystore"). Tanpa itu, Play menandatangani ulang dengan kunci Google dan
  pengguna yang pindah dari APK GitHub ke Play harus uninstall dulu.
- `targetSdkVersion` saat ini 34. Play mewajibkan target yang lebih baru untuk app baru; naikkan bersama Expo SDK
  (SDK 52 mendukung sampai 35) dan uji ulang alarm.
- Izin `USE_FULL_SCREEN_INTENT` dan `USE_EXACT_ALARM` perlu formulir deklarasi di Play Console (kategori alarm/jadwal).
- Siapkan kebijakan privasi (app memakai Google Sign-In untuk cadangan Drive).
