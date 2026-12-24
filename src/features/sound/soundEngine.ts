import type { SoundPackId, SoundRole } from '../../domain/sound.ts';
import { getSoundPackPreference } from '../../data/repositories/soundRepo.ts';

interface PlayerLike {
  play: () => void;
  pause: () => void;
  seekTo: (seconds: number) => unknown;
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
    const nativeModules = (globalThis as { expo?: { modules?: Record<string, unknown> } }).expo
      ?.modules;
    if (nativeModules && nativeModules.ExpoAudio == null) return;

    const { createAudioPlayer } = require('expo-audio');
    const { Asset } = require('expo-asset');
    const { SOUND_ASSETS } = require('./soundAssets.ts');
    const source = SOUND_ASSETS[pack]?.[role];
    if (source == null) return;

    const asset = await Asset.fromModule(source).downloadAsync();
    const uri: string = asset.localUri ?? asset.uri;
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