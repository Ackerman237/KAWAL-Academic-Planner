import type { Course } from './types.ts';

/**
 * Mata kuliah terpilih di form. Tidak pernah menebak di antara beberapa pilihan, supaya isian tidak
 * masuk ke mata kuliah yang salah; bila hanya ada satu, itulah jawabannya.
 */
export function pickedCourse<T extends Pick<Course, 'id'>>(courses: readonly T[], courseId?: string): T | undefined {
  if (courseId) return courses.find((course) => course.id === courseId);
  return courses.length === 1 ? courses[0] : undefined;
}
