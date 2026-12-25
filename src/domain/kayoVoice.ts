/** Judul notifikasi memakai suara Kayo; berkas ini hanya memilih kalimat mana yang dipakai. */
export type VoiceMoment = 'eventNow' | 'eventSoon' | 'eventLater' | 'taskNow' | 'taskSoon' | 'taskLater';

/** Batas "sebentar lagi" dalam menit; tugas butuh waktu pengerjaan, jadi batasnya lebih jauh. */
const SOON_MIN = { event: 60, task: 180 } as const;

export function voiceMoment(kind: 'event' | 'task', offsetMin: number): VoiceMoment {
  if (offsetMin <= 0) return `${kind}Now`;
  return offsetMin <= SOON_MIN[kind] ? `${kind}Soon` : `${kind}Later`;
}

/** Bunyi yang sama selalu mendapat kalimat yang sama, supaya jadwal ulang tidak mengubah isinya. */
export function pickBySeed<T>(lines: readonly T[], seed: string): T {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) hash = Math.imul(hash ^ seed.charCodeAt(i), 0x01000193);
  // Bit bawah FNV kurang teracak untuk masukan yang hanya beda satu angka.
  hash ^= hash >>> 15;
  return lines[(hash >>> 0) % lines.length]!;
}

/** Bergilir per tanggal: dua hari berurutan tidak pernah mendapat kalimat yang sama. */
export function pickByDay<T>(lines: readonly T[], date: string): T {
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
  return lines[day % lines.length]!;
}
