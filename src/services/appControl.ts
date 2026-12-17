import { BackHandler, NativeModules } from 'react-native';

interface AppControlNative {
  exitApp?: () => void;
}

function getNative(): AppControlNative | undefined {
  return NativeModules.AppControl as AppControlNative | undefined;
}

/**
 * True bila build ini memuat modul native `AppControl`, yang mematikan proses
 * sehingga JavaScript dimuat ulang dari awal. Build lama tidak memilikinya.
 */
export function canRestartApp(): boolean {
  return typeof getNative()?.exitApp === 'function';
}

/**
 * Menutup aplikasi sepenuhnya. Tanpa modul native, BackHandler.exitApp() hanya
 * menutup layar dan runtime JS tetap hidup di latar belakang (token tema lama
 * ikut bertahan), jadi pemanggil sebaiknya memeriksa `canRestartApp()` dulu.
 */
export function exitApp(): void {
  const native = getNative();
  if (native?.exitApp) {
    native.exitApp();
    return;
  }
  BackHandler.exitApp();
}
