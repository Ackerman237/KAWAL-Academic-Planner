import { Linking, Share } from 'react-native';
import { BRAND } from '../config/brand.ts';
import { APP_VERSION } from '../config/appVersion.ts';
import { githubIssueUrl, type FeedbackMessage } from '../domain/feedback.ts';

/** Satu-satunya keterangan yang ditambahkan aplikasi. Info HP pengguna tidak boleh ikut (keputusan pemilik). */
export const APP_LINE = `${BRAND.appName} ${APP_VERSION}`;

export type DirectSendResult = 'sent' | 'failed' | 'unavailable';

/**
 * Kirim langsung ke tempat penampungan masukan milik KAWAL. Servernya dibuat setelah aplikasi
 * selesai (keputusan pemilik): sambungkan di sini, layarnya sudah menangani ketiga hasil.
 */
export async function sendToServer(_message: FeedbackMessage): Promise<DirectSendResult> {
  return 'unavailable';
}

/** `false` bila tidak ada aplikasi yang bisa membukanya. */
export async function sendToGithub(message: FeedbackMessage): Promise<boolean> {
  try {
    await Linking.openURL(githubIssueUrl(BRAND.repoUrl, message));
    return true;
  } catch {
    return false;
  }
}

export async function sendToOtherApp({ title, body }: FeedbackMessage): Promise<boolean> {
  try {
    await Share.share({ title, message: `${title}\n\n${body}` });
    return true;
  } catch {
    return false;
  }
}
