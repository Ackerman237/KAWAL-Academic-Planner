import React from 'react';
import { Text, View } from 'react-native';
import { Calendar, Plus } from 'lucide-react-native';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../calendar.styles.ts';

interface EmptyAgendaProps {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Ikon tambah di dalam tombol. */
  actionAdds?: boolean;
}

export function EmptyAgenda({ title, body, actionLabel, onAction, actionAdds }: EmptyAgendaProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors } = theme.kawal;

  return (
    <View style={styles.emptyCard}>
      <View style={styles.emptyIcon}>
        <Calendar size={28} strokeWidth={2} color={colors.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
      {actionLabel && onAction && (
        <AppButton
          title={actionLabel}
          onPress={onAction}
          size="sm"
          icon={actionAdds ? <Plus size={16} strokeWidth={2.4} color={colors.onPrimary} /> : undefined}
        />
      )}
    </View>
  );
}
