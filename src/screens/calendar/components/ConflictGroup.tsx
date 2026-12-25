import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { formatMinutesToTime, type CalendarOccurrence } from '../../../data/repositories/calendarRepo.ts';
import { examCourseName } from '../../../domain/session.ts';
import { DoneTag } from './DoneTag.tsx';
import { createStyles } from '../calendar.styles.ts';

interface ConflictGroupProps {
  startMin: number;
  endMin: number;
  occurrences: CalendarOccurrence[];
  last: boolean;
  isDone: (occurrence: CalendarOccurrence) => boolean;
  onResolve: () => void;
  onPressItem: (occurrence: CalendarOccurrence) => void;
}

/** Baris linimasa untuk jadwal yang jamnya bertabrakan. */
export function ConflictGroup({ startMin, endMin, occurrences, last, isDone, onResolve, onPressItem }: ConflictGroupProps) {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();

  return (
    <View style={styles.row}>
      <View style={styles.time}>
        <Text style={styles.timeStart}>{formatMinutesToTime(startMin)}</Text>
        <Text style={styles.timeEnd}>{formatMinutesToTime(endMin)}</Text>
      </View>
      <View style={styles.spine}>
        <View style={[styles.spineDot, styles.spineDotConflict]} />
        {!last && <View style={styles.spineLine} />}
      </View>
      <View style={styles.group}>
        <View style={styles.groupHeader}>
          <Text style={styles.groupTitle}>{t('calendar.conflictGroup', { count: occurrences.length })}</Text>
          <Pressable
            style={styles.resolveButton}
            onPress={onResolve}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('calendar.conflictSheetTitle')}
          >
            <Text style={styles.resolveText}>{t('calendar.resolve')}</Text>
          </Pressable>
        </View>
        {occurrences.map((occ) => (
          <Pressable
            key={occ.id}
            style={[styles.groupCard, isDone(occ) && styles.cardDone]}
            onPress={() => onPressItem(occ)}
            accessibilityRole="button"
            accessibilityLabel={t('calendar.conflictCardA11y', { title: occ.title })}
          >
            <View style={styles.titleRow}>
              <Text style={[styles.groupCardTitle, styles.titleFill]}>{occ.title}</Text>
              {isDone(occ) && <DoneTag />}
            </View>
            <Text style={styles.groupCardText}>
              {[
                `${formatMinutesToTime(occ.startMin)} – ${formatMinutesToTime(occ.endMin)}`,
                examCourseName(occ.kind, occ.title, occ.courseName),
                occ.room,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
