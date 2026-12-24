import type { TutorialTargetId } from './tutorial.ts';

export type TipId =
  | 'calendar-fold'
  | 'calendar-schedule'
  | 'calendar-today'
  | 'calendar-conflict'
  | 'tasks-tabs'
  | 'tasks-undo'
  | 'schedule-form'
  | 'exam-form'
  | 'task-form'
  | 'course-detail'
  | 'reminders'
  | 'backup'
  | 'semester'
  | 'appearance';

export type TipScreen =
  | 'calendar'
  | 'tasks'
  | 'schedule-form'
  | 'exam-form'
  | 'task-form'
  | 'course-detail'
  | 'notifications'
  | 'backup'
  | 'semester'
  | 'appearance';

export interface Tip {
  id: TipId;
  screen: TipScreen;
  /** Tanpa sasaran, gelembung tampil di bawah layar tanpa ekor. */
  target?: TutorialTargetId;
  /** Hanya tampil kalau layarnya bilang syaratnya terpenuhi. */
  conditional?: boolean;
}

/** Urutan dalam satu layar adalah urutan tampil. */
export const TIPS: readonly Tip[] = [
  { id: 'calendar-fold', screen: 'calendar', target: 'calendar-month', conditional: true },
  { id: 'calendar-conflict', screen: 'calendar', target: 'calendar-agenda', conditional: true },
  { id: 'calendar-today', screen: 'calendar', target: 'calendar-today', conditional: true },
  { id: 'calendar-schedule', screen: 'calendar', target: 'calendar-agenda', conditional: true },
  { id: 'tasks-tabs', screen: 'tasks', target: 'tasks-tabs', conditional: true },
  { id: 'tasks-undo', screen: 'tasks', target: 'tasks-tabs', conditional: true },
  { id: 'schedule-form', screen: 'schedule-form' },
  { id: 'exam-form', screen: 'exam-form' },
  { id: 'task-form', screen: 'task-form' },
  { id: 'course-detail', screen: 'course-detail' },
  { id: 'reminders', screen: 'notifications' },
  { id: 'backup', screen: 'backup' },
  { id: 'semester', screen: 'semester' },
  { id: 'appearance', screen: 'appearance' },
];

export const MAX_TIPS_PER_SESSION = 2;

export type TipConditions = Partial<Record<TipId, boolean>>;

export function isTipAllowed(tip: Tip, conditions: TipConditions): boolean {
  return !tip.conditional || conditions[tip.id] === true;
}

/** Tips berikutnya untuk satu layar: belum pernah dilihat dan syaratnya terpenuhi. */
export function nextTip(screen: TipScreen, seen: (id: TipId) => boolean, conditions: TipConditions): Tip | null {
  return TIPS.find((tip) => tip.screen === screen && !seen(tip.id) && isTipAllowed(tip, conditions)) ?? null;
}

/** Posisi tips di layarnya, untuk titik penanda. */
export function tipPosition(tip: Tip): { index: number; total: number } {
  const siblings = TIPS.filter((item) => item.screen === tip.screen);
  return { index: siblings.indexOf(tip), total: siblings.length };
}

export type HelpTopicId = 'calendar' | 'conflict' | 'exam' | 'tasks' | 'reminders' | 'backup';
export type HelpSectionId = 'schedule' | 'tasks' | 'data';

export interface HelpTopic {
  id: HelpTopicId;
  tips: readonly TipId[];
  /** Bertanda "Baru" sampai dibaca. */
  isNew?: boolean;
}

/** Pusat bantuan (23:8868). Bagian Masukan menyusul di tahap 4.7. */
export const HELP_SECTIONS: readonly { id: HelpSectionId; topics: readonly HelpTopic[] }[] = [
  {
    id: 'schedule',
    topics: [
      { id: 'calendar', tips: ['calendar-fold', 'calendar-schedule', 'calendar-today'] },
      { id: 'conflict', tips: ['schedule-form', 'calendar-conflict'], isNew: true },
      { id: 'exam', tips: ['exam-form'] },
    ],
  },
  {
    id: 'tasks',
    topics: [
      { id: 'tasks', tips: ['tasks-tabs', 'tasks-undo'] },
      { id: 'reminders', tips: ['task-form', 'reminders'], isNew: true },
    ],
  },
  { id: 'data', topics: [{ id: 'backup', tips: ['backup'] }] },
];

export function isTopicRead(topic: HelpTopic, seen: (id: TipId) => boolean): boolean {
  return topic.tips.every(seen);
}

/** Cocok kalau semua kata yang diketik ada di teks topik. */
export function matchesQuery(text: string, query: string): boolean {
  const haystack = text.toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => haystack.includes(word));
}
