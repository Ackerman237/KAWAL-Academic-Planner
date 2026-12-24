import test from 'node:test';
import assert from 'node:assert/strict';
import { backupFileName, pruneOrphanBackupRows, type BackupData } from '../src/domain/backup.ts';
import { BACKUP_SECTIONS, mergeForRestore, profileFromBackup, selectBackupData, toggleSection } from '../src/domain/backupSelection.ts';
import { resources } from '../src/i18n/index.ts';
import { EMPTY_PROFILE } from '../src/domain/profile.ts';

const data = (tag: string): BackupData =>
  ({
    semesters: [{ id: `s-${tag}`, isActive: true }],
    courses: [{ id: `c-${tag}`, semesterId: `s-${tag}` }],
    events: [],
    eventExceptions: [],
    tasks: [{ id: `t-${tag}`, semesterId: `s-${tag}`, courseId: `c-${tag}` }],
    reminders: [{ id: `r-${tag}`, taskId: `t-${tag}` }],
    prefs: {},
  }) as any;

test('catatan pertemuan mengikuti mata kuliah', () => {
  assert.deepEqual(toggleSection(['schedule', 'notes'], 'schedule'), []);
  assert.deepEqual(toggleSection([], 'notes'), ['schedule', 'notes']);
});

test('yang tidak dipilih tidak masuk berkas; nama panggilan dan semester selalu ikut', () => {
  const profile = { ...EMPTY_PROFILE, nickname: 'Abdul', campus: 'Kampus', photoUri: 'file://x' };
  const picked = selectBackupData(data('a'), ['tasks'], profile);
  assert.equal(picked.courses.length, 0);
  assert.equal(picked.tasks.length, 1);
  assert.equal(picked.semesters.length, 1);
  assert.deepEqual(picked.profile, { nickname: 'Abdul', stage: 'college' });
});

test('memulihkan tidak menghapus bagian yang tidak dicadangkan', () => {
  const saved = selectBackupData(data('file'), ['tasks'], EMPTY_PROFILE);
  const result = pruneOrphanBackupRows(mergeForRestore(data('hp'), saved));
  assert.deepEqual(result.courses.map((c) => c.id), ['c-hp']);
  assert.deepEqual(result.tasks.map((t) => t.id), ['t-file']);
  // Mata kuliah tugas dari berkas tidak ada di HP: tautannya dilepas, tugasnya tetap.
  assert.equal(result.tasks[0]!.courseId, undefined);
  assert.deepEqual(result.semesters.map((s) => [s.id, s.isActive]), [['s-file', true], ['s-hp', false]]);
  // Cadangan lama menggantikan semuanya seperti dulu.
  assert.deepEqual(mergeForRestore(data('hp'), data('lama')).courses.map((c) => c.id), ['c-lama']);
});

test('data diri dari berkas disaring', () => {
  assert.deepEqual(profileFromBackup({ nickname: '  Abdul ', stage: 'x', semester: 99, campus: '', photoUri: 'file://x' }), {
    nickname: 'Abdul',
  });
});

test('tiap pilihan isi cadangan punya label di dua bahasa', () => {
  for (const dict of [resources.id.translation, resources.en.translation] as any[]) {
    assert.ok(dict.backup.contentsTitle && dict.backup.contentsHint);
    for (const section of BACKUP_SECTIONS) assert.ok(dict.backup.sections[section], section);
  }
});

test('nama berkas cadangan rapi dan tanpa spasi', () => {
  assert.equal(backupFileName(new Date(2026, 11, 25, 4, 2).getTime()), 'KAWAL_Cadangan_25-Des-2026_04.02.kbk');
});