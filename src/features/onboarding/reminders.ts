import { appStorage } from '../../data/storage/appStorage.ts';
import { ensureAlarmPermission } from '../../services/alarmScheduler.ts';
import { canShowFullScreenAlarm, openFullScreenAlarmSettings } from '../../services/nativeAlarm.ts';

export const PERMISSION_ASKED_KEY = 'permissions.notificationAsked';

export const markRemindersAsked = () => appStorage.setBoolean(PERMISSION_ASKED_KEY, true);

/** Minta izin notifikasi, lalu buka setelan alarm layar penuh bila belum diizinkan. */
export async function activateReminders(): Promise<boolean> {
  markRemindersAsked();
  const granted = await ensureAlarmPermission();
  if (granted && !(await canShowFullScreenAlarm())) openFullScreenAlarmSettings();
  return granted;
}
