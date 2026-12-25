import { widgetTaskToRow } from '../../domain/widget.ts';
import { newTaskDraft } from '../../domain/taskForm.ts';
import type { WidgetAdded } from '../../services/nativeWidget.ts';
import { getDb, runInTransaction } from '../db/client.ts';
import { saveTaskReminders } from './remindersRepo.ts';
import { getActiveSemesterIdFromDb } from './semestersRepo.ts';
import { insertTaskToDb } from './tasksRepo.ts';

function exists(id: string): boolean {
  const { openDatabaseSync } = require('expo-sqlite');
  // Yang sudah dihapus pengguna juga dihitung ada, supaya tidak hidup lagi.
  return openDatabaseSync('app.db').getFirstSync('SELECT id FROM tasks WHERE id = ?;', [id]) !== null;
}

/** Masukkan tugas yang dicatat dari widget; mengembalikan id yang boleh keluar dari antrean. */
export function addTasksFromWidget(added: readonly WidgetAdded[]): string[] {
  const semesterId = getActiveSemesterIdFromDb();
  if (!getDb() || !semesterId) return [];
  return added.flatMap((item) => {
    try {
      if (!exists(item.id)) {
        const task = widgetTaskToRow(item, semesterId);
        runInTransaction(() => {
          insertTaskToDb(task);
          saveTaskReminders(task, newTaskDraft(item.at).reminders);
        });
      }
      return [item.id];
    } catch (err) {
      console.error('Failed to add task from widget:', err);
      return [];
    }
  });
}
