import type { Course, Event, EventException, Task, Occurrence } from '../../domain/types.ts';
import { expandOccurrences } from '../../domain/occurrences.ts';
import { urgencyScore } from '../../domain/urgency.ts';
import { createCourseMap, filterActiveCourses } from './coursesRepo.ts';
import { filterActiveTasks, filterOverdueTasks } from './tasksRepo.ts';
import { eachDate, mondayOf } from '../../domain/time.ts';

export interface HomeOccurrence extends Occurrence {
  title: string;
  courseName?: string;
  courseColorKey?: string;
  isOngoing?: boolean;
}

export interface HomeTaskItem extends Task {
  urgency: number;
  courseName?: string;
  courseColorKey?: string;
}

export interface HomeViewData {
  todayOccurrences: HomeOccurrence[];
  overdueTasks: Task[];
  nearestTasks: HomeTaskItem[];
  weekDots: Record<string, number>; // 'YYYY-MM-DD' -> jumlah aktivitas (dots)
}

/**
 * Bulk Orchestrator untuk Layar Home.
 * Menggabungkan seluruh data yang dibutuhkan layar Home secara paralel di memori
 * tanpa N+1 query loop.
 *
 * @param allCourses Daftar mata kuliah di database
 * @param allEvents Daftar jadwal di database
 * @param allExceptions Daftar pengecualian jadwal di database
 * @param allTasks Daftar tugas di database
 * @param semesterId ID semester aktif
 * @param todayStr Tanggal hari ini ('YYYY-MM-DD')
 * @param nowTime Epoch ms saat ini
 * @param currentMinutesInDay Menit dalam hari saat ini (0 - 1439)
 */
export function buildHomeViewData(params: {
  allCourses: Course[];
  allEvents: Event[];
  allExceptions: EventException[];
  allTasks: Task[];
  semesterId: string;
  todayStr: string;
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
    nowTime,
    currentMinutesInDay,
  } = params;

  // 1. O(1) Map Pencarian Mata Kuliah
  const activeCourses = filterActiveCourses(allCourses, semesterId);
  const courseMap = createCourseMap(activeCourses);

  // 2. Ekspansi Jadwal Hari Ini
  const todayRawOccurrences = expandOccurrences(allEvents, allExceptions, todayStr, todayStr);
  const eventMap = new Map<string, Event>();
  for (const e of allEvents) {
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
      courseName: course?.name,
      courseColorKey: course?.colorKey ?? 'periwinkle',
      isOngoing,
    };
  });

  // 3. Tugas Terlambat (Banner Coral)
  const activeTasks = filterActiveTasks(allTasks, semesterId);
  const overdueTasks = filterOverdueTasks(allTasks, semesterId, nowTime);

  // 4. Tenggat Terdekat (Diurutkan berdasarkan skor urgensi kontinu)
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
    .slice(0, 5); // Ambil 5 teratas

  // 5. Ringkasan 7 Hari (Senin s/d Minggu untuk dots indicator)
  const startOfWeek = mondayOf(todayStr);
  const weekDays = eachDate(startOfWeek, todayStr); // atau 7 hari penuh
  // Buat 7 hari penuh dari Senin
  const endOfWeekDate = new Date(Date.parse(startOfWeek + 'T00:00:00Z') + 6 * 86_400_000)
    .toISOString()
    .split('T')[0]!;
  const fullWeekDays = eachDate(startOfWeek, endOfWeekDate);

  const weekOccurrences = expandOccurrences(allEvents, allExceptions, startOfWeek, endOfWeekDate);
  const weekDots: Record<string, number> = {};

  for (const day of fullWeekDays) {
    weekDots[day] = 0;
  }

  for (const occ of weekOccurrences) {
    if (weekDots[occ.date] !== undefined) {
      weekDots[occ.date] = (weekDots[occ.date] ?? 0) + 1;
    }
  }

  return {
    todayOccurrences,
    overdueTasks,
    nearestTasks,
    weekDots,
  };
}
