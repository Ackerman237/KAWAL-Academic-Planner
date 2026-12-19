/**
 * Tipe Data Domain Murni (Pure Domain Models)
 * Bebas dari import pihak ketiga atau framework UI.
 */

export type SemesterId = string;
export type CourseId = string;
export type EventId = string;
export type TaskId = string;
export type ReminderId = string;

export interface Semester {
  id: SemesterId;
  name: string;
  startDate?: string; // 'YYYY-MM-DD'
  endDate?: string;
  isActive: boolean;
  archivedAt?: number; // epoch ms
  createdAt: number;
  updatedAt: number;
}

export interface Course {
  id: CourseId;
  semesterId: SemesterId;
  name: string;
  code?: string;
  lecturer?: string;
  className?: string;
  credits: number;
  colorKey: string; // token name (e.g. 'periwinkle', 'lilac')
  sortOrder: number;
  deletedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export type EventKind = 'LECTURE' | 'PRACTICUM' | 'EXAM' | 'PERSONAL';
export type EventRepeat = 'NONE' | 'WEEKLY';

export type EventCategory =
  | 'ORGANIZATION'
  | 'SELF_STUDY'
  | 'COMMITTEE'
  | 'PERSONAL'
  | 'HEALTH'
  | 'WORK'
  | 'OTHER';

export interface Event {
  id: EventId;
  semesterId: SemesterId;
  courseId?: CourseId;
  kind: EventKind;
  category?: EventCategory;
  title: string;
  room?: string;
  notes?: string;
  repeat: EventRepeat;
  weekday?: number; // ISO weekday: 1 = Senin, 7 = Minggu
  intervalWeeks: number; // default 1
  date?: string; // 'YYYY-MM-DD' untuk repeat = 'NONE'
  validFrom?: string; // 'YYYY-MM-DD' untuk repeat = 'WEEKLY'
  validUntil?: string;
  startMin: number; // Menit dalam hari (0 - 1439)
  endMin: number; // Menit dalam hari (1 - 1440)
  deletedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export type ExceptionType = 'CANCELLED' | 'MOVED';

export interface EventException {
  id: string;
  eventId: EventId;
  date: string; // Tanggal kemunculan asli yang dikecualikan
  type: ExceptionType;
  newDate?: string;
  newStartMin?: number;
  newEndMin?: number;
  newRoom?: string;
  note?: string;
  createdAt: number;
}

export type TaskType = 'ASSIGNMENT' | 'REPORT' | 'QUIZ' | 'PROJECT';
export type TaskPriority = 0 | 1 | 2; // 0: Rendah, 1: Sedang, 2: Tinggi
export type TaskStatus = 'TODO' | 'DOING' | 'DONE';

export interface Task {
  id: TaskId;
  semesterId: SemesterId;
  courseId?: CourseId;
  seriesId?: string;
  title: string;
  notes?: string;
  type: TaskType;
  dueAt: number; // epoch ms UTC
  dueHasTime: boolean; // false jika hanya tanggal (dianggap 23:59)
  priority: TaskPriority;
  status: TaskStatus;
  completedAt?: number;
  deletedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface TimeSpan {
  startMin: number;
  endMin: number;
}

export interface Occurrence {
  eventId: EventId;
  date: string; // 'YYYY-MM-DD'
  startMin: number;
  endMin: number;
  room?: string;
  isMoved?: boolean;
  isCancelled?: boolean;
}

export type ReminderTargetType = 'EVENT' | 'TASK' | 'STANDALONE';
export type ReminderChannel = 'NOTIFICATION' | 'ALARM';

export interface Reminder {
  id: ReminderId;
  targetType: ReminderTargetType;
  eventId?: EventId;
  taskId?: TaskId;
  title?: string;
  channel: ReminderChannel;
  offsetMin: number; // Menit sebelum target (0 = tepat waktu)
  startAt?: number;
  repeatJson?: string;
  isEnabled: boolean;
  deletedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface AlarmDraft {
  reminderId: ReminderId;
  occurrenceKey: string;
  fireAt: number; // epoch ms UTC
  channel: ReminderChannel;
  title: string;
  body?: string;
  deepLink?: string;
  /** Jenis target; menentukan tombol aksi notifikasi (tugas tanpa tombol). */
  targetType?: 'EVENT' | 'TASK';
}

export interface AlarmQueueItem extends AlarmDraft {
  id: number;
  registeredAt?: number;
  firedAt?: number;
}
