import type { Course, Event, Task } from './types.ts';
import { currentEvents } from './scheduleEdit.ts';

export interface SearchSource {
  courses: Course[];
  events: Event[];
  tasks: Task[];
}

export interface SearchResults {
  tasks: Task[];
  courses: Course[];
  /** Kuliah dan praktikum. */
  schedule: Event[];
  exams: Event[];
  personal: Event[];
}

const EMPTY: SearchResults = { tasks: [], courses: [], schedule: [], exams: [], personal: [] };

/** Mencari di judul, catatan, nama/kode mata kuliah, dosen, dan ruangan. */
export function searchAcademic(query: string, source: SearchSource): SearchResults {
  const needle = query.trim().toLowerCase();
  if (!needle) return EMPTY;
  const has = (...values: (string | undefined)[]) =>
    values.some((value) => value?.toLowerCase().includes(needle));
  const courseName = new Map(source.courses.map((course) => [course.id, course.name]));
  const nameOf = (id?: string) => (id ? courseName.get(id) : undefined);

  const events = currentEvents(source.events).filter((event) =>
    has(event.title, event.room, nameOf(event.courseId))
  );
  return {
    tasks: source.tasks
      .filter((task) => !task.deletedAt && has(task.title, task.notes, nameOf(task.courseId)))
      .sort((a, b) => a.dueAt - b.dueAt),
    courses: source.courses.filter(
      (course) => !course.deletedAt && has(course.name, course.code, course.lecturer)
    ),
    schedule: events.filter((event) => event.kind === 'LECTURE' || event.kind === 'PRACTICUM'),
    exams: events.filter((event) => event.kind === 'EXAM'),
    personal: events.filter((event) => event.kind === 'PERSONAL'),
  };
}

export function hasSearchResults(results: SearchResults): boolean {
  return Object.values(results).some((group) => group.length > 0);
}

export function activeTasksOfCourse(tasks: Task[], courseId: string): number {
  return tasks.filter((task) => task.courseId === courseId && task.status !== 'DONE' && !task.deletedAt).length;
}

/** Ujian mata kuliah itu yang paling dekat, mulai hari ini (`date` berformat YYYY-MM-DD). */
export function nextExamOfCourse(events: Event[], courseId: string, today: string): Event | undefined {
  return events
    .filter((event) => event.kind === 'EXAM' && event.courseId === courseId && !event.deletedAt && (event.date ?? '') >= today)
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))[0];
}
