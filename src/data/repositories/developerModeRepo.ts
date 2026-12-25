import { appStorage } from '../storage/appStorage.ts';

const DEVELOPER_MODE_KEY = 'developer_mode_v1';

export function isDeveloperModeEnabled(): boolean {
  return appStorage.getBoolean(DEVELOPER_MODE_KEY) === true;
}

export function enableDeveloperMode(): void {
  appStorage.setBoolean(DEVELOPER_MODE_KEY, true);
}
