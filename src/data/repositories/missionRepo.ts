import { buildMission } from '../../domain/mission.ts';
import { getEventsFromDb } from './calendarRepo.ts';
import { getCoursesFromDb } from './coursesRepo.ts';
import { getSemestersFromDb } from './semestersRepo.ts';
import { getTasksFromDb } from './tasksRepo.ts';

/** Kemajuan Misi pertama dari semua semester, supaya semester baru tidak mengulangnya. */
export function getMission(): ReturnType<typeof buildMission> {
  const semesters = getSemestersFromDb();
  return buildMission({
    course: semesters.some((s) => getCoursesFromDb(s.id).length > 0),
    schedule: semesters.some((s) =>
      getEventsFromDb(s.id).some((e) => !e.deletedAt && (e.kind === 'LECTURE' || e.kind === 'PRACTICUM'))
    ),
    task: semesters.some((s) => getTasksFromDb(s.id).some((task) => !task.deletedAt)),
  });
}
