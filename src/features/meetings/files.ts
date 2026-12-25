import { useSyncExternalStore } from 'react';
import { requireNativeModule } from 'expo';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import * as IntentLauncher from 'expo-intent-launcher';
import { fileExtension, type MeetingItem } from '../../domain/meetings.ts';
import type { MeetingFile } from '../../domain/types.ts';
import {
  deleteMeetingFileInDb,
  getCourseFilesFromDb,
  insertMeetingFileToDb,
  updateMeetingFileInDb,
} from '../../data/repositories/meetingsRepo.ts';

export type FileSource = 'document' | 'camera' | 'gallery';
export type CopyResult = 'saved' | 'failed' | 'full';

export interface PickedFile {
  uri: string;
  name: string;
  mime?: string;
  size?: number;
}

const FOLDER = `${FileSystem.documentDirectory}meetings/`;
const GRANT_READ_URI = 1;
const PROGRESS_MS = 200;
// Modul di balik `expo-file-system/next`; paketnya sendiri membawa sumber TS yang tidak lolos tsc.
const { FileSystemFile } = requireNativeModule<{
  FileSystemFile: new (uri: string) => { size: number | null };
}>('FileSystemNext');
const DOCUMENT_TYPES = [
  'application/pdf',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

/** Penyalinan yang sedang berjalan: id file ke kemajuannya (0-1), `null` bila ukurannya tidak diketahui. */
let copying: ReadonlyMap<string, number | null> = new Map();
const listeners = new Set<() => void>();

function setProgress(id: string, progress: number | null | undefined): void {
  const next = new Map(copying);
  if (progress === undefined) next.delete(id);
  else next.set(id, progress);
  copying = next;
  listeners.forEach((listener) => listener());
}

export function useCopyProgress(): ReadonlyMap<string, number | null> {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => copying
  );
}

const discard = (uri: string) => FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => undefined);

const uniqueId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export async function pickFile(source: FileSource, photoName: string): Promise<PickedFile | 'cancelled' | 'denied'> {
  if (source === 'document') {
    // Tanpa salinan sementara: file besar cukup disalin sekali, langsung ke tujuan.
    const result = await DocumentPicker.getDocumentAsync({ type: DOCUMENT_TYPES, copyToCacheDirectory: false });
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return 'cancelled';
    // Di atas 2 GB pemilih file memberi ukuran negatif; anggap saja tidak diketahui.
    const size = asset.size && asset.size > 0 ? asset.size : undefined;
    return { uri: asset.uri, name: asset.name, mime: asset.mimeType, size };
  }
  if (source === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return 'denied';
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
  const result = await (source === 'camera'
    ? ImagePicker.launchCameraAsync(options)
    : ImagePicker.launchImageLibraryAsync(options));
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return 'cancelled';
  const extension = fileExtension(asset.uri) || 'jpg';
  return {
    uri: asset.uri,
    name: `${photoName}.${extension}`,
    mime: asset.mimeType ?? 'image/jpeg',
    size: asset.fileSize,
  };
}

async function isFull(size: number | undefined, error?: unknown): Promise<boolean> {
  if (/ENOSPC|no space left/i.test(String(error ?? ''))) return true;
  if (!size) return false;
  const free = await FileSystem.getFreeDiskStorageAsync().catch(() => Infinity);
  return free < size;
}

function targetOf(file: MeetingFile): string {
  const extension = fileExtension(file.name);
  return `${FOLDER}${file.id}${extension ? `.${extension}` : ''}`;
}

async function copy(file: MeetingFile): Promise<CopyResult> {
  const target = targetOf(file);
  let timer: ReturnType<typeof setInterval> | undefined;
  setProgress(file.id, file.size ? 0 : null);
  try {
    await FileSystem.makeDirectoryAsync(FOLDER, { intermediates: true });
    if (file.size) {
      // `getInfoAsync` antre di belakang `copyAsync`, jadi ukurannya dibaca lewat API sinkron.
      const copied = new FileSystemFile(target);
      timer = setInterval(() => setProgress(file.id, Math.min(1, (copied.size ?? 0) / file.size!)), PROGRESS_MS);
    }
    await FileSystem.copyAsync({ from: file.uri, to: target });
    const info = await FileSystem.getInfoAsync(target);
    if (!info.exists || (file.size && info.size < file.size)) throw new Error('salinan tidak lengkap');
    // Barisnya bisa sudah dihapus saat file masih disalin.
    if (!updateMeetingFileInDb({ ...file, uri: target, size: info.size, status: 'READY' })) {
      await discard(target);
    } else if (FileSystem.cacheDirectory && file.uri.startsWith(FileSystem.cacheDirectory)) {
      await discard(file.uri);
    }
    return 'saved';
  } catch (err) {
    const full = await isFull(file.size, err);
    await discard(target);
    if (full) deleteMeetingFileInDb(file.id);
    else updateMeetingFileInDb({ ...file, status: 'FAILED' });
    return full ? 'full' : 'failed';
  } finally {
    if (timer) clearInterval(timer);
    setProgress(file.id, undefined);
  }
}

/** Menyalin file ke folder aplikasi. File asli tidak disentuh. `onAdded` dipanggil begitu barisnya ada. */
export async function attachFile(item: MeetingItem, picked: PickedFile, onAdded: () => void): Promise<CopyResult> {
  if (await isFull(picked.size)) return 'full';
  const file: MeetingFile = {
    id: uniqueId('file'),
    meetingId: item.id,
    ...picked,
    status: 'COPYING',
    createdAt: Date.now(),
  };
  insertMeetingFileToDb(item, file);
  const result = copy(file);
  onAdded();
  return result;
}

export function retryFile(file: MeetingFile): Promise<CopyResult> {
  updateMeetingFileInDb({ ...file, status: 'COPYING' });
  return copy(file);
}

export async function removeFile(file: MeetingFile): Promise<void> {
  deleteMeetingFileInDb(file.id);
  // Hanya salinan kita (juga yang baru separuh jadi). `uri` bisa menunjuk file asli milik pengguna.
  await discard(targetOf(file));
}

/** Hapus salinan file satu mata kuliah (dipanggil setelah mata kuliahnya dihapus). */
export async function removeCourseFiles(courseId: string): Promise<void> {
  await Promise.all(getCourseFilesFromDb(courseId).map(removeFile));
}

/** `false` bila tidak ada aplikasi yang bisa membukanya. */
export async function openFile(file: MeetingFile): Promise<boolean> {
  try {
    const data = await FileSystem.getContentUriAsync(file.uri);
    await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
      data,
      type: file.mime ?? '*/*',
      flags: GRANT_READ_URI,
    });
    return true;
  } catch {
    return false;
  }
}

export { uniqueId };
