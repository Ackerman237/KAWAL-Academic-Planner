import { MAX_TIPS_PER_SESSION, type TipId } from '../../domain/tips.ts';

const shown = new Set<TipId>();

/** Tips yang sudah tampil sejak aplikasi dibuka; dibatasi supaya tidak mengganggu. */
export function hasTipQuota(): boolean {
  return shown.size < MAX_TIPS_PER_SESSION;
}

export function claimTip(id: TipId): void {
  shown.add(id);
}

export function resetTipSession(): void {
  shown.clear();
}
