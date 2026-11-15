import type { Course } from '../../domain/types.ts';

/**
 * Filter mata kuliah aktif untuk satu semester (belum dihapus), terurut sortOrder ASC.
 */
export function filterActiveCourses(courses: Course[], semesterId: string): Course[] {
  return courses
    .filter((c) => c.semesterId === semesterId && !c.deletedAt)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * Membuat Map pencarian cepat O(1) berdasarkan CourseId.
 * Mencegah loop N+1 saat memetakan relasi ke jadwal atau tugas.
 */
export function createCourseMap(courses: Course[]): Map<string, Course> {
  const map = new Map<string, Course>();
  for (const c of courses) {
    map.set(c.id, c);
  }
  return map;
}
