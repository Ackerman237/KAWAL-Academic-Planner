import {
  exportBackupToKbk,
  getAutoBackupAccount,
  getBackupFingerprint,
  getDataCounts,
  getLastBackupFingerprint,
  getLastBackupMetadata,
  recordLastBackup,
} from '../../data/repositories/backupRepo.ts';
import { isAutoBackupDue } from '../../domain/autoBackup.ts';
import { getDriveAccountInfo, restoreDriveSession, uploadBackupToDrive } from '../../services/driveService.ts';

let running: Promise<boolean> | null = null;

async function attempt(): Promise<boolean> {
  const enabledFor = getAutoBackupAccount();
  if (!enabledFor) return false;
  const counts = getDataCounts();
  const due = isAutoBackupDue({
    enabledFor,
    lastAt: getLastBackupMetadata(true).timestamp,
    now: Date.now(),
    fingerprint: getBackupFingerprint(),
    lastFingerprint: getLastBackupFingerprint(),
    items: counts.courses + counts.events + counts.tasks,
  });
  if (!due) return false;

  const account = getDriveAccountInfo().isConnected ? getDriveAccountInfo() : await restoreDriveSession();
  if (account.email !== enabledFor) return false;

  const exported = await exportBackupToKbk();
  if (!exported.ok) return false;
  await uploadBackupToDrive(exported.bytes);
  recordLastBackup(exported.bytes.length, true);
  return true;
}

/** Cadangkan bila sudah waktunya. Gagal (misalnya tanpa internet) diam saja; dicoba lagi lain waktu. */
export function runAutoBackup(): Promise<boolean> {
  running ??= attempt()
    .catch(() => false)
    .finally(() => {
      running = null;
    });
  return running;
}
