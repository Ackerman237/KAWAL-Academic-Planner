# Prompt opencode: Implementasi Keputusan Final KAWAL

Salin semua isi di bawah garis ini ke agent **Code** (bukan Plan).

---

Kamu mengerjakan aplikasi KAWAL. Lima keputusan desain sudah final. Implementasikan sesuai urutan di bawah. Baca `AGENTS.md` dulu dan patuhi semua aturannya (terutama aturan warna, aturan branch, dan prosedur commit/push).

## Aturan keras
- Jangan menambah token warna baru. Hanya pakai token yang sudah ada di `src/theme/tokens.ts`, kecuali `surfaceVariant` (#E5E2E1) yang memang sudah ditetapkan di rencana.
- Coral hanya untuk terlambat/darurat/bentrok. Jangan dipakai untuk tombol "Tandai Dibatalkan".
- Jangan menebak warna atau tata letak. Acuan desain ada di `/design-refs/`.
- Commit kecil per fitur sesuai kategori commit di AGENTS.md. Jangan merge ke `main` (hanya untuk rilis).
- Kalau menemukan konflik antara prompt ini dan kode yang sebenarnya, berhenti dan laporkan, jangan mengarang.

## Keputusan final

### 1. Tap kartu kuliah membuka popup
- Kartu akademik: tap membuka `ClassSessionActionModal`.
- Kartu personal (tanpa `courseId`): pertahankan accordion inline yang sudah ada.
- Kartu DIBATALKAN: tap membuka popup yang sama untuk "Pulihkan Jadwal".
- Isi popup: info sesi, status, tombol utama **Tandai Dibatalkan / Pulihkan Jadwal**, tombol sekunder **Lihat Mata Kuliah** (hanya muncul jika `courseId` ada), chip alasan + catatan.
- Jangan pakai long-press atau tombol kecil di pojok kartu.

### 2. Kolom `category` (migrasi v3, minimal)
- Naikkan `SCHEMA_VERSION` ke 3. Migrasi: `ALTER TABLE events ADD COLUMN category TEXT` (nullable), ikuti pola `prev_status` di `client.ts:62-71`.
- Tambahkan di `schema.ts`, `insertEventToDb`, dan mapping `getEventsFromDb`. Pastikan `backupRepo` tetap benar (harusnya otomatis karena memakai fungsi itu).
- Simpan kunci stabil: `ORGANIZATION`, `SELF_STUDY`, `COMMITTEE`, `PERSONAL`. Label Indonesia dipetakan di UI/domain, bukan disimpan di DB.
- Jangan menempel kategori ke `notes`. Jangan bikin filter atau badge per kategori.
- Tambah test migrasi dan test round-trip insert/get untuk `category`.

### 3. Warna aktivitas pribadi
- Kartu: `THEME.colors.surface` (#FFFDF7), badge `lineSand` (#EAE6DB), ikon `User`, label PRIBADI.
- Satu aksen `THEME.colors.course.sky` hanya di badge kecil "PRIBADI".
- Kartu DIBATALKAN: `surfaceVariant` (#E5E2E1) + strikethrough.

### 4. Pengingat (dibatasi)
- Buka dan baca `TaskFormView.tsx` serta `alarmQueueRepo.ts` yang sebenarnya dulu. Laporkan opsi waktu pengingat yang benar-benar ada.
- Reuse blok pengingat yang ada dengan channel NOTIFICATION. Tanpa UI baru. **Default mati.**
- Untuk aktivitas pribadi pakai opsi pendek saja (15/30 menit atau 1 jam). Jangan tampilkan opsi "1 hari".
- Acuan alarm adalah `startMin` aktivitas, bukan waktu tenggat tugas.
- Jika test `reconcileAlarmQueue` ada yang gagal setelah perubahan ini, **revert bagian pengingat saja**, lanjutkan sisanya, dan laporkan.

### 5. Aturan pembatalan sesi
- Hanya untuk jenis `LECTURE`, `PRACTICUM`, `EXAM`. Bukan `PERSONAL`.
- `MOVED`: sembunyikan tombol batal, tampilkan info saja.
- Hanya hari ini dan ke depan. Sesi yang sudah lewat tidak bisa dibatalkan.
- Alasan tidak boleh kosong: chip pertama **"Dosen berhalangan hadir"** terpilih default, catatan bebas opsional. Satu tap langsung bisa simpan.
- Chip alasan: ganti "Reschedule / Dipindah" dengan **"Kelas pengganti menyusul"** (reschedule adalah exception `MOVED`, bukan `CANCELLED`).
- Tanpa dialog konfirmasi (reversibel lewat "Pulihkan Jadwal"). Setelah simpan, popup tetap terbuka dan status berubah.
- Tombol "Tandai Dibatalkan": gaya netral (surface + border ink + ikon `CalendarOff`). Status "Berjalan Normal" tanpa hijau/merah.

## Urutan kerja (selesaikan satu tahap, commit, baru lanjut)
1. **dev**: kolom `category` + migrasi v3, token `surfaceVariant`, `deleteEventExceptionToDb`, `isPersonalFormDirty`, test.
2. **screen/add**: `PersonalActivityFormView` + cabang `type === 'personal'` (termasuk pemilihan kategori dan pengingat opsional).
3. **screen/calendar**: `ClassSessionActionModal` + style, sambungkan ke kartu, perbaiki dependensi `refreshKey`, blokir `isMoved`.
4. Jalankan `tsc` dan `npm test`. Perbaiki semua error.

## Laporan akhir
Sebelum selesai, laporkan:
- File yang diubah per tahap dan commit yang dibuat.
- Hasil `tsc` dan `npm test`.
- Hal yang dipotong atau ditunda (misalnya pengingat) beserta alasannya.
- Daftar yang perlu diuji manual di emulator: tap kartu akademik/personal/batal, batalkan lalu pulihkan, sesi MOVED, sesi yang sudah lewat, backup/restore dengan `category`, pengingat aktivitas pribadi.
