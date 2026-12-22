import { BackHandler, NativeModules } from 'react-native';

interface AppControlNative {
  exitApp?: () => void;
}

function getNative(): AppControlNative | undefined {
  return NativeModules.AppControl as AppControlNative | undefined;
}

export function canRestartApp(): boolean {
  return typeof getNative()?.exitApp === 'function';
}

export function exitApp(): void {
  const native = getNative();
  if (native?.exitApp) {
    native.exitApp();
    return;
  }
  BackHandler.exitApp();
}
