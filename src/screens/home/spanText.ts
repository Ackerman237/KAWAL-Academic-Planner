import type { TFunction } from 'i18next';
import { splitSpan } from '../../domain/homeSummary.ts';

/** "2 hari", "3 jam 20 menit"; versi `short` berhenti di jam. */
export function spanText(t: TFunction, ms: number, short: boolean): string {
  const span = splitSpan(ms);
  if (span.unit === 'days') return t('home.spanDays', { count: span.days });
  if (span.unit === 'minutes') return t('home.spanMinutes', { count: span.minutes });
  const hours = t('home.spanHours', { count: span.hours });
  return short || span.minutes === 0 ? hours : `${hours} ${t('home.spanMinutes', { count: span.minutes })}`;
}
