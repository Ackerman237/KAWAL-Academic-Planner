import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';

export type AppBadgeTone = 'moved' | 'online' | 'cancelled';

export const BADGE_KEYS: Record<AppBadgeTone, string> = {
  moved: 'session.badgeMoved',
  online: 'session.badgeOnline',
  cancelled: 'session.badgeCancelled',
};

/** Penanda keadaan satu pertemuan: DIPINDAH, ONLINE, DIBATALKAN. */
export const AppBadge: React.FC<{ label: string; tone: AppBadgeTone }> = ({ label, tone }) => {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.badge, styles[tone]]}>
      <Text style={[styles.text, styles[`${tone}Text`]]}>{label}</Text>
    </View>
  );
};

const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    minHeight: kawal.session.chipHeight,
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderRadius: kawal.radius.pill,
  },
  text: kawal.text.sessionEyebrow,
  moved: { backgroundColor: kawal.colors.warningSoft },
  movedText: { color: kawal.colors.warning },
  online: { backgroundColor: kawal.colors.info },
  onlineText: { color: kawal.colors.onPrimary },
  cancelled: { backgroundColor: kawal.colors.dangerSoft },
  cancelledText: { color: kawal.colors.danger },
});
