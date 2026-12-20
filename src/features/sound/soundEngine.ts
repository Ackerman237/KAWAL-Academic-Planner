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

/** Pemutar yang sedang disiapkan, agar satu berkas tidak disalin dua kali. */
const loading = new Map<string, Promise<void>>();

function getPlayer(pack: Exclude<SoundPackId, 'off'>, role: SoundRole): PlayerLike | null {
  return players.get(pack + ':' + role) ?? null;
}

/**
 * Siapkan satu pemutar. Di APK rilis, `require('x.wav')` hanya menghasilkan NAMA resource
 * (bukan URL), yang tidak bisa dibuka expo-audio. Maka berkas disalin dulu ke cache lewat
 * expo-asset, lalu pemutar dibuat dari path berkas lokalnya.
 */
function loadPlayer(pack: Exclude<SoundPackId, 'off'>, role: SoundRole): Promise<void> {
  const key = pack + ':' + role;
  if (players.has(key)) return Promise.resolve();
  const pending = loading.get(key);
  if (pending) return pending;

  const task = (async () => {
    // Expo Go tidak selalu membawa modul native ExpoAudio; me-require expo-audio tanpa modul itu
    // melempar error yang tercatat di log. Cek dulu, lalu lewati diam-diam bila tidak ada.
    const nativeModules = (globalThis as { expo?: { modules?: Record<string, unknown> } }).expo
      ?.modules;
    if (nativeModules && nativeModules.ExpoAudio == null) return;

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { createAudioPlayer } = require('expo-audio');
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { Asset } = require('expo-asset');
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { SOUND_ASSETS } = require('./soundAssets.ts');
    const source = SOUND_ASSETS[pack]?.[role];
    if (source == null) return;

    const asset = await Asset.fromModule(source).downloadAsync();
    const uri: string = asset.localUri ?? asset.uri;
    // expo-audio memperlakukan uri tanpa skema sebagai path berkas; awalan file:// merusaknya.
    const path = uri.startsWith('file://') ? uri.slice('file://'.length) : uri;
    players.set(key, createAudioPlayer({ uri: path }) as PlayerLike);
  })()
    .catch(() => undefined)
    .finally(() => {
      loading.delete(key);
    });

  loading.set(key, task);
  return task;
}

/** Siapkan semua pemutar di muka (dipanggil saat aplikasi dibuka). */
export function warmUpSounds(): void {
  try {
    for (const pack of PACKS) for (const role of ROLES) void loadPlayer(pack, role);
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
    if (!player) {
      // Belum siap (mis. ketukan sangat awal): siapkan untuk berikutnya, kali ini hening.
      void loadPlayer(pack, role);
      return;
    }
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