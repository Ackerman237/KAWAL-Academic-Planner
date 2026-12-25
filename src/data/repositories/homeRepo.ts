import { daysFull, daysShort, monthsFull, monthsAbbr } from '../../i18n/dateNames.ts';
import type { Course, Event, EventException, Task, Occurrence } from '../../domain/types.ts';
import { expandOccurrences } from '../../domain/occurrences.ts';
import { urgencyScore } from '../../domain/urgency.ts';
import { createCourseMap, filterActiveCourses } from './coursesRepo.ts';
import { filterActiveTasks, filterOverdueTasks } from './tasksRepo.ts';
import { eachDate, mondayOf, isoWeekday, buildMonthGridMatrix, type MonthGridCell } from '../../domain/time.ts';
import type { DayIndicators } from './calendarRepo.ts';

export interface HomeOccurrence extends Occurrence {
  title: string;
  courseName?: string;
  courseColorKey?: string;
  courseId?: string;
  isOngoing?: boolean;
}

export interface HomeTaskItem extends Task {
  urgency: number;
  courseName?: string;
  courseColorKey?: string;
}

export interface HomeViewData {
  todayOccurrences: HomeOccurrence[];
  selectedDateOccurrences: HomeOccurrence[];
  overdueTasks: Task[];
  nearestTasks: HomeTaskItem[];
  weekDots: Record<string, number>;
  monthDots: Record<string, number>;
  monthDays: string[];
  monthMatrix: MonthGridCell[];
  monthIndicators: Record<string, DayIndicators>;
  currentMonthName: string;
}

export function buildHomeViewData(params: {
  allCourses: Course[];
  allEvents: Event[];
  allExceptions: EventException[];
  allTasks: Task[];
  semesterId: string;
  todayStr: string;
  selectedDateStr?: string;
  nowTime: number;
  currentMinutesInDay: number;
}): HomeViewData {
  const {
    allCourses,
    allEvents,
    allExceptions,
    allTasks,
    semesterId,
    todayStr,
    selectedDateStr,
    nowTime,
    currentMinutesInDay,
  } = params;

  const activeCourses = filterActiveCourses(allCourses, semesterId);
  const courseMap = createCourseMap(activeCourses);
  const activeEvents = allEvents.filter((e) => e.semesterId === semesterId && !e.deletedAt);

  const todayRawOccurrences = expandOccurrences(activeEvents, allExceptions, todayStr, todayStr);
  const eventMap = new Map<string, Event>();
  for (const e of activeEvents) {
    eventMap.set(e.id, e);
  }

  const todayOccurrences: HomeOccurrence[] = todayRawOccurrences.map((occ) => {
    const parentEvent = eventMap.get(occ.eventId);
    const course = parentEvent?.courseId ? courseMap.get(parentEvent.courseId) : undefined;
    const isOngoing =
      currentMinutesInDay >= occ.startMin && currentMinutesInDay < occ.endMin;

    return {
      ...occ,
      title: parentEvent?.title ?? '',
      courseId: parentEvent?.courseId ?? undefined,
      courseName: course?.name,
      courseColorKey: course?.colorKey ?? 'periwinkle',
      isOngoing,
    };
  });

  const targetDateStr = selectedDateStr ?? todayStr;
  const targetRawOccurrences =
    targetDateStr === todayStr
      ? todayRawOccurrences
      : expandOccurrences(activeEvents, allExceptions, targetDateStr, targetDateStr);

  const selectedDateOccurrences: HomeOccurrence[] = targetRawOccurrences.map((occ) => {
    const parentEvent = eventMap.get(occ.eventId);
    const course = parentEvent?.courseId ? courseMap.get(parentEvent.courseId) : undefined;
    const isOngoing =
      targetDateStr === todayStr &&
      currentMinutesInDay >= occ.startMin &&
      currentMinutesInDay < occ.endMin;

    return {
      ...occ,
      title: parentEvent?.title ?? '',
      courseId: parentEvent?.courseId ?? undefined,
      courseName: course?.name,
      courseColorKey: course?.colorKey ?? 'periwinkle',
      isOngoing,
    };
  });

  const activeTasks = filterActiveTasks(allTasks, semesterId);
  const overdueTasks = filterOverdueTasks(allTasks, semesterId, nowTime);

  const nearestTasks: HomeTaskItem[] = activeTasks
    .map((task) => {
      const course = task.courseId ? courseMap.get(task.courseId) : undefined;
      return {
        ...task,
        urgency: urgencyScore(task, nowTime),
        courseName: course?.name,
        courseColorKey: course?.colorKey,
      };
    })
    .sort((a, b) => b.urgency - a.urgency)
    .slice(0, 5);

  const startOfWeek = mondayOf(todayStr);
  const endOfWeekDate = new Date(Date.parse(startOfWeek + 'T00:00:00Z') + 6 * 86_400_000)
    .toISOString()
    .split('T')[0]!;
  const fullWeekDays = eachDate(startOfWeek, endOfWeekDate);

  const weekOccurrences = expandOccurrences(activeEvents, allExceptions, startOfWeek, endOfWeekDate);
  const weekDots: Record<string, number> = {};

  for (const day of fullWeekDays) {
    weekDots[day] = 0;
  }

  for (const occ of weekOccurrences) {
    if (weekDots[occ.date] !== undefined) {
      weekDots[occ.date] = (weekDots[occ.date] ?? 0) + 1;
    }
  }

  const dObj = new Date(`${todayStr}T00:00:00Z`);
  const year = dObj.getUTCFullYear();
  const monthIdx = dObj.getUTCMonth();
  const firstDayOfMonth = `${year}-${String(monthIdx + 1).padStart(2, '0')}-01`;
  const lastDayDate = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();
  const lastDayOfMonth = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(lastDayDate).padStart(2, '0')}`;
  const monthDays = eachDate(firstDayOfMonth, lastDayOfMonth);
  const monthMatrix = buildMonthGridMatrix(todayStr);
  const matrixStart = monthMatrix[0]?.date ?? firstDayOfMonth;
  const matrixEnd = monthMatrix[monthMatrix.length - 1]?.date ?? lastDayOfMonth;

  const monthOccurrences = expandOccurrences(activeEvents, allExceptions, matrixStart, matrixEnd);
  const monthDots: Record<string, number> = {};
  for (const day of monthDays) {
    monthDots[day] = 0;
  }

  const monthIndicators: Record<string, DayIndicators> = {};
  for (const cell of monthMatrix) {
    monthIndicators[cell.date] = {
      count: 0,
      hasLecture: false,
      hasPracticum: false,
      hasExam: false,
    };
  }

  const activeEventMap = new Map<string, Event>(activeEvents.map((e) => [e.id, e]));

  for (const occ of monthOccurrences) {
    const cur = monthIndicators[occ.date];
    if (cur) {
      cur.count += 1;
      const evt = activeEventMap.get(occ.eventId);
      if (evt) {
        if (evt.kind === 'LECTURE') {
          const cat = evt.category?.toUpperCase();
          if (cat === 'PRAKTIKUM' || evt.title.toLowerCase().includes('praktikum')) {
            cur.hasPracticum = true;
          } else {
            cur.hasLecture = true;
          }
        } else if (evt.kind === 'EXAM') {
          cur.hasExam = true;
        }
      }
    }
    if (monthDots[occ.date] !== undefined) {
      monthDots[occ.date] = (monthDots[occ.date] ?? 0) + 1;
    }
  }

  for (const task of activeTasks) {
    const taskDate = new Date(task.dueAt).toISOString().split('T')[0];
    if (taskDate) {
      const cur = monthIndicators[taskDate];
      if (cur) cur.count += 1;
      if (monthDots[taskDate] !== undefined) {
        monthDots[taskDate] = (monthDots[taskDate] ?? 0) + 1;
      }
    }
  }

  const currentMonthName = `${monthsFull()[monthIdx] ?? ''} ${year}`;

  return {
    todayOccurrences,
    selectedDateOccurrences,
    overdueTasks,
    nearestTasks,
    weekDots,
    monthDots,
    monthDays,
    monthMatrix,
    monthIndicators,
    currentMonthName,
  };
}

export function formatHomeDateHeader(now: number): string {
  const d = new Date(now);
  return `${daysFull()[d.getDay()] ?? ''}, ${d.getDate()} ${monthsFull()[d.getMonth()] ?? ''}`;
}

export function formatWeekDayLabel(dateStr: string): string {
  return daysShort()[isoWeekday(dateStr) - 1] ?? '';
}

export function formatWeekRange(startStr: string, endStr: string): string {
  const s = new Date(`${startStr}T00:00:00Z`);
  const e = new Date(`${endStr}T00:00:00Z`);
  return `${s.getUTCDate()} - ${e.getUTCDate()} ${monthsAbbr()[e.getUTCMonth()] ?? ''} ${e.getUTCFullYear()}`;
}
