import i18n from '../../i18n/index.ts';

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
        ? i18n.t('countdown.overdueDays', { count: days, hours })
        : hours > 0
          ? i18n.t('countdown.overdueHours', { hours, minutes })
          : i18n.t('countdown.overdueMin', { minutes });

    return {
      text: overdueStr,
      badgeLabel: i18n.t('countdown.lateBadge'),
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
      text: i18n.t('countdown.mmss', { minutes, seconds }),
      badgeLabel: i18n.t('countdown.critBadge'),
      urgencyLevel: 'critical',
      colorKey: 'coral',
      totalMinutes,
      isOverdue: false,
    };
  }

  if (totalMinutes <= 30) {
    return {
      text: i18n.t('countdown.mmss', { minutes, seconds }),
      badgeLabel: i18n.t('countdown.warnBadge'),
      urgencyLevel: 'warning',
      colorKey: 'yellow',
      totalMinutes,
      isOverdue: false,
    };
  }

  const timeText =
    days > 0
      ? i18n.t('countdown.daysLeft', { count: days, hours })
      : hours > 0
        ? i18n.t('countdown.hoursLeft', { hours, minutes })
        : i18n.t('countdown.minLeft', { minutes });

  return {
    text: timeText,
    badgeLabel: i18n.t('countdown.normalBadge'),
    urgencyLevel: 'normal',
    colorKey: 'mint',
    totalMinutes,
    isOverdue: false,
  };
}
