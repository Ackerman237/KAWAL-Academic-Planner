export type FeedbackKind = 'bug' | 'idea';

export const FEEDBACK_KINDS: readonly FeedbackKind[] = ['bug', 'idea'];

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
    body: [...filled.map(({ label, text }) => `${label}\n${text}`), footer].join('\n\n'),
  };
}

/** Halaman "issue" baru di GitHub yang sudah terisi; pengguna yang menekan kirim. */
export function githubIssueUrl(repoUrl: string, { title, body }: FeedbackMessage): string {
  return `${repoUrl}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
}
