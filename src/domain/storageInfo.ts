/** Format ukuran: di bawah 1 MB dalam KB (dibulatkan), selebihnya MB dengan satu desimal koma. */
export function formatBytes(bytes: number): string {
  const kb = Math.max(0, bytes) / 1024;
  return kb >= 1024
    ? `${(kb / 1024).toFixed(1).replace('.', ',')} MB`
    : `${Math.round(kb)} KB`;
}

export interface DataCounts {
  semesters: number;
  courses: number;
  events: number;
  tasks: number;
  reminders: number;
}

export interface StorageInfo {
  databaseBytes: number;
  cacheBytes: number;
  counts: DataCounts;
}
