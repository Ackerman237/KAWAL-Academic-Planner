import type { Reminder } from '../../domain/types.ts';
import { getDb } from '../db/client.ts';
import { MOCK_REMINDERS } from '../mockData.ts';

/**
 * Mengambil daftar seluruh pengingat aktif dari SQLite (atau mock fallback).
 */
export function getRemindersFromDb(): Reminder[] {
  const db = getDb();
  if (!db) return MOCK_REMINDERS;

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    const rows = expoDb.getAllSync(
      `SELECT * FROM reminders WHERE deleted_at IS NULL;`
    ) as any[];

    if (!rows || rows.length === 0) return [];

    return rows.map((r: any) => ({
      id: r.id,
      targetType: r.target_type,
      eventId: r.event_id ?? undefined,
      taskId: r.task_id ?? undefined,
      title: r.title ?? undefined,
      channel: r.channel,
      offsetMin: r.offset_min,
      startAt: r.start_at ?? undefined,
      repeatJson: r.repeat_json ?? undefined,
      isEnabled: r.is_enabled === 1,
      deletedAt: r.deleted_at ?? undefined,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  } catch (err) {
    console.error('Failed to load reminders from SQLite:', err);
    return [];
  }
}

/**
 * Menyimpan atau memperbarui aturan pengingat (Reminder) ke SQLite.
 */
export function insertReminderToDb(reminder: Reminder): void {
  const db = getDb();
  if (!db) return;

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');

    expoDb.runSync(
      `INSERT OR REPLACE INTO reminders (
        id, target_type, event_id, task_id, title, channel,
        offset_min, start_at, repeat_json, is_enabled, deleted_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        reminder.id,
        reminder.targetType,
        reminder.eventId ?? null,
        reminder.taskId ?? null,
        reminder.title ?? null,
        reminder.channel,
        reminder.offsetMin,
        reminder.startAt ?? null,
        reminder.repeatJson ?? null,
        reminder.isEnabled ? 1 : 0,
        reminder.deletedAt ?? null,
        reminder.createdAt,
        reminder.updatedAt,
      ]
    );
  } catch (err) {
    console.error('Failed to insert reminder to SQLite:', err);
    throw err;
  }
}

/**
 * Menghapus (soft delete) pengingat dari SQLite.
 */
export function deleteReminderFromDb(id: string): void {
  const db = getDb();
  if (!db) return;

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');

    expoDb.runSync(
      `UPDATE reminders SET deleted_at = ?, updated_at = ? WHERE id = ?;`,
      [Date.now(), Date.now(), id]
    );
  } catch {
    // Silent fallback
  }
}
