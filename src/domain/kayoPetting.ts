/** Aturan main saat Kayo dielus dan diketuk; angkanya dari `design-refs/kayo/contoh-pose.html`. */

export const PETTING = {
  /** Gosokan sejauh ini membuat matanya terpejam senang, lalu hatinya keluar. */
  joyAt: 70,
  heartAt: 130,
  /** Jarak gosok antara satu hati dan berikutnya. */
  heartEvery: 85,
  joyMax: 260,
  /** Senangnya luntur sekian per detik. */
  joyFade: 60,
  leanMax: 17,
  leanPerDp: 0.35,
  dizzyTaps: 4,
  dizzyWithinMs: 1300,
} as const;

export interface Petting {
  /** Miring badan, derajat. */
  lean: number;
  joy: number;
  /** Jarak gosok sejak hati terakhir. */
  sinceHeart: number;
}

export const NOT_PETTED: Petting = { lean: 0, joy: 0, sinceHeart: 0 };

export function fadeJoy(joy: number, seconds: number): number {
  return Math.max(0, joy - PETTING.joyFade * Math.max(0, seconds));
}

/** Satu geseran jari sejauh `dx`; `heart` benar bila saatnya mengeluarkan hati. */
export function rub(p: Petting, dx: number, seconds: number): Petting & { heart: boolean } {
  const far = Math.abs(dx);
  const joy = Math.min(PETTING.joyMax, fadeJoy(p.joy, seconds) + far);
  const sinceHeart = p.sinceHeart + far;
  const heart = joy > PETTING.heartAt && sinceHeart > PETTING.heartEvery;
  return {
    lean: Math.max(-PETTING.leanMax, Math.min(PETTING.leanMax, p.lean + dx * PETTING.leanPerDp)),
    joy,
    sinceHeart: heart ? 0 : sinceHeart,
    heart,
  };
}

/** Berapa milidetik lagi matanya terpejam senang setelah jari diangkat. */
export function joyLeftMs(joy: number): number {
  return Math.max(0, ((joy - PETTING.joyAt) / PETTING.joyFade) * 1000);
}

/** Catat satu ketukan; ketukan cepat yang beruntun membuatnya pusing. */
export function countTap(taps: number[], now: number): { taps: number[]; dizzy: boolean } {
  const recent = [...taps.filter((at) => now - at < PETTING.dizzyWithinMs), now];
  return recent.length >= PETTING.dizzyTaps ? { taps: [], dizzy: true } : { taps: recent, dizzy: false };
}
