import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getDriveAccountInfo,
  connectGoogleDrive,
  disconnectGoogleDrive,
  restoreDriveSession,
  listDriveBackups,
  uploadBackupToDrive,
  getDriveBackupContent,
  setDriveBackend,
  type DriveBackend,
  type DriveBackupFileItem,
} from '../src/services/driveService.ts';
import { createDriveApi, DriveHttpError } from '../src/services/drive/driveApi.ts';
import { bytesToBase64 } from '../src/domain/base64.ts';

/** Drive tiruan di memori; createdTime bertambah tiap unggah agar urutannya pasti. */
function memoryBackend(opts: { signInResult?: { email: string } | null; failWith?: Error } = {}) {
  const files = new Map<string, { item: DriveBackupFileItem; bytes: Uint8Array }>();
  let n = 0;
  let signedIn = false;
  const backend: DriveBackend = {
    async signIn() {
      if (opts.failWith) throw opts.failWith;
      const r = opts.signInResult === undefined ? { email: 'test.user@kampus.id' } : opts.signInResult;
      signedIn = r !== null;
      return r;
    },
    async signInSilently() {
      return signedIn ? { email: 'test.user@kampus.id' } : null;
    },
    async signOut() {
      signedIn = false;
    },
    async list() {
      return [...files.values()].map((f) => f.item);
    },
    async upload(name, bytes) {
      n += 1;
      const id = `f${n}`;
      files.set(id, {
        item: { id, name, sizeBytes: bytes.length, createdTime: new Date(1_700_000_000_000 + n * 1000).toISOString() },
        bytes,
      });
      return id;
    },
    async download(id) {
      const f = files.get(id);
      if (!f) throw new Error('missing');
      return f.bytes;
    },
    async remove(id) {
      files.delete(id);
    },
  };
  return { backend, files };
}

test('driveService: connect, restore session and disconnect lifecycle', async () => {
  const { backend } = memoryBackend();
  setDriveBackend(backend);

  assert.equal(getDriveAccountInfo().isConnected, false);

  const acc = await connectGoogleDrive();
  assert.equal(acc.isConnected, true);
  assert.equal(acc.email, 'test.user@kampus.id');

  // Sesi dipulihkan tanpa dialog setelah akun dilupakan di memori
  setDriveBackend(backend);
  const restored = await restoreDriveSession();
  assert.equal(restored.isConnected, true);

  await disconnectGoogleDrive();
  assert.equal(getDriveAccountInfo().isConnected, false);
  assert.equal(getDriveAccountInfo().email, undefined);
  setDriveBackend(null);
});

test('driveService: user cancelling the Google dialog leaves account disconnected without error', async () => {
  setDriveBackend(memoryBackend({ signInResult: null }).backend);
  const acc = await connectGoogleDrive();
  assert.equal(acc.isConnected, false);
  setDriveBackend(null);
});

test('driveService: sign-in failure surfaces a readable error', async () => {
  setDriveBackend(memoryBackend({ failWith: new Error('DEVELOPER_ERROR') }).backend);
  await assert.rejects(connectGoogleDrive(), /Gagal menghubungkan/);
  setDriveBackend(null);
});

test('driveService: operations require a connected account', async () => {
  setDriveBackend(memoryBackend().backend);
  await assert.rejects(listDriveBackups(), /belum terhubung/);
  await assert.rejects(uploadBackupToDrive(new Uint8Array([1])), /belum terhubung/);
  setDriveBackend(null);
});

test('driveService: upload keeps 3 newest versions, newest first, bytes round-trip', async () => {
  const { backend, files } = memoryBackend();
  setDriveBackend(backend);
  await connectGoogleDrive();

  for (let i = 1; i <= 4; i++) {
    await uploadBackupToDrive(new Uint8Array([i, i, i]), `backup-${i}.kbk`);
  }

  const list = await listDriveBackups();
  assert.equal(list.length, 3);
  assert.equal(files.size, 3);
  assert.equal(list[0]!.name, 'backup-4.kbk');
  assert.deepEqual(list.map((f) => f.name), ['backup-4.kbk', 'backup-3.kbk', 'backup-2.kbk']);

  const bytes = await getDriveBackupContent(list[0]!.id);
  assert.deepEqual(bytes, new Uint8Array([4, 4, 4]));
  setDriveBackend(null);
});

test('driveService: HTTP errors map to Indonesian messages', async () => {
  const { backend } = memoryBackend();
  backend.list = async () => {
    throw new DriveHttpError(403, 'Drive API 403');
  };
  setDriveBackend(backend);
  await connectGoogleDrive();
  await assert.rejects(listDriveBackups(), /ditolak/);

  backend.list = async () => {
    throw new DriveHttpError(401, 'Drive API 401');
  };
  await assert.rejects(listDriveBackups(), /Sesi Google habis/);

  backend.list = async () => {
    throw new TypeError('Network request failed');
  };
  await assert.rejects(listDriveBackups(), /koneksi internet/);
  setDriveBackend(null);
});

// ---- klien REST ----

function fakeFetch(responses: { status: number; json?: unknown; bytes?: Uint8Array }[]) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fn = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const r = responses.shift()!;
    return {
      ok: r.status >= 200 && r.status < 300,
      status: r.status,
      json: async () => r.json,
      arrayBuffer: async () => (r.bytes ?? new Uint8Array()).buffer,
    } as unknown as Response;
  }) as unknown as typeof fetch;
  return { fn, calls };
}

test('driveApi: list queries the app data folder with bearer token and maps fields', async () => {
  const { fn, calls } = fakeFetch([
    { status: 200, json: { files: [{ id: 'a', name: 'x.kbk', size: '123', createdTime: '2026-01-01T00:00:00Z' }] } },
  ]);
  const api = createDriveApi({ getToken: async () => 'tok', fetchFn: fn });
  const files = await api.list();

  assert.deepEqual(files, [{ id: 'a', name: 'x.kbk', sizeBytes: 123, createdTime: '2026-01-01T00:00:00Z' }]);
  assert.match(calls[0]!.url, /spaces=appDataFolder/);
  assert.equal((calls[0]!.init.headers as Record<string, string>).Authorization, 'Bearer tok');
});

test('driveApi: upload sends multipart with appDataFolder parent and base64 payload', async () => {
  const { fn, calls } = fakeFetch([{ status: 200, json: { id: 'new1' } }]);
  const api = createDriveApi({ getToken: async () => 'tok', fetchFn: fn });
  const payload = new Uint8Array([0, 255, 128, 7, 9]);
  const id = await api.upload('kawal-backup.kbk', payload);

  assert.equal(id, 'new1');
  const body = calls[0]!.init.body as string;
  assert.match(calls[0]!.url, /uploadType=multipart/);
  assert.match(body, /"parents":\["appDataFolder"\]/);
  assert.match(body, /"name":"kawal-backup.kbk"/);
  assert.ok(body.includes(bytesToBase64(payload)));
  assert.match(
    (calls[0]!.init.headers as Record<string, string>)['Content-Type']!,
    /^multipart\/related; boundary=/
  );
});

test('driveApi: download returns raw bytes', async () => {
  const bytes = new Uint8Array([1, 2, 3, 250]);
  const { fn, calls } = fakeFetch([{ status: 200, bytes }]);
  const api = createDriveApi({ getToken: async () => 'tok', fetchFn: fn });
  assert.deepEqual(await api.download('abc'), bytes);
  assert.match(calls[0]!.url, /files\/abc\?alt=media/);
});

test('driveApi: 401 invalidates the token and retries exactly once', async () => {
  const { fn, calls } = fakeFetch([{ status: 401 }, { status: 200, json: { files: [] } }]);
  const stale: string[] = [];
  let tokenN = 0;
  const api = createDriveApi({
    getToken: async () => `tok${++tokenN}`,
    onUnauthorized: async (t) => {
      stale.push(t);
    },
    fetchFn: fn,
  });
  assert.deepEqual(await api.list(), []);
  assert.deepEqual(stale, ['tok1']);
  assert.equal((calls[1]!.init.headers as Record<string, string>).Authorization, 'Bearer tok2');

  const again = fakeFetch([{ status: 401 }, { status: 401 }]);
  const api2 = createDriveApi({ getToken: async () => 't', onUnauthorized: async () => {}, fetchFn: again.fn });
  await assert.rejects(api2.list(), (e: unknown) => e instanceof DriveHttpError && e.status === 401);
  assert.equal(again.calls.length, 2);
});

test('driveApi: non-OK responses throw DriveHttpError with status', async () => {
  const { fn } = fakeFetch([{ status: 403 }]);
  const api = createDriveApi({ getToken: async () => 't', fetchFn: fn });
  await assert.rejects(api.list(), (e: unknown) => e instanceof DriveHttpError && e.status === 403);
});
