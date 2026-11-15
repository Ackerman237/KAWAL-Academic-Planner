export type SupportedLanguage = 'id' | 'en';

export interface LanguageOption {
  code: SupportedLanguage;
  name: string;
  nativeName: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'id',
    name: 'Indonesian',
    nativeName: 'Bahasa Indonesia',
  },
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
  },
];

export const DEFAULT_LANGUAGE: SupportedLanguage = 'id';
