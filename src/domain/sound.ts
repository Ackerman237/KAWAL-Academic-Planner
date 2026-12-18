/** Peran suara: aplikasi hanya memanggil peran, paket yang menentukan bunyinya. */
export type SoundRole = 'tap' | 'done' | 'warn';

export type SoundPackId = 'mechanical' | 'arcade' | 'soft' | 'off';

export const SOUND_PACK_IDS: SoundPackId[] = ['mechanical', 'arcade', 'soft', 'off'];

export const DEFAULT_SOUND_PACK: SoundPackId = 'mechanical';

export function isSoundPackId(value: unknown): value is SoundPackId {
  return SOUND_PACK_IDS.includes(value as SoundPackId);
}
