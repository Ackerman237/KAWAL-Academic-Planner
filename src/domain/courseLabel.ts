import type { Course } from './types.ts';

export function formatCourseLabel(course: Pick<Course, 'code' | 'name'>, separator = ' - '): string {
  const code = course.code?.trim();
  return code ? `${code}${separator}${course.name}` : course.name;
}
