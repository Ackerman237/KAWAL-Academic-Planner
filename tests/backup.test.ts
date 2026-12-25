import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createBackupEnvelope,
  pruneOrphanBackupRows,
  validateBackupEnvelope,
  CURRENT_SCHEMA_VERSION,
  type BackupData,
} from '../src/domain/backup.ts';
import {
  exportBackupToJson,
  exportBackupToKbk,
  restoreBackupFromJson,
  restoreBackupFromKbk,
  getLastBackupMetadata,
  recordLastBackup,
  getDataCounts,
} from '../src/data/repositories/backupRepo.ts';
import { formatBytes } from '../src/domain/storageInfo.ts';
import { bytesToBase64, base64ToBytes } from '../src/domain/base64.ts';
import { BRAND } from '../src/config/brand.ts';

test('backup: createBackupEnvelope produces valid envelope with brand magic and schemaVersion', () => {
  const dummyData: BackupData = {
    semesters: [],
    courses: [],
    events: [],
    eventExceptions: [],
    tasks: [],
    reminders: [],
    prefs: {},
  };

  const envelope = createBackupEnvelope(dummyData, '0.1.0');
  assert.equal(envelope.magic, BRAND.backupMagicHeader);
  assert.equal(envelope.format, 1);
  assert.equal(envelope.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(envelope.appVersion, '0.1.0');
  assert.equal(envelope.encrypted, false);
});

test('backup: validateBackupEnvelope passes valid content and calculates summary', () => {
  const sampleData: BackupData = {
    semesters: [{ id: 's1', name: 'Sem 1', isActive: true, createdAt: 0, updatedAt: 0 }],
    courses: [
      {
        id: 'c1',
        semesterId: 's1',
        name: 'Basis Data',
        credits: 3,
        colorKey: 'periwinkle',
        sortOrder: 1,
        createdAt: 0,
        updatedAt: 0,
      },
    ],
    events: [],
    eventExceptions: [],
    tasks: [
      {
        id: 't1',
        semesterId: 's1',
        title: 'Tugas 1',
        type: 'ASSIGNMENT',
        dueAt: 1794960000000,
        dueHasTime: true,
        priority: 1,
        status: 'TODO',
        createdAt: 0,
        updatedAt: 0,
      },
    ],
    reminders: [],
    prefs: {},
  };

  const envelope = createBackupEnvelope(sampleData);
  const jsonStr = JSON.stringify(envelope);

  const res = validateBackupEnvelope(jsonStr);
  assert.equal(res.isValid, true);
  if (res.isValid) {
    assert.equal(res.summary.semesterCount, 1);
    assert.equal(res.summary.courseCount, 1);
    assert.equal(res.summary.taskCount, 1);
    assert.ok(res.summary.sizeBytes > 0);
  }
});

test('backup: validateBackupEnvelope rejects invalid magic, malformed JSON, and newer schemaVersion', () => {
  const invalidJson = validateBackupEnvelope('bukan json valid');
  assert.equal(invalidJson.isValid, false);
  if (!invalidJson.isValid) {
    assert.ok(invalidJson.error.includes('bukan JSON yang valid'));
  }

  const wrongMagic = validateBackupEnvelope(
    JSON.stringify({
      magic: 'WRONG_MAGIC',
      schemaVersion: 1,
      data: { semesters: [], courses: [], events: [], tasks: [] },
    })
  );
  assert.equal(wrongMagic.isValid, false);
  if (!wrongMagic.isValid) {
    assert.ok(wrongMagic.error.includes('Header berkas tidak dikenali'));
  }

  const newerSchema = validateBackupEnvelope(
    JSON.stringify({
      magic: BRAND.backupMagicHeader,
      schemaVersion: 999,
      data: { semesters: [], courses: [], events: [], tasks: [] },
    })
  );
  assert.equal(newerSchema.isValid, false);
  if (!newerSchema.isValid) {
    assert.ok(newerSchema.error.includes('lebih baru'));
  }
});

test('backup: pruneOrphanBackupRows drops exceptions/reminders whose target is not exported', () => {
  const base = { createdAt: 0, updatedAt: 0 };
  const pruned = pruneOrphanBackupRows({
    semesters: [],
    courses: [],
    events: [
      { id: 'e1', semesterId: 's1', kind: 'LECTURE', title: 'A', repeat: 'WEEKLY', intervalWeeks: 1, startMin: 0, endMin: 60, ...base },
    ],
    eventExceptions: [
      { id: 'x1', eventId: 'e1', date: '2026-01-05', type: 'CANCELLED', createdAt: 0 },
      { id: 'x2', eventId: 'e-gone', date: '2026-01-05', type: 'CANCELLED', createdAt: 0 },
    ],
    tasks: [
      { id: 't1', semesterId: 's1', title: 'T', type: 'ASSIGNMENT', dueAt: 0, dueHasTime: true, priority: 1, status: 'TODO', ...base },
    ],
    reminders: [
      { id: 'r1', targetType: 'TASK', taskId: 't1', channel: 'NOTIFICATION', offsetMin: 0, isEnabled: true, ...base },
      { id: 'r2', targetType: 'TASK', taskId: 't-gone', channel: 'NOTIFICATION', offsetMin: 0, isEnabled: true, ...base },
      { id: 'r3', targetType: 'EVENT', eventId: 'e-gone', channel: 'NOTIFICATION', offsetMin: 0, isEnabled: true, ...base },
      { id: 'r4', targetType: 'STANDALONE', title: 'Bebas', channel: 'ALARM', offsetMin: 0, isEnabled: true, ...base },
    ],
    prefs: {},
  });

  assert.deepEqual(pruned.eventExceptions.map((x) => x.id), ['x1']);
  assert.deepEqual(pruned.reminders.map((r) => r.id), ['r1', 'r4']);
});

test('backupRepo: exportBackupToKbk/restoreBackupFromKbk round-trip polos dan terenkripsi', async () => {
  const plain = await exportBackupToKbk();
  assert.ok(plain.ok);
  if (plain.ok) {
    const res = await restoreBackupFromKbk(plain.bytes);
    assert.equal(res.success, true);
  }

  const enc = await exportBackupToKbk('password-uji-123');
  assert.ok(enc.ok);
  if (enc.ok) {
    const noPwd = await restoreBackupFromKbk(enc.bytes);
    assert.equal(noPwd.success, false);
    assert.equal(noPwd.needsPassword, true);

    const wrong = await restoreBackupFromKbk(enc.bytes, 'salah-salah-123');
    assert.equal(wrong.success, false);

    const ok = await restoreBackupFromKbk(enc.bytes, 'password-uji-123');
    assert.equal(ok.success, true);
  }
});

test('storageInfo: formatBytes memakai KB di bawah 1 MB dan MB berkoma di atasnya', () => {
  assert.equal(formatBytes(0), '0 KB');
  assert.equal(formatBytes(2048), '2 KB');
  assert.equal(formatBytes(1024 * 1024), '1,0 MB');
  assert.equal(formatBytes(2.1 * 1024 * 1024), '2,1 MB');
  assert.equal(formatBytes(-5), '0 KB');
});

test('backupRepo: getDataCounts sama dengan ringkasan ekspor', () => {
  const counts = getDataCounts();
  const { summary } = exportBackupToJson();
  assert.equal(counts.semesters, summary.semesterCount);
  assert.equal(counts.courses, summary.courseCount);
  assert.equal(counts.events, summary.eventCount);
  assert.equal(counts.tasks, summary.taskCount);
  assert.equal(counts.reminders, summary.reminderCount);
});

test('base64: round-trip untuk berbagai panjang byte', () => {
  for (const len of [0, 1, 2, 3, 4, 5, 255, 1000]) {
    const bytes = Uint8Array.from({ length: len }, (_, i) => (i * 37 + 11) & 255);
    const b64 = bytesToBase64(bytes);
    assert.equal(b64, Buffer.from(bytes).toString('base64'));
    assert.deepEqual(base64ToBytes(b64), bytes);
  }
  assert.throws(() => base64ToBytes('@@@@'));
});

test('backupRepo: exportBackupToJson and restoreBackupFromJson round-trip safely', () => {
  const { rawJson, summary } = exportBackupToJson();
  assert.ok(rawJson.length > 0);
  assert.ok(summary.sizeBytes > 0);

  // Menyusun cadangan belum berarti cadangannya jadi.
  assert.equal(getLastBackupMetadata().timestamp, 0);
  recordLastBackup(summary.sizeBytes);
  const meta = getLastBackupMetadata();
  assert.ok(meta.timestamp > 0);
  assert.equal(meta.sizeBytes, summary.sizeBytes);
  assert.equal(getLastBackupMetadata(true).timestamp, 0, 'cadangan berkas bukan cadangan Drive');
  recordLastBackup(summary.sizeBytes, true);
  assert.ok(getLastBackupMetadata(true).timestamp > 0);

  const restoreRes = restoreBackupFromJson(rawJson);
  assert.equal(restoreRes.success, true);
  assert.ok(restoreRes.summary);
  assert.equal(restoreRes.summary?.courseCount, summary.courseCount);
  assert.equal(restoreRes.summary?.taskCount, summary.taskCount);
});
