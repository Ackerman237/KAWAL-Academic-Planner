import { base64ToBytes, bytesToBase64 } from '../../domain/base64.ts';

const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';
const APP_DATA_FOLDER = 'appDataFolder';

export interface DriveRemoteFile {
  id: string;
  name: string;
  sizeBytes: number;
  createdTime: string;
}

/** Galat HTTP dari Drive; `status` 401 berarti token kedaluwarsa. */
export class DriveHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'DriveHttpError';
    this.status = status;
  }
}

export interface DriveApiDeps {
  /** Token akses saat ini. */
  getToken: () => Promise<string>;
  /** Dipanggil setelah 401 agar token cache dibuang sebelum satu kali coba ulang. */
  onUnauthorized?: (staleToken: string) => Promise<void>;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

/**
 * Klien REST Google Drive v3 untuk folder tersembunyi aplikasi (scope drive.appdata).
 * Berkas hanya terlihat oleh aplikasi ini, tidak menyentuh Drive pribadi pengguna.
 */
export function createDriveApi(deps: DriveApiDeps) {
  const fetchFn = deps.fetchFn ?? fetch;
  const timeoutMs = deps.timeoutMs ?? 30_000;

  async function request(url: string, init: RequestInit = {}, retry = true): Promise<Response> {
    const token = await deps.getToken();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let res: Response;
    try {
      res = await fetchFn(url, {
        ...init,
        signal: controller.signal,
        headers: { ...(init.headers ?? {}), Authorization: `Bearer ${token}` },
      });
    } finally {
      clearTimeout(timer);
    }
    if (res.status === 401 && retry && deps.onUnauthorized) {
      await deps.onUnauthorized(token);
      return request(url, init, false);
    }
    if (!res.ok) {
      throw new DriveHttpError(res.status, `Drive API ${res.status}`);
    }
    return res;
  }

  /** Daftar cadangan, terbaru dulu. */
  async function list(): Promise<DriveRemoteFile[]> {
    const params = new URLSearchParams({
      spaces: APP_DATA_FOLDER,
      orderBy: 'createdTime desc',
      pageSize: '100',
      fields: 'files(id,name,size,createdTime)',
    });
    const res = await request(`${DRIVE_FILES_URL}?${params.toString()}`);
    const data = (await res.json()) as {
      files?: { id: string; name: string; size?: string; createdTime: string }[];
    };
    return (data.files ?? []).map((f) => ({
      id: f.id,
      name: f.name,
      sizeBytes: Number(f.size ?? 0),
      createdTime: f.createdTime,
    }));
  }

  /** Mengunggah byte berkas (multipart; isi dikirim base64 agar aman sebagai string). */
  async function upload(name: string, bytes: Uint8Array): Promise<string> {
    const boundary = `kawal${Date.now().toString(16)}`;
    const metadata = JSON.stringify({ name, parents: [APP_DATA_FOLDER] });
    const body =
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n` +
      `--${boundary}\r\nContent-Type: application/octet-stream\r\nContent-Transfer-Encoding: base64\r\n\r\n` +
      `${bytesToBase64(bytes)}\r\n--${boundary}--`;
    const res = await request(`${DRIVE_UPLOAD_URL}?uploadType=multipart&fields=id`, {
      method: 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body,
    });
    const { id } = (await res.json()) as { id: string };
    return id;
  }

  async function download(fileId: string): Promise<Uint8Array> {
    const res = await request(`${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}?alt=media`);
    return new Uint8Array(await res.arrayBuffer());
  }

  async function remove(fileId: string): Promise<void> {
    await request(`${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}`, { method: 'DELETE' });
  }

  return { list, upload, download, remove };
}

export type DriveApi = ReturnType<typeof createDriveApi>;

// Diekspor agar tes bisa memeriksa kontrak base64 yang sama dengan yang dikirim.
export { base64ToBytes };
