/** Jam 00:00 sampai sebelum jam ini dilipat di timeline kalender. */
export const EARLY_END_HOUR = 7;

export const DAY_HOURS: readonly number[] = Array.from({ length: 24 }, (_, hour) => hour);

/** Pilihan pengguna menang; tanpa pilihan, dini hari terbuka hanya jika ada isinya. */
export function isEarlyOpen(byHour: ReadonlyMap<number, readonly unknown[]>[], userChoice: boolean | null): boolean {
  if (userChoice !== null) return userChoice;
  return byHour.some((map) =>
    [...map].some(([hour, items]) => hour < EARLY_END_HOUR && items.length > 0)
  );
}

export function visibleHours(earlyOpen: boolean): readonly number[] {
  return earlyOpen ? DAY_HOURS : DAY_HOURS.slice(EARLY_END_HOUR);
}
