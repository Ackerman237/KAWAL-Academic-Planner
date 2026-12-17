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
- `android/app/build.gradle` -> `versionCode` (harus naik tiap rilis, kalau tidak update ditolak Android) dan `versionName`

## GitHub Release
Buat tag `vX.Y.Z`, lalu unggah tiga APK dari `release-out\`. Pengguna memperbarui dengan mengunduh APK baru
dan menimpa pemasangan lama (tanda tangan harus sama).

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
