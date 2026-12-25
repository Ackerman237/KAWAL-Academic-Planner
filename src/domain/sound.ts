export type SoundRole = 'tap' | 'done' | 'warn';

export type SoundPackId = 'marimba' | 'digital' | 'kaca' | 'main' | 'soft' | 'bubble' | 'off';

/** Urutan di layar Efek suara; bawaannya paling atas. */
export const SOUND_PACK_IDS: SoundPackId[] = ['digital', 'marimba', 'kaca', 'main', 'soft', 'bubble', 'off'];

export const DEFAULT_SOUND_PACK: SoundPackId = 'digital';

export function isSoundPackId(value: unknown): value is SoundPackId {
  return SOUND_PACK_IDS.includes(value as SoundPackId);
}
