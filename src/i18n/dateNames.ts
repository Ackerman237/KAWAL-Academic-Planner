import i18n, { resources } from './index.ts';

type Lang = keyof typeof resources;

function dates() {
  const lang: Lang = i18n.language === 'en' ? 'en' : 'id';
  return resources[lang].translation.dates;
}

export const daysFull = (): readonly string[] => dates().daysFull;
export const daysShort = (): readonly string[] => dates().daysShort;
export const monthsFull = (): readonly string[] => dates().monthsFull;
export const monthsAbbr = (): readonly string[] => dates().monthsAbbr;