import { getDb } from '../db/client.ts';
import { MOCK_COURSES, MOCK_EVENTS, MOCK_TASKS } from '../mockData.ts';

export interface SearchResultItem {
  type: 'task' | 'course' | 'event';
  id: string;
  title: string;
  subtitle?: string;
  eventKind?: string;
}

/**
 * Q8. Pencarian Sederhana (Master Plan §6 - Catalog Query Q8):
 * Melakukan pencarian LIKE tanpa FTS melintasi entitas tasks, courses, dan events
 * dalam semester aktif, dibatasi hingga 50 hasil.
 */
export function searchAcademicEntities(
  query: string,
  semesterId: string = 'sem-5',
  limit: number = 50
): SearchResultItem[] {
  const cleanQuery = query.trim();
  if (!cleanQuery) return [];

  const db = getDb();
  if (db) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { openDatabaseSync } = require('expo-sqlite');
      const expoDb = openDatabaseSync('app.db');
      // Escape wildcard LIKE agar query literal (mis. "100%") tidak match semua baris
      const likePattern = `%${cleanQuery.replace(/[\\%_]/g, '\\$&')}%`;

      const sql = `
        SELECT 'task' AS type, id, title, notes AS subtitle, NULL AS eventKind FROM tasks
          WHERE semester_id = ? AND deleted_at IS NULL AND (title LIKE ? ESCAPE '\\' OR notes LIKE ? ESCAPE '\\')
        UNION ALL
        SELECT 'course' AS type, id, name AS title, (code || ' • ' || lecturer) AS subtitle, NULL AS eventKind FROM courses
          WHERE semester_id = ? AND deleted_at IS NULL AND (name LIKE ? ESCAPE '\\' OR code LIKE ? ESCAPE '\\' OR lecturer LIKE ? ESCAPE '\\')
        UNION ALL
        SELECT 'event' AS type, id, title, room AS subtitle, kind AS eventKind FROM events
          WHERE semester_id = ? AND deleted_at IS NULL AND (title LIKE ? ESCAPE '\\' OR room LIKE ? ESCAPE '\\')
        ORDER BY type, title
        LIMIT ?;
      `;

      const rows = expoDb.getAllSync(sql, [
        semesterId, likePattern, likePattern,
        semesterId, likePattern, likePattern, likePattern,
        semesterId, likePattern, likePattern,
        limit,
      ]) as any[];

      if (rows && rows.length > 0) {
        return rows.map((r: any) => ({
          type: r.type,
          id: r.id,
          title: r.title,
          subtitle: r.subtitle ?? undefined,
          eventKind: r.eventKind ?? undefined,
        }));
      }
      // DB siap tapi tidak ada hasil: benar-benar kosong, jangan pakai mock
      return [];
    } catch (err) {
      console.error('Failed to search SQLite:', err);
      return [];
    }
  }

  // In-Memory Fallback untuk unit testing / non-SQLite environment
  const lower = cleanQuery.toLowerCase();
  const results: SearchResultItem[] = [];

  // 1. Search tasks
  for (const t of MOCK_TASKS) {
    if (results.length >= limit) break;
    if (t.semesterId === semesterId && !t.deletedAt) {
      if (t.title.toLowerCase().includes(lower) || (t.notes && t.notes.toLowerCase().includes(lower))) {
        results.push({
          type: 'task',
          id: t.id,
          title: t.title,
          subtitle: t.notes ?? undefined,
        });
      }
    }
  }

  // 2. Search courses
  for (const c of MOCK_COURSES) {
    if (results.length >= limit) break;
    if (c.semesterId === semesterId && !c.deletedAt) {
      const matchName = c.name.toLowerCase().includes(lower);
      const matchCode = c.code ? c.code.toLowerCase().includes(lower) : false;
      const matchLecturer = c.lecturer ? c.lecturer.toLowerCase().includes(lower) : false;
      if (matchName || matchCode || matchLecturer) {
        results.push({
          type: 'course',
          id: c.id,
          title: c.name,
          subtitle: [c.code, c.lecturer].filter(Boolean).join(' • ') || undefined,
        });
      }
    }
  }

  // 3. Search events
  for (const e of MOCK_EVENTS) {
    if (results.length >= limit) break;
    if (e.semesterId === semesterId && !e.deletedAt) {
      const matchTitle = e.title.toLowerCase().includes(lower);
      const matchRoom = e.room ? e.room.toLowerCase().includes(lower) : false;
      if (matchTitle || matchRoom) {
        results.push({
          type: 'event',
          id: e.id,
          title: e.title,
          subtitle: e.room ?? undefined,
          eventKind: e.kind,
        });
      }
    }
  }

  return results.slice(0, limit);
}
