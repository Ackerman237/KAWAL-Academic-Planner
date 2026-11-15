# 🗄️ Dokumentasi Skema Basis Data KAWAL

Dokumentasi ini memaparkan desain skema relasional, indeks performa, dan strategi integritas basis data lokal **KAWAL: Academic Planner** yang dikelola melalui SQLite (`expo-sqlite`) dan Drizzle ORM.

---

## 1. Diagram Relasi Entitas (ERD)

```mermaid
erDiagram
    semesters ||--o{ courses : "memiliki (RESTRICT)"
    semesters ||--o{ events : "memiliki (RESTRICT)"
    semesters ||--o{ tasks : "memiliki (RESTRICT)"
    courses ||--o{ events : "dijadwalkan (SET NULL)"
    courses ||--o{ tasks : "memiliki tugas (SET NULL)"
    events ||--o{ event_exceptions : "pengecualian (CASCADE)"
    events ||--o{ reminders : "aturan alarm (CASCADE)"
    tasks ||--o{ reminders : "aturan alarm (CASCADE)"
    reminders ||--o{ alarm_queue : "antrean rolling (CASCADE)"

    semesters {
        text id PK
        text name
        text start_date
        text end_date
        integer is_active
        integer archived_at
        integer created_at
        integer updated_at
    }

    courses {
        text id PK
        text semester_id FK
        text name
        text code
        text lecturer
        text class_name
        integer credits
        text color_key
        integer sort_order
        integer deleted_at
        integer created_at
        integer updated_at
    }

    events {
        text id PK
        text semester_id FK
        text course_id FK
        text kind
        text title
        text room
        text notes
        text repeat
        integer weekday
        integer interval_weeks
        text date
        text valid_from
        text valid_until
        integer start_min
        integer end_min
        integer deleted_at
        integer created_at
        integer updated_at
    }

    event_exceptions {
        text id PK
        text event_id FK
        text date
        text type
        text new_date
        integer new_start_min
        integer new_end_min
        text new_room
        text note
        integer created_at
    }

    tasks {
        text id PK
        text semester_id FK
        text course_id FK
        text title
        text notes
        text type
        integer due_at
        integer due_has_time
        integer priority
        text status
        text prev_status
        integer completed_at
        integer deleted_at
        integer created_at
        integer updated_at
    }

    reminders {
        text id PK
        text target_type
        text event_id FK
        text task_id FK
        text title
        text channel
        integer offset_min
        integer start_at
        text repeat_json
        integer is_enabled
        integer deleted_at
        integer created_at
        integer updated_at
    }

    alarm_queue {
        integer id PK
        text reminder_id FK
        text occurrence_key
        integer fire_at
        text channel
        text title
        text body
        text deep_link
        integer registered_at
        integer fired_at
    }
```

---

## 2. Kamus Data & Spesifikasi Tabel

### 2.1. Tabel `semesters`
Mengelola periode akademik. Hanya satu semester yang diizinkan aktif dalam satu waktu melalui indeks unik parsial.
- **`ux_semesters_one_active`**: `UNIQUE(is_active)` (memastikan integritas status aktif).

### 2.2. Tabel `courses` (Mata Kuliah)
Menampung entitas mata kuliah dalam semester tertentu.
- **Relasi:** `semester_id` merujuk ke `semesters(id)` dengan `ON DELETE RESTRICT` (semester tidak boleh dihapus jika masih memiliki mata kuliah).
- **`ix_courses_sem`**: `INDEX(semester_id, sort_order)` (mengoptimalkan urutan tampilan daftar mata kuliah).

### 2.3. Tabel `events` (Jadwal & Kuliah Mingguan)
Menyimpan jadwal berulang mingguan (`repeat = 'WEEKLY'`) maupun jadwal insidental (`repeat = 'NONE'`).
- **Waktu dalam Menit:** Waktu mulai (`start_min`) dan selesai (`end_min`) disimpan dalam integer `0 - 1440` (menit dari tengah malam) untuk kalkulasi overlap yang sangat cepat.
- **Indeks Kinerja:**
  - `ix_events_weekly`: `INDEX(semester_id, weekday, start_min)`
  - `ix_events_oneoff`: `INDEX(semester_id, date)`
  - `ix_events_course`: `INDEX(course_id)`

### 2.4. Tabel `event_exceptions` (Pengecualian Jadwal)
Menangani kelas pengganti atau kuliah yang ditiadakan pada tanggal tertentu tanpa mengubah jadwal master mingguan.
- **`ux_event_exceptions_event_date`**: `UNIQUE(event_id, date)` (mencegah duplikasi pengecualian pada tanggal yang sama).

### 2.5. Tabel `tasks` (Daftar Tugas & Deadline)
Mencatat tenggat waktu tugas, laporan, kuis, atau proyek dengan prioritas dan pelacakan status.
- **Indeks Kinerja:**
  - `ix_tasks_open`: `INDEX(semester_id, due_at)` (untuk query daftar tugas aktif terurut waktu).
  - `ix_tasks_done`: `INDEX(semester_id, completed_at)` (untuk riwayat tugas selesai).
  - `ix_tasks_course`: `INDEX(course_id, due_at)` (untuk melihat tugas per mata kuliah).

### 2.6. Tabel `reminders` & `alarm_queue`
Mengatur aturan notifikasi dan memetakan jadwal berulang ke antrean eksekusi konkret 14 hari ke depan.
- **`ux_alarmq_reminder_occ`**: `UNIQUE(reminder_id, occurrence_key)` (mencegah pendaftaran alarm ganda untuk slot jadwal yang sama).
- **`ix_alarmq_fire`**: `INDEX(fire_at)` (pencarian alarm yang siap dibunyikan).

---

## 3. Konfigurasi SQLite & Transaksi

Inisialisasi database di `src/data/db/client.ts` secara wajib mengaktifkan pragma berikut:
```sql
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA busy_timeout = 5000;
```

Operasi penulisan massal (seperti impor cadangan atau perencanaan alarm 14 hari) wajib dibungkus dalam blok transaksi `BEGIN IMMEDIATE ... COMMIT` untuk mencegah *race condition* atau korupsi data lokal.
