import test from 'node:test';
import assert from 'node:assert/strict';
import { AUTO_BACKUP_INTERVAL_MS, fingerprintOf, isAutoBackupDue } from '../src/domain/autoBackup.ts';

const base = {
  enabledFor: 'a@b.id',
  lastAt: 0,
  now: AUTO_BACKUP_INTERVAL_MS * 10,
  fingerprint: 'baru',
  lastFingerprint: 'lama',
  items: 3,
};

test('cadangan otomatis: jalan bila menyala, data berubah, dan sudah lewat sehari', () => {
  assert.equal(isAutoBackupDue(base), true);
});

test('cadangan otomatis: data kosong tidak pernah dicadangkan', () => {
  assert.equal(isAutoBackupDue({ ...base, items: 0 }), false);
});

test('cadangan otomatis: diam bila mati, tidak berubah, atau belum sehari', () => {
  assert.equal(isAutoBackupDue({ ...base, enabledFor: undefined }), false);
  assert.equal(isAutoBackupDue({ ...base, lastFingerprint: 'baru' }), false);
  assert.equal(isAutoBackupDue({ ...base, lastAt: base.now - AUTO_BACKUP_INTERVAL_MS + 1 }), false);
});

test('sidik data berubah bila isinya berubah', () => {
  assert.equal(fingerprintOf('abc'), fingerprintOf('abc'));
  assert.notEqual(fingerprintOf('abc'), fingerprintOf('abd'));
});
