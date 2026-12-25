import test from 'node:test';
import assert from 'node:assert/strict';
import { getAvailableUpdate, setAvailableUpdate } from '../src/features/update/updateStore.ts';
import { APP_VERSION } from '../src/config/appVersion.ts';
import type { UpdateInfo } from '../src/domain/appUpdate.ts';

const info = (version: string): UpdateInfo => ({
  tag: `v${version}`,
  version,
  publishedAt: '2026-12-19T00:00:00Z',
  notes: [],
  pageUrl: 'https://github.com/x/y/releases/tag/v' + version,
  apks: [],
});

test('updateStore: menyimpan info versi baru lalu bisa dihapus', () => {
  setAvailableUpdate(info('99.0.0'));
  assert.equal(getAvailableUpdate()?.tag, 'v99.0.0');
  setAvailableUpdate(null);
  assert.equal(getAvailableUpdate(), null);
});

test('updateStore: versi yang sama dengan yang terpasang bukan pembaruan', () => {
  setAvailableUpdate(info(APP_VERSION));
  assert.equal(getAvailableUpdate(), null);
});
