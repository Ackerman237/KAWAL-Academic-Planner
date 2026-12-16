import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { scryptAsync } from '@noble/hashes/scrypt.js';
import i18n from '../i18n/index.ts';
import { CURRENT_SCHEMA_VERSION, MAX_BACKUP_BYTES } from './backup.ts';
import { randomBytes } from './randomBytes.ts';

/**
 * Format berkas cadangan `.kbk` (semua angka big-endian):
 *
 *  0..3   magic "KBK1"
 *  4      versi format (1)
 *  5      flag: 0 = polos, 1 = terenkripsi
 *  6..7   schemaVersion data (uint16), terbaca TANPA password
 *  --- hanya bila terenkripsi ---
 *  8      id KDF (1 = scrypt)
 *  9      log2(N)
 *  10     r
 *  11     p
 *  12..27 salt (16 byte)
 *  28..51 nonce XChaCha20 (24 byte)
 *  --- payload ---
 *  polos:       JSON envelope UTF-8
 *  terenkripsi: ciphertext + tag Poly1305 (16 byte); seluruh header menjadi AAD
 */
export const KBK_MAGIC = [0x4b, 0x42, 0x4b, 0x31] as const; // "KBK1"
export const KBK_FORMAT_VERSION = 1;
export const KBK_PLAIN_HEADER_BYTES = 8;
export const KBK_ENCRYPTED_HEADER_BYTES = 52;

const FLAG_PLAIN = 0;
const FLAG_ENCRYPTED = 1;
const KDF_SCRYPT = 1;
const SALT_BYTES = 16;
const NONCE_BYTES = 24;
const KEY_BYTES = 32;
const TAG_BYTES = 16;

export interface KdfParams {
  log2N: number;
  r: number;
  p: number;
}

/** scrypt N=2^13, r=8, p=1 (~8 MB). JS murni di Hermes: N=2^15 diukur >20 detik di perangkat uji. Disimpan di header, jadi bisa disetel tanpa memutus berkas lama. */
export const DEFAULT_KDF: KdfParams = { log2N: 13, r: 8, p: 1 };
/** Batas atas parameter dari berkas tak tepercaya, agar berkas rekaan tidak menghabiskan memori. */
const MAX_LOG2N = 16;
const MAX_R = 16;
const MAX_P = 4;

export type KbkError =
  | 'tooBig'
  | 'notBackup'
  | 'truncated'
  | 'unsupportedFormat'
  | 'newerSchema'
  | 'passwordRequired'
  | 'wrongPasswordOrCorrupt';

export type EncodeKbkResult = { ok: true; bytes: Uint8Array } | { ok: false; error: KbkError; message: string };
export type DecodeKbkResult =
  | { ok: true; json: string; encrypted: boolean; schemaVersion: number }
  | { ok: false; error: KbkError; message: string };

function fail(error: KbkError, message?: string): { ok: false; error: KbkError; message: string } {
  const keys: Record<KbkError, string> = {
    tooBig: 'validation.backupTooBig',
    notBackup: 'validation.kbkNotBackup',
    truncated: 'validation.kbkTruncated',
    unsupportedFormat: 'validation.kbkFormat',
    newerSchema: 'validation.backupNewer',
    passwordRequired: 'validation.kbkNeedsPassword',
    wrongPasswordOrCorrupt: 'validation.kbkWrongPassword',
  };
  return { ok: false, error, message: message ?? i18n.t(keys[error]) };
}

async function deriveKey(password: string, salt: Uint8Array, kdf: KdfParams): Promise<Uint8Array> {
  return scryptAsync(password.normalize('NFKC'), salt, {
    N: 2 ** kdf.log2N,
    r: kdf.r,
    p: kdf.p,
    dkLen: KEY_BYTES,
  });
}

function writeBaseHeader(header: Uint8Array, flag: number, schemaVersion: number): void {
  header.set(KBK_MAGIC, 0);
  header[4] = KBK_FORMAT_VERSION;
  header[5] = flag;
  header[6] = (schemaVersion >> 8) & 0xff;
  header[7] = schemaVersion & 0xff;
}

/**
 * Membungkus JSON envelope menjadi berkas `.kbk`.
 * Tanpa `password` hasilnya polos; dengan `password` dienkripsi XChaCha20-Poly1305.
 */
export async function encodeKbk(
  json: string,
  schemaVersion: number,
  password?: string,
  kdf: KdfParams = DEFAULT_KDF
): Promise<EncodeKbkResult> {
  const payload = new TextEncoder().encode(json);

  if (!password) {
    const out = new Uint8Array(KBK_PLAIN_HEADER_BYTES + payload.length);
    writeBaseHeader(out, FLAG_PLAIN, schemaVersion);
    out.set(payload, KBK_PLAIN_HEADER_BYTES);
    if (out.length > MAX_BACKUP_BYTES) {
      return fail('tooBig', i18n.t('validation.backupTooBig', { size: (out.length / (1024 * 1024)).toFixed(1) }));
    }
    return { ok: true, bytes: out };
  }

  const header = new Uint8Array(KBK_ENCRYPTED_HEADER_BYTES);
  writeBaseHeader(header, FLAG_ENCRYPTED, schemaVersion);
  header[8] = KDF_SCRYPT;
  header[9] = kdf.log2N;
  header[10] = kdf.r;
  header[11] = kdf.p;
  header.set(randomBytes(SALT_BYTES), 12);
  header.set(randomBytes(NONCE_BYTES), 28);

  const key = await deriveKey(password, header.subarray(12, 12 + SALT_BYTES), kdf);
  const cipher = xchacha20poly1305(key, header.subarray(28, 28 + NONCE_BYTES), header);
  const sealed = cipher.encrypt(payload);

  const out = new Uint8Array(header.length + sealed.length);
  out.set(header, 0);
  out.set(sealed, header.length);
  if (out.length > MAX_BACKUP_BYTES) {
    return fail('tooBig', i18n.t('validation.backupTooBig', { size: (out.length / (1024 * 1024)).toFixed(1) }));
  }
  return { ok: true, bytes: out };
}

/** Membaca versi skema dari header tanpa password; null bila bukan berkas .kbk. */
export function peekKbkHeader(
  bytes: Uint8Array
): { encrypted: boolean; schemaVersion: number } | null {
  if (bytes.length < KBK_PLAIN_HEADER_BYTES) return null;
  for (let i = 0; i < KBK_MAGIC.length; i++) {
    if (bytes[i] !== KBK_MAGIC[i]) return null;
  }
  return { encrypted: bytes[5] === FLAG_ENCRYPTED, schemaVersion: ((bytes[6] ?? 0) << 8) | (bytes[7] ?? 0) };
}

/**
 * Membuka berkas `.kbk` menjadi JSON envelope. Urutan penolakan: ukuran, magic, terpotong,
 * versi format/flag, schemaVersion lebih baru (sebelum meminta password), password, autentikasi.
 */
export async function decodeKbk(bytes: Uint8Array, password?: string): Promise<DecodeKbkResult> {
  if (bytes.length > MAX_BACKUP_BYTES) {
    return fail('tooBig', i18n.t('validation.backupTooBig', { size: (bytes.length / (1024 * 1024)).toFixed(1) }));
  }

  const head = peekKbkHeader(bytes);
  if (!head) {
    return fail(bytes.length < KBK_PLAIN_HEADER_BYTES ? 'truncated' : 'notBackup');
  }
  const flag = bytes[5];
  if (bytes[4] !== KBK_FORMAT_VERSION || (flag !== FLAG_PLAIN && flag !== FLAG_ENCRYPTED)) {
    return fail('unsupportedFormat');
  }

  // Tolak versi skema lebih baru sebelum meminta password.
  if (head.schemaVersion > CURRENT_SCHEMA_VERSION) {
    return fail('newerSchema', i18n.t('validation.backupNewer', { version: head.schemaVersion }));
  }

  if (flag === FLAG_PLAIN) {
    const json = new TextDecoder().decode(bytes.subarray(KBK_PLAIN_HEADER_BYTES));
    return { ok: true, json, encrypted: false, schemaVersion: head.schemaVersion };
  }

  if (bytes.length < KBK_ENCRYPTED_HEADER_BYTES + TAG_BYTES) return fail('truncated');
  if (bytes[8] !== KDF_SCRYPT) return fail('unsupportedFormat');
  const kdf: KdfParams = { log2N: bytes[9] ?? 0, r: bytes[10] ?? 0, p: bytes[11] ?? 0 };
  if (
    kdf.log2N < 1 || kdf.log2N > MAX_LOG2N ||
    kdf.r < 1 || kdf.r > MAX_R ||
    kdf.p < 1 || kdf.p > MAX_P
  ) {
    return fail('unsupportedFormat');
  }
  if (!password) return fail('passwordRequired');

  const header = bytes.subarray(0, KBK_ENCRYPTED_HEADER_BYTES);
  try {
    const key = await deriveKey(password, header.subarray(12, 12 + SALT_BYTES), kdf);
    const cipher = xchacha20poly1305(key, header.subarray(28, 28 + NONCE_BYTES), header);
    const plain = cipher.decrypt(bytes.subarray(KBK_ENCRYPTED_HEADER_BYTES));
    return { ok: true, json: new TextDecoder().decode(plain), encrypted: true, schemaVersion: head.schemaVersion };
  } catch {
    // Password salah, header diubah, dan ciphertext rusak tidak bisa dibedakan secara kripto.
    return fail('wrongPasswordOrCorrupt');
  }
}
