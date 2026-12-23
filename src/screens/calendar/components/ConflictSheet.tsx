import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppSheet } from '../../../components/ui/kawal/AppSheet.tsx';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { formatMinutesToTime, type CalendarOccurrence } from '../../../data/repositories/calendarRepo.ts';
import { createStyles } from './scheduleSheets.styles.ts';

interface ConflictSheetProps {
  visible: boolean;
  dateLabel: string;
  startMin: number;
  endMin: number;
  occurrences: CalendarOccurrence[];
  onClose: () => void;
  onCancelSession: (occurrence: CalendarOccurrence) => void;
  onMove: (occurrence: CalendarOccurrence) => void;
}

/** Lembar "Atur jadwal bentrok". */
export function ConflictSheet({
  visible, dateLabel, startMin, endMin, occurrences, onClose, onCancelSession, onMove,
}: ConflictSheetProps) {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const range = `${formatMinutesToTime(startMin)} – ${formatMinutesToTime(endMin)}`;

  return (
    <AppSheet visible={visible} onClose={onClose} closeLabel={t('session.closeA11y')}>
      <Text style={styles.heading} accessibilityRole="header">{t('calendar.conflictSheetTitle')}</Text>
      <Text style={styles.subtitle}>{t('calendar.conflictSheetSub', { date: dateLabel, time: range })}</Text>
      {occurrences.map((occ) => (
        <View key={occ.id} style={styles.classCard}>
          <Text style={styles.classTitle}>{occ.title}</Text>
          {occ.room ? <Text style={styles.subtitle}>{occ.room}</Text> : null}
          <View style={styles.classActions}>
            <Pressable
              style={styles.moveButton}
              onPress={() => onMove(occ)}
              accessibilityRole="button"
              accessibilityLabel={`${t('calendar.move')}: ${occ.title}`}
            >
              <Text style={styles.moveButtonText}>{t('calendar.move')}</Text>
            </Pressable>
            <Pressable
              style={styles.dangerOutline}
              onPress={() => onCancelSession(occ)}
              accessibilityRole="button"
              accessibilityLabel={`${t('calendar.cancelToday')}: ${occ.title}`}
            >
              <Text style={styles.dangerOutlineText}>{t('calendar.cancelToday')}</Text>
            </Pressable>
          </View>
        </View>
      ))}
      <Pressable style={styles.linkButton} onPress={onClose} accessibilityRole="button">
        <Text style={styles.link}>{t('calendar.keepConflict')}</Text>
      </Pressable>
    </AppSheet>
  );
}
