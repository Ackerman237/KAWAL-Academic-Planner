/** Urutan warna mata kuliah; sumber tunggal untuk pemilih warna dan pemilihan otomatis. */
export const COURSE_COLOR_KEYS = ['periwinkle', 'lilac', 'pink', 'sky', 'peach', 'stone'] as const;

export type CourseColorKey = (typeof COURSE_COLOR_KEYS)[number];

/**
 * Warna otomatis untuk mata kuliah baru: warna yang paling jarang dipakai di semester ini.
 * Bila seri, ambil yang paling dekat setelah warna mata kuliah terakhir (urutan siklik),
 * sehingga mata kuliah berurutan selalu berganti warna.
 * `existingColorKeys` diurutkan dari yang terlama ke terbaru.
 */
export function pickNextCourseColor(existingColorKeys: readonly (string | undefined | null)[]): CourseColorKey {
  const counts = new Map<CourseColorKey, number>(COURSE_COLOR_KEYS.map((k) => [k, 0]));
  for (const key of existingColorKeys) {
    if (key && counts.has(key as CourseColorKey)) {
      counts.set(key as CourseColorKey, (counts.get(key as CourseColorKey) ?? 0) + 1);
    }
  }

  const last = existingColorKeys.length > 0 ? existingColorKeys[existingColorKeys.length - 1] : null;
  const lastIndex = COURSE_COLOR_KEYS.findIndex((k) => k === last);
  const total = COURSE_COLOR_KEYS.length;

  let best: CourseColorKey = 'periwinkle';
  let bestCount = Infinity;
  for (let step = 1; step <= total; step++) {
    const key = COURSE_COLOR_KEYS[(lastIndex + step + total) % total] ?? 'periwinkle';
    const count = counts.get(key) ?? 0;
    if (count < bestCount) {
      best = key;
      bestCount = count;
    }
  }
  return best;
}
