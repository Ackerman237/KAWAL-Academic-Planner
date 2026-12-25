import { useEffect, useRef } from 'react';
import { AppState, DeviceEventEmitter } from 'react-native';
import { reconcileAlarmQueue } from '../../data/repositories/alarmQueueRepo.ts';
import {
  getFrameStats,
  getRing,
  getSelectedFrame,
  getUnlockedFrames,
} from '../../data/repositories/avatarFrameRepo.ts';
import { getEventsFromDb, getExceptionsFromDb } from '../../data/repositories/calendarRepo.ts';
import { getCoursesFromDb } from '../../data/repositories/coursesRepo.ts';
import { refreshFlame } from '../../data/repositories/flameRepo.ts';
import { getProfile } from '../../data/repositories/profileRepo.ts';
import { getRemindersFromDb } from '../../data/repositories/remindersRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { finishTasksFromWidget, getTasksFromDb } from '../../data/repositories/tasksRepo.ts';
import { getKawalLook, getThemePreference } from '../../data/repositories/themeRepo.ts';
import type { ThemePreference } from '../../domain/theme.ts';
import { localTodayStr } from '../../domain/time.ts';
import { addTasksFromWidget } from '../../data/repositories/widgetTasksRepo.ts';
import {
  clearWidgetAdded,
  clearWidgetDone,
  onWidgetAdded,
  publishWidgets,
  readWidgetAdded,
  readWidgetDone,
} from '../../services/nativeWidget.ts';
import type { KawalLook } from '../../theme/look.ts';
import { WIDGET_DONE_EVENT } from '../device/navEvents.ts';
import { buildWidgetSnapshot } from './widgetSnapshot.ts';

/** Kirim keadaan terbaru ke semua widget. */
export function syncWidgets(): Promise<void> {
  const today = localTodayStr(Date.now());
  const semester = getSemestersFromDb().find((s) => s.isActive);
  return publishWidgets(
    JSON.stringify(
      buildWidgetSnapshot({
        today,
        semesterId: semester?.id ?? '',
        semesterName: semester?.name,
        courses: getCoursesFromDb(semester?.id),
        events: getEventsFromDb(semester?.id),
        exceptions: getExceptionsFromDb(),
        tasks: getTasksFromDb(semester?.id),
        reminders: getRemindersFromDb(),
        profile: getProfile(),
        flame: refreshFlame(today),
        frame: getSelectedFrame(),
        ring: getRing(),
        unlocked: getUnlockedFrames(),
        stats: getFrameStats(today),
        look: getKawalLook(),
        preference: getThemePreference(),
      })
    )
  );
}

/** Id yang sudah masuk ke data app dan boleh dihapus dari antrean widget. */
interface Taken {
  added: string[];
  done: string[];
}
const NOTHING: Taken = { added: [], done: [] };
const isEmpty = ({ added, done }: Taken) => added.length + done.length === 0;

/** Yang baru dicatat lebih dulu, karena bisa saja langsung dicentang. */
function takeFromWidget(): Taken {
  const added = addTasksFromWidget(readWidgetAdded());
  const done = readWidgetDone();
  finishTasksFromWidget(done);
  return { added, done: done.map((item) => item.id) };
}

async function settle(taken: Taken): Promise<void> {
  if (!isEmpty(taken)) reconcileAlarmQueue();
  // Potret baru lebih dulu, supaya tugasnya tidak sempat hilang atau muncul lagi di widget.
  await syncWidgets();
  if (taken.added.length > 0) await clearWidgetAdded(taken.added);
  if (taken.done.length > 0) await clearWidgetDone(taken.done);
}

/**
 * Widget hanya terlihat saat app ditinggalkan, jadi datanya cukup dikirim saat itu dan sekali saat app dibuka.
 * Tampilan dikirim begitu diganti: menggambar semua widget butuh waktu, dan warna lama akan sempat terlihat.
 * Sebaliknya, tugas yang dicatat atau dicentang dari widget dimasukkan ke data app tiap kali app tampil.
 */
export function useWidgetSync(ready: boolean, look: KawalLook, preference: ThemePreference): void {
  const first = useRef<Taken | null>(null);
  if (ready && first.current === null) {
    try {
      first.current = takeFromWidget();
    } catch {
      first.current = NOTHING;
    }
  }

  useEffect(() => {
    if (!ready) return undefined;
    const run = (work: () => Promise<void>) =>
      work().catch((err: unknown) => console.error('Failed to sync widgets:', err));
    void run(() => settle(first.current ?? NOTHING));
    const take = () =>
      run(async () => {
        const taken = takeFromWidget();
        if (isEmpty(taken)) return;
        DeviceEventEmitter.emit(WIDGET_DONE_EVENT);
        await settle(taken);
      });
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') void run(syncWidgets);
      if (state === 'active') void take();
    });
    const stopAdded = onWidgetAdded(() => void take());
    return () => {
      sub.remove();
      stopAdded();
    };
  }, [ready]);

  const shown = useRef({ look, preference });
  useEffect(() => {
    if (!ready || (shown.current.look === look && shown.current.preference === preference)) return;
    shown.current = { look, preference };
    syncWidgets().catch((err: unknown) => console.error('Failed to sync widgets:', err));
  }, [ready, look, preference]);
}
