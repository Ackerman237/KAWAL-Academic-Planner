export interface ReleaseAsset {
  name: string;
  url: string;
  sizeBytes: number;
}

export type ReleaseNoteKind = 'added' | 'changed' | 'fixed';

export interface ReleaseNote {
  title?: string;
  text: string;
  /** Kelompok dari judul di catatan rilis; kosong untuk rilis lama yang belum berkelompok. */
  kind?: ReleaseNoteKind;
}

/** Judul wajib di catatan rilis GitHub (docs/RELEASE.md). */
const NOTE_HEADINGS: Record<string, ReleaseNoteKind> = {
  'fitur baru': 'added',
  'yang diubah': 'changed',
  'yang diperbaiki': 'fixed',
};

export interface UpdateInfo {
  tag: string;
  version: string;
  publishedAt: string;
  notes: ReleaseNote[];
  pageUrl: string;
  apks: ReleaseAsset[];
}

export const UPDATE_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;

const MAX_NOTES = 40;
const MAX_NOTE_CHARS = 400;

export function parseVersion(raw: string): [number, number, number] | null {
  const m = /^v?(\d+)\.(\d+)(?:\.(\d+))?/.exec(raw.trim());
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)];
}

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

export function parseReleaseNotes(body: string | null | undefined): ReleaseNote[] {
  if (!body) return [];
  const notes: ReleaseNote[] = [];
  let kind: ReleaseNoteKind | undefined;
  for (const rawLine of body.split(/\r?\n/)) {
    let line = rawLine.trim();
    const heading = /^#{1,6}\s+(.*)$/.exec(line);
    if (heading) {
      kind = NOTE_HEADINGS[cleanInline(heading[1] ?? '').toLowerCase()];
      continue;
    }
    if (!line || /^(\*\*)?full changelog/i.test(line)) continue;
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
    if (kind) note.kind = kind;
    notes.push(note);
    if (notes.length >= MAX_NOTES) break;
  }
  return notes;
}

/** Butir berurutan dengan kelompok yang sama digabung, urutan catatan dipertahankan. */
export function groupReleaseNotes(notes: readonly ReleaseNote[]): { kind?: ReleaseNoteKind; notes: ReleaseNote[] }[] {
  const groups: { kind?: ReleaseNoteKind; notes: ReleaseNote[] }[] = [];
  for (const note of notes) {
    const last = groups[groups.length - 1];
    if (last && last.kind === note.kind) last.notes.push(note);
    else groups.push({ kind: note.kind, notes: [note] });
  }
  return groups;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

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
  if (lastCheckMs > nowMs) return true;
  return nowMs - lastCheckMs >= UPDATE_CHECK_INTERVAL_MS;
}

export function formatApkSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
