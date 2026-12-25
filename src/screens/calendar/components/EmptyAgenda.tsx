import React from 'react';
import { Text, View } from 'react-native';
import { AppKayoEmpty } from '../../../components/ui/kawal/AppKayo.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import type { KayoLook } from '../../../theme/kayoArt.ts';
import { createStyles } from '../calendar.styles.ts';

interface EmptyAgendaProps {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  kayo?: KayoLook;
}

const RESTING: KayoLook = { mood: 'sleepy', item: 'cup' };

export function EmptyAgenda({ title, body, actionLabel, onAction, kayo = RESTING }: EmptyAgendaProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.emptyCard}>
      <AppKayoEmpty {...kayo} />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
      {actionLabel && onAction && (
        <AppButton
          title={actionLabel}
          onPress={onAction}
          size="sm"
        />
      )}
    </View>
  );
}
