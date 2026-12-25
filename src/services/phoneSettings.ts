import { Linking, Platform } from 'react-native';

export async function openAppSettings(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch {
  }
}

export async function openBatterySettings(): Promise<void> {
  if (Platform.OS === 'android') {
    try {
      await Linking.sendIntent('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS');
      return;
    } catch {
    }
  }
  await openAppSettings();
}
