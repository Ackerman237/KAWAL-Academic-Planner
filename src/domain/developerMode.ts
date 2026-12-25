export const DEV_MODE_TAPS = 7;
export const DEV_MODE_HINT_FROM = 4;
export const DEV_MODE_TAP_GAP_MS = 2000;

export interface VersionTapState {
  count: number;
  lastAt: number;
}

export interface VersionTapResult extends VersionTapState {
  unlocked: boolean;
  hintRemaining: number | null;
}

export const INITIAL_VERSION_TAP: VersionTapState = { count: 0, lastAt: 0 };

export function registerVersionTap(prev: VersionTapState, now: number): VersionTapResult {
  const continuing = prev.count > 0 && now - prev.lastAt <= DEV_MODE_TAP_GAP_MS;
  const count = continuing ? prev.count + 1 : 1;
  if (count >= DEV_MODE_TAPS) {
    return { count: 0, lastAt: now, unlocked: true, hintRemaining: null };
  }
  return {
    count,
    lastAt: now,
    unlocked: false,
    hintRemaining: count >= DEV_MODE_HINT_FROM ? DEV_MODE_TAPS - count : null,
  };
}
