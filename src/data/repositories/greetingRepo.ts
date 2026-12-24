import { GREETING_VARIANTS, nextVariant, type GreetingState } from '../../domain/homeGreeting.ts';
import { appStorage } from '../storage/appStorage.ts';

const picked = new Map<GreetingState, number>();

/** Kalimat sambutan berganti tiap aplikasi dibuka, dan tetap selama aplikasi hidup. */
export function greetingVariant(state: GreetingState): number {
  const current = picked.get(state);
  if (current !== undefined) return current;
  const key = `home.greeting.${state}`;
  const stored = appStorage.getString(key);
  const index = nextVariant(GREETING_VARIANTS[state], stored ? Number(stored) : undefined, Math.random());
  appStorage.setString(key, String(index));
  picked.set(state, index);
  return index;
}
