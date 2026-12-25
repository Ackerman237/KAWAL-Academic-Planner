import { parseProfile, type Profile } from '../../domain/profile.ts';
import { appStorage } from '../storage/appStorage.ts';

const KEY = 'profile';

export const getProfile = (): Profile => parseProfile(appStorage.getString(KEY));

export function saveProfile(patch: Partial<Profile>): Profile {
  const next = { ...getProfile(), ...patch };
  appStorage.setString(KEY, JSON.stringify(next));
  return next;
}
