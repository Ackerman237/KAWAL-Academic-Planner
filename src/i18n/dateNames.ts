import i18n, { resources } from './index.ts';

type Lang = keyof typeof resources;

function dates() {
  const lang: Lang = i18n.language === 'en' ? 'en' : 'id';
  return resources[lang].translation.dates;
}

/** Nama hari lengkap, indeks 0 = Minggu (Date.getDay()). */
export const daysFull = (): readonly string[] => dates().daysFull;
/** Nama hari singkat, indeks 0 = Senin (isoWeekday - 1). */
export const daysShort = (): readonly string[] => dates().daysShort;
export const monthsFull = (): readonly string[] => dates().monthsFull;
export const monthsAbbr = (): readonly string[] => dates().monthsAbbr;