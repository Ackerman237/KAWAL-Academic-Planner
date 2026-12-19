import type { Course } from './types.ts';

/**
 * Label mata kuliah untuk pemilih dan daftar.
 * Kode bersifat opsional: tanpa kode hanya nama yang tampil, tanpa awalan
 * atau tanda hubung menggantung.
 */
export function formatCourseLabel(course: Pick<Course, 'code' | 'name'>, separator = ' - '): string {
  const code = course.code?.trim();
  return code ? `${code}${separator}${course.name}` : course.name;
}
