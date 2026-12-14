import type { Semester } from './types.ts';

/**
 * Nomor semester dari nama: "Semester 6 (Genap 2026/2027)" -> 6, "6" -> 6.
 * Sengaja hanya membaca angka tepat setelah kata "semester" (atau angka saja)
 * agar tahun seperti "Semester Antara 2025/2026" tidak terbaca sebagai nomor.
 */
export function parseSemesterNumber(name: string): number | null {
  const match =
    name.match(/\bsemester\s+(\d+)\b/i) ?? name.match(/^\s*(\d+)\s*$/);
  return match ? Number(match[1]) : null;
}

/**
 * Urutan tampil daftar semester: nomor terbesar di atas, semester tanpa nomor
 * (mis. "Semester Antara 2025/2026") di bawah semua yang bernomor. Seri nomor
 * diurutkan dari periode terbaru (startDate), lalu yang terakhir dibuat.
 */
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
