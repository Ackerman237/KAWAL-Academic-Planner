import i18n from '../i18n/index.ts';
import type { AlarmDraft } from '../domain/types.ts';
import { KAWAL_LIGHT } from '../theme/tokens.ts';
import { cancelNativeAlarm, listNativeAlarmIds, scheduleNativeAlarm } from './nativeAlarm.ts';
import {
  alarmIdentifier,
  planOsSync,
  snoozeIdentifier,
  routeForDeepLink,
  SNOOZE_MINUTES,
  snoozeMinutesFor,
} from '../domain/alarmOsSync.ts';
import { alarmTexts } from './alarmText.ts';

const CHANNEL_NOTIFICATION = 'kawal-reminder';
const CHANNEL_ALARM = 'kawal-alarm-v3';
const PREVIOUS_CHANNEL_ALARM = 'kawal-alarm-v2';
const LEGACY_CHANNEL_ALARM = 'kawal-alarm';
const CATEGORY_NOTIFICATION = 'kawal-reminder-actions';
const CATEGORY_ALARM = 'kawal-alarm-actions';
const CATEGORY_TASK = 'kawal-task-actions';

type NotificationsModule = typeof import('expo-notifications');

let cached: NotificationsModule | null | undefined;

export function getNotifications(): NotificationsModule | null {
  if (cached !== undefined) return cached;
  try {
    const { requireOptionalNativeModule } = require('expo-modules-core');
    const hasNative =
      typeof requireOptionalNativeModule === 'function' &&
      Boolean(requireOptionalNativeModule('ExpoPushTokenManager'));
    if (!hasNative) {
      cached = null;
      return cached;
    }
    cached = require('expo-notifications') as NotificationsModule;
  } catch {
    cached = null;
  }
  return cached;
}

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
    sound: 'default',
    audioAttributes: {
      usage: N.AndroidAudioUsage.ALARM,
      contentType: N.AndroidAudioContentType.SONIFICATION,
      flags: { enforceAudibility: true, requestHardwareAudioVideoSynchronization: false },
    },
  });
  await N.deleteNotificationChannelAsync(LEGACY_CHANNEL_ALARM);
  await N.deleteNotificationChannelAsync(PREVIOUS_CHANNEL_ALARM);
  // Saluran Pengingat: Tunda dan Buka Jadwal; tugas hanya "Lihat" (24:9708).
  const eventActions = [
    {
      identifier: 'snooze',
      buttonTitle: i18n.t('notif.actionSnoozeAlarm', { min: SNOOZE_MINUTES.EVENT }),
      options: { opensAppToForeground: false },
    },
    {
      identifier: 'open',
      buttonTitle: i18n.t('notif.actionOpenSchedule'),
      options: { opensAppToForeground: true },
    },
  ];
  await N.setNotificationCategoryAsync(CATEGORY_ALARM, eventActions);
  await N.setNotificationCategoryAsync(CATEGORY_NOTIFICATION, eventActions);
  await N.setNotificationCategoryAsync(CATEGORY_TASK, [
    { identifier: 'open', buttonTitle: i18n.t('notif.actionView'), options: { opensAppToForeground: true } },
  ]);
}

function categoryFor(d: Pick<AlarmDraft, 'channel' | 'targetType'>): string {
  if (d.targetType === 'TASK') return CATEGORY_TASK;
  return d.channel === 'ALARM' ? CATEGORY_ALARM : CATEGORY_NOTIFICATION;
}

interface NotificationData {
  deepLink?: string;
  reminderId?: string;
  channel?: AlarmDraft['channel'];
  targetType?: AlarmDraft['targetType'];
}

export function registerNotificationActions(navigate: (route: string) => void): () => void {
  const N = getNotifications();
  if (!N) return () => {};
  const sub = N.addNotificationResponseReceivedListener((response) => {
    const { content, identifier } = response.notification.request;
    const data = (content.data ?? {}) as NotificationData;

    if (response.actionIdentifier === 'snooze') {
      void N.dismissNotificationAsync(identifier);
      const now = Date.now();
      const minutes = snoozeMinutesFor(data.targetType);
      void scheduleOne(N, {
        reminderId: data.reminderId ?? 'snooze',
        occurrenceKey: 'snooze',
        fireAt: now + minutes * 60_000,
        channel: data.channel ?? 'NOTIFICATION',
        title: content.title ?? '',
        body: content.body ?? undefined,
        deepLink: data.deepLink,
        targetType: data.targetType,
      }, snoozeIdentifier(data.reminderId ?? 'snooze', now));
      return;
    }

    const route = routeForDeepLink(data.deepLink);
    if (route) navigate(route);
  });
  return () => sub.remove();
}

let permissionInFlight: Promise<boolean> | null = null;

export function ensureAlarmPermission(): Promise<boolean> {
  permissionInFlight ??= requestAlarmPermission().finally(() => {
    permissionInFlight = null;
  });
  return permissionInFlight;
}

export async function isNotificationPermissionGranted(): Promise<boolean> {
  const N = getNotifications();
  if (!N) return false;
  try {
    return (await N.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

async function requestAlarmPermission(): Promise<boolean> {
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

export async function syncAlarmsToOs(
  drafts: AlarmDraft[],
  now: number = Date.now()
): Promise<void> {
  const N = getNotifications();
  if (!N) return;
  try {
    if (!(await ensureAlarmPermission())) return;

    const scheduled = await N.getAllScheduledNotificationsAsync();
    const nativeIds = await listNativeAlarmIds();
    const plan = planOsSync(
      drafts,
      [...scheduled.map((s) => s.identifier), ...nativeIds],
      now
    );

    for (const id of plan.toCancel) {
      await N.cancelScheduledNotificationAsync(id);
      await cancelNativeAlarm(id);
    }
    for (const d of plan.toSchedule) {
      await scheduleOne(N, d);
    }
  } catch (err) {
    console.error('Failed to sync alarms to OS:', err);
  }
}

async function scheduleOne(
  N: NotificationsModule,
  d: AlarmDraft,
  identifier: string = alarmIdentifier(d)
): Promise<string> {
  if (d.channel === 'ALARM' && (await scheduleNativeAlarm(identifier, d))) return identifier;
  const data: NotificationData = {
    deepLink: d.deepLink,
    reminderId: d.reminderId,
    channel: d.channel,
    targetType: d.targetType,
  };
  const texts = alarmTexts(d);
  return N.scheduleNotificationAsync({
    identifier,
    content: {
      title: texts.notifTitle,
      body: texts.notifBody,
      sound: true,
      color: KAWAL_LIGHT.primary,
      categoryIdentifier: categoryFor(d),
      data: data as Record<string, unknown>,
    },
    trigger: {
      type: N.SchedulableTriggerInputTypes.DATE,
      date: new Date(d.fireAt),
      channelId: d.channel === 'ALARM' ? CHANNEL_ALARM : CHANNEL_NOTIFICATION,
    },
  });
}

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
