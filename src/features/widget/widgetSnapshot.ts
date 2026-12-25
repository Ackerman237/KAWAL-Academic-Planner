import i18n from '../../i18n/index.ts';
import { daysFull, daysShort, monthsFull, monthsAbbr } from '../../i18n/dateNames.ts';
import { FRAME_RULES, type FrameId, type FrameStats, type RingId } from '../../domain/avatarFrame.ts';
import { flameLook, type FlameView } from '../../domain/flame.ts';
import { profileInitial, type Profile } from '../../domain/profile.ts';
import type { ThemePreference } from '../../domain/theme.ts';
import { doneThisWeek, nextFrame, widgetClasses, widgetTasks, widgetWeek, type WidgetSource } from '../../domain/widget.ts';
import type { KawalLook } from '../../theme/look.ts';
import { KAWAL_ALARM, KAWAL_PALETTES, KAWAL_SPOT, type KawalColors } from '../../theme/tokens.ts';
import { widgetArt, widgetFrame } from '../../theme/widgetArt.ts';

export interface WidgetInput extends WidgetSource {
  today: string;
  profile: Profile;
  semesterName?: string;
  flame: FlameView;
  frame: FrameId;
  ring: RingId;
  unlocked: readonly FrameId[];
  stats: FrameStats;
  look: KawalLook;
  preference: ThemePreference;
}

const COLORS = [
  'surface', 'surfaceSunken', 'primary', 'primarySoft', 'onPrimary', 'text', 'textMuted', 'accent', 'danger', 'warning', 'info',
] as const satisfies readonly (keyof KawalColors)[];
const pickColors = (colors: KawalColors) => Object.fromEntries(COLORS.map((key) => [key, colors[key]]));

/** Teks berangka: Android mengganti {n}, karena angkanya berubah tanpa membuka app. */
const counted = (key: string) => ({
  one: i18n.t(key, { count: 1, n: '{n}' }),
  other: i18n.t(key, { count: 2, n: '{n}' }),
});

const PLAIN_TEXTS = [
  'next', 'ongoing', 'now', 'today', 'tomorrow', 'until', 'late', 'noClass', 'noClassSub', 'setup', 'setupSub', 'freeDay', 'freeDaySub',
  'nearestTasks', 'allDone', 'allDoneSub', 'undo', 'litToday', 'unlitToday', 'streakStart', 'best',
  'addTask', 'task', 'practicum', 'exam', 'personal', 'nextFrame', 'allFrames', 'allFramesSub', 'openApp', 'markDone',
  'quickHint', 'quickDue', 'quickPick', 'quickNote', 'quickNoteLate', 'quickSave', 'quickMore', 'quickEmpty', 'quickSaved', 'quickReminder',
  'quickCancel', 'quickPrev', 'quickNext',
] as const;
const COUNTED_TEXTS = ['tasks', 'tasksLeft', 'activities', 'streakDays', 'streakPill', 'doneWeek'] as const;

/** Satuan sisa syarat bingkai: "5 hari lagi", "3 tugas lagi". */
const LEFT_UNIT: Partial<Record<keyof FrameStats, 'days' | 'steps' | 'exams' | 'meetings' | 'semesters'>> = {
  streak: 'days', days: 'days', mission: 'steps', exams: 'exams', photos: 'meetings', notes: 'meetings', semesters: 'semesters',
};

function subtitle(profile: Profile, semesterName: string | undefined): string {
  if (profile.semester === null) return semesterName ?? '';
  const context = profile.stage === 'college' ? undefined : 'school';
  return i18n.t('profile.studentSemester', { number: profile.semester, context, stage: profile.stage.toUpperCase() });
}

export function buildWidgetSnapshot(input: WidgetInput) {
  const { profile, flame, look } = input;
  const { light, dark } = KAWAL_PALETTES[look.palette];
  const tone = flameLook(flame.count, flame.level).tone;
  const next = nextFrame(input.stats, profile.stage, input.unlocked);
  const nextStat = next && FRAME_RULES[next.id].stat;
  const tasks = widgetTasks(input);
  const salute = (part: string) =>
    profile.nickname ? i18n.t(`home.saluteName.${part}`, { name: profile.nickname }) : i18n.t(`home.salute.${part}`);

  return {
    mode: input.preference,
    light: pickColors(light),
    dark: pickColors(dark),
    hero: { bg: light.primary, soft: light.primarySoft, spot: KAWAL_SPOT[look.palette], text: KAWAL_ALARM.screen.text },
    texts: Object.fromEntries(PLAIN_TEXTS.map((key) => [key, i18n.t(`widget.${key}`)])),
    counted: Object.fromEntries(COUNTED_TEXTS.map((key) => [key, counted(`widget.${key}`)])),
    /** Jam mulai tiap sapaan, sama dengan `saluteKey`. */
    salutes: [[0, 'late'], [4, 'morning'], [11, 'noon'], [15, 'afternoon'], [18, 'night']].map(([from, part]) => ({
      from,
      text: salute(String(part)),
    })),
    daysFull: daysFull(),
    daysShort: daysShort(),
    monthsFull: monthsFull(),
    monthsAbbr: monthsAbbr(),
    hasCourses: input.courses.length > 0,
    canQuickAdd: input.semesterId !== '',
    classes: widgetClasses(input, input.today),
    tasks: tasks.list,
    taskTotal: tasks.total,
    profile: {
      name: profile.nickname || profile.fullName,
      sub: subtitle(profile, input.semesterName),
      initial: profileInitial(profile),
      photo: profile.photoUri,
      frame: widgetFrame(input.frame, input.ring),
    },
    nextFrame: next && nextStat && {
      name: i18n.t(`frames.name.${next.id}`),
      left: i18n.t(`widget.left.${LEFT_UNIT[nextStat] ?? 'tasks'}`, { count: next.goal - next.current }),
      progress: next.current / next.goal,
      label: i18n.t(`frames.progress.${nextStat}`, { current: next.current, goal: next.goal }),
      frame: widgetFrame(next.id, input.ring),
    },
    flame: {
      day: flame.day,
      count: flame.count,
      best: flame.best,
      lit: flame.lit,
      week: widgetWeek(flame),
    },
    done: { day: input.today, count: doneThisWeek(input.tasks, input.today) },
    art: widgetArt(tone, light.textMuted, dark.textMuted),
  };
}
