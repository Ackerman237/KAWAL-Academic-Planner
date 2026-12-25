import type { BackupData } from './backup.ts';
import { MAX_SEMESTER, FIELD_MAX_LENGTH, type Profile, type Stage } from './profile.ts';

/**
 * Bagian cadangan yang boleh dipilih. Yang selalu ikut: nama panggilan, jenjang, dan daftar semester,
 * karena tanpa itu isi lainnya tidak bisa dipulihkan.
 */
export const BACKUP_SECTIONS = ['schedule', 'tasks', 'notes', 'profile', 'photo', 'rewards'] as const;
export type BackupSection = (typeof BACKUP_SECTIONS)[number];

/** Catatan pertemuan menempel pada mata kuliah, jadi tidak bisa ikut tanpanya. */
export function toggleSection(selected: BackupSection[], section: BackupSection): BackupSection[] {
  const next = new Set(selected);
  if (next.has(section)) {
    next.delete(section);
    if (section === 'schedule') next.delete('notes');
  } else {
    next.add(section);
    if (section === 'notes') next.add('schedule');
  }
  return BACKUP_SECTIONS.filter((s) => next.has(s));
}

/** Buang yang tidak dipilih, dan catat apa saja yang ada di dalam berkas. */
export function selectBackupData(full: BackupData, selected: BackupSection[], profile: Profile): BackupData {
  const has = (s: BackupSection) => selected.includes(s);
  const { nickname, stage, semester, fullName, campus, major, studentId } = profile;
  return {
    ...full,
    courses: has('schedule') ? full.courses : [],
    events: has('schedule') ? full.events : [],
    eventExceptions: has('schedule') ? full.eventExceptions : [],
    tasks: has('tasks') ? full.tasks : [],
    meetings: has('notes') ? full.meetings : [],
    meetingLinks: has('notes') ? full.meetingLinks : [],
    reminders: full.reminders.filter((r) => has(r.taskId ? 'tasks' : 'schedule')),
    profile: has('profile') ? { nickname, stage, semester, fullName, campus, major, studentId } : { nickname, stage },
    rewards: has('rewards') ? full.rewards : undefined,
    included: selected,
  };
}

/**
 * Susun isi akhir saat memulihkan: bagian yang tidak ikut dicadangkan diambil dari HP,
 * supaya tidak terhapus. Cadangan lama (tanpa `included`) menggantikan semuanya seperti dulu.
 */
export function mergeForRestore(local: BackupData, saved: BackupData): BackupData {
  if (!Array.isArray(saved.included)) return saved;
  const from = (s: BackupSection) => (saved.included!.includes(s) ? saved : local);
  const merged: BackupData = {
    ...saved,
    courses: from('schedule').courses,
    events: from('schedule').events,
    eventExceptions: from('schedule').eventExceptions,
    tasks: from('tasks').tasks,
    meetings: from('notes').meetings,
    meetingLinks: from('notes').meetingLinks,
    reminders: [
      ...from('tasks').reminders.filter((r) => r.taskId),
      ...from('schedule').reminders.filter((r) => !r.taskId),
    ],
  };
  // Baris dari HP bisa milik semester yang tidak ada di berkas; semesternya ikut dipertahankan.
  const known = new Set(merged.semesters.map((s) => s.id));
  const needed = new Set([...merged.courses, ...merged.events, ...merged.tasks].map((row) => row.semesterId));
  const kept = local.semesters.filter((s) => !known.has(s.id) && needed.has(s.id));
  return { ...merged, semesters: [...merged.semesters, ...kept.map((s) => ({ ...s, isActive: false }))] };
}

const STAGES: Stage[] = ['sd', 'smp', 'sma', 'smk', 'college'];

/** Data diri dari berkas tidak dipercaya: hanya isian yang wajar yang dipakai. */
export function profileFromBackup(saved: unknown): Partial<Profile> {
  if (!saved || typeof saved !== 'object') return {};
  const s = saved as Record<string, unknown>;
  const patch: Partial<Profile> = {};
  for (const field of ['nickname', 'fullName', 'campus', 'major', 'studentId'] as const) {
    const value = s[field];
    if (typeof value === 'string' && value.trim() !== '') patch[field] = value.trim().slice(0, FIELD_MAX_LENGTH[field]);
  }
  if (STAGES.includes(s.stage as Stage)) patch.stage = s.stage as Stage;
  const semester = s.semester;
  if (typeof semester === 'number' && Number.isInteger(semester) && semester >= 1 && semester <= MAX_SEMESTER) {
    patch.semester = semester;
  }
  return patch;
}
