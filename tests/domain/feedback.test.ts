import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FEEDBACK_AREAS, FEEDBACK_KINDS, buildFeedback, githubIssueUrl } from '../../src/domain/feedback.ts';
import { resources } from '../../src/i18n/index.ts';

test('masukan: judul dari baris pertama, bagian kosong tidak ikut', () => {
  const message = buildFeedback(
    'Masalah · Kalender',
    [
      { label: 'Apa yang terjadi?', text: '  Titik hilang\nsetelah digeser ' },
      { label: 'Langkahnya', text: '   ' },
    ],
    'KAWAL 1.0'
  );
  assert.equal(message.title, 'Masalah · Kalender: Titik hilang');
  assert.equal(message.body, 'Apa yang terjadi?\nTitik hilang\nsetelah digeser\n\nKAWAL 1.0');
});

test('masukan: judul panjang dipotong tanpa membelah emoji', () => {
  const { title } = buildFeedback('Saran', [{ label: 'Saranmu', text: '😀'.repeat(80) }], '');
  assert.equal(title, `Saran: ${'😀'.repeat(59)}…`);
});

test('masukan: alamat GitHub aman untuk tanda khusus dan baris baru', () => {
  const url = new URL(githubIssueUrl('https://github.com/a/b', { title: 'A & B #1', body: 'satu\ndua?=+' }));
  assert.equal(url.pathname, '/a/b/issues/new');
  assert.equal(url.searchParams.get('title'), 'A & B #1');
  assert.equal(url.searchParams.get('body'), 'satu\ndua?=+');
});

test('masukan: semua bagian dan jenis punya teks di dua bahasa', () => {
  for (const lang of ['id', 'en'] as const) {
    const { feedback } = resources[lang].translation;
    for (const area of FEEDBACK_AREAS) assert.ok(feedback.areas[area], `${lang}: ${area}`);
    for (const kind of FEEDBACK_KINDS) assert.ok(feedback[kind].main && feedback[kind].send, `${lang}: ${kind}`);
  }
});
