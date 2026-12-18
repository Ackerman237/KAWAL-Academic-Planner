/**
 * Logika murni pembaruan aplikasi: membaca rilis GitHub, membandingkan versi, memilih APK,
 * dan memutuskan kapan popup muncul. Tanpa jaringan/penyimpanan supaya bisa diuji langsung.
 */

export interface ReleaseAsset {
  name: string;
  url: string;
  sizeBytes: number;
}

export interface ReleaseNote {
  /** Judul tebal di awal poin (mis. "Mode Gelap"), bila ada. */
  title?: string;
  text: string;
}

export interface UpdateInfo {
  /** Tag rilis apa adanya, mis. "v1.1.0". */
  tag: string;
  /** Versi tanpa awalan "v", mis. "1.1.0". */
  version: string;
  publishedAt: string;
  notes: ReleaseNote[];
  pageUrl: string;
  apks: ReleaseAsset[];
}

/** Jeda minimum antar pengecekan otomatis. */
export const UPDATE_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;

const MAX_NOTES = 40;
const MAX_NOTE_CHARS = 400;

export function parseVersion(raw: string): [number, number, number] | null {
  const m = /^v?(\d+)\.(\d+)(?:\.(\d+))?/.exec(raw.trim());
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)];
}

/** true bila `remote` lebih baru dari `installed`. Versi yang tak terbaca dianggap bukan pembaruan. */
export function isNewerVersion(remote: string, installed: string): boolean {
  const a = parseVersion(remote);
  const b = parseVersion(installed);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x !== y) return x > y;
  }
  return false;
}

/** Alamat API rilis terbaru dari alamat repositori GitHub. */
export function latestReleaseApiUrl(repoUrl: string): string | null {
  const m = /^https:\/\/github\.com\/([^/\s]+)\/([^/\s]+?)\/?$/.exec(repoUrl.trim());
  return m ? `https://api.github.com/repos/${m[1]}/${m[2]}/releases/latest` : null;
}

function cleanInline(s: string): string {
  return s
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Mengubah isi rilis (markdown) menjadi daftar poin sederhana. */
export function parseReleaseNotes(body: string | null | undefined): ReleaseNote[] {
  if (!body) return [];
  const notes: ReleaseNote[] = [];
  for (const rawLine of body.split(/\r?\n/)) {
    let line = rawLine.trim();
    if (!line || /^#{1,6}\s/.test(line) || /^(\*\*)?full changelog/i.test(line)) continue;
    line = line.replace(/^(?:[-*+•]\s+|\d+[.)]\s+)/, '');
    const lead = /^\*\*(.+?)\*\*\s*[:：-]?\s*(.*)$/.exec(line);
    let note: ReleaseNote;
    if (lead) {
      const title = cleanInline(lead[1] ?? '').replace(/[:：]\s*$/, '');
      const text = cleanInline((lead[2] ?? '').replace(/\*\*/g, ''));
      note = title ? (text ? { title, text } : { text: title }) : { text };
    } else {
      note = { text: cleanInline(line.replace(/\*\*/g, '')) };
    }
    if (!note.text) continue;
    note.text = note.text.slice(0, MAX_NOTE_CHARS);
    notes.push(note);
    if (notes.length >= MAX_NOTES) break;
  }
  return notes;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

/**
 * Membaca respons `releases/latest` GitHub. Hanya menerima alamat di dalam repositori sendiri,
 * sehingga isi rilis tidak bisa mengarahkan unduhan ke tempat lain.
 */
export function parseLatestRelease(json: unknown, repoUrl: string): UpdateInfo | null {
  if (!isRecord(json) || typeof json.tag_name !== 'string') return null;
  if (json.draft === true || json.prerelease === true) return null;
  const version = parseVersion(json.tag_name) ? json.tag_name.replace(/^v/i, '') : null;
  if (!version) return null;

  const base = repoUrl.replace(/\/$/, '');
  const pageUrl =
    typeof json.html_url === 'string' && json.html_url.startsWith(`${base}/`)
      ? json.html_url
      : `${base}/releases/latest`;

  const apks: ReleaseAsset[] = [];
  if (Array.isArray(json.assets)) {
    for (const a of json.assets) {
      if (!isRecord(a) || typeof a.name !== 'string' || typeof a.browser_download_url !== 'string') continue;
      if (!/\.apk$/i.test(a.name)) continue;
      if (!a.browser_download_url.startsWith(`${base}/releases/download/`)) continue;
      apks.push({
        name: a.name,
        url: a.browser_download_url,
        sizeBytes: typeof a.size === 'number' && a.size > 0 ? a.size : 0,
      });
    }
  }

  return {
    tag: json.tag_name,
    version,
    publishedAt: typeof json.published_at === 'string' ? json.published_at : '',
    notes: parseReleaseNotes(typeof json.body === 'string' ? json.body : ''),
    pageUrl,
    apks,
  };
}

/**
 * Memilih APK sesuai CPU HP: arm64 untuk HP 64-bit, armv7 untuk HP 32-bit, selain itu universal.
 * Kalau nama berkas tidak mengikuti pola, jatuh ke berkas yang tersedia.
 */
export function pickApkAsset(apks: readonly ReleaseAsset[], abis: readonly string[]): ReleaseAsset | null {
  if (apks.length === 0) return null;
  const find = (needle: string) => apks.find((a) => a.name.toLowerCase().includes(needle));
  const universal = find('universal');
  if (abis.includes('arm64-v8a')) return find('arm64') ?? universal ?? apks[0] ?? null;
  if (abis.includes('armeabi-v7a')) return find('armv7') ?? universal ?? apks[0] ?? null;
  return universal ?? apks[0] ?? null;
}

export function shouldRunAutoCheck(lastCheckMs: number | null, nowMs: number): boolean {
  if (lastCheckMs === null || !Number.isFinite(lastCheckMs)) return true;
  // Jam HP yang mundur tidak boleh membuat pengecekan terkunci.
  if (lastCheckMs > nowMs) return true;
  return nowMs - lastCheckMs >= UPDATE_CHECK_INTERVAL_MS;
}

/** 3.5 MB; kosong bila ukuran tidak diketahui. */
export function formatApkSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
