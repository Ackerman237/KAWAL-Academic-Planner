import React from 'react';
import { Text, View } from 'react-native';
import { MapPin } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../calendar.styles.ts';

export type AgendaTone = 'active' | 'normal' | 'muted' | 'conflict';

interface AgendaRowProps {
  start: string;
  end?: string;
  title: string;
  room?: string;
  /** Baris kecil di bawah judul: status, catatan, atau tenggat. */
  note?: string;
  tone: AgendaTone;
  struck?: boolean;
  last: boolean;
  onPress?: () => void;
  accessibilityLabel: string;
}

/** Satu baris linimasa: jam, titik dan garis, lalu kartu. */
export function AgendaRow({
  start, end, title, room, note, tone, struck, last, onPress, accessibilityLabel,
}: AgendaRowProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const active = tone === 'active';

  return (
    <View style={styles.row}>
      <View style={styles.time}>
        <Text style={styles.timeStart}>{start}</Text>
        {end !== undefined && <Text style={styles.timeEnd}>{end}</Text>}
      </View>
      <View style={styles.spine}>
        <View style={[styles.spineDot, active && styles.spineDotActive]} />
        {!last && <View style={styles.spineLine} />}
      </View>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        style={[styles.card, styles[`card_${tone}`]]}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={accessibilityLabel}
      >
        <Text style={[styles.cardTitle, active && styles.onActive, struck && styles.struck]}>{title}</Text>
        {room ? (
          <View style={styles.roomRow}>
            <MapPin size={16} strokeWidth={2.1} color={active ? theme.kawal.colors.onPrimary : theme.kawal.colors.text} />
            <Text style={[styles.cardText, active && styles.onActive]} numberOfLines={1}>{room}</Text>
          </View>
        ) : null}
        {note ? <Text style={[styles.cardText, active && styles.onActive]}>{note}</Text> : null}
      </Pressable>
    </View>
  );
}
