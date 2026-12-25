import type { SoundPackId, SoundRole } from '../../domain/sound.ts';
import { getSoundPackPreference } from '../../data/repositories/soundRepo.ts';

export interface PlayerLike {
  play: () => void;
  pause: () => void;
  seekTo: (seconds: number) => unknown;
  remove: () => void;
  /** Melepas pemutar di sisi Android; sesudahnya tidak boleh dipakai lagi. */
  release?: () => void;
  readonly isLoaded: boolean;
  readonly currentTime: number;
}

/** Pemutar dari berkas aset, atau null bila modul suaranya tidak ada. */
export async function createPlayer(source: number | undefined): Promise<PlayerLike | null> {
  const nativeModules = (globalThis as { expo?: { modules?: Record<string, unknown> } }).expo?.modules;
  if (source == null || (nativeModules && nativeModules.ExpoAudio == null)) return null;
  const { createAudioPlayer } = require('expo-audio');
  const { Asset } = require('expo-asset');
  const asset = await Asset.fromModule(source).downloadAsync();
  const uri: string = asset.localUri ?? asset.uri;
  const path = uri.startsWith('file://') ? uri.slice('file://'.length) : uri;
  return createAudioPlayer({ uri: path }) as PlayerLike;
}

/** Kiriman status yang sudah antre masih butuh objeknya sebentar. */
const LINGER_MS = 1000;

/**
 * Buang pemutar yang tidak dipakai lagi. `remove()` saja tidak cukup: pemutarnya tetap mengirim status, dan
 * begitu objek JS-nya dibersihkan memori, kiriman itu jadi galat fatal "Value is undefined, expected an Object".
 */
export function disposePlayer(player: PlayerLike | null): void {
  if (!player) return;
  for (const step of ['pause', 'remove', 'release'] as const) {
    try {
      player[step]?.();
    } catch {
    }
  }
  setTimeout(() => void player, LINGER_MS);
}

const ROLES: readonly SoundRole[] = ['tap', 'done', 'warn'];

const players = new Map<string, PlayerLike>();
let playTicket = 0;

const loading = new Map<string, Promise<void>>();

function getPlayer(pack: Exclude<SoundPackId, 'off'>, role: SoundRole): PlayerLike | null {
  return players.get(pack + ':' + role) ?? null;
}

function loadPlayer(pack: Exclude<SoundPackId, 'off'>, role: SoundRole): Promise<void> {
  const key = pack + ':' + role;
  if (players.has(key)) return Promise.resolve();
  const pending = loading.get(key);
  if (pending) return pending;

  const task = (async () => {
    const { SOUND_ASSETS } = require('./soundAssets.ts');
    const player = await createPlayer(SOUND_ASSETS[pack]?.[role]);
    if (player) players.set(key, player);
  })()
    .catch(() => undefined)
    .finally(() => {
      loading.delete(key);
    });

  loading.set(key, task);
  return task;
}

/** Hanya set yang dipakai yang dimuat; set lain menyusul saat dipilih. */
export function warmUpSounds(pack: SoundPackId = getSoundPackPreference()): void {
  if (pack === 'off') return;
  try {
    for (const role of ROLES) void loadPlayer(pack, role);
  } catch {
  }
}

export function playSound(role: SoundRole): void {
  playSoundFromPack(getSoundPackPreference(), role);
}

export function playSoundFromPack(pack: SoundPackId, role: SoundRole): void {
  if (pack === 'off') return;
  try {
    const player = getPlayer(pack, role);
    if (!player) {
      // Set yang baru dipilih belum dimuat: muat dulu, lalu bunyikan.
      void loadPlayer(pack, role).then(() => {
        if (getPlayer(pack, role)) playSoundFromPack(pack, role);
      });
      return;
    }
    for (const other of players.values()) {
      if (other !== player) other.pause();
    }
    const ticket = ++playTicket;
    void Promise.resolve(player.seekTo(0))
      .catch(() => undefined)
      .then(() => {
        if (ticket === playTicket) player.play();
      });
  } catch {
  }
}