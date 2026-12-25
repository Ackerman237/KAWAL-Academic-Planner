import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import {
  FEEDBACK_AREAS,
  FEEDBACK_KINDS,
  RATED_FEATURES,
  buildFeedback,
  githubIssueUrl,
  reportAnswers,
} from '../../src/domain/feedback.ts';
import { APP_VERSION } from '../../src/config/appVersion.ts';
import { sendToServer } from '../../src/services/feedbackApi.ts';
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

test('masukan: laporan dan saran berbentuk seperti jawaban situs, tanpa nilai', () => {
  const message = buildFeedback('', [{ label: 'Apa yang terjadi?', text: 'Titik hilang' }], '');
  assert.deepEqual(reportAnswers('bug', message, 'Masalah · Kalender'), {
    masalah: { puas: null, nyaman: null, teks: 'Masalah · Kalender\n\nApa yang terjadi?\nTitik hilang' },
  });
  assert.deepEqual(Object.keys(reportAnswers('idea', message, 'Saran')), ['saran']);
});

test('masukan: fitur yang dinilai sama dengan fitur di situs, dengan teks di dua bahasa', () => {
  const window: { KAWAL_FITUR?: { id: string }[] } = {};
  runInNewContext(readFileSync(new URL('../../site/js/data.js', import.meta.url), 'utf8'), { window });
  assert.deepEqual([...RATED_FEATURES], Array.from(window.KAWAL_FITUR ?? [], (item) => item.id));
  for (const lang of ['id', 'en'] as const) {
    const { features } = resources[lang].translation.feedback.rate;
    for (const feature of RATED_FEATURES) assert.ok(features[feature], `${lang}: ${feature}`);
  }
});

test('masukan: kiriman ke server hanya versi dan jawaban; gagal dilaporkan', async () => {
  const calls: RequestInit[] = [];
  const reply = (ok: boolean) =>
    (async (url: string | URL | Request, init?: RequestInit) => {
      assert.match(String(url), /\/rest\/v1\/masukan$/);
      calls.push(init ?? {});
      return { ok } as Response;
    }) as typeof fetch;
  const answers = { tugas: { puas: 4, nyaman: null, teks: '' } };
  assert.equal(await sendToServer('1.0.0', answers, reply(true)), true);
  assert.deepEqual(JSON.parse(String(calls[0]?.body)), { versi_app: '1.0.0', jawaban: answers });
  assert.equal(await sendToServer('1.0.0', answers, reply(false)), false);
  const offline = (async () => {
    throw new TypeError('offline');
  }) as typeof fetch;
  assert.equal(await sendToServer('1.0.0', answers, offline), false);
});

test('masukan: versi aplikasi sekarang bisa dipilih di form situs', () => {
  const window: { KAWAL_CONFIG?: { versi: string[] } } = {};
  runInNewContext(readFileSync(new URL('../../site/js/config.js', import.meta.url), 'utf8'), { window });
  assert.ok(window.KAWAL_CONFIG?.versi.includes(APP_VERSION));
});
