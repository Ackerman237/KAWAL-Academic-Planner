# Keputusan Final KAWAL: Aktivitas Pribadi & Pembatalan Sesi

Jalan tengah dari dua usulan. Tiga dari lima poin sudah sama di kedua usulan, dua poin (kategori dan pengingat) diputuskan dengan kompromi.

## Ringkasan

| # | Keputusan | Hasil |
|---|-----------|-------|
| 1 | Tap kartu kuliah | Popup `ClassSessionActionModal`; "Lihat Mata Kuliah" jadi tombol sekunder |
| 2 | Kategori | Kolom `category` nullable (migrasi v3), tanpa filter/badge dulu |
| 3 | Warna aktivitas pribadi | Kartu netral + satu aksen `course.sky` hanya di badge "PRIBADI" |
| 4 | Pengingat | Masuk scope, hanya reuse blok yang sudah ada, default mati |
| 5 | Aturan batal | Hanya akademik, bukan MOVED, hari ini ke depan, alasan default terpilih |

## 1. Tap kartu kuliah: popup

- Kartu akademik: tap membuka popup.
- Kartu personal (tanpa `courseId`): tetap accordion inline.
- Kartu DIBATALKAN: tap membuka popup yang sama untuk "Pulihkan Jadwal". Ini menutup celah kartu batal yang sekarang tidak bisa ditekan.
- Isi popup: info sesi, status, **Tandai Dibatalkan / Pulihkan Jadwal** (utama), **Lihat Mata Kuliah** (sekunder, hanya muncul jika `courseId` ada), chip alasan + catatan.
- Jangan pakai long-press (tidak terlihat) atau tombol kecil di pojok kartu (touch target di bawah 44x44px).

## 2. Kategori: kolom `category` nullable, versi minimal

- `SCHEMA_VERSION` naik ke 3, `ALTER TABLE events ADD COLUMN category TEXT` (pola sama seperti `prev_status` di `client.ts:62-71`).
- Tambah di `schema.ts`, `insertEventToDb`, dan mapping `getEventsFromDb`. `backupRepo` ikut aman karena memakai fungsi itu.
- Simpan kunci stabil: `ORGANIZATION`, `SELF_STUDY`, `COMMITTEE`, `PERSONAL`. Label Indonesia dipetakan di UI/domain.
- Tidak menempel `[Organisasi]` di `notes` (data jadi teks bebas, harus di-parse ulang kalau nanti perlu filter).
- Belum ada filter atau badge per kategori.

## 3. Warna: netral + aksen kecil

- Kartu: `THEME.colors.surface` (#FFFDF7), badge `lineSand` (#EAE6DB), ikon `User`, label PRIBADI.
- Satu aksen `course.sky` hanya di badge kecil "PRIBADI". Jika terasa mengganggu, buang (perubahan satu baris).
- Tidak ada token warna baru (aturan AGENTS: jangan menebak warna di luar `/design-refs/`).
- Kartu batal memakai `surfaceVariant` (#E5E2E1) + strikethrough, jadi tetap berbeda.

## 4. Pengingat: masuk, tapi dibatasi

- Reuse blok pengingat di `TaskFormView.tsx` dengan channel NOTIFICATION, tanpa UI baru, **default mati**.
- Cek isi `TaskFormView.tsx` yang sebenarnya dulu: satu usulan menyebut 15/30 menit, yang lain 30 menit/3 jam/1 hari.
- Untuk aktivitas pribadi, opsi "1 hari" tidak masuk akal. Pakai opsi pendek saja (15/30 menit atau 1 jam).
- Acuan alarm adalah `startMin` aktivitas, bukan tenggat tugas.
- Jika ada tes `reconcileAlarmQueue` yang gagal: potong fitur pengingat dan tunda.

## 5. Aturan pembatalan

- Jenis: `LECTURE`, `PRACTICUM`, `EXAM`. Bukan `PERSONAL`.
- `MOVED`: tombol batal disembunyikan, tampilkan info saja (model exception tidak bisa membatalkan slot hasil pindahan).
- Waktu: hanya hari ini dan ke depan.
- Alasan: chip pertama "Dosen berhalangan hadir" terpilih default, catatan opsional, alasan tidak boleh kosong.
- Tanpa dialog konfirmasi (reversibel lewat "Pulihkan Jadwal"). Setelah simpan, popup tetap terbuka dan status berubah.
- Ganti chip "Reschedule / Dipindah" dengan **"Kelas pengganti menyusul"**. Reschedule adalah exception `MOVED` di domain, bukan `CANCELLED`.
- Tombol "Tandai Dibatalkan" bergaya netral (surface + border ink + ikon `CalendarOff`), bukan coral. Coral hanya untuk terlambat/darurat/bentrok. Status "Berjalan Normal" tanpa hijau/merah.

## Urutan kerja

1. **dev**: kolom `category` + migrasi v3, token `surfaceVariant`, `deleteEventExceptionToDb`, `isPersonalFormDirty`, test.
2. **screen/add**: `PersonalActivityFormView` + cabang `type === 'personal'`.
3. **screen/calendar**: `ClassSessionActionModal` + style, sambungkan ke kartu, perbaiki dependensi `refreshKey`, blokir `isMoved`.
4. Verifikasi `tsc` + `npm test`, lalu uji emulator.

Catatan: pindah ke agent Code untuk implementasi, dan pastikan `git` ada di PATH agar prosedur commit/push otomatis di AGENTS.md berjalan.
