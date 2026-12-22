import type { Semester } from './types.ts';

export function parseSemesterNumber(name: string): number | null {
  const match =
    name.match(/\bsemester\s+(\d+)\b/i) ?? name.match(/^\s*(\d+)\s*$/);
  return match ? Number(match[1]) : null;
}

export function sortSemestersByDisplayOrder(
  semesters: readonly Semester[]
): Semester[] {
  return [...semesters].sort((a, b) => {
    const numberA = parseSemesterNumber(a.name);
    const numberB = parseSemesterNumber(b.name);

    if (numberA !== null && numberB !== null && numberA !== numberB) {
      return numberB - numberA;
    }
    if (numberA === null && numberB !== null) return 1;
    if (numberA !== null && numberB === null) return -1;

    return (
      (b.startDate ?? '').localeCompare(a.startDate ?? '') ||
      b.createdAt - a.createdAt
    );
  });
}
