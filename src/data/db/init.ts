/** Pertemuan per mata kuliah; dipakai pemasangan baru dan migrasi versi 6. */
export const CREATE_MEETING_TABLES_SQL = `
CREATE TABLE IF NOT EXISTS meetings (
  id TEXT PRIMARY KEY NOT NULL,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  event_id TEXT REFERENCES events(id) ON DELETE SET NULL,
  date TEXT NOT NULL,
  title TEXT,
  notes TEXT,
  is_important INTEGER NOT NULL DEFAULT 0,
  done_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_meetings_course ON meetings (course_id, date);

CREATE TABLE IF NOT EXISTS meeting_links (
  id TEXT PRIMARY KEY NOT NULL,
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  title TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_meeting_links_meeting ON meeting_links (meeting_id);

CREATE TABLE IF NOT EXISTS meeting_files (
  id TEXT PRIMARY KEY NOT NULL,
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  mime TEXT,
  size INTEGER,
  uri TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_meeting_files_meeting ON meeting_files (meeting_id);
`;

export const CREATE_TABLES_SQL = `
CREATE TABLE IF NOT EXISTS semesters (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  start_date TEXT,
  end_date TEXT,
  is_active INTEGER NOT NULL DEFAULT 0,
  archived_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_semesters_one_active ON semesters (is_active) WHERE is_active = 1;

CREATE TABLE IF NOT EXISTS courses (
  id TEXT PRIMARY KEY NOT NULL,
  semester_id TEXT NOT NULL REFERENCES semesters(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  code TEXT,
  lecturer TEXT,
  class_name TEXT,
  credits INTEGER NOT NULL DEFAULT 0,
  color_key TEXT NOT NULL DEFAULT 'periwinkle',
  sort_order INTEGER NOT NULL DEFAULT 0,
  deleted_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_courses_sem ON courses (semester_id, sort_order);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY NOT NULL,
  semester_id TEXT NOT NULL REFERENCES semesters(id) ON DELETE RESTRICT,
  course_id TEXT REFERENCES courses(id) ON DELETE SET NULL,
  kind TEXT NOT NULL,
  category TEXT,
  title TEXT NOT NULL,
  room TEXT,
  notes TEXT,
  repeat TEXT NOT NULL DEFAULT 'WEEKLY',
  weekday INTEGER,
  interval_weeks INTEGER NOT NULL DEFAULT 1,
  date TEXT,
  valid_from TEXT,
  valid_until TEXT,
  start_min INTEGER NOT NULL,
  end_min INTEGER NOT NULL,
  deleted_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_events_weekly ON events (semester_id, weekday, start_min);
CREATE INDEX IF NOT EXISTS ix_events_oneoff ON events (semester_id, date);
CREATE INDEX IF NOT EXISTS ix_events_course ON events (course_id);

CREATE TABLE IF NOT EXISTS event_exceptions (
  id TEXT PRIMARY KEY NOT NULL,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  type TEXT NOT NULL,
  new_date TEXT,
  new_start_min INTEGER,
  new_end_min INTEGER,
  new_room TEXT,
  new_link TEXT,
  note TEXT,
  created_at INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_event_exceptions_event_date ON event_exceptions (event_id, date);
CREATE INDEX IF NOT EXISTS ix_exc_new_date ON event_exceptions (new_date);

${CREATE_MEETING_TABLES_SQL}
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY NOT NULL,
  semester_id TEXT NOT NULL REFERENCES semesters(id) ON DELETE RESTRICT,
  course_id TEXT REFERENCES courses(id) ON DELETE SET NULL,
  series_id TEXT,
  meeting_id TEXT REFERENCES meetings(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  notes TEXT,
  type TEXT NOT NULL DEFAULT 'ASSIGNMENT',
  due_at INTEGER NOT NULL,
  due_has_time INTEGER NOT NULL DEFAULT 1,
  priority INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'TODO',
  prev_status TEXT,
  completed_at INTEGER,
  deleted_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_tasks_open ON tasks (semester_id, due_at);
CREATE INDEX IF NOT EXISTS ix_tasks_done ON tasks (semester_id, completed_at);
CREATE INDEX IF NOT EXISTS ix_tasks_course ON tasks (course_id, due_at);

CREATE TABLE IF NOT EXISTS reminders (
  id TEXT PRIMARY KEY NOT NULL,
  target_type TEXT NOT NULL,
  event_id TEXT REFERENCES events(id) ON DELETE CASCADE,
  task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
  title TEXT,
  channel TEXT NOT NULL DEFAULT 'NOTIFICATION',
  offset_min INTEGER NOT NULL DEFAULT 0,
  start_at INTEGER,
  repeat_json TEXT,
  is_enabled INTEGER NOT NULL DEFAULT 1,
  deleted_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_reminders_event ON reminders (event_id);
CREATE INDEX IF NOT EXISTS ix_reminders_task ON reminders (task_id);

CREATE TABLE IF NOT EXISTS alarm_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reminder_id TEXT NOT NULL REFERENCES reminders(id) ON DELETE CASCADE,
  occurrence_key TEXT NOT NULL,
  fire_at INTEGER NOT NULL,
  channel TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  deep_link TEXT,
  registered_at INTEGER,
  fired_at INTEGER
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_alarmq_reminder_occ ON alarm_queue (reminder_id, occurrence_key);
CREATE INDEX IF NOT EXISTS ix_alarmq_fire ON alarm_queue (fire_at);
`;
