import { pickGreeting, type GreetingPick, type GreetingState } from '../../domain/homeGreeting.ts';
import { appStorage } from '../storage/appStorage.ts';

const picked = new Map<GreetingState, GreetingPick>();

/** Potongan kalimat yang sedang dipakai; yang terakhir disimpan supaya tidak terulang saat aplikasi dibuka lagi. */
export function greetingPick(state: GreetingState, now: number): GreetingPick {
  const key = `home.greetingPick.${state}`;
  let last = picked.get(state);
  if (!last) {
    const [a, b] = (appStorage.getString(key) ?? '').split(',').map((v) => (v ? Number(v) : NaN));
    // at = 0: dianggap basi, jadi aplikasi yang baru dibuka langsung berganti kalimat.
    if (a !== undefined && b !== undefined) last = { a, b, at: 0 };
  }
  const next = pickGreeting(state, last, now, Math.random);
  if (next !== last) {
    picked.set(state, next);
    appStorage.setString(key, `${next.a},${next.b}`);
  }
  return next;
}
