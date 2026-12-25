import { FEEDBACK_SERVER } from '../config/feedbackServer.ts';
import type { FeedbackAnswers } from '../domain/feedback.ts';

/**
 * Menambah satu baris masukan; `true` bila tersimpan. Isi kiriman hanya versi KAWAL dan jawaban
 * pengguna: info HP tidak boleh ikut (keputusan pemilik).
 */
export async function sendToServer(
  version: string,
  answers: FeedbackAnswers,
  request: typeof fetch = fetch
): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FEEDBACK_SERVER.timeoutMs);
  try {
    const response = await request(`${FEEDBACK_SERVER.url}/rest/v1/${FEEDBACK_SERVER.table}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: FEEDBACK_SERVER.publicKey,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ versi_app: version, jawaban: answers }),
      signal: controller.signal,
    });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
