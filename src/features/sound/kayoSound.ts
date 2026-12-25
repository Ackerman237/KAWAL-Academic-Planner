import { getSoundPackPreference } from '../../data/repositories/soundRepo.ts';
import { createPlayer, type PlayerLike } from './soundEngine.ts';

export interface KayoSound {
  /**
   * Bunyikan dari awal. Selesai begitu suaranya benar-benar terdengar, supaya gambarnya mulai
   * bersamaan; tanpa suara, langsung selesai setelah batas tunggu. Tidak pernah gagal.
   */
  begin: () => Promise<void>;
  play: (from: number) => void;
  pause: () => void;
  release: () => void;
}

/** Animasi tidak menunggu suaranya lebih lama dari ini. */
const WAIT_MS = 900;
const POLL_MS = 25;
/** Batas menunggu bunyi pertama benar-benar keluar. */
const HEARD_MS = 300;
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Jalur suara animasi Kayo. Diam bila efek suara dimatikan. */
export function createKayoSound(track: 'opening' | 'story'): KayoSound {
  let player: PlayerLike | null = null;
  let released = false;
  let ticket = 0;

  const load = async () => {
    if (getSoundPackPreference() === 'off') return;
    const { KAYO_TRACKS } = require('./soundAssets.ts');
    const made = await createPlayer(KAYO_TRACKS[track]);
    if (released) {
      made?.remove();
      return;
    }
    player = made;
    while (player && !player.isLoaded && !released) await sleep(POLL_MS);
  };

  const ready = Promise.race([load().catch(() => undefined), sleep(WAIT_MS)]);

  return {
    begin: async () => {
      await ready;
      const current = player;
      if (!current || released) return;
      try {
        current.play();
        const until = Date.now() + HEARD_MS;
        while (!released && current.currentTime <= 0 && Date.now() < until) await sleep(POLL_MS / 2);
      } catch {
      }
    },
    play: (from) => {
      const current = player;
      if (!current) return;
      const mine = ++ticket;
      try {
        void Promise.resolve(current.seekTo(from))
          .then(() => {
            if (mine === ticket && !released) current.play();
          })
          .catch(() => undefined);
      } catch {
      }
    },
    pause: () => {
      ticket++;
      try {
        player?.pause();
      } catch {
      }
    },
    release: () => {
      released = true;
      ticket++;
      try {
        player?.pause();
        player?.remove();
      } catch {
      }
      player = null;
    },
  };
}
