import type { SoundPackId, SoundRole } from '../../domain/sound.ts';
import { getSoundPackPreference } from '../../data/repositories/soundRepo.ts';

/**
 * Mesin suara NON-hook: bisa dipanggil dari komponen maupun handler.
 * - Satu suara pada satu waktu: suara baru langsung memotong yang sebelumnya,
 *   jadi ketukan tombol tidak bertumpuk dengan suara "selesai".
 * - Semua pemutar dibuat di muka (warmUpSounds) agar suara pertama tidak tertunda
 *   oleh pembuatan/pemuatan berkas.
 * - Gagal diam-diam (tanpa suara) bila modul audio tidak tersedia, mis. saat tes di Node.
 */
interface PlayerLike {
  play: () => void;
  pause: () => void;
  seekTo: (seconds: number) => unknown;
}

const PACKS: readonly Exclude<SoundPackId, 'off'>[] = ['mechanical', 'arcade', 'soft'];
const ROLES: readonly SoundRole[] = ['tap', 'done', 'warn'];

const players = new Map<string, PlayerLike>();
let playTicket = 0;

function getPlayer(pack: Exclude<SoundPackId, 'off'>, role: SoundRole): PlayerLike | null {
  const key = pack + ':' + role;
  const cached = players.get(key);
  if (cached) return cached;

  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { createAudioPlayer } = require('expo-audio');
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { SOUND_ASSETS } = require('./soundAssets.ts');
  const source = SOUND_ASSETS[pack]?.[role];
  if (source == null) return null;

  const player = createAudioPlayer(source) as PlayerLike;
  players.set(key, player);
  return player;
}

/** Buat semua pemutar di muka (dipanggil saat aplikasi dibuka). */
export function warmUpSounds(): void {
  try {
    for (const pack of PACKS) for (const role of ROLES) getPlayer(pack, role);
  } catch {
    // Tanpa modul audio (mis. tes Node) tidak ada yang perlu disiapkan.
  }
}

/** Putar suara untuk satu peran memakai paket yang sedang dipilih. */
export function playSound(role: SoundRole): void {
  playSoundFromPack(getSoundPackPreference(), role);
}

/** Putar suara dari paket tertentu (dipakai untuk contoh di layar Suara). */
export function playSoundFromPack(pack: SoundPackId, role: SoundRole): void {
  if (pack === 'off') return;
  try {
    const player = getPlayer(pack, role);
    if (!player) return;
    for (const other of players.values()) {
      if (other !== player) other.pause();
    }
    // seekTo(0) lalu play(): pemutar yang sudah selesai masih di ujung klip, jadi harus
    // dikembalikan ke awal DULU (play() sebelum seek selesai = hening, bunyi selang-seling).
    // Klip pendek dan pemutar sudah disiapkan di muka, jadi seek ini nyaris tanpa jeda.
    // Hanya permintaan terbaru yang diputar: "tap" yang disusul "selesai" tidak sempat
    // berbunyi setengah lalu terpotong.
    const ticket = ++playTicket;
    void Promise.resolve(player.seekTo(0))
      .catch(() => undefined)
      .then(() => {
        if (ticket === playTicket) player.play();
      });
  } catch {
    // Suara hanya pelengkap; kegagalan tidak boleh mengganggu aksi pengguna.
  }
}