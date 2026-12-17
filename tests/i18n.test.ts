import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SUPPORTED_LANGUAGES,
  DEFAULT_LANGUAGE,
} from '../src/domain/language.ts';
import {
  getLanguagePreference,
  setLanguagePreference,
} from '../src/data/repositories/languageRepo.ts';
import { resources, changeAppLanguage } from '../src/i18n/index.ts';

test('language: supported languages include id and en with correct native names', () => {
  assert.equal(DEFAULT_LANGUAGE, 'id');
  assert.equal(SUPPORTED_LANGUAGES.length, 2);

  const idOpt = SUPPORTED_LANGUAGES.find((l) => l.code === 'id');
  const enOpt = SUPPORTED_LANGUAGES.find((l) => l.code === 'en');

  assert.ok(idOpt);
  assert.equal(idOpt.nativeName, 'Bahasa Indonesia');
  assert.ok(enOpt);
  assert.equal(enOpt.nativeName, 'English');
});

test('languageRepo: stores and retrieves active language preference', () => {
  setLanguagePreference('en');
  assert.equal(getLanguagePreference(), 'en');

  setLanguagePreference('id');
  assert.equal(getLanguagePreference(), 'id');
});

test('i18n: translation dictionaries contain complete key coverage in id and en', () => {
  const idTrans = resources.id.translation;
  const enTrans = resources.en.translation;

  // Nav keys
  assert.equal(idTrans.nav.tasks, 'Tugas');
  assert.equal(enTrans.nav.tasks, 'Tasks');

  // Settings keys
  assert.equal(idTrans.settings.language, 'Bahasa');
  assert.equal(enTrans.settings.language, 'Language');

  // Actions keys
  assert.equal(idTrans.actions.save, 'Simpan');
  assert.equal(enTrans.actions.save, 'Save');

  // Priority keys
  assert.equal(idTrans.priority.high, 'Tinggi');
  assert.equal(enTrans.priority.high, 'High');
});

test('i18n: changeAppLanguage executes without errors', () => {
  assert.doesNotThrow(() => {
    changeAppLanguage('en');
    changeAppLanguage('id');
  });
});

function flattenKeys(obj: unknown, prefix = ''): string[] {
  if (typeof obj !== 'object' || obj === null) return [prefix];
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
    flattenKeys(v, prefix ? `${prefix}.${k}` : k)
  );
}

test('i18n: id and en have identical keys and interpolation placeholders', () => {
  const idKeys = flattenKeys(resources.id.translation).sort();
  const enKeys = flattenKeys(resources.en.translation).sort();
  // id memakai satu bentuk jamak, jadi kunci _one/_other harus ada di kedua bahasa.
  assert.deepEqual(enKeys, idKeys);

  const get = (o: unknown, path: string) =>
    path.split('.').reduce<unknown>((acc, k) => (acc as Record<string, unknown>)[k], o) as string;
  for (const key of idKeys) {
    const ph = (s: string) => (s.match(/\{\{\w+\}\}/g) ?? []).sort().join(',');
    assert.equal(
      ph(get(resources.en.translation, key)),
      ph(get(resources.id.translation, key)),
      `placeholder mismatch: ${key}`
    );
  }
});

test('settingsLabels: labels follow the active language', async () => {
  const { getThemePreferenceOptions, getDeviceTierLabel } = await import('../src/domain/settingsLabels.ts');
  const i18n = (await import('../src/i18n/index.ts')).default;
  await i18n.changeLanguage('en');
  assert.equal(getThemePreferenceOptions()[2]?.title, 'Follow System');
  assert.equal(getDeviceTierLabel('LOW_END'), 'Battery Saver (Low-End Phone)');
  await i18n.changeLanguage('id');
  assert.equal(getThemePreferenceOptions()[2]?.title, 'Ikuti Sistem');
});

test('dates and countdown follow the active language', async () => {
  const { formatDateIndoShort } = await import('../src/domain/time.ts');
  const { calculateCountdown } = await import('../src/screens/home/homeUtils.ts');
  const i18n = (await import('../src/i18n/index.ts')).default;
  await i18n.changeLanguage('en');
  assert.equal(formatDateIndoShort('2026-11-20'), 'Friday, 20 Nov');
  assert.equal(calculateCountdown(0, 3 * 3_600_000).text, 'Overdue 3 hr 0 min');
  await i18n.changeLanguage('id');
  assert.equal(formatDateIndoShort('2026-11-20'), 'Jumat, 20 Nov');
  assert.equal(calculateCountdown(0, 3 * 3_600_000).text, 'Terlambat 3 jam 0 mnt');
});

test('initI18n refreshes bundles on an initialized instance (Fast Refresh safety)', async () => {
  const i18n = (await import('../src/i18n/index.ts')).default;
  const { initI18n } = await import('../src/i18n/index.ts');
  i18n.removeResourceBundle('id', 'translation');
  assert.equal(i18n.t('tabs.home'), 'tabs.home');
  initI18n();
  assert.equal(i18n.t('tabs.home'), 'Beranda');
});

test('plural forms: singular and plural in English', async () => {
  const i18n = (await import('../src/i18n/index.ts')).default;
  await i18n.changeLanguage('en');
  assert.equal(i18n.t('home.overdueText', { count: 1 }), '1 overdue task');
  assert.equal(i18n.t('home.overdueText', { count: 3 }), '3 overdue tasks');
  await i18n.changeLanguage('id');
  assert.equal(i18n.t('home.overdueText', { count: 1 }), '1 tugas terlambat');
});

test('tasks: due date and overdue text follow the language', async () => {
  const i18n = (await import('../src/i18n/index.ts')).default;
  const { formatTaskDueDate } = await import('../src/data/repositories/tasksRepo.ts');
  const ts = new Date(2026, 10, 20, 9, 5).getTime(); // Fri 20 Nov 2026
  await i18n.changeLanguage('en');
  assert.equal(formatTaskDueDate(ts, true), 'Friday, 20 Nov • 09:05');
  assert.equal(i18n.t('tasks.overdueDays', { count: 1 }), 'Overdue 1 day');
  assert.equal(i18n.t('tasks.overdueDays', { count: 2 }), 'Overdue 2 days');
  await i18n.changeLanguage('id');
  assert.equal(formatTaskDueDate(ts, false), 'Jumat, 20 Nov');
});
test('courses: schedule summary and plurals follow the language', async () => {
  const i18n = (await import('../src/i18n/index.ts')).default;
  await i18n.changeLanguage('en');
  assert.equal(i18n.t('courses.activeTasks', { count: 1 }), '1 active task');
  assert.equal(i18n.t('courses.activeTasks', { count: 2 }), '2 active tasks');
  assert.equal(i18n.t('courses.scheduleUnset'), 'Schedule not set');
  await i18n.changeLanguage('id');
  assert.equal(i18n.t('courses.scheduleUnset'), 'Jadwal belum diatur');
});
test('validation: domain error messages follow the language', async () => {
  const i18n = (await import('../src/i18n/index.ts')).default;
  const { validateSemesterName } = await import('../src/domain/validation.ts');
  await i18n.changeLanguage('en');
  assert.equal(validateSemesterName('', []).error, 'Semester name cannot be empty.');
  await i18n.changeLanguage('id');
  assert.equal(validateSemesterName('', []).error, 'Nama semester tidak boleh kosong.');
});
