# Scenario Matrix

One row = one session. Pick the row, run it, report it. Do not run the whole table and dump the results.

**Prep that applies to every row**
- Build installed with `installDebug`, `adb logcat -c` executed right before you start.
- Dummy data only, prefixed so it is obviously fake: `QA-01 Algoritma`, `QA-01 Tugas`.
- If the row changes persistent state, know how you will clean up (usually in-app delete, sometimes `clearState`).
- If the expected behaviour is not written in the design, the row says **"konfirmasi pemilik"** — ask. Do not decide what is correct and then file a bug against your own decision.

---

## A. Happy paths (the app must not be broken here)

| ID | Scenario | Steps | Expected | Watch for |
|---|---|---|---|---|
| A-01 | Cold start, first run | `adb shell pm clear com.syukron.academicplanner` → launch | Onboarding shows, then Home | White screen, infinite spinner, crash before first frame |
| A-02 | Create a course | Mata Kuliah → tambah → isi nama/kode/SKS/dosen/ruang → simpan | Course appears in list, persists after app restart | Field silently dropped; list not refreshed; row duplicated |
| A-03 | Create a weekly schedule | Tambah → Jadwal → pilih MK, hari, jam, ruang → simpan | Event appears on Kalender at the right day/time | Off-by-one day; time shifted by timezone; event on wrong week |
| A-04 | Create a task | Tambah → Tugas → judul, deadline, prioritas, tipe → simpan | Appears in Tugas and in Home's upcoming list | Not appearing in one of the two surfaces |
| A-05 | Complete a task + undo | Tugas → tandai selesai → undo | Status returns to previous, no duplicate row | Undo dead after navigating away |
| A-06 | Calendar month navigation | Kalender → geser bulan maju/mundur | Grid correct, dots on the right dates | Dot on wrong date at month boundary; grid 41/43 cells |
| A-07 | Conflict warning | Buat dua jadwal yang benar-benar overlap | `conflict-warning` modal appears, user can cancel or continue | Modal not dismissible; continues and saves twice |
| A-08 | Switch semester | Pilih semester lain | Home/Kalender/Tugas/MK all show that semester's data | Only the current screen updates (known weak point) |
| A-09 | Search | Cari nama MK dan judul tugas | Matching results; blank query → empty | Blank query returns everything; results from another semester |
| A-10 | Backup + restore | Pengaturan → Backup → buat file → restore file yang sama | Data identik sebelum/sesudah | Restore wipes then fails to reinsert; count mismatch |

---

## B. Domain edge cases (where this app actually breaks)

| ID | Scenario | Steps | Expected | Watch for |
|---|---|---|---|---|
| B-01 | Recurrence: exception **before** the date | Buat jadwal mingguan → batalkan satu pertemuan minggu depan → lihat minggu ini | Minggu ini tetap ada, minggu depan hilang | Exception applied to the whole series |
| B-02 | Recurrence: exception **on** the date | Sama, tapi batalkan pertemuan hari ini | Hari ini hilang, minggu depan tetap | Off-by-one weekday |
| B-03 | `MOVED` exception | Pindahkan satu pertemuan ke hari lain | Muncul di hari baru, hilang dari hari lama | Muncul di dua tempat |
| B-04 | Edit series after an exception exists | Buat exception → ubah jam seri | Semua pertemuan berubah **kecuali** yang di-exception | Exception hilang / semua ikut berubah |
| B-05 | Back-to-back schedule | 08:00–09:00 dan 09:00–10:00 | **Tidak** ada peringatan bentrok | False positive conflict |
| B-06 | Overlap with a cancelled exception | Jadwal A dibatalkan hari ini, jadwal B menabrak slot itu | **Tidak** ada peringatan | Peringatan muncul untuk slot yang sudah kosong |
| B-07 | Overlap across semesters | Dua MK berbeda semester, jam sama | Tidak ada peringatan lintas semester | Peringatan salah semester |
| B-08 | Deadline exactly "now" | Tugas dengan deadline = waktu sekarang | Status urgensi masuk akal dan konsisten di Home vs Tugas | Satu layar bilang "terlambat", layar lain "hari ini" |
| B-09 | Task deadline in the past | Tugas dengan deadline kemarin | Ditandai terlambat, tetap bisa diedit/dihapus | Crash saat menghitung selisih |
| B-10 | SKS boundary | MK dengan SKS `0` lalu `24` lalu `25` | Validasi menolak yang tidak masuk akal — **konfirmasi pemilik** batasnya | Tersimpan tanpa validasi, atau crash |
| B-11 | Duplicate course code | Dua MK dengan kode sama | **konfirmasi pemilik** (blokir atau izinkan) | Diam-diam menimpa salah satu |
| B-12 | Delete a course that has events/tasks | Hapus MK yang dipakai jadwal | **konfirmasi pemilik** (cascade atau blokir) | Event yatim tetap tampil, atau crash saat membuka detail |
| B-13 | New semester is inactive | Buat semester baru → lihat daftar | Terlihat sebagai non-aktif, bisa diaktifkan | Otomatis aktif dan mengosongkan tampilan |
| B-14 | Switch semester then restart | Pindah semester → tutup app → buka lagi | Pilihan semester bertahan — **konfirmasi pemilik** | Kembali ke default `sem-5` (dugaan: memang begitu) |
| B-15 | Restore over non-empty data | Isi data → restore file lain | Data lama tergantikan sepenuhnya, tanpa sisa | Sebagian data lama tersisa / tabel terhapus lalu gagal isi |
| B-16 | Restore file rusak | Restore file yang bukan `.kbk` / terpotong | Ditolak dengan pesan jelas, data lama utuh | Data lama terhapus sebelum validasi |

> B-16 is the highest-value case in this entire table. "Delete first, validate later" is a data-loss bug, and the restore path is already documented as deleting all tables.

---

## C. Absurd and adversarial input

| ID | Scenario | Steps | Expected | Watch for |
|---|---|---|---|---|
| X-01 | Rage tap "Simpan" | Tap simpan 10× cepat | Satu record dibuat | 10 duplicates, or 2–3 before disable kicks in |
| X-02 | Spam Back inside a form | Buka form → Back 5× cepat | Keluar sekali, tidak ada layar hantu | Layar dobel, form setengah tertutup, app keluar total |
| X-03 | Back with unsaved changes | Isi form → Back | **konfirmasi pemilik** (buang atau tanya) | Data hilang tanpa peringatan |
| X-04 | Keyboard + dialog | Buka form → fokus input → buka date picker | Dialog di atas keyboard, input masih terbaca | Dialog tertutup keyboard, tombol simpan tidak terjangkau |
| X-05 | Background mid-form | Isi form → Home → buka lagi | Form utuh | Form kosong / app restart |
| X-06 | Empty submit | Semua field kosong → simpan | Validasi menolak dengan pesan per field | Tersimpan sebagai record kosong; crash |
| X-07 | Whitespace only | Isi `"   "` di judul → simpan | Ditolak atau di-trim | Record tanpa judul, tidak bisa dihapus |
| X-08 | 500+ characters | Judul 500 karakter | Dibatasi atau terpotong rapi | Layout pecah, tombol terdorong keluar layar, DB error |
| X-09 | Emoji + simbol | Judul `🔥 UAS 🔥 <>&"'` | Tersimpan dan tampil utuh | Crash saat render, karakter jadi `?`, injeksi ke query |
| X-10 | Newline di judul | Tempel teks multi-baris | Satu baris atau wrap wajar | Baris meluber keluar card |
| X-11 | Angka ekstrem di SKS/jam | `999`, `-1`, `1.5`, `08:99` | Ditolak validasi | Crash, atau tersimpan lalu merusak kalender |
| X-12 | Double-open modal | Tap dua jadwal beruntun | Satu modal, atau modal bergantian rapi | Dua modal menumpuk, satu tidak bisa ditutup |
| X-13 | Tap during loading | Tap tab lain saat data masih dimuat | Tidak ada state campur | Layar kosong permanen, spinner tak berhenti |
| X-14 | Rotate / multi-window | Split-screen lalu ubah ukuran | Layout menyesuaikan, tidak crash | (Portrait-only → catat sebagai batasan, bukan bug rotasi) |

---

## D. What a good session looks like

1. One ID (e.g. `B-16`).
2. Fresh logcat.
3. Steps performed, with a screenshot at the moment of failure.
4. Logcat slice around the failure.
5. A verdict: **PASS**, **FAIL** (with report), or **BLOCKED** (with the reason — usually a missing label).
6. If FAIL: file + line where the cause most likely lives, and a proposed patch.

A session that ends "everything looks fine" without a logcat and a screenshot is not a session; it is an opinion.
