export interface CountdownInfo {
  text: string;
  badgeLabel: string;
  urgencyLevel: 'normal' | 'warning' | 'critical';
  colorKey: 'mint' | 'yellow' | 'coral';
  totalMinutes: number;
  isOverdue: boolean;
}

/**
 * Menghitung selisih waktu real-time dengan status urgensi adaptif:
 * - Sisa <= 10 menit atau Terlambat: Warna Merah / Coral (Critical)
 * - Sisa <= 30 menit: Warna Kuning / Mustard (Warning)
 * - Sisa > 30 menit: Warna Mint / Netral (Normal)
 */
export function calculateCountdown(targetEpochMs: number, nowTime: number): CountdownInfo {
  const diffMs = targetEpochMs - nowTime;

  if (diffMs < 0) {
    const absDiff = Math.abs(diffMs);
    const days = Math.floor(absDiff / 86_400_000);
    const hours = Math.floor((absDiff % 86_400_000) / 3_600_000);
    const minutes = Math.floor((absDiff % 3_600_000) / 60_000);

    const overdueStr =
      days > 0
        ? `Terlambat ${days} hari ${hours} jam`
        : hours > 0
          ? `Terlambat ${hours} jam ${minutes} mnt`
          : `Terlambat ${minutes} menit`;

    return {
      text: overdueStr,
      badgeLabel: 'TERLAMBAT',
      urgencyLevel: 'critical',
      colorKey: 'coral',
      totalMinutes: -Math.ceil(absDiff / 60_000),
      isOverdue: true,
    };
  }

  const totalMinutes = Math.floor(diffMs / 60_000);
  const days = Math.floor(diffMs / 86_400_000);
  const hours = Math.floor((diffMs % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diffMs % 3_600_000) / 60_000);
  const seconds = Math.floor((diffMs % 60_000) / 1000);

  if (totalMinutes <= 10) {
    return {
      text: `${minutes}m ${seconds}d lagi`,
      badgeLabel: 'Segera kumpulkan! (< 10 mnt)',
      urgencyLevel: 'critical',
      colorKey: 'coral',
      totalMinutes,
      isOverdue: false,
    };
  }

  if (totalMinutes <= 30) {
    return {
      text: `${minutes}m ${seconds}d lagi`,
      badgeLabel: 'Mendesak (< 30 mnt)',
      urgencyLevel: 'warning',
      colorKey: 'yellow',
      totalMinutes,
      isOverdue: false,
    };
  }

  const timeText =
    days > 0
      ? `${days} hari ${hours} jam lagi`
      : hours > 0
        ? `${hours} jam ${minutes} mnt lagi`
        : `${minutes} mnt lagi`;

  return {
    text: timeText,
    badgeLabel: 'Tenggat Waktu',
    urgencyLevel: 'normal',
    colorKey: 'mint',
    totalMinutes,
    isOverdue: false,
  };
}
