import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { groupReleaseNotes, isNewerVersion, parseReleaseNotes } from '../src/domain/appUpdate.ts';
import { APP_VERSION } from '../src/config/appVersion.ts';

const DIR = 'docs/release-notes';
/** Rilis sampai versi ini terbit sebelum kelompok catatan diwajibkan. */
const LAST_UNGROUPED = '1.3.0';

test('catatan rilis: tiga kelompok dibaca dari judul, judul lain diabaikan', () => {
  const notes = parseReleaseNotes(
    ['# KAWAL v2', '- Umum', '## Fitur baru', '- **A**: satu', '## Yang diubah', '- dua', '## Yang diperbaiki', '- tiga'].join('\n')
  );
  assert.deepEqual(notes, [
    { text: 'Umum' },
    { title: 'A', text: 'satu', kind: 'added' },
    { text: 'dua', kind: 'changed' },
    { text: 'tiga', kind: 'fixed' },
  ]);
  assert.deepEqual(
    groupReleaseNotes(notes).map((g) => [g.kind, g.notes.length]),
    [[undefined, 1], ['added', 1], ['changed', 1], ['fixed', 1]]
  );
});

test('catatan rilis: versi yang terpasang punya berkas catatan', () => {
  assert.ok(existsSync(`${DIR}/v${APP_VERSION}.md`), `tulis ${DIR}/v${APP_VERSION}.md (lihat docs/RELEASE.md)`);
});

test('catatan rilis: tiap butir masuk salah satu kelompok dan muat di aplikasi', () => {
  const files = readdirSync(DIR).filter((f) => !f.startsWith('v') || isNewerVersion(f.slice(1, -3), LAST_UNGROUPED));
  for (const file of files) {
    const body = readFileSync(`${DIR}/${file}`, 'utf8');
    const notes = parseReleaseNotes(body);
    assert.equal(notes.length, body.split('\n').filter((l) => l.startsWith('- ')).length, `${file}: ada butir yang terpotong`);
    for (const note of notes) assert.ok(note.kind, `${file}: "${note.title ?? note.text}" belum masuk kelompok`);
  }
});
