import type { Course, Event, EventException, EventKind, Occurrence } from '../../domain/types.ts';
import { expandOccurrences } from '../../domain/occurrences.ts';
import { overlaps } from '../../domain/conflicts.ts';
import { eachDate, isoWeekday, mondayOf } from '../../domain/time.ts';
import { createCourseMap } from './coursesRepo.ts';

export interface CalendarOccurrence extends Occurrence {
  id: string;
  title: string;
  kind: EventKind;
  courseCode?: string;
  courseName?: string;
  courseColorKey?: string;
  lecturer?: string;
  isConflicted?: boolean;
  conflictDetails?: string;
  exceptionNote?: string;
}

export interface ConflictPair {
  occA: CalendarOccurrence;
  occB: CalendarOccurrence;
  overlapMinutes: number;
  timeRangeFormatted: string;
}

export interface DayStripItem {
  isoDate: string;
  dayName: string; // 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'
  dayNumber: string; // '16', '17', dst.
  dotCount: number;
  hasConflict: boolean;
}

export interface CalendarViewData {
  selectedDate: string;
  monthTitle: string; // 'November 2026'
  weekDays: DayStripItem[];
  dayOccurrences: CalendarOccurrence[];
  conflicts: ConflictPair[];
  conflictSummary: string | null;
  kindCounts: Record<EventKind | 'ALL', number>;
}

const INDONESIAN_DAY_NAMES: Record<number, string> = {
  1: 'Sen',
  2: 'Sel',
  3: 'Rab',
  4: 'Kam',
  5: 'Jum',
  6: 'Sab',
  7: 'Min',
};

const INDONESIAN_MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

/**
 * Format menit ke string jam HH:MM
 */
export function formatMinutesToTime(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

/**
 * Format string YYYY-MM-DD ke 'Bulan YYYY'
 */
export function formatMonthYear(isoDate: string): string {
  const parts = isoDate.split('-');
  const year = parts[0];
  const monthIdx = parseInt(parts[1] ?? '1', 10) - 1;
  const monthName = INDONESIAN_MONTH_NAMES[monthIdx] ?? '';
  return `${monthName} ${year}`;
}

/**
 * Mendeteksi jadwal bentrok pada daftar occurrence harian.
 */
export function detectDayConflicts(occurrences: CalendarOccurrence[]): {
  conflicts: ConflictPair[];
  conflictedIds: Set<string>;
  summary: string | null;
} {
  const activeOccs = occurrences.filter((o) => !o.isCancelled);
  const conflicts: ConflictPair[] = [];
  const conflictedIds = new Set<string>();

  for (let i = 0; i < activeOccs.length; i++) {
    const a = activeOccs[i]!;
    for (let j = i + 1; j < activeOccs.length; j++) {
      const b = activeOccs[j]!;
      if (overlaps(a, b)) {
        conflictedIds.add(a.id);
        conflictedIds.add(b.id);

        const overlapStart = Math.max(a.startMin, b.startMin);
        const overlapEnd = Math.min(a.endMin, b.endMin);
        const overlapMinutes = overlapEnd - overlapStart;

        const timeRangeFormatted = `Pukul ${formatMinutesToTime(overlapStart)} - ${formatMinutesToTime(overlapEnd)} WIB`;

        conflicts.push({
          occA: a,
          occB: b,
          overlapMinutes,
          timeRangeFormatted,
        });
      }
    }
  }

  let summary: string | null = null;
  if (conflicts.length > 0) {
    const primary = conflicts[0]!;
    summary = `${primary.timeRangeFormatted} (Tumpang tindih ${primary.overlapMinutes} menit)`;
  }

  return { conflicts, conflictedIds, summary };
}

/**
 * Bulk Orchestrator untuk Layar Kalender.
 * Menghitung week strip, occurrence harian, filter kategori, dan status bentrok dalam memori.
 */
export function buildCalendarViewData(params: {
  allEvents: Event[];
  allExceptions: EventException[];
  allCourses: Course[];
  selectedDate: string;
  filterKind?: EventKind | 'ALL';
}): CalendarViewData {
  const {
    allEvents,
    allExceptions,
    allCourses,
    selectedDate,
    filterKind = 'ALL',
  } = params;

  const courseMap = createCourseMap(allCourses);
  const eventMap = new Map<string, Event>();
  for (const e of allEvents) {
    eventMap.set(e.id, e);
  }

  // 1. Dapatkan 7 hari dalam minggu (Senin - Minggu)
  const mondayStr = mondayOf(selectedDate);
  const sundayDate = new Date(Date.parse(mondayStr + 'T00:00:00Z') + 6 * 86_400_000);
  const sundayStr = sundayDate.toISOString().split('T')[0]!;
  const weekIsoDates = eachDate(mondayStr, sundayStr);

  // 2. Ekspansi seminggu untuk indikator titik & deteksi bentrok pada strip
  const weekRawOccs = expandOccurrences(allEvents, allExceptions, mondayStr, sundayStr, {
    includeCancelled: true,
  });

  // Pengecualian map untuk catatan
  const exceptionMap = new Map<string, EventException>();
  for (const ex of allExceptions) {
    exceptionMap.set(`${ex.eventId}|${ex.date}`, ex);
  }

  const occurrencesByDate = new Map<string, CalendarOccurrence[]>();
  for (const d of weekIsoDates) {
    occurrencesByDate.set(d, []);
  }

  for (const occ of weekRawOccs) {
    const parent = eventMap.get(occ.eventId);
    const course = parent?.courseId ? courseMap.get(parent.courseId) : undefined;
    const ex = exceptionMap.get(`${occ.eventId}|${occ.date}`);

    const item: CalendarOccurrence = {
      ...occ,
      id: `${occ.eventId}_${occ.date}_${occ.startMin}`,
      title: parent?.title ?? '',
      kind: parent?.kind ?? 'LECTURE',
      courseCode: course?.code,
      courseName: course?.name,
      courseColorKey: course?.colorKey ?? 'periwinkle',
      lecturer: course?.lecturer,
      exceptionNote: ex?.note,
    };

    const list = occurrencesByDate.get(occ.date);
    if (list) {
      list.push(item);
    }
  }

  // 3. Bangun day strip item
  const weekDays: DayStripItem[] = weekIsoDates.map((d) => {
    const dayOccs = occurrencesByDate.get(d) ?? [];
    const weekdayNum = isoWeekday(d);
    const dayNumber = d.split('-')[2] ?? '';
    const dayName = INDONESIAN_DAY_NAMES[weekdayNum] ?? '';

    // Cek bentrok pada hari tersebut
    const { conflicts } = detectDayConflicts(dayOccs);

    return {
      isoDate: d,
      dayName,
      dayNumber: String(parseInt(dayNumber, 10)),
      dotCount: Math.min(dayOccs.length, 3),
      hasConflict: conflicts.length > 0,
    };
  });

  // 4. Occurrence hari yang dipilih (selectedDate)
  const selectedRawOccs = occurrencesByDate.get(selectedDate) ?? [];
  const { conflicts, conflictedIds, summary } = detectDayConflicts(selectedRawOccs);

  // Hitung jumlah per kategori (untuk label chip filter)
  const kindCounts: Record<EventKind | 'ALL', number> = {
    ALL: selectedRawOccs.length,
    LECTURE: 0,
    PRACTICUM: 0,
    EXAM: 0,
    PERSONAL: 0,
  };

  for (const o of selectedRawOccs) {
    kindCounts[o.kind] = (kindCounts[o.kind] ?? 0) + 1;
  }

  // Beri flag isConflicted & conflictDetails
  const enrichedDayOccs: CalendarOccurrence[] = selectedRawOccs
    .map((o) => {
      const isConflicted = conflictedIds.has(o.id);
      let conflictDetails: string | undefined;

      if (isConflicted) {
        const pair = conflicts.find((c) => c.occA.id === o.id || c.occB.id === o.id);
        if (pair) {
          const other = pair.occA.id === o.id ? pair.occB : pair.occA;
          conflictDetails = `Tumpang tindih ${pair.overlapMinutes} menit dengan ${other.title}. Hubungi dosen/komti.`;
        }
      }

      return {
        ...o,
        isConflicted,
        conflictDetails,
      };
    })
    .sort((a, b) => a.startMin - b.startMin);

  // Terapkan filterKind
  const dayOccurrences =
    filterKind === 'ALL'
      ? enrichedDayOccs
      : enrichedDayOccs.filter((o) => o.kind === filterKind);

  return {
    selectedDate,
    monthTitle: formatMonthYear(selectedDate),
    weekDays,
    dayOccurrences,
    conflicts,
    conflictSummary: summary,
    kindCounts,
  };
}
