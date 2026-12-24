export type MissionStepId = 'course' | 'schedule' | 'task';

export interface MissionItem {
  id: MissionStepId;
  done: boolean;
  /** Butir pertama yang belum selesai: disorot dengan tombol Mulai. */
  active: boolean;
}

/** Misi pertama: tiga langkah supaya aplikasi siap dipakai. */
export function buildMission(has: Record<MissionStepId, boolean>): { items: MissionItem[]; done: number; total: number } {
  const order: MissionStepId[] = ['course', 'schedule', 'task'];
  const active = order.find((id) => !has[id]);
  return {
    items: order.map((id) => ({ id, done: has[id], active: id === active })),
    done: order.filter((id) => has[id]).length,
    total: order.length,
  };
}
