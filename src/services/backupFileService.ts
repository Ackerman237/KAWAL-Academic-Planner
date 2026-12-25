import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { base64ToBytes, bytesToBase64 } from '../domain/base64.ts';
import { MAX_BACKUP_BYTES, backupFileName } from '../domain/backup.ts';

export const BACKUP_FILE_EXTENSION = 'kbk';

export async function shareBackupFile(bytes: Uint8Array): Promise<boolean> {
  if (!(await Sharing.isAvailableAsync())) return false;
  const name = backupFileName();
  const uri = `${FileSystem.cacheDirectory}${name}`;
  await FileSystem.writeAsStringAsync(uri, bytesToBase64(bytes), {
    encoding: FileSystem.EncodingType.Base64,
  });
  try {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/octet-stream',
      dialogTitle: name,
    });
  } finally {
    await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => undefined);
  }
  return true;
}

export type PickBackupResult =
  | { status: 'picked'; bytes: Uint8Array }
  | { status: 'cancelled' }
  | { status: 'tooBig'; sizeBytes: number };

export async function pickBackupFile(): Promise<PickBackupResult> {
  const res = await DocumentPicker.getDocumentAsync({
    type: '*/*',
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (res.canceled || !res.assets?.[0]) return { status: 'cancelled' };

  const asset = res.assets[0];
  try {
    if (typeof asset.size === 'number' && asset.size > MAX_BACKUP_BYTES) {
      return { status: 'tooBig', sizeBytes: asset.size };
    }
    const base64 = await FileSystem.readAsStringAsync(asset.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return { status: 'picked', bytes: base64ToBytes(base64) };
  } finally {
    await FileSystem.deleteAsync(asset.uri, { idempotent: true }).catch(() => undefined);
  }
}
