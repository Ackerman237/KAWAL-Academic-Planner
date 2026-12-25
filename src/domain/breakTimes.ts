export interface BreakTimes {
  enabled: boolean;
  startMin: number;
  endMin: number;
  fridaySpecialEnabled: boolean;
  fridayStartMin: number;
  fridayEndMin: number;
}

/** Bagian yang jam selesainya tidak lebih lambat dari jam mulai, atau null bila sah. */
export function breakTimeError(s: BreakTimes): 'regular' | 'friday' | null {
  if (!s.enabled) return null;
  if (s.endMin <= s.startMin) return 'regular';
  if (s.fridaySpecialEnabled && s.fridayEndMin <= s.fridayStartMin) return 'friday';
  return null;
}
