import { sqliteTable, text, integer, uniqueIndex, index } from 'drizzle-orm/sqlite-core';

/**
 * 1. Semester
 * Pengelolaan semester aktif dan arsip.
 */
export const semesters = sqliteTable('semesters', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  startDate: text('start_date'), // 'YYYY-MM-DD'
  endDate: text('end_date'),
  isActive: integer('is_active').notNull().default(0), // 0 | 1
  archivedAt: integer('archived_at'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
}, (table) => ({
  uxSemestersOneActive: uniqueIndex('ux_semesters_one_active').on(table.isActive),
}));

/**
 * 2. Mata Kuliah (Courses)
 */
export const courses = sqliteTable('courses', {
  id: text('id').primaryKey(),
  semesterId: text('semester_id')
    .notNull()
    .references(() => semesters.id, { onDelete: 'restrict' }),
  name: text('name').notNull(),
  code: text('code'),
  lecturer: text('lecturer'),
  className: text('class_name'),
  credits: integer('credits').notNull().default(0),
  colorKey: text('color_key').notNull().default('periwinkle'),
  sortOrder: integer('sort_order').notNull().default(0),
  deletedAt: integer('deleted_at'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
}, (table) => ({
  ixCoursesSem: index('ix_courses_sem').on(table.semesterId, table.sortOrder),
}));

/**
 * 3. Events (Jadwal mingguan / kejadian sekali)
 */
export const events = sqliteTable('events', {
  id: text('id').primaryKey(),
  semesterId: text('semester_id')
    .notNull()
    .references(() => semesters.id, { onDelete: 'restrict' }),
  courseId: text('course_id')
    .references(() => courses.id, { onDelete: 'set null' }),
  kind: text('kind').notNull(), // 'LECTURE' | 'PRACTICUM' | 'EXAM' | 'PERSONAL'
  category: text('category'), // 'ORGANIZATION' | 'SELF_STUDY' | 'COMMITTEE' | 'PERSONAL'
  title: text('title').notNull(),
  room: text('room'),
  notes: text('notes'),
  repeat: text('repeat').notNull().default('WEEKLY'), // 'NONE' | 'WEEKLY'
  weekday: integer('weekday'), // 1 = Senin, ..., 7 = Minggu
  intervalWeeks: integer('interval_weeks').notNull().default(1),
  date: text('date'), // 'YYYY-MM-DD' untuk repeat = 'NONE'
  validFrom: text('valid_from'), // 'YYYY-MM-DD' untuk repeat = 'WEEKLY'
  validUntil: text('valid_until'),
  startMin: integer('start_min').notNull(), // 0 - 1439
  endMin: integer('end_min').notNull(),     // 1 - 1440
  deletedAt: integer('deleted_at'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
}, (table) => ({
  ixEventsWeekly: index('ix_events_weekly').on(table.semesterId, table.weekday, table.startMin),
  ixEventsOneoff: index('ix_events_oneoff').on(table.semesterId, table.date),
  ixEventsCourse: index('ix_events_course').on(table.courseId),
}));

/**
 * 4. Event Exceptions (Pengecualian jadwal mingguan: CANCELLED / MOVED)
 */
export const eventExceptions = sqliteTable('event_exceptions', {
  id: text('id').primaryKey(),
  eventId: text('event_id')
    .notNull()
    .references(() => events.id, { onDelete: 'cascade' }),
  date: text('date').notNull(), // tanggal kemunculan asli
  type: text('type').notNull(), // 'CANCELLED' | 'MOVED'
  newDate: text('new_date'),
  newStartMin: integer('new_start_min'),
  newEndMin: integer('new_end_min'),
  newRoom: text('new_room'),
  note: text('note'),
  createdAt: integer('created_at').notNull(),
}, (table) => ({
  uxEventDate: uniqueIndex('ux_event_exceptions_event_date').on(table.eventId, table.date),
  ixExcNewDate: index('ix_exc_new_date').on(table.newDate),
}));

/**
 * 5. Tasks (Tugas & Tenggat Waktu)
 */
export const tasks = sqliteTable('tasks', {
  id: text('id').primaryKey(),
  semesterId: text('semester_id')
    .notNull()
    .references(() => semesters.id, { onDelete: 'restrict' }),
  courseId: text('course_id')
    .references(() => courses.id, { onDelete: 'set null' }),
  seriesId: text('series_id'),
  title: text('title').notNull(),
  notes: text('notes'),
  type: text('type').notNull().default('ASSIGNMENT'), // 'ASSIGNMENT' | 'REPORT' | 'QUIZ' | 'PROJECT'
  dueAt: integer('due_at').notNull(), // epoch ms
  dueHasTime: integer('due_has_time').notNull().default(1), // 0 | 1
  priority: integer('priority').notNull().default(1), // 0: Rendah, 1: Sedang, 2: Tinggi
  status: text('status').notNull().default('TODO'), // 'TODO' | 'DOING' | 'DONE'
  prevStatus: text('prev_status'), // Status non-DONE sebelum DONE (untuk un-toggle)
  completedAt: integer('completed_at'),
  deletedAt: integer('deleted_at'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
}, (table) => ({
  ixTasksOpen: index('ix_tasks_open').on(table.semesterId, table.dueAt),
  ixTasksDone: index('ix_tasks_done').on(table.semesterId, table.completedAt),
  ixTasksCourse: index('ix_tasks_course').on(table.courseId, table.dueAt),
}));

/**
 * 6. Reminders (Aturan Pengingat Pengguna)
 */
export const reminders = sqliteTable('reminders', {
  id: text('id').primaryKey(),
  targetType: text('target_type').notNull(), // 'EVENT' | 'TASK' | 'STANDALONE'
  eventId: text('event_id')
    .references(() => events.id, { onDelete: 'cascade' }),
  taskId: text('task_id')
    .references(() => tasks.id, { onDelete: 'cascade' }),
  title: text('title'), // Khusus STANDALONE
  channel: text('channel').notNull().default('NOTIFICATION'), // 'NOTIFICATION' | 'ALARM'
  offsetMin: integer('offset_min').notNull().default(0), // Menit sebelum target
  startAt: integer('start_at'),
  repeatJson: text('repeat_json'),
  isEnabled: integer('is_enabled').notNull().default(1),
  deletedAt: integer('deleted_at'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
}, (table) => ({
  ixRemindersEvent: index('ix_reminders_event').on(table.eventId),
  ixRemindersTask: index('ix_reminders_task').on(table.taskId),
}));

/**
 * 7. Alarm Queue (Antrean Alarm Rolling Window - Jembatan ke Modul Native OS)
 */
export const alarmQueue = sqliteTable('alarm_queue', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  reminderId: text('reminder_id')
    .notNull()
    .references(() => reminders.id, { onDelete: 'cascade' }),
  occurrenceKey: text('occurrence_key').notNull(),
  fireAt: integer('fire_at').notNull(),
  channel: text('channel').notNull(), // 'NOTIFICATION' | 'ALARM'
  title: text('title').notNull(),
  body: text('body'),
  deepLink: text('deep_link'),
  registeredAt: integer('registered_at'),
  firedAt: integer('fired_at'),
}, (table) => ({
  uxReminderOcc: uniqueIndex('ux_alarmq_reminder_occ').on(table.reminderId, table.occurrenceKey),
  ixAlarmqFire: index('ix_alarmq_fire').on(table.fireAt),
}));
