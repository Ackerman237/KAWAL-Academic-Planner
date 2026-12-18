/**
 * SQLite PRAGMA Configuration
 * Master Plan §5.1:
 * - journal_mode = WAL: Pembacaan dan penulisan bersamaan tanpa lock
 * - foreign_keys = ON: Menegakkan integritas referensial
 * - synchronous = NORMAL: Performa optimal pada storage flash mobile tanpa risiko korupsi WAL
 */
export const SQLITE_PRAGMAS = [
  'PRAGMA journal_mode = WAL;',
  'PRAGMA foreign_keys = ON;',
  'PRAGMA synchronous = NORMAL;',
] as const;
