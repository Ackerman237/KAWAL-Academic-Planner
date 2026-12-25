import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Bell } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { academicTerm } from '../../../domain/semesterPeriod.ts';
import { formatDateIndoMedium } from '../../../domain/time.ts';
import type { Period } from '../../../domain/onboarding.ts';
import { createStyles } from '../onboarding.styles.ts';

interface PeriodStepProps {
  name: string;
  period: Period;
  error?: string;
  onPick: (side: 'start' | 'end') => void;
}

/** Langkah 5: usulan periode, ketuk tanggal untuk mengubah (22:6498). */
export function PeriodStep({ name, period, error, onPick }: PeriodStepProps) {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const term = academicTerm(period.startDate);

  const dateBox = (side: 'start' | 'end') => {
    const label = t(side === 'start' ? 'semesterPage.start' : 'semesterPage.end');
    const value = formatDateIndoMedium(side === 'start' ? period.startDate : period.endDate);
    return (
      <Pressable
        onPress={() => onPick(side)}
        style={styles.dateBox}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
      >
        <Text style={styles.dateLabel}>{label}</Text>
        <Text style={styles.dateValue}>{value}</Text>
      </Pressable>
    );
  };

  return (
    <View>
      <View style={styles.period}>
        <Text style={styles.periodTitle}>{name}</Text>
        <Text style={styles.periodTerm}>{t(`onboarding.term.${term.term}`, { from: term.from, to: term.to })}</Text>
        <View style={styles.periodDates}>
          {dateBox('start')}
          {dateBox('end')}
        </View>
        <Pressable onPress={() => onPick('start')} style={styles.periodPill} accessibilityRole="button">
          <Text style={styles.periodPillText}>{t('onboarding.periodHint')}</Text>
        </Pressable>
      </View>
      {error !== undefined && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

/** Langkah 7: penjelasan izin pengingat (22:6556). */
export function ReminderStep({ school }: { school: boolean }) {
  const styles = useThemedStyles(createStyles);
  const { colors, onboarding } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const context = school ? 'school' : undefined;
  return (
    <View style={styles.permissions}>
      {(['notification', 'alarm'] as const).map((item) => (
        <View key={item} style={styles.permission}>
          <View style={styles.permissionTile}>
            <Bell size={onboarding.permission.icon} color={colors.primary} strokeWidth={2} />
          </View>
          <View style={styles.permissionBody}>
            <Text style={styles.permissionTitle}>{t(`onboarding.${item}`)}</Text>
            <Text style={styles.permissionHint}>{t(`onboarding.${item}Hint`, { context })}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Langkah 8: ringkasan (22:6590). */
export function SummaryStep({ rows }: { rows: { label: string; value: string }[] }) {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  return (
    <View>
      <View style={styles.summary}>
        {rows.map((row, index) => (
          <View key={row.label}>
            {index > 0 && <View style={styles.divider} />}
            <Text style={styles.summaryLabel}>{row.label}</Text>
            <Text style={styles.summaryValue}>{row.value}</Text>
          </View>
        ))}
      </View>
      <Text style={[styles.note, styles.noteClose]}>{t('onboarding.summaryNote')}</Text>
    </View>
  );
}
