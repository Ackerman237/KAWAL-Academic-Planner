import { buildReadinessItems, type ReadinessItem } from '../domain/alarmReadiness.ts';
import { isNotificationPermissionGranted } from './alarmScheduler.ts';
import { canShowFullScreenAlarm } from './nativeAlarm.ts';

export async function checkAlarmReadiness(): Promise<ReadinessItem[]> {
  const [notificationsGranted, fullScreenAllowed] = await Promise.all([
    isNotificationPermissionGranted(),
    canShowFullScreenAlarm(),
  ]);
  return buildReadinessItems({ notificationsGranted, fullScreenAllowed });
}
