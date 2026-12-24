import { daysFull, monthsFull } from '../i18n/dateNames.ts';

const MS_PER_DAY = 86_400_000;

function parseDateUtc(dateStr: string): Date {
  const parts = dateStr.split('-');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatDateUtc(d: Date): string {
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isoWeekday(dateStr: string): number {
  const d = parseDateUtc(dateStr);
  const day = d.getUTCDay();
  return day === 0 ? 7 : day;
}

export function eachDate(from: string, to: string): string[] {
  const out: string[] = [];
  const current = parseDateUtc(from);
  const end = parseDateUtc(to);

  while (current.getTime() <= end.getTime()) {
    out.push(formatDateUtc(current));
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return out;
}

export function mondayOf(dateStr: string): string {
  const d = parseDateUtc(dateStr);
  const weekday = isoWeekday(dateStr);
  d.setUTCDate(d.getUTCDate() - (weekday - 1));
  return formatDateUtc(d);
}

export function localDateStr(ms: number): string {
  const d = new Date(ms);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

export function localTodayStr(now: number): string {
  return localDateStr(now);
}

export function formatDateIndoShort(dateStr: string): string {
  const parts = dateStr.split('-');
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12);
  const monthShort = (monthsFull()[d.getMonth()] ?? '').slice(0, 3);
  return `${daysFull()[d.getDay()]}, ${d.getDate()} ${monthShort}`;
}

/** "Rabu, 7 Januari". */
export function formatDateIndoDay(dateStr: string): string {
  const d = parseDateUtc(dateStr);
  return `${daysFull()[d.getUTCDay()]}, ${d.getUTCDate()} ${monthsFull()[d.getUTCMonth()]}`;
}

export function formatDateIndoMedium(dateStr: string): string {
  const d = parseDateUtc(dateStr);
  const monthShort = (monthsFull()[d.getUTCMonth()] ?? '').slice(0, 3);
  return `${d.getUTCDate()} ${monthShort} ${d.getUTCFullYear()}`;
}
export function weeksSince(mondayRef: string, targetDate: string): number {
  const ref = parseDateUtc(mondayRef);
  const target = parseDateUtc(targetDate);
  const diffDays = Math.floor((target.getTime() - ref.getTime()) / MS_PER_DAY);
  return Math.floor(diffDays / 7);
}

export function clampHour(h: number): number {
  return Number.isFinite(h) ? Math.min(23, Math.max(0, Math.trunc(h))) : 0;
}

export function clampMinute(m: number): number {
  return Number.isFinite(m) ? Math.min(59, Math.max(0, Math.trunc(m))) : 0;
}

export function formatMinutesToTime(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

export interface MonthGridCell {
  date: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isSunday: boolean;
}

export function buildMonthGridMatrix(dateStr: string): MonthGridCell[] {
  const parts = dateStr.split('-');
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;

  const firstDayStr = `${year}-${String(monthIdx + 1).padStart(2, '0')}-01`;
  const firstDayWeekday = isoWeekday(firstDayStr);

  const lastDayDate = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();
  const lastDayStr = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(lastDayDate).padStart(2, '0')}`;
  const lastDayWeekday = isoWeekday(lastDayStr);

  const cells: MonthGridCell[] = [];

  const prevCount = (firstDayWeekday - 1 + 7) % 7;
  if (prevCount > 0) {
    const prevMonthLastDate = new Date(Date.UTC(year, monthIdx, 0)).getUTCDate();
    const prevYear = monthIdx === 0 ? year - 1 : year;
    const prevMonth = monthIdx === 0 ? 12 : monthIdx;
    for (let i = prevCount - 1; i >= 0; i--) {
      const dNum = prevMonthLastDate - i;
      const dStr = `${prevYear}-${String(prevMonth).padStart(2, '0')}-${String(dNum).padStart(2, '0')}`;
      cells.push({
        date: dStr,
        dayNumber: dNum,
        isCurrentMonth: false,
        isSunday: isoWeekday(dStr) === 7,
      });
    }
  }

  for (let d = 1; d <= lastDayDate; d++) {
    const dStr = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({
      date: dStr,
      dayNumber: d,
      isCurrentMonth: true,
      isSunday: isoWeekday(dStr) === 7,
    });
  }

  const nextCount = (7 - (lastDayWeekday % 7)) % 7;
  if (nextCount > 0) {
    const nextYear = monthIdx === 11 ? year + 1 : year;
    const nextMonth = monthIdx === 11 ? 1 : monthIdx + 2;
    for (let d = 1; d <= nextCount; d++) {
      const dStr = `${nextYear}-${String(nextMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        date: dStr,
        dayNumber: d,
        isCurrentMonth: false,
        isSunday: isoWeekday(dStr) === 7,
      });
    }
  }

  return cells;
}

export function getLocalTimezoneLabel(timeZone?: string): string {
  const tz = timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (tz === 'Asia/Jakarta' || tz === 'Asia/Pontianak') return 'WIB';
  if (tz === 'Asia/Makassar' || tz === 'Asia/Ujung_Pandang') return 'WITA';
  if (tz === 'Asia/Jayapura') return 'WIT';
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      timeZoneName: 'short',
    }).formatToParts(new Date());
    return parts.find((p) => p.type === 'timeZoneName')?.value ?? '';
  } catch {
    return '';
  }
}




/** "2 Feb – 20 Jun 2026"; tahun awal ditulis hanya bila beda tahun. */
export function formatDateRangeMedium(startDate: string, endDate: string): string {
  const start = formatDateIndoMedium(startDate);
  const sameYear = startDate.slice(0, 4) === endDate.slice(0, 4);
  return `${sameYear ? start.slice(0, start.lastIndexOf(' ')) : start} – ${formatDateIndoMedium(endDate)}`;
}
