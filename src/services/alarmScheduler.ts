import i18n from '../i18n/index.ts';
import type { AlarmDraft } from '../domain/types.ts';
import { alarmIdentifier, planOsSync } from '../domain/alarmOsSync.ts';

const CHANNEL_NOTIFICATION = 'kawal-reminder';
const CHANNEL_ALARM = 'kawal-alarm';

type NotificationsModule = typeof import('expo-notifications');

let cached: NotificationsModule | null | undefined;

/**
 * Modul native dimuat lazy: di lingkungan uji (node) atau build tanpa modul
 * ini, penjadwalan OS menjadi no-op dan antrean SQLite tetap berfungsi.
 */
function getNotifications(): NotificationsModule | null {
  if (cached !== undefined) return cached;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    cached = require('expo-notifications') as NotificationsModule;
  } catch {
    cached = null;
  }
  return cached;
}

/** Atur tampilan notifikasi saat aplikasi sedang terbuka. */
export function configureNotificationHandler(): void {
  const N = getNotifications();
  if (!N) return;
  N.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannels(N: NotificationsModule): Promise<void> {
  // setNotificationChannelAsync adalah no-op di iOS, jadi aman dipanggil tanpa cek platform.
  await N.setNotificationChannelAsync(CHANNEL_NOTIFICATION, {
    name: i18n.t('notif.channelReminder'),
    importance: N.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lockscreenVisibility: N.AndroidNotificationVisibility.PUBLIC,
  });
  await N.setNotificationChannelAsync(CHANNEL_ALARM, {
    name: i18n.t('notif.channelAlarm'),
    importance: N.AndroidImportance.MAX,
    vibrationPattern: [0, 500, 300, 500, 300, 500],
    lockscreenVisibility: N.AndroidNotificationVisibility.PUBLIC,
    bypassDnd: true,
    audioAttributes: {
      usage: N.AndroidAudioUsage.ALARM,
      contentType: N.AndroidAudioContentType.SONIFICATION,
    },
  });
}

/**
 * Minta izin notifikasi (Android 13+ / iOS) dan siapkan channel.
 * @returns true bila izin diberikan.
 */
export async function ensureAlarmPermission(): Promise<boolean> {
  const N = getNotifications();
  if (!N) return false;
  try {
    await ensureChannels(N);
    const current = await N.getPermissionsAsync();
    if (current.granted) return true;
    const asked = await N.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

/**
 * Sinkronkan draft alarm ke OS: jadwalkan yang baru/berubah, batalkan yang
 * sudah tidak relevan. Idempoten dan tidak pernah melempar error.
 */
export async function syncAlarmsToOs(
  drafts: AlarmDraft[],
  now: number = Date.now()
): Promise<void> {
  const N = getNotifications();
  if (!N) return;
  try {
    if (!(await ensureAlarmPermission())) return;

    const scheduled = await N.getAllScheduledNotificationsAsync();
    const plan = planOsSync(
      drafts,
      scheduled.map((s) => s.identifier),
      now
    );

    for (const id of plan.toCancel) {
      await N.cancelScheduledNotificationAsync(id);
    }
    for (const d of plan.toSchedule) {
      await scheduleOne(N, d);
    }
  } catch (err) {
    console.error('Failed to sync alarms to OS:', err);
  }
}

function scheduleOne(N: NotificationsModule, d: AlarmDraft): Promise<string> {
  return N.scheduleNotificationAsync({
    identifier: alarmIdentifier(d),
    content: {
      title: d.title,
      body: d.body,
      sound: true,
      data: { deepLink: d.deepLink, reminderId: d.reminderId },
    },
    trigger: {
      type: N.SchedulableTriggerInputTypes.DATE,
      date: new Date(d.fireAt),
      channelId: d.channel === 'ALARM' ? CHANNEL_ALARM : CHANNEL_NOTIFICATION,
    },
  });
}

/**
 * Jadwalkan satu alarm tanpa menyentuh alarm lain (dipakai alarm uji).
 * @returns true bila berhasil terdaftar di OS.
 */
export async function scheduleAlarmToOs(draft: AlarmDraft): Promise<boolean> {
  const N = getNotifications();
  if (!N) return false;
  try {
    if (!(await ensureAlarmPermission())) return false;
    await scheduleOne(N, draft);
    return true;
  } catch (err) {
    console.error('Failed to schedule alarm to OS:', err);
    return false;
  }
}
