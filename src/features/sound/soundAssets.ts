import type { SoundPackId, SoundRole } from '../../domain/sound.ts';

// Asal dan lisensi tiap berkas: assets/sounds/SUMBER.md.
export const SOUND_ASSETS: Record<Exclude<SoundPackId, 'off'>, Record<SoundRole, number>> = {
  marimba: {
    tap: require('../../../assets/sounds/marimba-tap.wav'),
    done: require('../../../assets/sounds/marimba-done.wav'),
    warn: require('../../../assets/sounds/marimba-warn.wav'),
  },
  digital: {
    tap: require('../../../assets/sounds/digital-tap.wav'),
    done: require('../../../assets/sounds/digital-done.wav'),
    warn: require('../../../assets/sounds/digital-warn.wav'),
  },
  kaca: {
    tap: require('../../../assets/sounds/kaca-tap.wav'),
    done: require('../../../assets/sounds/kaca-done.wav'),
    warn: require('../../../assets/sounds/kaca-warn.wav'),
  },
  main: {
    tap: require('../../../assets/sounds/main-tap.wav'),
    done: require('../../../assets/sounds/main-done.wav'),
    warn: require('../../../assets/sounds/main-warn.wav'),
  },
  soft: {
    tap: require('../../../assets/sounds/soft-tap.wav'),
    done: require('../../../assets/sounds/soft-done.wav'),
    warn: require('../../../assets/sounds/soft-warn.wav'),
  },
  bubble: {
    tap: require('../../../assets/sounds/bubble-tap.wav'),
    done: require('../../../assets/sounds/bubble-done.wav'),
    warn: require('../../../assets/sounds/bubble-warn.wav'),
  },
};
