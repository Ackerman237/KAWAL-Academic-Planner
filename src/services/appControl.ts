import { BackHandler, NativeModules } from 'react-native';

/**
 * Menutup aplikasi sepenuhnya. Memakai modul native `AppControl` (mematikan proses
 * sehingga JS dimuat ulang dari awal). Pada build lama tanpa modul itu, jatuh ke
 * BackHandler.exitApp() yang hanya menutup layar.
 */
export function exitApp(): void {
  const native = NativeModules.AppControl as { exitApp?: () => void } | undefined;
  if (native?.exitApp) {
    native.exitApp();
    return;
  }
  BackHandler.exitApp();
}
