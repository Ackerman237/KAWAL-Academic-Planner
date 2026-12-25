import type { WidgetKind } from '../domain/widget.ts';

export interface WidgetDone {
  id: string;
  /** Kapan dicentang. */
  at: number;
}

/** Tugas yang dicatat dari jendela kecil widget. */
export interface WidgetAdded {
  id: string;
  title: string;
  due: number;
  at: number;
}

interface KawalWidgetNative {
  readAdded(): string;
  clearAdded(ids: string[]): Promise<boolean>;
  publish(snapshot: string): Promise<boolean>;
  /** Sinkron, supaya centang dari widget sudah masuk sebelum layar pertama digambar. */
  readDone(): string;
  clearDone(ids: string[]): Promise<boolean>;
  preview(kind: string, dark: boolean): Promise<string>;
  canPin(): Promise<boolean>;
  pin(kind: string): Promise<boolean>;
  placed(): Promise<string[]>;
}

function getNative(): KawalWidgetNative | undefined {
  try {
    const { NativeModules, Platform } = require('react-native');
    if (Platform.OS !== 'android') return undefined;
    return NativeModules.KawalWidget as KawalWidgetNative | undefined;
  } catch {
    return undefined;
  }
}

let published = '';

/** Kirim potret data; dilewati bila isinya sama dengan yang terakhir. */
export async function publishWidgets(snapshot: string): Promise<void> {
  const native = getNative();
  if (!native || snapshot === published) return;
  try {
    await native.publish(snapshot);
    published = snapshot;
  } catch (err) {
    console.error('Failed to publish widgets:', err);
  }
}

export function readWidgetDone(): WidgetDone[] {
  try {
    return JSON.parse(getNative()?.readDone() ?? '[]') as WidgetDone[];
  } catch {
    return [];
  }
}

export function readWidgetAdded(): WidgetAdded[] {
  try {
    return JSON.parse(getNative()?.readAdded() ?? '[]') as WidgetAdded[];
  } catch {
    return [];
  }
}

export async function clearWidgetAdded(ids: string[]): Promise<void> {
  try {
    await getNative()?.clearAdded(ids);
  } catch {
    // Dicoba lagi saat app dibuka berikutnya; tugas yang sudah masuk tidak dibuat dua kali.
  }
}

/** Dipanggil saat tugas dicatat dari widget selagi app hidup di latar belakang. */
export function onWidgetAdded(listener: () => void): () => void {
  const { DeviceEventEmitter } = require('react-native');
  const subscription = DeviceEventEmitter.addListener('KawalWidgetAdded', listener);
  return () => subscription.remove();
}

export async function clearWidgetDone(ids: string[]): Promise<void> {
  try {
    await getNative()?.clearDone(ids);
  } catch {
    // Dicoba lagi saat app dibuka berikutnya; menandai selesai dua kali tidak berpengaruh.
  }
}

/** Gambar widget dengan data pengguna, sebagai alamat berkas. */
export async function widgetPreview(kind: WidgetKind, dark: boolean): Promise<string | null> {
  try {
    return (await getNative()?.preview(kind, dark)) ?? null;
  } catch {
    return null;
  }
}

export async function canPinWidget(): Promise<boolean> {
  try {
    return (await getNative()?.canPin()) ?? false;
  } catch {
    return false;
  }
}

/** Membuka dialog "Tambahkan ke layar utama" milik HP. */
export async function pinWidget(kind: WidgetKind): Promise<boolean> {
  try {
    return (await getNative()?.pin(kind)) ?? false;
  } catch {
    return false;
  }
}

export async function placedWidgets(): Promise<string[]> {
  try {
    return (await getNative()?.placed()) ?? [];
  } catch {
    return [];
  }
}
