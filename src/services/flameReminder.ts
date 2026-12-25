import { getFlameView, isFlameReminderOn } from '../data/repositories/flameRepo.ts';
import { FLAME_NOTIFICATION_PREFIX } from '../domain/alarmOsSync.ts';
import { FLAME_REMINDER_HOUR } from '../domain/flame.ts';
import i18n from '../i18n/index.ts';
import { KAWAL_LIGHT } from '../theme/tokens.ts';
import { getNotifications } from './alarmScheduler.ts';

const CHANNEL = 'kawal-flame';
/** Hari ini dan besok; sesudah itu app tidak mengingatkan lagi. */
const IDS = [0, 1].map((i) => `${FLAME_NOTIFICATION_PREFIX}${i}`);

let queue: Promise<void> = Promise.resolve();

/** Satu pengingat malam per hari, hanya untuk hari yang apinya belum menyala. Tidak meminta izin sendiri. */
export function syncFlameReminder(): Promise<void> {
  queue = queue.then(sync, sync);
  return queue;
}

async function sync(): Promise<void> {
  const N = getNotifications();
  if (!N) return;
  try {
    for (const id of IDS) await N.cancelScheduledNotificationAsync(id);
    if (!isFlameReminderOn() || !(await N.getPermissionsAsync()).granted) return;
    const { remindDays, count } = getFlameView();
    const times = remindDays
      .map((day) => new Date(`${day}T${FLAME_REMINDER_HOUR}:00:00`))
      .filter((date) => date.getTime() > Date.now());
    if (times.length === 0) return;
    await N.setNotificationChannelAsync(CHANNEL, {
      name: i18n.t('flame.channel'),
      importance: N.AndroidImportance.DEFAULT,
    });
    for (const [i, date] of times.entries()) {
      await N.scheduleNotificationAsync({
        identifier: IDS[i]!,
        content: { title: i18n.t('flame.remindTitle'), body: i18n.t('flame.remindBody', { count }), color: KAWAL_LIGHT.primary },
        trigger: { type: N.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
      });
    }
  } catch (err) {
    console.error('Failed to sync flame reminder:', err);
  }
}
