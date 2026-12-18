import { DEFAULT_SOUND_PACK, isSoundPackId, type SoundPackId } from '../../domain/sound.ts';
import { appStorage } from '../storage/appStorage.ts';

const SOUND_PACK_KEY = 'app_sound_pack_v1';

/** Mengambil paket suara yang dipilih pengguna (bawaan: Mekanis). */
export function getSoundPackPreference(): SoundPackId {
  const raw = appStorage.getString(SOUND_PACK_KEY);
  return isSoundPackId(raw) ? raw : DEFAULT_SOUND_PACK;
}

/** Menyimpan paket suara pilihan pengguna. */
export function setSoundPackPreference(pack: SoundPackId): void {
  appStorage.setString(SOUND_PACK_KEY, pack);
}
