export type SemesterId = string;
export type CourseId = string;
export type EventId = string;
export type TaskId = string;
export type ReminderId = string;

export interface Semester {
  id: SemesterId;
  name: string;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
  archivedAt?: number;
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
  colorKey: string;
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
  weekday?: number;
  intervalWeeks: number;
  date?: string;
  validFrom?: string;
  validUntil?: string;
  startMin: number;
  endMin: number;
  deletedAt?: number;
  createdAt: number;
  updatedAt: number;
}

/** `DELETED` = satu pertemuan dihapus pengguna: tidak tampil sama sekali, beda dengan dibatalkan. */
export type ExceptionType = 'CANCELLED' | 'MOVED' | 'DELETED';

export interface EventException {
  id: string;
  eventId: EventId;
  date: string;
  type: ExceptionType;
  newDate?: string;
  newStartMin?: number;
  newEndMin?: number;
  newRoom?: string;
  /** Tautan kelas online untuk pertemuan yang dipindah. */
  newLink?: string;
  note?: string;
  createdAt: number;
}

export type TaskType = 'ASSIGNMENT' | 'REPORT' | 'QUIZ' | 'PROJECT';
export type TaskPriority = 0 | 1 | 2;
export type TaskStatus = 'TODO' | 'DOING' | 'DONE';

export interface Task {
  id: TaskId;
  semesterId: SemesterId;
  courseId?: CourseId;
  seriesId?: string;
  /** Pertemuan asal tugas ini, bila ditambah dari sana. */
  meetingId?: string;
  title: string;
  notes?: string;
  type: TaskType;
  dueAt: number;
  dueHasTime: boolean;
  priority: TaskPriority;
  status: TaskStatus;
  completedAt?: number;
  deletedAt?: number;
  createdAt: number;
  updatedAt: number;
}

/** Isi satu pertemuan mata kuliah. */
export interface Meeting {
  id: string;
  courseId: CourseId;
  /** Kosong bila pertemuan ditambah sendiri, bukan dari jadwal. */
  eventId?: EventId;
  /** Tanggal asli menurut jadwal. */
  date: string;
  title?: string;
  notes?: string;
  isImportant: boolean;
  doneAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface MeetingLink {
  id: string;
  meetingId: string;
  url: string;
  title?: string;
  createdAt: number;
}

export interface MeetingFile {
  id: string;
  meetingId: string;
  name: string;
  mime?: string;
  size?: number;
  /** Salinan milik aplikasi bila `READY`; selain itu alamat file asal untuk dicoba lagi. */
  uri: string;
  status: 'COPYING' | 'READY' | 'FAILED';
  createdAt: number;
}

export interface TimeSpan {
  startMin: number;
  endMin: number;
}

export interface Occurrence {
  eventId: EventId;
  date: string;
  startMin: number;
  endMin: number;
  room?: string;
  isMoved?: boolean;
  isCancelled?: boolean;
  /** Hanya pada pertemuan yang dipindah: jadwal asalnya. */
  originalDate?: string;
  originalStartMin?: number;
  originalEndMin?: number;
  originalRoom?: string;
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
  offsetMin: number;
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
  fireAt: number;
  channel: ReminderChannel;
  title: string;
  body?: string;
  deepLink?: string;
  targetType?: 'EVENT' | 'TASK';
  context?: AlarmContext;
}

/** Bahan teks layar alarm dan notifikasi; tidak disimpan di `alarm_queue`. */
export interface AlarmContext {
  offsetMin: number;
  startMin?: number;
  dueAt?: number;
  courseName?: string;
  room?: string;
}

export interface AlarmQueueItem extends AlarmDraft {
  id: number;
  registeredAt?: number;
  firedAt?: number;
}
