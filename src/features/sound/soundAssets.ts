import type { SoundPackId, SoundRole } from '../../domain/sound.ts';

/**
 * Peta paket -> peran -> berkas suara. `require` harus statis agar Metro mengemas berkasnya.
 * Paket 'off' sengaja tidak punya berkas.
 */
export const SOUND_ASSETS: Record<Exclude<SoundPackId, 'off'>, Record<SoundRole, number>> = {
  mechanical: {
    tap: require('../../../assets/sounds/tap-klik.wav'),
    done: require('../../../assets/sounds/selesai-stempel.wav'),
    warn: require('../../../assets/sounds/peringatan-duk.wav'),
  },
  arcade: {
    tap: require('../../../assets/sounds/tap-blip.wav'),
    done: require('../../../assets/sounds/selesai-koin.wav'),
    warn: require('../../../assets/sounds/peringatan-bonk.wav'),
  },
  soft: {
    tap: require('../../../assets/sounds/tap-pop.wav'),
    done: require('../../../assets/sounds/selesai-marimba.wav'),
    warn: require('../../../assets/sounds/peringatan-duk.wav'),
  },
};
