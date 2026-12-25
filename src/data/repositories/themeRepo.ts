import type { ThemePreference } from '../../domain/theme.ts';
import { parseLook, type KawalLook } from '../../theme/look.ts';
import { appStorage } from '../storage/appStorage.ts';
import { THEME_PREF_KEY } from '../../theme/scheme.ts';

const LOOK_KEY = 'app_kawal_look_v1';

export function getKawalLook(): KawalLook {
  return parseLook(appStorage.getString(LOOK_KEY));
}

export function setKawalLook(look: KawalLook): void {
  appStorage.setString(LOOK_KEY, JSON.stringify(look));
}

const VALID: ThemePreference[] = ['LIGHT', 'DARK', 'SYSTEM'];

export function getThemePreference(): ThemePreference {
  const raw = appStorage.getString(THEME_PREF_KEY);
  return VALID.includes(raw as ThemePreference) ? (raw as ThemePreference) : 'LIGHT';
}

export function setThemePreference(preference: ThemePreference): void {
  appStorage.setString(THEME_PREF_KEY, preference);
}
