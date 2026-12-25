export type FeedbackKind = 'bug' | 'idea' | 'rate';

export const FEEDBACK_KINDS: readonly FeedbackKind[] = ['bug', 'idea', 'rate'];

/** Fitur yang bisa dinilai. Id-nya sama dengan `site/js/data.js`, supaya hasil aplikasi dan situs terkumpul jadi satu. */
export const RATED_FEATURES = [
  'beranda',
  'agenda',
  'jadwal-kuliah',
  'tugas',
  'ujian-aktivitas',
  'alarm',
  'mata-kuliah',
  'cadangan',
  'kesan-umum',
] as const;
export type RatedFeature = (typeof RATED_FEATURES)[number];
export const RATINGS = [1, 2, 3, 4, 5] as const;

/** Bentuk satu jawaban di kolom `jawaban`, sama dengan kiriman situs. */
export interface FeedbackAnswer {
  puas: number | null;
  nyaman: number | null;
  teks: string;
}
export type FeedbackAnswers = Record<string, FeedbackAnswer>;

/** Laporan dan saran menumpang bentuk yang sama, tanpa nilai, supaya terbaca di dashboard. */
export function reportAnswers(kind: 'bug' | 'idea', { body }: FeedbackMessage, heading: string): FeedbackAnswers {
  return { [kind === 'bug' ? 'masalah' : 'saran']: { puas: null, nyaman: null, teks: `${heading}\n\n${body}` } };
}

export const FEEDBACK_AREAS = [
  'home',
  'calendar',
  'tasks',
  'courses',
  'reminders',
  'backup',
  'appearance',
  'other',
] as const;
export type FeedbackArea = (typeof FEEDBACK_AREAS)[number];

export const FEEDBACK_MAX_LENGTH = 1000;
const TITLE_MAX_LENGTH = 60;

export interface FeedbackSection {
  label: string;
  text: string;
}

export interface FeedbackMessage {
  title: string;
  body: string;
}

/** Judul dari baris pertama; bagian yang kosong tidak ikut. Teksnya polos, supaya rapi di mana pun ditempel. */
export function buildFeedback(prefix: string, sections: readonly FeedbackSection[], footer: string): FeedbackMessage {
  const filled = sections.map(({ label, text }) => ({ label, text: text.trim() })).filter(({ text }) => text !== '');
  const [firstLine = ''] = (filled[0]?.text ?? '').split('\n');
  const letters = Array.from(firstLine.trim());
  const summary =
    letters.length > TITLE_MAX_LENGTH ? `${letters.slice(0, TITLE_MAX_LENGTH - 1).join('').trimEnd()}…` : letters.join('');
  return {
    title: `${prefix}: ${summary}`,
    body: [...filled.map(({ label, text }) => `${label}\n${text}`), footer].filter(Boolean).join('\n\n'),
  };
}

/** Halaman "issue" baru di GitHub yang sudah terisi; pengguna yang menekan kirim. */
export function githubIssueUrl(repoUrl: string, { title, body }: FeedbackMessage): string {
  return `${repoUrl}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
}
