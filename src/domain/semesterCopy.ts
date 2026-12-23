import type { Course, Event } from './types.ts';
import { currentEvents } from './scheduleEdit.ts';

export interface CopySemesterParams {
  sourceCourses: Course[];
  sourceEvents: Event[];
  targetSemesterId: string;
  targetStartDate: string;
  targetEndDate: string;
  now?: number;
}

export interface ClonedSemesterData {
  courses: Course[];
  events: Event[];
  courseIdMap: Record<string, string>;
}

export function copySemesterPlan(params: CopySemesterParams): ClonedSemesterData {
  const {
    sourceCourses,
    sourceEvents,
    targetSemesterId,
    targetStartDate,
    targetEndDate,
    now = Date.now(),
  } = params;

  const runSuffix = now.toString(36);

  const courseIdMap: Record<string, string> = {};
  const clonedCourses: Course[] = [];

  for (const src of sourceCourses) {
    if (src.deletedAt) continue;

    const base = src.code
      ? src.code.toLowerCase().replace(/[^a-z0-9]/g, '')
      : src.id.replace(/^c-/, '');
    const newCourseId = `c-${targetSemesterId}-${base}-${runSuffix}${clonedCourses.length}`;
    courseIdMap[src.id] = newCourseId;

    clonedCourses.push({
      ...src,
      id: newCourseId,
      semesterId: targetSemesterId,
      createdAt: now,
      updatedAt: now,
      deletedAt: undefined,
    });
  }

  const clonedEvents: Event[] = [];
  for (const ev of currentEvents(sourceEvents)) {
    if (ev.repeat !== 'WEEKLY') continue;

    const mappedCourseId = ev.courseId ? courseIdMap[ev.courseId] : undefined;
    // Salinan adalah jadwal baru, jadi penanda versi "@" tidak ikut.
    const newEventId = `ev-${targetSemesterId}-${ev.id.replace(/^ev-/, '').replace('@', '-')}-${runSuffix}`;

    clonedEvents.push({
      ...ev,
      id: newEventId,
      semesterId: targetSemesterId,
      courseId: mappedCourseId,
      validFrom: targetStartDate,
      validUntil: targetEndDate,
      createdAt: now,
      updatedAt: now,
      deletedAt: undefined,
    });
  }

  return {
    courses: clonedCourses,
    events: clonedEvents,
    courseIdMap,
  };
}
