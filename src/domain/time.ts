/**
 * Utilitas Tanggal Kalender Murni (Pure Calendar Date Utils)
 * Bekerja dalam UTC untuk menghindari pergeseran zona waktu (WIB/WITA/WIT).
 */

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

/**
 * Menghasilkan ISO weekday (1 = Senin, ..., 7 = Minggu).
 */
export function isoWeekday(dateStr: string): number {
  const d = parseDateUtc(dateStr);
  const day = d.getUTCDay(); // 0 = Minggu, 1 = Senin, ...
  return day === 0 ? 7 : day;
}

/**
 * Mengembalikan array tanggal 'YYYY-MM-DD' dari `from` sampai `to` inklusif.
 */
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

/**
 * Mengembalikan tanggal hari Senin pada minggu dari tanggal yang diberikan.
 */
export function mondayOf(dateStr: string): string {
  const d = parseDateUtc(dateStr);
  const weekday = isoWeekday(dateStr);
  d.setUTCDate(d.getUTCDate() - (weekday - 1));
  return formatDateUtc(d);
}

/**
 * Menghasilkan 'YYYY-MM-DD' lokal dari epoch ms.
 */
export function localDateStr(ms: number): string {
  const d = new Date(ms);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

/**
 * Mengembalikan tanggal 'YYYY-MM-DD' menurut zona waktu perangkat (bukan UTC).
 */
export function localTodayStr(now: number): string {
  return localDateStr(now);
}

/**
 * Nama hari & bulan Indonesia (indeks 0 = hari/bulan pertama).
 */
export const DAYS_FULL_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const MONTHS_FULL_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

/**
 * Label tanggal pendek Indonesia dari 'YYYY-MM-DD': "Jumat, 20 Nov".
 */
export function formatDateIndoShort(dateStr: string): string {
  const parts = dateStr.split('-');
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12);
  const monthShort = (MONTHS_FULL_ID[d.getMonth()] ?? '').slice(0, 3);
  return `${DAYS_FULL_ID[d.getDay()]}, ${d.getDate()} ${monthShort}`;
}

/**
 * Menghitung selisih minggu penuh dari Senin referensi ke tanggal target.
 */
export function weeksSince(mondayRef: string, targetDate: string): number {
  const ref = parseDateUtc(mondayRef);
  const target = parseDateUtc(targetDate);
  const diffDays = Math.floor((target.getTime() - ref.getTime()) / MS_PER_DAY);
  return Math.floor(diffDays / 7);
}

/**
 * Memformat menit dalam sehari (0 - 1440) menjadi format jam "HH:MM" (misal 600 -> "10:00").
 */
export function formatMinutesToTime(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

