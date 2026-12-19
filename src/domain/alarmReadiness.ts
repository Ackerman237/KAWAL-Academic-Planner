/** Syarat agar alarm bisa berbunyi dan tampil penuh; dicek pengguna lewat kartu status, bukan tes manual. */
export type ReadinessId = 'notifications' | 'fullScreen';

export interface ReadinessInput {
  notificationsGranted: boolean;
  fullScreenAllowed: boolean;
}

export interface ReadinessItem {
  id: ReadinessId;
  ok: boolean;
}

export function buildReadinessItems(input: ReadinessInput): ReadinessItem[] {
  return [
    { id: 'notifications', ok: input.notificationsGranted },
    { id: 'fullScreen', ok: input.fullScreenAllowed },
  ];
}

export function isAlarmReady(items: ReadinessItem[]): boolean {
  return items.every((item) => item.ok);
}
