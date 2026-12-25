import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  formatApkSize,
  isNewerVersion,
  latestReleaseApiUrl,
  parseLatestRelease,
  parseReleaseNotes,
  parseVersion,
  pickApkAsset,
  shouldRunAutoCheck,
  UPDATE_CHECK_INTERVAL_MS,
} from '../src/domain/appUpdate.ts';
import { APP_VERSION } from '../src/config/appVersion.ts';

const REPO = 'https://github.com/Ackerman237/KAWAL-Academic-Planner';
const DL = `${REPO}/releases/download/v1.1.0`;

test('parseVersion / isNewerVersion: urutan semver dan masukan buruk', () => {
  assert.deepEqual(parseVersion('v1.2.3'), [1, 2, 3]);
  assert.deepEqual(parseVersion('2.0'), [2, 0, 0]);
  assert.equal(parseVersion('beta'), null);
  assert.equal(isNewerVersion('v1.1.0', '1.0.0'), true);
  assert.equal(isNewerVersion('1.0.10', '1.0.9'), true);
  assert.equal(isNewerVersion('1.0.0', '1.0.0'), false);
  assert.equal(isNewerVersion('0.9.9', '1.0.0'), false);
  assert.equal(isNewerVersion('abc', '1.0.0'), false);
  assert.equal(isNewerVersion('1.1.0', 'abc'), false);
});

test('latestReleaseApiUrl: hanya untuk alamat repositori GitHub', () => {
  assert.equal(
    latestReleaseApiUrl(REPO),
    'https://api.github.com/repos/Ackerman237/KAWAL-Academic-Planner/releases/latest',
  );
  assert.equal(latestReleaseApiUrl('https://example.com/a/b'), null);
});

test('parseReleaseNotes: poin, judul tebal, markdown dibersihkan', () => {
  const notes = parseReleaseNotes(
    [
      '## Yang baru',
      '- **Mode Gelap**: Tampilan gelap untuk malam hari.',
      '* **Alarm:** Lebih tepat waktu.',
      '+ Perbaikan [kecil](https://x.y) pada `jadwal`',
      '',
      '**Full Changelog**: https://github.com/a/b/compare/v1...v2',
    ].join('\n'),
  );
  assert.deepEqual(notes, [
    { title: 'Mode Gelap', text: 'Tampilan gelap untuk malam hari.' },
    { title: 'Alarm', text: 'Lebih tepat waktu.' },
    { text: 'Perbaikan kecil pada jadwal' },
  ]);
  assert.deepEqual(parseReleaseNotes(null), []);
  assert.deepEqual(parseReleaseNotes(''), []);
});

const release = {
  tag_name: 'v1.1.0',
  html_url: `${REPO}/releases/tag/v1.1.0`,
  published_at: '2026-12-20T03:00:00Z',
  body: '- Fitur baru',
  draft: false,
  prerelease: false,
  assets: [
    { name: 'KAWAL-v1.1.0-universal.apk', browser_download_url: `${DL}/KAWAL-v1.1.0-universal.apk`, size: 30_000_000 },
    { name: 'KAWAL-v1.1.0-kuat-arm64.apk', browser_download_url: `${DL}/KAWAL-v1.1.0-kuat-arm64.apk`, size: 18_000_000 },
    { name: 'KAWAL-v1.1.0-ringan-armv7.apk', browser_download_url: `${DL}/KAWAL-v1.1.0-ringan-armv7.apk`, size: 16_000_000 },
    { name: 'catatan.txt', browser_download_url: `${DL}/catatan.txt`, size: 10 },
  ],
};

test('parseLatestRelease: membaca rilis GitHub yang valid', () => {
  const info = parseLatestRelease(release, REPO);
  assert.ok(info);
  assert.equal(info.tag, 'v1.1.0');
  assert.equal(info.version, '1.1.0');
  assert.equal(info.apks.length, 3);
  assert.deepEqual(info.notes, [{ text: 'Fitur baru' }]);
});

test('parseLatestRelease: menolak draft, prarilis, tag aneh, dan tautan di luar repositori', () => {
  assert.equal(parseLatestRelease({ ...release, draft: true }, REPO), null);
  assert.equal(parseLatestRelease({ ...release, prerelease: true }, REPO), null);
  assert.equal(parseLatestRelease({ ...release, tag_name: 'nightly' }, REPO), null);
  assert.equal(parseLatestRelease(null, REPO), null);

  const evil = parseLatestRelease(
    {
      ...release,
      html_url: 'https://evil.example/x',
      assets: [{ name: 'a.apk', browser_download_url: 'https://evil.example/a.apk', size: 5 }],
    },
    REPO,
  );
  assert.ok(evil);
  assert.equal(evil.apks.length, 0);
  assert.equal(evil.pageUrl, `${REPO}/releases/latest`);
});

test('pickApkAsset: pilih APK sesuai CPU', () => {
  const info = parseLatestRelease(release, REPO)!;
  assert.match(pickApkAsset(info.apks, ['arm64-v8a', 'armeabi-v7a'])!.name, /arm64/);
  assert.match(pickApkAsset(info.apks, ['armeabi-v7a'])!.name, /armv7/);
  assert.match(pickApkAsset(info.apks, ['x86_64'])!.name, /universal/);
  assert.match(pickApkAsset(info.apks, [])!.name, /universal/);
  assert.equal(pickApkAsset([], ['arm64-v8a']), null);
});

test('shouldRunAutoCheck: sekali per hari, jam mundur tidak mengunci', () => {
  const now = 1_800_000_000_000;
  assert.equal(shouldRunAutoCheck(null, now), true);
  assert.equal(shouldRunAutoCheck(now - 1000, now), false);
  assert.equal(shouldRunAutoCheck(now - UPDATE_CHECK_INTERVAL_MS, now), true);
  assert.equal(shouldRunAutoCheck(now + 5000, now), true);
});

test('formatApkSize', () => {
  assert.equal(formatApkSize(3.5 * 1024 * 1024), '3.5 MB');
  assert.equal(formatApkSize(512 * 1024), '512 KB');
  assert.equal(formatApkSize(0), '');
});

test('APP_VERSION sama dengan app.config.ts dan build.gradle (jangan lupa naikkan bersamaan)', () => {
  const config = readFileSync(new URL('../app.config.ts', import.meta.url), 'utf8');
  const gradle = readFileSync(new URL('../android/app/build.gradle', import.meta.url), 'utf8');
  assert.equal(/version:\s*'([^']+)'/.exec(config)?.[1], APP_VERSION);
  assert.equal(/versionName\s+"([^"]+)"/.exec(gradle)?.[1], APP_VERSION);
});
