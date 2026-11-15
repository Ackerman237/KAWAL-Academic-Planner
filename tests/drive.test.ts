import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getDriveAccountInfo,
  connectGoogleDrive,
  disconnectGoogleDrive,
  listDriveBackups,
  uploadBackupToDrive,
} from '../src/services/driveService.ts';

test('driveService: connect and disconnect lifecycle', async () => {
  await connectGoogleDrive('test.user@kampus.id');
  const account = getDriveAccountInfo();
  assert.equal(account.isConnected, true);
  assert.equal(account.email, 'test.user@kampus.id');

  await disconnectGoogleDrive();
  const disconnected = getDriveAccountInfo();
  assert.equal(disconnected.isConnected, false);
  assert.equal(disconnected.email, undefined);

  // Restore connection for subsequent tests
  await connectGoogleDrive('test.user@kampus.id');
});

test('driveService: uploadBackupToDrive respects 3-version retention rule', async () => {
  await connectGoogleDrive('test.user@kampus.id');

  await uploadBackupToDrive('content-1', 'backup-1.kbk');
  await uploadBackupToDrive('content-2', 'backup-2.kbk');
  await uploadBackupToDrive('content-3', 'backup-3.kbk');
  await uploadBackupToDrive('content-4', 'backup-4.kbk');

  const files = await listDriveBackups();
  assert.ok(files.length <= 3);
  assert.equal(files[0].name, 'backup-4.kbk');
});
