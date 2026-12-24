/** Notifikasi kecil yang tetap tampil walau layar pengirimnya sudah ditutup. */
export interface Toast {
  id: number;
  message: string;
  /** `alert` untuk kegagalan: ikonnya segitiga peringatan, bukan centang. */
  tone: 'done' | 'alert';
}

let current: Toast | null = null;
let lastId = 0;
const listeners = new Set<() => void>();

function publish(next: Toast | null) {
  current = next;
  listeners.forEach((listener) => listener());
}

export function showToast(message: string, tone: Toast['tone'] = 'done'): void {
  publish({ id: ++lastId, message, tone });
}

/** `id` memastikan pewaktu lama tidak menutup notifikasi yang lebih baru. */
export function hideToast(id: number): void {
  if (current?.id === id) publish(null);
}

export function getToast(): Toast | null {
  return current;
}

export function subscribeToast(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
