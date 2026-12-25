import { sqliteTable, text, integer, uniqueIndex, index } from 'drizzle-orm/sqlite-core';

export const semesters = sqliteTable('semesters', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  startDate: text('start_date'),
  endDate: text('end_date'),
  isActive: integer('is_active').notNull().default(0),
  archivedAt: integer('archived_at'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
}, (table) => ({
  uxSemestersOneActive: uniqueIndex('ux_semesters_one_active').on(table.isActive),
}));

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

export const events = sqliteTable('events', {
  id: text('id').primaryKey(),
  semesterId: text('semester_id')
    .notNull()
    .references(() => semesters.id, { onDelete: 'restrict' }),
  courseId: text('course_id')
    .references(() => courses.id, { onDelete: 'set null' }),
  kind: text('kind').notNull(),
  category: text('category'),
  title: text('title').notNull(),
  room: text('room'),
  notes: text('notes'),
  repeat: text('repeat').notNull().default('WEEKLY'),
  weekday: integer('weekday'),
  intervalWeeks: integer('interval_weeks').notNull().default(1),
  date: text('date'),
  validFrom: text('valid_from'),
  validUntil: text('valid_until'),
  startMin: integer('start_min').notNull(),
  endMin: integer('end_min').notNull(),
  deletedAt: integer('deleted_at'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
}, (table) => ({
  ixEventsWeekly: index('ix_events_weekly').on(table.semesterId, table.weekday, table.startMin),
  ixEventsOneoff: index('ix_events_oneoff').on(table.semesterId, table.date),
  ixEventsCourse: index('ix_events_course').on(table.courseId),
}));

export const eventExceptions = sqliteTable('event_exceptions', {
  id: text('id').primaryKey(),
  eventId: text('event_id')
    .notNull()
    .references(() => events.id, { onDelete: 'cascade' }),
  date: text('date').notNull(),
  type: text('type').notNull(),
  newDate: text('new_date'),
  newStartMin: integer('new_start_min'),
  newEndMin: integer('new_end_min'),
  newRoom: text('new_room'),
  newLink: text('new_link'),
  note: text('note'),
  createdAt: integer('created_at').notNull(),
}, (table) => ({
  uxEventDate: uniqueIndex('ux_event_exceptions_event_date').on(table.eventId, table.date),
  ixExcNewDate: index('ix_exc_new_date').on(table.newDate),
}));

export const meetings = sqliteTable('meetings', {
  id: text('id').primaryKey(),
  courseId: text('course_id')
    .notNull()
    .references(() => courses.id, { onDelete: 'cascade' }),
  eventId: text('event_id')
    .references(() => events.id, { onDelete: 'set null' }),
  date: text('date').notNull(),
  title: text('title'),
  notes: text('notes'),
  isImportant: integer('is_important').notNull().default(0),
  doneAt: integer('done_at'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
}, (table) => ({
  ixMeetingsCourse: index('ix_meetings_course').on(table.courseId, table.date),
}));

export const meetingLinks = sqliteTable('meeting_links', {
  id: text('id').primaryKey(),
  meetingId: text('meeting_id')
    .notNull()
    .references(() => meetings.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  title: text('title'),
  createdAt: integer('created_at').notNull(),
}, (table) => ({
  ixMeetingLinksMeeting: index('ix_meeting_links_meeting').on(table.meetingId),
}));

export const meetingFiles = sqliteTable('meeting_files', {
  id: text('id').primaryKey(),
  meetingId: text('meeting_id')
    .notNull()
    .references(() => meetings.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  mime: text('mime'),
  size: integer('size'),
  uri: text('uri').notNull(),
  status: text('status').notNull(),
  createdAt: integer('created_at').notNull(),
}, (table) => ({
  ixMeetingFilesMeeting: index('ix_meeting_files_meeting').on(table.meetingId),
}));

export const tasks = sqliteTable('tasks', {
  id: text('id').primaryKey(),
  semesterId: text('semester_id')
    .notNull()
    .references(() => semesters.id, { onDelete: 'restrict' }),
  courseId: text('course_id')
    .references(() => courses.id, { onDelete: 'set null' }),
  seriesId: text('series_id'),
  meetingId: text('meeting_id')
    .references(() => meetings.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  notes: text('notes'),
  type: text('type').notNull().default('ASSIGNMENT'),
  dueAt: integer('due_at').notNull(),
  dueHasTime: integer('due_has_time').notNull().default(1),
  priority: integer('priority').notNull().default(1),
  status: text('status').notNull().default('TODO'),
  prevStatus: text('prev_status'),
  completedAt: integer('completed_at'),
  deletedAt: integer('deleted_at'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
}, (table) => ({
  ixTasksOpen: index('ix_tasks_open').on(table.semesterId, table.dueAt),
  ixTasksDone: index('ix_tasks_done').on(table.semesterId, table.completedAt),
  ixTasksCourse: index('ix_tasks_course').on(table.courseId, table.dueAt),
}));

export const reminders = sqliteTable('reminders', {
  id: text('id').primaryKey(),
  targetType: text('target_type').notNull(),
  eventId: text('event_id')
    .references(() => events.id, { onDelete: 'cascade' }),
  taskId: text('task_id')
    .references(() => tasks.id, { onDelete: 'cascade' }),
  title: text('title'),
  channel: text('channel').notNull().default('NOTIFICATION'),
  offsetMin: integer('offset_min').notNull().default(0),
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

export const alarmQueue = sqliteTable('alarm_queue', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  reminderId: text('reminder_id')
    .notNull()
    .references(() => reminders.id, { onDelete: 'cascade' }),
  occurrenceKey: text('occurrence_key').notNull(),
  fireAt: integer('fire_at').notNull(),
  channel: text('channel').notNull(),
  title: text('title').notNull(),
  body: text('body'),
  deepLink: text('deep_link'),
  registeredAt: integer('registered_at'),
  firedAt: integer('fired_at'),
}, (table) => ({
  uxReminderOcc: uniqueIndex('ux_alarmq_reminder_occ').on(table.reminderId, table.occurrenceKey),
  ixAlarmqFire: index('ix_alarmq_fire').on(table.fireAt),
}));
