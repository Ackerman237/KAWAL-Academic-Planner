# Master Plan v1.1 — Kura (nama kerja)

Menggantikan PRD v1.0. Nama dan visi sengaja tidak disentuh; itu keputusanmu. Isi: revisi keputusan, stack, arsitektur kode, database, katalog query, algoritma inti, alarm, backup, sistem desain, roadmap, risiko, dan prompt Stitch.

## 1. Perubahan dari v1.0

| # | v1.0 | v1.1 | Alasan |
| --- | --- | --- | --- |
| 1 | Auth Email/Password + Google | Hanya Google Sign-In (scope Drive minimal), opsional | Tanpa server, email/password tidak punya fungsi |
| 2 | Jadwal hanya `day_of_week` | `events` + `event_exceptions` + `interval_weeks` | Libur, dosen absen, kelas pengganti, praktikum dua mingguan |
| 3 | `recurrence_rule` enum 4 nilai | Aturan JSON terstruktur ber-versi | Tidak kaku, bisa tumbuh |
| 4 | Alarm: mekanisme tidak rinci | `alarm_queue` jendela bergulir + reconcile + aman reboot | Batas alarm OS, reboot, ganti zona waktu |
| 5 | Waktu sebagai string ISO | Instan = epoch ms; jam kuliah = menit-dalam-hari | Query overlap cepat, WIB/WITA/WIT aman |
| 6 | `ON DELETE CASCADE` pada semester | Arsip semester + soft delete | Data dipakai bertahun-tahun |
| 7 | Urgency bertingkat (ada lompatan skor) | Peluruhan kontinu, dihitung di TypeScript | Adil dan teruji |
| 8 | Backup = salinan SQLite | JSON ber-versi + migrator + restore atomik | Kompatibel antar versi aplikasi |
| 9 | Alarm dikerjakan di Fase 4 | Spike di M0 | Risiko teknis terbesar |
| 10 | Semua overdue tampil | Banner terlipat + aksi cepat | Hindari layar serba merah |
| 11 | Search belum jelas | `LIKE` sederhana (tanpa FTS) | Data kecil, FTS berlebihan |
| 12 | Input semester manual | Form multi-slot + salin dari semester lalu | Friksi onboarding |

## 2. Prinsip & Batasan

- **Offline-first:** database lokal adalah sumber kebenaran tunggal. Alarm OS hanyalah cache yang bisa dibangun ulang dari database.
- **Domain murni:** aturan bisnis (urgency, ekspansi jadwal, bentrok, perencanaan alarm) ditulis sebagai TypeScript murni tanpa import React Native sehingga bisa diuji penuh.
- **Filter fitur:** setiap fitur harus membantu mahasiswa tahu apa yang harus dikerjakan sekarang. Kalau tidak, tunda.
- **Non-goals (tetap):** bukan LMS, bukan kalkulator IPK/absensi, tanpa AI di MVP, personal-only.

## 3. Stack Teknologi

| Lapisan | Pilihan | Catatan |
| --- | --- | --- |
| Runtime | React Native (New Architecture) + Expo (development build / prebuild, bukan Expo Go) | Butuh modul native kustom untuk alarm |
| Bahasa | TypeScript `strict` | `noUncheckedIndexedAccess` aktif |
| Routing | Expo Router | Route tipis, tanpa logika bisnis |
| Database | `expo-sqlite` + Drizzle ORM (+ drizzle-kit untuk migrasi) | Query tetap bisa ditulis SQL mentah |
| Preferensi | `react-native-mmkv` | Tema, bahasa, onboarding, preferensi notifikasi |
| Data ke UI | TanStack Query membungkus repository | Cache + invalidasi eksplisit setelah mutasi |
| State UI | Zustand (kecil) | Hanya state sementara (filter, sheet) |
| Form | react-hook-form + zod | Skema zod dipakai juga oleh importer backup |
| Tanggal | date-fns | Tanpa moment |
| i18n | i18next + expo-localization | `id` dan `en` sejak awal |
| Sheet/gesture | @gorhom/bottom-sheet, gesture-handler, reanimated | Animasi secukupnya |
| Alarm | Modul Expo native Kotlin `modules/kura-alarm` | Dibandingkan dengan library notifikasi terjadwal di spike M0 |
| Backup | Google Sign-In + Drive REST v3 via `fetch`, `fflate` (gzip), AES-256-GCM dari library kripto teruji | Jangan menulis kripto sendiri |
| Test | Jest, Maestro (E2E) | Domain 100% unit test |
| CI/Build | GitHub Actions + EAS Build | Lint, typecheck, test pada setiap PR |

Versi library diperiksa saat inisialisasi proyek; jangan di-pin dari dokumen ini.

## 4. Arsitektur Kode

### 4.1 Struktur folder

```
kura/
├─ app/                         # Expo Router: layar tipis
│  ├─ (tabs)/  index.tsx  calendar.tsx  tasks.tsx  courses.tsx
│  ├─ add/     task.tsx  event.tsx  exam.tsx  personal.tsx   # modal
│  ├─ course/[id].tsx
│  ├─ settings/ ...
│  └─ onboarding/ ...
├─ src/
│  ├─ domain/                   # TS murni, nol import RN/Expo
│  │  ├─ types.ts  time.ts  urgency.ts  occurrences.ts
│  │  ├─ conflicts.ts  recurrence.ts  alarmPlan.ts
│  ├─ data/
│  │  ├─ db/  client.ts  schema.ts  pragmas.ts  migrations/
│  │  ├─ repositories/  semesters.ts courses.ts events.ts tasks.ts reminders.ts alarmQueue.ts
│  │  └─ backup/  exporter.ts  importer.ts  migrators/
│  ├─ services/                 # efek samping: native, jaringan
│  │  ├─ alarm/  AlarmScheduler.ts  reconcile.ts
│  │  ├─ drive/  crypto/  notifications/
│  ├─ features/                 # today, calendar, tasks, courses, add, settings, onboarding, backup
│  │  └─ <fitur>/  components/  hooks/  useCases/
│  ├─ ui/                       # sistem desain: tokens.ts theme.tsx components/
│  ├─ i18n/  id.json  en.json
│  └─ lib/  ids.ts (UUIDv7)  logger.ts
├─ modules/kura-alarm/          # Kotlin: AlarmManager, receiver, boot
└─ tests/
```

### 4.2 Aturan dependensi

`app → features → (ui, data, services, domain)`. `data` hanya mengimpor tipe dari `domain`. `domain` tidak mengimpor apa pun. `services` boleh membaca `data`. `ui` hanya mengimpor `tokens`. Aturan ini ditegakkan dengan ESLint `no-restricted-imports` atau dependency-cruiser di CI.

### 4.3 Pola mutasi (use case)

Setiap perubahan data melewati satu fungsi use case: validasi, transaksi database (data + rencana alarm), lalu reconcile ke OS setelah commit.

```ts
// src/features/tasks/useCases/createTask.ts
export async function createTask(input: unknown) {
  const data = createTaskSchema.parse(input);               // zod
  const task = await db.transaction(async (tx) => {
    const t = await tasksRepo.insert(tx, data);
    await remindersRepo.insertDefaults(tx, 'TASK', t.id);    // dari preferensi MMKV
    await alarmPlanner.replan(tx, { taskId: t.id });         // menulis alarm_queue
    return t;
  });
  void alarmScheduler.reconcile();                           // idempoten, setelah commit
  queryClient.invalidateQueries({ queryKey: ['tasks'] });
  queryClient.invalidateQueries({ queryKey: ['home'] });
  return task;
}
```

Disesuaikan dengan API transaksi driver yang dipakai.

### 4.4 Pola pembacaan

Repository mengembalikan baris mentah. Logika turunan (ekspansi jadwal, skor urgency) dilakukan di `domain`. Halaman Home memanggil satu fungsi `homeRepo.load(semesterId, now)` yang menjalankan beberapa query ringan secara paralel, lalu mengolahnya di domain.

## 5. Desain Database

### 5.1 Keputusan desain

- **ID:** `TEXT` UUIDv7 (terurut waktu, siap untuk sinkronisasi di masa depan).
- **Dua jenis waktu:** *instan* (deadline tugas, `created_at`) disimpan sebagai `INTEGER` epoch ms UTC. *Jam dinding* (jam kuliah) disimpan sebagai menit-dalam-hari (`start_min`, `end_min`) dan tanggal kalender `YYYY-MM-DD`, lalu ditafsirkan dengan zona waktu perangkat saat runtime. Kuliah jam 08:00 tetap jam 08:00 di mana pun pengguna berada.
- **Soft delete:** `deleted_at` pada tabel inti, mendukung undo dan sinkronisasi nanti. Semester memakai `archived_at`.
- **Indeks parsial** (`WHERE deleted_at IS NULL`): kecil dan cepat. Data realistis hanya ratusan sampai beberapa ribu baris, jadi indeks dibuat secukupnya, bukan sebanyak-banyaknya.
- **Integritas:** `CHECK` constraint untuk enum dan aturan kondisional, foreign key sungguhan (tanpa target polimorfik tanpa FK).
- **PRAGMA** saat membuka koneksi: `journal_mode=WAL`, `foreign_keys=ON`, `synchronous=NORMAL`.
- **Migrasi:** hanya maju (forward-only), migrasi yang sudah dirilis tidak pernah diedit, setiap migrasi diuji terhadap snapshot database versi sebelumnya.
- **Skala:** 5 tahun pemakaian kira-kira di bawah 5.000 baris dan di bawah 1 MB backup. Batas 25 MB hanya jaring pengaman.

### 5.2 DDL

```sql
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA synchronous = NORMAL;

-- 1. Semester
CREATE TABLE semesters (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  start_date  TEXT,                                   -- 'YYYY-MM-DD'
  end_date    TEXT,
  is_active   INTEGER NOT NULL DEFAULT 0 CHECK (is_active IN (0,1)),
  archived_at INTEGER,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);
CREATE UNIQUE INDEX ux_semesters_one_active ON semesters(is_active) WHERE is_active = 1;

-- 2. Mata kuliah
CREATE TABLE courses (
  id          TEXT PRIMARY KEY,
  semester_id TEXT NOT NULL REFERENCES semesters(id) ON DELETE RESTRICT,
  name        TEXT NOT NULL,
  code        TEXT,
  lecturer    TEXT,
  class_name  TEXT,
  credits     INTEGER NOT NULL DEFAULT 0 CHECK (credits >= 0),
  color_key   TEXT NOT NULL DEFAULT 'periwinkle',      -- kunci token, bukan hex
  sort_order  INTEGER NOT NULL DEFAULT 0,
  deleted_at  INTEGER,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);
CREATE INDEX ix_courses_sem ON courses(semester_id, sort_order) WHERE deleted_at IS NULL;

-- 3. Jadwal: aturan mingguan atau kejadian sekali (kuliah, praktikum, ujian, pribadi)
CREATE TABLE events (
  id             TEXT PRIMARY KEY,
  semester_id    TEXT NOT NULL REFERENCES semesters(id) ON DELETE RESTRICT,
  course_id      TEXT REFERENCES courses(id) ON DELETE SET NULL,
  kind           TEXT NOT NULL CHECK (kind IN ('LECTURE','PRACTICUM','EXAM','PERSONAL')),
  title          TEXT NOT NULL,
  room           TEXT,
  notes          TEXT,
  repeat         TEXT NOT NULL DEFAULT 'WEEKLY' CHECK (repeat IN ('NONE','WEEKLY')),
  weekday        INTEGER CHECK (weekday BETWEEN 1 AND 7),   -- ISO, 1 = Senin
  interval_weeks INTEGER NOT NULL DEFAULT 1 CHECK (interval_weeks >= 1),
  date           TEXT,                                       -- untuk repeat = 'NONE'
  valid_from     TEXT,                                       -- batas pola mingguan
  valid_until    TEXT,
  start_min      INTEGER NOT NULL CHECK (start_min BETWEEN 0 AND 1439),
  end_min        INTEGER NOT NULL CHECK (end_min BETWEEN 1 AND 1440),
  deleted_at     INTEGER,
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL,
  CHECK (end_min > start_min),
  CHECK ( (repeat = 'WEEKLY' AND weekday IS NOT NULL AND valid_from IS NOT NULL)
       OR (repeat = 'NONE'   AND date IS NOT NULL) )
);
CREATE INDEX ix_events_weekly ON events(semester_id, weekday, start_min)
  WHERE repeat = 'WEEKLY' AND deleted_at IS NULL;
CREATE INDEX ix_events_oneoff ON events(semester_id, date)
  WHERE repeat = 'NONE' AND deleted_at IS NULL;
CREATE INDEX ix_events_course ON events(course_id) WHERE deleted_at IS NULL;

-- 4. Pengecualian jadwal berulang (libur, dosen absen, kelas dipindah)
CREATE TABLE event_exceptions (
  id             TEXT PRIMARY KEY,
  event_id       TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  date           TEXT NOT NULL,                              -- tanggal asli yang dikecualikan
  type           TEXT NOT NULL CHECK (type IN ('CANCELLED','MOVED')),
  new_date       TEXT,
  new_start_min  INTEGER,
  new_end_min    INTEGER,
  new_room       TEXT,
  note           TEXT,
  created_at     INTEGER NOT NULL,
  UNIQUE (event_id, date)
);
CREATE INDEX ix_exc_new_date ON event_exceptions(new_date) WHERE new_date IS NOT NULL;

-- 5. Tugas
CREATE TABLE tasks (
  id           TEXT PRIMARY KEY,
  semester_id  TEXT NOT NULL REFERENCES semesters(id) ON DELETE RESTRICT,
  course_id    TEXT REFERENCES courses(id) ON DELETE SET NULL,
  title        TEXT NOT NULL,
  notes        TEXT,
  type         TEXT NOT NULL DEFAULT 'ASSIGNMENT' CHECK (type IN ('ASSIGNMENT','REPORT','QUIZ','PROJECT')),
  due_at       INTEGER NOT NULL,                             -- instan UTC, epoch ms
  due_has_time INTEGER NOT NULL DEFAULT 1 CHECK (due_has_time IN (0,1)),  -- 0 = hanya tanggal (dianggap 23:59)
  priority     INTEGER NOT NULL DEFAULT 1 CHECK (priority IN (0,1,2)),    -- 0 rendah, 1 sedang, 2 tinggi
  status       TEXT NOT NULL DEFAULT 'TODO' CHECK (status IN ('TODO','DOING','DONE')),
  completed_at INTEGER,
  deleted_at   INTEGER,
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL
);
CREATE INDEX ix_tasks_open ON tasks(semester_id, due_at)
  WHERE status <> 'DONE' AND deleted_at IS NULL;
CREATE INDEX ix_tasks_done ON tasks(semester_id, completed_at DESC)
  WHERE status = 'DONE' AND deleted_at IS NULL;
CREATE INDEX ix_tasks_course ON tasks(course_id, due_at) WHERE deleted_at IS NULL;

-- 6. Aturan pengingat (maksud pengguna)
CREATE TABLE reminders (
  id          TEXT PRIMARY KEY,
  target_type TEXT NOT NULL CHECK (target_type IN ('EVENT','TASK','STANDALONE')),
  event_id    TEXT REFERENCES events(id) ON DELETE CASCADE,
  task_id     TEXT REFERENCES tasks(id)  ON DELETE CASCADE,
  title       TEXT,                                          -- hanya STANDALONE
  channel     TEXT NOT NULL DEFAULT 'NOTIFICATION' CHECK (channel IN ('NOTIFICATION','ALARM')),
  offset_min  INTEGER NOT NULL DEFAULT 0 CHECK (offset_min >= 0),  -- menit SEBELUM target
  start_at    INTEGER,                                       -- STANDALONE: kemunculan pertama
  repeat_json TEXT,                                          -- NULL = sekali; lihat RepeatRule di bawah
  is_enabled  INTEGER NOT NULL DEFAULT 1 CHECK (is_enabled IN (0,1)),
  deleted_at  INTEGER,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL,
  CHECK ( (target_type = 'EVENT' AND event_id IS NOT NULL AND task_id IS NULL)
       OR (target_type = 'TASK'  AND task_id  IS NOT NULL AND event_id IS NULL)
       OR (target_type = 'STANDALONE' AND event_id IS NULL AND task_id IS NULL
           AND start_at IS NOT NULL AND title IS NOT NULL) )
);
CREATE INDEX ix_reminders_event ON reminders(event_id) WHERE event_id IS NOT NULL AND deleted_at IS NULL;
CREATE INDEX ix_reminders_task  ON reminders(task_id)  WHERE task_id  IS NOT NULL AND deleted_at IS NULL;

-- 7. Antrean alarm (hasil perencanaan; jendela bergulir ke depan)
CREATE TABLE alarm_queue (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,         -- juga request code alarm di OS, tidak pernah dipakai ulang
  reminder_id    TEXT NOT NULL REFERENCES reminders(id) ON DELETE CASCADE,
  occurrence_key TEXT NOT NULL,                             -- identitas kemunculan, mis. 2026-11-17 atau once
  fire_at        INTEGER NOT NULL,
  channel        TEXT NOT NULL CHECK (channel IN ('NOTIFICATION','ALARM')),
  title          TEXT NOT NULL,                             -- sudah dirender sesuai bahasa; native tidak perlu i18n
  body           TEXT,
  deep_link      TEXT,                                      -- kura://task/<id>
  registered_at  INTEGER,                                   -- NULL = belum didaftarkan ke OS
  fired_at       INTEGER,
  UNIQUE (reminder_id, occurrence_key)
);
CREATE INDEX ix_alarmq_fire ON alarm_queue(fire_at) WHERE fired_at IS NULL;
```

Aturan pengulangan pengingat disimpan di `repeat_json` dengan tipe berikut (divalidasi zod, versi `v` memungkinkan perubahan format kelak):

```ts
type RepeatRule = {
  v: 1;
  freq: 'DAILY' | 'WEEKLY';
  interval: number;            // setiap N hari/minggu
  byWeekday?: number[];        // 1-7; Senin-Jumat = [1,2,3,4,5]
  until?: string;              // 'YYYY-MM-DD'
  exdates?: string[];          // tanggal yang dilewati
};
```

Preferensi (tema, bahasa, onboarding, offset default per kategori) berada di MMKV. Versi skema dipantau oleh tabel migrasi Drizzle dan `PRAGMA user_version`.

Catatan: penghapusan permanen semester dilakukan lewat satu transaksi yang menghapus semua turunannya secara eksplisit (karena `RESTRICT`), hanya setelah pengguna mengonfirmasi dua kali.

## 6. Katalog Query

Parameter: `:sem` id semester aktif, `:now` epoch ms, `:dayStart`/`:dayEnd` batas hari di zona waktu perangkat (dihitung di TypeScript), `:from`/`:to` tanggal `YYYY-MM-DD`.

**Q1. Kandidat jadwal untuk rentang tanggal** (Home 1 hari, Calendar 7 hari). Ekspansi dilakukan di TypeScript karena logika interval dan pengecualian lebih jelas dan teruji di sana.

```sql
SELECT e.* FROM events e
WHERE e.semester_id = :sem AND e.deleted_at IS NULL
  AND ( (e.repeat = 'NONE'   AND e.date BETWEEN :from AND :to)
     OR (e.repeat = 'WEEKLY' AND e.valid_from <= :to
                             AND (e.valid_until IS NULL OR e.valid_until >= :from)) );

SELECT x.* FROM event_exceptions x
JOIN events e ON e.id = x.event_id
WHERE e.semester_id = :sem AND e.deleted_at IS NULL
  AND (x.date BETWEEN :from AND :to OR x.new_date BETWEEN :from AND :to);
```

**Q2. Tugas terlambat** (banner Home):

```sql
SELECT * FROM tasks
WHERE semester_id = :sem AND status <> 'DONE' AND deleted_at IS NULL AND due_at < :now
ORDER BY due_at ASC;
```

**Q3. Semua tugas aktif** (skor urgency dihitung di TypeScript; jumlahnya kecil sehingga lebih sederhana daripada ekspresi SQL):

```sql
SELECT * FROM tasks
WHERE semester_id = :sem AND status <> 'DONE' AND deleted_at IS NULL;
```

**Q4. Tab Tugas.** Aktif: Q3 lalu dikelompokkan di TypeScript (Terlambat, Hari ini, Minggu ini, Nanti). Selesai dengan keyset pagination:

```sql
SELECT * FROM tasks
WHERE semester_id = :sem AND status = 'DONE' AND deleted_at IS NULL
  AND completed_at < :cursor
ORDER BY completed_at DESC LIMIT 30;
```

**Q5. Tugas jatuh tempo hari ini / 7 hari ke depan** (ringkasan mingguan; dibucket per hari di TypeScript):

```sql
SELECT * FROM tasks
WHERE semester_id = :sem AND status <> 'DONE' AND deleted_at IS NULL
  AND due_at >= :dayStart AND due_at < :dayEnd;
```

**Q6. Detail mata kuliah** (tiga query paralel):

```sql
SELECT * FROM courses WHERE id = :courseId AND deleted_at IS NULL;
SELECT * FROM events  WHERE course_id = :courseId AND deleted_at IS NULL ORDER BY weekday, start_min;
SELECT * FROM tasks   WHERE course_id = :courseId AND deleted_at IS NULL ORDER BY (status = 'DONE'), due_at;
```

**Q7. Deteksi bentrok** (jadwal mingguan baru atau diubah; abaikan dirinya sendiri):

```sql
SELECT e.id, e.title, e.start_min, e.end_min FROM events e
WHERE e.semester_id = :sem AND e.deleted_at IS NULL AND e.id <> :selfId
  AND e.repeat = 'WEEKLY' AND e.weekday = :weekday
  AND :startMin < e.end_min AND e.start_min < :endMin
  AND e.valid_from <= :validUntil AND (e.valid_until IS NULL OR e.valid_until >= :validFrom);
```

Untuk jadwal sekali (ujian): jalankan Q1 pada tanggal itu lalu uji tumpang tindih di TypeScript. Query di atas sengaja konservatif: pola minggu ganjil/genap tetap diperingatkan sebagai bentrok (peringatan lunak, pengguna tetap bisa menyimpan).

**Q8. Pencarian sederhana** (tanpa FTS; ratusan baris sudah instan):

```sql
SELECT 'task' AS type, id, title FROM tasks
  WHERE semester_id = :sem AND deleted_at IS NULL AND (title LIKE :q OR notes LIKE :q)
UNION ALL
SELECT 'course', id, name FROM courses
  WHERE semester_id = :sem AND deleted_at IS NULL AND (name LIKE :q OR code LIKE :q OR lecturer LIKE :q)
UNION ALL
SELECT 'event', id, title FROM events
  WHERE semester_id = :sem AND deleted_at IS NULL AND (title LIKE :q OR room LIKE :q)
LIMIT 50;
```

`:q` berbentuk `%kata%`. `LIKE` di SQLite tidak membedakan huruf besar-kecil untuk ASCII.

**Q9. Alarm.** Antrean yang belum didaftarkan, dan yang sudah lewat:

```sql
SELECT * FROM alarm_queue WHERE fired_at IS NULL AND registered_at IS NULL AND fire_at > :now ORDER BY fire_at;
SELECT id FROM alarm_queue WHERE fired_at IS NULL AND registered_at IS NOT NULL;   -- untuk diff dengan OS
DELETE FROM alarm_queue WHERE fire_at < :now - 86400000;                          -- bersihkan riwayat
```

**Q10. Ekspor backup:** `SELECT *` dari `semesters, courses, events, event_exceptions, tasks, reminders` dengan `deleted_at IS NULL` (jejak hapus tidak ikut). `alarm_queue` tidak diekspor karena dibangun ulang setelah restore.

## 7. Algoritma Domain (TypeScript murni)

### 7.1 Urgency Score

Peluruhan kontinu dengan waktu paruh 48 jam sehingga tidak ada lompatan di ambang 24 jam atau 3 hari. Tugas terlambat selalu di atas, yang paling lama terlambat lebih dulu.

```ts
const HOUR = 3_600_000;
const PRIORITY_WEIGHT = [20, 60, 120] as const;   // rendah, sedang, tinggi

export function urgencyScore(t: { dueAt: number; priority: 0 | 1 | 2 }, now: number): number {
  const hoursLeft = (t.dueAt - now) / HOUR;
  const p = PRIORITY_WEIGHT[t.priority];
  if (hoursLeft < 0) return 10_000 + Math.min(-hoursLeft, 24 * 30) + p;
  return 500 * Math.pow(0.5, hoursLeft / 48) + p;
}
```

Contoh: sedang jatuh tempo 2 hari lagi ≈ 310; rendah jatuh tempo besok ≈ 374; tinggi jatuh tempo 5 hari lagi ≈ 208. Bobot dapat disetel dari satu konstanta.

### 7.2 Ekspansi jadwal

```ts
export function expandOccurrences(
  events: EventRow[], exceptions: ExceptionRow[], from: string, to: string,
): Occurrence[] {
  const exKey = new Map(exceptions.map((x) => [`${x.eventId}|${x.date}`, x]));
  const byId = new Map(events.map((e) => [e.id, e]));
  const out: Occurrence[] = [];

  for (const e of events) {
    if (e.repeat === 'NONE') {
      if (e.date! >= from && e.date! <= to) out.push(toOccurrence(e, e.date!));
      continue;
    }
    for (const d of eachDate(from, to)) {
      if (isoWeekday(d) !== e.weekday) continue;
      if (d < e.validFrom! || (e.validUntil && d > e.validUntil)) continue;
      // minggu ke-n dihitung dari Senin pada minggu valid_from
      if (weeksSince(mondayOf(e.validFrom!), d) % e.intervalWeeks !== 0) continue;
      if (exKey.has(`${e.id}|${d}`)) continue;        // CANCELLED atau MOVED: ditangani terpisah
      out.push(toOccurrence(e, d));
    }
  }
  for (const x of exceptions) {                     // kemunculan yang dipindahkan masuk rentang
    const e = byId.get(x.eventId);
    if (x.type === 'MOVED' && e && x.newDate! >= from && x.newDate! <= to) {
      out.push(toOccurrence(e, x.newDate!, { startMin: x.newStartMin, endMin: x.newEndMin, room: x.newRoom }));
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.startMin - b.startMin);
}
```

Catatan: pengecualian `MOVED` yang tanggal aslinya di luar rentang tetapi tanggal barunya di dalam rentang tetap tertangkap oleh Q1 (klausa `x.new_date`), tetapi event induknya harus ikut diambil. Tambahkan `OR e.id IN (event_id dari exception tersebut)` pada implementasi.

### 7.3 Bentrok

```ts
// Bersentuhan (selesai 09:00, mulai 09:00) bukan bentrok.
export const overlaps = (a: Span, b: Span) => a.startMin < b.endMin && b.startMin < a.endMin;
```

### 7.4 Perencanaan alarm

`alarmPlan.planAlarms(reminder, target, now, horizonDays, cap)` murni: menghitung kemunculan berikutnya dari target (jadwal diekspansi, tugas dikurangi `offset_min`, pengingat mandiri mengikuti `RepeatRule`), membuang yang sudah lewat, memotong sesuai horizon dan batas, lalu mengembalikan daftar `AlarmDraft` yang ditulis ke `alarm_queue`. Rincian bagian eksekusi ada di bagian 8.

## 8. Sistem Alarm & Notifikasi

### 8.1 Prinsip

Database adalah sumber kebenaran. Alarm di OS hanyalah cache yang boleh hilang kapan saja (reboot, ganti zona waktu, pembaruan aplikasi) dan selalu bisa dibangun ulang. Proses pembangunan ulang disebut *reconcile* dan harus idempoten.

### 8.2 Alur

```
Pengguna mengubah data (use case)
  ├─ transaksi DB: tulis data + hitung ulang alarm_queue untuk reminder terkait
  └─ setelah commit: AlarmScheduler.reconcile()
        1. baca alarm_queue (fire_at > now, belum fired), urut fire_at, ambil maksimal CAP
        2. minta daftar id yang terdaftar di OS (modul native)
        3. batalkan id di OS yang tidak ada di antrean (basi)
        4. daftarkan yang belum terdaftar, lalu isi registered_at
```

Parameter awal: horizon 14 hari, `CAP` 60 alarm terdekat. Android membatasi jumlah alarm per aplikasi; nilai pastinya diverifikasi saat spike M0. Jendela bergulir ini juga membuat pengulangan tanpa akhir (misalnya setiap hari) tidak pernah memenuhi batas.

### 8.3 Pemicu reconcile

- Aplikasi dibuka atau kembali ke foreground.
- `BOOT_COMPLETED` (native, tanpa JS).
- `TIME_SET` dan `TIMEZONE_CHANGED`.
- `MY_PACKAGE_REPLACED` (setelah pembaruan aplikasi).
- Pekerjaan periodik harian (WorkManager) yang menggeser jendela ke depan.
- Setelah pengguna mengganti bahasa (judul dan isi antrean dirender ulang).

### 8.4 Native membaca SQLite langsung

Saat boot, JavaScript tidak berjalan. Karena itu modul Kotlin membuka berkas database yang sama secara read-only dan membaca `alarm_queue`. Judul dan isi notifikasi sudah dirender di tabel, sehingga native tidak butuh i18n. Kolom `alarm_queue` adalah **kontrak** antara TypeScript dan Kotlin: mengubahnya berarti mengubah kedua sisi, dan dijaga oleh test. WAL memungkinkan pembacaan bersamaan.

### 8.5 Mode pengingat

- **Notifikasi:** kanal prioritas tinggi. Memakai `setExactAndAllowWhileIdle` bila izin exact alarm diberikan. Bila ditolak, turun ke `setAndAllowWhileIdle` dan pengguna diberi tahu bahwa pengingat bisa terlambat beberapa menit.
- **Alarm berbunyi:** memakai `setAlarmClock`, jalur yang paling tahan terhadap Doze dan umumnya tidak memerlukan izin exact alarm (verifikasi di dokumentasi Android terbaru saat spike). Suara alarm, getar, tombol Tunda dan Selesai. Layar penuh saat terkunci membutuhkan izin full-screen intent yang di Android 14 ke atas dibatasi menurut kategori aplikasi; fallback-nya notifikasi heads-up dengan suara alarm.
- **Aksi pada notifikasi:** Tunda 10 menit (membuat entri sekali pakai di `alarm_queue`) dan Tandai selesai (untuk tugas).

### 8.6 Realitas perangkat di Indonesia

Xiaomi, Oppo, Vivo, Realme, dan Samsung agresif mematikan proses latar belakang. Sediakan layar bantuan sekali waktu bernama Pastikan pengingat tidak terlambat: mendeteksi merek perangkat, lalu membuka pengaturan baterai atau autostart yang sesuai, dengan langkah per merek (dontkillmyapp.com bisa jadi bahan rujukan). Di Pengaturan sediakan tombol Tes alarm 1 menit sebagai alat diagnosa.

### 8.7 Spike M0 (kriteria lulus)

Aplikasi uji kecil, diuji di minimal tiga merek HP:

1. Alarm berbunyi dengan layar mati dan perangkat dalam Doze.
2. Alarm tetap berbunyi setelah reboot tanpa membuka aplikasi.
3. Alarm menyesuaikan setelah zona waktu diganti.
4. Notifikasi dan alarm tetap benar setelah pembaruan aplikasi.
5. Perilaku setelah force-stop didokumentasikan (Android membatalkan alarm sampai aplikasi dibuka lagi; ini bawaan sistem).

Hasil spike menentukan: modul Kotlin sendiri atau library notifikasi terjadwal.

## 9. Backup & Restore

### 9.1 Format berkas

```
kura-backup-YYYYMMDD-HHmm.kbk   (JSON yang di-gzip; atau terenkripsi)

Envelope:
{ magic: 'KURA', format: 1, schemaVersion: n, appVersion, createdAt, encrypted: false,
  data: { semesters, courses, events, eventExceptions, tasks, reminders, prefs } }
```

- Terenkripsi: header (format, parameter KDF, salt, IV) + ciphertext AES-256-GCM dari gzip(JSON). Kunci diturunkan dari password dengan KDF yang kuat (Argon2id atau scrypt/PBKDF2 berparameter tinggi, sesuai library yang tersedia); parameter disimpan di header.
- Peringatan di UI: password yang hilang berarti backup tidak bisa dibuka, dan tidak ada pemulihan password.
- Tidak disertakan: token login, `alarm_queue`, jejak hapus.
- Ukuran: dicek setelah kompresi sebelum diunggah; batas keras 25 MB.

### 9.2 Google Drive

Scope `drive.file`. Aplikasi membuat folder Kura Backup di Drive pengguna, sehingga berkas terlihat dan bisa dikelola pengguna sendiri. Simpan 3 versi terakhir dan hapus yang lebih lama agar tidak menumpuk. Backup selalu manual; pengingat lembut di dalam aplikasi boleh muncul bila sudah lebih dari 30 hari. Tampilkan waktu dan ukuran backup terakhir.

### 9.3 Restore atomik

1. Pengguna memilih berkas dari folder aplikasi di Drive, lalu berkas diunduh.
2. Periksa `magic`; bila terenkripsi, minta password.
3. Validasi dengan skema zod; tolak bila `schemaVersion` lebih baru dari aplikasi (minta pengguna memperbarui aplikasi).
4. Jalankan migrator berantai dari `schemaVersion` berkas ke versi sekarang, pada data di memori.
5. Satu transaksi: kosongkan tabel data lalu sisipkan data baru. Gagal berarti rollback otomatis dan data lama utuh.
6. Bangun ulang `alarm_queue`, jalankan reconcile, segarkan cache query.
7. Tampilkan ringkasan hasil (jumlah semester, mata kuliah, tugas).

Sebelum menimpa data, minta konfirmasi dua langkah.

## 10. Sistem Desain & UX

### 10.1 Navigasi

Tab bawah: **Home | Kalender | (+) | Tugas | Mata Kuliah**. Pengaturan lewat ikon gigi di header Home dan Mata Kuliah. Pencarian lewat ikon di header Home. Tombol (+) membuka action sheet empat pilihan (Tugas baru, Jadwal kuliah, Ujian/Praktikum, Aktivitas pribadi).

### 10.2 Layar MVP

| Layar | Isi utama | State yang wajib dirancang |
| --- | --- | --- |
| Home | Tanggal, semester aktif, banner terlambat (terlipat), jadwal hari ini, tenggat terdekat, ringkasan 7 hari | Kosong (belum ada data), semua selesai, banyak terlambat |
| Kalender | Strip minggu, timeline per jam, filter kategori | Bentrok, jadwal dibatalkan, hari kosong |
| Tugas | Segmen Semua/Mendesak/Selesai, kelompok waktu, aksi cepat | Kosong, banyak terlambat, daftar Selesai panjang |
| Mata Kuliah | Daftar kartu, pengganti semester | Kosong |
| Detail MK | Info minimal, jadwal, tugas terkait | Kolom kosong disembunyikan |
| Tambah (4 form) | Form ringkas, pengingat, mode notifikasi/alarm | Validasi, peringatan bentrok |
| Jadwal: edit + pengecualian | Batalkan atau pindahkan satu pertemuan | Konfirmasi |
| Pengaturan | Tampilan, Bahasa, Notifikasi, Akademik, Backup, Tentang | Izin ditolak |
| Backup | Cadangkan, pulihkan, enkripsi opsional | Gagal, melebihi batas, password salah |
| Onboarding | Semester, bahasa, izin notifikasi, semua bisa dilewati | Dilewati |

### 10.3 Token warna

| Token | Hex | Peran |
| --- | --- | --- |
| Paper | `#F5F0E6` | Latar layar |
| Surface | `#FFFDF7` | Latar kartu |
| Ink | `#171717` | Teks, ikon, border |
| Electric Yellow | `#FFD84D` | Aksen utama, tombol utama, tab aktif |
| Coral | `#FF705D` | Hanya untuk mendesak, terlambat, bentrok |
| Mint | `#A9D9C3` | Hanya untuk selesai |
| Periwinkle | `#B8C9FF` | Aksen sekunder |

Warna mata kuliah (terpisah dari warna status, supaya maknanya tidak bertabrakan): Periwinkle `#B8C9FF`, Lilac `#D8C4F5`, Pink `#F7BFD8`, Sky `#A9DAEA`, Peach `#FFCBA4`, Stone `#D9D4C7`. Coral, Mint, dan Kuning tidak boleh dipakai sebagai warna mata kuliah. Teks di atas permukaan berwarna selalu Ink.

**Mode gelap** (diputuskan sekarang agar komponen tidak didesain ulang): latar `#121316`, kartu `#1C1D22`, teks dan border krem `#F2EDE0`, bayangan keras memakai warna border (krem) offset 3px sehingga tampak seperti garis ganda. Aksen tetap sama. Tampilannya wajib diuji visual di M1; bila terlalu keras, alternatifnya bayangan krem berkurang opasitas.

### 10.4 Bentuk & gerak

- Border 2px Ink. Radius 8 (kartu), 6 (chip, input). Grid 4pt (4, 8, 12, 16, 24, 32).
- Bayangan keras 3×3 tanpa blur untuk kartu, 4×4 untuk tombol utama. Bayangan hanya untuk elemen yang bisa ditekan atau kartu utama, tidak untuk semuanya.
- Saat ditekan: elemen bergeser ke posisi bayangan dan bayangan hilang (80–120 ms). Tidak ada animasi lain yang berlebihan.
- Target sentuh minimal 48dp.
- Implementasi React Native: `elevation` Android tidak bisa membuat bayangan berjarak, jadi bayangan dibuat dari `View` Ink yang digeser di belakang kartu. Buat satu komponen `Card` dan `PressableCard` yang dioptimalkan sejak awal.

### 10.5 Tipografi

Space Grotesk Bold untuk judul dan angka (28/32, 22/28, 18/24). Inter untuk isi (16/24), sekunder 14/20, keterangan 12/16 (tidak lebih kecil). Angka waktu memakai tabular numerals. Teks Indonesia lebih panjang daripada Inggris: judul tugas boleh dua baris dan jangan dipotong.

### 10.6 Tiga tingkat ekspresi

1. **Tenang:** Home, Kalender, Tugas, Mata Kuliah. Warna hanya untuk makna.
2. **Ekspresif:** onboarding, empty state, momen tugas selesai. Boleh ada bentuk geometris sederhana, dot pattern, sedikit rotasi. Maksimal satu motif dekoratif per layar.
3. **Aksen pengguna:** tema aksen yang bisa dipilih (kuning default, periwinkle, pink, peach) dan warna per mata kuliah. Warna status tidak ikut berubah.

### 10.7 Aturan agar terlihat buatan manusia, bukan AI

- Tanpa gradien, glow, blur/glassmorphism, neon, atau bayangan lembut.
- Tanpa emoji sebagai ikon. Satu keluarga ikon outline 2px yang konsisten dengan border (misalnya Lucide).
- Tanpa ikon kilau/bintang "AI" dan tanpa ilustrasi orang 3D generik.
- Konten contoh realistis dan spesifik: nama mata kuliah, ruang, jam, dan judul tugas yang nyata, bukan lorem ipsum atau Task 1.
- Maksimal dua warna aksen terlihat per layar di luar warna mata kuliah.
- Satu fokus per layar. Rata kiri. Kartu tidak harus seragam semua; ritme spasi boleh bervariasi dengan tetap pada grid.
- Teks mikro singkat, bernada sehari-hari, bukan kalimat motivasi klise.
- **Tes 3 detik:** pengguna harus tahu apa yang perlu dikerjakan sekarang dalam tiga detik setelah membuka Home.

### 10.8 Aksesibilitas

Kontras teks minimal 4.5:1. Status tidak hanya lewat warna (selalu ikon atau label). Mendukung ukuran font sistem hingga 200% tanpa layout pecah. Label untuk pembaca layar. Hormati pengaturan kurangi gerakan.

## 11. Roadmap

| Milestone | Fokus | Selesai bila |
| --- | --- | --- |
| **M0** Spike & pondasi | Spike alarm (8.7), spike database (expo-sqlite + Drizzle + migrasi + Kotlin membaca DB), repo dan CI | Alarm lulus 5 uji di 3 HP; keputusan modul vs library tercatat |
| **M1** Sistem desain & layar | Desain di Stitch, rapikan di Figma, token, komponen inti, 8 layar kunci, mode gelap | Kit komponen dan layar disetujui |
| **M2** Data & domain | Skema, migrasi, repository, domain + unit test, i18n | Domain teruji penuh; Q1–Q10 punya test |
| **M3** Fitur inti | Onboarding, semester, mata kuliah, jadwal + pengecualian, tugas, Home | Kamu memakainya sendiri tiap hari (dogfood) |
| **M4** Kalender & tambah cepat | Kalender, Quick Add, bentrok, pencarian, salin semester | Satu semester penuh bisa dimasukkan dalam hitungan menit |
| **M5** Pengingat & alarm | Reminders, alarm\_queue, reconcile, panduan baterai, tes alarm | Seminggu dogfood tanpa satu pun pengingat terlewat |
| **M6** Backup | Ekspor/impor, Drive, enkripsi opsional | Restore ke HP lain berhasil dari berkas semua versi skema |
| **M7** Pengerasan & rilis | Aksesibilitas, performa, kebijakan privasi, Data Safety, closed testing | Rilis Android |
| Pasca-MVP | iOS, widget Android, asisten AI, kolaborasi |  |

## 12. Kualitas, Risiko, Rilis

**Pengujian:** unit test domain (ekspansi, urgency, bentrok, rencana alarm, migrator backup); test repository dengan SQLite in-memory (driver bisa berbeda dari Android, jadi tambahkan juga uji integrasi di perangkat); E2E Maestro untuk onboarding → tambah tugas → muncul di Home; fixture backup dari setiap versi skema.

**Anggaran performa:** cold start di bawah 2 detik di HP kelas menengah, scroll daftar 60 fps, Home termuat di bawah 100 ms dari database lokal.

**Privasi & Play Store:** data tersimpan lokal; Drive hanya atas aksi pengguna; kebijakan privasi dan formulir Data Safety wajib. Izin: `POST_NOTIFICATIONS`, izin exact alarm (`SCHEDULE_EXACT_ALARM` atau `USE_EXACT_ALARM`, dipilih sesuai kategori aplikasi dan kebijakan Play, diverifikasi di M0), `RECEIVE_BOOT_COMPLETED`.

| Risiko | Tingkat | Mitigasi |
| --- | --- | --- |
| Alarm tidak andal di HP tertentu | Tinggi | Spike M0, panduan baterai, tombol tes alarm |
| Cakupan terlalu besar untuk satu pengembang | Tinggi | Milestone dogfood, enkripsi dan widget ditunda |
| FigCraft masih alpha | Sedang | Ekspor berkala; desain utama juga ada di Stitch/Figma |
| Backup tidak kompatibel antar versi | Sedang | Format ber-versi + migrator + fixture |
| Tampilan neo-brutalism terlalu ramai | Sedang | Tiga tingkat ekspresi + aturan 10.7 |
| Kebijakan Play soal alarm/full-screen berubah | Sedang | Fallback notifikasi heads-up |
| Library pihak ketiga ditinggalkan | Sedang | Dibungkus di balik interface di `services/` |

## 13. Keputusan yang Tetap Milikmu

Nama produk, visi dan tagline, nada bahasa teks (santai atau netral), akun developer Play Console, dan apakah mode gelap ikut dirilis di MVP (saran: token disiapkan di M1, rilis boleh menyusul).

## 14. Prompt Stitch

### 14.1 Cara pakai

- Stitch bekerja paling baik **satu layar per prompt**. Pilih mode **App (mobile)**. Jangan minta lebih dari 3–5 layar sekaligus, dan saat merevisi ubah satu atau dua hal per prompt.
- Stitch punya fitur gambar-ke-UI. **Unggah gambar referensimu bersama Prompt 1**: seri kuning neo-brutalism (Sepidy), referensi daftar tugas + timeline (Behance), dan seri Capi Product untuk variasi warna. Stitch tidak bisa diandalkan menjelajah web mencari referensi sendiri, jadi referensi diberikan lewat gambar dan penjelasan tertulis di prompt.
- Prompt ditulis dalam bahasa Inggris (hasilnya biasanya lebih konsisten), tetapi seluruh teks di dalam antarmuka diminta berbahasa Indonesia.
- Urutan: Prompt 1 (Home, memuat brief global) → periksa dan setujui gayanya → Prompt 2–10 satu per satu. Untuk setiap layar berikutnya, tempel baris pengait dan ringkasan token (14.3) di awal.
- Setelah layar jadi, periksa dengan daftar di 14.5, revisi lewat anotasi atau prompt revisi di 14.4, lalu ekspor ke Figma.

### 14.2 Prompt 1 — Brief global + layar Home

```
Design a mobile app (Android, portrait). It is an academic planner for university students in Indonesia. Students open it many times a day to see what they should do right now: today's classes, nearest deadlines, unfinished tasks. All UI text must be in Bahasa Indonesia, natural everyday wording.

STYLE: restrained, minimalist Neo-Brutalism. Calm and usable every day, not loud, not a poster. Think of a well-made paper planner with confident outlines. Use the attached reference images only for: weight of borders and hard shadows (yellow neo-brutalist mobile UI series), card and list structure (task list with hourly timeline), and the idea of colour variety (navy/pink/orange series). Do NOT copy collage, stickers, floating shapes or marketing-poster decoration into app screens.

DESIGN TOKENS (use exactly):
- Background Paper #F5F0E6. Card surface #FFFDF7. Ink #171717 for all text, icons and borders.
- Primary accent Electric Yellow #FFD84D (main buttons, active nav tab, key highlights).
- Coral #FF705D ONLY for urgent, overdue or conflict. Mint #A9D9C3 ONLY for completed. Periwinkle #B8C9FF as secondary accent.
- Course colours (a tag colour per course): periwinkle #B8C9FF, lilac #D8C4F5, pink #F7BFD8, sky #A9DAEA, peach #FFCBA4, stone #D9D4C7. Never use coral, mint or yellow as a course colour.
- Borders 2px solid Ink. Hard shadow offset 3px 3px in Ink, zero blur, only on cards and tappable elements. Corner radius 8px for cards, 6px for chips and inputs.
- Fonts: Space Grotesk Bold for headings and numbers, Inter for body (16/24 body, 14 secondary, 12 minimum). Time values use tabular numerals.
- 4pt spacing grid, touch targets at least 48px, left-aligned text.
- Icons: one consistent outline set, 2px stroke, no emoji.

AVOID (these make a design look machine-made): gradients, glow, blur or glassmorphism, neon colours, soft diffuse shadows, purple-blue AI palettes, sparkle or star icons, generic 3D people illustrations, emoji as icons, lorem ipsum, generic labels like Task 1, the same decoration repeated on every card, more than two accent colours per screen besides course colours, everything centered, charts or streak counters.

CONTENT: use realistic, specific sample data, never placeholders. Semester 5. Courses: Struktur Data (Gedung C 2.04), Basis Data, Kalkulus II, Jaringan Komputer, Praktikum Pemrograman Web. Real times such as 07:30–09:10, 10:00–11:40, 13:00–15:30. Real task titles such as 'Laporan praktikum modul 4', 'Kuis Kalkulus bab 5', 'Tugas besar Basis Data: ERD'.

BOTTOM NAV on all main screens: Home, Kalender, a centered yellow [+] button, Tugas, Mata Kuliah. Active tab shown with a yellow highlight under the icon and label.

NOW DESIGN ONLY THE HOME SCREEN, top to bottom:
1. Header: today's date large ('Senin, 16 November'), a small chip 'Semester 5', search icon and settings icon on the right.
2. Overdue banner (collapsed, Coral): '2 tugas terlambat' with a chevron. One compact card, not a list.
3. Section 'Hari ini': chronological class list. Each row has a time column (07:30 / 09:10) and a card with a course colour tag, course name, room. The class that is happening now has a yellow 'Sedang berlangsung' chip. Show 3 classes.
4. Section 'Tenggat terdekat': 3 task cards ordered by urgency, each with an empty square checkbox, title, course tag, due text ('Besok, 23:59'), and a small Coral 'Besok' chip on the most urgent one.
5. Section 'Minggu ini': a plain strip of 7 day columns (Sen to Min) with one to three small dots per day for the number of activities. No chart, no percentage.
One clear focus: what to do right now. Generous spacing, not crowded.
```

### 14.3 Baris pengait untuk layar berikutnya

Tempel ini di awal setiap prompt layar 2 sampai 10:

```
Use exactly the same design system as the Home screen (Paper #F5F0E6 background, Ink #171717 2px borders, hard 3px Ink shadow only on cards and tappable elements, Electric Yellow #FFD84D accent, Coral only for urgent, Mint only for completed, Space Grotesk Bold headings, Inter body, outline icons, no gradients, no glow, no emoji, Bahasa Indonesia text, realistic sample data). Keep the same bottom navigation. Design only this screen:
```

### 14.4 Prompt per layar

**Prompt 2 — Kalender**

```
Kalender screen. Header 'Kalender' with a month label and a today button. A week strip (Sen to Min) with today highlighted in yellow. Below, an hourly timeline from 07:00 to 17:00 with class blocks in course colours: Struktur Data 07:30–09:10, Basis Data 10:00–11:40, Praktikum Pemrograman Web 13:00–15:30. One block with a Coral outline and a small warning icon labelled 'Bentrok' that overlaps another by 30 minutes. One class shown struck through with the label 'Dibatalkan' in stone colour. Filter chips under the strip: Semua, Kuliah, Praktikum, Ujian, Pribadi.
```

**Prompt 3 — Tugas**

```
Tugas screen. Segmented control: Semua, Mendesak, Selesai. Task list grouped by time with group headers: 'Terlambat' (Coral header with count 2), 'Hari ini', 'Minggu ini', 'Nanti'. Each row: 24px square checkbox with 2px border, task title (may wrap to two lines), course tag chip in course colour, due text, and priority label 'Tinggi' / 'Sedang' / 'Rendah' as small text with a bar icon. The overdue rows have two small quick actions 'Selesai' and 'Jadwal ulang'. One completed row with a Mint check and strikethrough title.
```

**Prompt 4 — Mata Kuliah**

```
Mata Kuliah screen. Header with a semester switcher 'Semester 5' with a dropdown arrow and a settings icon. Vertical list of course cards, each with a course colour tag stripe on the left, course name, code (e.g. IF2101), lecturer, 'Kelas A · 3 SKS', schedule summary 'Sel 07:30 · Kam 10:00', and '2 tugas aktif'. Show 5 courses with 5 different course colours. Leave out any empty fields instead of showing blanks.
```

**Prompt 5 — Action sheet tombol \[+\]**

```
Bottom action sheet opened over a dimmed Home screen after tapping the center [+] button. Title 'Tambah baru'. Four large tappable rows, each with an outline icon, a title and one short description line: 'Tugas baru' (tugas, laporan, kuis), 'Jadwal kuliah' (berulang tiap minggu), 'Ujian / Praktikum' (sekali saja), 'Aktivitas pribadi'. A drag handle at the top. Cards with 2px border and hard shadow, first row slightly emphasised with a yellow background.
```

**Prompt 6 — Form tugas baru**

```
Form screen 'Tugas baru' with a back arrow. Fields in this order: 'Judul' (text), 'Mata kuliah' (select with a course colour dot), 'Tenggat' (date and time pickers side by side, plus a small switch 'Tanpa jam'), 'Prioritas' (3-segment control Rendah / Sedang / Tinggi), 'Catatan' (multiline). Section 'Pengingat': chips '1 hari sebelum', '3 jam sebelum', '30 menit sebelum', 'Kustom', and a 2-option switch 'Notifikasi' / 'Alarm'. Sticky full-width yellow button 'Simpan tugas'. Inputs with 2px Ink border and 6px radius, labels above inputs, clear focus state with a thicker border.
```

**Prompt 7 — Peringatan bentrok (bottom sheet)**

```
Bottom sheet over the schedule form, soft warning style. A Coral tag 'Bentrok', title 'Jadwal ini bentrok dengan Basis Data', body '10:00–11:40 · Gedung B 1.12. Kamu tetap bisa menyimpannya.', two buttons: secondary 'Ubah jam' and primary yellow 'Simpan tetap'. Calm tone, no alarming red full-screen.
```

**Prompt 8 — Onboarding (tingkat ekspresif)**

```
Onboarding welcome screen. This is the one place where more personality is allowed: a bold large heading 'Mulai dari semester ini', a short line 'Atur semester, tambah mata kuliah, atau lewati dulu. Semuanya bisa diubah nanti.', and at most three flat geometric shapes (a yellow circle, a periwinkle square, a coral half-circle) with 2px Ink outline and hard shadow, arranged with intent, with a subtle dot-grid background. Primary yellow button 'Atur semester', text button 'Lewati'. No illustrations of people, no gradients.
```

**Prompt 9 — Pengaturan & Backup**

```
Two screens. (a) 'Pengaturan' as a list of grouped rows with chevrons: Tampilan, Bahasa, Notifikasi, Akademik, Backup & Penyimpanan, Tentang. (b) 'Backup & Penyimpanan': a card 'Cadangkan ke Google Drive' with the line 'Terakhir: 12 Nov 2026, 2,1 MB', a yellow button 'Cadangkan sekarang', a secondary button 'Pulihkan dari Drive', a switch 'Enkripsi dengan password' with a short note 'Jika password hilang, backup tidak bisa dibuka.', and a small text 'Maksimal 25 MB per berkas'.
```

**Prompt 10 — Mode gelap (varian Home)**

```
Dark mode variant of the Home screen. Background #121316, cards #1C1D22, text and 2px borders in warm cream #F2EDE0, hard 3px shadow in the same cream colour so cards look like a double outline. Keep Electric Yellow #FFD84D, Coral and Mint exactly the same, with Ink #171717 text on coloured surfaces. No glow, no gradient, keep it flat.
```

**Prompt revisi siap pakai** (satu per kali):

- Make it calmer: remove every decorative element that does not carry information, and reduce colour to Paper, Ink, yellow and course tags.
- Replace all emoji and any filled or decorative icons with a single consistent outline icon set, 2px stroke.
- Remove all gradients, glows, blurs and soft shadows. Use only hard 3px Ink shadows, and only on cards and tappable elements.
- Rewrite all copy in short, natural Bahasa Indonesia and replace any placeholder text with realistic course names, rooms, times and task titles.
- Reduce the number of accent colours on this screen to at most two besides course colours.

### 14.5 Daftar periksa hasil Stitch

- Tidak ada gradien, glow, blur, atau bayangan lembut.
- Coral hanya untuk status mendesak/terlambat/bentrok; Mint hanya untuk selesai.
- Setiap kartu mata kuliah memakai warna dari palet mata kuliah, bukan Coral, Mint, atau Kuning.
- Semua teks berbahasa Indonesia, data contoh realistis, tidak ada Task 1 atau lorem ipsum.
- Ikon satu keluarga, outline, tanpa emoji.
- Lolos tes 3 detik di Home: apa yang harus dikerjakan sekarang terlihat segera.
- Layar Tenang tidak dipenuhi dekorasi; dekorasi hanya ada di onboarding dan empty state.
- Teks tidak di bawah 12px, target sentuh 48px, kontras cukup.
- Setelah disetujui: ekspor ke Figma, lalu catat token dan komponen ke `ui/tokens.ts` sebelum mulai kode.


KONTEKS PENTING SEBELUM MELANJUTKAN

Dokumen Master Plan v1.1 yang saya berikan memakai nama kerja 'Kura'. Itu HANYA gambaran sementara. Nama produk yang sebenarnya sama sekali berbeda dan belum ditentukan. Kata 'kura' (huruf besar, kecil, atau campuran) TIDAK BOLEH muncul di mana pun di pekerjaanmu: kode, nama folder dan berkas, identifier, konfigurasi, teks UI, komentar, dokumentasi, pesan commit, maupun data contoh.

ATURAN:
1. Setiap kali dokumen menulis 'Kura', anggap itu placeholder nama produk, bukan nama sebenarnya. Jangan menyalinnya, jangan menerjemahkannya, dan jangan menebak atau mengarang nama pengganti.
2. Pakai token placeholder netral sampai saya memberi nama final:
   - {{APP_NAME}}: nama tampilan (judul, teks UI, About)
   - {{app_slug}}: huruf kecil tanpa spasi (nama paket, folder, skema deep link, nama berkas)
   - {{AppId}}: identifier aplikasi (applicationId Android, bundle id iOS), format reverse-domain dengan {{app_slug}}
3. Bagian dokumen yang menyebut nama harus ditulis ulang dengan placeholder, misalnya:
   - modul native `kura-alarm`  -> modules/{{app_slug}}-alarm
   - deep link `kura://task/<id>`  -> {{app_slug}}://task/<id>
   - berkas backup `kura-backup-YYYYMMDD-HHmm.kbk`  -> {{app_slug}}-backup-YYYYMMDD-HHmm.<ekstensi netral>
   - folder Drive `Kura Backup`  -> '{{APP_NAME}} Backup'
   - magic header backup `KURA`  -> konstanta yang diturunkan dari {{app_slug}}, bukan kata 'KURA'
   - folder root proyek, nama paket npm, nama database, prefix kunci MMKV, nama kanal notifikasi, scheme URL
4. Pusatkan semua nilai nama di SATU berkas konfigurasi (misalnya src/config/brand.ts, ditambah app.config bila memakai Expo) dan satu namespace i18n. Jangan menulis nama di tempat lain, supaya mengganti nama nanti cukup mengubah satu atau dua berkas.
5. Jangan memilih logo, warna merek, ikon aplikasi, atau tagline berdasarkan nama. Pakai ikon dan teks placeholder yang jelas bertanda sementara.
6. JANGAN mengedit, menimpa, atau memformat ulang berkas Master Plan yang sudah ada. Perlakukan sebagai referensi baca-saja. Kalau perlu catatan atau turunan, buat berkas baru terpisah.
7. Visi, tagline, dan nama produk adalah keputusan pemilik proyek. Jangan menulisnya sendiri.

VERIFIKASI (wajib sebelum menyatakan selesai, dan setiap kali selesai satu tahap):
- Jalankan pencarian tanpa membedakan huruf besar-kecil untuk 'kura' pada seluruh repositori, termasuk nama berkas dan folder (misalnya: grep -rIi kura . dan find . -iname '*kura*'). Hasilnya harus kosong, kecuali berkas Master Plan asli yang tidak boleh disentuh.
- Laporkan hasilnya secara ringkas, dan perbaiki jika ada temuan.

Jika kamu butuh nama final untuk menyelesaikan suatu langkah, berhenti dan tanyakan kepada saya. Jangan mengarangnya. Konfirmasi dulu bahwa kamu mengerti aturan di atas, lalu lanjutkan pekerjaan.
