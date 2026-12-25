import { MAX_SEMESTER, type Stage } from './profile.ts';

export const TOTAL_STEPS = 8;

export const SCHOOL_STAGES: Stage[] = ['sd', 'smp', 'sma', 'smk'];

const GRADE_RANGE: Record<Stage, [number, number]> = {
  sd: [1, 6],
  smp: [7, 9],
  sma: [10, 12],
  smk: [10, 12],
  college: [1, MAX_SEMESTER],
};

/** Pilihan kelas (pelajar) atau semester (mahasiswa). */
export function gradesFor(stage: Stage): number[] {
  const [from, to] = GRADE_RANGE[stage];
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

export interface OnboardingDraft {
  step: number;
  kind: 'school' | 'college' | null;
  school: Exclude<Stage, 'college'> | null;
  grade: number | null;
  startDate?: string;
  endDate?: string;
}

export const EMPTY_DRAFT: OnboardingDraft = { step: 1, kind: null, school: null, grade: null };

export function draftStage(draft: OnboardingDraft): Stage | null {
  return draft.kind === 'college' ? 'college' : draft.kind === 'school' ? draft.school : null;
}

export function parseDraft(raw: string | undefined): OnboardingDraft {
  if (!raw) return EMPTY_DRAFT;
  try {
    const draft = { ...EMPTY_DRAFT, ...JSON.parse(raw) };
    const step = Number.isInteger(draft.step) ? Math.min(Math.max(draft.step, 1), TOTAL_STEPS) : 1;
    return { ...draft, step };
  } catch {
    return EMPTY_DRAFT;
  }
}

export interface Period {
  startDate: string;
  endDate: string;
}

const iso = (year: number, month: number, day: number) =>
  new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);

function nthMonday(year: number, month: number, nth: number): string {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  return iso(year, month, 1 + ((8 - firstWeekday) % 7) + (nth - 1) * 7);
}

/** Periode pertama yang belum berakhir menurut kalender pendidikan umum. */
export function suggestPeriod(stage: Stage, today: string): Period {
  const year = Number(today.slice(0, 4));
  const periods: Period[] = [];
  for (const y of [year - 1, year, year + 1]) {
    if (stage === 'college') {
      periods.push({ startDate: nthMonday(y, 2, 1), endDate: iso(y, 6, 30) });
      periods.push({ startDate: nthMonday(y, 9, 1), endDate: iso(y + 1, 1, 15) });
    } else {
      periods.push({ startDate: nthMonday(y, 1, 1), endDate: iso(y, 6, 25) });
      periods.push({ startDate: nthMonday(y, 7, 3), endDate: iso(y, 12, 20) });
    }
  }
  return periods.find((period) => period.endDate >= today) as Period;
}
