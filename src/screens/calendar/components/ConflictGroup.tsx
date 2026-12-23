import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { formatMinutesToTime, type CalendarOccurrence } from '../../../data/repositories/calendarRepo.ts';
import { createStyles } from '../calendar.styles.ts';

interface ConflictGroupProps {
  startMin: number;
  endMin: number;
  occurrences: CalendarOccurrence[];
  last: boolean;
  onResolve: () => void;
  onPressItem: (occurrence: CalendarOccurrence) => void;
}

/** Baris linimasa untuk jadwal yang jamnya bertabrakan. */
export function ConflictGroup({ startMin, endMin, occurrences, last, onResolve, onPressItem }: ConflictGroupProps) {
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
            style={styles.groupCard}
            onPress={() => onPressItem(occ)}
            accessibilityRole="button"
            accessibilityLabel={t('calendar.conflictCardA11y', { title: occ.title })}
          >
            <Text style={styles.groupCardTitle}>{occ.title}</Text>
            <Text style={styles.groupCardText}>
              {[`${formatMinutesToTime(occ.startMin)} – ${formatMinutesToTime(occ.endMin)}`, occ.room]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
