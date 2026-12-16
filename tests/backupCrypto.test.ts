import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  encodeKbk,
  decodeKbk,
  peekKbkHeader,
  KBK_ENCRYPTED_HEADER_BYTES,
  type KdfParams,
} from '../src/domain/backupCrypto.ts';
import { CURRENT_SCHEMA_VERSION, MAX_BACKUP_BYTES } from '../src/domain/backup.ts';

// Parameter ringan agar tes cepat; format dan alur identik dengan produksi.
const FAST_KDF: KdfParams = { log2N: 10, r: 8, p: 1 };
const JSON_TEXT = JSON.stringify({ halo: 'dünia 📚', n: [1, 2, 3] });
const PASSWORD = 'kata-sandi-rahasia';

async function sealed(password = PASSWORD): Promise<Uint8Array> {
  const res = await encodeKbk(JSON_TEXT, CURRENT_SCHEMA_VERSION, password, FAST_KDF);
  assert.equal(res.ok, true);
  return res.ok ? res.bytes : new Uint8Array();
}

test('kbk: round-trip polos', async () => {
  const enc = await encodeKbk(JSON_TEXT, CURRENT_SCHEMA_VERSION);
  assert.ok(enc.ok);
  if (!enc.ok) return;
  assert.deepEqual(peekKbkHeader(enc.bytes), { encrypted: false, schemaVersion: CURRENT_SCHEMA_VERSION });
  const dec = await decodeKbk(enc.bytes);
  assert.ok(dec.ok);
  if (dec.ok) {
    assert.equal(dec.json, JSON_TEXT);
    assert.equal(dec.encrypted, false);
  }
});

test('kbk: round-trip terenkripsi, plaintext tidak muncul di berkas', async () => {
  const bytes = await sealed();
  assert.deepEqual(peekKbkHeader(bytes), { encrypted: true, schemaVersion: CURRENT_SCHEMA_VERSION });
  assert.equal(Buffer.from(bytes).includes(Buffer.from('dünia')), false);
  const dec = await decodeKbk(bytes, PASSWORD);
  assert.ok(dec.ok);
  if (dec.ok) assert.equal(dec.json, JSON_TEXT);
});

test('kbk: dua enkripsi dengan password sama menghasilkan berkas berbeda (salt/nonce acak)', async () => {
  const a = await sealed();
  const b = await sealed();
  assert.notDeepEqual(a, b);
});

test('kbk: password salah ditolak', async () => {
  const dec = await decodeKbk(await sealed(), 'password-lain-123');
  assert.equal(dec.ok, false);
  if (!dec.ok) assert.equal(dec.error, 'wrongPasswordOrCorrupt');
});

test('kbk: berkas terenkripsi tanpa password ditolak', async () => {
  const dec = await decodeKbk(await sealed());
  assert.equal(dec.ok, false);
  if (!dec.ok) assert.equal(dec.error, 'passwordRequired');
});

test('kbk: ciphertext diubah satu bit ditolak', async () => {
  const bytes = await sealed();
  bytes[bytes.length - 1] ^= 0x01;
  const dec = await decodeKbk(bytes, PASSWORD);
  assert.equal(dec.ok, false);
  if (!dec.ok) assert.equal(dec.error, 'wrongPasswordOrCorrupt');
});

test('kbk: header diubah (salt, parameter KDF) ditolak karena menjadi AAD / kunci berbeda', async () => {
  for (const offset of [12, 28, 9]) {
    const bytes = await sealed();
    bytes[offset] ^= 0x01;
    const dec = await decodeKbk(bytes, PASSWORD);
    assert.equal(dec.ok, false, `offset ${offset}`);
  }
});

test('kbk: menurunkan schemaVersion di header tidak lolos autentikasi', async () => {
  const bytes = await sealed();
  bytes[7] = 0; // schemaVersion 1 -> 0
  const dec = await decodeKbk(bytes, PASSWORD);
  assert.equal(dec.ok, false);
  if (!dec.ok) assert.equal(dec.error, 'wrongPasswordOrCorrupt');
});

test('kbk: berkas terpotong ditolak', async () => {
  const bytes = await sealed();
  const cut = await decodeKbk(bytes.subarray(0, KBK_ENCRYPTED_HEADER_BYTES + 5), PASSWORD);
  assert.equal(cut.ok, false);
  if (!cut.ok) assert.equal(cut.error, 'truncated');

  const cutMore = await decodeKbk(bytes.subarray(0, bytes.length - 3), PASSWORD);
  assert.equal(cutMore.ok, false);

  const tiny = await decodeKbk(new Uint8Array([0x4b, 0x42]));
  assert.equal(tiny.ok, false);
  if (!tiny.ok) assert.equal(tiny.error, 'truncated');
});

test('kbk: bukan berkas .kbk (magic salah, JSON polos lama) ditolak', async () => {
  const text = await decodeKbk(new TextEncoder().encode('{"magic":"APP_BACKUP_V1","schemaVersion":1}'));
  assert.equal(text.ok, false);
  if (!text.ok) assert.equal(text.error, 'notBackup');
});

test('kbk: versi format atau flag tidak dikenal ditolak', async () => {
  const bytes = await sealed();
  const badFormat = bytes.slice();
  badFormat[4] = 9;
  const r1 = await decodeKbk(badFormat, PASSWORD);
  assert.ok(!r1.ok && r1.error === 'unsupportedFormat');

  const badFlag = bytes.slice();
  badFlag[5] = 7;
  const r2 = await decodeKbk(badFlag, PASSWORD);
  assert.ok(!r2.ok && r2.error === 'unsupportedFormat');
});

test('kbk: parameter KDF berlebihan dari berkas rekaan ditolak sebelum menghitung', async () => {
  const bytes = await sealed();
  bytes[9] = 30; // log2N = 30 -> 1 GB+
  const dec = await decodeKbk(bytes, PASSWORD);
  assert.ok(!dec.ok && dec.error === 'unsupportedFormat');
});

test('kbk: schemaVersion lebih baru ditolak tanpa meminta password, polos maupun terenkripsi', async () => {
  const newer = CURRENT_SCHEMA_VERSION + 1;
  const plain = await encodeKbk(JSON_TEXT, newer);
  assert.ok(plain.ok);
  if (plain.ok) {
    const dec = await decodeKbk(plain.bytes);
    assert.ok(!dec.ok && dec.error === 'newerSchema');
  }
  const enc = await encodeKbk(JSON_TEXT, newer, PASSWORD, FAST_KDF);
  assert.ok(enc.ok);
  if (enc.ok) {
    const dec = await decodeKbk(enc.bytes); // tanpa password
    assert.ok(!dec.ok && dec.error === 'newerSchema');
  }
});

test('kbk: berkas melebihi 25 MB ditolak saat dibaca dan saat dibuat', async () => {
  const big = new Uint8Array(MAX_BACKUP_BYTES + 1);
  const dec = await decodeKbk(big);
  assert.ok(!dec.ok && dec.error === 'tooBig');

  const enc = await encodeKbk('x'.repeat(MAX_BACKUP_BYTES), CURRENT_SCHEMA_VERSION);
  assert.ok(!enc.ok && enc.error === 'tooBig');
});
