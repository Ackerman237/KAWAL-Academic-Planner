import i18n from '../../i18n/index.ts';
import { daysShort, monthsFull } from '../../i18n/dateNames.ts';
import type { Course, Event, EventCategory, EventException, EventKind, Occurrence } from '../../domain/types.ts';
import { expandOccurrences } from '../../domain/occurrences.ts';
import { overlaps } from '../../domain/conflicts.ts';
import { seriesRootId } from '../../domain/scheduleEdit.ts';
import { eachDate, isoWeekday, mondayOf, formatMinutesToTime, buildMonthGridMatrix, getLocalTimezoneLabel, type MonthGridCell } from '../../domain/time.ts';
import { createCourseMap } from './coursesRepo.ts';
import { getActiveSemesterIdFromDb } from './semestersRepo.ts';
import { getDb } from '../db/client.ts';
import { MOCK_EVENTS, MOCK_EXCEPTIONS } from '../mockData.ts';

export function getEventsFromDb(semesterId?: string): Event[] {
  const targetSemesterId = semesterId ?? getActiveSemesterIdFromDb();
  const db = getDb();
  if (!db) {
    return targetSemesterId ? MOCK_EVENTS.filter((e) => e.semesterId === targetSemesterId) : MOCK_EVENTS;
  }

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    const rows = expoDb.getAllSync(
      `SELECT * FROM events WHERE semester_id = ? AND deleted_at IS NULL;`,
      [targetSemesterId]
    ) as any[];

    if (!rows || rows.length === 0) return [];

    return rows.map((r: any) => ({
      id: r.id,
      semesterId: r.semester_id,
      courseId: r.course_id ?? undefined,
      kind: r.kind,
      category: r.category ?? undefined,
      title: r.title,
      room: r.room ?? undefined,
      notes: r.notes ?? undefined,
      repeat: r.repeat,
      weekday: r.weekday ?? undefined,
      intervalWeeks: r.interval_weeks,
      date: r.date ?? undefined,
      validFrom: r.valid_from ?? undefined,
      validUntil: r.valid_until ?? undefined,
      startMin: r.start_min,
      endMin: r.end_min,
      deletedAt: r.deleted_at ?? undefined,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  } catch (err) {
    console.error('Failed to load events from SQLite:', err);
    return [];
  }
}

export function getExceptionsFromDb(): EventException[] {
  const db = getDb();
  if (!db) return MOCK_EXCEPTIONS;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    const rows = expoDb.getAllSync(
      `SELECT * FROM event_exceptions;`
    ) as any[];

    if (!rows || rows.length === 0) return [];

    return rows.map((r: any) => ({
      id: r.id,
      eventId: r.event_id,
      date: r.date,
      type: r.type,
      newDate: r.new_date ?? undefined,
      newStartMin: r.new_start_min ?? undefined,
      newEndMin: r.new_end_min ?? undefined,
      newRoom: r.new_room ?? undefined,
      newLink: r.new_link ?? undefined,
      note: r.note ?? undefined,
      createdAt: r.created_at,
    }));
  } catch (err) {
    console.error('Failed to load event exceptions from SQLite:', err);
    return [];
  }
}

export interface CalendarOccurrence extends Occurrence {
  id: string;
  title: string;
  kind: EventKind;
  category?: EventCategory;
  courseId?: string;
  courseCode?: string;
  courseName?: string;
  courseColorKey?: string;
  lecturer?: string;
  notes?: string;
  isConflicted?: boolean;
  conflictDetails?: string;
  exceptionNote?: string;
  exceptionLink?: string;
}

export interface ConflictPair {
  occA: CalendarOccurrence;
  occB: CalendarOccurrence;
  overlapMinutes: number;
  timeRangeFormatted: string;
}

export interface DayStripItem {
  isoDate: string;
  dayName: string;
  dayNumber: string;
  dotCount: number;
  hasConflict: boolean;
}

export interface DayIndicators {
  count: number;
  hasLecture: boolean;
  hasPracticum: boolean;
  hasExam: boolean;
}

export interface CalendarViewData {
  selectedDate: string;
  monthTitle: string;
  weekDays: DayStripItem[];
  dayOccurrences: CalendarOccurrence[];
  conflicts: ConflictPair[];
  conflictSummary: string | null;
  kindCounts: Record<EventKind | 'ALL', number>;
  monthDays: string[];
  monthDots: Record<string, number>;
  monthMatrix: MonthGridCell[];
  monthIndicators: Record<string, DayIndicators>;
}

export { formatMinutesToTime };

export function parseTimeToMinutes(timeStr: string): number {
  const parts = timeStr.split(':');
  const h = parseInt(parts[0] ?? '0', 10);
  const m = parseInt(parts[1] ?? '0', 10);
  return (isNaN(h) ? 0 : h) * 60 + (isNaN(m) ? 0 : m);
}

export function insertEventToDb(event: Event): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    expoDb.runSync(
      `INSERT INTO events (id, semester_id, course_id, kind, category, title, room, notes, repeat, weekday, interval_weeks, date, valid_from, valid_until, start_min, end_min, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        event.id,
        event.semesterId,
        event.courseId ?? null,
        event.kind,
        event.category ?? null,
        event.title,
        event.room ?? null,
        event.notes ?? null,
        event.repeat,
        event.weekday ?? null,
        event.intervalWeeks,
        event.date ?? null,
        event.validFrom ?? null,
        event.validUntil ?? null,
        event.startMin,
        event.endMin,
        event.createdAt,
        event.updatedAt,
      ]
    );
  } catch (err) {
    console.error('Failed to insert event to SQLite:', err);
    throw err;
  }
}

export function updateEventInDb(event: Event): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    expoDb.runSync(
      `UPDATE events SET course_id = ?, kind = ?, category = ?, title = ?, room = ?, notes = ?, repeat = ?, weekday = ?, interval_weeks = ?, date = ?, valid_from = ?, valid_until = ?, start_min = ?, end_min = ?, updated_at = ? WHERE id = ?;`,
      [
        event.courseId ?? null,
        event.kind,
        event.category ?? null,
        event.title,
        event.room ?? null,
        event.notes ?? null,
        event.repeat,
        event.weekday ?? null,
        event.intervalWeeks,
        event.date ?? null,
        event.validFrom ?? null,
        event.validUntil ?? null,
        event.startMin,
        event.endMin,
        event.updatedAt,
        event.id,
      ]
    );
  } catch (err) {
    console.error('Failed to update event in SQLite:', err);
    throw err;
  }
}

/** Hapus seluruh jadwal (semua pertemuan), termasuk versi sebelum diubah. */
export function deleteEventInDb(id: string, now: number = Date.now()): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    const root = seriesRootId(id);
    expoDb.runSync(
      `UPDATE events SET deleted_at = ?, updated_at = ? WHERE id = ? OR substr(id, 1, ?) = ?;`,
      [now, now, root, root.length + 1, `${root}@`]
    );
  } catch (err) {
    console.error('Failed to delete event from SQLite:', err);
    throw err;
  }
}

export function insertEventExceptionToDb(exc: EventException): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    expoDb.runSync(
      `INSERT OR REPLACE INTO event_exceptions (id, event_id, date, type, new_date, new_start_min, new_end_min, new_room, new_link, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        exc.id,
        exc.eventId,
        exc.date,
        exc.type,
        exc.newDate ?? null,
        exc.newStartMin ?? null,
        exc.newEndMin ?? null,
        exc.newRoom ?? null,
        exc.newLink ?? null,
        exc.note ?? null,
        exc.createdAt,
      ]
    );
  } catch (err) {
    console.error('Failed to insert event exception to SQLite:', err);
    throw err;
  }
}

export function deleteEventExceptionToDb(id: string): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    expoDb.runSync(`DELETE FROM event_exceptions WHERE id = ?;`, [id]);
  } catch (err) {
    console.error('Failed to delete event exception from SQLite:', err);
    throw err;
  }
}

export function deleteEventExceptionByEventDateToDb(eventId: string, date: string): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    expoDb.runSync(`DELETE FROM event_exceptions WHERE event_id = ? AND date = ?;`, [eventId, date]);
  } catch (err) {
    console.error('Failed to delete event exception by event & date from SQLite:', err);
    throw err;
  }
}

export function formatMonthYear(isoDate: string): string {
  const parts = isoDate.split('-');
  const year = parts[0];
  const monthIdx = parseInt(parts[1] ?? '1', 10) - 1;
  const monthName = monthsFull()[monthIdx] ?? '';
  return `${monthName} ${year}`;
}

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

        const tzLabel = getLocalTimezoneLabel();
        const timeRangeFormatted = `Pukul ${formatMinutesToTime(overlapStart)} - ${formatMinutesToTime(overlapEnd)}${tzLabel ? ` ${tzLabel}` : ''}`;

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
    summary = i18n.t('calendar.conflictSummary', {
      range: primary.timeRangeFormatted,
      count: primary.overlapMinutes,
    });
  }

  return { conflicts, conflictedIds, summary };
}

export function buildCalendarViewData(params: {
  allEvents: Event[];
  allExceptions: EventException[];
  allCourses: Course[];
  selectedDate: string;
  filterKind?: EventKind | 'CLASS' | 'ALL';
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

  const mondayStr = mondayOf(selectedDate);
  const sundayDate = new Date(Date.parse(mondayStr + 'T00:00:00Z') + 6 * 86_400_000);
  const sundayStr = sundayDate.toISOString().split('T')[0]!;
  const weekIsoDates = eachDate(mondayStr, sundayStr);

  const weekRawOccs = expandOccurrences(allEvents, allExceptions, mondayStr, sundayStr, {
    includeCancelled: true,
  });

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
    // Pertemuan yang dipindah membawa catatan dari tanggal asalnya.
    const ex = exceptionMap.get(`${occ.eventId}|${occ.originalDate ?? occ.date}`);

    const item: CalendarOccurrence = {
      ...occ,
      id: `${occ.eventId}_${occ.originalDate ?? occ.date}_${occ.startMin}`,
      title: parent?.title ?? '',
      kind: parent?.kind ?? 'LECTURE',
      category: parent?.category,
      courseId: parent?.courseId,
      courseCode: course?.code,
      courseName: course?.name,
      courseColorKey: course?.colorKey ?? 'periwinkle',
      lecturer: course?.lecturer,
      exceptionNote: ex?.note,
      exceptionLink: ex?.newLink,
      notes: parent?.notes,
    };

    const list = occurrencesByDate.get(occ.date);
    if (list) {
      list.push(item);
    }
  }

  const weekDays: DayStripItem[] = weekIsoDates.map((d) => {
    const dayOccs = occurrencesByDate.get(d) ?? [];
    const weekdayNum = isoWeekday(d);
    const dayNumber = d.split('-')[2] ?? '';
    const dayName = daysShort()[weekdayNum - 1] ?? '';

    const { conflicts } = detectDayConflicts(dayOccs);

    return {
      isoDate: d,
      dayName,
      dayNumber: String(parseInt(dayNumber, 10)),
      dotCount: Math.min(dayOccs.length, 3),
      hasConflict: conflicts.length > 0,
    };
  });

  const selectedRawOccs = occurrencesByDate.get(selectedDate) ?? [];
  const { conflicts, conflictedIds, summary } = detectDayConflicts(selectedRawOccs);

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

  const enrichedDayOccs: CalendarOccurrence[] = selectedRawOccs
    .map((o) => {
      const isConflicted = conflictedIds.has(o.id);
      let conflictDetails: string | undefined;

      if (isConflicted) {
        const pair = conflicts.find((c) => c.occA.id === o.id || c.occB.id === o.id);
        if (pair) {
          const other = pair.occA.id === o.id ? pair.occB : pair.occA;
          conflictDetails = i18n.t('calendar.conflictDetails', {
            count: pair.overlapMinutes,
            title: other.title,
          });
        }
      }

      return {
        ...o,
        isConflicted,
        conflictDetails,
      };
    })
    .sort((a, b) => a.startMin - b.startMin);

  const dayOccurrences =
    filterKind === 'ALL'
      ? enrichedDayOccs
      : filterKind === 'CLASS'
        ? enrichedDayOccs.filter((o) => o.kind === 'LECTURE' || o.kind === 'PRACTICUM')
        : enrichedDayOccs.filter((o) => o.kind === filterKind);

  const dObj = new Date(`${selectedDate}T00:00:00Z`);
  const year = dObj.getUTCFullYear();
  const monthIdx = dObj.getUTCMonth();
  const firstDayOfMonth = `${year}-${String(monthIdx + 1).padStart(2, '0')}-01`;
  const lastDayDate = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();
  const lastDayOfMonth = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(lastDayDate).padStart(2, '0')}`;
  const monthDays = eachDate(firstDayOfMonth, lastDayOfMonth);
  const monthMatrix = buildMonthGridMatrix(selectedDate);
  const matrixStart = monthMatrix[0]?.date ?? firstDayOfMonth;
  const matrixEnd = monthMatrix[monthMatrix.length - 1]?.date ?? lastDayOfMonth;

  const matrixOccs = expandOccurrences(allEvents, allExceptions, matrixStart, matrixEnd, {
    includeCancelled: false,
  });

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

  for (const occ of matrixOccs) {
    const cur = monthIndicators[occ.date];
    if (cur) {
      cur.count += 1;
      const evt = eventMap.get(occ.eventId);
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

  return {
    selectedDate,
    monthTitle: formatMonthYear(selectedDate),
    weekDays,
    dayOccurrences,
    conflicts,
    conflictSummary: summary,
    kindCounts,
    monthDays,
    monthDots,
    monthMatrix,
    monthIndicators,
  };
}
